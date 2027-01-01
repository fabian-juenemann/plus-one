// Eine Tür, eine Tonuhr. Nur im Vorraum, vor der Übergabe an das Deck.
// Die Aufnahmen liegen bereits im Spiel. Keine zweite Vorschau der Platte.
async function objekt(ctx, name) {
  const { geraeusche } = name === 'blechdose' ? await import('./blechdose.js')
    : name === 'pult_auf' ? await import('../musik/barngeraeusche.js')
      : await import('./comicgeraeusche.js')
  if (ctx.state === 'closed') return
  const daten = Uint8Array.from(atob(geraeusche[name]), c => c.charCodeAt(0))
  return ctx.decodeAudioData(daten.buffer)
}

// Erste Reflexion auf der anderen Seite. Das trockene Signal behält seinen Ort.
// Abstand in Sekunden, relativer Pegel und obere Grenzfrequenz in Hz.
const HOF = [.017, .045, 4200], KLEIN = [.011, .12, 3400], HALLE = [.039, .16, 2400]
// Küche, Fenster, Stuhl, Band, Dose auf der Leihbox, Kabel, Kerben.
const BILDER = ['p1', 'p2', 'p3', 'p4', 'p6', '00', 'p5']
// Nur der Weg zum eigenen Set öffnet die Tür. Im Archiv bleibt sie angelehnt.
const PROLOG = [
  ['schuhe', .23, -5, 1.36, KLEIN],
  ['kabel', .13, 0, .72, HOF],
  ['werkstatt', -.21, -9, .16, HOF],
  // Mitten auf der Box. Luft bis zum Abriss und Platz fürs Andrücken.
  ['band', .12, -5.5, 1.62, [.012, .055, 6500]],
  ['blechdose', -.35, -7, 1.62, [.015, .048, 5600]],
  ['kabel', .24, -6, .66, HOF],
  ['pult_auf', -.11, -11, .38, HOF]
]
const ORT = {
  barn: HOF, 'elise-yard': [.024, .085, 3800], 'elise-indoor': KLEIN,
  waterbridge: [.016, .10, 3900], kstreet: [.031, .14, 2600], housegarden: KLEIN,
  rombus: HALLE, kisskat: [.019, .13, 3300], trezor: [.021, .16, 2300],
  globe: [.022, .11, 3500], berghall: [.052, .15, 2250], sunrise: KLEIN
}

function blende(g, wert, t, tau) {
  if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t)
  else {
    const alt = g.value
    g.cancelScheduledValues(t)
    g.setValueAtTime(alt, t)
  }
  g.setTargetAtTime(wert, t, tau)
  if (!wert) g.setValueAtTime(0, t + tau * 8)
}

