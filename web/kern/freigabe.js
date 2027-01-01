import { frei2942 } from './gastwerte.js'
import { karte } from './karriere.js'
import { ORTE } from './spielarten.js'

/** Eine Momentaufnahme für genau eine Karriere. Eine Einladung öffnet das
 * Kapitel. Erst der Besuch öffnet denselben Raum auch im freien Spiel. */
export function freigabe(stand) {
  if(frei2942()){
    const raum=id=>ORTE.includes(id)
    const plan=p=>Array.isArray(p)&&p.length===1&&raum(p[0]?.raum)&&p[0].rast==null
    const wahl=w=>w?.art==='ort'&&plan(w.plan)&&w.plan[0].raum===w.raum
    return {raum,plan,wahl,alle:false}
  }
  const besucht = new Set(karte(stand).orte.filter(o => o.offen && o.besucht).map(o => o.raum))
  const raum = id => besucht.has(id)
  const alle = ORTE.length > 0 && ORTE.every(raum)

  function plan(liste) {
    if (!Array.isArray(liste) || !liste.length) return false
    for (const p of liste) {
      if (!raum(p?.raum) || p.rast != null && p.rast.raum !== 'hof') return false
    }
    return true
  }

  /** Erwartet das Ergebnis von spielart(). Ein Auftritt hat einen
   * eigenen Eingang über die Kampagne. Endlos würfelt aus allen Orten. */
  function wahl(w) {
    if (!plan(w?.plan)) return false
    if (w.art === 'nacht') return w.raum === undefined || w.plan.some(p => p.raum === w.raum)
    if (!raum(w.raum)) return false
    if (w.art === 'ort' || w.art === 'takt') return w.plan.length === 1 && w.plan[0].raum === w.raum
    return (w.art === 'endlos' || w.art === 'marathon') && alle
  }

  return { raum, plan, wahl, alle }
}
