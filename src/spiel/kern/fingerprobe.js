/** Freiwilliger Vorsatz für den Einlass. Der Lernstand bleibt beim Pult.
 * Sprache und physische Tastatur sind unabhängig voneinander. */
import { LAYOUT, LAYOUTS } from '../layouts/aktiv.js'
import { baue } from './lernen/tastatur.js'
import { neueProbe } from './koennen.js'
import { auftrittstext } from './lernen/auftrittsgriffe.js'

const finger = {
  de: ['linker kleiner Finger', 'linker Ringfinger', 'linker Mittelfinger', 'linker Zeigefinger',
    'Daumen', 'Daumen', 'rechter Zeigefinger', 'rechter Mittelfinger', 'rechter Ringfinger', 'rechter kleiner Finger'],
  en: ['left little finger', 'left ring finger', 'left middle finger', 'left index finger',
    'thumb', 'thumb', 'right index finger', 'right middle finger', 'right ring finger', 'right little finger']
}

// Jede Hälfte ist ein ganzer Satz. Die zweite beginnt auf der nächsten
// Tafelzeile. Der Zeilenwechsel kostet keinen Anschlag. Variante und
// Gegenstück müssen zusammen exakt 60 spielbare Zeichen ergeben.
const buehne = {
  de: [
    ['die nadel|der tonarm', 'schwebt kurz vor der rille|springt eine rille weiter|setzt auf dem vinyl auf'],
    ['die platte|das vinyl', 'dreht sich unter der hand|spiegelt das rote licht|knistert auf dem teller'],
    ['der dj|die frau am pult|mein gast am pult', 'legt die jazzplatte auf|zieht den regler hoch|wechselt kurz die seite|dreht den bass heraus'],
    ['im mix|im neuen mix|im letzten mix', 'bleibt nur die stimme|zieht der bass vorbei|trifft dub auf jazz|setzt der zweite takt ein'],
    ['der synth|der bass|der beat', 'kriecht unter die haut|zittert in den boxen|bricht kurz vorher ab|kehrt im refrain wieder'],
    ['aus der box|aus den boxen|aus dem monitor', 'kommt ein leises knacken|zieht ein echo vorbei|quillt ein warmer ton'],
    ['ich', 'halte die platte kurz an|ziehe den takt nach vorn|drehe das vinyl von hand|lege den jazz ganz leise auf|lasse die stimme allein'],
    ['zwei kicks|zwei stimmen|zwei takte', 'liegen genau aufeinander|treffen sich im mix|laufen kurz auseinander'],
    ['ein kabel|mein kabel|das rote kabel', 'liegt quer vor dem pult|spannt sich quer zum rack|schwingt im takt der kick'],
    ['die hand|meine hand|dein finger', 'zieht am querregler|schiebt den fader hoch|ruht auf dem vinyl'],
    ['ein kurzer loop|ein sample|der alte funk', 'dreht sich im kreis|verliert den letzten takt|gibt dem mix mehr luft'],
    ['der pegel|der zeiger|das signal', 'bleibt knapp unter rot|zittert im takt|kehrt zur mitte um']
  ],
  en: [
    ['the needle|the stylus', 'drops into the groove|skips back a beat|floats above the vinyl'],
    ['the dj|my friend at the decks|the guest dj', 'mixes jazz with dub|nudges the vinyl|cues a quiet break|cuts the bass'],
    ['the mix|the next track|the last record', 'starts with a whisper|slips into half time|opens with a jazz loop|starts with a quick snare'],
    ['a quiet voice|the synth|a single kick', 'fills the empty space|drifts across the mix|cuts through the haze|sneaks into the break'],
    ['my hand|your hand|one finger', 'rides the fader|holds the vinyl still|slows the platter down|traces the cue mark'],
    ['the kick|the bass|the snare', 'drops out for a bar|hits just behind the beat|slides back into the mix'],
    ['the two records|two voices|two jazz loops', 'play in perfect time|drift slowly apart|lock into the groove'],
    ['the quiet part|a piano loop|the vocal', 'lasts one more bar|floats above the kick|returns in the next mix'],
    ['i', 'slip a jazz cut into the mix|hold the vinyl by the edge|leave the voice on its own|wait for the quiet part|cue the next record by hand'],
    ['a cable|a red cable|the spare lead', 'swings below the desk|slides across the mixer|runs under the decks'],
    ['a deep buzz|a low hum|a soft hiss', 'hangs below the keys|creeps into the mix|fades into the quiet'],
    ['the dial|the meter|a tiny light', 'pulses with each kick|hovers below the red|glows above the mixer']
  ]
}

