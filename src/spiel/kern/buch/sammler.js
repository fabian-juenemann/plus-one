/**
 * Schreibt die laufende Nacht mit: aus den Ereignissen der Tafel und des Takts wird eine Seite fürs Nachtbuch. Hört nur zu und ändert nichts.
 * alsJSON() ist klein genug, um nach jeder Zeile gespeichert zu werden. So geht bei einem Absturz höchstens eine Zeile verloren.
 */
import { tasteFuer } from '../lernen/tastatur.js'
import { ANNAHME, lichter, nachtlichter, sauber } from './lichter.js'

const PAUSE = 5000, STOCKEN = 2500 // Längere Lücken sind keine Zeit am Pult, kürzere zählen höchstens so viel
const r = (x, n = 3) => Math.round(x * 10 ** n) / 10 ** n, leise = l => { if (l.length < 6) return null; const x = l.map(Math.log), m = x.reduce((a, b) => a + b, 0) / x.length; return Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length) }
const klein = z => z.toLowerCase() === z || z === 'ß' ? z : z.toLowerCase()

export class Sammler {
  /**
   * @param {{bus, wann?:()=>number, mass?:object|null, weg?:()=>string|null, bekannt?:(k:string)=>number, raum?:string, roh?:object|null}} o wann: Millisekunden seit 1970. mass: massstab() der letzten Nächte. bekannt: wie oft diese Taste vor heute dran war. roh: dieselbe Nacht nach einem Neuladen
   */
  constructor({ bus, wann = Date.now, mass = null, weg = () => null, bekannt = () => 0, raum = 'kstreet', roh = null }) {
    Object.assign(this, { bus, wann, mass, weg, bekannt, raum }); const jetzt = wann()
    this.n = { v: 1, von: jetzt, bis: jetzt, anschlaege: 0, richtig: 0, amPult: 0, zeit: 0, zeichen: 0, laengste: 0, zeilen: 0, saubere: 0, platten: [], tasten: {}, neu: [], raeume: [], drop: null, zeile: null, takt: { noten: 0, treffer: 0, genau: 0, runden: 0 }, gleich: [], /* Sekunden je Art aus der Zeitleiste */ dabei: null, /* alsJSON() der Kombo, das Spiel trägt es ein */ kombo: null, ...(roh && typeof roh === 'object' ? structuredClone(roh) : {}) }
    this.platte = this.n.laeuft ?? null; delete this.n.laeuft; this.lauf = this.n.lauf ?? 0; delete this.n.lauf; this.letzte = null; this.moment = null; this.bogen = this.n.bogen?.nach && Array.isArray(this.n.bogen.zeilen) ? this.n.bogen : null; delete this.n.bogen; this.offen = null
    this.gewaehlt = null; bus.hoere('platte-gewaehlt', e => { this.gewaehlt = e.stueck.id }); bus.hoere('stueck-an', e => { if (!e.wieder || !this.platte && e.raum !== 'hof') this.#platte(e.stueck, e.raum) }); bus.hoere('raum', e => { this.raum = e.raum; this.#betritt() }); bus.hoere('moment', e => this.#moment(e))
    bus.hoere('zeile-neu', z => { this.offen = !z || z.klopfen ? null : { text: z.text, n: 0, fehler: 0, neu: 0, ms: [], geschenkt: 0, probe: !!z.probe, aufbau: this.moment === 'aufbau' } })
    bus.hoere('taste', e => this.#taste(e)); bus.hoere('zeile', e => this.#zeile(e)); bus.hoere('zeichen-neu', e => { for (const z of e.zeichen ?? []) if (!this.n.neu.includes(z)) this.n.neu.push(z) })
    bus.hoere('takt-taste', e => this.#zeit(e.zeit * 1000, 'takt')); bus.hoere('takt-note', e => this.#note(e)); bus.hoere('takt-nachtrag', e => this.#note(e)); bus.hoere('takt-runde', () => { this.n.takt.runden++ })
  }
  /** Abstand zum letzten Anschlag. Tafel und Takt haben verschiedene Uhren, darum zählt nur der Abstand innerhalb derselben. */
  #zeit(t, uhr = 'tafel') { const d = this.letzte?.uhr === uhr && t >= this.letzte.t ? t - this.letzte.t : null; this.letzte = { t, uhr }; this.n.bis = this.wann(); if (d !== null && d < PAUSE) this.n.amPult += d; return d }

  /** @param {string} [raum] Hinter der Tür läuft die Platte des nächsten Raums schon, bevor wir darin stehen. Sie gehört dorthin, der Raum selbst zählt erst mit dem Drop. */
  #platte(s, raum = this.raum) {
    if (!s) return
    // Der letzte Anschlag kann den Tausch noch im selben Zeilenereignis auslösen.
    if (this.offen?.fertig) this.#zeile(this.offen)
    this.#fertig(); this.platte = { id: s.id, titel: s.titel, kuenstler: s.kuenstler ?? '', raum, um: this.wann(), zeilen: [], finger: {}, takt: { noten: 0, treffer: 0 }, drop: false, ...(this.gewaehlt === s.id ? { gewaehlt: true } : {}) }; this.gewaehlt = null
    if (raum === this.raum) this.#betritt()
  }
  #betritt() { if (!this.n.raeume.some(x => x.raum === this.raum)) this.n.raeume.push({ raum: this.raum, um: this.wann() }) }
  /** Der Maßstab. In der ersten Nacht sind es die ersten 200 Anschläge von heute, und was davor lief, wird danach noch einmal gerechnet. */
  #mass(ab = 200) {
    const n = this.n; if (this.mass ?? n.mass) return this.mass ?? n.mass; if (n.anschlaege < ab) return null; n.mass = { genau: r(n.richtig / n.anschlaege), tempo: r(this.tempo, 1), gleich: r(this.gleich ?? ANNAHME.gleich) }
    for (const p of n.platten) if (p.roh) { const l = lichter(p.roh, n.mass); p.lichter = l?.lichter ?? null; p.quellen = l?.quellen ?? {}; delete p.roh } return n.mass
  }
  get tempo() { return this.n.zeit > 0 ? this.n.zeichen * 60000 / this.n.zeit : ANNAHME.tempo }
  get gleich() { const g = this.n.gleich; return g.length ? g.reduce((a, x) => a + x, 0) / g.length : null }
  /** Die Platte ist vorbei: Lichter ausrechnen, nur das Ergebnis behalten. */
  #fertig() {
    const p = this.platte; if (!p) return; this.#bogenZu(); this.platte = null; if (!p.zeilen.length && !p.takt.noten) return; const m = this.#mass(), l = lichter(p, m)
    const { id, titel, kuenstler, raum, um } = p, e = { id, titel, kuenstler, raum, um, lichter: l?.lichter ?? null, quellen: l?.quellen ?? {}, ...(p.gewaehlt ? { gewaehlt: true } : {}), ...(p.takt.noten ? { takt: p.takt } : {}), ...(m ? {} : { roh: { zeilen: p.zeilen, finger: p.finger, takt: p.takt } }) }; this.n.platten.push(e); this.bus.sende('platte-lichter', { nr: this.n.platten.length, titel, lichter: e.lichter })
  }

  #taste(e) {
    if (!this.offen) return
    if (e.richtig && e.neu > 0 && e.neu === this.offen.text?.length) this.offen.fertig = true
    if (e.geschenkt) { this.offen.geschenkt++; return }
    const n = this.n, d = this.#zeit(e.t); if (d !== null && d < PAUSE && !this.offen.probe) n.zeit += Math.min(d, STOCKEN)
    if (!this.offen.probe && e.richtig && (e.erster || !e.still)) n.zeichen++; if (e.still && !e.richtig || !e.erster) return
    const k = klein(e.soll), ok = e.richtig, o = this.offen; /* still und richtig: der Buchstabe nach einem ausgelassenen. Er ist wirklich getippt, der Fehler steht schon auf dem ausgelassenen */ n.anschlaege++; o.n++; const t = n.tasten[k] ??= [0, 0, 0, 0]; t[0]++; if (this.bekannt(k) + t[0] < 40) o.neu++
    const f = tasteFuer(e.soll)?.finger; if (f != null && this.platte) { const x = this.platte.finger[f] ??= [0, 0]; x[0]++; if (ok) x[1]++ }
    if (!ok) { o.fehler++; this.lauf = 0; o.gestoert = true; return }
    n.richtig++; t[1]++; if (++this.lauf > n.laengste) n.laengste = this.lauf
    if (d !== null && d < STOCKEN && !o.gestoert && o.n > 1) { o.ms.push(d); t[2] += d; t[3]++ } o.gestoert = !!e.still // die nachgemeldeten Buchstaben haben keine eigene Zeit
  }
  #zeile(e) {
    const o = this.offen; this.offen = null; if (!o || o.probe || !o.n) return; const n = this.n, g = leise(o.ms), z = { n: o.n, fehler: o.fehler, neu: r(o.neu / o.n), tempo: o.ms.length ? r(60000 * o.ms.length / o.ms.reduce((a, b) => a + b, 0), 1) : null, gleich: g && r(g), aufbau: o.aufbau }
    n.zeilen++; if (!o.fehler) n.saubere++; if (g) { n.gleich.push(r(g)); if (n.gleich.length > 60) n.gleich.shift() }
    this.platte?.zeilen.push(z); if (this.bogen && (z.aufbau || this.bogen.nach)) this.bogen.zeilen.push(z)
    if (!o.fehler) { // Die Zeile der Nacht: ganz sauber, möglichst selbst geschrieben, gleichmäßig, ein richtiger Satz
      const text = e.text, eigen = o.n / (o.n + o.geschenkt), worte = text.split(' ').length; if (worte >= 3 && text.length >= 14) { const wert = r(.45 * Math.min(1, text.length / 48) + .3 * eigen + .25 * Math.min(1, .3 / Math.max(.1, g ?? .6))); if (!n.zeile || wert >= n.zeile.wert) n.zeile = { text, wert, um: this.wann(), raum: this.raum } }
    }
  }
  #note(e) {
    if (e.art === 'messen' || e.dabei === false) return; const n = this.n.takt, gut = e.guete === 'genau' || e.guete === 'weich', p = this.platte, zahl = e.anzahl ?? 1; n.noten += zahl; if (gut) n.treffer++; if (e.guete === 'genau') n.genau++
    if (p) { p.takt.noten += zahl; if (gut) p.takt.treffer++; const f = e.guete === 'verpasst' ? null : tasteFuer(e.zeichen)?.finger; if (f != null) { const x = p.finger[f] ??= [0, 0]; x[0]++; if (gut) x[1]++ } }
    if (this.bogen && (e.art === 'wirbel' || this.bogen.nach)) { this.bogen.noten += zahl; if (gut) this.bogen.treffer++ }
  }
  #moment(e) {
    this.moment = e.nach; if (e.nach === 'aufbau') { this.#bogenZu(); this.bogen = { zeilen: [], noten: 0, treffer: 0, nach: false } }
    if (e.nach === 'drop' && this.bogen) { Object.assign(this.bogen, { nach: true, um: this.wann(), raum: e.raum === 'weg' ? this.raum : e.raum ?? this.raum, id: this.platte?.id, titel: this.platte?.titel }) }
    if (this.bogen?.nach && !['drop', 'rollen'].includes(e.nach)) this.#bogenZu()
  }
  /** Der Drop der Nacht: wie gut der Aufbau war, der hineinführte, und wie es danach weiterlief. */
  #bogenZu() {
    const b = this.bogen; this.bogen = null; if (!b?.nach) return; const m = this.#mass() ?? ANNAHME, vor = b.zeilen.filter(z => z.aufbau), nach = b.zeilen.filter(z => !z.aufbau), w = l => l.reduce((a, z) => a + sauber(z, m) * z.n, 0) / l.reduce((a, z) => a + z.n, 0)
    const teile = [...(vor.length ? [[w(vor), .65]] : []), ...(nach.length ? [[w(nach), .35]] : []), ...(b.noten >= 8 ? [[b.treffer / b.noten, .65]] : [])]; if (!teile.length) return
    const wert = r(teile.reduce((a, [x, g]) => a + x * g, 0) / teile.reduce((a, [, g]) => a + g, 0)); if (!this.n.drop || wert >= this.n.drop.wert) this.n.drop = { wert, um: b.um, raum: b.raum, id: b.id ?? null, titel: b.titel ?? null }
  }
  /** Lichter der laufenden Platte, für die kleine Anzeige am Pult. null: noch zu früh. */
  jetzt() { return this.platte ? lichter(this.platte, this.#mass())?.lichter ?? null : null }

  /** Die laufende Nacht zum Speichern, ohne die angefangene Platte zu beenden. */
  alsJSON() { const { zeit, amPult, ...n } = this.n; return { ...n, zeit: Math.round(zeit), amPult: Math.round(amPult), weg: this.weg(), lauf: this.lauf, laeuft: this.platte, ...(this.bogen?.nach ? { bogen: this.bogen } : {}) } }
  /** Die Seite fürs Buch. Beendet die laufende Platte. */
  schliesse() {
    this.#bogenZu(); this.#fertig(); this.#mass(60); const n = this.n; for (const p of n.platten) delete p.roh; const { summe } = nachtlichter(n.platten), runde = x => Object.fromEntries(Object.entries(x).map(([k, [a, b, c, d]]) => [k, [a, b, d ? Math.round(c / d) : 0]]))
    return { v: 1, von: n.von, bis: n.bis, weg: this.weg(), ...(n.bilanz ? { bilanz: n.bilanz } : {}), anschlaege: n.anschlaege, genau: n.anschlaege ? r(n.richtig / n.anschlaege) : null, tempo: n.zeit > 0 ? r(this.tempo, 1) : null, gleich: this.gleich && r(this.gleich), minuten: n.dabei ? r(n.dabei.amPult / 60, 1) : r(n.amPult / 60000, 1), geschrieben: n.dabei ? r((n.dabei.schreibt + n.dabei.takt) / 60, 1) : null, laengste: n.laengste, zeilen: n.zeilen, saubere: n.saubere, lichter: summe, platten: n.platten, raeume: n.raeume, drop: n.drop, zeile: n.zeile, takt: n.takt, tasten: runde(n.tasten), neu: n.neu, ...(n.kombo ? { kombo: n.kombo } : {}) }
  }
}
