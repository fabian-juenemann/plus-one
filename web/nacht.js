/**
 * Der Weg durch die Nacht: wann es weitergeht, was dafür vorher geladen wird und auf welchem Schlag ein neuer Raum da ist.
 * Getauscht wird im Dunkeln, während man geht. Gibt es ein Bild vom Gang, steht man die letzten Zeilen vor der Tür des nächsten Raums, und der Tausch geschieht in der Stille vor dem Drop.
 */
/**
 * Ein Abend ist eine Liste und sonst nichts. Je Raum: raum, minuten, zeit (Uhrzeit beim Ankommen und beim Gehen, nach Mitternacht weiter mit 25, 26 und so fort) und rast, wenn man auf dem Weg dorthin draußen sitzt.
 * Ohne zeit gilt das Fenster des Raums in licht/tageszeit.js. Ein anderer Abend ist eine andere Liste, am Ablauf ändert sich dafür nichts.
 */
export const PLAN = [
  { raum: 'kstreet', minuten: 30, zeit: [19, 23.5] }, { raum: 'rombus', minuten: 30, zeit: [23.5, 25] },
  { raum: 'kisskat', minuten: 25, zeit: [25.7, 27], rast: { raum: 'hof', sekunden: 280, zeit: [25.5, 25.7] } }, { raum: 'housegarden', minuten: 25, zeit: [27, 28] }, { raum: 'barn', minuten: 10, zeit: [28, 31] }]
/** Ein Abend aus der Adresse: plan=raum:minuten:rast@von-bis, alles nach dem Raum darf fehlen, etwa plan=elise-yard:20@15.5-22,waterbridge:20. Über Mitternacht geht 22-5 so gut wie 22-29. */
export const liesPlan = t => t.split(',').map(x => { const [ort, uhr] = x.split('@'), [raum, m, r] = ort.split(':'), zeit = uhr?.split('-').map(Number); if (zeit?.[1] < zeit?.[0]) zeit[1] += 24; return { raum, minuten: +(m || 20), ...(zeit?.length === 2 && zeit.every(Number.isFinite) ? { zeit } : {}), ...(r ? { rast: { raum: 'hof', sekunden: +r } } : {}) } })

// Das Zeitfenster gehört nur zum Holen. Gehen, Aufbau, Halt und
// die erste Eins bleiben vollständig in der Hand der Regie.
export const VORLAUF = 420, RESERVE = 60

