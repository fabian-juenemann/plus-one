/**
 * Der Takt-Modus im Spiel: verbindet die Runde mit Regie, Klang und Speicher. Zwei Wege führen hierher.
 * Vom Einlass aus läuft Runde auf Runde, die Regie der Nacht wartet so lange. In der Nacht ist es eine Einlage im Break, an Stelle der Sätze dort: acht Takte lang oder das kurze Mitklopfen.
 */
import { standName } from '../../layouts/aktiv.js'
import { SPRACHE } from '../../sprachen/aktiv.js'
import { Pause } from '../pause.js'
import { fuerEinlage, TaktKoennen } from './koennen.js'
import { Runde } from './runde.js'

/** Töne über dem Grundton, die in jeder Tonart passen. Welche Taste, sagt der Finger. */
const TOENE = { moll: [0, 3, 7, 10, 12], dur: [0, 4, 7, 9, 12] }
/** Legt eine Note der Runde auf ihren Schlag. klang.rolle spielt eine Schlagzeugrolle, klang.note einen gestimmten Ton. */
export function spieleMit(klang) {
  return (s, schlag, ton, note) => {
    if (ton.klick) return klang.rolle('hut', schlag, { staerke: ton.staerke, hell: ton.hell }); const f = note?.finger ?? 3, pan = (f < 5 ? -1 : 1) * .22
    if (s.rolle === 'akkord') return klang.note('akkord', 48, TOENE[klang.skala]?.[(f < 5 ? f : 9 - f) % 5] ?? 0, schlag, { pegel: 20 * Math.log10(ton.staerke), hell: ton.hell, pan, echo: .18 })
    return klang.rolle(s.rolle, schlag, { staerke: ton.staerke, hell: ton.hell, pan })
  }
}

/** So viele Schläge liegen mindestens zwischen zwei Taktstellen, rund vier Minuten. */ export const ABSTAND = 500
/**
 * Welche Taktstelle in diesen Break passt, nur wenn dort nichts steht, was man lesen soll. 'lang': acht Takte, für den, der den Takt schon kennt, je Raum einmal.
 * 'klopfen': acht Schläge auf einer Taste, für jeden. Die erste der Nacht kommt sicher, danach nicht in jedem Break. Wer zweimal nicht mitgemacht hat, wird heute nicht mehr gefragt.
 * @returns {'lang'|'klopfen'|null}
 */
export function passtEinlage({ moment, koennen, raum, gehabt, eigene, wuerfel, zuletzt = -Infinity, ohne = 0, klopfstellen = true }) {
  if (moment.nach !== 'break' || moment.art === 'luft' || moment.gipfel || raum === 'weg' || eigene || (moment.schlag ?? 0) - zuletzt < ABSTAND) return null
  if (!gehabt.has(raum) && koennen.noten >= 120 && koennen.treffer / koennen.noten >= .7 && wuerfel < .6 && fuerEinlage(koennen).length) return 'lang'
  return klopfstellen && ohne < 2 && (zuletzt === -Infinity || wuerfel < .7) ? 'klopfen' : null
}

