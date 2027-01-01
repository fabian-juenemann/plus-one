/**
 * Die Platte stellt die Lampen, die Hand öffnet sie.
 * Vier Farben je Haus, jeweils aus dem Lichtbuch.
 * Die Grenzen beziehen sich auf die Koffer der Räume.
 */
import { tafelfrei } from './zuege.js'

const SAAL = {
  rombus:    { von: .34, bis: .78, kurve: 1.65, warm: [1, .52, .18], neben: [.46, .14, 1], kalt: [.09, .32, 1], hoch: [.07, .90, .78] },
  berghall: { von: .34, bis: .62, kurve: 3.3, warm: [1, .63, .28], neben: [.42, .61, 1], kalt: [.51, .73, 1], hoch: [.88, .95, 1] },
  kstreet:   { von: .32, bis: .61, kurve: .7, warm: [1, .45, .12], neben: [1, .19, .62], kalt: [.06, .69, 1], hoch: [.08, .95, .60] },
  globe:   { von: .15, bis: .54, warm: [1, .42, .08], neben: [1, .12, .48], kalt: [.08, .21, 1], hoch: [.42, .12, 1] }
}
export const hatSaallicht = name => Object.hasOwn(SAAL, name)
// Änderung des diffusen Anteils an der Brüstung bei
// breiter und enger Iris. Aus vier Gesichtern je Haus.
// Eine Zahl für alle sechs Richtungen, keine neue Farbe.
const STREUUNG = {
  rombus: [.04, .15], berghall: [.53, .42],
  kstreet: [.05, .14], globe: [0, -.055]
}
const fest = new Set(['aus', 'tafel', 'pult', 'bildschirm', 'arbeit', 'not', 'nacht', 'abend', 'sonne', 'hof', 'dropvorn', 'theke', 'podest', 'thekenwand', 'keller', 'blinder', 'voll'])
const boden = new Set(['boden', 'unten', 'laternen', 'hoerner'])
const PAAR = Math.PI / 16
const STABPAARE = [1, 4, 2, 5, 0, 3, 5, 2, 4, 1, 3, 0]
const satt = x => Math.max(0, Math.min(1, x))
const weich = x => { x = satt(x); return x * x * (3 - 2 * x) }
const mische = (a, b, x) => x === 1 ? b : a + (b - a) * x
const y = (r, g, b) => .2126 * r + .7152 * g + .0722 * b
const weiss = (r, g, b) => .9 * y(r, g, b) + .1 * Math.max(r, g, b)
const regler = () => ({ hart: .5, dub: 0, offen: 0, weit: .5, warm: .5, dicht: .5 })
const leer = regler()

/** Vom vorhandenen Plattenlicht übernehmen wir die Messung
 * und den Zeitpunkt am Ohr. Nur beim Auflegen auswerten. */
function lies(deck, raum) {
  if (!deck) return leer
  if (deck.satz) return deck.satz
  const p = deck.p, c = deck.regler, stil = (p.genre ?? '').toLowerCase()
  const t = p.spieltempo || p.bpm
  if (!t && !stil && c.haerte === .5 && c.ruhe === .5 && c.waerme === .5) return leer
  const dub = Math.max(stil.includes('dub') ? 1 : 0, t > 0 ? weich((122 - t) / 8) : 0)
  const offen = stil.includes('trance') || p.id === 'heads-earth' ? .85 + .15 * c.weite : 0
  const x = satt((c.haerte - raum.von) / (raum.bis - raum.von))
  const h = weich(x ** (raum.kurve ?? 1))
  const schnell = t > 0 ? weich((t - 132) / 8) : 0
  const haus = stil.includes('house') && t ? weich((130 - t) / 5) : 0
  const hart = Math.max(h > .92 ? 1 : h, schnell) * (1 - .86 * haus) * (1 - offen) * (1 - dub)
  return deck.satz = { hart, dub, offen, weit: c.weite, warm: c.waerme, dicht: c.dichte }
}

