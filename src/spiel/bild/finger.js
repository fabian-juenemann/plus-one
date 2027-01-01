/**
 * Welcher Finger ist dran, und wohin greift er? Die eine Quelle für Pult und Tafel. Rein, ohne DOM.
 * Zehn Fader sind zehn Finger: 0 bis 3 linke Hand, 4 und 5 Daumen, 6 bis 9 rechte Hand.
 */
import { tasteFuer, umschaltFuer, UMSCHALT } from '../kern/lernen/tastatur.js'
import { LAYOUT } from '../layouts/aktiv.js'

/** Buchstabe, auf dem jeder Finger ruht. */
export const HEIM = LAYOUT.heim.map(z => z.toUpperCase())
/** Wie die Finger heißen, ganz für die Tafel und kurz für das Band am Pult. */
export const NAMEN = ['linker kleiner Finger', 'linker Ringfinger', 'linker Mittelfinger', 'linker Zeigefinger', 'Daumen', 'Daumen', 'rechter Zeigefinger', 'rechter Mittelfinger', 'rechter Ringfinger', 'rechter kleiner Finger']
export const NAMEN_EN = ['left pinky', 'left ring finger', 'left middle finger', 'left index finger', 'thumb', 'thumb', 'right index finger', 'right middle finger', 'right ring finger', 'right pinky']
export const KURZ = ['klein', 'ring', 'mittel', 'zeige', 'Daumen', 'Daumen', 'zeige', 'mittel', 'ring', 'klein']
export const KURZ_EN = ['pinky', 'ring', 'middle', 'index', 'thumb', 'thumb', 'index', 'middle', 'ring', 'pinky']
/** Eine Farbe je Finger, auf Tafel und Übersicht gleich. Gleich hell, und nie die einzige Auskunft: Lage und Name stehen immer dabei. */
export const FARBE = ['#ff9db0', '#ffb469', '#efdc72', '#93dc8c', '#e6ddcf', '#e6ddcf', '#66d8cd', '#7dbbff', '#b3a6ff', '#ea96e4']
const HEIMX = HEIM.map(z => tasteFuer(z).x)
// Die Reihen einer Tastatur sind gegeneinander verschoben. So viel ist "geradeaus" in jeder Reihe, der Rest ist ein Schritt zur Seite.
const REIHE = { zahlen: [2, -.75], oben: [1, -.25], mitte: [0, 0], unten: [-1, .5], leer: [0, 0] }
const merke = new Map()

/**
 * @param {string} zeichen
 * @returns {{zeichen:string, schrift:string, finger:number, reihe:'zahlen'|'oben'|'mitte'|'unten'|'leer', hoch:number, seit:number, umschalt:number|null}|null}
 *   hoch: Reihen über (+) oder unter (-) der Grundreihe, seit: Tasten nach links (-) oder rechts (+), umschalt: Finger, der Umschalt hält
 */
export function griff(zeichen) {
  if (merke.has(zeichen)) return merke.get(zeichen)
  const t = zeichen == null ? null : tasteFuer(zeichen); let g = null
  if (t) {
    const reihe = t.reihe, [hoch, gerade] = REIHE[reihe], u = umschaltFuer(zeichen), seit = reihe === 'leer' ? 0 : Math.round(t.x - HEIMX[t.finger] - gerade)
    // Auf der Taste steht, was auf der Tastatur steht: große Buchstaben. Nur Zeichen mit Umschalt zeigen sich selbst
    g = Object.freeze({ zeichen, schrift: reihe === 'leer' ? '' : zeichen === 'ß' ? 'ß' : zeichen.toUpperCase(), finger: t.finger, reihe, hoch, seit, umschalt: u ? UMSCHALT[u].finger : null })
  }
  merke.set(zeichen, g); return g
}

/** Eine Taste, die ab jetzt sitzt, leuchtet unter dem Finger auf, setzt sich in SETZT ms und bleibt als leerer Umriss stehen, der in RUHT ms verschwindet. Danach zeigt das Pult sie nicht mehr. HEIMWEG: so lange wandert das Licht nach dem Anschlag zum Ruheplatz zurück, NACH: so lange verklingt eine Taste, auf der der Finger schon ruht. */
const SETZT = 260, RUHT = 1100, HEIMWEG = 340, NACH = 170
/** Die Grundstellung leuchtet in AUF ms auf und tritt in ZURUECK ms zurück. Wann sie kommt, sagt kern/grundstellung.js: vor dem ersten Buchstaben, nach jeder Pause, und wenn einige Sekunden niemand tippt. */
const AUF = 900, ZURUECK = 420

