import { RECHT } from '../kern/rechte.js'
import { Landelicht } from './landelicht.js'

// Reihenfolge vom Pult in die Tiefe. Die Spalten sind reale Gruppen der
// ausgelieferten Räume. Der letzte Eintrag benennt ruhige Lampen für den Halt.
// Kein Fenster, Himmel, Sonnenstand, Schriftzug, Bildschirm oder Pult.
const wege = {
  kstreet: ['laternen_vorn lichterketten', 'lampions', 'laternen_hinten', 'laternen_vorn lampions laternen_hinten'],
  rombus: ['boxen_links boxen_rechts', 'saeulen_links saeulen_rechts', 'traeger_2 traeger_3', 'boxen_links boxen_rechts saeulen_links saeulen_rechts'],
  kisskat: ['segel bar', 'lauf_1 lauf_2 lauf_3', 'flut_hinten bild_hinten', 'bar segel bild_hinten'],
  housegarden: ['stehlampen fransenlampe', 'pflanzen_links pflanzen_rechts', 'pflanzen_hinten wand', 'stehlampen lichterkette_1 lichterkette_2'],
  barn: ['laterne', 'lichterkette_1 lichterkette_2', 'lampions', 'laterne lichterkette_1 lichterkette_2 lampions'],
  berghall: ['treppe rand_links_1 rand_rechts_1', 'decke_2 decke_3', 'fassade nischen', 'treppe nischen bar'],
  waterbridge: ['spots', '', 'bar', 'bar'],
  'elise-yard': ['reihe_1', 'wand_links_1 wand_rechts_1', 'reihe_2 reihe_3', 'laternen reihe_1'],
  trezor: ['rot_gang', '', 'blau_punkte', 'rot_gang blau_punkte'],
  globe: ['staebe_1 staebe_2', 'staebe_3 staebe_4', 'staebe_5 staebe_6 wand', 'theke_warm theke_rot wand'],
  'elise-indoor': ['led_1 dreieck_1a dreieck_1c', 'led_2 dreieck_3', 'led_3 dreieck_4 dreieck_5', 'neon bar rost'],
  sunrise: ['theke regal', 'decke_b1 decke_b2 decke_b3', 'decke_c1 decke_c2 decke_c3', 'theke regal industrie']
}
const schutz = RECHT.wechsel | RECHT.pause | RECHT.messung | RECHT.takt | RECHT.handruhe | RECHT.moment
const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
// Ein einziger Zug bis zur Eins. Je Reihe wandert das Licht zwischen
// vorhandenen Flächen. Nur die dunklen Innenräume brauchen eine Untergrenze.
// Die Werte sind RGB in der Skala des Lichtbuchs, keine Strahler.
const restlicht = {
  'elise-indoor': [
    ['bar', .32, .186, .083], ['blau_links_a blau_rechts_a', .012, .057, .24],
    ['rost', .021, .10, .42], ['gegen', .235, .30, .36]
  ],
  berghall: [['treppe', .34, .19, .075], ['nischen', .18, .21, .24], ['fassade', .24, .20, .13]],
  kisskat: [['segel', .14, .035, .33], ['tuch_a tuch_c', .30, .12, .14], ['bild_hinten', .16, .055, .32]],
  globe: [['theke_rot', .28, .013, .008], ['theke_warm', .28, .16, .07], ['wand', .19, .17, .14]],
  housegarden: [['stehlampen', .27, .15, .06], ['fransenlampe', .24, .14, .06], ['pflanzen_hinten', .10, .18, .075]],
  rombus: [['boxen_links boxen_rechts', .14, .05, .025], ['saeulen_links saeulen_rechts', .14, .12, .09]],
  sunrise: [['regal', .22, .095, .04], ['theke', .21, .14, .075], ['industrie', .18, .15, .12]],
  trezor: [['rot_gang', .29, .012, .01], ['blau_punkte', .02, .07, .27]]
}
// Die zwei reinen Umfärbungen übernehmen weiter sämtliche Farben und Köpfe.
// Nur auf ihrer eigenen Eins darf die gehörte Phrase das vorhandene Licht
// räumlich staffeln. Der Nachschein des Halts bleibt dabei gesperrt.
function farbweg(z, d) {
  const g = z.zuege?.gross
  return d?.amOhr &&
    g?.e?.mitDropweg === true && g.aus?.zeigt && g.von === d.eins && g.abbruch == null
}
const offen = (L, z, weg, gemeinsam = false) => !z.ruht && !z.gipfel && !z.frei && !z.vier && !z.getragen &&
  !z.schlaglicht && !L.aus.schlaglicht && !L.schlaglicht?.nach && !L.anlage?.lampe?.da &&
  (!L.inszenierung?.hauptbild || gemeinsam) && !z.gross && (!(z.zuege?.grossAnteil > 0) || farbweg(z, weg)) &&
  !L.drops?.wunsch && !L.anlage?.wunsch && !(L.saalZiel < .5) && !(L.belegt?.() & schutz)

