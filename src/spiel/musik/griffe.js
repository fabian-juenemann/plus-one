/**
 * Die Griffe, die man schreibt: Höhen raus, Filter zu, Hi-Hat hoch, Echo, Hall, Loop. Sie drehen an der laufenden Musik, nicht an einem Extraklang.
 * Sitzt hinter beiden Decks und vor dem Raum. Einzelne Griffe kommen spätestens nach 16 Schlägen zurück.
 * Bei Wortpaaren hält die Hand den Griff bis zum letzten Wort. Ein Drop öffnet alles.
 */
import { Regler, biquad, STUFE1, STUFE2 } from './mischer.js'

/** Wie lange ein Griff bleibt, in Schlägen. */
export const DAUER = { hoehen_weg: 16, dumpf: 16, hihat: 16, hoehen_da: 8, echo: 8, hall: 12, hall_clap: 32, loop: 4 }
const ZU = 380, HOEHEN = -22, HELL = 5, sek = 60
const ECHO = 1.1, REST = .1 // so laut kommt das Echo, und so viel bleibt von der Platte, während es allein ausschwingt

export class Griffe {
  /** @param {BaseAudioContext} ctx @param {import('../kern/uhr.js').Uhr} uhr @param {AudioNode} ein @param {AudioNode} aus */
  constructor(ctx, uhr, ein, aus) {
    Object.assign(this, { ctx, uhr }); this.offenHz = ctx.sampleRate / 2; this.bis = {}
    const g = (w = 0) => { const k = ctx.createGain(); k.gain.value = w; return k }
    const tp1 = biquad(ctx, 'lowpass', this.offenHz, STUFE1), tp2 = biquad(ctx, 'lowpass', this.offenHz, STUFE2), hoch = biquad(ctx, 'highshelf', 4200), trocken = g(1)
    ein.connect(tp1).connect(tp2).connect(hoch).connect(trocken).connect(aus)
    this.filter = [tp1, tp2].map(b => new Regler(b.frequency, uhr, { exp: true, wert: this.offenHz })); this.hoehen = new Regler(hoch.gain, uhr); this.trocken = new Regler(trocken.gain, uhr)
    // Echo: ein Schlag wird geworfen und läuft als punktierte Achtel aus, ohne Bauch und jedes Mal etwas dunkler
    const eAuf = g(), eZeit = ctx.createDelay(1), eHoch = biquad(ctx, 'highpass', 200), eTief = biquad(ctx, 'lowpass', 5500), eRund = g(.62), eAus = g(ECHO)
    hoch.connect(eAuf).connect(eHoch).connect(eTief).connect(eZeit).connect(eAus).connect(aus); eZeit.connect(eRund).connect(eHoch)
    this.echoAuf = new Regler(eAuf.gain, uhr); this.echoAus = new Regler(eAus.gain, uhr); this.echoZeit = eZeit.delayTime
    // Hall: die Musik schwebt in einen großen Raum, der Bauch bleibt trocken
    const hAuf = g(), hHoch = biquad(ctx, 'highpass', 320), raum = this.raum = ctx.createConvolver(), hAus = g(); raum.normalize = true; raum.buffer = hallfahne(ctx)
    hoch.connect(hAuf).connect(hHoch).connect(raum).connect(hAus).connect(aus); this.hallAuf = new Regler(hAuf.gain, uhr); this.hallAus = new Regler(hAus.gain, uhr, { wert: 0 })
    // Eigener Weg vom Schlagzeug in denselben Raum. Zwei Stufen halten die Kick draußen, der trockene Weg bleibt stehen.
    const clap = g(); this.clap = biquad(ctx, 'highpass', 1250, STUFE1)
    this.clap.connect(biquad(ctx, 'highpass', 1250, STUFE2)).connect(clap).connect(raum); this.clapAuf = new Regler(clap.gain, uhr)
    // Loop: ein Schlag wird aufgenommen und wiederholt sich genau. Die Platte läuft stumm weiter, danach stimmt also jeder Takt noch
    const lAuf = g(), lZeit = ctx.createDelay(1), lRund = g(), lAus = g(); hoch.connect(lAuf).connect(lZeit).connect(lAus).connect(aus); lZeit.connect(lRund).connect(lZeit)
    this.loopAuf = new Regler(lAuf.gain, uhr); this.loopRund = new Regler(lRund.gain, uhr); this.loopAus = new Regler(lAus.gain, uhr); this.loopZeit = lZeit.delayTime
    // Beim Festhalten läuft die Kick nur auf der Platte. Zum Loslassen geht die Schleife selbst ins Echo.
    const fang = g(), wurf = g()
    hoch.connect(biquad(ctx, 'highpass', 180)).connect(fang).connect(lZeit)
    lZeit.connect(wurf).connect(eHoch)
    this.fang = new Regler(fang.gain, uhr); this.wurf = new Regler(wurf.gain, uhr)
  }
  /** Die Kombo hängt hinter denselben Handgriffen, aber nicht im Aufnahmekopf
   * der Schleife. So bleibt ihre Achtelpause auch bei festgehaltener Platte frei.
   * Wer ohne Kombo spielt, bekommt keinen weiteren Filter. */
  schichten(ein, aus) {
    const oben = biquad(this.ctx, 'highshelf', 4200)
    let k = ein
    for (const q of [STUFE1, STUFE2]) {
      const tief = biquad(this.ctx, 'lowpass', this.offenHz, q)
      k.connect(tief); k = tief
      this.filter.push(new Regler(tief.frequency, this.uhr, { exp: true, wert: this.offenHz }))
    }
    k.connect(oben).connect(aus)
    this.blech = new Regler(oben.gain, this.uhr)
  }
  #oben(db, schlag, dauer) {
    this.hoehen.auf(db, schlag, dauer)
    this.blech?.auf(Math.min(0, db), schlag, dauer)
  }
  #filter(hz, schlag, dauer) { for (const f of this.filter) f.auf(hz, schlag, dauer) }
  #steht(name, schlag) { return (this.bis[name] ?? -1) > schlag }

  /** @returns {{bis:number, spaet?:string}|null} bis zu welchem Schlag der Griff wirkt. null: Das Wort gehört nicht hierher. */
  greife(name, schlag, paar, spur, einzeilig, begrenzt) {
    if (paar) return this.#paar(name, schlag, paar, spur, einzeilig, begrenzt)
    if (this.paar && (DAUER[name] || name === 'loop_los')) this.offen(schlag)
    const s = schlag, d = DAUER[name]; let bis = s + (d ?? 0)
    switch (name) {
      case 'hoehen_weg': this.#oben(HOEHEN, s, 2); this.#oben(0, bis - 2, 2); break
      case 'hihat': this.#oben(HELL, s, .5); this.#oben(0, bis - 2, 2); this.bis.hoehen_weg = 0; break
      case 'dumpf': this.#filter(ZU, s, 3); this.#filter(this.offenHz, bis - 4, 4); break
      case 'hoehen_da': { // macht auf, was zu ist. Ist nichts zu, hebt es die Höhen kurz an, damit das Wort nie leer bleibt
        const zu = this.#steht('dumpf', s), weg = this.#steht('hoehen_weg', s); if (zu) this.#filter(this.offenHz, s, 4); this.#oben(weg ? 0 : zu ? this.hoehen.ziel : HELL * .8, s, weg ? .25 : .5); if (!weg && !zu) this.#oben(0, bis - 2, 2); else bis = s + 4
        this.bis.dumpf = this.bis.hoehen_weg = 0; break
      }
      // Ein Schlag wird geworfen, die Platte schweigt drei Schläge, auf der nächsten Eins ist sie wieder da (blind 9 von 10, mit halb lauter Platte 7)
      case 'echo': { const t = Math.max(this.uhr.zeitFuer(s), this.uhr.jetzt()); this.echoZeit.setValueAtTime(.75 * sek / this.uhr.bpmBei(s), t); this.echoAus.auf(ECHO, s); this.echoAuf.auf(1, s); this.echoAuf.auf(0, s + 1); if (!this.#steht('loop', s)) { this.trocken.auf(REST, s + 1, .1); this.trocken.auf(1, s + 4) } break }
      case 'hall_clap':
        if (this.#steht('hall', s)) { this.hallAuf.auf(0, s); this.trocken.auf(1, s); this.bis.hall = s }
        // 1 + .11 bleibt unter +1 dB, auch wenn trockener Anschlag und Send gleichphasig sind.
        this.clapAb = s; this.clapAuf.auf(.11, s); this.hallAus.auf(1, s); this.#clapBis(bis); break
      case 'hall': this.clapZu(s); this.hallAus.auf(.95, s); this.hallAuf.auf(.9, s, 3); this.hallAuf.auf(0, s + 8); this.hallAus.auf(0, s + 8, 4); this.trocken.auf(.72, s, 4); this.trocken.auf(1, s + 8); break
      case 'loop': { // etwa vier Schläge, und immer bis auf eine Eins. Acht fanden alle Hörer zu lang
        bis = Math.ceil((s + 3) / 4 - 1e-6) * 4
        const bpm = this.uhr.bpmBei(s), n = Math.round(sek / bpm * this.ctx.sampleRate) / this.ctx.sampleRate, t = Math.max(this.uhr.zeitFuer(s), this.uhr.jetzt()); this.loopZeit.setValueAtTime(n, t)
        this.loopAuf.auf(1, s); this.loopAuf.auf(0, s + 1); this.loopRund.auf(1, s + 1); this.loopRund.auf(0, bis); this.trocken.auf(0, s + 1); this.loopAus.auf(1, s + 1); this.trocken.auf(1, bis); this.loopAus.auf(0, bis); this.loopAb = s; break
      }
      case 'loop_los': { // lässt auf der nächsten Eins los, nie mitten im Takt. Einmal muss er sich wiederholt haben, sonst war er gar nicht da
        if (!this.#steht('loop', s)) return { bis: s }
        const eins = Math.ceil(s / 4 - 1e-6) * 4; bis = Math.min(this.bis.loop, eins < this.loopAb + 2 ? eins + 4 : eins); this.#loopZu(bis); break
      }
      default: return null
    }
    if (d) this.bis[name] = bis; return { bis }
  }
  #paar(name, s, art, spur, einzeilig, begrenzt) {
    const enger = art === 'enger', los = art === 'los', p = this.paar
    if (los) {
      if (!p || name !== (p.name === 'loop' ? 'loop_los' : p.name === 'bass_weg' ? 'bass_da' : p.name === 'kick_weg' ? 'kick_da' : 'hoehen_da')) return null
      if (s > this.bis[p.name] || ((p.ruht || p.begrenzt) && s === this.bis[p.name])) { this.paar = null; return { bis: s + 2, spaet: p.name } }
      if (p.name === 'loop') {
        // Nur eine halbe Runde ins punktierte Echo. Auch nach einer Denkpause liegt der Schlag noch im Speicher.
        this.echoZeit.setValueAtTime(.75 * sek / this.uhr.bpmBei(s), this.uhr.zeitFuer(s))
        this.wurf.auf(1, s); this.wurf.auf(0, s + .5); this.loopRund.auf(0, s + .5)
        this.echoAus.auf(.11, s); this.echoAus.auf(0, s + 5, 2); this.bis.wurf = s + 7
        // War die Schleife schon verklungen, kommt ihr Ansatz noch einmal direkt auf den Schlag.
        const verklungen = p.ruht && !p.einzeilig
        if (verklungen) { this.loopAus.auf(.4, s, .03); this.trocken.auf(.68, s, .03) }
        const auf = verklungen ? s + .18 : s
        this.loopAus.auf(0, auf, .12); this.trocken.auf(1, auf, .12)
      } else {
        p.spur?.auf(1, s, .1); this.#filter(this.offenHz, s, .25); this.#oben(0, s, .25)
      }
      this.paar = null; this.bis[p.name] = s
      return { bis: name === 'loop_los' ? s : s + 1 }
    }
    if (enger && p?.name !== name) return null
    // Nachgreifen verschiebt die Eins nicht und nimmt die Spur kein zweites Mal weg.
    if (enger && p.begrenzt) {
      if (!this.#steht(name, s)) return null
      this.#filter(1400, s, .5); this.#filter(this.offenHz, this.bis[name], 1)
      return { bis: this.bis[name] }
    }
    if (!enger) this.offen(s)
    this.paar = { name, einzeilig, begrenzt, spur: name === 'bass_weg' || name === 'kick_weg' ? spur : null }
    this.bis[name] = Infinity
    if (name === 'loop') {
      const n = Math.round(sek / this.uhr.bpmBei(s) * this.ctx.sampleRate / (enger ? 2 : 1)) / this.ctx.sampleRate
      // Vor dem kürzeren Schnitt kurz abblenden. Der halbe Schlag stammt noch aus derselben Aufnahme.
      if (enger) this.loopAus.auf(0, s - .02, .02)
      this.loopZeit.setValueAtTime(n, this.uhr.zeitFuer(s))
      if (!enger) { this.fang.auf(1, s); this.fang.auf(0, s + 1); this.loopRund.auf(1, s + 1) }
      const ab = enger ? s : s + 1
      this.trocken.auf(enger ? .55 : .65, ab, .05); this.loopAus.auf(enger ? .53 : .43, ab, .05)
    } else if (this.paar.spur) {
      spur.auf(0, s, .1); if (enger) this.#filter(1400, s, .5)
      // Reicht die Zeit nicht, kommt die Spur auf der letzten Eins zurück. Sonst gehören alle 32 Schläge der Hand.
      if (begrenzt || einzeilig) { this.bis[name] = begrenzt ? Math.floor(s / 4) * 4 + 32 : s + 32; spur.auf(1, this.bis[name], 1) }
    } else if (name === 'dumpf') this.#filter(enger ? ZU : 1100, s, 1)
    else this.#oben(enger ? HOEHEN : -12, s, .5)
    return { bis: this.bis[name] }
  }
  /** Eine einzelne Zeile gibt die Platte weich frei. Bei Pluszeilen findet die Hand die Schleife auch später noch. */
  ruhe(s) {
    const p = this.paar
    if (!p || p.ruht) return
    p.ruht = true
    if (p.einzeilig) {
      if (!this.#steht(p.name, s)) return
      if (p.spur) p.spur.auf(1, s, 1)
      else if (p.name === 'loop') { this.loopAus.auf(0, s, 1); this.trocken.auf(1, s, 1); this.loopRund.auf(0, s + 1) }
      else if (p.name === 'dumpf') this.#filter(this.offenHz, s, 1)
      else this.hoehen.auf(0, s, 1)
      this.bis[p.name] = s
      return { name: p.name, schlag: s }
    }
    if (p.name === 'loop') { this.loopAus.auf(0, s, 2); this.trocken.auf(1, s, 2) }
    else if (p.name === 'hoehen_weg') this.#oben(-6, s, 2)
    else if (p.name === 'dumpf') this.#filter(Math.min(3000, this.offenHz * .85), s, 2)
    else p.spur.auf(.55, s, 2)
  }
  #clapBis(bis) {
    this.bis.hall_clap = bis; this.clapAuf.auf(0, bis - 1); this.hallAus.auf(0, bis - .5, .5)
  }
  /** Erst mit dem letzten Zeichen steht fest, wie lange die Hand gebraucht hat. */
  clapFertig(s) {
    if (!this.#steht('hall_clap', s)) return
    const bis = Math.max(this.clapAb + 8, s + 4)
    if (bis >= this.bis.hall_clap) return
    this.#clapBis(bis); return { schlag: this.clapAb, bis }
  }
  clapZu(s) {
    if (!this.#steht('hall_clap', s)) return
    this.bis.hall_clap = s; this.clapAuf.auf(0, s); this.hallAus.auf(0, s)
  }
  #loopZu(s) { this.loopAuf.auf(0, s); this.loopRund.auf(0, s); this.loopAus.auf(0, s); this.trocken.auf(1, s); this.bis.loop = s }
  /** Alles offen: Auf der Eins eines Drops, hinter einer Tür und in der Stille davor hat kein Griff etwas zu suchen. */
  offen(schlag, dauer = 0) {
    if (this.paar && !this.#steht(this.paar.name, schlag)) this.paar = null
    if (!Object.values(this.bis).some(b => b > schlag)) return
    if (this.#steht('hall_clap', schlag)) this.clapZu(schlag); else this.hallAus.auf(0, schlag, dauer + 1)
    const ausklang = this.paar || this.#steht('wurf', schlag) ? 0 : dauer + 1
    this.paar?.spur?.auf(1, schlag); this.paar = null
    this.fang.auf(0, schlag); this.wurf.auf(0, schlag)
    this.#filter(this.offenHz, schlag, dauer); this.#oben(0, schlag, dauer); this.trocken.auf(1, schlag, dauer); this.echoAuf.auf(0, schlag); this.echoAus.auf(0, schlag, ausklang); this.hallAuf.auf(0, schlag); this.#loopZu(schlag); this.bis = {}
  }
}

/** Zweieinhalb Sekunden Nachhall aus Rauschen, links und rechts verschieden, hinten dunkler. Immer derselbe, damit jede Nacht gleich klingt. */
function hallfahne(ctx, dauer = 2.5) {
  const n = Math.round(dauer * ctx.sampleRate), b = ctx.createBuffer(2, n, ctx.sampleRate); let z = 20251
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let v = 0; for (let i = 0; i < n; i++) { z = z * 48271 % 2147483647; const t = i / n; v += (z / 1073741823.5 - 1 - v) * (.75 - .6 * t); d[i] = v * Math.exp(-6.9 * t) * Math.min(1, i / 480) } }
  return b
}
