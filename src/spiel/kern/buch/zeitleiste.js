/**
 * Die Zeitleiste einer Nacht: wann was war, nie was da stand. Damit lässt sich hinterher sagen, ob jemand geschrieben, zugehört oder gewartet hat.
 * Je Zeile Beginn, erste Taste, Ende, Länge, Moment, Platte und Raum, dazu Pausen, Fenster, Drops. Nur lokal im Spielstand, eine Datei je Nacht.
 * Jede Sekunde gehört zu genau einer Art, zusammen ergeben sie die ganze Nacht. Zeiten in Sekunden seit Beginn, zahlen ist die Summe je Art.
 */
/** Eine längere Lücke zwischen zwei Tasten ist kein Schreiben mehr. */
export const LUECKE = 5
/** schreibt: Tasten fallen. liegt: Eine Zeile steht da, seit über fünf Sekunden keine Taste, er hört also zu oder ist woanders. ohne: Es steht keine Zeile da, er wartet auf uns. weg: Ein anderes Fenster ist vorn. */
export const ARTEN = ['schreibt', 'liegt', 'ohne', 'takt', 'buch', 'pause', 'weg', 'zuhoeren']
const zahl = (x, sonst) => Number.isFinite(x) ? x : sonst, r = x => Math.round(x * 10) / 10
/** Dateiname im Spielstand, aus dem Beginn der Nacht. Passt zu dem, was der Server annimmt. */
export const dateiname = von => { const d = new Date(von), z = x => String(x).padStart(2, '0'); return `zeitleiste-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}` }

