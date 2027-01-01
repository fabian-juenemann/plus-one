import {suchstand213} from "../../einstellungen.js"
const vorderlicht207 = new URLSearchParams(suchstand213).get('vorderlicht207') === '1'
function filter207(farben, typ) {
  const paar = [
    [[.26,.46,.74],[.51,.64,.78]],
    [[.26,.54,.67],[.76,.50,.35]],
    [[.36,.51,.68],[.86,.60,.36]],
    [[.41,.48,.68],[.64,.63,.66]]
  ][typ]
  for (let i=0; i<2; i++) {
    const a=farben[i], b=paar[i]
    const f=b.map((x,j)=>.91*x+.09*a[j])
    const y=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
    const k=Math.min(1,y(a)/y(f),Math.max(...a)/Math.max(...f))
    farben[i]=f.map(x=>x*k)
  }
  return farben
}
// Jeder Buchstabe ist ein vorhandener Ton aus PALETTEN.
// Die beiden Codes einer Platte bleiben auch bei einem
// Hallenwechsel und beim Nachladen der Noten dieselben.
// Nach Härte, Wärme und Ruhe des Katalogs eingeteilt.
// Innerhalb eines Satzes hat jeder Titel einen eigenen
// Platz. Erst die hellen Akzente verbinden die Sätze.
const PAARE = [
  { 'last-warning': 'GJ', hotfixx: 'CD', 'reborn-b': 'AC',
    'cheese-burger': 'KM', 'mode-two': 'NM',
    'torture-chamber': 'GH', neunziger: 'CG', 'warm-flesh': 'EC' },
  { 'stand-your-ground': 'LO', 'world-rev-kurz': 'AB',
    'solitary-enzyme': 'CB', asymmetric: 'EF', purgatory: 'KO' },
  { 'ai-chous': 'IJ', quantum: 'EI', angular: 'NO', overfeeding: 'LN' },
  { 'paramo2-brendon': 'KN', 'paramo2-magdalena': 'GI' }
].map(l => new Map(Object.entries(l)))
// Ausnahme für die zwei gemeinsamen Platten. Im Rombus
// bleiben beide Blaupaare und die Blende zu Ai Chous.
// In der hohen Halle steht das Gelb der alten Lampen
// am Treppenhaus und auf der hinteren Traverse.
const HALLENPAAR = new Map([['stand-your-ground', 'LP'], ['cheese-burger', 'KP']])
const BERNSTEIN = [1, .65, .008]
// Die Reserve überschneidet sich nicht mit dem Katalog.
const RESERVE = [
  ['AE', 'CH', 'AG', 'GD'], ['AL', 'HM', 'AO', 'CL'],
  ['FB', 'HB', 'CI', 'JN'], ['DO', 'JO', 'FK', 'FD']
]
const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
const ORTE = { gegen: 1, kante: 1, fassade: .92, nischen: .86,
  bar: .82, oben: .75, unten: .65, treppe: .55, saeule: .45,
  boden: .35, senkrecht: .48, box: .05, blinder: .2, hof: .85 }
const y = f => .2126 * f[0] + .7152 * f[1] + .0722 * f[2]
const STIMMEN = ['kick', 'bass', 'hihat', 'klatsche', 'stimme']
const HALTEN = 64
const STILL = new Set(['groove', 'klein', 'uebergang', 'ankommen'])
const ANSTIEG = 40

