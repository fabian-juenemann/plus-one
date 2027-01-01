/**
 * Das Licht in den Buchstaben. Die Tafel gibt uns nur die obere Reihe und den Schnitt vor dem nächsten Zeichen.
 * Zeit in ms für die Hand, Schläge am Ohr für die Röhre. Kein eigener Takt und kein Nachlauf in die nächste Zeile.
 */
import { lebt } from '../kern/leben.js'
import { FARBE, griff } from './finger.js'

const AUS = -1e9, FUNKEN = 40, weich = p => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p)
const still = m => m === 'halt' || m === 'drop' || m === 'rast' || m === 'ausklang' || m === 'ende'

/** Eine Fläche erst zeichnen, wenn sie gebraucht wird. Der Browser rastert jede neue Fläche einzeln im Hauptfaden, 2 bis 7 ms.
 * Bei einer neuen Zeile kamen alle zugleich, und das nächste Bild stand bis zu 66 ms (gemessen 27.12.). */
export function spaeter(reihe, name, zeichne) {
  const fest = value => (Object.defineProperty(reihe, name, { value, writable: true, enumerable: true, configurable: true }), value)
  Object.defineProperty(reihe, name, { get: () => fest(zeichne()), set: fest, enumerable: true, configurable: true })
}
/** Zeichnet die nächste noch fehlende Fläche, die erste zuerst. false: Es fehlt keine. */
export function eineWeiter(reihe, namen) {
  const name = namen.find(n => Object.getOwnPropertyDescriptor(reihe, n)?.get)
  return !!name && !!reihe[name]
}

