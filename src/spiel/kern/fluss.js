/**
 * Zeitmaß einer Hand. Der Speicher enthält Häufigkeiten, keine Sätze.
 * Mediane in kleinen logarithmischen Klassen, auf etwa 3 % genau.
 * Auf jedem Anschlag fällt das älteste Stück hinten wieder heraus.
 */
import { tasteFuer } from './lernen/tastatur.js'

const BIN = .06, B = 98, MITTE = 40, W = 81, LANG = 4096, FENSTER = 128
const MINUTE = 60000, ZEHN = 10 * MINUTE
const faktoren = [.94, 1, 1.18, 1.05, 1.43, 1.36, 1.65, 1.16].map(x => Math.log(x) / BIN)
const abstaende = Float64Array.from({ length: B }, (_, i) => 20 * Math.exp(i * BIN))
const geschwindigkeit = Float64Array.from({ length: W }, (_, i) => Math.exp((i - MITTE) * BIN))
const log = x => Math.log(x / 20) / BIN
const ms = i => 20 * Math.exp(i * BIN)
const klasse = x => Math.max(0, Math.min(B - 1, Math.round(x)))
const mass = (x, sonst = 0) => Number.isFinite(x) && x >= 0 ? x : sonst
const passend = x => x >= 35 && x <= 5000 && Number.isFinite(x)
const umlaut = z => z === 'ä' || z === 'ö' || z === 'ü' || z === 'Ä' || z === 'Ö' || z === 'Ü' || z === 'ß'
const gross = z => z >= 'A' && z <= 'Z' || z === 'Ä' || z === 'Ö' || z === 'Ü'

export function griffart(vor, z, a, b) {
  if (z === ' ') return 3
  if (umlaut(z)) return gross(z) || gross(vor) ? 6 : 5
  if (gross(z)) return 4
  if (vor === ' ' || gross(vor)) return 7
  if (a === b) return 2
  return (a < 5) === (b < 5) ? 1 : 0
}

/** Zehn Minuten für die acht Griffe, alle zusammen und die übliche Streuung. */
class Griffe {
  constructor(roh) {
    this.wert = new Float64Array(10)
    this.anzahl = new Uint16Array(10)
    this.bis = new Uint16Array(10)
    this.mitte = new Int16Array(10)
    this.h = new Uint16Array(B * 10)
    this.zeit = new Float64Array(LANG)
    this.art = new Uint8Array(LANG)
    this.wie = new Uint8Array(LANG)
    this.streu = new Uint8Array(LANG)
    this.anfang = this.ende = 0
    this.start = new Float64Array(9)
    for (let i = 0; i < 9; i++) if (passend(roh?.[i])) this.start[i] = log(roh[i])
    this.alt = roh?.[9] > .04 && roh[9] < 1 ? roh[9] : .22
  }
  #buche(a, v, mal) {
    const offset = B * a, h = this.h, n = this.anzahl[a] += mal
    h[offset + v] += mal
    let m = this.mitte[a], links = this.bis[a] + (v <= m ? mal : 0)
    const halb = (n + 1) >> 1
    if (!n) { this.bis[a] = 0; return }
    while (links < halb) links += h[offset + ++m]
    while (links - h[offset + m] >= halb) links -= h[offset + m--]
    this.mitte[a] = m; this.bis[a] = links; this.wert[a] = m
  }
  merke(zeit, art, wert, streu) {
    let v = this.anfang
    while (v < this.ende && (this.zeit[v & 4095] < zeit - ZEHN || this.ende - v >= LANG)) {
      const i = v++ & 4095
      this.#buche(this.art[i], this.wie[i], -1)
      this.#buche(8, this.wie[i], -1); this.#buche(9, this.streu[i], -1)
    }
    this.anfang = v
    const i = this.ende++ & 4095
    this.zeit[i] = zeit; this.art[i] = art; this.wie[i] = wert; this.streu[i] = streu
    this.#buche(art, wert, 1); this.#buche(8, wert, 1); this.#buche(9, streu, 1)
  }
  get mad() { return this.anzahl[9] >= 32 ? Math.max(.095, this.wert[9] * BIN) : this.alt }
  get takt() { return this.anzahl[8] ? this.wert[8] : this.start[8] }
  mitteFuer(a) {
    const n = this.anzahl[a]
    if (n >= 5) return this.wert[a]
    const vor = this.start[a] || this.takt + faktoren[a]
    return n ? vor + (this.wert[a] - vor) * n / 5 : vor
  }
  profil() {
    const l = []
    for (let i = 0; i <= 8; i++) l.push(Math.round(ms(this.anzahl[i] ? this.wert[i] : this.start[i])))
    l.push(this.mad)
    return l
  }
}

