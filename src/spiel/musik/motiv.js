/**
 * Das Motiv im Drop kommt vom Spieler. Die letzten Wörter vor der Stille werden zu einer kurzen Figur:
 * die Finger geben die Töne, die Wortlängen den Rhythmus. Vorher hört man sie nie, danach kommt sie wieder.
 */
/** Einsätze in Sechzehnteln eines Takts. Die Eins gehört immer der Kick, die Figur antwortet. */
export const RHYTHMEN = [[3, 6, 10, 14], [2, 5, 8, 11, 14], [3, 6, 9, 14], [6, 9, 12, 14], [2, 6, 10, 11, 14], [3, 7, 10, 13]]
const LEITER = { moll: [0, 3, 5, 7, 10], dur: [0, 2, 4, 7, 9] }
/** Linker kleiner Finger ganz unten, rechter ganz oben. Die Daumen sind der Grundton. */
const HOEHE = [0, 1, 2, 3, 5, 5, 4, 5, 6, 7]

/**
 * @param {{finger:number, wort:number}[]} anschlaege die letzten Anschläge des Aufbaus, wort zählt die Wörter hoch
 * @returns {{pos:number, stufe:number, kraft:number}[]} pos in Sechzehnteln über zwei Takte (0 bis 31), stufe in Leiterstufen
 */
export function baueMotiv(anschlaege) {
  const a = anschlaege.slice(-14); if (a.length < 4) return []
  const worte = new Map(); for (const x of a) worte.set(x.wort, (worte.get(x.wort) ?? 0) + 1)
  const summe = [...worte.values()].reduce((s, n, i) => s + n * (i + 2), 0), r = RHYTHMEN[summe % RHYTHMEN.length], n = r.length
  // Gleichmäßig über die getippten Finger verteilt, damit die ganze Zeile in der Figur steckt
  const roh = r.map((_, i) => HOEHE[a[Math.floor(i * a.length / n)].finger] ?? 3)
  const toene = []; for (const h of roh) { let t = h; const vor = toene.at(-1); if (vor != null) { while (t - vor > 3) t -= 2; while (vor - t > 3) t += 2; if (toene.length > 1 && t === vor && toene.at(-2) === vor) t += t > 4 ? -1 : 1 } toene.push(t) }
  if (new Set(toene).size < 2) toene[1] += 2
  // Frage und Antwort: der erste Takt bleibt offen auf der Quinte, der zweite geht heim
  const frage = r.map((p, i) => ({ pos: p, stufe: i === n - 1 ? 3 : toene[i], kraft: i === 0 ? 1 : .82 }))
  const antwort = r.map((p, i) => ({ pos: 16 + p, stufe: i === n - 1 ? 0 : i === n - 2 ? Math.min(toene[i], 2) : toene[i], kraft: i === 0 ? 1 : .82 }))
  return [...frage, ...antwort]
}
export const halbton = (stufe, skala) => { const l = LEITER[skala] ?? LEITER.moll; return l[((stufe % 5) + 5) % 5] + 12 * Math.floor(stufe / 5) }

