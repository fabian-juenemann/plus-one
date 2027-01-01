/**
 * Wer am Pult steht, drückt den Knopf der Nebelmaschine: nie zufällig, immer auf Phrasen der Musik und auf getippte Wörter.
 * Im Break kriecht der Nebel herein, im Aufbau wird er dichter, kurz vor dem Drop steht der Raum voll. Der Drop reißt ihn mit Licht und Luft auf, dann zieht er ab.
 * Wer Nebel, Rauch, Dunst oder Dampf tippt, bekommt ihn beim letzten Buchstaben.
 * Wo die Maschine steht, sagt bild/nebel.js, die Strömung rechnet engine/engine/stage-fog.js.
 */
const klemm = (x, a = 0, b = 1) => x > a ? x < b ? x : b : a, /* ungültig wird a */ weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
export const NEBELWORT = /^(nebel|rauch|dunst|dampf)(schwaden|wolken?|wand|maschinen?|bank|s|es)?$/i
/** So lange zischt es nach einem Wort, in Schlägen. */
export const STOSS = 5

/** Druck auf den Knopf aus dem Moment allein. a: Schläge seit Beginn des Moments, f: Fortschritt im Aufbau. */
export function knopf(moment, a, f = 0, treibt = false) {
  if (!(a >= 0)) return 0
  switch (moment) {
    case 'ankommen': return a < 6 ? .35 : 0
    case 'groove': case 'rollen': { const p = a % 64; return a >= 32 && p < 4 ? .45 : 0 } // alle 16 Takte ein kurzer Stoß, sonst zieht der Raum leer
    case 'break': return a < 20 ? .30 + .30 * weich(a / 12) : .30
    case 'aufbau': return treibt ? .85 * weich((f - .45) / .4) : .30 + .70 * weich((f - .25) / .45)
    case 'halt': return 1
    case 'drop': return a < 6 ? 0 : .22 // Der Drop reißt auf. Danach nur so viel, dass die Strahlen etwas zu schneiden haben
    default: return 0
  }
}

