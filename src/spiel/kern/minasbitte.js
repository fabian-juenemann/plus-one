import { LAYOUT } from '../layouts/aktiv.js'
import { SPRACHE } from '../sprachen/aktiv.js'
import { probenreif } from './koennen.js'
import { PROBE } from './lernen/lernen.js'

// Ein Handwechsel über Leer in der Antwort. Rechts beginnen, damit das
// Leer am Ende der Grundreihe noch keinen Wechsel auslöst.
const antworten = {
  de: [['ja leg auf', 'ja klar'], ['noch mal bitte', 'ich sehe dich', 'ich bin da']],
  en: [['keep going', 'let it ride'], ['one more turn', 'i like it', 'let that last']]
}

function tor(zeile, kern) {
  if (!zeile || zeile.messen || zeile.klopfen || zeile.grundkurs || zeile.gemischt) return false
  if (zeile.probe) return zeile.text === PROBE && !zeile.geschenkt?.length
  // Mitschrift.ergebnis maskiert geschenkte Wörter in einer Kopie.
  // Die Torwirkung gehört weiterhin genau zu diesem Einlass.
  const m = kern.mitschrift
  const tor = zeile.wirkungen?.find(w => w.name === 'tor' && w.bis === zeile.text.length)
  return !!tor && m?.zeile.wirkungen?.includes(tor) &&
    m.protokoll.some(p => p.soll === zeile.text[p.i] && p.soll !== ' ' &&
      !m.geschenkt.has(p.i))
}

export function minasBitte(karriere, wieder, geschichte) {
  const ort = karriere?.ort
  if (ort?.raum !== 'sunrise' || ort.besucht || wieder ||
      geschichte?.warm || geschichte?.ueben) return
  const { buch, koennen } = karriere.daten
  const wahl = buch.wahl[10]
  if ((wahl !== 0 && wahl !== 1) || koennen.layout !== LAYOUT.id ||
      koennen.abschnitte !== 3 || !probenreif(koennen)) return

  return (vorrat, raum, platz) => {
    const { aktuell: vor, kern } = vorrat
    if (raum !== ort.raum || !tor(vor, kern) ||
        kern.check || kern.sucht || vorrat.buch || vorrat.moment !== 'ankommen' ||
        vorrat.ausgegeben.length || !vorrat.schreiben.fertig) return
    const offen = kern.offeneZeichen()
    return antworten[SPRACHE.id][wahl].find(text =>
      text.length <= platz && [...text].every(z => offen.has(z)))
  }
}