/** Welche Rolle das Motiv im Drop bekommt, je nachdem, was die Platte selbst zu sagen hat. rest: wie laut ihre Melodiespur dort gegen Schlagzeug und Bass steht (dB), tonal: 0 Geräusch bis 1 Töne. platz: so weit tritt die Platte zurück. */
/** Schalter: false heißt wie bis Bau 2, das eigene Motiv führt jeden Drop. */
const PLATTE_DARF_FUEHREN = true
/** Ein Schlag für den Bass und den Blick, danach die Antwort. */
export const ANTWORT = true
export function rolle({ rest = -20, tonal = 0, sicher = 1 } = {}) {
  if (PLATTE_DARF_FUEHREN && rest > -8 && tonal >= .4) return sicher < .1 && rest > -3 ? { rolle: 'schlagwerk', platz: 0 } : { rolle: 'antwortet', platz: 0 } // Sie hat eine eigene Melodie, dann führt sie
  return { rolle: 'fuehrt', platz: rest > -8 ? -4 : -7 }
}
export class Motiv {
  /** @param {{bus, uhr, klang}} o klang.note(rolle, ton, schlag, o) spielt */
  constructor({ bus, uhr, klang }) {
    Object.assign(this, { bus, uhr, klang }); this.antwort = ANTWORT
    bus.hoere('motiv-an', ({ an }) => { this.antwort = !!an })
    bus.hoere('stueck-an', ({ stueck }) => { this.unsicher = !(Number.isFinite(stueck?.tonart?.grund) && stueck.tonart.sicher >= .1) })
    this.rolle = 'fuehrt'; this.erstes = null; this.finger = []; this.wort = 0; this.noten = []; this.an = false; this.sammelt = false
    if (bus.musikfluss) {
      this.offenesWort = []
      bus.hoere('zeile-neu', z => {
        this.offenesWort = []
        this.probe = !!(z?.klopfen || z?.hinweis || z?.probe || z?.messen || z?.wahl || z?.art === 'nachtbuch')
      })
      bus.hoere('wort', e => this.#wort(e))
    }
    bus.hoere('taste', e => {
      if (!this.sammelt) return
      if (bus.musikfluss) {
        if (e.richtig && e.erster && !e.still && !e.geschenkt && !e.maustaste &&
            Number.isInteger(e.finger) && e.finger >= 0 && e.finger < 10 && /\S/.test(e.zeichen))
          this.offenesWort.push(e.finger)
        return
      }
      if (e.richtig && !e.geschenkt && !e.still && e.zeichen !== ' ') {
        if (e.imWort === 0) this.wort++
        this.finger.push({ finger: e.finger, wort: this.wort })
        if (this.finger.length > 40) this.finger.shift()
      }
    })
    bus.hoere('moment', e => {
      if (e.nach === 'aufbau') { this.finger = []; this.sammelt = true } else if (e.nach === 'halt') this.sammelt = false
      if (bus.musikfluss) {
        if (e.nach === 'aufbau') {
          this.offenesWort = []; this.wort = 0; this.gerufen = false
          this.sammelt = e.raum !== 'weg' && !e.taktmodus
        } else {
          this.sammelt = false
          if (e.nach !== 'halt' && e.nach !== 'drop') this.finger = []
        }
      }
      if (e.nach === 'drop') {
        this.noten = baueMotiv(this.finger); this.von = e.schlag; this.nr = 0; this.an = this.noten.length > 0
        if (bus.musikfluss) {
          this.einsaetze = this.#ausschnitt(e.schlag)
          this.finger = [] // Auch ein zweiter Drop hat seinen eigenen Aufbau.
        }
        if (this.an && !this.erstes && e.raum !== 'weg') this.erstes = this.noten
        if (this.an) bus.sende('motiv', { schlag: e.schlag, noten: this.noten, spielt: (takt, imTakt) => !!this.#platz(takt, imTakt) })
      }
      else if (e.nach !== 'rollen') this.an = false
      if (e.nach === 'ausklang' && this.erstes) this.heim = { ab: Math.ceil(e.schlag / 4) * 4 + 32, nr: 0 }; else if (!['ausklang', 'ende'].includes(e.nach)) this.heim = null
    })
  }
  #wort(e) {
    const finger = this.offenesWort
    this.offenesWort = []
    // Auch ein geschenktes Zeichen zählt im Text als richtig. Wir wollen
    // für jeden Platz einen einzelnen, beim ersten Versuch gelungenen Griff.
    if (!this.sammelt || this.probe || !e.sauber || !finger.length || finger.length !== e.bis - e.von) return
    this.wort++
    for (const f of finger) this.finger.push({ finger: f, wort: this.wort })
    this.finger = this.finger.slice(-40)
    if (!this.gerufen && this.bereit && e.rest > 0 && !e.wirkung?.length) {
      this.gerufen = true
      this.bus.sende('aufbauwort', { schlag: this.uhr.naechster(.25, .055), rechts: finger.at(-1) >= 5 })
    }
  }

  #ausschnitt(schlag) {
    const aus = new Map()
    if (!this.noten.length) return aus
    const d = this.klang.mischer?.vorn?.deck, p = d?.stueck?.pegelJeTakt
    const t = Math.floor(d?.taktBei?.(schlag) ?? -1)
    // Dort, wo die übrige Aufnahme die Trommel erreicht, bleiben wir
    // beim Holz. Es zählt die laufende Stelle der Aufnahme.
    const dicht = [t, t + 1].some(i => Number.isFinite(p?.rest?.[i]) &&
      Number.isFinite(p.schlagzeug?.[i]) && p.rest[i] >= p.schlagzeug[i] - 1)
    const hand = this.finger.slice(-14).map(e => e.finger < 5 ? -1 : 1)
    const linksRechts = hand.some(h => h !== hand[0])
    const frage = this.noten.filter(n => n.pos >= 4 && n.pos < 16)
    const antwort = this.noten.filter(n => n.pos >= 16)
    const ort = hand.at(-1) * .31
    // Nur bereits erspielte Stellen der Figur. Die Eins bleibt frei.
    aus.set(frage[0].pos, { pan: hand[0] * .31, holz: true })
    if (!dicht && hand.length >= 8) aus.set(frage.at(-1).pos, { pan: ort, holz: true })
    if (!dicht && linksRechts) aus.set(antwort[0].pos, { pan: -ort, holz: !!this.unsicher })
    aus.set(antwort.at(-1).pos, { pan: linksRechts ? -ort : ort, holz: dicht || !!this.unsicher })
    return aus
  }

  /** Reicht das Getippte für ein Motiv? */
  get bereit() { return this.finger.length >= 4 }
  /**
   * Acht Takte vorn. Danach alle acht Takte die ganze Figur, dazwischen leise nur ihr Schwanz: jeden vierten Takt die drei
   * letzten Töne, eine Sechzehntel später. Ganz verschwinden darf die Idee nicht, das fiel beim blinden Hören als Loch auf.
   * @returns {{pegel:number, echo:number, spaet:number}|null}
   */
  #platz(takt, imTakt) {
    if (this.bus.musikfluss) return this.einsaetze?.get(takt * 16 + imTakt) ?? null
    if (this.antwort && takt === 0 && imTakt < 4) return null
    const rolle = this.rolle
    if (rolle === 'antwortet') return takt % 4 === 3 ? { pegel: takt < 8 ? -5 : -8, echo: .4, spaet: 0 } : null // Nur jeder vierte Takt, wo die Phrase der Platte Luft holt
    if (rolle === 'schlagwerk') return takt < 8 || takt % 8 < 2 ? { pegel: -4, echo: .12, spaet: 0 } : null
    if (takt < 8) return { pegel: 0, echo: .26, spaet: 0 }
    if (takt % 8 < 2) return { pegel: -5, echo: .26, spaet: 0 }
    return takt % 4 === 3 && imTakt >= 6 ? { pegel: -10, echo: .42, spaet: .25 } : null
  }
  /**
   * Am Ende der Nacht kommt die Figur aus dem ersten Drop noch einmal, die man ganz am Anfang selbst geschrieben hat: erst nur ihr Rhythmus, zweimal, ganz leise. Dann die Töne, in der Tonart der letzten Platte, halb so schnell und jedes Mal leiser.
   */
  #kehrtHeim() {
    const h = this.heim, voraus = this.uhr.schlagGeplant() + .5
    for (;;) {
      const L = this.erstes.length, runde = Math.floor(h.nr / L); if (runde >= 6) { this.heim = null; return } const n = this.erstes[h.nr % L], s = h.ab + (runde < 2 ? runde * 8 + n.pos / 4 : 16 + (runde - 2) * 24 + n.pos / 2); if (s > voraus) return
      h.nr++; if (s < voraus - 1) continue; if (h.nr === 1) this.bus.sende('motiv-heim', { schlag: h.ab })
      if (runde < 2 || this.antwort && this.unsicher) this.klang.rolle?.('holz', s, { staerke: (runde < 2 ? .5 + .2 * runde : .5 * .72 ** (runde - 2)) * n.kraft, echo: .2, hell: .3, pan: n.pos % 2 ? .3 : -.3 })
      else this.klang.note('glanz', 62, halbton(n.stufe, this.klang.skala), s, { pegel: -1 - 2 * (runde - 2) + 20 * Math.log10(n.kraft), echo: .42, hell: .3, pan: n.pos % 2 ? .22 : -.22 })
    }
  }
  tick() {
    if (this.heim) this.#kehrtHeim()
    if (!this.an) return; const voraus = this.uhr.schlagGeplant() + .5
    for (;;) {
      if (this.bus.musikfluss && this.nr >= this.noten.length) return
      const n = this.noten[this.nr % this.noten.length], runde = Math.floor(this.nr / this.noten.length), s = this.von + runde * 8 + n.pos / 4; if (s > voraus) return
      this.nr++; if (s < voraus - 1) continue // nach einem Hänger nicht nachholen
      const wie = this.#platz(runde * 2 + (n.pos >> 4), n.pos % 16); if (!wie) continue
      if (this.bus.musikfluss) {
        if (wie.holz) this.klang.rolle?.(n.pos < 16 ? 'holz' : 'korn', s, {
          staerke: .38 * n.kraft, hell: .31 + .04 * n.stufe, pan: wie.pan, echo: .05 })
        else this.klang.note('glanz', 62, halbton(n.stufe, this.klang.skala), s, {
          pegel: -8 + 20 * Math.log10(n.kraft), pan: wie.pan, echo: .08, hell: .4 })
        continue
      }
      if (this.antwort && this.unsicher) {
        // Der Rhythmus der Wörter trägt auch ohne die hohen verdoppelten Töne.
        this.klang.rolle?.(n.pos < 16 ? 'holz' : 'korn', s + wie.spaet, {
          staerke: .82 * 10 ** (wie.pegel / 20) * n.kraft, echo: .12, hell: .31 + .04 * n.stufe, pan: n.pos % 2 ? .16 : -.16 })
        continue
      }
      if (this.rolle === 'schlagwerk') { this.klang.rolle?.('holz', s, { staerke: 10 ** ((6 + wie.pegel) / 20) * n.kraft, echo: wie.echo, hell: .6, pan: n.pos % 2 ? .3 : -.3 }); continue }
      // Beide Hälften in derselben Lage. Die Oktave gehört nur noch zur alten Fassung.
      const hoch = !this.antwort && runde % 4 >= 2 && n.pos >= 22 ? 12 : 0, ton = halbton(n.stufe, this.klang.skala) + hoch, wann = s + wie.spaet
      this.klang.note('glanz', 62, ton, wann, { pegel: (this.antwort ? -1 : 9) + wie.pegel + 20 * Math.log10(n.kraft), echo: wie.echo, pan: (n.pos % 2 ? .22 : -.22) })
      this.klang.note('ton1', 50, ton, wann, { pegel: (this.antwort ? 2 : 5) + wie.pegel, echo: .08, hell: .75 })
    }
  }
}
