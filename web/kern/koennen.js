// Ein Level pro Taste. Der beste Lauf bleibt, ein Fehlgriff betrifft nur
// die erwartete Taste. Die Belegung liefert die Finger für die Hinweise,
// ein Tastendruck verrät nicht, welcher Finger tatsächlich getippt hat.
import de from '../layouts/de.js'
import us from '../layouts/us.js'

const TASTEN = 'abcdefghijklmnopqrstuvwxyz '
const ZIEL = [0, 3, 4, 4, 5, 5, 5, 6, 6, 6, 6, 8]
const SICHER = ZIEL[11]
const FINGER = {
  de: ['linker kleiner Finger', 'linker Ringfinger', 'linker Mittelfinger', 'linker Zeigefinger',
    '', 'Daumen', 'rechter Zeigefinger', 'rechter Mittelfinger', 'rechter Ringfinger', 'rechter kleiner Finger'],
  en: ['left pinky', 'left ring finger', 'left middle finger', 'left index finger',
    '', 'thumb', 'right index finger', 'right middle finger', 'right ring finger', 'right pinky']
}

function lehrplan(layout) {
  // Erst Grundkurs, dann die sieben Paare des Lernwegs. Für die letzte
  // Einladung kommen alle noch fehlenden Buchstaben des Alphabets dazu.
  const gruppen = ['fj a', 'dsl', 'enk', ...layout.stufen.slice(1, 8).map(p => p.join('')),
    layout.stufen.slice(8).flat().filter(z => /^[a-z]$/.test(z)).join('')]
  const finger = { ' ': 5 }, reihe = {}
  for (const [name, , , tasten] of layout.reihen) {
    for (const [, z, , f] of tasten) {
      finger[z] = f
      reihe[z] = name
    }
  }
  return { finger, reihe, gruppen, wort: layout.id === 'us' ? 'fa' : 'ja',
    bis: ['', ...gruppen.map((_, i) => gruppen.slice(0, i + 1).join(''))] }
}
const PLAN = { de: lehrplan(de), us: lehrplan(us) }
const stand = (k, z) => k.best[TASTEN.indexOf(z)]
const zahl = (n, max) => Number.isInteger(n) && n >= 0 && n <= max

// Bei einem Wechsel bleiben bereits erfüllte Ziele bestehen. Neue Ziele
// folgen wieder der Reihenfolge der gerade benutzten Tastatur.
function belegt(k, layout, nr) {
  return k.wort && [...PLAN[layout].bis[nr]].every(z => stand(k, z) >= ZIEL[nr])
}

// Die Nummer gehört der nächsten Einladung. Ein alter Raumname und seine
// Setzahl ersetzen weder die vorherige Stufe noch die eigene Tastenserie.
export function offeneGriffe(k, nr) {
  if (!Number.isInteger(nr) || nr < 5 || nr > 10 || nr <= k.bewahrt ||
      nr - 1 > k.bewahrt && !belegt(k, k.layout, nr - 1)) return ''
  return [...PLAN[k.layout].gruppen[nr - 1]].filter(z => stand(k, z) < ZIEL[nr]).join('')
}

function gemischt(text, plan) {
  const zeichen = [...text.replace(' ', '')]
  return text.includes(' ') && zeichen.length >= 12 &&
    zeichen.some(z => plan.finger[z] < 4) && zeichen.some(z => plan.finger[z] > 5) &&
    new Set(zeichen.map(z => plan.reihe[z])).size === 3
}

export const probenreif = k => k.wort && k.best.every(n => n === SICHER)

