// Hinweise sind Teil der Bedienung. Nur der zu schreibende Satz darf
// der ausdrücklich gewählten Übungssprache folgen.
export async function einfuehrungFuer(holeText, lies, pfad, menuePfad) {
  async function lade(p) {
    try { return lies(await holeText(p)) } catch { return lies('') }
  }
  if (pfad === menuePfad) return lade(pfad)
  const [ueben, lesen] = await Promise.all([lade(pfad), lade(menuePfad)])
  const uebergaben = {}
  for (const [name, ablauf] of Object.entries(ueben.uebergaben)) {
    const satz = lesen.uebergaben[name] ?? []
    // Bei einer fehlenden Übersetzung keinen fremdsprachigen Ersatz zeigen.
    // Eine Übungszeile bleibt auch dann genau die ursprüngliche.
    uebergaben[name] = ablauf.flatMap((zeile, i) => zeile.art === 'tippt' ? [zeile] :
      satz[i]?.art === 'sagt' ? [satz[i]] : [])
  }
  return { einmal: lesen.einmal, uebergaben }
}
