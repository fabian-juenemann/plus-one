/**
 * Was die Musik von der Kombo merkt. Jede Stufe hat ihre eigene Rolle, damit man sie mit geschlossenen Augen erkennt:
 *   1  Hi-Hats kommen leise herein, je länger die Serie läuft. Am Anfang ist die Platte allein
 *   2  Klatschen auf zwei und vier, dazu wächst ein trockenes Holz in die Lücken
 *   3  ein Akkord im Takt, Grundton, Quinte, Oktave, dessen Filter mit der Serie aufgeht, und alle vier Takte fliegt ein Schlag der Platte ins Echo
 *   4  zweimal der hohe Akkord, dann das Becken, drei Achtel um ein Sechzehntel versetzt. Das Echo der Platte bleibt leise stehen. Mit der Serie wächst eine leise Antwort
 * Die erste Runde gehört der neuen Stimme. Ältere Stimmen nehmen sich einen Takt zurück.
 * Bei langen Läufen wechseln die Plätze, nie die Zahl der Schläge. Ohne sichere Tonart
 * übernimmt ein kurzes Reiben dieselbe Figur. Der erste Schlag gehört der Platte.
 * 'kombo-an' schaltet die Stimmen ab. 'stufenklang' meldet der Tafel die wirklichen Einsätze.
 */
import { Regler, biquad } from './mischer.js'
const dB = x => 10 ** (x / 20)
/** Je Sechzehntel eines Takts die Stärke. Drei Fassungen, jede Platte bekommt die nächste. Die Eins und die Kick bleiben frei. */
export const MUSTER = {
  hat: [[0, 0, .9, 0, 0, .35, 1, 0, 0, 0, .9, .3, 0, .35, 1, 0], [0, .3, .8, .4, 0, .3, 1, .4, 0, .3, .8, .4, 0, .3, 1, .5], [0, 0, 1, .4, 0, 0, .8, 0, 0, .4, 1, 0, 0, 0, .8, .4]],
  holz: [[0, 0, 0, .8, 0, 0, .5, 0, 0, 0, 0, .8, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, .8, 0, .5, 0, 0, 0, 0, .8, 0], [0, 0, 0, .7, 0, 0, 0, .5, 0, 0, .8, 0, 0, 0, 0, 0]],
  klatsch: [[0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, .3], [0, 0, 0, 0, 1, 0, 0, .25, 0, 0, 0, 0, 1, 0, 0, 0]],
  stich: [[0, 0, 0, 1, 0, 0, .8, 0, 0, 0, 0, .9, 0, 0, .7, 0], [0, 0, 1, 0, 0, .8, 0, 0, 0, 0, 1, 0, 0, .7, 0, .6], [0, 0, 0, .9, 0, 0, 1, 0, 0, .7, 0, 0, 0, 0, .9, 0]],
  hoch: [[0, 0, 0, 0, 0, .8, 0, .65, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, .8, 0, .65, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .8, 0, .65, 0, 0]],
  ritt: [[0, 0, 0, 0, 0, 0, 0, 0, 0, .75, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .75, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .75]]
}
// Zwei weiche Schläge und der Rand des Beckens. Jeweils die drei freien Plätze eines
// Takts, gezählt in Sechzehnteln. Die letzte Zahl gehört dem Becken, auch als Auftakt.
// Auf der zweiten Platte bleiben neben dem tiefen Akkord nur fünf Plätze frei.
const WEGE = [
  [[5, 7, 9], [10, 13, 1], [1, 5, 15], [7, 13, 2], [2, 9, 15], [5, 10, 7]],
  [[7, 9, 11], [11, 14, 1], [1, 7, 14], [9, 14, 7], [1, 11, 9], [7, 14, 11]],
  [[11, 13, 15], [2, 7, 10], [5, 11, 1], [1, 7, 13], [2, 10, 15], [7, 13, 5]]
]
const FOLGE = [[0], [1], [2, 3], [4, 0, 5, 2]]
export const WENDE = [0, 8, 20, 36]
export function vier(nr, teil, takt) {
  const f = FOLGE[teil]
  return WEGE[nr % 3][f[(takt % f.length + f.length) % f.length]]
}