// Drei Lampengruppen. Erst die hinterste, dann links,
// zuletzt rechts beim Basswechsel.
const FELDER = ['hart', 'dub', 'offen', 'weit', 'warm', 'dicht']
function gruppiere(q, a, b, anteil, zug) {
  for (let j = 0; j < FELDER.length; j++) {
    const k = FELDER[j], ziel = mische(a[k], b[k], anteil)
    q[k] += (ziel - q[k]) * zug
    if (Math.abs(q[k] - ziel) < 1e-6) q[k] = ziel
  }
}

// Die Hüllen laufen in Sekunden. Weder ein neuer Taktgeber
// noch ein zusätzlicher Anschlag, nur vorhandenes Licht.
export function nachlauf(hart, steigt) {
  const rund = (1 - hart) ** 2
  return .014 + (steigt ? .49 : 1.15) * rund
}
function farbe(f, raum, q, gegen, auf) {
  const alt = gegen ? raum.neben : raum.warm
  const kalt = q.hart * (1 - q.offen)
  for (let c = 0; c < 3; c++) {
    const w = mische(alt[c], raum.warm[c], gegen ? .2 * q.warm : 0)
    const b = mische(mische(w, raum.neben[c], q.offen), raum.kalt[c], kalt)
    f[c] = mische(mische(b, raum.hoch[c], q.offen * auf), raum.hoch[c], .60 * q.dub)
  }
}
function lampe(g, i) {
  const stab = g.rolle === 'staebe'
  const tiefe = stab ? 1 - (g.nr >> 1) * .5 : g.tiefe ?? (g.rolle === 'gegen' || g.rolle === 'wand' ? 1 : .35)
  const rechts = stab ? g.nr % 2 : g.seite === 'r' || g.seite !== 'l' && i % 2
  return { o: 3 * i, rolle: g.rolle, tiefe, gruppe: tiefe > .72 ? 0 : rechts ? 2 : 1,
    rechts, stab, nr: g.nr, boden: boden.has(g.rolle), f: [0, 0, 0], pegel: 0 }
}
const kopf = () => ({ dreh: 0, neig: 0, farbe: [0, 0, 0], staerke: 0, vor: 1, kegel: 6, weich: .3, schein: .08, gobo: -1, roll: 0, blur: 0 })

export class Saallicht {
  constructor(licht) {
    const A = licht.anlage, aus = licht.aus
    this.name = licht.raum.name
    this.raum = SAAL[this.name]
    this.streuung = 0
    this.kstreet = this.name === 'kstreet'
    this.stahl = this.name === 'berghall'
    this.gruppe = [regler(), regler(), regler()]
    this.an = new Float64Array(3)
    this.ab = new Float64Array(3)
    this.lampen = licht.gruppen.map(lampe).filter(l => !fest.has(l.rolle))
    this.original = aus.strahler
    this.staebe = A.B ? A.staebe.map(x => ({ ...x, farbe: [0, 0, 0] })) : []
    this.kegel = aus.strahler.map(kopf)
    this.licht = this.kegel.slice()
    this.plan = this.licht.map((_, i) => {
      const o = licht.raum.strahler[i].ort, K = A.B ? A.koepfe[i] : null
      return { i, o, links: o[0] < 0, platz: K?.platz ?? i, rang: -1 }
    })
    // Zwei benachbarte Geräte einer Traverse reisen zusammen.
    // Auf der anderen Seite beginnt die nächste Farbe.
    const reihe = this.plan.filter(k => k.platz < A.kegel).sort((a, b) => b.o[1] - a.o[1] || Math.abs(b.o[0]) - Math.abs(a.o[0]))
    let l = 0, r = 0
    for (const k of reihe) k.rang = k.links ? l++ : r++
    this.versatz = ((A.saat >>> 4) % 4) * 8
    this.davor = false
  }

  vorher(aus) {
    aus.strahler = this.original
    aus.saal = null
  }

