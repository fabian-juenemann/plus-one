import { LICHTREGIE } from '../kern/rechte.js'
import { ANTWORT } from './antwort.js'

// Dieselben vier Wege wie am Pult. Jede Spalte geht im
// nächsten Umlauf zur nächsten echten Lampe dieser Gruppe.
const WEGE = {
  rombus: ['binder', 'leiste', 'box', 'saeule', 'saeule'],
  kstreet: ['neon_oben', 'schild', 'lampions', 'fenster', 'laternen'],
  berghall: ['decke', 'reihe', 'rand', 'gegen', 'rand'],
  trezor: ['decke', 'hinten', 'punkte', 'rohr', 'hinten'],
  globe: ['staebe', 'hoerner', 'podest', 'thekenwand', 'wand'],
  sunrise: ['decke', 'rohr', 'birne', 'regal', 'industrie'],
  waterbridge: ['spots', 'bar', 'spots', 'bar', 'spots'],
  'elise-indoor': ['led', 'dreieck', 'rost', 'folie', 'box'],
  barn: ['kette', 'lampion', 'neonrest', 'laterne', 'kette'],
  gang: ['roehre', 'kaefig', 'notlicht', 'fuge', 'fuge'],
  hof: ['kerze', 'glut', 'kette', 'kerze', 'kette'],
  // Hier bleibt auch eine ausgeschaltete Lampe aus.
  kisskat: ['bild', 'faecher', 'bild', 'faecher', 'bild'],
  housegarden: ['scheibe', 'fluter', 'pflanzen', 'scheibe', 'ente'],
  'elise-yard': ['reihe', 'wand', 'reihe', 'wand', 'reihe']
}
// Schilder abseits der beiden großen Kästen an der Tafel.
// Vier Klangfarben, danach jeweils der Nachbar im selben Weg.
const SCHILDER = [['fisch', 'mond'], ['pfeil', 'schuhe'], ['tee', 'teigtaschen'], ['bad', 'ente', 'offen']]
const FEST = new Set(['tafel', 'bildschirm', 'pult', 'not'])
// Was von draussen kommt oder brennt, schaltet keine Hand ab. In der Stille
// behalten Himmel, Sonne und Ritzen den Stand aus dem Lichtbuch des Raums.
const DRAUSSEN = {
  kstreet: ['sonne', 'abend', 'nacht'],
  rombus: ['nacht', 'hof'],
  sunrise: ['himmel', 'sonne', 'ritzen', 'aussen'],
  barn: ['himmel', 'tagsonne', 'sonne', 'blau', 'rosa', 'gold'],
  gang: ['himmel', 'fenster'],
  hof: ['fern', 'feuer', 'glut', 'kerze']
}
const SCHONEN = new Set(['kisskat', 'housegarden', 'elise-yard', 'waterbridge'])
const STAHL = [.68, .82, 1], BLAU = [.20, .48, 1], WARM = [1, .61, .28]
// Der Raum bestimmt das Endbild. Auch ein sehr kurzer Text
// bekommt es vor dem Schnitt, in größeren Schritten.
const OBERGRENZE = {
  kstreet: { schild: .40, fenster: .105, neon_oben: .315, laternen: .13, lampions: .12 },
  rombus: { binder: .20, leiste: .15, box: .235, saeule: .185 },
  berghall: { decke: .23, reihe: .235, rand: .19, box: .285, gegen: .19 }
}
const nurHand = (raum, g) => {
  if (raum === 'elise-yard' && g.rolle === 'wand') return g.nr === 0
  if (raum === 'housegarden' && g.rolle === 'pflanzen') return g.name !== 'pflanzen_hinten'
  return true
}
// Nur für gerade dunkle Lampen. Sobald eine brennt, gibt
// ihr Lichtbuch selbst das Mischungsverhältnis vor.
function grundfarbe(name, g) {
  if (g.farbe) return g.farbe
  switch (name) {
    case 'rombus': return g.seite === 'l' ? [.07, .24, 1] : g.seite === 'r' ? [1, .74, .46] : STAHL
    case 'kstreet': return g.rolle === 'neon_oben' ? BLAU : WARM
    case 'trezor': return g.rolle === 'punkte' ? [.03, .07, 1] : [.93, .97, 1]
    case 'elise-indoor': return g.rolle === 'dreieck' ? [1, .15, .014] : g.rolle === 'led' ? [.05, .24, 1] : [1, .42, .08]
    case 'waterbridge': return g.rolle === 'bar' ? [1, .38, .06] : [.3, .6, 1]
    case 'globe': case 'sunrise': return g.rolle === 'staebe' || g.rolle === 'decke' ? [1, .97, .92] : WARM
    case 'barn': case 'hof': case 'gang': return WARM
    default: return STAHL
  }
}