export class Nacht {
  /**
   * @param {{bus, uhr, regie, plan:{raum:string, minuten:number}[], lade:(raum:string, rast:string|undefined, auftrag:object)=>Promise<any>, zieheUm:(raum:string)=>Promise<any>, raumklang:(name:string, sekunden:number)=>void, gang?:()=>boolean}} o
   * auftrag.bei(rest) wartet auf gespielte Zeit. abbrechen() löst
   * offene Wartepunkte und setzt das Signal halt.signal.
   * lade holt alles Schwere im Hintergrund, zieheUm tauscht das Bild (nur im Dunkeln), raumklang wechselt die Akustik, gang sagt, ob es ein Bild vor der Tür gibt.
   */
  constructor({ bus, uhr, regie, plan, lade, zieheUm, raumklang, gang = () => false }) {
    Object.assign(this, { bus, uhr, regie, plan, lade, zieheUm, raumklang, gang }); this.nr = 0; this.imRaum = 0; this.gesamt = 0; this.geladen = null; this.wartend = []
    bus.hoere('moment', e => {
      if (e.nach === 'gehen') { const wohin = gang() ? 'gang' : e.ziel; this.wartend.push({ schlag: e.schlag, klang: 'gang', dauer: .8 }, { schlag: e.schlag + 12, bild: wohin }) }
      if (e.nach === 'rast') this.wartend.push({ schlag: e.schlag, klang: e.raum, dauer: 3 }, ...(gang() ? [{ schlag: e.schlag + 5, bild: e.raum }] : [])) // die Tür fällt zu, dann steht man draußen
      // Vom Hof zurück: am Hof bleibt kein Pult beleuchtet. Mit zehn Schlägen stand die Schrift gut zwei Sekunden vor schwarzem Bild (25.12., 96 Prozent schwarz), auf der nächsten Eins ist es noch eine knappe
      if (e.nach === 'aufbau' && regie.raum === 'weg' && e.von === 'rast') this.wartend.push({ schlag: e.schlag, klang: 'gang', dauer: 1.2 }, { schlag: e.schlag + 4, bild: gang() ? 'gang' : regie.ziel })
      if (e.nach === 'halt' && regie.raum === 'weg') { if (gang()) this.wartend.push({ schlag: e.schlag + .5, bild: regie.ziel }); this.raumklang(regie.ziel, .25) } // in der Stille, dann steht die Halle schon, wenn der Bass kommt
      if (e.neuerRaum) { this.verlasse(); this.nr++; this.imRaum = 0; bus.sende('raum', { raum: e.raum, schlag: e.schlag }) }
    })
  }
  get hier() { return this.plan[this.nr] }
  get danach() { return this.plan[this.nr + 1] ?? null }
  /** Sekunden, die in diesem Raum noch bleiben. */
  get rest() { return this.hier.minuten * 60 - this.imRaum }
  /** Wie weit die Zeit in diesem Raum ist, 0 bis 1. */
  get anteil() { return this.verlaengert ? 1 : Math.min(1, this.imRaum / (this.hier.minuten * 60)) }
  /** Uhrzeit im Raum, 0 bis 24. undefined, wenn der Abend keine nennt. */
  get stunde() { return this.uhrzeit() }
  /** Uhrzeit, wenn der Raum so weit ist wie anteil. */
  uhrzeit(anteil = this.anteil) { const z = this.hier.zeit; return z ? (z[0] + (z[1] - z[0]) * anteil) % 24 : undefined }
  /**
   * Sagt Licht, Himmel und Texten in jedem Bild, wie weit der Raum ist und wie spät. z ist licht.zustand. anteil: fester Stand statt der Zeit im Raum (?nacht=).
   * uhr: false im festen Abend (PLAN). Dort rechnen die Räume ihre Uhrzeit weiter selbst, sonst ginge in Barn die Sonne früher auf als bisher.
   */
  stelle(z, { anteil, uhr = true } = {}) {
    const tuer = anteil === undefined && this.regie?.raum === 'weg' && this.regie.moment === 'halt' ? this.danach : null // in der Stille steht schon der neue Raum: Er beginnt bei null, nicht mit dem Morgenlicht des alten
    z.nacht = anteil ?? (tuer ? 0 : this.anteil); z.allein = this.plan.length === 1; z.stunde = !uhr ? undefined : tuer ? (tuer.zeit ? tuer.zeit[0] % 24 : undefined) : this.uhrzeit(z.nacht)
  }
  /** Da weitermachen, wo die Nacht unterbrochen wurde (kern/wiederkehr.js). */
  weiter({ nr, imRaum, gesamt, minuten, verlaengert }) { this.verlasse(); this.nr = nr; this.imRaum = imRaum; this.gesamt = gesamt; if (minuten > 0) this.hier.minuten = minuten; this.verlaengert = !!verlaengert }
  /** Im letzten Raum verlängern. */
  bleibe(minuten) { this.hier.minuten = this.imRaum / 60 + minuten; this.verlaengert = true }
  get lang() { return this.plan.reduce((a, p) => a + p.minuten * 60, 0) }

