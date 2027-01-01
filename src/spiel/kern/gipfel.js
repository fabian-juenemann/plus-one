/**
 * Oberhalb der alten drei Schwellen zählt das Stück, in dem geschrieben wird.
 * Eine Phrase ist acht Takte tatsächlich bespielter Musik. Beim Lesen, im
 * Halt und bei Pausen bleibt der Rest stehen. Kein Fortschritt durch Warten.
 */
const PHRASE = 32, FELD = 40
const begrenze = (x, a, b) => Math.min(b, Math.max(a, x))
const wert = (x, fallback = 0) => Number.isFinite(x) && x >= 0 ? x : fallback
const anteil = (x, fallback) => x >= 0 && x <= 1 && Number.isFinite(x) ? x : fallback

/** Für den Ruf der Menge: die letzte geschlossene Silhouette eines Worts.
 * Breite Griffe bleiben breit. Sehr lange Wörter passen gefaltet in einen Takt. */
export class LetztesWort {
  constructor() {
    this.aktuell = new Float32Array(64)
    this.schritte = new Float32Array(7)
    this.anzahl = this.n = this.dauer = 0
    this.falsch = false
  }
  neu() { this.n = 0; this.dauer = 0; this.falsch = false }
  taste(e, schlaege) {
    if (!e.richtig || e.still || e.geschenkt) this.falsch = true
    if (!e.richtig) return
    if (e.zeichen !== ' ') {
      if (this.n) this.dauer += schlaege
      if (this.n < this.aktuell.length) this.aktuell[this.n++] = this.dauer
      else this.aktuell[this.n - 1] = this.dauer
    }
    if (!e.wortEnde && e.zeichen !== ' ') return
    if (!this.falsch && this.n > 0) {
      let m = 1, n = 0, alt = -1
      while (this.aktuell[this.n - 1] / m > 3.6) m *= 2
      // Auch bei längeren Wörtern gehören der erste und letzte Anschlag
      // dazu. Plätze aus dem ganzen Wort statt nur der ersten Silbe.
      const plaetze = Math.min(this.schritte.length, this.n)
      for (let i = 0; i < plaetze; i++) {
        const aus = plaetze < 2 ? 0 : Math.round(i * (this.n - 1) / (plaetze - 1))
        const s = .5 * Math.round(2 * this.aktuell[aus] / m)
        if (s !== alt) { this.aktuell[n++] = s; alt = s }
      }
      if (n > 0) { for (let i = 0; i < n; i++) this.schritte[i] = this.aktuell[i]; this.anzahl = n }
    }
    this.neu()
  }
}

/** Schwellen als Quantile der eigenen Phrasen, getrennt vom kurzen Fenster
 * der Finger. Erst vor einem neuen Lauf übernimmt die Leiter die Werte. */
