/**
 * Übersetzt die Kombo der Finger in das, was der Raum davon merkt. Licht, Ton und Menge hören nur auf dieses Modul, darum steigen sie zusammen.
 *   'raumstufe'  { stufe 1..4, gipfel, von, vonGipfel, schlag, neu }  schlag liegt immer auf einem Taktanfang, der noch geplant werden kann. stufe < von heißt: es wird ruhiger. neu: gerade verdient, das darf man hören und sehen
 *   'dropstufe'  { stufe 1..4, gipfel, groesse, lampen, frei, schlag }        so groß wird der Drop. Kommt mit dem Beginn des Aufbaus und bei jedem Anstieg darin (schlag null: der Text ist noch nicht fertig), zuletzt mit der Stille davor, dann ist schlag die Eins
 *                                              Es zählt die höchste Stufe im Aufbau, die mindestens acht richtige Anschläge gehalten hat. Sie sinkt bis zum Drop nicht mehr
 *   'raumserie' wie 'serie', mit der Eins für Licht, Ton und Leute. 'bestwert-offen' { offen } hält dafür den Platz des Zurufs frei
 *   'allein' und 'wortwechsel' melden die Eins, die Gruppe und die getippten Achtel.
 *   'fluss-ernte' läuft ab dem Schlussbuchstaben bis zum Drop.
 *   'kombo-an'   { an }                        der Spieler schaltet die Kombo aus oder ein
 * Hinauf geht es auf dem nächsten Takt. Hinunter erst, wenn die Rettung verloren ist oder die Hände länger ruhen, dann auf der nächsten Grenze von vier Takten.
 */
const GEDULD = 8 // So viele Anschläge im eigenen Tempo darf die Hand zwischen zwei Schritten der Rettung aussetzen
/** Vorlauf in Schlägen für die höchste Stufe. */
export const ANLAUF = 2.3
/** Nach der Eins tanzt die Menge acht Takte ohne Zuruf. Auch Licht und Leute warten mit dem Bestwert so lange. */
export const RUHE_NACH_DROP = 32
/** Die Eins, auf der der Raum auf eine Serie antwortet (serie.js), immer mit diesem Anlauf. */
export const naechsteEins = uhr => uhr.naechster(4, ANLAUF * 60 / uhr.bpmBei(uhr.schlagGeplant()))
// Der gleiche Ort auf der Stereobasis und im Bild. Beim zweiten
// Durchgang rückt die Antwort auf die andere Seite.
export const gruppenort = nr => (nr & 1 ? 1 : -1) * (.44 + .34 * ((nr * .618) % 1))
const STEHT = new Set(['einlass', 'gehen', 'rast', 'ausklang', 'ende']) // hier gibt es keine Anlage, die mitgehen könnte

