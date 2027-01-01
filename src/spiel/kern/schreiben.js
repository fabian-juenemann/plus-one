/**
 * Der Zustand der gerade getippten Zeile. Rein, ohne DOM.
 * Die richtige Taste geht weiter, die falsche bleibt stehen. Nichts muss gelöscht werden.
 */
// Wie selten ein Buchstabe im Deutschen ist: 0 häufig bis 1 selten
const HAEUFIG = 'enisratdhulcgmobwfkzvpüäßjöyxq'
export const seltenheit = z => { const i = HAEUFIG.indexOf(z.toLowerCase()); return i < 0 ? (z === ' ' ? 0 : .85) : Math.min(1, i / 26 + (z !== z.toLowerCase() ? .3 : 0)) }

export class Schreiben {
  constructor(bus) { this.bus = bus; this.zeile = null; this.pos = 0; this.fehlerHier = 0; this.reihe = []; this.letzterFehler = -1e9; /** Legt sofort die nächste Zeile hin, wenn eine dran ist. z: die Taste, die gerade kam. Setzt die Regie. @type {((z:string) => void)|null} */ this.nachlegen = null; /** Falsche erste Taste: Meint sie die graue Zeile, die eben noch dastand? Dann liegt die jetzt da. Setzt die Regie. @type {((z:string) => boolean)|null} */ this.doch = null }

  /** @param {{text:string, wirkungen?:{name:string, bis:number, wort:string}[]}|null} zeile bis = Index nach dem letzten Buchstaben des Wirkworts */
  setze(zeile) {
    if (zeile && this.kurs) zeile = this.kurs.auflegen(zeile)
    this.zeile = zeile; this.pos = 0; this.fehlerHier = 0; this.reihe.length = 0
    if (!zeile) return
    const t = zeile.text
    this.woerter = []; const re = /\S+/g; let m
    while ((m = re.exec(t))) this.woerter.push({ von: m.index, bis: m.index + m[0].length, text: m[0], sauber: true })
    this.wort = 0; this.fehler = 0; this.erste = 0
    this.bus.sende('zeile-neu', zeile)
  }
  get erwartet() { return this.zeile ? this.zeile.text[this.pos] : undefined }
  get fertig() { return !this.zeile || this.pos >= this.zeile.text.length }
  verwirfAuslassung() { this.reihe.length = 0 }

