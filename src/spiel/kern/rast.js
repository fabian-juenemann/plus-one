/**
 * Der große Break: ein paar Minuten am Feuer, in denen die Hände nichts tun müssen. Die Tafel schreibt sich selbst,
 * zwei reden, dazwischen ist es still. Wer früher zurück will, tippt „wieder rein“, sonst geht es von allein weiter.
 */
import { SPRACHE } from '../sprachen/aktiv.js'
import { befehl, angefangenerBefehl } from '../sprachen/befehle.js'

export const WORT = 'wieder rein'

/**
 * Szenen aus texte/hof.txt. `< Text` sagt die linke Stimme, `> Text` die rechte, `- Text` erzählt, `~ 8` schweigt acht Sekunden.
 * `{feuer}` am Zeilenanfang lässt dazu etwas hören. @returns {{name:string, zeilen:{seite:string, text:string, klang:string|null, ruhe:number}[]}[]}
 */
export function liesSzenen(inhalt) {
  const szenen = []; let ruhe = 0
  for (const roh of inhalt.split(/\r?\n/)) {
    const z = roh.trim(); if (!z || z.startsWith('#')) continue
    const kopf = /^\[(.+)\]$/.exec(z); if (kopf) { szenen.push({ name: kopf[1], zeilen: [] }); ruhe = 0; continue }
    const still = /^~\s*(\d+)$/.exec(z); if (still) { ruhe += +still[1]; continue }
    const m = /^([<>-])\s*(?:\{(\w+)\}\s*)?(.*)$/.exec(z); if (!m || !szenen.length) throw new Error('Hof: ' + z)
    szenen.at(-1).zeilen.push({ seite: { '<': 'l', '>': 'r', '-': 'm' }[m[1]], klang: m[2] ?? null, text: m[3].length > 62 ? m[3].slice(0, 61).trimEnd() + '…' : m[3], ruhe }); ruhe = 0
  }
  return szenen
}
/** Zeit zum Lesen, ohne Eile: ein Blick, dann rund 14 Zeichen je Sekunde. */
export const lesezeit = text => text ? 2.4 + text.length * .072 : 0

/** Verteilt eine Szene auf die Zeit. Übrige Zeit wird gleichmäßig zu Stille. @returns {{ab:number, dauer:number, zeile:object}[]} */
export function verteile(zeilen, sekunden, { anfang = 9, ende = 22 } = {}) {
  const fest = zeilen.reduce((a, z) => a + z.ruhe + lesezeit(z.text), 0), frei = Math.max(0, sekunden - anfang - ende - fest) / Math.max(1, zeilen.length)
  const lang = sekunden - anfang - ende, eng = fest > lang ? lang / fest : 1; let t = anfang
  return zeilen.map(z => { t += z.ruhe * eng; const e = { ab: t, dauer: lesezeit(z.text) * eng, zeile: z }; t += e.dauer + frei; return e })
}

/** Zwei Sekunden nach dem Satz. Nur die erste lange Lücke im Gespräch zählt. */
export function tuerpause(plan) {
  for (let i = 1; i < plan.length; i++) {
    const vor = plan[i - 1], ab = vor.ab + vor.dauer, bis = plan[i].ab
    if (ab >= 55 && ab <= 100 && bis - ab >= 9) return { ab: ab + 2, bis }
  }
  return null
}