// Von eng und trocken bis weit und weich. Zuerst eine
// klare Form, dann ein Gegenstück in anderer Richtung.
const STIMMENBUCH = {
  rombus: [
    ['gitter kreuz klingen faecher treppe zelt welle muster', 'dachwelle reihenlauf stabpfeil stabruhig stabwelle gegenwash', 4, 1],
    ['kreuz faecher gitter welle treppe zelt klingen muster', 'stabruhig stabpfeil dachwelle stabwelle gegenwash reihenlauf', 5, 0],
    ['zelt welle faecher muster kreuz gitter klingen treppe', 'gegenwash stabwelle zug stabruhig dachwelle stabpfeil', 3, 0],
    ['muster zelt welle faecher gitter kreuz treppe klingen', 'stabwelle zug stabruhig gegenwash reihenlauf dachwelle', 1, 3]
  ],
  berghall: [
    ['gitter saeulen kreuz zelt einzelne', 'gegenlicht stabruhig dachwelle gegenwash muster', 5, 2],
    ['kreuz einzelne saeulen gitter zelt', 'stabruhig gegenwash gegenlicht dachwelle muster', 6, 1],
    ['zelt einzelne kreuz gitter saeulen', 'gegenwash dachwelle stabruhig gegenlicht muster', 4, 3],
    ['einzelne zelt saeulen kreuz gitter', 'dachwelle muster gegenlicht gegenwash stabruhig', 6, 0]
  ]
}

export function auswahl(raum, seite, P, vorher) {
  const { haerte, waerme, ruhe } = seite.regler
  const typ = haerte >= .70 || haerte >= .6 && waerme < .28 ? 0
    : ruhe > .75 ? 3 : waerme >= .40 || haerte < .5 ? 2 : 1
  const id = seite.p.id
  // Die festen Plätze lösen Gleichstände im Katalog auf.
  // Neue Titel beziehen beide Regler aus charakter.js.
  let code = PAARE[typ].get(id)
  // Ein Deck mit bloßer Kennung hat dieselbe Farbe.
  if (!code) code = PAARE.find(k => k.has(id))?.get(id)
  if (raum === 'berghall') code = HALLENPAAR.get(id) ?? code
  if (!code) {
    const vorrat = RESERVE[typ]
    let n = 0
    for (const c of String(id)) n = (n * 31 + c.charCodeAt(0)) >>> 0
    code = vorrat[n % 4]
    if (vorher?.code === code && vorher.id !== id) code = vorrat[(n + 1) % 4]
  }
  const [a, b, c, d, e] = P.rombus, h = P.berghall
  const ton = { A: a[0], B: a[1], C: b[0], D: b[1], E: c[0], F: c[1], G: d[0],
    H: d[1], I: e[0], J: e[1], K: h[0][0], L: h[0][1], M: h[2][1], N: h[3][1], O: P.sonst[0][0], P: BERNSTEIN }
  const farben = [ton[code[0]], ton[code[1]], code === 'IJ' ? e[2] : a[2]]
  if(vorderlicht207 && raum==='rombus')filter207(farben,typ)
  const [oben, unten, zug, ort] = STIMMENBUCH[raum][typ]
  const frei = l => l.split(' ').filter(x => !vorher?.figuren.includes(x))
  const koepfe = frei(oben).slice(0, 2)
  const zweite = frei(unten).filter(x => !koepfe.includes(x)).slice(0, 2)
  const warm = raum === 'berghall' ? farben.findIndex((f, i) => i < 2 && f[0] > f[2]) : -1
  return { id, code, farben, koepfe, zweite, figuren: koepfe.concat(zweite), typ, zug, ort, warm }
}

// Die Lampen gleicher Tiefe wechseln nacheinander.
// Die Reihenfolge stammt aus dem Raum, nicht aus der Zeit.
function sortiere(alle) {
  alle.sort((a, b) => b.tiefe - a.tiefe || a.x - b.x)
  alle.forEach((g, i) => {
    g.farbstart = .76 * i / Math.max(1, alle.length - 1)
    g.mischfarbe = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  })
}

export class Plattenbild {
  constructor(raum, P, anlage, vorher) {
    this.raum = raum
    this.P = P
    this.vorher = vorher
    this.ersterDrop = false
    this.dunkel = raum === 'berghall' &&
      new URLSearchParams(suchstand213).get('eintritt') === 'dunkel'
    this.schritte = 0
    this.licht = 0
    this.mischung = 0
    const { lampen, koepfe, staebe, R } = anlage
    for (const L of lampen) L.tiefe = L.g.tiefe ?? ORTE[L.g.rolle] ?? .5
    for (const K of koepfe) {
      K.tiefe = (K.py - R.vorn) / Math.max(1, R.hinten - R.vorn)
      K.x = K.px
    }
    for (const S of staebe) S.tiefe = S.q
    sortiere([...lampen, ...koepfe, ...staebe])
    this.n = koepfe.length
    this.anzahl = 0
    this.atem = 1
    this.hell = new Float32Array(this.n)
    this.ton = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
    this.staerken = P[raum].map(paar => paar.map(y))
  }

