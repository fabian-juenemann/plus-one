// Nach einer Pause von Stunden oder Tagen, hoechstens jeden zweiten Abend: ein Satz mit den Tasten, die zuletzt neu waren, in Woertern, die damit noch nie dran waren.
// Er steht da wie jede andere Zeile. Gemerkt wird der erste Versuch je Taste, so zeigt sich ueber mehrere Naechte, was geblieben ist.
const WORTE = 400, NAECHTE = 60, r = (x, n = 3) => Math.round(x * 10 ** n) / 10 ** n;
const utf8 = new TextEncoder();
export const worteIn = (text) => text.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];

/** Aus einem beschaedigten Stand nur ganze Messungen uebernehmen. */
function messung({ abend, stunden, zeichen, n, ok, ms, genauVorher, msVorher }) {
  if (!Number.isSafeInteger(abend) || abend < 1 || typeof zeichen !== 'string' || !/^[\p{L}\d]{1,10}$/u.test(zeichen)) return null;
  if (!Number.isInteger(n) || n < 1 || n > 46 || !Number.isInteger(ok) || ok < 0 || ok > n) return null;
  if (![stunden, genauVorher, msVorher, ms ?? 0].every((x) => Number.isFinite(x) && x >= 0) || genauVorher > 1 || ms === undefined) return null;
  return { abend, stunden, zeichen, n, ok, ms, genauVorher, msVorher };
}

export class Wiedersehen {
  /** @param {any} [roh] alsJSON() von frueher */
  constructor(roh = null) {
    const l = (x) => (Array.isArray(x) ? x : []);
    /** Woerter, in denen neue Tasten schon geuebt wurden. */ this.worte = new Set(l(roh?.worte).slice(-WORTE).filter((w) => typeof w === 'string' && /^[\p{L}\d]{1,70}$/u.test(w)));
    /** Je Nacht eine Messung. @type {{abend:number, stunden:number, zeichen:string, n:number, ok:number, ms:number|null, genauVorher:number, msVorher:number}[]} */
    this.naechte = l(roh?.naechte).slice(-NAECHTE).filter(Boolean).map(messung).filter(Boolean); this.steht = null;
    /** Auch ein abgebrochener Satz zaehlt fuer den Abstand. */
    this.zuletzt = Number.isSafeInteger(roh?.zuletzt) && roh.zuletzt > 0 ? roh.zuletzt : this.naechte.at(-1)?.abend;
  }
  /** Eine gewoehnliche Zeile ist geschrieben. */
  geuebt(text, zeichen, geschenkt = []) {
    if (!zeichen.length) return;
    for (const m of text.toLowerCase().matchAll(/[\p{L}\d]+/gu)) {
      const w = m[0]; if (![...w].some((c, i) => zeichen.includes(c) && !geschenkt.includes(m.index + i))) continue;
      this.worte.delete(w); this.worte.add(w);
    }
    while (this.worte.size > WORTE) this.worte.delete(this.worte.values().next().value);
  }
  /** Ein neuer Abend beginnt. @param {{abend:number, stunden:number, zeichen:string[], modell:{genau:(k:string)=>number, zeitTaste:(k:string)=>number}}} o abend: der neue */
  neuerAbend({ abend, stunden, zeichen, modell }) {
    this.steht = null;
    if (!zeichen.length || !Number.isFinite(stunden) || stunden <= 0 || (this.zuletzt <= abend && abend - this.zuletzt < 2)) return;
    const mittel = (f) => zeichen.reduce((s, k) => s + f(k), 0) / zeichen.length; this.steht = { abend, stunden: r(stunden, 1), zeichen, genauVorher: r(mittel((k) => modell.genau(k))), msVorher: Math.round(mittel((k) => modell.zeitTaste(k))) };
  }
  /** Wie oft kommen die Tasten in Woertern vor, in denen sie noch nicht geuebt sind? */
  neuIn(text) { return worteIn(text).filter((w) => !this.worte.has(w)).reduce((s, w) => s + [...w].filter((c) => this.steht?.zeichen.includes(c)).length, 0); }
  /** Die Zeile ist geschrieben. Gezaehlt wird nur in den neuen Woertern. @param {{i:number, soll:string, ok:boolean, ms:number|null}[]} protokoll */
  fertig(text, protokoll) {
    const s = this.steht; this.steht = null; if (!s) return null;
    const neu = new Set(); for (const m of text.toLowerCase().matchAll(/[\p{L}\d]+/gu)) if (!this.worte.has(m[0])) for (let i = 0; i < m[0].length; i++) neu.add(m.index + i);
    const l = protokoll.filter((p) => neu.has(p.i) && s.zeichen.includes(p.soll.toLowerCase())), z = l.filter((p) => p.ok && p.ms !== null).map((p) => p.ms).sort((a, b) => a - b); if (!l.length) return null;
    const e = { ...s, zeichen: s.zeichen.join(''), n: l.length, ok: l.filter((p) => p.ok).length, ms: z.length ? Math.round(z[z.length >> 1]) : null };
    this.zuletzt = s.abend; this.naechte.push(e); if (this.naechte.length > NAECHTE) this.naechte.shift(); return e;
  }
  /** Alles zusammen: Anteil der ersten Versuche, die stimmten, gegen den Stand vom letzten Abend. null, solange weniger als 20 Versuche da sind. */
  bilanz() {
    const n = this.naechte.reduce((s, x) => s + x.n, 0); if (n < 20) return null;
    return { naechte: this.naechte.length, n, genau: r(this.naechte.reduce((s, x) => s + x.ok, 0) / n), genauVorher: r(this.naechte.reduce((s, x) => s + x.genauVorher * x.n, 0) / n) };
  }
  alsJSON() {
    const ws = { worte: [...this.worte], naechte: this.naechte.slice() };
    if (this.zuletzt && this.zuletzt !== this.naechte.at(-1)?.abend) ws.zuletzt = this.zuletzt;
    // Auch mit Umlauten unter 8 KB bleiben. Das Aelteste faellt zuerst weg.
    while (utf8.encode(JSON.stringify(ws)).length >= 8000) {
      if (ws.naechte.length > 30 || !ws.worte.length) ws.naechte.splice(0, 5);
      else ws.worte.splice(0, 20);
    }
    return ws;
  }
}
