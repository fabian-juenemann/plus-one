/**
 * Wer spielt da? Die eine Stelle für Tempo und Können: Alles, was sich dem Spieler anpasst (Textlängen, Wege, Kombo, Taktspiele), fragt hier und rechnet nichts Eigenes.
 * Gemessen wird an 'taste', über die letzten Minuten des Schreibens, nicht über den Abend: Wer müde oder warm wird, merkt es bald. Pausen zählen nicht.
 * Rein, ohne Uhr und ohne Speicher. Nichts hier ist auf einen bestimmten Menschen eingestellt: Wer unbekannt ist, beginnt in der Mitte (START), und die ersten Anschläge zählen sofort viel.
 */
import { tasteFuer } from './lernen/tastatur.js'

const klemme = (x, a, b) => Math.min(b, Math.max(a, x))
/** Unbekannte: ein mittleres Tempo in Anschlägen je Minute und eine mittlere Genauigkeit */
export const START = { tempo: 110, genau: .93 }
/** Schreibzeit in ms, nach der eine Beobachtung nur noch halb zählt */ export const HALB = 40000
const PAUSE = 6000 // ms: Eine längere Lücke ist keine Schreibzeit. Zehn Anschläge je Minute sind noch Schreiben
const GRENZEN = [10, 900], VORWISSEN = 3, VORWISSEN_GENAU = 12, HALB_GENAU = 150 // Anschläge

/** Buchstaben, die die Hand selbst schreibt. Geschenktes kostet keine Zeit. */
export const eigene = z => typeof z === 'string' ? z.length : z.text.length - (z.geschenkt?.length ?? 0)

