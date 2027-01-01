import { istLesestand, leseSchluessel } from '../kern/lesestellen.js'
import { standPfad } from '../kern/gastwerte.js'

// Einmal je Auskunft und mit fester Gastkennung laden. Ein frischer
// Server liefert ein leeres Regal. Nur ein alter Server antwortet null
// und verwendet noch die ursprünglichen Lesezeichen des Browsers.
export async function lesezeichen(a, fehler) {
  const id = a.wer?.id
  if (!id || a.ohneStand) return null
  let daten
  try { daten = await a.lies('lesestellen', id) } catch {}
  if (daten === null) return null
  const lesbar = istLesestand(daten)
  const stellen = lesbar ? daten.stellen : {}

  return function fach(nr, archiv) {
    const k = leseSchluessel(nr, archiv)
    let tor
    function schreibe(wert) {
      if (a.wer?.id !== id || a.ohneStand) return
      const folge = Math.max(Date.now(), (stellen[k]?.[0] ?? 0) + 1)
      const eintrag = [folge, wert]
      stellen[k] = eintrag
      // Lesefehler dürfen die letzte Kopie nicht überschreiben.
      if (!lesbar) { fehler?.(); return }
      const stand = { v: 1, stellen: { [k]: eintrag } }
      // Am geöffneten Tor hat nur noch das Schreibfenster des Auftritts
      // das Recht, die Kampagnenstelle nach erfolgreicher Übergabe zu löschen.
      async function senden() {
        if (tor) {
          if (tor.WER?.id !== id || tor.ohneStand || tor.fenster?.gesperrt) return
          return tor.speicher.schreibe('lesestellen', stand)
        }
        const r = await a.hole('/' + standPfad('lesestellen', id), {
          method: 'POST', body: JSON.stringify(stand), keepalive: true
        })
        if (!r.ok) throw Error('Seite konnte nicht gespeichert werden.')
      }
      // Sofort senden, auch kurz vor F5. Beim Gastwechsel und vor dem
      // Auftritt wartet die bestehende Schreibschranke auf alle Antworten.
      const fertig = senden().catch(() => {
        if (stellen[k] === eintrag && a.wer?.id === id && !tor) fehler?.()
      })
      a.schreiben = Promise.all([a.schreiben, fertig]).then(() => {})
    }
    return {
      getItem() { return stellen[k]?.[1] == null ? null : JSON.stringify(stellen[k][1]) },
      setItem(_, text) { schreibe(JSON.parse(text)) },
      removeItem() { schreibe(null) },
      uebernahme(spieltor) { tor = spieltor }
    }
  }
}
