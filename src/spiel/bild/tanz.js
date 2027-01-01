/**
 * Wer wo steht und wie sich jeder bewegt. Alles ist eine reine Funktion von Schlag und Energie: kein Zustand, jeder Sprung stimmt sofort.
 * Knochen: 0 Becken, 1 Bauch, 2 Brust, 3 Kopf, 4 Oberarm links, 5 Unterarm links, 6 Oberarm rechts, 7 Unterarm rechts.
 */
import { ALTER } from './alter.js'
import { blickAuf } from './blicke.js'
import { eliseDahinter } from './elise.js'
import { reagiere as nachgeben } from './aufhorchen.js'
import { dehnbar, gleite, haelt, handweg, strecke, wellenweg } from './fluss.js'
import { gesteVon, RUHT } from './gesten.js'
export const KNOCHEN = 8
const ELTER = [-1, 0, 1, 2, 2, 4, 2, 6], TAU = Math.PI * 2
const zufall = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const weich = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x) }, misch = (a, b, k) => a + (b - a) * k, klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

/** Höhe des Bodens im Abstand t. Die Gasse fällt nach hinten leicht ab. tanzflaeche.boden hebt ihn im ganzen Raum, das Auge bleibt auf 2,05 m: Dann stehen die Leute dem DJ auf Augenhöhe gegenüber (Waterbridge .25, Trezor .35). */
export const boden = (d, t) => (d.raum.tanzflaeche?.boden ?? 0) - (d.raum.gefaelle ?? (d.raum.tanzflaeche ? 0 : .035)) * t

/** Wer in den Geschichten vorkommt (spiel/texte), ist einmalig und hat seinen festen Platz: links minus, rechts plus, Abstand vom Pult. Zwei nebeneinander sehen einander an. */
export const FIGUREN = { brille: [.5, 3.3], grosser: [-1.5, 3.35], faecher: [1.2, 3.7], muetze: [-1.0, 3.0], zopf: [-.62, 3.35], blaumann: [1.62, 3.2], hut: [.86, 4.0], finger: [-.3, 4.1], rot: [1.92, 4.1], zwei_a: [-1.2, 4.0], zwei_b: [-.78, 4.05] }
/**
 * Wer in welchem Raum vorn steht. figuren: Ort (links minus, rechts plus) und Abstand vom Pult, wie in spiel/texte/LIESMICH.txt. Stammgäste stehen in jedem Raum woanders.
 * vorn: die übrigen Gesichter dieses Raums bis 3,9 m. Jede Person gehört in genau eine Liste, so sieht jeder Raum nach anderen Leuten aus. Weiter hinten stehen alle.
 */
export const BESETZUNG = {
  // Trezor: die Dunklen aus Berghall und Rombus, vorn Leder, Harness und Brille, jeder an einem anderen Platz als dort
  trezor: { figuren: { bogen0b: [-0.88, 2.6], bogen1b: [-0.88, 3.92], harness: [-0.36, 2.85], brille: [-0.08, 4.37], bogen1a: [0.32, 3.9], bogen2b: [1.17, 2.89], bogen0d: [1.84, 3.41], zwei_a: [-1.36, 3.17], grosser: [-1.15, 4.1], bogen0a: [-0.62, 4], bogen1d: [0.62, 4.05], finger: [1.18, 4], rot: [1.75, 4.5], bogen2c: [2.6, 5.2], zwei_b: [-1.75, 5.2] }, vorn: [] },
  // Globe: dunkel und elegant, ein paar satte Farben (Lila, Weinrot, Blau), keine Strandhemden
  globe: { figuren: { bogen2a: [-1.4, 3.2], bogen1a: [-.86, 3.05], brille: [-.34, 3.3], zwei_a: [.32, 3.08], bogen1d: [.88, 3.28], bogen2b: [1.42, 3.1], zopf: [-1.2, 4.05], bogen2d: [-.6, 4.0], bogen0d: [.6, 4.05], rot: [1.16, 4.0], grosser: [1.75, 4.6], finger: [-1.75, 4.5], bogen0a: [-.12, 4.6], bogen2c: [1.95, 3.8] }, vorn: [] },
  // Sunrise: wie Berghall, nur schlichter, zwei Farbtupfer vorn (grüne Pailletten, rotes Hemd). Der Pultkasten ist dort höher, darum beginnt die erste Reihe erst bei 3,5 m
  sunrise: { figuren: { bogen0a: [-1.87, 3.94], brille: [-0.96, 3.95], bogen1a: [0.27, 4.29], zwei_a: [0.42, 3.3], bogen3b: [0.05, 3.8], grosser: [1.96, 3.46], bogen2b: [-1.45, 4.35], bogen4c: [-0.8, 4.12], finger: [-0.2, 4.4], bogen1d: [0.42, 4.35], bogen0d: [1, 4.4], harness: [1.62, 4.35], bogen2c: [2.3, 4.4], rot: [-0.5, 5.1], zopf: [0.72, 5.1], ruecken1a: [0.39, 7.2], ruecken1b: [2.63, 7.6] }, vorn: [] },
  kstreet: { figuren: { brille: [.5, 3.3], grosser: [-1.8, 4.3], muetze: [-1.0, 3.0], zopf: [-.5, 3.6], faecher: [1.75, 3.7], finger: [.3, 4.5], bogen4b: [.66, 3.95] }, vorn: ['bogen3a', 'bogen4a', 'bogen4b', 'bogen5a', 'bogen6a'] },
  rombus: { figuren: { brille: [-.55, 3.2], blaumann: [1.7, 3.2], grosser: [-1.95, 4.7], muetze: [.85, 4.5], zopf: [1.4, 4.6], finger: [-1.35, 4.4] }, vorn: ['bogen0a', 'bogen0b', 'bogen0d', 'bogen1a', 'bogen1d', 'bogen2a', 'bogen2b', 'bogen2d'] },
  // Schwarz und Grau, kräftige Gestalten vorn. Niemand von hier steht in Rombus, die Stammgäste stehen an anderen Stellen
  berghall: { figuren: { bogen1b: [-1.42, 3.15], harness: [-.88, 3.3], zwei_a: [-.36, 3.05], grosser: [.31, 3.32], zwei_b: [.89, 3.05], brille: [1.4, 3.3], finger: [-.71, 4.09], zopf: [-1.67, 4.44], rot: [.13, 5.06] }, vorn: [] },
  // Vorn zwei Reihen mit den Gestylten, die es nur hier gibt (menschen/kisskat/): Federn, Ketten, Harnische, Netz, Lack und Pailletten. Nach Farbe verteilt, nie zwei gleiche nebeneinander. Die zweite Reihe sieht zwischen den Köpfen der ersten hindurch, die übrigen Gäste und die Stammgäste stehen dahinter.
  // Ganz vorn schneidet das Pult die Leute unter dem Hals ab. Dort stehen darum nur Männer und Frauen mit hochgeschlossenem Oberteil, sonst sähe man nur Haut.
  kisskat: { figuren: { bogen9b: [-1.42, 3.1], bogen20a: [-.88, 3.3], bogen16b: [-.36, 3.05], bogen21a: [.2, 3.25], bogen19b: [.76, 3.05], bogen16a: [1.3, 3.3],
    bogen21b: [-1.92, 3.95], bogen20b: [-1.4, 3.85], bogen9a: [-.75, 3.95], bogen19a: [-.12, 3.9], bogen17a: [.6, 3.9], bogen18b: [1.25, 3.95],
    muetze: [-1.25, 4.7], zopf: [-.5, 4.65], brille: [.28, 4.6], bogen10b: [1.0, 4.65], bogen8a: [1.7, 4.65], grosser: [-1.9, 5.0], bogen15b: [-.85, 5.3], zwei_b: [1.12, 5.35], bogen11b: [-1.5, 5.9], bogen8b: [.2, 5.95] }, vorn: [] },
  housegarden: { figuren: { hut: [1.2, 3.75], finger: [-1.1, 3.08], brille: [-1.83, 3.9], bogen6b: [1.75, 2.82, 1], bogen4d: [-1.14, 3.93, 1], bogen3b: [1.94, 3.26, 1], bogen3d: [-0.35, 3.42, 1], bogen2d: [0.39, 3.96, 1], grosser: [1.6, 4.5], muetze: [-1, 4.4], zopf: [-0.45, 4.5] }, vorn: [] },
  barn: { figuren: { brille: [-1.6, 3.0], grosser: [-.5, 3.6], faecher: [.75, 3.6], muetze: [1.35, 3.0], zopf: [1.9, 3.1] }, vorn: ['bogen5b', 'bogen5c', 'bogen5d', 'bogen6c'] }
}
/** Diese drei gibt es in den Texten nur in bestimmten Räumen, woanders stehen sie auch hinten nicht. */
const NUR_HIER = new Set(['hut', 'blaumann', 'faecher', 'bogen12a', 'bogen14b']),     // die letzten zwei stehen zurzeit nirgends: Das Pult schneidet sie so ab, dass man ihren Badeanzug kaum sieht
   NUR_DUNKEL = new Set(['bogen0b']), besetzung = id => BESETZUNG[id] ?? BESETZUNG.kstreet
/** Harness, Lack, Netz in Farbe und Badesachen gibt es nur im KissKat, auch hinten in keinem anderen Raum. Ab Bogen 7 sind alle eigens fürs KissKat gemacht. */
export const kisskatGast = q => /^(harness|zwei_b|bogen1b|bogen([7-9]|1\d|2[01])[a-d])$/.test(q)
/** Die Bunten mit bedecktem Oberkörper dürfen auch in K-Street und House Garden, dort als Farbtupfer in einer gemischten Menge. In Rombus steht keiner. */
const BEDECKT = new Set(['bogen8a', 'bogen9a', 'bogen9b', 'bogen10b', 'bogen11a', 'bogen15b']), GEMISCHT = new Set(['kstreet', 'housegarden'])
/** Geschirr und Schwarz passen auch ins Berghall. */
const HART = new Set(['harness', 'zwei_b', 'bogen1b'])
/** Im Berghall trägt niemand Farbe: Bei diesen wird der Stoff fast schwarz, auch die gelbe Mütze. */
const FARBIG = new Set(['muetze', 'zopf', 'rot', 'bogen2a', 'bogen2d']), schwarz = (q, id) => FARBIG.has(q) && (id === 'berghall' || id === 'sunrise' || id === 'trezor' && q !== 'bogen2d' || id === 'globe' && q === 'muetze')
/** Sonnenhüte, Hawaiihemden, Batik und Knallfarben gehören nicht in die Sunrise, auch nicht nach hinten. */
export const STRAND = new Set(['hut', 'faecher', 'bogen3a', 'bogen3c', 'bogen4a', 'bogen4b', 'bogen5a', 'bogen5b', 'bogen5c', 'bogen5d', 'bogen6a', 'bogen6c'])
/** In der Sunrise endet der Blick knapp über dem Ausschnitt. Bei dieser Frau mit Gurt sieht man dort ihr schwarzes Oberteil nicht mehr, und es wirkt, als trüge sie keins. */
const NICHT_PANORAMA = new Set(['bogen1b'])
/** Zwei blinde Schätzungen je Gast. Wirkt jemand im Mittel jünger als 24 oder in einer unter 19, steht er in keinem Raum, auch nicht hinten oder in der fernen Menge. Die Frau mit den zwei Haarknoten bleibt überall draußen. */
export const GESPERRT = new Set(['bogen18a'])
/** Im KissKat steht nur, wer in beiden Durchgängen der Schätzung ab 25 wirkt. */
export const NICHT_KISSKAT = new Set(['bogen12b', 'bogen14a', 'bogen17b', 'zwei_a', 'bogen0a', 'bogen0d', 'bogen1a', 'bogen1d', 'bogen2b', 'bogen5c', 'faecher', 'rot'])
/** Hier steht diese Person auf keinen Fall, auch wenn erst wenige Leute gepackt sind. */
const nie = (q, id) => GESPERRT.has(q) || id === 'kisskat' && NICHT_KISSKAT.has(q) || id === 'sunrise' && NICHT_PANORAMA.has(q)
export const gastDarf = (q, id) => nie(q, id) || id === 'sunrise' && STRAND.has(q) ? false : !kisskatGast(q) || id === 'kisskat' || (id === 'berghall' || id === 'trezor' || id === 'sunrise') && HART.has(q) || GEMISCHT.has(id) && BEDECKT.has(q)
const PAARE = [['muetze', 'zopf'], ['zwei_a', 'zwei_b']]
/** Schwarz, Leder, Harness und Netz gehören in diese Räume, Farbe in alle anderen. */
const DUNKLE_RAEUME = ['kisskat', 'rombus', 'berghall', 'trezor', 'globe', 'sunrise'], SONNENHUT = new Set(['bogen3c', 'bogen5a', 'bogen6a']), DUNKEL = new Set(['harness', 'zwei_b', 'bogen0a', 'bogen0b', 'bogen1b', 'bogen1d', 'bogen2c', 'ruecken0a', 'ruecken0d', 'ruecken1c', 'ruecken2d']), bunt = q => /^bogen[3-6]/.test(q)
/** Oberkante von Pult und Bildschirmen im Bild, je nach Abstand von der Bildmitte in Bildpunkten. */
export const pult = px => { const a = Math.abs(px); return a < 270 ? 930 : a > 455 && a < 800 ? 903 : 953 }
/** Der Lampenkopf am Pult steht in allen fünf Räumen an derselben Stelle: Mitte und Halbmesser in Bildpunkten, gemessen an der Tiefe des Raumbilds. */
export const LAMPE = { x: 170, y: 738, r: 64 }
/** Verdeckt der Lampenkopf dieses Gesicht, auch beim Wiegen und Springen? Gilt für die vorderen Reihen, weiter hinten sieht man genug andere. */
/** Liegt ein erhobener Arm auf diesem Foto hinter der Lampe? Der Schirm schnitte ihn mitten durch, im Dunkeln sieht das aus wie ein Loch im Bild. Dann hebt dieser Mensch die Arme hier nicht, er lacht nur zum Pult. */
const armHinterLampe = (p, gross, spiegel, x, t, hoehe) => { const G = p.gelenke, k = 1333 / t, punkt = g => [960 + (x + spiegel * g[0] * gross) * k - LAMPE.x, 600 + (2.05 - hoehe - (p.groesse - G.scheitel[1] + g[1]) * gross) * k - LAMPE.y]; return t < 4.4 && [['schulter_l', 'ellbogen_l', 'hand_l'], ['schulter_r', 'ellbogen_r', 'hand_r']].some(A => { if (G[A[2]][1] <= G[A[0]][1]) return false; const Q = A.map(n => punkt(G[n])); return [0, 1].some(i => { const [a, b] = [Q[i], Q[i + 1]], u = [b[0] - a[0], b[1] - a[1]], w = klemm(-(a[0] * u[0] + a[1] * u[1]) / (u[0] * u[0] + u[1] * u[1] + 1e-6)); return Math.hypot(a[0] + u[0] * w, a[1] + u[1] * w) < LAMPE.r + 45 }) }) }
export const hinterLampe = (x, t, g, hoehe = 0) => { const k = 1333 / t; return t < 4.4 && Math.hypot(960 + x * k - LAMPE.x, 600 + (2.05 - g + .12 - hoehe) * k - LAMPE.y) < LAMPE.r + .15 * k }
/** Dasselbe für einen Platz, auf dem im Lauf des Abends verschieden große Leute stehen. */
const imSchatten = (x, t, hoehe) => [1.62, 1.74, 1.86, 1.98].some(g => hinterLampe(x, t, g, hoehe))
/** Die Bilder enden zwischen Oberschenkel und Knie. Diese Kante muss auch beim höchsten Sprung verdeckt bleiben. */
const HUB = .16
/** Stünde dieselbe Person auf der anderen Seite an fast derselben Stelle, sähe es aus wie ein Spiegelbild. */
const gespiegelt = (x, t, o) => o.x * x < 0 && Math.abs(Math.abs(o.x) - Math.abs(x)) < .7 && Math.abs(o.tiefe - t) < 1.6
/** Wer sich im Bild überdeckt, braucht Platz in der Tiefe, sonst steckt ein Gesicht in der Brust des anderen. */
export const eng = (x, t, o) => Math.abs(o.x - x) < .5 ? Math.abs(o.tiefe - t) < .42 : Math.hypot(o.x - x, o.tiefe - t) < .55
/** Der Umriss der Menge im Bild, in Spalten von acht Bildpunkten: wie hoch Pult und Leute reichen. */
class Umriss {
  constructor(hoch) { this.hoch = hoch; this.y = Float32Array.from({ length: 240 }, (_, i) => pult(i * 8 - 956)) }
  hoehe(h, t) { return 600 + 1333 * (2.05 - h - this.hoch(t)) / t }
  spanne(x, t, b, tue) { const m = 960 + x / t * 1333, w = b * 1333 / t; for (let i = Math.max(0, Math.floor((m - w) / 8)), e = Math.min(239, Math.floor((m + w) / 8)); i <= e; i++) tue(i) }
  /** Tiefster Punkt dessen, was vorn steht. Was darunter liegt, ist verdeckt. */
  kante(x, t, b = .3, nurPult = false) { let y = 0; this.spanne(x, t, b, i => { y = Math.max(y, nurPult ? pult(i * 8 - 956) : this.y[i]) }); return y }
  stelle(m, g) { const y = this.hoehe((g - .5) * m.gross, m.tiefe); this.spanne(m.x, m.tiefe, .15, i => { this.y[i] = Math.min(this.y[i], y) }) }
}
/** Wo man stehen darf, aus raum.json (tanzflaeche: x, y, sperren). Ohne Angabe die Gasse: 3,9 m breit. pult: Oberkanten eines höheren Pults, dann beginnt die erste Reihe erst bei y[0]. ferne: ab hier stehen Leute nur noch als kleine Karten, ohne Angabe ab 6,5 m in tiefen Hallen. boden: Höhe des Tanzbodens. */
/** Hier steht auch in einem kleineren Raum hinten eine dichte Menge, ab so vielen Metern. Sonst nur, wo raum.json es sagt oder die Fläche tiefer als 14 m ist. */
const DICHT = { 'elise-indoor': { ferne: 6, tief: 10.3, weg: (x, t) => x > 1.5 && t > 5.9 && t < 8.5 || x > -.3 && t > 9.2, blick: [614, 902], hoechst: 1.78 } }     // weg: rechts die Stufen aufs Podest, hinten die Gittertreppe. blick: Zwischen diesen Bildpunkten sieht man die Bar, dort steht niemand Größeres als hoechst und niemand hebt die Arme
/** Unterkante der Tafel (530) und 42 Bildpunkte Luft für den Sprung: Höher reicht vor ihr in Ruhe keine Fingerspitze. Wer es täte, steht bis zu 12 cm tiefer, unten verdeckt das Pult den Unterschied. */
const TAFELLUFT = { 'elise-indoor': [300, 1620, 572] }
function unterDerTafel(P, d, m) {
  const T = TAFELLUFT[d.id], X = 960 + m.x / m.tiefe * 1333; if (!T || X < T[0] || X > T[1]) return
  const hand = Math.max(0, ...m.je.hoch.map(e => { const G = P[e].gelenke; return (P[e].groesse - G.scheitel[1] + Math.max(G.hand_l[1], G.hand_r[1]) + .12) * m.gross + m.hoeher }))
  const tiefer = klemm(hand - 2.05 - (600 - T[2]) / 1333 * m.tiefe, 0, .12); m.hoeher -= tiefer; m.kante -= tiefer
}
const vorBar = (d, x, t) => { const b = DICHT[d.id]?.blick, X = 960 + x / t * 1333; return !!b && X > b[0] && X < b[1] }
export function flaeche(d) {
  const f = d.raum.tanzflaeche, D = f ? DICHT[d.id] : null, [l, r] = f?.x ?? [-1.95, 1.95], tief = D?.tief ?? f?.y?.[1] ?? 11, breit = r - l > 6
  return { tief, breit, vor: f?.pult ? f.y[0] : 0, ferne: f?.ferne ?? D?.ferne ?? (tief > 14 ? 6.5 : Infinity), spanne: t => { const w = breit ? t * .7 : t * .62; return [Math.max(l, -w), Math.min(r, w)] }, frei: (x, t) => !D?.weg(x, t) && !(f?.sperren ?? []).some(s => Math.hypot(s.x - x, s.y - t) < s.r + .3) }
}
/** So nah darf jemand ans Pult, dass sein Kinn darüber bleibt, auch in der Kniebeuge und auf dem abfallenden Boden. Deshalb stehen vorn die Großen, und jedes Gesicht ist zu sehen. */
const naechst = (g, x, hoch) => { let t = 2.6; for (let i = 0; i < 4; i++) t = Math.max(2.6, (2.05 - g + .30 - hoch(0)) * 1333 / ((Math.abs(x / t * 1333) > 420 ? 888 : 918) - 600 + 1333 * (hoch(1) - hoch(0)))); return t }
/** Abstände vom Pult und wie viele dort höchstens stehen: vorn wenige Schultern, dahinter viele Gesichter. */
const TIEFEN = [[2.9, 3], [3.3, 5], [3.7, 6], [4.1, 7], [4.55, 7], [5.05, 7], [5.6, 6], [6.3, 6], [7.1, 5], [8, 5], [9.2, 4], [10.6, 4]]
/** In einer tiefen Halle: vorn einzelne Leute, um 6 m eine geschlossene Reihe. Bis dorthin deckt das Pult die Bildkanten, dahinter müssen es die Leute davor tun. Anzahl für die ganze Breite. */
const HALLE = [[2.9, 3], [3.3, 4], [3.75, 4], [4.4, 6], [5.0, 8], [5.55, 11], [6.1, 12]]
/** Liegt der Boden höher, deckt das Pult weniger von den Beinen. Dann steht die erste Reihe dicht und deckt die zweite. */
const ERHOEHT = [[2.75, 6], [3.2, 6], [3.65, 6], [4.15, 7], [4.7, 8], [5.3, 9], [5.9, 10], [6.5, 10]]

