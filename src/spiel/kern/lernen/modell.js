// Lernmodell: je Taste und je Tastenfolge Fehler beim ersten Versuch und Tempo, gleitend, mit Unsicherheit.
// Umschalt links und rechts zaehlen als eigene Tasten (SL, SR), Gross- und Kleinbuchstabe teilen sich die Taste.
import { Gelegenheiten } from './gelegenheiten.js';
import { tasteFuer, brauchtUmschalt, umschaltFuer, folgeArt, abstand } from './tastatur.js';

const SEITENWECHSEL = ['LL', 'LR', 'RL', 'RR'];
const seite = c => umschaltFuer(c) === 'ShiftLeft' ? 'L' : 'R';
export function grosspaare(text) {
  const l = []; let vor = null;
  for (const m of text.matchAll(/[\p{L}\d]+/gu)) {
    if (!/^\p{Lu}\p{Ll}+$/u.test(m[0])) { vor = null; continue; }
    if (vor && /^ +$/.test(text.slice(vor.index + vor[0].length, m.index))) {
      l.push({ a: vor.index, b: m.index, bis: m.index + m[0].length, art: seite(vor[0][0]) + seite(m[0][0]) });
    }
    vor = m[0].length <= 7 ? m : null;
  }
  return l;
}

function wechselstand(roh) {
  const n = Number.isSafeInteger(roh?.n) && roh.n >= 0 ? roh.n : 0;
  const folge = typeof roh?.folge === 'string' && /^[012]{0,6}$/.test(roh.folge) ? roh.folge : '';
  return { n, folge, aktiv: !!(folge && roh?.aktiv === true) };
}

export const SL = '\u21e7l'; // Umschalt links
export const SR = '\u21e7r'; // Umschalt rechts

const VERGESSEN_T = 0.965; // Gewicht je neuer Beobachtung einer Taste, wirkt wie etwa 28 letzte Anschlaege
const VERGESSEN_F = 0.94;  // Folgen sind seltener, etwa 16
const VORWISSEN = 4;       // Staerke der Annahme "wie der eigene Durchschnitt"
const MS_MIN = 40, MS_MAX = 2500;

const klemme = (x, a, b) => (x < a ? a : x > b ? b : x);
/** Taste, unter der ein Zeichen gefuehrt wird. Verschobene Satzzeichen bleiben eigene Zeichen. */
export const schluessel = (z) => { const t = tasteFuer(z); return t && /\p{L}/u.test(z) ? t.klein : z; };

/**
 * @typedef {{r:number,f:number,n:number,d:number,k:number}} Wert
 * r richtig (gewichtet), f falsch (gewichtet), n Anzahl gesamt, d Tempoabweichung (ln), k Anzahl Tempowerte
 */
const neu = () => ({ r: 0, f: 0, n: 0, d: 0, k: 0 });

export class Modell {
  /** @param {any} [roh] frueheres alsJSON() @param {{tempo?:number}} [o] tempo: Annahme in Anschlaegen je Minute, bis genug zu hoeren war */
  constructor(roh, { tempo = 170 } = {}) {
    /** @type {Map<string, Wert>} */ this.tasten = new Map();
    /** @type {Map<string, Wert>} */ this.folgen = new Map();
    this.genauR = 0; this.genauF = 0;          // gesamt, langsam gleitend
    this.mu = Math.log(350); this.muN = 0;     // eigenes Grundtempo, ln ms
    this.takt = 60000 / tempo; this.taktN = 3; // Millisekunden je Buchstabe samt Korrekturen, die Annahme wiegt drei Anschlaege
    this.anschlaege = 0; this.gelegenheiten = new Gelegenheiten(roh?.ch);
    this.arten = { gleicherFinger: [0, 0], gleicheHand: [0, 0], wechsel: [0, 0], gleicheTaste: [0, 0] }; // [Mittel ln ms, n]
    this.weg = [0, 0, 0, 0, 0];                // Regression Tempo gegen Weg auf derselben Hand: n, x, y, xx, xy
    this.wechsel = Object.fromEntries(SEITENWECHSEL.map(k => [k, wechselstand(roh?.uw?.[k])]));
    this.umschaltRuhe = Number.isInteger(roh?.ur) ? klemme(roh.ur, 0, 4) : 0;
    this.umschalt = [0, 0];                    // Gegenhand, gleiche Hand
    this.zuSpaet = 0; this.seitSpaet = 10; this.nochZeigen = 0; // Umschalt: zu lange gehalten, Grossbuchstaben seither, saubere Griffe bis zur Ruhe
    this.haende = { [SL]: [0, 0, 0], [SR]: [0, 0, 0] }; // je verlangter Seite: richtige Hand, andere Hand (gleitend), Anzahl bis vier. Zaehlt nie als Fehler
    this.rollen = [0, 0];                      // ueberlappende Anschlaege, alle
    if (roh) this.#lade(roh);
  }

