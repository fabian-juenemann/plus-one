/**
 * Verbindet den Lernweg mit der Nacht: Wechselt jemand zwischen Lernen und allen Tasten, stimmt schon die nächste Zeile,
 * nicht erst die übernächste, die als Vorschau schon dasteht. Und wer langsam schreibt, hat seinen ersten Drop trotzdem in den ersten drei Minuten.
 */
import { satz } from '../sprachen/aktiv.js'

/** Hier steht eine Folge auf der Tafel, die ein Ziel hat. Sie bleibt und wird nur neu verteilt: was der Spieler schreibt und was die Nacht schenkt. */
const FOLGE = ['einlass', 'aufbau', 'halt', 'break', 'uebergang']
/** @param {{bus, regie, kern, spieler?:import('./spieler.js').Spieler}} o  nach der Regie und nach dem Spieler rufen. Das Tempo kommt vom Spieler (spieler.js), nach jedem Wort neu: Wer mit zwanzig Anschlägen beginnt, wartete sonst eine Minute auf die erste kürzere Zeile */
export function verbinde({ bus, regie, kern, spieler = null }) {
  const tempo = () => spieler?.tempo ?? (kern.tempo || 160)
  if (spieler || kern.eingestuft) regie.anschlaege = tempo()
  if (spieler) bus.hoere('wort', () => { regie.anschlaege = tempo() })
  bus.hoere('lernweg', () => { regie.anschlaege = tempo(); if (FOLGE.includes(regie.moment)) for (const z of regie.schlange) { if (!z.probe && !z.klopfen) Object.assign(z, kern.fasse(z)) } else regie.schlange.length = 0 })
  bus.hoere('zeile', e => {
    regie.anschlaege = tempo()
    if (e.zeile?.probe && !e.zeile.mehr && kern.lernt && regie.stueckNr === 0) { // Eröffnung ohne Umweg: ankommen, Aufbau, Drop. Der Aufbau nimmt Kick und Bass selbst weg
      regie.ablauf = regie.ablauf.filter((m, i) => i <= regie.stelle || !['groove', 'break'].includes(m)); regie.bogen = { ...regie.bogen, aufbau: { zeichen: 26 }, rollen: { takte: 16, zeilen: tempo() < 60 ? 1 : 2 } }
    }
  })
}
/**
 * Die Wörter der Pause: immer das, was gerade nicht gilt. Beide wirken sofort, gefragt wird nicht.
 * @param {Record<string,()=>string|void>} worte wird geändert, das Schlusswort bleibt hinten
 */
export function lernworte(worte, { kern, vorrat }) {
  const { schluss } = worte; delete worte.alles; delete worte.lernen; delete worte.schluss
  const stelle = (weg, antwort) => () => { vorrat.stelleWeg(weg); lernworte(worte, { kern, vorrat }); return antwort }
  if (kern.weg === 'lernt' || vorrat.kurs?.an) worte.alles = stelle('frei', satz('alle tasten offen'))
  else worte.lernen = stelle('lernt', satz('zehn finger'))
  if (schluss) worte.schluss = schluss; return worte
}