export class Gipfel {
  constructor(profil, roh) {
    this.sauber = new Float32Array(FELD); this.fliessend = new Float32Array(FELD)
    this.sortiert = new Float32Array(FELD)
    this.zahl = 0
    if (Array.isArray(profil?.phrasen)) for (const p of profil.phrasen.slice(-FELD)) {
      if (Array.isArray(p) && p.length === 2) this.#merke(anteil(p[0], .9), anteil(p[1], .64))
    }
    // Je mehr Vergleichsphrasen vor dem Abend vorliegen, desto weniger
    // Sicherheitsabstand braucht die Schätzung für unbekannte Hände.
    // Eine Wiederaufnahme behält den Wert des Abends.
    this.belegt = anteil(roh?.belegt, Math.min(1, this.zahl / FELD))
    this.spielraum = anteil(roh?.spielraum, 0)
    this.rein = anteil(profil?.rein, 1); this.weich = anteil(profil?.weich, .717)
    this.gipfel = Number.isSafeInteger(roh?.gipfel) && roh.gipfel > 0 ? roh.gipfel : 1
    this.hoch = Number.isSafeInteger(roh?.hoch) ? Math.max(this.gipfel, roh.hoch) : this.gipfel
    this.lampen = Math.min(4, Math.floor(wert(roh?.lampen)))
    this.gut = Math.min(9, Math.floor(wert(roh?.gut))); this.lose = !!roh?.lose; this.rette = roh?.rette === this.gipfel + 1 ? roh.rette : 0
    this.beat = Math.min(PHRASE, wert(roh?.beat)); this.ruhig = Math.min(this.beat, wert(roh?.ruhig))
    this.n = wert(roh?.n); this.fehler = wert(roh?.fehler); this.summe = wert(roh?.summe)
    this.frei = !!roh?.frei; this.allein = !!roh?.allein
    this.geloest = false; this.wort = new LetztesWort()
  }
  #merke(a, b) {
    const i = this.zahl++ % FELD
    this.sauber[i] = a; this.fliessend[i] = b
  }
  #messen() {
    // Sauberer als sonst genügt. Bei einer sehr
    // sicheren Hand bindet die obere Gruppe bei 100 %. Dann entscheidet
    // die Zeitspur. Keine doppelte Belohnung für ein und dieselbe Phrase.
    const n = Math.min(FELD, this.zahl)
    if (n < 5) return
    const l = this.sortiert
    l.set(this.sauber); l.sort()
    const rein = l[FELD - n + Math.floor(n * .80)]
    this.rein += begrenze(rein - this.rein, -.065, .035)
    let m = 0
    l.fill(2)
    for (let i = 0; i < n; i++) if (this.sauber[i] <= this.rein + .0001) l[m++] = this.fliessend[i]
    l.sort()
    const stelle = Math.min(m - 1, Math.max(0, Math.round(n * (.60 + .025 * this.belegt)) - 1))
    const b = stelle < 0 ? 1 : (l[stelle] + l[Math.min(m - 1, stelle + 1)]) / 2
    const k = Math.min(1, n / 23)
    this.weich += begrenze((b - this.weich) * k, -.036, .019)
  }
  #leer() { this.geloest = false; this.beat = this.ruhig = this.n = this.fehler = this.summe = 0 }
  setze(stufe) {
    const vor = this.gipfel; this.gipfel = stufe; this.hoch = Math.max(this.hoch, stufe)
    if (stufe >= 8) this.spielraum = 0
    if (stufe >= 4 && vor < 4) {
      this.#messen(); this.#leer()
      this.lose = false; this.gut = this.rette = 0
    }
  }
  get ziel() {
    if (this.rette > this.gipfel) return 1
    return this.gipfel === 4 ? 2 : this.gipfel === 5 ? 4 : this.gipfel === 6 ? 6 : this.gipfel === 7 ? 9 : 6 + this.gipfel % 4
  }
  get anteil() { return Math.min(.999, (this.gut + this.beat / PHRASE) / this.ziel) }
  get bis() { return (this.ziel - this.gut) * PHRASE - this.beat }
  /** Gibt nur am Phrasenende eine Bewegung zurück. 2 ist eine Rettung. */
  taste(e, ds, f, platz = true) {
    this.neu = false; this.abgeschlossen = false
    this.wort.taste(e, ds)
    if (e.erster && !(e.still && e.richtig)) {
      this.beat += ds
      this.n++
      if (!e.richtig) { this.fehler++; if (this.bis <= 5) this.geloest = true }
      else if (f.an && !f.luecke) this.ruhig += ds
      this.summe += e.richtig ? f.gleich : .28
    }
    if (this.beat + 1e-8 < PHRASE || e.still || !e.richtig || !e.erster || !this.n) return 0
    const a = 1 - this.fehler / this.n, b = this.summe / this.n
    this.abgeschlossen = true
    const gut = a > this.rein + .0001 || b > this.weich - this.spielraum + .0001 || a === 1 && b > .96
    const ab = this.gipfel >= 4 && !gut && this.lose
    // Kurze Phrasen sind gröber aufgelöst. Bei vielen Anschlägen
    // muss die Hand zusätzlich ihr eigenes übliches Maß treffen.
    // Eine Abstiegsphrase beendet den Fluss und vergibt keine Lampe.
    const anteil = this.n / (this.n + 4 * (f.wort || 5))
    const fluss = .56 + .32 * anteil * this.rein
    if (!ab && platz && f.an && !f.luecke && this.ruhig >= fluss * this.beat && this.lampen < 4) { this.lampen++; this.neu = true }
    const rest = Math.max(0, this.beat - PHRASE) % PHRASE
    this.#merke(a, b); this.#leer(); this.beat = rest
    if (this.gipfel < 4) return 0
    if (gut) {
      this.lose = false
      if (++this.gut < this.ziel) return 0
      this.gut = 0
      const art = this.rette > this.gipfel ? 2 : 1
      this.rette = 0
      return art
    }
    this.rette = 0
    if (!this.lose) { this.lose = true; return 0 }
    // Beim Abstieg endet der Versuch. Wenige eigene Abstände pro
    // Phrase ergeben am ersten Abend ein breiteres Vertrauensband.
    // Es wird nur zwischen Versuchen geändert und endet an der Acht.
    if (this.hoch < 8 && f.streuung > 0 && f.abstand > 0) {
      this.spielraum = Math.min(.72 * f.streuung, this.spielraum +
        (1 - this.belegt) * f.streuung * f.abstand / 18000)
    }
    this.lose = false; this.rette = this.gipfel; this.gut = 0
    return -1
  }
  profil() {
    const phrasen = []
    for (let i = Math.max(0, this.zahl - FELD); i < this.zahl; i++)
      phrasen.push([Math.round(this.sauber[i % FELD] * 1000) / 1000, Math.round(this.fliessend[i % FELD] * 1000) / 1000])
    return { phrasen, rein: this.rein, weich: this.weich }
  }
  alsJSON() {
    const { gipfel, hoch, lampen, gut, lose, rette, beat, ruhig, n, fehler, summe, frei, allein } = this
    return { gipfel, hoch, lampen, gut, lose, rette, beat, ruhig, n, fehler, summe, frei, allein, belegt: this.belegt, spielraum: this.spielraum }
  }
}