  /** Genauigkeit beim ersten Versuch, gesamt. */
  get genauGesamt() { return (this.genauR + 0.93 * 10) / (this.genauR + this.genauF + 10); }
  /** Buchstaben pro Minute, wie sie wirklich vorankommen, samt Zoegern und Korrekturen. Ab etwa 30 Anschlaegen verlaesslich. */
  get tempo() { return 60000 / this.takt; }
  /** Zeit von einem richtigen Buchstaben zum naechsten, auch ueber Fehler hinweg. Pausen zaehlen hoechstens 2,5 Sekunden. */
  fortschritt(ms) { if (!(ms > 0)) return; this.taktN++; this.takt += (klemme(ms, MS_MIN, MS_MAX) - this.takt) * Math.max(1 / this.taktN, 0.015); }

  /**
   * Ein erster Versuch an einer Stelle.
   * @param {Object} a
   * @param {string} a.soll        verlangtes Zeichen
   * @param {string} [a.ist]       getipptes Zeichen
   * @param {string|null} a.vor    Zeichen davor in derselben Zeile, null am Anfang
   * @param {number|null} a.ms     Zeit seit dem letzten richtigen Anschlag, null wenn nicht verwertbar
   * @param {boolean} a.richtig
   * @param {'ShiftLeft'|'ShiftRight'|null} [a.umschalt] gedrueckte Umschalttaste
   */
  anschlag(a) {
    const { soll, ist, vor, ms, richtig, umschalt = null } = a;
    if (!a.erfasst) this.gelegenheiten.nimm(a);
    const z = schluessel(soll), gross = brauchtUmschalt(soll);
    let tasteOk = richtig, umOk = richtig;
    if (!richtig && ist) {
      const t = tasteFuer(ist), s = tasteFuer(soll);
      if (t && t === s) { tasteOk = true; umOk = false; }          // richtige Taste, nur Umschalt fehlt oder ist noch unten
      else if (gross) umOk = brauchtUmschalt(ist);
    }
    this.anschlaege++;
    this.genauR = this.genauR * 0.995 + (richtig ? 1 : 0);
    this.genauF = this.genauF * 0.995 + (richtig ? 0 : 1);
    this.#zaehle(this.tasten, z, tasteOk, VERGESSEN_T);
    if (gross) {
      this.#zaehle(this.tasten, umschaltFuer(soll) === 'ShiftLeft' ? SL : SR, umOk, VERGESSEN_T);
      // Ein anderes grosses Zeichen kann die andere Gegenhand brauchen. Nur am Treffer erkennt man den Griff.
      if (richtig && (umschalt === 'ShiftLeft' || umschalt === 'ShiftRight')) this.#hand(umschaltFuer(soll), umschalt);
    }
    const folge = vor === null ? null : schluessel(vor) + z;
    if (folge) this.#zaehle(this.folgen, folge, tasteOk, VERGESSEN_F);
    if (richtig && ms !== null && ms > 0 && ms < MS_MAX * 1.6) this.#tempo(z, vor === null ? null : schluessel(vor), klemme(ms, MS_MIN, MS_MAX), gross);
  }

  // Gleich beim Tippen, auch wenn der Merkzettel die Anschlaege erst am Zeilenende abgibt.
  grossbuchstabe() { this.seitSpaet = Math.min(10, this.seitSpaet + 1); }
  losgelassen(spaet) {
    if (spaet) {
      if (this.seitSpaet < 10 || this.nochZeigen) this.nochZeigen = 2;
      this.zuSpaet++; this.seitSpaet = 0;
    } else if (this.nochZeigen && --this.nochZeigen === 0) this.seitSpaet = 10; // fuer die naechste Hilfe braucht es wieder zwei
  }

