/**
 * Die Abläufe in Elise Yard. Zwei Containerwände, zwei Bäume, drei Reihen Köpfe unter dem klaren Dach. Das Licht läuft um den Hof herum, von Baum zu Baum und an den Wänden entlang.
 * Solange die Sonne steht, sind die Abläufe kaum zu sehen (anteil), mit den Lampen kommen sie. Die orangen Röhren in den Containern laufen nie mit: Ihr Orange zählt als sattes Rot und darf nicht springen.
 */
import { weich, rund, fleck, pendel, klang, rest } from './zuege.js'

export const MAGENTA = [.92, .09, .52], TUERKIS = [.05, .62, .82], BLAU = [.06, .26, 1], LAUBGRUEN = [.46, .86, .30], GOLD = [1, .70, .32], BERN = [1, .42, .08], EIS = [.70, .86, 1]
const l = (x, q, art, mehr) => ({ x, q, art, ...mehr })
const LAMPEN = [
  [/^wand_links_1/, l(-.9, .25, 'wand', { nummer: 0, um: 0 })], [/^wand_links_2/, l(-.7, .75, 'wand', { nummer: 1, um: 1 })], [/^wand_rechts_2/, l(.7, .75, 'wand', { nummer: 1, um: 2 })], [/^wand_rechts_1/, l(.9, .25, 'wand', { nummer: 0, um: 3 })],
  [/^laub_kastanie/, l(-.5, .3, 'laub', { nummer: 0 })], [/^laub_ahorn/, l(.2, .7, 'laub', { nummer: 1 })], ...[1, 2, 3].map(n => [new RegExp(`^reihe_${n}`), l(0, (n - 1) / 2, 'reihe', { nummer: n - 1 })]), [/^gegen/, l(0, 1, 'gegen')]
]
/** Neigung der Köpfe, wenn man ihre Strahlen sehen soll. Was tiefer zielt, hebt tafelfrei() in zuege.js an. */
const ZU_UNS = -.20, STEIL = -1.30
const kreis = (um, b, takt, breit = .85) => { const x = rest(b / takt * 4 - um, 4); return 1 - weich(Math.min(x, 4 - x) / breit) } // ein Fleck, der in `takt` Schlägen einmal um den Hof läuft

const GROOVE = [
  { name: 'Einmal um den Hof', takte: 8, bild(L, k) { const h = L.art === 'wand' ? kreis(L.um, k.b, 16) : 0; return [.6, .30 * h] }, strahl: () => ({ an: .4 }) },
  { name: 'Baum zu Baum', takte: 8, bild(L, k) { const a = rund(k.b / 16 + (L.nummer ? .5 : 0)); return L.art === 'laub' ? [.4 + .8 * a, .26 * a] : .6 }, strahl: () => ({ an: .4 }) },
  { name: 'Wind im Licht', takte: 8, bild: L => L.art === 'laub' ? 1.2 : .7, strahl(K, k) { return { an: .5, dazu: .25, dreh: .30 * Math.sin(k.b * Math.PI / 16 - K.r * .9), neig: -.62 - .10 * K.r } } },
  { name: 'Links fragt, rechts antwortet', takte: 8, bild(L, k) { const x = rest(k.b, 8), dran = L.x < 0 ? x < 4 : x >= 4, q = x % 4; return L.art === 'wand' ? [.5, dran ? .28 * weich(q / .5) * (1 - weich((q - 2.6) / 1.2)) : 0] : .7 }, strahl(K, k) { const x = rest(k.b, 8), a = K.links === x < 4 ? 1 : .3; return { an: .3 + .4 * a, dazu: .3 * a, dreh: .28 * K.sg, neig: -.55 } } },
  { name: 'Reihe für Reihe nach hinten', takte: 8, bild(L, k) { return L.art === 'reihe' ? [.4, .30 * fleck(L.q - (rest(k.b, 8) / 8 * 1.6 - .3), .4)] : .7 }, strahl(K, k) { const h = fleck(K.r / 2 - (rest(k.b, 8) / 8 * 1.6 - .3), .45); return { an: .2, dazu: .8 * h, dreh: .12 * K.sg, neig: -.50 } } },
  { name: 'Die Kick unterm Blätterdach', takte: 8, bild(L, k) { return L.art === 'laub' ? [.7 + .4 * k.m.kick, .07 * k.m.kick] : L.art === 'wand' ? .6 + .5 * k.m.bass : .7 }, strahl: () => ({ an: .45 }) }
]
const BREAK = [
  { name: 'Nur die Bäume', takte: 8, bild(L, k) { return L.art === 'laub' ? [1, .12 + .22 * k.m.stimme] : .25 }, strahl: () => ({ an: 0 }) },
  { name: 'Licht hinter den Büschen', takte: 8, bild(L, k) { return L.art === 'gegen' ? [1, .16 * rund(k.b / 32 + .5)] : .4 }, strahl: () => ({ an: 0 }) },
  { name: 'Ein Strahl sucht im Laub', takte: 8, bild: L => L.art === 'laub' ? .9 : .3, strahl(K, k) { return K.r === 1 && K.links && K.innen ? { an: 0, dazu: 1.1, dreh: .7 * Math.sin(k.b * Math.PI / 32), neig: -.38 } : { an: 0 } } }
]
const stufe = f => f < .4 ? 4 : f < .75 ? 2 : 1 // nie dichter als ein Schlag
const AUFBAU = [
  { name: 'Schneller um den Hof', takte: 16, bild(L, k) { const f = k.z.fortschritt; return L.art === 'wand' ? [.4, (.14 + .26 * f) * kreis(L.um, k.b, f < .5 ? 16 : 8)] : .5 * (1 - f) }, strahl: () => ({ an: .2 }) },
  { name: 'Es zieht an den Blättern', takte: 16, bild(L, k) { const f = k.z.fortschritt, d = stufe(f), h = klang(rest(k.b, d), d * .9); return L.art === 'laub' ? [.4, (.08 + .24 * f) * h] : .5 * (1 - f) }, strahl: () => ({ an: .2 }) },
  { name: 'Alle Köpfe nach oben', takte: 16, bild: (L, k) => L.art === 'gegen' ? 1 : .4 * (1 - k.z.fortschritt), strahl(K, k) { const f = weich(k.z.fortschritt); return { an: .2, dazu: .25 + .45 * f, dreh: .45 * K.sg * (1 - f), neig: STEIL + .8 * (1 - f) } } }
]
const ROLLEN = [
  { name: 'Der Hof dreht sich', takte: 8, bild(L, k) { return L.art === 'wand' ? [.4, .50 * kreis(L.um, k.b, 8)] : L.art === 'laub' ? .8 : .6 }, strahl(K, k) { return { an: .8, dreh: .5 * Math.sin(k.b * Math.PI / 8), neig: -.45 } } },
  { name: 'Blätter auf die Klatsche', takte: 8, bild(L, k) { return L.art === 'laub' ? [.5 + .6 * k.m.klatsche, .22 * k.m.klatsche] : L.art === 'wand' ? .5 + .5 * k.m.bass : .5 }, strahl: () => ({ an: .7, neig: -.50 }) },
  { name: 'Fächer auf, Fächer zu', takte: 8, bild: () => .7, strahl(K, k) { const a = weich(pendel(k.b / 16)); return { an: 1.1, dreh: K.x * (.15 + .80 * a), neig: -.40 } } },
  { name: 'Drei Reihen, drei Schläge', takte: 8, bild(L, k) { return L.art === 'reihe' ? [.5, .32 * klang(rest(k.b - L.nummer, 4), 3) * weich(rest(k.b - L.nummer, 4) / .15)] : .6 }, strahl(K, k) { const x = rest(k.b - K.r, 4); return { an: .25 + 1.2 * klang(x, 3) * weich(x / .15), dreh: .20 * K.sg, neig: -.42 } } }
]
const EXTRA = [{ name: 'Der ganze Hof verbeugt sich', takte: 8, bild(L, k) { const b = k.b; return L.art === 'laub' ? [.4, .45 * weich((b - L.nummer * 3) / .8)] : L.art === 'wand' ? [.4, .42 * weich((b - 8 - L.um * 2) / .8)] : .6 }, strahl(K, k) { const h = weich((k.b - 16 - K.r * 2) / 1); return { an: .2, dazu: .8 * h, dreh: .3 * K.sg, neig: -.40 - .5 * weich((k.b - 26) / 4) } } }]

