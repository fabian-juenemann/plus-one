/**
 * Die Kick der Platte bleibt im Aufbau stehen, trocken und ohne Tiefbass, bis zum letzten Schlag vor der Stille.
 * Warum: Der Aufbau dreht der Platte Bass und Trommeln heraus, und alles andere duckt sich auf jeden Schlag. Dort, wo sich alles duckt, war dann nichts. Zehn blinde Durchgänge vermissten den Puls in den letzten zwei Takten (26.12.).
 * Der Klang ist ein Ausschnitt aus der Trommelspur der Platte selbst, dort, wo ihre Kick allein steht (rein). Der Rhythmus ist ihr eigener: Eine gerade Platte bekommt gerade Schläge, eine gebrochene ihren gebrochenen.
 * Schalter: Fehlt musik/kicks.json oder die Platte darin, schweigt er, und alles klingt wie vorher.
 */
import { Regler } from './mischer.js'
import { holeKicks } from './kickkarte.js'
const dB = x => 10 ** (x / 20), klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), LANG = .2, VOR = .004
/** dB am Anfang und am Ende des Aufbaus, und ab welcher Frequenz die Kick hörbar bleibt. Unter 120 Hz soll es vor dem Drop leer sein, sonst ist der Drop danach nicht größer. */
export const PULS = { von: -12, bis: 3, tief: 45, hoch: 100, oben: 400, klick: 2800, klickLaut: 1.5 }
/** Kicks, die fast nur Tiefbass sind, bleiben ohne ihn dünn (Annahme, die Messung dazu war ungültig). Darum erst sanft übersteuern, das macht aus 50 Hz ein Klopfen bei 150 und 250 Hz, und davon nur 100 bis 400 Hz und den Anschlag um 2 bis 4 kHz nehmen. heb in kicks.json gleicht die Platten aus, gerechnet mit genau dieser Kennlinie. */
const DRIVE = 3, KENNLINIE = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(DRIVE * (i / 512 - 1)) / Math.tanh(DRIVE))
/** Das häufigste Muster der Platte mit mindestens drei Kicks. @returns {number[]} Stärke 0 bis 1 je Sechzehntel eines Takts */
export function muster(k) {
  if (!k?.muster?.length) return null; const zahl = k.muster.map(() => 0); for (const t of k.takte) zahl[t]++
  const l = k.muster.map((m, i) => [zahl[i], m]).filter(([, m]) => [...m].filter(c => c !== '0').length >= 3).sort((a, b) => b[0] - a[0]); if (!l.length) return null
  return [...l[0][1]].map(c => c === '0' ? 0 : dB(+c - 9))
}
export class Herzschlag {
  /** @param {{ctx, uhr, ziel: AudioNode, hole?: (p:string)=>Promise<any>}} o */
  constructor({ ctx, uhr, ziel, hole }) {
    Object.assign(this, { ctx, uhr }); this.an = false; this.karte = null; this.quellen = new Set()
    const f = () => { const b = ctx.createBiquadFilter(); b.type = 'highpass'; b.Q.value = -3; b.frequency.value = PULS.tief; return b }, a = f(), b = f(), g = ctx.createGain(); g.gain.value = 0; const band = (type, f, q, laut = 1) => { const k = ctx.createBiquadFilter(), l = ctx.createGain(); k.type = type; k.frequency.value = f; k.Q.value = q; l.gain.value = laut; k.connect(l).connect(g); return k }
    a.connect(b).connect(band('lowpass', PULS.oben, -3)); g.connect(ziel); const w = ctx.createWaveShaper?.(); if (w) { w.curve = KENNLINIE; w.connect(a); w.connect(band('bandpass', PULS.klick, 1.4, PULS.klickLaut)) }
    this.ein = w ?? a; this.filter = [a, b].map(x => new Regler(x.frequency, uhr, { exp: true, wert: PULS.tief })); this.pegel = new Regler(g.gain, uhr, { wert: 0 })
    this.fertig = holeKicks(hole).then(k => { this.karte = k })
  }
  beginne(schlag, stueck) {
    this.ende(schlag); const k = this.karte?.[stueck?.id], m = k?.rein?.length ? muster(k) : null, ton = stueck?.puffer?.schlagzeug; if (!m || !ton) return
    Object.assign(this, { an: true, ton, heb: dB(k.heb ?? 0), rein: k.rein, muster: m, ab: Math.ceil(schlag / 4) * 4, bis: Math.ceil(schlag * 4) / 4, nr: 0, ohne: null }); this.stelle(0)
  }
  /** f: wie weit der Text ist. wartet: 0 bis 1, der Spieler zögert (steigung.js). */
  stelle(f, wartet = 0) { if (!this.an) return; this.pegel.folge(this.heb * dB(PULS.von + (PULS.bis - PULS.von) * klemm(f / .55) - 8 * wartet), .2); for (const r of this.filter) r.folge(PULS.tief * (PULS.hoch / PULS.tief) ** klemm(f / .6), .2) }
  /** Der Text nimmt die Kick weg: Ab diesem Schlag schweigt auch dieser Puls, bis da() ihn wieder erlaubt. */
  weg(ab) { if (!this.an) return; this.ohne = { ab, bis: Infinity }; this.#ab(this.uhr.zeitFuer(ab)) }
  da(bis) { if (this.ohne) this.ohne.bis = bis }
  #ab(t) { for (const e of this.quellen) if (e.t > t - .02) try { e.q.stop(t) } catch {} }
  tick() {
    if (!this.an) return; const jetzt = this.uhr.schlagGeplant(), voraus = jetzt + .5; if (this.bis < jetzt - .5) this.bis = Math.ceil(jetzt * 4) / 4 // nach einem Hänger nichts nachholen
    for (; this.bis < voraus; this.bis += .25) { const w = this.muster[((Math.round((this.bis - this.ab) * 4) % 16) + 16) % 16], o = this.ohne; if (w && !(o && this.bis >= o.ab - 1e-6 && this.bis < o.bis - 1e-6)) this.#kick(this.bis, w) }
  }
  #kick(schlag, staerke) {
    const { ctx } = this, q = ctx.createBufferSource(), g = ctx.createGain(), t = Math.max(ctx.currentTime, this.uhr.zeitFuer(schlag) - VOR); q.buffer = this.ton
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(staerke, t + .002); g.gain.setValueAtTime(staerke, t + LANG * .45); g.gain.linearRampToValueAtTime(0, t + LANG); q.connect(g).connect(this.ein)
    q.start(t, this.rein[this.nr++ % this.rein.length], LANG); const e = { q, t }; this.quellen.add(e); q.onended = () => { q.disconnect(); g.disconnect(); this.quellen.delete(e) }
  }
  /** Der letzte Schlag klingt aus, was danach geplant war, fällt weg. */
  ende(schlag) { if (!this.an) return; this.an = false; const t = this.uhr.zeitFuer(schlag); this.#ab(t); this.pegel.auf(0, schlag + .5, .1) }
}
