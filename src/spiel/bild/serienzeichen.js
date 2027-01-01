import { lebt } from '../kern/leben.js'
/**
 * Röhre und Zahl folgen der Hand, die Pads dem Ohr.
 * Die Rettung bleibt matt, die Stufe hat ihre Farbe.
 * Ein Bestwert leuchtet nur bis zur erreichten Stelle.
 */
const klemm = x => x < 0 ? 0 : x > 1 ? 1 : x, weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
/** So lange dauern die Zeichen in ms */ export const DAUER = { stufe: 900, marke: 1100, bestwert: 5200 }
const RING = ['#70e9ff', '#ffbc68', '#bca1ff', '#84ffd5', '#ff9bac']
const PADLICHT = [1.7, .77, .21]
const PADFARBE = [null, [.85, .30, .04], [1.5, .55, .08], [.25, .75, 2.2], [1.7, 1.6, 1.45]], WARM = '#ffd08a'
const PAD = { hat: 0, klatsch: 1, holz: 2, stich: 3, hoch: 4, ritt: 5 }
export class Serienzeichen {
  constructor({ bus, raum, jetzt = () => performance.now(), schlag = null }) {
    this.neu = lebt(raum)
    this.schlag = schlag; this.jetzt = jetzt; this.an = true; this.stand = null; this.da = false; this.letztes = null
    // Halber Weg um die Tafel ab unten Mitte, je Schwelle eine Ecke.
    this.wege = new Float64Array(4)
    this.schnitt = { oben: 0, unten: 0, links: 0, rechts: 0 }
    this.innen = { x: 0, y: 0, w: 0, h: 0 }
    this.funken = Array.from({ length: 5 }, () => ({ ab: -1e8, x: 0, y: 0, pos: -1, dauer: 0 }))
    this.pads = Array.from({ length: 16 }, () => [0, 0, 0])
    this.linie = { ab: -1e8, von: 0, bis: 0, y: 0 }
    this.anfang = null
    bus.hoere('phrasenende', e => { this.neuePhrase = e.t })
    bus.hoere('kombo-antwort', e => {
      if (!e.lampe || !this.an || !this.da) return
      const l = this.linie
      l.ab = this.jetzt(); l.t = e.t
      l.von = this.anfang ?? this.punktX ?? 0
      l.bis = this.punktX ?? 0; l.y = this.bandY ?? 0
    })
    this.klang = Array.from({ length: 16 }, () => ({ n: -1e8, an: 0 }))
    this.klangBis = -Infinity
    this.nr = 0; this.auf = this.bis = this.warm = -1e8
    bus.hoere('kombo-stand', e => { this.stand = e })
    bus.hoere('kombo', e => {
      this.wartet = null
      if (e.art === 'ab' || e.art === 'einzug' || e.art === 'tuer' || !this.an || !this.da) return
      if (e.leise) {
        if (e.art === 'auf') {
          this.wartet = e
          this.startX = this.punktT === e.t ? this.punktX : null; this.startY = this.punktY
        }
        return
      }
      this.#neu('stufe', e.gipfel ?? e.stufe, e.art === 'auf')
      this.ursprung = e.pos ?? (this.taste === e.t ? this.pos : -1)
      this.aufTaste = e.t
      this.wort = Math.max(500, e.wortMs ?? this.stand?.wortMs ?? 900)
      if (this.punktT === e.t && Number.isFinite(e.t)) { this.x = this.punktX; this.y = this.punktY; this.ursprung = -1 }
    })
    bus.hoere('stufe-zeigen', e => {
      if (this.wartet !== e || !this.an || !this.da) return
      this.wartet = null
      this.#neu('stufe', e.gipfel); this.x = this.startX; this.y = this.startY
      this.ursprung = -1; this.wort = Math.max(500, e.wortMs ?? 900)
    })
    bus.hoere('serie', e => { if (e.art !== 'ende') this.#neu(e.art, e.marke) })
    bus.hoere('taste', e => {
      if (!this.an || !this.da || !e.richtig || e.geschenkt || e.still || e.neu == null) return
      const t = this.jetzt(), q = this.funken[this.nr++ % this.funken.length]
      this.taste = e.t; this.pos = e.neu - 1
      if (this.aufTaste === e.t) this.ursprung = this.pos
      q.ab = t; q.pos = this.pos; q.x = 0
      q.dauer = Math.max(270, Math.min(1600, (this.stand?.abstand ?? 370) * 1.45))
      this.bis = t + q.dauer
    })
    bus.hoere('faden-zurueck', () => { if (this.an) this.warm = this.jetzt() })
    bus.hoere('fluss-ernte', e => { this.ernte = this.an ? e : null })
    bus.hoere('allein', e => { if (this.an) this.solo = e })
    bus.hoere('handantwort', () => this.#neu('marke', 1))
    bus.hoere('knoten', () => {
      if (this.pult || this.aufbau) this.#neu('marke', 1)
    })
    // Ein Padpaar je Stimme, ein Takt Speicher.
    bus.hoere('stufenklang', ({ stufe, schlag, rolle }) => {
      if (!this.an || !this.da || stufe < 1 || stufe > 4 || PAD[rolle] == null) return
      const l = this.klang, n = Math.round(schlag * 4), j = n & 15
      if (l[j].n !== n) { l[j].n = n; l[j].an = 0 }
      l[j].an |= 1 << PAD[rolle]
      this.klangBis = Math.max(this.klangBis ?? -Infinity, (Math.floor(schlag / 4) + 1) * 4)
    })
    bus.hoere('moment', e => {
      if (e.raum) this.neu = lebt(e.raum)
      this.spielt = ['ankommen','groove','klein','rollen','uebergang'].includes(e.nach)
      this.aufbau = e.nach === 'aufbau' || e.nach === 'break' || e.nach === 'uebergang'
      if (e.nach !== 'halt' && e.nach !== 'drop') this.ernte = null
      if (e.nach !== 'groove' && e.nach !== 'rollen' && e.nach !== 'klein' && e.nach !== 'ankommen') this.solo = null
      this.da = !['einlass', 'gehen', 'rast', 'ausklang', 'ende'].includes(e.nach)
      if (e.raum) this.pult = ['kisskat', 'housegarden', 'hof', 'elise-yard', 'waterbridge'].includes(e.raum)
      if (!this.da) this.#leere()
    })
  }
  /** Am Umbruch gehört der letzte Buchstabe noch der alten Zeile. */
  punkt(t, x, y, band = y + 16) {
    if (this.neuePhrase != null && this.neuePhrase !== t) {
      this.anfang = this.neuePhrase = null
    }
    if (this.anfang == null || x < this.anfang || x < this.punktX) this.anfang = x
    if (this.linie.t === t) {
      this.linie.bis = x; this.linie.y = band
      if (this.linie.von > x || !this.linie.von) this.linie.von = this.anfang
    }
    this.punktT = t; this.punktX = x; this.punktY = y; this.bandY = band
    if (this.wartet && this.wartet.t === t) { this.startX = x; this.startY = y }
    if (t === this.aufTaste) { this.x = x; this.y = y; this.ursprung = -1 }
    const q = this.funken[(this.nr + 4) % 5]
    if (q.ab > -1e8 && t === this.taste) { q.x = x; q.y = y - 25 }
  }
  zeile() {
    this.anfang = null
    this.bis = -1e8
    for (let i = 0; i < this.funken.length; i++) this.funken[i].ab = -1e8
  }
  /** Die Geometrie der echten Zeile liegt erst beim Zeichnen vor. */
  ort(a, x, y, naechste, ohneZahl = false) {
    this.schnitt.ohneZahl = ohneZahl
    if (!this.sichtbar) return
    const l = this.schnitt
    l.oben = y; l.unten = y + a.groesse * 1.22
    l.links = x + a.x[naechste] - 4
    l.rechts = naechste < a.text.length ? x + a.x[naechste + 1] + 4 : -1
    const i = this.ursprung - a.von
    if (i >= 0 && i < a.text.length) {
      this.x = x + a.x[i + 1] - 3; this.y = y + a.groesse * .85
      this.ursprung = -1
    }
    for (let j = 0; j < this.funken.length; j++) {
      const q = this.funken[j], p = q.pos - a.von
      if (q.x || p < 0 || p >= a.text.length) continue
      q.x = x + (a.x[p] + a.x[p + 1]) / 2; q.y = y + a.groesse * .25
    }
  }
  set an(an) { this.aktiv = an; if (!an) this.#leere() }
  get an() { return this.aktiv }
  #leere() { if (this.linie) this.linie.ab = -1e8; this.klangBis = -Infinity; if (this.klang) for (const q of this.klang) q.n = -1e8; this.wartet = this.ernte = this.solo = null; this.letztes = this.rand = null; this.auf = this.bis = this.warm = -1e8; if (this.funken) for (const q of this.funken) q.ab = -1e8 }
  #neu(art, wert, auf = false) {
    if (!this.an || !this.da) return
    const t = this.jetzt(); if (art === 'stufe') { this.auf = t; this.x = null } // Die Zahl wächst auch mitten im Bestwert
    if (this.letztes?.art === 'bestwert' && t - this.letztes.ab < 2000) return; this.letztes = { art, wert, ab: t, nurTafel: this.spielt && auf && wert <= 4 }
  }
  get sichtbar() { if (!this.an || !this.da || !this.stand) return false
    if (this.solo && this.schlag) {
      const s = this.schlag()
      if (s >= this.solo.schlag && s < this.solo.bis) return false
    }
    return true }
  /** Läuft gerade ein Zeichen? Dann zeichnet die Tafel jedes Bild neu. */
  bewegt(jetzt = this.jetzt()) { return this.sichtbar && (jetzt - this.linie.ab < 820 || jetzt < this.bis || jetzt - this.auf < this.wort || this.#zeichen(jetzt)) }
  #zeichen(t) { return !!this.letztes && t - this.letztes.ab < DAUER[this.letztes.art] + 60 }
  #weit(jetzt, art = null) { const l = this.letztes; return l && (!art || l.art === art) ? klemm((jetzt - l.ab) / DAUER[l.art]) : 1 }
  /** So stark leuchten die getippten Buchstaben zusätzlich, 0 bis 1. */
  glanz(jetzt) { if (!this.sichtbar || !this.#zeichen(jetzt)) return 0; const p = this.#weit(jetzt); return this.letztes.art === 'bestwert' ? .75 * (1 - weich((p - .5) / .5)) * (.8 + .2 * Math.cos(p * 6 * Math.PI)) : (this.letztes.art === 'stufe' ? .9 : .6) * (1 - p) ** 1.6 }

  /** Farbe eines Pads oder null, dann bleibt es, wie es ist. name aus raum.json: player_l_pad1 bis 8, player_r_pad1 bis 8 */
  lampe(name, schlag) {
    if (!this.sichtbar || typeof name !== 'string' || name.length !== 13) return null
    const links = name.startsWith('player_l_pad'), pad = name.charCodeAt(12) - 48
    if ((!links && !name.startsWith('player_r_pad')) || !(pad >= 1 && pad <= 8)) return null
    const i = links ? 8 - pad : pad - 1, k = this.stand, t = this.jetzt()
    const traegt = this.pult && (this.ernte && this.schlag && this.schlag() < this.ernte.drop || links && i >= 4)
    if (k.gipfel != null && !traegt && !this.#zeichen(t) && !(k.zug > 0 && i < 3)
        && !(this.klang && schlag < this.klangBis && k.gipfel <= 4)) return null
    let F = PADFARBE[k.stufe], h = k.gipfel > 4 ? .07 : .07 + .75 * klemm((k.serie?.anteil ?? 0) * 8 - i)
    if (this.pult && this.ernte && this.schlag && this.schlag() < this.ernte.drop) {
      const e = this.ernte, p = klemm((this.schlag() - e.schlag) / Math.max(.25, e.drop - e.schlag))
      const q = Math.abs((7 - i) - p * 9)
      F = PADLICHT; h = .09 + 1.35 * klemm(1 - q / Math.max(1.5, e.lampen))
    } else if (this.pult && links && i >= 4) {
      F = PADLICHT; h = 7 - i < (k.lampen ?? 0) ? 1 : .025
    } else if (k.zug > 0 && i < 3) h = Math.max(h, .22 + 1.3 * weich(1 - Math.abs(i - 2 * (1 - k.zug)) / 1.6))
    else if (this.klang && schlag < this.klangBis && !(k.gipfel > 4)) {
      const n = Math.floor(schlag * 4 + 1e-8), ton = this.klang[n & 15]
      if (ton?.n === n && (ton.an & 1 << i)) h = Math.max(h, 1.5 * (1 - 25 * (schlag - n / 4) ** 2))
    } else if (this.#zeichen(t) && !this.letztes.nurTafel) {
      const p = this.#weit(t)
      if (this.letztes.art === 'bestwert') {
        F = PADLICHT; h = (.35 + .9 * Math.max(0, Math.cos(p * 6 * Math.PI - i * .5)) ** 2) * (1 - weich((p - .8) / .2)) + .07
      } else h = Math.max(h, 1.5 * Math.max(0, 1 - Math.abs(p * 11 - i) / 3))
    }
    const l = this.pads[(links ? 0 : 8) + i]
    for (let j = 0; j < 3; j++) l[j] = F[j] * h
    return l
  }

  /** @param {CanvasRenderingContext2D} c @param {{x,y,w,h}} R Rechteck der Röhre @param {{marke,schein}} F Farben des Raums */
  male(c, R, F, jetzt, merken = false) {
    if (!this.sichtbar) return
    const W = this.wege; W[1] = R.w / 2; W[2] = W[1] + R.h; W[3] = R.w + R.h
    // Die Tafel ist hier noch leer. Zwischen zwei Tasten
    // steht die Röhre still, auch wenn die Schrift atmet.
    // Beim Aufstieg, Lauflicht und Retten wie bisher.
    const k = this.stand
    if (!merken || k.stufe < 2 || k.rettung || this.bewegt(jetzt) ||
      this.auf !== null && !(jetzt - this.auf >= DAUER.stufe) ||
      !c.canvas || !globalThis.OffscreenCanvas) return this.#male(c, R, F, jetzt)
    const { width, height } = c.canvas, anteil = k.stufe === 4 ? 1 : k.anteil, hoch = k.gipfel > 4
    let b = this.rand
    if (!b || b.blatt.width !== width || b.blatt.height !== height) {
      const blatt = new OffscreenCanvas(width, height)
      b = this.rand = { blatt, stift: blatt.getContext('2d') }
    }
    if (!b.stift) return this.#male(c, R, F, jetzt)
    // kombo-stand benutzt dasselbe Objekt bei jeder Taste.
    // Die Werte merken, auch bei gleicher Adresse.
    if (b.stufe !== k.stufe || b.anteil !== anteil || b.hoch !== hoch ||
      b.x !== R.x || b.y !== R.y || b.w !== R.w || b.h !== R.h ||
      b.schein !== F.schein || b.marke !== F.marke) {
      // Die Tafel selbst zeichnet beide Schatten. Ein
      // anderer Stift kann sie anders rastern.
      this.#male(c, R, F, jetzt, true)
      b.stift.globalCompositeOperation = 'copy'
      b.stift.drawImage(c.canvas, 0, 0)
      Object.assign(b, { stufe: k.stufe, anteil, hoch, x: R.x, y: R.y, w: R.w, h: R.h, schein: F.schein, marke: F.marke })
    } else {
      c.save(); c.globalAlpha = 1; c.shadowColor = 'transparent'
      c.drawImage(b.blatt, 0, 0); c.restore()
    }
    // Der letzte Strich, die inneren Ringe und die Zahl haben
    // keinen Schatten und bleiben auf der Tafel. Ohne den Strich
    // rundete der Stift am Ende der hellen Schrift anders.
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'
    this.#rohr(c, R, 0, W[k.stufe - 1], k.stufe === 4 ? '#fff3dc' : F.marke, hoch ? .58 : 1, k.stufe === 2 ? 6 : hoch ? 3 : 4, null, 0, 'rechts')
    this.#oben(c, R, F, jetzt, null)
    c.restore()
  }
  #male(c, R, F, jetzt, vorlage = false) {
    const W = this.wege, k = this.stand, laeuft = this.#zeichen(jetzt), l = laeuft ? this.letztes : null, p = laeuft ? this.#weit(jetzt) : 1, fest = W[k.stufe - 1], ziel = k.stufe < 4 ? fest + (W[k.stufe] - fest) * k.anteil : fest
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'
    const best = l?.art === 'bestwert' ? 1 - weich((p - .8) / .2) : 0
    if (k.rettung) { this.#rohr(c, R, fest, W[k.ziel - 1], F.schein, .22, 2.5); this.#rohr(c, R, fest, fest + (W[k.ziel - 1] - fest) * (1 - k.rettung / k.von), F.marke, .8, 3) } else if (k.stufe < 4) this.#rohr(c, R, fest, ziel, F.marke, .45, 2.5)
    const sprung = this.auf === null ? 1 : klemm((jetzt - this.auf) / DAUER.stufe), auf = (1 - sprung) ** 1.5; const lauf = l?.art === 'marke' ? weich(p / .1) * (1 - weich((p - .75) / .25)) : 0     // Die Röhre tritt zurück, solange das Licht läuft. Auf der weißen Röhre von x4 sah man es sonst nicht
    if (k.stufe > 1) this.#rohr(c, R, 0, fest, k.stufe === 4 ? '#fff3dc' : F.marke, (k.gipfel > 4 ? .58 : 1) * (1 - .6 * lauf), (k.stufe === 2 ? 6 : k.gipfel > 4 ? 3 : 4) + 3 * auf, F.schein, 10 + 20 * auf, vorlage ? 'vorlage' : 'beide')
    // Die obere Kante folgt der Hand, innen bleiben beide Ringe für die nächsten Stufen.
    if (this.neu && k.stufe === 4 && k.serie?.marke && k.serie.anteil > 0)
      this.#rohr(c, R, W[2], W[2] + R.w / 2 * k.serie.anteil, F.marke, 1 - lauf, 6)
    if (best) { const a = .78 + .22 * Math.cos(p * 6 * Math.PI), bis = k.rettung ? fest : ziel, x = p * 3 % 1, q = x * (bis + 200); this.#rohr(c, R, 0, bis, WARM, best * a, 6, '#ff9a3c', 26); this.#rohr(c, R, Math.max(0, q - 200), Math.min(bis, q), '#fffaf0', best * Math.sin(Math.PI * x), 8, '#ff9a3c', 26) }
    else if (l) { const q = weich(p * 1.25) * W[3], stufe = l.art === 'stufe'; this.#rohr(c, R, Math.max(0, q - (stufe ? 260 : 420)), Math.min(W[3], q), stufe ? '#fffaf0' : WARM, 1 - weich((p - .7) / .3), stufe ? 6 : 9, stufe ? F.schein : '#ff9a3c', stufe ? 22 : 30) }
    if (!vorlage) this.#oben(c, R, F, jetzt, l)
    c.restore()
  }
  /** Ringe ab x4, Zug, Funken, Linie und Zahl, alles ohne Schatten. l: das laufende Zeichen. */
  #oben(c, R, F, jetzt, l) {
    const k = this.stand, W = this.wege
    // Innen bleiben zwei Plätze. Bei jedem Schluss rückt die letzte Röhre
    // einen Platz nach außen. Der nächste Ansatz ist immer schon zu sehen.
    const g = k.gipfel ?? k.stufe, innen = this.innen
    if (g >= 4 && k.gipfel != null) {
      for (let ring = 1; ring >= 0; ring--) {
        const i = g - ring
        if (i < 4) continue
        const d = i < g || g === 4 ? 8 : 15, f = RING[(i - 4) % RING.length]
        innen.x = R.x + d; innen.y = R.y + d; innen.w = R.w - 2 * d; innen.h = R.h - 2 * d
        const n = innen.w + innen.h, z = i < g ? n : 16 + (n - 16) * klemm(k.anteil)
        this.#rohr(c, innen, 0, z, f, i < g ? .85 : 1, i < g ? 2.6 : 4.1)
        if (i === g) this.#rohr(c, innen, Math.max(0, z - 22), z, '#fffbea', 1, 4)
      }
    }
    if (k.zug && !k.rettung && !l) {
      const n = W[Math.min(k.stufe, 3)]
      for (let j = 0; j < 3; j++) {
        const d = n - (1 - k.zug) * (j + 1) * 53
        this.#rohr(c, R, d - 9, d, '#fff2cf', .3 + .7 * k.zug, 5)
      }
    }
    if (!k.fluss && jetzt < this.bis) this.#funken(c, R, jetzt)
    const alter = jetzt - this.linie.ab
    if (alter >= 0 && alter < 760) this.#linie(c, R, alter / 760)
    const st = k.rettung ? k.ziel : g
    if (st > 1 && !this.schnitt.ohneZahl) {
      const dauer = Math.max(500, Math.min(10000, this.wort || 900))
      const u = klemm((jetzt - this.auf) / dauer)
      const gross = 1 - weich((u - .18) / .56)
      // Die höhere Zahl bleibt innerhalb beider Leuchtröhren, auch mit zwei Ziffern.
      const abstand = st > 4 ? 12 : 0
      const ende = R.x + R.w - 17 - abstand, mitte = Math.min(ende, Math.max(R.x + 50, this.x ?? ende))
      const hinaus = weich((u - .19) / .5), hinab = weich((u - .69) / .23)
      let x = mitte + (ende + 27 - mitte) * hinaus - 27 * weich((u - .92) / .08)
      const y = R.y + 20 + (1 - weich(u / Math.min(.19, 205 / dauer))) *
        ((this.y ?? R.y + 20) - R.y - 20) + (R.h - 38 - abstand) * hinab
      if (this.zahl !== st) { this.zahl = st; this.schrift = 'x' + st }
      const text = this.schrift, px = Math.round(st > 4 ? 42 + 32 * gross : k.gipfel ? 29 + 45 * gross : 25 + 34 * gross)
      const zeile = this.schnitt, breite = px * text.length * .72
      // Selbst bei einer langen Zeile darf die Flugbahn der Zahl nie die
      // nächste Taste streifen. Der äußere Rand hat noch 33 Pixel Reserve.
      if ((u < 1 || st > 4) && y > zeile.oben && y - px < zeile.unten && x > zeile.links && x - breite < zeile.rechts) {
        const rand = R.x + R.w + 27
        x = u < .5 || zeile.rechts + breite > rand ? zeile.links : zeile.rechts + breite
      }
      c.font = '640 ' + px + 'px Tafel, sans-serif'
      c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.globalAlpha = k.rettung ? .4 : 1
      c.fillStyle = st > 4 ? RING[(st - 5) % RING.length] : st === 4 ? '#fff3dc' : F.marke
      if (gross && c.strokeText) { c.lineWidth = 9; c.strokeStyle = '#090c12'; c.strokeText(text, x, y) }
      c.fillText(text, x, y)
    }
  }
  #linie(c, R, p) {
    const l = this.linie, mitte = R.x + R.w / 2
    if (!l.bis) return
    const weg = weich(p / .52), zug = weich((p - .14) / .56)
    const links = Math.max(R.x + 9, Math.min(l.von - 16, l.bis - 62))
    const y = l.y, ende = this.pult ? R.y + R.h + 24 : R.y - 28
    const ziel = this.pult ? R.x + 19 : mitte
    const a = links + (ziel - links) * zug, b = l.bis + (ziel - l.bis) * weg
    c.beginPath()
    c.moveTo(a, y + (ende - y) * zug)
    c.lineTo(b, y + (ende - y) * weg)
    c.globalAlpha = .96 * (1 - weich((p - .46) / .29))
    c.lineWidth = 9; c.strokeStyle = '#42edc6'; c.stroke()
    c.lineWidth = 3; c.strokeStyle = '#f2fff9'; c.stroke()
  }
  #funken(c, R, t) {
    for (let i = 0; i < this.funken.length; i++) {
      const q = this.funken[i], p = (t - q.ab) / q.dauer
      if (!q.x || p >= 1 || p < 0) continue
      const hoch = weich(p / .26), h = q.y + (R.y - q.y) * hoch
      const weg = q.x > R.x + R.w / 2 ? R.x + R.w - q.x : R.x - q.x
      const x = q.x + weg * weich((p - .23) / .77)
      const a = q.x + weg * weich((p - .39) / .77)
      c.globalAlpha = .92 * (1 - weich((p - .65) / .35))
      c.strokeStyle = t - this.warm < 650 ? WARM : '#fffceb'
      c.lineWidth = 3.6; c.beginPath()
      c.moveTo(a, q.y + (R.y - q.y) * weich((p - .08) / .26))
      c.lineTo(x, h); c.stroke()
    }
  }
  /** Beide Hälften der Röhre zwischen zwei Stellen des halben Wegs. */
  #rohr(c, R, von, bis, farbe, deckt, dick, schein = null, blur = 0, teil = 'beide') {
    if (bis - von < 1 || deckt <= .01) return
    let x = R.x + R.w / 2
    const y = R.y + R.h, e = R.w / 2, f = e + R.h
    c.globalAlpha = deckt; c.strokeStyle = farbe; c.lineWidth = dick
    c.shadowColor = schein ?? 'transparent'; c.shadowBlur = schein ? blur : 0
    for (let v = -1; v <= 1; v += 2) {
      if (teil === 'rechts' && v < 0) continue
      // Wie bei der Schrift in tafel.js. Die Linie liegt
      // links außerhalb, nur ihr Schatten fällt ins Blatt.
      if (teil === 'vorlage' && v > 0) { const versatz = Math.max(4096, 2 * c.canvas.width); c.shadowOffsetX = versatz; x -= versatz }
      const rand = x + v * e
      c.beginPath()
      if (von <= e) c.moveTo(x + v * von, y)
      else if (von <= f) c.moveTo(rand, y - (von - e))
      else c.moveTo(rand - v * (von - f), R.y)
      if (von < e && bis > e) c.lineTo(rand, y)
      if (von < f && bis > f) c.lineTo(rand, R.y)
      if (bis <= e) c.lineTo(x + v * bis, y)
      else if (bis <= f) c.lineTo(rand, y - (bis - e))
      else c.lineTo(rand - v * (bis - f), R.y)
      c.stroke()
    }
    c.shadowBlur = 0
  }
}