/** Schreibzeit wie in Kombo, ohne Lesen, Rettung oder Warten. Auch wenn der Raum
 * eine verlorene Stufe noch hält, hört die Figur schon auf die nächste gute Hand. */
export class Lauf {
  constructor() { this.sekunden = 0; this.teil = 0; this.letzte = null; this.wartet = false }
  pause() { this.letzte = null }
  fehler() {
    if (!this.wartet) { this.teil = Math.max(0, this.teil - 1); this.sekunden = WENDE[this.teil] }
    this.wartet = true; this.pause()
  }
  taste(e) {
    if (e.geschenkt || e.still || e.erster === false || !Number.isFinite(e.t)) return
    if (!e.richtig) { this.fehler(); return }
    this.wartet = false
    const d = this.letzte === null ? 0 : e.t - this.letzte
    this.letzte = e.t
    if (d > 0 && d < 5000) this.sekunden += Math.min(d, 2500) / 1000
    if (this.sekunden + 1e-6 >= WENDE[this.teil + 1]) this.teil++
  }
}
// Die bisherigen Taktleistungen für den Abgleich behalten, sonst hebt die Messung die wenigen Schläge und die Zeichen der Serie an.
const gewicht = n => n === 'hoch' ? 4 : n === 'ritt' ? 4.48 : MUSTER[n][0].reduce((a, x) => a + x * x, 0)
/** In welchen der acht Takte der Akkord spielt. Durchgehend hat man ihn nach vier Takten gelernt und hört weg. */
const STICH_IN = [1, 1, 1, 0, 1, 1, 1, 1], BOGEN = 32
/**
 * Ab welcher Stufe, wie laut in Dezibel, wie weit außen, und wo sie im Drop spielt: true überall, 'rollen' erst nach den ersten Takten, false gar nicht.
 * hoehen: so viel Dezibel gegen die Höhen der Platte, wie sie gerade klingt (hoehen() unten), sonst wäre dasselbe Blech auf einer dunklen Platte viel zu hell. laut: so viel Dezibel gegen die ganze Platte, über einen Takt gemittelt. pegel gilt, solange nichts gemessen ist.
 */
export const SCHICHTEN = {
  hat: { ab: 1, pegel: -14, hoehen: -7, weit: .25, drop: false }, klatsch: { ab: 2, pegel: -13, laut: -15, weit: .12, drop: true }, holz: { ab: 2, pegel: -11, weit: .45, drop: true },
  stich: { ab: 3, pegel: -13.5, laut: -12.7, weit: .3, drop: 'rollen' }, hoch: { ab: 4, pegel: -13, laut: -11.2, weit: .5, drop: 'rollen' }, ritt: { ab: 4, pegel: -12, hoehen: -5.3, weit: .2, drop: false }
}
const TON = { stich: 57, hoch: 69 } // auf dieser Note sind die Akkorde gerechnet (MIDI), gespielt werden sie höchstens sechs Halbtöne daneben
/** Echo der Platte: Stärke des Wurfs, und was auf Stufe 4 stehen bleibt */
const WURF = .34, STEHT = .08
const LEISER = { housegarden: -2, waterbridge: -1, barn: -4 }, SPIELT = new Set(['ankommen', 'groove', 'klein', 'drop', 'rollen', 'uebergang'])


/** Wie viel Höhen in einem Stück Ton stecken: mittlere Leistung der zweiten Differenz. Grob, aber für Blech und Platte dasselbe Maß. */
export function hoehen(d, von = 0, bis = d.length) { let e = 0; for (let i = Math.max(2, von); i < bis; i++) { const x = d[i] - 2 * d[i - 1] + d[i - 2]; e += x * x } return e / Math.max(1, bis - von) }
const IMDROP = 5 // Der Drop selbst ist rund 5 dB lauter, das Holz geht mit. Was gegen die Platte gemessen wird, geht von selbst mit

