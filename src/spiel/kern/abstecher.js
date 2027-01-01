/** Genau ein Rückweg. Der Besuch hat seine eigenen Minuten.
 * Platten, Lernstand und die seitdem gespielte Zeit reisen wie bisher mit.
 */
import { merke } from './wiederkehr.js'
import { RAEUME } from '../raumliste.js'

const name = wer => 'abstecher:' + (wer ?? '')
const bekannt = raum => RAEUME.some(r => r.raum === raum)
const adresse = a => typeof a === 'string' && /^\/(?:index\.html)?(?:\?[^#]*)?$/.test(a)

function gilt(w, wer) {
  return w && w.wer === (wer ?? '') && adresse(w.adresse) && Array.isArray(w.plan)
    && Number.isInteger(w.nr) && w.plan[w.nr]?.raum === w.raum
    && Number.isFinite(w.imRaum) && w.imRaum >= 0
    && w.plan.every(p => bekannt(p?.raum) && Number.isFinite(p.minuten) && p.minuten > 0
      && (!p.rast || p.rast.raum === 'hof' && p.rast.sekunden > 0 && Number.isFinite(p.rast.sekunden)))
}

/** Nur für die gerade bestellte Seite und denselben Menschen. Ein Neuladen liest den Rückweg aus dem Nachtstand. */
export function ankunft({ merk, wer, direkt, hier, wieder }) {
  if (!direkt) return gilt(wieder?.rueckweg, wer) ? { rueckweg: wieder.rueckweg } : {}
  const k = name(wer)
  try {
    const zettel = JSON.parse(merk?.getItem(k) ?? 'null')
    merk?.removeItem(k)
    if (zettel?.ziel !== hier || !gilt(zettel.weg, wer)) return {}
    return zettel.zurueck ? { zurueck: zettel.weg } : { rueckweg: zettel.weg }
  } catch { return {} }
}

/** Vor der Rast führt der Weg zurück in den alten Raum, ab der Rast weiter in den nächsten. */
export function merkeWeg({ wer, hier, nacht, regie, mottos, licht }) {
  if (nacht.plan.length < 2 || !adresse(hier)) return null
  const o = merke({ nacht, regie, mottos, licht, abend: {}, platten: [] })
  if (!o) return null
  const { nr, raum, minuten, verlaengert, bogen, gipfelOffen, motto, blitze, gipfelWar, aufgang } = o
  const weg = { wer: wer ?? '', adresse: hier, plan: structuredClone(nacht.plan), nr, raum,
    imRaum: nr === nacht.nr ? nacht.imRaum : 0, minuten, verlaengert, bogen, gipfelOffen, motto, blitze, gipfelWar, aufgang }
  return gilt(weg, wer) ? weg : null
}

/** Während eines Besuchs beginnen auch die vorderen Zahlen nur einen einzelnen Raum.
 * Sonst gäbe es am Ende des Abstechers ein zweites Feuer.
 */
export function besuche(r, { merk, wer, hier, nacht, regie, mottos, licht }) {
  if (!merk || !regie.moment || regie.moment === 'einlass') return r.adresse
  const weg = nacht.rueckweg ?? merkeWeg({ wer, hier, nacht, regie, mottos, licht })
  if (!weg) return r.adresse
  const zurueck = r.raum === weg.raum, ziel = zurueck ? weg.adresse : r.nur ?? r.adresse
  merk.setItem(name(wer), JSON.stringify({ ziel, weg, zurueck }))
  return ziel
}
