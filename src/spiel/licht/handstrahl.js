/**
 * Die Finger übernehmen die vorhandenen Köpfe. Hinter der Dropform,
 * vor dem gemeinsamen Blitzschutz. Keine zweite Szene, kein eigener Takt.
 */
import { gruppenort } from '../kern/komboraum.js'
import { Waechter } from './blitzschutz.js'
import { tafelfrei, weich } from './zuege.js'

const KALT = [.25, .79, 1], KUPFER = [1, .52, .18], HONIG = [1, .75, .39], MOND = [.77, .87, 1]
const AUS = -1e8
const GLAS = [.26, 1, .83], KERN = [.85, 1, .91], GASSE = [.12, .95, .76]
const mitte = j => .5 + (j - 1.5) * .049
// Einen Stab in der Bühnentiefe d genau an einen Rand der Schrift setzen.
// Nur die vorhandene Projektionsmatrix lesen. Kein zweiter Kameralauf.
function punkt(p, c, u, v, d) {
  const m = c?.matrixWorld?.elements, f = c?.projectionMatrix?.elements
  if (!m || !f) {
    p[0] = (u - .5) * 1.6 * d; p[1] = d; p[2] = 2.05 + (.5 - v) * d
    return
  }
  const x = (2 * u - 1) / f[0], y = (1 - 2 * v) / f[5]
  p[0] = m[12] + d * (x * m[0] + y * m[4] - m[8])
  p[1] = -m[14] - d * (x * m[2] + y * m[6] - m[10])
  p[2] = m[13] + d * (x * m[1] + y * m[5] - m[9])
}
const fest = new Set(['pult', 'tafel', 'bildschirm', 'arbeit', 'not', 'nacht', 'himmel'])
const ruhig = new Set(['groove', 'rollen', 'klein', 'ankommen'])
const pult = new Set(['kisskat', 'housegarden', 'hof', 'elise-yard', 'waterbridge'])
const hinten = {
  rombus: ['leisten_links_3', 'leisten_rechts_3', 'leisten_links_2', 'leisten_rechts_2'],
  kstreet: ['ente', 'schuhe', 'bad', 'teigtaschen']
}