  bild(licht, s, dt) {
    const p = licht.plattenlicht, z = licht.zustand, aus = licht.aus
    const a = lies(p.vorn, this.raum), b = p.hinten ? lies(p.hinten, this.raum) : a
    const teil = p.anteil
    const tausch = z.tausch
    const ende = tausch && tausch.ab >= p.ab && s >= tausch.ab && s <= tausch.schlag
    const folge = this.da ? 1 - Math.exp(-Math.max(0, dt) / .16) : 1
    const zug = ende ? mische(folge, 1, weich((s - tausch.ab) / Math.max(.01, tausch.schlag - tausch.ab))) : folge
    gruppiere(this.gruppe[0], a, b, weich(teil / .11), zug)
    gruppiere(this.gruppe[1], a, b, weich((teil - .18) / .39), zug)
    gruppiere(this.gruppe[2], a, b, weich((teil - .57) / .41), zug)
    this.da = true
    const m = z.moment
    const aufbau = m === 'aufbau'
    // Beim Zurückschalten auf sanft gilt sofort das
    // Lichtbuch. Das Deck am Ohr läuft dabei weiter.
    if (!licht.voll || (!aufbau && m !== 'groove' && m !== 'uebergang') ||
      !p.vorn || z.schlaglicht || aus.schlaglicht || aus.blitz != null || z.raum === 'weg' ||
      z.gipfelAb >= 0 || z.gross > 0 || licht.saalZiel < .5 || !licht.anlage.an) {
      this.davor = false
      return
    }
    const stoss = z.wirkung?.get('strobo')?.schlag
    if (s >= stoss && s < stoss + 4) { this.davor = false; return }
    this.aufbau = aufbau
    aus.saal = this
    const streu = STREUUNG[this.name]
    this.streuung = aufbau ? 0 : mische(streu[0], streu[1], this.gruppe[2].hart)
    const u = s + this.versatz, n = Math.floor(u / 8)
    this.bogen = Math.sin(u * PAAR)
    this.auf = aufbau ? satt(z.fortschritt || 0) : .5 - .5 * Math.cos(u * PAAR)
    this.ort = Math.sin(2.4 * n + .75)
    this.hub = Math.cos(1.7 * n + .35)
    this.stab = 2 * ((n % 6 + 6) % 6)
    this.zeit = u
    this.ausklingen = !this.davor || aufbau !== this.warAufbau
    this.warAufbau = aufbau
    this.davor = true
    this.strobo = null
    const A = licht.anlage
    if (A.B) for (let i = 0; i < A.auftritte.length; i++) {
      const teil = A.auftritte[i]
      if (teil.T.strobo && teil.an > .001) this.strobo = A.R.strobo
    }
    this.flaechen(aus, dt, licht.puls.aus.bass, z)
    if (aus.staebe && !aufbau) this.stangen(aus)
    if (!aufbau && this.plan.length && licht.anlage.B) {
      this.koepfe(licht, s)
      aus.strahler = this.licht
    }
  }

  // Nach der Stabwache nur Farbanteile umlegen. Keinen
  // Einsatz ergänzen, den geprüften Lichtwert nie erhöhen.
  stangen(aus) {
    const S = aus.staebe
    if (S.length !== this.staebe.length) return
    for (let j = 0; j < S.length; j++) {
      const a = S[j], b = this.staebe[j], f = b.farbe
      const q = this.gruppe[a.q > .7 ? 0 : a.x < 0 ? 1 : 2]
      farbe(f, this.raum, q, a.x > 0, this.auf)
      const k = Math.min(1, y(a.farbe[0], a.farbe[1], a.farbe[2]) / y(f[0], f[1], f[2]))
      b.hell = a.hell * k * (1 - .95 * q.dub)
      b.glut = a.glut
    }
    aus.staebe = this.staebe
  }

