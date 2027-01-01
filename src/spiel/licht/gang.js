/**
 * Lichtbuch Gang: das Bild vor der Tür. Man steht im Dunkeln, und die Nacht drückt durch jede Ritze.
 * Der nächste Raum steht in z.ziel, seine Farben sind schon da, bevor man ihn sieht. Mit jedem Wort kommt man einen Schritt näher,
 * im Aufbau (z.fortschritt) wird es immer mehr, am Ende zittert die Fuge auf jedem Schlag. Halt: sofort schwarz, auch das Notlicht. Dann steht man im Raum.
 * Regel: Sattes Rot pocht nie auf dem Schlag, es schwillt nur. Das Pochen übernimmt die andere Farbe.
 */
import { F, mische } from './farben.js'
import { huelle, klemm } from './licht.js'

const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
const rest = (x, n) => ((x % n) + n) % n
const TAU = 6.2832, NOTGRUEN = [.10, 1, .42], MOND = [.50, .66, 1], DAEMMER = [.42, .58, 1], ROSA = [1, .46, .50], MAGENTA = [1, .10, .62], EISBLAU = [.16, .40, 1]
/**
 * Was hinter der Tür wartet. fuge, unten, fenster: je zwei Farben, zwischen denen das Licht über `lang` Schläge wandert.
 * puls: wie stark die drei auf dem Schlag pochen. flackert: Kerzen statt Strahler.
 */
export const ZIELE = {
  'elise-yard': { fuge: [[1, .30, .03], [1, .77, .49]], unten: [[1, .77, .49], [1, .81, .55]], fenster: [[.80, .92, 1.06], [.30, .42, .74]], puls: [.35, .15, .12], lang: 32 }, // Container und Abendhimmel
  trezor: { fuge: [[.93, .97, 1], [1, .93, .82]], unten: [[1, .024, .016], [1, .085, .070]], fenster: [[.03, .07, 1], [.03, .07, 1]], puls: [1, 0, 0], lang: 16 }, // weiß im Nebel, rotes Pult, blaue Punkte
  globe: { fuge: [[.06, .20, 1], [.42, .12, 1]], unten: [[1.05, .60, .25], [1, .36, .07]], fenster: [[1, .12, .34], [.42, .12, 1]], puls: [.45, .15, .30], lang: 32 }, // wandernde Stäbe, warme Theke
  'elise-indoor': { fuge: [[1, .42, .08], [1, .58, .26]], unten: [[1, .15, .014], [1, .15, .014]], fenster: [[.05, .24, 1], [.50, .10, 1]], puls: [.80, 0, .55], lang: 32 }, // Dreiecke in Orange, Bernstein auf dem Schlag
  sunrise: { fuge: [[1, .05, .46], [.28, .06, 1]], unten: [[1, .66, .36], [1, .74, .46]], fenster: [[.52, .66, 1], [1, .74, .48]], puls: [.40, .15, .10], lang: 48 }, // Quader und Morgenlicht
  kstreet: { fuge: [F.neonorange, F.neonrosa], unten: [F.gold, F.neonorange], fenster: [F.neontuerkis, F.neonviolett], puls: [.75, .55, .60], lang: 16 },
  berghall: { fuge: [[.70, .84, 1], [.42, .62, 1]], unten: [[.70, .84, 1], [.42, .62, 1]], fenster: [[.62, .76, 1], [.86, .93, 1]], puls: [1, 0, .85], lang: 16 },
  rombus: { fuge: [EISBLAU, [.42, .62, 1]], unten: [F.neonrot, [1, .10, .05]], fenster: [EISBLAU, [.70, .84, 1]], puls: [1, 0, .85], lang: 16 },
  kisskat: { fuge: [MAGENTA, F.neonviolett], unten: [F.neontuerkis, [.05, .70, .90]], fenster: [F.neontuerkis, MAGENTA], puls: [.80, .85, .55], lang: 8 },
  hof: { fuge: [F.gluehbirne, F.gold], unten: [F.gluehbirne, F.kerze], fenster: [F.kerze, F.gold], puls: [.15, .10, .10], lang: 32, flackert: .10 },
  housegarden: { fuge: [F.gluehbirne, F.gold], unten: [F.kerze, F.gluehbirne], fenster: [F.gold, [1, .50, .30]], puls: [.45, .35, .25], lang: 32, flackert: .09 },
  waterbridge: { fuge: [[.12, .16, 1], F.neonviolett], unten: [F.gluehbirne, F.gold], fenster: [[.10, .30, 1], [.12, .16, 1]], puls: [.60, .30, .40], lang: 24 }, // blau aus der Lichtdecke, unten das warme Licht der Bar
  barn: { fuge: [DAEMMER, [.62, .70, 1]], unten: [DAEMMER, ROSA], fenster: [ROSA, DAEMMER], puls: [.32, .25, .18], lang: 48 }
}
const r = (rolle, flaeche, mehr) => ({ rolle, flaeche, ...mehr })
const ROLLEN = [
  [/^fuge/, r('fuge', .22)], [/^offen/, r('offen', .30)], [/^unten/, r('unten', .16)], [/^fenster/, r('fenster', .12, { seite: 'r' })], [/^notlicht/, r('notlicht', .10, { seite: 'l' })],
  [/^roehre/, r('roehre', .30)], [/^kaefiglampe/, r('kaefig', .22, { seite: 'r' })], [/^himmel/, r('himmel', .30)], [/^tafel/, r('tafel', .15)]
]