export class Schriftglanz {
  constructor({ bus, schlag, raum, jetzt = () => performance.now() }) {
    this.schreibt = lebt(raum)
    this.gipfel = 1
    this.jetzt = jetzt; this.schlag = schlag; this.an = true; this.stand = 1; this.stumm = false
    this.funken = Array.from({ length: FUNKEN }, () => ({ seit: AUS, pos: 0, ort: 0, weg: 0 }))
    this.neu({ text: '' })
    bus.hoere('moment', e => {
      if (e.raum) this.schreibt = lebt(e.raum)
      this.drop = e.nach === 'drop'
      this.leiseZeile = e.nach === 'ausklang'
      // Der letzte Anschlag ist schon da. Der Halt ist noch auf dem Weg zum Ohr.
      this.halt = this.schreibt && e.nach === 'halt' && this.schlag?.() < e.schlag ? e.schlag : null
      if (this.halt != null) { this.loest = false; return }
      this.stumm = still(e.nach); if (this.stumm) this.#leere()
    })
    bus.hoere('kombo-an', e => {
      this.an = e.an
      if (!this.an) {
        this.verdient.fill(0); this.auf = this.ab = this.marke = AUS; this.loest = false; this.nr = 0
        this.bis = Math.max(this.letzte < 0 ? AUS : this.anschlag[this.letzte] + 300, this.wort + 360, this.ende + 360)
      }
    })
    bus.hoere('kombo-stand', e => {
      this.#stufe(e.stufe, e.gipfel); this.k = e
      if (this.an && this.letzte >= 0) this.bis = Math.max(this.bis, this.anschlag[this.letzte] + this.nachlauf)
    })
    this.eigene = 0
    bus.hoere('phrasenende', () => { this.eigene = 0 })
    bus.hoere('faden-zurueck', () => { this.wieder = this.jetzt() })
    bus.hoere('kombo', e => {
      this.#stufe(e.stufe, e.gipfel)
      if (!this.aktiv || !this.an || e.leise && e.gipfel > 4 || e.art === 'ab' || e.art === 'einzug' || e.art === 'tuer') return
      this.auf = this.jetzt(); this.von = e.von; this.ursprung = this.letzte; this.aufTaste = e.t
      this.bis = Math.max(this.bis, this.auf + 600)
      // Kombo kann vor oder nach der Tafel auf die Taste hören.
      if (e.stufe === 4 && !(e.gipfel > 4) && this.t === e.t) this.#streue(this.letzte, 3, this.auf)
    })
    bus.hoere('serie', e => {
      if (!this.aktiv || !this.an || e.art === 'ende') return
      this.marke = this.jetzt(); this.best = e.art === 'bestwert'; this.bis = Math.max(this.bis, this.marke + 700)
    })
    bus.hoere('taste', e => {
      // Unbewertete Zeilen behalten die Quittung an der Taste. Sie lösen
      // weder Kombo noch Serienzeichen, Fingerhilfe oder Bühnenregie aus.
      if (this.lokal && e.richtig && !e.still && !e.geschenkt && !this.gabe[e.neu - 1]) {
        const i = e.neu - 1
        if (i >= 0 && i < this.text.length) {
          this.anschlag[i] = this.jetzt()
          this.lokalBis = this.anschlag[i] + 350
        }
      }
      if (!this.aktiv) return
      if (e.geschenkt || e.still && e.richtig) this.eigene = 0
      else if (e.richtig) this.eigene++
      if (!e.richtig) {
        if (this.an && this.k?.fluss && e.erster) this.luecke = e.pos
        return
      }
      const i = e.neu - 1
      if (e.geschenkt) this.gabe[i] = 1
      if (this.gabe[i]) return
      if (this.text[i] === ' ') {
        if (!e.still) {
          this.anschlag[i] = this.jetzt()
          this.bis = Math.max(this.bis, this.anschlag[i] + 350)
        }
        return
      }
      const t = this.jetzt(); this.anschlag[i] = t; this.letzte = i; this.t = e.t
      if (this.aufTaste === e.t && t - this.auf < 20) this.ursprung = i
      this.bis = Math.max(this.bis, t + this.nachlauf)
      if (this.stufe === 4 && !(this.k?.gipfel > 4)) this.#streue(i, 3, t)
    })
    bus.hoere('wort', e => {
      if (!this.aktiv || this.letzte < e.von) return
      this.wort = this.jetzt(); this.links = e.von; this.rechts = e.bis; this.sauber = e.sauber
      this.bis = Math.max(this.bis, this.wort + 360)
      if (this.stufe >= 3 && !(this.k?.gipfel > 4)) {
        const n = e.sauber ? 6 : 3
        this.#streue(this.letzte, 1, this.wort)
        for (let j = 1; j < n; j++) this.#streue(e.von + Math.floor((j - .5) * (e.bis - e.von) / n), 1, this.wort)
      }
    })
    bus.hoere('zeile', e => {
      if (!this.aktiv || !e.sauber || this.letzte < 0) return
      this.ende = this.jetzt(); this.loest = this.stufe === 4 && !(this.k?.gipfel > 4) && this.halt == null
      if (this.loest) for (let i = 0; i < this.text.length; i++) this.#streue(i, 1, this.ende)
      this.bis = this.loest ? this.ende + 360 : Math.max(this.bis, this.ende + 360)
    })
  }
  get aktiv() { return !this.stumm && !this.probe && (this.halt == null || this.schlag() < this.halt) }
  get lokal() {
    return this.antwort && (this.leiseZeile || this.probe && !this.stumm && (this.halt == null || this.schlag() < this.halt))
  }
  get nachlauf() {
    const k = this.k
    if (!this.an || !k?.abstand) return this.stufe >= 2 ? 600 : 300
    return Math.max(360, Math.min(7200, k.abstand * (k.fluss ? 3.5 : 1.65)))
  }
  get stufe() { return this.an ? this.stand : 1 }
  #leere() {
    this.lokalBis = AUS
    this.auf = this.ab = this.marke = this.wort = this.ende = this.bis = AUS
    this.luecke = -1; this.letzte = -1; this.loest = false; this.nr = 0; this.anschlag.fill(AUS); this.verdient.fill(0)
    for (const f of this.funken) f.seit = AUS
  }
  neu(z, pos = 0) {
    // Die Regie legt schon in den letzten zwei Schlägen des Drops die erste
    // Schreibzeile auf. Nur diese neue Zeile darf wieder lokal antworten.
    if (this.drop) this.leiseZeile = true
    this.antwort = !z.probe && !z.klopfen
    this.probe = !!(z.probe || z.klopfen || z.messen || z.art === 'nachtbuch')
    this.text = z.text; this.verdient = new Uint8Array(z.text.length); this.gabe = new Uint8Array(z.text.length); this.anschlag = new Float64Array(z.text.length)
    for (const i of z.geschenkt ?? []) this.gabe[i] = 1
    this.#leere()
    // Nach dem Neuladen steht ein Teil schon da. Er atmet mit, zündet aber nicht noch einmal.
    for (let i = 0; i < pos; i++) if (!this.gabe[i] && z.text[i] !== ' ') this.letzte = i
  }
  #stufe(s, gipfel = s) {
    if (this.aktiv && this.an && s < this.stand) {
      // Was schon leuchtet, behält die Stufe. Die nächste Taste kommt neu dazu.
      if (this.schreibt) for (let i = 0; i <= this.letzte; i++) this.verdient[i] = Math.max(this.verdient[i], this.stand)
      this.ab = this.jetzt(); this.alt = this.stand; this.auf = AUS; this.bis = Math.max(this.bis, this.ab + 320)
    }
    this.stand = s; this.gipfel = Math.max(s, gipfel)
  }
  get hub() {
    if (!this.schreibt) return 2
    const n = this.an ? Math.max(this.gipfel, this.verdient[this.letzte] || 1) : 1
    // 2,5 / 4 / 5,5 / 7 px. Weitere Stufen bleiben unter zehn Pixeln.
    return n <= 4 ? 1 + 1.5 * n : 7 + 3 * (n - 4) / (n + 4)
  }
  #streue(pos, n, t) {
    if (pos < 0 || this.gabe[pos] || this.text[pos] === ' ') return
    for (let j = 0; j < n; j++) {
      const f = this.funken[this.nr++ % FUNKEN]; f.seit = t; f.pos = pos
      f.ort = (this.nr * .618) % 1; f.weg = 20 + this.nr * 13 % 29
    }
    this.bis = Math.max(this.bis, t + 480)
  }

  /** Wie #setze in tafel.js: Schrift und Schatten nur einmal je Zeile rechnen, jede Fläche erst, wenn sie dran ist. */
  bereite(a, mal, stuecke, farbe) {
    if (this.probe && !this.antwort) return
    this.stern ??= fleck(mal, '#ffb35c', '#fffbe8')
    this.hof ??= FARBE.map(f => fleck(mal, f)); this.warm ??= fleck(mal, '#ffb34e')
    const text = this.text // die Fläche kann entstehen, wenn hier schon die nächste Zeile gilt
    const kontur = (name, rand, kern, breite, schein) => spaeter(a, name, () => mal((k, x, y) => {
      k.lineJoin = 'round'; k.lineWidth = breite; k.strokeStyle = k.shadowColor = rand; k.fillStyle = kern
      for (const [i, e, g] of stuecke) if (!g) {
        if (a.text[i] === '␣') {
          k.shadowBlur = schein
          leertaste206(k, x + a.x[i], y, a.x[e] - a.x[i], a.groesse, false, breite)
          continue
        }
        const wort = a.text.slice(i, e); k.shadowBlur = schein; k.strokeText(wort, x + a.x[i], y)
        k.shadowBlur = 0; k.fillText(wort, x + a.x[i], y)
      }
    }))
    if (this.probe) {
      kontur('kern', '#140e1b', '#fffce1', 4, 0)
      return
    }
    kontur('licht', '#ffb34e', '#fffce1', 2, 16); kontur('rohr', farbe, '#ffffff', 4, 8)
    kontur('band', '#63f4ff', '#ffffff', 5, 14)
    // Der vorhandene Rand des kurzen Kerns hält den Innenraum von d, K und c offen.
    // Die Fingerfarbe darunter bleibt stehen, sobald der Anschlag ausklingt.
    kontur('kern', this.schreibt ? '#180e0799' : '#ffe2ab', '#fffce1', this.schreibt ? 3.4 : 1, 0)
    spaeter(a, 'spur', () => mal((k, x) => {
      k.drawImage(a.an, 0, 0); k.globalCompositeOperation = 'source-atop'
      for (let i = 0; i < a.text.length; i++) {
        k.fillStyle = FARBE[griff(text[a.von + i])?.finger] ?? farbe
        k.fillRect(x + a.x[i], 0, a.x[i + 1] - a.x[i], a.h)
      }
    }))
  }
  /** Wie ein normaler Anschlag ohne Wertung. Nur der selbst getippte
   * Buchstabe hat einen hellen Kern, der Rest der Zeile bleibt ruhig. */
  bestaetige(c, a, n, x, y, rand, jetzt, farbe) {
    if (!this.lokal || !(jetzt < this.lokalBis) || !n) return
    for (let j = n - 1; j >= Math.max(0, n - 8); j--) {
      const i = a.von + j, alter = jetzt - this.anschlag[i]
      if (this.gabe[i] || alter < 0 || alter >= 350) continue
      const k = 1 - weich((alter - 66) / 284)
      const l = rand + a.x[j], r = rand + a.x[j + 1]
      if (this.text[i] === ' ') {
        leerzeichen(c, a, j, x, y, rand, farbe, k)
      } else {
        const oben = y - Math.min(4, a.groesse * .065) * k
        kopiere(c, a, 'schein', l, r, x, oben, k * .92)
        kopiere(c, a, 'kern', l, r, x, oben, k)
      }
    }
    c.globalAlpha = 1
  }
  bewegt(t) { return this.aktiv && (t < this.bis || this.halt != null) }
  atmet(a) { return this.aktiv && this.stufe >= 3 && !!this.schlag && !this.loest && this.letzte >= a.von }

  /** Ganze Stücke kopieren. Nur am gehobenen Buchstaben und an Geschenken teilen. */
  male(c, a, n, x, y, rand, t) {
    if (!this.aktiv || !n) return
    const faden = this.an && this.k?.fluss, dauer = this.nachlauf
    const stufe = this.stufe, fall = 1 - weich((t - this.ab) / 320)
    const schlag = stufe >= 3 || fall ? this.schlag?.() ?? 0 : 0
    const ende = t - this.ende, hoch = this.loest ? weich(ende / 360) : 0
    const leise = this.an && this.k?.gipfel > 4
    const puls = leise ? .5 : .76 + .2 * Math.cos(2 * Math.PI * schlag)
    const start = rand + a.x[0], ziel = rand + a.x[n], lauf = ziel - start, sprung = (t - this.auf) / 520
    const quelle = rand + (a.x[this.ursprung - a.von + 1] ?? 0), front = quelle - sprung * (quelle - start + 80)
    const mitte = start + ((schlag / 4 % 1 + 1) % 1) * lauf
    const pos = this.letzte - a.von, hub = pos < 0 ? 0 : this.hub * (1 - weich((t - this.anschlag[this.letzte]) / 240))
    // An der Spitze eines starken Anschlags nur den Hof zurücknehmen.
    // Kern und Fingerfarbe decken danach scharf und ohne Addition.
    const alter = t - this.anschlag[this.letzte]
    const spitze = this.schreibt && pos >= 0 && alter < 180 &&
      (stufe >= 3 || t - this.auf < 180 || t - this.wort < 180 || t - this.ende < 180)
    const schein = spitze ? .66 + .34 * weich((alter - 65) / 115) : 1
    let von = n, an = 0
    if (faden && pos >= 0 && hoch < 1) {
      von = Math.max(0, n - Math.max(1, this.eigene ?? 1))
      for (let j = n - 1; j >= von; j--) if (this.gabe[a.von + j]) { von = j + 1; break }
      an = (1 - hoch) * (.66 + .34 * (1 - weich(alter / dauer)))
      if (this.schreibt && an > .01) kopiere(c, a, 'band', rand + a.x[von], rand + a.x[hub > 0 ? pos : n], x, y, an * .36)
    }
    for (let i = 0; i < n;) {
      const s = Math.max(stufe, this.verdient[a.von + i])
      const rohr = s >= 3 ? 1 : this.alt >= 3 ? fall : 0, band = leise ? 0 : s >= 4 ? 1 : this.alt === 4 ? fall : 0
      const g = this.gabe[a.von + i], lift = hub > 0 && i === pos ? hub : 0
      let e = i + 1
      while (!lift && e < n && !(hub > 0 && e === pos) && this.gabe[a.von + e] === g && Math.max(stufe, this.verdient[a.von + e]) === s) e++
      const l = i ? rand + a.x[i] : 0, r = rand + a.x[e], oben = y - lift - hoch * 25 // vor dem ersten Buchstaben läuft der Schein bis an den Rand aus
      if (g) kopiere(c, a, 'an', l, r, x, y, 1)
      else if (hoch < 1) {
        const k = 1 - hoch
        const zu = e === n || this.gabe[a.von + e] // hier endet das eigene Licht: weich auslaufen lassen
        const hell = i <= pos && e > pos ? schein : 1
        zu ? weiche(c, a, 'schein', l, r, x, oben, k * hell, this.schreibt ? 4 : 6) : kopiere(c, a, 'schein', l, r, x, oben, k * hell)
        kopiere(c, a, 'an', l, r, x, oben, k)
        if (rohr) kopiere(c, a, 'rohr', sprung < 1 && this.von < 3 ? Math.max(front, l) : l, r, x, oben, k * rohr * puls * hell)
        if (!this.schreibt) this.#finger(c, a, i, e, pos, s, k, fall, faden, dauer, rand, t, x, oben, 1)
        if (band) {
          const b = Math.min(115, lauf * .42), ab = sprung < 1 ? Math.max(front, l) : l
          streif(c, a, 'band', ab, r, x, oben, mitte, b, band * k * hell)
          streif(c, a, 'band', ab, r, x, oben, mitte + (mitte < start + b ? lauf : -lauf), b, band * k * hell)
        }
        if (sprung < 1) streif(c, a, 'licht', l, r, x, oben, front, 80, k)
        if (t - this.marke < 700) streif(c, a, 'licht', l, r, x, oben, start + (lauf + 100) * (t - this.marke) / 700, 100, k * (this.best ? 1 : .75))
        if (t - this.wort < 360 && this.links >= a.von && this.rechts <= a.von + n) {
          const u = rand + a.x[this.links - a.von], v = rand + a.x[this.rechts - a.von]
          streif(c, a, 'licht', Math.max(l, u), Math.min(r, v), x, oben, u + (v - u + 50) * (t - this.wort) / 360, 50, k * (this.sauber ? 1 : .58))
        }
        if (ende < 360) {
          if (this.loest) kopiere(c, a, 'licht', l, r, x, oben, .65 * k)
          streif(c, a, 'licht', l, r, x, oben, start + (lauf + 100) * ende / (this.loest ? 180 : 360), 100, k)
        }
        if (this.schreibt) this.#finger(c, a, i, e, pos, s, k, fall, faden, dauer, rand, t, x, oben, hell)
      }
      i = e
    }
    // Der letzte Finger steht höher. Das Band dagegen wird in einem
    // Stück geführt, auch über die Wortgrenze hinweg. Ein Geschenk trennt es.
    if (an > .01) {
      const l = rand + a.x[von], r = rand + a.x[n]
      if (an > .01 && r > l) {
        const farbe = t - this.wieder < 700 ? '#ffc579' : '#74e5ef'
        if (!this.schreibt) kopiere(c, a, 'band', l, r, x, y, an * .36)
        const oben = Math.round(y + rand + a.groesse * 1.27)
        c.fillStyle = farbe; c.globalAlpha = an * .27; c.fillRect(x + l, oben - 2, r - l, 8)
        c.globalAlpha = an
        const frei = this.luecke - a.von
        if (this.k.luecke && frei >= von && frei <= n) {
          const p = rand + a.x[frei], q = rand + a.x[Math.min(n, frei + 1)]
          c.fillRect(x + l, oben, Math.max(0, p - l - 5), 4)
          if (r > q + 5) c.fillRect(x + q + 5, oben, r - q - 5, 4)
        } else c.fillRect(x + l, oben, r - l, 4)
      }
    }
    if (t < this.bis) for (let j = 0; j < Math.min(this.nr, FUNKEN); j++) {
      const f = this.funken[j], p = (t - f.seit) / (this.loest ? 360 : 480), i = f.pos - a.von
      if (p >= 1 || i < 0 || i >= n) continue
      // Verschieden groß, steigt gebremst und wird dabei kleiner
      const g = (7 + 9 * (f.weg % 5) / 4) * (1 - .55 * p), w = Math.min(g, a.x[i + 1] - a.x[i])
      c.globalAlpha = (1 - p) ** 1.5
      c.drawImage(this.stern, x + rand + a.x[i] + f.ort * (a.x[i + 1] - a.x[i] - w), y + rand + a.groesse * .3 - f.weg * 1.25 * p * (2 - p) - g / 2, w, g)
    }
    c.globalAlpha = 1
  }
  #finger(c, a, i, e, pos, s, k, fall, faden, dauer, rand, t, x, oben, hell) {
    const n = pos + 1
    // Auch bei schnellen Händen klingt jeder Anschlag für sich aus, über die Leertaste hinweg.
    for (let j = e - 1; j >= i; j--) {
      const seit = t - this.anschlag[a.von + j]
      if (a.text[j] === ' ') {
        if (seit >= 0 && seit < 350) leerzeichen(c, a, j, x, oben, rand, '#fffce1', k * (1 - weich((seit - 66) / 284)))
        continue
      }
      const halten = this.schreibt && j === pos && this.anschlag[a.von + j] > AUS
      if (!halten && (seit >= dauer || j < (this.schreibt ? n : e) - 8)) break
      const links = rand + a.x[j], rechts = rand + a.x[j + 1], spur = k * .92 * (1 - weich(seit / dauer)) * (s >= 2 || faden ? 1 : fall), warm = k * (1 - weich(seit / (s === 1 ? dauer : 300))), finger = griff(this.text[a.von + j])?.finger
      c.globalCompositeOperation = 'lighter'
      if (s >= 2 || fall) glimme(c, this.hof[finger] ?? this.warm, links, rechts, x, oben + rand, a.groesse, spur * .5 * hell)
      if (seit < 300 || s === 1) glimme(c, this.warm, links, rechts, x, oben + rand, a.groesse, warm * .5 * hell)
      c.globalCompositeOperation = 'source-over'
      if (s >= 2 || fall) kopiere(c, a, 'spur', links, rechts, x, oben, halten && s >= 2 ? Math.max(spur, k * (.16 + .14 * s)) : spur)
      if (seit < 300 || s === 1) kopiere(c, a, 'kern', links, rechts, x, oben, halten && s === 1 ? Math.max(.38 * k, warm) : warm)
    }
  }
}