  flaechen(aus, dt, bass, z) {
    const w = aus.werte, raum = this.raum
    for (let j = 0; j < this.gruppe.length; j++) {
      const q = this.gruppe[j]
      this.an[j] = 1 - Math.exp(-dt / nachlauf(q.hart, true))
      this.ab[j] = 1 - Math.exp(-dt / nachlauf(q.hart, false))
    }
    let balken = 0, zahl = 0
    if (this.name === 'globe' && !this.aufbau) {
      for (let j = 0; j < this.lampen.length; j++) {
        const l = this.lampen[j], o = l.o
        if (!l.stab) continue
        balken += weiss(w[o], w[o + 1], w[o + 2])
        zahl++
      }
      if (zahl) balken /= zahl
    }
    for (let j = 0; j < this.lampen.length; j++) {
      const l = this.lampen[j], o = l.o, q = this.gruppe[l.gruppe]
      const h = q.hart, f = l.f, r = w[o], g = w[o + 1], b = w[o + 2]
      const roh = weiss(r, g, b)
      const da = !this.aufbau && l.stab ? mische(roh, balken, Math.max(h, q.offen)) : roh
      let verdient = l.rolle === 'decke' && z.himmelteil?.[l.nr] > 0
      if (this.strobo) for (let k = 0; k < this.strobo.length; k++) {
        if (this.strobo[k].i * 3 === o) verdient = true
      }
      if (verdient) { l.pegel = da; continue }
      const an = da > l.pegel ? this.an[l.gruppe] : this.ab[l.gruppe]
      l.pegel = this.ausklingen || this.aufbau ? da : l.pegel + (da - l.pegel) * an
      if (l.pegel < 1e-6) continue
      const t = l.tiefe
      const gegen = l.rechts || t > .8
      farbe(f, raum, q, gegen, .2 + .8 * this.auf * (.5 + .5 * t))
      let mal = 1
      if (!this.aufbau) {
        const phase = this.zeit * PAAR + t * 2.5 + (l.rechts ? 2.2 : 0)
        let zieht = Math.cos(phase)
        if (l.stab) {
          // Dichter Satz, kürzerer Atem. Zwei Grundtöne
          // wandern gleichzeitig durch die drei Reihen.
          const nah = weich((q.dicht - .34) / .32) * (1 - h) * (1 - q.offen) * (1 - q.dub)
          zieht = mische(zieht, Math.cos(phase + this.zeit * PAAR), nah)
          const violett = nah * (.47 + .42 * zieht)
          for (let c = 0; c < 3; c++) f[c] = mische(f[c], raum.hoch[c], violett)
        }
        const breit = 1 + (l.stab ? .26 : .16) * zieht
        const punkt = l.stab ? this.paar(l.nr)
          : l.boden || l.rolle === 'box' ? .98
          : this.kstreet && (l.rolle === 'fenster' || t < .3) ? .91
          : l.rolle === 'saeule' || l.rolle === 'rand' ? .8 : .24 + .26 * (1 - t)
        mal = mische(breit, punkt, h)
        mal = mische(mal, l.stab ? .4 + 1.1 * weich(1 - Math.abs(t - this.auf)) : .95 + .2 * t, q.offen)
        const hinten = l.stab ? (l.nr === 0 ? 1.65 : 0) : t > .89 ? .28 : .13
        mal = mische(mal, l.boden ? .34 + 1.2 * (bass ?? 0) : hinten, q.dub)
      }
      const kraft = this.aufbau ? .58 : l.stab ? .84 + .16 * Math.max(h, q.offen, q.dub) : .69
      const m = l.pegel * mal * kraft / weiss(f[0], f[1], f[2])
      w[o] = r * (1 - kraft) + f[0] * m
      w[o + 1] = g * (1 - kraft) + f[1] * m
      w[o + 2] = b * (1 - kraft) + f[2] * m
      // Bei einem Farbwechsel wechselt auch der hellste
      // Kanal. Den Weißanteil für die Hand nachführen.
      if (this.aufbau || !l.stab) {
        // Bei schmalen Kegeln bleiben die Seiten als
        // Streulicht im Raum. Der Pegel folgt der Hand.
        const ziel = this.aufbau ? da : .84 * roh + .16 * l.pegel * mal
        const k = ziel / Math.max(1e-10, weiss(w[o], w[o + 1], w[o + 2]))
        w[o] *= k
        w[o + 1] *= k
        w[o + 2] *= k
      }
    }
  }

