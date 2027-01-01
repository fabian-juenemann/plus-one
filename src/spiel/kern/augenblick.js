import { RECHT } from './rechte.js'
import { NACH } from './handruhe.js'
import { SONNENWECHSEL } from '../licht/sunrise.js'

// Eigene Treffer, Abstand der Einsätze in Schlägen, Variante mit einer
// eigenen Antwort auf den Drop. Der erste Groove bleibt immer eine Chance.
// Keine zusätzliche Aufgabe für die Hände und keine Zeitgrenze fürs Tippen.
const ORTE = {
  barn:        [8, 4, 0], // erst nach der Einführung, vor dem Sonnenaufgang
  'elise-yard':    [6, 4, 2], // unter dem Dach, vor dem großen Hofbild
  'elise-indoor':  [7, 4, 2], // die zweite Etage kann aus der Eins auftauchen
  waterbridge:     [6, 4, 0], // die Ruheplatte und die Dämmerung bleiben frei
  kstreet:        [6, 4, 0], // die gespielte Eins gehört dem Strobo
  housegarden:  [7, 8, 0], // Zeit für den Weg vom Fenster zur Fransenlampe
  rombus:         [8, 8, 2], // die zweite Variante antwortet auf die Kick
  kisskat:        [6, 4, 1], // zuerst die Hand, danach die beiden Seiten
  trezor:        [7, 8, 0], // den Keller erst im laufenden Bass aufziehen
  globe:        [6, 4, 2], // Stäbe auf der Eins, Tür im freien Groove
  berghall:      [8, 8, 0], // vor der ersten Traverse Platz für Dunkelheit
  sunrise:   [8, 8, 0]  // hinter den vollständig offenen Jalousien
}

const DAUER = 32
const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
// Der allgemeine Einstiegsschutz der 25-Minuten-Karten ist hier zu lang.
// Die konkrete Einführung, die Gastkarte und verdeckte Bilder prüft das Spiel.
const BELEGT = RECHT.wechsel | RECHT.pause | RECHT.messung | RECHT.takt |
  RECHT.moment | RECHT.handruhe | RECHT.schlag | RECHT.leiter
const frei = m => m === 'groove' || m === 'rollen'
const fremdePlatte = r => r?.karte?.name === 'handruhe' || r?.karte?.name === 'vier' ||
  r?.karte?.name === 'plattenende' || r?.eintrag?.frei || r?.eintrag?.freispiel ||
  r?.ablauf?.includes('groove.frei') || r?.ablauf?.includes('break.frei')

function sonnig(z, s, ende) {
  const a = z.auf
  if (!a || !(a.zu > ende) || !(s >= a.ab + 32) || !(z.tag >= .999) ||
      !(z.offen?.length >= 6) || z.wolke > .45 || z.sonneZu > .05) return false
  for (let i = 0; i < 6; i++) if (!(z.offen[i] >= 1)) return false
  // Die große Wolke verschiebt die Sonne selbst. Der Schatten der
  // neuen Szene darf weder ihre Anfahrt noch ihren Ausklang verdecken.
  return ende <= a.ab + SONNENWECHSEL - 24 || s >= a.ab + SONNENWECHSEL + 24
}

function staebe(L) {
  if (!L.gruppen || !L.roh) return false
  let licht = 0
  for (let i = 0; i < L.gruppen.length; i++) {
    if (L.gruppen[i].rolle !== 'staebe') continue
    const j = 3 * i
    licht += Math.max(L.roh[j], L.roh[j + 1], L.roh[j + 2])
    if (licht > .08) return true
  }
  return false
}

/** Eine Instanz pro Besuch. Das Spiel merkt die Variante erst am
 * sichtbaren Scheitel. Diese Klasse schreibt weder Profil noch Licht. */
export class Augenblick {
  constructor({ raum, variante, uhr, wahl, aufgedeckt }) {
    Object.assign(this, { raum, variante, uhr, wahl, aufgedeckt })
    this.plan = Object.hasOwn(ORTE, raum) && (variante === 1 || variante === 2) ? ORTE[raum] : null
    this.treffer = this.haende = 0
    // Der Zug am Glas und das Gegenlicht im Regen treffen erst auf +20.
    // In der Bar antwortet der vierte Quader auf +24.
    this.scheitel = raum === 'sunrise' && variante === 1 ? 24 :
      raum === 'housegarden' || raum === 'elise-yard' && variante === 1 ? 20 : 16
    this.freiAb = -Infinity
  }

