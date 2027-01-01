// Spielt nur die schon laufenden Spuren des Decks.
// Der Takt liest die freigegebenen Plätze immer wieder.
// Nur eine Hand kann einen weiteren Platz öffnen.
const db = x => 10 ** (x / 20)
const hz = (lo, hi, x) => lo * (hi / lo) ** x
const voll = x => Math.min(1, Math.max(0, x))

export class Handpult {
  constructor(regie, schlag) {
    this.regie = regie
    this.k = regie.mischer.vorn
    this.ab = schlag
    this.bis = schlag
    this.offen = new Float32Array(4)
    this.akzente = new Float32Array(16)
    this.faecher = '2031'
    this.f = this.breit = 0
    this.hub = regie.atemBogen?.hub ?? Math.min(5, regie.hub || 0)
    this.treibt = !!regie.treibt
    this.weg = regie.weg
    if (this.weg) {
      this.treibt = false
      if (!regie.tuerHand) this.k.pegel.auf(.68, schlag, .06)
      this.k.breite?.(.18, schlag, .18)
      return
    }
    this.k.blech?.auf(1450, schlag, .32)
    this.k.hoch.auf(0, schlag, .32)
    this.stelle(schlag, .32)
  }
  stand() {
    return { offen: [...this.offen], akzente: [...this.akzente], faecher: this.faecher,
      f: this.f, breit: this.breit, treibt: this.treibt, hub: this.hub }
  }
  weiter(o, seit, f) {
    this.ab = seit
    this.f = f
    if (o?.offen?.length === 4 && o.akzente?.length) {
      this.offen.set(o.offen)
      this.akzente = Float32Array.from(o.akzente)
      this.faecher = o.faecher; this.breit = o.breit; this.treibt = o.treibt; this.hub = o.hub
    }
    this.stelle(this.bis, .06)
  }
  griff(e) {
    const { gruppe, nr, schlag, f } = e
    this.f = f
    this.faecher = e.faecher
    const a = this.offen
    const n = Math.floor(nr / 4)
    // Auf kleinen Zetteln trägt ein Wort mehrere Plätze.
    const anteil = e.worte ? Math.min(1, 4 / e.worte) : .48
    a[gruppe] = voll(a[gruppe] + e.teil * 1.15)
    if (e.wort) {
      const einsatz = Math.max(.32, anteil * .72)
      a[gruppe] = voll(a[gruppe] + einsatz)
      // Je Wort weitere Stellen aus dieser Spur. Die vier
      // Abschnitte im Schlag kommen aus der gemessenen Platte.
      if (nr === 0 && e.worte > 16) this.akzente = new Float32Array(16 * Math.ceil(e.worte / 16))
      const lang = this.akzente.length / 4
      const teile = Math.max(1, Math.ceil(((e.worte || 12) - nr % 4) / 4))
      const von = Math.floor(n * lang / teile), bis = Math.floor((n + 1) * lang / teile)
      for (let i = von; i < Math.max(von + 1, bis); i++) {
        const takte = lang / 4
        const ort = 4 * (i % takte) + [0, 2, 1, 3][Math.floor(i / takte) % 4]
        const j = (4 * ort + Number(e.faecher[gruppe])) % this.akzente.length
        this.akzente[j] = 1
      }
    }
    if (e.zeile) this.breit = Math.min(1, this.breit + 1 / Math.max(1, e.zeilen))
    this.stelle(schlag, e.zeile ? .22 : .105)
    if (this.weg) return
    // Bereits geplante Noten nach dem Griff neu einzeichnen.
    this.bis = (Math.floor(schlag * 4 + 1e-6) + 1) / 4
    this.k.blech?.auf(this.frequenz(schlag), schlag, .07)
  }
  stelle(s, d) {
    const { k, regie: r, f, breit: b, treibt } = this
    const [achtel, schlag, figur, raum] = this.offen
    const volleHand = voll((f - .74) / .26)
    const auf = Math.max(b, volleHand)
    const oben = voll(.51 * f + .36 * auf + .16 * achtel + .10 * schlag + .13 * volleHand)
    if (this.weg) {
      if (r.tuerHand) {
        const a = voll(f / .15)
        k.pegel.auf(.15 + .25 * a * a * (3 - 2 * a) + .45 * f, s, d)
      }
      k.tiefpass.auf(hz(150, 1500, oben), s, d)
      k.breite?.(.18 + .82 * voll(.55 * f + .45 * auf), s, d)
      return
    }
    k.tiefpass.auf(hz(3100, 18300, oben), s, d)
    k.breite?.(voll(.2 + .31 * f + .49 * auf + .16 * raum), s, d)
    if (!this.fehlt('bass', s)) {
      const [ab, weg, bis] = r.kombo >= 4 ? [.08, .25, 1200] : r.kombo >= 3 ? [.15, .28, 880] : [.2, .30, 680]
      const tief = r.atemBogen ? hz(11, 142, f ** 3.2) : hz(12, bis, f ** 2.6)
      k.hochpass.auf(treibt ? tief : hz(62, 128, f ** 2.8), s, d)
      const x = voll((f - ab) / weg)
      k.spur.bass.auf(treibt ? 1 - x * x * (3 - 2 * x) : 0, s, d)
    }
    if (!this.fehlt('schlagzeug', s)) {
      if (!treibt) k.spur.schlagzeug.auf(db(-4 + 3.2 * voll(.55 * f + .65 * schlag + .45 * volleHand)), s, d)
      else if (this.kickFehlt) { k.spur.schlagzeug.auf(1, s, d); this.kickFehlt = false }
    } else this.kickFehlt = true
    k.spur.rest.auf(db((treibt ? 0 : this.hub) - 10 * (1 - voll(figur + .7 * f + .3 * volleHand))), s, d)
    k.spur.stimme?.auf(.23 + .77 * voll(figur + .72 * f + .28 * volleHand), s, d)
    r.steigung?.wurf?.auf(.235 * voll(.28 * f + .91 * raum + .72 * volleHand), s, d)
  }
  fehlt(spur, s) {
    const x = this.regie.fehlt.get(spur)
    if (!x) return false
    if (x.bis > s) return true
    if (x.bis <= this.regie.uhr.schlagGeplant()) this.regie.fehlt.delete(spur)
    return false
  }
  frequenz(s) {
    const n = this.akzente.length
    const j = ((Math.floor((s - this.ab) * 4 + 1e-6) % n) + n) % n
    const x = this.offen[this.faecher.indexOf(String(j % 4))]
    return hz(1450, 19200, voll(.41 * this.f + .54 * x + .62 * this.akzente[j] + .59 * voll((this.f - .74) / .26)))
  }
  tick(jetzt) {
    if (this.weg || !this.k.blech) return
    if (this.bis < jetzt - .25) this.bis = Math.ceil(jetzt * 4) / 4
    for (; this.bis < jetzt + .38; this.bis += .25) {
      const wert = this.frequenz(this.bis)
      if (Math.abs(wert - this.k.blech.ziel) > 1) this.k.blech?.auf(wert, this.bis - .055, .061)
    }
  }
  ende(s) {
    this.k.blech?.auf(this.regie.mischer.ctx.sampleRate / 2, s)
    this.k.breite?.(1, s)
    this.k.spur.stimme?.auf(1, s)
    this.regie.steigung?.wurf?.auf(0, s)
  }
}
