import { bildort } from '../sicht.js'

const weich = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)

// Kein Filmwechsel. Unter der Uhr steht Mina im laufenden Tanz.
// Die Schulter bleibt frei. Im Groove gehört das Glas ihrem späteren Griff.
function unterDerUhr(B, s) {
  const M = B.menschen, F = M?.film
  if (B.raum?.id !== 'housegarden' || !F?.sichtbar || F.d?.id !== 'housegarden' ||
      F.blitzTanz || F.vorEigen || F.szenenTempo || M.szenenBlick ||
      !(s >= F.schlag && s - F.schlag < .5)) return false
  const T = F.T.find(t => t.figur === 'pink')
  if (!T || T.kehr !== 1 || T.f?.name !== 'pink' || !T.K?.flaeche?.visible ||
      !(T.m?.auf > 0 && Math.abs(T.tiefe - 3.45) < .5 && Number.isFinite(T.ort))) return false
  const x = bildort(B, T)
  if (!(Math.abs(x - .345) < .05)) return false
  const davor = m => m.tiefe < T.tiefe - .12 && Math.abs(bildort(B, m) - x) < .055
  for (const m of M.leute) if (!m.film && !m.oben && m.auf > 0 && davor(m)) return false
  for (const t of F.T) if (t !== T && t.m.auf > 0 && davor(t)) return false
  return true
}

function warm(r, i, wert, schwelle) {
  const k = 1 + wert / Math.max(schwelle, r[i], r[i + 1], r[i + 2])
  r[i] *= k
  r[i + 1] *= k
  r[i + 2] *= k
}

// Der frühe Takt gehört den Tasten. Die Antwort erreicht die andere
// Seite auf dem letzten halben Schlag bis +1,5. Kein zusätzliches Sample.
export function klopfen(B, L, s, q) {
  const z = L.zustand, t = q.seit
  if (z.moment !== 'ankommen' || s >= z.tausch?.ab && s < z.tausch.schlag ||
      !unterDerUhr(B, s)) return false
  for (const name of ['dunkel', 'still', 'augen_zu']) {
    const w = z.wirkung?.get(name)
    if (w?.staerke > 0 && s >= w.schlag && s - w.schlag <= 8) return false
  }
  const r = L.roh
  const u = 3 * L.gruppen.findIndex(g => g.name === 'wand')
  const l = 3 * L.gruppen.findIndex(g => g.name === 'stehlampen')
  if (!(u >= 0 && l >= 0 && r[u] > .003 && r[l] > .01)) return false
  const k = (z.sanft === false ? 1 : .72) * q.staerke
  const dann = weich((t - q.wende) / (q.ziel - q.wende))
  const erst = 1 - .86 * weich((t - q.wende - .06) / 1.26)
  // Nur die bestehende Ockerwand und die beiden Lampenschirme.
  // Rechts endet der Weg an Minas Haar, links in der Tiefe der Sofaecke.
  warm(r, u, .23 * k * (q.hand === 'l' ? erst : dann), .065)
  warm(r, l, .24 * k * (q.hand === 'l' ? dann : erst), .28)
  return true
}
