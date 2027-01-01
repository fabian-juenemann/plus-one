/**
 * Saß der Anschlag? Vergleicht, wann eine Taste kam, mit dem, was gerade dran ist. Rein, Zeiten in Millisekunden am Ohr.
 * Taste und Zeit werden getrennt beurteilt. Was knapp daneben liegt, zählt auch. Was gar nichts trifft, bleibt ohne Folgen.
 */
/** So nah am Schlag heißt genau, der Rest heißt weich: ein Anteil des Fensters, aber für niemanden mehr als 55 Millisekunden. */
export const GENAU = .42, HOECHSTENS = 55

export class Urteil {
  constructor() { this.offen = [] }
  /** @param {{t:number, k:string, fenster:number}[]} noten nach Zeit geordnet. fenster: halbe Breite */
  stelle(noten) { this.offen.push(...noten.map(n => Object.assign(n, { griff: false }))); this.offen.sort((a, b) => a.t - b.t) }
  leere() { this.offen.length = 0 }
  /**
   * Eine Taste fiel. mitte: der persönliche Vorlauf, der abgezogen wird.
   * @returns {{note:object, guete:'genau'|'weich'|'griff', d:number}|null} griff: im Takt, aber die falsche Taste. null: hier war nichts dran
   */
  taste(k, t, mitte = 0) {
    let best = null, guete = Infinity
    for (const n of this.offen) { const d = t - mitte - n.t; if (d < -n.fenster) break; if (Math.abs(d) > n.fenster) continue; const g = Math.abs(d) + (n.k === k ? 0 : 1e4); if (g < guete) { guete = g; best = n } }
    if (!best) return null; const d = t - best.t
    if (best.k !== k) { const schon = best.griff; best.griff = true; return schon ? null : { note: best, guete: 'griff', d } }
    this.offen.splice(this.offen.indexOf(best), 1); return { note: best, guete: best.griff || Math.abs(d - mitte) > Math.min(HOECHSTENS, best.fenster * GENAU) ? 'weich' : 'genau', d }
  }
  /** Noten, auf die jetzt keiner mehr kommt. */
  vorbei(t, mitte = 0) { const l = []; while (this.offen.length && t - mitte - this.offen[0].t > this.offen[0].fenster) l.push(this.offen.shift()); return l }
}
