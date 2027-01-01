import { RAEUME, ABENDE } from '../raumliste.js'
/**
 * Raumwechsel aus der Pause: Esc, dann die Zahl des Raums. Die Zahl gilt sofort, ohne Rückfrage.
 * Welche Räume es gibt, steht in raumliste.js. Die Seite bau4/raumwahl/index.html zeigt dieselbe Liste, das prüft raumwechsel.test.js.
 */
/** So viele Räume stehen auf einer Seite, mehr Zahlen gibt es nicht. Mit der Null geht es zur nächsten Seite */ export const JE_SEITE = 9
/**
 * @param {(raum:string)=>boolean} [hat] steckt der Raum in diesem Bau? Die Räume der ganzen Nacht stecken in jedem
 * @returns {{raum:string, name:string, zeile:string, adresse:string, nur:string|null}[]} die erste gehört zur Taste 1. adresse: hier anfangen, danach geht die Nacht weiter. nur: allein dieser Raum
 */
export function raumliste(hat = () => true, sprache = 'de') {
  const nacht = RAEUME.filter(r => r.nacht), einzeln = RAEUME.filter(r => !r.nacht && hat(r.raum)), allein = r => `/?plan=${r.raum}:${r.minuten}`
  return [...nacht.map((r, i) => ({ raum: r.raum, name: sprache === 'en' ? (r.nameEn ?? r.name) : r.name, zeile: r.zeile, adresse: '/?plan=' + nacht.slice(i).map((x, j) => `${x.raum}:${j ? x.nacht : x.nacht.split(':')[0]}`).join(','), nur: allein(r) })), ...einzeln.map(r => ({ raum: r.raum, name: sprache === 'en' ? (r.nameEn ?? r.name) : r.name, zeile: r.zeile, adresse: allein(r), nur: null }))]
}
/** @param {(raum:string)=>boolean} [hat] fehlt ein Raum im Bau, fehlt der ganze Abend @returns {{name:string, wort:string, zeile:string, minuten:number, raum:string, adresse:string}[]} */
export const abende = (hat = () => true) => ABENDE.filter(a => a.weg.every(([raum]) => hat(raum) || RAEUME.some(r => r.raum === raum && r.nacht))).map(({ weg, ...a }) => ({ ...a, raum: weg[0][0], minuten: Math.round(weg.reduce((s, [, m, r]) => s + m + (r ?? 0) / 60, 0)), adresse: '/?plan=' + weg.map(x => x.join(':')).join(',') }))
export const raumname = (raum, sprache = 'de') => { const r = RAEUME.find(r => r.raum === raum); return (sprache === 'en' && r?.nameEn) || r?.name || '' }

export class Raumwechsel {
  /**
   * Muss vor der Eingabe angelegt werden, sonst käme die Zahl dort als getippter Buchstabe an.
   * @param {{ziel:EventTarget, liste:{raum:string, adresse:string}[], offen:()=>boolean, laeuft:()=>string|null, weiter:()=>void, zeige:(r:object|null)=>void, blaettere?:(seite:number)=>void, vorher:(r:object)=>Promise<any>, geh:(adresse:string)=>void, daneben:(e:Error)=>void, sanft?:()=>void}} o
   * offen: Stehen die Räume gerade da? laeuft: In diesem Raum geht es mit weiter() einfach weiter. vorher: speichern und Ton ausblenden. Scheitert das, bleibt alles, wie es war, und daneben sagt es. blaettere: zeigt die Räume 10 bis 18 und so fort. sanft: F9 während des Wechsels, muss im neuen Raum schon gelten
   */
  constructor(o) { Object.assign(this, o); this.seite = 0; /** dahin geht es gerade @type {object|null} */ this.geht = null; o.ziel.addEventListener('keydown', e => this.#taste(e), { capture: true }) }
  #taste(e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return; if (this.geht && e.code === 'F9') { e.preventDefault(); e.stopImmediatePropagation(); this.sanft?.(); return } // sanftes Licht geht immer, auch auf dem Weg
    const m = /^(?:Digit|Numpad)([0-9])$/.exec(e.code), viele = this.blaettere && this.liste.length > JE_SEITE
    if (!this.offen() && !this.geht) this.seite = 0 // zu heißt: beim nächsten Mal wieder vorn
    if (viele && m?.[1] === '0' && !this.geht && this.offen()) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.blaettere(this.seite = (this.seite + 1) % Math.ceil(this.liste.length / JE_SEITE)); return }
    const r = m && m[1] !== '0' && this.liste[this.seite * JE_SEITE + +m[1] - 1] // die Taste zählt, nicht das Zeichen: So gilt auch der Ziffernblock ohne Num
    if (!this.geht && !(r && this.offen())) return
    e.preventDefault(); e.stopImmediatePropagation(); if (!this.geht && !e.repeat) this.hin(r)
  }
  async hin(r) {
    if (!r.zurueck && r.raum === this.laeuft()) return this.weiter()
    this.geht = r; this.zeige(r); try { await this.vorher(r); this.geh(this.besuche?.(r) ?? r.adresse) } catch (e) { this.geht = null; this.zeige(null); this.daneben(e) }
  }
}
