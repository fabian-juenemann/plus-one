import { einlass288 } from './torlicht.js'
import { RECHT } from '../kern/rechte.js'

// Berghall. Die letzte Stabreihe liegt vom Pult aus an den beiden Ketten.
// Sie bleibt fest montiert. Einmal F, einmal J, dann wieder das Lichtbuch.
const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x)
const kurve = b => weich(b/.22) * (1-weich((b-.39)/.59))
const gesperrt = RECHT.wechsel | RECHT.pause | RECHT.messung | RECHT.takt |
  RECHT.handruhe | RECHT.moment | RECHT.schlag | RECHT.leiter

export function stahllicht(licht) {
  let links, rechts, ab, schritt, quelle, paar, bild
  const zug288=einlass288(licht,gesperrt,'berghall')
  function neu() {
    zug288.still()
    schritt = 0
    links = rechts = ab = quelle = paar = bild = null
  }
  function ende() {
    zug288.still()
    links = rechts = null
    if (schritt) schritt = 2
  }
  neu()
  licht.bus.hoere('pause', ende)
  licht.bus.hoere('taste', e => {
    if(licht.torZeile288 && !licht.torLektion288()) {
      if(zug288.taste(e))links=rechts=ab=null
      return
    }
    const z = licht.zustand
    if (licht.raum?.name !== 'berghall' || z.moment !== 'einlass' ||
        !e.richtig || e.still || e.geschenkt || e.repeat || e.maustaste) return
    if (schritt === 2) {
      if (rechts != null && e.hand === 'l') ab ??= z.hand.l
      return
    }
    const l = schritt === 0, hand = l ? 'l' : 'r'
    const s = z.hand[hand]
    if (e.hand !== hand || e.finger !== (l ? 3 : 6) || e.code !== (l ? 'KeyF' : 'KeyJ') ||
        e.pos !== schritt || !(s >= z.seit)) {
      // Andere erste Zeile oder schon mittendrin. Nie später im Wort nachholen.
      schritt = 2
      return
    }
    if (l) links = s
    else rechts = s
    schritt++
  })
  function staebe(A, aus, s) {
    if(zug288.aktiv())return zug288.bild(A.staebe,aus)
    if (links == null) return
    const z = licht.zustand, alter = s - (rechts ?? links)
    if (z.moment !== 'einlass' || alter < 0 || !Number.isFinite(alter) || licht.fort ||
        aus.staebe || aus.laser || z.gross || z.frei || z.ruht || licht.saalZiel < 1 ||
        z.schlaglicht || z.handschluss || z.vier || z.getragen || z.gipfel ||
        licht.beginn || licht.drops?.e || (licht.belegt?.() & gesperrt)) {
      ende()
      return
    }
    if (alter >= .98) {
      // Beim langsamen Lesen darf J noch viel später kommen.
      if (schritt === 2) ende()
      return
    }
    if (quelle !== A.staebe) {
      quelle = A.staebe
      paar = [-5.9,5.9].map(x => quelle.findIndex(S => S.a[0] === x && S.a[1] === 19))
      // Der Wächter sieht dieselben Indizes wie im späteren Stabprogramm.
      // Kein Rest im Farbspeicher, keine Wärme in der nächsten Szene.
      bild = quelle.map(S => ({...S, hell:0, glut:0, farbe:[0,0,0]}))
    }
    if (paar.includes(-1)) return
    const abgabe = ab == null ? 1 : 1-weich((s-ab)/.18)
    const deckel = (licht.voll ? .041 : .028) * weich(licht.saal ?? 1) * abgabe
    const r = rechts == null ? 0 : weich((s-rechts)/.22)
    for (let i=0; i<2; i++) {
      const S = bild[paar[i]]
      // Plattenfarbe des zugehörigen Bodenflecks, kühl gebrochen am Stahl.
      const o = 3*licht.gruppen.findIndex(g => g.rolle === 'rand' && g.tiefe === 0 && g.seite === (i ? 'r' : 'l'))
      const w = licht.roh
      const spitze = o < 0 ? 0 : Math.max(w[o], w[o+1], w[o+2])
      const f = i ? rechts == null ? 0 : kurve(s-rechts) : kurve(s-links)*(1-r)
      S.glut = deckel * f * weich(spitze/.012)
      if (S.glut > 0) for (let c=0; c<3; c++) S.farbe[c] = .42*z.stahl[c] + .58*w[o+c]/spitze
    }
    if (!paar.some(i => bild[i].glut > .002)) return
    aus.staebe = bild
    return bild
  }
  return { neu, ende, staebe }
}
