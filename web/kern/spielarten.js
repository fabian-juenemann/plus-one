import { ABENDE, RAEUME } from '../raumliste.js'
import { PLAN, liesPlan } from '../nacht.js'
import { ort } from './karriere.js'

/** Eine Adresse bleibt kurz, auch am Montag und nach der zwanzigsten Runde. */
export const ANFANG = '/raumwahl/index.html'
export const ORTE = RAEUME.map(r => r.raum)
const [fantastiphos, berghallTour, spree, koepenicker] = ['fantastiphos', 'berghall-tour', 'spree', 'köpenicker'].map(w => ABENDE.find(a => a.wort === w).weg)
const FEUER = { raum: 'hof', sekunden: fantastiphos[1][2] }
const ab = (raum, minuten, von, bis) => ({ raum, minuten, zeit: [von, bis] })

/** Freitag ist Tag null. Erst die vertraute Nacht, dann am Samstag wieder raus.
 * Die Pause zwischen sieben und halb vier liegt hinter der Tür. */
export function wochenende() {
  return [
    ...PLAN.map((p, i) => ({ ...structuredClone(p), minuten: [25, 25, 24, 20, 16][i] })),
    ab(spree[0][0], 24, 39.5, 46), ab(spree[1][0], 20, 46, 47.5),
    ab(koepenicker[0][0], 26, 47.5, 49.5), ab(koepenicker[1][0], 24, 49.5, 51.5),
    ab(spree[2][0], 26, 51.5, 59),
    ab(berghallTour[0][0], 32, 59, 77), ab(berghallTour[1][0], 28, 77, 84)
  ]
}

export function spielart(suche) {
  const q = new URLSearchParams(suche)
  const einzeln = (art, raum, minuten) => ({ art, raum, plan: [{ raum, minuten }], adresse: '?' + art + '=' + raum + (art === 'ort' ? ':' + minuten : '') })
  if (q.has('auftritt')) {
    const raum = q.get('auftritt'), r = RAEUME.find(r => r.raum === raum)
    if (!r || !ort(raum) || q.getAll('auftritt').length !== 1 || ['marathon', 'ort', 'endlos', 'plan'].some(k => q.has(k)) ||
        q.has('takt') && Number.isNaN(+q.get('takt'))) throw new Error('Unbekannter Auftritt.')
    return einzeln('auftritt', raum, r.minuten)
  }
  if (q.has('marathon')) {
    if (!['neu', 'weiter'].includes(q.get('marathon'))) throw new Error('Unbekannter Marathon.')
    return { art: 'marathon', raum: PLAN[0].raum, plan: wochenende(), neu: q.get('marathon') === 'neu', adresse: '?marathon=weiter' }
  }
  for (const art of ['endlos', 'ort', 'takt']) {
    const s = q.get(art)
    if (s == null || art === 'takt' && !Number.isNaN(+s)) continue // ?takt=30 ist die Bildrate
    const [raum, m, mehr] = s.split(':'), r = RAEUME.find(r => r.raum === raum)
    if (!r || mehr !== undefined || m !== undefined && (art !== 'ort' || !/^[1-9]\d{0,3}$/.test(m))) throw new Error('Ort oder Dauer unbekannt.')
    return einzeln(art, raum, art === 'endlos' ? 30 : +(m ?? r.minuten))
  }
  return { art: 'nacht', plan: q.has('plan') ? liesPlan(q.get('plan')) : PLAN.map(p => ({ ...p })) }
}

/** Jeder Planwechsel kann durch den Gang führen. Zwei Treppen und das Feuer
 * stehen in den kurzen Abenden. Ein Hof ist eine Rast, nie ein dreizehnter Ort. */
export function weg(von, nach) {
  if (von === nach || !ORTE.includes(von) || !ORTE.includes(nach)) return null
  if (von === fantastiphos[0][0] && nach === fantastiphos[1][0] || von === 'rombus' && nach === 'kisskat') return { art: 'hof', rast: { ...FEUER } }
  if ([berghallTour, koepenicker].some(paar => paar.every(([r]) => r === von || r === nach))) return { art: 'treppe' }
  return { art: 'tuer' }
}

/** Zwei Stunden und zwölf Minuten am Himmel je gespielter Stunde.
 * Um sechs ist die fünfte Stunde vorbei. Mitternacht setzt nur die Anzeige zurück. */
export const tageslauf = sekunden => (19 + sekunden * 2.2 / 3600) % 24
const AUSBLICK = ['barn', 'elise-yard', 'waterbridge', 'sunrise']
const NACHBARN = new Map(ABENDE.flatMap(a => a.weg.slice(1).map(([raum], i) => [a.weg[i][0], raum])))

/** Nur für die nächste Tür würfeln. Für die Dämmerung Räume mit Ausblick
 * aufheben. Vorrang hat immer, wer in dieser Runde noch fehlt. */
export function ziel(von, besucht, los = Math.random, stunde = 19) {
  const frei = ORTE.filter(r => !besucht.includes(r) && weg(von, r))
  const daneben = NACHBARN.get(von)
  if (stunde >= 4.1 && stunde < 7.5) {
    const fenster = (stunde < 5 ? ['waterbridge', 'sunrise', 'barn', 'elise-yard'] : AUSBLICK).find(r => frei.includes(r))
    if (fenster) return fenster
  }
  const innen = frei.filter(r => !AUSBLICK.includes(r))
  const auswahl = innen.length && (stunde >= 19 || stunde < 4.1) ? innen : frei
  return auswahl.includes(daneben) ? daneben : auswahl[Math.floor(los() * auswahl.length)]
}

/** Nicht die schnellere Hand bekommt den längeren Abend. Es zählt, wie sie
 * sich seit der Ankunft hält. Vor dem Gipfel steht die Länge fest. */
export function minuten(hand, ankunft) {
  const zug = Math.max(-1, Math.min(1, (hand.tempo / ankunft - 1) * 2))
  const sicher = Math.max(-1, Math.min(1, (hand.genau - .935) * 16))
  return Math.round(29 + 3 * zug + 4 * sicher)
}

export const montag = ['Montag, zwölf Uhr.', 'Das war die letzte Platte.', 'Bis dann.']
