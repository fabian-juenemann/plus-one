/**
 * Die ersten Sekunden am Pult, einmal im Leben: Jemand übergibt dir die Nacht. Kein Lehrtext, man tippt einen Satz, und die Platte spielt die übrigen Buchstaben mit.
 * Dazu die kleinen Sätze, die genau dann einmal unter der Zeile stehen, wenn etwas zum ersten Mal vorkommt. Die Texte stehen in texte/worte/einfuehrung.txt.
 */
import { fasse } from './lernen/texte.js'

/** @returns {{uebergaben:Record<string, {art:'sagt'|'tippt', text:string, dauer:number}[]>, einmal:Record<string,string>}} */
export function liesEinfuehrung(inhalt = '') {
  inhalt=erklaere785(inhalt)
  const uebergaben = {}, einmal = {}; let hier = null
  for (const roh of inhalt.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const z = roh.trim(); if (!z || z.startsWith('#')) continue
    const k = /^\[([^\]]+)\]$/.exec(z); if (k) { hier = k[1].trim().toLowerCase(); if (hier !== 'zum ersten mal') uebergaben[hier] = []; continue }
    if (hier === 'zum ersten mal') { const i = z.indexOf(':'); if (i > 0) einmal[z.slice(0, i).trim().toLowerCase()] = z.slice(i + 1).trim(); continue }
    const l = uebergaben[hier], art = { '<': 'sagt', '=': 'tippt', '~': 'dauer' }[z[0]], rest = z.slice(1).trim(); if (!l || !art || !rest) continue
    if (art === 'dauer') { if (l.length) l.at(-1).dauer = Math.min(8, Number(rest) || 0) } else l.push({ art, text: rest, dauer: 0 })
  }
  return { uebergaben, einmal }
}

const TEMPO = 26, MINDESTENS = .7 // Zeichen je Sekunde, die sich die Tafel selbst schreibt. Sekunden, bevor eine Taste weiterschalten darf

export class Uebergabe {
  /** @param {{schritte:{art:string, text:string, dauer:number}[], bus, jetzt:()=>number, zeige:(z:object|null)=>void, setze:(zeile:object)=>void, tasten:(f:((z:string)=>void)|null)=>void, zeichen:()=>Set<string>, fertig:()=>void}} o
   *  jetzt: Tonuhr in Sekunden, sie steht in der Pause. tasten: wem die Tasten gehören, null heißt der Zeile */
  constructor(o) { Object.assign(this, o); this.nr = -1; this.laeuft = false; this.bus.hoere('zeile', e => { if (this.offen && e.zeile === this.zeile) { this.zeile = null; this.#weiter() } }) }
  get offen() { return this.laeuft }
  beginne() { this.laeuft = true; this.#weiter() }
  #weiter() {
    const s = this.schritt = this.schritte[++this.nr]; this.seit = this.jetzt(); this.pos = -1
    if (!s) { this.laeuft = false; this.zeige(null); this.tasten(null); this.fertig(); return }
    if (s.art === 'sagt') { this.tasten(() => this.#taste()); this.#male(0); return }
    const l = fasse({ text: s.text, wirkungen: [] }, this.zeichen()); this.zeige(null); this.tasten(null); this.zeile = { text: l.text, wirkungen: [], geschenkt: l.fehlt, messen: true, uebergabe: true }; this.setze(this.zeile)
  }
  #male(pos) { if (pos === this.pos) return; this.pos = pos; this.zeige({ text: this.schritt.text, pos, hinweis: null, sagt: true }) }
  /** Wer es eilig hat, tippt einfach weiter: Der Satz steht ganz da, dann kommt der nächste. */
  #taste() { const s = this.schritt, da = this.jetzt() - this.seit; if (s?.art !== 'sagt' || da < MINDESTENS) return; if (this.pos < s.text.length) { this.seit = this.jetzt() - s.text.length / TEMPO; this.#male(s.text.length) } else this.#weiter() }
  /** Nach einer Pause wieder hinhängen. */
  nochmal() { if (!this.offen) return; if (this.schritt.art === 'sagt') { const p = this.pos; this.pos = -1; this.tasten(() => this.#taste()); this.#male(p) } else this.tasten(null) }
  tick() {
    const s = this.schritt; if (!this.offen || s.art !== 'sagt') return; const t = this.jetzt() - this.seit
    this.#male(Math.min(s.text.length, Math.floor(t * TEMPO))); if (t >= s.text.length / TEMPO + s.dauer) this.#weiter()
  }
}

/** Sagt jeden der kleinen Sätze genau einmal im Leben, und nie zwei dicht hintereinander. */
export class ZumErstenMal {
  /** @param {{bus, texte:Record<string,string>, schon:Set<string>, zeige:(text:string)=>void, jetzt:()=>number, abstand?:number}} o schon: was dieser Spieler schon gehört hat, wird hier fortgeschrieben */
  constructor({ bus, texte, schon, zeige, jetzt, abstand = 20 }) {
    let zuletzt = -Infinity, naechste = null
    const sag = name => { if (!texte[name] || schon.has(name) || jetzt() - zuletzt < abstand) return false; zuletzt = jetzt(); schon.add(name); zeige(texte[name]); return true }
    bus.hoere('taste-fest', () => sag('finger geht weg')); bus.hoere('taste-wieder', () => sag('finger kommt wieder'))
    // Diese drei gehören zur nächsten Zeile: Sie stehen erst da, wenn man sie auch lesen kann
    bus.hoere('zeichen-neu', () => { naechste ??= 'taste neu' }); bus.hoere('moment', e => { naechste = e.nach === 'aufbau' ? 'aufbau' : e.nach === 'uebergang' && e.vonHand ? 'übergang' : naechste === 'taste neu' ? naechste : null })
    bus.hoere('zeile-neu', z => {
      if (z.uebergabe || z.probe || z.klopfen) return
      // Im Pultkurs braucht der erste Daumengriff die Hinweiszeile selbst.
      if (naechste === 'aufbau' && z.grundkurs && z.hinweis) return
      const n = naechste; naechste = null
      if (n && sag(n)) return
      if (z.wirkungen?.some(w => w.name !== 'jetzt') && !z.anlass) sag('wort wirkt')
    })
  }
}

function erklaere785(s){
 return s.replaceAll('< Tipp den Buchstaben über dem hellen Strich.','< Tipp das Zeichen im hellen Feld.')
  .replaceAll('< Type the letter above the bright line.','< Type the character in the lit box.')
}
