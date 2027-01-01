import { MARKEN } from '../kern/plattenende.js'

// Im Set bezeichnet der letzte Ton das wirkliche Ende der geladenen
// Spuren. Für die eingemessenen Globe-Platten gilt der musikalische Rand.
export function letzterTon(ton, ab, zeit) {
  const k = ton.mischer.vorn, d = k.deck, s = d.stueck
  if (!zeit || !d.laeuft || !s?.puffer || !(s.bpm > 0) || !Number.isFinite(s.erster)) return false
  const spuren = ['schlagzeug', 'bass', 'rest', 'stimme'].map(n => s.puffer[n]?.duration).filter(Number.isFinite)
  const dauer = Math.max(...spuren)
  const m = MARKEN[s.id]
  const marke = m && Math.abs(m.dauer - dauer) < .1 && m.bpm === s.bpm && Math.abs(m.erster - s.erster) < .01
  let ende = ((marke ? m.bis : dauer) - s.erster) * s.bpm / 240
  if (!(ende >= 16) || !Number.isFinite(ende)) return false
  // Ein langer leerer Dateirand zählt nicht als gespielte Musik. Nur
  // gemessene, durchgehend leere Takte hinter dem letzten Klang auslassen.
  const pegel = Object.values(s.pegelJeTakt ?? {}).filter(p => p?.length)
  let rand = Math.floor(ende)
  if (!marke && pegel.length >= 3 && pegel.every(p => p.length >= rand && p.length <= rand + 1)) {
    while (rand > 16 && pegel.every(p => Number.isFinite(p[rand-1]) && p[rand-1] < -55)) rand--
    if (ende - rand > 2 && pegel.every(p => p.length === Math.floor(ende) || p.at(-1) < -55)) ende = rand + .5
  }
  const hier = d.taktBei(ab)
  const bleibt = ende - hier >= 16 && ende - hier < 24 && !(d.laeufe.at(-1)?.ab > ab)
  const takt = bleibt ? hier : Math.floor(ende / 8) * 8 - 16
  ton.kreis = ton.ziel = null
  ton.einsaetze = []
  ton.grenze = Infinity
  d.schleife(null)
  if (!bleibt) d.springe(ab, takt)
  k.offen(ab, 2)
  k.pegel.auf(1, ab, 2)
  const letzter = ab + 4 * (ende - takt)
  // Nur den äußersten Sample-Rand sichern. Keine neue Bass- oder Pegelfahrt.
  k.pegel.auf(0, letzter - .025, .025)
  Object.assign(zeit, { letzter, applaus: letzter + 1, fertig: letzter + 25,
    gespielt: d.laeufe.at(-1)?.quellen?.length > 0 })
  return true
}
