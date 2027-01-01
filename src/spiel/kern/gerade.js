/**
 * Was bis Esc wirklich zu sehen oder zu hören war. Zeit in Sekunden
 * der Tonuhr. Das Gedächtnis schreibt nur in vorbereitete Plätze.
 * Ein Name gehört zu einer Wahrnehmung, nicht zu jeder einzelnen Taste.
 */
import { beobachte } from './zeichen.js'

const FENSTER = 10, VORHIN = 60, DENKZEIT = 2, ABSTAND = 120, STUNDE = 3600
const PLAETZE = 512
const SCHUTZ = new Set(['aufbau', 'halt', 'drop', 'einlass', 'rast', 'gehen', 'ende', 'ausklang'])
const DANEBEN = new Set(['fehler', 'nachholen', 'rettung', 'wieder', 'griff', 'verpasst', 'frueh', 'spaet'])
// Ein gewöhnlicher Anschlag soll das besondere Zeichen daneben nicht verdrängen.
const LEISE = new Set(['strich', 'anschlag', 'klang', 'rand', 'fader', 'hand', 'balken', 'wort', 'sauber', 'spur', 'pads', 'kappe', 'wortlicht', 'taktstrich', 'rohr', 'fluester'])
const DEUTLICH = new Set(['rettung', 'gerettet', 'bestwert', 'wahl', 'raten', 'klopfen', 'platz', 'bassfrage', 'torwahl', 'motto', 'zahlen', 'wirbel', 'zusammen', 'antwort', 'drop', 'halt', 'weiter', 'ende', 'blitz', 'kombo', 'taktzahl', 'bilanz', 'anlauf', 'einsatz'])
const GRUPPE = {
  strich: 'stelle', fehler: 'stelle', luecke: 'stelle', nachholen: 'stelle',
  fader: 'finger', hand: 'finger', balken: 'finger', daumen: 'finger', neu: 'finger', pfeil: 'finger', doppel: 'finger', shift: 'finger', heben: 'finger', kontur: 'finger',
  anschlag: 'taste', klang: 'taste', rand: 'taste', spur: 'taste',
  kombo: 'stufe', rohr: 'stufe', rettung: 'stufe', gerettet: 'stufe', nachklang: 'stufe',
  serie: 'lauf', bestwert: 'lauf', serieende: 'lauf', pads: 'lauf',
  hut: 'schlag', klatsch: 'schlag', akkord: 'schlag', becken: 'schlag',
  genau: 'note', weich: 'note', griff: 'note', verpasst: 'note',
  ring: 'takt', kappe: 'takt', einsatz: 'takt', zahlen: 'takt', taktvor: 'takt'
}

export function liesAntworten(roh) {
  const saetze = Object.create(null)
  for (const z of roh.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = /^([a-z_]+):\s*(.+)$/.exec(z.trim())
    if (m) saetze[m[1]] = m[2]
  }
  return saetze
}

export class Gerade {
  /** schon ist der persönliche Satz kern.einmal. In zeiten stehen
   * nur die letzten sechs Einblendungen, keine Buchstaben. */
  constructor({ bus, uhr, saetze, schon = new Set(), zeiten = [], jetzt = () => uhr.jetzt(),
    wand = () => Date.now() / 1000, frei = () => true, zeige = () => {}, sichere = () => {},
    tafel, raum, anzeige, takt, sanft, schild, kombo }) {
    Object.assign(this, { uhr, jetzt, wand, frei, zeige, sichere, zeiten, schon, tafel })
    this.ring = Array.from({ length: PLAETZE }, () => ({ ding: null, zeit: -Infinity, neu: false }))
    this.nr = 0; this.dinge = Object.create(null); this.zuletzt = -Infinity; this.pauseAb = null
    for (const [id, satz] of Object.entries(saetze)) {
      const name = 'hilfe/' + id
      this.dinge[id] = { id, satz, name, gruppe: GRUPPE[id] ?? id, fehler: DANEBEN.has(id),
        gewicht: DEUTLICH.has(id) ? 5 : LEISE.has(id) ? -5 : 0,
        neu: !schon.has(name), ab: 0, zuletzt: -Infinity, wert: null, detail: null }
    }
    // Ein auf die nächste Eins gelegter Ton gehört erst dann ins Gedächtnis.
    this.plan = Array.from({ length: 64 }, () => ({ id: null, schlag: 0, wert: null }))
    this.anzahl = 0; this.wartet = null; this.sichtbar = null; this.moment = ''
    beobachte(this, { bus, raum, anzeige, takt, sanft, schild, kombo })
  }