export class TaktModus {
  /**
   * @param {{bus, uhr, regie, schreiben, klang, kern, stand?:object|null, speichere?:(name:string, daten:any)=>void, eingabe:{umleitung:any}, zeige:(an:boolean)=>void, tonzeit?:(t:number)=>number, zufall?:()=>number, darf?:()=>boolean, klopfstellen?:boolean}} o klopfstellen: false schaltet das kurze Mitklopfen in der Nacht ab, die langen Einlagen bleiben
   * zeige: Lauflicht statt Tafel. tonzeit: rechnet einen Ereignisstempel in Sekunden der Tonuhr um. darf: false, solange die Tafel etwas anderes braucht
   */
  constructor({ bus, uhr, regie, schreiben, klang, kern, stand = null, speichere = () => {}, eingabe, zeige, tonzeit = () => uhr.jetzt(), zufall = Math.random, darf = () => true, klopfstellen = true }) {
    Object.assign(this, { bus, uhr, regie, schreiben, klang, kern, speichere, eingabe, zeige, tonzeit, zufall, darf, klopfstellen }); this.art = null; /** @type {Runde|null} */ this.runde = null; this.gehabt = new Set(); this.wunsch = null; /** Schlag der letzten Taktstelle in der Nacht */ this.zuletzt = -Infinity; /** So oft hintereinander hat dort niemand geklopft */ this.ohne = 0
    this.koennen = new TaktKoennen(stand, { zeitTaste: k => kern.modell.zeitTaste(k), genauTaste: k => kern.modell.anzahl(k) ? kern.modell.genau(k) : .85 })
    bus.hoere('takt-antwort', e => { this.ohne = e.getippt ? 0 : e.mit ? this.ohne : this.ohne + 1 })
    bus.hoere('moment', e => { const was = this.art === 'modus' ? null : passtEinlage({ moment: e, koennen: this.koennen, raum: e.raum, gehabt: this.gehabt, eigene: regie.schlange.some(z => z.echt || z.owner), wuerfel: zufall(), zuletzt: this.zuletzt, ohne: this.ohne, klopfstellen: this.klopfstellen }); if (was) this.wunsch = { ab: e.schlag, raum: e.raum, was }; else if (this.wunsch && e.nach !== 'break') this.wunsch = null })
    bus.hoere('takt-note', e => { if (e.art !== 'messen' && e.guete !== 'verpasst') kern.takt?.({ soll: e.zeichen, richtig: e.guete !== 'griff' }) }) // gelernt wird nur, ob die Taste stimmte, das Tempo gibt die Musik vor
    for (const n of ['takt-schicht', 'takt-runde']) bus.hoere(n, () => this.#sichere())
  }
  get an() { return this.art !== null }
  #sichere() { this.speichere(standName('takt'), this.koennen.alsJSON()); if (this.kern?.zustand) this.speichere(standName('lernen'), this.kern.zustand()) } // auch die Tasten lernt der Takt, ein Absturz nimmt sie sonst mit
  #neu(einlage) {
    this.runde = new Runde({ bus: this.bus, uhr: this.uhr, koennen: this.koennen, offen: () => this.kern.offeneZeichen?.() ?? 'fjdksla', schwach: k => Math.min(1, this.kern.modell.schwaeche(k)), zufall: this.zufall, einlage, raum: () => this.regie.raum, spiele: spieleMit(this.klang), fertig: () => this.#zurueck() })
  }
  /** Der eigene Modus, vom Einlass aus oder mitten in der Nacht. Die Regie wartet so lange. */
  beginne() {
    if (this.art === 'modus') return
    this.runde?.halte(); this.art = 'modus'; this.regie.wartet = true
    if (this.regie.texte?.unterbrichMessung?.()) { this.regie.schlange.length = 0; this.regie.grau = this.regie.grauWar = null }
    this.schreiben.setze(null); this.#neu(false); this.runde.moment = this.regie.moment; this.runde.starte(this.uhr.naechster(4, .4)); this.#uebernimm()
  }
  /** Zurück in die Nacht: auf der nächsten Eins geht der Groove weiter. */
  ende() { if (!this.art) return; const war = this.art, s = this.uhr.naechster(4, .3); this.runde.halte(s + 8); this.#zurueck(); if (war === 'modus') this.regie.bleibe(s) }
  #uebernimm() { this.eingabe.umleitung = (z, code, t) => this.tippe(z, t); this.zeige(true) }
  #zurueck() { this.art = null; this.regie.wartet = false; this.regie.letzteTaste = this.uhr.jetzt(); this.eingabe.umleitung = null; this.zeige(false); this.#sichere() }
  tippe(z, t = performance.now()) { if (z !== ' ') this.runde?.taste(z, this.tonzeit(t)) }
  /** Pause: Was dazwischen lag, zählt nicht als verpasst. Danach gehören die Tasten wieder dem Takt. */
  nachPause() { if (!this.art) return false; this.runde.verzeih(this.uhr.naechster(4, .2)); this.#uebernimm(); return true }
  tick() {
    if (this.wunsch && !this.art && this.uhr.schlagAmOhr() >= this.wunsch.ab + 2 && this.darf()) {
      if (this.regie.moment !== 'break' || this.regie.geplant) this.wunsch = null // zu spät, der Break ist vorbei
      else if (this.schreiben.fertig) { const { was, raum, ab } = this.wunsch; if (was === 'lang') this.gehabt.add(raum); this.zuletzt = ab; this.wunsch = null; this.art = 'einlage'; this.regie.wartet = true; this.regie.schlange.length = 0; this.regie.textAb = Infinity; this.schreiben.setze(null); this.#neu(was === 'klopfen' ? was : true); this.runde.starte(this.uhr.naechster(4, .4)); this.#uebernimm()
  }
    }
    this.runde?.tick()
  }
}

/** Die Wahl am Tor: Nacht, Takt oder das Buch. Nur beim allerersten Mal gibt es sie nicht, da geht es gleich hinein. */
export class Torwahl {
  /** @param {{zeige:(z:object|null)=>void, nacht:()=>void, takt:()=>void, buch:(zurueck:()=>void)=>void, hatBuch?:()=>boolean}} o */
  constructor({ zeige, nacht, takt, buch, hatBuch = () => true }) {
    const geh = f => () => { this.offen = false; this.tafel.zu(); zeige(null); f() }; this.offen = false
    this.tafel = new Pause({ zeige: z => zeige(z), worte: { nacht: geh(nacht), takt: geh(takt), ...(hatBuch() ? { buch: () => {
      // Das Buch nimmt die Tasten. Die Wahl am Tor bleibt offen und die Nacht wartet.
      this.tafel.zu(); zeige(null); buch(() => this.auf())
    } } : {}) } })
  }
  auf() { this.offen = true; this.tafel.auf(SPRACHE.id === 'en' ? 'What are we playing tonight?' : 'Was wird es heute?') }
  /** Nach der Pausentafel noch einmal hinhängen. */
  nochmal() { if (this.offen) this.auf() }
  tippe(z) { if (this.offen) this.tafel.tippe(z) }
}
/** Wer schon einmal gespielt hat, darf wählen. @param {any} lernstand wie gespeichert, auch alt oder unvollständig */
export const darfWaehlen = lernstand => !!lernstand && typeof lernstand === 'object' && ((lernstand.m?.a ?? 0) >= 20 || (Array.isArray(lernstand.vl) && lernstand.vl.length > 0) || (lernstand.s?.abend ?? 1) > 1)