  verlasse() {
    const g = this.geladen
    this.geladen = null
    g?.abbrechen()
  }
  /** Derselbe Ladeauftrag für jede Spielart. Beim Wiedereintritt
   * im Gang läuft noch keine Spieluhr, dann ist alles sofort fällig. */
  _auftrag(n, sofort = false) {
    const g = this.geladen = { raum: n.raum, unterwegs: n.rast?.raum, da: false, wartet: [], halt: new AbortController() }
    g.passt = ziel => !!ziel && ziel.raum === g.raum && ziel.rast?.raum === g.unterwegs
    g.abbrechen = () => {
      g.halt.abort()
      for (const w of g.wartet) w.wecke()
      g.wartet.length = 0
    }
    // Bei einer Kürzung werden fällige Abschnitte im selben Tick
    // freigegeben. Kein zweiter Auftrag, kein schnellerer Upload.
    g.bei = sekunden => sofort || this.rest <= sekunden || g.halt.signal.aborted
      ? Promise.resolve() : new Promise(wecke => g.wartet.push({ sekunden, wecke }))
    return g
  }
  _beginne(n, sofort = false) {
    const g = this._auftrag(n, sofort)
    const gilt = () => this.geladen === g && g.passt(this.danach)
    g.laeuft = Promise.resolve().then(() => gilt() && this.lade(g.raum, g.unterwegs, g)).then(() => {
      if (!gilt()) return
      g.da = true
      g.seit = this.gesamt
      this._bereit()
    }, e => { if (gilt()) this._fehlt(g, e) })
  }
  /** Ein anderer Abend entscheidet hier selbst, wann die Tür aufgeht. */
  _bereit() {}
  _fehlt(g, e) {
    console.warn('Raum fehlt', g.raum, e.message)
    const [fehlt] = this.plan.splice(this.nr + 1, 1)
    if (fehlt.rast && this.danach) this.danach.rast ??= fehlt.rast
    this.verlasse()
  }
  /** Gibt fällige Abschnitte des Vorladens frei. */
  _wecke() {
    const g = this.geladen, rest = this.rest
    if (g) for (let i = 0; i < g.wartet.length;) {
      if (rest <= g.wartet[i].sekunden) g.wartet.splice(i, 1)[0].wecke()
      else i++
    }
  }
  /** Ein Raum, der nicht lädt, fällt aus. Die Rast auf dem Weg dorthin bekommt der nächste. dt: gespielte Sekunden seit dem letzten Aufruf. Pausen zählen nicht. */
  tick(dt) {
    this.laufe(dt)
    this.weiterImPlan()
  }
  /** Auch auf anderen Wegen wechseln Bild und Raumklang auf genau diesen Schlägen. */
  laufe(dt) {
    this.imRaum += dt; this.gesamt += dt; const s = this.uhr.schlagAmOhr()
    // Auch ein schon bestellter, noch nicht sichtbarer Wechsel lässt sich so merken.
    for (let i = 0; i < this.wartend.length;) {
      const w = this.wartend[i]
      if (w.schlag > s) { i++; continue }
      this.wartend.splice(i, 1)
      if (w.bild) this.umzug = this.zieheUm(w.bild)
      else this.raumklang(w.klang, w.dauer)
    }
  }
  weiterImPlan() {
    const rest = this.hier.minuten * 60 - this.imRaum, n = this.danach
    if (this.geladen && !this.geladen.passt(n)) this.verlasse()
    if (n && rest <= VORLAUF && !this.geladen) this._beginne(n)
    this._wecke()
    const g = this.geladen
    if (rest < Math.min(140, this.hier.minuten * 20)) { // ein halbes Stück früher als geplant ist besser als ein halbes später
      // Die Zusatzzeit darf die letzte Platte vor dem Gipfel über die Türschwelle tragen.
      const b = this.regie.boegen
      // Nach einem Abstecher ist der Gipfel für den ersten Aufbau reserviert.
      // Das Ziel darf schon feststehen. Über die Tür geht es erst danach.
      // Auf kurzen Besuchen passt nach dem Einstieg kein eigener langer Gipfel mehr.
      // Zum geplanten Ende ausspielen. Ein bereits begonnener Bogen läuft dabei zu Ende.
      const kurz = this.hier.minuten * 60 < b?.gipfelSekunden
      if (!kurz && b && !b.nur?.length && (b.raum !== this.hier.raum || (!b.oben && !b.gipfelOffen))) return
      if (n) {
        const frueh = n.rast && this.gesamt < this.regie.momentwahl?.feuerAb
        if (!frueh && g?.da && this.gesamt - g.seit >= RESERVE && !this.regie.naechsterRaum && this.regie.raum !== 'weg') this.regie.wechsle(n.raum, n.rast)
      } else if (!this.regie.letzte) this.regie.schliesse()
    }
  }
}
