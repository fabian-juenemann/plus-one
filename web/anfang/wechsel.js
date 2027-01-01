/** Hinten der wirkliche erste Blick der Bühne. Davor nur der leere
 * Arbeitsraum. Bei noch fehlendem Bild bleibt die Uhr des Schalters stehen. */
export const DAUER = 1020, ABRISS = 180
export const pult = [[0, 0], [.03, 0], [.11, .76], [.30, .76], [.43, .38], [.77, 0], [1, 0]]
export const saal = [[0, 0], [.06, 0], [.14, .16], [.26, .16], [.34, .80], [.41, .80], [1, 0]]
export const leer = [[0, 1], [.32, 1], [.68, 0], [1, 0]]
export const tafel = [[0, 0], [.53, 0], [.95, 1], [1, 1]]
export const kante = innen => innen
  ? [[0,950],[83,950],[128,855],[429,855],[407,950],[672,950],[689,920],[1231,920],[1249,950],[1400,950],[1382,855],[1680,855],[1723,950],[1920,950],[1920,1200],[0,1200]]
  : [[0,955],[130,955],[157,899],[501,899],[494,955],[675,955],[686,921],[1235,921],[1246,955],[1428,955],[1416,899],[1763,899],[1795,955],[1920,955],[1920,1200],[0,1200]]
export const schnitt = [[0,0],[.073,.003],[.12,0],[.215,.008],[.254,.002],[.38,.004],[.424,.011],[.471,.004],[.54,.007],[.602,.002],[.72,.012],[.844,.003],[.96,.008],[1,0]]
export function wert(kurve, t) {
  if (t <= 0) return kurve[0][1]
  for (let i = 1; i < kurve.length; i++) {
    const [bis, b] = kurve[i], [ab, a] = kurve[i - 1]
    if (t <= bis) return a + (b - a) * (t - ab) / (bis - ab)
  }
  return kurve.at(-1)[1]
}
const ecke = x => 'polygon(0 0,' + schnitt.map(([y, d]) => (x - d) * 100 + '% ' + y * 100 + '%').join(',') + ',0 100%)'
const blende = (el, kurve) => el.animate(kurve.map(([offset, opacity]) => ({ offset, opacity })), { duration: DAUER, fill: 'both' })
export function abreissen(papier, ruhig) {
  if (ruhig) { papier.hidden = true; return }
  return papier.animate([{ clipPath: ecke(1.02) }, { clipPath: ecke(0) }], { duration: ABRISS, fill: 'both', easing: 'ease-in' })
}
// Die Blende kann 350 ms vor der ersten Zeile beginnen. Den laufenden
// Kurs nur lesen. Die Regie setzt die echte Zeile weiterhin selbst.
function erstesF(raum, hand) {
  if (raum !== 'barn' || !hand?.kurs) return false
  const k = hand.kurs.stand()
  if (k.nr !== 0 || k.z !== 0 || k.pos !== 0) return false
  if (hand.zeile ? hand.erwartet !== 'f' : !k.begleitet || k.warm || k.bruecke) return false
  const z = hand.zeile ?? hand.kurs.zeile('einlass')
  return !!(z?.grundkurs && z.text === 'ffff' && z.hinweis)
}

export async function schalte(foto, vorne, hinten, schrift, raum, ruhig, hand) {
  if (ruhig) return
  vorne.style.clipPath = 'polygon(' + kante(raum === 'elise-indoor').map(([x,y]) => x / 19.2 + '% ' + y / 12 + '%').join(',') + ')'
  const anleitung = erstesF(raum, hand)
  const lesen = [[0, 0], [.16, .94], [.95, 1], [1, 1]]
  const an = [blende(foto, leer), blende(vorne, pult), blende(hinten, saal), blende(schrift, anleitung ? lesen : tafel)]
  if (anleitung) {
    // Foto und Saallicht liegen beide vor der Schrift. Nur die dunkle
    // Tafel (360,330 bis 1560,530 in der 1920er Bühne) frei lassen.
    const frei = 'polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,18.75% 27.5%,81.25% 27.5%,81.25% 44.167%,18.75% 44.167%,18.75% 27.5%)'
    an.push(hinten.parentElement.animate({ clipPath: [frei, frei] }, { duration: DAUER, fill: 'both' }))
    // Hände und Satz stammen vom echten Canvas. Die obere Reihe mit
    // Eingabemarke erst zur bisherigen Tastenfreigabe einblenden.
    an.push(schrift.animate({ clipPath: ['inset(40% 0 0)', 'inset(0)'] },
      { duration: DAUER * tafel[1][0], easing: 'steps(1, end)', fill: 'both' }))
  }
  try { await an[2].finished } catch {}
  for (const a of an) a.cancel()
}