export class KomboRaum {
  /** @param {{bus, uhr, regie?:object, vorlauf?:number, soll?:number}} o soll: Stufe, die schon gilt, etwa nach einem Raumwechsel. uhr.naechster(raster, vorlauf in Sekunden) */
  constructor({ bus, uhr, regie, vorlauf = .12, soll = 1, gipfel = soll }) {
    Object.assign(this, { bus, uhr, regie, vorlauf }); this.soll = soll; this.stufe = 1; this.rettung = null; this.moment = null; this.hoch = 1; this.fest = soll; this.an = true
    this.ziel = gipfel; this.gipfel = 1; this.spitze = 1; this.solo = false
    this.gruppe = 0; this.zuletzt = -Infinity
    this.rettungszeit = { ziel: 0, rest: 0, bis: 0 }
    bus.hoere('kombo-stand', e => {
      this.stand = e
      const g = e.gipfel > 4 ? e.gipfel : e.fest
      const fest = g > 4 ? 4 : e.fest
      this.fest = fest
      if (this.an && this.moment === 'aufbau' && (g > this.spitze || fest > this.hoch)) {
        this.hoch = Math.max(this.hoch, fest)
        this.spitze = Math.max(this.spitze, g)
        this.#drop(null)
      }
      // Der Stand wird wiederverwendet. Nur Fortschritt oder eine neue Rettung gibt wieder die volle Zeit.
      const r = this.rettung
      if (!e.rettung) this.rettung = null
      else if (!r || r.ziel !== e.ziel || e.rettung < r.rest) {
        const q = this.rettung = this.rettungszeit
        q.ziel = e.ziel; q.rest = e.rettung; q.bis = uhr.jetzt() + GEDULD * 60 / e.tempo
      }
    })
    bus.hoere('stufe-zeigen', e => {
      const soloFertig = this.solo || !!this.stand?.allein
      if (this.an && this.ziel === e.gipfel && e.gipfel >= 7 && (this.ruf !== 8 || soloFertig)) this.ruf = e.gipfel
    })
    bus.hoere('kombo', e => {
      this.soll = e.stufe; this.ziel = e.gipfel ?? e.stufe
      if (this.ruf && this.ziel < this.ruf) this.ruf = null
      const soloFertig = this.solo || !!this.stand?.allein
      if (this.an && !e.leise && e.art === 'auf' && this.ziel >= 7 && (this.ruf !== 8 || soloFertig)) this.ruf = this.ziel
      if (e.art === 'tuer') { this.ruf = null; this.rettung = null; this.#geh(1, 4); return }
      if (this.ziel > this.gipfel) this.#geh(this.soll, 4, e.art === 'auf' && !e.leise, this.ziel)
    })
    bus.hoere('pause', () => { this.pause ??= uhr.jetzt() })
    bus.hoere('weiter', () => {
      if (this.pause != null && this.rettung) this.rettung.bis += Math.max(0, uhr.jetzt() - this.pause)
      this.pause = null
    })
    bus.hoere('serie', e => this.#serie(e))
    bus.hoere('moment', e => this.#moment(e))
  }
  /** Die Schrift antwortet sofort. Durch den Aufbau trägt der Raum nur das größte noch offene Zeichen. */
  #serie(e) {
    if (!this.an) return
    const g = this.regie?.geplant, dann = g && e.schlag >= g.schlag && g.nach.split('.')[0]
    const wechsel = e.art === 'bestwert' && (this.moment === 'uebergang' || dann === 'uebergang')
    if (!wechsel && dann !== 'break' && dann !== 'aufbau' && !['break', 'aufbau', 'halt', 'drop'].includes(this.moment)) return this.#antworte(e)
    if (e.art === 'ende') return
    const alt = this.offen
    if (!alt || (e.art === 'bestwert' && alt.art !== 'bestwert')) return this.#merke(e)
    if (e.art === alt.art && (e.marke > alt.marke || e.marke === alt.marke && e.n > alt.n)) this.#merke(e)
  }
  #antworte(e) {
    if (e.art === 'bestwert') {
      if (e.schlag < this.rufAb) e = { ...e, schlag: this.rufAb }
      this.bestBei = e.schlag
    }
    if (e.art === 'marke' && e.schlag != null && e.schlag === this.bestBei) return
    this.bus.sende('raumserie', e)
  }
  #merke(e) {
    const war = this.offen?.art === 'bestwert', offen = e?.art === 'bestwert'
    this.offen = e
    if (war !== offen) this.bus.sende('bestwert-offen', { offen })
  }
  #moment(e) {
    const getauscht = this.moment === 'uebergang' && ['ankommen', 'groove', 'klein', 'rollen'].includes(e.nach)
    this.moment = e.nach
    this.taktmodus = !!e.taktmodus
    if (e.nach !== 'halt') this.gang = e.raum === 'weg'
    if (STEHT.has(e.nach) || e.neuerRaum) {
      this.#merke(null); this.rufAb = null; this.ruf = null
    }
    if (e.nach === 'drop') this.rufAb = e.schlag + RUHE_NACH_DROP
    if ((getauscht || e.nach === 'rollen') && this.offen) {
      const antwort = this.offen; this.#merke(null)
      // Beim Tausch reicht der Vorlauf der Menge. Die Regie meldet die Eins einen Schlag vorher.
      if (getauscht) this.#antworte({ ...antwort, getauscht, schlag: Math.max(e.schlag, Math.ceil((this.uhr.schlagGeplant() + .6) / 4) * 4) })
      else this.#antworte({ ...antwort, schlag: Math.max(e.schlag + 4, naechsteEins(this.uhr)) })
    }
    if (e.nach === 'aufbau') {
      this.raumgipfel = !!e.gipfel
      this.spitze = this.an ? (this.ziel > 4 ? this.ziel : this.fest) : 1
      this.hoch = this.an ? (this.spitze > 4 ? 4 : this.fest) : 1
      this.#drop(null)
    }
    if (e.nach === 'halt' && !e.taktmodus) {
      this.#drop(e.drop)
      if (this.an && !this.gang && this.stand?.lampen)
        this.bus.sende('fluss-ernte', { schlag: this.uhr.schlagAmOhr?.() ?? e.schlag, drop: e.drop, lampen: this.stand.lampen })
    }
    // Wer im Halt ausschaltet, geht erst auf der nächsten Eins zurück.
    if (STEHT.has(e.nach) || e.raum === 'weg' || !this.an && e.nach !== 'halt') {
      this.ruf = null
      if (this.stufe > 1) {
        const von = this.stufe, vonGipfel = this.gipfel; this.stufe = this.gipfel = 1
        this.bus.sende('raumstufe', { stufe: 1, gipfel: 1, von, vonGipfel, schlag: e.schlag, neu: false })
      }
    } else if (this.ziel > this.gipfel && e.nach !== 'halt') this.#geh(this.soll, 4, false, this.ziel)
  }
  // Das neue Pult braucht die gehaltene Stufe vor dem ersten Griff.
  weiter() {
    if (this.an && this.ziel > 1) this.#geh(this.soll, 4, false, this.ziel)
    if (this.moment === 'aufbau') this.#drop(null)
  }
  #drop(schlag) {
    const s = this.stand
    const nehmen = this.an && !this.gang && !this.taktmodus
    const groesse = !this.an ? 0 : this.raumgipfel ? 1 : .86 * (this.spitze - 1) / (this.spitze + 2)
    this.bus.sende('dropstufe', { stufe: this.hoch, gipfel: this.spitze, groesse, schlag,
      lampen: nehmen ? s?.lampen ?? 0 : 0,
      frei: nehmen && !!s?.frei && this.regie?.momentwahl?.zugabe?.() !== false })
  }
  #geh(stufe, raster, neu = false, gipfel = stufe) {
    if (!this.an || this.gang || this.moment === null || this.moment === 'halt' || STEHT.has(this.moment)) return
    const von = this.stufe, vonGipfel = this.gipfel, u = this.uhr
    this.stufe = stufe; this.gipfel = gipfel
    const schlag = u.naechster(raster, neu && gipfel === 4 ? Math.max(this.vorlauf, ANLAUF * 60 / u.bpmBei(u.schlagGeplant())) : this.vorlauf)
    this.bus.sende('raumstufe', { stufe, von, gipfel, vonGipfel, schlag, neu })
    if (this.ruf && gipfel < this.ruf) this.ruf = null
    if (neu && gipfel >= 7) this.#wort(schlag)
  }
  #wort(schlag) {
    const g = this.ruf, k = this.stand
    if (!g || this.gang || !k?.anzahl || !(this.moment === 'groove' || this.moment === 'rollen' || this.moment === 'klein' || this.moment === 'ankommen')) return
    // Die Stille gehört einer geschriebenen Zeile. Weder in der Handruhe
    // noch während der zusätzlichen 16 Takte ein Wort ohne Hand einlösen.
    const regie = this.regie
    if (regie?.eintrag?.frei || regie?.schreiben?.fertig || regie?.textAb > schlag) return
    const solo = g === 8 && !this.solo && !k.allein, dauer = solo ? 8 : 4
    if (schlag < this.rufAb || regie?.momentwahl?.wort?.(schlag, solo) === false ||
        regie?.geplant?.schlag < schlag + (solo ? 40 : dauer)) return
    const ende = this.regie?.seit + 4 * this.regie?.eintrag?.takte
    if (solo && !regie?.momentwahl && ende >= schlag && ende < schlag + dauer) return
    if (!solo && this.uhr.zeitFuer(schlag) - this.zuletzt < 85) return
    this.ruf = null; this.solo ||= solo; this.zuletzt = this.uhr.zeitFuer(schlag)
    this.bus.sende(solo ? 'allein' : 'wortwechsel', { schlag, dauer, bis: schlag + dauer, rueckBis: solo ? schlag + dauer + 32 : 0, gipfel: g, gruppe: (this.gruppe++ * 5 + g) % 13,
      schritte: k.schritte.slice(0, k.anzahl), anzahl: k.anzahl })
  }
  /** Ganz aus: Der Raum ist wieder wie ohne Kombo, auf dem nächsten Takt. */
  schalte(an) {
    if (this.an === an) return
    this.bus.sende('kombo-an', { an })
    if (!an) {
      if (this.stufe > 1) this.#geh(1, 4)
      this.an = false; this.ruf = null; this.hoch = this.spitze = 1; this.#merke(null)
      if (this.moment === 'aufbau') this.#drop(null)
    } else {
      this.an = true
      if (this.stand) { this.soll = this.stand.stufe; this.ziel = this.stand.gipfel ?? this.stand.stufe }
      if (this.ziel > 1) this.#geh(this.soll, 4, false, this.ziel)
      if (this.moment === 'aufbau') {
        this.spitze = this.ziel > 4 ? this.ziel : this.fest
        this.hoch = this.spitze > 4 ? 4 : this.fest
        this.#drop(null)
      }
    }
  }
  /** Etwa 40 mal je Sekunde. */
  tick() {
    if (this.pause != null) return
    if (this.an && this.ruf) this.#wort(this.uhr.naechster(4, this.vorlauf))
    if (this.ziel >= this.gipfel || this.moment === 'halt') return
    if (this.gipfel > 4) { this.#geh(this.soll, 4, false, this.ziel); return }
    // Beim zweiten Fehler kann x4 verloren sein, während sich x3 noch retten lässt.
    const r = this.rettung, ziel = r && this.uhr.jetzt() < r.bis ? r.ziel : this.soll
    if (ziel < this.stufe) this.#geh(ziel, 16)
  }
}
