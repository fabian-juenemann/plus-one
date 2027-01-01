// Soundcheck: Die ersten Zeilen des ersten Abends sind "eins zwei" ins Mikrofon. Die Regie laeuft dabei ganz normal weiter.
// Jede Zeile richtet sich nach dem, was bis dahin zu hoeren war, es gibt keinen Wendepunkt und kein Ergebnis zu sehen.
// Alles offen bekommt nur, wer nachweislich mit zehn Fingern schreibt. Tempo allein ist kein Beweis: Der erste echte Spieler (25.12.) schrieb mit zwei Fingern 190 Anschlaege je Minute.
// Alle anderen beginnen den Lernweg bei der Grundreihe.
import { LETZTE, zeichenBis } from './stufen.js';
import { fasse } from './texte.js';
import { SL, SR } from './modell.js';

const ALLES = zeichenBis(LETZTE), KLEIN = new Set([...ALLES].filter((z) => /^[\p{L}\d ]$/u.test(z)));

/** Ab diesem Wert sieht der Griff nach zehn Fingern aus, siehe Modell.griff(). Simuliert, je 200 Spieler nach 240 Anschlaegen: 95 Prozent der Zehnfinger liegen ueber 0,73, 95 Prozent der Zweifinger unter 0,63. */
export const ZEHN = 0.7;

export class Soundcheck {
  /** @param {import('./texte.js').Einheit[]} einheiten */
  constructor(einheiten) {
    const hole = (name) => einheiten.filter((e) => e.art === 'soundcheck' && e.name === name).flatMap((e) => e.zeilen);
    this.leicht = hole('leicht'); this.gross = hole('gross'); this.voll = hole('voll'); this.neu = hole('neu');
    /** @type {{n:number, genau:number, tempo:number|null}[]} */ this.ergebnisse = [];
  }

  /** Was bis jetzt zu hoeren war. */
  lage() {
    let n = 0, ok = 0, m = 0, minuten = 0;
    for (const e of this.ergebnisse) { n += e.n; ok += e.genau * e.n; if (e.tempo) { m += e.n; minuten += e.n / e.tempo; } }
    return { n, genau: n ? ok / n : 1, tempo: minuten ? m / minuten : 0 };
  }
  get langsam() { const l = this.lage(); return l.n > 0 && (l.tempo < 95 || l.genau < 0.72); }
  /** Genug gehoert? Neue Finger brauchen weniger, sie bekommen sofort leichte Zeilen. Wer schnell ist, wird laenger angehoert, bis der Fingersatz sich zeigt. */
  get genug() { const l = this.lage(); return l.n >= (this.langsam ? 45 : l.tempo < 120 ? 80 : this.griff?.sicherheit >= 0.5 || (this.rollt && this.griff?.wert >= ZEHN) ? 100 : 240); }

  /** Naechste Zeile oder null, wenn genug gehoert ist. */
  naechste() {
    if (this.genug) return null;
    // Erst locker und klein geschrieben, dann Grossbuchstaben und Punkt, aber nur haeufige Buchstaben. Q, x, y und Umlaute kommen spaeter einzeln.
    // Die zweite Zeile liegt schon grau da, bevor die erste Antwort zu Ende ist.
    const vorschau = this.ausgegeben === 1 && !this.ergebnisse.length && this.einlass >= 630 && this.einlass < 950;
    const locker = this.langsam || (vorschau && this.neu.length) ? this.neu : !this.ausgegeben ? this.leicht : null;
    const q = (locker ?? (this.gross.length ? this.gross : this.voll)).shift(); if (!q) return null;
    this.ausgegeben = (this.ausgegeben ?? 0) + 1;
    const f = fasse(q, locker ? KLEIN : ALLES);
    return { text: f.text, wirkungen: f.wirkungen, geschenkt: [] };
  }

  melde(e) { this.ergebnisse.push(e); }

  /** @returns {{stufe:number, pegel:number, tempo:number, genau:number, art:'neu'|'suchend'|'geuebt'}} */
  auswertung(modell) {
    const { genau, tempo } = this.lage();
    // Wer eine Taste loslaesst, wenn die naechste schon unten ist, schreibt fast immer mit mehreren Fingern: Schnelle Tipper ueberlappen 40 bis 70 Prozent (Dhakal 2018).
    const griff = this.griff = modell.griff(), rollt = this.rollt = modell.rollanteil >= 0.15, zehn = rollt ? griff.wert >= 0.55 : griff.wert >= ZEHN && (griff.sicherheit >= 0.5 || this.lage().n >= 240);
    const art = tempo < 95 ? 'neu' : tempo >= 120 && genau >= 0.85 && zehn ? 'geuebt' : 'suchend', stufe = art === 'geuebt' ? LETZTE : 0;
    const pegel = Math.min(0.8, Math.max(0.12, 0.25 + (tempo - 100) / 550 + (genau - 0.92) * 1.5));
    return { stufe, pegel, tempo, genau, art, griff: Math.round(griff.wert * 100) / 100, sicher: Math.round(griff.sicherheit * 100) / 100, rollt: Math.round(modell.rollanteil * 100) / 100 };
  }
}
