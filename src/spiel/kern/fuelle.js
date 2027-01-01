import {suchstand213} from "../../einstellungen.js"
const wiese185 = new URLSearchParams(suchstand213 ?? '').get('warmbild185') !== '0'
/**
 * Wie voll der Raum ist, 0 bis 1. Am Anfang des Abends steht schon ein guter Teil da, nur vorn ist noch Platz. Bis zum ersten Drop wird es hinten im Dunst dichter, und wenn der Drop das Licht anmacht, ist der Raum voll.
 * Niemand geht dabei sichtbar über den Tanzboden, siehe bild/menschen.js.
 * In den späteren Räumen läuft die Nacht schon, wenn die Tür aufgeht. Zum Schluss gehen die Leute, ein paar bleiben.
 */
const VOLL = { barn: .62, hof: 0 }, ANFANG = .6
const CLUBS = new Set(['kstreet', 'kisskat', 'rombus', 'berghall', 'housegarden', 'globe',
  'trezor', 'sunrise', 'waterbridge', 'elise-yard', 'elise-indoor'])
// Der Act vor uns hat sieben von zehn sonst freien Plätzen schon besetzt.
// Die restlichen füllen sich auf derselben Zeitachse wie beim ersten Besuch.
const REST = .30, belegt = ziel => 1 - REST * (1 - ziel)
export class Fuelle {
  #uebernahme
  constructor(bus, { uebernahme } = {}) {
    this.wert = 0; this.ziel = 0; this.eile = .02; this.drops = 0; this.raum = null
    this.#uebernahme = CLUBS.has(uebernahme) ? uebernahme : null
    if (this.#uebernahme) this.einlass() // schon vor dem ersten Blick durchs Tor
    bus.hoere('moment', e => this.#moment(e))
  }
  einlass() { this.wert = this.ziel = this.#uebernahme ? belegt(ANFANG) : ANFANG }
  stand() { return { wert: this.wert, ziel: this.ziel, eile: this.eile, uebernahme: !!this.#uebernahme } }
  vorDrop(raum, nach, erneut, stand) {
    this.raum = raum
    this.drops = 0
    this.#uebernahme = erneut && CLUBS.has(raum) && (!stand || stand.uebernahme === true) ? raum : null
    if (stand && stand.uebernahme === !!this.#uebernahme &&
        [stand.wert, stand.ziel, stand.eile].every(n => Number.isFinite(n) && n >= 0 && n <= 1) && stand.eile > 0) {
      this.wert = stand.wert
      this.ziel = stand.ziel
      this.eile = stand.eile
      if (wiese185 && raum === 'barn' && nach === 'halt' &&
          stand.uebernahme === false && stand.ziel === 1 && stand.eile === 1) {
        this.wert = Math.min(this.wert, VOLL.barn)
        this.ziel = VOLL.barn
      }
      return
    }
    // Ein alter Stand kennt nur die Phase. Kein künstlicher Drop auf dem Bus.
    this.einlass()
    this.#moment({ raum, nach })
  }
  /** Mitten in der Nacht wieder da: Der Raum ist voll, wie man ihn verlassen hat. */
  ausklang197(o, plan) {
    this.schonVoll(o.raum)
    const voll = this.wert
    this.#moment({ raum: o.raum, nach: 'ausklang' })
    const f = o.fuelle
    if (f?.uebernahme === false && Number.isFinite(f.wert) && f.wert >= this.ziel - Number.EPSILON && f.wert <= voll &&
        (f.ziel === this.ziel || plan && f.ziel === f.wert) && f.eile === this.eile) {
      this.wert = f.wert
      // ?plan spielt nach dem Laden einen neuen Einstieg. Bis zum nächsten echten
      // Moment bleibt die Besetzung stehen, auch bei erneutem Speichern.
      if (plan) { this.ziel = this.wert; this.auslass197 = true }
      return
    }
    if (plan) { this.schonVoll(o.raum); this.eile = .02; return }
    // Bei Altständen fehlt die Bildzeit. Nur belegte Schläge der alten Tonuhr nutzen.
    const seit = o.regie.seit, u = o.uhr
    const stufe = u?.stufen?.findLast(x => x.schlag <= seit)
    if (Number.isFinite(seit) && stufe?.bpm > 0) {
      const dt = u.jetzt - (stufe.zeit + (seit - stufe.schlag) * 60 / stufe.bpm)
      if (Number.isFinite(dt) && dt > 0) this.tick(dt)
    }
  }
  schonVoll(raum) { this.#uebernahme = null; this.wert = this.ziel = VOLL[raum] ?? 1; this.drops = 1; this.raum = raum }
  #moment({ von, nach, raum }) {
    const wiesenhalt = wiese185 && von === 'aufbau' && nach === 'halt' &&
      raum === undefined && this.raum === 'barn' && !this.drops && !this.neu
    const voll = wiesenhalt ? VOLL.barn : VOLL[raum] ?? 1; if (raum && raum !== 'weg') this.raum = raum
    if (this.#uebernahme && ((raum && raum !== this.#uebernahme) ||
      ['drop', 'gehen', 'rast', 'ausklang', 'ende'].includes(nach))) this.#uebernahme = null
    if (nach === 'einlass') this.einlass()
    else if (nach === 'rast') this.ziel = 0
    else if (nach === 'drop') { this.auslass197 = false; if (this.neu || !this.drops) this.wert = voll; this.neu = false; this.drops++; this.ziel = voll; this.eile = .12 } // hinter der Tür tanzen sie schon
    else if (nach === 'gehen' || raum === 'weg') { this.neu = true; this.ziel = 0; this.eile = .3 } // im Dunkeln bleiben sie zurück
    else if (nach === 'ausklang') { this.ziel = .45 * voll; this.eile = .006 }
    else if (nach === 'ende') { this.ziel = .2; this.eile = .008 }
    else if (!this.drops) {
      const ziel = nach === 'ankommen' ? ANFANG : nach === 'break' ? .8 * voll : nach === 'aufbau' ? .9 * voll : nach === 'halt' ? voll : .7 * voll
      this.ziel = this.#uebernahme ? Math.max(this.wert, belegt(ziel)) : ziel
      this.eile = (nach === 'halt' ? 1 : .012) * (this.#uebernahme ? REST : 1)
    }
  }
  tick(dt) { const d = this.ziel - this.wert, s = this.eile * dt; this.wert += Math.abs(d) <= s ? d : Math.sign(d) * s; return this.wert }
}