/** Wer in diesem Raum wo stehen darf: Schwarz und Harness in die dunklen Räume, die Gesichter anderer Räume nur nach hinten. */
function regeln(P, d) {
  const personen = [...new Set(P.map(p => p.person))], erste = Object.fromEntries(personen.map(n => [n, P.find(q => q.person === n)])), ruecken = new Set(P.filter(q => q.ruecken).map(q => q.person)), hinten = n => ruecken.has(n), groesse = n => erste[n].koerper ?? erste[n].groesse
  const dunkel = DUNKLE_RAEUME.includes(d.id), passt = q => FIGUREN[q] && !DUNKEL.has(q) ? 0 : dunkel ? (bunt(q) ? 400 : 0) : DUNKEL.has(q) ? 400 : bunt(q) ? -8 : 0, genug = personen.filter(q => passt(q) < 400).length >= 26, dunkelbunt = (q, t) => dunkel && bunt(q) && !BESETZUNG[d.id]?.figuren[q] && !SONNENHUT.has(q) && !FIGUREN[q] && t >= 4.2, fremd = (q, t) => genug && passt(q) >= 400 && !dunkelbunt(q, t) && !(!dunkel && t >= 4.9),     // Bunte dürfen im Dunkeln weiter hinten stehen, mit fast schwarzem Stoff. Lieber sie als jemand doppelt. Genauso füllen die dunkel Gekleideten in bunten Räumen den hinteren Teil
     knapp = personen.length < 20     // knapp: solange erst wenige Personen gepackt sind, darf es Doppelte geben, nur nicht von den beiden, die jeder kennt
  const B = besetzung(d.id), hier = new Set([...Object.keys(B.figuren), ...B.vorn]), woanders = (q, t) => nie(q, d.id) || !knapp && !hier.has(q) && (!gastDarf(q, d.id) || NUR_HIER.has(q) || !dunkel && NUR_DUNKEL.has(q) || t < (d.id === 'kisskat' ? 4.4 : 3.95) && !hinten(q))
  return { personen, hier, knapp, passt, dunkelbunt, fremd, woanders, hinten, groesse }
}
/** Oberkante des Pults dort, wo jemand steht, auch beim Wiegen. Nur für die Leute vorn, weiter hinten verdeckt das Pult kein Gesicht. */
export const rand = (x, t) => { if (t > 4.6) return 0; const m = x / t * 1333; return Math.min(...[-70, -35, 0, 35, 70].map(d => pult(m + d))) }
/** Das Kinn auf dem Foto, im Raum des Kopfs: unter der Nase, in Richtung der Kopfachse. */
export function kinn(p) { const G = p.gelenke, a = [0, 1, 2].map(i => G.scheitel[i] - G.kopf[i]), l = Math.hypot(...a) || 1; return [0, 1, 2].map(i => G.nase[i] - a[i] / l * .08) }
/** So viele Bildpunkte bleibt jedes Kinn mindestens über der Pultkante, und ab hier wird das Eintauchen langsam kleiner. */
const KINN = [8, 44]
/** Mindesthöhe vorn: In Ruhe liegt jedes Kinn so viele Bildpunkte über der Pultkante, dann bleibt es auch im Drop darüber. Wer kleiner ist oder den Kopf senkt, steht dafür bis zu 14 cm höher, unten verdeckt das Pult den Unterschied. Fest je Mensch und Platz, damit niemand beim Haltungswechsel wächst. */
export function hoeher(P, je, gross, x, t, hoehe) {
  const r = rand(x, t); if (!r) return 0; let frei = 1e9
  for (const e of [...je.unten, ...je.blick, ...je.paar]) { const p = P[e], h = (p.groesse - p.gelenke.scheitel[1] + (p.kinn ??= kinn(p))[1]) * gross + hoehe; frei = Math.min(frei, r - 600 - 1333 * (2.05 - h) / (t - .1)) }
  return klemm((84 - frei) * t / 1333, 0, .14)
}
/** Vorn geht jeder nur so tief in die Knie, dass sein Kinn über dem Pult bleibt. Gibt an, wie viel höher der ganze Mensch dafür steht, in Metern. */
function ueberDemPult(m, p, B) {
  const k = p.kinn ??= kinn(p), K = R[3], y = K[4] * k[0] + K[5] * k[1] + K[6] * k[2] + K[7], vor = ((K[0] * k[0] + K[1] * k[1] + K[2] * k[2] + K[3] - B[3]) * B[2] + (K[8] * k[0] + K[9] * k[1] + K[10] * k[2] + K[11] - B[11]) * B[10]) / (B[5] * B[5]), t = m.tiefe - vor * B[10], u = m.rand - 600 - 1333 * (2.05 - y) / t, [frei, weich] = KINN
  return u >= weich ? 0 : (frei + (weich - frei) * Math.exp((u - weich) / (weich - frei)) - u) * t / 1333
}
/** Wer auf einem Foto zur Seite schaut, schaut zu den Leuten in der Mitte und nicht zur Wand. x: Platz, sonst: was gilt, wenn es kein solches Foto gibt. */
function gedreht(P, je, x, sonst) { const p = P[je.schaut.seite[0]]; return p && Math.abs(x) > .3 ? (Math.sign(p.gelenke.nase[0] - (p.gelenke.kopfmitte ?? p.gelenke.kopf)[0]) || 1) * -Math.sign(x) : sonst }
/** Alles, was an der Person hängt und nicht am Platz: Posen, Größe, Kleidung, Eigenheiten. mal: zum wievielten Mal sie im Raum steht. */
function koerper(P, person, saat, mal, dunkler) {
  const z = k => zufall(saat * 7.31 + k), eigen = P.map((q, i) => i).filter(i => P[i].person === person)
  const je = Object.fromEntries(['tanz', 'blick', 'froh', 'strahl', 'ruhig', 'hoch', 'paar', 'zaehlt'].map(k => [k, eigen.filter(e => P[e].art === k)])); if (!je.tanz.length) je.tanz = je.hoch.length ? je.hoch : eigen; je.unten = je.tanz.filter(e => { const G = P[e].gelenke; return P[e].ruecken || Math.max(G.hand_l[1], G.hand_r[1]) < G.nase[1] - .04 }); if (!je.unten.length) je.unten = je.tanz; je.auf = [...je.tanz, ...je.blick].filter(e => (P[e].kopf ?? (P[e].art === 'blick' ? 0 : 1)) < .1 && !P[e].ruecken); je.miene = eigen.filter(e => P[e].miene && P[e].art !== 'geste'); for (const e of eigen) if (P[e].geste) ((je.gesten ??= {})[P[e].geste] ??= [])[P[e].bild] = e     // gesten: siehe gesten.js. auf: Kopf gerade oder oben. miene: Haltungen, deren Gesicht sich verändern kann, siehe mienen.js
  const wohinSie = e => blickAuf(P[e]), alleBlicke = [...je.unten, ...je.blick]; je.schaut = Object.fromEntries(['pult', 'zu', 'seite'].map(w => [w, alleBlicke.filter(e => wohinSie(e) === w && !(w !== 'zu' && P[e].ruecken))])); if (!je.schaut.zu.length) je.schaut.zu = je.schaut.pult.filter(e => P[e].miene)     // schaut: Haltungen nach Blick. Wer keine mit gesenkten Augen hat, schließt sie, siehe mienen.js
  const beide = je.hoch.length > 0 && je.hoch.every(e => { const G = P[e].gelenke; return G.hand_l[1] > G.schulter_l[1] && G.hand_r[1] > G.schulter_r[1] })     // reckt sie beide Arme? Die anderen heben nur einen, oft mit Becher oder Fächer
  const gross = mal ? misch(.97, 1, z(16)) : 1, hell = misch(.65, 1.1, z(5)), warm = (z(6) - .5) * .7
  return { beide, pose: je.tanz[mal % je.tanz.length], je, kante: Math.max(...eigen.map(i => P[i].kante ?? .86)) * gross, gross, phase: z(4), samen: saat, eifer: misch(.65, 1.2, z(10)), spaet: misch(-.02, .10, z(11)), art: Math.floor(z(12) * 4), mal,
    dauer: misch(18, 44, z(13)), stoff: dunkler ? [.2 * hell, .2 * hell, .22 * hell] : mal ? [hell * (1 + warm), hell, hell * (1 - warm)] : [1, 1, 1], haut: mal ? misch(.78, 1.06, z(14)) : 1 }
}

/**
 * Erst bekommen die Figuren der Geschichten ihre Plätze, dann füllt sich der Raum von vorn nach hinten, jeder dort, wo sein Kopf zwischen den Vorderen zu sehen ist.
 * Vorn steht niemand doppelt, Figuren gibt es überall nur einmal, und wo Pult und Vorderleute die Bildkante nicht decken, steht niemand.
 */
/**
 * In den ersten drei Reihen sind die meisten zwischen 25 und 39, höchstens einer je Raum wirkt älter als 45, und der steht nicht vorn in der Mitte. Eine ältere 3D-Figur zählt mit. KissKat, House Garden und Elise Yard bleiben (OHNE_WELLE).
 */
