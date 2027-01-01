/**
 * Der Himmel über Barn: zwei Amseln, die sich antworten, ein Rotkehlchen, Laub, und weit weg die erste S-Bahn.
 * Er steht über einem, nicht vorn. Deshalb hat er eine eigene Raumantwort (raeume/barn/himmel.wav, links und rechts oben) und kommt weder aus der Anlage noch aus der Menge.
 * Schon auf dem Gang zu Barn singt der erste Vogel, dumpf durch die Tür, und die Tür wird heller, je weiter man schreibt.
 * Gesungen wird in einzelnen Strophen mit Pausen, nie als Schleife.
 */
import { HEUTE } from '../kern/leben.js'
import { lies } from '../ladestrom.js'
import { entpacke } from './tonladen.js'
import { Regler } from './mischer.js'
import { Nachklang } from './umgebung.js'
const dB = x => 10 ** (x / 20), SATZ = 'barn/himmel'
/** Pegel je Moment in Dezibel: unter der Musik nur zu ahnen, im Break deutlich, am Ende bleibt er allein. */
const PEGEL = { ankommen: -9, groove: -11, klein: -5, break: 0, aufbau: -11, drop: -16, rollen: -11, uebergang: -5, ausklang: 0, ende: 0 }
/** Wer singt wo: Ort von links nach rechts, Pause danach in Sekunden, Lautstärke. Die zweite Amsel sitzt weiter weg. */
const SAENGER = [{ name: 'amsel', ort: -.85, pause: [2.2, 5.5], pegel: 0, oft: 1 }, { name: 'amsel_fern', ort: .9, pause: [2.8, 7], pegel: -5, oft: 1 }, { name: 'rotkehlchen', ort: .3, pause: [3, 8], pegel: -4, oft: .45 }]
const TUER = [520, 2400] // so weit offen ist die Tür am Anfang und am Ende des Gangs, in Hertz
const VORLAUF = .3, BLENDE = .03

