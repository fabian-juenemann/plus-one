import { lies } from '../ladestrom.js'
import { entpacke, einmal } from './tonladen.js'
import { schritt } from '../ladeplan.js'
/** Fingersatz wählt, Klang plant und mischt. */
import { erzeugeFingersatz, Hand, macheDruckpunkte, anstieg } from './fingersatz.js'

const dB = x => 10 ** (x / 20)
/** Druck öffnet den Klang. Am weitesten im Drop. */
/** Schalter: false lässt die Finger klingen wie bis Bau 2, immer zu. */
const DRUCK_WIRKT = true
const OFFEN = { ankommen: .5, groove: .62, klein: .7, break: .72, aufbau: .45, drop: 1, rollen: .85, uebergang: .5, ausklang: .55, ende: .4 }

export class Klang {
  /** @param {{ctx:BaseAudioContext, uhr, bus, mischer, pegel?:number}} o */
  constructor({ ctx, uhr, bus, mischer, pegel = 0, anschlag = true }) {
    Object.assign(this, { ctx, uhr, bus, mischer }); this.saetze = new Map(); this.laedt = new Map(); this.vorgemerkt = new Map(); this.frueher = new Map(); this.satz = null; this.moment = 'ankommen'; this.druck = 0; this.zeile = 0
    this.letzterPlatz = -1; this.stimmen = 0; this.tonart = 9; this.cent = 0; this.skala = 'moll'; this.stille = 1e9; this.stilleBis = 1e9; this.runden = new Map()
    this.fingertoene = new Map()
    this.anschlag = anschlag; this.hand = new Hand(); this.sicher = false; this.tausch = null; this.vorher = null
    this.punkte = ctx.createBuffer ? macheDruckpunkte(ctx) : null
    // Nur Verweise auf die tatsächlich angeschlagenen Ausschnitte.
    // Auf der nächsten Phrase werden dieselben vier Plätze neu belegt.
    this.abdruecke = Array.from({ length: 4 }, () =>
      ({ puffer: null, start: 0, dauer: 0, rate: 1, pegel: 0, pan: 0 }))
    this.nrAbdruck = 0
    this.abdruckZeit = this.letzterGriff = -Infinity
    this.wortAb = null
    this.spurAn = true; this.faden = false
    bus.hoere('kombo-stand', e => { this.faden = this.spurAn && !!e.fluss && !e.luecke })
    bus.hoere('kombo-an', e => {
      this.spurAn = e.an
      if (!e.an) {
        this.faden = this.handVorn = false
        this.wortAb = null; this.nrAbdruck = 0
        this.mischer.fenster?.auf(1, this.uhr.schlagGeplant(), .1)
      }
    })
    bus.hoere('raumstufe', e => { this.handAb = e.schlag; this.handVorn = e.gipfel >= 6 })
    bus.hoere('kombo-antwort', e => {
      if (!e.lampe || !this.spurAn) return
      if (this.abdruckZeit === e.t) this.#lichtwort(e.schlag)
      else this.wortAb = e.schlag
    })
    bus.hoere('phrasenende', e => {
      if (e.t === this.abdruckZeit) this.nrAbdruck = 0
      else this.letzterGriff = e.t
    })
    bus.hoere('anschlag-an', ({ an }) => { this.anschlag = !!an })
    bus.hoere('tausch', e => { this.tausch = e.schlag })
    const n = () => ctx.createGain()
    this.finger = n(); this.finger.gain.value = dB(pegel); this.finger.connect(mischer.halle)
    this.effekte = n(); this.effekte.connect(mischer.halle)
    // Echo im Takt: drei Sechzehntel, dunkler mit jeder Runde
    this.echoEin = n(); this.echo = ctx.createDelay(1.5); const rueck = n(), dumpf = ctx.createBiquadFilter(), duenn = ctx.createBiquadFilter()
    rueck.gain.value = .46; dumpf.type = 'lowpass'; dumpf.frequency.value = 3200; dumpf.Q.value = -3; duenn.type = 'highpass'; duenn.frequency.value = 280; duenn.Q.value = -3
    // Zwei feste Abzweige, auch bei schnellen Tasten kein weiterer Knoten.
    this.band = n(); const nach = n(); nach.gain.value = .255
    this.band.connect(this.finger); this.band.connect(nach).connect(this.echoEin)
    this.echoEin.connect(this.echo).connect(dumpf).connect(duenn).connect(rueck).connect(this.echo); duenn.connect(this.finger)
    let zeile230=null,schluss230=null
    bus.hoere('taste', e => {
      if (this.letzterGriff !== -Infinity && this.letzterGriff !== e.t) {
        this.nrAbdruck = 0; this.letzterGriff = -Infinity; this.wortAb = null
      }
      if(zeile230?.pult208==='drop' && this.anschlag && this.punkte && this.moment==='aufbau' &&
         e.eigen213 && !e.still && !e.repeat && !e.geschenkt && e.richtig && e.neu===e.pos+1){
        let n=zeile230.text.length
        while(n && zeile230.geschenkt?.includes(n-1))n--
        if(n===e.neu && e.zeichen===zeile230.text[e.pos]){
          const z=zeile230
          schluss230=e
          // Die automatische Eingabe des Endes wird ebenfalls als Microtask geplant.
          const rueckfall=()=>{
            if(schluss230!==e)return
            schluss230=null
            if(zeile230===z && this.moment==='aufbau')this.#taste(e)
          }
          if(n<z.text.length)queueMicrotask(()=>queueMicrotask(rueckfall))
          else queueMicrotask(rueckfall)
          return
        }
      }
      // Klang kann vor Regie am Bus hängen. Nur beim letzten Buchstaben auf
      // den synchron folgenden Fortschritt warten, nie auf einen neuen Takt.
      if (this.anschlag && this.moment === 'aufbau' && e.richtig && !e.still && e.neu != null && e.neu === this.textende && this.f < 1) {
        this.abschluss = e
        queueMicrotask(() => { if (this.abschluss === e) this.#abschliessen() })
      } else this.#taste(e)
    })
    bus.hoere('zeile-neu', z => {
      zeile230=z;schluss230=null
      this.messung = z?.probe || z?.messen || z?.klopfen || z?.wahl || z?.art === 'nachtbuch'
      this.zeile++; this.textende = z?.text?.length; this.pos = 0; this.stumm = !!z?.klopfen }) // Beim Klopfen am Tor hört man nur den Bass, sonst klopft man sich selbst hinterher
    bus.hoere('fortschritt', f => { this.f = f; this.#abschliessen() })
    bus.hoere('zeile', () => this.#abschliessen())
    bus.hoere('moment', e => {
      const letzte=schluss230;schluss230=null
      if(letzte&&e.nach==='halt'&&e.von==='aufbau'&&e.griff230===zeile230&&
          this.anschlag&&this.punkte&&this.moment==='aufbau'){
        const zeit=ctx.currentTime+.010, frei=uhr.zeitFuer(e.schlag)-zeit-.008
        if(frei>=.024){
          // Beim schnellen Tippen darf die vorletzte Taste nicht nach der letzten starten.
          for(const q of this.fingertoene.keys()){
            const ab=this.start232?.get(q)
            if(ab>=zeit && ab>ctx.currentTime){q.stop();this.fingertoene.delete(q)}
          }
          this.#taste(letzte,{zeit,dauer:Math.min(.038,frei)})
        }
      }
      if (e.neuerRaum || e.nach === 'gehen' || e.nach === 'rast' || e.nach === 'halt') {
        this.nrAbdruck = 0; this.wortAb = null; this.letzterGriff = -Infinity
        this.mischer.fenster?.auf(1, e.schlag, .08)
        for (const a of this.abdruecke) a.puffer = null
      }
      if (e.nach === 'halt') {
        this.stille = e.schlag; this.stilleBis = 1e9
        // Die bereits im Echo wartende Platte fällt mit dem Deck.
        const g = this.finger.gain, ende = uhr.zeitFuer(e.schlag)
        g.cancelScheduledValues(Math.max(ctx.currentTime, ende - .006))
        g.setValueAtTime?.(dB(pegel), Math.max(ctx.currentTime, ende - .006))
        g.linearRampToValueAtTime?.(0, ende)
        rueck.gain.setValueAtTime?.(0, ende)
        // Auch die schon geplante zweite Schicht derselben Taste gehört hierher.
        for (const [q, schlag] of this.fingertoene) if (schlag >= this.stille) q.stop()
      } else if (this.moment === 'halt') {
        this.stilleBis = e.schlag
        const t = uhr.zeitFuer(e.schlag)
        this.finger.gain.setValueAtTime?.(dB(pegel), t)
        rueck.gain.setValueAtTime?.(.46, t)
      }
      if (e.nach === 'uebergang') this.tausch = null
      this.moment = e.nach; this.f = 0
    })
    bus.hoere('stueck-an', ({ stueck, schlag }) => {
      // Bei einem angekündigten Wechsel gehört die letzte Hand noch zur alten Platte.
      this.vorher = { bis: schlag, tonart: this.tonart, fein: this.fein, tempo: this.tempo, skala: this.skala, sicher: this.sicher }
      this.sicher = Number.isFinite(stueck.tonart?.grund) && stueck.tonart.sicher >= .1
      /** Bei diesem Tempo stimmt die Tonart. */ this.tempo = stueck.spieltempo ?? stueck.bpm
      this.tonart = stueck.tonart?.grund ?? 9; this.cent = stueck.tonart?.cent ?? 0
      this.skala = stueck.tonart?.moll === false ? 'dur' : 'moll'; this.#echozeit(schlag)
    })
    bus.hoere('uebergang', ({ schlag }) => this.#echozeit(schlag))
  }
  /** Das Echo folgt dem Tempo dort, wo es sich ändert: Die neue Platte ist schon angesagt, bevor ihr Tempo gilt, und im Übergang gleitet es in vielen kleinen Stufen. */
  #echozeit(ab = this.uhr.schlagGeplant()) { const d = this.echo.delayTime, jetzt = this.ctx.currentTime; d.cancelScheduledValues(jetzt); for (const s of [ab, ...this.uhr.wechselNach(ab)]) d.setTargetAtTime(45 / this.uhr.bpmBei(s), Math.max(jetzt, this.uhr.zeitFuer(s)), .1) }

  /** Klang für später holen. Die Wahl der Fingerklänge geschieht
   * erst beim bisherigen Aufruf von lade, in derselben Reihenfolge. */
  voraus(raum, wurzel = 'raeume/', halt1636) {
    if (this.saetze.has(raum)) return Promise.resolve(this.saetze.get(raum))
    const plan = this.ladeplan
    return einmal(this.vorgemerkt, raum, async () => {
      const o = wurzel + raum + '/', alt = this.frueher.get(raum)
      const stop1636 = !plan && raum==='dinge' && wurzel==='raeume/' ? halt1636 : undefined
      stop1636?.throwIfAborted()
      const satz = alt?.satz ?? (plan ? await lies(plan, o + 'klangsatz.json') : await (await fetch(o + 'klangsatz.json',stop1636?{signal:stop1636}:undefined)).json())
      stop1636?.throwIfAborted()
      const pfad = o + (satz.datei ?? 'klangsatz.webm')
      const imPaket461=wurzel==='raeume/'&&pfad.endsWith('/klangsatz.webm')
      const daten = (imPaket461?depot461.lies(pfad,plan?.signal):null) ?? (plan ? await lies(plan, pfad, 'bytes') : await (await fetch(pfad,stop1636?{signal:stop1636}:undefined)).arrayBuffer())
      stop1636?.throwIfAborted()
      const ton = await entpacke(this.ctx, plan, pfad, imPaket461?depot461.dekodieren(daten):daten)
      if (wurzel === 'raeume/') richteKlang64(ton, satz)
      if(imPaket461&&!plan?.signal?.aborted)depot461.merke(pfad,daten)
      return { satz, ton }
    })
  }
  async lade(raum, wurzel = 'raeume/', halt1636) {
    if (this.saetze.has(raum)) return this.saetze.get(raum)
    const plan = this.ladeplan
    const p = einmal(this.laedt, raum, async () => {
      const alt = this.frueher.get(raum)
      const { satz, ton } = await this.voraus(raum, wurzel, halt1636)
      const finger = alt?.finger ?? await schritt(plan, 'Fingersatz/' + raum, () =>
        erzeugeFingersatz(satz, { saat: 7 + this.saetze.size + this.frueher.size }))
      const wert = { satz, ton, finger }
      if (this.laedt.get(raum) === p) { this.frueher.delete(raum); this.vorgemerkt.delete(raum); this.saetze.set(raum, wert) }
      return wert
    })
    try { return await p } finally { if (this.laedt.get(raum) === p) this.laedt.delete(raum) }
  }
  /** Der erste Raum bringt die Klänge der genannten Dinge mit, im Hintergrund: Ohne sie klingt der Raum, wie er ist. */
  async raum(raum, halt1636) {
    const folge = this.raumfolge = (this.raumfolge ?? 0) + 1
    const satz = await this.lade(raum)
    if (folge !== this.raumfolge || halt1636?.aborted) return
    this.satz = satz; if (!this.saetze.has('dinge')) this.lade('dinge','raeume/',halt1636).catch(e => { if (!halt1636?.aborted) console.warn('Dinge fehlen', e.message) }) }
  vergiss(raum) { this.vorgemerkt.delete(raum); this.saetze.delete(raum); this.laedt.delete(raum); this.frueher.delete(raum) }
  /** Bei Wiederkehr behält die Hand ihren Fingersatz. Nur das
   * dekodierte Audio wird neu geholt. */
  entlade(raum) {
    const alt = this.saetze.get(raum)
    if (!alt || alt === this.satz) return
    this.frueher.set(raum, { satz: alt.satz, finger: alt.finger })
    this.saetze.delete(raum)
    this.ladeplan?.notiere('Klang frei/' + raum, alt.ton.length * alt.ton.numberOfChannels * 4)
  }

  /** Grundton und Cent gelten beim Spieltempo im Katalog. */
  get fein() { return 2 ** (this.cent / 1200) }
  #platte(schlag) { return this.vorher && schlag < this.vorher.bis ? this.vorher : this }
  // Im Katalog gilt schon das Spieltempo. Nur den weiteren Weg des Decks mitgehen.
  #stimmung(p, schlag) { return p.fein * (p.tempo ? this.uhr.bpmBei(schlag) / p.tempo : 1) }
  /** Druck mal Moment. Im Aufbau geht die Hand mit dem Text auf. */
  get offen() { return !DRUCK_WIRKT ? 0 : Math.min(1, this.druck * ((OFFEN[this.moment] ?? .6) + (this.moment === 'aufbau' ? .5 * (this.f ?? 0) : 0))) }

  #abschliessen() {
    const e = this.abschluss
    if (e) { this.abschluss = null; this.#taste(e) }
  }
  #platz(kurz) {
    let p = this.uhr.naechster(kurz ? .125 : .25, .010)
    if (p <= this.letzterPlatz + 1e-6) { p = this.letzterPlatz + .125; if (p > this.uhr.schlagGeplant() + 1) return null }
    this.letzterPlatz = p; return p
  }
  #taste(e,schluss230=null) {
    if (!e.richtig || e.still || !this.satz || this.stumm) return
    if (this.barntaktil?.taste(e)) return
    const raum = this.satz.satz?.raum
    const geschuetzt = ['kisskat', 'housegarden', 'elise-yard', 'elise'].includes(raum)
    const steigt = this.moment === 'aufbau' || this.moment === 'uebergang'
    const neu = this.anschlag && this.punkte && (!geschuetzt || steigt || !this.sicher || (this.vorher && !this.vorher.sicher && this.uhr.schlagGeplant() < this.vorher.bis))
    const schlag = schluss230?this.uhr.schlagGeplant():this.#platz(neu)
    if (schlag == null || (schlag >= this.stille && schlag < this.stilleBis) || this.stimmen > 40) return
    const platte = this.#platte(schlag)
    const hand = e.hand === 'links' ? 'l' : e.hand === 'rechts' ? 'r' : e.hand
    const k = this.satz.finger.taste({ zeichen: e.zeichen, finger: e.finger, hand: neu ? hand : e.hand, richtig: true, seltenheit: e.seltenheit, posImWort: e.imWort, wortLaenge: e.wortLaenge, schlag, tonart: platte.tonart, skala: platte.skala, moment: this.moment, druck: this.offen, zeile: this.zeile })
    if (!k) return
    const verbunden = this.spurAn && (this.faden || this.handVorn && schlag >= this.handAb) &&
      (this.moment === 'groove' || this.moment === 'rollen' || this.moment === 'klein')
    const setze = (puffer, wann, start, dauer, o) => {
      // Der vorhandene kurze Raum verbindet die Tasten. Keine neue Stimme.
      if (verbunden && o.echo != null) {
        o.ziel = this.band; o.echo = 0
        o.pegel *= .94
        if (this.handVorn && schlag >= this.handAb) o.pan = (k.pan ?? 0) * .5 + (hand === 'l' ? -.52 : .52)
      }
      if (!schluss230 && this.spurAn && !this.messung && e.erster && !e.geschenkt && e.t !== this.abdruckZeit) {
        this.abdruckZeit = e.t
        const a = this.abdruecke[this.nrAbdruck++ & 3]
        a.puffer = puffer; a.start = start; a.dauer = dauer
        a.rate = o.rate ?? 1; a.pan = o.pan ?? 0; a.pegel = o.pegel ?? 1
        if (this.letzterGriff === e.t) {
          if (this.wortAb != null) this.#lichtwort(this.wortAb)
          this.wortAb = null; this.letzterGriff = -Infinity; this.nrAbdruck = 0
        }
      }
      const { q } = this.#ton(puffer, wann, start, dauer, o)
      this.fingertoene.set(q, schlag)
      ;(this.start232??=new WeakMap()).set(q,wann)
    }
    const quelle = this.satz.satz?.klaenge?.[k.klang], gestimmt = Number.isFinite(quelle?.grund)
    const t = schluss230?.zeit??this.uhr.zeitFuer(schlag), pegel = dB(k.pegel) * (e.erster ? 1 : .6), rate = k.rate * (gestimmt ? this.#stimmung(platte, schlag) : platte.fein)
    if (!neu) {
      setze(this.satz.ton, t + (k.schub ?? 0), k.start, k.dauer, { rate, pegel, pan: k.pan, echo: k.echo, ziel: this.finger })
      return
    }
    const jetzt = this.uhr.schlagGeplant(), hub = anstieg(this.moment, this.f, schlag, this.tausch)
    this.pos = e.neu ?? (this.pos ?? 0) + 1
    // Der Buchstabe kommt vor dem Ereignis 'halt'. Auch bei einem anderen letzten
    // Wort nur einmal spielen. Das Spiel kennt 'neu', der Prüfspieler nur die Länge.
    const schluss = !!schluss230 || this.moment === 'aufbau' && this.pos === this.textende && this.f >= 1 - 1e-6
    const duenn = this.moment === 'break' || this.moment === 'ankommen' || this.moment === 'aufbau' && (this.f ?? 0) < .55
    const klingt = gestimmt || k.rolle === 'holz' || k.rolle === 'fern'
    const h = this.hand.druck(e, this.ctx.currentTime, jetzt, k.pegel - (quelle.pegel ?? 0), duenn && klingt)
    const allein = schluss || gestimmt && !platte.sicher
    // Nur ein allein stehender Klang darf in den Send. Im Anstieg die ersten Millisekunden
    // anheben. Allein trägt der Daumen den längeren Rest der Leertaste.
    const trocken = allein || gestimmt || k.rolle === 'fern'
    if (trocken) {
      const punkt = this.punkte[h.finger][h.nr]
      const raumklang = this.moment === 'break' ? .35 : this.moment === 'aufbau' ? -2.7 : -.65
      const db = (schluss ? -16.5 : allein ? -12.1 + raumklang : -24.5) + .42 * (k.pegel - (quelle.pegel ?? 0) + 8)
      setze(punkt, t, 0, punkt.duration, { rate: h.rate, pegel: dB(db) * (e.erster ? 1 : .72), pan: schluss ? 0 : k.pan * .58, ziel: this.finger, hub, kurz: schluss ? (schluss230?.dauer??.064) : allein ? .19 + .025 * h.kraft : .055, schwund: h.schwund,
        echo: allein && !schluss && !steigt ? Math.min(.38, k.echo * .75) : 0 })
    }
    if (allein) return
    const kurz = duenn && klingt ? .66 * k.dauer / rate : 0
    setze(this.satz.ton, t, k.start, k.dauer, { rate: gestimmt ? rate : rate * h.rate, pegel, pan: k.pan, echo: k.echo, ziel: this.finger, hub: trocken ? 0 : hub, kurz, schwund: h.schwund })
  }
  // Die letzten vier eigenen Tasten ziehen sich auf dem Raster
  // von den beiden Seiten zur Mitte zusammen. Kein neuer Klang.
  #lichtwort(ab) {
    if (!this.spurAn || this.stumm || !Number.isFinite(ab)) return
    const n = Math.min(4, this.nrAbdruck)
    if (!n || ab >= this.stille && ab < this.stilleBis) return
    if (!this.bus.musikfluss) this.mischer.fenster?.auf(.74, ab - .16, .16)
    if (!this.bus.musikfluss) this.mischer.fenster?.auf(1, ab + n * .25, .52)
    for (let i = 0; i < n; i++) {
      const a = this.abdruecke[(this.nrAbdruck - n + i) & 3], schlag = ab + .25 * i
      if (!a.puffer || schlag >= this.stille && schlag < this.stilleBis || this.stimmen > 38) break
      const wann=this.uhr.zeitFuer(schlag)
      const { q } = this.#ton(a.puffer, wann, a.start, a.dauer, {
        rate: a.rate, pegel: a.pegel * (this.bus.musikfluss ? .47 + .05 * i : .57 + .07 * i), pan: a.pan * (1 - i / 3),
        ziel: this.finger, kurz: .084, schwund: -3
      })
      this.fingertoene.set(q, schlag)
      ;(this.start232??=new WeakMap()).set(q,wann)
    }
  }
  #ton(puffer, wann, start, dauer, { rate = 1, pegel = 1, pan = 0, echo = 0, ziel, blende = 0, schleife = false, hub = 0, kurz = 0, schwund = 0 }) {
    const { ctx } = this, q = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(), t = Math.max(wann, ctx.currentTime)
    q.buffer = puffer; q.playbackRate.value = rate; p.pan.value = pan
    if (blende) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pegel, t + blende) } else g.gain.value = pegel
    if (kurz || schwund) {
      const rest = pegel * dB(schwund)
      g.gain.setValueAtTime(pegel, t + .006); g.gain.linearRampToValueAtTime(rest, t + .016)
      if (kurz) {
        const ende = Math.min(dauer / rate, kurz)
        g.gain.setValueAtTime(rest, t + Math.max(.017, ende * .64))
        g.gain.linearRampToValueAtTime(0, t + ende)
        dauer = Math.min(dauer, ende * rate)
      }
    }
    q.connect(g).connect(p); let e, a
    if (hub > 0) {
      // Das Echo zweigt vor der Anhebung ab.
      a = ctx.createGain(); a.gain.setValueAtTime(dB(hub), t)
      a.gain.setValueAtTime(dB(hub), t + .009); a.gain.linearRampToValueAtTime(1, t + .026)
      p.connect(a).connect(ziel)
    } else p.connect(ziel)
    if (echo > .01) { e = ctx.createGain(); e.gain.value = echo; g.connect(e).connect(this.echoEin) }
    if (schleife) { q.loop = true; q.loopStart = start; q.loopEnd = start + dauer; q.start(t, start) } else q.start(t, start, dauer)
    this.stimmen++; q.onended = () => { this.stimmen--; this.fingertoene.delete(q); q.disconnect(); g.disconnect(); p.disconnect(); e?.disconnect(); a?.disconnect() }
    return { q, g }
  }

  /** Ein einzelner Ton in der Tonart des Stücks. lage: tiefster Grundton (MIDI), halb: Halbtöne darüber, hell: 0 bis 1. */
  note(rolle, lage, halb, schlag, { pegel = 0, echo = 0, pan = 0, hell = .8 } = {}) {
    const S = this.satz; if (!S) return
    const platte = this.#platte(schlag)
    if (this.anschlag && !platte.sicher) return this.rolle('korn', schlag, { staerke: Math.min(1, dB(pegel)), hell, pan, echo: Math.min(.12, echo) })
    const grund = lage + ((platte.tonart - lage) % 12 + 12) % 12, ziel = grund + halb
    let best = -1, guete = 1e9; S.satz.klaenge.forEach((k, i) => { if (k.rolle !== rolle || k.grund == null) return; const g = Math.abs(k.grund - ziel) + 2 * Math.abs((k.offen ?? .5) - hell); if (g < guete) { guete = g; best = i } }); if (best < 0) return
    const k = S.satz.klaenge[best]
    return this.#ton(S.ton, this.uhr.zeitFuer(schlag), k.start, k.dauer, { rate: 2 ** ((ziel - k.grund) / 12) * this.#stimmung(platte, schlag), pegel: dB((k.pegel ?? 0) + (S.satz.mischung?.[rolle] ?? -8) + pegel), pan, echo, ziel: this.finger }).q
  }

  /** Ein Schlag aus dem Fingerklangsatz ohne Tonhöhe: Hi-Hat, Holz, Hand. Reihum eine andere Aufnahme, nie zweimal dieselbe. staerke und hell: 0 bis 1 */
  rolle(rolle, schlag, { staerke = 1, hell = .5, pan = 0, echo = 0 } = {}) {
    const S = this.satz; if (!S) return
    // Im Globe, in Barn und in Waterbridge sind alle Handflächen gestimmt.
    // Ohne sichere Tonart bleibt der Ruf auf dem Holz, nie eine stumme Zählzeit.
    const platte = this.#platte(schlag)
    if (this.anschlag && !platte.sicher && rolle === 'hand' && !S.satz.klaenge.some(k => k.rolle === 'hand' && k.grund == null)) rolle = 'holz'
    const l = S.satz.klaenge.filter(k => k.rolle === rolle && (!this.anschlag || platte.sicher || k.grund == null))
      .sort((a, b) => Math.abs((a.offen ?? .5) - hell) - Math.abs((b.offen ?? .5) - hell)).slice(0, 4)
    if (!l.length) return
    const n = this.runden.get(rolle) ?? 0; this.runden.set(rolle, n + 1); const k = l[n % l.length]
    const abstand = ((platte.tonart - (k.grund ?? platte.tonart)) % 12 + 18) % 12 - 6
    const rate = this.anschlag && k.grund != null ? 2 ** (abstand / 12) * this.#stimmung(platte, schlag) : 1
    return this.#ton(S.ton, this.uhr.zeitFuer(schlag), k.start, k.dauer, { rate, pegel: dB((k.pegel ?? 0) + (S.satz.mischung?.[rolle] ?? -12)) * staerke, pan, echo, ziel: this.finger }).q
  }

  /** Wirkungsklang nach Namen. Unbekanntes schweigt. this.orte (setzt musik/kulisse.js): Hat das Ding einen Platz im Raum, klingt es dort und nicht aus den Boxen. o.rueck: endet auf dem Schlag statt dort zu beginnen. Reicht die Zeit nicht für den ganzen Klang, kommt nur sein Ende, weich eingeblendet. Unter 0,3 s bleibt es still. o.variante: genau diese Aufnahme, etwa linker oder rechter Fuß. */
  spiele(name, schlag, o = {}) {
    // Was der Raum nicht selbst hat, kommt aus dem gemeinsamen Satz: Türen, Regen, Vögel, Schritte
    const w = o.satz ? this.saetze.get(o.satz) : this.satz?.satz.wirkungen?.[name]?.length ? this.satz : this.saetze.get('gemeinsam'), liste = w?.satz.wirkungen?.[name]; if (!liste?.length) return false
    const runde = this.runden.get(name) ?? 0; this.runden.set(name, runde + 1)
    const wahl = w.satz.klaenge[liste[(o.variante ?? runde) % liste.length]], t = this.uhr.zeitFuer(schlag)
    const jetzt = this.ctx.currentTime, rueck = o.rueck || wahl.rueck, von = rueck ? t - wahl.dauer : t, fehlt = rueck && von < jetzt - .02 ? jetzt + .01 - von : 0, dauer = wahl.dauer - fehlt, wann = von + fehlt
    if (fehlt && dauer < .3) return false
    const r = this.#ton(w.ton, wann, wahl.start + fehlt, dauer, { pegel: dB(wahl.pegel ?? 0) * (o.staerke ?? 1), pan: wahl.pan ?? 0, echo: wahl.echo ?? 0, ziel: o.ziel ?? this.orte?.(name, wann, wahl.schleife ? (o.sekunden ?? 14) + 4 : dauer) ?? this.effekte, schleife: !!wahl.schleife, blende: wahl.schleife ? 1.5 : fehlt ? Math.min(.15, dauer * .3) : 0 })
    if (wahl.schleife) { const bis = t + (o.sekunden ?? 14); r.g.gain.setValueAtTime(dB(wahl.pegel ?? 0) * (o.staerke ?? 1), bis); r.g.gain.linearRampToValueAtTime(0, bis + 4); r.q.stop(bis + 4.1) }
    /** ende(schlag) lässt den Klang dort weich ausgehen, etwa Nacht und Stimmen, wenn der nächste Drop kommt. */
    return { ende: (s, tau = .15) => { const z = this.uhr.zeitFuer(s); r.g.gain.cancelScheduledValues(z); r.g.gain.setTargetAtTime(0, z, tau); try { r.q.stop(z + 1) } catch {} } }
  }
}

