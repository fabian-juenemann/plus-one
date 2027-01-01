import { tafelfrei, weich } from './zuege.js'

const weiss = [.92, .97, 1]
const stahl = [.47, .71, 1]
const fenster = (b, ab, an, bis, aus) =>
  weich((b - ab) / an) * (1 - weich((b - bis) / aus))
const seite = links => links ? -1 : 1
// Mindestabstand je Hand in Schlägen, damit schnelles Tippen
// weder die Richtung im Lauf umdreht noch über 2 Hz flackert.
const HAND_PAUSE = 1.5

// Dasselbe Raummass wie im Lichtbuch. Der zweite
// Punkt liegt in der Luft, nicht auf der Leinwand.
function strahl(K, b, x, y, h, ton, kraft, breite, tafel) {
  const dx = x - K.px, dy = y - K.py
  b.fremd ??= { weich: b.weich, schein: b.schein }
  b.dreh = Math.atan2(dx, Math.abs(dy))
  b.neig = Math.atan2(h - K.ph, Math.hypot(dx, dy))
  b.vor = dy < 0 ? 1 : -1
  b.kegel = breite
  b.farbe = ton
  b.weich = .29
  b.schein = .021
  b.gobo = -1
  b.blur = b.roll = 0
  b.staerke = kraft
  if (dy < 0) b.staerke *= tafelfrei(b, K.ort, tafel, false, 'genau')
}

export class Bild {
  constructor(teil, raum, marke, s, takt, seite) {
    Object.assign(this, { teil, raum, marke, seite, ab: s })
    this.eins = s + (marke.t - takt) * 4
    this.hand = [0, 0]
    this.anschlag = [-99, -99]
    this.richtung = [-1, 1]
    this.hub = [0, 0]
  }
  griff(e, s) {
    if (!Number.isFinite(s)) return
    const i = e.hand === 'r' ? 1 : e.hand === 'l' ? 0 :
      e.finger != null ? +(e.finger >= 5) : this.naechste = 1 - (this.naechste ?? 1)
    if (s - this.anschlag[i] < HAND_PAUSE) return
    this.anschlag[i] = s
    this.richtung[i] *= -1
  }
  schlag(b, A, L) {
    this.b = b
    this.sanft = !L.voll
    const s = this.eins + b
    for (let i = 0; i < 2; i++) {
      const t = s - this.anschlag[i]
      // Stetige Kurve 0 -> 1 -> 0 innerhalb von 1,39 Schlägen.
      const v = t > 0 ? weich(t / .24) * (1 - weich((t - .24) / 1.15)) : 0
      this.hand[i] = v
      this.hub[i] = this.richtung[i] * v
    }
    const rueck = weich((b - 28) / 8)
    this.weg = weich((s - this.ab) / 14) * (1 - rueck)
    this.rest = 1 - this.weg
    this.an = b >= -1e-6
    this.kraft = this.an ? (this.sanft ? .46 * weich(b / 1.7) : 1) : 0
    // Vor den vorhandenen Einzel- und Gesamtwachen.
    const aus = L.aus
    if (aus.laser) {
      if (this.rest <= 1e-4) aus.laser = null
      else for (const l of aus.laser) for (let c = 0; c < 3; c++) l.farbe[c] *= this.rest
    }
    let da = false
    for (const S of A.staebe) {
      S.glut *= this.rest > 1e-4 ? this.rest : 0
      if (this.an) this.teil.stab?.(S, this)
      if (S.glut > .002) da = true
    }
    aus.staebe = da ? A.staebe : null
  }
  stelle(L, nah) {
    if (L.zustand?.getragen || L.zustand?.vier) return
    const A = L.anlage, aus = L.aus, w = aus.werte
    const rest = this.rest > 1e-4 ? this.rest : 0
    // Das Pultlicht auf den Wangen und die Schrift
    // bleiben am eigenen Regler. Die Wand geht zuerst.
    for (const l of A.lampen) {
      const r = l.g.rolle
      const wand = r === 'oben' || r === 'unten' || r === 'gegen' || r === 'binder'
      const f = 1 - (wand ? .978 : .86) * (wand ? 1 - this.rest ** 2 : this.weg)
      for (let c = 0; c < 3; c++) w[l.i * 3 + c] *= f
      if (this.an) this.teil.rand?.(l, w, this)
    }
    for (const k of nah.koepfe) k.zielkraft *= rest
    for (const K of A.koepfe) {
      const lampe = aus.strahler[K.i]
      lampe.staerke *= rest
      if (this.kraft && K.platz < A.kegel && !lampe.ort)
        this.teil.kopf(K, lampe, this, A, L.zustand.zuege?.B?.tafel ?? 7)
    }
    if (this.an) this.teil.nah?.(nah, this)
  }
}