// Erst die aufgelegte Zeile kennt den wirklich verdienten Stand. Sie kann
// auch aus einer älteren Pause mit anderer Menüsprache kommen.
export function probenZeile(k, z, sprache, layout) {
  const en = sprache === 'en'
  const stand = k.abschnitte
    ? k.abschnitte + (en ? ' of 3 done' : ' von 3 geschafft')
    : en ? 'Dress rehearsal' : 'Generalprobe'
  let tipp
  if (k.fehler > 3) tipp = en ? 'Finish this one for practice' : 'In Ruhe zu Ende üben'
  else if (z.probenstart && k.n) tipp = en ? 'Pick up where you left off' : 'Hier geht es weiter'
  else {
    // Zwei Zeilen bilden 60 Stellen. Beim Fortsetzen mitten in der zweiten
    // keinen bereits getippten Griff empfehlen.
    const neu = z.probenstart || k.n + z.text.length === 60
    const griff = neu && [...unsicher(k, z.text)].find(c => k.patzer?.[TASTEN.indexOf(c)] >= 4)
    if (griff) {
      const taste = griff === ' ' ? (en ? 'Space' : 'Leertaste') : griff.toUpperCase()
      const finger = FINGER[en ? 'en' : 'de'][PLAN[layout].finger[griff]]
      const davor = z.probenstart ? (en ? 'For ' : 'Bei ') : (en ? 'Line 2 · ' : 'Zeile 2 · ')
      tipp = davor + taste + ' · ' + finger
    } else if (!z.probenstart) tipp = en ? 'Same text, second line' : 'Derselbe Text, zweite Zeile'
    else tipp = en ? 'Take your time' : 'Lass dir Zeit'
  }
  return stand + ' · ' + tipp
}

export function probenEcho(k, vorher, fehler, letzte, sprache) {
  if (k.abschnitte === 3 || !probenreif(k)) return ''
  const en = sprache === 'en'
  const weg = en ? '2× Esc · Career · Dress rehearsal' : '2× Esc · Karriere · Generalprobe'
  const stand = k.abschnitte ? k.abschnitte + (en ? '/3 done. ' : '/3 geschafft. ') : ''
  if (vorher < 0) return (stand || (en ? 'Ready for three texts? ' : 'Bereit für drei Texte? ')) + weg
  if (k.abschnitte > vorher) return ((en ? 'That one counts. ' : 'Der zählt. ') + stand + (letzte ? weg : '')).trim()
  const satz = fehler > 3 ? (60 - fehler) + (en ? '/60. Get 57 right on the first try.' : '/60. Ziel sind 57 auf Anhieb.')
    : en ? 'Too similar. A different text is next.' : 'Zu ähnlich. Der nächste Text ist neu.'
  return (satz + ' ' + stand + (letzte ? weg : '')).trim()
}
const zaehler = () => Array(TASTEN.length).fill(0)
const anfang = () => ({ n: 0, fehler: 0, mix: '', gruppe: -1, profil: [0, 0, 0, 0] })
function leer() {
  return { v: 2, layout: 'de', bewahrt: 0, wort: false, anfang: false,
    best: zaehler(), lauf: zaehler(), patzer: zaehler(),
    abschnitte: 0, proben: [], ...anfang() }
}

// Für die Generalprobe zählt der vorgegebene Text, unabhängig von den
// Tippfehlern. Je zwei benachbarte Solltasten setzen ein Bit. 11 Gruppen
// genügen, gleiche und fast gleiche Texte auch nach einem Neustart zu
// erkennen. Es bleiben weder Wörter noch die Reihenfolge der Griffe.
function bits(profil) {
  let n = 0
  for (let x of profil) while (x) { x &= x - 1; n++ }
  return n
}
function aehnlich(a, b) {
  const gemeinsam = bits(a.map((x, i) => x & b[i]))
  const gesamt = bits(a.map((x, i) => x | b[i]))
  return gemeinsam * 4 >= gesamt * 3
}
function istProfil(p, n) {
  return Array.isArray(p) && p.length === 4 &&
    [0, 1, 2, 3].every(i => zahl(p[i], i === 3 ? 0x1ffffff : 0xffffffff)) &&
    (n < 2 ? bits(p) === 0 : bits(p) > 0 && bits(p) < n)
}