export const VORN = 5.2, aelter = q => (ALTER[q] ?? 30) > 45, mittlere = q => ALTER[q] >= 25 && ALTER[q] < 40, vornMitte = (x, t) => t < 3.7 && Math.abs(x / t) * 1333 < 330
/** Wer für einen Älteren ganz nach vorn darf, obwohl er nicht in der Liste des Raums steht. In keinem anderen Raum steht er dort. */
const ERSATZ = { kstreet: ['bogen4d'], rombus: ['rot'] }
const ALTE_3D = { barn: ['blaumann'] }     // Wo eine ältere 3D-Figur vorn tanzt (BESETZUNG in filmleute.js), ist der Platz schon vergeben
export function altenplatz(leute, P, d) { return !ALTE_3D[d.id] && !leute.some(m => m.platz.tiefe <= VORN && !P[m.pose].ruecken && aelter(P[m.pose].person)) }
export const aufstellung = (P, d, o) => amStueck(aufstellungInSchritten(P, d, o))
/** Rechnet Schritte zu Ende. Am Stück und in Stücken läuft derselbe Code, darum steht jeder gleich, siehe voraus.js. */
export const amStueck = schritte => { for (;;) { const s = schritte.next(); if (s.done) return s.value } }
export function* aufstellungInSchritten(P, d, { anzahl = 47 } = {}) {
  const F = flaeche(d), aus = [], personen = [...new Set(P.map(p => p.person))], oft = new Map(), hoch = t => boden(d, t), U = new Umriss(hoch)
  const nah = n => P.some(q => q.person === n && q.nah), kante = Object.fromEntries(personen.map(n => [n, Math.max(...P.map(q => q.person === n ? q.kante ?? .86 : 0))])); let nr = 0
  const { hier, knapp, passt, dunkelbunt, fremd, woanders, hinten, groesse } = regeln(P, d), B = besetzung(d.id), einmal = q => FIGUREN[q] || B.figuren[q] || in3D(q, d.id)     // wer im Raum einen festen Platz hat, steht dort nur einmal
  const lang = BODENLANG.has(d.id), tauschLang = lang || UMRISSE.has(d.id), deckt = (x, t, k, nurPult) => lang || U.kante(x, t, .3, nurPult) + 4 < U.hoehe(k + HUB, t)
  const satt = q => hinten(q) && (oft.get(q) || aus.filter(m => hinten(P[m.pose].person)).length >= Math.floor(aus.reduce((n, m) => n + (m.tiefe >= rueckenAb(d.id) ? RUECKEN_FERN : m.tiefe >= 4.8 ? RUECKEN : 0), 0)))     // Fast alle schauen zum DJ: Mit dem Rücken steht bis zur vierten Reihe höchstens jeder Zehnte, dahinter jeder Vierte, und im nahen Feld niemand davon zweimal
  const stelle = (person, x, t, fest = false) => {
    const saat = ++nr, z = k => zufall(saat * 7.31 + k), alt = aus.filter(o => P[o.pose].person === person), mal = oft.get(person) ?? 0; oft.set(person, mal + 1)
    const q = koerper(P, person, saat, mal, dunkelbunt(person, t) || schwarz(person, d.id)), m = { ...insDunkel(d, q, t), x, tiefe: t, bodenlang: true, rand: rand(x, t), hoeher: 0, spiegel: fest && (FIGUREN[person] || q.je.paar.length) ? 1 : alt.length ? -alt.at(-1).spiegel : gedreht(P, q.je, x, fest || z(7) >= .5 ? 1 : -1), dreh: -Math.atan2(x, t) * .55 + (z(9) - .5) * .3, fall: hoch(t) / t, unten: t < 3.2 ? .5 : .34, gedeckt: !deckt(x, t, q.kante, true) }
    m.hoeher = hoeher(P, q.je, q.gross, x, t, hoch(t)); m.kante += m.hoeher; const arme = m.je.hoch.filter(e => !armHinterLampe(P[e], m.gross, m.spiegel, x, t, hoch(t) + m.hoeher)); m.lampe = arme.length < m.je.hoch.length; m.je.hoch = arme; aus.push(m); return m
  }
  const riese = (q, x, t) => { let zuviel = 0; for (const o of aus) if (Math.abs(o.x - x) < 1.1 && Math.abs(o.tiefe - t) < .7) zuviel = Math.max(zuviel, Math.abs(groesse(P[o.pose].person) - groesse(q)) - .12); return zuviel * 120 }     // Nebeneinander stehen vorn Leute ähnlicher Größe, sonst wirkt einer wie ein Riese
  for (const [q, [x0, t0, frei]] of Object.entries(knapp ? FIGUREN : B.figuren)) { yield; if (personen.includes(q) && !nie(q, d.id)) { const [l, r] = F.spanne(t0); let x = Math.min(r, Math.max(l, x0)), t = Math.max(t0, naechst(groesse(q), x, hoch)); for (let k = 0; k < 40 && hinterLampe(x, t, groesse(q), hoch(t)); k++) x += .03; while (aus.some(o => eng(x, t, o)) || !F.frei(x, t)) t += .1; if (hoch(0) > .1) { const s = Array.from({ length: 24 }, (_, k) => t - k * .1).find(s => s >= naechst(groesse(q), x, hoch) && F.frei(x, s) && !aus.some(o => eng(x, s, o)) && deckt(x, s, kante[q])); if (!s) continue; t = s } const m = stelle(q, x, t, true); if (!frei) m.figur = q; U.stelle(m, groesse(q)) } }     // frei: beim Einlass hier, später wechselt die Person im Dunkeln wie alle anderen
  for (const [i, p] of PAARE.entries()) { const [a, b] = p.map(q => aus.find(m => m.figur === q)); if (a && b && Math.hypot(a.x - b.x, a.tiefe - b.tiefe) < 1.35) a.paar = b.paar = i + 1 }
  for (const [r, [tiefe, n0]] of (hoch(0) > .1 ? ERHOEHT : Number.isFinite(F.ferne) ? HALLE : TIEFEN).entries()) for (let [l, w] = F.spanne(tiefe), n = tiefe > F.tief - .3 || tiefe < F.vor ? 0 : Number.isFinite(F.ferne) ? n0 : Math.round(n0 * Math.max(1, (w - l) / 3.9)), i = aus.filter(m => Math.abs(m.tiefe - tiefe) < .2).length; i < n && aus.length < anzahl; i++) {
    yield; const z = k => zufall(r * 31.7 + i * 5.17 + k), luecke = tiefe < 3.2 ? .44 : tiefe < 3.8 ? .34 : tiefe < 4.4 ? .2 : 0, vorn = tiefe < 4; let platz = null, best = 26
    // Der freieste Platz: so weit wie möglich neben den Köpfen der Vorderen, im Bild gemessen
    for (let k = 0; k < 27; k++) {
      const x = l + (w - l) * k / 26 + (z(k) - .5) * .12, t = tiefe + (z(k + 40) - .5) * .24; if (Math.abs(x) < luecke || !F.frei(x, t) || imSchatten(x, t, hoch(t)) || aus.some(o => eng(x, t, o))) continue
      let frei = 160; for (const o of aus) if (Math.abs(o.tiefe - t) < 1.7) frei = Math.min(frei, Math.abs(o.x / o.tiefe - x / t) * 1333)
      frei += z(k + 80) * 12; if (frei > best && deckt(x, t, .5)) { best = frei; platz = [x, t] }
    }
    if (!platz) break
    yield; const [x, t] = platz, mitte = t < 6 ? Math.max(0, 1 - Math.abs(x / t) / .3) : 0, nachbar = q => aus.some(o => P[o.pose].person === q && (Math.hypot((o.x - x) * 1.2, o.tiefe - t) < 2.2 || gespiegelt(x, t, o)))
    // Wer schon da ist, kommt nur weit hinten ein zweites Mal vor. In der Mitte stehen Kleine: der Blick soll in die Tiefe gehen. Von hinten sieht man nur Leute im hinteren Feld.
    const wahl = personen.filter(q => !(oft.get(q) && (nachbar(q) || !knapp && t < 5.4 || (knapp ? q === 'brille' || q === 'grosser' : einmal(q) || vorn))) && !(t < 4.8 && hinten(q)) && !satt(q) && !(fremd(q, t) && !hier.has(q)) && !woanders(q, t) && naechst(groesse(q), x, hoch) <= t + .02 && deckt(x, t, kante[q]))
    const wert = q => (oft.get(q) ?? 0) * 60 + (t < 4.8 && hier.has(q) ? -30 : 0) + (dunkelbunt(q, t) ? 24 : passt(q)) + (vorn && !nah(q) && !bunt(q) ? 4 : 0) + (hinten(q) ? -3 : 0) + mitte * Math.max(0, groesse(q) - 1.66) * 60 + (vorn ? groesse(q) * -6 : 0) + (t < 4.8 ? riese(q, x, t) : 0) + zufall(r * 3.7 + i * 11.3 + personen.indexOf(q) * 1.9) * 5
    if (wahl.length) { const q = wahl.reduce((a, b) => wert(b) < wert(a) ? b : a); U.stelle(stelle(q, x, t), groesse(q)) }
  }
  // Halle: die dichte Menge dahinter braucht überall jemanden vor sich. Offene Spalten im Bild schließen, die breiteste zuerst, so weit hinten, wie das Pult die Bildkante noch deckt.
  if (Number.isFinite(F.ferne)) for (let runde = 0; runde < 24 && aus.length < anzahl; runde++) {
    yield; const offen = U.hoehe(.95, F.ferne), [l, r] = F.spanne(F.ferne), luecken = []; let von = -1
    for (let i = 0; i <= 240; i++) { const x = (i * 8 - 956) / 1333 * F.ferne, ja = i < 240 && x > l && x < r && U.y[i] > offen; if (ja && von < 0) von = i; if (!ja && von >= 0) { luecken.push([von, i - 1]); von = -1 } }
    let platz = null
    for (const [a, b] of luecken.sort((a, b) => b[1] - b[0] - a[1] + a[0])) {
      if (b - a < 4) break; yield
      const mitten = b - a > 26 ? [a + 11, b - 11, (a + b) / 2] : [(a + b) / 2, a + 6, b - 6]
      for (let t = 6.2; t >= 4 && !platz; t -= .1) for (const i of mitten) { const x = (i * 8 - 956) / 1333 * t; if (!F.frei(x, t) || imSchatten(x, t, hoch(t)) || aus.some(o => eng(x, t, o))) continue; const wahl = personen.filter(q => !einmal(q) && !(t < 4.8 && hinten(q)) && !satt(q) && !(fremd(q, t) && !hier.has(q)) && !woanders(q, t) && naechst(groesse(q), x, hoch) <= t + .02 && deckt(x, t, kante[q]) && (oft.get(q) ?? 0) < (t < (d.id === 'kisskat' ? 5.6 : 5.2) ? 1 : 2) && !aus.some(o => P[o.pose].person === q && Math.hypot(o.x - x, o.tiefe - t) < 2.4)); if (wahl.length) { platz = [x, t, wahl.reduce((a, b) => (oft.get(b) ?? 0) * 9 + zufall(runde * 5.3 + personen.indexOf(b)) < (oft.get(a) ?? 0) * 9 + zufall(runde * 5.3 + personen.indexOf(a)) ? b : a)]; break } }
      if (platz) break
    }
    if (!platz) break; const [x, t, q] = platz; U.stelle(stelle(q, x, t), groesse(q))
  }
  /** Passt q auf diesen Platz? Die Unterkante seines Fotos muss hinter denen verschwinden, die davor stehen, und er muss verdecken, was hinter ihm verdeckt war. dahinter(m, null): Darf der Platz leer bleiben? */
  const wer = m => P[m.pose].person, geht = (q, m, ruecken = false) => { if (einmal(q) || hinten(q) !== ruecken || fremd(q, m.tiefe) || woanders(q, m.tiefe) || naechst(groesse(q), m.x, hoch) > m.tiefe + .02) return false; if (tauschLang || kante[q] <= kante[wer(m)] + .02) return true; const V = new Umriss(hoch); for (const o of aus) if (o !== m && o.tiefe < m.tiefe) V.stelle(o, groesse(wer(o))); return V.kante(m.x, m.tiefe, .3) + 4 < V.hoehe(kante[q] + HUB, m.tiefe) }, zu = (b, m, q) => { const V = new Umriss(hoch); for (const o of aus) if (o !== b && o.tiefe < b.tiefe && (o !== m || q)) V.stelle(o, groesse(o === m ? q : wer(o))); return V.kante(b.x, b.tiefe, .3) + 4 < V.hoehe(b.kante + HUB, b.tiefe) }, dahinter = (m, q) => tauschLang || aus.every(b => b.tiefe <= m.tiefe || Math.abs(b.x / b.tiefe - m.x / m.tiefe) > .2 || zu(b, m, q) || !zu(b, m, wer(m)))
  const schonDa = (q, m, ausser) => aus.some(o => o !== m && o !== ausser && wer(o) === q && (imSelben(o, m, vierte(d.id)) || Math.hypot(o.x - m.x, o.tiefe - m.tiefe) < 1.5)), wechsel = (m, q) => { oft.set(wer(m), oft.get(wer(m)) - 1); oft.set(q, (oft.get(q) ?? 0) + 1); Object.assign(m, neuling(P, d, q, ++nr, m)); const arme = m.je.hoch.filter(e => !armHinterLampe(P[e], m.gross, m.spiegel, m.x, m.tiefe, hoch(m.tiefe) + m.hoeher)); m.lampe = arme.length < m.je.hoch.length; m.je.hoch = arme; m.gedeckt = !deckt(m.x, m.tiefe, m.kante - m.hoeher, true) }
  // Wer ab der Mitte schon in den ersten vier Reihen oder weiter vorn im selben Drittel des Bildes steht, wird jemand anderes. Passt niemand, tauscht er mit jemandem aus einem anderen Drittel den Platz, sonst steht dort jemand mit dem Rücken zu uns oder niemand.
  for (const m of [...aus].sort((a, b) => a.tiefe - b.tiefe)) {
    yield; const ich = wer(m); if (m.figur || m.tiefe < 4.8 || !aus.some(o => o !== m && (o.figur || o.tiefe <= m.tiefe) && wer(o) === ich && imSelben(o, m, vierte(d.id)))) continue
    const q = personen.filter(q => q !== ich && !schonDa(q, m) && geht(q, m) && dahinter(m, q)).sort((a, b) => (oft.get(a) ?? 0) - (oft.get(b) ?? 0) || Math.abs(groesse(a) - groesse(ich)) - Math.abs(groesse(b) - groesse(ich)))[0]; if (q) { wechsel(m, q); continue }
    const o = aus.filter(o => o !== m && wer(o) !== ich && !o.figur && o.tiefe >= 4.8 && !hinten(wer(o)) && drittel(o.x, o.tiefe) !== drittel(m.x, m.tiefe) && !schonDa(ich, o, m) && !schonDa(wer(o), m, o) && geht(ich, o) && geht(wer(o), m) && dahinter(o, ich) && dahinter(m, wer(o))).sort((a, b) => Math.abs(a.tiefe - m.tiefe) - Math.abs(b.tiefe - m.tiefe))[0]; if (o) { const du = wer(o); wechsel(o, ich); wechsel(m, du); continue }
    const r = m.tiefe > 5.2 && personen.find(q => hinten(q) && !satt(q) && !schonDa(q, m) && geht(q, m, true) && dahinter(m, q)); if (r) { wechsel(m, r); continue }     // Ein Rücken zeigt kein Gesicht
    if (dahinter(m, null)) { oft.set(ich, oft.get(ich) - 1); aus.splice(aus.indexOf(m), 1) }
  }
  if (!OHNE_WELLE.has(d.id)) { const alte = aus.filter(m => m.tiefe <= VORN && aelter(wer(m))).sort((a, b) => !!FIGUREN[wer(b)] - !!FIGUREN[wer(a)] || vornMitte(a.x, a.tiefe) - vornMitte(b.x, b.tiefe) || a.tiefe - b.tiefe); let darf = ALTE_3D[d.id] ? 0 : 1
    const ersatz = ERSATZ[BESETZUNG[d.id] ? d.id : 'kstreet'] ?? [], fern = (q, m) => !ersatz.includes(q) && woanders(q, m.tiefe) || fremd(q, m.tiefe), juenger = (m, ab = 3.95) => { const ich = wer(m)
      const da = q => aus.some(o => wer(o) === q), kann = q => q !== ich && !da(q) && !einmal(q) && !hinten(q) && !nie(q, d.id) && !fern(q, m) && naechst(groesse(q), m.x, hoch) <= m.tiefe + .02 && (tauschLang || kante[q] <= kante[ich] + .02 || (() => { const V = new Umriss(hoch); for (const o of aus) if (o !== m && o.tiefe < m.tiefe) V.stelle(o, groesse(wer(o))); return V.kante(m.x, m.tiefe, .3) + 4 < V.hoehe(kante[q] + HUB, m.tiefe) })()) && dahinter(m, q)
      const nah = (a, b) => !mittlere(a) - !mittlere(b) || Math.abs(groesse(a) - groesse(ich)) - Math.abs(groesse(b) - groesse(ich)), q = personen.filter(q => !aelter(q) && kann(q)).sort(nah)[0]; if (q) { delete m.figur; wechsel(m, q); return true }
      for (const o of aus.filter(o => o !== m && o.tiefe > ab && !o.figur && !hinten(wer(o)) && !aelter(wer(o)) && !einmal(wer(o)) && !nie(wer(o), d.id) && !fern(wer(o), m) && !schonDa(ich, o, m) && !schonDa(wer(o), m, o) && naechst(groesse(wer(o)), m.x, hoch) <= m.tiefe + .02 && dahinter(m, wer(o)) && dahinter(o, ich)).sort((a, b) => (a.tiefe <= VORN) - (b.tiefe <= VORN) || nah(wer(a), wer(b)))) { const du = wer(o), fest = m.figur; delete m.figur; wechsel(o, ich); wechsel(m, du); if (o.tiefe > VORN || juenger(o, VORN)) return true; wechsel(o, du); wechsel(m, ich); if (fest) m.figur = fest } return false }
    const bleibt = []; for (const m of alte) { yield; if (FIGUREN[wer(m)] || darf > 0 && !vornMitte(m.x, m.tiefe) || !juenger(m)) { darf--; bleibt.push(m) } }     // Wer in den Geschichten vorkommt, bleibt
    for (const m of bleibt) { yield; if (darf < 0 && !FIGUREN[wer(m)] && juenger(m)) darf++ } }
  // Auch ganz hinten im nahen Feld kein bekanntes Gesicht noch einmal: jemand Neues, sonst ein Rücken
  const weg = new Set(); if (d.id && d.id !== 'kisskat' && !UMRISSE.has(d.id) && !BELASSEN.has(d.id)) for (const m of aus) { yield; const ich = wer(m); if (m.figur || m.tiefe < 5.2 || hinten(ich) || !aus.some(o => o !== m && o.tiefe < m.tiefe && wer(o) === ich)) continue; const fehlt = q => !aus.some(o => wer(o) === q), q = personen.filter(q => fehlt(q) && geht(q, m) && dahinter(m, q)).sort((a, b) => Math.abs(groesse(a) - groesse(ich)) - Math.abs(groesse(b) - groesse(ich)))[0] ?? personen.find(q => hinten(q) && fehlt(q) && geht(q, m, true) && dahinter(m, q)); if (q) { wechsel(m, q); continue }
    // Ab der vierten Reihe reicht der Stoff bis zum Boden, da darf auch jemand hin, dessen Foto höher endet
    const n = m.tiefe >= 6.2 && personen.filter(q => fehlt(q) && !einmal(q) && !fremd(q, m.tiefe) && !woanders(q, m.tiefe) && naechst(groesse(q), m.x, hoch) <= m.tiefe + .02 && (!hinten(q) || !satt(q)) && dahinter(m, q)).sort((a, b) => hinten(a) - hinten(b) || Math.abs(groesse(a) - groesse(ich)) - Math.abs(groesse(b) - groesse(ich)))[0]; if (n) { wechsel(m, n); continue }
    const V = aus.map(o => ({ o, q: { p: P[o.pose] }, X: 960 + o.x / o.tiefe * 1333, t: o.tiefe, koerper: groesse(wer(o)) * o.gross + (o.hoeher ?? 0) })); sehbar(V, [], hoch); if (V.find(v => v.o === m).frei <= .35) continue     // Wer ohnehin verdeckt ist, bleibt
    const o = V.filter(v => v.frei <= .2 && v.o !== m && !v.o.figur && v.t >= 5.2 && !hinten(wer(v.o)) && aus.filter(x => wer(x) === wer(v.o)).length === 1 && geht(ich, v.o) && geht(wer(v.o), m) && dahinter(v.o, ich) && dahinter(m, wer(v.o)) && !aus.some(x => x !== m && x !== v.o && wer(x) === ich && Math.hypot(x.x - v.o.x, x.tiefe - v.o.tiefe) < 1.5)).sort((a, b) => Math.abs(a.t - m.tiefe) - Math.abs(b.t - m.tiefe))[0]?.o; if (o) { const du = wer(o); wechsel(o, ich); wechsel(m, du); continue }
    const X = v => v.x / v.tiefe * 1333, voll = aus.filter(o => hinten(wer(o))).length + 1 > aus.filter(o => o.tiefe >= 4.8).length * .3, r = !voll && m.tiefe >= rueckenAb(d.id) && personen.find(q => hinten(q) && !aus.some(o => wer(o) === q && Math.abs(X(o) - X(m)) < 300) && geht(q, m, true) && dahinter(m, q)); if (r) wechsel(m, r); else if (d.id !== 'barn') { m.stoff = m.stoff.map(v => v * .2); m.haut *= .2 } else if (dahinter(m, null)) { oft.set(ich, oft.get(ich) - 1); weg.add(m) } }
  for (const m of weg) aus.splice(aus.indexOf(m), 1)     // Sonst tauscht er mit jemandem, den man nicht sieht. Geht das nicht, steht dort ein Rücken, der weit genug von seinem Zwilling weg ist, sonst ein Umriss. Im Tageslicht von Barn fiele der auf, dort bleibt der Platz leer
  yield; const sieht = aus.filter(m => m.je.blick.length && m.tiefe < 5); for (const m of aus) { m.blickNr = sieht.indexOf(m); m.blickZahl = sieht.length; m.faecher = P[m.pose].person === 'faecher' }
  [...aus].sort((a, b) => a.tiefe - b.tiefe).forEach((m, i) => { m.folge = i * .6180339887 % 1 })     // siehe wohin: So sind die Blicke in jeder Reihe zu jeder Zeit gleichmäßig verteilt
  if (d.id === 'kisskat') for (const m of aus) m.leise = true
  for (const m of aus) if (vorBar(d, m.x, m.tiefe)) { const h = DICHT[d.id].hoechst; m.je.hoch = []; if (groesse(wer(m)) * m.gross > h) m.gross = h / groesse(wer(m)) }
  for (const m of aus) unterDerTafel(P, d, m)
  yield; reihenfolge(aus, P, hoch(0) > .1 || d.id === 'kisskat'); const spalten = Array.from({ length: 240 }, () => [])     // je Spalte des Bildes: wie hoch jemand reicht und ab welcher Fülle er da ist
  for (const m of [...aus].sort((a, b) => a.tiefe - b.tiefe)) { const unten = U.hoehe(m.kante - m.hoeher + HUB, m.tiefe); if (!lang) U.spanne(m.x, m.tiefe, .17, i => { if (pult(i * 8 - 956) + 4 < unten) return; const da = spalten[i].filter(k => k[0] + 4 < unten).map(k => k[1]); if (da.length) m.eintritt = Math.max(m.eintritt, Math.min(...da)) }); const y = U.hoehe((groesse(wer(m)) - .5) * m.gross, m.tiefe); U.spanne(m.x, m.tiefe, .15, i => spalten[i].push([y, m.eintritt])) }
  yield; wellen(aus); reihen(aus, P); if (OHNE_WELLE.has(d.id)) for (const m of aus) m.ruhig = true; return aus
}

