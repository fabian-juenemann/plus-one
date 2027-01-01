/**
 * Die einzige Zeitquelle für alles Musikalische. Rechnet in Schlägen.
 * Das Tempo ist eine Treppe: es ändert sich nur an künftigen Schlägen, die noch niemand geplant hat.
 */
export class Uhr {
  /** @param {{jetzt:()=>number, bpm?:number, start?:number, versatz?:number}} o jetzt = Zeit des AudioContext in Sekunden */
  constructor({ jetzt, bpm = 130, start = 0, versatz = 0 }) {
    this.jetzt = jetzt
    this.versatz = versatz // Sekunden von "in den Ausgang geschrieben" bis "am Ohr"
    this.stufen = [{ schlag: 0, zeit: start, bpm }]
  }
  #stufeSchlag(s) { const a = this.stufen; let i = a.length - 1; while (i > 0 && a[i].schlag > s) i--; return a[i] }
  #stufeZeit(z) { const a = this.stufen; let i = a.length - 1; while (i > 0 && a[i].zeit > z) i--; return a[i] }

  zeitFuer(schlag) { const u = this.#stufeSchlag(schlag); return u.zeit + (schlag - u.schlag) * 60 / u.bpm }
  schlagFuer(zeit) { const u = this.#stufeZeit(zeit); return u.schlag + (zeit - u.zeit) * u.bpm / 60 }
  bpmBei(schlag) { return this.#stufeSchlag(schlag).bpm }
  schlagGeplant() { return this.schlagFuer(this.jetzt()) }
  schlagAmOhr() { return this.schlagFuer(this.jetzt() - this.versatz) }

  /** Nächster Rasterpunkt (0.25 = Sechzehntel, 4 = Takt), der mindestens minVorlauf Sekunden in der Zukunft liegt. */
  naechster(raster, minVorlauf = 0.012) {
    const s = this.schlagFuer(this.jetzt() + minVorlauf)
    return Math.ceil(s / raster - 1e-6) * raster
  }

  /** Neues Tempo ab diesem Schlag. Vergangenes bleibt, spätere Stufen werden ersetzt. */
  setzeTempo(schlag, bpm) {
    const zeit = this.zeitFuer(schlag)
    while (this.stufen.length > 1 && this.stufen.at(-1).schlag >= schlag) this.stufen.pop()
    if (this.stufen.at(-1).schlag >= schlag) this.stufen.pop()
    this.stufen.push({ schlag, zeit, bpm })
    if (this.stufen.length > 64) this.stufen.splice(0, 32)
  }

  /** Schläge nach diesem, an denen schon ein Tempowechsel feststeht. */
  wechselNach(schlag) { return this.stufen.filter(s => s.schlag > schlag).map(s => s.schlag) }

  /** Weicher Tempowechsel in Taktstufen. Liefert die Schläge, an denen sich etwas ändert. */
  gleite(abSchlag, bpm, takte = 32) {
    const von = this.bpmBei(abSchlag), punkte = []
    for (let i = 1; i <= takte; i++) {
      const s = abSchlag + (i - 1) * 4
      this.setzeTempo(s, von + (bpm - von) * i / takte); punkte.push(s)
    }
    return punkte
  }
}
