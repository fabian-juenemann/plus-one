/**
 * Die Dropform von Barn. Die Formen aus drops.js passen hier nicht: Sie malen auf jede große Fläche, auch auf einen Himmel, der gerade aus ist, und dann stehen zwei Sonnen am Himmel.
 * Diese hier malt nichts dazu. Sie gibt nur Faktoren für das, was das Lichtbuch ohnehin zeigt: Es bleibt bei einer Sonne, und es wird nie eine Schicht mehr.
 *
 * Zwei Verläufe wechseln sich ab.
 *   reißt auf   Tag: Eine Wolke nimmt die Sonne ganz weg, auf der Eins reißt sie auf. Nacht: Lampions, rechte Kette, linke Kette gehen der Reihe nach aus, auf der Eins brennt alles stärker als vorher.
 *   blass       Vorher wird es nicht dunkel, sondern immer heller und blasser. Auf der Eins fällt der Himmel zurück, und übrig bleiben harte Sonnenflecken, nachts nur die Ketten.
 * Danach ziehen vier Takte lang Wolken im Takt, nachts wandert das Licht zwischen den Ketten. Alles weich: höchstens ein Auf und Ab in zwei Takten, nichts davon ist ein Blitz.
 */
const klemm = x => x < 0 ? 0 : x > 1 ? 1 : x, weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
/** So viele Schläge nach dem Drop gibt die Form ganz an das Lichtbuch zurück. */
export const LANG = 28
const RUHE = { sonne: 1, himmel: 1, rechts: 1, links: 1, lampion: 1, belichtung: 1, biss: 0, fuehrt: 0 }
export const leereForm = () => ({ ...RUHE })

/**
 * @param F wird gefüllt und zurückgegeben: Faktoren, 1 heißt wie im Lichtbuch. biss kommt dazu. fuehrt, 0 bis 1: So weit pausieren die kleinen Abläufe aus zuege_barn.js, sonst schalten sie mitten in der Form Ketten aus
 * @param {string} M Moment @param {number} seit Schläge seit dem Drop @param {number} f Fortschritt im Aufbau
 * @param {number} sonnig wie sehr die Tagessonne gilt, 0 bis 1 @param {number} lampen wie sehr die Lampen gelten, 0 bis 1 @param {boolean} blass welcher der beiden Verläufe
 */
export function dropform(F, M, seit, f, sonnig, lampen, blass) {
  Object.assign(F, RUHE); const zusammen = klemm(sonnig + lampen); if (!zusammen) return F
  if (M === 'aufbau' || M === 'halt') {
    const h = M === 'halt' ? 1 : f; F.fuehrt = zusammen * weich(h / .15)
    if (blass) { const g = weich((h - .1) / .9); F.sonne = 1 + .25 * g * sonnig; F.himmel = 1 + .12 * g * zusammen; F.rechts = F.links = 1 + .7 * g * lampen; F.lampion = 1 + .5 * g * lampen; F.belichtung = 1 + .22 * g * zusammen }
    else { F.sonne = 1 - sonnig * weich((h - .1) / .75); F.lampion = 1 - lampen * weich((h - .1) / .25); F.rechts = 1 - lampen * weich((h - .35) / .25); F.links = 1 - lampen * weich((h - .6) / .25) }
  } else if ((M === 'drop' || M === 'rollen') && seit > -1 && seit < LANG) {
    seit = Math.max(0, seit); F.fuehrt = zusammen * weich((LANG - seit) / 8) // im ersten Bild des Drops steht die Uhr oft einen Hauch vor der Eins, und dort muss schon alles da sein
    const auf = 1 - weich(seit / 20), zug = weich(seit / 4) * weich((LANG - seit) / 8), q = .5 - .5 * Math.cos(Math.PI * seit / 4) // auf der Eins steht alles oben, erst danach wandert es
    F.sonne = (1 + (blass ? .30 : .40) * sonnig * auf) * (1 - .28 * sonnig * zug * q); F.rechts = (1 + 1.0 * lampen * auf) * (1 - .45 * lampen * zug * q); F.links = (1 + 1.0 * lampen * auf) * (1 - .45 * lampen * zug * (1 - q))
    if (blass) { F.himmel = 1 - (.28 * sonnig + .45 * lampen) * auf; F.lampion = 1 - lampen * auf; F.biss = .22 * zusammen * auf } else { F.lampion = 1 + .8 * lampen * auf; F.belichtung = 1 + .06 * zusammen * auf }
  }
  return F
}
