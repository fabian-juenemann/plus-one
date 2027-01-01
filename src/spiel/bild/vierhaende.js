import { haelt } from './fluss.js'
import { klatschen } from './bewegung.js'

const kurz = a => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI
const winkel = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0])
const distanz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const weich = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)

/** Einmal beim Besetzen. Zwei Glieder vom Schultergelenk zur Hand.
 * Der Ellbogen bleibt außen. Die gemessenen Drehgrenzen des Fotos gelten
 * auch für die Auswahl. Die Körper haben dabei weiter ihren eigenen Tanz. */
function ziel(p, y, breite) {
  const G = p.gelenke, arme = []
  let fehler = 0, innen = 0
  for (const seite of ['l', 'r']) {
    const a = G['schulter_' + seite], b = G['ellbogen_' + seite], c = G['hand_' + seite]
    const r = Math.sign(a[0] - G.hals[0]) || 1, u = distanz(a, b), v = distanz(b, c)
    if (u < .06 || v < .06 || c[1] < a[1]) return null
    const d = [G.scheitel[0] + r * breite, y], w = distanz(a, d)
    const knick = Math.acos(Math.max(-1, Math.min(1, (w * w - u * u - v * v) / (2 * u * v)))) * r
    const oben = winkel(a, d) - Math.atan2(v * Math.sin(knick), u + v * Math.cos(knick))
    const i = arme.length, o = kurz(oben - winkel(a, b)), k = kurz(knick - winkel(b, c) + winkel(a, b))
    arme.push(o, k)
    const x = winkel(a, b) + haelt(p, i, o), z = winkel(b, c) + x - winkel(a, b) + haelt(p, i + 1, k)
    innen += Math.max(0, -r * Math.cos(z)) * .5
    fehler += Math.hypot(a[0] + u * Math.cos(x) + v * Math.cos(z) - d[0], a[1] + u * Math.sin(x) + v * Math.sin(z) - d[1])
  }
  return { arme, fehler, innen }
}

const haltungen = new WeakMap()
function haltung(m, P) {
  if (haltungen.has(m.je)) return haltungen.get(m.je)
  let beste = null
  for (const pose of m.je.hoch) {
    const p = P[pose], y = p.gelenke.scheitel[1] + .065 + .095 * (m.samen * .618 % 1)
    // Das Netz endet am Handgelenk. Bei senkrechten Unterarmen müssen die
    // Gelenke näher zusammen als bei einwärts gerichteten Handflächen.
    const probe = ziel(p, y, .075)
    if (!probe) continue
    const zu = ziel(p, y, .025 + .079 * probe.innen)
    const auf = ziel(p, y - .045, .23 + .09 * (m.samen * .374 % 1))
    const fehler = zu.fehler + .12 * auf.fehler
    if (!beste || fehler < beste.fehler) beste = { pose, fehler, zu: zu.arme, auf: auf.arme }
  }
  haltungen.set(m.je, beste)
  return beste
}

/** Beim Laden des Raums rechnen. Wenn später jemand im Dunkeln den Platz
 * wechselt, kommt mit den neuen Fotos auch eine neue Kennung m.je. */
export function bereiteHaende(leute, P) {
  for (const m of leute) if (m.tiefe <= 10 && m.je.hoch.length) haltung(m, P)
}

/** Die Filmfiguren tanzen durch. Dazwischen stehen die, die beide Arme
 * frei haben. Jeweils der vorderste freie Platz in einem anderen Bildteil.
 * Der Ton liest die Plätze aus derselben Partitur beim Planen der Klatscher. */
export function besetze(v, leute, P) {
  const frei = [], besetzt = new Map()
  for (const m of leute) {
    if (!m.auf || m.film || m.tiefe > 10 || !m.je.hoch.length) continue
    const pan = m.x / m.tiefe * 1333 / 960
    if (Math.abs(pan) > .91) continue
    const q = haltung(m, P)
    if (q) frei.push({ ...q, m, pan })
  }
  for (const h of v.haende) {
    let best = null, min = Infinity
    for (const a of frei) {
      if (besetzt.has(a.m)) continue
      const hinten = Math.max(0, a.m.tiefe - 5)
      let kosten = a.fehler * 2.8 + .08 * a.m.tiefe + .45 * hinten + 1.65 * Math.abs(a.pan - h.pan)
      for (const b of besetzt.values()) if (Math.abs(a.pan - b.pan) < .14) kosten += 2
      if (kosten < min) { min = kosten; best = a }
    }
    if (!best) break
    const { m, pan } = best
    Object.assign(h, { pan, tiefe: Math.max(0, Math.min(.65, (m.tiefe - 2.6) / 10)), wer: m.samen })
    besetzt.set(m, { ...best, h, blick: m.blick ?? m.spiegel, arme: [0, 0, 0, 0], ruhe: 0, fest: true, kontakt: {} })
  }
  // Ein später nachgeladener 3D-Tänzer kann einen Platz belegen. In einer
  // dünnen Reihe schweigt die fünfte Hand, statt aus dem Nichts zu kommen.
  if (besetzt.size < v.haende.length) v.schlaege = v.schlaege.filter(e => e.i < besetzt.size)
  return besetzt
}

/** Kein zweiter Metronomlauf für die Hände. Bei ausgelassenen Schlägen
 * bleiben sie offen. Nur die Hände der letzten Person finden sich noch einmal. */
export function fuehreVier(q, s, takt) {
  if (!q) return null
  const L = q.h.schlaege
  if (s < L[0] - 1.94 || s > L.at(-1) + 1.05) return null
  let d = Infinity
  for (let i = 0; i < L.length; i++) if (Math.abs(s - L[i]) < Math.abs(d)) d = s - L[i]
  const a = klatschen(d, { takt, jeder: 32, auf: 0 }, q.kontakt)
  const o = a.zusammen ? 0 : Math.min(1, a.abstand / .398)
  const k = weich((s - L[0] + 1.65) / .95) * weich((L.at(-1) + 1.05 - s) / .63)
  for (let j = 0; j < 4; j++) q.arme[j] = k * (q.zu[j] + (q.auf[j] - q.zu[j]) * o)
  return q
}
