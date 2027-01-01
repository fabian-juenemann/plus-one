/**
 * Was man zwischen den Räumen hört: auf dem Gang die eigenen Schritte im Takt, die Tür, die Nacht. Im Hof das Feuer, wenn keiner auflegt.
 * Alles liegt um einen herum und nicht vorn, damit der Raum groß wird, sobald man die Augen zumacht.
 * `nah` ist der Eingang für alles, was bei einem steht (der für die Leute). Durch die Anlage gespielt klänge der eigene Schritt wie die Musik hinter der Tür, 20 dB zu leise.
 * Klänge aus dem gemeinsamen Satz. Fehlt einer, bleibt er still. Schritte und Feuer haben einen eigenen Satz, der kommt beim Losgehen und geht hinter der nächsten Tür.
 */
import { tuerTakt } from './tonregie.js'

/** Einzelnes am Feuer: Name, Gewicht, Stärke, frühestens nach so vielen Sekunden wieder. */
const EINZELN = [['holz_nachlegen', 3, .5, 45], ['flasche', 3, .8, 30], ['feuerzeug', 2, .8, 60], ['lachen_fern', 3, .8, 40], ['glas', 2, .3, 35], ['holz', 2, .35, 25], ['gast', 2, .5, 50], ['wind', 1, .25, 70]]
const GANG = 'weg/gang'
const VORSPANN = .35 // Sekunden, die ein Schritt im Voraus geplant wird

