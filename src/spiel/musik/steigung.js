/**
 * Die Spannung vor dem Drop. Sie kommt aus Dichte, Nähe und Bewegung, nicht aus einem schrillen Ton:
 * Ein fernes, dunkles Bett wird nah und hell. Darunter fängt dasselbe Material an zu heulen, rau und dunkel, und jede getippte Zeile zieht es höher. Es kommt genau mit dem letzten Zeichen im Grundton des Stücks an.
 * Dazu spielt es im Takt mit, ein kleines Muster aus wenigen Klängen, das immer dichter wird, erst weit draußen, dann direkt vor einem. Auf jeder Kick duckt sich alles weg.
 * Je Raum gibt es vier Familien (raeume/<raum>/aufbau). Sie kommen reihum, nie zweimal nacheinander dieselbe, und jedes Mal mit anderem Tritt und anderem Weg nach oben.
 * Alles folgt nur dem Fortschritt der getippten Zeilen. Wer wartet, hält die Spannung, wer schreibt, zieht sie hoch. Die Trommeln bleiben bis zuletzt vorn.
 */
import { Regler } from './mischer.js'
import { Herzschlag } from './herzschlag.js'
const dB = x => 10 ** (x / 20), hz = (a, b, x) => a * (b / a) ** x, klemm = x => Math.max(0, Math.min(1, x))
const RAEUME = new Set(['kstreet', 'rombus', 'berghall', 'kisskat', 'housegarden', 'waterbridge', 'barn'])
/** Räume ohne eigene Aufbauklänge leihen sie sich dort, wo das Material am ehesten passt: Stahl zu Stahl, Holz und Glas zu Holz und Glas. */
const LEIHT = { trezor: 'rombus', globe: 'berghall', sunrise: 'waterbridge', 'elise-indoor': 'housegarden', 'elise-yard': 'barn' }
/** In diesen Räumen spielt der neue Aufbau: trockene, kurze Schläge, nur einmal je Takt klingt einer lang nach, das Kratzige gedämpft. Alle anderen behalten den alten. Leeren heißt: überall der alte, er braucht nur die Ordner aufbau.
 * K-Street, Berghall und House Garden gewannen blind 11 zu 1. Wer sich Klänge leiht (LEIHT), bekommt auch den Aufbau seines Verleihers. */
