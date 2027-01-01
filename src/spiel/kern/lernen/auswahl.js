// Waehlt die naechste Zeile oder Folge: passt zu Raum und Moment, traegt schwache Tasten unauffaellig oefter,
// hebt und senkt die Schwierigkeit als sanfte Welle, bringt in einer Nacht nie dieselbe Zeile zweimal.
// Aufbau, Break und Geschichten kommen immer als ganze Folge, Groove, Ankommen, Drop und Ausklang als einzelne Zeile.
import { entlaste } from './fingerruhe.js';
import { aufwand, belastung, fassung, leselaenge, pultpaar } from './adaptiv.js';
import { wortpaare, einseitigePaare } from './wortwechsel.js';
import { ohneZeigefinger } from '../grundstellung.js';
import { LAYOUT } from '../../layouts/aktiv.js';
import { SPRACHE } from '../../sprachen/aktiv.js';
import { tasteFuer, umschaltFuer, brauchtUmschalt, folgeArt } from './tastatur.js';
import { schluessel, SL, SR, grosspaare } from './modell.js';
import { zeichenBis, STUFEN, LETZTE, GENUG, TREPPE, eigenerAnteil, fruehesteStufe } from './stufen.js';

/** Fest vorgegebene Saetze duerfen auf dem Lernweg frueher kommen als andere. Mindestens sechs von zehn Buchstaben jeder Zeile sind selbst zu schreiben. */
const OWNER_EIGEN = 0.6;
/** Diese Woerter passen nicht in eine Luecke, wenn draussen Licht ist. */
const NACHTWORT = /^(nacht|mitternacht|mond|stern|dunkel|finster|abend)/iu;
import { fasse, amStueck, kennung } from './texte.js';
import { fuelle } from './anlass.js';
import { kuerzer, ganzBis } from './kuerzer.js';
import { anderesWort } from './paarfolge.js';
import { fehltNoch, griffzeilen, lernhand } from './griffzeilen.js';

// Eine Gabe vor dem ersten oder nach dem letzten eigenen Buchstaben ist kein
// Sprung. Beim Kürzen fallen nur ganze Wörter weg. Eine unversehrte Zeile
// bleibt es deshalb auch in jeder Kurzform von kuerzer().
const FRUEH = 3;
const AB = new Map(STUFEN.flatMap((reihe,s) => reihe.map(c => [c,s])));
// In den zwölf Probestunden je Stufe im Mittel unter acht Mal getippt.
// Nur echte Nachbarn zählen. Die gewöhnlichen Gewichte für Fehler bleiben.
const SELTENE_PAARE = {
  4: ['gt','rt','go'], 5: ['mm','bo','ub','gt'], 6: ['zw','tz','zt','gt'],
  7: ['vo','vi','ve','rv','pu'], 8: ['vo','vi','ve','rv','fü','ür'],
  9: ['üß','öß','ße','uß','vo','vi'],
};
function luecken(zeilen) {
  let maske = 0;
  for (const z of zeilen) for (const m of z.text.toLowerCase().matchAll(/[\p{L}\d]+/gu)) {
    let hand = 0, gabe = 0;
    for (const c of m[0]) {
      const offen = -1 << (AB.get(c) ?? LETZTE);
      maske |= gabe & offen;
      gabe |= hand & ~offen;
      hand |= offen;
    }
  }
  return maske;
}

function unterbrochen({ text, geschenkt }) {
  let hand = false, sprung = false;
  for (let i = 0; i < text.length; i++) {
    if (!/[\p{L}\d]/u.test(text[i])) { hand = sprung = false; continue; }
    if (geschenkt.includes(i)) { if (hand) sprung = true; continue; }
    if (sprung) return true;
    hand = true;
  }
  return false;
}

// Kurzrufe haben keinen Freibrief. Zwei verschiedene Aufbauten können nach
// dem Schnitt beide nur noch "Alle" heißen.
function schon(u, stand) {
  return stand.gesehen.has(u.id) || u.teile?.some(id => stand.gesehen.has(id));
}

const ZAHLEN = [, , 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn'];
const klemme = (x, a, b) => (x < a ? a : x > b ? b : x);

/** Grundwert der Schwierigkeit je Moment. Der Groove bekommt dazu eine langsame Welle. */
const ZIEL = { ankommen: 0.35, groove: 0.5, break: 0.1, aufbau: 0.65, drop: 0.55, ausklang: 0.3 };
/** Sekunden, die eine Folge dauern soll. Kuerzer ist knackig, laenger zieht sich. */
/** So stark zieht auf dem Lernweg eine Taste, die erst selten dran war, auch f und j aus der Grundreihe. Sonst wartet die naechste Stufe auf den Zufall. */ const DUENN = 1.2;
const DAUER = { aufbau: 34, break: 26 }; const DAUER_LERNT = { aufbau: 23, break: 15, uebergang: 24 }; // wer langsam schreibt, wartet sonst zu lange auf den Drop
 
const LERNEN = { ankommen: 1, groove: 5, break: 0.1, aufbau: 0.6, drop: 2.5, ausklang: 0.8 };

/** Feste Grobschwierigkeit eines Textes, unabhaengig vom Spieler. */
function grundschwere(text) {
  let s = 0, wort = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], t = tasteFuer(c); if (!t) continue;
    if (t.reihe === 'oben') s += 0.15; else if (t.reihe === 'unten') s += 0.4; else if (t.reihe === 'zahlen') s += 0.9;
    if (t.finger === 0 || t.finger === 9) s += 0.3; else if (t.finger === 1 || t.finger === 8) s += 0.12;
    if (brauchtUmschalt(c)) s += 0.8;
    if (i && folgeArt(text[i - 1], c) === 'gleicherFinger') s += 0.5;
    if (c === ' ') wort = 0; else if (++wort > 8) s += 0.12;
  }
  return s / text.length + Math.min(text.length, 60) / 300;
}

/** Wer gerade erst angefangen hat, bekommt seltene Buchstaben nacheinander und nicht alle in einer Zeile. */
const SELTEN = new RegExp(`[${LAYOUT.schonung}\\d]`), SELTENE = new RegExp(SELTEN, 'g'); export const SCHONUNG = 600; // so viele Anschlaege nach dem Soundcheck
const seltenBis = (rest) => (rest > 340 ? 0 : rest > 0 ? 1 : 99);

/** Zeilen ueber Himmel, Sonne und Dunkelheit gelten nur in ihrem Teil der Zeit im Raum. Ohne Uhr bleiben sie weg, lieber keine Behauptung als eine falsche. */
/** Ein Aufbau, der die Jalousien oeffnet ({rollladen:...}), gehoert allein in den Gipfel seines Raums. Sonst waere es zu frueh hell. */
const stimmt = (u, { raum, imRaum, tageszeit, gipfel, durch }) => (!u.nurIn || u.nurIn.includes(raum)) && (!u.oeffner || (!!gipfel && u.raum === raum)) && (!u.tageszeit || (u.raum === raum && (u.tageszeit === 'durch' ? !!durch : u.tageszeit === tageszeit))) && (!u.zeit || (u.raum === raum && imRaum >= u.zeit[0] && imRaum <= u.zeit[1]));

/** Satzende mitten in der Zeile. Ist das Zeichen noch zu, wird aus "Kaffee unterm Pult? Ich." nur "kaffee unterm pult ich", und der Witz ist weg. */
const BRUCH = /[.?!:](?= )/g;
/** Endet auf einen Nachsatz von hoechstens drei Woertern: "Respekt." Zwei davon dicht hintereinander, und man hoert den Takt vor dem Witz. */
const NACHSATZ = /[.!?:] (?:[\p{L}\d-]+ ){0,2}[\p{L}\d-]+[.!?]$/u;

const staemme = (text) => [...new Set((text.match(/\p{Lu}?\p{L}{4,}/gu) ?? []).filter((w) => /^\p{Lu}/u.test(w)).map((w) => w.slice(0, 5).toLowerCase()))];

export class Auswahl {
  /**
   * @param {import('./texte.js').Einheit[]} einheiten
   * @param {{klangwoerter?: string[], zufall?: () => number, lernen?: number}} [o]
   */
  constructor(einheiten, { klangwoerter = [], zufall = Math.random, lernen = 1 } = {}) {
    this.zufall = zufall; this.lernen = lernen;
    /** @type {Set<string>|null} Ids, die gerade nicht zum Raum passen, etwa Sommerzeilen an Heiligabend. Sie werden uebergangen, gelten aber nicht als gespielt. Gehoert nicht zum Stand. */ this.gesperrt = null;
    /** Marken, die es gerade nicht gibt: bei sanftem Licht 'strobo'. Setzt die Lichtwahl, bis dahin gilt sanft. Zeilen damit werden uebergangen, gelten aber nicht als gespielt. */ this.ohneMarken = new Set(['strobo']);
    this.zeichen = new Map(); this.paare = new Map();
    /** @type {any[]} */ this.alle = []; this.tore = []; this.vorlagen = []; /** Zeilen, die einen Anlass brauchen, siehe anlass.js. */ this.anlaesse = []; /** Kleine Geschichten ueber die Nacht, siehe #faden. */ this.faeden = [];
    this.anfang = [];
    const doppelt = new Set();
    for (const e of einheiten) {
      if (e.art === 'soundcheck') continue;
      if (e.art === 'einlass') { this.tore.push({ id: kennung(e.zeilen.map((z) => z.text).join('|')), zeilen: e.zeilen, fruehe: Math.max(...e.zeilen.map((z) => fruehesteStufe(z.text))) }); continue; }
      if (e.art === 'vorlage') { this.vorlagen.push({ id: 'v' + kennung(e.zeilen[0].text), text: e.zeilen[0].text }); continue; }
      if (e.art === 'danach' || e.art === 'ansage' || e.art === 'outfit') { this.anlaesse.push({ id: 'a' + kennung(e.zeilen[0].text), ...e }); continue; }
      if (e.art === 'faden') { this.faeden.push(e.zeilen.map((z, nr) => ({ id: 'f' + kennung(z.text), art: 'zeile', raum: z.raum, name: e.name, nr, zeilen: [z], stamm: staemme(z.text) }))); continue; }
      if (e.art === 'geschichte') {
        // Die Zeilen am Pult stehen einzeln im Vorrat. Kein Zehnerblock in
        // der Vorschau, der den nächsten Break oder den Aufbau verdrängt.
        if (e.name === 'Pult') {
          const spur = e.zeilen.map((z, i) => {
            const id = kennung(z.text);
            const u = this.#index({ art: 'zeile', raum: e.raum, moment: i < 2 ? 'ankommen' : 'groove', zeilen: [z], nurAnfang: true }, id);
            if (!doppelt.has(id)) { this.alle.push(u); doppelt.add(id); }
            return u;
          });
          this.anfang.push(spur);
        }
        continue;
      }
      const id = kennung(e.zeilen.map((z) => z.text).join('|'));
      if (doppelt.has(id)) continue; doppelt.add(id);
      const u = this.#index(e, id);
      if (e.kurz?.length) {
        u.kurz = this.#index({ ...e, zeilen: e.kurz }, id);
        u.marken.push(...u.kurz.marken);
      }
      this.alle.push(u);
    }
    // Schwierigkeit als Rang, getrennt fuer Zeilen und Folgen: gleichmaessig zwischen 0 und 1
    for (const folge of [false, true]) {
      const g = this.alle.filter((u) => (u.art === 'folge') === folge).sort((a, b) => a.grund - b.grund);
      g.forEach((u, i) => { u.rang = g.length > 1 ? i / (g.length - 1) : 0.5; });
    }
    this.einseitig = einseitigePaare(this.alle);
    this.ruhewoerter = this.alle.filter(u => u.ruhewort && !u.name && u.n <= 22);
    const lass = kennung('Lass das an');
    this.ruhewoerter.sort((a, b) => Number(b.id === lass) - Number(a.id === lass) || a.n - b.n);
    this.nachId = new Map(this.alle.map((u) => [u.id, u]));
    this.kandidaten = new Map(); this.fuerStufe = -1;
    // Karten für die Wertung bleiben im Wähler. Keine Karte verlässt
    // waehle(), auch ein Vorschlag hält nur seine Textquelle fest.
    this.wertungen = [];
    this.worte = klangwoerter.map((w) => ({ w, z: [...new Set([...w].map(schluessel))], p: paareVon(w) }));
  }

