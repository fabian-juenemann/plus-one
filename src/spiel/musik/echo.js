import { biquad, STUFE1, STUFE2 } from './mischer.js'

// Untere und obere Grenze, Länge des Ausschnitts in Schlägen, maximaler
// Rückweg relativ zur abgeglichenen Restspur. Im Freien und am Wasser
// bleibt die Anlage trocken. Die eigentliche Raumantwort folgt im Spiel.
const raeume = new Map([
  ['trezor',      [470, 2400, .22, .19]],
  ['rombus',       [400, 3100, .25, .17]],
  ['kstreet',      [510, 2700, .22, .18]],
  ['berghall',    [380, 2350, .29, .16]],
  ['globe',      [350, 3800, .28, .20]],
  ['elise-indoor',  [390, 3500, .26, .18]],
  ['kisskat',      [360, 3100, .31, .17]],
  ['housegarden',[320, 4400, .33, .16]],
  ['sunrise', [340, 4000, .34, .18]]
])

// Einmal durch das Delay, ohne Rückführung. Beide Flanken liegen auf
// der Audiouhr. Auch ein verspäteter Spieltick verlängert das Echo nie.
function fenster(g, von, bis, wert, aus) {
  g.value = 0
  g.setValueAtTime(0, von)
  g.linearRampToValueAtTime(wert, von + .008)
  g.setValueAtTime(wert, bis - aus)
  g.linearRampToValueAtTime(0, bis)
}

function belegt(m, s) {
  const p = m.pult
  return p?.paar || ['echo', 'loop', 'wurf', 'hall'].some(n => p?.bis?.[n] > s)
}

// Rombus. Die oberen Mitten der Restspur ziehen einmal durch den Raum.
// Dieselbe gefilterte Mitte links addieren und rechts abziehen. Beim
// Zusammenlegen fällt die Bewegung exakt weg, die Platte bleibt stehen.
// Aus dem letzten Bogen antwortet nur ein einzelner Schlag gegenüber.
function rohr(w, uhr, start, fang, staerke, kurz) {
  const { ctx, knoten, k } = w
  const [tor, hp1, hp2, lp, delay, ende] = knoten
  const links = ctx.createGain(), rechts = ctx.createGain()
  const paar = ctx.createChannelMerger(2), leise = ctx.createGain()
  knoten.push(links, rechts, paar, leise)
  hp1.channelCount = 1
  hp1.channelCountMode = 'explicit'
  hp1.connect(hp2).connect(lp)
  lp.connect(tor).connect(delay).connect(ende)
  const seite = w.nr % 4 < 2 ? 1 : -1
  const weg = fang - start, endeSeite = fang + (kurz ? .4 : .625)
  // Bei zwei Schlägen entfällt die erste Schleife vollständig. Rechts
  // öffnen, über die Mitte auf die letzte Zählzeit links ankommen.
  const punkte = kurz
    ? [[start + .25 * weg, -1], [start + .32 * weg, -1], [fang, 1],
      [fang + .22, 1], [endeSeite, 0]]
    : [[start + .17 * weg, 1], [start + .23 * weg, 1],
      [start + .57 * weg, -1], [start + .64 * weg, -1], [fang, 1],
      [fang + .25, 1], [endeSeite, 0]]
  for (const [i, g] of [links, rechts].entries()) {
    g.gain.value = 0
    g.gain.setValueAtTime(0, uhr.zeitFuer(start))
    for (const [s, x] of punkte) {
      g.gain.linearRampToValueAtTime((i ? -1 : 1) * seite * staerke * x, uhr.zeitFuer(s))
    }
    lp.connect(g)
    g.connect(paar, 0, i)
  }
  // Das einmalige Echo darf auch in Mono bleiben. Erst nach der Bewegung
  // und nur auf der anderen Seite. Der gemeinsame Ausgang ist für Abbruch.
  ende.connect(paar, 0, seite > 0 ? 1 : 0)
  paar.connect(leise).connect(k.duckKnoten)
  w.fang = hp1
  w.quelle.connect(hp1)
  w.beginn = uhr.zeitFuer(start)
  w.seitenEnde = uhr.zeitFuer(endeSeite)
  w.blende = leise.gain
  return { start, seite, ende: endeSeite, staerke, ...(kurz && { kurz: true }) }
}