  umschaltZeile(z, protokoll) {
    if (z.messen || z.probe || z.klopfen || z.platte || z.takt || z.uebergabe) return;
    if (!/\p{Lu}/u.test(z.text)) return;
    const paare = grosspaare(z.text);
    if (!paare.length) return;
    const stellen = [];
    for (const p of protokoll) stellen[p.i] = p;
    for (const {a,b,bis,art} of paare) {
      const x = stellen[a], y = stellen[b];
      if (!x?.umschalt || !y?.umschalt || !x.ok || !y.ok || x.ungewiss || y.ungewiss ||
          x.abschnitt !== y.abschnitt || !(y.frei > x.frei) || z.geschenkt?.some(i => i >= a && i < bis)) continue;
      const f = this.wechsel[art];
      const beide = x.umschalt === umschaltFuer(x.soll), zweite = y.umschalt === umschaltFuer(y.soll);
      f.n++; f.folge = (f.folge + (!zweite ? '0' : beide ? '2' : '1')).slice(-6);
      if (f.aktiv && f.folge.endsWith('222')) { f.aktiv = false; f.folge = ''; }
      else if (f.folge.indexOf('0') !== f.folge.lastIndexOf('0')) f.aktiv = true;
    }
  }
  umschaltGroove(z) {
    this.umschaltRuhe = z.einsatzHand === 'umschalt' ? 4 : Math.max(0, this.umschaltRuhe - 1);
  }
  wechselWunsch() {
    if (this.umschaltRuhe) return [];
    return SEITENWECHSEL.filter(k => this.wechsel[k].aktiv);
  }