export class Hof {
  /** @param {{bus, uhr, klang, nah?:AudioNode, zufall?:()=>number}} o */
  constructor({ bus, uhr, klang, nah, zufall = Math.random, platte = () => null }) {
    Object.assign(this, { uhr, klang, nah, zufall }); this.an = false; this.betten = []; this.gang = null; this.eigen = null; this.schrittNr = {}
    this.platte = platte
    bus.hoere('hof-luecke', e => { this.luecke = e; this.pausiert = e.pause })
    bus.hoere('hof-pause', e => { this.pausiert = e.an; if (e.an && this.spalt) this.#schliesse() })
    bus.hoere('hof-aufbruch', () => this.#schliesse())
    bus.hoere('moment', e => this.#moment(e))
    bus.hoere('fortschritt', f => {
      const g = this.gang; if (g?.nach !== 'aufbau' || f <= g.weg) return
      g.weg = f; g.weiter = uhr.jetzt(); this.steht = null
    })
  }
  #moment({ nach, von, schlag, drop, raum, sekunden }) {
    if (nach !== 'rast') { this.an = false; this.#schliesse() }
    if (nach === 'gehen' || nach === 'rast') this.#hole(); else if (nach === 'drop' && this.eigen) { this.eigen = null; this.klang.vergiss?.(GANG) }
    if (nach === 'halt') {
      // Der letzte Buchstabe legt die Eins fest. Die letzten Schritte passen noch vor die Tür.
      if (this.gang?.nach === 'aufbau' && !this.steht) this.gang.bis = drop - .1
      else this.gang = null
      this.steht = null; if (this.unterwegs) this.#tuer('tuer_auf', drop, { rueck: true }); return
    }
    this.#stille(schlag); this.gang = this.steht = null; this.unterwegs = raum === 'weg'
    if (nach === 'gehen') { // Die Tür fällt zu, dann ist man mit sich und seinen Schritten allein
      this.#tuer('tuer_zu', schlag + 2); this.#bett('atmo_nacht', schlag + 1, 2, .7); this.#geh(nach, schlag + 6, [['schritt_treppe', 12], ['schritt_beton', 1e9]])
    } else if (nach === 'aufbau' && this.unterwegs) {
      this.#bett('atmo_nacht', schlag, 2, .6); this.#bett('gespraech_fern', schlag + 8, 1, .8) // Vor der nächsten Tür stehen schon welche
      this.#geh(nach, schlag + 1, von === 'rast' ? [['schritt_kies', 10], ['schritt_treppe', 1e9]] : [['schritt_beton', 1e9]])
    } else if (nach === 'rast') {
      this.an = true; this.ab = this.uhr.zeitFuer(schlag); this.zuletzt = new Map(); this.naechstes = this.ab + 11; this.bahn = this.ab + sekunden * (.4 + .2 * this.zufall())
      // Erst sieht man es brennen, dann setzt man sich davor
      this.#spiele('feuer_lang', schlag, { sekunden: 5, staerke: .3 }); this.#bett('feuer_lang', this.uhr.schlagFuer(this.ab + 5), 2, 1); this.#bett('atmo_nacht', schlag, 2, 1); this.#bett('gespraech_fern', schlag + 12, 2, .8)
      this.#geh(nach, schlag + 1, [['schritt_kies', 9]]); this.setzen = true
    }
  }
  #hole() { if (!this.eigen) this.klang.lade?.(GANG).then(w => { this.eigen = w.satz.wirkungen }, e => console.warn('Kein eigener Satz für den Gang', e)) }
  #spiele(name, schlag, o = {}) { return this.klang.spiele(name, schlag, { ...o, ziel: this.nah, ...(this.eigen?.[name] && { satz: GANG }) }) }
  /** Türen spürt man auch: Der Eingang für Nahes hat keinen Bass, die Wucht kommt deshalb zusätzlich durch die Wand. */
  #tuer(name, schlag, o) { this.#spiele(name, schlag, o); if (this.nah) this.klang.spiele(name, schlag, o) }
  /** Eine Schleife, die liegen bleibt, bis es weitergeht. lagen: so viele Fassungen übereinander, jede verschieden lang oder versetzt und an einem anderen Ort. */
  #bett(name, schlag, lagen, staerke) { const t = this.uhr.zeitFuer(schlag); for (let i = 0; i < lagen; i++) this.betten.push(this.#spiele(name, this.uhr.schlagFuer(t + i * 5.3), { sekunden: 900, staerke })) }
  #stille(schlag) { for (const b of this.betten) b?.ende?.(schlag); this.betten = [] }
  /** Schritte genau auf dem Schlag. Bei schneller Musik geht man auf jedem anderthalbten, sonst würde man rennen. */
  #geh(nach, ab, strecke) { this.gang = { nach, naechster: ab, je: this.uhr.bpmBei(ab) > 138 ? 1.5 : 1, strecke: strecke.map(x => [...x]), weg: 0, weiter: this.uhr.zeitFuer(ab), gruppe: 0 } }

  /** Ein Schritt. Die Aufnahme ist ein Mensch, der geht: Die Schritte bleiben in seiner Reihenfolge, jeder mit seiner Schwere, und fangen jedes Mal woanders an. Der Auftritt kommt einen Hauch nach dem Schlag. */
  #schritt(name, schlag) {
    const zahl = this.eigen?.[name]?.length ?? 14, nr = this.schrittNr[name] ??= 2 * Math.floor(this.zufall() * zahl / 2); this.schrittNr[name] = nr + 1
    this.#spiele(name, schlag + .022 * this.zufall() * this.uhr.bpmBei(schlag) / 60, { variante: nr % zahl, staerke: .9 + .2 * this.zufall() })
  }

  /** Die Tür braucht kein Deck. Beide Spuren laufen mit dem Tempo der nächsten Platte. */
  #oeffne(ab, bis) {
    const s = this.platte(), { klang, uhr } = this, ctx = klang.ctx
    if (!s?.id || !ctx || !klang.mischer?.summe || !(s.bpm > 0)) return
    const tempo = s.spieltempo ?? s.bpm, stelle = (s.erster ?? 0) + tuerTakt(s) * 240 / s.bpm
    const eins = ab + .75, laenge = 480 / s.bpm, ende = eins + 480 / tempo
    const spuren = [s.puffer?.schlagzeug, s.puffer?.bass]
    if (!(Number.isFinite(s.bpm) && stelle >= 0 && ende > eins + 1 && ende + 1 <= bis) || spuren.some(p => !(p?.duration >= stelle + laenge))) return
    const aus = ctx.createGain(), ton = ctx.createGain(), filter = ctx.createBiquadFilter(), pan = ctx.createStereoPanner()
    filter.type = 'lowpass'; filter.frequency.value = 180; filter.Q.value = -.5; pan.pan.value = .24
    // Der Hof dämpft die Anlage bereits. Die Tür teilt den Lautstärkeregler
    // der Geräusche draußen. Für das Schloss bleibt etwas mehr Höhe.
    const holz = ctx.createBiquadFilter()
    holz.type = 'lowpass'; holz.frequency.value = 850; holz.Q.value = -1
    holz.connect(pan)
    ton.connect(filter).connect(pan).connect(aus).connect(this.nah ?? klang.mischer.summe)
    filter.frequency.setValueAtTime(180, eins)
    filter.frequency.exponentialRampToValueAtTime(650, eins + .45)
    filter.frequency.setValueAtTime(650, ende - .55)
    filter.frequency.exponentialRampToValueAtTime(180, ende)
    ton.gain.setValueAtTime(0, eins)
    ton.gain.linearRampToValueAtTime(.1, eins + .025)
    ton.gain.setValueAtTime(.1, ende - .18)
    ton.gain.linearRampToValueAtTime(0, ende)
    aus.gain.setValueAtTime(1, ende + .5)
    aus.gain.linearRampToValueAtTime(0, ende + 1)
    const quellen = spuren.map(p => {
      const q = ctx.createBufferSource()
      q.buffer = p
      q.playbackRate.value = tempo / s.bpm
      q.connect(ton)
      q.onended = () => q.disconnect()
      q.start(eins, stelle, laenge)
      return q
    })
    const auf = klang.spiele('tuer_auf', uhr.schlagFuer(eins), { ziel: holz, rueck: true, staerke: .08 })
    const zu = klang.spiele('tuer_zu', uhr.schlagFuer(ende), { ziel: holz, staerke: .065 })
    this.spalt = { id: s.id, ende, aus, quellen, auf, zu, ruheBis: ab + 5 }
    this.naechstes = Math.max(this.naechstes, ab + 5)
  }

  #schliesse() {
    this.luecke = null
    const p = this.spalt
    if (!p) return
    this.spalt = null
    const t = this.uhr.jetzt(), schlag = this.uhr.schlagFuer(t)
    if (p.aus.gain.cancelAndHoldAtTime) p.aus.gain.cancelAndHoldAtTime(t)
    else { const g = p.aus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t) }
    p.aus.gain.linearRampToValueAtTime(0, t + .04)
    for (const q of p.quellen) q.stop(t + .05)
    this.abklingen = { aus: p.aus, bis: t + .06 }
    p.auf?.ende?.(schlag, .015)
    p.zu?.ende?.(schlag, .015)
  }