/** In diesen Hallen stehen hinten rund 120 Köpfe, es gibt aber nur um die 40 Leute. Dort bleibt der Stoff fast schwarz und nur die Lichtkante zeichnet sie, ein Viertel zeigt den Rücken: Ein Gesicht zweimal zu erkennen geht dann nicht mehr. */
const UMRISSE = new Set(['rombus', 'berghall'])
/** So hell sind Haut und Stoff eines Umrisses, und von wo bis wo jemand dazu wird: Die ersten drei Reihen bleiben hell. */
const IM_DUNKELN = .14, REIHE_VIER = [4.7, 6.2]
const insDunkel = (d, k, t) => { if (!UMRISSE.has(d.id)) return k; const f = misch(1, IM_DUNKELN, weich(klemm((t - REIHE_VIER[0]) / (REIHE_VIER[1] - REIHE_VIER[0])))); return { ...k, stoff: k.stoff.map(v => v * f), haut: k.haut * f } }
/** Hier liegt der Tanzboden so hoch, dass das Pult die Unterkante der Fotos nicht verdeckt. Der Stoff läuft darunter dunkel bis zum Boden weiter, darum darf jeder überall stehen, auch in der Mitte. */
const BODENLANG = new Set(['waterbridge', 'trezor', 'sunrise'])
/** Diese Foto-Leute tanzen vorn auch als gerechnete 3D-Figuren (FIGUREN in filmleute.js, dort steht der Name unter puppe). Darum stehen sie nur einmal im Raum, und nie in der fernen Menge. Zopf, Mütze, Großer und Blaumann stehen ohnehin nur einmal. Im KissKat tanzen vorn keine 3D-Leute. */
export const IN_3D = new Set(['zopf', 'muetze', 'grosser', 'blaumann', 'bogen0a', 'bogen3a', 'bogen14a', 'bogen15b']), in3D = (q, id) => id !== 'kisskat' && IN_3D.has(q)
/** Welches Drittel des Bildes: 0 links, 1 Mitte, 2 rechts. Zwei gleiche Gesichter stehen nie im selben. */
export const drittel = (x, t) => Math.min(2, Math.max(0, Math.floor((960 + x / t * 1333) / 640)))
/** Bis hierher reichen die ersten vier Reihen der Foto-Leute hinter den 3D-Tänzern, in Metern. Darin gibt es jede Person nur einmal, egal wo. Dahinter zeigt ein Viertel den Rücken. */
export const vierte = id => id === 'kisskat' ? 6 : 7     // im KissKat stehen sie enger, dort reicht es bis 6 m
/** Ab hier steht jeder Vierte mit dem Rücken zu uns. In den dunklen Hallen schon ab dort, wo nur noch Umrisse zu sehen sind. */
export const rueckenAb = id => UMRISSE.has(id) ? 5.2 : vierte(id)
/** Bunte füllen auch in dunklen Räumen die ferne Menge, mit fast schwarzem Stoff wie im nahen Feld. Ohne sie stehen dort nur elf Leute, jeder fünfmal. */
const BUNT_IM_DUNKELN = .28
/** Verschiedene Leute, die sich auf den ersten Blick gleichen (schwarzes Haar und Harness, helles Kurzhaar). In der fernen Menge zählen sie als dieselbe Person. */
const AEHNLICH = { zwei_b: 'harness', bogen2c: 'bogen1b' }
const RUECKEN_FERN = .25, imSelben = (a, b, vier) => Math.max(a.tiefe, b.tiefe) < vier || drittel(a.x, a.tiefe) === drittel(b.x, b.tiefe)

/**
 * Die ferne Menge: Köpfe, Schultern und Arme bis zur Rückwand, eine Karte je Person. Reihen mit der Tiefe lockerer, denn im Bild rücken sie zusammen.
 * Der Raum wird von vorn nach hinten voll. eintritt: ab dieser Fülle ist jemand da, nie vor denen, die seine Bildkante oder seine Füße verdecken. braucht: Aus dem nahen Feld müssen alle bis zu diesem eintritt schon da sein. legs: die Bildkante wäre zu sehen, der Stoff läuft bis zum Boden weiter.
 */
export const ferne = (P, d, nahe, o) => amStueck(ferneInSchritten(P, d, nahe, o))
export function* ferneInSchritten(P, d, nahe, { getrennt = GETRENNT, hoechstens = 320 } = {}) {
  const nurUmriss = UMRISSE.has(d.id)
  const F = flaeche(d); if (!Number.isFinite(F.ferne)) return []
  const hoch = t => boden(d, t), U = new Umriss(hoch), dunkel = DUNKLE_RAEUME.includes(d.id), aus = [], decken = Array.from({ length: 240 }, () => [])
  const stelle = (m, g, ab, braucht) => { U.stelle(m, g); const y = U.hoehe((g - .5) * m.gross, m.tiefe); U.spanne(m.x, m.tiefe, .15, i => decken[i].push([y, ab, braucht])) }     // Wer diese Spalte deckt: ab dieser Fülle, und wen er selbst vor sich braucht
  for (const m of nahe) stelle({ x: m.platz.x, tiefe: m.platz.tiefe, gross: m.gross }, P[m.pose].koerper ?? P[m.pose].groesse, 0, m.eintritt)
  const paare = P.map((p, i) => ({ p, i })).filter(({ p }) => p.art === 'tanz' && !NUR_HIER.has(p.person) && gastDarf(p.person, d.id) && !(dunkel && SONNENHUT.has(p.person)) && !(nurUmriss && nahe.some(m => m.platz.tiefe < 3.9 && P[m.pose].person === p.person)) && !((FIGUREN[p.person] || in3D(p.person, d.id)) && (nurUmriss || in3D(p.person, d.id) || nahe.some(m => P[m.pose].person === p.person)))).map(({ p, i }) => ({ p, ruhig: i, hoch: P.findIndex(q => q.person === p.person && q.art === 'hoch') })), alle = paare.length ? paare : P.map((p, i) => ({ p, ruhig: i, hoch: i })).filter(q => !nie(q.p.person, d.id)).slice(0, 1), hinterkoepfe = alle.filter(q => q.p.ruecken), wahl = hinterkoepfe.length < alle.length ? alle.filter(q => !q.p.ruecken) : alle
  /** Wer steht hinten? Wer am wenigsten auffällt. Jeder Gleiche kostet umso mehr, je näher er im Bild ist, einer vorn am meisten, einer im selben Drittel am allermeisten. Vorher wurde gewürfelt, dann stand derselbe Mann vorn und zweimal an der Bar. */
  const orte = new Map(), wie = q => d.id !== 'kisskat' && AEHNLICH[q] || q, merke = (person, x, t, frei = 1) => { const l = orte.get(wie(person)) ?? []; l.push([960 + x / t * 1333, t, drittel(x, t), frei]); orte.set(wie(person), l) }; /** So viel vom Gesicht ist zwischen den Köpfen und Schultern davor zu sehen, 0 bis 1. Zeichnet den Kopf danach selbst ein, also von vorn nach hinten aufrufen. */
  const zu = Float32Array.from({ length: 240 }, (_, i) => pult(i * 8 - 956)), gesichtFrei = (x, t, g) => { const oben = U.hoehe(g, t), kinnY = U.hoehe(g - .24, t); let summe = 0, spalten = 0; U.spanne(x, t, .09, i => { spalten++; summe += klemm((zu[i] - oben) / (kinnY - oben)); zu[i] = Math.min(zu[i], oben) }); U.spanne(x, t, .22, i => { zu[i] = Math.min(zu[i], U.hoehe(g - .27, t)) }); return summe / Math.max(1, spalten) }
  yield; const vorne = []; for (const m of [...nahe].sort((a, b) => a.platz.tiefe - b.platz.tiefe)) { const p = P[m.pose], frei = gesichtFrei(m.platz.x, m.platz.tiefe, (p.koerper ?? p.groesse) * m.gross + (m.hoeher ?? 0)); merke(p.person, m.platz.x, m.platz.tiefe, frei); vorne.push({ q: { p }, X: 960 + m.platz.x / m.platz.tiefe * 1333, t: m.platz.tiefe, koerper: (p.koerper ?? p.groesse) * m.gross + (m.hoeher ?? 0) }) }
  const NEBEN = 150, waehle = (R, x, t, laune, sieht = 1) => {     // sieht: so viel vom Gesicht ist frei. Wer verdeckt ist, soll nur nicht direkt neben sich selbst stehen, sonst schauen zwei gleiche Hüte nebeneinander heraus
    const X = 960 + x / t * 1333, D = drittel(x, t); let bester = R[0], preis = Infinity; for (let k = 0; k < R.length; k++) { let w = zufall(laune + k * 1.9) * .25; for (const [a, b, c, frei] of orte.get(wie(R[k].p.person)) ?? []) w += frei <= .15 || sieht <= .15 ? (Math.abs(a - X) < NEBEN ? (sieht > .15 ? 1.5 : 6) : 0) : frei * ((b < 6 ? 2.2 : 1) * (.35 + 1 / (.12 + Math.abs(a - X) / 500)) * Math.min(1, 7 / b) + (c === D ? 30 : Math.max(b, t) < vierte(d.id) ? 12 : 0) + (Math.abs(a - X) < 220 ? 15 : 0)); if (w < preis) { preis = w; bester = R[k] } } return bester }
  const wen = []; let nr = 0; for (let t = F.ferne + .2; t < F.tief && aus.length < hoechstens; t += .42 * (t / 7) ** 1.35) {
    const [l, r] = F.spanne(t), n = Math.max(1, Math.round((r - l) / .55))
    for (let i = 0; i < n && aus.length < hoechstens; i++) {
      if (++nr % 8 === 0) yield; const z = k => zufall(nr * 3.17 + k), mitte = l + (i + .5 + (z(1) - .5) * .8) / n * (r - l), tiefe = t + (z(2) - .5) * .35 * t / 7.5, R = hinterkoepfe.length && z(11) < RUECKEN_FERN ? hinterkoepfe : wahl, koerper = misch(1.58, 1.92, z(4)), fuss = U.hoehe(.04, tiefe)
      const x = [0, .14, -.14, .28, -.28, .42, -.42].map(v => mitte + v).find(x => x > l && x < r && F.frei(x, tiefe) && U.kante(x, tiefe, .17) + 1 <= fuss); if (x === undefined) continue
      const kopf = gesichtFrei(x, tiefe, koerper), q = waehle(R, x, tiefe, nr * 3.17 + 3, kopf), gross = koerper / (q.p.koerper ?? q.p.groesse), y = U.hoehe((q.p.kante ?? .6) * gross + .06, tiefe)     // kopf: so viel vom Gesicht ist frei. Verdeckte zählen nicht mit, sonst sind die Leute zu früh verbraucht
      const hell = misch(.5, 1.1, z(6)) * (nurUmriss ? IM_DUNKELN : dunkel && bunt(q.p.person) ? BUNT_IM_DUNKELN : 1), warm = (z(7) - .5) * .5; const da = klemm(.42 + .55 * ((tiefe - F.ferne) / (F.tief - F.ferne)) ** .7 + (z(10) - .5) * .06, .4, .96); let ab = da, braucht = 0; const legs = U.kante(x, tiefe, .2) + 1 > y
      U.spanne(x, tiefe, .17, i => { if (pult(i * 8 - 956) + 1 <= fuss) return; let wer = null; for (const k of decken[i]) if (k[0] + 1 <= (legs ? fuss : y) && (!wer || k[2] < wer[2] || k[2] === wer[2] && k[1] < wer[1])) wer = k; ab = Math.max(ab, wer ? wer[1] : 1); if (wer) braucht = Math.max(braucht, wer[2]) }); ab = Math.min(ab, .97)
      merke(q.p.person, x, tiefe, kopf); wen.push({ q, koerper, X: 960 + x / tiefe * 1333, t: tiefe }); aus.push({ eintritt: ab, braucht, legs: true, x, tiefe, floor: hoch(tiefe), depth: tiefe, hip: .53 * koerper, scale: gross, calm: q.ruhig, raised: q.hoch < 0 ? q.ruhig : q.hoch, mirror: z(8) < .5 ? -1 : 1, seed: z(9), tint: [hell * (1 + warm), hell, hell * (1 - warm)], skin: nurUmriss ? IM_DUNKELN : 1 }); stelle({ x, tiefe, gross: 1 }, koerper, ab, braucht)
    }
  }
  yield; if (d.id === 'kisskat') getrennt && entzwillinge(aus, wen, vorne, hoch); else if (!nurUmriss && !BELASSEN.has(d.id)) einmalig(aus, wen, vorne, hoch, wahl, hinterkoepfe, wie)
  if (DICHT[d.id]) for (const m of aus) if (vorBar(d, m.x, m.tiefe)) { const g = P[m.calm].koerper ?? P[m.calm].groesse; m.raised = m.calm; m.scale = Math.min(m.scale, DICHT[d.id].hoechst / g) }
  return aus.sort((a, b) => a.tiefe - b.tiefe)     // gezeichnet wird von vorn nach hinten, Verdecktes kostet dann fast nichts
}

/**
 * Zwei gleiche Gesichter im Mittelfeld, 300 Bildpunkte auseinander, fallen auf (Bau vom 26.12.2026, 06:17). Beim Verteilen von vorn nach hinten merkt man das zu spät, darum tauschen danach je zwei aus der fernen Menge den Platz, solange es dadurch weniger auffällt. Es kommt niemand dazu, und wer nah steht, bleibt.
 * SICHT: ab so viel freiem Kopf erkennt man das Gesicht.
 */
