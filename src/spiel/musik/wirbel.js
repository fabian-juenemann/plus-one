// Ein einzelner Wirbel im Indoor. Klangquelle und Tempo stammen von
// genau dem Deck, das die neue Eins trägt.
export function hatWirbel(plan) {
  return plan?.raum === 'elise-indoor' && plan.id === 'ai-chous' && plan.art === 'sonne' &&
    !plan.natuerlich && !plan.ohneNachsatz && plan.bogen !== 'handruhe' && !plan.echo
}

// Die letzte Hand legt die Eins fest. Bis dahin bleibt jede Phrase offen.
// Ein kurzer Anschlag der laufenden Platte. Den Bass des Ausschnitts
// heraushalten, der Fuß unter dem Wirbel gehört der laufenden Platte.
function schlag(x, mitte, hz) {
  const von = Math.max(0, Math.round((mitte - .012) * hz))
  const bis = Math.min(x.length - Math.ceil(.14 * hz), Math.floor((mitte + .045) * hz))
  let ort = von, beste = 0
  for (let i = von; i < bis; i += 5) {
    const gewicht = Math.abs(x[i + 3] - x[i]) * (1 - .3 * (i - von) / (bis - von))
    if (gewicht > beste) { beste = gewicht; ort = i }
  }
  return { wert: beste, an: Math.max(0, ort / hz - .0065) }
}
function ausschnitt(k, ab) {
  const d = k.deck, s = d.stueck
  const p = s?.puffer?.schlagzeug
  if (!p?.getChannelData || !Number.isFinite(s.erster) || !(s.bpm >= 70 && s.bpm < 190)) return
  const schritt = 60 / s.bpm, x = p.getChannelData(0)
  let gut
  for (let i = 1; i <= 8; i++) {
    const stelle = s.erster + 4 * d.taktBei(Math.floor(ab) - i) * schritt
    if (!(stelle > 0 && stelle + .2 < p.duration)) continue
    const a = schlag(x, stelle, p.sampleRate)
    if (!gut || a.wert > gut.wert) gut = a
  }
  return gut?.wert > .008 ? { p, an: gut.an } : null
}
function belegt(ton, ab) {
  const p = ton.mischer.pult
  return ton.landung?.ruht || ton.landung?.echo?.weg || p?.paar ||
    ['echo', 'loop', 'wurf', 'hall'].some(n => p?.bis?.[n] > ab)
}
const inaktiv = c => c.state === 'closed' || c.state === 'interrupted' ||
  c.state === 'suspended' && typeof c.startRendering !== 'function'
