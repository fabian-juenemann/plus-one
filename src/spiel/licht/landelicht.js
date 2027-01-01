// Jede Spur hat eine Stelle im Raum. Der vierte Ort antwortet erst,
// wenn die Musik ihre zweite Hälfte eingelöst hat. Reihenfolge von
// der Quelle zu ihrem Widerhall, niemals Himmel, Tafel oder Pult.
const saal = (bass, schlag, rest, antwort, dauer, kopf) =>
  ({ felder: [bass, schlag, rest, antwort], dauer, kopf })
const ORTE = {
  barn: saal('laterne', 'lampions', 'lichterkette_2 lichterkette_1', 'neon_rest', 5),
  'elise-indoor': saal('boxen rost', 'led_1 led_2 led_3', 'dreieck_1a dreieck_1c dreieck_2b dreieck_3 dreieck_4 dreieck_5', 'bar neon', 2.5,
    (x, y) => y < 8 ? 1 : 2),
  'elise-yard': saal('wand_links_1 wand_rechts_1', 'reihe_1 reihe_2 reihe_3', 'laub_kastanie laub_ahorn', 'wand_links_2 wand_rechts_2', 5,
    (x, y) => y > 18 ? 3 : y < 12 ? 1 : 2),
  waterbridge: saal('bar', 'spots', '', '', 4),
  globe: saal('staebe_5 staebe_6', 'staebe_3 staebe_4', 'staebe_1 staebe_2', 'wand theke_warm', 2),
  trezor: saal('blitz_menge_l blitz_menge_r', 'blitz_rohr blitz_decke_1', 'blitz_decke_2 blitz_decke_3', 'blau_punkte rot_gang', 3),
  rombus: saal('saeulen_links saeulen_rechts streif_boden', 'boxen_links boxen_rechts', 'traeger_1 traeger_2 traeger_3', 'leisten_links_3 leisten_rechts_3', 3,
    (x, y) => Math.abs(x) > 4 ? 0 : y < 16 ? 1 : 3),
  housegarden: saal('pflanzen_links pflanzen_rechts', 'balken kronleuchter', 'lichterkette_1 lichterkette_2', 'pflanzen_hinten wand', 7,
    (x, y) => y < 5 ? 0 : 2),
  kstreet: saal('laternen_vorn', 'lampions', 'lichterketten', 'laternen_hinten', 3,
    (x, y) => y < 8 ? 1 : y > 13 ? 3 : 0),
  kisskat: saal('flut_links flut_rechts', 'lauf_1 lauf_2 lauf_3', 'segel tuch_a tuch_b tuch_c', 'bild_hinten flut_hinten', 4),
  berghall: saal('rand_links_1 rand_rechts_1 rand_links_3 rand_rechts_3', 'reihe_1 reihe_2 reihe_3 reihe_4', 'decke_2 decke_3 decke_4', 'nischen fassade', 2,
    (x, y) => Math.abs(x) < 2 ? 1 : y < 18 ? 0 : 2),
  sunrise: saal('decke_a', 'rohr_1 rohr_2', 'decke_b1 decke_b2 decke_b3 decke_c1 decke_c2 decke_c3', 'theke regal', 6,
    (x, y) => y < 6 ? 1 : 2)
}

// Bewegung des vorhandenen Lichtbuchs, dann Entzug je Spur während
// des Schreibens. Der Stand kommt ausschließlich vom echten Griff.
const ART = {
  boden:         [1, 1, .10, .25],
  trommel:       [0, 0, 1, .15],
  sonne:         [2, .08, 0, 1],
  roh:           [0, .65, .85, .16],
  staffel:       [1, 1, .8, 0],
  antwort:       [2, .8, 1, .24],
  sog:           [2, .65, .35, 1],
  druck:         [0, .55, .28, .55],
  scherenschnitt: [1, 0, 1, 1],
  schwebe:       [2, 1, .5, .82],
  versatz:       [0, 1, 0, .1],
  flut:          [1, .28, .08, 1]
}
const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
const bleibt = (b, ab, lang) => 1 - weich((b - ab) / lang)
const seite = g => /links|_l$/.test(g.name) ? 'l' : /rechts|_r$/.test(g.name) ? 'r' : g.seite