function richteKlang64(ton, satz) {
  const rate = ton?.sampleRate
  if ((rate !== 48000 && rate !== 44100) || satz?.rate !== 48000 ||
      satz.datei !== 'klangsatz.webm' || satz.marke !== .05 ||
      (satz.kanaele !== 1 && satz.kanaele !== 2) ||
      satz.kanaele !== ton.numberOfChannels || !Array.isArray(satz.klaenge) || !satz.klaenge.length) return 0
  let ende = 0
  for (const k of satz.klaenge) {
    if (!(k?.start >= .1 && k.dauer > 0)) return 0
    ende = Math.max(ende, Math.round(k.start * 48000) + Math.round(k.dauer * 48000))
  }
  // Nach dem letzten Klang 40 ms Pause plus
  // 100 ms Schluss. Am Ausgang von 44,1 kHz darf das Resampling runden.
  const schub = Math.round(rate * .0005), soll = Math.round((ende + 6720) * rate / 48000)
  if (Math.abs(soll - ton.length - schub) > (rate === 48000 ? 0 : 1) ||
      ton.length < Math.ceil(ende * rate / 48000) + schub) return 0
  const spuren = []
  for (let k = 0; k < ton.numberOfChannels; k++) {
    const x = ton.getChannelData(k)
    if (x.length !== ton.length) return 0
    let m = 0
    for (let i = 1; i < Math.round(rate * .09); i++) if (Math.abs(x[i]) > Math.abs(x[m])) m = i
    if (!(Math.abs(x[m]) > .001) || Math.abs(m + schub - Math.round(satz.marke * rate)) > 6) return 0
    spuren.push(x)
  }
  // Kein neuer Audiopuffer, kein Eingriff in die wiederverwendeten JSON-Zeiten.
  // Ausschließlich der unbenutzte Nachlauf wird um den Vorschub kürzer.
  for (const x of spuren) {
    x.copyWithin(schub, 0)
    x.fill(0, 0, schub)
  }
  return schub
}

