import { RAEUME } from '../raumliste.js'

// Der alte Einzelraumplan bleibt für die v1-Dateien und fürs freie Spiel erhalten.
const dauer = new Map(RAEUME.map(r => [r.raum, r.raum === 'barn' ? 20 : Math.max(20, Math.min(30, r.minuten))]))
export const setminuten = raum => dauer.get(raum) ?? 20

export function setzeit(nacht) {
  const minuten = setminuten(nacht.hier.raum), ziel = minuten * 60, gespielt = nacht.imRaum
  const r = nacht.regie, letzte = !!r.letzte, fertig = !!nacht.abschluss
  let rest = Math.max(0, ziel - gespielt)
  if (letzte && !fertig) {
    // Bis zur letzten Textzeile bleibt es eine Prognose. Danach gilt der
    // wirkliche Puffer bis zur letzten Hand, einschließlich Nachhall.
    const schlag = nacht.uhr.schlagAmOhr(), bis = nacht.ausklang?.fertig
    let text = Math.max(schlag, r.geplant?.schlag ?? (r.seit ?? schlag) + 4 * (r.eintrag?.takte ?? 0))
    if (r.moment !== 'ausklang' && bis == null) {
      for (const name of r.ablauf?.slice(r.stelle+1) ?? []) {
        if (name === 'uebergang') break
        const art = name.split('.')[0]
        text += 4 * (r.bogen?.[name]?.takte ?? r.bogen?.[art]?.takte ?? (art === 'aufbau' ? 12 : 0))
      }
      text += 96
    }
    const sekunden = nacht.uhr.zeitFuer(bis ?? (text + 89)) - nacht.uhr.zeitFuer(schlag)
    rest = Math.max(bis != null || !r.setziel ? 0 : rest, sekunden)
  }
  return { minuten, gespielt, ziel, rest: fertig ? 0 : rest, letzte, fertig }
}