  /** Laeuft beim Laden einmal warm, damit die erste echte Auswahl kein Bild kostet. Wirkt nicht auf den Stand. */
  waermeAuf(modell) {
    const echt = this.zufall; let r = 0.5; this.zufall = () => (r = (r * 997 + 0.1234567) % 1);
    for (let runde = 0; runde < 8; runde++) for (const stufe of [0, 3, 7, LETZTE]) {
      const stand = { ...neuerStand(), stufe, lernt: stufe <= FRUEH || !!(runde & 2), auftakt: 10 }, tempo = [30, 60, 90, 250][runde % 4];
      const kuerze = (z) => kuerzer(z, tempo, (c) => modell.schwaeche(c.toLowerCase()), (ab) => modell.schwaecheFolge(ab));
      for (const moment of ['ankommen', 'groove', 'groove', 'break', 'aufbau', 'drop', 'groove', 'ausklang']) this.waehle({ raum: runde % 2 ? 'rombus' : 'kstreet', moment, kuerze, ganzBis: ganzBis(tempo) }, modell, stand);
    }
    this.zufall = echt;
  }

  /** Wie viel jede Einheit bei dieser Stufe noch schenken muesste. Aendert sich nur mit der Stufe. */
  stelleEin(stand) {
    if (this.fuerStufe === stand.stufe) return;
    this.fuerStufe = stand.stufe; const offen = zeichenBis(stand.stufe);
    for (const u of this.alle) {
      u.fehlt = u.fehlen[stand.stufe] / u.n; u.bricht = u.satzAb > stand.stufe;
      // Auch den letzten Buchstaben der Kurzfassung schreibt die Hand selbst.
      const k = u.kurz; u.kannKurz = k && k.fruehe <= stand.stufe && (!k.schluss || offen.has(k.schluss)) && !(k.luecken & (1 << stand.stufe));
      if (u.kannKurz) { k.fehlt = k.fehlen[stand.stufe] / k.n; k.bricht = k.satzAb > stand.stufe; }
    }
  }

  #nr(karte, key) { let n = karte.get(key); if (n === undefined) karte.set(key, (n = karte.size)); return n; }

