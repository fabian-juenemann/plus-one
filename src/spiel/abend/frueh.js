import { galerie } from './ersteantwort/galerie.js'
import { antwort as rombus } from './ersteantwort/rombus.js'
import { RECHT } from '../kern/rechte.js'
import { antwort as metall } from './ersteantwort/metall.js'
import { antwort as keller } from './ersteantwort/keller.js'
import { antwort as fenster } from './ersteantwort/fenster.js'
import { antwort as garten } from './ersteantwort/garten.js'
import { klopfen } from './ersteantwort/klopfen.js'

// Barn hat seinen eigenen ersten Auftritt. Diese kurzen Bilder gelten
// nur auf der allerersten Platte, ohne Eingriff in Einladung oder Lernweg.
const nurGast = () => {}
const regie = {
  sunrise: fenster, housegarden: garten, kisskat: metall, berghall: keller, rombus,
  // In K-Street und im Globe hält ein Gast inne. Die Handlampen laufen weiter.
  kstreet: nurGast, globe: nurGast
}
const belegt = RECHT.pause | RECHT.wechsel | RECHT.messung | RECHT.leiter |
  RECHT.takt | RECHT.moment | RECHT.handruhe | RECHT.schlag
const weich = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)

export function frueheAntwort({ raum, wahl, karriere, wieder, uhr, buehne, einfuehrung, licht }) {
  const zeigen = regie[raum], r = wahl?.regie
  if (!zeigen || wieder || karriere?.ort?.besucht !== false || karriere.ort.raum !== raum ||
      !r || r.stueckNr !== 0 || !uhr?.schlagAmOhr) return null
  const duett = raum === 'globe' && buehne?.menschen ? galerie(buehne) : null
  const kurz = raum === 'housegarden' && !!buehne
  let treffer = 0, hand, griff, ab, verbraucht = false

  function frei() {
    const z = r.schreiben?.zeile
    return !verbraucht && r.stueckNr === 0 && (!r.raum || r.raum === raum) &&
      !wahl.pausiert && !(wahl.belegt?.() & belegt) && !r.ruht && !r.wartet && !r.letzte &&
      !r.naechsterRaum && !r.wahl?.offen && !r.vorhin?.offen && !r.auslauf?.plan &&
      !r.eigen && !r.einschub && !r.karte?.zweiter && !r.plattenzeit?.an &&
      !r.eintrag?.frei && !r.eintrag?.freispiel && !r.ablauf?.includes('groove.frei') &&
      !r.ablauf?.includes('break.frei') && r.karte?.name !== 'handruhe' &&
      r.karte?.name !== 'vier' && r.karte?.name !== 'plattenende' &&
      !(z?.messen || z?.klopfen || z?.gemischt || z?.warm || z?.probe ||
        z?.grundkurs || z?.fingerprobe || z?.wahl || z?.schlussplatte || z?.art === 'nachtbuch')
  }

  function taste(e) {
    if (ab != null || !frei() || e?.richtig !== true || e.erster !== true || e.still ||
        e.geschenkt || e.repeat || e.maustaste || e.code === 'Enter' || e.code === 'NumpadEnter' ||
        !e.soll || e.zeichen !== e.soll || !Number.isInteger(e.finger) ||
        e.finger < 0 || e.finger > 9 || e.hand !== (e.finger < 5 ? 'l' : 'r')) return
    if (kurz && (griff != null || r.moment !== 'ankommen' || !r.schreiben?.zeile ||
        r.schreiben.kurs?.an || einfuehrung?.())) return
    if (duett && (einfuehrung?.() || !r.schreiben?.zeile || licht?.zustand?.moment === 'einlass' ||
        r.moment !== 'ankommen' && r.moment !== 'groove' || !/^[a-zäöüß]$/i.test(e.soll))) return
    ++treffer
    if (kurz || duett ? treffer < 2 : treffer < 6 || (treffer < 8 && !e.wortEnde)) return
    hand = e.hand
    griff = uhr.schlagAmOhr()
    if (kurz && !Number.isFinite(griff)) griff = undefined
  }

  function pause() {
    duett?.los()
    if (ab != null) verbraucht = true
    griff = undefined
  }

  function bild(L, s, darf) {
    if (verbraucht || griff == null || !Number.isFinite(s)) return null
    const z = L?.zustand
    if (!darf || !frei() || !z || L.raum?.name !== raum || z.raum !== raum ||
        z.ruht || z.wasserruhe || z.bogen === 'handruhe' || z.handschluss || z.handlauf ||
        z.frei || z.getragen || z.vier || z.schlaglicht || z.gipfel || z.gipfelBald ||
        z.art === 'eigen' || z.art === 'frei' || z.art === 'vier' || z.gross > .01 ||
        z.zuege?.grossAnteil > 0 || L.beginn || L.aus?.schlaglicht || L.schlaglicht?.nach ||
        L.drops?.e || L.saal < .9 || L.saalZiel < .9) {
      pause()
      return null
    }
    const m = z.moment
    if (m !== 'ankommen' && m !== 'groove' && m !== 'klein' && m !== 'einlass') {
      duett?.los()
      verbraucht = true
      return null
    }
    // Die erste Zeile kann lange im Tor bleiben. Erst der nächste reale Griff
    // im Saal führt in die Szene. Die Fenster antworten bereits an der Tür.
    if ((m === 'einlass' && zeigen !== fenster) ||
        (m === 'klein' && (zeigen === metall || zeigen === rombus))) {
      // Die Regie zeigt schon die neue Zeile, das Licht wartet noch auf
      // die Eins. Keine Belegung, kein Licht und kein Tausch der Hand.
      if (kurz && ab == null && m === 'einlass' && r.moment === 'ankommen' &&
          !r.schreiben?.kurs?.an && !einfuehrung?.() && s >= griff - .25 &&
          s < r.seit && r.seit <= griff + 1) return null
      pause()
      return null
    }
    if (kurz) {
      const seit = s - griff
      if (m !== 'ankommen' || r.moment !== 'ankommen' || r.schreiben?.kurs?.an ||
          einfuehrung?.() || seit < -.25 || seit >= 4 || ab == null && seit > 1) {
        pause()
        return null
      }
      const start = z.vorher === 'einlass' ? Math.max(.25, z.seit - griff + .16) : .25
      if (seit <= start) return null
      const ziel = Math.floor(2 * griff + 3) / 2 - griff
      const q = { raum, hand, treffer, seit, dauer: 4, ziel, wende: Math.max(.72, start + .16),
        staerke: weich((seit - start) / Math.min(.48, ziel - start)) * weich((4 - seit) / 2) }
      if (!klopfen(buehne, L, s, q)) {
        pause()
        return null
      }
      // Vor dem ersten Lichtwert bleibt Karos Karte sofort sichtbar.
      ab = griff
      return q
    }
    if (ab == null) {
      if (!(s >= griff - .25 && s <= griff + 1)) return null
      if (duett && !duett.bereit(L, s, hand)) { griff = undefined; return null }
      ab = s
    }
    if (duett) {
      const q = duett.bild(L, s, hand, treffer)
      if (!q) pause()
      return q
    }
    const seit = s - ab
    if (seit < 0 || seit >= 8) { verbraucht = true; return null }
    const q = { raum, hand, treffer, seit, dauer: 8, staerke: weich(seit / .85) * weich((8 - seit) / 1.5),
      impuls: Math.exp(-3 * (seit % 1)) }
    // Messpunkt Vorzeichen
    zeigen(L, s, q)
    return q
  }
  return { taste, bild, pause, frei, get an() { return ab != null && !verbraucht } }
}
