/**
 * Der Soundcheck für die Ohren. Der Bass kommt einmal je Ausgabegerät, beim ersten Ankommen: Die Musik läuft, der Techniker ruft,
 * und man antwortet mit Wörtern, „passt“ geht weiter. Wo man in der Halle steht, hört man später im Vergleich, wenn die Musik voll läuft:
 * Die Leertaste wechselt zwischen drei gleich lauten Fassungen, Enter nimmt, was gerade klingt. Man kann die Antwort auch schreiben: Ab dem ersten passenden Buchstaben
 * klingt sie, das fertige Wort wählt sie. Wer einfach seine Zeile weiterschreibt, ist nach drei fremden Buchstaben wieder im Spiel. Beides gibt es jederzeit wieder, in der Pause mit „klang“.
 */
import { SPRACHE } from '../sprachen/aktiv.js'
import { Pause } from './pause.js'
const klemm = (x, a, b) => Math.min(b, Math.max(a, Math.round(x * 100) / 100))
const en = SPRACHE.id === 'en'
const DE = { mitte: 'ohne Änderung', nah: 'näher an der Anlage', weit: 'mehr Raum' }
export const PLAETZE = en ? { mitte: 'centre', nah: 'near the speakers', weit: 'more room' } : DE
const platzwort = (ort, tipp) => PLAETZE[ort].toLowerCase().startsWith(tipp) ? PLAETZE[ort] : DE[ort]
const FRAGE = en ? 'Where do you like the sound? Space to switch, Enter to pick.' : 'Wo stehst du lieber? Leertaste wechselt, Enter nimmt es.', BLIND = 900, GEDULD = 8000, HOECHSTENS = 40000, FREMD = 3 // Millisekunden: so lange zählt noch keine Taste (die Finger tippen noch), so lange wartet die Tafel auf eine, und so lange dauert der Vergleich höchstens, auch wenn jemand einfach weiterschreibt

/** Wem gehören die Tasten, wenn die Hörprobe die Tafel freigibt? */
export function nachHoerprobe({ lichtwahl, mottos, abend, rast }) {
  const ziel = lichtwahl.offen ? lichtwahl : mottos.offen ? mottos : abend.offen ? abend : rast.an ? rast : null
  return ziel ? z => ziel.tippe(z) : null
}