function pruefeProben(k) {
  if ((k.n || k.abschnitte) && !probenreif(k)) return false
  if (k.n === 60 && !k.fehler) return false
  if (!(k.n ? zahl(k.gruppe, 10) : k.gruppe === -1) || !istProfil(k.profil, k.n)) return false
  if (k.n && ![...k.mix].some(z => TASTEN.indexOf(z) % 11 === k.gruppe)) return false
  // Für ein vollständig erreichtes Altziel gibt es keine Einzelprofile.
  if (k.proben === null) return k.abschnitte === 3
  if (!Array.isArray(k.proben) || k.proben.length !== k.abschnitte) return false
  for (let i = 0; i < k.proben.length; i++) {
    const p = k.proben[i]
    // Mindestens 13 verschiedene Tasten belegen mindestens fünf Gruppen.
    if (!istProfil(p, 60) || bits(p) < 4 || k.proben.slice(0, i).some(q => aehnlich(p, q))) return false
  }
  return true
}

const FELDER = Object.keys(leer())
const ALT = FELDER.filter(z => !['patzer', 'gruppe', 'profil', 'proben'].includes(z))

export function validiereKoennen(k) {
  if (![1, 2].includes(k?.v) || !['de', 'us'].includes(k.layout)) return false
  const felder = k.v === 1 ? ALT : FELDER
  if (Object.keys(k).length !== felder.length || !felder.every(z => Object.hasOwn(k, z)) ||
      k.v === 2 && (!Array.isArray(k.patzer) || k.patzer.length !== TASTEN.length) ||
      typeof k.wort !== 'boolean' || typeof k.anfang !== 'boolean' ||
      !zahl(k.bewahrt, 10) || !zahl(k.abschnitte, 3) ||
      !zahl(k.n, k.abschnitte === 3 ? 0 : k.v === 1 ? 59 : 60) || !zahl(k.fehler, k.n) ||
      typeof k.mix !== 'string' || k.mix.length > (k.v === 1 ? k.n - k.fehler : k.n) ||
      !Array.isArray(k.best) || !Array.isArray(k.lauf) ||
      k.best.length !== TASTEN.length || k.lauf.length !== TASTEN.length) return false
  let vorhanden = ''
  for (let i = 0; i < TASTEN.length; i++) {
    if (!zahl(k.best[i], SICHER) || !zahl(k.lauf[i], k.best[i]) ||
        k.v === 2 && !zahl(k.patzer[i], 15)) return false
    if (k.best[i]) vorhanden += TASTEN[i]
  }
  if ([...vorhanden].filter(z => k.mix.includes(z)).join('') !== k.mix) return false
  if (k.anfang && (k.wort || !stand(k, PLAN[k.layout].wort[0]))) return false
  if (k.wort && !(stand(k, 'a') && (stand(k, 'j') || stand(k, 'f')))) return false
  if (k.bewahrt && !belegt(k, 'de', k.bewahrt) && !belegt(k, 'us', k.bewahrt)) return false
  if (k.v === 2) return pruefeProben(k)
  return !k.abschnitte || gemischt(vorhanden, PLAN.de) || gemischt(vorhanden, PLAN.us)
}

export function koennen(raw) {
  if (!validiereKoennen(raw)) return leer()
  const k = { ...raw, best: [...raw.best], lauf: [...raw.lauf] }
  if (k.v === 1) {
    // Frühere 60er-Fenster konnten schon beim Lernen der ersten Buchstaben
    // voll werden. Nur eine bereits verdiente Freigabe bleibt gültig.
    const fertig = probenreif(k) && k.abschnitte === 3
    return { ...k, v: 2, patzer: zaehler(), ...anfang(), abschnitte: fertig ? 3 : 0, proben: fertig ? null : [] }
  }
  return { ...k, patzer: [...k.patzer], profil: [...k.profil], proben: k.proben?.map(p => [...p]) ?? null }
}

export function sicher(k) {
  return [...TASTEN.trim()].filter(z => stand(k, z) === SICHER).join('')
}

export function hilfeFuer(k, z) {
  if (typeof z !== 'string' || z.length !== 1) return false
  if ('äöüß'.includes(z.toLowerCase())) return true
  const i = TASTEN.indexOf(z.toLowerCase())
  return i >= 0 && (k?.best?.[i] !== SICHER || k.patzer?.[i] > 0)
}

