import { SPRACHE } from '../sprachen/aktiv.js'
import { befehl, angefangenerBefehl } from '../sprachen/befehle.js'

/** Pause: die Zeit steht, auf der Tafel stehen ein paar Wörter. Man tippt, was man will, es gibt keine Knöpfe. */
export class Pause {
  /** @param {{worte:Record<string,()=>(void|string)>, zeige:(z:{text:string,pos:number,hinweis:string,worte:string[],frage:string})=>void, sprache?:string}} o Gibt ein Wort Text zurück, bleibt die Pause offen und zeigt ihn. */
  constructor({ worte, zeige, sprache = SPRACHE.id }) { this.sprache = sprache; this.worte = worte; this.zeige = zeige; this.offen = false; this.getippt = ''; /** Seltene Wörter: Sie gelten immer, stehen aber erst nach dem Wort „mehr“ da, dann statt der anderen. Zu viele nebeneinander liest niemand. @type {string[]} */ this.selten = []; this.mehr = false }
  auf(meldung) { this.hilfe?.pause(true); this.offen = true; this.mehr = false; this.getippt = ''; this.frage = meldung ?? ''; this.#male(meldung) }
  zu() { this.hilfe?.pause(false); this.offen = false }
  /** Unterseiten der Pause haben Vorrang vor dem Weg an die Tür. */
  zurueck() {
    const h = this.hilfe
    if (h?.offen) {
      if (h.runde) {
        h.runde = h.schreiben = h.tasten = h.seite.anfang = null
        h.geaendert = true
        h.bild()
      } else if (h.seite.finger) h.tippe('f')
      else { h.pause(false); h.uebersicht.zeige(true); this.auf() }
    } else if (this.mehr) this.auf()
    else return false
    return true
  }
  tippe(z, code) {
    if (!this.offen) return
    if (this.hilfe?.offen) return this.hilfe.tippe(z, code)
    // Nur die Spielpause hat eine Hilfe. Das h in „ohren“ gehört dem Wort.
    const worte = Object.keys(this.worte), passt = anfang => worte.some(w => angefangenerBefehl(w, anfang, this.sprache))
    if (this.hilfe && z.toLowerCase() === 'h' && !passt(this.getippt + 'h')) {
      this.getippt = ''; return this.hilfe.auf()
    }
    const neu = (this.getippt + z.toLowerCase()).trimStart()
    // Ein falscher Buchstabe fängt einfach von vorn an, wenn er selbst ein Anfang ist
    this.getippt = passt(neu) ? neu : passt(z.toLowerCase()) ? z.toLowerCase() : ''
    const w = worte.find(w => w === this.getippt || befehl(w, this.sprache) === this.getippt)
    if (w) { this.getippt = ''; const t = this.worte[w](); if (this.offen) this.#male(t) } else this.#male()
  }
  #male(meldung) {
    if (meldung) this.frage = meldung
    const g = this.getippt, alle = []
    for (const x of Object.keys(this.worte)) {
      const wort = g && angefangenerBefehl(x, g, this.sprache)
      if (wort || this.selten.includes(x) === this.mehr || x === 'weiter') alle.push(wort || befehl(x, this.sprache))
    }
    const w = g ? alle.find(x => x.startsWith(g)) : alle[0]
    if (this.hilfe && !this.mehr) alle.splice(1, 0, befehl('hilfe', this.sprache))
    this.zeige({ text: w, pos: this.getippt.length, hinweis: meldung ?? alle.filter(x => x !== w).join('   '), worte: alle, frage: this.frage })
  }
}
