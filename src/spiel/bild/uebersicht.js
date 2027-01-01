/**
 * Die Übersicht in der Pause: die Tastatur, jede Taste in der Farbe ihres Fingers, die Finger stehen als Wort darunter.
 * Was noch nicht dran war, ist blasser. Einmal gezeichnet beim Aufgehen, danach kostet sie nichts. Die Zuordnung kommt allein aus kern/lernen/tastatur.js.
 */
import { TASTEN, UMSCHALT } from '../kern/lernen/tastatur.js'
import { FARBE, HEIM, KURZ } from './finger.js'
import { SPRACHE } from '../sprachen/aktiv.js'
import { LAYOUT } from '../layouts/aktiv.js'

const en = SPRACHE.id === 'en'
export const kurzname = en ? ['pinky', 'ring', 'middle', 'index', 'thumb', 'thumb', 'index', 'middle', 'ring', 'pinky'] : KURZ

const T = 74, X0 = 46, Y0 = 34, FUGE = 7
export const GROESSE = { w: 1200, h: 486 }
/** Ein Platz je Taste in Bildpunkten: {x, y, w, h, finger, schrift, zweite, heim}. Rein, damit es prüfbar bleibt. */
export function plaetze() {
  const l = TASTEN.map(t => {
    const leer = t.reihe === 'leer', w = leer ? 6 : 1, x = leer ? 4 : t.x, gross = t.gross !== t.klein && t.gross.toLowerCase() !== t.klein
    return { x: X0 + x * T, y: Y0 + t.y * T, w: w * T - FUGE, h: T - FUGE, finger: t.finger, schrift: leer ? (en ? 'Space' : 'Leertaste') : t.klein === 'ß' ? 'ß' : t.klein.toUpperCase(), zweite: gross ? t.gross : '', zeichen: t.klein, heim: !leer && HEIM[t.finger] === t.klein.toUpperCase() }
  })
  for (const [u, x, w] of [[UMSCHALT.ShiftLeft, 0, LAYOUT.umschaltLinks], [UMSCHALT.ShiftRight, 12.25, 2.5]]) l.push({ x: X0 + x * T, y: Y0 + 3 * T, w: w * T - FUGE, h: T - FUGE, finger: u.finger, schrift: '⇧', zweite: '', zeichen: null, heim: false })
  return l
}

export class Uebersicht {
  /** @param {{eltern:HTMLElement, offen:()=>Iterable<string>}} o offen: alle Zeichen, die schon gelernt werden oder sitzen */
  constructor({ eltern, offen }) {
    this.offen = offen; const c = this.canvas = document.createElement('canvas'); c.id = 'uebersicht'; c.width = GROESSE.w; c.height = GROESSE.h
    c.style.cssText = `position:absolute;left:${(1920 - GROESSE.w) / 2}px;top:618px;pointer-events:none;opacity:0;transition:opacity .5s`; eltern.append(c)
  }
  zeige(an) { if (an) this.#male(); this.canvas.style.opacity = an ? 1 : 0 }
  #male() {
    const c = this.canvas.getContext('2d'), offen = new Set([...this.offen()].map(z => z.toLowerCase())), { w, h } = GROESSE
    c.clearRect(0, 0, w, h); c.globalAlpha = .86; c.fillStyle = '#0b0908'; c.beginPath(); c.roundRect(0, 0, w, h, 16); c.fill(); c.globalAlpha = 1; c.textBaseline = 'alphabetic'
    for (const t of plaetze()) {
      const da = t.zeichen === null || t.zeichen === ' ' || offen.has(t.zeichen), farbe = FARBE[t.finger], m = t.x + t.w / 2
      c.beginPath(); c.roundRect(t.x, t.y, t.w, t.h, 9); c.fillStyle = farbe; c.globalAlpha = t.heim ? .92 : da ? .34 : .07; c.fill(); c.globalAlpha = da ? .95 : .30; c.strokeStyle = farbe; c.lineWidth = 2; c.stroke()
      c.fillStyle = t.heim ? '#14100c' : da ? '#fbf3e6' : farbe; c.globalAlpha = da ? 1 : .55; c.textAlign = 'center'
      if (t.schrift === '⇧') { c.strokeStyle = c.fillStyle; c.lineWidth = 3; const y = t.y + t.h / 2; c.beginPath(); for (const [a, b] of [[0, -16], [15, 0], [7, 0], [7, 14], [-7, 14], [-7, 0], [-15, 0]]) c.lineTo(m + a, y + b); c.closePath(); c.stroke(); continue }
      c.font = t.w > T ? '520 24px Tafel' : '640 34px Tafel'; c.fillText(t.schrift, t.zweite ? m - 9 : m, t.y + (t.w > T ? 42 : 45)); if (t.zweite) { c.font = '520 20px Tafel'; c.fillText(t.zweite, m + 20, t.y + 26) }
      if (LAYOUT.fuehlbar.includes(t.zeichen)) { c.beginPath(); c.roundRect(m - 12, t.y + t.h - 12, 24, 4, 2); c.fill() } // hier fühlt man den Strich
    }
    // Die Finger beim Namen: jedes Wort steht unter der Ruhetaste seines Fingers
    const y = Y0 + 5 * T + 26; c.textAlign = 'center'; c.font = '560 24px Tafel'
    HEIM.forEach((z, i) => { if (z === ' ') return; const p = plaetze().find(q => q.schrift === z), m = p.x + p.w / 2; c.globalAlpha = 1; c.fillStyle = FARBE[i]; c.fillText(kurzname[i], m, y) })
    c.fillStyle = FARBE[4]; c.fillText(kurzname[4], X0 + 7 * T - FUGE / 2, y); c.font = '480 20px Tafel'; c.globalAlpha = .7; c.fillStyle = '#cfc3b2'
    c.fillText(en ? 'Left hand' : 'linke Hand', X0 + 3.25 * T, y + 28); c.fillText(en ? 'Right hand' : 'rechte Hand', X0 + 9.25 * T, y + 28); c.globalAlpha = 1
  }
}
