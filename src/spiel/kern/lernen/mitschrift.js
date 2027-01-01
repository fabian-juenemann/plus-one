// Schreibt eine Zeile mit: aus den Ereignissen 'taste' von kern/schreiben.js werden erste Versuche und Zeiten.
// Der Zeiger gehoert Schreiben, hier wird nur gemessen und an das Lernmodell weitergegeben.

import { tasteFuer } from './tastatur.js';

/** @typedef {{i:number, soll:string, ok:boolean, ms:number|null}} Eintrag  ms: Zeit seit dem vorigen Buchstaben, null wenn nicht verwertbar */

export class Mitschrift {
  /**
   * @param {{text:string, probe?:boolean}} zeile
   * @param {{anschlag:Function, fortschritt:Function}|null} modell null: nur messen, nichts lernen
   */
  constructor(zeile, modell = null) {
    this.zeile = zeile; this.modell = modell;
    /** @type {Eintrag[]} */ this.protokoll = [];
    this.anker = this.druck = null;
    this.frei = 0; this.abschnitt = 0; this.doppelt = false;
    this.letzteT = null; this.gestoert = true; this.geschenkt = new Set(); this.offen = null;
  }

  beideUnten() { this.abschnitt++; this.doppelt = true; }
  beideOben() { this.frei++; this.doppelt = false; }
  #uhr() {
    const { anker, druck, letzteT, gestoert, pausiert, abschnitt, doppelt, frei } = this
    return { anker, druck, letzteT, gestoert, pausiert, abschnitt, doppelt, frei }
  }
  pause() {
    if (this.offen) this.offen.vorPause ??= this.#uhr()
    this.anker = this.druck = null; this.abschnitt++; this.doppelt = false; this.letzteT = null; this.gestoert = true; this.pausiert = true
  }
  #nachmessen(offen, e) {
    // Der nächste Anschlag entscheidet über die alte Taste. Ihre Zeit gehört
    // zur Zeile vor Esc. Vom neuen Abschnitt zählt kein Abstand über die Pause.
    if (!offen.vorPause) return this.#messe(e, offen.umschalt)
    const jetzt = this.#uhr()
    Object.assign(this, offen.vorPause)
    try { this.#messe(e, offen.umschalt) }
    finally { Object.assign(this, jetzt); this.versuch = null }
  }

  /**
   * @param {{zeichen:string, soll:string, richtig:boolean, erster:boolean, still?:boolean, pos:number, t:number, geschenkt?:boolean}} e
   * @param {'ShiftLeft'|'ShiftRight'|null} [umschalt]
   */
  anschlag(e, umschalt = null) {
    // Ob das b in „nbel“ ein Fehler war, weiss erst die naechste Taste. Schreiben meldet dann erst das fehlende e, danach das b still nach.
    const o = this.offen; this.offen = null; this.versuch = null;
    if (o && e.richtig && e.still && !e.erster && !e.geschenkt) {
      // Auf der Messseite fehlt ein Treffer. Zum Üben gab es hier keinen Griff.
      if (!this.modell) this.protokoll.push({ i: e.pos, soll: e.soll, ok: false, ms: null });
      this.geschenkt.add(e.pos); this.nachtrag = o; return;
    }
    if (o) this.#nachmessen(o, o.e);
    if (!e.richtig && !this.zeile.probe && e.pos + 2 < this.zeile.text.length && e.zeichen === this.zeile.text[e.pos + 1]) { this.offen = { e, umschalt }; return; }
    if (this.nachtrag) { const n = this.nachtrag; this.nachtrag = null; this.#nachmessen(n, { ...e, still: false, t: n.e.t }); return; }
    this.#messe(e, umschalt);
  }
  #messe(e, umschalt) {
    const { pos: i, soll, richtig, t } = e;
    if (e.geschenkt) { this.anker = this.druck = null; this.geschenkt.add(i); this.gestoert = true; return; }
    // still und falsch: Nachhall eines Ausrutschers. Ein Verrutschen der Hand zaehlt nur einmal.
    if (e.erster && !(e.still && !richtig)) {
      const vor = i > 0 && !this.geschenkt.has(i - 1) ? this.zeile.text[i - 1] : null;
      const ms = !richtig || e.still || this.gestoert || this.letzteT === null || t <= this.letzteT ? null : t - this.letzteT;
      const nurUmschalt = !richtig && e.zeichen && soll !== e.zeichen && tasteFuer(soll)?.klein === e.zeichen;
      this.protokoll.push({ i, soll, ok: richtig, ms, ...(nurUmschalt ? { nurUmschalt: true } : {}) });
      if (richtig && !e.still && /^\p{Lu}$/u.test(soll) && (umschalt === 'ShiftLeft' || umschalt === 'ShiftRight')) {
        Object.assign(this.protokoll.at(-1), { umschalt, frei: this.frei, abschnitt: this.abschnitt, ungewiss: this.doppelt });
      }
      // Bei der Plattenwahl schreibt das Spiel die Marke auch ohne Umschalt gross.
      const wahl = this.zeile.platte && i === (this.zeile.marke ?? 0);
      const unterbrochen = !!this.pausiert || (i > 0 && vor === null) || (this.letzteT !== null && t - this.letzteT > 6000);
      this.modell?.anschlag({ soll: wahl && !umschalt ? soll.toLowerCase() : soll, ist: e.zeichen, vor, ms, richtig, umschalt, unterbrochen });
      if (!unterbrochen && (!richtig || ms !== null)) this.versuch = this.protokoll.at(-1);
      this.pausiert = false;
    }
    if (!Number.isFinite(t) || (this.druck !== null && (t <= this.druck || t - this.druck > 6000))) this.anker = null;
    this.druck = Number.isFinite(t) ? t : null;
    if (richtig) {
      const p = this.protokoll.at(-1);
      if (p?.i === i && this.anker !== null && t > this.anker) p.aktivMs = t - this.anker;
      this.anker = this.druck;
    }
    if (!richtig) { this.gestoert = true; return; }
    if (this.letzteT !== null && !e.still && t > this.letzteT && t - this.letzteT <= 6000) this.modell?.fortschritt(t - this.letzteT);
    this.gestoert = !e.erster; this.letzteT = t; // nach einem Fehler misst man das Erschrecken, nicht die Taste
  }

  /** Genauigkeit und Tempo der Zeile. Denkpausen ueber zwei Sekunden zaehlen als zwei Sekunden. */
  ergebnis() {
    // Wiedersehen liest die Mitschrift. Unvollstaendige Woerter frei lassen, damit alle Stellen stimmen und die Tafel ihren Text behaelt.
    if (this.geschenkt.size) this.zeile = { ...this.zeile, text: this.zeile.text.replace(/[\p{L}\d]+/gu, (w, i) => [...w].some((_, j) => this.geschenkt.has(i + j)) ? ' '.repeat(w.length) : w) };
    const n = this.protokoll.length, ok = this.protokoll.filter((p) => p.ok).length;
    const zeiten = this.protokoll.map((p) => p.ms).filter((x) => x !== null).map((x) => Math.min(x, 2000));
    const mittel = zeiten.length ? zeiten.reduce((a, b) => a + b, 0) / zeiten.length : null;
    return { n, genau: n ? ok / n : 1, tempo: mittel ? 60000 / mittel : null };
  }
}

/** Haelt Beobachtungen zurueck, bis die Zeile zu Ende ist. Auf dem Lernweg entscheidet sich erst dann, ob das zehn Finger waren. */
export class Merkzettel {
  constructor(gelegenheiten) { this.liste = []; this.gelegenheiten = gelegenheiten; }
  anschlag(a) {
    // Die Hilfe gehört zur nächsten Taste. Die Tempofrage wartet bis zum Zeilenende.
    if (this.gelegenheiten) { this.gelegenheiten.nimm(a); a.erfasst = true; }
    this.liste.push(['anschlag', a]);
  }
  fortschritt(ms) { this.liste.push(['fortschritt', ms]); }
  uebertrage(modell, nurTreffer = false) {
    for (const [was, x] of this.liste) {
      if (!nurTreffer) modell[was](x);
      else if (was === 'anschlag') modell.anschlag({ ...x, ms: null });
    }
  }
  gib(modell, nurTreffer) { this.uebertrage(modell, nurTreffer); this.liste.length = 0; }
}
