/**
 * Was in den 80 Takten geschieht, in denen niemand tippt (handruhe.js). Es soll der Moment sein, in dem man vom Pult aufschaut: Die Platte erzählt ihre eigene Geschichte, der Raum übernimmt,
 * und im Break kommt die Figur zurück, die der Spieler sich im letzten Aufbau selbst geschrieben hat, langsam und allein.
 * Alles geht über den Bus, dieselben Ereignisse wie im übrigen Abend: Rufe haben einen Platz und einen Menschen im Bild, 'einsatz' lässt Strahlen und Kugel aufgehen, ohne einen Ton dazuzulegen.
 */
import { halbton } from '../musik/motiv.js'

/** [Takt seit Beginn des Moments, Ereignis, Name oder Stärke]. Zwischen zwei Stimmen liegen mindestens acht Takte: Man soll hören, nicht bespielt werden. */
export const VERLAUF = {
  groove: [[8, 'einsatz', .3], [16, 'wirkung', 'rufe'], [32, 'wirkung', 'klatschen'], [40, 'einsatz', .6], [48, 'wirkung', 'pfiffe'], [56, 'wirkung', 'klatschen']],
  break: [[1, 'wirkung', 'raunen'], [4, 'melodie'], [12, 'wirkung', 'klatschen'], [14, 'wirkung', 'rufe']]
}
/** Die Figur dauert acht Schläge, hier läuft sie halb so schnell. Beim zweiten Mal hebt sich ihr Ende eine Oktave. */
const RUNDEN = 2, LANG = 16

export class Ruhebogen {
  /** @param {{bus, uhr, klang:{note:Function, skala:string}, figur:()=>{pos:number, stufe:number, kraft:number}[]}} o figur: die Noten aus dem letzten Drop. Weniger als drei sind keine Melodie, dann bleibt der Break der Platte */
  constructor({ bus, uhr, klang, figur = () => [] }) {
    Object.assign(this, { bus, uhr, klang, figur }); this.offen = []
    bus.hoere('moment', e => {
      this.offen = []; if (e.art !== 'frei') return // wer „weiter“ tippt, nimmt alles mit, was noch käme
      for (const [takt, art, was] of VERLAUF[e.nach] ?? []) if (art === 'melodie') this.#melodie(e.schlag + takt * 4); else this.offen.push({ schlag: e.schlag + takt * 4, tu: s => bus.sende(art, art === 'einsatz' ? { schlag: s, staerke: was } : { name: was, schlag: s, staerke: .8 }) })
      this.offen.sort((a, b) => a.schlag - b.schlag)
    })
  }
  #melodie(ab) {
    const l = this.figur() ?? []; if (l.length < 3) return
    this.offen.push({ schlag: ab, tu: s => this.bus.sende('einsatz', { schlag: s, staerke: .4 }) }) // die Kugel geht auf, wenn sie beginnt
    for (let r = 0; r < RUNDEN; r++) for (const n of l) this.offen.push({ schlag: ab + r * LANG + n.pos / 2, tu: s => this.klang.note('glanz', 62, halbton(n.stufe, this.klang.skala) + (r && n.pos >= 22 ? 12 : 0), s, { pegel: 1 + 20 * Math.log10(n.kraft), echo: .42, hell: .3, pan: n.pos % 2 ? .22 : -.22 }) })
  }
  /** Etwa 40 mal je Sekunde. Was nach einem Hänger schon vorbei ist, fällt weg. */
  tick() { const s = this.uhr.schlagGeplant(); while (this.offen.length && this.offen[0].schlag <= s + .5) { const e = this.offen.shift(); if (e.schlag >= s - .5) e.tu(e.schlag) } }
}
