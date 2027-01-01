// Die Kamera blickt waagerecht. Die ersten 3,47 m des Streifens
// liegen vor dem oberen Bildrand. Bei 4,02 m beginnt der Weg im
// oberen Zehntel. Helligkeit, Farbe und Tempo bleiben die des Fingers.
export function bandpunkt(led, t) {
  led.touch(t.x, { kind: t.art, strength: t.kraft, colour: t.farbe, speed: t.tempo })
  if (!t.amBand || t.art !== 'point' || !(t.tempo > 0)) return
  // LedCanopy legt das soeben gespielte Ereignis hinten an. Der Punkt
  // startet regulär bei 0,40 m und legt pro Schlag t.tempo Meter zurück.
  // Nur seinen Weg vorziehen. Uhr, Nachleuchten und übrige Punkte bleiben
  // gleich. Die normale Entfernungsdämpfung reduziert auch diesen Punkt.
  const punkt = led._touches?.at(-1)
  if (punkt?.kind !== 0 || punkt.age !== 0) return
  punkt.age = 3.62 / t.tempo
  // Der Lichtkegel ist schmaler als eine LED-Spalte. Alle zehn Finger
  // behalten ihre Reihenfolge und treffen jeweils ein Spaltenzentrum.
  const raster = led.uniforms?.pitch?.value?.x
  if (raster > 0 && led.columns % 2 === 1) punkt.x = Math.round(punkt.x / raster) * raster
}