/** Die letzten mindestens 24 gemessenen Abstände und vier Wörter.
 * Die Verteilung wandert als Ganzes mit, wenn die Hand schneller wird. */
class Fenster {
  constructor() {
    this.werte = new Uint8Array(FENSTER); this.enden = new Uint8Array(FENSTER)
    this.h = new Uint8Array(W); this.woerter = this.n = this.nr = 0
    this.anteil = this.mad = this.mitte = 0
    this.rang = MITTE; this.links = 0
  }
  dazu(u, ende, normal) {
    const i = this.nr++ & 127
    if (this.n === FENSTER) this.#weg(i)
    const v = Math.max(0, Math.min(W - 1, MITTE + Math.round(u / BIN)))
    if (v <= this.rang) this.links++
    this.h[v]++; this.werte[i] = v; this.enden[i] = +ende
    this.woerter += +ende; this.n++
    while (this.n > 24) {
      const alt = (this.nr - this.n) & 127
      if (this.woerter - this.enden[alt] < 4) break
      this.#weg(alt)
    }
    const m = (this.n + 1) >> 1
    // Nur über die wenigen Klassen gehen, um die der Median wandert.
    let j = this.rang, l = this.links
    while (l < m) l += this.h[++j]
    while (l - this.h[j] >= m) l -= this.h[j--]
    this.rang = j; this.links = l
    let r = 0, q = this.h[j]
    while (q < m) { r++; q += (this.h[j - r] || 0) + (this.h[j + r] || 0) }
    this.mitte = (j - MITTE) * BIN; this.mad = r * BIN
    // Nur die lange Seite kann ein Stocken sein. Ein plötzlich flinker
    // Finger zählt nie als Fehler.
    const grenze = Math.min(W - 1, j + Math.max(4, Math.round(normal * 2.45 / BIN)))
    for (let a = j + 1; a <= grenze; a++) l += this.h[a]
    this.anteil = l / this.n
  }
  #weg(i) { if (this.werte[i] <= this.rang) this.links--; this.h[this.werte[i]]--; this.woerter -= this.enden[i]; this.n-- }
}

/** Eine Engstelle muss sich wiederholt zeigen. Pro Paar nur die erste
 * deutliche Lösung. Feste Plätze mit begrenzter Sondierung. */
class Knoten {
  constructor(alt) {
    this.code = new Uint32Array(512); this.n = new Uint16Array(512)
    this.mittel = new Float32Array(512); this.schon = new Uint8Array(512)
    if (Array.isArray(alt)) for (const e of alt.slice(0, 512)) {
      if (!Array.isArray(e) || e.length !== 4 || !e.every(Number.isFinite) || !(e[0] > 0)) continue
      const i = this.#platz(e[0]); if (i < 0) continue
      this.code[i] = e[0]; this.n[i] = e[1]; this.mittel[i] = e[2]; this.schon[i] = +!!e[3]
    }
  }
  #platz(code) {
    let i = (Math.imul(code, 0x9e3779b1) >>> 23)
    for (let j = 0; j < 8; j++, i = (i + 1) & 511) if (!this.code[i] || this.code[i] === code) return i
    return -1
  }
  probe(vor, z, u) {
    if (!vor || vor === ' ' || z === ' ') return false
    const code = vor.charCodeAt(0) * 65536 + z.charCodeAt(0), i = this.#platz(code)
    if (i < 0) return false
    const n = this.n[i], war = this.mittel[i]
    const frei = !this.schon[i] && n >= 5 && war >= .23 && u < war - .36 && u < .09
    this.code[i] = code; if (n < 5000) this.n[i]++
    this.mittel[i] += (Math.max(-.8, Math.min(u, 1.1)) - war) / Math.min(n + 1, 14)
    if (frei) this.schon[i] = 1
    return frei
  }
  profil() {
    const l = []
    for (let i = 0; i < 512; i++) if (this.n[i] && (this.schon[i] || this.mittel[i] >= .14))
      l.push([this.code[i], this.n[i], Math.round(1000 * this.mittel[i]) / 1000, this.schon[i]])
    return l
  }
}

