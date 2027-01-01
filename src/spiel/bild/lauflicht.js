/**
 * Die Bahn zieht unter einem festen Ring durch. Alle Abstände gehören dem Ohr, auch beim Einzählen.
 * Nur der Druck auf die Taste und das Licht, das er mitbringt, laufen ab dem Anschlag in Millisekunden.
 */
import { FARBE } from './finger.js'
import { satz } from '../sprachen/aktiv.js'

export const FLAECHE = { x: 320, y: 290, w: 1280, h: 280 } // wie die Tafel, mit ihrem Rand
const LINKS = 160, RECHTS = 1268, RING = 482, SCHLAG = 132, MITTE = 114, KAPPE = 130, KUEHL = '#a4d6ff', DUNKEL = '#101621'
const LOB = ['sitzt', 'genau so', 'im takt', 'läuft'].map(w => satz(w)), DU = satz('jetzt du'), GLEICH = satz('gleich du')
const kasten = (c, x, y, w, h, r = 14) => { c.beginPath(); c.roundRect(x, y, w, h, r) }, kreis = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7) }
const rest = (ms, dauer) => Math.max(0, Math.min(1, 1 - ms / dauer))
export const nurEine = schritte => schritte.every(s => s.k === schritte[0].k)
/** Schläge vor dem Ohr, links davon negativ. Für jede Figur derselbe Maßstab. */
export const platz = b => RING + b * SCHLAG
/** Auch am Rand des Ausschnitts behält eine enge Note ihre Größe. */
export const breite = (l, i, eine = false) => {
  const n = l[i], s = n.s ?? n.b, davor = l[i - 1], danach = l[i + 1]
  return Math.min(eine ? 50 : 64, SCHLAG * Math.min(n.luft ?? 9, davor ? s - (davor.s ?? davor.b) : 9, danach ? (danach.s ?? danach.b) - s : 9) - 5)
}

/** Einmal je Finger malen. Derselbe weiche Fleck trägt auch die Spur und den Lauf über die Bahn. */
function schein(doc, farbe) {
  if (!doc) return null
  const bild = doc.createElement('canvas'); bild.width = bild.height = 64
  const c = bild.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, farbe); g.addColorStop(.45, farbe + '88'); g.addColorStop(1, farbe + '00')
  c.fillStyle = g; c.fillRect(0, 0, 64, 64); return bild
}

export class Lauflicht {
  /** @param {{canvas:HTMLCanvasElement, farben:()=>object}} o farben: wie in tafel.js, je Raum */
  constructor({ canvas, farben }) {
    this.canvas = canvas; this.c = canvas.getContext('2d'); this.farben = farben; canvas.width = FLAECHE.w; canvas.height = FLAECHE.h
    this.schein = FARBE.map(f => schein(canvas.ownerDocument, f)); this.licht = schein(canvas.ownerDocument, '#c2efff')
    this.zuendung = new Map(); this.wort = -1; this.auf()
  }
  auf() {
    this.zuendung.clear(); this.folge = this.spur = 0; this.sauber = null
    this.druck = this.kick = this.aus = this.lob = this.an = -Infinity
  }
  druecke(jetzt) { this.druck = jetzt }
  /** Erst das endgültige Urteil zählt. Einen falschen Griff kann er noch retten. */
  zuende(schlag, jetzt, guete = 'genau') {
    if (guete !== 'verpasst') {
      this.zuendung.set(schlag, jetzt)
      if (this.zuendung.size > 32) this.zuendung.delete(this.zuendung.keys().next().value)
    }
    if (guete !== 'genau' && guete !== 'weich') {
      if (this.folge >= 4) this.aus = jetzt
      this.folge = 0; return
    }
    this.druecke(jetzt)
    const n = ++this.folge
    if (n === 4 || n === 8 || n === 16 || n === 32) this.kick = jetzt
    if (n >= 4) { this.spur = n; if (n === 16) this.an = jetzt }
  }

