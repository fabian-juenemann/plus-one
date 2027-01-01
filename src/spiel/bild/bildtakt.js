/**
 * Entscheidet bei jedem Anzeigebild, ob der Raum gezeichnet wird. Gezählt wird nach der Uhr, nicht nach Aufrufen: fällt ein Anzeigebild aus,
 * wartet der Raum nicht noch eins länger, und danach stimmt der Abstand sofort wieder. Kennt die Bildrate der Anzeige nicht vorher, sie wird mitgemessen.
 */
export class Bildtakt {
  constructor(takt = 60) { this.takt = takt; this.ruhe = 1000 / 60; this._alt = -1; this._zuletzt = -1e9; this._kurz = []; this._n = 0 }
  /** @param {number} jetzt Zeitstempel des Anzeigebilds (requestAnimationFrame) in ms @returns {boolean} */
  dran(jetzt) {
    const d = jetzt - this._alt; this._alt = jetzt
    if (d < 0 || d > 1000) { this._zuletzt = jetzt; return true }            // Uhr zurückgesprungen oder lange weg: neu anfangen
    // Dauer eines Anzeigebilds: das untere Viertel der letzten 32 Abstände, damit Ausfälle sie nicht verlängern
    if (d > 3) { this._kurz[this._n++ % 32] = d; if (this._n % 16 === 0) this.ruhe = [...this._kurz].sort((a, b) => a - b)[this._kurz.length >> 2] }
    if (this.takt >= 60 && this.ruhe > 12) { this._zuletzt = jetzt; return true }
    if (jetzt - this._zuletzt < 1000 / this.takt - this.ruhe * .5) return false
    this._zuletzt = jetzt; return true
  }
}
