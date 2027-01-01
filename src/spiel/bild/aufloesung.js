import { ResolutionBudget } from '../../salt/engine/budget.js'

const BREITE = 1920
const raster = w => Math.round(w / 16) * 16

// The fixed camera fits inside the window. Only spend pixels on its visible 8:5 area.
export function sichtbreite({ innerWidth: w, innerHeight: h, devicePixelRatio: dpr } = globalThis) {
  if (![w, h].every(v => Number.isFinite(v) && v > 0)) return 1600
  const faktor = Number.isFinite(dpr) && dpr > 0 ? dpr : 1
  const feld = Math.min(w, h * 1.6) * faktor
  return Math.max(640, Math.min(BREITE, Math.ceil(feld / 16) * 16))
}

// The first lighting pass runs before Stage.draw. Use Salt's controller here so
// the guide, projection and main pass all see the same size within each frame.
export class Bildautomatik {
  constructor(fenster = globalThis) {
    this.fenster = fenster
    this._grenze(sichtbreite(fenster))
  }

  _grenze(max) {
    // When already throttled, going fullscreen must not discard the known good size.
    this.breite = this.breite < this.max ? Math.min(this.breite, max) : max
    this.max = this.kandidat = max
    this.budget = new ResolutionBudget({
      target: 30, minScale: Math.min(960, max) / BREITE,
      maxScale: max / BREITE, scale: this.breite / BREITE
    })
    this.neuerRaum()
  }

  neuerRaum() {
    this.budget.clear(true)
    this.warte = 1000
    this.cpu = 0
  }

  bild(jetzt, ms, refresh, laden) {
    if (this.fenster.document?.hidden) {
      this.kandidat = this.max
      this.warte = 500
      this.budget.clear()
      return this.breite
    }
    const max = sichtbreite(this.fenster)
    if (max !== this.kandidat) {
      this.kandidat = max
      this.seit = jetzt
    }
    if (max !== this.max) {
      if (jetzt - this.seit >= 400 && !laden) this._grenze(max)
      return this.breite
    }
    if (laden || !(ms > 0 && ms <= 250)) {
      this.warte = 500
      this.budget.clear()
    } else if (this.warte > 0) {
      this.warte -= ms
    } else {
      this.breite = raster(BREITE * this.budget.sample(ms, 0, this.cpu, refresh))
    }
    return this.breite
  }
}
