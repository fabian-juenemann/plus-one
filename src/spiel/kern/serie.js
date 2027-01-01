/**
 * Die Serie: so viele richtige Anschläge am Stück ohne einen einzigen Fehler. Sie antwortet zwischen den Stufen der Kombo und nach x4 weiter.
 *   'serie' { n, marke, art: 'marke' | 'bestwert' | 'ende', schlag, t, warm }
 *     marke     die wievielte dieser Serie, 1, 2, 3 ... Jede ist deutlich größer als die davor. Bei 'ende' die letzte, die sie hatte
 *     art       'bestwert': die längste Serie des Abends, höchstens einmal je Serie. Beim Auftakt auf einer Marke, danach genau auf dem Anschlag, der die alte übertrifft
 *               'ende': eine Serie mit Marke ist vorbei. Kommt nie sofort beim Fehler, erst wenn auch die Stufe verloren ist. Sie klingt aus, sie wird nicht bestraft
 *     schlag    die Eins, auf der der Raum antwortet, mindestens ANLAUF Schläge voraus. Das Zeichen am Pult und auf der Tafel kommt sofort mit dem Ereignis
 *     warm      0 bis 1, siehe unten
 *   stand (in 'kombo-stand' als serie) { n, marke, anteil: 0 bis 1 bis zur nächsten Marke, warm: 0 bis 1, so weit ist es bis zur längsten Serie des Abends, nah: 0 bis 1 auf dem letzten Fünftel davor, sonst 0 }
 * Eine Marke auf dem Anschlag einer neuen Stufe oder kurz danach bleibt still: Zwei Zeichen übereinander sagen weniger als eines.
 * Kam lange keine Antwort, liegt die erste Marke der nächsten Serie tiefer. So bleibt niemand minutenlang ohne ein Zeichen, auch in einer schwachen Phase nicht.
 */
import { klemme, weiter } from './kombomass.js'
/** Sekunden Schreibzeit ohne Antwort, ab denen die erste Marke sinkt, und so lange schweigt sie nach einer Stufe */
export const STILLE = 45, RUHE = 3.5
const WENIGSTENS = 6 // Anschläge: so viele wie die kleinste Schwelle von x2 (MINDESTENS), weniger wäre geschenkt
const EINLEBEN = 150 // Sekunden bis zum ersten Vergleich mit einer früheren Serie, sonst wäre jede zweite Serie ein Bestwert

export class Serie {
  /** @param {{sende:(e:object)=>void, eins?:()=>number|null, roh?:object|null}} o eins: der Schlag für die Antwort des Raums. beste: die längste Serie des Abends bisher */
  constructor({ sende, eins = () => null, beste = 0, roh = null }) { Object.assign(this, { sende, eins }); this.n = roh?.n ?? 0; this.beste = Math.max(beste, roh?.beste ?? 0); this.marke = roh?.marke ?? 0; this.basis = roh?.basis ?? 12; this.tempo = roh?.tempo ?? 110; this.zuletzt = roh?.zuletzt ?? null; this.rekord = !!roh?.rekord; this.wartet = roh?.wartet ?? null; this.gezeigt = roh?.gezeigt ?? !!this.marke; this.stand = { n: 0, marke: 0, anteil: 0, warm: 0, nah: 0 }; this.#beginne(this.zuletzt); if (roh?.naechste > this.n) { this.von = roh.von; this.naechste = roh.naechste } this.#rechne() }
  #beginne(sek) { const still = sek - this.zuletzt; this.von = 0; this.naechste = Math.max(WENIGSTENS, Math.round(this.basis * klemme(1.6 - .6 * still / STILLE, .3, 1))) }
  #rueck(von = this.naechste) { this.von = von; this.naechste = weiter(this.naechste, this.tempo) }
  #rechne() { const s = this.stand; s.n = this.n; s.marke = this.marke; s.anteil = klemme((this.n - this.von) / Math.max(1, this.naechste - this.von), 0, 1); const ziel = Math.max(this.beste, this.basis * 1.6); s.warm = klemme(this.n / ziel, 0, 1); s.nah = this.rekord || this.beste < this.basis ? 0 : klemme((this.n / this.beste - .8) / .2, 0, 1) }
  #sag(art, t) { if (this.sende({ n: this.n, marke: this.marke, art, schlag: this.eins(), t, warm: this.stand.warm }) !== false) this.gezeigt = true }
  /** Ein richtiger Anschlag. sek: Schreibzeit des Abends in Sekunden. stufe: Eben kam eine neue Stufe, sie hat Vorrang */
  richtig(t, sek, stufe = false) {
    this.n++
    // Die kurze Ruhe vergeht auch in einer Pause. Ohne Uhr bleibt die Schreibzeit.
    const frei = this.zuletzt === null || sek - this.zuletzt >= RUHE || (Number.isFinite(t) && Number.isFinite(this.letztesT) && t - this.letztesT >= RUHE * 1000)
    // Beim Auftakt wird die erste hörbare Marke nach einer eigenen Minute groß. Bei schnellen Händen genügen hundert Anschläge.
    // Haben die Stufen alle Marken verdeckt, ziehen wir bei 200 die nächste vor. Die übernächste bleibt, wo sie war.
    const auftakt = !this.beste && !this.rekord && frei && !stufe && this.n >= Math.min(100, this.tempo)
    const marke = this.n >= this.naechste || (auftakt && this.n === 200)
    if (marke) { this.marke++; this.#rueck(this.n) }
    const best = (auftakt && marke) || (!this.rekord && this.n === this.beste + 1 && this.beste >= this.basis && sek >= EINLEBEN)
    if (best) { this.rekord = true; this.marke = Math.max(1, this.marke) }
    this.#rechne(); if (best || stufe || (marke && frei)) { this.zuletzt = sek; this.letztesT = t; if (best || !stufe) this.#sag(best ? 'bestwert' : 'marke', t) }
  }
  /** Ein Fehler. offen: Die Stufe kann noch zurückkommen, dann ist das Ende noch nicht sicher */
  fehler(t, sek, offen) {
    const war = this.gezeigt ? { n: this.n, marke: this.marke, warm: this.stand.warm } : null, e = this.wartet ?? (offen ? null : war)
    this.wartet = offen ? war : null; this.gezeigt = false
    if (e) this.sende({ ...e, art: 'ende', schlag: this.eins(), t })
    this.beste = Math.max(this.beste, this.n); this.n = 0; this.marke = 0; this.rekord = false; this.#beginne(sek); this.#rechne()
  }
  /** Die Stufe ist zurück: Der Fehler war keiner, den man merkt. */
  gerettet() { this.wartet = null }
  /** Das Maß dieses Spielers von jetzt an, gilt ab der nächsten Serie. */
  miss(basis, tempo, sek = 0, strecke = 0) {
    this.basis = basis; this.tempo = tempo; if (!this.n) this.#beginne(sek)
    // Alte Nächte kennen nur die Länge. Vergangene Marken überspringen, ohne sie noch einmal zu melden.
    if (!this.n && strecke > 0 && strecke <= 1e6) { this.n = strecke; while (this.naechste <= strecke) { this.marke++; this.#rueck() } }
    this.#rechne()
  }
  alsJSON() { return { n: this.n, beste: this.beste, marke: this.marke, basis: this.basis, tempo: this.tempo, zuletzt: this.zuletzt, wartet: this.wartet, gezeigt: this.gezeigt, rekord: this.rekord, von: this.von, naechste: this.naechste } }
}