export class FoyerTon {
  constructor(ctx, halle, { lade = objekt, jetzt = () => performance.now(),
    warte = (fn, ms) => setTimeout(fn, ms), streiche = id => clearTimeout(id) } = {}) {
    this.ctx = ctx
    this.lade = lade
    this.jetzt = jetzt
    this.warte = warte
    this.streiche = streiche
    this.tuer = ctx.createGain()
    this.objekte = ctx.createGain()
    this.tuer.gain.value = this.objekte.gain.value = 0
    this.tuer.connect(halle)
    this.objekte.connect(halle)
    this.phase = 'menue'
    this.frei = this.abgegeben = this.vorbei = false
    this.verborgen = !!globalThis.document?.hidden
    this.pegel = this.nr = 0
    this.zuletzt = -Infinity
    this.gehoert = new Set()
  }
  vorbereiten() {
    // Vor der ersten Geste nur dekodieren. Kein start(), kein resume().
    if (this.lade !== objekt || this.schritte || this.vorbei || this.abgegeben) return
    this.schritte = objekt(this.ctx, 'schuhe').catch(() => null)
  }
  get offen() {
    return this.frei && !this.verborgen && this.pegel > 0 && !this.vorbei && !this.abgegeben
  }
  wecke() {
    if (this.frei) return
    this.frei = true
    this.#stelle()
  }
  laut(wert) {
    const alt = this.pegel
    this.pegel = Number.isFinite(wert) ? Math.min(1, Math.max(0, wert)) : 0
    if (alt === this.pegel) return
    if (!alt || !this.pegel) this.#stelle()
    else if (this.offen && this.ctx.state !== 'closed')
      blende(this.objekte.gain, this.pegel, this.ctx.currentTime, .024)
  }
  verdeckt(an) {
    if (an === this.verborgen) return
    this.verborgen = an
    if (this.abgegeben && !this.vorbei && this.ctx.state !== 'closed') {
      blende(this.tuer.gain, this.frei && this.pegel > 0 && !an ? 1 : 0, this.ctx.currentTime, .012)
      return
    }
    this.#stelle()
  }
  #stelle() {
    if (this.vorbei || this.abgegeben || this.ctx.state === 'closed') return
    const t = this.ctx.currentTime
    const lesen = this.phase === 'buch'
    if (!this.offen) this.#aus()
    const stumm = !this.offen || this.phase === 'gast'
    const ziel = stumm ? 0 : lesen ? this.bett : 1
    blende(this.tuer.gain, ziel, t, stumm ? .012 : lesen && this.ausfall ? .023 : lesen ? .095 : .14)
    if (this.offen && this.phase === 'menue') this.tuer.gain.setTargetAtTime(.39, t + 17, 4)
    blende(this.objekte.gain, stumm ? 0 : this.pegel, t, .012)
  }
  #aus() {
    if (this.buchPause) this.ctx.removeEventListener('statechange', this.buchPause)
    this.buchPause = null
    this.nr++
    if (this.timer != null) this.streiche(this.timer)
    this.timer = null
    this.stop?.()
    this.stop = null
  }
  // Einmal die Hülle unter der Hand. Kein Ton für jedes weitere Menüfeld.
  fokus(richtung) {
    if (!this.offen || this.phase !== 'menue' || !richtung || this.gehoert.has('platte')) return
    this.#spiele('platte', -.18 * Math.sign(richtung), -17, .24, HOF, 170)
  }
  // Die Auswahl darf der Tonquelle vorauslaufen oder umgekehrt.
  ziel(raum, neu) {
    if (this.zielort === raum && this.neu === neu) return
    this.zielort = raum
    this.neu = neu
    this.#aus()
    this.#entdecken()
  }
  angekommen(raum) {
    if (this.ort === raum) return
    this.ort = raum
    if (this.phase === 'menue') this.#stelle()
    this.#entdecken()
  }
  #entdecken() {
    const ort = this.ort
    if (this.timer != null || !this.neu || !Object.hasOwn(ORT, ort) || ort !== this.zielort ||
        !this.offen || this.phase !== 'menue' || this.gehoert.has('werkstatt')) return
    this.timer = this.warte(() => {
      this.timer = null
      if (this.phase === 'menue' && this.neu && this.ort === ort && this.zielort === ort)
        this.#spiele('werkstatt', .31, -19, .4, ORT[ort], 230)
    }, 850)
  }
  buch(nr, index, warteAufBild = false, auftritt = false, zweite = false) {
    this.#aus()
    if (nr === 12 && index === 0 && this.gehoert.has('schluss:12b')) this.zurueck846 = true
    this.phase = 'buch'
    this.zweite = auftritt && nr === 0 && zweite
    this.prolog = auftritt && nr === 0 && !this.zweite
    this.ausfall = auftritt && nr === 5 && index === 1
    if (this.zweite) this.bett = [.58, .49, .81][index] ?? .58
    else if (this.prolog) this.bett = [.68, .72, .78, .64, .68, .92, .74][index] ?? .68
    else if (this.ausfall || (nr === 0 && index === 6)) this.bett = 0
    else this.bett = auftritt && nr > 0 && nr < 12 && nr !== 5 ? .58 : .065
    this.#stelle()
    if (warteAufBild && this.ctx.addEventListener) {
      let lief = this.ctx.state === 'running'
      this.buchPause = () => {
        if (this.ctx.state === 'running') lief = true
        else if (lief || this.ctx.state === 'closed') this.#aus()
      }
      this.ctx.addEventListener('statechange', this.buchPause)
    }
    if (!warteAufBild) this.bildTon(nr, index)
  }
  bildTon(nr, index, schlussschritt = false, bild, tuer) {
    if (!this.offen || this.phase !== 'buch' || this.zweite) return
    // Nur die tatsächliche Übergabe zeigt wieder Minas Kabel aus Blatt 00.
    if (nr === 12 && index === 1 && schlussschritt) {
      if (bild === '12') return this.#spiele('kabel', .24, -10, .66, HOF, 450, 'schluss:12')
      if (bild === '12b') {
        const w = new URLSearchParams(globalThis.location?.search).getAll('heimweg1346')
        if (!w.length || (w.length === 1 && w[0] === '1')) {
          if (this.gehoert.has('schluss:12b')) {
            if (!this.zurueck846 || !(this.ctx.currentTime >= this.ab846 + 1.6)) return
            return this.#spiele('schuhe', -.22, -16, .81, HOF, 450, 'schluss:12b:r', .4)
          }
          this.ab846 = this.ctx.currentTime
          return this.#spiele('schuhe', -.22, -12, 1.21, HOF, 450, 'schluss:12b')
        }
      }
      return this.#spiele('schuhe', -.26, -15, .48, KLEIN, 450)
    }
    if (nr === 0 && bild != null && bild !== BILDER[index]) return
    if (this.prolog && nr === 0 && PROLOG[index])
      // Auf p2 liegt der Stecker schon in der Hand. Auf 00 hören wir
      // wieder den ganzen Griff, wenn Mina uns das Kabel reicht.
      return this.#spiele(...PROLOG[index], 600, 'prolog:' + index, index === 1 ? .072 : 0, tuer)
    // Ohne Auftritt behält der Vorraum seine beiden ursprünglichen Kontakte.
    if (nr || !this.offen) return
    if (index === 0) this.#spiele('schuhe', -.26, -11, 1.5, KLEIN, 450)
    if (index === 5) this.#spiele('kabel', .24, -15, .66, HOF, 320)
  }
  wechsel(phase) {
    this.#aus()
    this.phase = phase
    this.#stelle()
  }
  async #spiele(name, pan, db, dauer, raum, frist, marke = name, versatz = 0, tuer) {
    // Der erste Schritt ist unabhängig vom Griff an der Menühülle.
    const kleben = marke === 'prolog:3' && name === 'band'
    const dose = name === 'blechdose'
    const abstand = marke === 'prolog:0' || kleben || dose ? 0 : marke === name ? 710 : 240
    if (!this.offen || this.gehoert.has(marke) || this.jetzt() - this.zuletzt < abstand) return
    const ctx = this.ctx, nr = this.nr, start = this.jetzt(), knoten = []
    const frei = () => { for (const k of knoten) k.disconnect() }
    if (marke === name) this.gehoert.add(name)
    try {
      const warm = name === 'schuhe' && this.schritte ? await this.schritte : null
      if (nr !== this.nr) return
      const ton = warm ?? await this.lade(ctx, name)
      if (!ton || nr !== this.nr || !this.offen || ctx.state !== 'running' ||
          this.jetzt() - start > frist || !(ton.duration > .05)) return
      const [abstand, anteil, hz] = raum
      let t = ctx.currentTime + .008
      const d = Math.min(dauer, ton.duration)
      // Der Deckel erhält keinen zweiten Bass. Den ersten Kontakt mit der
      // linken Box auf den nächsten freien Schlag der laufenden Vorschau legen.
      if (dose && tuer?.laeuft && !tuer.vorbei) {
        const eins = tuer.eins, schritt = tuer.takt / 4
        if (Number.isFinite(eins) && schritt >= .25 && schritt <= .8 && Math.abs(eins - t) < 4)
          t = eins + Math.max(0, Math.ceil((t - eins) / schritt)) * schritt
      }
      const q = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter()
      const hin = ctx.createStereoPanner(), rueck = ctx.createStereoPanner()
      const wand = ctx.createDelay(.08), leise = ctx.createGain()
      knoten.push(q, g, f, hin, wand, leise, rueck)
      this.stop = () => {
        if (ctx.state === 'closed') return frei()
        const ab = ctx.currentTime
        blende(g.gain, 0, ab, .008)
        q.stop(t > ab ? ab : ab + .05)
      }
      q.onended = () => {
        if (nr === this.nr) this.stop = null
        // Der letzte, sehr leise Rückwurf darf noch durch die Leitung.
        setTimeout(frei, 90)
      }
      q.buffer = ton
      hin.pan.value = pan
      rueck.pan.value = -.74 * pan
      f.type = 'lowpass'
      f.frequency.value = hz
      f.Q.value = -5
      wand.delayTime.value = abstand
      leise.gain.value = anteil
      q.connect(g).connect(f).connect(hin).connect(this.objekte)
      f.connect(wand).connect(leise).connect(rueck).connect(this.objekte)
      const v = 10 ** (db / 20)
      g.gain.value = 0
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(v, t + .005)
      g.gain.setValueAtTime(v, t + (kleben || dose ? d - Math.min(.09, d * .2) : d * .63))
      g.gain.linearRampToValueAtTime(0, t + d)
      q.start(t, versatz, d)
      this.gehoert.add(marke)
      this.zuletzt = this.jetzt()
    } catch {
      if (this.nr === nr) this.stop = null
      frei()
    }
  }
  abgeben(master) {
    if (this.abgegeben || this.vorbei) return
    this.#aus()
    this.abgegeben = true
    this.objekte.disconnect()
    this.tuer.disconnect()
    this.tuer.connect(master)
    blende(this.tuer.gain, this.frei && this.pegel > 0 && !this.verborgen ? 1 : 0, this.ctx.currentTime, this.verborgen ? .012 : .08)
  }
  ende() {
    if (this.vorbei) return
    this.vorbei = true
    this.#aus()
    this.tuer.disconnect()
    this.objekte.disconnect()
  }
}