export function unsicher(k, text = TASTEN) {
  // Nur bekannte Griffe. Ein aktueller Fehlgriff hat Vorrang, auch wenn
  // die Taste früher schon sicher war. Bei Gleichstand zuerst die seltenen
  // Griffe vom Ende des Lehrplans, damit auch sie wiederkehren.
  const fehler = i => k.patzer?.[i] ?? 0
  const folge = PLAN[k?.layout]?.bis[11] ?? ''
  return [...folge].reverse().filter(c => text.includes(c))
    .map(z => TASTEN.indexOf(z)).filter(i => k.best[i] > 0)
    .sort((a, b) => fehler(b) - fehler(a) || k.lauf[a] - k.lauf[b] || k.best[a] - k.best[b])
    .slice(0, 2).map(i => TASTEN[i]).join('')
}

// Auswahl und Auswertung vergleichen genau dieselben Gruppen.
function paar(k, i) {
  const gruppe = i % 11
  if (k.gruppe !== -1) {
    const bit = k.gruppe * 11 + gruppe
    const feld = bit >>> 5
    k.profil[feld] = (k.profil[feld] | (1 << (bit % 32))) >>> 0
  }
  k.gruppe = gruppe
}

export function neueProbe(proben, text) {
  const muster = anfang()
  for (const z of text) paar(muster, TASTEN.indexOf(z))
  return proben.some(p => aehnlich(p, muster.profil)) ? null : muster.profil
}

function generalprobe(k, e, i, plan) {
  if (k.abschnitte === 3) return
  if (k.n && (k.n === 60 || e.probenstart || !e.gemischt || i < 0)) Object.assign(k, anfang())
  if (e.gemischt !== true || i < 0 || !k.n && !(e.probenstart === true && probenreif(k))) return
  paar(k, i)
  const z = TASTEN[i]
  if (!e.richtig) k.fehler++
  if (!k.mix.includes(z)) k.mix = [...TASTEN].filter(c => c === z || k.mix.includes(c)).join('')
  // Ein Fehlgriff auf dem letzten Buchstaben darf keine Einladung
  // auslösen. Bei n = 60 wartet die Probe noch auf dessen Korrektur.
  if (++k.n === 60 && e.richtig) abschliessen(k, plan)
}

function abschliessen(k, plan) {
  if (k.fehler <= 3 && gemischt(k.mix, plan) && !k.proben.some(p => aehnlich(p, k.profil))) {
    k.proben.push(k.profil)
    k.abschnitte++
  }
  Object.assign(k, anfang())
}

export function notiere(k, e) {
  if (!e || e.still || e.geschenkt || typeof e.richtig !== 'boolean' ||
      typeof e.soll !== 'string' || e.soll.length !== 1 ||
      (e.richtig && e.zeichen !== e.soll)) {
    k.anfang = false
    return
  }
  const layout = e.layout === 'en' || e.layout === 'us' ? 'us' : e.layout === 'de' ? 'de' : k.layout
  if (layout !== k.layout) {
    for (let nr = k.bewahrt + 1; nr <= 10 && belegt(k, k.layout, nr); nr++) k.bewahrt = nr
    k.layout = layout
    k.anfang = false
  }
  const plan = PLAN[layout], z = e.soll.toLowerCase(), i = TASTEN.indexOf(z)
  // Schreiben sendet nach einem Fehler noch die Korrektur derselben
  // Stelle. Eine korrigierte Stelle ist kein zweiter Versuch im Text.
  if (e.erster === false) {
    k.anfang = false
    if (k.n === 60 && e.gemischt === true && e.richtig && i % 11 === k.gruppe) abschliessen(k, plan)
    return
  }
  // Eingabe lässt Enter als Wortabstand zu. Die Leertaste hat der
  // Spieler damit noch nicht getroffen, auch in der Generalprobe.
  if (z === ' ' && (e.code === 'Enter' || e.code === 'NumpadEnter')) e = { ...e, richtig: false }
  generalprobe(k, e, i, plan)
  if (i >= 0) {
    k.patzer[i] = e.richtig ? Math.max(0, k.patzer[i] - 1) : Math.min(15, k.patzer[i] + 4)
    // Das erste L und K im Wort bestätigt die vierte Stufe. Bereits
    // erworbene Nachweise bleiben auch beim Laden alter Spielstände gültig.
    const wortOffen = (z === 'l' || z === 'k') && k.best[i] < 4 && e.wortgriff === false
    k.lauf[i] = e.richtig ? Math.min(wortOffen ? 3 : SICHER, k.lauf[i] + 1) : 0
    k.best[i] = Math.max(k.best[i], k.lauf[i])
  }
  if (k.anfang && z === 'a' && e.richtig && (e.imWort == null || e.imWort === 1 && e.wortEnde)) k.wort = true
  // Vor dem ersten Wort sind beide Zeigefinger eingeführt. Übernehme
  // einen halben Griff nur, wenn er auch im alten Profil gültig bleibt.
  const start = e.minaWort === 'fa' || e.minaWort === 'ja' ? e.minaWort[0]
    : e.textSprache === 'en' ? 'f' : e.textSprache === 'de' ? 'j' : plan.wort[0]
  k.anfang = !k.wort && e.richtig && z === start && stand(k, plan.wort[0]) > 0 &&
    (e.imWort == null || e.imWort === 0)
}

