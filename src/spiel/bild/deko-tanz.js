/**
 * Wie sich Deko bewegt: reine Rechnung aus Schlag, Anschlägen und Motto-Moment, ohne Grafik. Gezeichnet wird in deko.js.
 * M ist die Schnittstelle aus kern/motto.js: M.hand.l/r Schlag des letzten Anschlags je Hand, M.wort und M.sauber letztes Wort, M.zeile Schlag nach der letzten Zeile,
 * M.ab bis M.bis der besondere Moment. Jede Bewegung beginnt mit dem Anschlag und hat ihren Höhepunkt auf dem Raster der Musik.
 */
const klemm = (x, a, b) => Math.min(b, Math.max(a, x)), SCHRITT = 1 / 120
/** Nächster halber Schlag, der noch mindestens `luft` Schläge weg ist. */
const treffer = (s, raster = .5, luft = .16) => Math.ceil((s + luft) / raster) * raster

/** Zwei ausgestopfte Beine: jede Hand tritt ihres. Wer schnell tippt, dem fliegen sie höher. Im besonderen Moment tanzen sie Cancan, solange getippt wird. */
export class Strampeln {
  constructor() { this.bein = { l: { q: 0, v: 0, hoch: 0, bis: -1, mut: 0, alt: undefined }, r: { q: 0, v: 0, hoch: 0, bis: -1, mut: 0, alt: undefined } }; this.neig = 0; this.nv = 0; this.dreh = 0; this.welle = -99; this.zeile = this.wort = undefined }
  tick(M, s, dt, zeit = 0) {
    const B = this.bein, moment = s >= M.ab - .5 && s < M.bis, jetzt = Math.max(M.hand.l ?? -99, M.hand.r ?? -99), tippt = s - jetzt < 2.5 || moment && s < M.ab + 8 // den Drop hat das letzte Wort ausgelöst: acht Schläge tanzen sie davon weiter, bis die nächste Zeile da ist
    for (const [n, seite] of [['l', 0], ['r', 1]]) {
      const b = B[n], h = M.hand[n]; b.mut *= Math.exp(-dt / 1.3)
      if (b.alt === undefined) b.alt = h; else if (h !== b.alt) { b.alt = h; b.mut = Math.min(1, b.mut + .3); if (!moment) { b.hoch = .14 + .5 * b.mut; b.bis = Math.max(b.bis, treffer(s)) } }
      // Cancan: links auf die geraden Schläge, rechts auf die ungeraden, ganz hoch
      if (moment && tippt) { const p = ((s - seite) / 2 + 100000) % 1; if (p > .77 || p < .03) { b.hoch = 1; b.bis = s + .04 } else b.bis = Math.min(b.bis, s) }
    }
    if (this.zeile === undefined) this.zeile = M.zeile; else if (M.zeile !== this.zeile) { this.zeile = M.zeile; if (M.sauber) for (const b of [B.l, B.r]) { b.hoch = Math.max(b.hoch, .62); b.bis = Math.max(b.bis, M.zeile ?? s) } }
    if (this.wort === undefined) this.wort = M.wort; else if (M.wort !== this.wort) { this.wort = M.wort; if (M.sauber) this.welle = s }
    for (let rest = Math.min(dt, .1); rest > 1e-6; rest -= SCHRITT) {
      const h = Math.min(rest, SCHRITT); let stoss = 0
      for (const n of ['l', 'r']) {
        const b = B[n], ziel = s < b.bis ? b.hoch : 0, auf = ziel > b.q, w = auf ? 25 : 10.5, d = auf ? .82 : .42
        b.v += (w * w * (ziel - b.q) - 2 * d * w * b.v) * h; b.q += b.v * h
        if (b.q < -.12) { b.q = -.12; b.v = Math.max(0, b.v) } else if (b.q > 1) { b.q = 1; b.v = Math.min(0, b.v) }
        stoss += (n === 'l' ? 1 : -1) * b.v
      }
      this.nv += (-10.5 * this.neig - .75 * this.nv + stoss * .10) * h; this.neig = klemm(this.neig + this.nv * h, -.075, .075) // am Strick pendelt der Stern gegen den Tritt
    }
    this.dreh = .10 * Math.sin(zeit * .43) + .05 * Math.sin(zeit * .71 + 2) + this.neig * 1.6; return this
  }
}

/** Der Mond am Drahtseil: jede Hand schubst ihn in ihre Richtung. Im besonderen Moment zeigt er seine Rückseite, die Ente tanzt und schnattert mit den Anschlägen. */
export class Mondfahrt {
  constructor({ vorn = 19, hinten = 199 } = {}) { this.vorn = vorn; this.hinten = hinten; this.w = vorn; this.v = 0; this.neig = 0; this.nv = 0; this.alt = null; this.schnabel = -99; this.ruck = 0; this.welle = -99; this.wort = this.zeile = undefined }
  tick(M, s, dt, zeit = 0) {
    const moment = s >= M.ab && s < M.bis, h = M.hand; this.alt ??= { ...h }
    for (const n of ['l', 'r']) if (h[n] !== this.alt[n]) { this.alt[n] = h[n]; this.schnabel = s; if (!moment) this.v += (n === 'l' ? -1 : 1) * 26 * (1 - Math.min(.8, Math.abs(this.w - this.vorn) / 28)); this.nv += (n === 'l' ? 1 : -1) * .035 }
    if (this.wort === undefined) this.wort = M.wort; else if (M.wort !== this.wort) { this.wort = M.wort; if (M.sauber) this.welle = s }
    if (this.zeile === undefined) this.zeile = M.zeile; else if (M.zeile !== this.zeile) { this.zeile = M.zeile; if (M.sauber && !moment) this.v += (this.w >= this.vorn ? 1 : -1) * 30 }
    const ziel = moment ? this.hinten : this.vorn
    for (let rest = Math.min(dt, .1); rest > 1e-6; rest -= SCHRITT) {
      const k = Math.min(rest, SCHRITT), weit = Math.abs(ziel - this.w) > 35, w = weit ? 1.9 : moment ? 3 : 1.5, d = weit ? 1 : moment ? .8 : .22
      this.v += (w * w * (ziel - this.w) - 2 * d * w * this.v) * k; this.w += this.v * k; if (this.w < this.vorn - 27) { this.w = this.vorn - 27; this.v *= -.3 } else if (this.w > this.hinten) { this.w = this.hinten; this.v = Math.min(0, this.v) }
      this.nv += (-9.6 * this.neig - .7 * this.nv) * k; this.neig = klemm(this.neig + this.nv * k, -.05, .05)
    }
    this.tanzt = moment && this.w > this.hinten - 1.2; this.phase = ((s / 2) % 1 + 1) % 1; this.auf = s - this.schnabel < .22; this.dreh = (this.w - this.vorn) * Math.PI / 180 + .02 * Math.sin(zeit * .5); return this
  }
}
