/**
 * Drei Schwellen in Anschlägen. Ab vier übernimmt Gipfel die Phrasen.
 * stufe bleibt 1..4 für Padfarben, alte Zähler und das Lichtbuch.
 * gipfel ist die gespielte Zahl, auch oberhalb der vierten Stufe.
 * 'kombo' meldet auf, zurück, ab und den stillen Einzug nach der Tür.
 * 'kombo-stand' verwendet immer dasselbe Objekt. Für später geplante
 * Einsätze nur die benötigten Werte übernehmen.
 * 'kombo-antwort' zählt die großen Antworten in aktiver Schreibzeit.
 * Die kleine Spur an jeder Taste und die Rettung zählen nicht dazu.
 */
import { eigenesTempo, halten, handmass, klemme, mass, rettung } from './kombomass.js'
import { Gipfel } from './gipfel.js'
import { Fluss } from './fluss.js'
import { Serie } from './serie.js'
import { LUECKE } from './handruhe.js'
/** Der Schalter für den ganzen Baustein. false: kein Wort in der Pause, keine Anzeige, keine Klangschichten, kein längerer Aufbau, keine Punkte im Buch, das Spiel ist wie vorher. Der Spieler selbst schaltet mit dem Wort „kombo“ in der Pause. */
export const KOMBO = true
/** Ohne spieler: feste Schwellen. RETTUNG: nach einem Fehler auf x2, x3, x4 */
export const ERSTER_ABEND = [15, 40, 80], RETTUNG = [5, 8, 12], HALTEN = 8, VOLLES_TEMPO = 200, SAUBER = .92
/** Nachstellen: zuerst nach ERST Sekunden Schreibzeit, bis FREI Sekunden ohne Bremse, denn da kennt der Raum ihn noch kaum. Danach alle TAKT Sekunden höchstens so viel leichter oder schwerer. Schwerer geht langsamer: Wer besser wird, steht erst einmal öfter oben. */
export const ERST = 45, FREI = 240, TAKT = 90, LEICHTER = .85, SCHWERER = 1.07
const DEUTLICH = 1.2
const PAUSE = LUECKE * 1000, STOCKEN = 2500 // wie im Nachtbuch: Längere Lücken sind keine Schreibzeit, kürzere zählen höchstens so viel
const feld = (x, n) => Array.isArray(x) && x.length === n && x.every(Number.isFinite)


// In einer alten Nacht sind nur die vier Zähler gespeichert. Ab jetzt kommt
// der Mehrwert der Tasten über vier dazu. Auch nach einer Rückkehr aus
// einer Pause zählt jede Taste nur zu ihrer tatsächlich gespielten Stufe.
function zusatz(k) {
  const x = k?.mehrpunkte
  if (!(x > 0) || !Number.isSafeInteger(x)) return 0
  const vier = k.anschlaege?.[3], hoch = k.hoch
  return Number.isSafeInteger(vier) && Number.isSafeInteger(hoch) &&
    hoch > 4 && x <= vier * (hoch - 4) ? x : 0
}