const SICHT = .35
/** Tauscht im KissKat die Plätze gleicher Gesichter in der fernen Menge. Der Tausch ist deaktiviert. */
export const GETRENNT = false
/** Trägt bei jedem ein, wie viel von seinem Kopf zu sehen ist (frei), von vorn nach hinten auf eine Fläche mit einem Viertel der Bildpunkte gemalt. Unter Bildpunkt 752 steht das Pult. */
function sehbar(nahe, wen, hoch) {
  const W = 480, H = 188, voll = new Uint8Array(W * H), male = (x0, x1, y0, y1) => { let n = 0, frei = 0; x0 = Math.max(0, Math.round(x0)); x1 = Math.min(W, Math.round(x1)); y1 = Math.min(H, Math.round(y1)); for (let y = Math.max(0, Math.round(y0)); y < y1; y++) for (let i = y * W + x0; i < y * W + x1; i++) { n++; frei += 1 - voll[i]; voll[i] = 1 } return [n, frei] }
  for (const m of [...nahe, ...wen].sort((a, b) => a.t - b.t)) { const s = 1333 / m.t / 4, X = m.X / 4, Y = (600 + 1333 * (2.05 - hoch(m.t) - m.koerper) / m.t) / 4, ganz = Math.max(1, Math.round(.18 * s) * Math.round(.24 * s)); m.frei = male(X - .09 * s, X + .09 * s, Y, Y + .24 * s)[1] / ganz; male(X - .22 * s, X + .22 * s, Y + .27 * s, H) }
}
/** So weit hinten erkennt man ein Gesicht noch (der Kopf ist dort 23 Bildpunkte hoch), und ab so viel freiem Kopf. */
export const ERKENNBAR = 14, FREI = .25
/** Der Elise Yard ist mit seiner Menge abgenommen. Dort gilt die Regel nur bis zur dritten Reihe, und da steht ohnehin jeder einmal. */
export const BELASSEN = new Set(['elise-yard'])
/** Vorn kam im Dunkeln jemand Neues: Wer in der fernen Menge dasselbe erkennbare Gesicht hat, wird dort zum Umriss, solange er vorn steht. Gibt je Person der Menge zurück, wie hell sie sein soll (1 oder IM_DUNKELN), oder null, wenn sich dort nichts ändern kann. */
export const fernDoppelt = (weite, nah, P) => { if (!weite.some(m => m.gesicht)) return null; const da = new Set(nah.filter(m => m.platz.tiefe < 6.2).map(m => AEHNLICH[P[m.pose].person] ?? P[m.pose].person)); return weite.map(m => m.gesicht && da.has(m.gesicht) ? IM_DUNKELN : 1) }
/**
 * Jedes Gesicht, das man erkennen kann, gibt es in einem Raum nur einmal. Von vorn nach hinten: Wer schon da ist, wird jemand, den man noch nicht sieht. Ist niemand mehr übrig, steht dort jemand mit dem Rücken zu uns, und wo dieser Rücken schon nah daneben steht, nur ein dunkler Umriss.
 * Das KissKat ist ausgenommen: Dort gibt es keine Rücken, und so soll es bleiben.
 */
function einmalig(aus, wen, nahe, hoch, wahl, hinterkoepfe, wie) {
  sehbar(nahe, wen, hoch); const da = new Set(nahe.filter(m => !m.q.p.ruecken && (m.t < 6.2 || m.frei > FREI)).map(m => wie(m.q.p.person))), hinten = nahe.filter(m => m.q.p.ruecken), setze = (m, i, q) => { m.q = q; Object.assign(aus[i], { scale: m.koerper / (q.p.koerper ?? q.p.groesse), calm: q.ruhig, raised: q.hoch < 0 ? q.ruhig : q.hoch }) }, mass = q => q.p.koerper ?? q.p.groesse
  for (const [i, m] of [...wen.entries()].sort((a, b) => a[1].t - b[1].t)) {
    if (m.frei <= FREI) continue; if (m.t > ERKENNBAR) { if (!m.q.p.ruecken && da.has(wie(m.q.p.person))) { aus[i].tint = aus[i].tint.map(v => v * .4); aus[i].skin = .4 } continue }     // ganz hinten nur dunkler, sonst leuchteten sie hinter den Umrissen
    const nebenan = m.q.p.ruecken && hinten.some(o => o.q.p.person === m.q.p.person && Math.abs(o.X - m.X) < 260); if (m.q.p.ruecken && !nebenan) { hinten.push(m); continue }
    const ich = wie(m.q.p.person); if (!nebenan && !da.has(ich)) { da.add(ich); aus[i].gesicht = ich; continue }
    const neu = wahl.filter(q => !da.has(wie(q.p.person))).sort((a, b) => Math.abs(mass(a) - m.koerper) - Math.abs(mass(b) - m.koerper))[0]; if (neu) { setze(m, i, neu); da.add(aus[i].gesicht = wie(neu.p.person)); continue }
    const weg = q => Math.min(1e4, ...hinten.filter(o => o.q.p.person === q.p.person).map(o => Math.abs(o.X - m.X))), r = hinterkoepfe.map(q => [weg(q), q]).sort((a, b) => b[0] - a[0])[0]
    if (r && r[0] > 260 && !hinten.some(o => Math.abs(o.X - m.X) < 80 && Math.abs(o.t - m.t) < 1.2)) { setze(m, i, r[1]); hinten.push(m) } else { aus[i].tint = [IM_DUNKELN, IM_DUNKELN, IM_DUNKELN]; aus[i].skin = IM_DUNKELN }
  }
}
function entzwillinge(aus, wen, nahe, hoch) {
  sehbar(nahe, wen, hoch); const alle = [...nahe, ...wen], preis = (a, b) => { const w = Math.abs(a.X - b.X), vorn = Math.min(a.t, b.t), hinten = Math.max(a.t, b.t), D = m => Math.min(2, Math.max(0, Math.floor(m.X / 640))); let c = w < 140 && hinten < 9.6 ? 4 : 0; if (a.frei > SICHT && b.frei > SICHT) c += 100 / (100 + w) + (D(a) === D(b) ? (vorn < 7 || w < 110 ? 90 : 25) : 0) + (hinten < 7.8 && w < 520 ? 60 * (1.5 - w / 520) : 0); return c }
  const kosten = (m, person, ohne) => { let c = 0; for (const o of alle) if (o !== m && o !== ohne && o.q.p.person === person) c += preis(m, o); return c }
  for (let runde = 0; runde < 8; runde++) { let getan = 0
    for (const a of [...wen].sort((x, y) => kosten(y, y.q.p.person) - kosten(x, x.q.p.person))) { const A = a.q.p.person, von = kosten(a, A); if (von < 5) continue; let best = 1, mit = null; for (const b of wen) { const B = b.q.p.person; if (B === A || b.q.p.ruecken || a.q.p.ruecken) continue; const gewinn = von + kosten(b, B) - kosten(a, B, b) - kosten(b, A, a); if (gewinn > best) { best = gewinn; mit = b } } if (mit) { [a.q, mit.q] = [mit.q, a.q]; getan++ } }
    if (!getan) break }
  wen.forEach((m, i) => Object.assign(aus[i], { scale: m.koerper / (m.q.p.koerper ?? m.q.p.groesse), calm: m.q.ruhig, raised: m.q.hoch < 0 ? m.q.ruhig : m.q.hoch }))
}

/**
 * Ab welcher Fülle jemand da ist. Erst das mittlere Feld, Seiten zuerst, dann wer Leute vor sich braucht, zuletzt die vorderen Reihen von innen nach außen. So schwebt bei keiner Fülle eine Bildkante frei.
 * vornZuerst: Auf erhöhtem Boden brauchen die Hinteren die Vorderen als Deckung. Dann füllt sich der Raum Reihe für Reihe nach hinten. Im KissKat ebenso: Die eigenen Gäste stehen vom ersten Moment an vorn.
 * Niemand geht dabei sichtbar. Kommen, gehen und wechseln darf man nur, wo es keiner sieht, siehe menschen.js.
 */
function reihenfolge(aus, P, vornZuerst = false) {
  const rang = m => (vornZuerst ? m.tiefe * 60 + Math.abs(m.x) * 6 : m.tiefe < 3.4 ? 300 - m.tiefe * 40 + Math.abs(m.x) * 6 : m.gedeckt ? 60 + m.tiefe * 4 : -Math.abs(m.x) * 9 - m.tiefe * 1.5 + (P[m.pose].ruecken ? 14 : 0)) + zufall(m.samen * 9.1) * 2 + (m.mal ? 20 : 0)
  const steil = Math.log(.249) / Math.log(8.01 / Math.max(aus.length, 17))     // bei .25 sind acht Leute da, egal wie viele es am Ende werden
  aus.map(m => [rang(m), m]).sort((a, b) => a[0] - b[0]).forEach(([, m], i) => { m.eintritt = ((i + 1) / aus.length) ** steil; m.platz = { x: m.x, tiefe: m.tiefe } })
}
/** Wer neu hereinkommt, auf einen Platz mit Abstand t. saat: jedes Mal eine andere, dann hat die Person auch einen anderen Tanz. */
export function neuling(P, d, person, saat, platz) { const R = regeln(P, d), k = koerper(P, person, saat, 0, R.dunkelbunt(person, Math.max(platz.tiefe, 4.2)) || schwarz(person, d.id)); const auf = hoeher(P, k.je, k.gross, platz.x, platz.tiefe, boden(d, platz.tiefe)); return { ...insDunkel(d, k, platz.tiefe), hoeher: auf, kante: k.kante + auf, dreh: -Math.atan2(platz.x, platz.tiefe) * .55 + (zufall(saat * 7.31 + 9) - .5) * .3, spiegel: gedreht(P, k.je, platz.x, zufall(saat * 7.31 + 7) < .5 ? -1 : 1) } }
/**
 * Vorn bleiben nicht die ganze Nacht dieselben. In der Stille vor dem Drop, wenn der Raum fast schwarz ist, steht auf einem Platz jemand anderes, und das Licht der Eins zeigt ein neues Gesicht.
 * Gibt [a, c, m] zurück: a ist der Mensch am Platz, c der Name der neuen Person. Sind alle passenden Gesichter schon im nahen Feld, tauscht a mit m aus der zweiten Reihe den Platz, sonst ist m null. Oder null, wenn niemand passt oder alle erst kurz da sind.
 * Figuren der Geschichten bleiben stehen. gesehen: Map Person zu dem Zeitpunkt, an dem sie zuletzt gegangen ist. zeit, a.vornSeit und beginn (ab wann der Raum voll war) in Sekunden.
 */
export const LANG = 300
export function dunkeltausch(leute, P, d, gesehen, zeit, beginn = 0) {
  const hoch = t => boden(d, t), U = new Umriss(hoch), R = regeln(P, d), wer = m => P[m.pose].person, nahe = new Set(leute.filter(m => m.platz.tiefe < 6.2).map(wer)), kante = q => Math.max(...P.map(p => p.person === q ? p.kante ?? .86 : 0))
  for (const a of leute.filter(m => !m.figur && !m.paar && m.auf && m.platz.tiefe < 4.2 && zeit - (m.vornSeit ?? beginn) > LANG).sort((p, q) => (p.vornSeit ?? beginn) - (q.vornSeit ?? beginn))) {
    const t = a.platz.tiefe, rang = q => (gesehen.has(q) ? 1e4 + gesehen.get(q) : 0) + zufall(a.samen * 3.1 + R.personen.indexOf(q) * 1.7)
    const alt = (q, o) => !OHNE_WELLE.has(d.id) && aelter(q) && o.platz.tiefe <= VORN && (vornMitte(o.platz.x, o.platz.tiefe) || !altenplatz(leute.filter(x => x !== o), P, d)), passt = (q, o) => !q.startsWith('ruecken') && !alt(q, o) && !R.fremd(q, o.platz.tiefe) && !R.woanders(q, Math.max(o.platz.tiefe, 3.95)) && naechst(R.groesse(q), o.platz.x, hoch) <= o.platz.tiefe + .02 && (kante(q) <= o.kante + .02 || U.kante(o.platz.x, o.platz.tiefe, .3, true) + 4 < U.hoehe(kante(q) + HUB, o.platz.tiefe))
    const c = R.personen.filter(q => !nahe.has(q) && passt(q, a)).sort((p, q) => rang(p) - rang(q))[0]; if (c) return [a, c, null]
    const m = leute.filter(m => !m.figur && !m.paar && m.auf && m.platz.tiefe >= 4.2 && wer(m) !== wer(a) && !leute.some(o => o !== m && o !== a && o.platz.tiefe < 6.2 && wer(o) === wer(m)) && passt(wer(m), a) && passt(wer(a), m)).sort((p, q) => (p.warVorn ?? 0) - (q.warVorn ?? 0) || p.samen - q.samen)[0]; if (m) return [a, wer(m), m]
  }
  return null
}
/** Wie lange ein getipptes Wort nachwirkt, in Schlägen. */
const DAUER = { laecheln: 12, haende: 8, klatschen: 8, faecher: 12, blick: 8, augen_zu: 16, huepfen: 8, nicken: 8, stampfen: 4 }
/** Seit wie vielen Schlägen ein Wort wirkt, oder -1. */
export const wirkt = (W, name, schlag) => { const w = W?.wirkung?.get?.(name), t = w ? schlag - w.schlag : -1; return t >= 0 && t < DAUER[name] ? t : -1 }
/**
 * Ein Wort kann einer bestimmten Person gelten (wirkung.get(name).wer, Name wie in posen[].person): Dann antwortet nur sie, sofort und deutlich, und ein bis zwei direkt neben ihr sehen kurz zu ihr hin. Alle anderen tanzen weiter.
 * Gibt eine Map Wort zu { schlag, wer, m, neben } oder null, wenn kein Wort jemandem gilt. m ist null, wenn die Person gerade nicht als Foto da ist, dann antwortet niemand. vorher: die Map vom letzten Bild, so bleibt die Wahl dieselbe, solange das Wort wirkt.
 */
export function gemeint(leute, P, wirkung, vorher = null) {
  let aus = null; if (!wirkung?.size) return null
  for (const [name, w] of wirkung) {
    if (!w?.wer) continue; let q = vorher?.get(name)
    if (!q || q.schlag !== w.schlag || q.wer !== w.wer) {
      const da = leute.filter(m => !m.film && m.auf !== 0), m = da.filter(m => P[m.pose]?.person === w.wer).sort((a, b) => a.tiefe - b.tiefe)[0] ?? null, weg = o => Math.hypot(o.x - m.x, (o.tiefe - m.tiefe) * .8)
      q = { schlag: w.schlag, wer: w.wer, m, neben: m ? da.filter(o => o !== m && !P[o.pose]?.ruecken && Math.abs(o.x - m.x) > .15 && weg(o) < 1.15).sort((a, b) => weg(a) - weg(b)).slice(0, 2) : [] }
    }
    (aus ??= new Map()).set(name, q)
  }
  return aus
}
/** Seit wie vielen Schlägen dieses Wort bei diesem Menschen wirkt, oder -1. Gilt es jemandem, wirkt es nur bei ihm und ohne Weg durch die Menge. */
export const gilt = (W, name, schlag, m) => { const g = W?.gemeint?.get(name); return g ? (g.m === m ? wirkt(W, name, schlag) : -1) : wirkt(W, name, schlag - weite(m)) }
/** Seit wie vielen Schlägen dieser Mensch selbst gelobt oder angeschaut ist, oder -1. */
export const angesprochen = (W, schlag, m) => { if (!W?.gemeint) return -1; for (const n of ['laecheln', 'blick']) if (W.gemeint.get(n)?.m === m) { const t = wirkt(W, n, schlag); if (t >= 0) return t } return -1 }
/** Wer neben ihr steht, dreht den Kopf zu ihr: -1 links, 1 rechts, dazwischen das Kommen und Gehen. Ein Schlag Verzögerung, vier Schläge lang. */
const siehtHin = (W, schlag, m) => { if (!W?.gemeint) return 0; for (const [n, g] of W.gemeint) if (g.neben.includes(m)) { const t = wirkt(W, n, schlag) - 1 - .7 * g.neben.indexOf(m); if (t > 0 && t < 4) return Math.sign(g.m.x - m.x) * weich(klemm(Math.min(t, 4 - t))) } return 0 }
/** Ein Wort läuft vom Pult aus durch die Menge: vorn antworten sie sofort, hinten und außen bis zu drei Schläge später. */
export const weite = m => Math.min(3, Math.max(0, (m.tiefe - 2.6) * .5) + Math.abs(m.x) * .15)
/** Wer ruft: jemand aus den vorderen Reihen, der die Arme heben und lachen kann. Jedes Mal ein anderer. arm: Prüfung, ob jemand den Arm ohne sichtbaren Sprung hochbekommt, nur wenn der Ruf ab diesem Schlag einen Arm bekommt (armHoch). */
export const RUF = 32
export function rufer(leute, saat, nicht = null, arm = null) { let k = leute.filter(m => m !== nicht && m.tiefe < 5 && m.auf !== 0 && (m.je.hoch.length || m.lampe) && (m.je.strahl?.length || m.je.blick.length)).sort((a, b) => a.samen - b.samen); if (arm && k.some(arm)) k = k.filter(arm); return k.length ? k[Math.floor(zufall(saat * .37) * k.length)] : null }
/** Bei jedem vierten Ruf geht kurz ein Arm hoch. */
export const armHoch = seit => zufall(seit * .73) < .25
/**
 * Ruf und Antwort: Nach einer fehlerfreien Zeile sieht einer zum Pult und freut sich, bei jeder vierten hebt er vorher kurz den Arm. Zwei Schläge nach ihm schauen einzelne um ihn herum mit, die nächsten zuerst. Ihre Arme bleiben unten.
 * ruf: { wer, seit, allein }. Mit allein tut es einer von sich aus, und niemand antwortet.
 */
