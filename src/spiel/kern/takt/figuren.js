/**
 * Die Figuren des Takt-Modus: ein Rhythmus und die Tasten darauf. Rein, ohne Uhr und ohne Ton.
 * Gerechnet wird in Schlägen ab dem Anfang der Figur. Leicht heißt zuerst: wenig Anschläge, dieselbe Taste, auf dem Schlag. Dichte vor Genauigkeit.
 */
import { tasteFuer } from '../lernen/tastatur.js'
import { LAYOUT } from '../../layouts/aktiv.js'
import { SPRACHE } from '../../sprachen/aktiv.js'

/** Ein Muster ist ein Takt. x: Anschlag, Punkt: Luft. Acht Zeichen sind Achtel, sechzehn sind Sechzehntel. stufe: so weit muss man sein. */
export const RHYTHMEN = [
  { id: 'ganz', stufe: 0, name: 'einmal im Takt', muster: ['x.......'] },
  { id: 'halb', stufe: 0, name: 'halbes Tempo', muster: ['x...x...'] },
  { id: 'viertel', stufe: 1, name: 'jeder Schlag', muster: ['x.x.x.x.'] },
  { id: 'luecke', stufe: 2, name: 'mit Pause', muster: ['x.x.x...', 'x.x...x.'] },
  { id: 'klatsch', stufe: 2, name: 'auf zwei und vier', muster: ['..x...x.'] },
  { id: 'paar', stufe: 3, name: 'zwei schnelle', muster: ['x.x.x.xx', 'x.xxx.x.'] },
  { id: 'dreier', stufe: 4, name: 'drei, drei, zwei', muster: ['x..x..x.'] },
  { id: 'neben', stufe: 4, name: 'dazwischen', muster: ['.x.x.x.x'] },
  { id: 'lauf', stufe: 5, name: 'Lauf', muster: ['xxxxx.x.', 'x.x.xxxx'] },
  { id: 'wirbel', stufe: 6, name: 'Wirbel', muster: ['x...x.x.x...xxx.', 'x.x.x...x.x.xxx.'] }
]
const NACH_ID = new Map(RHYTHMEN.map(r => [r.id, r]))
export const rhythmus = id => NACH_ID.get(id)
export const HOECHSTE = Math.max(...RHYTHMEN.map(r => r.stufe))

/** Anschläge eines Musters als Schläge ab dem Taktanfang. */
export const schlaege = muster => [...muster].flatMap((c, i) => c === 'x' ? [i * 4 / muster.length] : [])

/**
 * Wie sich Tasten auf die Anschläge verteilen. eine: durchgehend dieselbe. block: je Takt eine andere. wechsel: zwei im Wechsel.
 * halbe: nach jedem halben Takt die andere. reihe: Finger für Finger nebeneinander.
 */
export const BELEGUNGEN = {
  eine: { tasten: 1, taste: () => 0 },
  block: { tasten: 2, taste: (n, takt) => takt % 2 },
  halbe: { tasten: 2, taste: (n, takt, b) => b >= 2 ? 1 : 0 },
  wechsel: { tasten: 2, taste: n => n % 2 },
  reihe: { tasten: 4, taste: n => n % 4 }
}

/**
 * @typedef {{b:number, k:string, takt:number, art:'auf'|'neben'|'eng', luft:number, seit:number, neu:boolean, bekannt:boolean}} Note
 * b: Schlag ab Figurbeginn, k: Zeichen, luft: Schläge zur nächsten Nachbarnote, seit: Schläge, die für den Griff bleiben, neu: andere Taste als davor, bekannt: kam in dieser Figur schon vor
 */
/** Macht aus Schlägen und Zeichen eine Figur. @returns {{noten:Note[], laenge:number, tasten:string[]}} */
export function setze(anschlaege, zeichen, laenge) {
  const noten = [], gesehen = new Set(); let wechsel = 0
  anschlaege.forEach((b, i) => {
    const k = zeichen[i], vor = i ? anschlaege[i - 1] : anschlaege.at(-1) - laenge, nach = i + 1 < anschlaege.length ? anschlaege[i + 1] : anschlaege[0] + laenge, neu = i > 0 && zeichen[i - 1] !== k
    const luft = Math.min(b - vor, nach - b); if (neu) wechsel = anschlaege[i - 1] - (noten[i - 1].lauf ?? 0)
    // Wer eine Weile dieselbe Taste spielt, hat die nächste längst gelesen. Darum zählt die Zeit seit dem letzten Wechsel, nicht nur der letzte Anschlag
    const seit = neu ? Math.max(b - vor, Math.min(4, b - wechsel)) : b - vor
    noten.push({ b, k, takt: Math.floor(b / 4), art: luft <= .5 + 1e-6 ? 'eng' : b % 1 ? 'neben' : 'auf', luft, seit, neu, bekannt: gesehen.has(k), lauf: neu || !i ? 0 : noten[i - 1].lauf + b - vor }); gesehen.add(k)
  })
  return { noten, laenge, tasten: [...gesehen] }
}

/** Eine Figur aus Rhythmus und Tasten, zwei Takte lang. @param {string} id @param {keyof BELEGUNGEN} belegung @param {string[]} tasten */
export function baue(id, belegung, tasten, { takte = 2, variante = 0 } = {}) {
  const r = rhythmus(id), bel = BELEGUNGEN[belegung], b = [], z = []
  for (let t = 0; t < takte; t++) for (const s of schlaege(r.muster[(variante + (r.muster.length > 1 ? t : 0)) % r.muster.length])) { z.push(tasten[bel.taste(b.length, t, s) % tasten.length]); b.push(t * 4 + s) }
  return { ...setze(b, z, takte * 4), rhythmus: id, belegung, name: r.name }
}

/** Ein Wort auf dem Beat: ein Buchstabe je Schritt, danach Luft bis zum Ende des Takts. schritt: 2 ist halbes Tempo, 1 ein Viertel, .5 eine Achtel. */
export function baueWort(wort, schritt = 1) {
  const l = [...wort], ende = l.length * schritt, laenge = Math.max(8, Math.ceil((ende + (schritt < 1 ? .5 : 0)) / 4) * 4)
  return { ...setze(l.map((_, i) => i * schritt), l, laenge), rhythmus: schritt < 1 ? 'wortschnell' : schritt > 1 ? 'wortruhig' : 'wort', belegung: 'wort', name: 'Wort auf dem Beat', wort }
}

/** Kurze Wörter für den Takt, siehe sprachen/. */
export const WORTE = SPRACHE.taktworte

/** Wörter, die mit diesen Tasten gehen, kürzeste zuerst. */
export const worteMit = tasten => { const o = new Set(tasten); return WORTE.filter(w => [...w].every(c => o.has(c))).sort((a, b) => a.length - b.length) }

/** Welche Zeichen im Takt gespielt werden: kleine Buchstaben, die schon offen sind. F und J zuerst, dann die Grundreihe von innen nach außen, dann der Rest in der Reihenfolge des Lernwegs. */
export function spielbar(offen) {
  const l = [...offen].filter(z => /\p{Ll}/u.test(z) && tasteFuer(z)), vorn = LAYOUT.taktfolge
  return [...new Set([...[...vorn].filter(z => l.includes(z)), ...l])]
}
/** Nachbarn in einer Reihe für die Belegung reihe: vier Finger einer Hand, von außen nach innen oder zurück. */
export const REIHEN = LAYOUT.laeufe
