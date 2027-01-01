/**
 * Die kleinen Aufgaben hören nur mit. Das Buch kennt weder Uhr noch Text.
 * Der gespeicherte Stand enthält je Raum einen Stil und einen Fortschritt.
 * Laufende Folgen und die zuletzt gedrückte Taste gehören nur zum Auftritt.
 */
import de from '../layouts/de.js'
import us from '../layouts/us.js'

const griff = (ziel, de, en, fertigDe, fertigEn, zaehle, mitLeerzeichen = false) =>
  ({ ziel, de, en, meldung: { de: fertigDe, en: fertigEn }, zaehle, mitLeerzeichen })
const mitte = t => t?.reihe === 'mitte'
const paar = (a, b) => a && a.hand === b.hand && a.finger !== b.finger
const aufgaben = {
  barn: griff(4, 'Triff vier Tasten der Grundreihe.', 'Hit four home row keys.',
    'Das erste Licht ist da.', 'First light is here.',
    (s, t) => s.punkte + Number(mitte(t))),
  'elise-yard': griff(5, 'Fünf Fingerwechsel auf derselben Hand.', 'Switch fingers on the same hand five times.',
    'Die ersten tanzen im Hof.', 'The first dancers are out in the yard.',
    (s, t) => s.punkte + (paar(s.vorher, t) ? 1 : 0)),
  'elise-indoor': griff(5, 'Wechsle fünfmal die Tastenreihe.', 'Change rows five times.',
    'Der Nebel reißt auf.', 'The fog lifts.',
    (s, t) => s.punkte + (s.vorher && s.vorher.reihe !== t.reihe ? 1 : 0)),
  waterbridge: griff(4, 'Viermal zurück in die Grundreihe.', 'Return to the home row four times.',
    'Das Licht läuft übers Wasser.', 'The light ripples across the water.',
    (s, t) => s.punkte + (s.vorher && !mitte(s.vorher) && mitte(t) ? 1 : 0)),
  kstreet: griff(5, 'Fünf Tasten in Folge, Hände abwechseln.', 'Alternate hands for five keys in a row.',
    'Beide Seiten der Gasse leuchten.', 'Both sides of the alley glow.',
    s => s.lauf),
  housegarden: griff(5, 'Triff Tasten für fünf verschiedene Finger.', 'Hit keys for five different fingers.',
    'Fünf Finger am Pult.', 'Five fingers on the decks.',
    (s, t) => s.finger.add(t.finger).size),
  rombus: griff(8, 'Acht Treffer ohne Fehler am Stück.', 'Land eight hits in a row.',
    'Die ganze Halle zieht mit.', 'The whole hall moves with you.',
    s => s.reihe, true),
  kisskat: griff(6, 'Zwei Gruppen. Drei Treffer links, dann drei rechts.', 'Two groups. Three hits on the left, then three on the right.',
    'Beide Gruppen antworten dir.', 'Both groups answer you.',
    (s, t) => s.punkte + (t.hand === (s.punkte < 3 ? 'links' : 'rechts') ? 1 : 0)),
  trezor: griff(6, 'Sechs Treffer mit Ringfinger oder kleinem Finger.', 'Six hits with ring fingers or little fingers.',
    'Hinterm Gitter gehen die Hände hoch.', 'Hands go up behind the bars.',
    (s, t) => s.punkte + (t.finger < 2 || t.finger > 7 ? 1 : 0)),
  globe: griff(4, 'Viermal vom Zeigefinger nach außen auf derselben Hand.', 'Move out from an index finger on the same hand four times.',
    'Die Bar tanzt mit.', 'Even the bar is dancing.',
    (s, t) => s.punkte + (paar(s.vorher, t) && (s.vorher.finger === 3 || s.vorher.finger === 6) ? 1 : 0)),
  berghall: griff(3, 'Dreimal fünf Treffer ohne Fehler.', 'Play three clean runs of five hits.',
    'Drei Wellen bis ganz nach hinten.', 'Three waves all the way to the back.',
    s => s.punkte + (s.reihe % 5 === 0 ? 1 : 0), true),
  sunrise: griff(4, 'Viermal am Leerzeichen die Hand wechseln.', 'Switch hands across a space four times.',
    'Licht durch die Jalousien.', 'Light through the blinds.',
    (s, t) => s.punkte + (s.vorLeer && s.vorLeer.hand !== t.hand ? 1 : 0))
}