export class Handstrahl {
  constructor(bus, uhr, eigenerBus = true) {
    this.uhr = uhr
    this.einsatz = new Float64Array(8)
    this.griff = new Int8Array(8)
    this.glut = new Float32Array(4)
    this.zeit = 0
    this.bahn = Array.from({ length: 2 }, () => ({ a: [0,0,0], b: [0,0,0], hell: 0, farbe: GLAS }))
    this.wegzeit = .76
    this.staebe = new Array(24)
    this.waechter = Array.from({ length: 8 }, () => new Waechter(.16, .08, .04))
    this.links = new Waechter(.18, .09)
    this.rechts = new Waechter(.18, .09)
    this.ganz = new Waechter(.18, .09)
    this.an = true
    this.leer()
    bus?.hoere?.('kombo-stand', k => { if (this.an) this.k = k })
    bus?.hoere?.('kombo-an', e => { this.an = e.an; if (!e.an) this.leer() })
    bus?.hoere?.('zeile-neu', z => { this.probe = !!(z?.probe || z?.messen || z?.klopfen || z?.art === 'nachtbuch') })
    // Auf der Bühne verteilt Antwort den Anschlag. Nur beim
    // isolierten Test hat der Strahl einen eigenen Eingang.
    if (eigenerBus) bus?.hoere?.('taste', e => this.taste(e, uhr?.schlagAmOhr?.() ?? 0))
    bus?.hoere?.('kombo-antwort', e => {
      if (!this.an || !e.lampe) return
      this.lampe = e.lampe
      this.flug = e.ab
      this.dauer = this.wegzeit * (this.uhr?.bpmBei?.(e.ab) ?? 130) / 60
    })
    bus?.hoere?.('wortwechsel', e => { if (this.an) this.echo = e })
    bus?.hoere?.('allein', e => { if (this.an) { this.solo = e.schlag; this.bis = e.bis; this.echo = e } })
    bus?.hoere?.('knoten', e => { if (this.an) { this.frei = e.schlag; this.seite = e.finger < 5 ? 0 : 1 } })
    bus?.hoere?.('handantwort', e => { if (this.an) this.nick = e.schlag })
    bus?.hoere?.('fluss-ernte', e => {
      if (!this.an) return
      this.ab = e.schlag; this.eins = e.drop; this.ernte = e.lampen
    })
    bus?.hoere?.('fluss-frei', e => { this.alleinAb = e.schlag; this.alleinBis = e.bis })
    bus?.hoere?.('moment', e => {
      if (e.neuerRaum || e.nach === 'gehen' || e.nach === 'rast') this.leer()
      this.ruhebogen = e.art === 'frei'
      if (e.nach === 'rollen' && this.ernte) { this.glut.fill(0); this.ernte = 0 }
      if (e.nach !== 'rollen') this.alleinBis = AUS
      if (!ruhig.has(e.nach)) { this.echo = null; this.solo = this.bis = this.frei = this.nick = AUS }
      if (e.nach !== 'halt' && e.nach !== 'drop') this.ab = AUS
    })
  }
  taste(e, s) {
    if (!this.an || this.probe || this.pult || !this.k || !e.richtig || e.still || e.geschenkt || e.erster === false) return
    const t = Math.ceil(s * 2 - 1e-6) / 2
    if (this.einsatz[this.nr & 7] !== t) this.nr++
    this.einsatz[this.nr & 7] = t
    this.griff[this.nr & 7] = e.finger ?? (e.hand === 'l' || e.hand === 'links' ? 2 : 7)
  }
  leer() {
    this.flug = AUS; this.lampe = 0; this.dauer = 1
    this.ruhebogen = this.probe = false
    this.k = this.echo = null; this.nr = this.fluss = this.hand = this.ernte = 0
    this.alleinAb = this.alleinBis = AUS
    this.ab = this.eins = this.solo = this.bis = this.frei = this.nick = AUS
    this.einsatz.fill(AUS); this.glut.fill(0)
  }
  raum(raum, gruppen) {
    if (this.name && this.name !== raum.name) this.leer()
    this.pult = pult.has(raum.name); this.name = raum.name
    this.orte = raum.strahler ?? []
    // Vier kurze Gläser an der Rückwand. Das Instanzfeld der schon
    // vorhandenen Leisten hat 24 Plätze, 18 davon braucht Rombus selbst.
    const d = raum.name === 'kstreet' ? 10 : raum.name === 'rombus' ? 19 : raum.name === 'trezor' ? 4.6 : 9
    // In der Gasse verdecken Kugel und Schilder alles hinter
    // der Traverse. Die Gläser sitzen an deren Vorderkante.
    this.tiefeGlas = raum.name === 'kstreet' ? 3.8 : d
    this.hoeheGlas = raum.name === 'kstreet' ? .226 : .184
    this.gitter = raum.name === 'trezor'
    this.faeden = [-1, 1].map((richtung, j) => {
      const x = richtung * d * .23
      return { a: [x, d, 2.05 + d * .36], b: [x, d, 2.05 - d * .084],
        hell: 0, soll: 0, farbe: j ? HONIG : KALT }
    })
    this.reihe = Array.from({ length: 4 }, (_, j) => {
      const eng = raum.name === 'kstreet'
      const x = (j - 1.5) * (eng ? .067 : .081) * d, h = 2.05 + (eng ? -.027 : .013) * d
      return { a: [x - d * .019, d, h], b: [x + d * .019, d, h], hell: 0, farbe: GLAS }
    })
    this.grenze = gruppen.map(g => this.gitter ? 0 : g.flaeche > .27 ? .18 : g.flaeche > .16 ? .39 : .85)
    this.beweglich = gruppen.flatMap((g, i) => fest.has(g.rolle) ? [] : [i])
    const l = this.beweglich.slice().sort((i, j) => (gruppen[j].tiefe ?? .5) - (gruppen[i].tiefe ?? .5))
    this.wand = []
    for (const n of hinten[raum.name] ?? []) {
      const i = l.find(i => gruppen[i].name?.includes(n))
      if (i != null && !this.wand.includes(i)) this.wand.push(i)
    }
    for (const i of l) if (this.wand.length < 4 && !this.wand.includes(i)) this.wand.push(i)
    this.weg = this.beweglich.filter(i => gruppen[i].tiefe != null)
    this.tiefe = this.weg.map(i => gruppen[i].tiefe)
    const kopf = this.orte.flatMap((o, i) => o?.ort?.length >= 3 && Number.isFinite(o.ort[0] + o.ort[1] + o.ort[2]) ? [i] : []).sort((a, b) => this.orte[b].ort[1] - this.orte[a].ort[1])
    this.paar = kopf.slice(0, 6).sort((a, b) => this.orte[a].ort[0] - this.orte[b].ort[0])
    this.vorn = kopf.slice(-4).sort((a, b) => this.orte[a].ort[0] - this.orte[b].ort[0])
    this.rest = this.orte.map(() => ({ weich: 0, schein: 0 }))
    this.farben = this.orte.map(() => [0, 0, 0])
    this.einsatz.fill(AUS); this.glut.fill(0); this.fluss = this.hand = 0
  }
  // Zwei Stücke derselben Röhre übergeben den Strich der Tafel
  // an die Wand. Zusammen mit 18 Saalstäben passen genau 24.
  #reihe(aus, dt, sanft, stumm, fort = 2, weg = 0) {
    // Ruhig hochfahren. Auch die kleinen Gläser passieren einen Wächter.
    const alt = aus.staebe
    let n = 0
    const c = this.kamera, d = this.tiefeGlas
    const oben = this.hoeheGlas, gasse = this.name === 'kstreet'
    let strich = 0
    if (fort > .12 && fort < 1.14 && stumm > 0) {
      const u = mitte(this.lampe - 1)
      const p = weich((fort - .12) / .52), r = weich((fort - .46) / .50)
      const a = this.bahn[0], b = this.bahn[1]
      // Der Knick liegt vor dem Lampenglas, an der Decke.
      const k = .50 + (u - .50) * 1.76
      const an = weich((fort - .12) / .19) * (1 - weich((fort - .78) / .36))
      const h = (sanft ? .46 : .97) * an * stumm * (gasse ? .62 : 1)
      const q = weich((fort - .44) / .36)
      const t = weich((fort - .78) / .34)
      if (p - q > .015) {
        punkt(a.a, c, .5 + (k - .5) * q, .259 - .181 * q, d * (gasse ? .78 : .45))
        punkt(a.b, c, .5 + (k - .5) * p, .259 - .181 * p, d * (gasse ? .78 : .45))
        a.hell = sanft ? this.waechter[6].pruefe(h, this.zeit, dt) : h
        strich += a.hell; this.staebe[n++] = a
      }
      if (r - t > .015) {
        punkt(b.a, c, k + (u - k) * t, .078 + (oben - .078) * t, d * (gasse ? .78 + .22 * t : .45 + .55 * t))
        punkt(b.b, c, k + (u - k) * r, .078 + (oben - .078) * r, d * (gasse ? .78 + .22 * r : .45 + .55 * r))
        b.hell = sanft ? this.waechter[7].pruefe(h, this.zeit, dt) : h
        strich += b.hell; this.staebe[n++] = b
      }
    }
    for (let j = 0; j < 4; j++) {
      const q = this.reihe[j], w = this.waechter[j]
      const an = j === this.lampe - 1 && fort >= 0 ? weich((fort - .62) / .33) : 1
      const lauf = weg > 0 ? weich((weg - j * .055) / .82) : 0
      const x = mitte(j) + (j < 2 ? -1 : 1) * (.36 + .022 * (j & 1)) * weich(lauf / .55)
      const y = oben - .07 * Math.sin(Math.PI * lauf) + (.61 - oben) * lauf ** 2
      const tiefe = d * (1 - (gasse ? .29 : .68) * lauf)
      const lang = (gasse ? .012 : .015) + .009 * lauf
      punkt(q.a, c, x - lang, y, tiefe)
      punkt(q.b, c, x + lang, y, tiefe)
      q.farbe = lauf ? KERN : gasse ? GASSE : GLAS
      const h = this.glut[j] * stumm * an * (sanft ? .92 : 1.36) * (gasse ? .46 : 1)
      if (sanft) q.hell = w.pruefe(h, this.zeit, dt)
      else { w.sieh(h, this.zeit); q.hell = h }
      if (q.hell > .002) this.staebe[n++] = q
    }
    // Vor den Gittern gibt es keine Köpfe. Die zwei niedrigen Röhren
    // nehmen die Seiten der Hände an. Keine Verbindung zu den Blitzgruppen.
    if (!this.paar.length) for (let j = 0; j < 2; j++) {
      const q = this.faeden[j], w = this.waechter[j + 4]
      const h = q.hell + (q.soll - q.hell) * (1 - Math.exp(-dt / (sanft ? .19 : .10)))
      if (sanft) q.hell = w.pruefe(h, this.zeit, dt)
      else { w.sieh(h, this.zeit); q.hell = h }
      if (q.hell > .002) this.staebe[n++] = q
    }
    // Die Stäbe werden direkt gezeichnet. Wie bei den großen Gruppen
    // zählen zusätzlich zur einzelnen Lampe jede Seite und das Gesamtbild.
    const l = .085 * strich + .12 * (this.reihe[0].hell + this.reihe[1].hell) + .21 * this.faeden[0].hell
    const r = .085 * strich + .12 * (this.reihe[2].hell + this.reihe[3].hell) + .21 * this.faeden[1].hell
    if (sanft) {
      const links = this.links.pruefe(l, this.zeit, dt), rechts = this.rechts.pruefe(r, this.zeit, dt)
      const ganz = this.ganz.pruefe(l + r, this.zeit, dt)
      const mal = Math.min(1, l > 0 ? links / l : 1, r > 0 ? rechts / r : 1, l + r > 0 ? ganz / (l + r) : 1)
      if (mal < 1) for (let j = 0; j < n; j++) this.staebe[j].hell *= mal
    } else {
      this.links.sieh(l, this.zeit); this.rechts.sieh(r, this.zeit); this.ganz.sieh(l + r, this.zeit)
    }
    if (!n) return
    if (alt && alt !== this.staebe) for (let j = 0; j < alt.length && n < 24; j++) this.staebe[n++] = alt[j]
    this.staebe.length = n
    aus.staebe = this.staebe
  }
  #licht(w, i, f, k) {
    if (i == null || k < .001) return
    k = Math.min(k, this.grenze[i])
    const o = 3 * i
    for (let j = 0; j < 3; j++) w[o + j] = Math.max(w[o + j], f[j] * k)
  }
  #strahl(aus, i, x, y, h, kraft, f, winkel, weiss = 0) {
    const b = aus.strahler[i]
    if (!b || b.ort || kraft < .01) return
    const o = this.orte[i].ort, dx = x - o[0], dy = y - o[1]
    if (!b.fremd) { b.fremd = this.rest[i]; b.fremd.weich = b.weich; b.fremd.schein = b.schein }
    b.dreh = Math.atan2(dx, Math.abs(dy)); b.neig = Math.atan2(h - o[2], Math.hypot(dx, dy))
    b.vor = dy < 0 ? 1 : -1; b.kegel = winkel; b.weich = .52
    b.schein = .085; b.gobo = -1; b.roll = 0; b.blur = 0
    // Das Saallicht schreibt im nächsten Bild in dieselbe Farbe.
    const rgb = b.farbe = this.farben[i]
    rgb[0] = f[0]; rgb[1] = f[1]; rgb[2] = f[2]
    // Beim Übergang ins Weiß die lineare Leuchtdichte halten.
    if (weiss > 0) {
      const grau = .2126 * f[0] + .7152 * f[1] + .0722 * f[2]
      for (let j = 0; j < 3; j++) rgb[j] += weiss * (grau - f[j])
    }
    b.staerke = kraft * this.strahlen
    if (dy < 0) tafelfrei(b, o, this.tafel, true, 'genau')
  }
  /** Vier Schläge lang gibt die Hand die Köpfe ab. Zwei Kegel
   * treffen die Gruppe, deren Hände man auf dieser Seite hört.
   * In sanftem Licht bewegt sich nur der Ort der kleinen Antwort. */
  #leute(aus, s, sanft, g) {
    const e = this.echo, nach = s >= e.bis
    const seit = nach ? (s - e.bis) % 8 : s - e.schlag
    const nr = nach ? 2 + Math.floor((s - e.bis) / 8) : 0
    const ort = gruppenort((e.gruppe ?? 0) + nr)
    const n = this.paar.length, links = ort < 0
    let j = 0
    while (j + 1 < e.anzahl && seit >= e.schritte[j + 1]) j++
    const rest = seit - (e.schritte?.[j] ?? 0)
    const druck = Math.exp(-3.2 * rest), w = nach
      ? (.65 + .35 * weich(seit / .5)) * (1 - weich((seit - 3.3) / .7))
      : weich(seit / .38) * (1 - weich((seit - 3.55) / .45))
    if (!n) {
      this.faeden[links ? 0 : 1].soll = .46 * w
      this.faeden[links ? 1 : 0].soll = .06 * w
      this.#licht(aus.werte, this.wand[links ? 0 : 1], HONIG, w * .5)
      return
    }
    const nah = g === 7 || g % 3 !== 2
    const y = nach ? 11.6 - 1.65 * (nr - 2) - 1.5 * weich(seit / 7) : nah ? 6.4 : 9.2
    const x = ort * y * .67 + (links ? -1 : 1) * .32 * druck
    const kraft = w * (sanft ? 25 : 28 + 9 * druck)
    const i = links ? 0 : n - 1
    this.#strahl(aus, this.paar[i], x - .38, y, 1.66, kraft, HONIG, 2.85)
    if (n > 1) this.#strahl(aus, this.paar[n - i - 1], x + .38, y + .33, 1.78, kraft * .8, KUPFER, 2.15)
    if (g > 8 && g % 2 && this.vorn.length) {
      const k = this.vorn[links ? this.vorn.length - 1 : 0]
      this.#strahl(aus, k, x, 12.2, 1.88, kraft * .89, KALT, 1.35)
    }
  }
  fuehrt(z, s, g, form) {
    return this.an && !this.probe && !this.pult && !!this.k && !form && !this.ruhebogen &&
      ruhig.has(z.moment) && !(s >= this.alleinAb && s < this.alleinBis) &&
      (g >= 6 || (this.echo && s >= this.echo.schlag && s < this.echo.rueckBis))
  }
  bild(z, s, dt, aus, g, form, schnitt = false, strahlen = 1, szene = null) {
    this.strahlen = strahlen
    const k = this.k
    if (!this.an || this.pult || this.probe || !k || !this.wand) return
    this.zeit += dt
    if (this.ruhebogen || s >= this.alleinAb && s < this.alleinBis) {
      this.fluss = this.hand = 0
      return // Der Raum spielt selbst. Kein letzter Anschlag hält die Köpfe fest.
    }
    this.tafel = z.zuege?.B?.tafel ?? 7
    const w = aus.werte, m = z.moment, sanft = z.sanft !== false
    const frei = ruhig.has(m) && !form && !(m === 'rollen' && s - z.letzterDrop < 16)
    const schub = this.ab > AUS && s >= this.ab && s < this.eins && this.ernte > 0
    const weg = schub ? weich((s - this.ab) / Math.max(.25, this.eins - this.ab)) : 0
    // Die vorhandene große Figur behält ihre Köpfe. Die kleinen
    // Gläser sind unabhängig davon Teil derselben Instanzliste.
    if (!schnitt && (z.gipfelAb >= 0 || z.gross > 0) && !schub &&
        !(s >= this.solo && s < (this.echo?.rueckBis || this.bis))) {
      if (m === 'drop' || m === 'halt') return
      for (let j = 0; j < 4; j++)
        this.glut[j] += (Number(j < k.lampen) - this.glut[j]) * (1 - Math.exp(-dt / .20))
      this.#reihe(aus, dt, sanft, 1, (s - this.flug) / this.dauer)
      return
    }
    // Vier physische Plätze. Eine einzige Welle bei der letzten Taste, auch bei vier Lichtern.
    if (schnitt) {
      if (schub) this.#reihe(aus, dt, sanft, 1 - weich((weg - .7) / .3), 2, weg)
      return
    }
    if (schub) {
      for (let j = 0; j < this.weg.length; j++) {
        const a = 1 - Math.abs(1 - this.tiefe[j] - weg) * 2.4
        this.#licht(w, this.weg[j], HONIG, Math.max(0, a) * (1 - weg ** 5) * (.28 + .11 * this.ernte))
      }
    }
    if (!frei && m !== 'aufbau' && m !== 'break' && m !== 'uebergang' && !schub) return
    const allein = frei && s >= this.solo && s < this.bis
    const rueck = frei && this.echo?.rueckBis && s >= this.bis && s < this.echo.rueckBis
    // Nach der Stille gehört der erste Takt jeder Gruppe,
    // der zweite wieder der Hand. Vier Wechsel bis zum nächsten Achtakter.
    const antwort = frei && !allein && this.echo && s >= this.echo.schlag &&
      (s < this.echo.bis || rueck && (s - this.bis) % 8 < 4)
    const solo = allein ? weich((s - this.solo) / (sanft ? 1.5 : .48)) : 0
    this.hand += ((frei && g >= 6 ? 1 : 0) - this.hand) * (1 - Math.exp(-dt / .22))
    this.fluss += ((frei && k.fluss ? 1 : 0) - this.fluss) * (1 - Math.exp(-dt / .75))
    const h = frei ? this.hand : 0, f = frei ? this.fluss : 0
    const offen = rueck ? (1 - weich((s - this.bis - 24) / 8)) *
      (sanft ? weich((s - this.bis) / 1.4) : 1) : 0
    const dimm = Math.max(h * .70, f * .24, solo * .99) * (1 - .91 * offen)
    const farbe = this.name === 'kstreet' ? HONIG : KALT
    const schwenk = Math.sin(s * Math.PI / 16), n = this.paar.length
    if (!n) {
      this.faeden[0].soll = this.faeden[1].soll = solo > 0 ? .31 : schub ? .22 * Math.sin(Math.PI * weg) : 0
    }
    if (dimm > .01) {
      for (let j = 0; j < this.beweglich.length; j++) {
        const i = this.beweglich[j] * 3, a = 1 - dimm
        w[i] *= a; w[i + 1] *= a; w[i + 2] *= a
      }
      const m = 1 - Math.max(h, f * .83, solo)
      for (let i = 0; i < aus.strahler.length; i++) aus.strahler[i].staerke *= m
      if (m < .52) aus.laser = aus.staebe = null
      if (solo > .5) aus.halo = aus.kante = aus.pixel = null
      if (solo && aus.kugel) aus.kugel.an *= 1 - solo
      if (solo && aus.kante) aus.kante.kraft *= 1 - solo
      if (antwort) this.#leute(aus, s, sanft, g)
      else if (n && (solo > .1 || f > .05 && h < .4)) {
        const x = schwenk * (solo ? .55 : 3.3), a = solo ? 1.3 : 2.4
        // In der Pause vor der ersten Reihe hört eine Person den Griff.
        // Nur das bereits leuchtende Flusspaar tritt zurück. Die Lampe auf
        // der gespielten Seite und alle einzelnen Finger behalten ihren Weg.
        let weiss = 0, links = 1, rechts = 1
        if (!sanft && !allein && !schub && g < 6 && this.name === 'berghall' &&
            szene?.raum === this.name && szene.variante === 2 && szene.art === 'fenster' &&
            szene.staerke > 0 && (szene.hand === 'l' || szene.hand === 'r')) {
          const t = szene.seit
          weiss = szene.staerke * weich(t / 4) * weich((32 - t) / 5)
          const still = .56 * weiss * weich((t - 9) / 3) * weich((16 - t) / 2)
          if (szene.hand === 'l') rechts -= still
          else links -= still
        }
        this.#strahl(aus, this.paar[0], x - a, 5.8, 1.9, 21 * (solo || f) * links, farbe, solo ? 1.1 : 2.4, weiss)
        this.#strahl(aus, this.paar[n - 1], x + a, 5.8, 1.9, 21 * (solo || f) * rechts, MOND, solo ? 1.1 : 2.4, weiss)
      } else if (h > .02 && !allein) {
        // Zwei letzte Achtel, pro Gruppe höchstens zwei Köpfe. Langsame Hände halten den letzten.
        let nr = this.nr
        if (s < this.einsatz[nr & 7]) nr--
        const wechsel = g > 8 ? Math.floor((g - 8) * 2.618 + Math.floor(s / 32)) : 0
        for (let a = 1; a >= 0; a--) {
          const j = (nr - a) & 7, b = s - this.einsatz[j]
          if (b < 0 || b > (a ? 1.7 : k.tempo < 100 ? 1e6 : 4)) continue
          const finger = this.griff[j], links = (finger < 5) !== !!(wechsel & 1)
          const x = (finger - 4.5) * .46 + schwenk * f * .72
          const an = h * (a ? .58 * (1 - weich(b / 1.7)) : .82 + .18 * (1 - weich(b))) * (sanft ? .63 : 1)
          if (n) {
            const gruppe = g >= 9 && wechsel % 3 === 1 ? this.vorn : this.paar
            const i = (nr - a + 8 + wechsel) % Math.max(1, Math.floor(gruppe.length / 2))
            const id = gruppe[links ? i : gruppe.length - 1 - i]
            this.#strahl(aus, id, x, 7.4, 1.72, an * 43, links ? KALT : KUPFER, 2.35)
            if (!a && g === 6 && this.vorn.length) {
              // Ein Gegenstrahl aus der anderen Traverse zeichnet die Länge des Griffs.
              this.#strahl(aus, this.vorn[links ? this.vorn.length - 1 : 0], x, 12, 1.95, an * 28, links ? KALT : KUPFER, 1.55)
            }
            if (g > 8 && wechsel % 3 !== 2) this.#strahl(aus, this.paar[(i + 2) % n], -x, 7.6, 1.88, an * 19, MOND, 1.6)
          } else {
            const q = this.faeden[links ? 0 : 1]
            q.soll = Math.max(q.soll, an * .27)
            q.b[0] = q.a[0] * (.82 + (finger % 5) * .082)
            this.#licht(w, this.wand[(finger + wechsel) & 3], links ? farbe : HONIG, an * .24)
          }
        }
      }
    }
    if (frei && !allein && !antwort) {
      const t = s - this.frei, nick = s - this.nick
      if (t >= 0 && t < 1.4) {
        const i = this.vorn[this.seite ? this.vorn.length - 1 : 0], a = weich(t / .16) * (1 - weich((t - .32) / 1.08))
        if (i == null) this.#licht(w, this.wand[this.seite], HONIG, .72 * a)
        else this.#strahl(aus, i, this.seite ? -2.2 : 2.2, 11, 1.9, a * 44, HONIG, 1.95)
      }
      if (!n && t >= 0 && t < 1.4) this.faeden[this.seite].soll = .63 * Math.sin(Math.PI * t / 1.4)
      if (nick >= 0 && nick < 3) this.#licht(w, this.wand[0], HONIG, .56 * Math.sin(Math.PI * nick / 3))
    }
    if (schub && weg > .02) {
      // Das Licht der Gläser trifft nacheinander die Schultern bis vorn.
      const a = Math.sin(Math.PI * weg)
      const breite = this.name === 'kstreet' ? 1.6 : 3
      for (let j = 0; j < this.ernte && j < n; j++) {
        const i = j % 2 ? n - 1 - (j >> 1) : j >> 1
        this.#strahl(aus, this.paar[i], (j % 2 ? 1 : -1) * breite * (1 - .76 * weg), 13 - 9 * weg, 1.85, a * (sanft ? 11 : 23), HONIG, 2.25)
      }
    }
    for (let j = 0; j < 4; j++) {
      const an = j < (schub ? this.ernte : k.lampen ?? 0) ? 1 : 0
      this.glut[j] += (an - this.glut[j]) * (1 - Math.exp(-dt / .20))
      if (m !== 'aufbau') this.#licht(w, this.wand[j], GLAS, (1 - solo) * (1 - weg) * this.glut[j] * .48)
    }
    const fort = (s - this.flug) / this.dauer
    this.#reihe(aus, dt, sanft, (1 - solo) * (1 - weg), fort, weg)
  }
}
