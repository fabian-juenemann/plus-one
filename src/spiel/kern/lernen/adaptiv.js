// Die ersten Griffe gehören dem Menschen, nicht der Nummer des Clubs.
import { LAYOUT } from '../../layouts/aktiv.js'
import { SPRACHE } from '../../sprachen/aktiv.js'
import { validiereKoennen } from '../koennen.js'
import { zeichenBis } from './stufen.js'

const tasten = 'abcdefghijklmnopqrstuvwxyz '
const passt = (hand, layout) => hand?.v === 2 && hand.layout === layout && validiereKoennen(hand)
const sicher = (hand, z, n) => {
  const i = tasten.indexOf(z)
  return hand?.best[i] >= n && !hand.patzer[i]
}

export function rueckkehr({ hand, layout = LAYOUT.id, sprache, textSprache = sprache, kurs, zweiterBarn, folge = 0 }) {
  if (!passt(hand, layout)) return null
  if (kurs?.an) {
    const s = kurs.stand()
    if (kurs.warm || kurs.bruecke || s.warm || s.bruecke || s.wortpos ||
        s.nr < 2 || s.pos || s.e || s.p?.some(Boolean)) return null
  }
  // Nur wirklich geübte Wörter als Brücke. Das erste eigene ja/fa nie vorwegnehmen.
  const wort = textSprache === 'en' ? 'fa' : 'ja'
  const kann = text => [...text].every(z => sicher(hand, z, 2))
  const kurz = hand.wort && kann('f j ' + wort) ? 'f j ' + wort :
    ['f j', 'fj', 'f', 'j'].find(kann) ?? ['f', 'j'].find(z => sicher(hand, z, 1))
  if (!kurz) return null
  return einstieg(kurz, sprache, textSprache, folge,
    !zweiterBarn && !kurs?.an && hand.wort ? kann : null)
}

function einstieg(kurz, sprache, textSprache, folge, kann) {
  const frei = kann ? (textSprache === 'en'
    ? ['fade in', 'one beat', 'on cue', 'easy now', 'in time', 'my turn', 'one more']
    : ['leise', 'der takt', 'ein bass', 'im takt', 'mein mix', 'ein lied', 'noch mal']).filter(kann) : []
  const text = frei.length ? frei[folge % frei.length] : kurz
  const hinweis = sprache === 'en' ? 'Start at your own pace.' : 'Leg in deinem Tempo los.'
  return { text, anzeige: text.replaceAll(' ', '␣'), hinweis, barnRueckkehr: true,
    art: 'zeile', moment: 'einlass', messen: true, wirkungen: [], geschenkt: [] }
}

function freiBeginnen(kern, kurs, sprache) {
  if (!kern?.adaptiv || !kern.auswahl.lernen || kurs?.an) return null
  const a = kern.anpassung.aufgabe(kern.modell, kern.stand)
  const kann = text => [...text].every(z => a.bekannt.has(z))
  const kurz = ['f j', 'fj', 'f', 'j'].find(kann) ?? 'fj'
  return einstieg(kurz, sprache, SPRACHE.id, kern.stand.abend - 1, kann)
}

export function verbindeRueckkehr({ vorrat, kurs, wieder, karriere, istB, gezielt, warm, ausfall, sprache, kern = vorrat?.kern }) {
  if (wieder || istB || gezielt || warm || ausfall) return false
  const z = karriere ? rueckkehr({ hand: karriere.daten.koennen, folge: karriere.daten.folge,
    zweiterBarn: karriere.zweiterBarn, kurs, sprache, textSprache: SPRACHE.id })
    : freiBeginnen(kern, kurs, sprache)
  if (!z) return false
  const einlass = vorrat.einlass.bind(vorrat)
  vorrat.einlass = () => {
    const rest = einlass()
    const i = rest[0]?.klopfen ? 1 : 0
    if (rest[i]?.text !== z.text) rest.splice(i, 0, z)
    return rest
  }
  return true
}

// Flüchtiges Fenster einer Nacht. Die Mitschrift kennt nur Erstversuche,
// keine Korrekturen und keine Lücken, die das Spiel schließt.
export class Anpassung {
  #versuche = []
  #offen = null