// Vor der neuen Route stellte KissKat die Westlicht-Frage. Nur wer
// House Garden damals schon besucht hatte, kann die Wahl verpasst haben.
export function westlichtOffen(k) {
  return k?.route === 2 && ['housegarden', 'rombus', 'kisskat'].includes(k.vorroute) &&
    !!k.besuche?.housegarden && !Object.hasOwn(k.buch?.wahl ?? {}, 7)
}

const fragen = [3, 7, 10]
const stile = ['ruhig', 'serie', 'wechsel']
const arten = ['leise', 'hoch', 'normal']
const option = x => x === 0 || x === 1
const objekt = x => !!x && typeof x === 'object' && !Array.isArray(x)
const bekannt = raum => typeof raum === 'string' && Object.hasOwn(aufgaben, raum)
const zahl = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max

function besuch(buch, raum) {
  if (!bekannt(raum)) return null
  const b = buch?.besuche?.[raum]
  return objekt(b) && stile.includes(b.stil) && zahl(b.punkte, aufgaben[raum].ziel) ? b : null
}

function schicht(buch) {
  const s = buch?.letzte
  if (!objekt(s) || !besuch(buch, s.raum) || !arten.includes(s.art)) return null
  const { raum, art, treffer, serie, wechsel } = s
  if (!zahl(treffer, 10000000) || !zahl(serie, treffer) || !serie ||
      !zahl(wechsel, treffer - Math.ceil(treffer / serie))) return null
  return { raum, art, treffer, serie, wechsel }
}

export function nachtbuch(roh) {
  const buch = { v: 1, wahl: {}, besuche: {}, letzte: null }
  if (roh?.v !== 1) return buch
  if (objekt(roh.wahl)) for (const nr of fragen) {
    if (option(roh.wahl[nr])) buch.wahl[nr] = roh.wahl[nr]
  }
  if (objekt(roh.besuche)) for (const raum of Object.keys(aufgaben)) {
    const b = besuch(roh, raum)
    if (b) buch.besuche[raum] = { stil: b.stil, punkte: b.punkte }
  }
  if (objekt(roh.besuche)) buch.letzte = schicht(roh)
  return buch
}

// Nur bekannte Felder und gültige Werte auf die Platte lassen.
function gleich(roh, norm) {
  if (!objekt(norm)) return roh === norm
  const felder = Object.keys(norm)
  return objekt(roh) && Object.keys(roh).length === felder.length &&
    felder.every(k => Object.hasOwn(roh, k) && gleich(roh[k], norm[k]))
}
export const istNachtbuch = roh => gleich(roh, nachtbuch(roh))
export const stil = (buch, raum) => besuch(buch, raum)?.stil ?? ''

export function aufgabe(buch, raum, sprache = 'de') {
  if (!bekannt(raum)) return { text: '', fortschritt: 0, erledigt: false }
  const a = aufgaben[raum], fortschritt = (besuch(buch, raum)?.punkte ?? 0) / a.ziel
  return { text: sprache === 'en' ? a.en : a.de, fortschritt, erledigt: fortschritt === 1 }
}

// Beim normalen Rückweg erinnert sich das erzählende Ich an den letzten
// gespielten Ort. F6 und F7 behalten die Antwort auf den gewählten Schluss.
const erinnerung = {
  barn: ['Noch Matsch an den Schuhen.', 'Still mud on my shoes.'],
  'elise-yard': ['Der schwarze Fächer gab den Takt vor.', 'That black fan kept time.'],
  'elise-indoor': ['Über mir glühten die Dreiecke.', 'Triangles glowed overhead.'],
  waterbridge: ['Die Decke über der Spree.', 'That ceiling over the Spree.'],
  kstreet: ['Der Neonfisch schwamm auf der Stelle.', 'The neon fish swam in place.'],
  housegarden: ['Diese Ente mit der Pudelmütze.', 'That duck in the bobble hat.'],
  rombus: ['Ein blauer Lichtstrahl im Nebel.', 'A blue beam cut through the haze.'],
  kisskat: ['Rote Segel über unseren Köpfen.', 'Red sails over our heads.'],
  trezor: ['Der Bass im Gitter.', 'Bass in the steel bars.'],
  globe: ['Rosa Lichtröhren, kreuz und quer.', 'Pink lights crisscrossed the ceiling.'],
  berghall: ['Vier Zeiger über dem Schild.', 'Four dials above the sign.'],
  sunrise: ['Die Stadt hinter den Jalousien.', 'The city behind the blinds.']
}