const parkett = {
  de: [
    ['quer durch den raum|quer durch den hof|quer zur bar', 'zieht der nebel|zieht ein licht|tanzt ein paar|wandert ein schatten'],
    ['zwei leute|zwei frauen|zwei freunde', 'tanzen quer zum takt|winken mir von hinten|teilen sich ein wasser|wippen im selben takt'],
    ['jemand|ein gast|eine frau', 'lacht neben der box|tanzt quer durch den raum|winkt uns von der bar|singt den refrain mit'],
    ['die erste reihe|der ganze floor|die halbe bar', 'tanzt noch im dunkeln|springt auf den takt|hebt die arme|singt den text mit'],
    ['vor der box|neben der box|an der bar', 'tanzt ein gast allein|wippt ein kopf im takt|zittert das wasser im glas'],
    ['im hof|vor der bar|auf den stufen', 'wird es langsam hell|summt jemand den bass|teilt man sich wasser|glitzert der regen'],
    ['das licht|ein spot|ein streifen licht', 'wandert die wand hoch|zieht quer durch den dunst|streift die boxen'],
    ['der nebel|der dunst|der rauch', 'weicht aus dem licht|zieht bis vor die bar|liegt quer im gang'],
    ['ein schuh|ein absatz|ein sneaker', 'quietscht auf dem boden|klopft den takt mit|wippt dicht am pult'],
    ['ein paar|die crew|mein gast', 'tanzt zu altem vinyl|fragt nach mehr jazz|ruft nach dem dj|wippt zum synth'],
    ['wir|die jungs|die beiden', 'tanzen bis der tag anbricht|warten auf den bass|kennen jeden takt|feiern den letzten mix'],
    ['ein lieferauto|der letzte bus|das erste taxi', 'weckt die halbe stadt|wartet vor der halle|kommt im richtigen takt']
  ],
  en: [
    ['a quiet laugh|a quiet cheer|a quick shout', 'rises from the crowd|drifts past the bar|breaks the silence|starts in the back'],
    ['a taxi|a delivery van|the last bus', 'waits outside the club|rolls past the window|vanishes into the fog'],
    ['two friends|two dancers|two strangers', 'trade a quick smile|dance beside the booth|move in perfect time|wave at the dj'],
    ['the front row|the whole room|the crowd', 'sings the words back|dances in the dark|waits for the bass|jumps on the next beat'],
    ['a beam of light|a narrow beam|a blue light', 'moves over the crowd|cuts across the haze|hits the mirror ball'],
    ['the booth|the rail|the wooden bar', 'shakes under my hands|moves with the kick|vibrates under the bass'],
    ['a dancer|someone|my friend', 'hums the jazz riff|whistles from the back|asks for more vinyl|grins at the dj'],
    ['warm light|the first light|the sunrise', 'creeps up the wall|spills across the floor|warms the front row'],
    ['the fog|the haze|a thin mist', 'curls around our feet|drifts into the yard|settles by the exit'],
    ['at the bar|out in the yard|on the stairs', 'a girl hums the tune|two friends hug|a quiet song begins'],
    ['a shadow|a silhouette|a hand', 'moves across the wall|dances in the haze|waves above the crowd'],
    ['we|the last dancers|the two of us', 'sway to the quiet keys|wait for the next kick|dance until sunrise']
  ]
}

// Beim Öffnen einmal je Sprache indexieren. Das Spiel speichert weder
// den eingegebenen Text noch den Vergleich mit früheren Versuchen.
const vorrat = new Map()
const alphabet = (1 << 26) - 1
function buchstaben(text) {
  let bits = 0
  for (const z of text) if (z >= 'a' && z <= 'z') bits |= 1 << (z.charCodeAt(0) - 97)
  return bits
}
function anzahl(bits) {
  let n = 0
  while (bits) { bits &= bits - 1; n++ }
  return n
}
function saetze(gruppen, wendung) {
  const liste = []
  for (const [erste, zweite] of gruppen) {
    for (const a of erste.split('|')) for (const b of zweite.split('|')) {
      const text = a + ' ' + b
      if (text.length < 24 || text.length > 36) continue
      liste.push(text)
      wendung?.set(text, b)
    }
  }
  return liste
}