  taste(e) {
    if (!this.plan || this.gezeigt || e?.richtig !== true || e.geschenkt || e.still ||
        e.maustaste || e.repeat || e.code === 'Enter' || e.code === 'NumpadEnter' ||
        !Number.isInteger(e.finger) || e.finger < 0 || e.finger > 9 ||
        e.hand !== (e.finger < 5 ? 'l' : 'r')) return
    const r = this.wahl?.regie
    if (this.wahl?.pausiert || r?.wartet || r?.raum && r.raum !== this.raum ||
        fremdePlatte(r) || r?.schreiben?.zeile?.messen || r?.wahl?.offen || r?.vorhin?.offen) return
    this.treffer++
    this.hand = e.hand
    this.haende |= e.hand === 'l' ? 1 : 2
  }

  // Nicht nach hinten in die laufende Phrase springen. Eine kurze
  // Toleranz fängt das erste Bild nach der hörbaren Taktgrenze auf.
  #beginn(L, s, z) {
    const eins = z.moment === 'drop'
    if (eins && this.plan[2] !== this.variante || !eins && !frei(z.moment)) return
    const alter = s - z.seit
    if (!(alter >= 0)) return
    const offset = eins ? alter : alter % this.plan[1]
    if (offset > .45) return
    const ab = s - offset
    if (this.raum === 'globe' && this.variante === 1 && !staebe(L)) return
    if (this.raum === 'waterbridge' && z.moment === 'rollen' && this.variante !== 2) return
    const r = this.wahl?.regie, p = r?.geplant, naechste = r?.schlange?.[0]
    if (naechste?.wahl || naechste?.messen || naechste?.gemischt || naechste?.klopfen || naechste?.warm) return
    if (this.raum === 'elise-yard' && this.variante === 1 && z.moment === 'groove') {
      // Zwischen den vier Vergleichszeilen liegen reguläre Sätze. Die
      // Vorschau kennt den nächsten Messsatz oft erst eine Zeile später.
      const t = r?.texte, k = t?.kern, kurz = k?.kurz
      if (k?.lernt && kurz?.stufe != null && t.kurzErlaubt?.()) {
        const n = kurz.zeiten.length
        if (n < 4 ? t.nacht <= .5 : n < 8 && t.nacht >= .7) return
        // Nach der vierten Zeile kann der Groove schon fast vorbei sein.
        if (!p && z.seit + 4 * (r.eintrag?.takte ?? Infinity) < ab + DAUER + 2) return
      }
    }
    // Ein Schlag für die Ankündigung und einer für die Planung. Im Rollen
    // kann der Wechsel noch ungeschrieben sein, solange die Wahl aussteht.
    const bis = p?.schlag ?? (z.moment === 'rollen' && r?.ablauf?.[r.stelle + 1] === 'uebergang'
      ? z.seit + 4 * (r.eintrag?.takte ?? Infinity) : Infinity)
    if (bis < ab + DAUER + 2 && !(eins && p?.nach === 'rollen')) return
    this.an = { ab, art: eins ? 'eins' : 'fenster', hand: this.hand, moment: z.moment, seit: z.seit }
  }

  #platz(L, s, z) {
    const w = this.wahl, r = w?.regie, ende = (this.an?.ab ?? s) + DAUER
    const blitz = L.wortblitz?.schlag
    if (z.ruht || z.handschluss || z.handlauf || z.frei || z.art === 'frei' || z.art === 'vier' ||
        z.art === 'eigen' || z.nochEiner || L.beginn || blitz >= s - 8 && blitz <= s + 4 ||
        L.saal < .98 || L.saalZiel < .98 || w?.pausiert || (w?.belegt?.() & BELEGT) ||
        r?.raum && r.raum !== this.raum || r?.wartet || r?.ruht || r?.naechsterRaum ||
        r?.letzte || r?.wahl?.offen || r?.vorhin?.offen || r?.einschub || r?.grau?.wahl ||
        r?.auslauf?.plan || r?.plattenzeit?.an || r?.eigen || r?.karte?.zweiter ||
        r?.schreiben?.zeile?.messen || fremdePlatte(r)) return false
    // Die Vorankündigung der Regie geht dem Bild um einen Schlag voraus.
    if (r?.moment && r.moment !== z.moment &&
        !(this.an?.art === 'eins' && z.moment === 'drop' && r.moment === 'rollen')) return false
    const war = w?.buch?.frei?.at(-1)
    if (war != null && w.nacht?.gesamt - war < 90) return false
    if (this.raum === 'sunrise') return sonnig(z, s, ende)
    if (z.gipfel || r?.karte?.gipfel) return false
    if (this.raum === 'barn') return z.durch == null && !(z.lampenAus > .12)
    if (this.raum === 'waterbridge') {
      const tag = Math.max(z.tag ?? 0, z.nacht ?? 0)
      const dauer = w?.nacht?.hier?.minuten * 60
      const vor = dauer > 0 ? (this.uhr.zeitFuer(ende) - this.uhr.zeitFuer(s)) / dauer : 0
      return !z.art && tag + vor < .45 && (z.gipfelAb == null || z.gipfelAb < 0) &&
        !(z.himmel?.sonne > 0) && !w?.heute?.has('waterbridge/handruhe') &&
        // Die frühestmögliche Handruhe hat auch vor dem Plattenwechsel Luft.
        !((w?.hand?.sekunden ?? 0) >= .8 * (w?.hand?.nach ?? NACH) - 180)
    }
    return true
  }

  bild(L, s, darf) {
    if (!this.plan || this.gezeigt && !this.an || !Number.isFinite(s)) return null
    const z = L?.zustand
    if (this.raum === 'waterbridge' && (z?.wasserruhe || z?.bogen === 'handruhe' ||
        this.wahl?.regie?.karte?.name === 'handruhe')) this.plan = null
    // Nach einem fremden Bild bleiben zwei Takte Raum, auch wenn erst im
    // Nachklang der sechste eigene Treffer fällt. Die Gastkarte zählt nicht dazu.
    if (z && (z.schlaglicht || z.vier || z.getragen || z.gross > .01 || z.zuege?.grossAnteil > 0 ||
        L.anlage?.abend?.bild || L.anlage?.lampe?.da || L.schlaglicht?.folge ||
        L.aus?.blitz != null || L.aus?.pixel)) this.freiAb = s + 8
    if (!this.an && (this.haende !== 3 || this.treffer < this.plan?.[0])) return null
    if (!this.plan || !z || !darf || s < this.freiAb || L.raum?.name !== this.raum || z.raum !== this.raum ||
        !this.#platz(L, s, z)) {
      if (this.an) this.freiAb = s + 8
      this.an = null
      return null
    }
    if (!this.an) {
      this.#beginn(L, s, z)
      if (!this.an) return null
    }
    const a = this.an, seit = s - a.ab
    const rollen = a.art === 'eins' && z.moment === 'rollen'
    if (seit < 0 || seit >= DAUER || !rollen && (z.moment !== a.moment || z.seit !== a.seit)) {
      this.an = null
      return null
    }
    const p = this.wahl?.regie?.geplant
    const rest = Number.isFinite(p?.schlag) && !(a.art === 'eins' && p.nach === 'rollen') ? p.schlag - s : Infinity
    const staerke = weich(Math.min(seit, DAUER - seit, rest) / 2)
    const q = { raum: this.raum, seit, dauer: DAUER, hand: a.hand, art: a.art,
      staerke, impuls: Math.exp(-3 * (seit % 1)),
      zeit: this.uhr.zeitFuer(s) - this.uhr.zeitFuer(a.ab), variante: this.variante }
    if (!this.gezeigt && seit >= this.scheitel &&
        (this.scheitel === 16 ? staerke > 0 : seit < this.scheitel + 3 && staerke >= .55)) {
      this.gezeigt = true
      this.aufgedeckt?.(q)
    }
    return q
  }
}
