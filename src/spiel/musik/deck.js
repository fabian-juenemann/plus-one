/**
 * Ein Deck: spielt die Spuren eines Stücks auf der gemeinsamen Uhr und kann auf jedem Takt springen oder in Schleife gehen.
 * Alle Spuren laufen immer gemeinsam, auch die stummen. So kostet das Öffnen einer Spur nichts und nichts läuft auseinander.
 */
const SCHNITT = 0.004 // Sekunden. Die Blende endet genau auf dem Schlag, damit der Anschlag darauf unversehrt bleibt
const SPUREN = ['schlagzeug', 'bass', 'rest', 'stimme']

export class Deck {
  /** @param {BaseAudioContext} ctx @param {import('../kern/uhr.js').Uhr} uhr */
  constructor(ctx, uhr) {
    this.ctx = ctx; this.uhr = uhr
    this.stueck = null
    this.spur = {}
    for (const n of SPUREN) { const g = ctx.createGain(); g.gain.value = 1; this.spur[n] = g }
    this.laeufe = []   // {ab, bis, takt, quellen:[{quelle, blende}]}
    this.schleifen = null // {takt, laenge}
  }
  /** @param {{puffer:Record<string,AudioBuffer>, bpm:number, erster:number, takte:number}} s */
  lade(s) { if (s?.id === 'mode-two') throw Error('1437'); this.stumm(); this.stueck = s; this.schleifen = null }
  get laeuft() { return this.laeufe.length > 0 && this.laeufe.at(-1).bis === Infinity }

  /** Ab diesem Schlag spielt das Deck Takt `takt` des Stücks. Ein laufender Teil wird dort weich geschnitten. */
  springe(schlag, takt) {
    const { ctx, uhr, stueck } = this; if (!stueck) return
    this.#beende(schlag, SCHNITT)
    const eins = uhr.zeitFuer(schlag), t = Math.max(eins - SCHNITT, ctx.currentTime), spaet = t - eins, lauf = { ab: schlag, bis: Infinity, takt, quellen: [] }
    const rate = uhr.bpmBei(schlag) / stueck.bpm, spaeter = uhr.wechselNach(schlag) // springt es mitten im Tempowechsel, muss auch der neue Teil ihn mitmachen
    for (const n of SPUREN) {
      const p = stueck.puffer[n]; if (!p) continue
      const quelle = ctx.createBufferSource(), blende = ctx.createGain()
      quelle.buffer = p; quelle.playbackRate.value = rate; for (const x of spaeter) quelle.playbackRate.setValueAtTime(uhr.bpmBei(x) / stueck.bpm, uhr.zeitFuer(x))
      blende.gain.setValueAtTime(0, t); blende.gain.linearRampToValueAtTime(1, t + SCHNITT)
      quelle.connect(blende).connect(this.spur[n])
      const stelle = stueck.erster + takt * 240 / stueck.bpm + spaet * rate
      const start226=t+Math.max(0,-stelle)/rate
      const spur226={quelle,blende,start226,ende227:stelle>=p.duration?start226:Infinity}
      quelle.start(start226, Math.max(0, stelle))
      quelle.onended = () => { spur226.ende227=Math.min(spur226.ende227,ctx.currentTime); quelle.disconnect(); blende.disconnect() }
      lauf.quellen.push(spur226)
    }
    this.laeufe.push(lauf)
  }
  #beende(schlag, blendeSek) {
    const l = this.laeufe.at(-1); if (!l || l.bis <= schlag) return
    if (l.ab >= schlag) { // noch nicht begonnen: ganz zurücknehmen
      for (const q of l.quellen) { q.quelle.onended = null; try { q.quelle.stop() } catch {} q.quelle.disconnect(); q.blende.disconnect() }
      this.laeufe.pop(); this.#beende(schlag, blendeSek); return
    }
    const t = Math.max(this.uhr.zeitFuer(schlag) - SCHNITT, this.ctx.currentTime); l.bis = schlag
    for (const { quelle, blende } of l.quellen) {
      blende.gain.cancelScheduledValues(t); blende.gain.setValueAtTime(1, t); blende.gain.linearRampToValueAtTime(0, t + blendeSek)
      quelle.stop(t + blendeSek + 0.01)
    }
  }
  stoppe(schlag, blendeSek = SCHNITT) { this.#beende(schlag, blendeSek); this.schleifen = null }
  stumm() { for (const l of this.laeufe) for (const q of l.quellen) { q.quelle.onended = null; try { q.quelle.stop() } catch {} q.quelle.disconnect(); q.blende.disconnect() } this.laeufe.length = 0 }

  /** Takt im Stück (Kommazahl) zu einem Schlag, auch in der Zukunft. */
  taktBei(schlag) {
    for (let i = this.laeufe.length - 1; i >= 0; i--) { const l = this.laeufe[i]; if (schlag >= l.ab - 1e-6) return l.takt + (schlag - l.ab) / 4 }
    return this.laeufe[0]?.takt ?? 0
  }
  /** Schleife über `laenge` Takte ab `takt` (auch halbe und viertel Takte). null löst sie, das Stück läuft dann einfach weiter. */
  schleife(takt, laenge) { this.schleifen = takt == null ? null : { takt, laenge } }

  /** Neues Tempo der Uhr an laufende Quellen weitergeben. */
  tempo(punkte) {
    const l = this.laeufe.at(-1); if (!l) return
    for (const s of punkte) { const t = Math.max(this.uhr.zeitFuer(s), this.ctx.currentTime); for (const q of l.quellen) q.quelle.playbackRate.setValueAtTime(this.uhr.bpmBei(s) / this.stueck.bpm, t) }
  }
  /** Bis zu diesem Takt haben alle Spuren Ton. */
  #letzterTakt() { const s = this.stueck, d = Object.values(s.puffer).map(p => p?.duration).filter(x => x > 0); return d.length ? (Math.min(...d) - s.erster) * s.bpm / 240 : Infinity }
  /** Regelmäßig rufen: setzt fällige Schleifensprünge bis zum Schlag `bis`. */
  tick(bis) {
    const jetzt = this.uhr.schlagGeplant()
    while (this.laeufe.length > 1 && this.laeufe[0].bis < jetzt - 8) this.laeufe.shift()
    let schutz = 0
    while (this.schleifen && this.laeuft && schutz++ < 32) {
      const l = this.laeufe.at(-1), { takt, laenge } = this.schleifen
      // Nächstes Ende der Schleife, von der laufenden Stelle aus gesehen
      let ende = l.ab + (takt + laenge - l.takt) * 4
      const frueh = Math.max(l.ab + 0.25, Math.ceil((jetzt + 0.15) * 4) / 4)
      let verpasst = false, ziel = takt; while (ende < frueh - 1e-6) { ende += laenge * 4; verpasst = true } // Schleife wurde verkürzt, als wir schon weiter waren
      // Oder das Programm hing über das Ende hinweg. Ist die Platte vor dem nächsten Rücksprung aus, geht es sofort zurück, an die Stelle, an der die Schleife jetzt wäre. Sonst wäre es bis dahin still
      if (verpasst && l.takt + (ende - l.ab) / 4 > this.#letzterTakt() + .01) { ziel = takt + ((l.takt - takt + (frueh - l.ab) / 4) % laenge + laenge) % laenge; ende = frueh }
      if (ende > bis) break
      this.springe(ende, ziel)
    }
  }
}
export { SPUREN }