export const gang = {
  rollen: ROLLEN,
  beginne(z, licht) {
    // Nach vier Takten kommt die erste Zeile, bei langsamen Händen schon die an der Tür (regie.js).
    z.an = z.moment === 'gehen' ? z.seit + 16 - 2 : licht.uhr.schlagAmOhr() + 5; z.schritt = 0; z.naehe = 0; z.druck2 = 0; z.zu = 1; z.vorbei = -1e9; z.biss = 0; z.bild2 = undefined },
  /** Jedes Wort ist ein Schritt auf die Tür zu, und im Fenster zieht jemand vorbei. */
  schild(z, e) { z.schritt += e.sauber ? 1 : .7; z.vorbei = e.schlag },

  bild(z, s, setze, licht, t, dt) {
    const M = z.moment, Z = ZIELE[z.ziel] ?? ZIELE.kstreet, f = M === 'aufbau' ? klemm(z.fortschritt) : 0, zu = M === 'halt' || M === 'drop'
    z.naehe = naehert(z.naehe, 1 - Math.exp(-z.schritt / 22), dt, 1.2)                                          // vom Gehen
    z.druck2 = naehert(z.druck2, f, dt, .5); const nah = klemm(.22 * z.naehe + z.druck2), voll = weich(nah), f0 = z.druck2      // vom Aufbau: das trägt
    z.zu = zu ? naehert(z.zu, 0, dt, .025) : naehert(z.zu, 1, dt, .8); const auf = z.zu < .004 ? 0 : z.zu
    const w = name => { const x = z.wirkung.get(name); return x && s >= x.schlag ? { alt: s - x.schlag, k: x.staerke } : null }
    const an = (name, bleibt = 6, geht = 8) => { const x = w(name); return x ? x.k * weich(x.alt / 1.2) * huelle(Math.max(0, x.alt - bleibt), geht) : 0 }
    const leiser = (1 - .55 * Math.max(an('still'), .8 * an('dunkel'), .5 * an('dumpf'))) * (z.ruht ? .6 : 1)

    // Der Bass hinter der Tür. Weit weg ist er ein Atmen über zwei Schläge, nah an der Tür ein Schlag.
    const fern = .5 + .5 * Math.cos(TAU * (s / 2)), kick = huelle(rest(s, 1), 1.05), tief = klemm(.30 + .55 * voll + .3 * an('bass_da')), pocht = k => 1 - Z.puls[k] * tief * (1 - ((1 - voll) * fern + voll * kick))
    // Ganz am Ende scheppert das Blech: ein feines Zittern in der Helligkeit, zu klein für einen Blitz
    const bebt = 1 + .05 * weich((z.druck2 - .62) / .3) * kick * Math.sin(t * 58) + (Z.flackert ? Z.flackert * (.5 * Math.sin(t * 7.3) * Math.sin(t * 2.9 + 1) + .5 * Math.sin(t * 4.1 + 2) * Math.sin(t * 1.3)) : 0)
    const zieht = k => .5 - .5 * Math.cos(TAU * (s / Z.lang + k / 3)), farbe = (paar, k) => mische(paar[0], paar[1], zieht(k)), schwillt = .86 + .14 * Math.sin(TAU * s / 16)
    const vorbei = z.vorbei > -1e8 ? s - z.vorbei : -1, schatten = vorbei >= 0 ? 1 - .55 * weich(vorbei / .5) * huelle(Math.max(0, vorbei - .8), 2.2) : 1 // jemand läuft am Drahtglas vorbei

    for (let i = 0; i < licht.gruppen.length; i++) {
      switch (licht.gruppen[i].rolle) {
        case 'fuge': setze(i, farbe(Z.fuge, 0), auf * leiser * bebt * pocht(0) * (.10 + 1.50 * voll * voll + .20 * voll)); break
        // Die Fuge wird breiter: Mit dem Bass drückt es die Flügel auseinander, erst kaum, am Ende stehen sie offen. Im Halt ist alles weg, auf der Eins steht man im Raum.
        case 'offen': { const spalt = weich((f0 - .25) / .75); setze(i, farbe(Z.fuge, 0), auf * leiser * (.6 + .4 * bebt) * (spalt * (.10 + 1.25 * spalt * spalt) * (1 - Z.puls[0] * .40 * (1 - kick)))); break }
        case 'unten': setze(i, farbe(Z.unten, 1), auf * leiser * (Z.puls[1] ? bebt : 1) * schwillt * pocht(1) * (.14 + 1.05 * voll)); break
        case 'fenster': setze(i, farbe(Z.fenster, 2), auf * leiser * schatten * pocht(2) * (.20 + .95 * voll)); break
        case 'notlicht': setze(i, NOTGRUEN, auf * (.62 - .22 * voll)); break
        // Die Röhre: Wenn man kommt, zuckt sie ein einziges Mal, dann glimmt sie nur noch. Der Starter ist seit Jahren hin
        case 'roehre': { const a = s - z.an, zuckt = a >= 0 ? .55 * huelle(a, .9) : 0; setze(i, mische([.55, .80, 1], [1, .62, .40], a >= 0 ? .45 : .2), auf * (zuckt + (.035 + .012 * Math.sin(t * 3.1) * Math.sin(t * .7)) * weich(a / .5) + .30 * an('hell'))); break }
        case 'kaefig': setze(i, F.gluehbirne, auf * leiser * (1 - an('laternen_aus', 8, 6)) * (.30 - .20 * voll + .20 * an('laternen_an')) * (1 + .03 * Math.sin(s * .9))); break
        case 'himmel': setze(i, mische(MOND, z.ziel === 'barn' ? [.52, .60, 1] : MOND, weich(z.nacht)), auf * ((z.ziel === 'barn' ? .34 : .15) * (1 - .55 * voll) + .55 * an('bahn', 1, 4))); break
        case 'tafel': setze(i, F.weiss, auf * (.05 + .05 * huelle(Math.min(s - z.hand.l, s - z.hand.r), .8))); break
      }
    }
    const A = licht.aus; A.nebel = klemm(.38 + .42 * voll); A.kugel.an = 0
    const blende = zu ? .6 : 1 + .12 * voll; z.bild2 = naehert(z.bild2 ?? blende, blende, dt, zu ? .1 : .8); A.belichtung = z.bild2 * (.03 + .97 * auf) // die Lampen glühen nach, die Blende nicht: einen halben Schlag nach dem Halt wird das Bild getauscht, da muss es schwarz sein
    z.biss = naehert(z.biss ?? 0, zu ? 0 : .10 + .40 * voll, dt, .8); A.biss = z.biss
    for (const b of A.strahler) b.staerke = 0
  },
  neonfarbe(z, tiefe) { const Z = ZIELE[z.ziel] ?? ZIELE.kstreet; return mische(Z.fuge[0], Z.unten[0], tiefe) }
}
