import { Augenblick } from '../kern/augenblick.js'

const anfang = { berghall: 2, 'elise-indoor': 2, kstreet: 2, globe: 2, waterbridge: 2 }

// Die Profilkarriere wählt die Variante. Der Beginn des Auftritts bleibt
// bei „Weiter“ erhalten, auch über eine längere Unterbrechung hinweg.
export function besuchsbild({ karriere, raum, beginn, wieder, uhr, wahl, merke }) {
  const s = karriere.s
  if (!Number.isSafeInteger(beginn) || beginn < 0 || karriere.ort.raum !== raum) return null
  if (s.szene && s.szeneBeginn === undefined) {
    // Frühe Stände kennen die Szene, aber nicht mehr den Besuch. Bei
    // „Weiter“ lassen wir sie ruhen. Bei einem Neustart stammt sie sicher
    // von früher. Diesen Unterschied auch vor dem ersten F5 festhalten.
    const fort = wieder?.art === 'auftritt' && wieder.raum === raum && wieder.beginn === beginn
    s.szeneBeginn = fort ? beginn : null
    karriere.daten.folge++
  }
  if (s.szeneBeginn === beginn) return null
  return new Augenblick({ raum, uhr, wahl,
    variante: s.szene ? 3 - s.szene : anfang[raum] ?? 1,
    aufgedeckt: q => {
      s.szene = q.variante
      s.szeneBeginn = beginn
      merke()
    } })
}