/**
 * Hält fest, was gerade zu zeigen ist. Pult und Tafel fragen jedes Bild.
 * @param {{bus, dran:()=>({zeichen:string, geschenkt?:boolean, hilfe?:{staerke:number, neu:boolean}}|null), hilfe:(z:string)=>any, jetzt?:()=>number}} o dran: das erwartete Zeichen, wie es auf der Tafel steht
 */
export class Fingerzeig {
  constructor({ bus, dran, hilfe, jetzt = () => performance.now() }) {
    Object.assign(this, { dran, hilfe, jetzt }); /** Die Taste, die gerade fest geworden ist */ this.fest = null; this.alt = null; this.neu = { griff: null, staerke: 0, seit: -1e9 }; /** Grundstellung: 0 weg, 1 ganz da */ this.ruhe = 0; this.soll = 0; this.zuletzt = null; this.heim = new Float32Array(10); /** Kanalprobe: welche Fader schon offen sind, null heißt alle */ this.offen = null
    bus.hoere('taste', e => { if (e.richtig) this.neu.seit = jetzt() }) // Eine falsche Taste zeigt das Pult nicht. Es zeigt nur, wo es hingeht
    bus.hoere('taste-fest', e => { const g = griff(e.zeichen); if (g) this.fest = { griff: g, seit: jetzt() } })
    bus.hoere('grundstellung', e => { this.soll = !e.an ? 0 : e.kurz ? .45 : 1 })
    bus.hoere('kanal', e => { if (!e.nr) this.offen = Array(10).fill(false); else if (this.offen) { this.offen[e.finger] = true; if (e.finger === 4 || e.finger === 5) this.offen[4] = this.offen[5] = true; if (e.nr >= (e.von ?? 9)) this.offen = null } })
  }
  /** @returns {{griff:object|null, staerke:number, gross:boolean, seit:number, fest:{griff:object, staerke:number, setzt:number}|null, alt:{griff:object, staerke:number, weg:number}|null, heim:Float32Array, umriss:number, heimwaerts:number, offen:boolean[]|null}}
   *   fest.setzt: 0 leuchtet voll, 1 hat sich gesetzt, dann bleibt nur der Umriss. alt.weg: 0 noch auf der Taste, 1 wieder am Ruheplatz. heim: wie hell die Grundstellung je Finger leuchtet. umriss: der leere Ruheplatz des Fingers heimwaerts, der gerade weggreift oder zurückkommt */
  bild() {
    const t = this.jetzt(), d = this.dran(), h = d && !d.geschenkt ? d.hilfe ?? this.hilfe(d.zeichen) : null, g = h ? griff(d.zeichen) : null, s = g ? Math.max(0, Math.min(1, h.staerke ?? 0)) : 0, k = s < .03 ? 0 : s, n = this.neu
    if (n.griff !== g) { this.alt = n.staerke ? { griff: n.griff, von: n.staerke, seit: t } : null; n.griff = g; n.seit = t }
    n.staerke = k
    const a = this.alt, unterwegs = a && (a.griff.hoch || a.griff.seit), w = a ? (t - a.seit) / (unterwegs ? HEIMWEG : NACH) : 1; if (w >= 1) this.alt = null
    const ak = w < 1 ? a.von * (unterwegs ? Math.min(1, (1 - w) * 2.5) : 1 - w) : 0
    // Grundstellung: Alle Finger liegen. Sie kommt nur, wenn sie gebraucht wird, darum ist sie dann auch für sichere Tasten zu sehen, nur leiser
    const dt = this.zuletzt == null ? 0 : t - this.zuletzt, soll = this.soll; this.zuletzt = t; this.ruhe = soll > this.ruhe ? Math.min(soll, this.ruhe + dt / AUF) : Math.max(soll, this.ruhe - dt / ZURUECK)
    for (let i = 0; i < 10; i++) this.heim[i] = this.ruhe && this.ruhe * Math.max(.6, Math.min(1, this.hilfe(HEIM[i].toLowerCase())?.staerke ?? 0))
    const greift = k && (g.hoch || g.seit), heimweg = ak > 0 && unterwegs && !(k && g.finger === a.griff.finger) // der leere Ruheplatz: solange der Finger weg ist, und bis er wieder daheim ist
    const f = this.fest, alter = f ? t - f.seit : 0; if (f && alter >= SETZT + RUHT) this.fest = null
    const setzt = Math.min(1, alter / SETZT), fest = this.fest && { griff: f.griff, staerke: setzt < 1 ? 1 : 1 - (alter - SETZT) / RUHT, setzt }
    return { griff: k ? g : null, staerke: k, gross: !!h?.neu, seit: t - n.seit, fest, alt: ak > 0 ? { griff: a.griff, staerke: ak, weg: unterwegs ? w : 0 } : null, heim: this.heim, umriss: greift ? k : heimweg ? ak : 0, heimwaerts: greift ? g.finger : heimweg ? a.griff.finger : -1, offen: this.offen }
  }
}