export const NEUER_AUFBAU = new Set(['kstreet', 'berghall', 'housegarden', 'kisskat', 'rombus', 'waterbridge', 'barn'])
/** Auf den letzten Metern treten Rauschen und Flächen so viele dB zurück, damit der Puls bis zum Schluss vorn bleibt. Alle drei Durchgänge vermissten ihn dort. */
export const ENDE_LEISER = 3.5
/** dB über 5 kHz, je Material: Im Berghall kratzt es dort auch nach SANFT noch. */
export const OBEN = { berghall: -5 }
/** Eigener Charakter eines Raums, dB: flaeche für Betten und Heulen, korn für die Schläge. KissKat ist Trance, dort trägt die Fläche. */
export const CHARAKTER = {}
/** Der Aufbau wartet auf die Hände: Steht der Text über diesem Fortschritt so viele Schläge still, geht über vier weitere Schläge die Spannung heraus. Das Heulen setzt ab, die Betten treten zurück, jedes zweite Korn fehlt, ein leiser Puls bleibt. Mit dem nächsten Zeichen ist alles wieder da. */
const WARTET = true, WARTET_AB = .8, GEDULD = 8
/** Der alte Aufbau in K-Street klapperte, fünf Hörproben nannten es, drei davon als lästigste Stelle (26.12.). oben: dB um 4 kHz, korn: dB für die einzelnen Schläge. */
export const ALT_SANFT = { kstreet: { oben: -6, korn: -5 } }
/** So viel Dezibel weniger zwischen 2,5 und 6,5 kHz, je Material. Dort kratzt Metall und rasselt Holz: Im Berghall nannten es alle drei blinden Durchgänge ermüdend (26.12.). */
export const SANFT = { berghall: -7, rombus: -5, housegarden: -4 }, SONST_SANFT = -2.5
/** Ab welchem Fortschritt die nächste Dichte beginnt, und in welchem Raster dann geschlagen wird (Schläge): erst einzelne Schläge, dann der Tritt, dann ein gerader Wirbel. Bliebe es krumm, hörte man am Ende Geklapper statt Druck. */
const TRITT = .38, WIRBEL = .6, STUFEN = [[.06, 2], [.2, 1], [TRITT, .25], [WIRBEL, .25], [.93, .125]]
/** Der Tritt in der Mitte, je Aufbau ein anderer: diese Sechzehntel aus zwei Schlägen klingen. Die Kick bleibt frei. */
export const TRITTE = { gegen: [2, 6, 7], drei: [3, 6, 7], rollt: [2, 3, 5, 6] }
/** So tief liegen Bett und Körner unter dem Bezug von -20 (Lautheit über 80 ms), wenn der Bogen bei null steht. */
const BETT = -13, KORN = -3, SOG = -2
/** Das Heulen: Halbtöne unter dem Ziel am Anfang, Ton der Aufnahme (A unter dem mittleren C), und wie es nach oben findet: gleitend, in Stufen auf dem Schlag, oder mit Anlauf auf jeden Schlag. */
const TIEFE = 19, AUFNAHME = 57
export const WEGE = ['gleitet', 'stufen', 'anlauf']
/** Wie der Aufbau endet, je Familie anders (der Reihe nach, wie sie im Satz stehen): im Wirbel, im punktierten Dreier, in Schlägen zwischen den Kicks, oder er nimmt Schicht um Schicht weg, bis nur die Kick bleibt. */
export const ENDEN = ['wirbel', 'dreier', 'gegen', 'leer']
/** Ab hier liegt der trockene Puls frei: Körner still, Betten und Heulen treten zurück. Erst danach kommt die Stille. */
export const FREI = .955
/** Wie laut die Betten im letzten Stück noch sind: beim Ende 'leer' gehen sie früh, sonst erst, wenn der Puls frei liegen soll. */
export const schicht = (f, ende) => (ende === 'leer' ? 1 - .75 * klemm((f - .7) / .22) : 1) * (1 - .6 * klemm((f - FREI) / .03))
/** Wie schnell das Heulen abgespielt wird. Am Ende steht es im Grundton zwischen Fis3 und F4, also nie über 350 Hz. */
export function heulen(f, grund = 9, stufen = false) { const ziel = 54 + ((grund - 54) % 12 + 12) % 12, h = -TIEFE * (1 - klemm(f) ** 1.15); return 2 ** ((ziel - AUFNAHME + (stufen ? Math.round(h) : h)) / 12) }
/** Wie laut das Ganze über dem Fortschritt wird, in Dezibel. Es wächst bis zum letzten Zeichen, sonst läuft der Druck kurz vor dem Drop aus. Die Kick bleibt vorn, weil sich auf ihr alles duckt. */
const bogen = f => -9 + 12 * f ** .6, KURZ = .5

/** Wie stark klingt ein Korn auf diesem Schlag? 0 heißt still. */
export function tritt(schlag, f, art = 'gegen', ende = 'wirbel') {
  if (f >= FREI && ende !== 'alt') return 0
  if (f >= .8 && ende !== 'wirbel' && ende !== 'alt') {
    const i = Math.round(schlag * 4); if (Math.abs(schlag * 4 - i) > 1e-6 || i % 4 === 0) return 0
    if (ende === 'dreier') return i % 16 % 3 === 0 ? 1 : .3
    if (ende === 'gegen') return i % 4 === 2 ? 1 : f < .9 ? .45 : 0
    return f < .87 ? (i % 4 === 2 ? .9 : 0) : f < .93 && i % 8 === 6 ? .8 : 0
  }
  const stufe = STUFEN.findLast(s => f >= s[0]); if (!stufe) return 0; const r = stufe[1], p = schlag / r; if (Math.abs(p - Math.round(p)) > 1e-6) return 0
  if (r === 2) return .8
  if (r === 1) return Math.round(schlag) % 2 ? .9 : .5
  if (r === .125 && Math.round(schlag * 8) % 2) return .45
  const i = Math.round(schlag * 4); return f < WIRBEL ? TRITTE[art].includes(i % 8) ? (i % 4 === 2 ? 1 : .75) : i % 8 ? 0 : .35 : [.3, .65, 1, .8][i % 4]
}

/** Nur Familien, bei denen alles da ist. Fehlt ein Bett oder ein Korn, spielt eine andere, fehlen alle, bleibt das Rauschen. */
export function heil(satz) {
  const K = satz?.klaenge ?? [], da = i => i != null && K[i]?.dauer > 0
  return Object.fromEntries(Object.entries(satz?.familien ?? {}).filter(([, d]) => da(d?.zu) && da(d.offen) && d.korn?.length > 0 && d.korn.every(da)).map(([n, d]) => [n, { zu: K[d.zu], offen: K[d.offen], sog: da(d.sog) ? K[d.sog] : null, korn: d.korn.map(i => K[i]) }]))
}

