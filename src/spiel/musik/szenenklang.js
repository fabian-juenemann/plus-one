import { klang as k1 } from './szenen/klang1.js'
import { klang as k2 } from './szenen/klang2.js'
import { klang as k3 } from './szenen/klang3.js'
import { klang as k4 } from './szenen/klang4.js'
import { klang as k5 } from './szenen/klang5.js'
import { klang as k6 } from './szenen/klang6.js'
import { klang as k7 } from './szenen/klang7.js'

const kurven = {
  barn: k1, 'elise-yard': k1,
  kisskat: k2, 'elise-indoor': k2,
  berghall: k3, rombus: k3,
  trezor: k4, globe: k4,
  kstreet: k5, housegarden: k5,
  sunrise: k6, waterbridge: k7
}

// Nur auf den vier eigenen GainNodes. Die laufende Automation der
// eigentlichen Raumregler und die Stille vor der Eins bleiben erhalten.
function fahrt(regler, hall) {
  let zuletzt = 0, bis = 0, rampe = false
  return (db, t, auslauf = false) => {
    if (db === zuletzt || (db !== 0 && Math.abs(db - zuletzt) < .015)) return
    // Eine laufende Rampe am momentanen Wert übernehmen. Beim alten
    // Ausklang nur den abschließenden festen Punkt wieder wegnehmen.
    if (t < bis) {
      const stop = rampe ? 'cancelAndHoldAtTime' : 'cancelScheduledValues'
      regler[stop](t)
      hall?.[stop](t)
    }
    rampe = false
    if (auslauf && db === 0 && regler.cancelAndHoldAtTime && (!hall || hall.cancelAndHoldAtTime)) {
      bis = t + .144
      // Das laufende setTarget braucht einen ausdrücklichen Startwert.
      // Welt und Hall kommen von derselben Kurve und bleiben phasengleich.
      const start = regler.value
      regler.setValueAtTime(start, t)
      hall?.setValueAtTime(start, t)
      regler.linearRampToValueAtTime(1, bis)
      hall?.linearRampToValueAtTime(1, bis)
      zuletzt = 0
      rampe = true
      return
    }
    const pegel = 10 ** (db / 20)
    regler.setTargetAtTime(pegel, t, .018)
    hall?.setTargetAtTime(pegel, t, .018)
    zuletzt = db
    bis = 0
    if (db === 0) {
      bis = t + .15
      regler.setValueAtTime(1, bis)
      hall?.setValueAtTime(1, bis)
    }
  }
}

export function szenenklang({ ctx, kulisse, menge }) {
  const raum = fahrt(kulisse.szeneWelt.gain, kulisse.szeneHall.gain)
  const breit = fahrt(menge.szeneBreit.gain), nah = fahrt(menge.szeneNah.gain)
  let aktiv = false, rollen = null

  function ende(auslauf = false) {
    if (!aktiv) return
    const t = ctx.currentTime
    raum(0, t, auslauf)
    breit(0, t, auslauf)
    nah(0, t, auslauf)
    rollen = null
    aktiv = false
  }

  function bild(q, nebenDb = null) {
    // Nur ein verlorenes Hauptbild mitten im selben Rollen ausatmen
    // lassen. Pause, Übergang, Handruhe und Folgegesten bleiben frei.
    if (!q && !nebenDb && rollen && rollen === kulisse.raum && rollen === menge.raum &&
        menge.moment === 'rollen' && kulisse.moment === 'rollen' &&
        !menge.weg && !kulisse.still && !kulisse.ruht) return ende(true)
    rollen = null
    if (!q && nebenDb && kulisse.raum && kulisse.raum === menge.raum && !menge.weg &&
        menge.moment !== 'halt' && !kulisse.still && !kulisse.ruht &&
        Number.isFinite(nebenDb.raum) && Number.isFinite(nebenDb.menge) && Number.isFinite(nebenDb.nah)) {
      const t = ctx.currentTime
      raum(nebenDb.raum, t)
      breit(nebenDb.menge, t)
      nah(nebenDb.nah, t)
      aktiv = true
      return
    }
    if (!q || !(q.seit > 0 && q.seit < 32 && q.staerke > 0 && q.staerke <= 1) ||
        (q.variante !== 1 && q.variante !== 2) ||
        q.raum !== kulisse.raum || q.raum !== menge.raum || !Object.hasOwn(kurven, q.raum) ||
        menge.weg || menge.moment === 'halt' || kulisse.still || kulisse.ruht ||
        (q.raum === 'waterbridge' && q.art !== 'fenster')) return ende()
    if (q.seit < 30 && menge.moment === 'rollen' && kulisse.moment === 'rollen' &&
        (q.raum === 'rombus' || q.raum === 'globe' || q.raum === 'kstreet' || q.raum === 'housegarden'))
      rollen = q.raum
    const db = kurven[q.raum](q), t = ctx.currentTime
    raum(db.raum, t)
    breit(db.menge, t)
    nah(db.nah, t)
    aktiv = true
  }
  return { bild, ende }
}