function paare(lang) {
  if (vorrat.has(lang)) return vorrat.get(lang)
  // Mehr Möglichkeiten für P auch zusammen mit Q und X oder Q und Z.
  // Nur im Vorrat der Generalprobe. Die Warm-up-Wörter bleiben gleich.
  const zusatz = lang === 'de'
    ? [['im mix', 'knackt die platte zweimal'], ['am pult', 'rauscht die linke box|knackt die rechte box']]
    : [['a jazz loop', 'fills the quiet|plays in the quiet'], ['a quiet piano', 'slips into the mix']]
  const wendung = new Map(), rechts = saetze(parkett[lang], wendung), passend = []
  for (const pult of saetze([...buehne[lang], ...zusatz], wendung)) for (const raum of rechts) {
    if (pult.length + raum.length !== 60) continue
    const text = pult + raum, maske = buchstaben(text), breite = anzahl(maske)
    // Auf QWERTY und QWERTZ in beiden Händen und in allen drei Buchstabenreihen.
    if (breite < 12 || !/[qwertuiop]/.test(text) || !/[asdfghjkl]/.test(text) ||
        !/[xcvbnm]/.test(text) || !/[qwertasdfgxcvb]/.test(text) || !/[uiophjklnm]/.test(text)) continue
    passend.push({ pult, raum, maske, breite, amPult: wendung.get(pult), imRaum: wendung.get(raum) })
  }
  vorrat.set(lang, passend)
  return passend
}

// Ein Durchlauf durch das vollständige Alphabet, bevor die Reihenfolge
// der Griffe und die Szenen des Abends wechseln.
const ganz = {
  de: [
    { pult: 'die nadel folgt der tiefen spur', raum: 'eine box vibriert an der wand' },
    { pult: 'der dj legt die jazzplatte auf', raum: 'quer zum takt tanzt ein freund' },
    { pult: 'der mix zieht uns in die tiefe', raum: 'das vinyl spiegelt unser licht' }
  ],
  en: [
    { pult: 'my hand holds the vinyl still', raum: 'a blue light creeps up the wall' },
    { pult: 'the dj drops a quiet jazz loop', raum: 'a taxi rolls past the entrance' },
    { pult: 'the last kick shakes the floor', raum: 'we wait for the voice to break' }
  ]
}

function generalprobe(lang, schwach, folge, tastatur, hand) {
  if (!schwach && folge === 0) return ganz[lang]
  // Tasten nach physischem Finger bündeln. P hat in beiden Alphabeten
  // einen Finger für sich. Welcher Finger Y und Z spielt, hängt vom Layout ab.
  const gruppen = Array(10).fill(0)
  for (const t of baue(tastatur).tasten) gruppen[t.finger] |= buchstaben(t.klein)
  const alle = paare(lang)
  const ziel = buchstaben(schwach)
  const beide = alle.filter(p => (p.maske & ziel) === ziel)
  const pool = beide.length >= 3 ? beide : alle
  // Nach sieben Sätzen beginnt auch die Auswahl bei anderen Szenen.
  const versatz = (Math.floor(folge / 7) % pool.length) * 13 % pool.length
  const wahl = versatz ? pool.slice(versatz).concat(pool.slice(0, versatz)) : pool
  const benutzt = new Set(), gesehen = new Set()
  let satz
  // Sieben vollständige Sätze pro Umlauf. Auch +180 Anschläge landen in
  // einem anderen Satz. Bei seltenen Paaren darf eine Hälfte wiederkehren,
  // erst wenn alle verfügbaren Alternativen dieser Hälfte verbraucht sind.
  for (let r = 0; r <= folge % 7; r++) {
    satz = []
    const inRunde = new Set(), gesagt = new Set()
    const muster = r === folge % 7 ? [...(hand?.proben ?? [])] : []
    let offen = gruppen.filter(Boolean)
    let fehlt = alphabet
    for (let nr = 0; nr < 3; nr++) {
      let best, profil, wert = -Infinity
      for (const p of wahl) {
        if (satz.includes(p)) continue
        let neu = 0
        for (const gruppe of offen) if (gruppe & p.maske) neu++
        // Erst die unsicheren Tasten und unverbrauchte Texte. Danach
        // fehlende Finger und neue Wendungen vor der bloßen Buchstabenzahl.
        const score = 100000 * anzahl(p.maske & ziel) - (gesehen.has(p) ? 30000 : 0) -
          (inRunde.has(p.pult) || inRunde.has(p.raum) ? 12000 : 0) + 2000 * neu -
          (gesagt.has(p.amPult) ? 600 : 0) - (gesagt.has(p.imRaum) ? 600 : 0) -
          (benutzt.has(p.pult) ? 150 : 0) - (benutzt.has(p.raum) ? 150 : 0) +
          8 * anzahl(p.maske & fehlt) + p.breite
        if (score <= wert) continue
        const kandidat = neueProbe(muster, p.pult + p.raum)
        if (!kandidat) continue
        best = p
        profil = kandidat
        wert = score
      }
      if (!best) break
      satz.push(best)
      muster.push(profil)
      offen = offen.filter(gruppe => !(gruppe & best.maske))
      gesagt.add(best.amPult)
      gesagt.add(best.imRaum)
      fehlt &= ~best.maske
      gesehen.add(best)
      inRunde.add(best.pult)
      inRunde.add(best.raum)
      benutzt.add(best.pult)
      benutzt.add(best.raum)
    }
  }
  return satz
}

