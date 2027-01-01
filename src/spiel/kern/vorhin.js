/**
 * „Wie hieß die Platte vorhin?“ Einmal je Nacht fragt jemand nach einer Platte, die der Spieler selbst ausgesucht hat und die mindestens zwei Platten her ist.
 * Nach der Frage erscheint der Titel in Punkten. Ohne Eingabe geht die Frage still weg.
 * Nichts davon zählt für den Lernstand: Einen Titel nicht zu wissen, ist kein Tippfehler.
 */
import { schreibbar } from './plattenwahl.js'
import { eigenerAnteil } from './lernen/stufen.js'
import { seltenheit } from './schreiben.js'

/** Sekunden ohne eine Taste, bis die Frage geht oder der Titel erscheint. */ export const GEDULD = 9, /** So viele Platten liegen mindestens dazwischen */ HER = 2, /** So oft daneben, dann erscheint der Titel */ DANEBEN = 3
const PUNKT = '•', ART = ['groove', 'rollen'], LANG = 62

/** „frage: …“, „frage-ohne: …“, „richtig: …“, „zeigen: …“, je Name beliebig viele. @returns {Record<string, string[]>} */
export function liesVorhin(text) {
  const w = { frage: [], 'frage-ohne': [], richtig: [], zeigen: [] }; for (const z of String(text ?? '').split(/\r?\n/)) { const m = /^(frage|frage-ohne|richtig|zeigen):\s*(\S.*?)\s*$/.exec(z); if (m) w[m[1]].push(m[2].replace(/[„“]/g, '')) /* Anführungszeichen kann niemand tippen */ } return w
}