export class Wirbel {
  constructor(ton) { this.ton = ton }
  halt(k, ab, plan) {
    const { uhr, mischer:m } = this.ton
    const { schlag:eins } = plan
    if (!hatWirbel(plan) || this.ton.uebergang || this.ton.weg || this.ton.auslauf ||
        !(eins - ab >= 1.94 && eins - ab <= 16.001) || k !== m.vorn || !k.deck.laeuft ||
        k.deck.stueck?.id !== plan.id || k.deck.schleifen) return
    const c = m.ctx, s = k.deck.stueck
    if (!c?.createBufferSource || !k.duckKnoten || !c.createStereoPanner ||
        inaktiv(c) || belegt(this.ton, ab) || !(uhr.zeitFuer(eins - 1.75) > c.currentTime + .025)) return
    const lauf = k.deck.laeufe?.findLast(l => l.ab <= ab && eins < l.bis)
    if (!lauf?.quellen?.some(q => q.quelle?.buffer === s.puffer?.schlagzeug)) return
    let frag
    try { frag = ausschnitt(k, ab) } catch { return }
    if (!frag) return
    this.ende()
    const { p, an } = frag
    const staffel = [4, 3, 2.5, 2, 1.75, 1.5, 1.25, 1, .875, .75, .625, .5]
    const tage = staffel.filter(t => t <= eins - ab + .001 && uhr.zeitFuer(eins - t) > c.currentTime + .018)
    if (tage.length < 4) return
    const bis = uhr.zeitFuer(eins), erster = uhr.zeitFuer(eins - tage[0])
    const weg = { quellen:[], knoten:[], aus:bis, ctx:c, k, s, lauf, p, plan, eins, erster, ab:eins-tage[0] }
    this.weg = weg
    try {
      const knoten = q => { weg.knoten.push(q); return q }
      const hp = knoten(c.createBiquadFilter()), tp = knoten(c.createBiquadFilter())
      const pan = knoten(c.createStereoPanner()), bus = knoten(c.createGain())
      weg.bus = bus
      hp.type = 'highpass'
      hp.Q.value = tp.Q.value = .52
      hp.frequency.setValueAtTime(190, erster)
      hp.frequency.exponentialRampToValueAtTime(540, bis)
      tp.type = 'lowpass'
      tp.frequency.setValueAtTime(2300, erster)
      tp.frequency.exponentialRampToValueAtTime(8100, bis)
      pan.pan.setValueAtTime(-.16, erster)
      pan.pan.linearRampToValueAtTime(.12, bis)
      hp.connect(tp).connect(pan).connect(bus).connect(k.duckKnoten)
      const trennt = () => {
        for (const x of weg.knoten) { try { x.disconnect() } catch {} }
        if (this.weg === weg) this.weg = null
      }
      weg.trennt = trennt
      for (let i = 0; i < tage.length; i++) {
        const vor = tage[i]
        const s = eins - vor, t = uhr.zeitFuer(s), z = i / (tage.length - 1)
        const ende = uhr.zeitFuer(eins - (tage[i + 1] ?? .275))
        const lang = Math.min(.131, .9 * (ende - t))
        const f = knoten(c.createBufferSource()), g = knoten(c.createGain())
        f.buffer = p
        f.playbackRate.value = uhr.bpmBei(s) / k.deck.stueck.bpm
        const menge = .67 * (.44 + .56 * z) * (i % 2 ? .82 : 1)
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(menge, t + .003)
        g.gain.setValueAtTime(menge, t + .28 * lang)
        g.gain.linearRampToValueAtTime(0, t + lang)
        f.connect(g).connect(hp)
        weg.quellen.push(f)
        f.onended = () => { if (++weg.fertig === weg.quellen.length) trennt() }
        f.start(t, an)
        f.stop(t + lang + .001)
      }
      weg.fertig = 0
      return { schlaege: tage.length, von:eins-tage[0], bis:eins-tage.at(-1) }
    } catch { this.ende(true) }
  }
  pruefe() {
    const w = this.weg
    if (!w) return
    const { mischer:m, uhr } = this.ton, d = w.k.deck
    if (m.ctx !== w.ctx || inaktiv(w.ctx) || belegt(this.ton, w.ab) || w.ctx.currentTime >= w.aus ||
        m.vorn !== w.k || d.stueck !== w.s || !d.laeuft || d.schleifen ||
        this.ton.uebergang || this.ton.auslauf || this.ton.weg ||
        !d.laeufe?.includes(w.lauf) || w.lauf.bis <= w.eins ||
        w.s.puffer?.schlagzeug !== w.p || Math.abs(uhr.zeitFuer(w.eins) - w.aus) > .001 ||
        Math.abs(uhr.zeitFuer(w.ab) - w.erster) > .001) this.ende()
  }
  ende(sofort = false) {
    const w = this.weg
    if (!w) return
    this.weg = null
    const t = w.ctx.currentTime
    if (t < w.erster) delete w.plan.wirbel
    if (sofort || !w.quellen.length || t < w.erster || t >= w.aus || inaktiv(w.ctx)) {
      for (const f of w.quellen) { try { f.stop(t) } catch {} }
      for (const k of w.knoten) { try { k.disconnect() } catch {} }
      return
    }
    w.bus.gain.setValueAtTime(1,t)
    w.bus.gain.linearRampToValueAtTime(0,t+.006)
    for (const q of w.quellen) { try { q.stop(t+.008) } catch {} }
  }
}