  // Während des Schreibens kann die Regie bereits den Break bestellen.
  // Nur echte, schon erkannte Fehler dürfen dann die Folge erleichtern.
  // Die laufende Zeile liefert noch keine Treffer und kein neues Tempo.
  laufend(protokoll) { this.#offen = protokoll }
  zeile(protokoll) {
    const a = this.#versuche
    for (const { soll, ok, ms } of protokoll) {
      if (typeof ok !== 'boolean' || !soll || soll.length !== 1) continue
      a.push({ ok, ms: ok && ms > 0 && ms <= 6000 ? Math.min(ms, 2000) : 0 })
    }
    if (a.length > 40) a.splice(0, a.length - 40)
  }

  // Reine Momentaufnahme. Weder Vorschau noch ein anderer Raum kann
  // die Zahl der Versuche, den Lernstand oder die Einladung ändern.
  aufgabe(modell, stand, hand) {
    const a = this.#versuche
    const zuletzt = a.slice(-12)
    const offen = this.#offen?.slice(-12) ?? []
    const fehler = Math.max(zuletzt.filter(p => !p.ok).length,
      zuletzt.concat(offen).slice(-12).filter(p => p.ok === false).length)
    const sicherheit = a.reduce((n, p) => n + Number(p.ok), 0)
    const zeiten = a.slice(-20).filter(p => p.ms).map(p => p.ms).sort((a, b) => a - b)
    const tempo = zeiten.length >= 5 ? Math.round(60000 / zeiten[zeiten.length >> 1]) : modell.tempo
    const ruhig = sicherheit < 10 || fehler >= 2
    let stabil = 0
    for (let i = a.length - 1; i >= 0 && a[i].ok; i--) stabil++
    const fliesst = stabil >= 20 && zeiten.length >= 5 && tempo >= 130
    // Zuerst ein vertrauter Ruf, dann ein kurzes Wort mehr. Nach einer
    // Handvoll Zeilen entscheidet wieder nur das aktuelle Können.
    const anfang = a.length < 32
    const neu = ruhig ? 0 : !anfang && fliesst ? (stabil >= 32 && tempo >= 230 ? 3 : 2) : 1
    const ziel = Math.min(42, Math.max(13, Math.round(tempo / 8)))
    const bis = anfang ? 10 + Math.floor(sicherheit / 4) : 42
    const laenge = ruhig ? 10 : Math.min(bis, ziel, fliesst ? stabil : fehler ? 13 : 17)
    const h = passt(hand, LAYOUT.id) ? hand : null
    const bekannt = new Set()
    for (const z of zeichenBis(stand.stufe)) {
      if (sicher(h, z, 2) || (!h?.patzer[tasten.indexOf(z)] && modell.anzahl(z) >= 4 &&
          modell.genau(z) >= .9)) bekannt.add(z)
    }
    // Die zwölf jüngsten Versuche können schon wieder sauber sein,
    // obwohl die Hand nach vielen Fehlern noch einmal langsam ansetzt.
    const erholung = !ruhig && stabil < 24 && a.length - sicherheit >= 4
    return { laenge, neu, ruhig, tempo, fehler, bekannt, erholung, anfang }
  }
}

// Begrenze die nächste eigene Zeile nur, wenn der Spieler Hilfe braucht.
// Die Regie darf aus dem tatsächlich vorhandenen Repertoire auswählen.
export function leselaenge(a) {
  if (!a) return Infinity
  if (a.ruhig || a.anfang && !a.erholung) return a.laenge + 2
  if (a.erholung) return a.laenge + 3
  return a.tempo < 110 ? a.laenge + 5 : Infinity
}

// Auch bei sehr kleinem Vorrat darf die Regie eine ganze Zeile finden.
// Dabei möglichst nur einen neuen Griff neben vertrauten Wörtern zeigen.
export function aufwand(a, buchstaben, laenge) {
  let n = 0
  for (const z of buchstaben) if (!a.bekannt.has(z)) n++
  const lang = Math.max(0, laenge - a.laenge)
  const kurz = Math.max(0, a.laenge - laenge)
  return Math.max(0, n - a.neu) * (a.ruhig ? 5 : 2.5) +
    lang * (a.ruhig ? .55 : .18) + kurz * (a.neu >= 2 ? .14 : .02)
}

// Eine geschriebene Kurzfassung darf im selben Moment einspringen.
// Die Regie behält die Namen, die Reihenfolge der Griffe und den Schluss.
// Nichts vorlesen oder als Anschlag verschenken.
function griffe(u) {
  return u.zeilen.flatMap(z => z.wirkungen.map(w => w.name + '/' + (w.paar ?? ''))).join('|')
}

export function belastung(a, u) {
  if (!a || u.gipfel || u.oeffner || a.neu >= 2) return 0
  let fremd = 0
  for (const z of u.buchstaben) if (!a.bekannt.has(z)) fremd++
  // Eine neue Taste ist auch in einer langsamen Folge erwünscht.
  const zuViele = Math.max(0, fremd - Math.max(1, a.neu))
  const laengste = Math.max(...u.zeilen.map(z => z.text.length))
  const lang = zuViele ? Math.max(0, laengste - a.laenge) : 0
  return zuViele * (a.ruhig ? 4 : 2) + .35 * lang +
    Math.max(0, laengste - leselaenge(a))
}

export function fassung(a, u) {
  const k = u.kurz
  if (!a || !u.kannKurz || u.gipfel || u.oeffner || /^Anfang /.test(u.name) ||
      k.fehlt || k.bricht || k.n >= u.n || (!!u.schluss !== !!k.schluss)) return u
  if (belastung(a, u) <= belastung(a, k) + 1 || griffe(u) !== griffe(k)) return u
  return k
}

// Nie mitten in einer Antwort wechseln. Die Regler und Handgriffe des
// nächsten Paars müssen in beiden Fassungen genau dieselben sein.
export function pultpaar(a, spuren, spur, i, bereit) {
  if (!a || a.neu >= 2 || i % 2 || i >= 10) return spur
  const original = spuren[spur]
  if (original?.length !== 10) return spur
  const kosten = p => belastung(a, p[i]) + belastung(a, p[i + 1])
  let best = kosten(original)
  if (best < 2) return spur
  for (let j = 0; j < spuren.length; j++) {
    const p = spuren[j]
    if (p.length !== 10 || ![i, i + 1].every(n => bereit(p[n]) && !p[n].fehlt &&
        griffe(p[n]) === griffe(original[n]))) continue
    const wert = kosten(p)
    if (wert + 1 < best) { best = wert; spur = j }
  }
  return spur
}
