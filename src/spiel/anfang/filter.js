/** Kurz vor der Eins öffnet erst das Pult. Die Finger haben danach
 * immer Vorrang vor den angesetzten Reglerpunkten. */
export function oeffne(k, uhr, schlag, eingang) {
  const dauer = .47 * uhr.bpmBei(schlag) / 60
  k.tiefpass.auf(155, schlag - .03)
  k.tiefpass.auf(k.auf, schlag, dauer)
  if (eingang) k.pegel.auf(.5, schlag, dauer)
}
