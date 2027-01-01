import { tasteFuer } from './tastatur.js'

const finger = c => c === ' ' || /^\p{L}$/u.test(c) ? tasteFuer(c)?.finger : null

export class Fingerruhe {
  constructor() { this.leere() }
  leere() { this.letzte = []; this.dran = null }
  fertig(z, geschenkt) {
    if (z.probe || z.klopfen || z.messen || z.takt || z.platte || z.uebergabe) return
    const l = this.letzte
    let neu = false
    for (let i=0; i<z.text.length; i++) {
      if (geschenkt.has(i) || z.geschenkt?.includes(i)) continue
      const f = finger(z.text[i])
      if (f == null) continue
      l.push(f); neu = true
    }
    if (!neu) return
    if (l.length > 12) l.splice(0, l.length - 12)
    this.dran = null
    if (l.length < 12) return
    const n = [0,0,0,0,0,0,0,0,0,0]
    for (const f of l) if (f !== 4 && f !== 5 && ++n[f] === 7) { this.dran = f; break }
  }
  wunsch() { return this.dran }
  nimm() { const f = this.dran; this.dran = null; return f }
}

function stellen(z, f, schwach) {
  let n = 0, anfang = 0
  const anzahl = schwach.map(() => 0)
  for (let i=0; i<z.text.length; i++) {
    if (z.geschenkt?.includes(i)) continue
    const c = z.text[i], g = finger(c)
    if (g == null) continue
    if (n++ < 8 && g === f) anfang++
    const j = schwach.indexOf(c.toLowerCase())
    if (j >= 0) anzahl[j]++
  }
  return { anfang, anzahl }
}

export function entlaste(finger, wahl, spitze, ausgabe, schwach) {
  if (finger == null || wahl.u.zeilen.length !== 1) return wahl
  const vorher = stellen(ausgabe(wahl.u), finger, schwach)
  if (vorher.anfang <= 2) return wahl
  for (const t of spitze) {
    if (t === wahl || t.u.zeilen.length !== 1 || t.fehlt > wahl.fehlt ||
        t.p < wahl.p - .4 || Math.abs(t.schwer - wahl.schwer) > .12) continue
    const neu = stellen(ausgabe(t.u), finger, schwach)
    if (neu.anfang <= 2 && neu.anzahl.every((n,i) => n >= vorher.anzahl[i])) return t
  }
  return wahl
}