// Bereits gewertete Texte dürfen beim Wiederkommen keinen Platz belegen.
// Nur die Sollmuster vergleichen. Es wird kein Anschlag gutgeschrieben.
function restprobe(lang, schwach, folge, hand, tastatur) {
  const frei = 3 - (hand?.abschnitte ?? 0)
  if (frei <= 0) return []
  const satz = generalprobe(lang, schwach, folge, tastatur, hand)
  const muster = [...(hand?.proben ?? [])], auswahl = []
  function nimm(p) {
    const neu = neueProbe(muster, p.pult + p.raum)
    if (!neu) return
    auswahl.push(p)
    muster.push(neu)
  }
  for (const p of satz) {
    nimm(p)
    if (auswahl.length === frei) return auswahl
  }
  for (const p of paare(lang)) {
    nimm(p)
    if (auswahl.length === frei) break
  }
  return auswahl
}

const woerter = {
  de: 'takt bass fluss nebel licht pult raum riff jazz hall laut tief hoch leise weich mix vinyl quer box kreis ton dub nacht club tür ruf funk welle vorn echo bühne öl tanzen grüße wärme züge herz ja dj da auf an in im du die der das ein es so los neu fa',
  en: 'beat bass flow mist light booth room riff jazz hall loud deep high soft mix vinyl quiet box loop sound dub night club door funk wave glow echo keys pulse drums crowd kick dance fade feet flash spin set cut play air dj jam yes off on in up go it as an is a fa'
}

function zeile(text, hinweis, extra) {
  return { text, hinweis, art: 'fingerprobe', fingerprobe: true, moment: 'einlass',
    wirkungen: [], geschenkt: [], ...extra }
}

function griff(t, sprache) {
  const en = sprache === 'en'
  if (t.klein === ' ') return en ? '␣ · press space with your thumb' : '␣ · Leertaste mit dem Daumen'
  const reihe = en ? ['number row', 'top row', 'home row', 'bottom row']
    : ['Zahlenreihe', 'obere Reihe', 'Grundreihe', 'untere Reihe']
  return [t.klein === 'ß' ? 'ß' : t.klein.toUpperCase(), finger[sprache][t.finger], reihe[t.y]].join(' · ')
}

function kontext(z, offen, sprache) {
  const passt = w => [...w].every(k => offen.has(k))
  // Schon mit den Tasten des ersten Abends sind echte Wörter möglich.
  if (z === 'l' || z === 'k') {
    const wahl = z === 'l' ? ['saal', 'fall', 'all'] : ['keks', 'desk', 'kick']
    const wort = (sprache === 'en' ? wahl.slice(1) : wahl).find(passt)
    if (wort) return wort
  }
  const liste = woerter[sprache].split(' ').filter(passt)
  if (z === ' ') {
    const [a = 'f', b = 'j'] = liste
    return a + ' ' + b
  }
  const wort = liste.find(w => w.includes(z) && w.length > 1)
  if (wort) return wort
  // Noch kein Wort greifbar. Nur bekannte Anker, niemals Buchstaben schenken.
  const anker = z === 'f' ? 'j' : 'f'
  return anker + z + anker
}

