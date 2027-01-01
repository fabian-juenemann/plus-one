import { stunde } from '../licht/tageszeit.js'
import { Plattenende, ERLAUBNIS, ZURUECK, bekannt } from './plattenende.js'
import { GERUHT } from './handruhe.js'

/** Eine weitere Ruhe nur beim Zeitmesser melden. Auf dem Spielbus würde groove.frei
 * gleichzeitig die Melodie, die Rufe und das Wort „weiter“ der großen Handruhe starten. */
export function zaehlerBus(bus) {
  return { hoere(name, fn) {
    if (name === 'moment') bus.hoere('plattenende', () => fn({ nach: 'groove', art: 'frei' }))
    return bus.hoere(name, fn)
  } }
}

export { FreiePlatten } from './momentwahl.js'

/** Erst wenn die vorige Zeile fertig und die zweite Platte schon im Speicher ist. */
export class Auslauf {
  constructor(o) {
    Object.assign(this, o)
    o.regie.bus.hoere('plattenende-aus', () => {
      if (this.plan) this.tafel.rast(null)
      this.plan = null
    })
  }
  darf() {
    const { regie: r, nacht: n, buch: b, koffer, tonregie: ton, kern, vorrat } = this
    if (r.raum !== Plattenende.raum || ton.uebergang || r.karte?.name === 'handruhe' || r.karte?.name === Plattenende.id) return false
    const h = r.handruhe.stand(), g = r.boegen
    if (!h || h.still >= GERUHT || this.gesperrt() || !ton.thekeBereit || !bekannt(ton.stueck, koffer.bereit(r.raum))) return false
    // Der Abend Trezor/Globe nennt keine Uhrzeit. Für ihn gilt der bestehende Tageslauf über den ganzen Abend.
    const zeit = sek => {
      const anteil = Math.min(1, n.anteil + sek / (60 * n.hier.minuten))
      return n.uhrzeit(anteil) ?? stunde({ raum: r.raum, anteil: n.plan.length === 1 ? anteil : (n.gesamt + sek) / n.lang, allein: true })
    }
    return Plattenende.passt(ton.stueck, {
      raum: r.raum, naechste: koffer.bereit(r.raum), stunde: zeit(0), gesamt: n.gesamt,
      getippt: r.handruhe.sekunden, schon: b.schon, frei: b.zahl, feuer: Math.min(n.gesamt - b.feuer, b.zumFeuer - 60),
      wechsel: r.naechsterRaum || r.letzte || n.rest <= 265 || zeit(60) > 5.5 || zeit(60) < 2.5,
      gipfel: r.karte?.gipfel || g?.bald || (g?.raum != null && g.raum !== r.raum),
      wahl: r.wahl?.offen || koffer.angebot(r.raum) || r.schlange.some(z => z.wahl) || r.vorhin?.offen || r.vorhin?.frage,
      messung: this.messung?.() || r.wartet || r.einschub || kern.check || vorrat.buch || r.schreiben.zeile?.messen || r.schlange.some(z => z.messen)
    })
  }
  starte(ab) {
    if (!this.darf() || !this.regie.schreiben.fertig) return null
    const p = this.tonregie.plattenende(ab, this.koffer.bereit('globe'), this.kern.stand?.abend)
    if (!p) return null
    this.plan = p; this.gezeigt = false; this.leer = false
    return { ...Plattenende, name: Plattenende.id, fliesst: true, plan: p, bogen: { groove: { takte: 32, zeilen: 1 } } }
  }
  zeile() {
    const z = this.kern.fasse({ text: ZURUECK, wirkungen: [] })
    return z.geschenkt?.length > z.text.length * .2 ? this.kern.fasse({ text: 'Das Glas da.', wirkungen: [] }) : z
  }
  tick() {
    const p = this.plan
    if (!p || this.pausiert) return
    const s = this.uhr.schlagAmOhr()
    if (s >= p.text) { this.tafel.rast(null); this.plan = null; return }
    if (!this.leer && this.uhr.zeitFuer(s) >= this.uhr.zeitFuer(p.ab) + 5.6) {
      this.leer = this.gezeigt = true
      this.tafel.rast(null); this.tafel.rast({})
    }
    if (!this.gezeigt && s >= p.ab) {
      this.gezeigt = true
      this.tafel.rast({})
      const rest = 4.8 - (this.uhr.zeitFuer(s) - this.uhr.zeitFuer(p.ab))
      if (rest > .4) this.tafel.rast({ zeile: ERLAUBNIS, seite: 'm', dauer: rest })
    }
  }
  pause(an) { this.pausiert = an; if (an) this.gezeigt = false }
}