// Der Takt unter der Nadel zählt. Eine Spiel-Eins darf mitten auf der Platte
// liegen. Ausschließlich einmal beim hörbaren Drop auslesen, nichts nachladen.
function phrase(deck, s) {
  const p = deck?.stueck, start = Math.floor(deck?.taktBei?.(s) ?? NaN)
  const pegel = p?.pegelJeTakt
  let bass = 0, rest = 0, n = 0
  for (let i = start; n < 8 && i < start + 8; i++) {
    const oben = pegel?.rest?.[i], unten = pegel?.bass?.[i]
    if (Number.isFinite(oben) && Number.isFinite(unten) && Math.max(oben, unten) > -60) {
      bass += 10 ** (unten / 10)
      rest += 10 ** (oben / 10)
      n++
    }
  }
  return { platte: p?.id ?? null, takt: Number.isFinite(start) ? start : null, farbe: n >= 2 ? 10 * Math.log10((rest + 1e-12) / (bass + 1e-12)) : null }
}

// Der Charakter der Startplatten sitzt an einer konkreten Stelle im Raum.
// 0 gemeinsam, 1 vom ersten Feld, 2 vom letzten. Nur die hörbare ID zählt.
const auftakt = {
  barn: { estate: 0, ag: 2 },
  'elise-indoor': { 'bare-en-maind': 1, regular: 2 },
  'elise-yard': { 'ai-chous': 2, razor: 1 },
  waterbridge: { mothership: 0, envy: 2 },
  globe: { borokol: 1, 'ryko-patry': 2 },
  trezor: { 'stand-your-ground': 2, convex: 1 },
  rombus: { 'paramo2-magdalena': 0, asymmetric: 1 },
  housegarden: { kairo: 0, hervor: 1 },
  kstreet: { smallface: 2, neogafric: 1 },
  kisskat: { 'heads-earth': 2, prav: 1 },
  berghall: { 'paramo2-brendon': 2, angular: 0 },
  sunrise: { 'happy-people': 1, footwork: 2 }
}

function eroeffnung(anfaenge, name, klang, griffe, richtung) {
  const { platte, takt, farbe } = klang
  if (typeof platte !== 'string' || !platte || takt == null || takt < 0 || !Number.isFinite(farbe)) return 0
  const buch = auftakt[name], bekannt = Object.hasOwn(buch, platte)
  if (!bekannt && griffe < 3) return 0
  const vor = anfaenge.get(name)
  let nr = bekannt ? buch[platte] : richtung
  // Noch einmal mit derselben Platte im selben Abend. Beim zweiten
  // Besuch antwortet das Deck, bei gleicher Richtung geht alles zusammen auf.
  if (vor?.platte === platte && vor.nr === nr) nr = nr === richtung ? 0 : richtung
  anfaenge.set(name, { platte, nr })
  return nr
}

