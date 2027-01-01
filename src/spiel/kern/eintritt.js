import { frei2942, freierGast2942 } from './gastwerte.js'
import { freigabe } from './freigabe.js'
import { karte, istLaufbahn } from './karriere.js'
import { spielart } from './spielarten.js'
import { ankunft } from './abstecher.js'

export class KeinEintritt extends Error {
  constructor() { super('Diesen Raum zuerst im Hauptmenü wählen.') }
}

function abstecherErlaubt(frei, weg) {
  if (!weg) return true
  if (!frei.raum(weg.raum) || !frei.plan(weg.plan)) return false
  try {
    const wahl = spielart(new URL(weg.adresse, 'http://localhost/').search)
    return wahl.art === 'nacht' && frei.wahl(wahl)
  } catch { return false }
}

// Ein Endlosabend kann schon auf der Treppe stehen. Gang und Hof sind
// Zwischenbilder. Sie dürfen kein unbekanntes Ziel zum Raum machen.
function spielbar(frei, wahl, wieder) {
  if (!frei.wahl(wahl)) return false
  if (!wieder) return true
  const r = wieder.regie
  const orte = [wieder.raum, wieder.danach, r?.naechsterRaum, r?.raum === 'weg' ? r.ziel : r?.raum]
  if (!orte.every(n => n == null || frei.raum(n))) return false
  const bild = n => !n || n === 'gang' || n === 'hof' || frei.raum(n)
  return bild(wieder.bild) && (!wieder.wartend || Array.isArray(wieder.wartend) &&
    wieder.wartend.every(e => bild(e?.bild) && bild(e?.klang)))
}

function auftritt(tor, raum, stand, wieder, kurs) {
  const k = karte(stand), ort = k.orte.find(o => o.raum === raum)
  if (!ort?.offen) return false
  // Erst jetzt ist das vorherige Fenster fertig. Eine alte URL, Lesestelle
  // oder frühere Antwort allein darf keinen Abend für Mina buchen.
  const g = tor.geschichte, wahl = g?.entscheidung, wasser = k.orte[3]
  const plus = k.plus ?? 0, geplant = g?.plus
  if (wieder && (wieder.karriere?.ruf?.plus ?? 0) !== plus) return false
  if (wahl?.nr === 3) {
    if (!tor.verdeckt || tor.kapitel !== 3 || wieder || plus || k.buch.wahl[3] != null ||
        g.ueben || g.warm || g.bseite || g.nurWeiter ||
        !wasser.offen || wasser.besucht) return false
    return wahl.antwort === 0 ? geplant === 1 && raum === 'barn'
      : wahl.antwort === 1 && geplant == null && raum === 'waterbridge'
  }
  const faellig = (plus === 1 && raum === 'barn') || (plus === 2 && raum === 'elise-indoor') ||
    (plus === 3 && raum === 'waterbridge' && !ort.besucht)
  if (geplant != null) {
    if (!tor.verdeckt || geplant !== plus || !faellig || wahl || g.warm || g.ueben || g.bseite || k.buch.wahl[3] !== 0) return false
    return wieder ? tor.kapitel == null && !!g.nurWeiter : tor.kapitel === 3
  }
  if (faellig && !wieder) return false
  if (tor.kapitel === 3 && (raum !== 'waterbridge' || ort.besucht || k.buch.wahl[3] == null)) return false
  if (ort.besucht) return true
  // Noch vor der ersten richtigen Taste kann die Wiese einen gültigen
  // offenen Auftritt oder einen alten begonnenen Grundkurs haben.
  if (!ort.nr && (wieder?.raum === raum ||
      tor.verdeckt && kurs?.v === 1 && !kurs.fertig)) return true
  return tor.verdeckt && tor.kapitel === ort.nr
}

/** Nach der Fensterübergabe. Erst nach dieser Prüfung dürfen auch
 * Tageskopien und Absturzzähler geschrieben werden. */