export class Nebelmaschine {
  constructor({ bus, uhr }) {
    this.stoss = { schlag: -99, k: 0 }; this.maschine = 0; this.riss = 0; this.drop = -1e9
    /** Wie voll der Raum ungefähr steht, 0 bis 1. Kraft des Gegenlichts und wie sehr sich alle Strahlen in den Nebel senken. */
    this.voll = 0; /** so viele der hintersten Köpfe scheinen durch den Nebel zum Pult */ this.hinten = 4; this.gegen = 1.5; this.senken = 1; this.kopf = []; /** true: Der Rechner kommt nicht mit, die Maschine ruht (Nebelwacht in bild/nebel.js). Das Gegenlicht geht mit dem Nebel */ this.aus = false
    const druecke = (schlag, k) => { if (Number.isFinite(schlag)) this.stoss = { schlag, k: klemm(k ?? 1, .4, 1) } }
    bus.hoere('wirkung', e => { if (e.name === 'nebel') druecke(Math.min(e.schlag ?? Infinity, uhr.schlagAmOhr() + 1), e.staerke) })
    bus.hoere('wort', e => { const w = String(e.text ?? '').replace(/[^\p{L}]/gu, ''); if (NEBELWORT.test(w)) druecke(uhr.schlagAmOhr(), e.sauber ? 1 : .75) })
  }
  /**
   * @param z Zustand aus licht.js @param s Schlag am Ohr
   * @param raum aus bild/nebel.js. Mit fuellen: { minuten, hoch, break } füllt sich der Raum über Minuten mit Menge und Energie und zieht im Break ab @param {number} menge 0..1 @param {number} energie 0..1
   * Gibt {maschine 0..1, riss 0..1}: Druck auf den Knopf und wie sehr der Drop den Nebel gerade aufreißt */
  bild(z, s, raum = null, menge = 1, energie = .5) {
    if (!Number.isFinite(s)) return this
    const ds = klemm(s - (this.war ?? s), 0, 2), F = raum?.fuellen; this.war = s
    const a = s - this.stoss.schlag, wort = a >= 0 && a < STOSS ? this.stoss.k * (1 - weich((a - STOSS + 1.5) / 1.5)) : 0, weg = z.raum === 'weg' || z.ruht
    this.maschine = klemm(Math.max(weg ? 0 : knopf(z.moment, s - z.seit, z.fortschritt, z.art === 'treibend'), wort))
    if (F) { // In Elise Indoor ist der Nebel das Merkmal: Er wächst mit der Nacht, nicht mit dem einzelnen Aufbau
      const leise = z.moment === 'break' || weg, ziel = leise ? F.break * F.hoch : F.hoch * klemm(menge) * weich(energie * 1.25), zeit = leise ? 40 : F.minuten * 128 / 2.5
      this.lang = klemm((this.lang ?? 0) + (ziel - (this.lang ?? 0)) * (1 - Math.exp(-ds / (ziel < this.lang && !leise ? zeit * 2 : zeit)))); this.maschine = Math.max(leise ? Math.min(this.maschine, .15) : this.maschine * .6, this.lang, wort); this.riss *= .3
    }
    const d = s - z.letzterDrop; this.riss = !weg && (z.moment === 'drop' || z.moment === 'rollen') && d >= 0 && d < 40 ? Math.exp(-d / 9) : 0
    if (this.aus) { this.maschine = this.lang = 0; this.voll *= Math.exp(-ds / 4) }
    this.voll = klemm(this.voll + ds * (this.maschine / 24 - this.voll * (1 / 90 + this.riss / 14)))
    return this
  }
  /**
   * Nebel sieht man erst gegen Licht. Darum scheinen die hintersten Köpfe durch ihn hindurch zum Pult, die Leute stehen als Umrisse davor,
   * und alle übrigen Strahlen senken sich in den Streifen zwischen Tafel und Menge. Höher verschwinden sie hinter der Tafel.
   * Gibt den Kopf unverändert zurück oder eine eigene Fassung. Das Lichtbuch bleibt unberührt.
   * @param {object} b Kopf aus dem Lichtbuch @param {number[]} o Ort [x, Tiefe, Höhe] @param {number} vor 1 zum Pult, -1 vom Pult weg @param {number} rang 0 ganz hinten @param {{from:number[], size:number[]}} raum aus bild/nebel.js @param farbe der Platte
   */
  strahl(i, b, o, vor, rang, z, s, raum, farbe) {
    const f = this.voll; if (!(f > .01) || raum?.gegenlicht === false || b.ort || b.kegel < 2 && b.staerke > .05 || z.moment === 'halt' || z.raum === 'weg') return b
    const k = this.kopf[i] ??= { farbe: [1, 1, 1], s: -99 }, vorher = s - k.s < 1 && s >= k.s && !(z.moment === 'drop' && s - z.letzterDrop < 1) ? [k.dreh, k.neig, k.kegel, k.staerke, ...k.farbe] : null, zieht = Math.exp(-(s - k.s) / .8); k.s = s; Object.assign(k, { dreh: b.dreh, neig: b.neig, kegel: b.kegel, staerke: b.staerke, gobo: b.gobo, weich: b.weich, schein: b.schein, ort: null })
    for (let c = 0; c < 3; c++) k.farbe[c] = b.farbe[c]
    if (vor < 0) return b // Wer vom Pult weg leuchtet, ist im Nebel kaum zu sehen und behält das Bild des Lichtbuchs
    const hinten = rang < this.hinten; if (hinten) {
      const p = klemm(z.fortschritt), d = s - z.letzterDrop, paar = rang >> 1, sg = o[0] < 0 ? -1 : 1, faechert = z.moment === 'drop' || z.moment === 'rollen'
      const g = this.gegen * weich(f * 1.6) * (z.moment === 'aufbau' ? .34 + 2.0 * p * p : z.moment === 'drop' ? 1.5 * weich((d - 1) / 2) : z.moment === 'rollen' ? 1.1 : z.moment === 'break' ? .32 : .12) * (paar ? .7 : 1)
      const w = faechert ? weich((d - 1) / 2) * klemm(f * 10) : g / (g + b.staerke + 1e-6) // Wer im Lichtbuch dunkel ist, gehört ganz dem Nebel. Im Drop fächern die hintersten vier auf
      const kalt = z.moment === 'break' ? 1 : z.moment === 'aufbau' ? 1 - p : faechert ? 0 : .5, auf = faechert ? .06 + .34 * (.5 + .5 * Math.sin(s * Math.PI / 16 + paar * 1.6)) : (.13 + .11 * Math.sin(s * Math.PI / 32 + paar * 1.9)) * (z.moment === 'aufbau' ? 1 - .6 * p : 1)
      k.w = w; k.staerke = faechert ? b.staerke + (Math.max(g, .5 * b.staerke) - b.staerke) * w : Math.max(b.staerke, g); k.schein = (b.schein ?? 1) * (1 - w) + .25 * w; k.weich = (b.weich ?? .3) * (1 - w) + (faechert ? .7 : .9) * w
      k.kegel = b.kegel + ((faechert ? 5 : z.moment === 'aufbau' ? 9.5 - 2.5 * p : 9.5) - b.kegel) * w; k.dreh = b.dreh + (-sg * auf - b.dreh) * w
      if (!faechert) for (let c = 0; c < 3; c++) k.farbe[c] += (satt(KALT, farbe, kalt, c) - k.farbe[c]) * w
    }
    if (raum) { // So weit kommt der Strahl, bis er an eine Wand oder in die vorderen Reihen kommt. Dort soll er in den Schultern der Leute enden, sonst schwebt sein Licht als Ball über ihnen
      const q = Math.sin(k.dreh), c = Math.cos(k.dreh), rand = q > 0 ? raum.from[0] + raum.size[0] : raum.from[0], quer = Math.abs(q) > .02 ? (rand - o[0]) / q : 99, laengs = c > .05 ? (o[1] - 6) / c : 99
      const weit = klemm(Math.min(quer, laengs), 3, 9), tief = -Math.atan((o[2] - (z.moment === 'drop' || z.moment === 'rollen' ? 1.0 : 1.5)) / weit); const mein = hinten ? k.w ?? 0 : 0
      if (tief < k.neig || mein) k.neig += (tief - k.neig) * Math.max(mein, tief < k.neig ? weich(f * 2) * this.senken : 0)
    }
    if (hinten && vorher) { // Wechselt der Moment, fährt der Kopf hinüber, er springt nicht
      const nach = [k.dreh, k.neig, k.kegel, k.staerke, ...k.farbe].map((x, j) => x + (vorher[j] - x) * zieht); [k.dreh, k.neig, k.kegel, k.staerke] = nach; for (let c = 0; c < 3; c++) k.farbe[c] = nach[4 + c]
    }
    return k
  }
}
const KALT = [.30, .56, 1]
/** Mischt von Kalt zur Farbe der Platte. Halbwegs wäre das grau, darum wird der blasse Anteil abgezogen. */
function satt(a, b, k, c) { const m = [0, 1, 2].map(i => a[i] * k + b[i] * (1 - k)), g = .6 * Math.min(...m), h = Math.max(...m); return (m[c] - g) * h / Math.max(1e-6, h - g) }