export class Fluss {
  constructor(profil, roh) {
    this.griffe = new Griffe(profil?.griffe); this.knoten = new Knoten(profil?.paare)
    this.fenster = new Fenster()
    this.dauer = mass(roh?.dauer); this.laengste = Math.max(this.dauer, mass(roh?.laengste))
    this.an = roh?.an === true; this.wort = Math.min(14, Math.max(1, mass(profil?.wort, 5)))
    this.abstand = passend(profil?.griffe?.[8]) ? profil.griffe[8] : 540
    this.boden = this.abstand; this.streuung = this.griffe.mad
    this.ein = this.aus = this.luecke = 0
    this.gleich = .7; this.glatt = false; this.paar = false
    this.neu()
  }
  neu() { this.vor = null; this.finger = -1; this.rein = false }
  ende() { this.an = false; this.ein = this.aus = this.dauer = this.luecke = 0 }
  /** Bei einem Fehler bleiben drei passende Abstände für die Rückkehr.
   * Wiederholungen und die geschenkte Korrektur liefern keine Beobachtung. */
  taste(e, d, zeit) {
    this.paar = this.zurueck = false
    if (!e.erster || e.still && e.richtig) {
      this.vor = e.richtig ? e.zeichen : null
      this.finger = e.finger ?? tasteFuer(this.vor)?.finger ?? -1
      this.rein = false
      return
    }
    if (!e.richtig) {
      this.rein = this.glatt = false
      if (this.an && !this.luecke) { this.luecke = 3; return }
      this.ende(); return
    }
    const z = e.zeichen, finger = e.finger ?? tasteFuer(z)?.finger ?? -1
    const ende = e.wortEnde ?? (z === ' ')
    if (ende && e.wortLaenge > 0) this.wort += (Math.min(14, e.wortLaenge) - this.wort) * .06
    if (z && d > 30 && d < 5000 && this.vor != null) {
      const G = this.griffe, f = this.fenster, a = griffart(this.vor, z, this.finger, finger)
      const bin = log(d), u = G.takt ? (bin - G.mitteFuer(a)) * BIN : 0
      // Seltene Griffe bekommen Zeit, bis es für sie eigene Beispiele gibt.
      const weich = G.anzahl[a] < 5 && a >= 2 && u > 0 ? Math.max(0, u - .32) : u
      const normal = this.an ? this.streuung : G.mad
      f.dazu(weich, !!ende, normal)
      this.glatt = weich <= f.mitte + Math.max(.28, 2.45 * normal)
      if (this.rein && !this.luecke && G.anzahl[8] > 12)
        this.paar = this.knoten.probe(this.vor, z, (bin - G.takt) * BIN)
      G.merke(zeit, a, klasse(bin), klasse(Math.abs(u) / BIN))
      this.abstand = abstaende[G.takt]
      // Die Grenze wird beim Eintritt eingefroren. Tempo oberhalb davon
      // geht mit keinem Gewicht in das Urteil ein.
      if (!this.an) { this.boden = this.abstand; this.streuung = G.mad }
      const schnell = geschwindigkeit[f.rang] * this.abstand <= this.boden * 1.65
      this.gleich = f.anteil * (.62 + .38 * Math.exp(-f.mad / (.8 * normal)))
      const gut = schnell && f.anteil >= .87 && f.mad <= normal * 1.08 + .016
      if (!this.an) {
        this.ein = gut && f.n >= 20 && f.woerter >= 4 ? this.ein + 1 : 0
        if (this.ein >= 3) { this.an = true; this.dauer = this.aus = 0 }
      } else {
        const stockt = !schnell || f.anteil < .80 || f.mad > normal * 1.46 + .025
        this.aus = stockt ? this.aus + 1 : Math.max(0, this.aus - 1)
        if (this.aus >= 8 || this.luecke && !this.glatt) this.ende()
        else {
          if (this.luecke && !--this.luecke) this.zurueck = true
          this.dauer += Math.min(2500, d)
          this.laengste = Math.max(this.laengste, this.dauer)
        }
      }
    }
    this.vor = z ?? null; this.finger = finger; this.rein = true
  }
  profil() { return { griffe: this.griffe.profil(), paare: this.knoten.profil(), wort: this.wort } }
  alsJSON() { return { an: this.an, dauer: this.dauer, laengste: this.laengste } }
}
