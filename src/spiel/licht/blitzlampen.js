/**
 * Die feste Anlage liefert Schatten und Luft. Das Streiflicht
 * derselben Seite erreicht die Nahplätze über deren Lichtsonden.
 * Die gegenüberliegende Wange bleibt im Schatten.
 */
// Im reinen Bildschirmblau verschwand das Auge im Schatten.
// Etwas Grün im Blau, kein Rot und kein weißes Fülllicht.
const WEISS = [1, 1, 1], MAGENTA = [1, 0, 1], BLAU = [0, .038, 1]
const ORTE = {
  trezor: { menge: 2.45, hinten: .04, decke: .044 },
  rombus: { saeule: 3.3, leiste: 1.10, box: 1.4, gegen: 1.15, blinder: .65, boden: .22 },
  berghall: { rand: .94, gegen: 2.6, kante: 1.3, linie: .55, reihe: .24 },
  kstreet: { fenster: 1.8, schild: .28, hoftor: 1.35, neon_oben: .33, dropvorn: .14 },
  globe: { thekenwand: 1.9, podest: 1.9, hoerner: .48, staebe: 1.35, wand: .55 }
}

function gewichte(raum, links, ton) {
  const w = new Float32Array(raum.gruppen.length * 3)
  const seite = links ? 'l' : 'r'
  for (let i = 0; i < raum.gruppen.length; i++) {
    const g = raum.gruppen[i]
    if ((g.seite === 'l' || g.seite === 'r') && g.seite !== seite) continue
    if (g.rolle === 'staebe' && (g.nr % 2 === 0) !== links) continue
    const a = ORTE[raum.name][g.rolle] ?? 0
    for (let c = 0; c < 3; c++) w[i * 3 + c] = a * ton[c]
  }
  return w
}

export class Blitzlampen {
  constructor(raum) {
    this.fest = raum.gruppen.map(g => g.rolle === 'pult' || g.rolle === 'bildschirm'
      ? 1 : g.rolle === 'not' ? .24 : 0)
    this.rest = new Float32Array(raum.gruppen.length * 3)
    // Im Keller trägt der Dunst den Anschlag bis ans Pult.
    // Die ganze Decke gehört erst der Eins.
    this.hand = raum.name === 'trezor' ? .29 : .78
    this.nebel = raum.name === 'trezor' ? .24 : raum.name === 'rombus' ? .40 : .56
    // Bei gleichem Strom verschwanden die Gesichter im Blau.
    // Mehr Leistung auf der rechten Seite, kein Weiß im Blau.
    // Die kurze Entfernung der ersten Reihe gibt dem Streiflicht
    // mehr Kraft. Der Dunst hinter der Tafel bleibt dunkel.
    this.halle = raum.name === 'rombus' ? [.86, 1.45] : [1, 1.45]
    this.nah = raum.name === 'rombus' ? [1.65, 4.1] : [1, 2.45]
    this.weiss = [gewichte(raum, true, WEISS), gewichte(raum, false, WEISS)]
    this.seiten = [gewichte(raum, true, MAGENTA), gewichte(raum, false, BLAU)]
    const pegel = { trezor: .008, rombus: .045, kstreet: .026, globe: .024 }
    this.violett = this.seiten[0].map((x, i) =>
      (x * .48 + this.seiten[1][i]) * (pegel[raum.name] ?? 0))
  }

  merke(aus) { this.rest.set(aus.werte) }

  halte(aus) {
    for (let i = 0; i < this.rest.length; i++) {
      if (!this.fest[Math.floor(i / 3)]) aus.werte[i] = Math.max(aus.werte[i], this.rest[i] * .10)
    }
  }

  // Der Handblitz öffnet nur eine weitere Lampe. Auch die
  // nahen Köpfe und die Blende behalten ihren bisherigen Weg.
  dazu(aus, farbig, kraft, links) {
    const seite = links ? 0 : 1
    const lampe = (farbig ? this.seiten : this.weiss)[seite]
    const k = this.hand * kraft * (farbig ? this.halle[seite] : 1)
    for (let i = 0; i < lampe.length; i++) aus.werte[i] += lampe[i] * k
    aus.blendeHalten = true
  }

  // Im Abstand von Ruf und Antwort dürfen sich die beiden
  // Röhren leise mischen. Die Raumfarbe läuft darunter.
  zwischen(aus, seit, rest, bass) {
    if (seit <= 0 || rest <= 0) return
    const x = Math.min(1, seit * 2.4, rest * 1.8)
    const k = x * x * (3 - 2 * x) * (.60 + .40 * bass)
    for (let i = 0; i < this.violett.length; i++) aus.werte[i] += this.violett[i] * k
  }

  setze(aus, an, farbig, nummer, kraft, links = nummer % 2 === 1) {
    this.an = an
    this.links = links
    this.ton = farbig ? this.links ? MAGENTA : BLAU : WEISS
    const seite = links ? 0 : 1
    this.kraft = farbig ? kraft * this.nah[seite] : kraft
    if (farbig) kraft *= this.halle[seite]
    aus.schlaglicht = this
    const w = aus.werte, lampe = (farbig ? this.seiten : this.weiss)[seite]
    // Pult, Anzeigen und der schwache Notausgang bleiben.
    // Die Schrift der Tafel hat ihre eigene Zeichenfläche.
    for (let g = 0; g < this.fest.length; g++) {
      const k = this.fest[g]
      for (let i = g * 3; i < g * 3 + 3; i++) {
        w[i] = k ? w[i] * k : an ? lampe[i] * kraft : 0
      }
    }
    // Nach den trägen Lampen und dem Stoß der Anlage,
    // vor den beiden Wächtern. Die Grundwerte laufen weiter.
    for (const kopf of aus.strahler) kopf.staerke = 0
    aus.kugel.an = 0
    aus.halo = aus.laser = aus.staebe = aus.pixel = aus.kante = null
    aus.blitz = nummer
    aus.blendeHalten = true
    aus.belichtung = 1
    aus.nah = null
    aus.nebel = an ? this.nebel : 0
    aus.bodennebel = 0
  }

  // Richtungen der Sonde in der Reihenfolge rechts, links,
  // oben, unten, Pult, hinten. Kein Leuchten vom Pult.
  beleuchte(m, L, blende) {
    if (!this.an || !(blende > 0)) { L.fill(0); return }
    const nah = Math.max(0, Math.min(1, (6 - m.tiefe) / 2.2))
    const rand = this.links ? 4 : 0, k = this.kraft / blende
    // Die Kontur der ausgeschnittenen Köpfe entsteht am
    // Rücklicht. Auf der nahen Seite reicht die Röhre.
    const hinten = Math.min(.13, .09 * (.2126 * L[20] + .7152 * L[21] + .0722 * L[22]))
    for (let c = 0; c < 3; c++) {
      const a = k * this.ton[c]
      L[c] = L[4 + c] = L[12 + c] = 0
      L[rand + c] = (.16 + 4.8 * nah) * a
      L[8 + c] = (.045 + .13 * nah) * a
      L[16 + c] = .045 * nah * a
      L[20 + c] = (1 - .84 * nah) * (hinten * this.ton[c] + .18 * a)
    }
  }
}
