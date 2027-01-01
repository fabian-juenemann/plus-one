// Tastaturmodell. Welche Taste welches Zeichen und welchen Finger hat, steht in spiel/layouts. Rein, ohne DOM.
// Finger 0..9 von links nach rechts: 0 kleiner links ... 3 Zeigefinger links, 4/5 Daumen, 6 Zeigefinger rechts ... 9 kleiner rechts.

import { LAYOUT } from '../../layouts/aktiv.js';

/**
 * @typedef {Object} Taste
 * @property {string} code   KeyboardEvent.code (Lage)
 * @property {string} klein  Zeichen ohne Umschalt
 * @property {string} gross  Zeichen mit Umschalt
 * @property {number} finger 0..9
 * @property {'links'|'rechts'|'daumen'} hand
 * @property {'zahlen'|'oben'|'mitte'|'unten'|'leer'} reihe
 * @property {number} x      Lage in Tastenbreiten
 * @property {number} y      0 Zahlenreihe ... 4 Leertaste
 */

/** Baut die Tastatur eines Layouts. Pur, damit Tests jedes Layout pruefen koennen, auch wenn gerade ein anderes gilt. */
export function baue(layout) {
  /** @type {Taste[]} */ const tasten = []; const nachZeichen = new Map(), nachCode = new Map();
  for (const [reihe, y, x0, liste] of layout.reihen) {
    liste.forEach(([code, klein, gross, finger], i) => {
      const t = Object.freeze({ code, klein, gross, finger, hand: finger < 4 ? 'links' : 'rechts', reihe, x: x0 + i, y });
      tasten.push(t); nachZeichen.set(klein, t); nachZeichen.set(gross, t); nachCode.set(code, t);
    });
  }
  const leer = Object.freeze({ code: 'Space', klein: ' ', gross: ' ', finger: 5, hand: 'daumen', reihe: 'leer', x: 6, y: 4 });
  tasten.push(leer); nachZeichen.set(' ', leer); nachCode.set('Space', leer); return { tasten, nachZeichen, nachCode, leer };
}
const { tasten: TASTEN, nachZeichen: NACH_ZEICHEN, nachCode: NACH_CODE, leer: LEER } = baue(LAYOUT);
export { TASTEN };

/** Lage der beiden Umschalttasten, fuer Anzeige und Fader. */
export const UMSCHALT = Object.freeze({
  ShiftLeft: Object.freeze({ code: 'ShiftLeft', finger: 0, hand: 'links', x: 0, y: 3 }),
  ShiftRight: Object.freeze({ code: 'ShiftRight', finger: 9, hand: 'rechts', x: 12.5, y: 3 }),
});

/** @param {string} zeichen @returns {Taste|undefined} */
export const tasteFuer = (zeichen) => NACH_ZEICHEN.get(zeichen);
/** @param {string} code @returns {Taste|undefined} */
export const tasteFuerCode = (code) => NACH_CODE.get(code);

/** Braucht das Zeichen Umschalt? */
export function brauchtUmschalt(zeichen) {
  const t = NACH_ZEICHEN.get(zeichen);
  return !!t && t.klein !== t.gross && zeichen === t.gross;
}

/** Umschalt mit der Gegenhand. @returns {'ShiftLeft'|'ShiftRight'|null} */
export function umschaltFuer(zeichen) {
  if (!brauchtUmschalt(zeichen)) return null;
  return NACH_ZEICHEN.get(zeichen).hand === 'links' ? 'ShiftRight' : 'ShiftLeft';
}

/**
 * Art einer Tastenfolge.
 * @returns {'gleicheTaste'|'gleicherFinger'|'gleicheHand'|'wechsel'|'daumen'|null}
 */
export function folgeArt(a, b) {
  const s = NACH_ZEICHEN.get(a), t = NACH_ZEICHEN.get(b);
  if (!s || !t) return null;
  if (s === LEER || t === LEER) return 'daumen';
  if (s === t) return 'gleicheTaste';
  if (s.finger === t.finger) return 'gleicherFinger';
  return s.hand === t.hand ? 'gleicheHand' : 'wechsel';
}

/** Abstand zweier Tasten in Tastenbreiten. */
export function abstand(a, b) {
  const s = NACH_ZEICHEN.get(a), t = NACH_ZEICHEN.get(b);
  return s && t ? Math.hypot(s.x - t.x, s.y - t.y) : 0;
}

const ERSATZ = { '„': '"', '“': '"', '”': '"', '‚': "'", '‘': "'", '’': "'", '\u2013': '-', '\u2014': '-', '…': '...', '\u00a0': ' ', '\t': ' ' };
/** Vereinheitlicht Text: NFC, tippbare Satzzeichen, einfache Leerzeichen. */
export const glaette = (text) => text.normalize('NFC').replace(/[„“”‚‘’\u2013\u2014…\u00a0\t]/g, (c) => ERSATZ[c]).replace(/ {2,}/g, ' ').trim();
/** Zeichen eines Textes, die diese Tastatur nicht direkt kann. */
export const nichtTippbar = (text) => [...new Set([...text].filter((c) => !NACH_ZEICHEN.has(c)))];
