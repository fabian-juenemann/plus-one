// Lehrreihenfolge. Neue Zeichen erst, wenn die alten sitzen.
// Welche Tasten wann kommen, steht je Tastatur in spiel/layouts, hier stehen nur die Regeln.
import { schluessel, SL, SR } from './modell.js';
import { brauchtUmschalt, umschaltFuer } from './tastatur.js';
import { LAYOUT } from '../../layouts/aktiv.js';
import { SPRACHE } from '../../sprachen/aktiv.js';

/** @type {string[][]} */
export const STUFEN = LAYOUT.stufen;
export const LETZTE = STUFEN.length - 1;
/** Ab hier ist alles offen, was normale Zeilen brauchen. */
export const STUFE_VOLL = LETZTE;

/** Alle Zeichen bis zu einer Stufe. @returns {Set<string>} */
export const zeichenBis = (stufe) => new Set(STUFEN.slice(0, stufe + 1).flat());

/** So viel einer Zeile muss auf dem Lernweg dem Spieler selbst gehoeren. */
export const EIGEN = 0.8;
/** Anteil der Buchstaben und Ziffern, deren Taste auf dieser Stufe offen ist. Leerzeichen und Satzzeichen zaehlen nicht, Grossbuchstaben gelten wie kleine: Vor der Umschaltstufe steht alles klein da. */
export function eigenerAnteil(text, stufe) {
  const offen = zeichenBis(stufe), l = [...text.toLowerCase()].filter((c) => /[\p{L}\d]/u.test(c));
  return l.length ? l.filter((c) => offen.has(c)).length / l.length : 1;
}
/** Die frueheste Stufe, auf der die Zeile kommen darf. */
export function fruehesteStufe(text, ziel = EIGEN) { let s = 0; while (s < LETZTE && eigenerAnteil(text, s) < ziel) s++; return s; }

/** Was ein Zeichen verlangt: seine Taste und bei Grossbuchstaben die Umschalttaste der Gegenhand. */
export function verlangt(z) {
  const s = [schluessel(z)];
  if (/\p{L}/u.test(z) && brauchtUmschalt(z)) s.push(umschaltFuer(z) === 'ShiftLeft' ? SL : SR);
  return s;
}

/**
 * Darf die naechste Stufe aufgehen?
 * Regel: Alles Offene sitzt (95 Prozent). Geduldsregel: Nach 450 Anschlaegen reicht es, wenn der Schnitt nach Haeufigkeit
 * bei 94 Prozent liegt und keine Taste unter 87, nach 900 bei 93 und 78, damit eine sture Taste nicht die ganze Nacht aufhaelt.
 * @param {import('./modell.js').Modell} modell
 */
export function darfWeiter(modell, stufe, seitStufe, { ziel = 0.95, mindestens = 14, geduld = 450 } = {}) {
  if (stufe >= LETZTE) return false;
  const offen = STUFEN.slice(0, stufe + 1).flat().filter((z) => z !== ' ');
  const neue = STUFEN[stufe].filter((z) => z !== ' ' && !NUR_TOR.has(z));
  const selten = stufe >= 9 ? 5 : mindestens; // Satzzeichen, x, y, q kommen zu selten fuer 14 Versuche
  const genug = neue.every((z) => modell.anzahl(z) >= Math.min(selten, mindestens));
  if (!genug) return seitStufe > geduld * 3;
  const alt = offen.filter((z) => modell.anzahl(z) >= 5);
  if (alt.every((z) => modell.genau(z) >= ziel)) return true;
  const n = alt.reduce((s, z) => s + modell.anzahl(z), 0), schnitt = alt.reduce((s, z) => s + modell.genau(z) * modell.anzahl(z), 0) / n;
  const reicht = (runter, tiefste) => schnitt >= ziel - runter && alt.every((z) => modell.genau(z) >= tiefste);
  return (seitStufe > geduld && reicht(0.01, 0.87)) || (seitStufe > 2 * geduld && reicht(0.02, 0.78));
}

/** Seltene Buchstaben. Auf sie wird nur kurz gewartet, ihre Hilfe bleibt ja, bis sie sitzen. */
// Englische Zeilen auf QWERTZ enthalten das ß nur in Ortsnamen.
// Wie bei den Umlauten bleibt es auch nach der Stufe ein Übungsziel.
const SELTEN = new Set(LAYOUT.selten + (SPRACHE.id === 'en' && LAYOUT.id === 'de' ? 'ß' : ''));
/** Tasten der Grundreihe, die in Saetzen nicht vorkommen, im amerikanischen Layout das Semikolon. */ const NUR_TOR = new Set(LAYOUT.nurTor);
/** So oft muss eine Taste dran gewesen sein, bis sie nicht mehr als duenn gilt. */
export const GENUG = 8;
export const genugFuer = (z, stufe = 0, seit = 0) => (NUR_TOR.has(z) ? 0 : SELTEN.has(z) ? (seit < 150 ? 3 : 0) : stufe >= 9 ? 4 : GENUG);
/** Treppe des Lernwegs: ab so vielen Anschlaegen seit der letzten Oeffnung reicht dieser Schnitt, und so gut muss die zweitschwaechste Taste sein. */
export const TREPPE = [[50, 0.95, 0.88], [90, 0.92, 0.80], [140, 0.89, 0.72], [240, 0.85, 0.64], [400, 0.80, 0.55], [600, 0, 0]];

/**
 * Dieselbe Frage auf dem Lernweg. Wer von zwei auf zehn Finger umsteigt, macht lange 10 bis 15 Prozent Fehler: Mit 95 Prozent als Schwelle
 * kaeme er am ersten Abend nie von der Grundreihe weg. Hier reicht es frueher, und wer sicher ist, geht nach einer Minute weiter.
 * Niemand rutscht durch: Unter allen offenen Tasten darf hoechstens eine noch duenn sein (genugFuer), und auch die muss dreimal dran gewesen sein.
 * Die Auswahl holt duenne Tasten von selbst nach. Eine einzelne schwache Taste haelt nicht mehr alles auf, sie kommt oefter dran und behaelt ihre Hilfe.
 * @param {import('./modell.js').Modell} modell
 */
export function darfWeiterLernt(modell, stufe, seitStufe) {
  if (stufe >= LETZTE) return false;
  const offen = STUFEN.slice(0, stufe + 1).flatMap((l, s) => l.filter((z) => z !== ' ').map((z) => [z, s]));
  const duenn = offen.filter(([z, s]) => modell.anzahl(z) < genugFuer(z, s, seitStufe)).map(([z]) => modell.anzahl(z));
  if (duenn.length > 1 || duenn[0] < 3) return seitStufe > 900;
  const alt = offen.map(([z]) => z).filter((z) => modell.anzahl(z) >= 5), n = alt.reduce((s, z) => s + modell.anzahl(z), 0);
  const schnitt = alt.reduce((s, z) => s + modell.genau(z) * modell.anzahl(z), 0) / n, zweite = alt.map((z) => modell.genau(z)).sort((a, b) => a - b)[1] ?? 0;
  return TREPPE.some(([ab, s, t]) => seitStufe >= ab && schnitt >= s && zweite >= t);
}