export async function pruefeEintritt(tor, einstieg, reise, direkt, kursName, suche) {
  const { WER, liesStand } = tor
  const w = einstieg.wahl
  const kampagne = w.art === 'auftritt'
  if(frei2942()&&(!freierGast2942(WER?.id)||!freigabe(null).wahl(w)||
     tor.kapitel!=null||tor.geschichte?.entscheidung||tor.geschichte?.bseite))throw new KeinEintritt()
  if (reise.wer !== WER?.id) throw new KeinEintritt()
  const ohneGast = !WER?.id
  // Ein Ausfall der Gastliste darf niemals den unqualifizierten Stand des
  // zuletzt aktiven Gasts freigeben. Der lokale Prolog speichert nichts.
  if (ohneGast && !(tor.verdeckt && tor.ohneStand && kampagne && w.raum === 'barn' && tor.kapitel === 0))
    throw new KeinEintritt()
  const laufbahn = ohneGast ? null : liesStand('karriere')
  const [nachtstand, wegstand, bisherigerKurs] = ohneGast ? [null, null, null] : await Promise.all([
    einstieg.lies(liesStand, laufbahn), laufbahn, liesStand(kursName)
  ])
  if (tor.gesperrt?.has('karriere') || wegstand != null && !istLaufbahn(wegstand)) throw new KeinEintritt()
  if (!kampagne && (tor.geschichte?.plus != null || tor.geschichte?.entscheidung?.nr === 3)) throw new KeinEintritt()
  if (tor.geschichte?.plus != null && tor.geschichte.nurWeiter && !nachtstand) throw new KeinEintritt()
  if (tor.geschichte?.nurWeiter && !nachtstand) throw Error('Keine passende Fortsetzung mehr.')
  const frei = freigabe(wegstand)
  let wieder = einstieg.finde(nachtstand, suche)
  const { rueckweg, zurueck } = einstieg.normal ? ankunft({ ...reise, direkt, wieder }) : {}
  if (kampagne) {
    if (!auftritt(tor, w.raum, wegstand, wieder, bisherigerKurs)) throw new KeinEintritt()
  } else {
    if (!spielbar(frei, w, wieder) || !abstecherErlaubt(frei, rueckweg) ||
        !abstecherErlaubt(frei, zurueck)) throw new KeinEintritt()
  }
  // 1437. Erst nach allen Zutrittsprüfungen. Tonraum und Folgewahl wie in Einstieg.vorDemTor.
  if (wieder) {
    const { ton, regie: r, wahl: w } = wieder
    const ort = r?.moment === 'rast' ? 'hof' : r?.raum === 'weg' && ['aufbau', 'halt'].includes(r.moment) ? r.ziel : wieder.raum
    const danach = ton?.daneben ?? (w?.raum === ort && w.id !== ton?.id ? w.id : null)
    if (ton?.id === 'mode-two' || danach === 'mode-two') {
      tor.altstand1437 = tor.ohneStand = true
      einstieg.speicher.schreibe = async () => {}
      const nr = Number.isInteger(wieder.nr) && einstieg.plan[wieder.nr]?.raum === wieder.raum
        ? wieder.nr : einstieg.plan.findIndex(p => p.raum === wieder.raum)
      if (nr >= 0 && !zurueck) {
        // Nacht beginnt immer bei 0. Nur die private Plankopie dieses Aufrufs kürzen.
        if (einstieg.normal) einstieg.plan.splice(0, nr)
        einstieg.sprung = einstieg.normal ? 0 : nr
      }
      wieder = einstieg.wieder = null
      einstieg.folge = 0
    }
  }
  if (zurueck) {
    wieder = einstieg.wieder = null
    einstieg.plan.splice(0, einstieg.plan.length, ...zurueck.plan)
  }
  // Die Zahlentafel enthält auch mehrteilige Nächte und Rückwege.
  const raumwahl = !kampagne && frei.alle
  return { wieder, nachtstand: tor.altstand1437 ? null : nachtstand, wegstand, bisherigerKurs, rueckweg, zurueck, raumwahl }
}