  #hand(soll, ist) {
    const h = this.haende[soll === 'ShiftLeft' ? SL : SR], ja = soll === ist;
    this.umschalt[ja ? 0 : 1]++; h[0] = h[0] * VERGESSEN_T + (ja ? 1 : 0); h[1] = h[1] * VERGESSEN_T + (ja ? 0 : 1); h[2] = Math.min(4, h[2] + 1);
  }
  /** Wie oft auf dieser Seite die Gegenhand die Umschalttaste haelt, 0 bis 1. null, solange zu wenig zu sehen war. @param {string} k SL oder SR */
  handAnteil(k) { const h = this.haende[k]; return !h || h[2] < 4 ? null : h[0] / (h[0] + h[1]); }
  /** Wie sehr die Gegenhand auf dieser Seite noch Uebung braucht, 0 bis 1. Lenkt nur, was geuebt wird: Genauigkeit, Stufe, Druck und Punkte wissen davon nichts. */
  handUebung(k) { const a = this.handAnteil(k); return a === null ? 0 : klemme((0.9 - a) / 0.6, 0, 1); }

  /** Meldet, ob ein Anschlag den vorigen ueberlappt hat (naechste Taste unten, bevor die alte oben war). */
  ueberlappung(ja) {
    this.rollen[0] = this.rollen[0] * 0.995 + (ja ? 1 : 0);
    this.rollen[1] = this.rollen[1] * 0.995 + 1;
  }
  get rollanteil() { return this.rollen[1] < 10 ? 0 : this.rollen[0] / this.rollen[1]; }

  #zaehle(karte, key, ok, w) {
    let v = karte.get(key);
    if (!v) karte.set(key, (v = neu()));
    v.r = v.r * w + (ok ? 1 : 0); v.f = v.f * w + (ok ? 0 : 1); v.n++;
  }

  #tempo(z, vor, ms, gross) {
    const L = Math.log(ms);
    this.muN++;
    this.mu += (L - this.mu) * Math.max(1 / this.muN, 0.012);
    if (gross) return; // Umschalt verlaengert, sagt aber nichts ueber die Taste
    const art = vor === null ? null : folgeArt(vor, z);
    if (vor === null || art === 'daumen') { // Wortanfang enthaelt Lesezeit
      if (z === ' ') this.#abweichung(this.tasten.get(z), L - this.mu);
      return;
    }
    if (art && this.arten[art]) {
      const a = this.arten[art]; a[1]++;
      a[0] += (L - a[0]) * Math.max(1 / a[1], 0.01);
      if (art === 'gleicheHand') {
        const x = abstand(vor, z), y = L - this.mu, s = this.weg;
        for (let i = 0; i < 5; i++) s[i] *= 0.995;
        s[0]++; s[1] += x; s[2] += y; s[3] += x * x; s[4] += x * y;
      }
    }
    const t = this.tasten.get(z);
    const rest = L - this.mu;
    this.#abweichung(t, rest);
    const f = this.folgen.get(vor + z);
    if (f) this.#abweichung(f, rest - this.tempoTaste(z));
  }
  #abweichung(v, x) { if (!v) return; v.k++; v.d += (klemme(x, -1.5, 1.5) - v.d) * Math.max(1 / v.k, 0.09); }

  /** Genauigkeit einer Taste beim ersten Versuch (Mittelwert der Schaetzung). */
  genau(z) { return this.#genau(this.tasten.get(z)); }
  genauFolge(ab) { return this.#genau(this.folgen.get(ab)); }
  #genau(v) {
    const p0 = klemme(this.genauGesamt, 0.8, 0.965);
    return v ? (v.r + VORWISSEN * p0) / (v.r + v.f + VORWISSEN) : p0;
  }
  /** Standardabweichung der Schaetzung, gross bei wenig Daten. */
  unsicher(z) {
    const v = this.tasten.get(z), p = this.genau(z), n = (v ? v.r + v.f : 0) + VORWISSEN;
    return Math.sqrt((p * (1 - p)) / (n + 1));
  }
  anzahl(z) { return this.tasten.get(z)?.n ?? 0; }
  /** Tempoabweichung ln gegen das eigene Grundtempo, bei wenig Daten nahe 0. */
  tempoTaste(z) { const v = this.tasten.get(z); return v ? (v.d * v.k) / (v.k + 6) : 0; }
  tempoFolge(ab) { const v = this.folgen.get(ab); return v ? (v.d * v.k) / (v.k + 5) : 0; }

  /** Zeit fuer diese Taste in Millisekunden, wenn man mitten im Wort ist. */
  zeitTaste(z) { return Math.exp(this.mu + this.tempoTaste(z)); }

  /** Sitzt die Taste? Vorlaeufig 95 Prozent beim ersten Versuch bei genug Versuchen. */
  sitzt(z, ziel = 0.95, mindestens = 14) { return this.anzahl(z) >= mindestens && this.genau(z) >= ziel; }

  /** Schwaeche einer Taste, 0 sitzt, um 1 deutlich schwach. Genauigkeit zaehlt mehr als Tempo. */
  schwaeche(z) {
    const fehl = klemme((1 - this.genau(z) - 0.03) / 0.1, 0, 1.6);
    const lahm = klemme(this.tempoTaste(z) / 0.45, 0, 1.2);
    const fremd = 0.35 / (1 + this.anzahl(z) / 5);
    return 0.7 * fehl + 0.3 * lahm + fremd;
  }
  schwaecheFolge(ab) {
    const v = this.folgen.get(ab);
    if (!v) return 0;
    const n = v.r + v.f, p = (v.r + VORWISSEN * this.genau(ab[ab.length - 1])) / (n + VORWISSEN);
    return 0.65 * klemme((1 - p - 0.04) / 0.14, 0, 1.4) + 0.35 * klemme(this.tempoFolge(ab) / 0.45, 0, 1.2);
  }

  /** Die schwaechsten Tasten mit genug Versuchen. */
  schwaechste(anzahl = 5, mindestens = 6) {
    return [...this.tasten.keys()].filter((z) => z !== ' ' && this.anzahl(z) >= mindestens)
      .map((z) => ({ taste: z, schwaeche: this.schwaeche(z), genau: this.genau(z), tempo: this.tempoTaste(z) }))
      .sort((a, b) => b.schwaeche - a.schwaeche).slice(0, anzahl);
  }

  /**
   * Indirekte Hinweise auf den Fingersatz. Kein Beweis: Eine Tastatur meldet Tasten, nie Finger.
   * wert 1 sieht nach zehn Fingern aus, 0 nach wenigen wandernden Fingern.
   */
  griff() {
    const { gleicheHand: h, wechsel: w, gleicherFinger: g } = this.arten;
    const teile = []; const hinweise = [];
    const sicher = klemme(Math.min(h[1], w[1], g[1] * 3) / 60, 0, 1);
    if (h[1] >= 12 && w[1] >= 12) {
      const a = h[0] - w[0]; // geuebt um 0.03 bis 0.1, wandernde Hand deutlich mehr
      teile.push([klemme(1 - (a - 0.08) / 0.2, 0, 1), 0.3]);
      if (a > 0.2) hinweise.push('folgenAufEinerHandLangsam');
    }
    if (h[1] >= 12 && g[1] >= 8) { // wer pro Taste einen eigenen Finger hat, wird nur beim gleichen Finger gebremst
      const b = g[0] - h[0];
      teile.push([klemme(b / 0.18, 0, 1), 0.35]);
    }
    const [n, x, y, xx, xy] = this.weg, nenner = n * xx - x * x;
    if (n >= 25 && nenner > 1e-6) {
      const steigung = (n * xy - x * y) / nenner;
      teile.push([klemme(1 - (steigung - 0.01) / 0.07, 0, 1), 0.35]);
      if (steigung > 0.05) hinweise.push('handWandert');
    }
    const u = this.umschalt[0] + this.umschalt[1];
    if (u >= 8) {
      const anteil = this.umschalt[0] / u;
      teile.push([anteil, 0.2]);
      if (anteil < 0.6) hinweise.push('umschaltMitGleicherHand');
    }
    const g0 = teile.reduce((s, t) => s + t[1], 0);
    const wert = g0 ? teile.reduce((s, t) => s + t[0] * t[1], 0) / g0 : 0.5;
    return { wert, sicherheit: teile.length ? sicher : 0, hinweise };
  }

  /** Kompakter Zustand als JSON-faehiges Objekt. */
  alsJSON() {
    const r2 = (x) => Math.round(x * 100) / 100;
    const packe = (k) => Object.fromEntries([...k].map(([s, v]) => [s, [r2(v.r), r2(v.f), v.n, r2(v.d), v.k]]));
    // Selten gesehene, unauffaellige Folgen weglassen, der Zustand bleibt klein
    const folgen = new Map([...this.folgen].filter(([, v]) => v.n >= 3 || v.f > 0).sort((a, b) => b[1].n - a[1].n).slice(0, 420));
    return { uw: Object.fromEntries(SEITENWECHSEL.map(k => [k, { ...this.wechsel[k] }])), ur: this.umschaltRuhe, ch: this.gelegenheiten.alsJSON(), t: packe(this.tasten), f: packe(folgen), g: [r2(this.genauR), r2(this.genauF)], mu: Math.round(this.mu * 1e4) / 1e4, mn: this.muN, tk: [Math.round(this.takt), this.taktN],
      a: this.anschlaege, ar: Object.fromEntries(Object.entries(this.arten).map(([k, v]) => [k, [Math.round(v[0] * 1e3) / 1e3, v[1]]])),
      ul: [this.zuSpaet, this.seitSpaet, this.nochZeigen],
      w: this.weg.map(r2), u: this.umschalt, uh: [SL, SR].map((k) => [r2(this.haende[k][0]), r2(this.haende[k][1]), this.haende[k][2]]), ro: this.rollen.map(r2) };
  }
  #lade(o) {
    const zahl = (x, sonst = 0) => (Number.isFinite(x) ? x : sonst);
    const lies = (q, k) => { for (const [s, v] of Object.entries(q ?? {})) if (Array.isArray(v)) k.set(s, { r: zahl(v[0]), f: zahl(v[1]), n: zahl(v[2]), d: zahl(v[3]), k: zahl(v[4]) }); };
    lies(o.t, this.tasten); lies(o.f, this.folgen);
    [this.genauR, this.genauF] = [zahl(o.g?.[0]), zahl(o.g?.[1])];
    this.mu = klemme(zahl(o.mu, this.mu), Math.log(MS_MIN), Math.log(MS_MAX)); this.muN = zahl(o.mn); this.anschlaege = zahl(o.a);
    if (Array.isArray(o.tk) && o.tk[0] > 0) { this.takt = klemme(zahl(o.tk[0], 350), MS_MIN, MS_MAX); this.taktN = zahl(o.tk[1], 3); }
    for (const k of Object.keys(this.arten)) if (Array.isArray(o.ar?.[k])) this.arten[k] = o.ar[k].map((x) => zahl(x));
    if (Array.isArray(o.w) && o.w.length === 5) this.weg = o.w.map((x) => zahl(x));
    if (Array.isArray(o.u)) this.umschalt = [zahl(o.u[0]), zahl(o.u[1])];
    if (Array.isArray(o.ul) && o.ul.length === 3 && o.ul.every((x) => Number.isSafeInteger(x) && x >= 0) && o.ul[1] <= 10 && o.ul[2] <= 2)
      [this.zuSpaet, this.seitSpaet, this.nochZeigen] = o.ul;
    if (Array.isArray(o.uh)) [SL, SR].forEach((k, i) => { const h = o.uh[i]; if (Array.isArray(h) && h.length === 3 && h.every((x) => Number.isFinite(x) && x >= 0) && h[0] + h[1] > 0 && h[0] + h[1] <= 30) this.haende[k] = [h[0], h[1], Math.min(4, h[2])]; }); // fehlt in aelteren Staenden
    if (Array.isArray(o.ro)) this.rollen = [zahl(o.ro[0]), zahl(o.ro[1])];
  }
}