  /** @param {string} z getipptes Zeichen @param {number} t Zeit in ms */
  tippe(z, t, extra) {
    if (!this.zeile && !this.#nachgelegt(z, t, extra)) return
    // Die geschenkten Zeichen dürfen nur ihre vorgesehenen Plätze füllen.
    // Eine stille Hilfe darf auch über die Auslassung keine eigene Taste ersetzen.
    if(this.zeile?.pult208 && (extra?.repeat || extra?.still ||
       (extra?.geschenkt ? !this.zeile.geschenkt?.includes(this.pos) :
        !extra?.eigen213 || this.zeile.geschenkt?.includes(this.pos))))return
    // Das Anklicken der Bildschirmtastatur lässt die Generalprobe unverändert.
    if (extra?.maustaste && this.zeile?.gemischt) return
    // Bis die Regie die nächste Zeile zeigt, darf beim Üben kein weiterer
    // Anschlag unbemerkt an der folgenden Aufgabe weiterschreiben.
    if (this.zeile?.grundkurs && this.fertig) return
    // Wenn zwei Antworten dastehen, entscheidet der erste Buchstabe.
    if (!this.pos && this.zeile.oder?.text[0] === z) this.setze(this.zeile.oder)
    const text = this.zeile.text, soll = text[this.pos]
    if (this.zeile.klopfen) { this.#klopfe(t, extra); return }
    if ((this.zeile.grundkurs || this.zeile.gemischt === true ||
        (this.zeile?.barnRueckkehr === true && this.zeile.anzeige?.[this.pos] === '␣') ||
        (this.zeile?.probe === true && !this.zeile.klopfen && this.pos === this.zeile.text.length - 1)) && soll === ' ' && z === ' ' && !extra?.maustaste &&
        !extra?.geschenkt && (extra?.code === 'Enter' || extra?.code === 'NumpadEnter')) {
      this.#fehler('↵', t, soll, extra, t - this.letzterFehler < 180)
      return
    }
    if (z === ' ' && this.pos === 0 && !this.zeile.grundkurs) return // Leertaste zwischen zwei Zeilen: natürlich, zählt nicht
    // Ein Buchstabe ausgelassen: sind die zwei danach richtig, geht es dort weiter. Zuerst prüfen, denn in "nebel" steht das e gleich zweimal.
    const r = this.reihe
    // In der Generalprobe muss jede der 60 Stellen einen eigenen Versuch haben.
    if (!this.zeile.grundkurs && !this.zeile.probe && !this.zeile.gemischt && !this.zeile.schlussplatte && r.length && !(this.zeile.pult208 && (extra?.geschenkt ||
        this.zeile.geschenkt?.includes(this.pos+2))) && r[r.length - 1] === text[this.pos + 1] && z === text[this.pos + 2]) {
      r.length = 0
      this.#weiter(soll, t, false, extra, true); this.#weiter(text[this.pos], t, true, extra, true); this.#weiter(z, t, true, extra); return
    }
    if (z === soll) { r.length = 0; this.#weiter(z, t, this.fehlerHier === 0, extra); return }
    if (this.pos === 0 && !this.fehlerHier && !this.zeile.grundkurs && !this.zeile.probe && this.doch?.(z)) { queueMicrotask(() => this.tippe(z, t, extra)); return }
    if (!this.zeile.grundkurs) r.push(z)
    this.#fehler(z, t, soll, extra, t - this.letzterFehler < 180)
  }
  /**
   * Eine Zeile ist fertig, die nächste steht schon grau da, aber die Regie legt sie erst mit ihrem nächsten Takt hin, bis zu 25 ms später. Wer so schnell ist, verlor bis zum 26.12. seinen ersten Buchstaben.
   * Jetzt legt sie sofort nach. @returns {boolean} true: Die neue Zeile liegt da, und der Buchstabe zählt für sie
   */
  #nachgelegt(z, t, extra) {
    if (this.ohneZeile?.(z, t, extra) || this.zeile || !this.nachlegen) return false // etwa der erste Buchstabe einer Platte, siehe plattenwahl.js. Den schreibt sie selbst. true: Der Buchstabe gehört jemand anderem, etwa der Handruhe
    this.nachlegen(z); if (!this.zeile) { this.ohneZeile?.(z, t, extra); return false } // jetzt erst stehen zwei Platten zur Wahl, oder es gibt wirklich nichts zu schreiben
    if (!this.zeile.geschenkt?.includes(0)) return true
    queueMicrotask(() => this.tippe(z, t, extra)); return false // erst schreibt die Nacht den Buchstaben, den sie schenkt (lernen/anschluss.js), dann zählt dieser
  }
  /** Pro Schlag ein Wort. Nur der erste Buchstabe zählt. */
  #klopfe(t, extra) {
    const text = this.zeile.text, i = text.indexOf(' ', this.pos), ende = i < 0 ? text.length : i + 1
    for (let p = this.pos, erster = true; p < ende; p++, erster = false) this.#weiter(text[p], t, true, erster ? extra : { ...extra, geschenkt: true }, !erster)
  }
  #fehler(z, t, soll, extra, still) {
    this.letzterFehler = t; this.fehlerHier++
    if (this.fehlerHier === 1) this.fehler++
    const w = this.woerter[this.wort]; if (w) w.sauber = false
    this.bus.sende('taste', { ...extra, zeichen: z, soll, richtig: false, erster: this.fehlerHier === 1, still, pos: this.pos, t })
  }
  // Geschenkte Zeichen bewegen nur den Text.
  #weiter(z, t, erster, extra, still = !!extra?.geschenkt) {
    const text = this.zeile.text, zeile = this.zeile, w = this.woerter[this.wort]
    this.pos++; this.fehlerHier = 0; if (erster) this.erste++
    // Bei L und K unterscheiden wir Wörter wie „saal“ und „keks“ von
    // reinen Fingerfolgen wie „llll“ oder „jk“. Der Text bleibt hier.
    const vor = zeile.grundkurs && w?.von === 0 ? zeile.wortVor ?? 0 : 0
    const imWort = w ? vor + this.pos - 1 - w.von : 0
    const wortLaenge = w ? vor + w.text.length : 0
    const wortgriff = /^[lk]$/i.test(z) && wortLaenge >= 3 &&
      (vor > 0 && zeile.vokalVor === true || /[aeiouäöü]/i.test(w.text))
    this.bus.sende('taste', { ...extra, zeichen: z, soll: z, richtig: true, erster, still, seltenheit: seltenheit(z),
      pos: this.pos - 1, neu: this.pos, imWort, wortLaenge, wortEnde: !!w && this.pos === w.bis, wortgriff, t })
    if (w && this.pos === w.bis) {
      this.wort++
      const wirkung = (zeile.wirkungen ?? []).filter(x => x.bis > w.von && x.bis <= w.bis).map(x => x.name)
      this.bus.sende('wort', { text: w.text, sauber: w.sauber, wirkung, index: this.wort - 1, rest: this.woerter.length - this.wort, von: w.von, bis: w.bis, t })
    }
    if (this.pos >= text.length) this.bus.sende('zeile', { zeile, text, sauber: this.fehler === 0, genauigkeit: this.erste / text.length, t })
  }
}