export class Kombo {
  /** @param {{bus?, spieler?:import('./spieler.js').Spieler|null, naechte?:object[], eins?:()=>number|null, schwellen?:number[], roh?:object|null}} o naechte: das Buch, es gibt nur die Form seiner Strecken vor. eins: die nächste Eins mit ANLAUF. roh: alsJSON() derselben Nacht nach einem Neuladen */
  constructor({ bus = null, uhr = null, regie = null, spieler = null, naechte = [], eins, schwellen = ERSTER_ABEND, roh = null } = {}) {
    const r = roh && feld(roh.schwellen, 3) && feld(roh.anschlaege, 4) && Array.isArray(roh.strecken) ? roh : null
    const vorher = naechte.findLast(n => n?.kombo)?.kombo
    const bekannt = !r && spieler?.kennt && vorher?.hand && feld(vorher.schwellen, 3) &&
      vorher.schwellen[0] > 0 && vorher.schwellen[1] > vorher.schwellen[0] && vorher.schwellen[2] > vorher.schwellen[1]
    this.regie = regie; this.bus = bus; this.spieler = spieler; this.vorher = eigene(naechte)
    this.rettung = feld(r?.rettung, 3) ? r.rettung.slice() : RETTUNG.slice()
    this.halten = r?.halten || HALTEN; this.volles = r?.volles || VOLLES_TEMPO
    this.sauber = r?.sauber || SAUBER; this.gemessen = r?.gemessen ?? null
    this.kannte = r?.kannte ?? !!spieler?.kennt
    this.schwellen = (r?.schwellen ?? (bekannt ? vorher.schwellen : schwellen)).slice()
    if (!r && spieler?.kennt) this.#stelle(1, true, bekannt ? vorher : null)
    this.stufe = klemme(Math.round(r?.stufe ?? 1), 1, 4)
    this.reihe = Math.max(this.#unten(this.stufe), r?.reihe ?? 0)
    this.offen = null; this.klopft = false; this.letzte = null
    /** strecken: Längen der fehlerfreien Strecken, die letzte läuft noch. anschlaege: richtige je Stufe. auf: wie oft eine Stufe erreicht wurde. zeit: Schreibzeit in ms, mal: Anschläge darin */
    this.strecken = r?.strecken.filter(Number.isFinite) ?? []; if (!this.strecken.length) this.strecken.push(0)
    this.mehrpunkte = zusatz(r)
    this.anschlaege = r?.anschlaege.slice() ?? [0, 0, 0, 0]; this.auf = feld(r?.auf, 4) ? r.auf.slice() : [0, 0, 0, 0]; this.fehlerZahl = r?.fehler || 0; this.zeit = r?.zeit || 0; this.mal = r?.mal || 0
    const profil = r?.hand ?? vorher?.hand
    this.uhr = uhr; this.an = KOMBO
    this.startmass = !r && !!uhr && !!spieler && !spieler.kennt && schwellen === ERSTER_ABEND
    this.fluss = new Fluss(profil, r?.fluss)
    this.berg = new Gipfel(profil, r ? r.berg ?? { gipfel: r.gipfel, hoch: r.hoch } : null)
    this.berg.setze(this.stufe === 4 ? Math.max(this.berg.gipfel, 4) : this.stufe)
    this.minute = new Float64Array(1024); this.anfang = this.ende = 0
    this.besteMinute = Number.isSafeInteger(r?.minute) && r.minute > 0 && r.minute <= this.minute.length ? r.minute : 0
    this.spielzeit = Number.isFinite(r?.spielzeit) && r.spielzeit >= 0 ? r.spielzeit : this.zeit
    // Nur die offene Nacht braucht die letzte Minute, relativ zur Spielzeit.
    // Ein alter Stand hat den Rekord auch ohne das laufende Fenster.
    const fenster = r?.minutenfenster
    if (Array.isArray(fenster) && fenster.length <= this.minute.length &&
        fenster.length <= this.anschlaege.reduce((a, n) => a + n, 0) &&
        fenster.every((t, i) => Number.isFinite(t) && t > 0 && t <= this.spielzeit &&
          t > this.spielzeit - 60000 && (!i || t > fenster[i - 1]))) {
      this.minute.set(fenster); this.ende = fenster.length
    }
    this.gezeigt = Number.isFinite(r?.gezeigt) ? r.gezeigt : -8000
    this.sprung = null
    this.gabe = false
    this.sperre = Number.isFinite(r?.sperre) ? klemme(r.sperre, 8000, 35000) : 8000
    this.knotenBei = Number.isFinite(r?.knotenBei) ? r.knotenBei : -15000
    this.schlag = null; this.musik = !!uhr
    this.eins = eins ?? (() => this.uhr?.naechster?.(4, .12) ?? null); this.hier = r?.hier ?? null
    this.einzug = Number.isSafeInteger(r?.einzug) ? r.einzug : 0
    this.auszeit = Math.min(75000, Math.max(16000, (vorher?.laengste ?? 55000) * .75))
    this.serie = new Serie({ sende: e => this.#serie(e), eins, beste: Math.max(0, ...this.strecken.slice(0, -1)), roh: r?.serie })
    this.marke ??= r?.marke ?? null; if (!r?.serie?.basis) this.serie.miss(this.marke || Math.round(this.schwellen[0] * 1.4), spieler?.tempo ?? 60, 0, r && !r.serie ? this.strecken.at(-1) : 0)
    this.haelt = feld(r?.haelt, 4) ? r.haelt.slice() : [0, 0, 0, 0]; this.stand = { stufe: 1, ziel: 1, anteil: 0, rettung: 0, von: 0, fest: 1, serie: this.serie.stand }; this.#rechne()
    bus?.hoere('zeile-neu', z => {
      this.klopft = !!(z?.klopfen || z?.probe || z?.messen || z?.art === 'nachtbuch')
      this.#pause(true)
    })
    bus?.hoere('pause', () => this.pause())
    bus?.hoere('kombo-an', e => { this.an = KOMBO && e.an; this.#pause(); this.wartet = this.sprung = null; this.eng = null })
    bus?.hoere('dropstufe', e => {
      if (this.an && Number.isFinite(e.schlag)) this.bezahlt = Math.min(this.berg.lampen, e.lampen ?? 0)
    })
    bus?.hoere('moment', e => this.#moment(e))
    bus?.hoere('zeile', () => this.#einzug())
    bus?.hoere('fluss-frei', () => { this.berg.frei = true; this.stand.frei = false })
    bus?.hoere('allein', () => { this.berg.allein = true; this.stand.allein = true })
    bus?.hoere('taste', e => this.#taste(e))
  }
  get gipfel() { return this.berg.gipfel }
  /** Esc und Lesepause trennen dieselben Messungen. Die laufende Phrase bleibt. */
  pause() { this.#pause() }
  #pause(lesen = false) { if (!lesen) this.pulsT = null; this.letzte = this.schlag = null; this.fluss.neu(); this.berg.wort.neu() }
  #moment(e) {
    const ort = e.raum
    if (e.nach === 'aufbau' || e.taktmodus) this.bezahlt = 0 // Der Wirbel hat keine zusätzlichen Takte einzulösen.
    if (e.nach === 'halt' || e.nach === 'gehen' || e.nach === 'rast' || e.art === 'frei') this.#pause()
    // Wird die Kombo vor der Eins wieder angeschaltet, gilt die Buchung.
    // Bleibt sie aus, leuchten keine eigenen Lampen und der Vorrat bleibt.
    if (!this.an && e.nach === 'drop') this.bezahlt = 0
    if (e.nach === 'drop' && this.bezahlt) {
      this.berg.lampen = Math.max(0, this.berg.lampen - this.bezahlt); this.bezahlt = 0; this.#rechne(); this.bus.sende('kombo-stand', this.stand)
    }
    if (e.nach === 'gehen') {
      this.weg = true; this.sprung = this.wartet = this.eng = null
      this.bezahlt = this.berg.lampen = this.stand.lampen = 0
    }
    if (!ort || ort === 'weg' || e.nach === 'rast' || e.nach === 'gehen') return
    if (this.hier && this.hier !== ort) {
      this.sprung = this.wartet = this.eng = null
      this.berg.lampen = this.bezahlt = 0
      this.berg.wort.anzahl = 0
      this.#pause()
      this.einzug = Math.max(this.einzug, Math.ceil((this.gipfel + 1) / 2))
      const von = this.gipfel
      this.stufe = 1; this.berg.setze(1); this.reihe = 0; this.offen = null; this.haelt.fill(0)
      if (this.an) this.bus.sende('kombo', { art: 'tuer', stufe: 1, gipfel: 1, von: Math.min(4, von), vonGipfel: von, leise: true })
      this.#rechne(); this.bus.sende('kombo-stand', this.stand)
    }
    this.weg = false; this.hier = ort
  }
  #einzug() {
    if (!this.an || this.klopft || this.weg || !this.einzug || this.regie?.momentwahl?.leiter?.() === false) return
    const g = this.einzug, von = this.gipfel; this.einzug = 0
    if (von >= g) return
    this.stufe = Math.min(4, g); this.berg.setze(g); this.reihe = this.#unten(this.stufe); this.offen = null
    // Die erste fertige Zeile im neuen Raum löst die mitgebrachte Stufe ein.
    for (let i = 0; i < this.stufe; i++) this.haelt[i] = Math.max(this.haelt[i], this.halten)
    this.#melde('einzug', von, this.letzte); this.#rechne(); this.bus.sende('kombo-stand', this.stand)
  }
  #zeichen(art) {
    if (!this.an || this.griff?.still || this.spielzeit - this.gezeigt < this.sperre) return false
    const b = this.berg
    if (!this.gabe && art !== 'hand') {
      // Ein offenes Licht erhält denselben Platz wie der Aufstieg.
      // Während seines Anlaufs kann keine kleine Marke ihn verbrauchen.
      if (art !== 'stufe' && !this.offen && this.bisStufe <= 8) return false
      const rest = 32 - b.beat
      if (b.lampen < 4 && this.fluss.an && b.ruhig + rest >= .56 * 32 &&
          rest * 60 <= 8 * (this.uhr?.bpmBei?.(this.schlag ?? 0) ?? 130)) return false
    }
    this.gezeigt = this.spielzeit
    this.sperre = 8000
    const u = this.uhr
    this.bus?.sende('kombo-antwort', {
      art, zeit: this.spielzeit, t: this.griff?.t, pos: this.griff?.pos,
      lampe: this.gabe ? b.lampen : 0, ab: this.schlag ?? 0,
      schlag: this.gabe ? (u?.naechster?.(.25, .026) ?? this.schlag ?? 0) + .25 : null
    })
    return true
  }
  #serie(e) {
    if (!this.an) return false
    if (this.musik && e.art !== 'ende' && (this.gabe || this.gezeigt === this.spielzeit)) return false
    if (this.musik && e.art !== 'ende' && (this.sprung || !this.#zeichen(e.art))) {
      if (!this.wartet || e.art === 'bestwert') this.wartet = e
      return false
    }
    this.bus?.sende('serie', e)
  }
  #antwort(e) {
    if (!this.musik || !this.an || e.still) return
    const d = this.spielzeit - this.gezeigt
    if (d > 0 && !this.gabe && this.fluss.paar && this.zeit - this.knotenBei >= 15000) this.eng = e.finger ?? 5
    if (d < this.sperre) return
    // Die Stufe hat die Lampe gegebenenfalls bereits mitgenommen.
    // Ohne Aufstieg ist die Linie selbst die einzige große Antwort.
    if (this.gabe) { this.#zeichen('lampe'); return }
    if (this.sprung && e.richtig && e.erster && !this.fluss.luecke && this.#zeichen('stufe')) {
      const auf = this.sprung
      this.sprung = null; this.bus?.sende('stufe-zeigen', auf)
    } else if (this.eng != null && e.richtig && e.erster && !this.fluss.luecke && this.#zeichen('knoten')) {
      this.knotenBei = this.zeit
      this.bus?.sende('knoten', { schlag: this.uhr?.schlagAmOhr?.() ?? 0, finger: this.eng }); this.eng = null
    } else if (this.wartet && e.richtig && !this.fluss.luecke && this.#zeichen(this.wartet.art)) {
      const w = this.wartet; this.wartet = null
      w.schlag = this.eins(); w.t = e.t
      this.bus?.sende('serie', w)
    } else if (d >= 51000 && (e.richtig || d >= 54600) && this.#zeichen('hand')) {
      this.bus?.sende('handantwort', { schlag: this.eins() })
    }
  }
  #taste(e) {
    if (this.klopft || !this.an) return
    if (this.weg || this.regie?.momentwahl?.leiter?.() === false) {
      this.#pause()
      return
    }
    if (e.geschenkt) { this.fluss.neu(); this.berg.wort.neu(); return }
    // Die alte Buchzeit kappt Stocken bei 2,5 s. Für den Abstand zweier
    // Antworten zählt eine langsam geschriebene Sekunde dagegen voll.
    let gemessen = false
    if (Number.isFinite(e.t)) {
      const ms = e.t - this.pulsT
      if (this.pulsT != null && ms > 0 && ms < PAUSE) { this.spielzeit += ms; gemessen = true }
      this.pulsT = e.t
    }
    let d = 0
    if (!Number.isFinite(e.t)) this.#pause()
    else if (this.letzte === null || e.t >= this.letzte) {
      const delta = this.letzte === null ? -1 : e.t - this.letzte
      if (delta >= 0 && delta < PAUSE) { d = delta; this.zeit += Math.min(d, STOCKEN); if (e.richtig && e.erster) this.mal++ }
      else if (delta >= PAUSE) this.#pause(true)
      this.letzte = e.t
    }
    this.musik ||= !!e.zeichen && Number.isFinite(e.t)
    const s = this.uhr?.schlagAmOhr?.()
    const ds = d ? (s != null && this.schlag != null ? Math.max(0, Math.min(16, s - this.schlag)) : d * 130 / 60000) : 0
    this.schlag = s
    const f = this.fluss, b = this.berg
    if (this.startmass && this.spieler.gesamt >= 5 && this.zeit > 0) {
      // Der Richtwert des allerersten Abends gilt nur vor den
      // ersten brauchbaren Griffen. Die schon getippten zählen mit.
      this.startmass = false
      const gehabt = this.reihe
      this.#stelle(0)
      if (this.stufe === 1) this.reihe = Math.min(gehabt, this.schwellen[0] - 1)
    }
    this.griff = e; f.taste(e, d, this.zeit)
    const schritt = this.musik ? b.taste(e, ds, f, this.spielzeit - this.gezeigt >= this.sperre) : 0
    this.gabe = this.musik && b.neu
    // Der Abruf auf derselben Taste muss schon die Länge des neuen Wortes
    // sehen. Sein Puffer ist derselbe wie beim letzten Stand.
    this.stand.anzahl = b.wort.anzahl
    if (!e.erster) { this.#antwort(e); return }
    const von = this.gipfel
    if (e.richtig) {
      // Der erste Griff nach der Pause zählt für Serie und Punkte.
      // Ohne Zeitabstand gäbe er sonst bei jedem Esc einen Gratisrekord.
      if (gemessen) {
        const minute = this.minute
        this.anfang = Math.max(this.anfang, this.ende - 1023)
        while (this.anfang < this.ende && minute[this.anfang & 1023] <= this.spielzeit - 60000) this.anfang++
        minute[this.ende++ & 1023] = this.spielzeit
        if (this.spielzeit >= 60000) this.besteMinute = Math.max(this.besteMinute, this.ende - this.anfang)
      }
      if (f.zurueck) { this.serie.gerettet(); this.bus?.sende('faden-zurueck', this.stand) }
      if (schritt) {
        const g = von + Math.sign(schritt)
        if (g < 4) {
          this.stufe = 3; this.reihe = this.#unten(3); this.haelt[3] = 0
        }
        if (schritt < 0 && f.an) f.ende()
        b.setze(g)
        if (g < 4) this.#passe()
        this.#melde(schritt < 0 ? 'ab' : schritt === 2 ? 'zurueck' : 'auf', von, e.t)
      }
      this.richtig(this.letzte)
    } else {
      this.wartet = null; this.eng = null
      if (this.musik && (f.luecke || this.stufe === 4 && !this.offen)) {
        this.strecken.push(0); this.fehlerZahl++; this.serie.fehler(e.t, this.zeit / 1000, !!f.luecke)
        this.#rechne(); this.bus?.sende('kombo-stand', this.stand)
      } else this.fehler(this.letzte)
    }
    this.#antwort(e)
    if (this.musik && b.abgeschlossen) this.bus?.sende('phrasenende', e)
    this.gabe = false
  }
  richtig(t) {
    const o = this.offen, von = this.stufe; this.strecken[this.strecken.length - 1]++; this.reihe++
    if (o && --o.rest <= 0) { this.offen = null; this.reihe = o.ziel ?? Math.max(this.reihe, o.reihe + o.von); this.stufe = Math.max(o.stufe, this.#fuer(this.reihe)); this.#sag(this.stufe > o.stufe ? 'auf' : 'zurueck', von, t) } else if (!o && this.#fuer(this.reihe) > von) { this.stufe = this.#fuer(this.reihe); this.#sag('auf', von, t) }
    if (this.stufe > (o ? o.stufe : von)) this.auf[this.stufe - 1]++
    for (let i = 0; i < this.stufe; i++) this.haelt[i]++
    if (o && !this.offen) this.serie.gerettet()
    this.anschlaege[this.stufe - 1]++
    if (this.gipfel > 4) this.mehrpunkte += this.gipfel - 4
    this.serie.richtig(t, this.zeit / 1000, this.stufe > (o ? o.stufe : von)); this.#rechne(); this.bus?.sende('kombo-stand', this.stand)
  }
  fehler(t) {
    const von = this.stufe; this.strecken.push(0); this.fehlerZahl++
    if (von > 1) { this.offen = { stufe: von, reihe: this.reihe, rest: this.rettung[von - 2], von: this.rettung[von - 2] }; this.haelt.fill(0, von - 1); this.stufe = von - 1; this.reihe = this.#unten(this.stufe); this.#sag('ab', von, t) } else { this.offen = null; this.reihe = 0 }
    this.serie.fehler(t, this.zeit / 1000, von > 1); this.#passe(); this.#rechne(); this.bus?.sende('kombo-stand', this.stand)
  }
  /** Gleich nach einem Fehler: die Schwellen seinem Können nachführen. */
  #passe() {
    const S = this.spieler, sek = this.zeit / 1000, frei = (sek < FREI || this.gemessen === null) && !this.kannte; if (!S || S.geschaetzt || sek < ERST || (this.gemessen !== null && sek - this.gemessen < (frei ? 30 : TAKT))) return
    this.gemessen = sek; this.#stelle(frei ? 0 : 1)
  }
  /** bremse 1: höchstens LEICHTER oder SCHWERER. ganz: noch nichts erspielt */
  #stelle(bremse, ganz = false, gestern = null) {
    const S = this.spieler, hier = ganz || this.musik ? [] : this.strecken.slice(-160, -1)
    const m = gestern ? handmass(S, this.vorher, gestern.zeit || 0, gestern.auf?.[3] || 0)
      : !ganz && this.musik ? handmass(S, this.strecken, this.zeit, this.auf[3])
        : mass({ tempo: S.tempo, serie: S.serie }, hier.length >= 60 ? hier : this.vorher.concat(hier))
    const alt = this.schwellen
    // Beim ersten Spiel des Abends gilt für bekannte Hände dieselbe
    // Bremse wie beim Nachstellen während der Nacht.
    const zieh = (neu, war) => !bremse || ganz && !gestern ? neu
      : klemme(neu, Math.ceil(war * LEICHTER), Math.max(war + 1, Math.floor(war * SCHWERER)))
    const neu = m.schwellen.map((x, i) => zieh(x, alt[i])); for (let i = 1; i < 3; i++) neu[i] = Math.max(neu[i], neu[i - 1] + 3)
    if (!ganz) { // Jede Stufe bleibt, und der Weg zur nächsten auch
      const lege = (stufe, reihe) => { const u = s => s > 1 ? alt[s - 2] : 0, v = s => s > 1 ? neu[s - 2] : 0; return stufe > 3 ? Math.max(neu[2], reihe) : Math.min(neu[stufe - 1] - 1, Math.round(v(stufe) + (reihe - u(stufe)) / (alt[stufe - 1] - u(stufe)) * (neu[stufe - 1] - v(stufe)))) }
      this.reihe = lege(this.stufe, this.reihe)
      // Auch das Ziel der laufenden Rettung umlegen: Der letzte Anschlag kann schon die nächste Stufe verdienen.
      const o = this.offen
      if (o) { const ziel = o.reihe + o.von; o.ziel = lege(this.#fuer(ziel), ziel); o.reihe = lege(o.stufe, o.reihe) }
    }
    const fest = halten(neu, S.tempo)
    if (!ganz && fest > this.halten) for (let i = 1; i < this.stufe; i++) if (this.haelt[i] >= this.halten) this.haelt[i] = fest
    this.schwellen = neu; this.rettung = rettung(neu, S.tempo); this.halten = fest; this.marke = m.marke; this.serie?.miss(m.marke, S.tempo, this.zeit / 1000)
    if (ganz || !bremse) Object.assign(this, eigenesTempo(S)) // Das volle Tempo steht nach den ersten Minuten fest: Wer danach schneller wird, hat etwas davon
  }
  #unten(stufe) { return stufe > 1 ? this.schwellen[stufe - 2] : 0 }
  #fuer(reihe) { let s = 1; for (const x of this.schwellen) if (reihe >= x) s++; return s }
  #sag(art, von, t) {
    if (this.stufe === von) return
    this.berg.setze(this.stufe); this.#melde(art, von, t)
  }
  #melde(art, von, t) {
    if (!this.an) return
    const leise = this.musik && (art !== 'auf' || !this.#zeichen('stufe'))
    const auf = { stufe: this.stufe, gipfel: this.gipfel, von: Math.min(4, von), vonGipfel: von, art, t,
      leise, lampe: this.gabe ? this.berg.lampen : 0, pos: this.griff?.pos, wortMs: this.fluss.abstand * this.fluss.wort }
    // Ein belegter Platz verschiebt nur den großen Flug. Die kleine Zahl
    // und der Raum bekommen die wirkliche Stufe sofort. Kein Doppelzählen.
    this.sprung = leise && art === 'auf' ? auf : null
    this.bus?.sende('kombo', auf)
  }
  #rechne() { const a = this.#unten(this.stufe), b = this.schwellen[this.stufe - 1], s = this.stand; s.stufe = this.stufe; s.rettung = this.offen?.rest ?? 0; s.von = this.offen?.von ?? 0; s.ziel = this.offen?.stufe ?? this.stufe; s.fest = 1; for (let i = 1; i < 4; i++) if (this.haelt[i] >= this.halten) s.fest = i + 1; s.anteil = b ? klemme((this.reihe - a) / (b - a), 0, 1) : 1
    s.tempo = this.spieler?.tempo ?? (this.zeit && this.mal ? this.mal * 60000 / this.zeit : this.serie.tempo)
    const f = this.fluss, g = this.berg
    s.gipfel = this.gipfel; s.abstand = f.abstand; s.wortMs = f.abstand * f.wort
    s.fluss = f.an; s.luecke = f.luecke; s.lampen = g.lampen; s.phrase = g.beat / 32
    s.schritte = g.wort.schritte; s.anzahl = g.wort.anzahl; s.allein = g.allein
    s.frei = !g.frei && f.laengste > 0 && (f.laengste >= this.auszeit || this.zeit >= 900000)
    if (this.stufe === 4) s.anteil = g.anteil
    const rest = this.bisStufe = this.stufe < 4 ? (b - this.reihe) * f.abstand / 1000 : g.bis * 60 / (this.uhr?.bpmBei?.(this.schlag ?? 0) ?? 130)
    s.zug = this.offen || f.luecke || this.stufe === 4 && g.geloest || this.griff?.richtig === false ? 0 : klemme(1 - (rest - f.abstand / 1000) / 2, 0, 1)
  }

  /** Zum Speichern nach jeder Zeile und fürs Buch. */
  alsJSON() {
    const minutenfenster = []
    for (let i = this.anfang; i < this.ende; i++) {
      const t = this.minute[i & 1023]
      if (t > this.spielzeit - 60000) minutenfenster.push(t)
    }
    return { schwellen: this.schwellen.slice(), stufe: this.offen?.stufe ?? this.stufe, reihe: this.offen?.reihe ?? this.reihe, strecken: this.strecken.slice(-3000), anschlaege: this.anschlaege.slice(), auf: this.auf.slice(), haelt: this.haelt.slice(), fehler: this.fehlerZahl, zeit: this.zeit, mal: this.mal,
    ...(minutenfenster.length ? { minutenfenster } : {}),
    ...(this.mehrpunkte > 0 ? { mehrpunkte: this.mehrpunkte } : {}),
    gipfel: this.offen?.stufe ?? this.gipfel, berg: { ...this.berg.alsJSON(), gipfel: this.offen?.stufe ?? this.gipfel }, hand: { ...this.fluss.profil(), ...this.berg.profil() }, fluss: this.fluss.alsJSON(),
    hier: this.hier, einzug: this.einzug, gezeigt: this.gezeigt, spielzeit: this.spielzeit, knotenBei: this.knotenBei, sperre: this.sperre, minute: this.besteMinute, laengste: this.fluss.laengste, hoch: this.berg.hoch,
    serie: { ...this.serie.alsJSON(), wartet: null }, // Beim Neuladen gilt eine offene Stufe als gerettet
    ...(this.spieler ? { kannte: this.kannte, rettung: this.rettung.slice(), halten: this.halten, volles: this.volles, sauber: this.sauber, marke: this.marke ?? null, gemessen: this.gemessen } : {}) } }
  /** Was am Ende der Nacht zählt. */
  ergebnis() { return ergebnis(this.alsJSON()) }
}

/**
 * Tempo-Multiplikator: richtige Anschläge je Minute, nur in der Schreibzeit. Er wächst gleichmäßig von x1,0 bis x2,0 beim vollen Tempo dieses Spielers (ohne Messung 200). Ist er unsauberer als sonst, wächst er halb so schnell: Schnell und schlampig bringt weniger als sauber und flüssig.
 * @param {{jeMinute:number, genau:number}} o
 */
export function tempoMal({ jeMinute, genau, volles = VOLLES_TEMPO, sauber = SAUBER }) { return !(jeMinute > 0) ? 1 : 1 + klemme(jeMinute / volles * (genau >= sauber ? 1 : .5), 0, 1) }
/** Aus dem gespeicherten Stand: Punkte (jeder richtige Anschlag so viel wie seine Stufe), Tempo-Multiplikator und beides zusammen. null: zu wenig geschrieben. tempo: Anschläge je Minute, wie sie im Buch stehen, sonst gilt die eigene Zählung */
export function ergebnis(k, tempo) {
  if (!k || !feld(k.anschlaege, 4)) return null; const richtige = k.anschlaege.reduce((a, x) => a + x, 0); if (richtige < 60) return null
  const punkte = k.anschlaege.reduce((a, x, i) => a + x * (i + 1), zusatz(k)), genau = richtige / (richtige + (k.fehler || 0)), jeMinute = tempo > 0 ? tempo : k.zeit > 0 ? k.mal * 60000 / k.zeit : 0, volles = k.volles > 0 ? k.volles : VOLLES_TEMPO, sauber = k.sauber > 0 ? k.sauber : SAUBER, mal = Math.round(tempoMal({ jeMinute, genau, volles, sauber }) * 10) / 10
  return { punkte, jeMinute: Math.round(jeMinute), genau: Math.round(genau * 1000) / 1000, mal, summe: Math.round(punkte * mal), ...(k.volles > 0 ? { flink: jeMinute / volles } : {}), hoechste: Math.max(Number.isSafeInteger(k.hoch) ? k.hoch : 1, Number.isSafeInteger(k.gipfel) ? k.gipfel : 1, k.auf?.[3] ? 4 : k.auf?.[2] ? 3 : k.auf?.[1] ? 2 : 1),
    ...(k.minute > 0 ? { minute: k.minute } : {}),
    ...(zahl(k.laengste) ? { laengste: Math.round(k.laengste / 1000) } : {}) }
}

/** Seine Strecken aus den letzten drei Nächten. */
const eigene = naechte => naechte.map(n => n?.kombo?.strecken).filter(Array.isArray).slice(-3).flatMap(l => l.filter(x => x >= 0)).slice(-400)
/** Verlangt der Raum heute deutlich mehr als am letzten Abend? Dann gibt es am Anfang einmal ein Lob, nie eine Zahl. */
export function trautMehrZu(naechte, heute) { const vor = naechte.map(n => n?.kombo?.schwellen).filter(s => feld(s, 3)).at(-1); return !!vor && heute.some((x, i) => x >= vor[i] * DEUTLICH) }
/** War die letzte Nacht wirklich sauberer als die davor (ein Zehntel weniger Fehler)? Nur dann darf das Lob es sagen. */
export function sicherer(naechte) { const q = naechte.map(n => n?.kombo).filter(k => k && feld(k.anschlaege, 4)).slice(-3).map(k => { const n = k.anschlaege.reduce((a, x) => a + x, 0); return k.fehler / Math.max(1, n + k.fehler) }), heute = q.pop(); return q.length > 0 && heute <= .9 * q.reduce((a, x) => a + x, 0) / q.length }

const zahl = x => Number.isFinite(x) && x >= 0
/** Was im Buch bleibt, geprüft. Fehlt es oder stimmt etwas nicht, ist es null: Alte Nächte haben keine Kombo. */
export function pruefeKombo(k) {
  if (!k || !feld(k.schwellen, 3) || !feld(k.anschlaege, 4) || !k.anschlaege.every(zahl)) return null
  return { ...(Number.isSafeInteger(k.gipfel) && k.gipfel >= 1 ? { gipfel: k.gipfel } : {}),
    ...(zusatz(k) ? { mehrpunkte: k.mehrpunkte } : {}),
    ...(Number.isSafeInteger(k.hoch) && k.hoch > 0 ? { hoch: k.hoch } : {}),
    ...(zahl(k.minute) ? { minute: Math.round(k.minute) } : {}),
    ...(zahl(k.laengste) ? { laengste: k.laengste } : {}),
    ...(k.hand && typeof k.hand === 'object' ? { hand: { ...new Fluss(k.hand).profil(), ...new Gipfel(k.hand).profil() } } : {}),
    schwellen: k.schwellen.slice(), anschlaege: k.anschlaege.slice(), auf: feld(k.auf, 4) ? k.auf.slice() : [0, 0, 0, 0], fehler: zahl(k.fehler) ? k.fehler : 0, zeit: zahl(k.zeit) ? k.zeit : 0, mal: zahl(k.mal) ? k.mal : 0, ...(k.volles > 0 ? { volles: k.volles } : {}), ...(k.sauber > 0 ? { sauber: k.sauber } : {}), ...(Array.isArray(k.strecken) ? { strecken: k.strecken.filter(zahl).slice(-3000) } : {}) }
}
/** Nur die letzten drei Nächte mit Kombo behalten ihre Strecken, mehr braucht fuerHeute() nicht. Ändert die übergebenen Nächte nicht. */
export function kuerze(naechte) { let n = 0; return naechte.toReversed().map(x => { if (!x.kombo?.strecken || n++ < 3) return x; const { strecken, hand, ...kombo } = x.kombo; return { ...x, kombo } }).toReversed() }

/** Welcher Satz unter den Punkten steht. Die Sätze liegen in texte/worte/kombo.txt, je Zeile „fall: Satz“. */
export function fall(e, vorherVier) { return e.hoechste >= 4 ? vorherVier ? 'vier' : 'ersteVier' : e.genau < .88 && (e.flink ? e.flink >= .85 : e.jeMinute >= 100) ? 'vorschnell' : (e.flink ? e.flink >= .9 : e.jeMinute >= 150) ? 'schnell' : (e.flink ? e.flink >= .72 : e.jeMinute >= 80) ? 'fliessend' : 'ruhig' }
export function liesSaetze(text) { const l = {}; for (const z of String(text).split(/\r?\n/)) { const m = /^(\w+): (.+)$/.exec(z.trim()); if (m) (l[m[1]] ??= []).push(m[2]) } return l }
/** Immer derselbe Satz für dieselbe Nacht. */
export const satz = (saetze, name, nr) => saetze?.[name]?.length ? saetze[name][nr % saetze[name].length] : ''
