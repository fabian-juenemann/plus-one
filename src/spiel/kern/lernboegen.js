/**
 * Bögen für langsame Hände. Wer mit zehn Fingern neu anfängt, schafft 30 bis 60 Anschläge in der Minute: Ein gewöhnliches Stück mit acht Zeilen
 * wären zehn Minuten ohne Drop. Hier hat jedes Stück einen, und es bleibt bei vier bis fünf Minuten dazwischen. Auf dem Lernweg gilt das bei jedem Tempo:
 * Wer kurz in zwei Finger zurückfällt, ist plötzlich viermal so schnell und bekäme sonst ein langes Stück ohne Drop. Schnelle Hände bekommen nur mehr Zeilen dazwischen.
 * Die Abläufe sind dieselben wie auf dem freien Weg, nur knapper. Wie viele Zeilen ein Stück hat, schwankt um denselben Mittelwert: Geübt wird gleich viel.
 */
import { Boegen, BOEGEN } from './boegen.js'
export const LANGSAM = 95
const KNAPP = { break: { takte: 4, zeilen: 1, zeichen: 22 }, aufbau: { zeichen: 26 }, 'aufbau.treibend': { zeichen: 26 }, 'aufbau.kurz': { zeichen: 26 } }
const FLOTT = { break: { takte: 8, zeilen: 2, zeichen: 45 }, aufbau: { zeichen: 70 }, 'aufbau.treibend': { zeichen: 70 }, 'aufbau.kurz': { zeichen: 45 } }

export class LernBoegen extends Boegen {
  /** @param {ConstructorParameters<typeof Boegen>[0] & {tempo:()=>number, lernt?:()=>boolean}} o tempo: Anschläge je Minute, die gerade wirklich ankommen. lernt: auf dem Lernweg gelten die knappen Bögen immer */
  constructor({ lernt = () => false, ...o }) { super(o); this.lernt = lernt }
  get knapp() { return this.lernt() || this.tempo() < LANGSAM }
  /** Ein Stück ohne Drop gibt es hier nicht. */
  waehle(raum) { const n = super.waehle(raum); if (n !== 'strom' || !this.knapp) return n; const m = this.anders('schub'); return m === 'strom' ? 'schub' : m }
  /** Nach der Tür rollt es für langsame Hände kürzer, sonst liefe dort schon die längste Strecke des Raums. */
  tuer() { return this.knapp && this.tempo() < 140 ? { rollen: { takte: 16, zeilen: this.tempo() < 60 ? 1 : 2 } } : {} }
  /** Zwei Anläufe und ein Break wären für langsame Hände anderthalb Minuten ohne Bass: Die Täuschung steigt für sie gleich aus dem Groove auf. */
  naechster(raum, echt) { const k = super.naechster(raum, echt); return this.knapp ? { ...k, ...(k.name === 'taeuschung' && this.tempo() < 80 ? { ablauf: k.ablauf.filter(x => x !== 'break') } : {}), fliesst: false, zugabe: false } : k }
  grund() { return this.knapp ? this.tempo() < 140 ? KNAPP : FLOTT : null }
  laengen(k) {
    if (!this.knapp) return super.laengen(k)
    const t = this.tempo(), halb = k.ablauf.filter(x => x === 'groove').length > 1 ? .5 : 1, l = [] // zwei Grooves teilen sich die Zeilen
    if (t >= 140) { for (const g of [16, 24, 32, 40, 48]) for (const r of [16, 24, 32]) l.push({ groove: { takte: g, zeilen: Math.max(1, Math.round(g * 9 / 40)) }, rollen: { takte: r, zeilen: Math.round(r / 6) } }); return l }
    const n = t < 45 ? 2 : t < 70 ? 3 : t < 100 ? 4 : 5, r = t < 60 ? 1 : 2
    for (const d of [-2, -1, 0, 1, 2]) for (const e of [0, 1]) if (n + d > 0) l.push({ groove: { takte: (n + d) * halb >= 2 ? 16 : 8, zeilen: Math.max(1, Math.round((n + d) * halb)) }, rollen: { takte: e ? 24 : 16, zeilen: r + e } })
    return l
  }
  /** Der Break vor dem Gipfel dauert auch mit langsamen Händen nur rund 35 Sekunden: Eine Minute ohne Bass ist zu viel. */
  gross() { return this.knapp ? { break: { takte: 16, zeilen: 2, zeichen: this.tempo() < 110 ? Math.round(Math.max(20, this.tempo() * .55)) : 90, folgen: this.tempo() < 110 ? 1 : 2 }, aufbau: { zeichen: 190 }, rollen: this.tempo() < 140 ? { takte: 32, zeilen: 2 } : BOEGEN.gipfel.bogen.rollen } : {} }
  nachschlag(druck) { return this.knapp ? null : super.nachschlag(druck) }
}
