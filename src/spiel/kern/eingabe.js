/** Nimmt die Tasten entgegen. Zählt jeden Anschlag genau einmal, ohne auf ein Bild zu warten. */
import { tasteFuerCode, tasteFuer } from './lernen/tastatur.js'

const einZeichen = z => z.length === 1 || (z.length === 2 && (z.charCodeAt(0) & 0xFC00) === 0xD800 && (z.charCodeAt(1) & 0xFC00) === 0xDC00)

export class Eingabe {
  /** @param {{ziel:EventTarget, schreiben, tasten?:Record<string,(e)=>void>}} o tasten: Sondertasten nach event.code, z.B. F2 */
  constructor({ ziel, schreiben, tasten = {} }) {
    this.schreiben = schreiben; this.aktiv = true; this.zahl = 0
    ziel.addEventListener('keydown', e => this.#ab(e, tasten), { capture: true })
  }
  #ab(e, tasten) {
    if (tasten[e.code] && !e.altKey && !e.ctrlKey && !e.metaKey) { // Alt und Pfeil links gehört dem Browser und führt zur Raumauswahl zurück
      e.preventDefault(); if (!e.repeat) tasten[e.code](e); return
    }
    const graph213=!!e.getModifierState?.('AltGraph')
    if(e.isComposing || (e.isTrusted===false && !e.maustaste))return
    if((e.ctrlKey&&e.altKey)||graph213){
      const lage=tasteFuerCode(e.code)
      if(!einZeichen(e.key)||e.key===' '||e.key===lage?.klein||e.key===lage?.gross||
          /^Key[A-Z]$/.test(e.code)&&e.key.toUpperCase()===e.code.slice(3))return
    }
    if ((!graph213 && !!e.ctrlKey !== !!e.altKey) || e.metaKey || e.key === 'F5') { if (!e.altKey) e.preventDefault(); return } // Strg+Alt zusammen ist AltGr und bleibt erlaubt. Strg+W, Strg+R und F5 neben Umschalt und Zahlen dürfen die Nacht nicht beenden, Alt+F4 geht weiter
    if (e.key === 'Tab' || e.key === 'Backspace' || e.key === "'" || e.key === '/') e.preventDefault() // sonst springt der Browser
    if (e.repeat || !this.aktiv && !this.umleitung) {
      if (e.key === ' ' || e.key === 'Enter') e.preventDefault()
      return
    }
    if (e.key === 'Backspace') { if (!this.umleitung) this.schreiben.verwirfAuslassung(); return }
    const lage = tasteFuerCode(e.code), altgr = e.altKey || e.getModifierState?.('AltGraph')
    let z = lage && !altgr ? (e.shiftKey ? lage.gross : lage.klein) : e.key // die Lage zählt: Feststelltaste und fremde Belegung stören nicht
    if (z === 'Enter') z = ' '
    if (!z || z === 'Dead' || !einZeichen(z)) return
    if (z.charCodeAt(0) >= 0x80) z = z.normalize('NFC')
    e.preventDefault()
    // Nur echte Zeichen nach dem Pausenwort warten auf die Tonuhr. Escape bleibt sofort wirksam.
    if (this.aufwachen) { this.aufwachen.push(() => this.#ab(e, tasten)); return }
    if (this.umleitung) { this.umleitung(z, e.code, e.timeStamp || performance.now()); return }
    this.zahl++
    const t = lage ?? tasteFuer(z), f = t?.finger ?? 5
    this.schreiben.tippe(z, e.timeStamp || performance.now(), {
      eigen213: true, code: e.code, finger: f, hand: f < 5 ? 'l' : 'r', ...(e.maustaste && { maustaste: true })
    })
  }
}