function warmspielen({ lang, wortLang, tastatur, bekannt, schwach, folge, tempo, oe }) {
  const { nachZeichen } = baue(tastatur)
  const offen = new Set([...bekannt].filter(k => nachZeichen.get(k)?.klein === k))
  const ziele = [...schwach].filter(k => offen.has(k))
  const buchstabe = [...offen].find(k => k !== ' ')
  if (!ziele.length || !buchstabe) return []
  const en = lang === 'en'
  const skip = en ? 'Tab to skip' : 'Tab überspringt'
  const platz = offen.has(' ')
  const vokabeln = warmwortschatz(wortLang, offen)
  const worte = ziele.map(z => {
    const alle = vokabeln.filter(w => z === ' ' || w.includes(z))
    const einzeln = alle.filter(w => w.length >= 3)
    return einzeln.length >= 2 ? einzeln : alle
  })
  const proMinute = Number.isFinite(tempo) && tempo > 0 ? Math.max(12, Math.min(900, tempo)) : 60
  const ziel = Math.max(Math.round(Math.min(proMinute, 360) * .74), Math.ceil(proMinute / 2))
  const zeilen = []
  let n = 0
  function dazu(text, hinweis) {
    n += text.length
    zeilen.push(zeile(text, hinweis + ' · ' + skip, { warm: true }))
  }
  for (const z of ziele) {
    const text = z === ' ' ? buchstabe + ' ' + buchstabe : z
    if (z === ' ') {
      const taste = buchstabe.toUpperCase()
      const hand = finger[lang][nachZeichen.get(buchstabe).finger]
      dazu(text, taste + ' · ' + hand + (en ? ' → ␣ · thumb → ' : ' → ␣ · Daumen → ') + taste)
    } else dazu(text, griff(nachZeichen.get(z), lang))
  }
  // Nach dem deutschen Grundkurs darf der rechte kleine Finger im
  // freiwilligen Warm-up wieder mitspielen. Kein zusätzliches Lernziel.
  if (oe && wortLang === 'de' && tastatur.id === 'de') {
    const wort = ['lösen', 'öl'].find(w => [...w].every(z => z === 'ö' || offen.has(z)))
    if (wort && n + wort.length <= proMinute) dazu(wort, wort.toUpperCase() + (en ? ' · Use your right little finger for Ö' : ' · Ö mit dem rechten kleinen Finger'))
  }
  // Ohne bekannte Leertaste bleiben Wörter eigene Zeilen. Unbekannte
  // Griffe nicht dazumischen, selbst wenn erst zwei Zeichen möglich sind.
  const hinweis = worte.every(liste => liste.length)
    ? (en ? 'Word drill · Take your time' : 'Wortübung · In deinem Tempo')
    : (en ? 'Warm up at your own pace' : 'Warmspielen in deinem Tempo')
  let zuletzt = ''
  let text = ''
  for (let i = 0; n + text.length < ziel; i++) {
    const j = i % ziele.length, z = ziele[j], liste = worte[j]
    const anker = ziele.find(k => k !== ' ' && k !== z) ?? buchstabe
    const muster = z === ' ' ? anker + ' ' + anker : z + anker + z
    const start = liste.length ? (folge % liste.length + Math.floor(i / ziele.length)) % liste.length : 0
    const wort = liste.length > 1 && liste[start] === zuletzt ? liste[(start + 1) % liste.length] : liste[start] ?? muster
    zuletzt = wort
    if (text && (!platz || text.length + 1 + wort.length > 24)) {
      dazu(text, hinweis)
      text = ''
    }
    const mit = (text ? ' ' : '') + wort
    if (n + text.length >= proMinute / 2 && n + text.length + mit.length > proMinute) break
    text += mit
  }
  if (text) dazu(text, hinweis)
  if (proMinute <= 24 && ziele.length === 2) {
    const budget = Math.max(10, Math.floor(tempo))
    const frei = zeilen.slice(2).filter(z => !z.text.includes('ö')).map(z => z.text).join('')
    if (n > budget || ziele.some(z => !frei.includes(z))) {
      const anfang = zeilen[0].text.length + zeilen[1].text.length
      const wahl = wieder2375(ziele, platz, vokabeln, folge, wortLang,
        budget - anfang, Math.round(budget * .74) - anfang, budget / 2 - anfang)
      zeilen.length = 2
      n = anfang
      const einzel = wahl.length === 1 && wahl[0].split(' ').every(w => w.length === 1)
      const tipp = einzel ? (en ? 'Warm up at your own pace' : 'Warmspielen in deinem Tempo') : hinweis
      for (const wort of wahl) dazu(wort, tipp)
    }
  }
  if (ziele.length === 2) {
    const budget2420 = Number.isFinite(tempo) && tempo > 0 ? Math.max(10, Math.min(900, tempo)) : 60
    const ab = zeilen[2]?.text.includes('ö') ? 3 : 2
    const frei = zeilen.slice(ab).map(z => z.text).join('')
    if (n < budget2420 / 2 || ziele.some(z => !frei.includes(z))) {
      const anfang = n - frei.length
      const min = Math.max(n, Math.ceil(budget2420 / 2))
      const wahl = wieder2375(ziele, platz, vokabeln, folge, wortLang,
        budget2420 - anfang, ziel - anfang, min - anfang)
      const einzel = wahl.length === 1 && wahl[0].split(' ').every(w => w.length === 1)
      const tipp = einzel ? (en ? 'Warm up at your own pace' : 'Warmspielen in deinem Tempo') : hinweis
      // Wo kein passendes Wortpaar greifbar ist, die bereits gewählte
      // Wortübung behalten und beide Griffe noch einmal kurz verbinden.
      const [a, b = a] = ziele.filter(z => z !== ' ')
      const kurz = a + (platz ? ' ' : '') + b
      if (einzel && n + kurz.length >= min && n + kurz.length <= budget2420) {
        dazu(kurz, tipp)
      } else {
        zeilen.length = ab
        n = anfang
        for (const wort of wahl) dazu(wort, tipp)
      }
    }
  }
  return zeilen
}