export class Vorhin {
  /** @param {{bus, regie, kern, saetze:ReturnType<typeof liesVorhin>, worte?:Record<string,string>, zeige:(z:object|null)=>void, jetzt:()=>number, nr?:()=>number, darf?:()=>boolean, schon?:boolean}} o worte: das Wort jeder Platte, das bei der Wahl dabeistand. zeige: die Tafel. nr: die wievielte Nacht, damit nicht immer derselbe Satz kommt. schon: Heute wurde schon gefragt */
  constructor({ bus, regie, kern, saetze, worte = {}, zeige, jetzt, nr = () => 1, darf = () => true, schon = false }) {
    Object.assign(this, { bus, regie, kern, saetze, worte, zeige, jetzt, nr, darf, schon }); /** Selbst gewählte Platten, und wie viele seitdem kamen @type {{stueck:object, her:number}[]} */ this.gewaehlt = []; /** Der Titel wird gerade erraten */ this.offen = null; this.frage = null
    bus.hoere('platte-gewaehlt', e => this.gewaehlt.push({ stueck: e.stueck, her: -1 })); bus.hoere('stueck-an', e => {
      const g = this.gewaehlt.at(-1)
      if (g?.her === -1 && e.stueck && e.stueck.id !== g.stueck.id) this.gewaehlt.pop()
      for (const g of this.gewaehlt) g.her++
    })
    bus.hoere('zeile', e => this.#nach(e.zeile)); bus.hoere('moment', e => {
      this.frei = e.art === 'frei'; if (!this.frei && ART.includes(e.nach)) return
      if (this.frage && regie.einschub === this.frage.zeile) { regie.einschub = null; this.schon = false } // noch nicht gefragt
      this.#zu(); this.frage = null
    })
  }
  #satz(art, i = 0) { const l = this.saetze[art]; return l.length ? l[(this.nr() + i) % l.length] : null }
  /** Nach jeder Zeile: War das eben die Frage? Oder ist jetzt ein guter Moment für sie? */
  #nach(zeile) {
    const r = this.regie, f = this.frage; if (f && zeile === f.zeile) { this.frage = null; this.offen = { ...f.titel, frage: zeile.text, pos: 0, daneben: 0, seit: this.jetzt(), getippt: false }; this.#bild(); return }
    if (this.frei || this.schon || f || this.offen || r.einschub || r.geplant || !ART.includes(r.moment) || r.zeilen < 2 || r.schlange[0]?.wahl || !this.darf()) return
    const kann = this.gewaehlt.filter(g => g.her >= HER).map(g => ({ g, titel: schreibbar(g.stueck.titel, this.kern) })).filter(x => x.titel && x.titel.tipp.length <= LANG && eigenerAnteil(x.titel.tipp, this.kern.stand.stufe) === 1).at(-1); if (!kann) return
    const wort = this.worte[kann.g.stueck.id], mit = wort && this.#satz('frage')?.replace('<wort>', wort), text = mit && mit.length <= LANG ? mit : this.#satz('frage-ohne'); if (!text || text.length > LANG) return
    const fragt = { ...this.kern.fasse({ text, wirkungen: [] }) }
    if (r.platzVorhin && !r.platzVorhin(fragt, GEDULD)) return
    this.schon = true; this.frage = { zeile: fragt, titel: { stueck: kann.g.stueck, ...kann.titel } }; r.schiebEin(fragt)
  }
  #bild() { const o = this.offen, wort = [...o.anzeige].map((z, i) => i < o.pos || z === ' ' ? z : PUNKT).join(''); this.zeige({ frage: o.frage, worte: [wort], text: wort, pos: o.pos, raten: true }) }
  /** Nach einer Pause hängt die Frage wieder da, und die Geduld beginnt von vorn. */
  nochmal() { if (this.offen) { this.offen.seit = this.jetzt(); this.#bild() } }
  #zu() { if (!this.offen) return; this.offen = null; this.zeige(null) }
  /** Ein Buchstabe, während der Titel in Punkten dasteht. Groß oder klein ist gleich, den Abstand darf man weglassen. Der richtige klingt und leuchtet wie jeder andere, nur gelernt wird daran nichts: Darum heißt er für alle anderen geschenkt. */
  tippe(z, t, extra) {
    const o = this.offen; if (!o) return; o.seit = this.jetzt(); o.getippt = true; const gleich = (a, b) => a?.toLowerCase() === b.toLowerCase(); if (o.tipp[o.pos] === ' ' && z !== ' ') o.pos++
    if (gleich(o.tipp[o.pos], z)) {
      const pos = o.pos++, wort = o.tipp.lastIndexOf(' ', pos) + 1, ende = o.tipp.indexOf(' ', pos); this.bus.sende('taste', { ...extra, zeichen: o.tipp[pos], soll: o.tipp[pos], richtig: true, erster: true, geschenkt: true, pos, neu: o.pos, t, seltenheit: seltenheit(o.tipp[pos]), imWort: pos - wort, wortLaenge: (ende < 0 ? o.tipp.length : ende) - wort })
      if (o.pos >= o.tipp.length) this.#antworte('richtig'); else this.#bild(); return
    }
    if (z !== ' ' && ++o.daneben >= DANEBEN) this.#antworte('zeigen')
  }
  /** Der Satz danach ist wieder eine Zeile zum Tippen. */
  #antworte(art) {
    const o = this.offen, satz = this.#satz(art, 1); this.#zu(); this.bus.sende('vorhin', { gewusst: art === 'richtig', stueck: o.stueck }); if (!satz) return
    const kurz = satz.replace('<titel>', o.tipp).length > LANG ? '<titel>' : satz
    const f = this.kern.fasse({ text: kurz.replace('<titel>', o.tipp), wirkungen: [] }), anzeige = kurz.replace('<titel>', o.anzeige); this.regie.schreibe({ ...f, ...(anzeige.length === f.text.length ? { anzeige } : {}) })
  }
  tick() { const o = this.offen; if (o && this.jetzt() - o.seit > GEDULD) { if (o.getippt) this.#antworte('zeigen'); else this.#zu() } }
}