export class Rast {
  /** @param {{bus, uhr, tafel, szenen, abend?:()=>number, zurueck:()=>void, frueh?:number, wort?:string, sprache?:string, wann?:(moment:object)=>boolean, anfang?:number, ende?:number, wartet?:()=>boolean}} o frueh: ab so vielen Sekunden steht das Wort auf der Tafel, das zurückführt. Tippen kann man es immer. wann: welcher Moment eine Rast ist. Folgen zwei aufeinander, ist es eine. anfang, ende: so viele Sekunden bleibt es davor und danach still. wartet: Steht noch eine angefangene Zeile da? Dann beginnt die Szene danach */
  constructor({ bus, uhr, tafel, szenen, abend = () => 0, zurueck, frueh = 45, wort = WORT, sprache = SPRACHE.id, wann = e => e.nach === 'rast', anfang, ende, wartet = () => false }) {
    Object.assign(this, { bus, uhr, tafel, szenen, abend, zurueck, frueh, wort, wartet, sprache }); this.an = false; this.pos = 0
    bus.hoere('moment', e => {
      if (wann(e)) { if (this.steht) return; const s = szenen[abend() % Math.max(1, szenen.length)]; this.an = this.steht = true; this.frei = e.art === 'frei'; this.pos = 0; this.anzeige = befehl(wort, sprache); this.nr = 0; this.gezeigt = false; this.ab = uhr.zeitFuer(e.schlag); this.plan = s ? verteile(s.zeilen, e.sekunden, { anfang, ende }) : []; if (!this.pausiert) tafel.rast({})
        if (e.nach === 'rast' && !this.frei) {
          const l = tuerpause(this.plan)
          if (l) bus.sende('hof-luecke', { ab: this.ab + l.ab, bis: this.ab + l.bis, pause: !!this.pausiert })
        }
      }
      else if (this.steht) { this.an = this.steht = false; if (!this.pausiert) tafel.rast(null) }
    })
  }
  /** Die Tafel blendet nach der Wanduhr aus. Nach der Pause gilt wieder die Zeit der Platte. */
  pause(an) {
    this.pausiert = an
    if (this.steht && !this.frei) this.bus.sende('hof-pause', { an })
    if (an) { this.verborgen = this.steht; return }
    if (!this.steht) { if (this.verborgen) this.tafel.rast(null); return }
    this.tafel.rast({ wort: this.gezeigt || this.pos ? this.anzeige : null, pos: this.pos })
    const p = this.plan[this.nr - 1]; if (p) this.#zeige(p, this.uhr.jetzt() - this.ab)
  }
  /** Tasten während der Rast. Alles andere als das eine Wort darf man einfach so klimpern. */
  tippe(z) {
    if (!this.an || this.pausiert) return; const c = z.toLowerCase(), vorher = this.pos
    const anfang = this.anzeige.slice(0, vorher) + c
    const weiter = angefangenerBefehl(this.wort, anfang, this.sprache)
    const neu = weiter || angefangenerBefehl(this.wort, c, this.sprache)
    this.anzeige = neu || befehl(this.wort, this.sprache)
    this.pos = weiter ? anfang.length : neu ? 1 : 0
    if (this.frei && this.gezeigt && this.pos === vorher) { // wenn sich am Wort nichts tut, antwortet das Licht, höchstens einmal je Schlag
      const schlag = this.uhr.naechster(1, .06); if (schlag !== this.licht) { this.licht = schlag; this.bus.sende('einsatz', { schlag, staerke: .2 }) }
    }
    if (this.frei) this.gezeigt = true
    this.tafel.rast({ wort: this.pos || this.gezeigt ? this.anzeige : null, pos: this.pos })
    if (this.pos === this.anzeige.length) { this.an = false; if (!this.frei) this.bus.sende('hof-aufbruch', {}); this.zurueck() } // der Aufbau räumt die Tafel schon hier ab
  }
  tick() {
    if (!this.an || this.pausiert) return; if (!this.nr && this.wartet()) this.ab = this.uhr.jetzt(); const t = this.uhr.jetzt() - this.ab
    if (!this.gezeigt && t > this.frueh) { this.gezeigt = true; this.tafel.rast({ wort: this.anzeige, pos: this.pos }) }
    while (this.nr < this.plan.length && t > this.plan[this.nr].ab + this.plan[this.nr].dauer + .1) this.nr++ // nach einem Hänger nichts nachholen
    const p = this.plan[this.nr]; if (!p || t < p.ab) return
    this.nr++; if (p.zeile.klang) this.bus.sende('wirkung', { name: p.zeile.klang, staerke: .9, schlag: this.uhr.naechster(.25, .08) })
    this.#zeige(p, t)
  }
  #zeige(p, t) { if (p.zeile.text && t < p.ab + p.dauer) this.tafel.rast({ zeile: p.zeile.text, seite: p.zeile.seite, dauer: p.ab + p.dauer - t }) }
}
