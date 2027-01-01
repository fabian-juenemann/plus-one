/** Innerhalb einer halben Stunde im selben Raum weiterspielen. */
export const FRIST = 30 * 60e3
/** Bei gehäuften Abstürzen neu anfangen. */
const STUERZE = 3, STURZZEIT = 10 * 60e3
export function blitze(licht, raum) {
  const l = licht?.schlaglicht
  if (l?.lampen && l.name === raum) return { anzahl: l.anzahl, abstand: l.abstand, gipfel: l.gipfel, drops: l.drops }
}

/**
 * Vor dem Tor und nach dem Schluss gibt es keine Fortsetzung.
 * @param {{nacht, regie, abend, mottos, licht?, platten:string[], hand?:object|null, gefragt?:boolean, stuerze?:number[], adresse?:string, jetzt?:number}} o
 */
export function merke({ nacht, regie, abend, mottos, licht, platten, hand = null, gefragt = false, stuerze = [], adresse = '', jetzt = Date.now() }) {
  const m = regie.moment, h = nacht.hier; if (!m || m === 'einlass' || m === 'ende') return null
  // Vor der Rast den alten Raum behalten, sonst fiele der Hof aus.
  const weiter = regie.raum === 'weg' && !(regie.rast && m === 'gehen'), b = regie.boegen
  const ort = weiter ? { raum: regie.ziel, imRaum: 0 } : { raum: h.raum, imRaum: Math.round(nacht.imRaum), minuten: h.minuten, verlaengert: !!nacht.verlaengert, bogen: b?.raum === h.raum ? [b.nr, !!b.oben] : null, motto: !!mottos.z.war, ...(licht?.zustand.gipfelWar === h.raum ? { gipfelWar: h.raum } : {}) } // offene Jalousien bleiben offen (Sunrise)
  if (regie.plattenzeit) ort.plattenzeit = regie.plattenzeit.stand
  const wahl = regie.wahl?.wunsch
  if (wahl?.raum === ort.raum && wahl?.id) ort.wahl = { ...wahl }
  if (ort.bogen && b.gipfelOffen) ort.gipfelOffen = true
  if (nacht.rueckweg) ort.rueckweg = nacht.rueckweg
  const zahl = !weiter && blitze(licht, h.raum)
  if (zahl) ort.blitze = zahl
  if (!weiter && h.raum === 'waterbridge' && licht?.zustand.gipfelAb != null) ort.aufgang = Math.min(48, Math.max(0, licht.uhr.schlagAmOhr() - licht.zustand.gipfelAb))
  return { v: 1, zeit: jetzt, adresse, stuerze, nr: weiter ? nacht.nr + 1 : nacht.nr, gesamt: Math.round(nacht.gesamt), platten, ...(hand ? { hand } : {}), ...(gefragt ? { gefragt } : {}), abend: { anschlaege: abend.anschlaege, drops: abend.drops, gestellt: { ...abend.gestellt } }, ...ort }
}

/** Die gemerkte Nacht, wenn sie noch gilt, sonst null. Wirft nie. @returns {object|null} dazu nr: der wievielte Raum im Plan */
export function finde(o, { plan, adresse = '', jetzt = Date.now() }) {
  if (o?.v !== 1 || o.adresse !== adresse || !(Math.abs(jetzt - o.zeit) < FRIST) || ![o.imRaum, o.gesamt].every(x => Number.isFinite(x) && x >= 0)) return null
  const nr = Number.isInteger(o.nr) && plan[o.nr] && plan[o.nr].raum === o.raum ? o.nr : plan.findIndex(p => p.raum === o.raum)
  const stuerze = (Array.isArray(o.stuerze) ? o.stuerze : []).filter(t => jetzt - t < STURZZEIT)
  return nr < 0 || stuerze.length >= STUERZE ? null : { ...o, nr, stuerze, platten: Array.isArray(o.platten) ? o.platten : [] }
}

/** Für das erste Bild hinter der Blende, ohne die Platte oder die Regie zu starten. */
export function stelleFuelleHer(o, fuelle, nacht) {
  // auslass197. Die Übernahme vom vorigen Act bleibt allein der Karriere vorbehalten.
  const einzel = o.art === 'ort' || o.art === 'auftritt'
  const plan = !o.art && nacht?.freiesSet
  const gleich = einzel && o.regie?.raum === o.raum
  if ((gleich && o.art === 'ort' || plan && o.fuelle) && o.abend?.drops === 0 && fuelle.vorDrop) {
    const f = o.fuelle
    const passt = f?.uebernahme === false && (o.raum !== 'barn' || f.wert <= .62 && f.ziel <= .62)
    return fuelle.vorDrop(o.raum, plan ? 'ankommen' : o.regie.moment, false, passt ? f : null)
  }
  if (o.abend?.drops > 0 && fuelle.ausklang197 &&
      (gleich && o.regie.moment === 'ausklang' || plan && o.fuelle))
    return fuelle.ausklang197(o, plan)
  if (o.art === 'auftritt' && o.abend?.drops === 0 && typeof fuelle.vorDrop === 'function') {
    // Ein erster Besuch kann längst gespeichert sein. Nur früherer Beifall zählt.
    const erneut = !o.probe && !o.karriere?.ruf?.lauf?.ueben &&
      o.karriere?.besuche?.[o.raum]?.beifall?.some(beginn => beginn < o.beginn)
    fuelle.vorDrop(o.raum, o.regie.moment, erneut, o.fuelle)
  } else fuelle.schonVoll(o.raum)
}

/** Stellt alles auf den gemerkten Stand, bevor die Regie beginnt. */
export function stelleHer(o, { nacht, regie, abend, mottos, fuelle, licht }) {
  nacht.weiter(o)
  stelleFuelleHer(o, fuelle, nacht)
  mottos.z.war = !!o.motto; if (licht && o.gipfelWar === o.raum) licht.zustand.gipfelWar = o.raum
  if (licht && o.raum === 'waterbridge') {
    licht.zustand.tag = licht.zustand.nacht = nacht.anteil
    if (Number.isFinite(o.aufgang) && o.aufgang >= 0) {
      licht.zustand.raum = o.raum
      licht.zustand.gipfelAb = licht.uhr.schlagAmOhr() - Math.min(48, o.aufgang)
    }
  }
  const l = licht?.schlaglicht, b = o.blitze
  if (b && l?.lampen && l.name === o.raum && [0, 1, 2].includes(b.anzahl)) {
    l.anzahl = b.anzahl; l.gipfel = b.gipfel === true
    l.abstand = b.abstand == null ? Infinity : Math.max(0, b.abstand | 0)
    l.drops = Math.max(0, b.drops | 0)
  }
  if (o.bogen && regie.boegen) Object.assign(regie.boegen, { raum: o.raum, nr: o.bogen[0], oben: o.bogen[1] })
  if (o.gipfelOffen === true && o.bogen && regie.boegen && !regie.boegen.oben) regie.boegen.gipfelOffen = true
  if (o.abend) Object.assign(abend, { anschlaege: o.abend.anschlaege | 0, drops: o.abend.drops | 0, gestellt: { ...o.abend.gestellt } })
}