/** trezor und bseite sind bereits vom Aufrufer geprüfte Freigaben.
 * bekannt enthält die bisher erreichbaren Zeichen einschließlich Leerzeichen.
 * Eine gemischte Runde ist ein eigenes Ziel nach dem Buchstabenaufbau. */
export function probe({ ueben = '', bekannt = '', layout = LAYOUT, sprache, textSprache, hand, gemischt = false, trezor = false, bseite = false,
  warm = false, schwach = '', folge = 0, tempo = 60, oe = false, zielNr } = {}) {
  const tastatur = typeof layout === 'string' ? LAYOUTS[layout] ?? LAYOUT : layout ?? LAYOUT
  const en = (sprache?.id ?? sprache ?? (tastatur.id === 'us' ? 'en' : 'de')) === 'en'
  const lang = en ? 'en' : 'de'
  schwach = typeof schwach === 'string' ? [...new Set(schwach.toLowerCase())].slice(0, 2).join('') : ''
  bekannt = typeof bekannt === 'string' ? bekannt.toLowerCase() : ''
  folge = Number.isSafeInteger(folge) && folge >= 0 ? folge : 0
  const zeilen = []
  if (trezor) zeilen.push(zeile('fj', en ? 'Lights on · F with your left index finger, J with your right' :
    'Licht an · F mit dem linken Zeigefinger, J mit dem rechten', { trezor: true }))
  if (bseite) {
    const hinweis = en ? 'Control the lights · choose F or J' : 'Freies Licht · wähle F oder J'
    zeilen.push(zeile('f', hinweis, { bseite: true, oder: zeile('j', hinweis, { bseite: true }) }))
  }
  if (gemischt) {
    const texte = restprobe(['de', 'en'].includes(textSprache) ? textSprache : lang, schwach, folge, hand, tastatur)
    texte.forEach(({ pult, raum }, i) => {
      // Zwei Zeilen ergeben einen Text. Die Zahl der vorgelegten Texte
      // wäre kein Beleg dafür, wie viele von ihnen bereits zählen.
      const anfang = en ? 'Dress rehearsal · Thumb on Space' : 'Generalprobe · Daumen auf die Leertaste'
      const weiter = en ? 'Dress rehearsal · Same text, second line' : 'Generalprobe · Gleicher Text, zweite Zeile'
      zeilen.push(zeile(pult, anfang, { gemischt: true, durchgang: i + 1, probenstart: true }),
        zeile(raum, weiter, { gemischt: true, durchgang: i + 1, probenstart: false }))
    })
    return zeilen
  }
  if (warm) return zeilen.concat(warmspielen({ lang, wortLang: ['de', 'en'].includes(textSprache) ? textSprache : lang, tastatur, bekannt, schwach, folge, tempo, oe }))
  if (typeof ueben !== 'string' || !ueben) return zeilen
  const { nachZeichen } = baue(tastatur)
  const offen = new Set('fj' + bekannt)
  for (const z of new Set(ueben.normalize('NFC').toLowerCase())) {
    const t = nachZeichen.get(z)
    if (!t || t.klein !== z) continue
    offen.add(z)
    // Schreiben verwirft Leerzeichen am Zeilenanfang. Der Daumen liegt
    // deshalb auch bei der allerersten Übung zwischen zwei bekannten Griffen.
    const leer = z === ' '
    const start = leer ? 'f j' : z
    const nochmal = leer ? 'j f j' : z + z
    const anker = t.finger < 5 ? 'j' : 'f'
    // Das letzte Lernziel verlangt acht echte Vorkommen pro Zeichen.
    // Zwischen den vier Wiederholungen geht die andere Hand an ihren Anker.
    const wechsel = leer ? 'f j f j f' : (z + anker).repeat(3) + z
    const erstesWort = textSprache === 'en' ? 'fa' : textSprache === 'de' ? 'ja'
      : tastatur.id === 'us' ? 'fa' : 'ja'
    const spracheWort = ['de', 'en'].includes(textSprache) ? textSprache : lang
    const paar = Number.isInteger(zielNr) ? tastatur.stufen?.[zielNr - 3] : null
    const ort = paar?.includes(z) && auftrittstext(zielNr, z, spracheWort, offen, true)
    const wort = z === 'a' ? erstesWort : ort || kontext(z, offen, spracheWort)
    const an = text => ({ ziel: z, anzeige: text.replaceAll(' ', '␣') })
    const wechselfolge = zeile(wechsel, en ? 'Alternate hands at your own pace' : 'Wechsle die Hände in deinem Tempo', an(wechsel))
    const griffwort = zeile(wort, en ? 'Find the key without looking down' : 'Finde die Taste mit dem Blick am Pult', an(wort))
    zeilen.push(zeile(start, griff(t, lang), an(start)),
      zeile(nochmal, en ? 'Repeat slowly · relax your hand' : 'Ruhig wiederholen · Hand locker lassen', an(nochmal)),
      ...(z === 'l' || z === 'k' ? [griffwort, wechselfolge] : [wechselfolge, griffwort]))
  }
  return zeilen
}