export class Handlicht {
  constructor({ name, gruppen }) {
    this.name = name
    this.grund = LICHTREGIE[name]?.grund ?? 1
    this.schonen = SCHONEN.has(name)
    // Die vorhandenen Röhren über dem Kopf. Rombus hat sechs
    // Querreihen, Berghall vier senkrechte Paare.
    this.stab = new Float32Array(name === 'rombus' ? 18 : name === 'berghall' ? 8 : 0)
    this.spalten = name === 'rombus' ? 3 : 2
    this.reihen = this.stab.length / this.spalten
    this.gruppen = gruppen
    this.schilder = name === 'kstreet' ? SCHILDER.map(weg => weg.map(n =>
      gruppen.findIndex(g => g.name === 'schild_' + n && !g.kasten)).filter(i => i >= 0)) : null
    const weg = WEGE[name] ?? []
    const lampen = gruppen.map((g, i) => ({ g, i })).filter(({ g }) => weg.includes(g.rolle) && nurHand(name, g))
    this.wege = weg.map(r => lampen.filter(l => l.g.rolle === r && !l.g.kasten).sort((a, b) => (b.g.tiefe ?? 0) - (a.g.tiefe ?? 0)))
    const T = ANTWORT[name]?.taste
    this.finger = Array.from({ length: 10 }, (_, f) => {
      const seite = f < 5 ? 'l' : 'r'
      const direkt = T?.je ? [T.je[f]] : T?.[seite]
      const da = direkt ? gruppen.findIndex(g => direkt.includes(g.name)) : -1
      if (da >= 0) return da
      const l = lampen.filter(x => x.g.seite === seite)
      const w = l.length ? l : lampen
      return w[f % w.length]?.i
    })
    this.farbe = gruppen.map(g => grundfarbe(name, g))
    this.deckel = Float32Array.from(gruppen, g => g.kasten ? .025 : OBERGRENZE[name]?.[g.rolle] ?? .33)
    this.ziel = new Float32Array(gruppen.length)
    this.ist = new Float32Array(gruppen.length)
    this.liste = []
    this.ordnung = []
    this.schaltbar = gruppen.flatMap((g, i) => FEST.has(g.rolle) || DRAUSSEN[name]?.includes(g.rolle) ? [] : [3 * i])
  }
  stand() {
    return { name: this.name, ziel: [...this.ziel], stab: [...this.stab] }
  }
  weiter(o) {
    if (o?.name !== this.name || o.ziel?.length !== this.ziel.length || o.stab?.length !== this.stab.length) return
    this.neu()
    this.ziel.set(o.ziel); this.ist.set(o.ziel); this.stab.set(o.stab)
    for (let i = 0; i < this.ziel.length; i++) if (this.ziel[i]) this.liste.push(i)
  }
  neu() {
    this.liste.length = 0
    this.ordnung.length = 0
    this.ziel.fill(0)
    this.ist.fill(0)
    this.stab.fill(0)
  }
  add(i, wert) {
    if (i == null || !(wert > 0) || FEST.has(this.gruppen[i]?.rolle)) return
    if (!this.ziel[i]) this.liste.push(i)
    const deckel = this.deckel[i]
    this.ziel[i] += (deckel - this.ziel[i]) * Math.min(.95, wert)
  }
  verteile(e) {
    if (!e.reihe || !this.wege.length) return
    const l = this.ordnung
    if (!l.length) {
      // Ein Umlauf durch die vier Stimmen, dann die jeweils
      // nächste Lampe. Die Zeichengruppen bleiben räumlich.
      const merke = i => { if (i != null && !FEST.has(this.gruppen[i]?.rolle) && !l.includes(i)) l.push(i) }
      for (let j = 0; j < this.gruppen.length; j++) for (const g of e.reihe) {
        merke(this.schilder?.[g]?.[j])
        merke(this.wege[g]?.[j]?.i)
      }
      for (const lampe of this.wege[4]) merke(lampe.i)
      for (const i of this.finger) merke(i)
    }
    const wort = e.worte ? Math.min(1, (e.nr + Number(e.wort)) / e.worte) : e.f
    const stand = e.f >= 1 ? 1 : Math.min(1, .61 * e.f + .39 * wort)
    const bis = stand * l.length
    for (let j = 0; j < bis; j++) {
      const i = l[j]
      if (!this.ziel[i]) this.liste.push(i)
      const anteil = Math.min(1, bis - j) * (.61 + .39 * stand)
      this.ziel[i] = Math.max(this.ziel[i], this.deckel[i] * anteil)
    }
    if (!e.worte && this.reihen) {
      for (let i = 0; i < this.stab.length; i++) {
        const an = this.reihen * stand - (this.reihen - 1 - Math.floor(i / this.spalten))
        this.stab[i] = Math.max(this.stab[i], Math.min(1, an))
      }
    }
  }
  griff(e) {
    this.verteile(e)
    const f = e.finger ?? 5
    this.add(this.finger[f], (this.schilder ? .062 : .135) + .42 * Math.min(1, e.teil * 7))
    if (this.schilder && e.wort) {
      const weg = this.schilder[e.gruppe]
      if (weg.length) this.add(weg[Math.floor(e.nr / 4) % weg.length], .88)
    }
    if (this.reihen) {
      // Immer vom anderen Ende der Halle zu den Händen.
      // Bei kurzen Texten übernimmt ein Wort mehrere Reihen.
      const m = this.reihen, n = Math.max(1, e.worte || m)
      const von = Math.min(m - 1, Math.floor(m * e.nr / n))
      const bis = Math.min(m, Math.max(von + 1, Math.floor(m * (e.nr + 1) / n)))
      const seite = f < 5 ? 0 : this.spalten - 1
      const j = (m - 1 - von) * this.spalten + seite
      this.stab[j] = Math.min(1, this.stab[j] + .095 + Math.min(.21, e.teil * 1.8))
      if (e.wort) for (let r = von; r < bis; r++) {
        const ab = (m - 1 - r) * this.spalten
        for (let i = 0; i < this.spalten; i++) {
          const stark = e.gruppe === 0 ? i === 1 : e.gruppe === 1 ? i !== 1 : i === seite
          this.stab[ab + i] = Math.min(1, this.stab[ab + i] + (stark ? .78 : .49))
        }
      }
      if (e.zeile) for (let i = 0; i < this.stab.length; i++) {
        if (this.stab[i] > 0) this.stab[i] += .45 * (1 - this.stab[i])
      }
      if (e.f >= 1) this.stab.fill(1)
    }
    const reihe = this.wege[e.gruppe]
    if (reihe?.length) {
      const i = Math.floor(e.nr / 4) % reihe.length
      if (!this.schilder || e.gruppe !== 1) this.add(reihe[i].i, e.wort ? .72 : .041 + e.teil)
    }
    if (e.zeile) for (const l of this.wege[4] ?? []) this.add(l.i, .41)
  }
  groove(e) {
    for (const l of this.wege[4] ?? []) this.add(l.i, .13 * e.auf)
  }
  halt(aus) {
    // Das Lichtbuch behält die Eins. Vor ihr steht der Schnitt.
    if (this.schonen) return
    const rgb = aus.werte
    for (let i = 0; i < this.schaltbar.length; i++) {
      const o = this.schaltbar[i]
      rgb[o] = rgb[o + 1] = rgb[o + 2] = 0
    }
    for (const kopf of aus.strahler) kopf.staerke = 0
    aus.kugel.an = 0
    aus.staebe = aus.laser = aus.kante = aus.pixel = null
    aus.halo = aus.nah = null
    aus.blendeHalten = true
  }
  bild(z, dt, roh, saal = 1) {
    if (this.schonen || !this.liste.length || z.moment === 'halt') return
    const an = z.moment === 'aufbau'
    const mal = this.grund * saal * (z.sanft === false ? 1 : .68) * (an ? 1 : .65)
    const glimmen = 1 - Math.exp(-dt / (an ? .082 : .24))
    for (let j = 0; j < this.liste.length; j++) {
      const i = this.liste[j], o = 3 * i
      const m = Math.max(roh[o], roh[o + 1], roh[o + 2])
      this.ist[i] += (this.ziel[i] - this.ist[i]) * glimmen
      const h = this.ist[i] * mal
      const c = this.farbe[i], k = Math.min(1, m * 6)
      for (let p = 0; p < 3; p++) {
        const farbe = c[p] * (1 - k) + k * roh[o + p] / Math.max(.02, m)
        roh[o + p] += h * (.86 * farbe + .14 * WARM[p])
      }
    }
  }
}