// Erst die Taktkante der Platte nach dem Hauptakzent prüfen. Der Drop kann
// mitten im Plattentakt liegen. Im Loop oder bei fehlenden Werten ist eine
// Vorhersage unzuverlässig. Dann trägt das Lichtbuch den Nachsatz allein.
function nachsatz(deck, p) {
  if (p.art === 'roh') return 7
  const normal = p.art === 'sonne' ? 1 : 2
  const pegel = deck.stueck.pegelJeTakt
  if (!pegel || deck.schleifen) return normal
  const takt = deck.taktBei?.(p.schlag + p.haupt)
  if (!Number.isFinite(takt) || takt < 0) return normal
  const t = Math.ceil(takt + .375)
  for (const spur of [pegel.rest, pegel.schlagzeug, pegel.bass]) {
    const alt = spur?.[t - 1], neu = spur?.[t]
    if (Number.isFinite(alt) && Number.isFinite(neu) && Math.max(alt, neu) > -42 &&
        Math.abs(alt - neu) >= 5) return (t - takt) * 4
  }
  return normal
}

// Werte sind Schatten, kein hinzugefügtes Licht. Auf der Eins steht die
// führende Spur frei. Die zurückgehaltene Spur öffnet erst am Hauptakzent.
function verteilung(v, art, b, h, dauer, nach) {
  switch (art) {
    case 'boden':
      v[0] = 0; v[1] = .15 * bleibt(b, 0, 2); v[2] = .84 * bleibt(b, .35, dauer)
      break
    case 'trommel':
      v[0] = .22 * bleibt(b, 1, 3); v[1] = 0; v[2] = .95 * bleibt(b, 3, 3)
      break
    case 'sonne':
      v[0] = .65 * bleibt(b, 1, dauer); v[1] = .45 * bleibt(b, 2, 4); v[2] = 0
      break
    case 'roh':
      v[0] = 0; v[1] = .08 * bleibt(b, 4, 2); v[2] = bleibt(b, 5, 5)
      break
    case 'staffel':
      v[0] = bleibt(h, 0, 1.15); v[1] = 0; v[2] = .50 * bleibt(h, .75, dauer)
      break
    case 'antwort':
      v[0] = 0; v[1] = bleibt(h, 0, .85); v[2] = .48 * bleibt(h, 2, 3)
      break
    case 'sog':
      v[0] = .15 * bleibt(b, 0, 1); v[1] = .6 * bleibt(b, 0, 1.6); v[2] = .96 * bleibt(b, 0, dauer)
      break
    case 'druck':
      v[0] = .32 * bleibt(b, 3, 1); v[1] = 0; v[2] = .8 * bleibt(b, 4, 2)
      break
    case 'scherenschnitt':
      v[0] = .85 * bleibt(b, 2, 4); v[1] = v[2] = 0
      break
    case 'schwebe':
      v[0] = bleibt(h, 0, 2); v[1] = .68 * bleibt(h, .8, 2); v[2] = 0
      break
    case 'versatz':
      v[0] = bleibt(h, 0, .85); v[1] = 0; v[2] = .87 * bleibt(h, 1, 3)
      break
    case 'flut':
      v[0] = .16 * bleibt(b, 0, 2); v[1] = .42 * bleibt(b, 0, 3); v[2] = bleibt(h, 0, dauer)
      break
  }
  v[3] = bleibt(h, nach, dauer)
}

function schatten(w, i, anteil) {
  const f = 1 - anteil
  w[i] *= f; w[i + 1] *= f; w[i + 2] *= f
}