function wieder2375(ziele, platz, vokabeln, folge, lang, frei, ziel, min) {
  const passt = n => min <= n && n <= frei
  const leer = ziele.includes(' ')
  if (leer) {
    // Bei wenig Platz keine beliebigen Wörter zum Schein-Satz verbinden.
    const kurz = lang === 'en'
      ? ['dj set', 'play it', 'quiet dj', 'in time', 'the mix', 'one beat', 'the bass', 'two voices']
      : ['ja los', 'am pult', 'quer zum takt', 'im mix', 'der bass', 'zwei kicks', 'ganz leise']
    const satz = kurz.find(s => passt(s.length) && ziele.every(z => s.includes(z)) &&
      s.split(' ').every(w => vokabeln.includes(w)))
    if (satz) return [satz]
  }
  // Zwei Buchstaben können in getrennten Wörtern vorkommen.
  const listen = ziele.map(z => {
    const w = vokabeln.filter(k => k.includes(z))
    const i = w.length ? folge % w.length : 0
    return w.slice(i).concat(w.slice(0, i))
  })
  let wahl, best = Infinity
  for (const a of listen[0]) for (const b of listen[1]) {
    const getrennt = !platz || a.length + 1 + b.length > frei
    const n = a.length + b.length + (getrennt ? 0 : 1)
    if (!passt(n)) continue
    const wert = Math.abs(n - ziel) + (a === b ? 24 : 0) + (getrennt ? 1 : 0)
    if (wert >= best) continue
    best = wert
    wahl = getrennt ? [a, b] : [a + ' ' + b]
  }
  if (wahl) return wahl
  // Noch keine beiden Wörter greifbar. Nur bekannte Buchstaben wechseln,
  // niemals ein führendes oder abschließendes Leerzeichen verlangen.
  const tasten = ziele.filter(z => z !== ' ')
  let text = tasten[0]
  for (let i = 1; i < 2 || text.length < min; i++)
    text += (platz ? ' ' : '') + tasten[i % tasten.length]
  return [text]
}