const BLEIBT = { himmel: 1, sonne: 1, roehre: .5, laterne: .25, pult: .7, bildschirm: 1 }
/** Große Momente, jeder höchstens einmal je Nacht (gross.js). Sie brauchen die Lampen, bei Tag kommen sie nicht. */
export const GROSS_HOF = [
  { name: 'Die Kastanie allein', wann: ['groove', 'klein'], von: .45, bis: 1, takte: 8, geht: z => (z.lampen ?? 0) > .6, // Alles geht zurück, nur der Baum vor uns glüht von innen
    licht: (g, L, k) => L?.art === 'laub' && L.nummer === 0 ? [0, 1.0 * weich(k.b / 2), GOLD] : BLEIBT[g.rolle] ?? 0, nebel: () => .4 },
  { name: 'Container für Container', wann: ['groove', 'rollen'], von: .55, bis: 1, takte: 16, geht: z => (z.lampen ?? 0) > .6 && !(z.gipfelAb >= 0), // Einer nach dem andern geht an, einmal um den Hof, dann alle zugleich
    licht: (g, L, k) => L?.art === 'wand' ? [0, .85 * weich((k.b - L.um * 8) / 1) * (k.b < 48 ? 1 : .5 + .5 * rund(k.b / 8)), L.um % 2 ? TUERKIS : MAGENTA] : L?.art === 'laub' ? [0, .4 * weich((k.b - 32) / 4), GOLD] : BLEIBT[g.rolle] ?? 0, nebel: () => .5 }
]
export const ZUEGE_HOF = {
  gross: GROSS_HOF, zufall: 41, tafel: 7, lampen: LAMPEN,
  /** Muss am Bild eingestellt werden, sobald der Nebel des Raums steht. */
  kraft: (z, s) => s - (z.letzteNote ?? -99) < 5 ? 1 : z.moment === 'drop' ? 4 : 7,
  liste: { groove: GROOVE, ankommen: [GROOVE[1], GROOVE[2]], klein: [GROOVE[1], GROOVE[2], GROOVE[5]], uebergang: [GROOVE[0], GROOVE[1]], break: BREAK, aufbau: AUFBAU, rollen: ROLLEN, extra: EXTRA },
  /** r: Reihe von vorn, 0 bis 2 */
  koepfe: K => ({ links: K.ort[0] < 0, sg: K.ort[0] < 0 ? 1 : -1, innen: Math.abs(K.ort[0]) < 2, r: K.tiefe < 12 ? 0 : K.tiefe < 18 ? 1 : 2, fein: false }),
  anteil(z, s) { return weich((s - (z.letzteNote ?? -99) - 5) / 3) * (1 - (z.gross ?? 0)) * (.08 + .92 * (z.lampen ?? 1)) },
  ton: (L, z) => L.art === 'laub' ? (L.nummer ? TUERKIS : LAUBGRUEN) : L.art === 'wand' ? (L.x < 0 ? MAGENTA : BLAU) : L.art === 'gegen' ? EIS : GOLD
}
