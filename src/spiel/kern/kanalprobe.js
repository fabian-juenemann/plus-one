/**
 * Die Kanalprobe am Tor: Jeder Finger hat seinen Fader. Der erste richtige Druck eines Fingers zieht ihn hoch und öffnet hörbar mehr Musik,
 * der Daumen auf der Leertaste macht das Tor auf, und alles läuft. Es soll sich anfühlen, als führe man eine Anlage hoch, nicht wie ein Tippkurs.
 * Die Zeile selbst (probe: true) kommt aus kern/lernen, hier wird sie zu Musik. Nach außen: 'kanal' {finger, nr 0..9, von, anteil, zeichen, t}.
 */
export const VON = 9
const dB = x => 10 ** (x / 20)
/** So lange darf es am Tor ohne Finger ganz still sein, in Sekunden. Danach kommt die Kick leise und dumpf von draußen, sonst säße in der Stille, wer die Hände wegnimmt, etwa um die Ohrhörer zu wechseln. */
export const GEDULD = 4, DRAUSSEN = dB(-15)
/** Was nach so vielen Fadern zu hören ist: erst die Kick, dann der Bass, dann die Becken, zuletzt der Rest. tief ist, wie hell es klingt, in Hertz. */
export const STUFEN = [
  { schlagzeug: 0, bass: 0, rest: 0, tief: 150 }, { schlagzeug: dB(-7), bass: 0, rest: 0, tief: 170 }, { schlagzeug: 1, bass: 0, rest: 0, tief: 420 },
  { schlagzeug: 1, bass: dB(-7), rest: 0, tief: 600 }, { schlagzeug: 1, bass: 1, rest: 0, tief: 1000 }, { schlagzeug: 1, bass: 1, rest: 0, tief: 5500 },
  { schlagzeug: 1, bass: 1, rest: dB(-14), tief: 7500 }, { schlagzeug: 1, bass: 1, rest: dB(-7), tief: 10000 }, { schlagzeug: 1, bass: 1, rest: dB(-2), tief: 15000 }, { schlagzeug: 1, bass: 1, rest: 1, tief: null }
]

export class Kanalprobe {
  /** Nach der Regie und der TonRegie erzeugen: Deren Griffe am Tor kommen zuerst, dieser hier gilt. @param {{bus, uhr, mischer?, klang?}} o */
  constructor({ bus, uhr, mischer = null, klang = null }) {
    Object.assign(this, { bus, uhr, mischer, klang }); this.offen = null
    bus.hoere('zeile-neu', z => { if (!z?.probe) this.offen = null; else if (!this.offen) this.#beginne() })
    bus.hoere('taste', e => { if (this.offen && e.richtig && !e.geschenkt) this.#taste(e) })
    bus.hoere('zeile', e => { if (this.offen && !e.zeile.mehr) this.#fertig(e) }) // mehr: erst F und J, dann die eigentliche Zeile
  }
  #beginne() { this.offen = new Set(); this.#sende(null, '', this.uhr.jetzt() * 1000); this.#stelle(0, .05); this.mischer?.vorn?.spur.schlagzeug?.auf?.(DRAUSSEN, this.uhr.naechster(1, GEDULD), 4) /* der erste Finger nimmt das wieder weg */ }
  #taste(e) {
    const f = e.finger === 4 ? 5 : e.finger
    if (!this.offen.has(f)) {
      this.offen.add(f); this.#sende(f, e.zeichen, e.t)
      if (!this.klang?.barntaktil?.ersetzt(e)) this.klang?.spiele('klick', this.uhr.naechster(1, .02), { staerke: .5 })
    }
    this.#stelle(this.offen.size, .12)
  }
  /** Der letzte Druck: Alles ist offen, auch wenn ein Finger ausgelassen wurde. Das Tor geht auf. */
  #fertig({ zeile, t }) {
    const warVoll = this.offen.size >= VON; this.#stelle(VON, .05); this.offen = null
    if (!warVoll) this.bus.sende('kanal', { finger: null, nr: VON, von: VON, anteil: 1, zeichen: '', t })
    if (!(zeile.wirkungen ?? []).some(w => w.name === 'tor')) this.bus.sende('wirkung', { name: 'tor', staerke: 1, schlag: this.uhr.naechster(1, .06), wort: '' })
  }
  #sende(finger, zeichen, t) { const nr = this.offen.size; this.bus.sende('kanal', { finger, nr, von: VON, anteil: nr / VON, zeichen, t }) }
  #stelle(nr, tau) {
    const k = this.mischer?.vorn; if (!k) return; const s = STUFEN[Math.min(nr, VON)]
    for (const n of ['schlagzeug', 'bass', 'rest']) k.spur[n]?.folge(s[n], tau)
    k.tiefpass.folge(s.tief ?? k.auf, tau); k.pegel.folge(.6 + .4 * nr / VON, tau)
  }
}
