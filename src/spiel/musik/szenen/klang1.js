// Relative Pegel in dB. Die drei Wege werden getrennt und jeweils nur
// einmal geregelt. Die Hand bestimmt im Licht die Seite, hier nur Tiefe.
function weich(t, a, b) {
  if (t <= a) return 0
  if (t >= b) return 1
  const x = (t - a) / (b - a)
  return x * x * (3 - 2 * x)
}

function bogen(t, a, b, c, d) {
  return weich(t, a, b) - weich(t, c, d)
}

export function klang(q) {
  const t = q?.seit
  if (!(t > 0 && t < 32 && q.staerke > 0) || (q.variante !== 1 && q.variante !== 2))
    return { raum: 0, menge: 0, nah: 0 }

  // Auf einer Drop-Eins erst den vorhandenen Einsatz ganz stehen lassen.
  const k = Math.min(1, q.staerke) * (q.art === 'eins' ? weich(t, 2, 6) : 1)
  let raum = 0, menge = 0, nah = 0
  if (q.raum === 'barn') {
    if (q.variante === 1) {
      // Wind im Papier. Die nächste Person kehrt vor der Menge zurück.
      // Der zweite Schwung der Lampions bleibt ganz ohne Klangakzent.
      menge = -3.35 * bogen(t, 1, 13, 16.75, 29.5)
      nah = -2.25 * bogen(t, 5, 11.5, 14.5, 20.25)
      raum = .85 * bogen(t, 13.75, 15.9, 16.2, 18.75)
    } else {
      // Die andere Kette. Eine einzelne Stimme bekommt bereits vier
      // Schläge vor dem hellsten Bild Platz. Keine zweite Spitze auf 16.
      raum = -2.45 * bogen(t, 2.5, 10.25, 16.5, 26)
      menge = -3.85 * bogen(t, 3.25, 11.5, 13.25, 23)
      nah = .95 * bogen(t, 10, 11.95, 12.45, 15.25)
    }
  } else if (q.raum === 'elise-yard') {
    if (q.variante === 1) {
      // Durchblick hinter den Köpfen. Bei +20 ist die Kulisse wieder
      // auf Normalpegel. Der getrennte Regen darf erst danach einsetzen.
      raum = -2.65 * bogen(t, 7.5, 14, 16, 20)
      nah = -4.15 * bogen(t, 4, 17.75, 22.25, 30)
      menge = -2.3 * bogen(t, 10.5, 19.25, 22, 27.5)
    } else {
      // Ruf aus der Diagonalen, dann ein einziger Weg von fern nach nah.
      raum = -1.9 * bogen(t, 1.5, 7.5, 12.25, 17.5)
      nah = -3.5 * bogen(t, .75, 7.25, 8.5, 15.75)
        + .68 * bogen(t, 14.5, 16.25, 16.75, 20.5)
      menge = .58 * bogen(t, 6, 8, 8.35, 10.75)
        - 2.8 * bogen(t, 9.5, 16.75, 19.5, 29.5)
    }
  }
  return { raum: k * raum || 0, menge: k * menge || 0, nah: k * nah || 0 }
}