export class Kombolagen {
  /** @param {{ctx, uhr, bus, mischer, klang?}} o */
  constructor({ ctx, uhr, bus, mischer, klang = null }) {
    Object.assign(this, { ctx, uhr, mischer, klang, bus }); this.stufe = 1; this.gipfel = 1; this.moment = null; this.nr = 0; this.fahrt = 0; this.bogen = 0; this.wurfAb = 0; this.stand = { stufe: 1, anteil: 0 }; this.wuchs = 0; this.lauf = new Lauf(); this.probeAb = -Infinity; this.atem = -Infinity; this.sicher = false; this.an = true
    const g = w => { const k = ctx.createGain(); k.gain.value = w; return k }
    this.aus = g(1)
    const oben = this.aus.connect(biquad(ctx, 'highpass', 205)).connect(biquad(ctx, 'highpass', 205))
    if (mischer.pult?.schichten) mischer.pult.schichten(oben, mischer.summe)
    else oben.connect(mischer.summe)
    this.haupt = new Regler(this.aus.gain, uhr, { wert: 1 })
    this.filter = biquad(ctx, 'lowpass', 9000); this.filter.connect(this.aus); this.hell = new Regler(this.filter.frequency, uhr, { exp: true, wert: 9000 })
    this.schicht = Object.fromEntries(Object.entries(SCHICHTEN).map(([n, s]) => { const k = g(0), vor = g(1); vor.connect(k); k.connect(n === 'stich' || n === 'hoch' ? this.filter : this.aus); if (n === 'klatsch') this.klatschAus = k; return [n, { ...s, laut_: s.laut, name: n, knoten: vor, platz: new Regler(vor.gain, uhr, { wert: 1 }), laut: new Regler(k.gain, uhr, { wert: 0 }), an: false, bis: 0 }] }))
    this.klaenge = { hat: [0, 1, 2].map(i => this.#blech(.05, 90, 11 + i)), holz: [620, 720, 540].map((f, i) => this.#wisch(f, 21 + i, { sek: .07, eng: .95, an: .003, ab: 75 })) /* Klopfen auf eine Kiste, ohne Tonhöhe. Zwei krumme Töne klangen in vier von vier blinden Hörproben nach Wassertropfen */, klatsch: [0, 1, 2].map(i => this.#haende(31 + i)), stich: [0, 1].map(i => this.#akkord(TON.stich, .34, 9, 71 + i)), hoch: [0, 1].map(i => this.#akkord(TON.hoch, .3, 5, 81 + i, .02)), ritt: [0, 1].map(i => this.#blech(.3, 11, 41 + i)) }
    this.filz = {
      stich: [522, 620].map((f, i) => this.#wisch(f, 111 + i, { sek: .235, eng: .971, an: .009, ab: 15 })),
      hoch: [1510, 1790].map((f, i) => this.#wisch(f, 121 + i, { sek: .16, eng: .948, an: .007, ab: 22 }))
    }
    // Nur die Hände in den gemeinsamen kurzen Raum.
    if (ctx.createConvolver) { const zu = g(.35), r = ctx.createConvolver(); r.normalize = true; r.buffer = this.#puffer(.28, 53, (d, sr, n, z) => { let v = 0; for (let i = 0; i < n; i++) { v += (z() - v) * .28; d[i] = v * Math.exp(-i / sr * 16) } }); this.klatschAus.connect(zu); zu.connect(r).connect(this.aus) }
    // Leistung der Höhen je Schicht bei voller Lautstärke, über einen Takt bei 130 Schlägen
    this.eigen = Object.fromEntries(['hat', 'ritt'].map(n => { const d = this.klaenge[n][0].getChannelData(0); return [n, hoehen(d) * d.length * gewicht(n) / (ctx.sampleRate * 240 / 130)] })); this.takt = Object.fromEntries(['klatsch', 'stich', 'hoch'].map(n => { const d = this.klaenge[n][0].getChannelData(0); let e = 0; for (const x of d) e += x * x; return [n, e * gewicht(n) / (ctx.sampleRate * 240 / 130)] }))
    this.pegel = {}; this.platte = null; this.ganz = null; this.messAb = 0; this.probe = new Float32Array(1024)
    this.ohr = mischer.kanaele.map(k => { if (!ctx.createAnalyser) return null; const o = ctx.createAnalyser(); o.fftSize = 1024; for (const n of ['schlagzeug', 'rest']) k.deck.spur[n]?.connect(o); return o })
    // Das Echo nimmt nur, was über der Kick liegt: die Spur „rest“ der Platte, die vorn läuft
    const hoch = biquad(ctx, 'highpass', 480), tief = biquad(ctx, 'lowpass', 4200), zeit = ctx.createDelay(1), rund = g(.45); this.zeit = zeit.delayTime
    this.wurf = mischer.kanaele.map(k => { const w = g(0); k.deck.spur.rest.connect(w); w.connect(hoch); return new Regler(w.gain, uhr, { wert: 0 }) }); hoch.connect(tief).connect(zeit).connect(this.aus); zeit.connect(rund).connect(hoch)
    bus.hoere('uebergang', e => this.#echozeit(e.schlag))
    bus.hoere('radio', e => this.#echozeit(e.schlag))
    bus.hoere('raumstufe', e => this.#stufe(e)); bus.hoere('stueck-an', ({ stueck, schlag }) => {
      this.nrAlt = this.nr++; this.#echozeit(schlag ?? uhr.schlagGeplant())
      const art = stueck?.tonart; this.sicherAlt = this.sicher; this.neuAb = schlag ?? -Infinity // angekündigt wird früher als getauscht: Bis dahin klingt die Kombo in der Tonart der alten Platte
      this.sicher = stueck ? Number.isFinite(art?.grund) && art.sicher >= .1 : Number.isFinite(klang?.tonart)
    })
    bus.hoere('kombo-stand', e => { this.stand = e; if (e.rettung && this.stufe === 4) this.lauf.fehler() })
    for (const n of ['pause', 'weiter', 'zeile-neu']) bus.hoere(n, () => this.lauf.pause())
    bus.hoere('taste', e => {
      const anfang = this.anfang
      if (anfang && e.richtig && !e.still && !e.geschenkt && uhr.schlagAmOhr() >= anfang.ab) {
        anfang.zahl++
        if (anfang.zahl === 1 || anfang.zahl % 4 === 0) {
          const s = uhr.naechster(.25, .04)
          if (anfang.zahl >= 12) { this.anfang = null; this.fahrt = this.bogen = s }
          this.#stelle(s, 1)
        }
      }
      if (!this.an || this.stufe !== 4 || this.stand.rettung || this.stand.stufe !== 4) return
      // Das eine Loch im Faden darf die eben gespielte Figur nicht
      // zurücksetzen, auch wenn dieser Hörer vor dem Kern an der Reihe ist.
      if (!e.richtig && this.stand.fluss) { this.lauf.pause(); return }
      this.lauf.taste(e)
    })
    bus.hoere('raumserie', e => this.#serie(e))
    bus.hoere('kombo-an', e => { this.an = e.an; this.lauf.pause(); if (!this.an) { this.probeAb = -Infinity; this.atem = -Infinity } })
    bus.hoere('moment', e => {
      // Während der freien Zeit gehört der ganze Klang der Aufnahme. Die Kombo bleibt erhalten.
      const ende = e.bogen === 'plattenende' && e.raum === 'globe' && e.nach === 'groove'
      this.anfang = ende && !e.art ? { ab: e.schlag, zahl: 0 } : null
      this.moment = ende && e.art ? 'auslauf' : e.nach
      if (SPIELT.has(this.moment) && this.moment !== 'rollen') this.bogen = this.fahrt = e.schlag
      if (!SPIELT.has(this.moment)) this.probeAb = this.atem = -Infinity
      if (this.moment === 'drop') this.eins = e.schlag
      this.hofDrop = this.moment === 'drop' && e.raum === 'elise-yard' && !e.vier && e.art !== 'frei' && !e.taktmodus
      if (e.raum) this.haupt.auf(dB(LEISER[e.raum] ?? 0), e.schlag)
      this.#stelle(e.schlag, ende ? 0 : SPIELT.has(e.nach) ? 4 : e.nach === 'halt' ? 0 : 2)
      if (ende && e.art === 'auslauf') for (const w of this.wurf) w.auf(0, e.schlag)
    })
  }
  /** Hört an der laufenden Platte mit, gemittelt über rund acht Schläge. Einmal je Takt geht das Blech weich auf die Lautstärke, die sie gerade verträgt: Dieselbe Platte ist im Intro oft viel dunkler als nach dem Drop. */
  #miss(jetzt) {
    const o = this.ohr[this.mischer.aktiv]; if (!o?.getFloatTimeDomainData) return; o.getFloatTimeDomainData(this.probe); const x = hoehen(this.probe); this.platte = this.platte === null ? x : this.platte + (x - this.platte) * .008; let e = 0; for (const y of this.probe) e += y * y; e /= this.probe.length; this.ganz = this.ganz === null ? e : this.ganz + (e - this.ganz) * .008
    if (!(this.platte > 0) || jetzt < this.messAb) return; this.messAb = Math.floor(jetzt / 4) * 4 + 4
    for (const n of ['hat', 'ritt']) { const s = this.schicht[n]; this.pegel[n] = Math.max(-30, Math.min(-6, s.hoehen + 10 * Math.log10(this.platte / this.eigen[n]))); if (s.an && s.seit <= jetzt) s.laut.folge(dB(this.pegel[n]), .8) }
    for (const n of ['klatsch', 'stich', 'hoch']) { const s = this.schicht[n]; this.pegel[n] = Math.max(-30, Math.min(0, s.laut_ + 10 * Math.log10(this.ganz / this.takt[n]))); if (s.an && s.seit <= jetzt) s.laut.folge(dB(this.pegel[n]), .8) }
  }
  #echozeit(schlag) {
    // Punktierte Achtel. Die Uhr kennt beim Anstoß schon die ganze
    // Treppe. Eine neue Fahrt ersetzt nur den noch kommenden Teil.
    this.zeit.cancelScheduledValues(this.uhr.zeitFuer(schlag))
    for (const s of [schlag, ...(this.uhr.wechselNach?.(schlag) ?? [])]) {
      this.zeit.setTargetAtTime(45 / this.uhr.bpmBei(s), Math.max(this.ctx.currentTime, this.uhr.zeitFuer(s)), .1)
    }
  }

  // Klänge, selbst gerechnet
  #puffer(sek, saat, fn) { const r = this.ctx.sampleRate, n = Math.round(sek * r), b = this.ctx.createBuffer(1, n, r); let s = saat * 7919; const z = () => (s = s * 16807 % 2147483647) / 1073741823.5 - 1, d = b.getChannelData(0); fn(d, r, n, z); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); for (let i = 0; i < n; i++) d[i] *= .7 / m * Math.min(1, (n - 1 - i) / (r * .008)); return b }
  /** Hi-Hat und Becken: Rauschen und krumme Teiltöne, zweimal von den Tiefen befreit. */
  #blech(sek, ab, saat) { return this.#puffer(sek, saat, (d, r, n, z) => { const f = Array.from({ length: 9 }, (_, i) => 4200 * (1 + i * .31 + .06 * z())), p = f.map(() => z() * 3); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / r; let x = z() * .8; for (let k = 0; k < 9; k++) x += Math.sin(6.28318 * f[k] * t + p[k]) / 6; const h = x - a; a += h * .55; const g = h - b; b += g * .4; d[i] = g * Math.min(1, t / .0006) * Math.exp(-t * ab) } }) }
  /** Wischen, wie ein Besen auf dem Fell: Rauschen um eine Mitte, weich angesetzt, kein Ton. Als hohes Holz klang die Gegenstimme nach Spielmenü. */
  #wisch(f, saat, { sek = .13, eng = .86, an = .006, ab = 42 } = {}) { return this.#puffer(sek, saat, (d, r, n, z) => { const w = 6.28318 * f / r, a = 2 * eng * Math.cos(w); let y = 0, y2 = 0; for (let i = 0; i < n; i++) { const t = i / r, x = z() + a * y - eng * eng * y2; y2 = y; y = x; d[i] = x * Math.min(1, t / an) * Math.exp(-t * ab) } const h = i => Math.min(1, i / r / an) * Math.exp(-i / r * ab); let m = 0, g = 0; for (let i = 0; i < n; i++) { m += d[i]; g += h(i) } for (let i = 0; i < n; i++) d[i] -= m / g * h(i) /* kein Gleichanteil */ }) }

  /** Viele Hände kurz nacheinander: vier Einsätze in 24 Millisekunden, dann der Raum. */
  #haende(saat) { return this.#puffer(.2, saat, (d, r, n, z) => { const an = [0, .009 + .003 * z(), .017, .024], w = 6.28318 * 1110 / r, a = 2 * .9 * Math.cos(w); let y = 0, y2 = 0, tief = 0; for (let i = 0; i < n; i++) { const t = i / r; let h = 0; for (const [j, x] of an.entries()) if (t >= x) h = Math.max(h, Math.exp(-(t - x) * (j < 3 ? 280 : 22)) * (j < 3 ? .58 : .94)); const x = z() + a * y - .81 * y2; y2 = y; y = x; tief += (x - tief) * .06; d[i] = (x - tief) * h } }) }
  /** Kurzer Akkord aus Grundton, Quinte und Oktave. Die oberen Teiltöne gehen zuerst aus, wie bei einem Filter, der zufällt. */
  #akkord(note, sek, ab, saat, an = .004) { return this.#puffer(sek, saat, (d, r, n, z) => {
    const f0 = 440 * 2 ** ((note - 69) / 12); for (const [halb, l] of [[0, 1], [7, .5], [12, .28]]) { const f = f0 * 2 ** (halb / 12), K = Math.min(5, Math.floor(3200 / f)); for (let k = 1; k <= K; k++) { const w = 6.28318 * f * k / r, c = 2 * Math.cos(w), p = z() * 3; let x = Math.sin(p), x1 = Math.sin(p - w), h = l / (k * k); const q = Math.exp(-(ab + 3.2 * k) / r); for (let i = 0; i < n; i++) { d[i] += x * h; h *= q; const y = c * x - x1; x1 = x; x = y } } }
    for (let i = 0; i < Math.min(n, an * r); i++) d[i] *= i / (an * r)
  }) }

  /** Beim Bestwert schweigt das Beiwerk einen Takt, bei einer Marke nur zwei Schläge.
   * Wer aus der Serie fällt, hört den letzten Nachklang. Keine Fanfare und kein Griff in die Platte. */
  #serie({ art, schlag }) {
    if (art === 'ende') { this.lauf.fehler(); return }
    if (!this.an || !['groove', 'klein', 'ankommen', 'rollen'].includes(this.moment) || !['bestwert', 'marke'].includes(art)) return
    const jetzt = this.uhr.schlagGeplant()
    const ab = schlag >= jetzt + .5 ? schlag : Math.ceil((jetzt + .5) / 4) * 4, bis = ab + (art === 'bestwert' ? 4 : 2)
    this.atemBis = ab === this.atem ? Math.max(this.atemBis, bis) : bis; this.atem = ab // eine Marke auf derselben Eins kürzt den Bestwert nicht
  }
  #stufe({ stufe, von, schlag, neu, gipfel = stufe }) {
    this.gipfel = gipfel
    if (stufe < 4 && von === 4) this.lauf.fehler()
    this.stufe = stufe; this.#stelle(schlag, gipfel > 4 ? .12 : stufe > von ? 0 : 8)
    if (stufe >= 3 && von < 3) { this.fahrt = schlag; this.wurfAb = Math.floor(schlag / 16) * 16 + 15 }
    const frei = this.an && neu && stufe > von && SPIELT.has(this.moment) && this.moment !== 'drop'
    this.probeAb = frei ? schlag : -Infinity
    if (frei && stufe === 4 && this.steht) { const w = this.wurf[this.mischer.aktiv]; w.auf(0, schlag); w.auf(STEHT, schlag + 4, 2) }
    for (const s of Object.values(this.schicht)) {
      const weg = frei && s.ab < stufe
      s.platz.auf(weg ? dB(-6) : 1, schlag)
      if (weg) s.platz.auf(1, schlag + 4, .125)
    }
  }
  /** Jede Schicht dorthin, wo sie bei dieser Stufe in diesem Moment hingehört. dauer in Schlägen, aber nur beim Leiserwerden: Dazu kommt sie immer genau auf dem Schlag. */
  #stelle(schlag, dauer) {
    const verdient = this.an && this.gipfel <= 4 ? this.stufe : 0
    const stufe = this.anfang ? Math.min(verdient, this.anfang.zahl ? 1 + Math.floor(this.anfang.zahl / 4) : 0) : verdient
    const drop = this.moment === 'drop' || this.moment === 'rollen', spielt = s => !drop || s.drop === true || (s.drop === 'rollen' && this.moment === 'rollen'), plus = s => drop && s.laut_ == null ? IMDROP : 0, lauter = drop !== this.imDrop; this.imDrop = drop
    for (const s of Object.values(this.schicht)) {
      const an = SPIELT.has(this.moment) && stufe >= s.ab && spielt(s); if (an === s.an) { if (an && lauter && s.drop && s.laut_ == null) s.laut.auf(dB(s.pegel + plus(s)), schlag); continue } s.an = an
      if (an) { s.seit = schlag; s.laut.auf(dB((this.pegel[s.name] ?? s.pegel) + plus(s)), schlag); s.bis = Math.ceil(schlag * 4 - 1e-6) / 4; s.ende = null } else { s.laut.auf(0, schlag, dauer); s.ende = schlag + dauer }
    }
    const steht = stufe >= 4 && ['groove', 'rollen', 'ankommen'].includes(this.moment); if (steht !== this.steht) { this.steht = steht; this.wurf.forEach((w, i) => w.auf(steht && i === this.mischer.aktiv ? STEHT : 0, schlag, this.gipfel > 4 ? .12 : 2)) }
  }
  /** Wie stark dieses Sechzehntel spielt: das Muster, dazu der Bogen über acht Takte und ein wenig Hand, kein Schlag ist genau wie der andere. */
  #kraft(s, m, i, schlag) {
    const im = ((schlag - this.bogen) % BOGEN + BOGEN) % BOGEN, takt = Math.floor(im / 4), n = (i % 16 + 16) % 16
    const zeigt = schlag >= this.probeAb && schlag < this.probeAb + 4
    if (this.eins != null && schlag >= this.eins && schlag < this.eins + 1) return 0
    if (!zeigt && (im >= BOGEN - 2 || this.stufe === 4 && this.lauf.sekunden >= 60 && takt === 7)) return 0
    if (!zeigt && schlag >= this.atem && schlag < this.atemBis && s.name !== 'klatsch') return 0
    let k = m[n]
    // Im Hof antworten zuerst die Dielen. Das Holz der Kombo tritt im zweiten Takt leise hinzu.
    if (this.hofDrop && s.name === 'holz' && !zeigt && schlag >= this.eins && schlag < this.eins + 8) {
      k *= schlag < this.eins + 4 ? 0 : .5
    }
    if (s.name === 'stich' && !STICH_IN[takt] && !zeigt || s.name === 'holz' && takt % 4 === 3) k = 0
    if (s.name === 'hoch' || s.name === 'ritt') {
      // Nur an der Taktgrenze wechseln. Sonst kann die zweite Hälfte noch einmal antworten.
      const runde = Math.floor(schlag / 4)
      if (runde !== this.vierTakt) { this.vierTakt = runde; this.teil = this.lauf.teil }
      const [a, b, rand] = vier(this.#platte(schlag), this.teil, runde)
      k = s.name === 'ritt' ? (n === rand ? .75 : 0) : n === a ? .8 : n === b ? .65 : 0
    }
    // Vor dem Sprung ziehen sich die offenen Hats auf die letzte Lücke zusammen.
    if (s.name === 'hat' && this.stand.zug > 0) k *= n % 4 === 2 ? 1 : 1 - this.stand.zug
    return k * this.#reif(s) * (takt < 6 ? .92 : .92 + .2 * (im - 24) / 7) * (1 + .13 * Math.sin(i * 12.9898))
  }
  /** Bis zum Tausch gilt das Muster der alten Platte, sonst spielt ein Takt beide. */
  #platte(schlag) { return schlag < (this.neuAb ?? -Infinity) ? this.nrAlt : this.nr }
  /** Zwischen den Stufen wächst die Schicht der laufenden Stufe mit der Serie: auf 1 die Hi-Hats, auf 2 das Holz. */
  #reif(s) { return s.name === 'hat' ? (this.stufe > 1 ? 1 : this.wuchs < .3 ? 0 : .35 + .65 * (this.wuchs - .3) / .7) : s.name === 'holz' ? (this.stufe > 2 ? 1 : .3 + .7 * this.wuchs) : 1 }
  #klang(name, i, schlag, staerke, s) {
    const { ctx } = this, frueh = schlag < (this.neuAb ?? -Infinity) && !!this.klang?.vorher, sicher = frueh ? !!this.sicherAlt : this.sicher, platte = frueh ? this.klang.vorher : this.klang, l = !sicher && this.filz[name] || this.klaenge[name], q = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); q.buffer = l[i % l.length]; const T = sicher && TON[name], tonart = platte?.tonart ?? 9; q.playbackRate.value = T ? 2 ** ((((tonart - T) % 12 + 18) % 12 - 6) / 12) * (platte?.fein ?? 1) * (platte?.tempo ? this.uhr.bpmBei(schlag) / platte.tempo : 1) /* zieht das Tempo an, steigt die Platte mit */ : 1 + .05 * Math.sin(i * 2.3); g.gain.value = staerke * (!sicher && this.filz[name] ? (name === 'stich' ? 1.57 : 1.22) : 1); p.pan.value = s.weit * (i % 3 - 1)
    q.connect(g).connect(p).connect(s.knoten); q.start(Math.max(ctx.currentTime, this.uhr.zeitFuer(schlag))); q.onended = () => { q.disconnect(); g.disconnect(); p.disconnect() }
    if (s.ab === this.stufe && schlag >= this.probeAb && schlag < this.probeAb + 4) {
      this.bus.sende('stufenklang', { stufe: this.stufe, schlag, zeit: this.uhr.zeitFuer(schlag), rolle: name })
    }
  }
  /** Etwa 40 mal je Sekunde. Geht hier etwas schief, schweigen die Schichten, und das Spiel läuft weiter. */
  tick() { if (this.kaputt) return; try { this.#tick() } catch (e) { this.kaputt = true; this.haupt.auf(0, this.uhr.schlagGeplant()); console.warn('Klang der Kombo aus:', e.message) } }
  #tick() {
    const jetzt = this.uhr.schlagGeplant(), voraus = jetzt + .5; this.#miss(jetzt)
    // Hinauf sofort, hinunter in acht Schlägen: Nach einem Fehler klingt es aus, es bricht nicht ab
    const st = this.stand, soll = !this.an ? 0 : st.stufe > this.stufe ? 1 : st.stufe === this.stufe ? Math.max(st.anteil, st.serie?.warm ?? 0) : 0, d = Math.max(0, Math.min(1, jetzt - (this.zuletzt ?? jetzt))); this.zuletzt = jetzt; this.wuchs = soll >= this.wuchs ? soll : Math.max(soll, this.wuchs - d / 8)
    for (const s of Object.values(this.schicht)) {
      if (!s.an && !(s.ende > s.bis)) continue
      if (s.bis < jetzt - .25) s.bis = Math.ceil(jetzt * 4) / 4 // nach einem Hänger nicht nachholen, sonst knallt alles auf einmal
      for (; s.bis < voraus && (s.an || s.bis < s.ende); s.bis += .25) { const i = Math.round(s.bis * 4), k = this.#kraft(s, MUSTER[s.name][this.#platte(s.bis) % 3], i, s.bis); if (k) this.#klang(s.name, i, s.bis, k, s) }
    }
    if (this.anfang || this.gipfel > 4 || this.stufe < 3 || !this.an || !SPIELT.has(this.moment) || this.moment === 'drop') return
    // Der Filter geht mit dem Bogen auf und fällt auf der Eins wieder zu, der Wurf kommt auf dem letzten Schlag von vier Takten
    if (this.fahrt < jetzt - BOGEN) this.fahrt += Math.floor((jetzt - this.fahrt) / BOGEN) * BOGEN; if (this.fahrt < voraus) { this.hell.auf(870, this.fahrt, .25); this.hell.auf(this.stufe > 3 ? 3150 : 1850 + 2050 * this.wuchs, this.fahrt + 8, 22); this.fahrt += BOGEN }
    if (this.wurfAb < jetzt - .25) this.wurfAb = Math.floor(jetzt / 16) * 16 + 15 + (jetzt % 16 > 14.75 ? 16 : 0)
    if (this.wurfAb < voraus) { const w = this.wurf[this.mischer.aktiv], s = this.wurfAb; if (this.moment !== 'uebergang' && !(s >= this.probeAb && s < this.probeAb + 4) && !(s >= this.atem && s < this.atemBis)) { w.auf(WURF, s); w.auf(this.steht ? STEHT : 0, s + .75, .2) } this.wurfAb += this.stufe >= 4 ? 8 : 16 }
  }
}