// Das Fangfenster ist schon zu, wenn die Ausgabe beginnt. Nur die
// laufende Fahne abblenden, nie eine noch ausstehende Ausgabe anstoßen.
function ausblenden(w, jetzt) {
  if (w.blende && jetzt > w.beginn && jetzt < w.seitenEnde && w.ctx.state !== 'closed') {
    const bis = Math.min(w.seitenEnde, jetzt + .008)
    w.rueckweg.cancelScheduledValues(jetzt)
    w.rueckweg.setValueAtTime(0, jetzt)
    w.blende.setValueAtTime(1, jetzt)
    w.blende.linearRampToValueAtTime(0, bis)
    return bis
  }
  const ende = w.an + w.dauer
  if (!(jetzt > w.an && jetzt < ende) || w.ctx.state === 'closed') return
  const bis = Math.min(ende, jetzt + .008), g = w.rueckweg
  // Dieselben linearen Flanken wie in fenster(). Auf dem Plateau
  // braucht die neue Rampe einen eigenen Startpunkt.
  const anteil = Math.min(1, (jetzt - w.an) / .008, (ende - jetzt) / (w.dauer * .6))
  if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(jetzt)
  else g.cancelScheduledValues(jetzt)
  g.setValueAtTime(w.pegel * anteil, jetzt)
  g.linearRampToValueAtTime(0, bis)
  return bis
}

function trenne(w) {
  // Auch bei einem abgebauten Kontext niemals den trockenen Ausgang
  // des Restfilters oder andere Abgriffe am Kanal mit abklemmen.
  if (w.fang) {
    try { w.quelle.disconnect(w.fang) } catch {}
  }
  for (const k of w.knoten) {
    try { k.disconnect() } catch {}
  }
}

export class Echo {
  constructor(ton) {
    this.ton = ton
    this.zuletzt = new Map()
    for (const name of ['tausch', 'stueck-an', 'radio', 'uebergang', 'pause'])
      ton.bus.hoere(name, () => this.ende())
  }

  // Der Halt steht fest. Nur einen Teil der letzten Figur fangen und
  // innerhalb des Halts wieder schließen. Kein Vorgriff auf die Eins.
  halt(k, ab, plan) {
    const abstand = plan.art === 'roh' ? .5 : plan.art === 'sog' ? .75 : 0
    if (!abstand || plan.haupt !== 0 || !Number.isFinite(ab) || plan.schlag - ab < .5 + abstand) return
    return this.#wurf(k, plan, plan.schlag, abstand, ab)
  }

  // Erst bei bestätigter Eins, wenn eine Spur noch auf ihren Einsatz
  // wartet. Ein längeres Motiv darf über den vorletzten Schritt springen.
  spiele(k, plan) {
    const abstand = plan.art === 'antwort' ? .75 : plan.art === 'staffel' ? .5 : plan.art === 'schwebe' ? 1.5 : 0
    if (!abstand || !(plan.haupt >= 2 && plan.haupt <= 8)) return
    return this.#wurf(k, plan, plan.schlag + plan.haupt, abstand)
  }

  #wurf(k, plan, ziel, abstand, halt) {
    this.pruefe()
    const { mischer: m, uhr } = this.ton
    const d = k?.deck, s = d?.stueck, farbe = raeume.get(plan.raum)
    if (!farbe || this.weg || plan.echo || plan.atem || plan.natuerlich || plan.bogen === 'handruhe' ||
        plan.id === 'mode-two' || !Number.isInteger(plan.nr) || plan.nr < 1 ||
        plan.nr <= (this.zuletzt.get(plan.raum) ?? -2) + 1 ||
        !Number.isFinite(ziel) || !Number.isFinite(plan.kraft) ||
        k !== m.vorn || !d?.laeuft || s?.id !== plan.id || !s?.puffer?.rest ||
        !k.restFilter?.disconnect || !k.duckKnoten || !m.ctx?.createDelay) return

    const beginn = plan.raum === 'rombus' && plan.art === 'sog' && !plan.ohneNachsatz &&
      halt <= ziel - 1.95 && m.ctx.createChannelMerger ? uhr.schlagGeplant?.() : null
    const wandert = Number.isFinite(beginn) && beginn <= ziel - 1.90
    const kurz = wandert && (halt > ziel - 3 || beginn > ziel - 2.95)
    if (kurz) abstand = .5
    const start = wandert ? Math.max(halt, ziel - 5, beginn + .06) : null
    const [unten, oben, laenge, max] = wandert ? [510, 3550, .30, .24] : farbe
    const ab = ziel - .5, bis = ab + laenge, fang = ab - abstand
    const ctx = m.ctx, von = uhr.zeitFuer(fang), an = uhr.zeitFuer(ab), aus = uhr.zeitFuer(bis)
    const zeit = an - von, dauer = Math.min(aus - an, uhr.zeitFuer(fang + laenge) - von)
    if (!(von >= ctx.currentTime + .012 && zeit > 0 && zeit < 1.5 && dauer > .055) ||
        belegt(m, start ?? fang) || ctx.state === 'closed') return