  paar(nr) {
    const i = this.stab
    return nr === STABPAARE[i] || nr === STABPAARE[i + 1] ? 1.64 : .04
  }

  koepfe(licht, s) {
    const z = licht.zustand, A = licht.anlage
    const zu = z.wirkung?.get('strahlen_weg'), dunkel = z.wirkung?.get('dunkel')
    let an = A.extra * licht.saal
    if (zu && s >= zu.schlag) an *= 1 - satt((s - zu.schlag) / 2) * Math.exp(-3 * Math.max(0, s - zu.schlag - 12) / 12)
    if (dunkel && s >= dunkel.schlag) an *= 1 - .85 * dunkel.staerke * satt((s - dunkel.schlag) / .5) * Math.exp(-3 * Math.max(0, s - dunkel.schlag - 5) / 8)
    const schmal = this.kstreet, stahl = this.stahl
    for (let i = 0; i < this.plan.length; i++) {
      const k = this.plan[i], b = this.kegel[i], alt = this.original[i], e = z.koepfe?.[i]
      this.licht[i] = b
      // Fertige Zeilen und die Figuren einer Serie behalten
      // ihre Scheinwerfer. Dunkle Köpfe kosten keinen Kegel.
      if (alt.ort || e && s >= e.steht && s < e.bis || A.koepfe[i].teil?.T?.figur) {
        this.licht[i] = alt
        continue
      }
      const m = k.rang, links = k.links, sg = links ? -1 : 1
      const q = this.gruppe[m === 0 && links ? 0 : links ? 1 : 2]
      const h = q.hart, o = k.o, breit = 1 - h
      const paar = m < 2 ? 1 : m === 2 ? .35 + .52 * q.dicht : 0
      const einzeln = m === 0 ? 1 : 0
      const gruppe = mische(paar, einzeln, h)
      const lichtAn = mische(gruppe, m === 0 && links ? 1 : 0, q.dub)
      b.staerke = 0
      if (k.platz >= A.kegel || lichtAn < .005) continue
      const weit = schmal ? .44 : stahl ? .84 : 1
      const a = this.bogen, offen = this.auf
      const schritt = 1.2 + 3.4 * this.ort
      const bogen = (links ? a : Math.sin(this.zeit * PAAR + 1.15))
      let x = mische((1.1 + .6 * m) * sg + 4.1 * bogen, schritt * sg, h)
      let hoch = mische(1.3 + .8 * offen, 1.75 + 1.2 * this.hub, h)
      x = mische(x, sg * (1.45 + 4.2 * offen), q.offen)
      hoch = mische(hoch, 1.2 + offen * (o[2] - 1.05), q.offen)
      x = mische(x, -.6 + .9 * Math.sin(this.zeit * PAAR / 4), q.dub)
      hoch = mische(hoch, .45, q.dub)
      const dx = x * weit - o[0], dy = mische(schmal ? 5.8 : stahl ? 8.8 : 10.1, 3.3, q.dub)
      b.vor = 1
      b.neig = Math.atan2(hoch - o[2], Math.hypot(dx, dy))
      b.dreh = Math.atan2(dx, dy)
      b.weich = .23 + .68 * breit
      b.kegel = mische((schmal ? 5.5 : 8) + 6 * q.weit, schmal ? 1.14 : 1.46, h)
      b.kegel = mische(b.kegel, 4.3, q.dub)
      farbe(b.farbe, this.raum, q, !links, offen)
      const frei = tafelfrei(b, o, z.zuege?.B?.tafel ?? 7, false, b.kegel > 4 ? 'breit' : 'genau')
      // Die Tafel gibt die höchste sichere Stellung vor.
      // Tiefe Traversen beginnen entsprechend steiler.
      b.neig -= .29 * q.offen * (1 - offen)
      const atem = 1 + .22 * breit * Math.sin(this.zeit * PAAR - m * .12 + sg * (1 - q.offen))
      const kraft = mische(mische(2.4, 17.4, h * h), 8.7, q.dub)
      b.staerke = an * frei * lichtAn * kraft * atem * A.B.kraft
    }
  }
}