  #index(e, id) {
    const z = new Map(), p = new Map(); let n = 0, grund = 0;
    const buchstaben = new Set(); let stufen = 0;
    for (const { text } of e.zeilen) {
      grund += grundschwere(text) * text.length; n += text.length;
      for (let i = 0; i < text.length; i++) {
        const k = schluessel(text[i]); plus(z, this.#nr(this.zeichen, k));
        stufen |= 1 << (AB.get(k) ?? LETZTE);
        if (/[\p{L}\d]/u.test(k)) buchstaben.add(k);
        if (brauchtUmschalt(text[i]) && /\p{L}/u.test(text[i])) plus(z, this.#nr(this.zeichen, umschaltFuer(text[i]) === 'ShiftLeft' ? SL : SR));
        if (i && text[i] !== ' ' && text[i - 1] !== ' ') plus(p, this.#nr(this.paare, schluessel(text[i - 1]) + k));
      }
    }
    const letzte = e.zeilen.at(-1);
    // Auf welcher Seite braucht diese Zeile oefter die Gegenhand? Vor dem Spiel zaehlen, nicht bei jeder Auswahl.
    const l = z.get(this.zeichen.get(SL)) ?? 0, r = z.get(this.zeichen.get(SR)) ?? 0;
    const jetzt = letzte.wirkungen.find((w) => w.name === 'jetzt' || w.name === 'tausch');
    // Beim Stufenwechsel weder Wörter noch Paare neu zerlegen.
    const fehlen = new Uint16Array(STUFEN.length);
    let satzAb = 0;
    for (const c of buchstaben) {
      const ab = AB.get(c) ?? LETZTE;
      const n = z.get(this.zeichen.get(c));
      for (let s = 0; s < ab; s++) fehlen[s] += n;
    }
    for (const q of e.zeilen) for (const c of q.text.match(BRUCH) ?? []) satzAb = Math.max(satzAb, AB.get(c) ?? LETZTE);
    const ruhewort = e.art === 'zeile' && e.moment === 'groove' && e.zeilen.length === 1 ? ohneZeigefinger(letzte.text) : null;
    const kontexte = e.art === 'zeile' && e.moment === 'groove' && e.zeilen.length === 1 ? wortpaare(letzte.text) : null;
    const anfangswort = SPRACHE.id === 'en' && kontexte && letzte.text.match(/^\p{L}{3,}/u)?.[0].toLowerCase();
    return { id, ruhewort, kontexte, anfangswort, grosspaare: kontexte && l + r >= 2 ? grosspaare(letzte.text) : null, fehlen, stufen, satzAb, luecken: luecken(e.zeilen), teile: e.zeilen.length > 1 ? e.zeilen.map(z => kennung(z.text)) : null,
      art: e.art, raum: e.raum, moment: e.moment, name: e.name, nr: e.nr, abend: e.abend, abAbend: e.abAbend ?? 0, /** ab dieser Stufe gehoeren 80 Prozent jeder Zeile dem Spieler */ fruehe: Math.max(...e.zeilen.map((q) => fruehesteStufe(q.text))), nurAnfang: !!e.nurAnfang, quelle: e.quelle, zeilen: e.zeilen, zeit: e.zeit, tageszeit: e.tageszeit, /** nur in Raeumen, die das angesagte Geraet haben (laden.js) */ nurIn: e.nurIn,
      gipfel: e.moment === 'aufbau' && /^Gipfel /.test(e.name ?? ''), oeffner: e.moment === 'aufbau' && letzte.wirkungen.some((w) => w.name === 'rollladen'), marken: e.zeilen.flatMap((z) => z.wirkungen.map((w) => w.name)), bruch: [...new Set(e.zeilen.flatMap((q) => q.text.match(BRUCH) ?? []))], nachsatz: e.zeilen.length === 1 && NACHSATZ.test(e.zeilen[0].text), laechelt: e.zeilen.some((q) => q.wirkungen.some((w) => w.name === 'laecheln')),
      handVorsprung: Math.abs(l - r), hand: e.zeilen.length > 1 || l === r ? null : l > r ? SL : SR, n, grund: grund / n, rang: 0.5, zI: Uint16Array.from(z.keys()), zN: Uint8Array.from(z.values()), pI: Uint16Array.from(p.keys()), pN: Uint8Array.from(p.values()),
      buchstaben: [...buchstaben], selten: [...buchstaben].filter((b) => SELTEN.test(b)).length, stamm: staemme(e.zeilen.map((q) => q.text).join(' ')), schluss: jetzt ? schluessel(letzte.text[jetzt.bis - 1]) : null };
  }

  /** Vorauswahl je Raum und Moment, einmal gerechnet. */
  #vorauswahl(raum, moment, lernt) {
    const k = raum + '|' + moment + (lernt ? '|' + this.fuerStufe : ''); let l = this.kandidaten.get(k);
    if (l) return l;
    const passt = (u) => u.raum === raum || u.raum === 'ueberall';
    if (moment === 'aufbau' || moment === 'break' || moment === 'uebergang') l = this.alle.filter((u) => u.art === 'folge' && u.moment === moment && passt(u));
    else {
      l = this.alle.filter((u) => u.art === 'zeile' && passt(u) && (u.moment === moment || (u.moment === 'groove' && moment !== 'groove')));
      if (moment === 'drop') l = l.filter((u) => u.name !== 'urteil' && (u.moment === 'drop' || (u.zeilen.length === 1 && (lernt || u.n >= 38)))); // auf den ersten Stufen gibt es kaum lange Zeilen, lieber eine kurze neue als eine alte
    }
    if (lernt) l = l.filter(u => u.fruehe <= this.fuerStufe && (!(u.luecken & (1 << this.fuerStufe)) || (moment === 'aufbau' && (u.kurz || /^Anfang /.test(u.name)))));
    this.kandidaten.set(k, l); return l;
  }

  // Einlass und Gruß gehören dem Lernkern. Danach kommt bei jedem Griff
  // genau eine Zeile. Der Raum darf dazwischen jederzeit aufbauen.
  #amPult(ctx, s) {
    const i = s.auftakt ?? (s.zeilen ? 10 : 0);
    if (i >= 10 || ctx.streng || ctx.raum === 'weg' || !this.anfang.length) return null;
    if (!['ankommen', 'groove', 'drop'].includes(ctx.moment)) return null;
    const griff = ctx.moment === 'drop' && ctx.echt;
    const bereit = u => u && !schon(u, s) && !this.#zu(u) && u.fruehe <= s.stufe && !(u.luecken & (1 << s.stufe));
    if (s.spur == null) {
      const frei = this.anfang.filter(spur => spur.length === 10 && spur.every(bereit));
      if (!frei.length) return null;
      const ganz = frei.filter(spur => spur.every(u => !u.fehlt));
      const l = ganz.length ? ganz : frei;
      const heute = s.abend - 1;
      // Frage und Antwort bleiben beieinander. Bei den zwei Fassungen
      // der Grundreihe wechselt pro Abend eine andere Kombination der
      // fünf Paare. Die ersten 32 Abende haben verschiedene Anfänge.
      s.spur = Array.from({ length: 5 }, (_, paar) => {
        const wahl = s.stufe === 0 && l.length === 2 ? (heute ^ (heute >> (paar + 1))) & 1
          : ganz.length ? l.length - 1 - heute % l.length : heute % l.length;
        return this.anfang.indexOf(l[wahl]);
      });
    }
    const paar = Math.floor(i / 2);
    s.spur[paar] = pultpaar(ctx.aufgabe, this.anfang, s.spur[paar], i, bereit);
    let u = this.anfang[s.spur[paar]][i];
    if (!bereit(u)) u = this.anfang.map(l => l[i]).find(bereit);
    if (!u) { s.auftakt = 10; return null; }
    // Kurz vor dem Break kann die Nadel noch in der grauen Vorschau
    // liegen. Beim Wiedereinstieg kommt ein Griff an der Platte vor
    // der Antwort aus dem Raum, auch wenn der Vorschautext erst später läuft.
    if (griff && i === 4) {
      const nadel = this.#vorauswahl(ctx.raum, 'groove', true).find(t =>
        t.marken.includes('rille') && t.n <= 13 && !t.fehlt && !t.bricht && t.zeilen.length === 1 &&
        t.abAbend <= s.abend && stimmt(t, ctx) && bereit(t));
      if (nadel) return { ...nadel, name: 'weiter' };
    }
    if (griff && !u.marken.some(m => ['rille','regler','hoehen_da','hall','loop'].includes(m))) return null;
    s.auftakt = i + 1;
    return griff ? { ...u, name: 'weiter' } : u;
  }

  /**
   * @param {{raum:string, moment:string, tempo?:number, bpm?:number, kuerze?:Function, nacht?:number, imRaum?:number, zeichen?:number, gipfel?:boolean, echt?:boolean, streng?:boolean}} ctx  echt: nur Zeilen, die fuer diesen Moment geschrieben sind. streng: nur eine einzelne aus genau diesem Raum, sonst null. nacht: 0 Beginn, 1 Ende. imRaum: dasselbe fuer die Zeit in diesem Raum, ohne sie bleiben Zeilen mit Zeitfenster weg. tageszeit: was draussen gerade ist, ohne sie bleiben Zeilen mit Tageszeit weg. zeichen: Obergrenze fuer die Wunschlaenge einer Folge, das eigene Tempo rechnet ohnehin mit
   * @param {import('./modell.js').Modell} modell
   * @param {Stand} stand
   * @returns {{id:string, art:string, raum:string, moment:string, name?:string, quelle?:string, zeilen:{text:string, wirkungen:import('./texte.js').Wirkung[], geschenkt:number[]}[]}}
   */
  waehle(ctx, modell, stand) {
    const { raum, moment } = ctx, frueh = stand.stufe <= FRUEH, lernt = frueh || !!stand.lernt;
    const offen = zeichenBis(stand.stufe);
    this.stelleEin(stand);
    const raus = (u) => this.#raus(u, stand, offen, moment, ctx, ctx.tempo ?? modell.tempo);
    if (ctx.ruhewort && (!frueh || (stand.auftakt !== 4 && stand.auftakt !== 5))) {
      const bis = ctx.ganzBis ?? ganzBis(ctx.tempo ?? modell.tempo);
      for (const u of this.ruhewoerter) {
        if ((ctx.ruhewort === 'alle' || ctx.ruhewort === 'leise') && u.ruhewort !== ctx.ruhewort) continue;
        if (u.raum !== raum && u.raum !== 'ueberall' || u.n > bis || u.fehlt || u.bricht || schon(u, stand) ||
            stand.abend < u.abAbend || u.nurAnfang && stand.stufe > 6 || !stimmt(u, ctx) || this.#zu(u) ||
            ctx.paarPlatz != null && u.n > ctx.paarPlatz && u.zeilen[0].wirkungen.some(w => w.paar === 'fest')) continue;
        const z = fasse(u.zeilen[0], offen);
        if (z.fehlt.length || !z.text.startsWith(u.ruhewort)) continue;
        const a = raus(u); a.zeilen[0].ruhewort = u.ruhewort; return a;
      }
    }
    if (frueh && !ctx.vorschlaege && !ctx.streng) { const u = this.#amPult(ctx, stand); if (u) { const a = raus(u); a.zeilen[0].pult = true; return a; } }
    // Während einer Fehlerserie keine längere Geschichte anfangen. Erst
    // der spätere Abruf zählt als gespielt und reserviert den nächsten Teil.
    const pause = ctx.aufgabe?.fehler >= 2 || ctx.aufgabe?.erholung || ctx.aufgabe?.anfang;
    // Die erste graue Groove-Zeile wird oft schon im letzten Ankommen
    // bestellt. Lass über dem persönlichen Ziel noch etwa zwei Sekunden
    // Luft. Die laufende Zeile, Paare und spätere Bestellungen bleiben frei.
    const einstieg = ctx.nachAnkunft && ctx.aufgabe && !ctx.lauf && !ctx.paarJetzt;
    const grenze = einstieg ? Math.min(leselaenge(ctx.aufgabe),
      ctx.aufgabe.laenge + Math.ceil(ctx.aufgabe.tempo / 30)) : leselaenge(ctx.aufgabe);
    if (!pause && moment === 'groove' && !ctx.vorschlaege && !ctx.streng && !ctx.echt && raum !== 'weg') { const o = this.#vomOwner(ctx, stand); if (o) return raus(o); }
    if (!pause && moment === 'groove' && !frueh) { const f = this.#faden(ctx, stand); if (f) return raus(f); }
    if (moment === 'groove' && !stand.schonung && !ctx.aufgabe?.ruhig) {
      if (stand.zeilen - stand.vorlage >= 7 && this.zufall() < 0.4) { const v = this.#vorlage(modell, stand, offen, ctx.tageszeit, grenze); if (v) return v; }
    }

    // Gewichte je Taste und Folge einmal ausrechnen
    const gz = new Float32Array(this.zeichen.size), gp = new Float32Array(this.paare.size), fz = new Float32Array(this.zeichen.size);
    const neueste = new Set(stand.stufe > 0 && stand.stufe < LETZTE ? STUFEN[stand.stufe] : []);
    const schone = (k) => ctx.leichter && (ctx.leichter === 'beide' || tasteFuer(k)?.hand === ctx.leichter);
    for (const [k, i] of this.zeichen) {
      if (k === ' ' || !offen.has(k)) continue;
      gz[i] = Math.max(0, modell.schwaeche(k) - 0.12) + (neueste.has(k) && modell.anzahl(k) < 20 ? (lernt ? 1.2 : 0.6) : 0) + (lernt ? DUENN * Math.max(0, 1 - modell.anzahl(k) / (1.5 * GENUG)) : 0);
      if (schone(k)) gz[i] *= .35;
      fz[i] = (1 - modell.genau(k)) + 0.12 * Math.max(-0.5, modell.tempoTaste(k));
    }
    // Satzzeichen stehen hoechstens einmal in der Zeile, ihr Gewicht geht darin unter. Frisch geoeffnete holt sich deshalb jede zweite Zeile, bis sie fuenfmal dran waren.
    const frisch = stand.stufe >= 9 && stand.zeilen - stand.frisch >= 2 ? [...neueste].filter((k) => modell.anzahl(k) < 5).map((k) => this.zeichen.get(k)) : [];
    const neueI = stand.stufe >= 10 ? new Set([...neueste].map((k) => this.zeichen.get(k))) : null;
    const frischAlle = frisch.length > 0 && frisch.length === neueste.size && !neueI;
    let paare = false;
    for (const [k, i] of this.paare) {
      gp[i] = modell.schwaecheFolge(k);
      if (gp[i]) { paare = true; if (schone(k[1])) gp[i] *= .35; }
    }
    const fehlerSchnitt = 1 - modell.genauGesamt;

    const folge = moment === 'aufbau' || moment === 'break';
    const laenge = ctx.aufgabe?.laenge ?? klemme((modell.tempo / 60) * 7.5, 13, 46);
    const wunsch = folge ? klemme(Math.min(ctx.zeichen ?? 999, (modell.tempo / 60) * (lernt ? DAUER_LERNT : DAUER)[moment] * (lernt && ctx.gipfel ? 1.5 : 1)), lernt ? (moment === 'aufbau' ? 14 : 9) : moment === 'aufbau' ? 34 : 30, 190) : 0;
    const ziel = klemme(ZIEL[moment] + (moment === 'groove' ? 0.16 * Math.sin((stand.zeilen / 9) * 2 * Math.PI) : 0) + (stand.pegel - 0.5) * (moment === 'break' ? 0.2 : 0.8), 0, 1);
    let l = this.#vorauswahl(raum, moment, lernt);
    // Die erste Zeile nach dem Drop gibt den naechsten Griff vor. Die Vorschau hebt diese Zeilen auf.
    const weiter = moment === 'drop' && ctx.echt && l.some((u) => u.name === 'weiter');
    if (moment === 'drop') l = l.filter((u) => (u.name === 'weiter') === !!weiter);
    // Sind alle Folgen des Raums gespielt, leiht sich der Raum eine von nebenan
    if (!frueh && folge && !l.some((u) => !ctx.vorschlaege?.has(u.id) && !stand.gesehen.has(u.id) && !this.#zu(u) && stimmt(u, ctx) && !(u.nurAnfang && stand.stufe > 6) && !(lernt && u.fruehe > stand.stufe))) l = this.alle.filter((u) => u.art === 'folge' && u.moment === moment);
    if (ctx.vorschlaege?.size) l = l.filter((u) => !ctx.vorschlaege.has(u.id));
    if (frueh && raum === 'weg') {
      const gang = l.filter(u => u.raum === raum && u.fruehe <= stand.stufe && (!u.schluss || offen.has(u.schluss)) && !this.#zu(u) && stimmt(u, ctx));
      if (gang.length) l = gang;
    }
    const hoechstens = folge || lernt ? 99 : seltenBis(stand.schonung);
    const tauglich = []; let summe = 0, quadrat = 0, passend = 0; // passend: Folgen, die auch in der Laenge gehen. Lieber ein paar Buchstaben schenken als eine Minute Aufbau
    const normal = frueh && !folge && !weiter;
    // Eine graue Groove-Zeile kann den ganzen Drop und das Rollen abwarten.
    // Nur der Groove gibt deshalb einen Platz für eine Lücke frei. Auch nur
    // seine eigenen Zeilen verbrauchen danach die drei geschützten Plätze.
    const nachLoch = normal && (moment !== 'groove' || stand.luecke > 0);
    const schnitt = ctx.kuerze ?? (z => kuerzer(z, ctx.tempo ?? modell.tempo, c => modell.schwaeche(c.toLowerCase())));
    // Auf dem Lernweg wird nie mehr als ein Fuenftel geschenkt. Geht der Vorrat aus, kommt lieber wieder, was am laengsten her ist: Ein Loop darf das.
    for (let schenken = 0; schenken < 3 && (lernt ? tauglich.length < (folge ? 1 : 3) : folge ? passend < 5 : tauglich.length < 6); schenken++) {
      if (frueh && schenken && tauglich.length) break;
      for (const quelle of l) {
        const u = folge && !ctx.gipfel ? fassung(ctx.aufgabe, quelle) : quelle;
        if (frueh) {
          if (u.fruehe > stand.stufe) continue;
          if (normal && u.zeilen.length > 1 && (u.luecken & (1 << stand.stufe))) continue;
          if (!schenken && (schon(u, stand) || (u.kannKurz && ctx.kurz && schon(u.kurz, stand)))) continue;
          if (schenken < 2 && nachLoch && (u.luecken & (1 << stand.stufe))) continue;
        } else if (!weiter && stand.gesehen.has(u.id) && !(lernt && schenken && stand.zeilen - (stand.wann.get(u.id) ?? -99) > (schenken > 1 ? 4 : 30))) continue;
        if (lernt && (u.luecken & (1 << stand.stufe)) && !(ctx.kurz && u.kannKurz) && !(raum === 'kstreet' && moment === 'aufbau' && ctx.gipfel === false && /^Anfang /.test(u.name))) continue;
        if (this.#zu(u) || u.moment === 'owner' || stand.abend < u.abAbend || (lernt && u.fruehe > stand.stufe)) continue;
        if ((u.nurAnfang && stand.stufe > 6) || u.selten > hoechstens || (ctx.echt && u.moment !== moment) || (ctx.streng && (u.raum !== raum || u.zeilen.length > 1)) || !stimmt(u, ctx)) continue;
        if (u.bricht && !folge) continue;
        if (ctx.paarPlatz != null && u.n > ctx.paarPlatz && u.zeilen[0].wirkungen.some(w => w.paar === 'fest')) continue;
        if (moment === 'ausklang' && (u.zeilen.at(-1).text.endsWith('?') || (u.n > ctx.zeichen && u.zeilen.some(z => z.text.includes('?'))))) continue;
        const f = u.fehlt;
        if (!lernt && (schenken === 0 ? f > 0 : !(f > (schenken === 2 ? 0.4 : 0) && f <= (folge ? [0, 0.4, 1][schenken] : 0.22)))) continue;
        if (u.schluss && !offen.has(u.schluss)) continue; // den Drop tippt immer der Spieler selbst
        const s = (gewicht(gz, u.zI, u.zN) + (paare ? 0.8 * gewicht(gp, u.pI, u.pN) : 0)) / u.n, e = gewicht(fz, u.zI, u.zN);
        const karte = this.wertungen[tauglich.length] ??= { u, lern: 0, schwer: 0, fehlt: 0, p: 0, g: 0 };
        karte.u = u; karte.lern = s; karte.fehlt = f;
        karte.passt = karte.frueh = karte.frisch = undefined;
        karte.schwer = klemme(0.6 * u.rang + 0.4 * klemme(0.5 + 5 * (e / u.n - fehlerSchnitt), 0, 1), 0, 1);
        tauglich.push(karte);
        summe += s; quadrat += s * s; if (u.n <= wunsch * 1.1) passend++;
      }
      if (nachLoch && !schenken && !tauglich.length) {
        // Erst nach dem echten Schnitt darf eine alte, noch ungelesene
        // Zeile einen Platz in der geschützten Zweiergruppe bekommen.
        for (const u of l) {
          if (u.fruehe > stand.stufe || u.n <= 13 || u.zeilen.length > 1 || u.bricht || schon(u, stand) ||
              this.#zu(u) || stand.abend < u.abAbend || !stimmt(u, ctx) || (ctx.echt && u.moment !== moment) ||
              (ctx.streng && u.raum !== raum) || u.zeilen[0].wirkungen.some(w => w.paar)) continue;
          if (!unterbrochen(schnitt(this.#ausgabe(u, offen, moment).zeilen[0]))) return raus(u);
        }
        // Im allerletzten Rest gibt es mitunter noch einen unverbrauchten
        // Satz vom Ankommen. Auch der Griff hinter der Tür bleibt reserviert.
        if (moment === 'groove' && raum !== 'weg' && !ctx.echt && !ctx.streng) {
          const rest = this.#vorauswahl(raum, 'ankommen', true).find(u =>
            u.raum === 'ueberall' && u.moment === 'ankommen' && u.zeilen.length === 1 &&
            !u.fehlt && !u.bricht && stand.abend >= u.abAbend && !schon(u, stand) && !this.#zu(u) && stimmt(u, ctx));
          if (rest) return raus(rest);
        }
      }
      if (frueh && moment === 'aufbau' && ctx.kurz && !schenken && !tauglich.length) {
        // Für die lange Fassung fehlen noch Tasten, ihr kurzer Schluss ist
        // trotzdem spielbar. Erst diesen Vorrat verbrauchen, dann wiederholen.
        for (const u of this.#vorauswahl(raum, moment)) {
          if (!u.kannKurz || !u.kurz.schluss || ctx.vorschlaege?.has(u.id) || schon(u.kurz, stand) ||
              this.#zu(u) || stand.abend < u.abAbend || !stimmt(u, ctx)) continue;
          tauglich.push({ u: u.kurz, lern: 0, schwer: u.rang, fehlt: u.kurz.fehlt });
        }
      }
      if (!folge && !lernt && schenken === 1) break;
    }
    if (frueh && tauglich.length) {
      const bit = 1 << stand.stufe;
      // Erst die Stücke, die auf jeden Fall ganz bleiben. Wenn die zur Neige
      // gehen, zählen auch die alten, deren Lücke außerhalb des Ausschnitts liegt.
      const ganz = tauglich.filter(({u}) => !(u.luecken & bit) &&
        !(ctx.kurz && u.kannKurz && (u.kurz.luecken & bit)));
      if (normal && !ganz.length) {
        for (const t of tauglich) {
          if (t.u.n <= 13 || t.u.zeilen.length > 1) continue;
          if (!unterbrochen(schnitt(this.#ausgabe(t.u, offen, moment).zeilen[0]))) ganz.push(t);
        }
      }
      const ort = raum === 'weg' ? tauglich.filter(t => t.u.raum === 'weg') : null;
      const hier = ort?.length && ganz.filter(t => t.u.raum === 'weg');
      const aus = hier?.length ? hier : ort?.length ? ort : ganz;
      if (aus.length) {
        tauglich.length = 0; tauglich.push(...aus);
        summe = quadrat = 0;
        for (const t of tauglich) { summe += t.lern; quadrat += t.lern * t.lern; }
      }
    }
    if (weiter && tauglich.length) {
      // Erst alle spielbaren Griffe, dann der aelteste. Kurze Zeilen fuer langsame Haende.
      const neu = tauglich.filter(({ u }) => !stand.gesehen.has(u.id));
      // Nach einem langen Abend duerfen die kurzen Rufe wie in einer Folge wiederkommen.
      const kurz = tauglich.filter(({ u }) => u.n < 16), vorrat = kurz.length ? kurz : tauglich;
      const alt = Math.min(...vorrat.map(({ u }) => stand.wann.get(u.id) ?? -1));
      const frei = neu.length ? neu : vorrat.filter(({ u }) => (stand.wann.get(u.id) ?? -1) === alt);
      const passt = frei.filter(({ u }) => (u.n <= 16) === (laenge < 17));
      tauglich.length = 0; tauglich.push(...(passt.length ? passt : frei));
      summe = tauglich.reduce((s, t) => s + t.lern, 0); quadrat = tauglich.reduce((s, t) => s + t.lern * t.lern, 0);
    }
    // Höchstens jede dritte Zeile. Weder ein Einsatz der Regie noch eine
    // fällige Entlastung der Hand wird durch eine Nachübung ersetzt.
    if (this.lernen && (stand.stufe >= 4 || stand.stufe >= 2 && ctx.lernzielNr) && stand.seitStufe >= 20 && (stand.lernt || ctx.lernhand && !stand.schonung) &&
        stand.zeilen - stand.nachgriff >= (stand.lernt ? 3 : 6) && moment === 'groove' && raum !== 'weg' &&
        !ctx.echt && !ctx.streng && !ctx.vorschlaege && !ctx.leichter && !ctx.paarJetzt && ctx.finger == null && !ctx.aufgabe?.ruhig) {
      const u = this.#nachholen(tauglich, modell, stand, offen, schnitt, ctx.spaeter, lernhand(ctx.lernhand, ctx.lernzielNr), ctx.aufgabe);
      if (u) { stand.nachgriff = stand.zeilen; return raus(u); }
    }
    if (ctx.echt && !tauglich.length) return ctx.streng ? null : this.waehle({ ...ctx, echt: false }, modell, stand);
    if (!folge && !ctx.echt && !(Number.isFinite(grenze) && tauglich.length) && (tauglich.length < (lernt ? 1 : 6) || (!lernt && stand.stufe < 4 && moment === 'groove' && this.zufall() < 0.35))) {
      const w = this.#wortreihe(modell, stand, offen, laenge); if (w) return w;
    }
    // Erster regulärer Aufbau in K-Street. Die letzte Taste und alle Sperren bleiben Sache der normalen Vorauswahl.
    if (raum === 'kstreet' && moment === 'aufbau' && ctx.gipfel === false && !l.some(u => u.raum === raum && stand.gesehen.has(u.id))) {
      const anfang = tauglich.map(t => t.u).filter(u => u.raum === raum && /^Anfang /.test(u.name) && u.fruehe <= stand.stufe && u.n <= (ctx.zeichen ?? 70));
      const ziel = modell.tempo * 13.125 / 60;
      const passend = anfang.filter(u => u.schluss === 'k');
      const erste = (passend.length ? passend : anfang).sort((a,b) => Math.abs(a.n - ziel) - Math.abs(b.n - ziel))[0];
      if (erste) return this.#raus(erste, stand, offen, moment);
    }
    const istGross = (u) => u.gipfel && ctx.gipfel && (u.n / modell.tempo) * 60 <= 41; // das grosse Bild darf laenger sein, solange es unter 45 Sekunden bleibt
    if (ctx.gipfel && tauglich.some((t) => t.u.oeffner)) { // Wo es Jalousien gibt, gehen sie im Gipfel auf, bei jedem Tempo und auf jeder Stufe
      const auf = tauglich.filter((t) => t.u.oeffner); tauglich.length = 0; tauglich.push(...auf); summe = auf.reduce((s, t) => s + t.lern, 0); quadrat = auf.reduce((s, t) => s + t.lern * t.lern, 0);
    }
    if (ctx.gipfel) { // passt ein grosser Gipfel, den man noch nicht kennt, bleibt der kurze fuer langsamere Haende liegen
      const n = Math.max(0, ...tauglich.filter((t) => istGross(t.u) && !stand.frueher.has(t.u.id)).map((t) => t.u.n));
      if (n) for (let i = tauglich.length - 1; i >= 0; i--) if (tauglich[i].u.gipfel && tauglich[i].u.n < 0.8 * n) { const [t] = tauglich.splice(i, 1); summe -= t.lern; quadrat -= t.lern * t.lern; }
    }
    if (!tauglich.length && ctx.vorschlaege?.size) return null; // kein weiterer Aufbau, der beste bisher bleibt
    if (!tauglich.length) return folge ? { ...this.waehle({ ...ctx, moment: 'groove' }, modell, stand), ersatzFuer: moment } : this.#wortreihe(modell, stand, offen, laenge, true);

    // Übungsfolgen dürfen wiederkehren. Bei freien Zeilen kommen zuerst die,
    // die gestern nicht dabei waren. Ist der Vorrat erschöpft, bleibt die normale Auswahl.
    if (!pause && moment === 'groove' && stand.abend > 1 && stand.frueher.size) {
      const gestern = stand.abend - 1
      let n = 0, frisch = 0, quadrate = 0
      for (const t of tauglich) {
        if (stand.frueher.get(t.u.id) === gestern) continue
        tauglich[n++] = t
        frisch += t.lern
        quadrate += t.lern * t.lern
      }
      if (n) { tauglich.length = n; summe = frisch; quadrat = quadrate }
    }
    // Auch ein fälliges Buchstabenpaar und die Entlastung beider Hände
    // suchen zuerst in kurzen Originalzeilen. Erst ein tatsächlich getippter
    // Griff erledigt ein offenes Paar. Die Warteliste bleibt unverändert.
    if (Number.isFinite(grenze) && !folge && raum !== 'weg' && moment !== 'ausklang') {
      const frei = tauglich.filter(({ u }) => !u.fehlt && u.zeilen.length === 1);
      const bis = pause ? Math.max(grenze, Math.min(...frei.map(t => t.u.n))) : grenze;
      const kurz = frei.filter(t => t.u.n <= bis);
      if (kurz.length && ctx.paarJetzt && ctx.paar) {
        const trifft = t => anderesWort(t.u.zeilen[0].text, ctx.paar);
        if (!kurz.some(trifft)) {
          const paar = frei.filter(t => t.u.n > bis && t.u.n <= grenze + 3 && trifft(t));
          kurz.push(...paar);
        }
      }
      if (kurz.length) {
        tauglich.length = 0; tauglich.push(...kurz);
        summe = quadrat = 0;
        for (const t of tauglich) { summe += t.lern; quadrat += t.lern * t.lern; }
      }
    }
    const m = summe / tauglich.length, sd = Math.sqrt(Math.max(1e-9, quadrat / tauglich.length - m * m));
    // Alle paar Zeilen schaut der Text nach draussen: was gerade zum Himmel passt, geht vor, sein Fenster schliesst wieder
    if (!folge && stand.zeilen - stand.himmel >= 6) { const h = tauglich.filter((t) => t.u.zeit || (t.u.tageszeit && t.u.tageszeit !== 'durch')); if (h.length) { tauglich.length = 0; tauglich.push(...h); } }
    const wL = LERNEN[moment] * this.lernen;
    const knappesPaar = lernt && this.lernen && !folge && LAYOUT.id === 'de' && SELTENE_PAARE[stand.stufe]
      ? SELTENE_PAARE[stand.stufe].filter(p => (modell.folgen?.get(p)?.n ?? 0) < GENUG).map(p => this.paare.get(p)) : null;
    // Bei knapper Zeit beide Fassungen am selben Platz messen. Sonst gewinnt eine Folge mit 34 Zeichen,
    // obwohl die Regie davon nur noch das letzte Wort stehen lassen kann.
    const knapp = ctx.kurz && ctx.zeichen > 0 && tauglich.some((t) => t.u.kannKurz);
    const zuletzt = new Map(stand.worte.map((w, i) => [w, i])); // Wortstamm zu letzter Stelle
    for (const t of tauglich) {
      const u = t.u;
      let p = wL * klemme((t.lern - m) / sd, -2, 2.6);
      if (ctx.aufgabe && !ctx.gipfel) p -= folge ? belastung(ctx.aufgabe, u) :
        aufwand(ctx.aufgabe, u.buchstaben, u.n / u.zeilen.length);
      // Bis 13 Zeichen bleibt auch bei 30 Anschlägen die ganze Zeile stehen.
      // So erhält kein unsichtbares Paar einen Zuschlag.
      if (knappesPaar && !u.fehlt && u.n <= 13 && knappesPaar.some(i => u.pI.includes(i))) p += 3;
      p -= 1.0 * ((t.schwer - ziel) / 0.25) ** 2 * (folge ? 0.5 : 1);
      if (u.raum !== raum) p -= u.nurAnfang ? 0.1 : 0.45;
      if (u.moment !== moment) p -= 0.5;
      if (lernt && neueste.size && (neueI ? u.zI.some((i) => neueI.has(i)) : u.stufen & (1 << stand.stufe))) p += stand.zeilen - stand.neuAb < 10 ? 2.5 : 1; // was gerade aufging, kommt sofort und oft
      if (frisch.length && !folge && (frischAlle ? u.stufen & (1 << stand.stufe) : frisch.some((i) => u.zI.includes(i)))) p += 2;
      if (u.nachsatz && stand.zeilen - stand.nachsatz < 5) p -= 1.5;
      const gross = istGross(u);
      if (folge && !gross) {
        const n = knapp && u.kannKurz && u.n > ctx.zeichen ? u.kurz.n : u.n, x = n / (knapp ? ctx.zeichen : wunsch);
        p -= moment === 'break' ? (x > 1 ? 4 * Math.max(0, x - 1.1) : 1.5 * Math.max(0, 0.6 - x)) : (x > 1 ? 18 * Math.max(0, x - 1.05) : 13 * Math.max(0, 0.7 - x));
      }
      if (!folge) { const x = (u.n / u.zeilen.length - laenge) / laenge; p -= (x > 0 ? 0.7 : 0.5) * x * x * (moment === 'drop' && modell.tempo > 150 ? 0.3 : 1); }
      if (moment === 'aufbau' && ctx.gipfel !== undefined && !gross) p -= u.gipfel ? 9 : ctx.gipfel ? 4 : 0; // die groessten Bilder warten auf den Gipfel
      p -= (folge ? 3 : 1.5) * t.fehlt; if (folge && u.bricht) p -= 1.5;
      if (frueh) {
        // Vor allem Jess und Jen kehren in vielen der ersten kurzen Sätze
        // wieder. Nach einem Namen darf die Nadel oder der Raum antworten.
        if (moment === 'groove' && stand.anfangswort && u.anfangswort === stand.anfangswort) p -= 4;
        if (!u.fehlt) p += 1.5;
        if (u.luecken & (1 << stand.stufe)) p -= 2;
        if (moment === 'drop' && u.moment === 'drop') p += 5;
        if (stand.stufe === 0 && modell.anzahl('ö') < 4 && u.buchstaben.includes('ö')) p += 8;
        if (stand.gesehen.has(u.id)) p -= 100 + (stand.wann.get(u.id) ?? 0);
        if (raum === 'weg' && u.raum === 'weg') p += 30;
      }
      for (const s of u.stamm) { const i = zuletzt.get(s); if (i !== undefined) p -= 0.9 * (1 - (stand.worte.length - i) / 40); }
      const alt = stand.frueher.get(u.id); if (alt !== undefined) p -= 18 / Math.max(1, stand.abend - alt); // gestern stoert, vorgestern halb so sehr. Muss mehr wiegen, als das Lernen geben kann, sonst kommen Zeilen von gestern (mit 9 im Schnitt 6 von 90)
      t.p = p;
    }
    // Nur vorhandene, für diese Hände freigegebene Pluszeilen ohne Satzschluss.
    const lang = ctx.lauf && moment === 'groove' && tauglich.filter(({ u }) => u.zeilen.length >= 3 &&
      u.n / u.zeilen.length >= .55 * laenge && u.zeilen.every(z => z.text.length <= laenge * 1.65 && !/[.!?]/.test(z.text)));
    const liste = lang?.length ? lang : tauglich;
    const spitze = moment === 'groove' && wL && (lernt || ctx.kuerze || ctx.leichter)
      ? this.#nachSchnitt(liste, ctx, stand, offen, !!lang?.length, gz, gp, m, sd, wL, neueI ?? new Set([...neueste].map(k => this.zeichen.get(k))), frisch)
      : besteZehn(liste);
    const oben = spitze[0].p; let total = 0;
    for (const t of spitze) total += (t.g = Math.exp((t.p - oben) / 0.4));
    let r = this.zufall() * total, wahl = spitze[0];
    for (const t of spitze) if ((r -= t.g) <= 0) { wahl = t; break; }
    // Bei langsamen Händen ist die Reihenfolge der Bestellungen umgekehrt.
    // Zuerst plant die Regie den Aufbau, dann füllt sie den Break davor.
    // Der Break darf dessen Schluss nicht vorwegnehmen.
    if (frueh && moment === 'break' && stand.vorgemerkt) {
      const frei = ({ u }) => !stand.vorgemerkt.has(u.id) && !u.teile?.some(id => stand.vorgemerkt.has(id));
      if (!frei(wahl)) wahl = spitze.find(frei) ?? tauglich.find(frei) ?? wahl;
      stand.vorgemerkt = null;
    }
    if (this.lernen && !folge && offen.has(SL) && offen.has(SR) && wahl.u.zeilen.length === 1) {
      const links = modell.handUebung(SL), rechts = modell.handUebung(SR);
      if (links || rechts) {
        // Nur bei Handentlastung oder faelligem Paar auf spitze einengen; sonst reicht die Top-10 nicht ueber eine Nacht.
        const eng = moment === 'groove' && (!!ctx.leichter || spitze.some((t) => t.passt));
        const sperr = !eng && ctx.spaeter?.length && !wahl.frueh ? ctx.spaeter.map((p) => [this.paare.get(p.paar), p]) : null;
        const pruefe = !eng && (sperr || ctx.kuerze) ? (t, seite) => {
          const z = ctx.kuerze && t.u.n > (ctx.ganzBis ?? 0) ? ctx.kuerze(this.#ausgabe(t.u, offen, moment).zeilen[0]) : null;
          if (z && handSeite(z.text, z.geschenkt) !== seite) return false;
          if (t !== wahl && sperr?.some(([nr, p]) => {
            if (nr === undefined || !t.u.pI.includes(nr)) return false;
            const a = z ?? (stand.stufe < LETZTE ? this.#ausgabe(t.u, offen, moment).zeilen[0] : t.u.zeilen[0]);
            return anderesWort(a.text, p, a.geschenkt);
          })) return false;
          return true;
        } : null;
        wahl = gegenhand(eng ? spitze : tauglich, wahl, stand, links, rechts, pruefe);
      }
    }
    // Die Regie vergleicht bis zu drei Schluesse. Erst nach dem Kuerzen steht fest, was wirklich drankommt.
    if (ctx.vorschlaege && moment === 'aufbau') {
      const u = wahl.u;
      if (frueh) {
        if (!ctx.vorschlaege.size || !stand.vorgemerkt) stand.vorgemerkt = new Set();
        stand.vorgemerkt.add(kennung(u.zeilen.at(-1).text));
        if (u.kannKurz) stand.vorgemerkt.add(kennung(u.kurz.zeilen.at(-1).text));
      }
      ctx.vorschlaege.add(u.id);
      const merke = (zeilen) => {
        stand.vorgemerkt = null;
        const text = zeilen.map((z) => z.text).join(' ');
        if (frisch.length && [...text].some((c) => frisch.includes(this.zeichen.get(schluessel(c))))) stand.frisch = stand.zeilen;
        this.#merke(u, stand, zeilen, staemme(text));
      };
      return { ...this.#ausgabe(u, offen, moment), merke };
    }
    const einzeln = moment === 'groove' && wL && !ctx.leichter && !ctx.echt && !ctx.streng && !ctx.vorschlaege && !lang?.length;
    let wechsel = einzeln && ctx.wortwechsel && ctx.wortwechsel.waehle(spitze, u => schnitt(this.#ausgabe(u, offen, moment).zeilen[0]));
    let richtung = null;
    if (einzeln && !wechsel?.letzteChance && !ctx.vor?.einsatzHand && offen.has(SL) && offen.has(SR) && !spitze.some(t => t.passt)) {
      const gesucht = modell.wechselWunsch?.();
      if (gesucht?.length) {
        let beste = null;
        for (const t of ctx.paar || ctx.spaeter?.length ? spitze : tauglich) {
          if (!t.u.grosspaare?.length || t.fehlt || (ctx.spaeter?.length && t.frueh) || (t.p < wahl.p - 1 && !spitze.includes(t)) || (beste && beste.p >= t.p)) continue;
          if (!t.u.grosspaare.some(p => gesucht.includes(p.art))) continue;
          const z = schnitt(this.#ausgabe(t.u, offen, moment).zeilen[0]);
          const p = grosspaare(z.text).find(p => gesucht.includes(p.art) && !z.geschenkt.some(i => i >= p.a && i < p.bis));
          if (p) { beste = t; richtung = p.art; }
        }
        if (beste) { wahl = beste; wechsel = null; }
      }
    }
    if (wechsel) wahl = wechsel.wahl;
    let entlastet = false;
    if (ctx.finger != null && !richtung && !wechsel && !ctx.leichter && !lang?.length &&
        (einzeln || (moment === 'drop' && !weiter && !ctx.echt)) && wahl.u.zeilen.length === 1) {
      const schwach = modell.schwaechste(2).filter(x => x.schwaeche > .15).map(x => x.taste);
      const neu = entlaste(ctx.finger, wahl, spitze, u => schnitt(this.#ausgabe(u, offen, moment).zeilen[0]), schwach);
      entlastet = neu !== wahl; wahl = neu;
    }
    if (ctx.ortstimme741 && einzeln && !richtung && !wechsel && !entlastet)
      wahl = ortstimmeImGroove741(wahl, spitze, ctx, stand, modell, this.zeichen);
    if (frisch.length && ((moment === 'groove' && wL ? wahl.frisch : undefined) ?? frisch.some((i) => wahl.u.zI.includes(i)))) stand.frisch = stand.zeilen;
    const aus = raus(wahl.u);
    if (entlastet) Object.assign(aus.zeilen[0], { einsatzHand: 'fingerruhe', entlastet: ctx.finger });
    if (richtung) Object.assign(aus.zeilen[0], { einsatzHand: 'umschalt', richtung });
    if (wechsel) Object.assign(aus.zeilen[0], { einsatzHand: 'wortwechsel', vonWort: wechsel.vonWort, nachWort: wechsel.nachWort, paar: wechsel.paar });
    if (ctx.leichter && moment === 'groove' && wL) aus.leichter = ctx.leichter;
    return aus;
  }

  #nachholen(tauglich, modell, stand, offen, schnitt, spaeter, hand, aufgabe) {
    // Der deutsche Grundwortschatz auf QWERTZ übt diese Buchstaben bereits
    // in den passenden Paaren. Eigene kurze Einsätze würden die Paare
    // verdrängen und die Stufen vor den Satzzeichen zu rasch öffnen.
    // Nur bei einer echten Lücke oder am Ende der Geduldstreppe einspringen.
    const grundwortschatz = LAYOUT.id === 'de' && SPRACHE.id === 'de' &&
      stand.stufe < 9 && stand.seitStufe < TREPPE.at(-1)[0];
    for (const z of fehltNoch(modell, stand.stufe, hand, stand.lernt)) {
      const i = this.zeichen.get(z[0]);
      const aktuell = hand?.aktuell?.includes(z);
      if (!aktuell && (stand.stufe < 4 || grundwortschatz && z.length === 1 && i !== undefined)) continue;
      let aelteste;
      const frisch = u => {
        const kurz = schnitt(this.#ausgabe(u, offen, 'groove').zeilen[0]);
        const text = kurz.text.toLowerCase();
        if (aufgabe) {
          const neu = new Set([...text].filter(c => /[\p{L}\d]/u.test(c) && !aufgabe.bekannt.has(c)));
          if (neu.size > aufgabe.neu || text.length > aufgabe.laenge + 5) return false;
        }
        if (kurz.geschenkt.length || !(z.length === 1 ? text.includes(z) : text.split(' ').includes(z)) ||
            spaeter?.some(p => anderesWort(kurz.text, p))) return false;
        // Auch beim Wiederkommen soll eine andere Zeile den Griff zeigen.
        if (!stand.frueher.has(u.id)) return true;
        if (!aelteste || stand.frueher.get(u.id) < stand.frueher.get(aelteste.id)) aelteste = u;
        return false;
      };
      // Frische, kurze Zeilen aus dem aktuellen Raum oder dem gemeinsamen
      // Vorrat zuerst. Der Zielgriff muss auch nach dem Schnitt übrig sein.
      if (i !== undefined) for (const { u } of tauglich) {
        if (u.moment === 'groove' && u.zeilen.length === 1 && u.n <= (stand.lernt ? 18 : 42) && u.zI.includes(i) &&
            !u.fehlt && !schon(u, stand) && frisch(u)) return u;
      }
      const ersatz = griffzeilen(z, offen, SPRACHE.id, aktuell ? hand.zielNr : undefined).find(u => !this.nachId.has(u.id) && !this.#zu(u) && !schon(u, stand) && frisch(u)) ?? aelteste;
      if (ersatz) return ersatz;
    }
    return null;
  }

  #nachSchnitt(tauglich, ctx, stand, offen, lang, gz, gp, m, sd, wL, neueI, frisch) {
    let spitze = besteZehn(tauglich);
    const paar = !lang && ctx.paar, nr = paar && this.paare.get(paar.paar);
    if (paar && nr !== undefined) {
      const passend = besteZehn(tauglich.filter(({ u }) => u.zeilen.length === 1 && u.pI.includes(nr) && anderesWort(u.zeilen[0].text, paar))).slice(0, 5);
      spitze = [...new Set([...passend, ...spitze])].slice(0, 10);
    }
    const wert = (x) => wL * klemme((x - m) / sd, -2, 2.6);
    for (const t of spitze) {
      const u = t.u;
      t.passt = t.frueh = t.frisch = undefined;
      if (stand.stufe === LETZTE && !ctx.leichter && !paar && !ctx.spaeter?.length && u.n <= ctx.ganzBis) continue;
      const z = this.#ausgabe(u, offen, 'groove').zeilen.map((a) => ctx.kuerze ? ctx.kuerze(a) : a);
      if (ctx.leichter) t.p -= 4 * handweg(z, ctx.leichter);
      t.passt = paar && z.length === 1 && anderesWort(z[0].text, paar, z[0].geschenkt);
      t.frueh = ctx.spaeter?.some((p) => u.pI.includes(this.paare.get(p.paar)) && z.some((a) => anderesWort(a.text, p, a.geschenkt)));
      if (!z.some((a, i) => a.geschenkt.length || a.text !== u.zeilen[i].text)) continue;
      const hand = this.#eigen(z, gz, gp);
      t.p += wert(hand.wert) - wert(t.lern);
      if (stand.lernt && neueI.size && u.zI.some((i) => neueI.has(i)) && !hand.tasten.some((i) => neueI.has(i))) t.p -= stand.zeilen - stand.neuAb < 10 ? 2.5 : 1;
      t.frisch = frisch.some((i) => hand.tasten.includes(i));
      if (frisch.some((i) => u.zI.includes(i)) && !t.frisch) t.p -= 2;
    }
    if (spitze.some((t) => t.passt)) spitze = spitze.filter((t) => t.passt);
    else if (spitze.some((t) => t.frueh) && spitze.some((t) => !t.frueh)) spitze = spitze.filter((t) => !t.frueh);
    spitze.sort((a, b) => b.p - a.p);
    return spitze;
  }

  // Nur die zehn Besten genau nachrechnen. Über Geschenke hinweg entsteht kein Griff.
  #eigen(zeilen, gz, gp) {
    const tasten = []; let n = 0, summe = 0;
    const taste = (k) => { const i = this.zeichen.get(k); tasten.push(i); summe += gz[i] ?? 0; };
    for (const { text, geschenkt } of zeilen) {
      let vor = '';
      for (let i = 0; i < text.length; i++) {
        if (geschenkt.includes(i)) { vor = ''; continue; }
        const c = text[i], k = schluessel(c); n++; taste(k);
        if (brauchtUmschalt(c) && /\p{L}/u.test(c)) taste(umschaltFuer(c) === 'ShiftLeft' ? SL : SR);
        if (vor && k !== ' ') summe += .8 * (gp[this.paare.get(vor + k)] ?? 0);
        vor = k === ' ' ? '' : k;
      }
    }
    return { wert: summe / Math.max(1, n), tasten };
  }

  /** Passt gerade nicht: gesperrt vom Motto, oder mit einer Marke, die es bei diesem Licht nicht gibt. Blinder gibt es wie das Strobo nur bei vollem Licht. */
  #zu(u) { return !!this.gesperrt?.has(u.id) || (this.ohneMarken.size > 0 && (u.marken ??= u.zeilen.flatMap((z) => z.wirkungen.map((w) => w.name))).some((m) => this.ohneMarken.has(m === 'blinder' ? 'strobo' : m) || this.ohneMarken.has(m))); }

  /** Nur die ausgegebene Zeile bekommt die Marke, nie der Vorrat. Zwischen Pluszeilen tippt niemand ein Leerzeichen. */
  #begrenzeGriff(zeilen, { bpm = 130, kuerze }, tempo) {
    const grenze = 32 * tempo / bpm;
    let n = 0, bass = null, kick = null;
    for (const z of zeilen) {
      const { geschenkt } = kuerze ? kuerze(z) : z;
      for (const w of z.wirkungen) {
        const bis = n + w.bis - geschenkt.filter((i) => i < w.bis).length;
        if (w.name === 'bass_weg' && w.paar === 'fest') bass = { w, bis };
        if (w.name === 'kick_weg') kick = { w, bis };
        const ab = w.name === 'bass_da' ? bass : w.name === 'kick_da' ? kick : null;
        if (ab && bis - ab.bis > grenze) {
          // Die Kick in Pluszeilen laeuft sonst wie bisher ueber zwei einzelne Woerter.
          ab.w.begrenzt = true; ab.w.paar = 'fest'; w.paar = 'los';
        }
        if (w.name === 'bass_da') bass = null;
        if (w.name === 'kick_da') kick = null;
      }
      n += z.text.length - geschenkt.length;
    }
  }

  /** Fest vorgegebene Saetze: am ersten Abend frueh und der Reihe nach, spaeter ab und zu. Sie stehen fuer sich, geschenkt wird, so viel noetig ist. */
  #vomOwner({ raum, imRaum }, stand) {
    const seit = stand.zeilen - stand.owner; if (stand.zeilen < 1 || seit < (stand.abend === 1 ? 5 : 16)) return null;
    const l = this.alle.filter((u) => u.moment === 'owner' && (u.raum === raum || u.raum === 'ueberall') && stand.abend >= u.abAbend && (!stand.lernt || u.zeilen.every((z) => eigenerAnteil(z.text, stand.stufe) >= OWNER_EIGEN)) && !stand.gesehen.has(u.id) && !this.#zu(u) && stimmt(u, { raum, imRaum }));
    if (!l.length) return null; stand.owner = stand.zeilen;
    // Natuerlich lueckenfreie Saetze zuerst; fuer alle anderen schliesst amStueck() in #ausgabe() jede Wortluecke.
    const ganz = l.filter((u) => !(u.luecken & (1 << stand.stufe))), wahl = ganz.length ? ganz : l;
    return stand.abend === 1 ? wahl[0] : wahl[Math.floor(this.zufall() * wahl.length)];
  }

  /**
   * Kleine Geschichten, die ueber die Nacht weitergehen, je Raum eine Zeile. Erst mit allen Buchstaben, hoechstens zwei an einem Abend. Weiter geht es nur, wenn heute schon eine Zeile davor dran war, ein Raum darf fehlen.
   * Gemerkt wird nichts Eigenes: Was heute gesagt ist, steht in gesehen, was gestern lief, in frueher.
   */
  #faden({ raum, imRaum = 0 }, stand) {
    if (stand.stufe < LETZTE || stand.schonung > 0 || imRaum < 0.15 || imRaum > 0.9 || stand.zeilen - stand.faden < 14) return null;
    const war = (f) => Math.max(-1, ...f.filter((z) => stand.gesehen.has(z.id)).map((z) => z.nr)), laeuft = this.faeden.filter((f) => war(f) >= 0);
    let l = laeuft.flatMap((f) => f.filter((z) => z.raum === raum && z.nr > war(f)));
    if (!l.length && laeuft.length < 2) { // eine neue faengt vorn an, am liebsten eine, die er noch nicht kennt
      const neu = this.faeden.filter((f) => war(f) < 0 && f[0].raum === raum).map((f) => f[0]), alt = Math.min(...neu.map((z) => stand.frueher.get(z.id) ?? 0)); l = neu.filter((z) => (stand.frueher.get(z.id) ?? 0) === alt);
    }
    if (!l.length) return null; stand.faden = stand.zeilen; return l[Math.floor(this.zufall() * l.length)];
  }

  /** Eine Einlasszeile, in der alle acht Finger vorkommen, oder null. */
  probe(stand, aufgabe) {
    const offen = zeichenBis(stand.stufe);
    const alle = this.tore.filter((u) => {
      if (u.fruehe > stand.stufe || u.zeilen.length !== 1 || stand.gesehen.has(u.id)) return false;
      const z = fasse(u.zeilen[0], offen);
      // Auch die Kanalprobe bleibt kurz. Fehlt ein passender ganzer
      // Neun-Finger-Satz, prüft Lernkern.probe die ganze Grundreihe.
      if (aufgabe?.anfang && (z.fehlt.length || z.text.length > aufgabe.laenge)) return false;
      return !(luecken(u.zeilen) & (1 << stand.stufe)) &&
        new Set([...z.text].filter((_, i) => !z.fehlt.includes(i)).map(c => tasteFuer(c)?.finger)).size === 9;
    }); if (!alle.length) return null;
    const alt = Math.min(...alle.map((u) => stand.frueher.get(u.id) ?? 0)), l = alle.filter((u) => (stand.frueher.get(u.id) ?? 0) === alt), u = l[Math.floor(this.zufall() * l.length)];
    stand.gesehen.add(u.id); const f = fasse(u.zeilen[0], zeichenBis(stand.stufe)); return { text: f.text, wirkungen: f.wirkungen, geschenkt: f.fehlt };
  }

  /**
   * Eine Zeile, die einen Anlass hat (anlass.js), oder null, wenn keine passt. Heute noch nicht gesagt, am liebsten nie. Auf dem Lernweg gehoeren auch hier vier Fuenftel dem Spieler.
   * @param {{art:'danach'|'ansage'|'outfit', namen?:string[], raum:string, imRaum?:number, da?:Set<string>, werte?:Record<string, string|number|null>}} ctx
   */
  anlass({ art, namen, raum, imRaum, da, werte }, stand) {
    const offen = zeichenBis(stand.stufe), selten = stand.lernt ? 99 : seltenBis(stand.schonung); let wahl = null, best = -Infinity;
    for (const u of this.anlaesse) {
      if (u.art !== art || (namen && !namen.includes(u.name)) || (u.raum !== raum && u.raum !== 'ueberall') || stand.gesehen.has(u.id) || this.#zu(u) || stand.abend < (u.abAbend ?? 0) || !stimmt(u, { raum, imRaum })) continue;
      if (u.wer && (!da?.has(u.wer) || u.wer === stand.wer)) continue;
      const z = fuelle(u.zeilen[0], werte); if (!z || z.text.length > 62 || z.text.match(BRUCH)?.some((c) => !offen.has(c))) continue;
      if (stand.lernt ? fruehesteStufe(z.text) > stand.stufe || (luecken([z]) & (1 << stand.stufe)) : fasse(z, offen).fehlt.length || new Set(z.text.toLowerCase().match(SELTENE)).size > selten) continue;
      const alt = stand.frueher.get(u.id), p = this.zufall() - (alt === undefined ? 0 : 1 + 4 / Math.max(1, stand.abend - alt)); if (p > best) { best = p; wahl = { ...u, zeilen: [z], stamm: [] }; }
    }
    if (!wahl) return null; if (wahl.wer) stand.wer = wahl.wer;
    return this.#raus(wahl, stand, offen, 'groove');
  }

  /** Eine Zeile mit Luecken, gefuellt mit Woertern, deren Tasten gerade wackeln. Jede Vorlage hoechstens einmal am Abend. */
  #vorlage(modell, stand, offen, tageszeit, grenze) {
    const hell = tageszeit && tageszeit !== 'nacht';
    const frei = this.vorlagen.filter((v) => !stand.gesehen.has(v.id) && !this.gesperrt?.has(v.id) && !v.text.match(BRUCH)?.some((c) => !offen.has(c))); if (!frei.length) return null;
    const alt = Math.min(...frei.map((v) => stand.frueher.get(v.id) ?? 0)), l = frei.filter((v) => (stand.frueher.get(v.id) ?? 0) === alt); // erst die ungenutzten, dann die aeltesten
    const v = l[Math.floor(this.zufall() * l.length)];
    const worte = this.worte.filter((w) => /^\p{Lu}/u.test(w.w) && w.w.length <= 14 && !(hell && NACHTWORT.test(w.w)) && !stand.reihen.includes(w.w) && w.z.every((z) => offen.has(z)));
    if (worte.length < 12) return null;
    const wert = (w) => this.#wortwert(w, modell) + this.zufall() * 0.1;
    const probe = (l2, n) => Array.from({ length: Math.min(n, l2.length) }, () => l2[Math.floor(this.zufall() * l2.length)]).map((w) => [wert(w), w]).sort((a, b) => b[0] - a[0])[0]?.[1];
    const a = probe(worte, 60), gleich = worte.filter((w) => w !== a && w.w[0] === a.w[0]), b = probe(gleich.length ? gleich : worte.filter((w) => w !== a), 16);
    const text = v.text.replaceAll('<1>', a.w).replaceAll('<2>', b.w).replaceAll('<zahl>', ZAHLEN[a.w.length] ?? 'viele');
    if (text.length > Math.min(62, grenze) || stand.gesehen.has(kennung(text)) || stand.frueher.has(kennung(text)) || fasse({ text, wirkungen: [] }, offen).fehlt.length) return null;
    stand.gesehen.add(v.id); stand.vorlage = stand.zeilen; this.#benutzt(stand, v.text.includes('<2>') ? [a.w, b.w] : [a.w]);
    return this.#raus({ id: kennung(text), art: 'vorlage', raum: 'ueberall', zeilen: [{ text, wirkungen: [] }], stamm: [] }, stand, offen, 'groove');
  }
  #wortwert(w, modell) { return ((w.z.reduce((s, z) => s + modell.schwaeche(z), 0) + w.p.reduce((s, p) => s + modell.schwaecheFolge(p), 0)) / w.w.length) * this.lernen; }
  #benutzt(stand, worte) { stand.reihen.push(...worte); if (stand.reihen.length > 60) stand.reihen.splice(0, stand.reihen.length - 60); }

  /** Drei bis fuenf Woerter, wenn die Zeilen knapp werden. Bevorzugt schwache Tasten. */
  #wortreihe(modell, stand, offen, laenge, muss = false) {
    const frei = this.worte.filter((w) => w.z.every((z) => offen.has(z)) && (muss || !stand.reihen.includes(w.w)));
    if (frei.length < 4) return null;
    for (let versuch = 0; versuch < 30; versuch++) {
      const probe = Array.from({ length: Math.min(18, frei.length) }, () => frei[Math.floor(this.zufall() * frei.length)]);
      const wert = new Map(probe.map((w) => [w, this.#wortwert(w, modell) + this.zufall() * 0.15]));
      const gut = [...wert.keys()].sort((a, b) => wert.get(b) - wert.get(a));
      const reihe = []; let n = 0;
      for (const w of gut) { if (reihe.length >= 3 && (n >= laenge || reihe.length >= 5)) break; reihe.push(w.w); n += w.w.length + 2; }
      const text = reihe.join(', ') + '.', id = kennung(text);
      if (reihe.length < 3 || stand.gesehen.has(id) || stand.frueher.has(id)) continue;
      this.#benutzt(stand, reihe);
      return this.#raus({ id, art: 'reihe', raum: 'ueberall', zeilen: [{ text, wirkungen: [] }], stamm: [] }, stand, offen, 'groove');
    }
    return null;
  }

  /**
   * Der Bassgriff zwischen zwei Platten: die laengste Folge, die in zeichen passt und heute noch nicht dran war. Gestern gespielte und fremde stehen hinten an.
   * Den letzten Buchstaben tippt immer der Spieler selbst. @returns null, wenn keine passt
   */
  uebergang({ raum, zeichen = 110, imRaum, tageszeit, durch }, stand, tempo = 200, aufgabe) {
    this.stelleEin(stand); const offen = zeichenBis(stand.stufe), lernt = !!stand.lernt; let wahl = null, best = -Infinity;
    if (lernt) zeichen = Math.min(zeichen, Math.max(14, (tempo / 60) * DAUER_LERNT.uebergang));
    for (let runde = 0; runde < (lernt ? 2 : 1) && !wahl; runde++) for (const u of this.#vorauswahl(raum, 'uebergang')) {
      const f = u.n > zeichen && u.kannKurz ? u.kurz : fassung(aufgabe, u);
      if (!f.schluss) continue;
      const n = f.n; if (n > zeichen || (lernt && f.fruehe > stand.stufe) || (stand.gesehen.has(u.id) && !(runde && stand.zeilen - (stand.wann.get(u.id) ?? -99) > 20)) || this.#zu(u) || !stimmt(u, { raum, imRaum, tageszeit, durch }) || (f.schluss && !offen.has(f.schluss))) continue;
      if (stand.stufe <= FRUEH && !runde && schon(f, stand)) continue;
      if (lernt && (f.luecken & (1 << stand.stufe))) continue;
      const lang = aufgabe?.ruhig || aufgabe?.anfang || aufgabe?.erholung ? 2 * Math.max(0, n - aufgabe.laenge) : 0;
      const alt = stand.frueher.get(u.id), p = n - lang - 2 * belastung(aufgabe, f) -
        (alt === undefined ? 0 : 40 / Math.max(1, stand.abend - alt)) - (u.raum === raum ? 0 : 6) - 40 * u.fehlt + this.zufall() * 4;
      if (p > best) { best = p; wahl = f; }
    }
    return wahl && this.#raus(wahl, stand, offen, 'uebergang');
  }

  /** @param {Stand} stand */
  einlass(stand, aufgabe) {
    const offen = zeichenBis(stand.stufe);
    const l = this.tore.map((u, i) => ({ u, f: u.zeilen.map((z) => fasse(z, offen)), wann: stand.frueher.get(u.id) ?? 0, i })).filter((x) => !stand.gesehen.has(x.u.id));
    const frei = l.filter((x) => (stand.lernt && stand.stufe > FRUEH ? x.u.fruehe <= stand.stufe && !(luecken(x.u.zeilen) & (1 << stand.stufe)) : x.f.every((f) => !f.fehlt.length)));
    const kurz = aufgabe?.ruhig && frei.filter(x => x.f.length === 1 &&
      !x.f[0].fehlt.length && x.f[0].text.length <= aufgabe.laenge);
    const bekannt = kurz?.length && kurz.filter(x => {
      const fremd = [...new Set(x.f[0].text.toLowerCase().match(/[\p{L}\d]/gu))].filter(z => !aufgabe.bekannt.has(z));
      return fremd.length <= 1;
    });
    const passend = bekannt?.length ? bekannt : kurz?.length ? kurz : frei;
    const alt = Math.min(...passend.map((x) => x.wann)), aus = passend.filter((x) => x.wann === alt);
    const x = (stand.abend === 1 && (!kurz?.length || passend.includes(l[0]))) || !aus.length
      ? l[0] ?? { u: this.tore[0], f: this.tore[0].zeilen.map((z) => fasse(z, zeichenBis(0))) }
      : aus[Math.floor(this.zufall() * aus.length)];
    stand.gesehen.add(x.u.id);
    return x.f.map((f) => ({ text: f.text, wirkungen: f.wirkungen, geschenkt: f.fehlt }));
  }

  /** Der Satz nach einer Pause, siehe wiedersehen.js: eine einzelne Zeile ohne geschenkte Buchstaben, seit Naechten nicht gesehen, mit moeglichst vielen Treffern in neuen Woertern. @param {(text:string)=>number} neuIn */
  wieder(ctx, stand, neuIn) {
    this.stelleEin(stand); const offen = zeichenBis(stand.stufe), bis = klemme(ctx.zeichen ?? 26, 12, 26);
    let wahl = null, best = 0;
    for (const u of this.#vorauswahl(ctx.raum, 'groove', !!stand.lernt)) {
      if (u.zeilen.length !== 1 || u.fehlt || u.bricht || u.n < 10 || stand.gesehen.has(u.id) || stand.frueher.has(u.id) || this.#zu(u) || stand.abend < u.abAbend || u.nurAnfang || !stimmt(u, ctx)) continue;
      const z = fasse(u.zeilen[0], offen); if (z.fehlt.length || z.text.length < 10 || z.text.length > bis) continue;
      const t = neuIn(z.text); if (!t) continue;
      const wert = t + (u.raum === ctx.raum ? 0.5 : 0) + this.zufall();
      if (wert > best) { best = wert; wahl = u; }
    }
    return wahl ? this.#raus(wahl, stand, offen, 'groove', ctx, ctx.tempo) : null;
  }

  #raus(u, stand, offen, moment, ctx, tempo) {
    this.#merke(u, stand, u.zeilen, u.stamm);
    const aus = this.#ausgabe(u, offen, moment);
    if (stand.stufe <= FRUEH && moment === 'groove' && u.art === 'zeile' && u.name !== 'weiter') {
      for (const z of aus.zeilen) {
        const kurz = ctx?.kuerze ? ctx.kuerze(z) : kuerzer(z, tempo);
        stand.luecke = unterbrochen(kurz) ? 3 : Math.max(0, (stand.luecke ?? 0) - 1);
      }
    }
    if (ctx && u.art === 'zeile' && (u.marken?.includes('bass_da') || u.marken?.includes('kick_da'))) this.#begrenzeGriff(aus.zeilen, ctx, tempo);
    return aus;
  }

  #merke(u, stand, zeilen, stamm) {
    stand.anfangswort = u.anfangswort;
    stand.gesehen.add(u.id); if (stand.lernt || u.name === 'weiter') stand.wann.set(u.id, stand.zeilen);
    // Zeilen aus Folgen sperren auch die gleichlautende Einzelzeile. Kurze Rufe wie "Noch nicht." duerfen wiederkommen.
    if (u.zeilen.length > 1 || stand.stufe <= FRUEH) for (const z of zeilen) if (stand.stufe <= FRUEH || z.text.length >= 12) stand.gesehen.add(kennung(z.text));
    if (u.nachsatz) stand.nachsatz = stand.zeilen;
    if (u.zeit || (u.tageszeit && u.tageszeit !== 'durch')) stand.himmel = stand.zeilen;
    stand.zeilen += zeilen.length;
    stand.worte.push(...stamm); if (stand.worte.length > 40) stand.worte.splice(0, stand.worte.length - 40);
  }

  #ausgabe(u, offen, moment) {
    const quell = moment === 'break' && u.zeilen.length > 3 ? dreizeilig(u.zeilen) : u.zeilen;
    const tippen = (z) => {
      const f = amStueck(z, offen), t = { text: f.text, wirkungen: f.wirkungen, geschenkt: f.fehlt };
      if (!offen.has('?') && z.text.endsWith('?')) t.fragt = true;
      return t;
    };
    return { id: u.id, art: u.art, raum: u.raum, moment, name: u.name, quelle: u.quelle, ...(u.wer ? { wer: u.wer } : {}), zeilen: quell.map(tippen), ...(u.kannKurz ? { kurz: u.kurz.zeilen.map(tippen) } : {}) };
  }
}

/** Ein Break hat hoechstens drei Zeilen: die zwei kuerzesten Nachbarn ruecken zusammen. */
function dreizeilig(zeilen) {
  const l = zeilen.slice();
  while (l.length > 3) {
    let k = 0; for (let i = 1; i < l.length - 1; i++) if (l[i].text.length + l[i + 1].text.length < l[k].text.length + l[k + 1].text.length) k = i;
    const a = l[k], b = l[k + 1], v = a.text.length + 1;
    l.splice(k, 2, { text: `${a.text} ${b.text}`, wirkungen: [...a.wirkungen, ...b.wirkungen.map((w) => ({ ...w, von: w.von + v, bis: w.bis + v }))] });
  }
  return l;
}

// Klein und fuer sich, damit der Compiler sie einmal uebersetzt und dabei bleibt
function gewicht(werte, stelle, anzahl) { let s = 0; for (let i = 0; i < stelle.length; i++) s += werte[stelle[i]] * anzahl[i]; return s; }
// Welche Seite in einem gekuerzten Text oefter die Gegenhand braucht.
function handSeite(text, geschenkt = null) {
  let l = 0, r = 0;
  for (let i = 0; i < text.length; i++) {
    if (geschenkt?.includes(i)) continue;
    const c = text[i];
    if (brauchtUmschalt(c) && /\p{L}/u.test(c)) { if (umschaltFuer(c) === 'ShiftLeft') l++; else r++; }
  }
  return l === r ? null : l > r ? SL : SR;
}
// Nur Zeilen mit mehr Grossbuchstaben auf der unsicheren Seite vorziehen. Pro regulaer gezogener Uebungszeile
// hoechstens eine weitere, zusammen hoechstens drei von fuenf. Die Zaehler bleiben in dieser Nacht.
function gegenhand(liste, wahl, stand, links, rechts, pruefe = null) {
  const seite = rechts >= links ? SR : SL;
  const h = stand.hand?.seite === seite ? stand.hand : (stand.hand = { seite, n: 0, normal: 0, dazu: 0 });
  h.n++;
  const normal = wahl.u.hand === seite && !wahl.fehlt && (!pruefe || pruefe(wahl, seite));
  if (normal) h.normal++;
  else if (h.dazu >= h.normal || (h.normal + h.dazu + 1) * 5 > h.n * 3) return wahl;
  // Unter ähnlich geeigneten Zeilen die mit etwas mehr Übung für dieselbe Hand vorziehen.
  // Auch eine reguläre Ziehung darf so besser passen, ohne eine weitere Zeile zu beanspruchen.
  const bedarf = Math.max(links, rechts);
  const grenze = wahl.p - (stand.lernt ? 1.8 : 1) * bedarf;
  const wert = t => t.p + 1.5 * bedarf * Math.min(2, t.u.handVorsprung - 1);
  let beste = null, bisher = normal ? wert(wahl) : -Infinity;
  for (const t of liste) if (t.p > grenze && t.u.hand === seite && !t.fehlt && (!pruefe || pruefe(t, seite))) {
    const p = wert(t);
    if (p > bisher) { beste = t; bisher = p; }
  }
  if (!beste) return wahl;
  if (!normal) h.dazu++;
  return beste;
}

// Liegen nahe Tasten derselben Hand in der Grundreihe, bleibt ihr Weg kurz.
function handweg(zeilen, seite) {
  let weg = 0, n = 0;
  for (const { text, geschenkt } of zeilen) {
    let vor = null;
    for (let i = 0; i < text.length; i++) {
      const t = !geschenkt.includes(i) && tasteFuer(text[i]);
      if (!t || t.hand === 'daumen') { vor = null; continue; }
      n++;
      if (t.hand === seite || seite === 'beide') {
        weg += .35 + .35 * Math.abs(2 - t.y) + (t.finger === 0 || t.finger === 9 ? .45 : 0);
        if (vor && vor !== t && vor.finger === t.finger) weg += .7;
      }
      vor = t;
    }
  }
  return weg / Math.max(1, n);
}

/** Die zehn besten der Reihe nach, ohne alles zu sortieren. */
function besteZehn(l) {
  const spitze = [];
  for (const t of l) {
    if (spitze.length === 10 && t.p <= spitze[9].p) continue;
    let i = spitze.length; while (i > 0 && spitze[i - 1].p < t.p) i--;
    spitze.splice(i, 0, t); if (spitze.length > 10) spitze.pop();
  }
  return spitze;
}

const plus = (m, k) => m.set(k, (m.get(k) ?? 0) + 1);
const paareVon = (w) => { const r = []; for (let i = 1; i < w.length; i++) r.push(schluessel(w[i - 1]) + schluessel(w[i])); return r; };

/**
 * @typedef {Object} Stand
 * @property {number} stufe @property {number} seitStufe Anschlaege seit der letzten Freischaltung
 * @property {number} pegel 0..1, folgt der Genauigkeit
 * @property {Set<string>} gesehen diese Nacht @property {Map<string, number>} frueher Kennung zu Abendnummer
 * @property {number} schonung Anschlaege, in denen seltene Buchstaben nur einzeln kommen
 * @property {number} abend @property {number} zeilen Zaehler dieser Nacht
 */
/** @returns {Stand & Record<string, any>} */
export const neuerStand = () => ({ stufe: 0, seitStufe: 0, pegel: 0.5, gesehen: new Set(), frueher: new Map(), abend: 1, zeilen: 0, spur: null, auftakt: null, luecke: 0, vorgemerkt: null, nachgriff: -9, anfangswort: null,
  /** lernt: auf dem Lernweg. neuAb: Zeile, in der zuletzt Tasten aufgingen. wann: wann eine Einheit zuletzt lief. */ nachsatz: -9, frisch: -9, hand: null, owner: -9, faden: -9, neuAb: -99, lernt: false, wann: new Map(), /** ueber wen das letzte Kompliment ging */ wer: null, himmel: 0, vorlage: 0, schonung: 0, worte: [], reihen: [] });

function ortstimmeImGroove741(wahl, spitze, ctx, stand, modell, zeichen) {
  const a = ctx.aufgabe
  if (stand.stufe !== LETZTE || stand.lernt || stand.schonung || ctx.lernzielNr ||
      ctx.lauf || ctx.leichter || ctx.finger != null || ctx.paar || ctx.paarJetzt ||
      ctx.spaeter?.length || ctx.ruhewort || ctx.vor?.einsatzHand ||
      !a || a.ruhig || a.erholung || a.fehler || !a.bekannt ||
      modell.handUebung(SL) || modell.handUebung(SR) || !spitze.includes(wahl)) return wahl
  const alt = wahl.u
  const frei = u => u.moment === 'groove' && u.art === 'zeile' && !u.name && !u.quelle && u.zeilen.ortstimme741 !== false &&
    !u.nurAnfang && !u.fehlt && !u.marken.length && u.zeilen.length === 1 &&
    !schon(u, stand) && !stand.frueher.has(u.id) && !stand.vorgemerkt?.has(u.id) &&
    u.n <= ctx.ganzBis && u.n <= (ctx.zeichen ?? Infinity)
  if (alt.raum !== 'ueberall' || !frei(alt)) return wahl

  // Auch eine rechnerisch gleich gute Zeile darf keinen gezielten Griff wegnehmen.
  const halte = ['f','j',...modell.schwaechste(2).map(x => x.taste)].map(z => zeichen.get(z))
  const zahl = (u, i) => u.zN[u.zI.indexOf(i)] ?? 0
  for (const t of spitze) {
    const u = t.u
    // Der gemeinsame Vorrat hat schon 0,45 Abzug. Ohne diesen Ortsvorteil
    // müssen Bewertung und Lernwert mindestens gleich gut bleiben.
    if (u.raum !== ctx.raum || !frei(u) || t.p < wahl.p + .45 ||
        t.lern < wahl.lern || t.schwer > wahl.schwer || u.n > alt.n ||
        u.stamm.some(w => stand.worte.includes(w)) ||
        u.buchstaben.some(z => !a.bekannt.has(z)) ||
        halte.some(i => zahl(u, i) < zahl(alt, i))) continue
    const text = u.zeilen[0].text
    if (!/^[a-zA-Z ]+[.]?$/.test(text) ||
        text.endsWith('.') && !alt.zeilen[0].text.endsWith('.') ||
        [SL, SR].some(k => zahl(u, zeichen.get(k)) > zahl(alt, zeichen.get(k)))) continue
    return t
  }
  return wahl
}