export class Zeitleiste {
  /**
   * @param {{bus, wann?:()=>number, raum?:string, vorn?:()=>boolean, takt?:()=>boolean, roh?:object|null, von?:number}} o
   * wann: Millisekunden seit 1970. vorn: Ist das Spiel das Fenster im Vordergrund? takt: Läuft gerade der Takt-Modus? roh: dieselbe Nacht nach einem Neuladen
   */
  constructor({ bus, wann = Date.now, raum = 'kstreet', vorn = () => true, takt = () => false, roh = null, von = wann() }) {
    Object.assign(this, { wann, raum, takt }); this.istVorn = vorn; const alt = roh && typeof roh === 'object' && Array.isArray(roh.ablauf) && Number.isFinite(roh.von) ? structuredClone(roh) : null
    this.von = alt?.von ?? von; this.ablauf = alt?.ablauf ?? []; this.zahlen = Object.fromEntries(ARTEN.map(a => [a, Math.max(0, zahl(alt?.zahlen?.[a], 0))])); this.moment = null; this.platte = null; /** @type {object|null} die offene Zeile */ this.zeile = null; this.offen = { pause: null, weg: null, buch: null, takt: null }
    this.stand = this.letzte = wann(); this.ablauf.push({ art: alt ? 'neu geladen' : 'beginn', ab: this.#t(), raum })
    bus.hoere('moment', e => { this.#zaehle(); this.moment = e.nach; if (e.nach === 'drop') this.ablauf.push({ art: 'drop', ab: this.#t(), raum: this.raum, platte: this.platte }) })
    bus.hoere('stueck-an', e => { this.platte = e.stueck?.id ?? null; if (!e.wieder) this.ablauf.push({ art: 'platte', ab: this.#t(), id: this.platte }) }); bus.hoere('raum', e => { this.raum = e.raum; this.ablauf.push({ art: 'raum', ab: this.#t(), raum: e.raum }) })
    bus.hoere('plattenzeit', e => this.#strecke('zuhoeren', e.an))
    bus.hoere('zeile-neu', z => this.#neu(z)); bus.hoere('taste', e => this.#taste(e)); bus.hoere('zeile', () => this.#fertig()); bus.hoere('takt-taste', () => this.#zaehle())
  }
  #t(ms = this.wann()) { return r((ms - this.von) / 1000) }
  /** Schreibt die Zeit seit dem letzten Mal der Art gut, die bis eben galt. taste: Gerade fiel eine, eine kurze Lücke davor war also Schreiben. */
  #zaehle(taste = false) {
    const jetzt = this.wann(), d = Math.max(0, jetzt - this.stand) / 1000; this.stand = jetzt; const z = this.zahlen, o = this.offen
    if (o.pause) z.pause += d; else if (o.weg) z.weg += d; else if (o.buch) z.buch += d; else if (o.takt) z.takt += d; else if (o.zuhoeren) z.zuhoeren += d; else if (!this.zeile) z.ohne += d
    else { // Erst die nächste Taste zeigt, ob eine Lücke Schreiben war. Bis dahin zählt sie als offen
      this.schwebt = (this.schwebt ?? 0) + d; if (taste || this.schwebt > LUECKE) { z[this.schwebt > LUECKE ? 'liegt' : 'schreibt'] += this.schwebt; this.schwebt = 0; if (!taste) this.lang = true; else this.lang = false } else if (this.lang) { z.liegt += this.schwebt; this.schwebt = 0 }
    }
  }
  /** Was noch in der Schwebe ist, war kein Schreiben: Die Zeile ging zu, eine Pause kam, oder es wurde etwas aufgeschlagen. */
  #loese() { if (this.schwebt) this.zahlen.liegt += this.schwebt; this.schwebt = 0; this.lang = false }
  #neu(z) {
    this.#zaehle(); this.#loese(); this.#schreib(null); if (!z) return
    this.zeile = { art: z.klopfen ? 'klopfen' : z.probe ? 'probe' : 'zeile', ab: this.#t(), erste: null, ende: null, zeichen: [...(z.text ?? '')].length, geschenkt: z.geschenkt?.length ?? 0, richtig: 0, fehler: 0, moment: this.moment, platte: this.platte, raum: this.raum, vorn: this.istVorn(), luecken: [] }; this.letzte = null
  }
  #taste(e) {
    const z = this.zeile; if (!z || e.geschenkt || e.still && e.richtig) return; const jetzt = this.wann(); this.#zaehle(true); z.erste ??= this.#t(jetzt); if (this.letzte !== null && jetzt - this.letzte > LUECKE * 1000) z.luecken.push([this.#t(this.letzte), r((jetzt - this.letzte) / 1000)]); this.letzte = jetzt; if (e.richtig) z.richtig++; else if (e.erster) z.fehler++
  }
  #fertig() { this.#zaehle(true); this.#schreib(this.#t()) }
  /** Legt die offene Zeile ab. ende null: Sie wurde nicht zu Ende geschrieben. */
  #schreib(ende) { const z = this.zeile; if (!z) return; this.zeile = null; this.schwebt = 0; this.lang = false; if (!z.luecken.length) delete z.luecken; this.ablauf.push({ ...z, ende, ...(ende === null ? { bis: this.#t() } : {}) }) }
  #strecke(name, an) { if (!!this.offen[name] === an) return; this.#zaehle(); if (an) { this.#loese(); this.offen[name] = { art: name, ab: this.#t() } } else { this.ablauf.push({ ...this.offen[name], bis: this.#t() }); this.offen[name] = null; this.letzte = this.wann() } }
  pause(an) { this.#strecke('pause', an) }
  buch(an) { this.#strecke('buch', an) }
  /** Rund einmal in der Sekunde rufen, und wenn das Fenster den Vordergrund verliert oder bekommt. */
  tick() { this.#strecke('weg', !this.istVorn()); if (this.zeile && this.offen.weg) this.zeile.vorn = false; this.#strecke('takt', this.takt()); this.#zaehle() }

  /** Sekunden je Art und das, was im Nachtbuch steht: am Pult ist alles außer Pause und fremdem Fenster. */
  bilanz() { this.#zaehle(); const z = { ...this.zahlen }; if (this.schwebt) z.liegt += this.schwebt; return { ...Object.fromEntries(ARTEN.map(a => [a, r(z[a])])), amPult: r(z.schreibt + z.liegt + z.ohne + z.takt + z.buch + z.zuhoeren) } }
  alsJSON() { const { amPult, ...zahlen } = this.bilanz(), offen = Object.values(this.offen).filter(Boolean).map(o => ({ ...o, bis: this.#t() })), z = this.zeile; return { v: 1, von: this.von, bis: this.wann(), zahlen, ablauf: [...this.ablauf, ...(z ? [{ ...z, bis: this.#t() }] : []), ...offen] } }
  get name() { return dateiname(this.von) }
}
