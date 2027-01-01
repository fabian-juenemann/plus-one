function weich(x) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  return x * x * (3 - 2 * x)
}

function bogen(t, von, an, bis, aus) {
  return weich((t - von) / (an - von)) * weich((aus - t) / (aus - bis))
}

// Relative dB. Die Orte der Stimmen bleiben die der Aufnahme. Die
// letzte Hand lenkt das Licht, beide Ohren hören dieselbe Pegelfahrt.
export function klang(q) {
  const t = q?.seit, k = q?.staerke, v = q?.variante
  const ab = q?.art === 'eins' ? 4 : 0
  if (!(t > ab && t < 32 && k > 0 && k <= 1 && (v === 1 || v === 2)))
    return { raum: 0, menge: 0, nah: 0 }

  let raum = 0, menge = 0, nah = 0
  if (q.raum === 'kisskat' && v === 1) {
    // Eine Stimme in Griffweite. Die anderen kommen erst mit beiden Fächern.
    const platz = bogen(t, ab, 11.5, 16, 20.5)
    const vorn = bogen(t, 6, 12, 12.75, 17)
    const beide = bogen(t, 17, 20.5, 21, 28)
    raum = -3.4 * platz - 1.15 * beide
    menge = -2.35 * platz + .8 * beide
    nah = .95 * vorn + .25 * beide
  } else if (q.raum === 'kisskat' && v === 2) {
    // Die Leute am Pult treten zurück. Erst das Bild in der Tiefe,
    // dann antwortet jemand direkt vor dir, wenn das Licht zurückkommt.
    const tiefe = bogen(t, 5, 15.5, 17, 23)
    const hinten = bogen(t, 12, 16.25, 16.75, 21)
    const zurueck = bogen(t, 20, 24.25, 25, 32)
    raum = -2.8 * tiefe - 1.15 * zurueck
    menge = .75 * hinten - 1.35 * zurueck
    nah = -4.1 * tiefe + .85 * zurueck
  } else if (q.raum === 'elise-indoor' && v === 1) {
    // Am Rost lässt das Reden nach. Auf +24 finden beide Gruppen
    // denselben Schritt, erst danach kehrt die übrige Kulisse zurück.
    const rost = bogen(t, ab, 11.75, 13, 20)
    const schritt = bogen(t, 17.5, 24, 24.75, 32)
    raum = .4 * rost - 1.85 * schritt
    menge = -3.65 * rost + .6 * schritt
    nah = -2.55 * rost + .8 * schritt
  } else if (q.raum === 'elise-indoor' && v === 2) {
    // Die Lücke im Gespräch hält vom Rost bis zur Bar. Die Geräusche
    // der Bar werden erst unter dem Rost frei, ohne zweiten Pegelsprung.
    const luecke = bogen(t, 7, 19.5, 24.5, 32)
    const oben = bogen(t, 9.5, 19, 20, 25)
    const bar = bogen(t, 19.5, 24, 24.75, 31)
    raum = .85 * bar
    menge = -2.95 * luecke
    nah = -3.85 * oben + .55 * bar
  }
  return { raum: k * raum || 0, menge: k * menge || 0, nah: k * nah || 0 }
}