function warmwortschatz(wortLang, offen) {
  // Frühe Übung mit wenigen bekannten Tasten, darunter K und N.
  const kurz = wortLang === 'en' ? 'desk lake flask fake ask keen ankle snake fan sand lane lens end need send'
    : 'klang kasse keks kessel klasse sand land ende laden nass nase eins'
  const vokabeln = [...new Set((kurz + ' ' + woerter[wortLang] + ' ' + saetze(buehne[wortLang]).join(' ') + ' ' +
    saetze(parkett[wortLang]).join(' ')).split(' '))].filter(w => w.length > 1 && [...w].every(k => offen.has(k)))
  return vokabeln
}

export function warmeSprache({ layout, lang, bekannt, schwach }) {
  const en = lang === 'en'
  const alt = en ? ' · Tab überspringt' : ' · Tab to skip'
  const tab = en ? ' · Tab to skip' : ' · Tab überspringt'
  const ruhig = en ? 'Warm up at your own pace' : 'Warmspielen in deinem Tempo'
  const { nachZeichen } = baue(layout)
  const offen = new Set(bekannt)
  const worte = warmwortschatz(lang, offen)
  const benutzt = new Set()
  // Nach Möglichkeit denselben unsicheren Griff am selben Platz üben.
  // Nur bekannte Tasten verwenden. Keine neue Zeile und kein längerer Text.
  function wort(alt) {
    if (alt.length === 1) return alt
    const griffe = [...schwach].filter(c => c !== ' ' && alt.includes(c))
    const auswahl = worte.filter(w => w.length <= alt.length && griffe.every(c => w.includes(c)))
    auswahl.sort((a, b) => b.length - a.length)
    if (auswahl.length && auswahl.every(w => benutzt.has(w))) for (const w of auswahl) benutzt.delete(w)
    let neu = auswahl.find(w => !benutzt.has(w))
    // Sind die Worttasten noch nicht offen, bleiben echte Einzelgriffe.
    if (!neu) neu = griffe.join('') || [...alt].find(c => offen.has(c)) || [...offen].find(c => c !== ' ')
    benutzt.add(neu)
    return neu
  }
  return (z, begonnen) => {
    if (!z?.warm || !z.fingerprobe || z.art !== 'fingerprobe' || z.moment !== 'einlass' ||
        z.gemischt || z.trezor || z.bseite || z.wahl || z.oder || z.stueck || z.danach || z.fortsetzung ||
        z.wirkungen?.length || z.geschenkt?.length || typeof z.hinweis !== 'string' ||
        !z.hinweis.endsWith(alt) || typeof z.text !== 'string' || !/^[a-zö]+(?: [a-zö]+)*$/.test(z.text)) return z
    let text = z.text, tipp = ruhig
    const t = nachZeichen.get(text[0])
    if (text.length === 1 && t) tipp = griff(t, lang)
    else if (t && /^([a-z]) \1$/.test(text)) {
      const taste = text[0].toUpperCase()
      tipp = taste + ' · ' + finger[lang][t.finger] + (en ? ' → ␣ · thumb → ' : ' → ␣ · Daumen → ') + taste
    } else if (!begonnen) {
      text = text.split(' ').map(wort).join(' ')
      if (text.split(' ').every(w => worte.includes(w))) tipp = en ? 'Word drill · Take your time' : 'Wortübung · In deinem Tempo'
    }
    return { ...z, text, hinweis: tipp + tab }
  }
}
