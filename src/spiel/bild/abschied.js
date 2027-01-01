import { besetze, fuehreVier } from './vierhaende.js'

// Dieselbe Uhr wie für die letzte Platte. Die endgültigen Werte werden erst
// nach dem Deckwechsel gesetzt, deshalb das Objekt bis zum Bild behalten.
export function setzeichen(z, e) {
  z.schlussSet = e.nach === 'ausklang' && e.schlussSet === true
  z.setende = e.nach === 'ende' ? e.setende : undefined
}

export function seitApplaus(z, s) {
  const q = z.setende
  if (z.moment !== 'ende' || !q || z.vier || z.getragen ||
      !Number.isFinite(s) || !Number.isFinite(q.letzter) || !Number.isFinite(q.applaus) ||
      !Number.isFinite(q.fertig) || Math.abs(q.applaus - q.letzter - 1) > .001 ||
      Math.abs(q.fertig - q.applaus - 24) > .001 || s < q.applaus || s >= q.fertig) return null
  return s - q.applaus
}

// Der Abgang beginnt schon im Ausklang. Nur für den letzten Auftritt bleiben
// die drei Freunde bis zum Abspann am Pult. In den Clubs gehen die Äußeren.
const barn = new Map([
  ['pink', [0, 5.3]], ['glanz', [.85, 6.7]], ['blaumann', [2.6, 8.3]], ['locke', [4.6, 10.1]]
])
export function gaesteAmAusgang(z, id, filme) {
  if (id !== 'barn' || !(z.moment === 'ausklang' && z.schlussSet ||
      z.moment === 'ende' && z.setende)) return filme
  return filme?.filter(T => T.figur === 'locke' || !barn.has(T.figur))
}

const club = [[2.6, 9.2], [0, 5.5], [.85, 6.9], [7.6, 14.3], [4.1, 10.2], [9, 15]]
export function filmDank(T, id, t) {
  if (t == null || !(T.m.auf > 0) || T.m.abgereist) return
  const nachbar = id === 'barn' && T.figur === 'blaumann' && t >= 17.8
  const w = nachbar ? [17.8, 20.7] : id === 'barn' ? barn.get(T.figur) : club[T.nr]
  if (!w || t < w[0] || t >= w[1]) return
  const c = T.f.tanz
  if (!c.arme && (!c.drop || c.drop === c.groove)) return
  // Die eingebauten Übergänge prüfen Kopf und Umriss und suchen im
  // vorhandenen Film selbst die nächste Hand. Kein Sprung im laufenden Clip.
  return { wort: 'haende', getan: true }
}

// Nur wirklich geplante Handkontakte aus der Tonregie. Die drei
// Filmfiguren auf der Wiese behalten die eigene Bewegung ihrer Aufnahmen.
export function handfolge(q, id) {
  const reihe = new Map()
  for (const e of q.haende ?? []) {
    if (e.art !== 'klatscher' || !Number.isFinite(e.pan) || Math.abs(e.pan) > 1 ||
        !Number.isFinite(e.seit) || e.seit < 0 || e.seit > 21.4) continue
    if (id === 'barn' && [.108, -.136, .706].some(x => Math.abs(e.pan - x) < .01)) continue
    if (!reihe.has(e.pan)) reihe.set(e.pan, { pan: e.pan, schlaege: [] })
    reihe.get(e.pan).schlaege.push(q.applaus + e.seit)
  }
  const haende = [...reihe.values()]
  for (const h of haende) h.schlaege.sort((a, b) => a - b)
  return haende.sort((a, b) => a.schlaege[0] - b.schlaege[0])
}

const frei = m => !m.film && !m.bildgast && m.auf > 0 && !m.abgereist && !m.oben && m.je?.hoch?.length
const pan = m => m.x / m.tiefe * 1333 / 960

export class Schlussreihe {
  plane(z, s, id, leute, P) {
    const t = seitApplaus(z, s)
    if (t == null) {
      this.q = this.leute = this.plan = this.blicke = null
      return null
    }
    const q = z.setende
    if (this.q !== q || this.ab !== q.applaus || this.leute !== leute || this.id !== id || this.anzahl !== q.haende?.length) {
      this.q = q
      this.ab = q.applaus
      this.anzahl = q.haende?.length
      this.id = id
      this.leute = leute
      const plaetze = leute.filter(m => frei(m) && !leute.some(a =>
        a !== m && a.auf > 0 && a.tiefe < m.tiefe - .2 && Math.abs(pan(a) - pan(m)) < .067))
      const haende = handfolge(q, id)
      this.plan = besetze({ haende, schlaege: [] }, plaetze, P)
      for (const [m, a] of this.plan) if (a.fehler > .15) this.plan.delete(m)
      this.blicke = new Map()
      for (const m of leute) {
        if (m.film || m.bildgast || m.oben || !(m.auf > 0) || m.tiefe > 6.6 || this.plan.has(m)) continue
        const pose = m.je?.froh?.[0] ?? m.je?.strahl?.[0] ?? m.je?.blick?.[0]
        if (pose == null || !P[pose] || P[pose].ruecken) continue
        const i = this.blicke.size
        const ab = id === 'barn' ? [1.32, 6.8, 15.6][i] : [1, 2.92, 5.36, 7.78, 11.3, 14.8][i]
        if (ab == null) break
        this.blicke.set(m, { ab, pose })
      }
    }
    this.t = t
    return this
  }
  hand(m, s, takt) {
    return frei(m) ? fuehreVier(this.plan.get(m), s, takt) : null
  }
  blick(m) {
    const b = this.blicke.get(m)
    if (b && !m.film && !m.abgereist && m.auf > 0 && this.t >= b.ab && this.t < b.ab + 5.1) return b.pose
  }
}