export class Landelicht {
  constructor(raum) {
    this.name = raum.name
    this.gezeigt = null
    this.ort = ORTE[this.name]
    this.lampen = []
    this.koepfe = []
    this.wert = new Float32Array(4)
    if (!this.ort) return
    const index = new Map(raum.gruppen.map((g, i) => [g.name, i]))
    this.ort.felder.forEach((feld, spur) => {
      const gruppe = feld.split(' ').map(n => index.get(n)).filter(i => i != null)
      gruppe.forEach((i, j) => this.lampen.push({ i, spur, hand: seite(raum.gruppen[i]), ort: (j + .5) / gruppe.length }))
    })
    if (this.ort.kopf) (raum.strahler ?? []).forEach(({ ort }, i) => {
      if (!ort || (this.name === 'elise-indoor' && i >= 8)) return
      this.koepfe.push({ i, spur: this.ort.kopf(ort[0], ort[1]), hand: ort[0] < 0 ? 'l' : 'r' })
    })
  }

  moment(L, e, hand) {
    if (e.nach === 'rollen' && e.art !== 'eigen' && this.plan && e.von === 'drop') return
    this.plan = this.aufbau = null
    if (!this.ort || !L.bus || e.raum !== this.name || e.neuerRaum || e.taktmodus ||
        e.gipfel || e.vier || e.freiBis || e.bogen === 'handruhe' || L.zustand.frei) return
    if (e.nach === 'aufbau') {
      if (Object.hasOwn(ART, L.bus.aufbauArt)) this.aufbau = L.bus.aufbauArt
      return
    }
    if (e.nach !== 'drop' && !(e.nach === 'rollen' && e.art === 'eigen')) return
    const p = L.bus.landung
    if (!p || p.raum !== this.name || !p.id || !Object.hasOwn(ART, p.art) ||
        !Number.isFinite(p.schlag) || p.schlag !== e.schlag ||
        !Number.isFinite(p.haupt) || p.haupt < 0 || p.haupt > 8 ||
        !Number.isFinite(p.kraft) || p.kraft <= 0) return
    this.plan = p
    this.nach = null
    this.besuch = false
    this.hand = hand
    this.eigen = e.art === 'eigen'
  }

  // Die bisherige Richtung bleibt als Rückfall erhalten. Keine Auswahl
  // allein aufgrund der Ankündigung und kein alter Weg unter dem neuen.
  weg(L, s, d) {
    const p = this.plan
    if (!p || !(s >= p.schlag)) return false
    const deck = L.puls?.kanal?.(s)?.deck
    if (L.bus.landung !== p || L.zustand.raum !== this.name || !deck?.laeuft || deck.stueck?.id !== p.id ||
        this.name === 'waterbridge' && L.zustand.wasserruhe) {
      this.plan = null
      return false
    }
    this.nach ??= nachsatz(deck, p)
    if (d?.eins === p.schlag) {
      d.nr = ART[p.art][0]
      d.art = d.nr === 0 ? 'nah' : d.nr === 1 ? 'tiefe' : 'weite'
    }
    return true
  }

  griff(L, s, f, wort, hand) {
    const art = this.aufbau, z = L.zustand
    if (!art || L.bus.aufbauArt !== art || !(f > 0) || this.name === 'waterbridge' && z.wasserruhe ||
        !L.puls?.kanal?.(s)?.deck?.laeuft) return
    // Gleiche Wortphase und Griffkurve wie am Tonpult.
    const position = .17 + .64 * f ** .77
    const x = art === 'versatz' ? weich((position - .68) / .29) : weich(f)
    const a = ART[art], kraft = (z.sanft === false ? .34 : .25) * x
    for (const g of this.lampen) {
      if (g.spur === 3 || g.hand === hand) continue
      let zug = a[g.spur + 1]
      if (art === 'scherenschnitt' && g.spur === 2 - wort % 2) zug *= .22
      if (art === 'antwort' && g.spur < 2) zug *= .65 + (g.spur ? -.35 : .35) * Math.cos(wort * Math.PI / 2)
      if (art === 'flut' && g.spur === 2) zug *= .32 + .68 * Math.sin(Math.PI * 2.5 * position) ** 2
      schatten(L.roh, 3 * g.i, kraft * zug)
    }
  }

