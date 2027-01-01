/** Genau ein Weg bis zur Tür. Mit der Regie hat das Laden nur
 * diesen Berührungspunkt. Sie bekommt erst das fertige Ziel.
 */
import { VORNE } from './ladeplan.js'

// Endlos erhält den nächsten Raum erst während des Spiels.
export function gangVorbereiten({ art, plan, wieder }, lade) {
  const einzeln = plan.length === 1 && ['auftritt', 'ort', 'takt'].includes(art)
  if (einzeln && wieder?.regie?.raum !== 'weg') return Promise.resolve()
  return lade()
}

export function vorladen({ buehne, plan, hat, neu, licht, lichtraum, mottos, antwort, raumton, koffer, klang, gangton, himmel, kulisse, steigung, hier }) {
  const aktiv = new Map()
  const meldung = (was, e) => { if (!plan.signal.aborted) console.warn(was, e.message) }
  const musik = async (id, g, unterwegs) => {
    const start = () => g.halt.signal.throwIfAborted()
    await g.bei(330)
    start()
    // Die Plattenwahl bleibt am bisherigen Platz. Bis zum Auspacken
    // bleiben die Spuren klein. Auch bei einer Kürzung nur ein Decoder.
    const frei = id === hier() ? undefined : g.bei(245)
    const platte = r => plan.schritt('Plattenwahl/' + r, () => {
      start()
      return koffer.bereite(r, undefined, frei)
    }, { rang: VORNE, kosten: .15 })
    const radio = unterwegs ? platte(unterwegs).catch(e => meldung('Hofradio fehlt', e)) : null
    await plan.schritt('Motto/' + id, () => { mottos.uebernimm(id); return mottos.lade(id) })
    start()
    const stueck = platte(id)
    const deko = buehne?.deko?.bereite(mottos.motto(id))?.catch(e => meldung('Deko fehlt', e))
    const raum = async name => {
      const r = await antwort(name)
      start()
      await plan.schritt('Raumklang/' + name, () => raumton.prepare?.(r), { rang: VORNE, kosten: .2 })
    }
    const hof = unterwegs ? raum(unterwegs).catch(e => meldung('Hofklang fehlt', e)) : null
    const zusatz = async (teil, name) => {
      try { await teil?.voraus?.(id) } catch (e) { meldung(name + ' fehlt', e) }
    }
    const [erste] = await zusammen([stueck, klang.lade(id), raum(id), radio, hof, deko,
      zusatz(kulisse, 'Kulisse'), zusatz(steigung, 'Aufbau'), id === 'barn' && zusatz(himmel, 'Himmel')])
    if (!erste) throw Error('keine Musik')
    try { await licht.puls?.voraus?.(erste.id, plan) } catch (e) { meldung('Partitur fehlt', e) }
  }
  return async (id, unterwegs, g) => {
    if (!hat(id)) throw Error('kein Lichtbuch')
    aktiv.set(id, g)
    const aktuell = () => aktiv.get(id) === g
    const rechte187 = new Map()
    const bild = async name => {
      g.halt.signal.throwIfAborted()
      if (buehne?.reserviere) {
        const d = await buehne.reserviere(name)
        g.halt.signal.throwIfAborted()
        return d
      }
      const recht = buehne?.vormerken187?.(name, g.halt.signal)
      if (recht) rechte187.set(name, recht)
      const r = recht ? recht.raum : buehne?.bereite(name)
      await r?.laeuft
      g.halt.signal.throwIfAborted()
      if (r?.fehler) throw r.fehler
      return r?.daten
    }
    const weg = async name => {
      if (!name || !hat(name) || neu.has(name)) return
      try {
        const d = await bild(name)
        const ort = await plan.schritt('Lichtbuch/' + name, () => lichtraum(name, d))
        g.halt.signal.throwIfAborted()
        neu.set(name, ort)
        rechte187.get(name)?.ende(true)
        if (name === 'gang') licht.fort = true
      } catch (e) {
        rechte187.get(name)?.ende(false)
        buehne?.verwirf?.(name)
        meldung('Kein Bild für ' + name, e)
      }
    }
    const bilder = async () => {
      await weg('gang')
      await weg(unterwegs)
      return bild(id)
    }
    plan.beginn?.(id)
    plan.notiere('Beginn/' + id)
    try {
      // Ein fehlendes Pflichtbild darf nicht bis zur Freigabe der
      // Platte warten. Der nächste Ort hat noch denselben Vorlauf.
      const visuell = bilder().catch(e => {
        if (aktuell() && id !== hier()) koffer.verwirf(id)
        g.abbrechen()
        throw e
      })
      const [d] = await zusammen([visuell, musik(id, g, unterwegs),
        typeof gangton === 'function' ? gangton() : gangton])
      g.halt.signal.throwIfAborted()
      const l = await plan.schritt('Lichtbuch/' + id, () => lichtraum(id, d))
      // Einschließlich der unabhängig vorbereiteten Motto-Texturen.
      await buehne?.abschliessen?.(id)
      g.halt.signal.throwIfAborted()
      neu.set(id, l)
      rechte187.get(id)?.ende(true)
      plan.notiere('Bereit/' + id)
      plan.abgeschlossen?.(id)
    } catch (e) {
      if (aktuell() && id !== hier()) {
        buehne?.verwirf?.(id)
        buehne?.deko?.verwirf?.(mottos.motto(id)?.id)
        klang.vergiss('kulisse/' + id)
        koffer.verwirf(id)
        klang.vergiss(id)
      }
      if (aktuell()) plan.abgeschlossen?.(id, e)
      plan.notiere('Fehler/' + id, 0, 0, 0, { fehler: e.message })
      throw e
    } finally {
      for (const recht of rechte187.values()) recht.ende(false)
      if (aktuell()) aktiv.delete(id)
    }
  }
}

async function zusammen(arbeiten) {
  const da = await Promise.allSettled(arbeiten)
  const fehlt = da.find(x => x.status === 'rejected')
  if (fehlt) throw fehlt.reason
  return da.map(x => x.value)
}
