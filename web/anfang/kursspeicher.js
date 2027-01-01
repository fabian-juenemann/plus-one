/** Der Kurs gehört zur gewählten Person und Tastatur. Ein geretteter Stand
 * darf weder beim Namenswechsel noch bei einem Lesefehler verloren gehen. */
import { standPfad, trenne } from '../kern/gastwerte.js'

export const kursDatei = layout => layout === 'us' ? 'grundkurs-us' : 'grundkurs'

export async function kursAblage(a, layout) {
  const id = a.wer?.id, datei = kursDatei(layout)
  const aktiv = () => !!id && a.wer?.id === id && !a.ohneStand
  const lesbar = aktiv()
  const stand = lesbar ? await a.lies(datei, id).catch(() => undefined) : undefined
  const gueltig = stand !== undefined && aktiv()
  let letzter = JSON.stringify(stand), nummer = 0
  const ablage = {
    stand: gueltig ? stand : undefined, lokal: gueltig,
    sichere(neu, begleitet = neu.begleitet) {
      const daten = { ...neu, begleitet: !!begleitet }
      const neuText = JSON.stringify(daten)
      ablage.stand = daten
      if (!gueltig || !aktiv()) { ablage.lokal = false; return a.schreiben }
      if (letzter === neuText) return a.schreiben
      const nr = ++nummer
      letzter = neuText
      a.schreiben = a.schreiben.catch(() => {}).then(async () => {
        if (nr !== nummer) return
        if (!aktiv()) { ablage.lokal = false; letzter = null; return }
        await a.frage('/' + standPfad(datei, id), daten, 'text')
        if (nr === nummer) ablage.lokal = aktiv()
      }).catch(() => {
        if (nr !== nummer) return
        ablage.lokal = false
        letzter = null
      })
      return a.schreiben
    }
  }
  return ablage
}

/** Nur nach „Übernehmen“. Weder eine missglückte Messung noch ein
 * zweiter Kopfhörer darf die Einstellung für den ersten verdrängen. */
export async function uebernimm(a, ergebnis) {
  const { weg, versatz, zahl } = ergebnis ?? {}
  if (!['funk', 'kabel'].includes(weg) || !Number.isFinite(versatz) ||
      versatz < 0 || !Number.isInteger(zahl) || zahl < 5) return false
  const wert = (Math.round(versatz * 1000) / 1000) || 0
  if (wert >= .45) return false
  const id = a.wer?.id
  if (!id || a.ohneStand) return false
  let ok = false
  const aktiv = () => a.wer?.id === id && !a.ohneStand
  a.schreiben = a.schreiben.catch(() => {}).then(async () => {
    if (!aktiv()) return
    const geraet = a.geraet ? await a.geraet(id) : await a.lies('geraet', id) ?? trenne(await a.lies('einstellungen', id)).geraet
    if (!aktiv()) return
    const zeiten = { ...geraet.versatz, [weg]: wert }
    await a.frage('/stand/geraet', { ...geraet, versatz: zeiten }, 'text')
    ok = aktiv()
  }).catch(() => {})
  await a.schreiben
  return ok
}