  // Das Besuchsbild reserviert bereits die Eins. Die Stäbe, Winkel und
  // Fächer treten erst auf +3 bzw. +4 hervor. Nur wenn beide dieselbe
  // Eins meinen, geht der Schatten in die ankommende Szene über.
  uebergabe(q, s) {
    const p = this.plan, b = s - p.schlag
    if (q) {
      if (q.art !== 'eins' || q.raum !== this.name || this.eigen ||
          !Number.isFinite(q.seit) || Math.abs(q.seit - b) > .001) return 0
      this.besuch = true
    }
    if (!this.besuch) return 1
    // Auch nach abgebrochener Szene keinen zweiten Anriss. Bei später
    // Bassantwort bleibt ein schmaler Schatten bis zur tatsächlichen Note.
    const ab = this.name === 'globe' ? 3 : this.name === 'kisskat' || this.name === 'elise-indoor' ? 4 : 0
    const offen = bleibt(b, ab, ab ? 3 : 5)
    return .66 * offen + .34 * bleibt(b, Math.max(ab, p.haupt), 3)
  }

  // Nach dem Haltebild und der Anlage, vor Außenlicht und Blitzschutz.
  // Der Raum gibt nur frei, was dort bereits brennt. Keine neue Quelle.
  bild(L, s, anteil) {
    const p = this.plan, z = L.zustand, b = s - p.schlag, h = b - p.haupt
    if (b < 0 || h >= 20 || this.nach == null || z.raum !== this.name || this.name === 'waterbridge' && z.wasserruhe ||
        z.moment !== 'drop' && z.moment !== 'rollen' || L.drops?.e || L.aus.blitz != null ||
        L.bus.landung !== p) return
    this.gezeigt = s
    const a = this.wert
    // Im KissKat steht der Fächer nach dem Öffnen vier Schläge lang.
    // Beim späteren Einsatz der Platte fehlt dieser erste Lichtwechsel.
    const ruhe = this.name === 'kisskat' && !this.eigen
    const zeit = ruhe ? Math.max(0, b - 4) : b
    const seit = ruhe ? b - Math.max(4, p.haupt) : h
    verteilung(a, p.art, zeit, seit, this.ort.dauer, this.nach)
    // Beim zweiten, frei rollenden Einsatz stehen die Lampen schon.
    // Die Umgebung nimmt sich weich zurück, der führende Ort bleibt.
    const kraft = anteil * (z.sanft === false ? .63 : .48) * Math.min(1, p.kraft) *
      (this.eigen ? .88 * weich(b / .8) : 1)
    const hand = this.hand
    for (const g of this.lampen) {
      const n = z.note?.[g.i], at = n?.schlag ?? n
      if (Number.isFinite(at) && s >= at && s - at < 4) continue
      // Die letzte Hand hält ihre Seite. Im Nachsatz löst sich die
      // Gegenkante zuletzt, auch zwischen den Stäben und Dreiecken.
      const nah = hand && (g.hand === hand || g.hand !== 'l' && g.hand !== 'r' &&
        (hand === 'l' ? g.ort < .5 : g.ort > .5))
      const hinten = hand === 'r' ? 1 - g.ort : g.ort
      const rand = g.spur === 3 ? bleibt(seit, this.nach +
        hinten * this.ort.dauer * .6, this.ort.dauer) : a[g.spur]
      schatten(L.aus.werte, 3 * g.i, kraft * rand * (nah ? .56 : 1))
    }
    for (const k of this.koepfe) {
      const w = L.aus.strahler?.[k.i]
      if (!w || w.ort || !(w.staerke > 0) || !(w.kegel > 1.7)) continue
      const eng = kraft * a[k.spur] * (k.hand === hand ? .42 : .78)
      w.kegel -= (w.kegel - 1.7) * eng
    }
    // Das Dach hat keine einzelnen Schalter. Zwischenräume zeigen
    // den Bass, die Schärfe die Trommel, die Fläche die Restspur.
    const D = L.aus.decke
    if (this.name === 'waterbridge' && D) {
      D.zonen += (1 - D.zonen) * kraft * a[0]
      D.zwischen *= 1 - kraft * a[1]
      D.an *= 1 - .63 * kraft * a[2]
      D.nach *= 1 - .45 * kraft * a[3]
    }
  }
}