// Vier Wandpaare in ihrer echten Reihenfolge.
// Die vorige Reihe bleibt kurz als Abstand stehen.
const rueckweg = {
  ab: 39 * 60, name: 'rueckweg', raum: 'berghall',
  stab(S, a) {
    const n = S.reihen - 1 - S.reihe
    const t = a.b - n * 2
    if (t < 0 || a.b >= 24) return
    const i = +(S.x > 0), v = a.hand[i]
    const letzte = S.reihe === 0
    const auf = a.sanft ? weich(t / 1.3) : .85 + .15 * weich(t / .24)
    const ab = letzte ? 1 - weich((a.b - 19) / 4) :
      1 - weich((t - 1.9) / 2.3)
    const an = auf * ab * (letzte ? .91 : 1.03)
    S.farbe = weiss
    S.glut = an * (a.sanft ? .56 + .022 * v : 1 + .31 * v)
  },
  kopf(K, l, a, A, tafel) {
    if (!K.hinten || !K.aussen) return
    const i = +!K.links, x = seite(K.links)
    const ende = 1 - weich((a.b - 17 - i) / 4)
    if (ende <= 0) return
    const weg = weich(a.b / 7)
    const z = a.hub[i]
    // Die lichte Bahn zwischen Uhr und Wand läuft
    // bis neben die erste Reihe. Die Tiefe wird kürzer.
    strahl(K, l, x * (5.45 - .83 * weg + .28 * z), 7.3,
      1.58 + .51 * weg + .24 * z, stahl,
      a.kraft * ende * (71 - 18 * weg + (a.sanft ? 1 : 12) * a.hand[i]),
      2.05 + .20 * z, tafel)
  },
  nah(N, a) {
    for (let i = 0; i < 2; i++) {
      const t = a.b, h = a.hub[i], v = a.hand[i]
      const f = fenster(t, 0, .48, 19 + i, 4)
      if (f <= 0) continue
      // Vom Turm an der Tafel zur jeweils offenen Röhre.
      // Der Finger zieht das Ende auf seiner Seite hoch.
      const y = 19 - 3 * weich(t / 2) - 3 * weich((t - 2) / 2) -
        2.5 * weich((t - 4) / 2)
      const w = a.seite * (i ? -1 : 1)
      N.stelle(2 + i, -5.9, 5.53 + .29 * w + .64 * h, y,
        f * (347 + (a.sanft ? 5 : 93) * v), .019 + .003 * h, weiss)
    }
  }
}

// Das Blau liegt nach dem Schnitt über dem Kupfer
// der Gegenseite. Die Seiten wechseln mit dem Abend.
const blau = [.038, .27, 1], kupfer = [1, .405, .065]
const kreuz = {
  ab: 19 * 60, name: 'kreuz', raum: 'rombus',
  kopf(K, l, a, A, tafel) {
    if (K.hinten || !K.aussen) return
    const i = +!K.links, x = seite(K.links), kalt = a.seite === -x
    const an = 1 - weich((a.b - (kalt ? 20 : 17)) / 4)
    if (an <= 0) return
    const zu = 1 - weich(a.b / 2)
    const y = A.R.vorn + 1.75
    const h = 2.05 + y * (.259 + .015 * zu)
    // An der Eins laufen beide von außen aufeinander.
    // Jede Hand nimmt ihre eigene Linie ein Stück mit.
    const griff = (a.hub[0] + a.hub[1]) * .18
    strahl(K, l, x * 1.5 * zu + griff, y, h + .13 * a.hub[i],
      kalt ? blau : kupfer, a.kraft * an *
      ((kalt ? 173 : 136) + (a.sanft ? 2 : 32) * a.hand[i]),
      2.52 + .38 * a.hub[i], tafel)
  },
  rand(l, w, a) {
    if (l.g.rolle !== 'saeule' && l.g.rolle !== 'box') return
    const i = +(l.x > 0), kalt = a.seite === l.x
    const ton = kalt ? blau : kupfer
    const f = l.g.rolle === 'box' ? .19 : .067
    const v = f * a.kraft * fenster(a.b, .12, 1.85, kalt ? 20 : 17, 4)
    if (v <= 0) return
    const impuls = 1 + (a.sanft ? .03 : .26) * a.hand[1 - i]
    for (let c = 0; c < 3; c++) w[l.i * 3 + c] += ton[c] * v * impuls
  }
}

// Ein gemeinsames Ziel, auch wenn eine Serie läuft.
// Der weiße Kopf wird erst auf der Eins aufgezogen.
const indigo = [.20, .15, 1], gold = [1, .55, .058]
const nadeloehr = {
  ab: 59 * 60, name: 'nadeloehr', raeume: ['rombus', 'berghall'],
  kopf(K, l, a, A, tafel) {
    const hoch = a.raum === 'berghall'
    const nadel = (hoch ? K.hinten : !K.hinten) && K.innen &&
      K.links === (a.seite === 1)
    if (!nadel && (K.hinten || !K.aussen)) return
    const i = +!K.links
    const k = a.seite === -seite(K.links)
    const ab = nadel ? 17 : k ? 21 : 19
    const an = (1 - weich((a.b - ab) / (nadel ? 1.5 : 3.5))) * a.kraft
    if (an <= 0) return
    const y = A.R.vorn + (hoch ? 2.25 : 2.16)
    const x = (-a.seite * (hoch ? .103 : .082)) * y + .24 * (a.hub[0] + a.hub[1])
    const h = 2.05 + y * (hoch ? .296 : .264) + .105 * (a.hub[0] - a.hub[1])
    const ton = nadel ? weiss : k ? indigo : gold
    const v = nadel ? 93 : (k ? 147 : 107) + (a.sanft ? 2 : 29) * a.hand[i]
    strahl(K, l, x, y, h, ton, v * an, nadel ? 1.39 : 2.12 + .25 * a.hub[i], tafel)
  }
}

export const BILDER = [rueckweg, kreuz, nadeloehr]
