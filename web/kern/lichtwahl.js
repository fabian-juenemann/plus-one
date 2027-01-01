/**
 * Volles oder sanftes Licht, und die Warnung davor. Beim ersten Start steht das Schild da, bis der Spieler gewählt hat. Danach steht bei jedem Start noch einmal kurz die Warnung.
 * Nur wer im selben Fenster von einem Raum in den nächsten wechselt und die Warnung dort schon ganz gesehen hat, bekommt sie nicht noch einmal.
 * Im Zweifel ist das Licht sanft: solange niemand gewählt hat, solange ein Schild steht, und wenn der Spielstand etwas Unlesbares sagt.
 *   Pfeil rechts (schalte)   schaltet um. Auf sanft sofort, auf voll erst nach einer Ankündigung.
 *   F9 (sofortSanft)         macht immer nur sanft, nie voll. Wer erschrickt, darf nicht aus Versehen das Strobo anschalten.
 * Sanftes Licht ist kein Schutz für Menschen mit Epilepsie. Das darf nirgends anders klingen.
 */

/** Fehlt die Textdatei, muss die Warnung trotzdem da sein. Darum steht hier ausnahmsweise Text im Code. Die Texte selbst: texte/worte/lichtwahl.txt */
export const NOTFALL = {
  schild: 'Achtung, Stroboskop. Wer Epilepsie hat oder auf Blitze empfindlich reagiert, soll dieses Spiel nicht spielen.', mehr: '', notfall: '', hinweis: 'Sanftes Licht ist kein Schutz bei Epilepsie.', frage: 'Welches Licht?', voll: 'voll', sanft: 'sanft',
  kurz: 'Achtung, Stroboskop: Wer Epilepsie hat oder auf Blitze empfindlich reagiert, soll nicht spielen.', 'jetzt voll': 'Volles Licht. Gleich kommen Blitze.', 'jetzt sanft': 'Sanftes Licht.', taste: 'Pfeil rechts schaltet das Licht um.', 'taste sanft': 'F9 macht das Licht sofort sanft.'
}
/** @param {string} inhalt Zeilen „name: text“ @returns {Record<string,string>} was fehlt oder leer ist, kommt aus NOTFALL */
export function liesLichtwahl(inhalt = '') {
  const t = { ...NOTFALL }
  for (const roh of inhalt.replace(/^\uFEFF/, '').split(/\r?\n/)) { const m = /^([^#:]+):\s*(\S.*)$/.exec(roh.trim()), name = m?.[1].trim().toLowerCase(); if (m && Object.hasOwn(NOTFALL, name)) t[name] = m[2].trim() }
  t.voll = t.voll.toLowerCase(); t.sanft = t.sanft.toLowerCase(); if (t.voll[0] === t.sanft[0]) { t.voll = NOTFALL.voll; t.sanft = NOTFALL.sanft } // am ersten Buchstaben muss man sie unterscheiden
  return t
}
/** Sekunden Musik zwischen Tastendruck und vollem Licht. */ export const ANKUENDIGUNG = 2
/** So lange steht die kurze Warnung bei jedem späteren Start, und so lange bleibt es sanft. */ export const KURZ = 5
/** Wer im Schreck zweimal drückt, soll nicht wieder bei vollem Licht landen: So viele Sekunden nach „sanft“ schaltet Pfeil rechts nicht zurück. */ export const SPERRE = 3

export class Lichtwahl {
  /**
   * @param {{texte:Record<string,string>, einstellungen:{sanft?:boolean}, zustand:()=>{sanft?:boolean}, zeige:(z:{texte:object, worte:{wort:string, getippt:number}[]}|null)=>void, melde:(text:string, ms:number)=>void, speichere:()=>void, jetzt:()=>number, wand?:()=>number, fest?:'voll'|'sanft'|null, gilt?:(sanft:boolean)=>void}} o
   * zustand: licht.zustand. zeige: das große Schild, siehe bild/warnschild.js. melde: das kleine Zeichen oben. jetzt: Sekunden der Tonuhr, in der Pause steht sie. wand: Sekunden der Wanduhr. fest: für Prüfläufe, ohne Schild und ohne Speichern. gilt: bei jedem Wechsel und einmal am Anfang, damit Zeilen über das Strobo bei sanftem Licht wegbleiben
   */
  constructor(o) { Object.assign(this, { wand: o.jetzt, fest: null, gilt: () => {} }, o); /** was zuletzt galt @type {boolean|null} */ this.galt = null; this.offen = false; this.schildBis = -Infinity; /** ab dann gilt volles Licht @type {number|null} */ this.vollAb = null; this.sanftSeit = -Infinity; this.wort = null; this.pos = 0; this.stelle() }
  get gewaehlt() { return typeof this.einstellungen.sanft === 'boolean' }
  get sanft() { return this.ruhe || (this.fest ? this.fest !== 'voll' : this.einstellungen.sanft !== false || this.offen || this.jetzt() < this.schildBis) }
  stelle() { const s = this.sanft; this.zustand().sanft = s; if (s !== this.galt) { this.galt = s; this.gilt(s) } }

  /** Hat er in diesem Fenster gewählt und die Warnung bis zu Ende gesehen? Das gibt spiel.js beim Raumwechsel an die nächste Seite weiter. */
  get gewarnt() { return !this.fest && this.gewaehlt && !this.offen && this.jetzt() >= this.schildBis }
  /** Vor dem ersten Tippen. weiter kommt nach der Wahl, bei allen späteren Starts sofort. @param {()=>void} weiter @param {boolean} [schonGewarnt] nur nach einem Raumwechsel im selben Fenster. Ohne eigene Wahl zählt es nicht */
  beginne(weiter, schonGewarnt = false) {
    if (this.fest || this.gewaehlt && schonGewarnt === true) { weiter(); return }
    if (this.gewaehlt) { this.schildBis = this.jetzt() + KURZ; this.stelle(); weiter(); this.melde(this.texte.kurz, KURZ * 1000); return }
    this.weiter = weiter; this.offen = true; this.wort = null; this.pos = 0; this.stelle(); this.#male()
  }
  #male() { const { voll, sanft } = this.texte; this.zeige({ texte: this.texte, worte: [sanft, voll].map(wort => ({ wort, getippt: wort === this.wort ? this.pos : 0 })) }) }
  /** Ein falscher Buchstabe tut nichts, was schon steht, bleibt stehen. Der Anfang des anderen Worts wechselt hinüber. */
  tippe(z) {
    if (!this.offen) return; z = z.toLowerCase(); const { voll, sanft } = this.texte
    if (this.wort && z === this.wort[this.pos]) this.pos++; else { const w = [sanft, voll].find(x => x[0] === z); if (!w || w === this.wort) return; this.wort = w; this.pos = 1 }
    if (this.pos < this.wort.length) { this.#male(); return }
    this.offen = false; this.zeige(null); this.#setze(this.wort === sanft); this.weiter()
  }
  /** In der Pause gehört der Bildschirm der Pausentafel. Eine laufende Ankündigung steht still, sonst ginge das volle Licht hinter der Pausentafel an. */
  vorPause() { if (this.offen) this.zeige(null); else if (this.vollAb !== null) this.vollAb = Infinity }
  /** Danach steht das Schild wieder da, und eine laufende Ankündigung beginnt von vorn: Während der Pause hat sie niemand gesehen. */
  nachPause() { if (this.offen) this.#male(); else if (this.vollAb !== null) this.#kuendigeAn() }

  #setze(sanft) { this.vollAb = null; if (sanft) this.sanftSeit = this.wand(); this.einstellungen.sanft = sanft; this.speichere(); this.stelle() }
  /** Steht noch die kurze Warnung da, wartet die Ankündigung: Beide benutzen dasselbe Schild, und die Warnung muss ihre ganze Zeit zu lesen sein. */
  #kuendigeAn() { if (this.verdeckt?.() || this.jetzt() < this.schildBis) { this.vollAb = Infinity; return } this.vollAb = this.jetzt() + ANKUENDIGUNG; this.melde(this.texte['jetzt voll'], 3500) }
  /** F9. Vor der ersten Wahl ist es ohnehin sanft, dann wird erst gewählt. Steht die kurze Warnung da, bleibt sie ihre ganze Zeit stehen. */
  sofortSanft() { if (this.offen || this.fest || !this.gewaehlt) return; this.#setze(true); if (this.jetzt() >= this.schildBis) this.melde(this.texte['jetzt sanft'], 2500) }
  /** Pfeil rechts. Vor der ersten Wahl nie: Wer beim Laden darauf kommt, hat die Frage noch gar nicht gesehen. */
  schalte() {
    if (this.offen || this.fest || !this.gewaehlt) return
    if (this.vollAb !== null || this.einstellungen.sanft === false) this.sofortSanft(); else if (this.wand() - this.sanftSeit >= SPERRE) this.#kuendigeAn()
  }
  /** Vor jedem Bild, bevor das Licht rechnet. */
  tick() {
    // Hinter einer Seite zählt keine Sekunde der Warnung, auch nicht am Tor.
    if (this.schildBis !== -Infinity || this.vollAb !== null) {
      if (this.verdeckt?.()) {
        if (this.schildBis !== -Infinity) this.schildBis = Infinity
        if (this.vollAb !== null) this.vollAb = Infinity
      } else {
        if (this.schildBis === Infinity) { this.schildBis = this.jetzt() + KURZ; this.melde(this.texte.kurz, KURZ * 1000) }
        const zuEnde = this.schildBis !== -Infinity && this.jetzt() >= this.schildBis
        if (zuEnde) this.schildBis = -Infinity
        if (this.vollAb === Infinity && (this.verdeckt || zuEnde)) this.#kuendigeAn()
        if (this.vollAb !== null && this.jetzt() >= this.vollAb) this.#setze(false)
      }
    }
    this.stelle()
  }
}