export function ruft(m, schlag, { wer, seit, allein }) {
  const t = schlag - seit, J = m.je, froh = J.strahl?.[0] ?? J.blick?.[0] ?? null; if (t < 0) return null
  if (m === wer) return t < 4 && J.hoch.length && armHoch(seit) ? J.hoch[Math.floor(seit / RUF) % J.hoch.length] : t < 10 ? froh : null
  if (allein) return null
  const weit = Math.hypot(m.x - wer.x, m.tiefe - wer.tiefe), ab = 2 + weit * 1.6; if (weit > 1.8 || t < ab || t >= ab + 8 || zufall(m.samen * 9.7 + seit * 1.3) > (m.leise ? .17 : .24)) return null
  return froh
}
/**
 * Einzelne antworten auf das, was getippt wird. W.wirkung: Map Wort zu { schlag }, W.sauber: Schlag der letzten fehlerfreien Zeile, W.raum: Name des Raums. W.zuruf: Map Mensch zu { ab, bis, arm }, wer gerade ruft (siehe zuruf in menschen.js).
 * Gibt die Pose zurück oder null. Die Frau mit der Sonnenbrille lächelt nur einmal in der Nacht, im letzten Raum.
 */
export function reagiere(m, schlag, W) {
  const J = m.je, an = n => gilt(W, n, schlag, m) >= 0, teil = n => zufall(m.samen * 4.1 + (W.wirkung?.get(n)?.schlag ?? 0) * .3)
  const z = W.zuruf?.get(m); if (z && schlag >= z.ab && schlag < z.bis) return z.arm && J.hoch.length ? J.hoch[0] : gesichter(J)[0] ?? J.strahl?.[0] ?? J.blick?.[0] ?? null
  if (an('laecheln')) { if (W.raum === 'barn' && J.froh?.length) return J.froh[0]; if (m.paar && J.paar?.length) return J.paar.at(-1) }
  if (an('faecher') && m.faecher && J.hoch.length) return J.hoch[0]
  if (an('haende') && J.hoch.length && teil('haende') < .4) return J.hoch[0]
  if (an('augen_zu') && J.ruhig?.length) return J.ruhig[0]
  if (an('blick') && J.blick?.length && teil('blick') < .5) return J.blick[0]
  const r = (W.ruf && ruft(m, schlag, W.ruf)) ?? (W.solo && ruft(m, schlag, W.solo)); if (r != null) return r
  // Saubere Zeile: eine Person sieht kurz zum Pult herüber, jedes Mal eine andere
  const t = schlag - (W.sauber ?? -1e9); if (t >= .5 && t < 9 && m.blickNr >= 0 && Math.floor(zufall(W.sauber * .37) * m.blickZahl) === m.blickNr) return J.blick[0]
  return null
}

/** So viele Schläge versetzt reagiert jemand auf einen neuen Moment, einer nach dem anderen. In den Drop geht der Körper aller zugleich, die Haltungen ändern sich dabei fast nie, siehe hebt. */
export const verzug = (m, moment) => zufall(m.samen * 2.7) * (moment === 'drop' ? .13 : moment === 'halt' ? 0 : moment === 'aufbau' || moment === 'treibend' ? 3 : 7)
/** Alle bleiben auf der Seite, auf der sie stehen: Ein gespiegelter Mensch sieht für einen Augenblick aus wie ein anderer. */
export const seite = m => m.spiegel
/** Haltungen, deren Gesicht sich verändern kann. Wer an den Fingern herunterzählt, tut das nur vor dem Drop. */
const gesichter = J => J.mit ??= (J.miene ?? []).filter(e => !J.zaehlt?.includes(e))
/** Wie lange jemand bei einer Haltung bleibt: 32 bis 64 Schläge, jeder anders. In der ganzen Menge wechselt so höchstens etwa einer je Schlag. */
const weile = m => 32 + 4 * Math.floor(zufall(m.samen * 2.1) * 9)
/** Höchstens so viele stehen mit dem Rücken zum Pult. */
const RUECKEN = .1
/** So viele Schläge schaut jemand in eine Richtung. Bis wohin im Kreis der Blick zum Pult geht und bis wohin er bei sich ist, der Rest ist zur Seite. Im KissKat zeigen sich die Leute, da schauen mehr herüber. */
export const BLICK = 44, BLICKE = { sonst: [1 / 3, 2 / 3], kisskat: [.42, .72] }
/**
 * Wohin jemand gerade schaut: 'pult', 'zu' (Augen zu oder gesenkt, bei sich) oder 'seite' (zu den Leuten daneben). Wer kein Foto dafür hat, nimmt das nächstliegende.
 * Echte Leute tanzen für sich, nur ein Drittel schaut zum Pult. Alle laufen denselben Kreis, jeder mit eigenem Anfang (m.folge): Darum stimmt die Verteilung in jedem Augenblick und nicht nur im Mittel.
 */
export function wohin(m, schlag, raum) {
  const B = m.je.schaut ??= { pult: m.je.blick, zu: m.je.tanz, seite: [] }, f = (m.folge ?? zufall(m.samen * 3.9)) + schlag / (3 * BLICK), [a, b] = BLICKE[raum] ?? BLICKE.sonst, u = f - Math.floor(f), w = u < a ? 'pult' : u < b ? 'zu' : 'seite'
  return B[w].length ? w : (w === 'zu' ? ['seite', 'pult'] : ['zu', w === 'seite' ? 'pult' : 'seite']).find(v => B[v].length) ?? 'zu'
}
/**
 * Der eigene Tanz: Arme unten, eine Haltung nach der anderen, je nachdem, wohin jemand schaut. Er läuft durch alle Momente weiter, darum reißt kein Wechsel des Moments die Leute herum.
 */
export function eigenerTanz(m, schlag, raum) {
  const J = m.je, w = wohin(m, schlag, raum), L = J.schaut[w], k = Math.floor(((m.folge ?? 0) + schlag / (3 * BLICK)) * 3); return L[(k % L.length + L.length) % L.length] ?? J.tanz[0]
}
/**
 * Die Welle der Arme: Prozent der Leute, deren Hand über dem Kopf ist, je Schlag nach der Eins. Gemeinsame Zeiten mit den 3D-Leuten in plan/einbau/arme_welle.md, dort zuerst ändern.
 * Die ersten kommen im letzten Schlag vor der Eins, auf der Eins ist es am großen Drop rund ein Drittel, der Rest folgt von vorn nach hinten. Sonst ist die Welle klein.
 */
const WELLE = {
  gross: [[[-1.2, 0], [-1, 3], [-.5, 15], [0, 42], [1, 62], [2, 75], [3, 80]], [[-.7, 0], [-.5, 5], [0, 32], [1, 55], [2, 70], [3, 78], [4, 80]], [[-.4, 0], [0, 20], [1, 42], [2, 62], [3, 74], [4, 80]]],
  klein: [[[-.8, 0], [-.5, 3], [0, 10], [1, 16], [2, 21], [3, 24], [4, 25]], [[-.4, 0], [0, 5], [1, 11], [2, 17], [3, 21], [4, 24]], [[-.4, 0], [0, 5], [1, 11], [2, 17], [3, 21], [4, 24]]]
}, SINKT = [[6, 100], [8, 88], [16, 42], [24, 14], [32, 4], [36, 0]]     // SINKT: Prozent derer, die bis dahin noch nicht wieder unten sind
/** So viele Schläge vergehen vom Entschluss, bis die Hand über dem Kopf ist, und bis sie wieder darunter ist. Bei Leuten, deren Fotos weit auseinanderliegen, ist die Hand schon mit dem Fotowechsel oben (m.anhub). */
export const HEBT = 1.25, SENKT = 1
/** Räume, in denen auch im kleinen Drop vorn die große Welle läuft. */
const OFFEN = new Set(['elise-indoor'])
/** Charakter der Räume: In der Sunrise und im Globe geht auch ein kleiner Drop auf, dort läuft ein Teil der großen Welle, bis neun Meter. In Berghall und Trezor heben weniger die Arme als sonst. */
const LAUNE = { sunrise: .65, globe: .5 }, KNAPP = { berghall: .75, trezor: .85 }
/** Hier bleibt der Drop, wie er vor der Welle war: Auf der Eins hebt noch keiner die Arme, danach Einzelne. */
export const OHNE_WELLE = new Set(['kisskat', 'housegarden', 'elise-yard'])
/** House Garden und Elise Yard behalten ihre bisherige Besetzung. Elise Yard übernimmt die Besetzung von K-Street. */
if (OHNE_WELLE.has('housegarden')) BESETZUNG.housegarden = { figuren: { hut: [0.44, 3.45], finger: [-1.1, 3.08], brille: [-1.83, 3.9], bogen6b: [1.75, 2.82, 1], bogen4d: [-1.14, 3.89, 1], bogen3b: [1.94, 3.26, 1], bogen3d: [-1.47, 4.33, 1], bogen6d: [0.39, 3.91, 1], bogen4c: [-0.35, 3.42, 1], grosser: [1.6, 4.5], muetze: [-1, 4.4], zopf: [-0.45, 4.5] }, vorn: [] }
if (OHNE_WELLE.has('elise-yard')) BESETZUNG['elise-yard'] = { figuren: { brille: [.5, 3.3], grosser: [-1.8, 4.3], muetze: [-1.0, 3.0], zopf: [-.5, 3.6], faecher: [1.75, 3.7], finger: [.3, 4.5], bogen4b: [.66, 3.95] }, vorn: ['bogen3a', 'bogen3c', 'bogen4a', 'bogen4b', 'bogen5a', 'bogen6a'] }
export const knapp = raum => KNAPP[raum] ?? 1
const bruch = x => x - Math.floor(x), zwischen = (L, x, a = 0, b = 1) => { let i = 1; while (i < L.length - 1 && (L[i][a] - x) * (L[1][a] - L[0][a]) < 0) i++; const [p, q] = [L[i - 1], L[i]], u = klemm((x - p[a]) / (q[a] - p[a])); return p[b] + (q[b] - p[b]) * u }
/**
 * Wer im Drop die Arme hebt und wann: [ab, bis] in Schlägen nach der Eins, oder null. ab liegt um HEBT vor dem Augenblick, in dem die Hand oben ist, bei den ersten also schon in der Stille.
 * halb: der erste von zwei Drops einer Platte und ein Drop, der in der Platte selbst steckt. Nach der Eins kommt dann nur noch jeder Dritte dazu. Ob ein Drop der erste von zweien ist, steht erst auf der Eins fest, darum gilt für die Frühen dasselbe wie sonst.
 * m.reihe (aus reihen) verteilt die Zeiten gleichmäßig über jede Tiefe und trennt Nachbarn. Bei jedem Drop ist es eine andere Reihenfolge.
 */
export function hebt(m, seit, gipfel = false, raum = null, halb = false) {
  if (OHNE_WELLE.has(raum)) {
    const u = bruch(m.samen * .7548776662 + zufall(Math.floor(seit) * .7)), v = bruch(m.samen * .569840291 + zufall(Math.floor(seit) * 1.3)); if (gipfel) return u < (m.beide ? .55 : .8) ? [-1, 12 + 14 * v] : null
    if (u > (m.beide ? .13 : .27)) return null; const ab = 1 + 18 * Math.sqrt(v), lang = 6 + 5 * zufall(m.samen * 8.9 + Math.floor(seit)); return [ab, Math.min(31, ab + lang)]
  }
  if (m.reihe === -1) return null; const e = Math.floor(seit), nr = m.reihe ?? m.samen, t = m.platz?.tiefe ?? m.tiefe ?? 5, zone = t < 5.2 ? 0 : t < 9 ? 1 : 2, voll = !gipfel && zone === 0 && OFFEN.has(raum), laune = !gipfel && zone < 2 && LAUNE[raum] || 0, W = WELLE[gipfel || voll || laune ? 'gross' : 'klein'][zone]
  const u = 100 * bruch(nr * .6180339887 + zufall(e * .7)) * (gipfel || voll ? .35 + .65 * (m.reihenteil ?? 1) : m.reihenteil ?? 1) / (laune || knapp(raum)), v = bruch(nr * .7548776662 + zufall(e * 1.3)); if (u >= W.at(-1)[1]) return null
  const oben = zwischen(W, u, 1, 0); if (halb && !gipfel && oben > 0 && bruch(nr * .3247179572 + zufall(e * 1.9)) > .35) return null; let unten = Math.max(oben + 5, zwischen(SINKT, 100 * v, 1, 0)); if (voll) unten = Math.max(unten, 14 + 12 * v); if (Math.abs(unten - 4 * Math.round(unten / 4)) < .25) unten += .5     // kein Arm sinkt genau auf einer Takteins
  return [oben - (m.anhub ?? HEBT), unten - SENKT]
}
/** Eine Faust und zwei klatschende Hände erkennt man an der Geste, sonst zählt die Höhe jeder Hand gegen ihre eigene Schulter. */
function umriss(p) {
  if (p.geste === 'faust') return 'faust'
  if (p.geste === 'klatschen' || p.geste === 'applaus') return 'klatschen'
  if (p.art === 'strahl') return 'lachen'
  const G = p.gelenke; return (G.hand_l[1] > G.schulter_l[1]) + (G.hand_r[1] > G.schulter_r[1])
}
/** Pro Platz die Nachbarn im Bild. Beim Tausch im Dunkeln bleibt der Platz, die Fotos gehören immer der neuen Person. */
const NACHBARN = new WeakMap()
/** Einmal je Eins von links nach rechts: Zu jedem möglichen Umriss merken, wie wenige gleiche Paare es bis hierher sein können.
 * Dann von rechts zurück. So weicht auch der Linke aus, wenn rechts nur ein einziges Foto passt. Keiner wechselt mitten in der Welle. */
function verteile(feld, eins, gipfel, raum) {
  const { P, leute } = feld
  let davor = [{ fehler: 0, kosten: 0 }]
  // Bei Gleichstand möglichst viele bei ihrem Tanz oder ihrem erhobenen Arm lassen.
  const besser = (a, b) => a.fehler < b.fehler || a.fehler === b.fehler && a.kosten <= b.kosten ? a : b
  const fotos = leute.filter(m => !m.film)
  for (const m of fotos) {
    // Ob der Drop halb ist, steht erst auf der Eins fest. Die Frühen behalten dann ihr Foto.
    const J = m.je, G = J.gesten, h = J.hoch.length ? hebt(m, eins, gipfel, raum) : null, vorn = m.platz.tiefe < VORN
    const voll = h && !gipfel && vorn && OFFEN.has(raum), eigen = h ? null : eigenerTanz(m, eins, raum)
    const hoch = h ? J.hoch[Math.floor(zufall(m.samen * 1.7 + eins) * J.hoch.length)] : null
    const wahl = new Map(), dazu = (e, kosten, kurz = false) => {
      if (e == null) return
      // Wo das Pult die Unterarme abschneidet, bleiben Faust und Applaus wie in gesten.js aus.
      if (m.rand && RUHT.has(P[e].geste)) return
      const form = umriss(P[e]); if (wahl.has(form)) return
      const foto = e === eigen ? null : e
      const weg = davor.map(v => ({ form, foto, h, kurz, hoch, vor: v, fehler: v.fehler + (v.form === form), kosten: v.kosten + kosten })).reduce(besser)
      wahl.set(form, weg)
    }
    if (h) {
      dazu(hoch, 0); for (const e of J.hoch) dazu(e, 0)
      dazu(G?.faust?.[0], 0)
    } else dazu(eigen, 0)
    if (h ? !gipfel : vorn) {
      if (m.reihe >= 0 && G?.klatschen?.[1] != null) dazu(G.klatschen[0], 1, voll)
      if (m.reihe >= 0 && G?.applaus?.[1] != null) dazu(G.applaus[0], 1, voll)
      for (const e of J.strahl ?? []) dazu(e, 1, voll)
      if (!h || voll) for (const e of [...(J.unten ?? []), ...(J.blick ?? [])]) if (P[e].art !== 'hoch') dazu(e, 1, voll)
    }
    davor = [...wahl.values()]
  }
  let weg = davor.reduce(besser)
  for (let i = fotos.length - 1; i >= 0; i--) {
    const m = fotos[i], n = NACHBARN.get(m.platz), { h, kurz, hoch, foto } = weg
    n.je = m.je; n.h = h; n.halb = h && hebt(m, eins, gipfel, raum, true) ? h : null
    n.foto = kurz ? hoch : foto; n.danach = kurz ? foto : null
    if (!h && foto != null) n.ab = 4 * zufall(m.samen * 5.9 + Math.floor(eins) * 1.3)     // unten versetzt wie beim Lachen, auch über den Wechsel ins Rollen hinweg
    // Elise: alle heben. Wer dem Nachbarn Platz macht, lässt nach rund zwei Takten los, die anderen einzeln später.
    if (h && !gipfel && m.platz.tiefe < VORN && OFFEN.has(raum)) {
      const r = zufall(m.reihe * 2.7 + eins), bis = kurz ? 6.5 + 1.2 * r : 12.5 + 7 * r
      const ende = Math.max(h[0] + 6, bis)
      h[1] = Math.min(h[1], Math.abs(ende - 4 * Math.round(ende / 4)) < .25 ? ende + .5 : ende)
    }
    weg = weg.vor
  }
  Object.assign(feld, { eins, gipfel, raum })
}
/** Anteil der fernen Menge mit erhobenen Armen, t Schläge nach der Eins, 0 bis 1. */
export const fernArme = (t, gipfel) => { const W = WELLE[gipfel ? 'gross' : 'klein'][2]; return t <= W[0][0] || t >= SINKT.at(-1)[0] ? 0 : zwischen(W, t) * zwischen(SINKT, t) / 1e4 }
/**
 * Welche Pose ein Mensch gerade will. Rein aus Moment, Schlag und dem Schlag, auf dem der Moment begann.
 * bis: Schläge bis zum Drop, falls bekannt.
 * Fast immer ist es der eigene Tanz. Im Aufbau heben nach und nach ein paar den Kopf zum Pult, im Drop kommen einzelne Arme und lachende Gesichter dazu. Wie groß sich ein Moment anfühlt, macht die Bewegung, nicht die Haltung.
 */
