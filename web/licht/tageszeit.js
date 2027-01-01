/**
 * Tag, Dämmerung, Nacht, Morgengrauen für alle Räume unter freiem Himmel.
 * Eine Uhrzeit von 0 bis 24 ergibt: wie stark jeder Himmel und jede Sonne steht und in welchem Ton, wie weit die Lampen an sind, Dunst und Blende.
 * Schichten im Raumbild: himmel_tag, himmel_abend, himmel_nacht, himmel_frueh, sonne_hoch, sonne_tief, sonne_frueh. Ein Raum darf Sonnen weglassen.
 * Jede Schicht ist für sich richtig belichtet gerechnet: Stärke 1 heißt, so sieht der Raum zu dieser Zeit aus. Die vier Himmel ergeben zusammen immer 1, darum sackt beim Überblenden nichts ab.
 * Es steht nie mehr als eine Sonne am Himmel. Bevor die nächste kommt, ist die alte weg, sonst gäbe es doppelte Schatten.
 *
 *   rollen: [...HIMMELSROLLEN, ...]                                   im Lichtbuch
 *   const T = tageszeit(z.stunde ?? stunde({ raum, anteil, allein }), z.himmel ??= himmel())
 *   maleHimmel(T, licht, setze)                                       danach die Lampen des Raums mal T.lampen
 */

/** Wo die Sonne in den gerechneten Schichten steht, in Grad: Höhe über dem Boden, rechts von der Blickachse (minus ist links). Keine Scheibe liegt im Bild (Blickfeld 35,8 zur Seite, 24,2 nach oben). */
export const SONNENSTAND = { hoch: { hoehe: 48, rechts: 20 }, tief: { hoehe: 10, rechts: 17 }, frueh: { hoehe: 6, rechts: -40 } }
export const HIMMEL = ['tag', 'abend', 'nacht', 'frueh'], SONNEN = ['hoch', 'tief', 'frueh']
/** Die vier Tageszeiten, wie die Texte sie nennen (@tag, @daemmerung, @nacht, @morgengrauen). */
export const NAME = { tag: 'tag', abend: 'daemmerung', nacht: 'nacht', frueh: 'morgengrauen' }
/** Regeln für rollen() im Vermittler. Heißen Schichten in einem Raum anders, schreibt er eigene Regeln mit demselben `rolle` und `teil`. */
export const HIMMELSROLLEN = [...HIMMEL.map(teil => [new RegExp(`^himmel_${teil}`), { rolle: 'himmel', teil, flaeche: .4, traege: true }]), ...SONNEN.map(teil => [new RegExp(`^sonne_${teil}`), { rolle: 'sonne', teil, flaeche: .3, traege: true }])]

/** Von wann bis wann es in einem Raum läuft, wenn er Teil der langen Nacht ist. Stunden über 24 liegen nach Mitternacht. */
export const FENSTER = { 'elise-yard': [15.5, 22], kstreet: [19, 23.5], hof: [25.5, 25.7], barn: [28, 31] }
/** Bei Einzelwahl läuft die Zeit vom Nachmittag bis ins Morgengrauen. Die Dämmerungen bekommen mehr Zeit als ihnen zusteht, die tiefe Nacht weniger. */
const ALLEIN = [[0, 15], [.27, 18], [.48, 20.6], [.62, 22.6], [.78, 27.8], [.92, 29], [1, 29.6]]

