/**
 * Wo liegen die Finger? Wer zehn Finger lernt, muss das jederzeit sehen können: vor dem ersten Buchstaben, nach jeder Pause und wenn die Hände stocken.
 * Hier steht nur, wann. Das Pult zeigt es: 'grundstellung' {an, grund: 'anfang'|'pause'|'ruhe', kurz, dauer}. kurz: Die Grundreihe sitzt, es geht nach `dauer` Sekunden von selbst.
 */
import { LAYOUT } from '../layouts/aktiv.js'
import { tasteFuer } from './lernen/tastatur.js'

const ERSTES = 'zeigefinger ruhen'
export function ohneZeigefinger(text) {
  const wort = /^\p{L}{4,6}(?= |$)/u.exec(text)?.[0]
  return wort && [...wort].every(c => {
    const t = tasteFuer(c)
    return t && t.finger !== 3 && t.finger !== 6
  }) ? wort.toLowerCase() : null
}

export class Ruhewoerter {
  ab = 0
  wunsch(k, ctx) {
    if (!this.drop || !k.lernt || LAYOUT.id !== 'de' || ctx.moment !== 'groove' || ctx.vor?.ruhewort ||
        ctx.echt || ctx.streng || ctx.vorschlaege || ctx.raum === 'weg' || k.stand.zeilen < this.ab) return null
    if (!k.einmal.has(ERSTES)) return ERSTES
    if (!k.einmal.has('ruhe alle')) return 'alle'
    return !k.einmal.has('ruhe leise') && k.offeneZeichen().has('i') ? 'leise' : null
  }
  beginne(k, z) {
    delete z.fuehlen
    if (!this.drop || !k.lernt || z.messen || z.hinweis || z.probe || z.klopfen || z.moment !== 'groove' ||
        z.geschenkt?.length || !z.text.startsWith(z.ruhewort) || ohneZeigefinger(z.text) !== z.ruhewort) return
    if (!k.einmal.has(ERSTES)) {
      z.fuehlen = { text: 'F und J nur fühlen. Blick nach vorn.', bis: z.ruhewort.length }
      k.einmal.add(ERSTES)
    } else if (z.ruhewort === 'alle' || z.ruhewort === 'leise') k.einmal.add('ruhe ' + z.ruhewort)
    this.ab = k.stand.zeilen + 5
  }
}

export const RUHE = 4, KURZ = 1.6 // Sekunden

export class Grundstellung {
  /** @param {{bus, uhr, kern, schreiben, darf?:()=>boolean}} o darf: false, solange die Tafel gerade etwas anderes zeigt (Pause, Hörprobe, Feuer) */
  constructor({ bus, uhr, kern, schreiben, darf = () => true }) {
    Object.assign(this, { bus, uhr, kern, schreiben, darf }); this.an = false; this.fehlt = null; this.zuletzt = uhr.jetzt(); this.erinnert = false
    bus.hoere('zeile-neu', z => { this.zuletzt = Math.max(this.zuletzt, uhr.jetzt()); this.erinnert = false; if (z?.probe && !this.probe) this.zeige('anfang', LAYOUT.fuehlbar.join('')); this.probe = !!z?.probe })
    bus.hoere('taste', e => { if (e.geschenkt) return; this.zuletzt = uhr.jetzt(); if (!e.richtig) return; this.erinnert = false; this.fehlt?.delete(e.zeichen.toLowerCase()); if (!this.fehlt?.size) this.weg() })
    bus.hoere('plattenzeit', e => { this.hoertZu = e.an; if (e.an) this.weg() })
    bus.hoere('lernweg', e => { if (e.lernt && e.grund === 'wort') this.zeige('anfang'); else if (!e.lernt) this.weg() })
  }
  /** Für wen: alle auf dem Lernweg, und am Tor auch, wer noch nicht eingestuft ist. */
  get gilt() { return this.kern.weg === 'lernt' || this.kern.weg === null }
  /** @param {'anfang'|'pause'|'ruhe'} grund @param {string} [tasten] erst wenn alle diese gedrückt sind, verschwindet sie wieder, sonst mit dem nächsten richtigen Buchstaben */
  zeige(grund, tasten = '') {
    if (!this.gilt) return; const kurz = this.kern.lernt && this.kern.grundreiheSitzt
    this.an = true; this.fehlt = kurz ? null : new Set(tasten); this.bis = kurz ? this.uhr.jetzt() + KURZ : Infinity; this.bus.sende('grundstellung', { an: true, grund, kurz, dauer: kurz ? KURZ : null })
  }
  weg() { if (!this.an) return; this.an = false; this.fehlt = null; this.bus.sende('grundstellung', { an: false }) }
  /** Nach einer echten Pause: Die Hände waren woanders. */
  nachPause() {
    this.zuletzt = this.uhr.jetzt()
    // Eine Pause kann mitten in der freien Platte enden.
    if (!this.hoertZu && this.darf()) this.zeige('pause')
  }
  /** Mit der Regie zusammen rufen. */
  tick() {
    const t = this.uhr.jetzt(); if (this.an && t >= this.bis) this.weg()
    if (this.an || this.erinnert || !this.schreiben.zeile || this.schreiben.zeile.klopfen || !this.darf()) { if (!this.schreiben.zeile) this.zuletzt = t; return }
    if (t - this.zuletzt > RUHE) { this.erinnert = true; this.zeige('ruhe') } // einmal je Stocken, nicht als Blinklicht
  }
}
