// Relative dB. Pro Gruppe nur ein weiter Rückzug mit weichen Anschlüssen.
// Die ersten acht Schläge bleiben für die Jalousien und den ersten Jubel frei.
function weich(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
}

function bogen(t, ab, tief, bis, ende) {
  return weich((t - ab) / (tief - ab)) * weich((ende - t) / (ende - bis))
}

export function klang(q) {
  const t = q?.seit
  if (q?.raum !== 'sunrise' || (q.variante !== 1 && q.variante !== 2) ||
      !Number.isFinite(t) || t <= 8 || t >= 32 ||
      !Number.isFinite(q.staerke) || q.staerke <= 0) {
    return { raum: 0, menge: 0, nah: 0 }
  }
  const k = Math.min(1, q.staerke) * (q.art === 'eins' ? .78 : 1)
  if (q.variante === 1) {
    // Der dritte Anschlag verhallt. Auf +24 öffnet sich die Kulisse hinten.
    // Auf +26 kommen die Menschen am Pult kurz vor die breite Gruppe.
    return {
      raum: 0 - k * 2.1 * bogen(t, 12, 19.5, 21, 24),
      menge: 0 - k * 4.2 * bogen(t, 8, 20.5, 23, 31.5),
      nah: k * (.7 * bogen(t, 24.5, 26, 26.25, 28.5) -
        3.1 * bogen(t, 10, 19, 23.5, 26))
    }
  }
  // Unter dem Wolkenschatten rücken die Stimmen weg. Die Eins auf +16
  // bleibt frei. Erst danach kehrt die Breite zurück, ganz zuletzt die Nähe.
  return {
    raum: 0 - k * 1.65 * bogen(t, 10, 15, 17.5, 26),
    menge: 0 - k * 4.65 * bogen(t, 8, 14.5, 16.75, 23.5),
    nah: 0 - k * 3.8 * bogen(t, 9.5, 15.5, 19, 30)
  }
}