function leerzeichen(c, a, j, x, y, rand, farbe, k) {
  c.fillStyle = farbe; c.globalAlpha = k * .92
  c.fillRect(x + rand + a.x[j] + 1, y + rand + a.groesse * 1.14, Math.max(2, a.x[j + 1] - a.x[j] - 2), 4)
}

/** Kopiert nur bei echtem Ausschnitt, damit träge Flächen nicht umsonst entstehen. */
function kopiereBild(c, bild, l, r, x, y, k) {
  if (r <= l || k <= .001) return
  c.globalAlpha = k; c.drawImage(bild, l, 0, r - l, bild.height, x + l, y, r - l, bild.height)
}
function kopiere(c, a, name, l, r, x, y, k) {
  if (r <= l || k <= .001) return
  kopiereBild(c, a[name], l, r, x, y, k)
}
/** Weicher Lichtstreif aus sieben schmalen Ausschnitten. */
function streif(c, a, name, l, r, x, y, mitte, b, k) {
  if (r <= l || k <= .001 || mitte + b <= l || mitte - b >= r) return
  const d = b * 2 / 7, bild = a[name]
  for (let i = -3; i <= 3; i++) kopiereBild(c, bild, Math.max(l, mitte + (i - .5) * d), Math.min(r, mitte + (i + .5) * d), x, y, k * (1 - Math.abs(i) / 4))
}
/** Ein weicher Lichtpunkt. Nur Funken sind innen fast weiß, sonst überstrahlt er den Buchstaben. */
function fleck(mal, farbe, innen = farbe) {
  return mal(k => {
    if (!k.createRadialGradient) return
    const g = k.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, innen); g.addColorStop(.16, farbe); g.addColorStop(.5, farbe + '3a'); g.addColorStop(1, farbe + '00')
    k.fillStyle = g; k.fillRect(0, 0, 64, 64)
  }, 64, 64)
}
/** Der Schein eines Buchstabens: ein Fleck, der nach allen Seiten ausläuft. Der nächste Buchstabe bleibt lesbar davor. */
function glimme(c, bild, l, r, x, y, groesse, k) {
  if (k <= .001) return
  const b = r - l + groesse * 1.1, h = groesse * 1.9
  c.globalAlpha = k; c.drawImage(bild, x + (l + r - b) / 2, y + groesse * .66 - h / 2, b, h)
}
/** Wie kopiere, aber rechts läuft das Licht bis 18 px aus. */
function weiche(c, a, name, l, r, x, y, k, n) {
  if (r <= l || k <= .001) return
  const bild = a[name]
  kopiereBild(c, bild, l, r, x, y, k)
  const d = 18 / n
  for (let i = 0; i < n; i++) kopiereBild(c, bild, r + i * d, Math.min(bild.width, r + i * d + d), x, y, k * (1 - (i + .5) / n) ** 2)
}

export function leertaste206(k, links, basis, breite, grad, duenn = false, rand = 0) {
  if (!(breite > 0)) return
  const strich = Math.min(breite * .15, Math.max(1.25, grad * (duenn ? .036 : .056)))
  const abstand = breite * .13
  const l = links + abstand, r = links + breite - abstand
  const unten = basis - grad * .055, oben = unten - Math.min(grad * .17, breite * .38)
  k.save()
  k.lineJoin = k.lineCap = 'round'
  k.beginPath()
  k.moveTo(l, oben)
  k.lineTo(l, unten)
  k.lineTo(r, unten)
  k.lineTo(r, oben)
  if (rand) {
    k.lineWidth = strich + rand
    k.stroke()
    k.shadowBlur = 0
  }
  k.lineWidth = strich
  k.strokeStyle = k.fillStyle
  k.stroke()
  k.restore()
}