  tick() {
    const { uhr } = this, t = uhr.jetzt(), g = this.gang
    if (this.abklingen && t >= this.abklingen.bis) { this.abklingen.aus.disconnect(); this.abklingen = null }
    if (this.steht && t >= this.steht) { this.steht = t + 1.2 + 2.2 * this.zufall(); this.#spiele('schritt_beton', uhr.schlagFuer(t + .08), { staerke: .2 + .2 * this.zufall() }) } // Man steht nie ganz still
    if (g) {
      const s = uhr.schlagFuer(t + VORSPANN); if (g.naechster < s - 2) g.naechster = Math.ceil(s) // nach einer Pause nicht nachholen
      while (this.gang && g.naechster <= s) {
        const w = g.strecke[0]; if (!w || g.naechster > g.bis) { this.gang = null; if (this.setzen && this.an) { this.setzen = false; this.#spiele('holz', uhr.naechster(.5, .1), { staerke: .5 }) } break }
        // An der Tür bestimmt der Text nur die Länge der Gruppen. Auch beim Warten läuft das Schrittraster weiter.
        if (g.nach === 'aufbau' && !g.bis) {
          if (t - g.weiter > 3) { this.steht ??= t + 1; g.naechster += g.je; g.gruppe = 0; continue }
          if (g.weg >= .45 && g.weg < .9 && ++g.gruppe > (g.weg < .7 ? 4 : 3)) {
            g.naechster += g.je * (g.weg < .7 ? 1 : 2); g.gruppe = 0; continue
          }
        }
        this.#schritt(w[0], g.naechster); g.naechster += g.je; if (--w[1] <= 0) g.strecke.shift()
      }
    }
    if (!this.an || this.pausiert) return
    if (this.luecke && t + VORSPANN >= this.luecke.ab) {
      const { ab, bis } = this.luecke
      this.luecke = null
      if (t <= ab) this.#oeffne(ab, bis)
    }
    if (this.spalt && t < this.spalt.ende && this.platte()?.id !== this.spalt.id) this.#schliesse()
    if (this.spalt && t >= this.spalt.ende + 1) { this.spalt.aus.disconnect(); this.spalt = null }
    if (this.spalt && t < this.spalt.ruheBis) return
    if (this.bahn && t >= this.bahn) { this.#spiele('bahn', uhr.naechster(.25, .08), { staerke: .3 }); this.bahn = 0 }
    if (t < this.naechstes) return
    const w = EINZELN.filter(x => t - (this.zuletzt.get(x[0]) ?? -1e9) > x[3]), sum = w.reduce((a, x) => a + x[1], 0); let z = this.zufall() * sum; const e = w.find(x => (z -= x[1]) <= 0) ?? w[0]
    this.naechstes = t + 9 + this.zufall() * 14; if (!e) return
    this.zuletzt.set(e[0], t); this.#spiele(e[0], uhr.naechster(.25, .08), { staerke: e[2] * (.7 + .5 * this.zufall()), sekunden: 6 })
  }
}