export class Steigung {
  /** @param {{ctx, uhr, mischer, klang, zufall?:()=>number, neu?:boolean, enden?:boolean}} o neu: für alle Räume festlegen, sonst entscheidet NEUER_AUFBAU je Raum. enden: je Familie ein anderes Ende (verworfen, bleibt zum Vergleichen) */
  constructor({ ctx, uhr, mischer, klang, zufall = Math.random, neu, enden = false }) {
    Object.assign(this, { ctx, uhr, klang, zufall, enden, fest: neu, neu: !!neu, wird: !!neu }); this.an = false; this.f = 0; this.bis = 0; this.quellen = []; this.satz = null; this.raum = null; this.reihen = new Map(); this.letzte = null; this.tritt = 'gegen'; this.weg = 'gleitet'
    const n = ctx.sampleRate * 4, b = ctx.createBuffer(2, n, ctx.sampleRate); let s = 22222
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { s = s * 16807 % 2147483647; d[i] = s / 1073741823.5 - 1 } }
    const g = (wert = 1) => { const k = ctx.createGain(); k.gain.value = wert; return k }, regler = (knoten, o) => { const r = new Regler(knoten.gain, uhr, { wert: 0, ...o }); r.knoten = knoten; return r }
    this.aus = g(); this.sanft = ctx.createBiquadFilter(); this.sanft.type = 'peaking'; this.sanft.frequency.value = 4000; this.sanft.Q.value = .8; this.sanft.gain.value = neu ? SONST_SANFT : 0; this.oben = ctx.createBiquadFilter(); this.oben.type = 'highshelf'; this.oben.frequency.value = 5000; this.oben.gain.value = 0; this.aus.connect(this.sanft).connect(this.oben).connect(mischer.halle)
    this.rauschen = b; this.band = ctx.createBiquadFilter(); this.band.type = 'bandpass'; this.band.Q.value = .5; this.band.frequency.value = 300
    this.atem = g(); this.pegel = regler(g(0)); this.band.connect(this.atem).connect(this.pegel.knoten).connect(this.aus); this.ton = new Regler(this.band.frequency, uhr, { exp: true, wert: 300 })
    // Zwei Betten, zu und offen, der Text blendet zwischen ihnen. Das dritte ist das Heulen, sein Mund geht langsam auf
    this.atem2 = g(); this.atem2.connect(this.aus); this.zug = [0, 1, 2].map(() => { const r = regler(g(0)); r.knoten.connect(this.atem2); return r })
    this.mund = ctx.createBiquadFilter(); this.mund.type = 'lowpass'; this.mund.Q.value = 1; this.mund.frequency.value = 400; this.mund.connect(this.zug[2].knoten); this.auf = new Regler(this.mund.frequency, uhr, { exp: true, wert: 400 })
    // Einzelne Körner im Takt, der Filter bringt sie näher
    this.naehe = ctx.createBiquadFilter(); this.naehe.type = 'lowpass'; this.naehe.Q.value = -3; this.naehe.frequency.value = 900; this.korn = regler(g(0)); this.atem3 = g(); this.naehe.connect(this.korn.knoten).connect(this.atem3).connect(this.aus); this.nah = new Regler(this.naehe.frequency, uhr, { exp: true, wert: 900 })
    this.mischer = mischer; this.herz = this.fest === false ? null : new Herzschlag({ ctx, uhr, ziel: mischer.halle }) // die Kick der Platte bleibt stehen (herzschlag.js)
    // Wurf ins Echo: beide Decks können hinein
    const wurf = g(0); this.wurf = new Regler(wurf.gain, uhr, { wert: 0 })
    if (klang?.echoEin) { for (const k of mischer.kanaele) k.pegelKnoten.connect(wurf); wurf.connect(klang.echoEin) }
  }
  // Hier wird nur die Datei vorbereitet. Die Hand im laufenden
  // Aufbau behält ihren Satz, die Wahl erfolgt weiterhin in #hole.
  voraus(hier) {
    const raum = LEIHT[hier] ?? hier
    if (!RAEUME.has(raum) || this.raum === raum) return
    const neu = this.fest ?? NEUER_AUFBAU.has(raum)
    return this.klang.voraus(raum + (neu ? '/aufbau2' : '/aufbau2'))
  }
  /** Holt die Aufbauklänge des Raums, sobald man ihn betritt. Die vom letzten Raum gehen aus dem Speicher. */
  #hole() {
    const hier = this.klang?.satz?.satz.raum, raum = LEIHT[hier] ?? hier; if (!raum || raum === this.raum || !RAEUME.has(raum)) return
    const alt = this.raum; this.raum = raum; this.satz = null; this.wird = this.fest ?? NEUER_AUFBAU.has(raum) // gilt ab dem nächsten Aufbau, ein laufender spielt zu Ende, wie er begann
    const ort = this.wird ? '/aufbau2' : '/aufbau2'; this.klang.lade(raum + ort).then(w => { const familien = heil(w?.satz); if (this.raum === raum) this.satz = w?.ton && Object.keys(familien).length ? { ton: w.ton, familien } : null }, e => { if (e?.name !== 'AbortError') console.warn('Kein Aufbauklang für ' + raum, e) }).then(() => { if (alt) this.klang.vergiss?.(alt + ort) })
  }
  /** Reihum, jede Runde neu gemischt, nie zweimal nacheinander dieselbe. */
  #waehle(namen) {
    let r = this.reihen.get(this.raum); if (!r?.length) { r = [...namen]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(this.zufall() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] } if (r.at(-1) === this.letzte && r.length > 1) r.unshift(r.pop()); this.reihen.set(this.raum, r) }
    return this.letzte = r.pop()
  }
  /** kurz: im Übergang aus eigener Hand. Dort läuft die Musik 5 dB lauter weiter als vor einem Drop, der Aufbau liegt also weiter hinten, und das letzte Rasseln fehlt. */
  beginne(schlag, { kurz = false } = {}) {
    this.ende(schlag); this.neu = this.wird; this.sanft.gain.value = this.neu ? SANFT[this.raum] ?? SONST_SANFT : ALT_SANFT[this.raum]?.oben ?? 0; this.oben.gain.value = this.neu ? OBEN[this.raum] ?? 0 : 0; this.eigen = this.neu && CHARAKTER[this.raum] || { flaeche: 0, korn: 0 }
    this.an = true; this.f = 0; this.kurz = kurz; this.bis = Math.ceil(schlag); this.naechstes = Math.ceil(schlag * 8) / 8; this.drehung = this.zufall() * 6.28; this.muster = []; this.schweifTakt = null; this.voran = schlag; this.gewartet = 0
    if (this.neu && !kurz) this.herz?.beginne(schlag, this.mischer.vorn?.deck.stueck)
    const q = this.ctx.createBufferSource(); q.buffer = this.rauschen; q.loop = true; q.connect(this.band); q.start(this.uhr.zeitFuer(schlag)); q.onended = () => q.disconnect(); this.quellen = [q]
    const w = this.satz; this.familie = w ? { name: this.#waehle(Object.keys(w.familien)), ton: w.ton } : null
    if (this.familie) {
      const d = w.familien[this.familie.name]; Object.assign(this.familie, { betten: [d.zu, d.offen, d.sog].filter(Boolean), koerner: d.korn, ende: this.enden ? ENDEN[Object.keys(w.familien).indexOf(this.familie.name) % ENDEN.length] : 'alt' }); this.muster = this.#mustere(d.korn.length); const t = Object.keys(TRITTE).filter(n => n !== this.tritt); this.tritt = t[Math.floor(this.zufall() * t.length)]; const wege = WEGE.filter(n => n !== this.weg); this.weg = wege[Math.floor(this.zufall() * wege.length)]; this.heult = null; this.auf.auf(400, schlag)
      this.familie.betten.forEach((b, i) => { const x = this.ctx.createBufferSource(), ab = b.start + this.zufall() * b.dauer * .9; x.buffer = w.ton; x.loop = true; x.loopStart = b.start; x.loopEnd = b.start + b.dauer; x.connect(i === 2 ? this.mund : this.zug[i].knoten); x.start(this.uhr.zeitFuer(schlag), ab); x.onended = () => x.disconnect(); this.quellen.push(x); this.zug[i].auf(0, schlag); if (i === 2) { this.heult = x; this.grund = (this.klang.tonart ?? 9) + (this.klang.cent ?? 0) / 100; this.tempo = new Regler(x.playbackRate, this.uhr, { wert: heulen(0, this.grund) }) } })
    }
    this.ton.auf(300, schlag); this.pegel.auf(0, schlag); this.wurf.auf(0, schlag); this.nah.auf(700, schlag); this.korn.auf(this.familie ? this.neu ? 1 : dB(ALT_SANFT[this.raum]?.korn ?? 0) : 0, schlag)
  }
  fortschritt(f) {
    if (!this.an) return; if (f !== this.f) this.voran = this.uhr.schlagGeplant(); this.f = f; this.#stelle()
  }
  /** Wie weit der Aufbau gerade wartet: 0 es geht voran, 1 er hat ganz abgesetzt. */
  get wartet() { return !WARTET || this.kurz || this.f < WARTET_AB || this.voran == null ? 0 : klemm((this.uhr.schlagGeplant() - this.voran - GEDULD) / 4) }
  #stelle() {
    const f = this.f, w = this.gewartet = this.wartet, laut = -9 * w + bogen(f) + (this.kurz ? KURZ : 0) + 20 * Math.log10(this.kurz || !this.enden ? 1 : schicht(f, this.familie?.ende))
    const zurueck = this.neu && !this.kurz ? -ENDE_LEISER * klemm((f - .78) / .14) : 0, flaeche = BETT + laut + zurueck + this.eigen.flaeche
    this.ton.folge(hz(300, 5200, f), .25); this.pegel.folge(f < .08 ? 0 : dB((this.familie ? -35 : -30) + laut + zurueck), .3)
    if (this.familie) { const [zu, offen, sog] = this.familie.betten; this.zug[0].folge(dB(zu.pegel + flaeche) * Math.cos(f * Math.PI / 2), .25); this.zug[1].folge(dB(offen.pegel + flaeche) * Math.sin(f * Math.PI / 2), .25); this.nah.folge(hz(700, 12000, f ** .8), .2)
      if (sog) { const h = this.#hoch(); this.zug[2].folge(dB(sog.pegel + SOG + laut + this.eigen.flaeche + 2.5 * klemm((h - .5) / .4)) * klemm((h - .06) / .28) ** .6 * (1 - w), .25); this.auf.folge(hz(400, 2400, h), .25); if (this.weg !== 'stufen') this.tempo.folge(heulen(h, this.grund), .3) } }
    this.wurf.folge(.55 * Math.max(0, f - .55) / .45, .2); this.herz?.stelle(f, w)
  }
  /** Im Übergang aus eigener Hand endet der Text bei 0,8, das Heulen soll trotzdem ankommen. */
  #hoch() { return this.kurz ? klemm(this.f / .8) : this.f }
  /** Schluss auf dem Schlag. Das Echo klingt nach, der Rest ist weg. */
  ende(schlag) {
    if (!this.an) return; this.an = false; const t = this.uhr.zeitFuer(schlag)
    this.herz?.ende(schlag); this.pegel.auf(0, schlag, .06); this.wurf.auf(0, schlag); this.korn.auf(0, schlag, .06); for (const z of this.zug) z.auf(0, schlag, .06); for (const q of this.quellen) q.stop(t + .4); this.quellen = []
  }
  tick() {
    if(!this.an&&this.satz274&&this.klang.satz===this.satz274)return
    this.#hole(); if (!this.an) return; this.herz?.tick(); const voraus = this.uhr.schlagGeplant() + .5
    if (this.naechstes < voraus - 1) { this.naechstes = Math.ceil((voraus - .5) * 8) / 8; this.bis = Math.max(this.bis, Math.ceil(voraus - .5)) } // nach einem Hänger nicht nachholen, sonst knallt alles auf einmal
    if (Math.abs(this.wartet - this.gewartet) > .05 || (this.wartet !== this.gewartet && this.wartet % 1 === 0)) this.#stelle()
    // Auf jeder Kick macht alles Platz und zieht dann wieder an, wie ein Atemzug je Schlag. Ganz am Ende flattert es zusätzlich in Sechzehnteln.
    while (this.bis < voraus) {
      const r = this.f > .88 ? .25 : 1, t = this.uhr.zeitFuer(this.bis), l = this.uhr.zeitFuer(this.bis + r) - t, kick = Math.abs(this.bis - Math.round(this.bis)) < 1e-6
      for (const p of [this.atem.gain, this.atem2.gain, ...this.neu ? [this.atem3.gain] : []]) { p.setValueAtTime(kick ? .16 : .6, t); if (r === 1) p.linearRampToValueAtTime(.3, t + l * .18); p.linearRampToValueAtTime(1, t + l * (r === 1 ? .7 : .9)); if (r === 1) p.setValueAtTime(1, t + l * .97) }
      if (this.heult && kick && this.weg === 'stufen') this.tempo.auf(heulen(this.#hoch(), this.grund, true), this.bis, .08)
      if (this.heult && kick && this.weg === 'anlauf') { const d = this.heult.detune, s = this.uhr.zeitFuer(this.bis + 1) - t; d.setValueAtTime(-260, t); d.linearRampToValueAtTime(0, t + s * .55) } // jeder Schlag holt neu Schwung
      this.bis += r
    }
    if (!this.familie) return
    while (this.naechstes < voraus) { const k = tritt(this.naechstes, this.kurz ? Math.min(this.f, this.enden ? .79 : .92) : this.f, this.tritt, this.familie.ende); if (k && (!this.gewartet || Math.round(this.naechstes * 8) % 4 === 0)) this.#korn(this.naechstes, k * (1 - .5 * this.gewartet)); this.naechstes += .125 }
  }
  /** Welches Korn auf welcher Sechzehntel sitzt. Die Betonungen bleiben, sonst verliert man den Takt. Die Klänge wandern: nach jedem Takt kommen zwei neue hinein, sonst hört man irgendwann nur noch das eine Klappern. */
  #mustere(n) { const wahl = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(this.zufall() * (i + 1)); [wahl[i], wahl[j]] = [wahl[j], wahl[i]] } const [a, b, c, d, e] = [0, 1, 2, 3, 4].map(i => wahl[i % n]); return [a, b, c, b, a, d, c, e] }
  /** Ein Korn. Es kreist um einen, der Kreis wird enger, und jedes nächste sitzt ein wenig höher. */
  #korn(schlag, kraft) {
    const { koerner, ton } = this.familie, { ctx, f } = this, t = Math.max(this.uhr.zeitFuer(schlag) + (f > .2 && f < WIRBEL ? .006 * this.zufall() : 0), ctx.currentTime); // Hände, keine Maschine
    const takt = Math.floor(schlag / 4), platz = Math.floor(schlag * 4 + 1e-6) % 8; if (takt !== this.takt) { this.takt = takt; const an = Math.floor(this.zufall() * 4); for (const d of [an, an + 4]) { const frei = koerner.map((_, j) => j).filter(j => !this.muster.includes(j)); if (frei.length) this.muster[d] = frei[Math.floor(this.zufall() * frei.length)] } }
    const wirbel = f >= WIRBEL, lang = this.neu && takt !== this.schweifTakt && (f < TRITT ? schlag % 4 === 0 : Math.round(schlag * 4) % 16 === 6 && schlag % .25 === 0); if (lang) this.schweifTakt = takt
    let i = this.muster[wirbel ? [2, 1, 0, 1][platz % 4] : platz] // im Wirbel nur noch zwei, drei Klänge, damit er zusammenwächst
    if (this.neu && !lang !== !koerner[i].schweif) { const w = koerner.map((_, j) => j).filter(j => !!koerner[j].schweif === !!lang); if (w.length) i = w[i % w.length] } // Der lange Schweif klingt einmal je Takt, alles andere ist trocken und kurz
    const k = koerner[i], q = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); q.buffer = ton; q.playbackRate.value = 2 ** ((-3 + 9 * f ** 1.5 + (this.zufall() - .5)) / 12)
    this.drehung += 2.4 + .5 * this.zufall(); p.pan.value = Math.sin(this.drehung) * (.95 - .5 * f); // Je dichter, desto kürzer und leiser das einzelne Korn. Sonst liegen acht übereinander, und aus Schlägen wird ein Rauschen, das die Kick zudeckt.
    const eng = this.neu ? klemm((f - .3) / .4) : 0, dauer = this.neu ? Math.min(k.dauer, lang ? 1.1 : .5 - .36 * eng) : k.dauer, staerke = dB(k.pegel + KORN + this.eigen.korn + bogen(f) - 1.5 * eng + (this.kurz ? KURZ : 0) - 2 * this.zufall()) * kraft; g.gain.setValueAtTime(staerke, t); if (this.neu) { g.gain.setValueAtTime(staerke, t + dauer * .45); g.gain.linearRampToValueAtTime(0, t + dauer) }
    q.connect(g).connect(p).connect(this.naehe); q.start(t, k.start, this.neu ? dauer * q.playbackRate.value : dauer); q.onended = () => { q.disconnect(); g.disconnect(); p.disconnect(); this.quellen = this.quellen.filter(x => x !== q) }; this.quellen.push(q)
  }
}