  /** @param {object|null} b runde.bild() @param {{jetzt:number}} o jetzt: Millisekunden */
  zeichne(b, { jetzt = 0 } = {}) {
    const c = this.c; c.clearRect(0, 0, FLAECHE.w, FLAECHE.h); if (!b) return
    const a = b.bahn, f = this.farben(), l = a.noten
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'
    if (a.sauber != null && a.sauber !== this.sauber) {
      this.sauber = a.sauber; this.lob = jetzt; this.wort = (this.wort + 1) % LOB.length
    }
    // Taktstrich auf der Eins, Gold beim ersten Kreis.
    const bald = a.einsatz != null && a.einsatz > a.jetzt && (b.phase === 'dran' || b.hinweis === DU)
    const einsatz = a.einsatz != null && a.jetzt >= a.einsatz && (!b.hinweis || b.hinweis === DU)
    this.#bahn(a, jetzt); this.#ring(a.jetzt, jetzt) // unter den Buchstaben, damit der Ring keinen durchstreicht
    if (einsatz) { c.fillStyle = '#ffdf91'; c.font = '710 32px Tafel'; c.fillText(DU, RING, 43, 164) }
    // Über dem Ring, abseits der Bahn. Auch drei gleiche Anschläge bleiben einzeln zu sehen.
    if (b.spuren?.length && b.rest > 0) {
      c.save(); c.fillStyle = KUEHL
      b.spuren.forEach((wo, i) => {
        c.globalAlpha = (.85 - .2 * (b.spuren.length - 1 - i)) * Math.min(1, b.rest / 8)
        c.fillRect(platz(wo) - 7, 22 + i * 13, 14, 6)
      })
      c.restore()
    }
    let taste = b.taste ?? l.at(-1), tief = rest(jetzt - this.druck, 175)
    if (taste?.zustand === 'verpasst' || taste?.zustand === 'griff') taste = null
    const eine = nurEine(l)
    for (let i = 0; i < l.length; i++) {
      const n = l[i], vor = n.art === 'vor', seit = a.jetzt - n.s, ms = jetzt - (this.zuendung.get(n.s) ?? -Infinity)
      if (vor && seit >= 0 && seit < .36) { tief = Math.max(tief, rest(seit, .36)); taste = n }
      if (ms < 85 && n.zustand !== 'griff') taste = n
      this.#note(n, platz(-seit), breite(l, i, !n.viele), n.viele || !eine, ms)
    }
    if (taste) this.#kappe(taste, tief)
    const lob = rest(jetzt - this.lob, 960), hinweis = bald ? GLEICH : einsatz ? null : b.hinweis
    if (lob || hinweis) {
      c.fillStyle = lob ? '#fff' : b.phase === 'vor' ? KUEHL : f.an
      c.font = '680 43px Tafel'; c.fillText(lob ? LOB[this.wort] : hinweis, FLAECHE.w / 2, 258, 1240)
    }
  }

