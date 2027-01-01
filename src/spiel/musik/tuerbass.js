/**
 * Der Bass hinter der Tür: Beim Raumwechsel mit einer Zahl lädt die Seite neu, und bis der Raum steht, vergehen Sekunden. So lange hört man die neue Party schon dumpf, wie im Gang vor einem Club.
 * Die alte Seite wählt die erste Platte des neuen Raums und legt einen Zettel in sessionStorage (`hinterlege`). Die neue Seite liest ihn (`nimmZettel`), holt eine einzige kleine Datei und spielt sie sofort.
 * Die Datei (musik/tuer/KENNUNG.pcm) hat acht Takte Kick und Bass ab `groove`, als rohe Zahlen, damit nichts ausgepackt werden muss: acht Float32 (Fassung, Rate, Takte, bpm, groove, erster, Faktor, 0), dann Int16.
 * Alles ist im Voraus geplant, eine Quelle in Schleife. Der Hauptfaden steht beim Laden oft still und könnte nichts nachreichen.
 * Steht der Raum, setzt dieselbe Platte auf der nächsten Eins an derselben Stelle ein, zuerst genauso dumpf, und die Tür geht einen Takt lang auf. Passt etwas nicht, blendet der Türbass über einen Takt aus, und das Spiel beginnt wie ohne ihn.
 * Aus: TUER = false, ?ohnetuer=1 oder die Zeile musik/tuer/ in bau3/weglassen.txt.
 */
import { biquad, Regler, STUFE1, STUFE2 } from './mischer.js'
export const TUER = true
const FELD = 'tuerbass', KOPF = 32, ALT = 30000 // ms: Ein älterer Zettel gehört zu keinem Wechsel mehr
/** Pegel gegen die volle Musik. Der Einlass steht bei .5 und 170 Hz, lauter und heller wird es hier nie. */
const FERN = .15, NAH = .45, HZ = [120, 160], WEG = 7 // Sekunden bis ganz nah
const ANFANG = .012, SCHNITT = .006, LANG = 40, AUF = 4 // Sekunden, Sekunden, Sekunden bis er von selbst geht, Schläge, bis die Tür offen ist
const ab = s => s.groove ?? s.einstieg ?? 0, tempo = s => s.spieltempo ?? s.bpm, dB = x => 10 ** (x / 20)

/** Auf der alten Seite, kurz bevor sie geht. bass = Klangprofil des neuen Raums (musik/bass.js), laut = Reglerstellung für die Musik. */
export function hinterlege(merk, { adresse, raum, stueck, laut, bass, stumm = false }) {
  const platte = TUER && stueck && stueck.id !== 'mode-two' ? { id: stueck.id, bpm: stueck.bpm, tempo: tempo(stueck), groove: ab(stueck), erster: stueck.erster } : null
  merk?.setItem(FELD, JSON.stringify({ adresse, raum, platte, laut, bass, stumm, zeit: Date.now() }))
}
/** Auf der neuen Seite, immer einmal: Der Zettel ist danach weg. Er gilt nur beim direkten Wechsel und nur für diese Adresse. */
export function nimmZettel(merk, adresse, direkt) {
  const t = merk?.getItem(FELD); merk?.removeItem(FELD); if (!direkt || !t) return null
  try { const z = JSON.parse(t); return z.adresse === adresse && z.platte?.id !== 'mode-two' && Math.abs(Date.now() - z.zeit) < ALT ? z : null } catch { return null }
}

