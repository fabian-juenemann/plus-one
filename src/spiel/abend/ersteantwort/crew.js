// Eine Person setzt für fast genau einen Schritt aus. tanze() in
// bild/filmleute.js bremst weich und nimmt den nächsten Schlag wieder mit.
// Keine Änderung an der Position im Film, den Lampen oder der Musikuhr.
const einsatz = new WeakMap()
const ruhig = m => m === 'ankommen' || m === 'klein' || m === 'groove'
const ort = m => .5 + m.x / m.tiefe * (1333 / 1920)
const hell = ({ value: v }) => .3 * v.x + .55 * v.y + .15 * v.z

export function sichtbar(M, T, grenze = 3.6) {
  const x = ort(T), U = T.K.U
  if (!(x > .18 && x < .82 && T.tiefe < grenze && U &&
    hell(U.lampeV) + .5 * (hell(U.lampeL) + hell(U.lampeR) + hell(U.lampeO)) > .003)) return false
  for (const m of M.leute)
    if (!m.film && !m.oben && m.auf > 0 && m.tiefe < T.tiefe - .15 && Math.abs(ort(m) - x) < .024) return false
  for (const a of M.film.T)
    if (a.m.auf > 0 && a.tiefe < T.tiefe - .15 && Math.abs(ort(a) - x) < .03) return false
  return true
}

export function frei(F, T, c) {
  if (!F.sichtbar || F.blitzTanz || F.vorEigen || F.ohr?.weg || F.freunde?.ab != null ||
      F.kenner?.ab != null || F.dachHand || F.wiedersehen || F.M.szenenBlick ||
      !T.K.flaeche.visible || !(T.m.auf > 0) || T.m.bildgast || T.plan || T.folge?.an ||
      T.klein || T.wart || T.tanz !== 'groove' && T.tanz !== 'lang' || T.f.tanz[T.tanz] !== c) return false
  for (const feier of F.feiern) if (feier.nr === T.nr) return false
  // Auch eine bereits ansteigende Hand soll im ursprünglichen Tempo bleiben.
  for (let k = 0; k <= 4; k++) {
    const b = Math.floor((T.ort + k / 4) * c.jeSchlag)
    const i = (b % c.bilder + c.bilder) % c.bilder
    if (!(c.hoch[i] - (c.kopf?.[i]?.[1] ?? c.koerper) < .16)) return false
  }
  return true
}

function aus(e) {
  if (e.F.szenenTempo === e.tempo) e.F.szenenTempo = null
  e.vorbei = true
}

// Vor gaeste.bild aufrufen. Bei jeder Sperre, Pause und Ende null geben.
// Die Regie bestimmt den einmaligen Beginn und die Freigabe des Lichtbilds.
export function crew(buehne, q) {
  const e = einsatz.get(buehne)
  const kstreet = q?.raum === 'kstreet'
  if (!q || !kstreet && q.raum !== 'globe' || buehne?.raum?.id !== q.raum ||
      !(q.seit > 0 && q.seit < 8 && q.staerke > 0 && q.staerke <= 1 && q.treffer > 0) ||
      q.hand !== 'l' && q.hand !== 'r') {
    if (e) { aus(e); einsatz.delete(buehne) }
    return
  }
  const M = buehne.menschen, F = M?.film
  // Vordere Laterne in K-Street. Im Globe die kurze Lücke am rechten Stabpaar.
  const ab = kstreet ? (q.hand === 'l' ? 1.25 : 3.25) : (q.hand === 'l' ? 1.05 : 4.20)
  const t = q.seit - ab
  if (e) {
    if (!e.vorbei && (F !== e.F || F.szenenTempo !== e.tempo || F.d?.id !== q.raum ||
        ab !== e.ab || t < e.t || t - e.t >= .5 || t >= (kstreet ? 1.5 : 1.625) ||
        q.staerke < .3 || !ruhig(F.moment) || !F.T.includes(e.T) || !frei(F, e.T, e.c))) aus(e)
    e.t = t
    return
  }
  if (!(t >= 0 && t < .375 && q.staerke >= .4) || F?.d?.id !== q.raum || !ruhig(F.moment) ||
      F.szenenTempo || F.M !== M) return
  const T = F.T.find(a => a.figur === (kstreet ? 'kette' : 'locke'))
  const c = T?.f.tanz[T.tanz]
  if (!c?.hoch || !frei(F, T, c) || !sichtbar(M, T)) return
  const jetzt = { F, T, c, t, ab, tempo, vorbei: false }
  function tempo(gast, normal, moment) {
    if (gast !== T || jetzt.vorbei) return normal
    if (normal !== 1 || !ruhig(moment) || !frei(F, T, c)) { aus(jetzt); return normal }
    return kstreet ? .33 : .38
  }
  einsatz.set(buehne, jetzt)
  F.szenenTempo = tempo
}
