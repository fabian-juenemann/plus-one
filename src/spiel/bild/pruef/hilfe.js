/**
 * Bildprobe für die reine Lichtseite. Sie kennt weder spiel.js noch
 * die zweite Leinwand. Nur der explizite Aufruf aus dem Aufnahmeauftrag
 * verbindet beide für die Kamera. Keine nachgezeichnete Hilfe.
 */
import { Schreiben } from '../../kern/schreiben.js'
import { Kombo } from '../../kern/kombo.js'
import { Pause } from '../../kern/pause.js'
import { Hilfe } from '../../kern/hilfe.js'
import { Tafel } from '../tafel.js'
import { griff } from '../finger.js'
import { Uebersicht } from '../uebersicht.js'

export function pruefeHilfe(S, B, { raum, texte, fall }) {
  const R = B.renderer, leinwand = R.domElement
  const ausgabe = new OffscreenCanvas(1920,1200), c = ausgabe.getContext('2d')
  const bus = S.bus, zeit = () => S.n / 30
  const uhr = { jetzt: zeit, schlagAmOhr: () => S.schlag, naechster: n => Math.ceil(S.schlag/n)*n }
  const tafel = new Tafel({ bus, canvas: new OffscreenCanvas(1280,280), schlag: uhr.schlagAmOhr,
    hilfe: () => fall === 'pfeil' ? { staerke: 1, neu: true } : 0 })
  const schreiben = new Schreiben(bus)
  new Kombo({ bus })
  const bt = { raum, tafel, bus, uhr, schreiben, kern: { einmal: new Set() }, regie: {},
    einstellungen: {}, darf: () => !pause.offen, vorn: () => true }
  const uebersicht = new Uebersicht({ eltern: { append() {} }, offen: () => 'asdfjklöen' })
  const weiter = () => { pause.zu(); tafel.zeige(null); uebersicht.zeige(false) }
  const pause = new Pause({ worte: { weiter, alles() {}, takt() {}, buch() {}, mehr() {}, schluss() {} }, zeige: z => tafel.zeige(z) })
  const hilfe = pause.hilfe = new Hilfe({ bt, uebersicht, weiter, texte, zeit })
  Tafel.schrift('/schrift/atkinson.woff2').catch(() => {})
  const tippe = z => {
    const f = griff(z).finger
    schreiben.tippe(z, zeit()*1000, { finger: f, hand: f < 5 ? 'l' : 'r' })
  }
  const szene = S.schritt, bild = B.zeichne
  S.taste = Infinity // die Zufallshand der Lichtseite schweigt
  const satz = 'keiner geht heute heim'
  S.schritt = function (...args) {
    const n = S.n
    if (n === 1) schreiben.setze(fall === 'pfeil' ? { text: '2 mal im Takt' } :
      fall === 'blass' ? { text: 'Lass sie laufen', geschenkt: [1,6,9] } : { text: satz })
    if (n === 1) tafel.bild(performance.now())
    if (fall === 'rettung') {
      // 225 Tasten je Minute. Stufe zwei, ein Fehlgriff, Esc und H.
      if (n >= 9 && n <= 121 && (n-9)%8 === 0) tippe(satz[(n-9)/8])
      if (n === 132) tippe('x')
      if (n === 159) pause.auf()
      if (n === 166) pause.tippe('h')
      if (n >= 200 && n <= 240 && n%10 === 0) pause.tippe('leise'[(n-200)/10])
      if (n === 279) pause.tippe(' ', 'Enter')
      if (n >= 306 && n < 306+(satz.length-15)*9 && (n-306)%9 === 0) tippe(satz[15+(n-306)/9])
    } else {
      if (n === 94) pause.auf()
      if (n === 101) for (const z of 'hilfe') pause.tippe(z)
      if (n === 155) for (const z of fall === 'pfeil' ? 'finger' : 'ds') pause.tippe(z)
      if (n === 215) pause.tippe(' ', 'Enter')
    }
    const z = szene.apply(this,args)
    return z
  }
  B.zeichne = function (...args) {
    R.domElement = leinwand
    const v = bild.apply(this,args)
    hilfe.gerade.tick(); tafel.bild(performance.now())
    c.drawImage(leinwand,0,0,1920,1200); c.drawImage(tafel.canvas,320,290)
    if (hilfe.seite?.finger) c.drawImage(uebersicht.canvas,360,618)
    R.domElement = ausgabe
    return v
  }
  return { pause, hilfe, schreiben, tafel }
}