export class Tuerbass {
  /** @param {{ctx:AudioContext, ziel:AudioNode, zettel:object, lies:(pfad:string)=>Promise<ArrayBuffer|null>, fenster?:EventTarget, seite?:Document}} o ziel liegt vor dem Begrenzer */
  constructor({ ctx, ziel, zettel, lies, fenster = globalThis.window, seite = globalThis.document, plakat = false }) {
    Object.assign(this, { ctx, ziel, zettel, fenster, seite, plakat, stumm: !!zettel.stumm, laeuft: false, vorbei: false })
    this.uhr = { jetzt: () => ctx.currentTime, zeitFuer: t => t } // für Regler: hier zählen Sekunden
    this.taste = e => { if (e.key === 'ArrowLeft' && !e.repeat) this.stelleStumm(!this.stumm) }; this.sicht = () => this.#still()
    fenster?.addEventListener('keydown', this.taste); seite?.addEventListener('visibilitychange', this.sicht)
    this.bereit = zettel.platte && zettel.platte.id !== 'mode-two' ? this.#beginne(lies).catch(e => { console.warn('Kein Bass hinter der Tür:', e.message); return false }) : Promise.resolve(false)
  }
  async #beginne(lies) {
    const { ctx } = this, p = this.zettel.platte, gepackt = await lies(`musik/tuer/${p.id}.pcm`); if (this.vorbei || !gepackt || gepackt.byteLength < KOPF + 2) return false
    const b = entfalteTuer64(gepackt)
    const [fassung, rate, takte, bpm, groove, erster, faktor] = new Float32Array(b, 0, 8), f = Math.fround
    if (fassung !== 1 || bpm !== f(p.bpm) || groove !== f(p.groove) || erster !== f(p.erster)) return false // Die Platte wurde seitdem neu gerechnet
    const zahlen = new Int16Array(b, KOPF), puffer = ctx.createBuffer(1, zahlen.length, rate), y = puffer.getChannelData(0); for (let i = 0; i < y.length; i++) y[i] = zahlen[i] * faktor / 32767
    const q = this.quelle = ctx.createBufferSource(); q.buffer = puffer; q.loop = true; q.loopStart = 0; q.loopEnd = takte * 240 / p.bpm; q.playbackRate.value = p.tempo / p.bpm
    const tp = [STUFE1, STUFE2].map(g => biquad(ctx, 'lowpass', HZ[0], g)), eq = (this.zettel.bass?.filter ?? []).map(x => biquad(ctx, x.type, x.frequency, x.q ?? .707, x.gain ?? 0))
    const vor = ctx.createGain(), laut = ctx.createGain(), still = this.stillKnoten = ctx.createGain(); vor.gain.value = dB(this.zettel.bass?.preamp ?? 0); still.gain.value = this.#offen()
    this.knoten = [q, ...tp, ...eq, vor, laut, still]; this.knoten.reduce((a, x) => (a.connect(x), x)); still.connect(this.ziel)
    const t = this.t0 = ctx.currentTime + .02; this.takte = takte; this.takt = 240 / p.tempo; this.ende = this.plakat ? Infinity : t + LANG
    this.tiefpass = tp.map(x => new Regler(x.frequency, this.uhr, { exp: true, wert: HZ[0] })); for (const x of this.tiefpass) x.auf(HZ[1], t, WEG)
    const l = this.zettel.laut; this.laut = new Regler(laut.gain, this.uhr, { exp: true, wert: 1e-4 }); this.laut.auf(FERN * l, t, ANFANG); this.laut.auf(NAH * l, t + ANFANG, WEG); if (!this.plakat) this.laut.auf(0, this.ende, 4)
    q.onended = () => this.#raeume(); q.start(t); if (!this.plakat) q.stop(this.ende + 4.1); this.laeuft = true; this.seit = globalThis.performance?.now(); return true
  }
  #offen() { return this.stumm || this.seite?.hidden ? 0 : 1 }
  #still() { this.stillKnoten?.gain.setTargetAtTime(this.#offen(), this.ctx.currentTime, .02) }
  #raeume() { this.laeuft = false; for (const k of this.knoten ?? []) k.disconnect(); this.knoten = null; if (this.plakat) { this.quelle = this.laut = this.tiefpass = this.stillKnoten = this.ziel = null } }
  #los() { this.vorbei = true; this.fenster?.removeEventListener('keydown', this.taste); this.seite?.removeEventListener('visibilitychange', this.sicht) }

  /** Ab jetzt hört das Spiel selbst auf die Taste. @returns {boolean} ob es stumm ist */
  nimmStumm() { this.fenster?.removeEventListener('keydown', this.taste); return this.stumm }
  /** Auch nach der Übergabe spielt die Quelle noch bis zur Eins. */
  stelleStumm(stumm) { if (this.stumm !== stumm && (this.laeuft || !this.vorbei)) { this.stumm = stumm; this.#still() } }
  /** Kann genau diese Platte ohne Naht übernehmen? */
  passt(stueck, raum) {
    const p = this.zettel.platte; if (!this.laeuft || this.vorbei || !stueck || raum !== this.zettel.raum || this.ctx.currentTime > this.ende - 4) return false
    return stueck.id === p.id && stueck.bpm === p.bpm && tempo(stueck) === p.tempo && ab(stueck) === p.groove && stueck.erster === p.erster
  }
  /** Die letzte Eins vor jetzt. Darauf stellt das Spiel seine Uhr, dann liegen beide auf einem Raster. */
  get eins() { return this.t0 + Math.max(0, Math.floor((this.ctx.currentTime - this.t0) / this.takt)) * this.takt }
  /**
   * Auf diesem Schlag übernimmt das Deck an derselben Stelle der Platte, erst genauso dumpf und leise, dann geht die Tür auf. Der Türbass ist auf der Eins weg, eine zweite Kick gibt es nicht.
   * @param {object} k Kanal, auf dem tonregie.beginne die Platte schon aufgelegt hat @param {number} regler Stellung des Lautstärkereglers dahinter
   */
  uebergib(k, schlag, uhr, regler) {
    this.#los(); const t = uhr.zeitFuer(schlag), n = Math.round((t - this.t0) / this.takt) % this.takte, jetzt = uhr.schlagGeplant()
    k.deck.springe(schlag, this.zettel.platte.groove + n)
    k.pegel.auf(regler > 0 ? Math.min(1, this.laut.bei(t) / regler) : 1, jetzt); k.pegel.auf(1, schlag, AUF)
    k.tiefpass.auf(this.tiefpass[0].bei(t), jetzt); k.tiefpass.auf(k.auf, schlag, AUF)
    this.laut.auf(0, t - SCHNITT, SCHNITT + .002); this.quelle.stop(t + .05); return n
  }
  /** Die Party hinter der Tür verklingt über einen Takt. */
  zu(dauer = this.takt) { if (this.vorbei) return; this.#los(); if (!this.laeuft) return; const t = this.ctx.currentTime; this.laut.auf(0, t, dauer); this.quelle.stop(t + dauer + .05) }
}

function entfalteTuer64(daten) {
  const v = new DataView(daten), tag = v.getUint32(0), n = v.getUint32(4, true)
  const schritt = tag === 0x54423031 ? 4 : tag === 0x54423032 ? 2 : 0
  if (!schritt || n < 512 || n > 200000 ||
      daten.byteLength !== 552 + 2 * Math.ceil(n / schritt) ||
      v.getFloat32(8, true) !== 1 || v.getFloat32(12, true) !== 6000 ||
      v.getFloat32(16, true) !== 8 || Math.ceil(8 * 240 / v.getFloat32(20, true) * 6000) + 4 !== n ||
      !(v.getFloat32(32, true) > 0 && v.getFloat32(32, true) < 8)) {
    throw Error('Ungültiger Türbass B166')
  }
  const roh = new ArrayBuffer(32 + 2 * n)
  new Uint8Array(roh, 0, 32).set(new Uint8Array(daten, 8, 32))
  const y = new Int16Array(roh, 32), z = new Int16Array(daten, 552)
  y.set(new Int16Array(daten, 40, 128))
  y.set(new Int16Array(daten, 296, 128), n - 128)
  // Direkte Proben und dazwischen ein symmetrischer, mit Blackman
  // gefensterter Sinc. Keine Verzögerung gegenüber der Deckuhr.
  for (let i = 128; i < n - 128; i += schritt) y[i] = z[i / schritt]
  for (let phase = 1; phase < schritt; phase++) {
    const h = new Float64Array(64)
    for (let j = 0; j < 64; j++) {
      const a = Math.PI * (phase / schritt - (j - 31))
      h[j] = Math.sin(a) / a * (.42 + .5 * Math.cos(a / 32) + .08 * Math.cos(a / 16))
    }
    for (let i = 128 + phase; i < n - 128; i += schritt) {
      const start = (i - phase) / schritt - 31
      let x = 0
      for (let j = 0; j < 64; j++) x += z[start + j] * h[j]
      y[i] = Math.max(-32768, Math.min(32767, Math.round(x)))
    }
  }
  return roh
}