  // Am Ohr, vor dem Lichtbuch. Der zweite Kanal ist beim
  // Vorladen noch stumm. Erst der Mischer öffnet ihn.
  lies(z, s, p, dt) {
    this.dt = dt
    if (z.moment === 'drop' && this.eins !== z.letzterDrop) {
      // Das Spiel meldet den Umzug. Im Prüfstand beginnt
      // die geladene Halle unmittelbar mit dem Halt.
      this.gang = this.dunkel && !this.ersterDrop &&
        (this.vomGang || !this.imSaal && z.vorher === 'halt')
      this.eins = z.letzterDrop
      this.ersterDrop = true
    }
    if (this.raum === 'berghall') {
      if (z.moment === 'rollen' && z.art === 'eigen') this.gang = false
      if (z.raum !== 'weg' && (STILL.has(z.moment) || z.moment === 'aufbau')) this.imSaal = true
      if (z.moment === 'ankommen' && !this.ersterDrop) this.einlass ??= z.seit
      this.vorEins = !this.ersterDrop && this.einlass != null
      this.tuer = this.vorEins && (STILL.has(z.moment) || z.moment === 'break')
      if (this.tuer) {
        // Nur den Abstand zweier echter Anschläge zählen.
        // Nach einer Pause höchstens einen Schlag mitnehmen.
        const hand = Math.max(z.hand.l, z.hand.r)
        if (hand >= this.einlass && hand !== this.griff) {
          if (!z.ruht && this.griff != null) {
            this.schritte += Math.min(1, Math.max(0, hand - this.griff))
            this.licht = weich(this.schritte / ANSTIEG)
          }
          this.griff = hand
        }
      }
    }
    if (!p?.vorn?.p?.id) return
    if (this.platte?.id !== p.vorn.p.id) {
      const weiter = !!this.platte
      const letzte = this.platte ?? this.vorher
      this.platte = this.neu?.id === p.vorn.p.id ? this.neu : auswahl(this.raum, p.vorn, this.P, letzte)
      this.neu = null
      this.ein = [-Infinity, -Infinity, -Infinity, -Infinity, -Infinity]
      this.war = [0, 0, 0, 0, 0]
      this.anzahl = weiter || this.ersterDrop ? this.n : 0
      this.letzterKopf = -Infinity
      this.hell.fill(this.anzahl ? 1 : 0)
      this.start = this.zweit = this.wechsel = null
      this.kopf = this.teil = 0
      this.bild = 0
      this.frisch = true
      this.#raumzug(z)
    }
    if (p.hinten && p.hinten.p.id !== this.neu?.id) this.neu = auswahl(this.raum, p.hinten, this.P, this.platte)
    if (!p.hinten) this.neu = null
    this.mischung = this.neu ? p.anteil : 0
    this.leise = STILL.has(z.moment)
    this.moment = z.moment
    this.anfang = !this.ersterDrop && z.moment === 'ankommen'
    this.halten = z.moment === 'groove' && this.bild === 0 &&
      (this.zweit === null || s < this.wechsel + (vorderlicht207 && this.raum==='rombus' ? 128 : HALTEN))
  }