export class Himmel {
  /** @param {{ctx, uhr, bus, klang, nah:AudioNode, ziel:AudioNode, hole?:(pfad:string)=>Promise<ArrayBuffer>, zufall?:()=>number}} o nah: Eingang für Nahes (menge.raus), ziel: hinter dem Raum (raumton.sum). `laut` gehört zu den Reglern der Lautstärke. */
  constructor({ ctx, uhr, bus, klang, nah, ziel, hole = async p => (await fetch(p)).arrayBuffer(), zufall = Math.random }) {
    Object.assign(this, { ctx, uhr, klang, nah, hole, zufall }); this.ort = null; this.betten = []; this.dran = null
    this.laut = ctx.createGain(); this.laut.connect(ziel)
    this.nachklang = new Nachklang(bus, uhr)
    bus.hoere('moment', e => this.#moment(e))
    bus.hoere('fortschritt', f => { if (this.ort === 'gang' && this.vorDerTuer) this.tuer.frequency.setTargetAtTime(TUER[0] * (TUER[1] / TUER[0]) ** f, ctx.currentTime, .4) })
  }
  /** Im Hintergrund laden, erst auf dem Weg zu Barn öffnen. */
  async voraus() {
    const plan = this.klang.ladeplan, url = 'raeume/barn/himmel.wav'
    if (!this.antwort) {
      this.vorlauf ??= Promise.all([
        this.klang.voraus(SATZ),
        lies(plan, url, 'bytes').then(b => entpacke(this.ctx, plan, url, b))
      ]).then(([, antwort]) => { this.antwort = antwort }, e => { this.vorlauf = null; throw e })
      await this.vorlauf
    }
    // Die Faltung entsteht vorab ohne Anschluss an den Ausgang.
    // Die Quellen starten weiterhin erst im bisherigen Moment.
    if (!this.vorbereitet) this.vorbereitet = await plan.schritt('Himmel/Faltung', () => this.#faltung(), { kosten: .25 })
  }
  #faltung() {
    const r = this.ctx.createConvolver()
    r.normalize = false
    r.buffer = this.antwort
    return r
  }
  entlade() {
    if (this.ort) return
    this.vorbereitet?.disconnect()
    this.vorbereitet = this.fertig = this.vorlauf = this.satz = this.antwort = this.ende = null
    this.klang.entlade(SATZ)
  }
  /** Lädt Klänge und Raumantwort einmal. Fehlt etwas, bleibt der Himmel still. */
  bereite() {
    return this.fertig ??= (async () => {
      const [satz, antwort] = await Promise.all([
        this.klang.lade(SATZ),
        this.antwort ?? this.hole('raeume/barn/himmel.wav').then(b => entpacke(this.ctx, this.klang.ladeplan, 'Himmel', b))
      ])
      this.satz = satz
      this.antwort = antwort
    })().catch(e => console.warn('Kein Himmel', e.message))
  }
  #moment({ nach, schlag, raum, ziel }) {
    // Beim Halt fehlt normalerweise die Raumkennung. Laub, Ferne und
    // die begonnene Strophe dürfen weiterlaufen, auch in der Webdemo.
    this.halt = nach === 'halt' && this.nachklang.bus.musikfluss && this.ort === 'barn' &&
      (raum == null || raum === 'barn')
    if (this.halt) return
    if (nach === 'gehen' && ziel === 'barn') { this.bereite(); this.#auf('gang', schlag); this.vorDerTuer = false; this.pegel.auf(dB(-6), schlag, 4); this.naechste = this.uhr.zeitFuer(schlag + 14); return } // erst geht hinter einem die Tür zu, dann hört man ihn
    if (nach === 'halt') { this.#zu(schlag); return }
    if (raum === 'weg' && this.ort === 'gang') { this.vorDerTuer = nach === 'aufbau'; return }
    if (raum !== 'barn' || nach === 'einlass') { this.#zu(schlag); return }
    this.bereite(); if (this.ort !== 'barn') { this.#auf('barn', schlag); this.naechste = this.uhr.zeitFuer(schlag + (nach === 'drop' ? 10 : 2)) }
    this.pegel.auf(dB(PEGEL[nach] ?? -13), schlag, nach === 'drop' ? .5 : 8)
    if (nach === 'break' && !this.bahnWar) { this.bahnWar = true; this.bahn = this.uhr.zeitFuer(schlag) + 5 }
    // Sieben Sekunden Anfahrt. Der letzte Regler ist nach 32 + 36 Schlägen unten.
    if (HEUTE) {
      if (nach === 'ausklang') { this.bahnWar = true; this.bahn = this.uhr.zeitFuer(schlag) + 16 }
      return
    }
    if (nach === 'ende') { this.bahnWar = true; this.bahn = this.uhr.zeitFuer(schlag + 68) - 7 }
    if (nach === 'ankommen') this.bahn = 0
  }
  /** Ein frischer Zug für diesen Ort: Quelle, Pegel, dann Tür oder Himmel. */
  #auf(ort, schlag) {
    this.#zu(schlag); this.ort = ort; this.bahn = 0
    const ein = this.ein = this.ctx.createGain(); ein.gain.value = 0; this.pegel = new Regler(ein.gain, this.uhr, { wert: 0 })
    if (ort === 'gang') { this.tuer = this.ctx.createBiquadFilter(); this.tuer.type = 'lowpass'; this.tuer.Q.value = -3; this.tuer.frequency.value = TUER[0]; ein.connect(this.tuer).connect(this.nah); this.ende = [this.tuer] }
    else this.ende = null // die Raumantwort kommt dazu, sobald sie geladen ist
  }
  /** Erst verstummt die Quelle, dann klingt der Raum aus, dann wird abgebaut. */
  #zu(schlag) {
    if (!this.ort) return
    const { ein, ende, betten } = this, t = Math.max(this.uhr.zeitFuer(schlag), this.ctx.currentTime); this.ort = null; this.betten = []; this.bahn = 0
    this.pegel.auf(0, schlag, BLENDE * this.uhr.bpmBei(schlag) / 60)
    const uhr = this.ctx.createConstantSource(); uhr.offset.value = 0; uhr.connect(this.laut); uhr.start(); uhr.stop(t + BLENDE + .4)
    uhr.onended = () => { uhr.disconnect(); for (const q of betten) q.stop(); ein.disconnect(); for (const n of ende ?? []) n.disconnect() }
  }
  #raum() {
    if (this.ende || !this.antwort) return
    const r = this.vorbereitet ?? this.#faltung(); this.vorbereitet = null; this.ein.channelCount = 2; this.ein.channelCountMode = 'explicit'; this.ein.connect(r).connect(this.laut); this.ende = [r]
    for (const [name, nr, ort] of [['laub', 0, -.9], ['laub', 1, .9], ['ferne', 0, 0]]) this.#spiele(name, nr, this.ctx.currentTime, 0, { ort, schleife: true })
  }
  /** @returns {number} Länge in Sekunden, 0 wenn es den Klang nicht gibt */
  #spiele(name, nr, t, pegel, { ort = 0, schleife = false } = {}) {
    const l = this.satz.satz.wirkungen[name]; if (!l?.length) return 0; const k = this.satz.satz.klaenge[l[nr % l.length]], { ctx } = this
    const q = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); q.buffer = this.satz.ton; g.gain.value = dB((k.pegel ?? 0) + pegel); p.pan.value = ort
    q.connect(g).connect(p).connect(this.ein); q.onended = () => { q.disconnect(); g.disconnect(); p.disconnect() }
    if (schleife) { q.loop = true; q.loopStart = k.start; q.loopEnd = k.start + k.dauer; q.start(t, k.start + this.zufall() * k.dauer); this.betten.push(q) } else q.start(t, k.start, k.dauer)
    return k.dauer
  }
  pause(an) { this.nachklang.pause(an) }

  #wind(t) {
    const e = this.nachklang.faellig(0, .11)
    if (!e || this.ort !== 'barn' || this.klang.stumm) return
    // Die vorhandenen Blätter treten im Nachklang etwas hervor. Kein
    // zusätzlicher Vogel auf Einsatz, kein Neubeginn der Schleifen.
    const weit = ['sonne', 'schwebe', 'flut', 'sog'].includes(e.art)
    if (this.nachklang.moment === 'drop') {
      const ab = this.uhr.schlagFuer(t)
      this.pegel.auf(dB(PEGEL.drop + (weit ? 6 : 3.5) * e.kraft), ab, weit ? 2 : 4)
    }
    // Die nächste freie Strophe rückt höchstens nach hinten. Auch der
    // zweite Abend in Barn darf ohne die immer gleiche Antwort auskommen.
    this.naechste = Math.max(this.naechste, t + (weit ? 1.8 : 3.1))
    if (this.boe != null) this.boe = Math.max(this.boe, t + (weit ? 2.8 : 1.6))
  }
  tick() {
    if (!this.ort || !this.satz) return
    if (this.ort === 'barn') { this.#raum(); if (!this.ende) return }
    const t = this.ctx.currentTime
    // Eine schon erwartete Bahn nicht am Halt aufstauen und so
    // ungewollt zusammen mit der ersten Kick starten.
    if (this.bahn && t >= this.bahn) { this.#spiele('sbahn', 0, t, 0, { ort: -.4 }); this.bahn = 0 }
    if (this.halt) return
    if (this.nachklang.einsatz) this.#wind(t)
    // Die Bahn hat ihren eigenen Fahrplan. Frische Vogelstimmen und Böen
    // dürfen in einem bestätigten Drop bis hinter den Nachsatz warten.
    if (this.nachklang.moment === 'drop' && this.nachklang.einsatz) return
    if (this.ort === 'barn' && t >= (this.boe ??= t + 12)) { this.#spiele('boe', 0, t, -4 * this.zufall(), { ort: this.zufall() < .5 ? -.7 : .7 }); this.boe = t + 25 + 35 * this.zufall() }
    if (t + VORLAUF < this.naechste) return
    // Auf dem Gang hört man nur die eine Amsel. Draußen antwortet immer ein anderer als der, der gerade gesungen hat.
    const frei = SAENGER.filter(s => s !== this.dran); let z = this.zufall() * frei.reduce((a, s) => a + s.oft, 0)
    const wer = this.ort === 'gang' ? SAENGER[0] : frei.find(s => (z -= s.oft) <= 0) ?? frei[0]
    this.dran = wer; this.runden ??= {}; const nr = this.runden[wer.name] = (this.runden[wer.name] ?? Math.floor(this.zufall() * 9)) + 1
    const ab = Math.max(t, this.naechste), d = this.#spiele(wer.name, nr, ab, wer.pegel - 3 * this.zufall(), { ort: wer.ort }), [a, b] = wer.pause
    this.naechste = ab + d + (a + (b - a) * this.zufall()) * (this.ort === 'gang' ? this.vorDerTuer ? .8 : 1.6 : 1)
  }
}
