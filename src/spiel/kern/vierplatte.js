import { eigenerBass } from './boegen.js'

// Gesangsstellen aus der Tonregie. Die meisten Rombus-Platten haben keine
// getrennte Stimmspur. puls.stimme ist dann der Rest, kein Gesangsdetektor.
export const GESANG = { 'ai-chous': [16, 20], 'cheese-burger': [32, 38], zweitausend: [28, 33], prav: [173, 177], purgatory: [132, 136] }
const achtzig = v => [...v].sort((a, b) => a - b)[Math.floor(v.length * .8)]
const wert = (v, i) => typeof v === 'string' ? parseInt(v[i], 16) : v[i]

/** Anfang eines durchgehenden Fensters, null heißt warten. Takte der Platte
 * zählen ab null. Die Eins nach der Lücke ist der 13. Takt des Fensters.
 * fliesst misst die Eignung zum Durchlaufen, pegelJeTakt die beiden
 * getrennten Spuren in dB. puls löst jeden Takt in 16 Sechzehntel auf. */
export function vierStelle(s, puls) {
  const p = s?.pegelJeTakt
  if (!s?.raeume?.includes('rombus') || !Number.isInteger(s.takte) || !Number.isFinite(s.groove ?? 0) ||
      !(s.fliesst >= .45) || !p?.schlagzeug?.length || !p.bass?.length ||
      !eigenerBass(s) || !puls?.kick?.length || !puls.klatsche?.length || !puls.bass?.length || (puls.id && puls.id !== s.id)) return null
  const k = achtzig(p.schlagzeug), b = achtzig(p.bass), stimme = puls.hatStimme || puls.stimmspur === 'stimme'
  const g = GESANG[s.id], ende = Math.min(s.takte - 8, s.ausstieg ?? s.takte, p.schlagzeug.length, p.bass.length)
  let beste = null, max = -Infinity
  for (let t = Math.max(0, Math.ceil((s.groove ?? 0) / 4) * 4); t + 20 <= ende; t += 4) {
    if (g && t < g[1] && t + 20 > g[0]) continue
    // Keine Silbe an den beiden Schnitten oder beim Anspringen der Stelle.
    if (stimme && (!puls.stimme?.length || [t, t + 8, t + 12, t + 20].some(x => {
      for (let j = Math.max(0, x * 16 - 8); j < x * 16 + 8; j++) if (!(wert(puls.stimme, j) <= 2)) return true
      return false
    }))) continue
    const eins = (t + 12) * 16
    if (!(wert(puls.kick, eins) >= 12 && p.schlagzeug[t + 12] >= k - 3 && p.bass[t + 12] >= b - 5 &&
      Math.max(...[0, 1, 2, 3].map(i => wert(puls.bass, eins + i))) >= 7)) continue
    let gut = true, schlaege = 0, staerke = 0
    for (let n = 0; n < 20; n++) {
      if (n >= 8 && n < 12) continue
      const j = t + n
      if (!(p.schlagzeug[j] >= k - 6 && p.bass[j] >= b - 9 && wert(puls.kick, j * 16) >= 7)) { gut = false; break }
      for (const i of [4, 12]) {
        const h = wert(puls.klatsche, j * 16 + i)
        if (h >= 7) schlaege++
        staerke += h
      }
    }
    if (!gut || schlaege < 28) continue
    // Bei ähnlich festem Backbeat bleibt der Höhepunkt für den eigenen Drop.
    const guete = schlaege + staerke / 32 + wert(puls.kick, eins) - (t + 20 > s.hoehepunkt ? 4 : 0)
    if (guete > max) { beste = t; max = guete }
  }
  return beste
}
