/**
 * Fängt Fehler einzelner Teile eines Bildes ab, damit der Rest weiterläuft: Tafel und Anschläge hängen nie an den Leuten oder am Pult.
 * lauf():  Der Teil darf fehlen. Scheitert er GEDULD Bilder hintereinander, bleibt er bis zum nächsten Raum aus.
 * immer(): Ohne den Teil geht es nicht (Licht, Raum, Tafel). Jedes Bild versucht ihn neu, bis er wieder geht, gilt `sonst`.
 * Gemeldet wird je Raum und Teil nur der erste Fehler, sonst füllt ein Fehler je Bild die Konsole und kostet selbst Zeit.
 */
export const GEDULD = 30
export class Schutz {
  constructor(melde = (text, fehler) => console.error(text, fehler)) { this.melde = melde; this.raum = undefined; this.reihe = new Map(); this.gemeldet = new Set() }
  /** Welche Teile in diesem Raum abgeschaltet sind. */
  get aus() { return [...this.reihe].filter(([, n]) => n >= GEDULD).map(([teil]) => teil) }
  neuerRaum(raum) { if (raum !== this.raum) { this.raum = raum; this.reihe.clear(); this.gemeldet.clear() } }
  lauf(teil, fn) {
    const n = this.reihe.get(teil) ?? 0; if (n >= GEDULD) return
    try { const r = fn(); if (n) this.reihe.set(teil, 0); return r } catch (e) { this.reihe.set(teil, n + 1); this.#sag(teil, e) }
  }
  immer(teil, fn, sonst) { try { return fn() } catch (e) { this.#sag(teil, e); return sonst } }
  #sag(teil, e) { if (!this.gemeldet.has(teil)) { this.gemeldet.add(teil); this.melde(`Fehler im Bild, Teil ${teil}, Raum ${this.raum}:`, e) } }
}