  #raumzug(z) {
    const Z = z.zuege
    if (!Z) return
    const liste = Z.B.liste
    // Nur diese Instanz umstellen. Extra bleibt für den
    // Zuruf frei. Aufbau und Release behalten ihre Listen.
    const e = liste.groove[this.platte.zug]
    const lang = { ...e, bild: (L, k) => {
      if (this.tuer) return 1
      // Das lange Gegenlicht bleibt unter der Tafel.
      if (this.raum === 'rombus' && L.art === 'gegen') {
        if (this.platte.zug === 5) return [.74, .15]
        if (this.platte.zug === 4) return [.34, .045]
        if (this.platte.zug === 3) return [.7, .045]
      }
      if (this.raum === 'berghall' && this.platte.zug === 4 && L.art === 'gegen') return [.45, .42 + .15 * k.m.stimme]
      if (!this.halten) return e.bild(L, k)
      // Ein Ort bleibt vorn. Nur die Musik bewegt ihn.
      const b = k.b
      k.b = 4 + .50 * k.m.kick + .65 * k.m.bass
      const wert = e.bild(L, k)
      k.b = b
      return wert
    } }
    Z.A.gesetzt = { groove: lang, klein: lang, uebergang: lang }
    if (STILL.has(z.moment)) Z.A.moment = null
    if (Z.gross && !this.gross) {
      this.gross = Z.gross
      Z.gross.liste = Z.gross.liste.map(e => ({ ...e, geht: z =>
        !(z.moment === 'groove' && (this.zweit === null || this.halten)) && e.geht?.(z) !== false }))
    }
  }

  // Kein Einsatz aus dem Ersatz-Vierertakt. Im Groove
  // öffnet zuerst der Bass, dann eine zweite Stimme.
  hoere(z, s, m) {
    if (!this.platte || z.moment !== 'groove' || !m?.echt) return false
    this.atem = .86 + .15 * m.bass + .12 * m.kick + .08 * m.stimme
    let tief = false, oben = false, kommt = false, anschlag = false
    for (let i = 0; i < STIMMEN.length; i++) {
      const v = m[STIMMEN[i]], ein = v > this.war[i] + .18
      this.war[i] = v
      if (!(v > (i === 4 ? .42 : .28))) continue
      if (ein) anschlag = true
      if (s - this.ein[i] > 4) kommt = true
      this.ein[i] = s
      if (ein || s === z.seit) {
        if (i < 2) tief = true
        else oben = true
      }
    }
    // In der hohen Halle dürfen zwei Kegel nicht auf
    // demselben Schlag aufgehen. Ohne Anschlag wartet
    // der nächste auch nach Ablauf der Sperre weiter.
    const frei = this.raum !== 'berghall' || s - this.letzterKopf >= 1.9
    if (anschlag && frei && this.anzahl < this.n) {
      this.letzterKopf = s
      this.anzahl++
      if (this.zweit !== null && this.bild === 0) this.wechsel = s + 2
    }
    if (this.start === null && (tief || oben)) {
      this.start = s
      this.tief = tief
      return true
    }
    if (this.start === null) return false
    if (this.zweit === null) {
      if (!(this.tief ? oben : tief)) return false
      this.zweit = s
      this.wechsel = s
      this.halten = true
      return true
    }
    const ruf = z.wirkung?.get('strahl')
    if (ruf?.einsatz && s >= ruf.schlag && s - ruf.schlag < .25) kommt = true
    if (!kommt || s - this.wechsel < (vorderlicht207 && this.raum==='rombus' ? 128 : HALTEN) || this.bild >= 2) return false
    if (this.bild++ === 0) this.kopf = 1
    else this.teil = 1
    this.wechsel = s
    return true
  }

  kraft(name) {
    if (this.moment !== 'groove') return 1
    if (this.raum === 'rombus') {
      if (name === 'zelt' || name === 'gegenwash') return .67
      if (name === 'gitter' || name === 'kreuz') return .84
      if (name === 'faecher' || name === 'welle') return .94
    } else {
      if (name === 'saeulen') return .68
      if (name === 'gitter') return .72
      if (name === 'kreuz') return this.platte.warm < 0 ? .78 : 1.10
    }
    return 1
  }

  wand(a) {
    if (this.tuer && a.platte) return 0
    if (!a.platte || this.moment !== 'groove') return 1
    // Ein Stahlfilter lässt mehr als doppelt so viel
    // Licht durch wie ein blauer. Nur am Gegenlicht
    // ausgleichen. Der Impuls der Hand bleibt frei.
    if (a.name === 'gegenlicht') return Math.min(1, .48 / y(this.platte.farben[0]))
    if (this.raum === 'berghall' && a.name === 'dachwelle') return .58
    return 1
  }

  auf(K) {
    if (this.moment !== 'groove') return 1
    const i = K.i
    if (K.platz < this.anzahl) this.hell[i] = Math.min(1, this.hell[i] + this.dt / .75)
    return weich(this.hell[i])
  }

  namen(m) {
    if (m === 'ankommen') return ['verfolger']
    const p = this.platte
    if (m === 'uebergang') return [p.koepfe[this.kopf], p.zweite[this.teil]]
    if (this.start === null) return ['verfolger']
    return this.zweit === null || m === 'klein' ? [p.koepfe[this.kopf]] : [p.koepfe[this.kopf], p.zweite[this.teil]]
  }

  // Der Dimmer der bisherigen Aufbauten und Releases
  // bleibt gleich, auch wenn der Farbfilter wechselt.
  pegel(buch, dt, eins) {
    const farben = this.platte.farben
    for (let j = 0; j < 3; j++) {
      const f = farben[j], soll = buch ? y(buch[j]) : this.dimmer?.[j] ?? y(f)
      const h = (eins || !this.da ? soll : soll + (y(this.ton[j]) - soll) * Math.exp(-dt / .12)) / y(f)
      for (let k = 0; k < 3; k++) this.ton[j][k] = f[k] * h
    }
    this.da = true
    return this.ton
  }

  // Die erste Eins hinter der Tür. Gleiche Figuren,
  // zwei Filter, weniger Licht auf Reihen und Wänden.
  // Die volle Folge läuft im Hintergrund weiter.
  #gang(A, aus) {
    const farben = this.platte?.farben ?? this.P.berghall[0]
    const warm = this.platte?.warm === 0 ? 0 : 1
    const kalt = farben[1 - warm], rand = farben[warm]
    const w = aus.werte
    for (const L of A.lampen) {
      const { rolle, seite } = L.g
      const o = 3 * L.i
      const f = seite === 'r' || rolle === 'unten' || rolle === 'fassade' ? rand : kalt
      const v = .25 * (.2126 * w[o] + .7152 * w[o + 1] + .0722 * w[o + 2])
      const h = Math.min(rolle === 'rand' ? .14 : rolle === 'gegen' ? .045 : .085, v) / y(f)
      for (let c = 0; c < 3; c++) w[o + c] = f[c] * h
    }
    for (const K of A.koepfe) {
      const b = aus.strahler[K.i]
      b.farbe = (K.hinten || K.aussen) && !K.links ? rand : kalt
      const h = b.staerke * (K.hinten ? .46 : .13)
      b.staerke = h / (1 + h / 5)
    }
    if (aus.kante) aus.kante = { farbe: kalt, kraft: aus.kante.kraft * .55 }
  }

  // Farbe der vorhandenen Raumlampen einschließlich der
  // Dropformen. Nach der Filmprobe bekommt der kalte
  // Hintergrund in Rombus einen kleinen Lichtausgleich.
  // Pult, Tafel und die Antwort der Blitzlampen sind separat.
  toene(A, aus, z, form) {
    if (z.schlaglicht) return
    if (this.gang && (z.moment === 'drop' || z.moment === 'rollen')) return this.#gang(A, aus)
    if (!this.platte) return
    const hintergrund = this.raum === 'rombus' && (z.moment === 'drop' || z.moment === 'rollen')
    const groove = this.raum === 'berghall' && z.moment === 'groove' && !this.tuer
    const farbig = this.vorEins || this.gang
    const w = aus.werte
    for (const L of A.lampen) {
      const o = L.i * 3, r = w[o], g = w[o + 1], b = w[o + 2]
      const max = Math.max(r, g, b)
      if (max < .00001 || !farbig && Math.min(r, g, b) > .91 * max) continue
      const seite = L.g.seite === 'r' || L.g.rolle === 'unten' || L.g.rolle === 'fassade'
      const warm = (groove || this.tuer) && this.platte.warm >= 0
      const f = this.farben(L)[warm ? (seite ? this.platte.warm : 1 - this.platte.warm) : seite ? 1 : 0]
      const hinten = L.g.rolle === 'gegen' || L.g.rolle === 'binder' || L.g.rolle === 'boden'
      const gain = hintergrund && hinten && f[2] > f[0] ? 1.045
        : groove && L.g.rolle === 'gegen' ? .40
        : groove && L.g.rolle === 'unten' ? .83 : 1
      let hell = (.2126 * r + .7152 * g + .0722 * b) * gain
      if (this.tuer && hinten) hell = Math.min(hell, .018)
      if (this.tuer && L.g.rolle === 'unten') hell = Math.min(hell, .06)
      const h = hell / y(f)
      w[o] = f[0] * h
      w[o + 1] = f[1] * h
      w[o + 2] = f[2] * h
    }
    if (groove && this.platte.warm >= 0) {
      const { warm, farben } = this.platte
      for (const K of A.koepfe) {
        const b = aus.strahler[K.i]
        if (!b.staerke || !K.teil?.platte) continue
        const rand = K.hinten && (!K.links || K.aussen)
        const f = farben[rand ? warm : 1 - warm]
        b.staerke *= Math.min(1, y(b.farbe) / y(f)) * (rand ? .52 : .90)
        b.farbe = f
      }
    }
    if (farbig) {
      // Auch weiße Einsätze des Aufbaus durch die Filter
      // schicken. Pegel und Einsatz bleiben die der Hand.
      if (!this.tuer) for (const K of A.koepfe) {
        const b = aus.strahler[K.i]
        if (!b.staerke) continue
        const f = this.farben(K)[K.links ? 0 : 1]
        b.staerke *= y(b.farbe) / y(f)
        b.farbe = f
      }
      if (aus.kante) aus.kante.farbe = this.platte.farben[0]
      return
    }
    // Nur fremde Farben aus dem Lichtbuch. Verdiente
    // Strahler und das Motiv des Spielers behalten Vorrang.
    if (!form && A.buch < .001 && !z.gross && !(z.gipfelAb >= 0) && !z.zuege?.grossAnteil) return
    for (const K of A.koepfe) {
      const b = aus.strahler[K.i]
      if ((!form && K.teil !== null) || !b.staerke || !b.farbe || z.koepfe?.[K.i]?.bis > A.eben || A.eben - z.letzteNote < 5) continue
      const alt = b.farbe
      if (Math.min(...alt) > .91 * Math.max(...alt)) continue
      b.farbe = this.farben(K)[K.links ? 0 : 1]
      b.staerke *= y(alt) / y(b.farbe)
    }
  }

  farben(g) {
    const a = this.platte.farben
    if (!this.mischung) return a
    const t = weich((this.mischung - g.farbstart) / .24)
    if (!t) return a
    const b = this.neu.farben
    if (t >= 1) return b
    const c = g.mischfarbe
    for (let j = 0; j < 2; j++) {
      const u = a[j], v = b[j]
      // Bei Gegenfarben entsättigt nur diese Lampe kurz.
      // Kein braunes Zwischenlicht aus Orange und Cyan.
      const gegensatz = (u[0] - u[2]) * (v[0] - v[2]) < -.12 ||
        u[0] > .8 && v[0] > .8 && Math.abs(u[1] - v[1]) > .35
      const weiss = gegensatz ? .68 * 4 * t * (1 - t) : 0
      for (let i = 0; i < 3; i++) c[j][i] = (u[i] + t * (v[i] - u[i])) * (1 - weiss) + a[2][i] * weiss
    }
    for (let i = 0; i < 3; i++) c[2][i] = a[2][i] + t * (b[2][i] - a[2][i])
    return c
  }
}
