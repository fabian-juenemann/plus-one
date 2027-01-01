import { boden } from '../bild/tanz.js'

// Bildschirmort auf Augenhöhe im letzten Bild. Film und Foto verwenden
// dieselbe Raumtiefe. Ein Platz außerhalb des Bildes hat keinen Ersatz.
export function bildort(buehne, m) {
  const c = buehne.kamera, t = m.tiefe
  if (!(t > 0)) return NaN
  if (!c) return .5 + m.x / t * (1333 / 1920)
  const v = c.matrixWorldInverse?.elements, p = c.projectionMatrix?.elements
  if (!v || !p) return NaN
  const platz = m.K?.U?.platz?.value
  const x = platz?.x ?? m.x
  const y = (platz?.y ?? (buehne.raum?.raum ? boden(buehne.raum, t) : 0)) +
    (platz?.w ?? 0) + 1.55 * (m.mass ?? 1)
  const a = v[0] * x + v[4] * y - v[8] * t + v[12]
  const b = v[1] * x + v[5] * y - v[9] * t + v[13]
  const d = v[2] * x + v[6] * y - v[10] * t + v[14]
  const w = p[3] * a + p[7] * b + p[11] * d + p[15]
  if (!(w > 0 && Math.abs(p[2] * a + p[6] * b + p[10] * d + p[14]) <= w &&
    Math.abs(p[1] * a + p[5] * b + p[9] * d + p[13]) < w)) return NaN
  const u = .5 + .5 * (p[0] * a + p[4] * b + p[8] * d + p[12]) / w
  return u > 0 && u < 1 ? u : NaN
}
