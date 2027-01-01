// Relative Pegel in dB. Die vorhandenen Stimmen behalten ihren Ort.
// Handwechsel und einzelne Kicks bewegen keinen Regler.
function weich(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
}

function bogen(t, ab, an, bis, aus) {
  return weich((t - ab) / (an - ab)) * weich((aus - t) / (aus - bis))
}

export function klang(q) {
  if (q?.raum !== 'waterbridge' || q.art !== 'fenster' ||
      (q.variante !== 1 && q.variante !== 2) ||
      !(q.seit > 0 && q.seit < 32 && q.staerke > 0)) {
    return { raum: 0, menge: 0, nah: 0 }
  }
  const t = q.seit, a = Math.min(1, q.staerke)
  if (q.variante === 1) {
    // Kielwasser. Erst weicht das Gespräch hinten. Die Gruppe rechts
    // verstummt erst, wenn die Welle das Glas erreicht, und spricht zuerst weiter.
    const ufer = .48 * bogen(t, 0, 5, 17, 29)
    const welle = .78 * bogen(t, 12, 16, 16.25, 20.5)
    return {
      raum: a * (ufer + welle),
      menge: -a * 1.85 * bogen(t, 1, 10, 18, 32),
      nah: -a * 4.55 * bogen(t, 6, 15.5, 17, 26)
    }
  }

  // Vom Glas an der Bar zum Nicken vorn. Die leisen Stimmen gewinnen
  // ihre Nähe vor allem durch Abstand zum Rest des Raums.
  const glas = bogen(t, 0, 5.5, 6.5, 13)
  const blick = bogen(t, 11, 16, 16.5, 20.5)
  const antwort = bogen(t, 17, 22, 23, 32)
  return {
    raum: -a * 2.15 * bogen(t, 6.5, 14.5, 17, 24),
    menge: -a * 3.35 * bogen(t, 7, 15.5, 16.5, 22),
    nah: a * (-1.9 * glas + .82 * blick - 1.45 * antwort)
  }
}