/** Verläufe über den Tag: [Stunde, Wert]. Dazwischen weich, über Mitternacht hinweg geschlossen. */
const LAUF = {
  tag: [[5.7, 0], [7.5, 1], [18.8, 1], [20.6, 0]], abend: [[18.8, 0], [20.6, 1], [21.2, 1], [22.6, 0]], frueh: [[3.8, 0], [4.8, 1], [5.7, 1], [7.5, 0]],
  sonne_hoch: [[8.2, 0], [9.2, 1], [16.9, 1], [18, 0]], sonne_tief: [[18.1, 0], [19.1, 1], [20, 1], [20.9, 0]], sonne_frueh: [[5.4, 0], [6.2, 1], [7.2, 1], [8.1, 0]],
  lampen: [[4.6, 1], [6.2, 0], [19.6, 0], [21.2, 1]],
  dunst: [[4, .40], [5, .50], [8, .20], [17, .14], [19.6, .30], [21, .34], [23, .40]],
  blende: [[4.2, 1.10], [5.4, 1], [8, 1], [18, 1], [20, 1.04], [21.4, .96], [23, 1.10]]
}
/** Farbtöne über den Tag, linear. Der Taghimmel wird vor dem Abend warm, der Abendhimmel läuft von Gold in die blaue Stunde, das Morgengrauen beginnt kühl und bekommt sein erstes Rosa. */
const TON = {
  tag: [[7, [1.05, .97, .90]], [9, [1, 1, 1]], [17, [1, 1, 1]], [19.8, [1.14, .93, .72]]], abend: [[19.2, [1.14, .94, .80]], [20.6, [1, .92, .98]], [21.8, [.46, .70, 1.24]]], nacht: [[0, [1, 1, 1]]], frueh: [[4, [.74, .88, 1.12]], [5.1, [.98, .94, 1.04]], [5.8, [1.14, .94, .90]]],
  sonne_hoch: [[9, [1, .93, .82]], [15.5, [1, .95, .86]], [18, [1, .84, .62]]], sonne_tief: [[18.2, [1, .74, .44]], [20.6, [1, .50, .20]]], sonne_frueh: [[5.4, [1, .48, .24]], [8, [1, .80, .56]]]
}
const weich = x => x * x * (3 - 2 * x)
/** Sucht das Stück, in dem h liegt, und ruft mit beiden Stützpunkten und dem weichen Anteil. */
function stelle(punkte, h) {
  const n = punkte.length; let i = n - 1; while (i >= 0 && punkte[i][0] > h) i--
  const a = punkte[i < 0 ? n - 1 : i], b = punkte[(i + 1) % n], von = i < 0 ? a[0] - 24 : a[0], bis = i === n - 1 ? b[0] + 24 : b[0]
  return [a[1], b[1], bis > von ? weich((h - von) / (bis - von)) : 0]
}
const wert = (punkte, h) => { const [a, b, x] = stelle(punkte, h); return a + (b - a) * x }

/** Leeres Ergebnis, einmal je Raum anlegen und wiederverwenden. */
export const himmel = () => ({ stunde: 0, phase: 'tag', name: 'tag', himmel: { tag: 1, abend: 0, nacht: 0, frueh: 0 }, sonne: { hoch: 0, tief: 0, frueh: 0 }, ton: Object.fromEntries(Object.keys(TON).map(k => [k, [1, 1, 1]])), lampen: 0, dunst: .3, belichtung: 1 })

/** @param {number} h Uhrzeit, auch über 24 @param {ReturnType<typeof himmel>} T wird gefüllt und zurückgegeben */
export function tageszeit(h, T = himmel()) {
  h = Number.isFinite(h) ? ((h % 24) + 24) % 24 : 12; const H = T.himmel, S = T.sonne
  H.tag = wert(LAUF.tag, h); H.abend = wert(LAUF.abend, h); H.frueh = wert(LAUF.frueh, h); H.nacht = Math.max(0, 1 - H.tag - H.abend - H.frueh)
  for (const s of SONNEN) S[s] = wert(LAUF['sonne_' + s], h)
  for (const k in TON) { const [a, b, x] = stelle(TON[k], h), z = T.ton[k]; for (let c = 0; c < 3; c++) z[c] = a[c] + (b[c] - a[c]) * x }
  T.stunde = h; T.lampen = wert(LAUF.lampen, h); T.dunst = wert(LAUF.dunst, h); T.belichtung = wert(LAUF.blende, h)
  T.phase = HIMMEL.reduce((a, b) => H[b] > H[a] ? b : a); T.name = NAME[T.phase]; return T
}