export function nachricht(buch, sprache = 'de') {
  const s = schicht(buch)
  if (!s) return ''
  const en = sprache === 'en'
  const wechsel = s.wechsel >= 4 && s.wechsel * 2 >= s.treffer
  if (s.art === 'normal') {
    const zahl = wechsel ? (en ? `${s.wechsel} hand switches.` : `${s.wechsel} Handwechsel.`)
      : s.serie > 1 ? (en ? `${s.serie} in a row.` : `${s.serie} Treffer am Stück.`)
      : s.treffer === 1 ? (en ? 'One hit.' : 'Ein Treffer.')
      : en ? `${s.treffer} hits.` : `${s.treffer} Treffer.`
    return zahl + ' ' + erinnerung[s.raum][Number(en)]
  }
  const anfang = {
    leise: en ? 'I loved that quiet ending.' : 'Das leise Ende ist mir geblieben.',
    hoch: en ? 'That last lift still gets me.' : 'Den letzten Schub spüre ich noch.'
  }[s.art]
  if (wechsel)
    return anfang + (en ? ` You switched hands ${s.wechsel} times.` : ` Du hast ${s.wechsel} Mal die Hand gewechselt.`)
  if (s.serie > 1)
    return anfang + (en ? ` You hit ${s.serie} in a row.` : ` ${s.serie} Treffer am Stück.`)
  if (s.treffer === 1) return anfang + (en ? ' One key was enough.' : ' Eine Taste hat gereicht.')
  return anfang + (en ? ` You landed ${s.treffer} hits.` : ` ${s.treffer} Tasten hast du getroffen.`)
}

// Ohne layouts/aktiv.js, damit die Prüfung im Speicher keine Einstellungen liest.
function tasten(layout) {
  const karte = new Map()
  for (const [reihe, , , liste] of layout.reihen) for (const [, klein, gross, finger] of liste) {
    const t = { reihe, finger, hand: finger < 4 ? 'links' : 'rechts' }
    karte.set(klein, t).set(gross, t)
  }
  return karte
}

export class Nachtbuch {
  constructor(buch, raum, layout = de, melde) {
    if (!bekannt(raum)) throw new RangeError('Unbekannter Auftritt.')
    this.buch = buch
    this.raum = raum
    this.tasten = tasten(layout === 'us' ? us : layout === 'de' ? de : layout)
    this.melde = melde
    this.punkte = besuch(buch, raum)?.punkte ?? 0
    this.finger = new Set()
    this.treffer = this.serie = this.reihe = this.wechsel = this.lauf = 0
  }
  get stil() { return stil(this.buch, this.raum) }

  waehle(nr, wert) {
    if (!fragen.includes(nr) || !option(wert) || Object.hasOwn(this.buch.wahl, nr)) return false
    this.buch.wahl[nr] = wert
    return true
  }

  anschlag(e) {
    if (!e || e.still || e.geschenkt || typeof e.richtig !== 'boolean') return
    if (!e.richtig) {
      this.reihe = this.lauf = 0
      this.vorher = this.vorLeer = null
      return
    }
    const z = e.zeichen ?? e.soll, t = this.tasten.get(z)
    if ((!t && z !== ' ') || (e.soll != null && e.soll !== z)) return
    if (this.treffer >= 10000000) return
    this.treffer++
    this.serie = Math.max(this.serie, ++this.reihe)
    if (t && this.vorher && this.vorher.hand !== t.hand) {
      this.wechsel++
      this.lauf++
    } else this.lauf = t ? 1 : 0

    const b = this.buch.besuche[this.raum] ??= { stil: 'ruhig', punkte: 0 }
    // Bei der Rückkehr bleibt das bisherige Licht bis zur ersten neuen Phrase.
    if (this.treffer >= 5) b.stil = this.wechsel * 3 >= (this.treffer - 1) * 2
      ? 'wechsel' : this.serie >= 12 ? 'serie' : 'ruhig'
    const a = aufgaben[this.raum], offen = this.punkte < a.ziel
    if (offen && (t || a.mitLeerzeichen)) {
      this.punkte = b.punkte = Math.max(this.punkte, a.zaehle(this, t))
    }
    this.vorLeer = t ? null : this.vorher
    this.vorher = t
    if (offen && this.punkte === a.ziel) this.melde?.(a.meldung)
  }

  ende(art = 'normal') {
    if (!this.treffer) return
    const { raum, treffer, serie, wechsel } = this
    this.buch.letzte = { raum, art: arten.includes(art) ? art : 'normal', treffer, serie, wechsel }
  }
}