export class Hoerprobe {
  /**
   * @param {{werte:{koerper:number, anlage?:'nah'|'weit'|'mitte'}, stelle:(w)=>void, zeige:(z:object|null)=>void, fertig:(w, o:{beantwortet:boolean})=>void, vergleich?:()=>boolean, laeuft?:()=>boolean, spaeter?:(f:()=>void, ms:number)=>void}} o
   * koerper: wie stark der Bass sich in den Ohrhörern bemerkbar macht, 0 bis 1. anlage: der gewählte Platz, fehlt er oder ist er 'mitte', klingt jeder Raum wie geliefert.
   * vergleich: ob es dort, wo man gerade ist, die beiden weiteren Fassungen gibt. laeuft: false, solange Pause ist.
   */
  constructor({ werte, stelle, zeige, fertig, vergleich = () => true, laeuft = () => true, spaeter = (f, ms) => setTimeout(f, ms) }) {
    Object.assign(this, { werte, stelle, zeige, fertig, vergleich, laeuft, spaeter }); this.offen = false; this.runde = 0
    const dreh = (um, ja, ende) => () => { const vor = this.werte.koerper; this.werte.koerper = klemm(vor + um, 0, 1); this.stelle(this.werte); return this.werte.koerper === vor ? ende : ja }
    this.bass = { frage: en ? 'How is the bass? Type your answer.' : 'Der Techniker ruft: Wie ist der Bass? Tipp die Antwort.', worte: { 'passt': () => this.#weiter(), 'mehr bass': dreh(.2, en ? 'Better? Type ok or adjust again.' : 'So? Sonst noch mal, oder passt?', en ? 'At maximum. Type ok to keep it.' : 'Mehr geht nicht. Passt?'), 'weniger bass': dreh(-.2, en ? 'Better? Type ok or adjust again.' : 'So? Sonst noch mal, oder passt?', en ? 'At minimum. Type ok to keep it.' : 'Weniger geht nicht. Passt?') } }
  }
  /** Gleich hinter dem Tor. Nur die Pause hat Vorrang. */
  beimEinlass(hoere) { if (this.laeuft()) hoere(['bass']); else this.spaeter(() => this.beimEinlass(hoere), 500) }
  /** @param {('bass'|'platz')[]} [was] ohne Angabe noch einmal dasselbe, etwa nach einer Pause */
  auf(was = this.was ?? ['bass', 'platz']) { this.was = was; this.verglichen = false; this.offen = true; this.beantwortet = !was.includes('platz'); this.nr = -1; this.#weiter() }
  #weiter() {
    if (this.platz && this.tipp) this.#nimm(this.fest) // ein angefangenes Wort ist noch keine Antwort
    this.tafel?.zu(); this.tafel = null; this.platz = false; this.runde++
    const s = this.was[++this.nr]; if (s === 'platz' && !this.vergleich()) return this.#weiter()
    if (!s) { this.offen = false; this.zeige(null); this.fertig(this.werte, { beantwortet: this.beantwortet }); return }
    if (s === 'bass') { this.tafel = new Pause({ worte: this.bass.worte, zeige: z => this.zeige(z) }); this.tafel.auf(this.bass.frage); return }
    this.platz = true; this.blind = true; this.tipp = ''; this.fremd = 0; this.daneben = false; this.wechsel = 0; this.vorher = this.fest = this.werte.anlage; const r = this.runde; this.spaeter(() => { if (r === this.runde) this.blind = false }, BLIND); this.spaeter(() => { if (r === this.runde && this.laeuft()) this.#weiter() }, HOECHSTENS); this.#male(); this.#geduld()
  }
  /** Wer nichts tut, soll nicht warten müssen: Es geht von selbst weiter, mit dem, was gerade klingt. */
  #geduld() { const r = this.runde, n = this.taste = (this.taste ?? 0) + 1; this.spaeter(() => { if (r === this.runde && n === this.taste && this.platz && this.laeuft()) this.#weiter() }, GEDULD) }
  #nimm(ort) { this.tipp = ''; if (this.werte.anlage === ort) return; this.verglichen = true; if (ort) this.werte.anlage = ort; else delete this.werte.anlage; this.stelle(this.werte) }
  #male() { const w = platzwort(Object.hasOwn(PLAETZE, this.werte.anlage) ? this.werte.anlage : 'mitte', this.tipp); this.zeige({ text: w, pos: this.tipp ? this.tipp.length : w.length, hinweis: FRAGE, worte: Object.keys(PLAETZE).map(o => this.tipp && this.werte.anlage === o ? w : PLAETZE[o]), frage: FRAGE }) }
  /** @param {string} z @param {string} [code] welche Taste es war: Enter und Leertaste schreiben beide ein Leerzeichen */
  tippe(z, code) {
    if (!this.offen) return; if (!this.platz) return code === 'Enter' || code === 'NumpadEnter' ? this.#weiter() : this.tafel.tippe(z)
    if (this.blind) return
    const passt = t => Object.keys(PLAETZE).find(o => platzwort(o, t).toLowerCase().startsWith(t)), k = z.toLowerCase(), wort = z !== ' ' || (this.tipp && code !== 'Enter' && passt(this.tipp + ' '))
    if (wort) return this.#buchstabe(k, passt)
    if (code === 'Enter' || code === 'NumpadEnter') { this.tipp = ''; this.werte.anlage ??= 'mitte'; this.beantwortet = true; return this.#weiter() } // ohne Vergleich weiter heißt: Es bleibt, wie es ist, und fragt nicht wieder
    if (this.daneben) { this.daneben = false; return } // die Leertaste gehört noch zur Zeile, die jemand weiterschreibt
    this.fest = this.werte.anlage === 'nah' ? 'weit' : this.werte.anlage === 'weit' ? 'mitte' : 'nah'; this.#nimm(this.fest); this.fremd = 0; this.wechsel++; this.beantwortet = true; this.#male(); this.#geduld()
  }
  #buchstabe(k, passt) {
    let ort = passt(this.tipp + k); if (!ort && this.tipp) { this.#nimm(this.fest); ort = passt(k) }
    this.daneben = !ort; if (!ort) { if (++this.fremd < FREMD) return this.#male(); if (this.wechsel < 2) { this.fest = this.vorher; this.#nimm(this.vorher); this.beantwortet = false } return this.#weiter() } // Eine einzelne Leertaste gehörte wohl zur Zeile: Es klingt wieder wie vorher und wird ein andermal gefragt. Wer zweimal gewechselt hat, hat verglichen
    const t = this.tipp + k; this.#nimm(ort); this.tipp = t
    if (t.length === platzwort(ort, t).length) { this.tipp = ''; this.beantwortet = true; return this.#weiter() }
    this.#male(); this.#geduld()
  }
}