/**
 * Wie spät es ist. anteil: wie weit die Zeit in diesem Raum ist, 0 bis 1 (licht.zustand.nacht, in der Rast der eigene Fortschritt).
 * allein: Der Plan hat nur diesen Raum. Sonst gilt das Fenster des Raums in der langen Nacht, Räume ohne Fenster stehen in der Nacht.
 */
export function stunde({ raum, anteil = 0, allein = false }) {
  const p = anteil > 0 ? anteil < 1 ? anteil : 1 : 0
  if (allein) { let i = 1; while (i < ALLEIN.length - 1 && ALLEIN[i][0] < p) i++; const [a, u] = ALLEIN[i - 1], [b, v] = ALLEIN[i]; return (u + (v - u) * (p - a) / (b - a)) % 24 }
  const [von, bis] = FENSTER[raum] ?? [24, 24]; return (von + (bis - von) * p) % 24
}

/** Setzt alle Himmel und Sonnen eines Raums. mal: Stärke im Moment (Break, Aufbau), schatten 0..1: eine Wolke vor der Sonne. */
export function maleHimmel(T, licht, setze, mal = 1, schatten = 0) {
  for (let i = 0; i < licht.gruppen.length; i++) {
    const g = licht.gruppen[i]
    if (g.rolle === 'himmel') setze(i, T.ton[g.teil], T.himmel[g.teil] * mal)
    else if (g.rolle === 'sonne' && g.teil) setze(i, T.ton['sonne_' + g.teil], T.sonne[g.teil] * mal * (1 - schatten))
  }
}

/** Die Tonuhr und die Spielnacht liefern weiterhin Schlag und Tageszeit.
 * Hier reisen nur die schon sichtbare Höhe und die trägen Lichtwerte mit.
 * Keine fremde Raumfarbe, kein Effekt und kein Verweis auf die laufende Szene. */
export function tagesstand(raum, z, schlag) {
  if (!z || z.raum !== raum) return {}
  const im = (x, max = 1) => Number.isFinite(x) && x >= 0 && x <= max
  if (raum === 'elise-yard') {
    if (!im(z.uhrzeit, 24)) return {}
    // Nach F5 knüpft die neue Wolkenbewegung am bisherigen Schatten an.
    // Dunst hat im Gegenlicht seine eigene, längere Abklingzeit.
    const hof = { uhrzeit: z.uhrzeit }
    if (im(z.wolke, .42) && z.wolke >= .1) hof.wolke = z.wolke
    if (im(z.dunst)) hof.dunst = z.dunst
    return hof
  }
  if (raum === 'housegarden') return im(z.tag) ? { tag: z.tag } : {}
  if (raum !== 'barn') return {}
  const stand = {}
  if (im(z.tag)) stand.tag = z.tag
  const da = Number.isFinite(z.durch) && Number.isFinite(z.goldAb)
  if (da) {
    stand.durch = z.durch
    stand.goldAb = z.goldAb
    stand.glanz = z.glanz === z.durch ? z.durch : null
  }
  // Nur die Restzeit des bereits leuchtenden Himmels. Kein neuer
  // Zeilenimpuls und kein künftiger Einsatz aus einem alten Stand.
  if (Number.isFinite(schlag) && im(z.gruss, schlag) && schlag > z.gruss && schlag - z.gruss < 11) stand.gruss = z.gruss
  if (Number.isInteger(z.stufe) && im(z.stufe, da ? 3 : 1) && im(z.sonne, 1.1)) {
    stand.stufe = z.stufe
    stand.sonne = z.sonne
  }
  if (im(z.lampenAus)) stand.lampenAus = z.lampenAus
  if (im(z.blende, 2)) stand.blende = z.blende
  if (Number.isFinite(z.biss) && Math.abs(z.biss) <= 1) stand.biss = z.biss
  if (Number.isInteger(z.ton) && im(z.ton, 2)) stand.ton = z.ton
  if (Array.isArray(z.tonIst) && z.tonIst.length === 3 && z.tonIst.every(x => im(x, 1.2))) stand.tonIst = z.tonIst.slice()
  return stand
}