export function haltung(m, moment, schlag, seit, bis = null, W = null) {
  const J = m.je, zwei = m.paar && J.paar?.length && !['aufbau', 'treibend', 'halt', 'drop'].includes(moment) ? schlag / 96 + zufall(m.paar) : .9, gemeinsam = zwei - Math.floor(zwei) < .17     // Wer gerade jemanden ansieht, klatscht nicht daneben
  const ich = angesprochen(W, schlag, m); if (ich >= 0 && ich < 10) { const q = (W.raum === 'barn' ? J.froh?.[0] : null) ?? J.strahl?.[0] ?? J.blick?.[0]; if (q != null) return q }     // Wer selbst gemeint ist, lässt alles andere liegen und sieht zum Pult
  const tut = J.gesten && !gemeinsam && gesteVon(m, moment, schlag, seit, W, gilt(W, 'klatschen', schlag, m)); if (tut) return tut.bilder[0]
  const antwort = W && reagiere(m, schlag, W); if (antwort != null) return antwort
  if (bis > 0 && bis <= 4 && J.zaehlt?.length === 4) return J.zaehlt[4 - Math.ceil(bis)]   // einer zählt an den Fingern 4, 3, 2, 1 herunter
  // Zwei, die sich gefunden haben: erst ein Blick, später lachen sie miteinander. Beide zur selben Zeit, vier Takte lang
  if (gemeinsam) return J.paar[Math.floor(zwei) % 3 === 2 ? J.paar.length - 1 : 0]
  const t = schlag - seit, r = zufall(m.samen * 3.3 + Math.floor(seit) * .7), r2 = zufall(m.samen * 5.9 + Math.floor(seit) * 1.3), froh = J.strahl?.[0] ?? J.blick?.[0] ?? null, schaut = J.blick?.[0] ?? null, eigen = eigenerTanz(m, schlag, W?.raum), schautMit = zufall(m.samen * 7.9) < .12     // Diese heben im Aufbau den Kopf und halten ihn über die Stille bis in den Drop
  const alt = OHNE_WELLE.has(W?.raum), dauer = alt ? 32 : 36, gipfel = !!W?.gipfel && (moment === 'drop' || moment === 'rollen') && schlag - (W.gipfelSeit ?? seit) < dauer
  // Ein Drop dauert oft nur vier Takte. Was mit ihm begann, läuft im Rollen zu Ende. W.dropSeit: Schlag der letzten Eins
  const eins = gipfel ? W.gipfelSeit ?? seit : moment === 'drop' ? seit : moment === 'rollen' ? W?.dropSeit ?? null : null
  if (eins !== null && schlag - eins < dauer) {
    const n = !alt && NACHBARN.get(m.platz), f = n?.feld, u = schlag - eins
    if (f && (f.eins !== eins || f.gipfel !== gipfel || f.raum !== W?.raum)) verteile(f, eins, gipfel, W?.raum)
    const passt = n && n.je === J, h = passt ? (W?.halb ? n.halb : n.h) : J.hoch.length ? hebt(m, eins, gipfel, W?.raum, W?.halb) : null
    if (h && u >= h[0] && u < h[1]) return passt ? n.foto : J.hoch[Math.floor(Math.abs(eins)) % J.hoch.length]
    if (h && passt && n.danach != null && u >= h[1] && u < h[1] + 8) return n.danach
    if (passt && !n.h && n.foto != null && u >= n.ab && u < 13 + 2 * n.ab) return n.foto
    if (froh != null && (gipfel ? h || alt ? !h || u >= h[1] && u < h[1] + 8 : u > 4 * r2 && u < 26 + 9 * r : h ? r2 < .5 && u >= h[1] && u < h[1] + 8 : r > .86 && u > 3 + 8 * r2 && u < 13 + 8 * r2)) return froh     // Wer die Arme sinken lässt, freut sich noch einen Moment
    return schaut != null && schautMit && u < 1 + 9 * r2 ? schaut : eigen
  }
  if (moment === 'halt') return schaut != null && schautMit ? schaut : eigen
  if (moment === 'aufbau' || moment === 'treibend') return schaut != null && schautMit && (W?.fortschritt ?? t / 32) > .15 + .7 * r2 ? schaut : eigen
  if (moment === 'rollen' && W?.raum === 'barn' && froh != null && r < .16) return froh     // In Barn will niemand, dass es aufhört: Nach dem Gipfel lachen ein paar weiter zum Pult
  if (moment === 'gehen' || moment === 'ausklang' || moment === 'ende') return froh != null && r < .22 ? froh : eigen
  return eigen
}
/** Wie sich ein Moment anfühlt: Hub (Knie), Wiegen, Arme, und beim Drop der Sprung auf die Eins. */
export const GEFUEHL = { break: [.10, .75, .35], halt: [.02, .06, .05], aufbau: [.22, .28, .2], drop: [1.3, .95, .55], rollen: [1.1, 1, .5], groove: [.85, .95, .45], ankommen: [.45, .6, .45], einlass: [.2, .4, .2], uebergang: [.75, .85, .75], gehen: [.1, .35, .2], ausklang: [.25, .6, .4], ende: [.05, .3, .1] }

/** Aus welchen Tanzaufnahmen sich ein Moment mischt: ruhig, groove, wild (siehe bewegung.js). Erhobene Arme nehmen ihre Bewegung immer aus Aufnahmen mit erhobenen Armen. */
export const MISCHUNG = { break: [.85, .15, 0], halt: [1, 0, 0], aufbau: [.5, .5, 0], drop: [0, .88, .12], rollen: [0, .93, .07], groove: [.2, .78, .02], ankommen: [.6, .4, 0], einlass: [.9, .1, 0], uebergang: [.1, .8, .1], gehen: [1, 0, 0], ausklang: [.7, .3, 0], ende: [1, 0, 0] }

/** Was der ganze Körper tut, je 0 bis 1: springen, Nacken nach hinten, schweres Nicken, erstarren, langsam wiegen, gleich: alle auf demselben Schlag. Was fehlt, ist 0. */
export const KOERPER = { drop: { sprung: .5, nacken: .4, schwer: 1, gleich: .7 }, rollen: { schwer: .8 }, groove: { schwer: .25 }, halt: { starr: 1, nacken: .5 }, break: { lang: 1 }, aufbau: { nacken: .35 }, ankommen: { lang: .5 }, ausklang: { lang: .7 } }
/** Treibender Aufbau, f 0 bis 1: erst fast wie im Groove, dann immer kleiner und gespannter. Köpfe hoch, Schultern hoch, alle rücken zusammen. */
export const treibt = f => ({ gefuehl: [misch(.95, .5, f), misch(.8, .16, f), misch(.7, .18, f)], koerper: { nacken: .7 * f, spannung: f } })
/** Sprung im Takt: auf dem Schlag landen und in die Knie, dann frei fliegen. Die Höhe folgt aus der Flugzeit, so sieht es bei jedem Tempo nach Schwerkraft aus. */
export function flug(s, takt = .46) { const f = s - Math.floor(s), boden = .3; if (f < boden) return -.055 * Math.sin(f / boden * Math.PI); const u = (f - boden) / (1 - boden), H = Math.min(.15, 9.81 * ((1 - boden) * takt) ** 2 / 8); return 4 * H * u * (1 - u) }

// 3x4-Matrizen, zeilenweise
const R = Array.from({ length: KNOCHEN }, () => new Float64Array(12)), L = new Float64Array(12)
/** L = um den Punkt j gedreht: nicken (x), wenden (y), neigen (z), dazu Versatz. */
function gelenk(j, nick, wend, neig, vx = 0, vy = 0, vz = 0) {
  const a = Math.cos(nick), b = Math.sin(nick), c = Math.cos(wend), d = Math.sin(wend), e = Math.cos(neig), f = Math.sin(neig)
  const j0 = j[0], j1 = j[1], j2 = j[2]
  const m0 = c * e, m1 = -c * f, m2 = d
  const m3 = a * f + b * d * e, m4 = a * e - b * d * f, m5 = -b * c
  const m6 = b * f - a * d * e, m7 = b * e + a * d * f, m8 = a * c
  L[0] = m0; L[1] = m1; L[2] = m2; L[3] = j0 - (m0 * j0 + m1 * j1 + m2 * j2) + vx
  L[4] = m3; L[5] = m4; L[6] = m5; L[7] = j1 - (m3 * j0 + m4 * j1 + m5 * j2) + vy
  L[8] = m6; L[9] = m7; L[10] = m8; L[11] = j2 - (m6 * j0 + m7 * j1 + m8 * j2) + vz
}
function mal(a, b, o) { for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0) }

/**
 * Ein Sprung bleibt vorn im Bild unter 34 Bildpunkten, sonst wechseln dort große helle Flächen im Takt die Helligkeit. Ab etwa 6 m gilt die volle Höhe.
 * Im Drop springen 16 Schläge lang alle gemeinsam (gleich, Streuung unter 60 ms). Danach liegen Nachbarn höchstens 0,08 Schläge auseinander (m.welle):
 * Bei 0,3 nickte die halbe erste Reihe hörbar neben dem Takt. Mit Aufnahmen kommen Versatz, Höhe und Pausen jedes Einzelnen aus sechs echten Drops, siehe bewegung.js.
 */
export const sprungmass = tiefe => Math.min(1, 34 * tiefe / (.15 * 1333))
export const wellen = aus => aus.filter(m => m.platz.tiefe < 5).sort((a, b) => a.platz.x / a.platz.tiefe - b.platz.x / b.platz.tiefe).forEach((m, i) => { m.welle = [0, .08, .04][i % 3] })
/** Kommt dieser Mensch ohne sichtbaren Sprung der Hand zu einem Foto mit erhobenen Armen? */
const kannHoch = (m, P) => { const weg = Math.min(99, ...m.je.hoch.flatMap(h => m.je.tanz.map(t => handweg(P[t], 1, P[h], 1)))); m.anhub = weg > 30 ? .65 : HEBT; return weg <= wellenweg(m.platz.tiefe) }
/** Reihenfolge für die Welle der Arme, je Tiefe von links nach rechts: Nachbarn liegen in hebt weit auseinander. reihenteil gleicht aus, dass nicht jeder die Arme heben kann, die übrigen haben reihe -1. */
/** Leute, die im Bild nebeneinander oder hintereinander stehen, liegen in der Reihenfolge weit auseinander: gezählt wird quer durchs Bild über alle Tiefen. */
export function reihen(aus, P) {
  const links = (p, q) => p.platz.x / p.platz.tiefe - q.platz.x / q.platz.tiefe
  for (const m of aus) m.reihe = -1
  aus.filter(m => kannHoch(m, P)).sort(links).forEach((m, i) => { m.reihe = i })
  for (const [a, b] of [[0, 5.2], [5.2, 9], [9, 99]]) {
    const Z = aus.filter(m => m.platz.tiefe >= a && m.platz.tiefe < b), n = Z.filter(m => m.reihe >= 0).length
    for (const m of Z) m.reihenteil = n / Z.length
    // Vorn die ersten beiden Reihen zusammen, dazwischen auch die, die keine Arme heben können.
    for (const leute of a ? [Z] : [Z.filter(m => m.platz.tiefe < 4.6), Z.filter(m => m.platz.tiefe >= 4.6)]) {
      leute.sort((p, q) => p.reihe < 0 || q.reihe < 0 ? links(p, q) : p.reihe - q.reihe)
      const feld = { P, leute }; for (const m of leute) NACHBARN.set(m.platz, { feld })
    }
  }
}

/** Ein Wippen je Schlag: auf dem Schlag unten, dazwischen weich hoch. */
const wipp = s => { const f = s - Math.floor(s), t = f < .30 ? f / .30 : (f - .30) / .70; return f < .30 ? misch(1, 0, t * t * (3 - 2 * t)) * 1 : misch(0, 1, t * t * t * (t * (t * 6 - 15) + 10)) }

/**
 * Schreibt acht Knochen (je drei Zeilen) in aus ab o.
 * m Mensch aus aufstellung, p Pose aus menge.json, z schlag, energie oder gefuehl [Hub, Wiegen, Arme], sprung 0..1
 */