export class Spieler {
  /** @param {{bus?, roh?:object|null}} [o] roh: alsJSON() von früher. Es ist nur der Anfangswert, nach ein, zwei Minuten zählt der heutige Abend */
  constructor({ bus = null, roh = null } = {}) {
    this.ms = 0; this.n = 0; this.ok = 0; this.daneben = 0; this.gesamt = 0; this.letzte = null; this.zaehlt = true; this.anfang = { ...START }; this.kennt = false; this.nimm(roh)
    bus?.hoere('zeile-neu', z => { this.zaehlt = !z?.klopfen; this.letzte = null }) // Klopfzeilen haben den Takt der Musik. Die Zeit bis zum ersten Buchstaben ist Lesen und Warten auf das Spiel
    bus?.hoere('taste', e => this.taste(e)); bus?.hoere('lernweg', () => this.#neuerWeg())
  }
  /** Ein Anschlag aus kern/schreiben.js. t in ms */
  taste(e) {
    if (!this.zaehlt || e.geschenkt) return
    if (e.erster && !(e.still && !e.richtig)) { const w = .5 ** (1 / HALB_GENAU); this.ok = this.ok * w + (e.richtig ? 1 : 0); this.daneben = this.daneben * w + (e.richtig ? 0 : 1) }
    if (!e.richtig || e.still) return // Fehler kosten Zeit: Gemessen wird von einem richtigen Buchstaben zum nächsten
    const d = this.letzte === null ? 0 : e.t - this.letzte; this.letzte = e.t; if (!(d > 0) || d > PAUSE) return
    const w = .5 ** (d / HALB); this.ms = this.ms * w + d; this.n = this.n * w + 1; this.gesamt++
  }
  /** Anschläge je Minute, wie sie gerade wirklich vorankommen, samt Zögern und Korrekturen. */
  get tempo() { return klemme((this.n + VORWISSEN) * 60000 / (this.ms + VORWISSEN * 60000 / this.anfang.tempo), ...GRENZEN) }
  /** Anteil der Buchstaben, die beim ersten Versuch stimmen, 0 bis 1. */
  get genau() { return (this.ok + VORWISSEN_GENAU * this.anfang.genau) / (this.ok + this.daneben + VORWISSEN_GENAU) }
  /** So viele richtige Anschläge folgen bei dieser Hand üblicherweise aufeinander, bis einer danebengeht. Höchstens 400. */
  get serie() { const g = this.genau; return Math.round(klemme(g / Math.max(1e-6, 1 - g), 1, 400)) }
  /** Wie gut die Schätzung ist, 0 (nur Annahme) bis 1. Ab .5 darf man sich darauf verlassen, das sind rund 20 Anschläge. */
  get sicher() { return klemme(Math.max(this.gesamt / (this.gesamt + 20), this.kennt ? .5 : 0), 0, 1) }
  /** Noch geschätzt statt gemessen? */
  get geschaetzt() { return this.sicher < .5 }
  /** So viele Sekunden braucht diese Hand für eine oder mehrere Zeilen. */
  sekunden(zeilen) { return [].concat(zeilen).reduce((a, z) => a + eigene(z), 0) * 60 / this.tempo }
  /** So viele Buchstaben schreibt diese Hand in der Zeit, mit Grenzen für das, was noch ein Satz ist und was noch auf die Tafel passt. */
  zeichen(sekunden, von = 0, bis = Infinity) { return klemme(sekunden * this.tempo / 60, von, bis) }
  /** Was man von früher weiß, ist der neue Anfang. Unsinn wird übergangen. @param {{tempo?:number, genau?:number}|null} roh */
  nimm(roh) {
    if (!roh || typeof roh !== 'object') return
    if (Number.isFinite(roh.tempo) && roh.tempo > 0) { this.anfang.tempo = klemme(roh.tempo, ...GRENZEN); this.kennt = true }
    if (Number.isFinite(roh.genau) && roh.genau > 0 && roh.genau <= 1) this.anfang.genau = klemme(roh.genau, .5, .995)
  }
  /** Andere Finger, anderes Tempo: Was eben galt, ist nur noch eine Vermutung. */
  #neuerWeg() { this.anfang = { tempo: this.tempo, genau: this.genau }; this.ms = this.n = this.ok = this.daneben = this.gesamt = 0; this.kennt = false }
  /** Für das Profil dieses Spielers und nach einem Absturz. */
  alsJSON() { return { tempo: Math.round(this.tempo), genau: Math.round(this.genau * 1000) / 1000, serie: this.serie, sicher: Math.round(this.sicher * 100) / 100 } }
}

// Nur für die Zeilenwahl. Weder das Tempo noch die Handruhe lesen diese Fenster.
const SEITEN = ['links', 'rechts']
const mittel = l => {
  const ms = l.filter(x => x > 0).sort((a, b) => a - b)
  if (ms.length < l.length / 2) return null
  return (ms[(ms.length - 1) >> 1] + ms[ms.length >> 1]) / 2
}

export class Handlast {
  constructor() {
    this.bekannt = new Set()
    this.werte = { links: [], rechts: [] }
    this.rest = { links: 0, rechts: 0 }
    this.aktiv = { links: false, rechts: false }
  }
  seite(vor) {
    const l = SEITEN.filter(h => this.rest[h] > (vor === h || vor === 'beide' ? 1 : 0))
    return l.length === 2 ? 'beide' : l[0] ?? null
  }
  zeile(protokoll, modell, leichter) {
    if (!protokoll.length) return
    const neu = { links: 0, rechts: 0 }
    for (const { soll, ok, ms, nurUmschalt } of protokoll) {
      if (nurUmschalt) continue
      const z = soll.toLowerCase(), h = tasteFuer(z)?.hand
      if (!this.werte[h] || !/^\p{L}$/u.test(z) || ms > PAUSE) continue
      if (!this.bekannt.has(z)) {
        if (modell.anzahl(z) < 14 || modell.genau(z) < .9) continue
        this.bekannt.add(z)
      }
      const l = this.werte[h]
      l.push(ok ? ms ?? 0 : -1); neu[h]++
      if (l.length > 320) l.shift()
    }
    for (const h of SEITEN) {
      if (this.rest[h] && (leichter === h || leichter === 'beide')) this.rest[h]--
      const l = this.werte[h]
      if (!neu[h] || l.length < 320 || this.rest[h]) continue
      const alt = l.slice(0, 240), jetzt = l.slice(240)
      const fehler = a => a.reduce((n, x) => n + (x < 0), 0)
      const f = fehler(jetzt), mehr = f >= 3 && 3 * f >= 2 * fehler(alt)
      const a = mehr && mittel(alt), b = a && mittel(jetzt)
      const schwer = !!b && b >= 1.25 * a
      if (schwer && !this.aktiv[h]) this.rest[h] = 6
      this.aktiv[h] = schwer
    }
  }
}
