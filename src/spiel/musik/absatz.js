import { fuerFrueheKick } from '../kern/fruehekick.js'
// Vor dem Halt steht die tatsächliche Eins auf der Platte fest. Nur dann
// lässt sich prüfen, ob der Nachsatz den Träger des Breaks wegnehmen würde.
// Die Taktpegel beweisen keinen Pegelsprung innerhalb eines einzelnen Takts.
function ohneTritt(stueck, kicks, takt) {
  const t = Math.floor(takt)
  if (kicks?.muster?.[kicks?.takte?.[t]] !== '0000000000000000') return false
  const p = stueck.pegelJeTakt
  const d = p?.schlagzeug?.[t], b = p?.bass?.[t], r = p?.rest?.[t]
  // Nur eine tatsächlich tragende Figur und Basslinie. Eine kahle Stelle
  // oder eine Platte mit schwach getrennter Bassspur bekommt keinen Zug.
  return Number.isFinite(d) && Number.isFinite(b) && Number.isFinite(r) &&
    d < -24 && Math.min(b, r) > -32 && Math.min(b, r) >= d + 3
}

/** Fehlt die Trommel mitten im Break, darf roh die weiterlaufende Figur
 * nicht fünf Schläge zudecken. Bei antwort muss auch die spätere Trommel
 * nachweislich fehlen. Dann nur vor der Eins kurz Platz schaffen und auf
 * ihr alle Spuren öffnen. Kein anderer Einsatz, kein Eingriff in die Uhr. */
export function absatz({ stueck, plan, kicks, nachTakt }) {
  const { art, takt, haupt = 0, natuerlich } = plan
  const weiter = { haupt: natuerlich ? 0 : haupt, ohneNachsatz: false, atem: false }
  // Hat die Kick schon vor der Eins begonnen, gehört ihr kompletter
  // Körper auf die Eins. Keine zweite Basslandung zwei Schläge später.
  if (!natuerlich && art === 'versatz' && haupt > 0 && plan.raum === 'rombus' &&
      stueck?.id === plan.id && Number.isFinite(takt) && takt >= 1) {
    const davor = fuerFrueheKick({ stueck, takt: takt - 1 })
    if (davor && Math.abs(takt - davor.takt - 1) <= .125) return { ...weiter, haupt: 0 }
  }
  if (natuerlich || !stueck || plan.id != null && plan.id !== stueck.id ||
      !Number.isFinite(takt) || takt < 0 || !['roh', 'antwort', 'druck'].includes(art)) return weiter
  if (!stueck.abschnitte?.some(a => a.art === 'break' && a.von <= takt && takt < a.bis) ||
      !ohneTritt(stueck, kicks, takt)) return weiter
  // Druck gibt der Kick mit kurzen Senken im Rest Platz. Fehlt der
  // Tritt schon im Vortakt, trifft die Senke nur die tragende Figur.
  // Auf der Eins öffnen, den nächsten Impuls der Aufnahme durchlassen.
  // Keine neue Rücknahme beim Eintritt in einen Break oder am Dateirand.
  if (art === 'druck' && (haupt !== 0 || takt < 1 ||
      !ohneTritt(stueck, kicks, takt - 1))) return weiter
  if (art === 'antwort') {
    const danach = nachTakt ?? takt + haupt / 4
    if (!(haupt > 0) || !Number.isFinite(danach) || !ohneTritt(stueck, kicks, danach)) return weiter
  }
  return { haupt: 0, ohneNachsatz: true, atem: true }
}
