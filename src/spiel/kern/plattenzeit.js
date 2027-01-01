/** Die erste passende, von Hand gewechselte Platte je Raum.
 * Die Regie ist der Eins einen Schlag voraus. Erst wenn die richtige Platte
 * am Ohr ist, antwortet der Raum. Der Aufbau bleibt ganz bei der Hand.
 */
const ABSTAND = 15 * 60, SCHLAEGE = 8 * 4

export class Plattenzeit {
  constructor({ regie, tafel, sekunden, darf = () => true, stand }) {
    const { bus, schreiben } = regie
    Object.assign(this, { regie, tafel, sekunden, darf })
    regie.plattenzeit = this
    this.raeume = new Set(Array.isArray(stand?.raeume) ? stand.raeume : [])
    this.zuletzt = Number.isFinite(stand?.zuletzt) ? stand.zuletzt : null
    this.an = null
    bus.hoere('platte-gewaehlt', e => { this.wahl = { id: e.stueck.id, raum: e.raum } })
    bus.hoere('platte-von-selbst', () => { this.wahl = null })
    bus.hoere('raum', () => { this.wahl = null })
    bus.hoere('stueck-an', e => {
      const w = this.wahl
      this.wahl = this.wechsel = null
      if (w && w.id === e.stueck?.id && w.raum === regie.raum && regie.moment === 'uebergang' && regie.vonHand)
        this.wechsel = { ...w, schlag: e.schlag }
    })
    bus.hoere('moment', e => {
      if (this.an) this.#ende(false)
      const w = this.wechsel
      if (!w || e.von !== 'uebergang' || w.schlag !== e.schlag || !this.#passt(e)) return
      w.passt = true
      this.an = { ab: w.schlag, bis: w.schlag + SCHLAEGE, vorher: regie.textAb, da: false }
      regie.textAb = this.an.bis
    })
    bus.hoere('stueck-am-ohr', e => {
      const w = this.wechsel
      this.wechsel = null
      if (!w || w.id !== e.stueck?.id || w.schlag !== e.schlag || w.raum !== regie.raum) { this.#ende(); return }
      if (!w.passt || this.zuletzt != null && this.sekunden() - this.zuletzt < ABSTAND) { this.#ende(); return }
      this.raeume.add(w.raum)
      const a = this.an
      if (!a || regie.uhr.schlagAmOhr() >= a.bis) { this.#ende(); return }
      a.da = true
      this.zuletzt = this.sekunden()
      bus.sende('plattenzeit', { an: true, schlag: a.ab, raum: w.raum })
      this.tick()
    })

    // Einen Buchstaben schreibt Schreiben selbst, auch nach geschenktem Anfang.
    // Die Leertaste holt nur die Zeile und zählt nie als ihr erstes Zeichen.
    const sonst = schreiben.ohneZeile
    schreiben.ohneZeile = (z, t, extra) => {
      if (!this.an || !this.darf() || !(z === ' ' || /^\p{L}$/u.test(z))) return sonst?.(z, t, extra)
      this.#ende()
      if (z === ' ') regie.tick()
      else schreiben.tippe(z, t, extra)
      return true
    }
  }

  get stand() { return { raeume: [...this.raeume], zuletzt: this.zuletzt } }

  #passt(e) {
    const r = this.regie, k = r.karte
    if (r.raum === 'waterbridge' || r.raum === 'kstreet' || this.raeume.has(r.raum)) return false
    const bisOhr = Math.max(0, r.uhr.zeitFuer(e.schlag) + r.uhr.versatz - r.uhr.jetzt())
    if (this.zuletzt != null && this.sekunden() + bisOhr - this.zuletzt < ABSTAND) return false
    if (e.nach !== 'groove' || e.art || !(r.eintrag?.takte >= 16) || e.gipfel || k?.gipfel || k?.zweiter || k?.name === 'doppelt') return false
    if (k?.name === 'handruhe' || r.ablauf.some(m => m.endsWith('.frei')) || r.ablauf.filter(m => m === 'drop').length > 1) return false
    return !r.wartet && !r.einschub && !r.vorhin?.offen && !r.texte.buch && !r.schlange.length && r.schreiben.fertig
      && !r.texte.wartend?.some(z => (!z.raum || z.raum === r.raum) && (z.messen || z.owner || z.echt || z.fortsetzung))
  }

  #ende(freigeben = true) {
    const a = this.an
    if (!a) return
    this.an = null
    if (freigeben && this.regie.textAb === a.bis) this.regie.textAb = a.vorher
    if (a.gezeigt) this.tafel.rast(null)
    if (a.da) this.regie.bus.sende('plattenzeit', { an: false })
  }

  /** Nur die Zeile wartet. Bleibt die Bestätigung aus, gilt wieder der normale Einsatz. */
  tick() {
    const a = this.an, r = this.regie, s = r.uhr.schlagAmOhr()
    if (!a.da && s > a.ab + 1) { this.#ende(); return false }
    if (!this.darf()) return true
    if (s >= a.bis || r.einschub || !r.schreiben.fertig) { this.#ende(); return false }
    if (a.da && !a.gezeigt) {
      this.tafel.rast({})
      this.tafel.rast({ zeile: 'Läuft. Leertaste zum Weitertippen.', dauer: 2.5 })
      a.gezeigt = true
    }
    return true
  }
}