/** Wie stark ein Wort im Körper der vorderen Reihe wirkt, 0 bis 1: in einem Schlag da, über den letzten Schlag wieder fort. Nur bis 4,3 m, dahinter antwortet niemand. */
const folgt = (m, z, name) => { const t = m.tiefe < 4.3 || z.gemeint?.get(name)?.m === m ? gilt(z, name, z.schlag, m) : -1; if (t < 0) return 0; const x = klemm(Math.min(t, DAUER[name] - t)); return x * x * (3 - 2 * x) }
const NICHTS = {}, GRUND = [0, 0, 0, 0], BW = new Float32Array(24), BA = new Float32Array(24), BS = { versatz: 0, hoehe: 0 }, JE = [0, 0, 0, 0], NURARME = [0, 0, 0, 1], QUER = [0, 4, 5, 7, 8, 10, 11, 13, 14]
/** Aufgenommener Tanz für einen Menschen nach BW, in den Achsen seiner Pose. Sie hängt nur an Mensch und Schlag, nicht an der Pose: Beim Wechsel der Haltung oder der Seite springt nichts. */
function aufnahme(m, p, E, s, energie, takt, gleich, still) {
  const [r, g, w] = E.mischung, t = zufall(m.samen * 9.1), ruhiger = t < .25 ? g * .5 : 0, wilder = t > .93 ? g * .3 : 0, G = p.gelenke      // Manche tanzen immer kleiner als die anderen, manche größer
  JE[0] = r + ruhiger; JE[1] = g - ruhiger - wilder; JE[2] = w + wilder; const o = { mischung: JE, energie, takt, gleich }; E.bewegung.werte(m, s, o, BW)
  const links = G.hand_l[1] > G.schulter_l[1], rechts = G.hand_r[1] > G.schulter_r[1]
  if (m.spiegel < 0) { for (const i of QUER) BW[i] = -BW[i]; for (const i of [15, 16]) { const v = BW[i]; BW[i] = -BW[i + 2]; BW[i + 2] = -v } }
  if (links || rechts) { E.bewegung.werte(m, s, { ...o, mischung: NURARME }, BA); const q = m.spiegel < 0; if (links) for (const i of [15, 16]) BW[i] = .57 * (q ? -BA[i + 2] : BA[i]); if (rechts) for (const i of [17, 18]) BW[i] = .57 * (q ? -BA[i - 2] : BA[i]) }
  for (let i = 0; i < 19; i++) BW[i] *= still
}
/** Bis 60 Prozent der Grenze unverändert, darüber weich gebremst. Die Leute sind Fotos: Kippt ein Kopf weiter als rund 25 Grad nach vorn oder dreht er sich weit weg, wird er sichtbar flach. */
const knie = (x, g) => { const a = Math.abs(x), k = .6 * g; return a <= k ? x : Math.sign(x) * (k + (g - k) * Math.tanh((a - k) / (g - k))) }
const RUMPFNEIGUNG = .35, KOPFNEIGUNG = .44, vorgeneigt = M => Math.atan2(M[9], Math.hypot(M[1], M[5]))
/** Vom Pult aus schaut man auf ein Foto. Dreht oder neigt sich der Kopf mehr als rund 30 Grad aus dem Blick, wird das Gesicht platt. Neigen und Drehen zählen zusammen, dazu der Blick von oben: 2,05 m Augenhöhe, vorn rund 10 Grad. Bis 22 Grad bleibt alles, wie es ist. */
const AUGENWINKEL = .52, bremse = (x, g) => x <= .75 * g ? x : g * (.75 + .25 * Math.tanh((x / g - .75) / .25))
/** Wer schon auf dem Foto nach unten schaut (p.kopf ab .1), hat davon weniger übrig. */
const gesenkt = p => klemm(((p.kopf ?? 0) - .1) * 1.1, 0, .2)
/** Neigung nach vorn und Drehung des Kopfs gegen die Linie zum Auge am Pult, in Bogenmaß. */
function zumAuge(M, k, aus) { const x = M[0] * k[0] + M[1] * k[1] + M[2] * k[2] + M[3], y = M[4] * k[0] + M[5] * k[1] + M[6] * k[2] + M[7], t = -(M[8] * k[0] + M[9] * k[1] + M[10] * k[2] + M[11]), n = Math.hypot(M[2], M[6], M[10]) || 1; aus[0] = Math.atan2(2.05 - y, Math.hypot(x, t)) - Math.asin(klemm(M[6] / n, -1, 1)); const b = Math.atan2(M[2], M[10]) - Math.atan2(-x, t); aus[1] = b - TAU * Math.round(b / TAU); return aus }
const ZUMAUGE = [0, 0]
/** Weiter als so viele Meter neben der Schulter ist vorn keine Hand: Ein Arm, der waagerecht durch die Reihe streicht, verdeckt drei Leute. Der Unterarm klappt dorthin, wohin er schon zeigt, der Rest wird kürzer, als käme der Arm nach vorn. */
const REICHT = .46
function reichweite(m, p, G, s, O, U, winkel, o, u) {
  const a = G['schulter_' + s], b = G['ellbogen_' + s], c = G['hand_' + s], nah = klemm((4.6 - m.tiefe) / .3), an = (M, p, r) => M[r] * p[0] + M[r + 1] * p[1] + M[r + 2] * p[2] + M[r + 3]
  if (nah > 0) {
    const seite = Math.sign(a[0] - G.hals[0]) * m.spiegel, sx = an(O, a, 0), ex = an(O, b, 0), hx = an(U, c, 0), hy = an(U, c, 4) - an(O, b, 4), weit = (hx - sx) * seite, soll = misch(weit, bremse(weit, REICHT * m.gross), nah), fehlt = weit - soll
    if (fehlt > 1e-4) {
      const quer = (hx - ex) * seite, l = Math.hypot(quer, hy) || 1, hin = Math.tanh(hy / .07), neu = Math.max(quer - fehlt * Math.abs(hin), -.2 * l), dreht = (Math.acos(klemm(neu / l, -1, 1)) - Math.acos(klemm(quer / l, -1, 1))) * hin
      gelenk(b, 0, 0, haelt(p, s === 'l' ? 1 : 3, winkel + dreht * seite * m.spiegel)); mal(O, L, U); const rest = (an(U, c, 0) - sx) * seite, f = rest > soll && rest > .05 ? Math.max(.6, soll / rest) : 1; o = (1 + o) * f - 1; u = (1 + u) * f - 1
    }
  }
  strecke(O, U, a, b, c, dehnbar(p, s === 'l' ? 0 : 1, o), dehnbar(p, s === 'l' ? 0 : 1, u))
}
export function tanz(m, p, z, zeit, aus, o) {
  const G = p.gelenke, e = klemm(z.energie ?? .5), q0 = z.koerper ?? NICHTS, starr = q0.starr ?? 0, schwer = q0.schwer ?? 0, lang = q0.lang ?? 0, nackt = q0.nacken ?? 0, zusammen = q0.zusammen ?? 0, spannung = q0.spannung ?? 0, gleich = Math.max(zusammen, q0.gleich ?? 0), lauf = z.schlag - (z.versatz ?? 0), jetzt = starr > 0 ? misch(lauf, z.haltSeit ?? lauf, starr) : lauf, s = jetzt - m.spaet * (1 - zusammen) * (1 - .4 * gleich) - (m.welle ?? 0) * (1 - gleich), langsam = Math.sin((jetzt / m.dauer + m.phase) * TAU), E = z.echt, grund = (E ? 0 : 1) * m.eifer * (1 + .22 * langsam), los = z.geste?.fest ? 0 : 1, nick = los ? 1 : .2, [hub, wiegen, regt] = z.gefuehl ?? [misch(.18, 1, e), misch(.18, 1, e), misch(.18, 1, e)], kraft = wiegen * grund, arme = regt * los     // los 0: Die Hand liegt am Kopf an und hängt im Netz mit ihm zusammen. Dann bewegen sich Kopf, Brust und Arm als ein Stück, sonst verzieht sich das Gesicht
  const w = wipp(s), wv = wipp(s - .07), wk = wipp(s - .13), wa = wipp(s - .19), langsamer = v => Math.sin(((s - v) * .25 + m.phase) * Math.PI) * 1.7, halb = misch(Math.sin((s * .5 + (m.art & 1) * .5) * Math.PI), langsamer(0), lang), halbSpaet = misch(Math.sin(((s - .16) * .5 + (m.art & 1) * .5) * Math.PI), langsamer(.3), lang), viertel = Math.sin(((s - .1) * .25 + m.phase) * TAU)
  const atem = Math.sin(zeit * 1.5 + m.phase * 20) * .004, wander = Math.sin((jetzt / 13 + m.phase * 3) * TAU) * .03
  // Mit Aufnahmen (z.echt) kommt das Tanzen aus echten Menschen. Von Hand gerechnet bleiben Sprung, Haltung und alles, was alle zusammen tun.
  if (E) aufnahme(m, p, E, jetzt, klemm((hub + wiegen + arme) / 3), z.takt ?? .46, gleich, 1 - .92 * starr); else BW.fill(0)
  // Im Drop wird der Körper größer, nicht die Arme: Knie, Hüfte, Schultern. Am meisten in den ersten zwei Takten, danach bleibt gut die Hälfte davon. Im Groove ändert sich nichts
  const voll = klemm((hub - .95) / .35), eins = z.seitEins < 11 ? 1 - weich((z.seitEins - 7) / 4) : 0, mehr = 1 + voll * (.5 + .4 * eins)
  if (E && voll) { for (let i = 0; i < 3; i++) BW[i] *= mehr; for (let i = 3; i < 15; i++) BW[i] *= 1 + (mehr - 1) * .8 }
  if (E && p.person === 'grosser' && m.tiefe < 3.5) { const mit = klemm(hub) * (1 - starr); for (let i = 0; i < 15; i++) BW[i] *= i < 3 ? 1.3 : 1.6; BW[1] -= (w - .4) * .03 * mit; BW[9] += (w - .4) * .05 * mit; BW[12] += (wk - .42) * .18 * mit }     // Er ist der Größte und steht im Berghall ganz vorn in der Mitte. Seine Aufnahme wiegt nur langsam, darum nickt und wippt er zusätzlich auf jeden Schlag, etwa so weit wie seine Nachbarn
  // nicken: der Kopf fällt schwer auf jeden Schlag, die Brust geht ein wenig mit. stampfen: auf jedem Schlag ein Tritt, abwechselnd links und rechts, die Knie geben nach, die Arme werden ruhig
  const gruss = angesprochen(z, z.schlag, m), nickt = Math.max(folgt(m, z, 'nicken'), gruss >= 0 && gruss < 5 ? .85 * weich(klemm(Math.min(gruss, 5 - gruss))) : 0), hin = siehtHin(z, z.schlag, m), stampft = folgt(m, z, 'stampfen')
  if (nickt) { BW[12] = BW[12] * (1 - nickt) + nickt * (wk - .42) * .34; BW[9] += nickt * (w - .4) * .05 }
  if (stampft) { const tritt = Math.sin((s + .15) * Math.PI) * stampft, fest = 1 - .75 * stampft; for (const i of [0, 5, 15, 16, 17, 18]) BW[i] *= fest; BW[0] += tritt * .032; BW[5] += tritt * .06; BW[8] -= tritt * .05; BW[1] -= w * .055 * stampft; BW[12] += (wk - .4) * .1 * stampft }
  if (!los) for (let i = 12; i < 15; i++) BW[i] *= nick
  if (z.geste) for (let i = 0; i < 4; i++) BW[15 + i] = BW[15 + i] * z.geste.ruhe + z.geste.arme[i]
  // Beim Haltungswechsel (m.wende bis 1) fallen erhobene Arme nach außen, die Hand folgt dem Ellbogen. Hängende Arme heben sich ein wenig an.
  // Keine zwei Arme sind gleich hoch oder gleich gestreckt: Jeder lässt erhobene Arme verschieden weit nach außen und beugt dafür den Ellbogen.
  const locker = (hand, schulter, k) => los && hand[1] > schulter[1] ? -Math.sign(schulter[0] - G.hals[0]) * zufall(m.samen * 3.7 + k) * .24 : 0, lockerL = locker(G.hand_l, G.schulter_l, 1), lockerR = locker(G.hand_r, G.schulter_r, 2)
  // Der Oberarm kommt dabei höchstens 46 Grad aus der Senkrechten, der Unterarm 52: Sonst strich ein fallender Arm quer über den Kopf des Nachbarn.
  const wende = m.wende ?? 0, aussen = (von, bis, schulter) => Math.atan2((bis[0] - von[0]) * Math.sign(schulter[0] - G.hals[0]), bis[1] - von[1])
  const faellt = (hand, ell, schulter, lose) => { const w = -Math.sign(schulter[0] - G.hals[0]); if (!los) return [0, 0]; if (hand[1] <= schulter[1]) return [-.2 * wende * w, -.14 * wende * w]; const oben = klemm(.8 - aussen(schulter, ell, schulter) - Math.abs(lose), 0, .62); return [oben * wende * w, klemm(.9 - aussen(ell, hand, schulter) - oben - Math.abs(lose) * .1, -.3, .43) * wende * w] }
  const [fallL, knickL] = faellt(G.hand_l, G.ellbogen_l, G.schulter_l, lockerL), [fallR, knickR] = faellt(G.hand_r, G.ellbogen_r, G.schulter_r, lockerR)
  if (E && z.fluss) { GRUND[0] = fallL + lockerL; GRUND[1] = knickL - lockerL * .9; GRUND[2] = fallR + lockerR; GRUND[3] = knickR - lockerR * .9; gleite(m, p, m.spiegel, BW, GRUND, zeit, !los) }     // Haltungswechsel ohne Sprung, siehe fluss.js
  // Wurzel: Ort im Raum, Blickrichtung, Größe, Spiegelung
  const a = m.dreh + viertel * .07 * kraft, k = m.gross, c = Math.cos(a) * k, d = Math.sin(a) * k, q = m.spiegel, W = R[0]
  const X = m.x * (1 - .06 * spannung) + halb * .017 * kraft + wander, springt = E && z.sprung > 0 ? E.bewegung.sprung(m, jetzt, z.seitEins, BS) : null, hoehe = (springt ? springt.hoehe : misch(klemm(m.eifer, .75, 1.1), 1, zusammen)) * sprungmass(m.tiefe), sf = springt ? jetzt - springt.versatz : s, fl = (z.sprung ?? 0) * hoehe * flug(sf, z.takt), nach = (z.sprung ?? 0) * hoehe * flug(sf - .1, z.takt), Y = (m.fall ?? 0) * m.tiefe + (m.hoeher ?? 0) + (p.groesse - G.scheitel[1]) * k - w * (.030 + .028 * (m.art === 2) + (m.art === 2 ? .008 : .028) * (1 - (z.sprung ?? 0))) * hub * grund * (1 + .9 * schwer) * (1 - .6 * (z.sprung ?? 0)) + fl + atem - .07 * (m.wende ?? 0), Z = -m.tiefe
  const B = [c * q, 0, d, X, 0, k, 0, Y, -d * q, 0, c, Z]
  if ((z.elise != null || z.antwort) && !z.geste && !nickt && !stampft && !hin && gruss < 0 && gilt(z, 'huepfen', z.schlag, m) < 0) {
    if (z.elise != null) {
      if (m.tiefe < 6) eliseDahinter(m, z.elise, fl, BW)
    } else nachgeben(z.antwort, m, null, BW, fl)
  }
  // Neigung nach vorn und hinten, von der Hüfte bis zum Kopf zusammengezählt und begrenzt
  let vor1 = BW[3], vor2 = wv * .035 * hub * grund + BW[6], vor3 = wv * .045 * hub * grund * (1 + schwer) + .05 * schwer - .05 * nackt + BW[9] * (1 + schwer), vorKopf = (wk - .35) * (m.art === 1 ? .17 : .10) * Math.max(hub, wiegen * .3) * grund * nick * (1 + 1.1 * schwer) + .07 * schwer * nick - los * nackt * (p.art === 'hoch' ? .04 : .2) + BW[12] * (1 + 1.6 * schwer)
  const rumpf = vor1 + vor2 + vor3, rumpfG = knie(rumpf, RUMPFNEIGUNG), teil = rumpf ? rumpfG / rumpf : 1; vor1 *= teil; vor2 *= teil; vor3 *= teil
  gelenk(G.huefte, vor1, halb * .07 * kraft + BW[4], halb * .045 * kraft + BW[5], BW[0], BW[1] * (1 - .6 * (z.sprung ?? 0) + .5 * schwer), BW[2]); mal(B, L, W)
  gelenk(G.huefte, vor2, BW[7], -halb * .055 * kraft + BW[8]); mal(W, L, R[1])
  // Schultern federn dem Sprung nach, der Oberkörper legt sich beim schweren Nicken nach vorn
  const feder = (nach - fl) * .28
  gelenk(G.bauch, vor3, -halbSpaet * .13 * kraft + BW[10], -halbSpaet * .065 * kraft + BW[11], 0, atem + feder); mal(R[1], L, R[2])
  // Der Kopf zählt ab der Senkrechten, samt Rumpf. Der zweite Durchgang fängt auf, was Drehen und Neigen dazugeben
  const wendK = (halbSpaet * .05 * kraft + viertel * .10 * kraft) * nick + BW[13] + hin * m.spiegel * .4 * los, neigK = (halbSpaet * .065 * kraft + langsam * .03) * nick + BW[14], rumpfIst = vorgeneigt(R[2]); vorKopf = knie(rumpfIst + vorKopf, KOPFNEIGUNG) - rumpfIst
  gelenk(G.hals, vorKopf, wendK, neigK); mal(R[2], L, R[3])
  const kopfIst = vorgeneigt(R[3]), zuviel = kopfIst - knie(kopfIst, KOPFNEIGUNG); zumAuge(R[3], G.kopf, ZUMAUGE); const vorn = ZUMAUGE[0] - zuviel, seitlich = ZUMAUGE[1], ab = Math.hypot(vorn, seitlich), bleibt = ab ? bremse(ab, AUGENWINKEL - gesenkt(p)) / ab : 1
  if (Math.abs(zuviel) > 1e-4 || bleibt < .9999) { gelenk(G.hals, vorKopf - zuviel - vorn * (1 - bleibt), wendK - q * seitlich * (1 - bleibt), neigK); mal(R[2], L, R[3]) }
  const eigenPumpe = p.art === 'hoch' && !m.ruhig ? zufall(m.samen * 7.9) : 0, pumpt = 1 + (p.art === 'hoch' && !m.ruhig ? .5 + 1.5 * eigenPumpe : 0) * (zufall(m.samen * 5.3) < .3 ? .5 + .5 * Math.cos((s + (m.art & 1)) * Math.PI) : 1), arm = (wa - .4) * arme * grund * pumpt + (nach - fl) * 9 * los, hoch = G.hand_l[1] > G.schulter_l[1] ? 1 : .55, hochR = G.hand_r[1] > G.schulter_r[1] ? 1 : .55
  gelenk(G.schulter_l, 0, 0, haelt(p, 0, fallL + lockerL - arm * .10 * hoch + halbSpaet * .05 * kraft * los + BW[15]), 0, .02 * spannung); mal(R[2], L, R[4]); gelenk(G.ellbogen_l, 0, 0, haelt(p, 1, knickL - lockerL * .9 - (wipp(s - .27) - .4) * .16 * arme * grund * pumpt * hoch + BW[16])); mal(R[4], L, R[5])
  if (E && z.fluss) reichweite(m, p, G, 'l', R[4], R[5], knickL - lockerL * .9 + BW[16], BW[19], BW[20])
  gelenk(G.schulter_r, 0, 0, haelt(p, 2, fallR + lockerR + arm * .10 * hochR + halbSpaet * .05 * kraft * los + BW[17]), 0, .02 * spannung); mal(R[2], L, R[6]); gelenk(G.ellbogen_r, 0, 0, haelt(p, 3, knickR - lockerR * .9 + (wipp(s - .24) - .4) * .16 * arme * grund * pumpt * hochR + BW[18])); mal(R[6], L, R[7])
  if (E && z.fluss) reichweite(m, p, G, 'r', R[6], R[7], knickR - lockerR * .9 + BW[18], BW[21], BW[22])
  for (let b = 0; b < KNOCHEN; b++) for (let i = 0; i < 12; i++) aus[o + b * 12 + i] = R[b][i]
  if (m.rand) { const hebt = ueberDemPult(m, p, B); if (hebt) for (let b = 0; b < KNOCHEN; b++) aus[o + b * 12 + 7] += hebt }
}