export class Dropregie {
  anfaenge = new Map()
  raum(L, raum) {
    L.zustand.dropweg = null
    this.an = Object.hasOwn(wege, raum.name)
    if (this.name !== raum.name) this.anzahl = this.letzter = 0
    this.name = raum.name
    this.lande = this.an ? new Landelicht(raum) : null
    this.neu()
    if (!this.an) return
    const index = new Map(raum.gruppen.map((g, i) => [g.name, i]))
    const [vorn, mitte, hinten, rest] = wege[raum.name].map(l => l.split(' ').filter(n => n && index.has(n)).map(n => index.get(n)))
    this.felder = [vorn, mitte, hinten]
    this.rest = rest.map(i => 3 * i)
    this.bild = new Float32Array(3 * rest.length)
    const bahn = restlicht[raum.name]
    this.bahn = []
    bahn?.forEach(([orte, ...farbe], j) => {
      for (const ort of orte.split(' ')) if (index.has(ort)) {
        this.bahn.push({ o: 3 * index.get(ort), ort: j / (bahn.length - 1), farbe })
      }
    })
  }
  neu() {
    this.griffeDrop = this.wechselDrop = 0
    this.handDrop = null
    this.wortDrop = this.anteilDrop = 0
    this.still = null
    this.halt = null
    this.bild?.fill(0)
  }
  griff(e, anfang) {
    if (!this.an || e.hand !== 'l' && e.hand !== 'r') return
    // Der erste Buchstabe darf vor der Ansage am Ohr eintreffen.
    const a = anfang ?? this
    if (a.handDrop && a.handDrop !== e.hand) a.wechselDrop = (a.wechselDrop ?? 0) + 1
    a.handDrop = e.hand
    if (e.wort) a.wortDrop = (a.wortDrop ?? 0) + 1
    if (Number.isFinite(e.f)) a.anteilDrop = Math.max(a.anteilDrop ?? 0, Math.min(1, e.f))
    a.griffeDrop = (a.griffeDrop ?? 0) + 1
  }
  moment(L, e, anfang) {
    const z = L.zustand, m = e.nach
    const art = this.lande?.aufbau
    this.halt = null
    this.lande?.moment(L, e, this.handDrop)
    if (!this.an || z.frei || z.gipfel || e.neuerRaum || e.raum === 'weg' || e.taktmodus ||
        e.bogen === 'handruhe' || L.drops?.wunsch || L.anlage?.wunsch) {
      z.dropweg = null
      this.neu()
      return
    }
    if (m === 'aufbau') {
      this.neu()
      this.griffeDrop = anfang?.griffeDrop ?? 0
      this.wechselDrop = anfang?.wechselDrop ?? 0
      this.handDrop = anfang?.handDrop ?? null
      this.anteilDrop = anfang?.anteilDrop ?? 0
      this.wortDrop = anfang?.wortDrop ?? 0
      z.dropweg = { art: 'aufbau' }
      return
    }
    if (m === 'halt') {
      if (art && this.bahn.length && this.griffeDrop && Number.isFinite(e.drop) && e.drop > e.schlag &&
          (!e.raum || e.raum === this.name)) this.halt = { ab: e.schlag, bis: e.drop, art }
      return
    }
    if (m === 'rollen' && e.art !== 'eigen' && z.dropweg?.eins != null) return
    if (m !== 'drop' || !offen(L, z) || z.raum === 'weg') {
      z.dropweg = null
      this.neu()
      return
    }
    if (z.dropweg?.eins === e.schlag) return
    const deck = L.puls?.kanal?.(e.schlag)?.deck
    const klang = phrase(deck, e.schlag)
    const griffe = this.griffeDrop ?? 0
    const geteilt = griffe > 2 && this.wechselDrop * 2 >= griffe - 1
    // Bei ähnlicher Balance entscheidet die gespielte Folge.
    const richtung = klang.farbe == null || Math.abs(klang.farbe) < 3 ? (geteilt ? 2 : 1) : klang.farbe > 0 ? 2 : 1
    let nr = richtung
    if (!this.anzahl) {
      nr = deck?.laeuft === false || e.art === 'eigen' && e.nummer === 2 ? 0
        : eroeffnung(this.anfaenge, this.name, klang, griffe, richtung)
      this.erster = nr
    } else if (this.anzahl === 2) {
      // Nur noch eine der drei Bewegungen fehlt.
      nr = 3 - this.erster - this.letzter
    } else if (nr === this.letzter) {
      nr = this.anzahl === 1 || !geteilt && Math.abs(klang.farbe ?? 0) < 3 ? 0 : 3 - nr
    }
    // Kraft und Zeit der Musik bleiben erhalten. Nur die Weite des Wegs
    // bis zur Rückkehr des Grundlichts hängt von der klanglichen Balance ab.
    const laenge = 8 - 1.8 * Math.tanh((klang.farbe ?? 0) / 10)
    this.letzter = nr
    this.anzahl++
    z.dropweg = { art: ['nah', 'tiefe', 'weite'][nr], nr, eins: e.schlag,
      hand: this.handDrop, laenge, griffe, geteilt, ...klang,
      amOhr: deck?.laeuft === true && !!klang.platte && klang.takt >= 0 && Number.isFinite(klang.farbe) }
    this.lande?.weg(L, L.uhr?.schlagAmOhr?.(), z.dropweg)
  }
  // Vor Anlage, Handantwort und Trägheit, ausschließlich im Lichtbuch.
  verteile(L, s) {
    const z = L.zustand, d = z.dropweg
    if (this.lande?.plan && (z.ruht || (L.belegt?.() & schutz))) this.lande.plan = null
    if (z.moment === 'aufbau' && this.handDrop && !z.handschluss && offen(L, z)) {
      this.lande?.griff(L, s, this.anteilDrop, this.wortDrop, this.handDrop)
    }
    if (this.lande?.weg(L, s, d)) return
    if (d?.eins == null || !offen(L, z, d) || z.moment !== 'drop' && z.moment !== 'rollen') return
    const b = s - d.eins
    if (b < -.01 || b >= 24) return
    const k = (z.sanft === false ? 1 : .76) * (d.nr ? .40 : .30)
    for (let ort = 0; ort < 3; ort++) {
      const rang = d.nr === 2 ? 2 - ort : ort
      for (const i of this.felder[ort]) {
        const g = L.gruppen[i]
        // Die richtige Seite darf zuerst aufgehen. Die Noten des eigenen
        // Motivs und deren Lampen bleiben in der Hand des Lichtbuchs.
        const n = z.note?.[i], schlag = n?.schlag ?? n
        if (typeof schlag === 'number' && s >= schlag && s - schlag < 4) continue
        const antwort = d.hand && (g.seite === d.hand || g.name.includes(d.hand === 'l' ? 'links' : 'rechts'))
        const ab = d.nr ? 4 + 4 * rang + (d.geteilt && !antwort ? 2 : 0) : 4
        const dimm = k * (d.nr ? .10 + .45 * rang : .65 + .175 * ort)
        const f = 1 - dimm * (antwort ? .5 : 1) * (1 - weich((b - ab) / (d.nr ? d.laenge : 6)))
        for (let c = 3 * i; c < 3 * i + 3; c++) L.roh[c] *= f
      }
    }
  }
  // Auch wenn die letzte Taste vor dem akustischen Halt schließt, bleibt
  // eine Spur des wirklich gespielten Raums stehen. Keine neue Lampe.
  trage(L, s, dt) {
    this.#nachschein(L, s, dt)
    const z = L.zustand
    if (this.lande) this.lande.gezeigt = null
    if (!this.lande?.plan) return
    const anteil = this.lande.uebergabe(L.inszenierung?.hauptbild, s)
    if (anteil > 0 && offen(L, z, z.dropweg, true)) this.lande.bild(L, s, anteil)
  }
  #restlicht(L, s) {
    const h = this.halt, a = L.aus
    if (!h || s < h.ab || s >= h.bis || a.blitz != null || L.drops?.e) return
    // Das Pult löscht aufbauArt bereits bei der Vorankündigung der Eins.
    // Nur die passende Bestätigung trägt denselben Zug bis zum Ohr weiter.
    const p = L.bus.landung, deck = L.puls?.kanal?.(s)?.deck
    if (!deck?.laeuft || (L.bus.aufbauArt !== h.art &&
        !(p?.schlag === h.bis && p.raum === this.name && p.art === h.art && deck.stueck?.id === p.id))) return
    const u = (s - h.ab) / (h.bis - h.ab)
    const sanft = L.zustand.sanft !== false
    // In Elise bleibt das Gegenlicht im Rücken der Leute. Die letzte
    // Hand bestimmt, welche Folie den Weg zum Gitterrost zuerst abgibt.
    const weg = h.art === 'sog' || h.art === 'roh' ? 1 - u : h.art === 'versatz' ? u * u : u
    const grund = this.name === 'elise-indoor' ? .54 : .45
    a.belichtung = Math.max(a.belichtung, grund + .11 * (1 - weich(u)))
    for (const g of this.bahn) {
      const seite = L.gruppen[g.o / 3].seite
      const zug = 1 - weich(Math.abs(weg - g.ort) / .76)
      const kraft = (sanft ? .44 + .40 * zug : .34 + .66 * zug) *
        ((seite === 'l' || seite === 'r') && seite !== this.handDrop ? .78 : 1)
      for (let c = 0; c < 3; c++) a.werte[g.o + c] = Math.max(a.werte[g.o + c], kraft * g.farbe[c])
    }
  }
  #nachschein(L, s, dt) {
    const z = L.zustand, d = z.dropweg
    if (!d || !offen(L, z)) return
    const w = L.aus.werte
    if (z.moment === 'aufbau' && !z.handschluss) {
      const an = 1 - Math.exp(-Math.min(.1, Math.max(0, dt)) / .22)
      for (let j = 0; j < this.rest.length; j++) {
        const o = this.rest[j], mal = .72 / Math.max(.72, w[o], w[o + 1], w[o + 2])
        for (let c = 0; c < 3; c++) {
          const i = 3 * j + c
          this.bild[i] += (mal * w[o + c] - this.bild[i]) * an
        }
      }
      return
    }
    const halt = z.moment === 'halt' || z.moment === 'aufbau' && z.handschluss
    if (z.moment === 'halt') this.#restlicht(L, s)
    if (halt) this.still ??= s
    if (this.still == null || !halt && (d.eins == null || s - d.eins >= 4)) return
    const kraft = (.72 - .21 * weich((s - this.still) / 3)) * (halt ? 1 : 1 - weich((s - d.eins) / 4))
    for (let j = 0; j < this.rest.length; j++) {
      const o = this.rest[j]
      for (let c = 0; c < 3; c++) w[o + c] = Math.max(w[o + c], this.bild[3 * j + c] * kraft)
    }
  }
}