    // Ein geladener Puffer allein sagt nichts über das gerade spielende
    // Deck. Derselbe Lauf muss vom Einsammeln bis zur Antwort reichen.
    const lauf = d.laeufe?.find(l => l.ab <= (start ?? fang) && l.bis >= bis)
    if (!lauf?.quellen?.some(q => q.quelle?.buffer === s.puffer.rest)) return
    // Ein bis unendlich geplanter Lauf kann am echten Pufferende
    // bereits leerlaufen. Auch negative Vorlaufzeiten auslassen.
    const stelle = d.taktBei(fang)
    if (!(s.erster + stelle * 240 / s.bpm >= 0 &&
          s.erster + d.taktBei(fang + laenge) * 240 / s.bpm <= s.puffer.rest.duration)) return
    const takt = Math.floor(stelle), p = s.pegelJeTakt, rest = p?.rest?.[takt]
    if (!(Number.isFinite(rest) && rest > -34 && rest >= p?.schlagzeug?.[takt] - 15 &&
          k.spur?.rest?.bei?.(von) > .05 && k.pegel?.bei?.(von) > .05 && k.pegel.bei(an) > .05)) return
    const kraft = .65 + .35 * Math.min(1, Math.max(0, plan.kraft))
    const pegel = max * kraft
    const w = { k, s, lauf, bis, aus, ab, an, ctx, von, dauer, pegel,
      raum: plan.raum, nr: plan.nr, quelle: k.restFilter, knoten: [] }
    try {
      const fangTor = w.fang = ctx.createGain(), ende = ctx.createGain(), delay = ctx.createDelay(1.5)
      w.knoten = [fangTor, biquad(ctx, 'highpass', unten, STUFE1), biquad(ctx, 'highpass', unten, STUFE2),
        biquad(ctx, 'lowpass', Math.min(oben, ctx.sampleRate * .45)), delay, ende]
      delay.delayTime.value = zeit
      fenster(fangTor.gain, von, von + dauer, 1, .016)
      fenster(ende.gain, an, an + dauer, pegel, dauer * .6)
      w.rueckweg = ende.gain
      // Hinter der Spurblende und dem Abgleich abgreifen. Der Rückweg
      // folgt Deckpegel, Plattenreglern, Spielraum und Begrenzer.
      if (wandert) w.fahrt = rohr(w, uhr, start, fang, .40 * kraft, kurz)
      else {
        for (let i = 1; i < w.knoten.length; i++) w.knoten[i - 1].connect(w.knoten[i])
        ende.connect(k.duckKnoten)
        w.quelle.connect(fangTor)
      }
    } catch {
      trenne(w)
      return
    }
    this.weg = w
    return { fang, ab, bis, abstand, pegel, ...(w.fahrt && { fahrt: w.fahrt }) }
  }

  #aufraeumen() {
    const f = this.fahne
    if (f && (f.ctx.currentTime >= f.bis || f.ctx.state === 'closed' || f.ctx !== this.ton.mischer.ctx)) {
      trenne(f)
      this.fahne = null
    }
  }

  pruefe() {
    this.#aufraeumen()
    const w = this.weg
    if (!w) return
    const { mischer: m, uhr } = this.ton, d = w.k.deck
    if (m.ctx !== w.ctx || w.ctx.state === 'closed' || m.ctx.currentTime >= w.aus ||
        m.vorn !== w.k || d.stueck !== w.s || !d.laeuft ||
        !d.laeufe.includes(w.lauf) || w.lauf.bis < w.bis || belegt(m, w.ab) ||
        Math.abs(uhr.zeitFuer(w.ab) - w.an) > .001) this.ende()
  }

  ende() {
    this.#aufraeumen()
    const w = this.weg
    if (!w) return
    this.weg = null
    const jetzt = w.ctx.currentTime
    // Bis hier sperrte der aktive Weg weitere Würfe. Nur ein begonnener
    // Fang verbraucht eine Nummer. Ein früher Abbruch lässt die vorige stehen.
    if (jetzt > (w.beginn ?? w.von)) this.zuletzt.set(w.raum, w.nr)
    try {
      const bis = w.ctx === this.ton.mischer.ctx && ausblenden(w, jetzt)
      if (bis) {
        if (w.blende && jetzt < w.seitenEnde) {
          // Während der Bewegung kommt das Signal noch live vom Deck.
          // Erst nach der kurzen Rampe abklemmen. Das spätere Echo bleibt zu.
          this.fahne = { ctx: w.ctx, bis, knoten: w.knoten, quelle: w.quelle, fang: w.fang }
          return
        }
        w.quelle.disconnect(w.fang)
        // Ein neuer Fang hat mindestens 12 ms Vorlauf. Die höchstens
        // 8 ms lange Fahne braucht nur einen Platz und keinen Timer.
        this.fahne = { ctx: w.ctx, bis, knoten: w.knoten }
        return
      }
    } catch {} // Bereits abgebauter Kontext. Restweg sofort freigeben.
    trenne(w)
  }
}
