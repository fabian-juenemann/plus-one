/**
 * Was erst mit dem Drop dazukommt: offenes Blech und Rassel über dem Stück. Der Groove davor hat das nicht, darum geht der Raum auf.
 * Selbst gerechnet, ohne fremde Klänge. Das Muster wechselt mit jedem Drop, damit keiner klingt wie der davor.
 */
import { Regler } from './mischer.js'
const dB = x => 10 ** (x / 20)
/** Je Sechzehntel eines Takts die Stärke: b Becken, r Rassel. */
export const MUSTER = [
  { b: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], r: [.3, .2, .5, .2, .3, .2, .5, .25, .3, .2, .5, .2, .3, .25, .5, .35] },
  { b: [.45, 0, 1, 0, .45, 0, 1, 0, .45, 0, 1, 0, .45, 0, 1, .3], r: [0, .3, 0, .5, 0, .3, 0, .5, 0, .3, 0, .5, 0, .3, .3, .5] },
  { b: [0, 0, 1, 0, 0, .35, .8, 0, 0, 0, 1, 0, .35, 0, .8, 0], r: [.5, 0, .25, .4, .5, 0, .25, .4, .5, 0, .25, .4, .5, .2, .3, .5] }
]
export class Zugabe {
  constructor({ ctx, uhr, mischer }) {
    Object.assign(this, { ctx, uhr }); this.an = false; this.nr = -1; this.bis = 0
    const laut = ctx.createGain(); laut.gain.value = 0; laut.connect(mischer.summe); this.pegel = new Regler(laut.gain, uhr, { wert: 0 }); this.ziel = laut
    this.becken = [0, 1].map(i => this.#blech(.42, 7 + i)); this.rassel = [0, 1, 2].map(i => this.#koerner(.075, 31 + i))
  }
  #puffer(sek, saat, fn) { const r = this.ctx.sampleRate, n = Math.round(sek * r), b = this.ctx.createBuffer(2, n, r); let s = saat * 7919; const z = () => (s = s * 16807 % 2147483647) / 1073741823.5 - 1; for (let c = 0; c < 2; c++) fn(b.getChannelData(c), r, n, z, c); return b }
  /** Becken: viele unharmonische Töne, durch Rauschen aufgeraut, nur die Höhen bleiben. */
  #blech(sek, saat) {
    return this.#puffer(sek, saat, (d, r, n, z, c) => {
      const f = Array.from({ length: 14 }, (_, i) => 3100 * (1 + i * .273 + .05 * z())), ph = f.map(() => z() * 3); let a = 0, b = 0
      for (let i = 0; i < n; i++) { const t = i / r; let x = 0; for (let k = 0; k < f.length; k++) x += Math.sin(6.28318 * f[k] * t + ph[k]) * Math.exp(-t * (6 + k * .8)); x = x / 9 + z() * .55 * Math.exp(-t * 11); const h = x - a; a += h * .45; const g = h - b; b += g * .3; d[i] = g * Math.min(1, t / .0008) * Math.exp(-t * 4.5) * Math.min(1, (n - 1 - i) / 900) * .5 }
    })
  }
  #koerner(sek, saat) { return this.#puffer(sek, saat, (d, r, n, z) => { let a = 0; for (let i = 0; i < n; i++) { const t = i / r, x = z(), h = x - a; a += h * .6; d[i] = h * Math.min(1, t / .012) * Math.exp(-Math.max(0, t - .012) * 60) * Math.min(1, (n - 1 - i) / 700) * .35 } }) }
  beginne(schlag) { this.nr++; this.muster = MUSTER[this.nr % MUSTER.length]; this.an = true; this.von = schlag; this.bis = schlag; this.pegel.auf(1, schlag) }
  /** Geht in `dauer` Schlägen weg. */
  ende(schlag, dauer = 0) { if (!this.an) return; this.an = false; this.pegel.auf(0, schlag, dauer) }
  #schlag(puffer, s, pegel, rate) { const q = this.ctx.createBufferSource(), g = this.ctx.createGain(); q.buffer = puffer; q.playbackRate.value = rate; g.gain.value = pegel; q.connect(g).connect(this.ziel); q.start(this.uhr.zeitFuer(s)); q.onended = () => { q.disconnect(); g.disconnect() } }
  tick() {
    if (!this.an) return; const voraus = this.uhr.schlagGeplant() + .5
    if (this.bis < voraus - 1) this.bis += Math.ceil((voraus - .5 - this.bis) * 4) / 4 // nach einem Hänger nicht nachholen, sonst knallt alles auf einmal
    while (this.bis < voraus) {
      const i = Math.round((this.bis - this.von) * 4), p = i % 16, takt = Math.floor(i / 16), b = this.muster.b[p], r = takt >= 4 ? this.muster.r[p] : 0 // die Rassel kommt erst nach vier Takten: noch eine Steigerung
      if (b) this.#schlag(this.becken[(i >> 1) & 1], this.bis, dB(-7) * b, 1 + .015 * Math.sin(i)); if (r) this.#schlag(this.rassel[i % 3], this.bis, dB(-9) * r, 1 + .04 * Math.sin(i * 2.1))
      this.bis += .25
    }
  }
}