  #bahn(a, jetzt) {
    const c = this.c, w = RECHTS - LINKS
    c.save(); kasten(c, LINKS, 4, w, 208, 22); c.clip(); c.fillStyle = '#090f1bd9'; c.fill()
    const spur = this.folge >= 4 ? 1 : rest(jetzt - this.aus, 580)
    if (spur && this.licht) {
      if (this.spur >= 16) { c.globalAlpha = .48 * spur * (1 - rest(jetzt - this.an, 450)); c.drawImage(this.licht, LINKS - 290, 0, w + 580, 228) }
      const h = this.spur >= 8 ? 60 : 26
      c.globalAlpha = .8 * spur; c.drawImage(this.licht, LINKS - 32, MITTE - h / 2, RING - LINKS + 82, h)
    }
    const lauf = rest(jetzt - this.lob, 700)
    if (lauf && this.licht) { c.globalAlpha = .8; c.drawImage(this.licht, RECHTS - (w + 190) * lauf, MITTE - 84, 190, 168) }
    c.fillStyle = KUEHL; c.globalAlpha = .32; c.fillRect(LINKS, MITTE - 1, w, 2)
    for (const t of a.schlaege) {
      const x = platz(t.s - a.jetzt), h = t.eins ? 94 : 70
      c.globalAlpha = t.eins ? .6 : .32; c.fillStyle = KUEHL; c.fillRect(x - (t.eins ? 2 : 1), MITTE - h / 2, t.eins ? 4 : 2, h)
      if (t.zahl) { c.globalAlpha = 1; c.fillStyle = '#fff'; c.font = '740 50px Tafel'; c.fillText(String(t.zahl), x, 51) }
    }
    if (a.anlauf != null) {
      // Noch keine Aufforderung. Fällt das Zählen weg, gehen die Noten genau hier auf.
      this.#grenze(platz(a.anlauf - a.jetzt), false)
      for (const s of a.punkte) { kreis(c, platz(s - a.jetzt), MITTE, 6); c.fill() }
    }
    if (a.einsatz != null) this.#grenze(platz(a.einsatz - a.jetzt), true)
    c.restore()
  }
  #grenze(x, fest) {
    const c = this.c; c.globalAlpha = fest ? 1 : .55; c.fillStyle = fest ? '#ffdf91' : KUEHL
    c.fillRect(x - 3, 56, 6, 116); c.fillRect(x - 3, 56, 30, 5); c.fillRect(x - 3, 167, 30, 5)
  }
  #note(n, x, w, buchstabe, ms) {
    const c = this.c, vor = n.art === 'vor', da = n.zustand === 'genau' || n.zustand === 'weich', genau = n.zustand === 'genau'
    const farbe = vor ? KUEHL : FARBE[n.finger], r = w / 2, blitz = rest(ms, genau ? 270 : 190)
    const rand = Math.max(0, Math.min(1, (x - LINKS) / 55, (RECHTS - x) / 66))
    if (n.zustand === 'verpasst' || n.zustand === 'griff') {
      c.globalAlpha = rand * .55; kreis(c, x, MITTE, r - 2); c.strokeStyle = farbe; c.lineWidth = 3; c.stroke()
      if (n.zustand === 'griff' && ms < 450) {
        const px = Math.min(43, Math.round(w * .77)); c.globalAlpha = rand * rest(ms - 200, 250); c.fillStyle = farbe; c.font = `740 ${px}px Tafel`; c.fillText(n.k.toUpperCase(), x, MITTE + px * .35, w - 6)
      }
      c.globalAlpha = 1; return
    }
    if (da && this.schein[n.finger]) {
      const d = w * (1.9 + blitz); c.globalAlpha = rand * (.68 + .32 * blitz); c.drawImage(this.schein[n.finger], x - d / 2, MITTE - d / 2, d, d)
    }
    c.globalAlpha = rand; kreis(c, x, MITTE, r - 2); c.fillStyle = vor ? DUNKEL : farbe; c.fill()
    if (vor || da) { c.strokeStyle = da || n.zustand === 'vorgemacht' ? '#fff' : farbe; c.lineWidth = 4; c.stroke() }
    if (blitz) {
      c.globalAlpha = rand * blitz; c.fillStyle = '#fff'; kreis(c, x, MITTE, r + (genau ? 9 : 3) * blitz); c.fill()
      c.strokeStyle = farbe; c.lineWidth = (genau ? 8 : 5) * blitz
      kreis(c, RING, MITTE, 46 + (genau ? 42 : 23) * (1 - blitz)); c.stroke()
    }
    c.globalAlpha = rand
    if (buchstabe) { const px = Math.min(43, Math.round(w * .77)); c.fillStyle = vor ? KUEHL : DUNKEL; c.font = `740 ${px}px Tafel`; c.fillText(n.k.toUpperCase(), x, MITTE + px * .35, w - 6) }
    if (n.mit) { c.fillStyle = '#fff'; kreis(c, x, MITTE + 44, 7); c.fill() }
    c.globalAlpha = 1
  }
  #ring(s, jetzt) {
    const c = this.c, r = 42 + 2 * Math.cos(2 * Math.PI * s)
    c.strokeStyle = '#fff'; c.lineWidth = 4; kreis(c, RING, MITTE, r); c.stroke()
    if (this.folge >= 8) { c.strokeStyle = KUEHL; c.lineWidth = 2; kreis(c, RING, MITTE, r + 7); c.stroke() }
    if (this.folge >= 4) {
      c.fillStyle = '#fff'; c.font = `740 ${30 + Math.round(13 * rest(jetzt - this.kick, 245))}px Tafel`; c.fillText(String(this.folge), RING, 202)
    }
  }
  #kappe(n, tief) {
    const c = this.c, farbe = FARBE[n.finger], y = MITTE - KAPPE / 2 + 9 * tief
    c.fillStyle = farbe; c.globalAlpha = .48; kasten(c, 12, MITTE - KAPPE / 2 + 12, KAPPE, KAPPE, 23); c.fill()
    c.globalAlpha = 1; c.fillStyle = DUNKEL; kasten(c, 12, y, KAPPE, KAPPE, 23); c.fill()
    c.fillStyle = c.strokeStyle = farbe; c.globalAlpha = .22 + .36 * tief; c.fill()
    c.globalAlpha = 1; c.lineWidth = 5; c.stroke(); c.fillStyle = '#fff'; c.font = '740 94px Tafel'; c.fillText(n.k.toUpperCase(), 77, y + 98, 116)
  }
}