export function lernziel(k, nr, sprache = 'de') {
  const fertig = { erreicht: true, hinweis: '', fortschritt: 1, ueben: '' }
  if (nr <= k.bewahrt) return fertig
  const plan = PLAN[k.layout], ziel = ZIEL[nr], en = sprache === 'en'
  const finger = z => FINGER[en ? 'en' : 'de'][plan.finger[z]]
  const offen = []
  let punkte = 0
  for (const z of plan.bis[nr]) {
    punkte += Math.min(stand(k, z), ziel)
    if (stand(k, z) < ziel) offen.push(z)
  }
  const schluss = nr === 11
  const fortschritt = (punkte / ziel + Number(k.wort) + (schluss ? k.abschnitte : 0)) /
    (plan.bis[nr].length + 1 + (schluss ? 3 : 0))
  const fehlt = (hinweis, ueben) => ({ erreicht: false, hinweis, fortschritt, ueben })
  if (!k.wort && [...plan.bis[1]].every(z => stand(k, z) >= ZIEL[1])) {
    const w = en ? 'fa' : 'ja'
    const wort = en ? 'Type “' + w + '” on its own, first try' : '„' + w + '“ als Wort auf Anhieb'
    return fehlt(wort + ' · ' + finger(w[0]) + ' → ' + finger('a'), w)
  }
  if (offen.length) {
    const z = offen[0], taste = z === ' ' ? (en ? 'Space' : 'Leertaste') : z.toUpperCase()
    // Die beste Serie ist gesichert. Eine alte 3/4 wäre nach einem Fehler
    // kein verlässlicher Hinweis auf den nächsten Schritt.
    const anzahl = ziel === 8 ? (en ? 'eight' : 'achtmal') : ziel + (en ? '' : '×')
    let tipp = anzahl + (en ? ' first-try hits in a row' : ' in Folge auf Anhieb')
    if ((z === 'l' || z === 'k') && stand(k, z) === 3 && k.lauf[TASTEN.indexOf(z)] === 3) {
      const beispiel = z === 'l' ? (en ? 'fall' : 'saal') : (en ? 'desk' : 'keks')
      tipp = en ? 'First try in a word like “' + beispiel + '”' : 'Auf Anhieb im Wort wie „' + beispiel + '“'
    }
    // Der genannte Daumen kommt auch dann dran, wenn noch A fehlt.
    // Die aktuelle Taste zählt mit. Erstversuche und Wortnachweise bleiben eigene Aufgaben.
    const n = offen.length
    const rest = en ? (n === 1 ? '1 key left' : n + ' keys left') : (n === 1 ? 'Noch 1 Taste' : 'Noch ' + n + ' Tasten')
    return fehlt(rest + ' · ' + taste + ' · ' + finger(z) + ' · ' + tipp, offen.join(''))
  }
  if (schluss && k.abschnitte < 3) {
    const probe = (en ? 'Dress rehearsal' : 'Generalprobe') + ' · ' + k.abschnitte + '/3'
    return fehlt(probe + (en ? ' · 57/60 first-try hits per text (95 %)' : ' · je 57/60 auf Anhieb (95 %)'), '')
  }
  return fertig
}
