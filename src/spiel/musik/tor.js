/**
 * Der erste Eindruck: Man klopft im Takt ans Tor, jede Taste ein Schlag, und es bleibt nicht ohne Antwort. Nach vier Schlägen lacht drinnen einer,
 * nach acht klopft es zurück, nach zwölf geht die Kette ab. Das Tor selbst öffnet der Einlass.
 * Aus dem Klopfen wird gemessen, wie spät der Ton am Ohr ist (kern/abgleich.js). Darum führt immer der Bass: Die eigene Faust ist
 * dumpf und leise, und keine Antwort fällt auf einen Schlag, auf den man selbst klopft.
 */
export class Tor {
  /** @param {{bus, uhr, klang, nah?:AudioNode, zufall?:()=>number}} o nah: der Eingang für alles, was bei einem steht (menge.raus) */
  constructor({ bus, uhr, klang, nah, zufall = Math.random }) {
    Object.assign(this, { uhr, klang, nah, zufall }); this.an = false; this.draussen = true; this.worte = 0
    bus.hoere('moment', e => { this.draussen = e.nach === 'einlass'; if (!this.draussen) this.an = false })
    bus.hoere('zeile-neu', z => { this.an = this.draussen && !!z?.klopfen; this.worte = 0 }) // Mitten in der Nacht nachgemessen wird ohne Tor
    bus.hoere('taste', e => { if (this.an && e.richtig && !e.still) this.#spiele('faust', uhr.schlagGeplant(), (e.zeichen === ' ' ? .45 : .8) + .3 * this.zufall()) })
    bus.hoere('wort', () => { if (this.an && ++this.worte % 4 === 0) this.#antworte(this.worte / 4) })
  }
  #spiele(name, schlag, staerke = 1) { this.klang.spiele(name, schlag, { staerke, ziel: this.nah }) }
  #antworte(nr) {
    const s = this.uhr.naechster(1, .12) + .4 // zwischen zwei Bässen
    if (nr === 1) this.#spiele('drinnen', s)
    else if (nr === 2) { this.#spiele('von_innen', s - .1); this.#spiele('von_innen', s + .4, .9) } // zwei kurz hintereinander, sonst geht es in den eigenen Schlägen unter. Noch schneller klang es wie ein Bellen
    else if (nr === 3) this.#spiele('riegel', s)
  }
}