  /** Sofort am Pult oder erst am Ohr. Keine Kopie des Busereignisses. */
  amOhr(id, schlag, wert = null) {
    if (this.pauseAb !== null || !this.dinge[id]) return
    if (schlag == null || !this.uhr?.schlagAmOhr || schlag <= this.uhr.schlagAmOhr()) return this.sah(id, wert)
    if (this.anzahl === this.plan.length) return
    const p = this.plan[this.anzahl++]; p.id = id; p.schlag = schlag; p.wert = wert
  }
  #faellig() {
    if (!this.anzahl) return
    const s = this.uhr.schlagAmOhr()
    for (let i = this.anzahl - 1; i >= 0; i--) {
      const p = this.plan[i]; if (p.schlag > s) continue
      this.sah(p.id, p.wert); p.wert = null
      this.plan[i] = this.plan[--this.anzahl]; this.plan[this.anzahl] = p
    }
  }

  sah(id, wert = null, detail = null) {
    const d = this.dinge[id]
    if (!d || this.pauseAb !== null) return
    const t = this.jetzt(), neu = d.neu
    // Ein heller Finger, der mehrere Bilder lang stehen bleibt, ist ein Zeichen.
    if (!neu && t - d.zuletzt < .12 && d.wert === wert) return
    if (neu) { this.schon.add(d.name); d.neu = false }
    d.zuletzt = t; d.wert = wert; d.detail = detail
    const r = this.ring[this.nr++ % PLAETZE]
    r.ding = d; r.zeit = t; r.neu = neu
    if (neu && !SCHUTZ.has(this.moment) && (!this.wartet || this.wartet.zeit < t || this.#rang(r) >= this.#rang(this.wartet))) this.wartet = r
  }

  /** Ein gelöster Zustand darf noch unten stehen, aber nicht mehr führen. */
  erledigt(id) {
    const d = this.dinge[id]; if (!d) return
    d.ab = this.nr
    if (this.wartet?.ding === d) this.wartet = null
  }
  #rang(r) { return (r.neu ? 80 : 0) + (r.ding.fehler ? 32 : 0) + r.ding.gewicht }
  hand() {
    const t = this.zuletzt = this.jetzt()
    // Kombo und Lernweg melden denselben Anschlag vor dem eigenen Hörer.
    if (this.wartet && this.wartet.zeit < t) this.wartet = null
    this.#weg()
  }
  wechsel(moment) { this.moment = moment; this.wartet = null; this.#weg() }
  #weg() { if (this.sichtbar) { this.sichtbar = null; this.zeige(null) } }
  pause(an) {
    if (an) {
      if (this.pauseAb != null) return
      this.#faellig(); this.pauseAb = this.jetzt(); this.wartet = null; this.#weg()
    } else this.pauseAb = null
  }
  /** Im vorhandenen 25-ms-Takt. Unterbrochene Hinweise nie nachholen. */
  tick() {
    if (this.pauseAb !== null) return
    this.#faellig(); this.spieler?.()
    if (!this.wartet && !this.sichtbar) return
    const t = this.jetzt()
    if (this.sichtbar && (t > this.bis || !this.frei())) this.#weg()
    const r = this.wartet
    if (!r || t - r.zeit <= DENKZEIT) return
    this.wartet = null
    if (t - r.zeit > 3 || this.zuletzt > r.zeit || SCHUTZ.has(this.moment) || !this.frei()) return
    const w = this.wand(), l = this.zeiten
    if (t - this.letzterSatz < ABSTAND || w - l.at(-1) < ABSTAND || l.length >= 6 && w - l.at(-6) < STUNDE) return
    this.letzterSatz = t
    if (l.length >= 6) l.shift()
    l.push(w); this.sichtbar = r.ding; this.bis = t + 5.5
    this.zeige(r.ding.satz); this.sichere()
  }

  /** Nur auf Nachfrage. Erst die letzten zehn Sekunden gewichten.
   * Die letzte Minute liefert die drei weiteren, verschiedenen Dinge.
   * Der letzte Stand je Zeichen überlebt selbst einen Ring voller Tasten. */
  frage(ersatz = 'strich') {
    if (this.pauseAb == null) this.#faellig()
    const t = this.pauseAb ?? this.jetzt()
    let oben = null, rang = -Infinity
    for (let i = this.nr - 1; i >= Math.max(0, this.nr - PLAETZE); i--) {
      const r = this.ring[i % PLAETZE], alter = t - r.zeit
      if (alter > FENSTER) break
      if (i < r.ding.ab) continue
      const gewicht = this.#rang(r) - alter
      if (gewicht > rang) { rang = gewicht; oben = r.ding }
    }
    oben ??= this.dinge[ersatz] ?? this.dinge.strich
    const aus = [oben], gruppen = new Set([oben.gruppe])
    const da = Object.values(this.dinge).filter(d => t - d.zuletzt <= VORHIN)
    da.sort((a, b) => b.zuletzt - a.zuletzt || b.fehler - a.fehler || b.gewicht - a.gewicht)
    for (const d of da) {
      if (gruppen.has(d.gruppe)) continue
      aus.push(d); gruppen.add(d.gruppe)
      if (aus.length === 4) break
    }
    return aus.map(({ id, satz, wert, detail }) => ({ id, satz, wert, detail }))
  }
}
