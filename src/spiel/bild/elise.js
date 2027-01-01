/** Die Eins am Ohr. Die Ankündigung kann im letzten halben Schlag schon fehlen.
 * Das gemerkte Ziel gilt nur im Halt. Ein später Einstieg holt nichts nach. */
export function eliseEins(raum, z, ziel) {
  if (raum !== 'elise-indoor' || z.art === 'frei' || z.vier || z.getragen || z.schlaglicht) return null
  const halt = z.moment === 'halt'
  if (!halt && z.moment !== 'drop' && !(z.moment === 'rollen' && z.zweiter)) return null
  const ab = halt ? ziel : z.leuteSeit
  if (!Number.isFinite(ab)) return null
  const t = z.schlag - ab
  return t >= -.75 && t < 4 ? t : null
}

// Gewicht aufnehmen und langsamer wieder hochkommen. Am Rand ruhen beide Enden.
function druck(t, tief, ende) {
  if (t <= 0 || t >= ende) return 0
  const x = t < tief ? t / tief : (ende - t) / (ende - tief)
  return x * x * (3 - 2 * x)
}

/** Filmmaße in Metern. Vorher Gewicht aufs Standbein, dann in die Knie.
 * Zopf und Großer lösen sich zu ihren vorhandenen Armgesten bei +1 und +2,5.
 * Nur der Vektor des aktuellen Bildes wird verändert, nie Atem oder Filmzeit. */
export function eliseVorn(ort, figur, t) {
  let last, seite
  if (figur === 'pink') {
    last = druck(t, .21, .71) + .55 * druck(t - 1.94, .29, .92)
    seite = .024
  } else if (figur === 'zopf') {
    last = .91 * druck(t - .09, .27, .88) + .65 * druck(t - 1, .24, .74)
    seite = -.032
  } else if (figur === 'grosser') {
    last = .68 * druck(t - .18, .34, 1.06) + druck(t - 1.76, .27, .75)
    seite = .021
  } else return
  const vor = figur === 'pink' ? .75 : figur === 'zopf' ? .54 : .4
  ort.x += seite * (last - .65 * druck(t + vor, vor * .59, vor))
  ort.y -= .058 * last
}

/** Dazwischen antwortet die zweite Reihe. Manche bleiben beim ersten Akzent.
 * phase, eifer und art sind für jeden Gast schon beim Einlass festgelegt. */
export function eliseDahinter(m, t, flug, bewegung) {
  const d = t - .1 * m.phase - .036 * Math.max(0, m.tiefe - 3) - (m.art === 3 ? 1 : 0)
  const nach = m.art === 0 ? 0 : .61 * druck(d - (m.art === 1 ? 1 : 2), .2, .58)
  const boden = Math.max(0, Math.min(1, 1 - flug / .075))
  const last = boden * (.51 + .4 * m.eifer) * (druck(d, .16 + .08 * m.phase, .66) + nach)
  bewegung[1] -= .049 * last
  bewegung[6] += .069 * last
  bewegung[9] += .024 * last
}