const depot461=(function jeDokument461(mb,anzahl,erzeuge,ziel=globalThis){
 const key=Symbol.for('plus-one.tonpuffer.v461.'+mb+'.'+anzahl)
 if(!Object.hasOwn(ziel,key))Object.defineProperty(ziel,key,{value:Object.freeze(erzeuge(mb*1024*1024,anzahl))})
 return ziel[key]
})(5,6,function puffer461(limit,anzahl){
 const map=new Map()
 let bytes=0
 function raus(key){
  const wert=map.get(key)
  if(wert){bytes-=wert.groesse;map.delete(key)}
 }
 function merke(key,daten){
   if(!(daten instanceof ArrayBuffer)||daten.byteLength===0||daten.byteLength>limit)return
   raus(key)
   while(map.size&&(map.size>=anzahl||bytes+daten.byteLength>limit))raus(map.keys().next().value)
   map.set(key,{daten,groesse:daten.byteLength});bytes+=daten.byteLength
 }
 function lies(key,signal){
   signal?.throwIfAborted()
   const alt=map.get(key)
   if(!alt)return
   raus(key)
   if(alt.daten.byteLength!==alt.groesse)return
   merke(key,alt.daten)
   return alt.daten
 }
 // decodeAudioData übernimmt den Puffer. Nur die Kopie wird übergeben.
 function dekodieren(daten){return daten.byteLength<=limit?daten.slice(0):daten}
 return {lies,merke,dekodieren,get bytes(){return bytes}}
})
