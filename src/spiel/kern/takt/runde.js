/**
 * Takt mit der Uhr am Ohr. Jede neue Figur erst hören,
 * dann spielen. Drei Schichten, Wirbel, Drop und Wörter.
 * Die Musik läuft durch. Treffer spielen beim Drop mit.
 * Nach längeren Lücken beginnt wieder eine große Taste.
 * Einen Takt vorausplanen, damit die nächste Figur noch
 * zum Können der Hand passt.
 */
import { tasteFuer } from '../lernen/tastatur.js'
import { LAYOUT } from '../../layouts/aktiv.js'
import { satz } from '../../sprachen/aktiv.js'
import { baue } from './figuren.js'
import { fuerEinlage, wirbel, ZIEL } from './koennen.js'
import { Urteil } from './urteil.js'
import { Schicht, Stimme, STIMMEN } from './stimme.js'

const VORAUS = 4.5, PHRASE = 8, /** So viele Schläge vor der Eins springt das Bild schon weiter, damit das Licht auf den ersten Punkt zulaufen kann. Nach dem Vormachen früher, sobald die letzte Note verklungen ist */ BLICK = .3, ANLAUF = 1.05 // Schläge
/** So lange läuft eine Platte im Takt-Modus höchstens, in Sekunden. Wer langsam hineinfindet, braucht längere Runden, dann wechselt sie schon nach einer statt nach zweien. */ export const PLATTE = 310
/** So klingt, was vorgemacht wird: Hände, voll und deutlich. */ const HAENDE = { id: 'haende', rolle: 'hand', name: 'Hände' }, VOR = { klick: false, staerke: .9, hell: .55, vor: true }, /** So laut ist der Taktzeiger beim Mitklopfen, im Break trägt ihn sonst nichts */ ZEIGER = .3
/** Mitklopfen wächst mit: Wen das Spiel noch nicht kennt, der klopft jeden zweiten Schlag, dann jeden, dann mit Lücken, dann dichter. Weiter geht es, wenn es saß, zurück, wenn nicht. */ export const KLOPFER = [['halb', 0], ['viertel', 0], ['luecke', 0], ['klatsch', 0], ['paar', 0], ['dreier', 0]]
/** Ab so vielen Millisekunden im Mittel sagt der Raum, dass er vorn oder hinten liegt */ const SCHIEF = 55, /** Nach so vielen Reihen ohne eine einzige Taste zählt niemand mehr ein: Es ist keiner da, der einsetzen will. Das Einzählen macht die Runde sonst eine halbe Minute länger. Die erste Taste holt es zurück */ LEER = 3
const gut = g => g === 'genau' || g === 'weich'

export class Runde {
  /**
   * @param {{bus, uhr, koennen, offen:()=>Iterable<string>, spiele:(s:object, schlag:number, ton:object, note?:object)=>void, zufall?:()=>number, schwach?:(k:string)=>number,
   *   einlage?:boolean|'klopfen', lenkt?:boolean, raum?:()=>string, fertig?:(e:object)=>void, vorlauf?:number}} o
   * spiele legt einen Ton auf einen Schlag. lenkt: schickt die Momente der Musik selbst (Takt-Modus). einlage: acht Takte im Break der Nacht, danach fertig(). 'klopfen': nur acht Schläge auf einer Taste, für jeden, und der Raum antwortet
   */
  constructor({ bus, uhr, koennen, offen, spiele, zufall = Math.random, schwach = () => 0, einlage = false, lenkt = !einlage, raum = () => 'kstreet', fertig = () => {}, vorlauf = .3 }) {
    Object.assign(this, { bus, uhr, koennen, offen, spiele, zufall, schwach, einlage, lenkt, raum, fertig, vorlauf }); this.urteil = new Urteil()
    /** @type {object[]} geplante und laufende Stücke zu je acht Schlägen */ this.plan = []; /** @type {Schicht[]} */ this.schichten = []; this.nr = 0; /** Reihen seit der letzten Taste */ this.leer = 0; /** Die Phrasen dieser Runde, für die Bilanz */ this.gespielt = []; this.an = false; this.stimme = new Stimme(); /** Der Moment, aus dem es kommt */ this.moment = null; /** Der Plattentausch, der ansteht. @type {{ab:number, schlag:number}|null} */ this.tausch = null; /** Ab diesem Schlag antwortet der Raum aufs Mitklopfen */ this.antwortAb = null
  }

  /** Beginnt auf diesem Schlag, einer Eins. */
  starte(schlag) { this.an = true; this.ab = this.ende = schlag; this.lauf = this.einlage ? this.#einlage() : this.#ablauf(); this.#fuelle(schlag) }
  /** Hört auf der Stelle auf, die Schichten gehen mit. Laufen gerade zwei Platten, kommt der Tausch auf der nächsten Eins, sonst bliebe er aus. */
  halte(schlag = this.uhr.naechster(4)) { if (this.tausch) this.#tausche(true); this.an = false; this.antwortAb = null; this.urteil.leere(); this.plan = []; for (const s of this.schichten) s.bis = Math.min(s.bis, schlag) }
  /** Nach einer Pause zählt nichts, was vor diesem Schlag lag. */
  verzeih(schlag) {
    this.urteil.offen = this.urteil.offen.filter(n => n.s >= schlag)
    for (const p of this.plan) {
      p.gestoert ||= p.ab < schlag && p.ab + p.laenge > schlag
      for (const n of p.noten) if (n.s < schlag && n.guete == null && !n.erlassen) {
        n.erlassen = true
        if (n.s >= this.uhr.schlagGeplant()) { n.quelle?.stop?.(); n.zweiteHand?.stop?.() }
      }
      if (p.einsatz?.erlassen) p.einsatz = p.noten.find(n => !n.erlassen)
    }
  }
  get bpm() { return this.uhr.bpmBei(this.uhr.schlagGeplant()) }

  /**
   * Der Raum klatscht acht Schläge vor, dann ist er dran, dann antwortet der Raum. Traf er zu wenig, geht es noch einmal alle zusammen, einmal und ohne ein Wort darüber.
   * Wer nicht mag, lässt es: Dann läuft der Break einfach weiter. Das nächste Mal ist die Figur etwas reicher oder wieder einfacher.
   */
  *#klopfen() {
    const offen = new Set(this.offen()), k = LAYOUT.klopftasten.filter(z => offen.has(z)).sort((a, b) => this.schwach(b) - this.schwach(a))[0] ?? 'f' // die schwächste zuerst, j kommt in Sätzen fast nie vor
    const [id, variante] = KLOPFER[Math.floor(this.koennen.klopf)], figur = baue(id, 'eine', [k], { variante }), dran = { art: 'messen', figur, s: STIMMEN[1], erste: true, gross: k, klopfen: true }
    yield this.#zeig(figur, HAENDE, { gross: k }); yield { ...dran, hinweis: satz('jeder kreis', { taste: k.toUpperCase() }) }; yield { art: 'antwort', gross: k }
    if (this.nochmal) { yield { ...dran, mit: true, hinweis: satz('alle zusammen') }; yield { art: 'antwort', gross: k } }
  }
  *#einlage() {
    if (this.einlage === 'klopfen') return yield* this.#klopfen()
    const erlaubt = fuerEinlage(this.koennen), f = this.#figur({ ziel: .93, nur: id => erlaubt.includes(id) }); const s = STIMMEN[1]; yield this.#zeig(f, s)
    for (let i = 0; i < 3; i++) yield { art: 'spiel', figur: f, s, erste: !i, hinweis: i ? null : satz('jetzt du') }
  }
  *#ablauf() {
    let erste = true, seit = this.ende /* ab hier läuft die Platte */, runden = 0; const sekunden = (a, b) => this.uhr.zeitFuer(b) - this.uhr.zeitFuer(a)
    for (;;) {
      const von = this.ende; runden++; this.nr++; this.gespielt = []; let moment = { nach: erste ? 'ankommen' : 'groove' }
      if (this.koennen.sd.auf[1] < 8) { // Zwei Mal zwei Takte: eine einzige Taste, groß, jeder zweite Schlag. Daraus kommt, wie genau er den Schlag trifft
        const m = k => ({ art: 'messen', figur: baue('halb', 'eine', [k]), s: STIMMEN[0], erste: k === 'f', gross: k, hinweis: satz('jeder kreis', { taste: k.toUpperCase() }) })
        yield this.#zeig(baue('halb', 'eine', ['f']), HAENDE, { gross: 'f', moment }); moment = null; yield m('f'); yield this.#vor('j', null, satz('jetzt rechts')); yield m('j')
      } else { yield this.#vor('f', moment, erste ? satz('hör zu', { taste: 'F' }) : satz('gleich weiter')); moment = null; yield this.#gross('f', STIMMEN[0]) }
      for (const [i, s] of STIMMEN.entries()) {
        let f = this.#figur({ nur: id => id !== 'wort' }), neu = true; const teil = { nr: i, s, phrasen: [] }
        for (let p = 0; p < 4; p++) { // Jede neue Figur läuft erst einmal vor. Nach einem Tausch mittendrin auch
          if (p) { const w = this.#passt(teil, f); if (w) { const g = this.#figur({ ziel: w > 0 ? ZIEL - .04 : .96, nur: id => id !== 'wort' }); if (g && (w > 0 ? g.p < f.p - .02 : g.p > f.p + .02)) { f = g; neu = true } } }
          if (neu) { yield this.#zeig(f, s, { moment }); moment = null }
          const e = { art: 'spiel', figur: f, s, erste: neu, teil, letzte: p === 3, moment, hinweis: neu ? satz('jetzt du') : null }; teil.phrasen.push(e); neu = false; moment = null; yield e
        }
      }
      const w = wirbel(this.koennen, { bpm: this.bpm }); yield { art: 'wirbel', figur: w, laenge: 16, s: STIMMEN[1], erste: true, moment: { nach: 'aufbau', art: 'treibend' }, hinweis: satz('der wirbel') }
      yield { art: 'halt', laenge: 4, moment: { nach: 'halt' } }
      yield { art: 'luft', laenge: 4, moment: { nach: 'drop' } } // Hände hoch, alles spielt zusammen. Lange leer bleiben darf es nicht, sonst findet man schwer wieder hinein
      yield this.#vor('j'); yield this.#gross('j', STIMMEN[2]); const teil = { phrasen: [] }; let f = this.#beste() ?? this.#figur({ nur: id => id !== 'wort' })
      for (let i = 0; i < 5; i++) { // Erst das, was heute am besten saß, dann Wörter oder die nächste Figur
        const neu = !i || i === 2 || this.#passt(teil, f) < 0; if (i && neu) { const w = this.#figur({ nur: id => id === 'wort' }); f = w && w.p > ZIEL - .04 && this.koennen.quote > .84 ? w : this.#figur({ nur: id => id !== 'wort' }) }
        if (neu) yield this.#zeig(f, STIMMEN[2], { moment: i ? null : { nach: 'rollen' } })
        const e = { art: 'spiel', figur: f, s: STIMMEN[2], erste: neu, hinweis: neu ? satz('jetzt du') : null }; teil.phrasen.push(e); yield e
      }
      const aus = this.ende + 16, wechsel = runden > 1 || sekunden(seit, aus) + sekunden(von, aus) > PLATTE; if (wechsel) { seit = aus; runden = 0 }     // Passt noch eine Runde wie diese?
      yield { art: 'schluss', laenge: 16, moment: wechsel ? { nach: 'uebergang' } : null }; erste = false
    }
  }
  #figur(o) { return this.koennen.waehle({ offen: [...this.offen()], bpm: this.bpm, zufall: this.zufall, schwach: this.schwach, ziel: ZIEL, ...o }) }
  /** Vormachen: Die Figur klingt einmal, und jede Note leuchtet, wenn sie dran ist. Seine Tasten zählen hier noch nicht. */
  #zeig(figur, s, o = {}) { return { art: 'vor', zeigt: figur, laut: s, hinweis: o.gross ? satz('hör zu', { taste: o.gross.toUpperCase() }) : satz('erst hören'), ...o } }
  /** Dasselbe in einem Takt, für die große Taste auf jedem zweiten Schlag. */
  #vor(k, moment = null, hinweis = satz('gleich weiter')) { return this.#zeig(baue('halb', 'eine', [k], { takte: 1 }), HAENDE, { laenge: 4, gross: k, moment, hinweis }) }
  /** Zwei Takte mit einer einzigen großen Taste auf jedem zweiten Schlag. Das trifft jeder. */
  #gross(k, s, moment = null, hinweis = null) { return { art: 'spiel', figur: baue('halb', 'eine', [k]), s, erste: true, gross: k, moment, hinweis: hinweis ?? satz('jeder kreis', { taste: k.toUpperCase() }) } }
  /** Die Figur dieser Runde, die am besten saß. */
  #beste() { let b = null, g = .8; for (const p of this.gespielt) if (!p.gross && p.art === 'spiel' && p.ergebnis.length >= 3) { const q = p.ergebnis.filter(gut).length / p.noten.length; if (q >= g) { g = q; b = p.figur } } return b }
  /** Nach jedem Durchlauf, mit allem, was von dieser Figur schon beurteilt ist: 1 zu leicht, -1 zu schwer, 0 bleibt. */
  #passt({ phrasen }, figur) {
    const da = phrasen.filter(p => p.figur === figur).slice(-2), l = da.flatMap(p => p.ergebnis ?? []); if (l.length < 3 || da.some(p => p.gestoert) || !da.some(p => p.getippt)) return 0
    const q = l.filter(gut).length / l.length; return q < .75 ? -1 : q >= .95 && l.length >= Math.min(6, figur.noten.length + 1) ? 1 : 0 /* auch eine dünne Figur mit vier Noten kann zu leicht sein */
  }

  #fuelle(bisSchlag) {
    while (this.an && this.ende < bisSchlag + VORAUS) {
      const n = this.lauf.next(); if (n.done) { this.letzter = this.ende; return }
      const vor = this.plan.at(-1)
      if (vor?.zeigt && n.value.figur) {
        // Nach einer ganzen Reihe mit sicherem Einsatz bleibt er in dieser Runde im Fluss.
        const ab = this.ende
        while (!this.imTakt && !vor.verstanden && this.leer < LEER && (this.uhr.zeitFuer(this.ende) - this.uhr.zeitFuer(ab)) * 1000 + 1e-6 < this.koennen.anlauf) this.ende += 4
        vor.danach = n.value; n.value.einzaehlen = this.ende - ab; n.value.zaehler = ab
        // Gezählt wird in dem Tempo, in dem er gleich klopft. Bei jedem zweiten Schlag also 4, 3, 2, 1 und nicht doppelt so schnell
        const [erste] = n.value.figur.noten; n.value.jeder = erste.b === 0 && Math.min(...n.value.figur.noten.map(x => x.luft)) >= 2 ? 2 : 1
        // Auch beim Einzählen bleibt eine einzelne Taste groß stehen.
        if (this.ende > ab && n.value.figur.tasten.length === 1) n.value.gross = n.value.figur.tasten[0]
      }
      const p = Object.assign(n.value, { laenge: n.value.laenge ?? PHRASE, noten: [], ergebnis: [], getippt: 0, ab: this.ende }); // dasselbe Ding, nicht eine Kopie: #passt sieht an teil.phrasen, wie es lief. Bis zum 26.12. war es eine Kopie, und die Runde passte sich nie an
      this.ende += p.laenge; this.plan.push(p); if (p.figur && p.art !== 'messen') this.gespielt.push(p)
      if (p.art === 'halt') this.halt = p
      if (p.figur) for (let r = 0; r * p.figur.laenge < p.laenge; r++) for (const f of p.figur.noten) p.noten.push({ ...f, finger: tasteFuer(f.k)?.finger ?? 3, s: p.ab + r * p.figur.laenge + f.b, fb: f.b, p })
      // Dieselbe Note rückt mit, wenn das Einzählen wegfällt. Die Eins davor darf still sein.
      if (p.einzaehlen != null || p.mit) p.einsatz = p.noten[0]
      p.vor = p.zeigt ? p.zeigt.noten.map(f => ({ ...f, finger: tasteFuer(f.k)?.finger ?? 3, s: p.ab + f.b })) : []
      this.#fenster(p)
      this.urteil.stelle(p.noten.map(q => q))
    }
  }
  #fenster(p) {
    const ms = p.art !== 'messen' ? 0 : p.figur.rhythmus !== 'halb' ? 210 : this.koennen.mitteN < 8 ? 350 : 300
    for (const q of p.noten) { const bpm = this.uhr.bpmBei(q.s); q.t = this.uhr.zeitFuer(q.s) * 1000; q.fenster = ms ? Math.min(ms, q.luft * 60000 / bpm * .46) : this.koennen.fenster(q, bpm) }
  }
  /** Wer die letzten beiden Kreise mitklopft, ist im Fluss und spielt ohne Einzählen weiter. Wer nur kurz probiert hat, bekommt es. Erst kürzen, wenn beide am Ohr waren. */
  #mitgeklopft(vor, ohr) {
    if (vor.verstanden || vor.vor.length < 2 || !vor.vor.slice(-2).every(n => n.mit && n.s <= ohr)) return
    vor.verstanden = true
    const p = vor.danach; if (!p?.einzaehlen) return
    // Bis hier ist nur die nächste Reihe geplant. Ein schon ausgegebener Klatscher trägt die Eins.
    p.ab -= p.einzaehlen; this.ende -= p.einzaehlen
    for (const n of p.noten) n.s -= p.einzaehlen
    if (p.zaehler > p.ab && p.noten[0].s === p.ab) {
      p.noten[0].klang = true
      p.noten[0].quelle = p.eins
    } else p.eins?.stop?.()
    p.einzaehlen = 0; this.#fenster(p)
  }

  /** Eine Taste fiel. zeit: Sekunden der Tonuhr zum Zeitpunkt des Anschlags. @returns {string|null} Urteil */
  taste(zeichen, zeit) {
    if (!this.an) return null; this.leer = 0; const k = zeichen.toLowerCase(), t = (zeit - this.uhr.versatz) * 1000, schlag = this.uhr.schlagFuer(t / 1000)
    const vor = this.plan.find(p => p.vor.length && p.ab <= schlag + BLICK && schlag < p.ab + p.laenge)
    const zaehlt = this.plan.some(p => p.einzaehlen && p.ab - p.einzaehlen <= schlag && schlag < p.ab)
    if ((vor || zaehlt) && !this.urteil.offen.some(n => n.k === k && Math.abs(t - this.koennen.mitte - n.t) <= n.fenster)) {
      const n = vor?.vor.find(n => n.k === k && Math.abs(t - this.koennen.mitte - this.uhr.zeitFuer(n.s) * 1000) <= Math.min(200, n.luft * 60000 / this.uhr.bpmBei(n.s) * .46))
      if (n) { n.mit = true; vor.klopft = true; this.#mitgeklopft(vor, this.uhr.schlagAmOhr()) }
      this.bus.sende('takt-taste', { zeichen: k, soll: null, finger: tasteFuer(k)?.finger ?? null, guete: null, d: null, schlag, zeit, stimme: null }); return null // Die Taste auf der Tafel drückt sich mit, gewertet wird nichts
    }
    const u = this.urteil.taste(k, t, this.koennen.mitte)
    const jetzt = u && gut(u.guete) ? u.note.p : this.plan.find(p => p.ab <= schlag + .5 && p.ab + p.laenge > schlag + .5); if (jetzt) this.#getippt(jetzt)
    if (!u) { this.#daneben(k, t); (jetzt?.noten.length ? jetzt.tupfer ??= [] : []).push(this.uhr.schlagFuer((t - this.koennen.mitte) / 1000)) } const finger = tasteFuer(k)?.finger ?? null
    if (u) { if (!u.note.p.getippt) this.#getippt(u.note.p); if (u.guete !== 'griff') this.#fertig(u.note, u.guete, u.d) }
    this.bus.sende('takt-taste', { zeichen: k, soll: u?.note.k ?? null, finger, guete: u?.guete ?? null, d: u ? Math.round(u.d) : null, schlag, zeit, stimme: u?.note.p.s?.id ?? null }); return u?.guete ?? null
  }
  /** Erst die erste Taste verrät dem Nachtbuch, dass auch die schon verstrichenen Noten zählen. */
  #getippt(p) { p.getippt++; if (p.getippt === 1 && p.ergebnis.length) this.bus.sende('takt-nachtrag', { art: p.art, guete: 'verpasst', anzahl: p.ergebnis.length }) }
  /** Kam zu früh oder zu spät: gemerkt an der nächsten Note mit dieser Taste, ohne Folgen und ohne Zeichen. */
  #daneben(k, t) { let b = null, g = Infinity; for (const p of this.plan) for (const n of p.noten) { const d = t - this.koennen.mitte - n.t; if (n.k === k && !gut(n.guete) && Math.abs(d) < Math.min(g, n.luft * 30000 / this.bpm)) { g = Math.abs(d); b = [n, d] } } if (b) b[0].daneben ??= b[1] }
  #fertig(n, guete, d) {
    n.guete = guete; const p = n.p; p.ergebnis.push(guete); if (p === this.klingt || !this.klingt) this.stimme.melde(guete)
    if (this.lenkt && p.art === 'wirbel' && gut(guete)) {
      p.treffer = (p.treffer ?? 0) + 1
      this.bus.sende('fortschritt', p.treffer / p.noten.length)
    }
    n.d = d; n.wo = d === null ? 0 : Math.max(-.45, Math.min(.45, (d - this.koennen.mitte) * this.uhr.bpmBei(n.s) / 60000)); this.bus.sende('takt-note', { zeichen: n.k, guete, d: d === null ? null : Math.round(d), schlag: n.s, art: p.art, rhythmus: p.figur.rhythmus, dabei: p.getippt > 0 })
  }

  /** Rund vierzig Mal je Sekunde rufen. */
  tick() {
    const { uhr } = this, geplant = uhr.schlagGeplant(), ohr = uhr.schlagAmOhr(), bpm = uhr.bpmBei(geplant), bis = geplant + this.vorlauf * bpm / 60
    if (this.an) this.#fuelle(geplant)
    for (const s of this.schichten) for (const b of s.faellig(bis)) {
      if (this.halt && b >= this.halt.ab && b < this.halt.ab + this.halt.laenge) continue // Die Schleife zählt im Stillen weiter
      this.spiele(s.s, b, { klick: false, staerke: .6, hell: .5, schicht: true }, s.note(b)) // mit seinem Finger, sonst lägen Tonhöhe und Seite woanders als beim Tippen
    }
    this.schichten = this.schichten.filter(s => s.bis > geplant - 1); if (!this.an) return
    if (this.tausch && this.tausch.ab <= bis) this.#tausche()
    for (const p of this.plan) { // Was jetzt in die Ausgabe muss
      if (p.klopft && !p.verstanden) this.#mitgeklopft(p, ohr)
      while (p.zaehler < p.ab && p.zaehler <= bis) {
        // Die letzte Hand kann noch die Eins freigeben. Bis dahin nur diesen einen Ton vorlegen.
        if (p.zaehler > p.ab - p.einzaehlen && ohr < p.ab - p.einzaehlen) break
        const s = p.zaehler; p.zaehler += p.jeder
        if (s >= geplant - .1) {
          const q = this.spiele(HAENDE, s, { klick: false, zaehlt: (p.ab - s) / p.jeder, staerke: s === p.ab - p.jeder ? .7 : .48, hell: .95 })
          if (s === p.ab - p.einzaehlen) p.eins = q
        }
      }
      if (!p.begonnen && p.ab <= bis) this.#beginne(p)
      for (const n of p.noten) if (!n.klang && !n.erlassen && n.s <= bis) {
        n.klang = true
        if (n.s < geplant - .1) continue
        const ton = this.stimme.ton()
        n.quelle = this.spiele(p.s, n.s, p.klopfen && ton.klick ? { ...ton, staerke: ZEIGER } : ton, n)
        if (p.mit) n.zweiteHand = this.spiele(HAENDE, n.s, VOR, null)
      }
      for (const n of p.vor) if (!n.klang && n.s <= bis) { n.klang = true; if (n.s >= geplant - .1) this.spiele(p.laut, n.s, VOR, n) }
    }
    // Am Ende der Einlage bleibt kein halber Schlag mehr zum Nachgreifen.
    const aus = this.letzter != null && ohr >= this.letzter
    for (const n of this.urteil.vorbei(aus ? Infinity : (uhr.jetzt() - uhr.versatz) * 1000, this.koennen.mitte)) this.#fertig(n, n.griff ? 'griff' : 'verpasst', null)
    if (this.antwortAb !== null && (this.geklopft.noten.every(n => n.guete) || ohr >= this.antwortAb)) this.#antworte() // Mit Funkkopfhörern (207 ms) kommt der letzte Schlag erst an, wenn der Ton danach schon geplant wird. Bis zum 26.12. fehlte er im Urteil
    while (this.plan.length && (aus || ohr >= this.plan[0].ab + this.plan[0].laenge + .5)) this.#beende(this.plan.shift())
    if (aus) { this.an = false; this.fertig(this.bilanz()) }
  }
  /** Die Platten wechseln. Gemeldet wird es erst, wenn es so weit ist: Ab da nennt das Schild am Pult die neue, und die Lampen folgen ihr. gleich: Jemand geht mitten im Übergang. Nach einem Hänger nie auf einen Schlag, der schon vorbei ist. */
  #tausche(gleich = false) { const s = this.tausch.schlag, eins = gleich ? Math.min(s, this.uhr.naechster(4, .9)) : Math.max(s, this.uhr.naechster(4, .2)); this.tausch = null; this.bus.sende('tausch', { ab: eins - 2, schlag: eins }) }
  #beginne(p) {
    p.begonnen = true; if (p.figur) { if (p.erste) this.stimme = new Stimme(p.s); this.klingt = p }
    if (p.moment && this.lenkt) { const von = this.moment, nach = p.moment.nach; this.moment = nach; this.bus.sende('moment', { von, taktmodus: true, schlag: p.ab, druck: this.druck, raum: this.raum(), ...p.moment, ...(nach === 'halt' ? { drop: p.ab + p.laenge } : {}) }); if (nach === 'uebergang') this.tausch = { ab: p.ab + p.laenge - 2, schlag: p.ab + p.laenge } }
    if (p.klopfen) { this.geklopft = p; this.nochmal = false; this.antwort = null }
    if (p.art === 'antwort') this.antwortAb = p.ab
    if (p.art === 'schluss') { this.schichten.forEach((s, i) => { s.bis = p.ab + 4 + i * 4 }); this.bus.sende('takt-runde', { nr: this.nr, ...this.bilanz(), schlag: p.ab }) }
    this.bus.sende('takt-abschnitt', { art: p.art, name: (p.figur ?? p.zeigt)?.name ?? null, wort: (p.figur ?? p.zeigt)?.wort ?? null, stimme: p.s?.id ?? null, hinweis: p.hinweis ?? null, schlag: p.ab, erwartet: (p.figur ?? p.zeigt)?.p ?? null })
  }
  /**
   * Fünf von acht getroffen: Der Raum klatscht acht Schläge lang zurück. Ab sieben gehen auf der nächsten Eins auch die Hände hoch, und das nächste Mal ist die Figur eine Stufe reicher.
   * Weniger, aber versucht: Der Raum klatscht die Figur noch einmal vor, dann klatschen alle mit. Hat er nichts getippt, bleibt es still.
   */
  #antworte() {
    const p = this.geklopft, schlag = Math.max(this.antwortAb, this.uhr.naechster(1, .1)); this.antwortAb = null; const treffer = p.ergebnis.filter(gut).length, zaehlt = p.noten.filter(n => !n.erlassen).length /* was in einer Pause lag, ist erlassen */; this.bus.sende('takt-antwort', { treffer, von: zaehlt, getippt: p.getippt, mit: !!p.mit, schlag })
    const q = treffer / (zaehlt || 1), da = p.noten.filter(n => gut(n.guete)), wo = da.reduce((a, n) => a + n.d - this.koennen.mitte, 0) / (da.length || 1), streut = da.reduce((a, n) => a + Math.abs(n.d - this.koennen.mitte - wo), 0) / (da.length || 1), antwort = this.plan.find(x => x.art === 'antwort' && x.ab >= p.ab)
    if (p.getippt && !p.gestoert) this.koennen.klopf = Math.max(0, Math.min(KLOPFER.length - 1, this.koennen.klopf + (p.mit ? 0 : q < .6 ? -1 : q < .85 ? 0 : streut < 45 ? 1 : .5))) // Wer sicher klopft, steigt gleich auf, wer streut, nach zweimal
    if (antwort && p.getippt) antwort.hinweis = q >= .85 ? satz('sitzt') : q < .6 ? (p.mit ? null : satz('noch mal')) : wo < -SCHIEF ? satz('etwas früh') : wo > SCHIEF ? satz('etwas spät') : satz('läuft')
    if (q < .6) { if (p.getippt && !p.mit && antwort) { this.nochmal = true; antwort.laut = HAENDE; antwort.vor = p.figur.noten.filter(n => n.b >= 2).map(n => ({ ...n, finger: tasteFuer(n.k)?.finger ?? 3, s: antwort.ab + n.b })) /* bis dahin ist das Urteil auch mit Funkkopfhörern da */ } return }
    const klatschBis = antwort ? antwort.ab + antwort.laenge : p.ab + p.laenge + PHRASE
    this.bus.sende('wirkung', { name: 'klatschen', staerke: q, schlag, klatschBis, wort: '' }); if (q >= .85) this.bus.sende('wirkung', { name: 'haende', staerke: 1, schlag: schlag + 4, wort: '' })
  }
  #beende(p) {
    this.#nachklang = p // links vom Ring noch zu sehen, im Plan schon weg
    if (p.noten.length && !p.getippt && !p.gestoert) this.leer++
    if (p.noten.length && p.getippt && !p.gestoert) { const bpm = this.uhr.bpmBei(p.ab); for (const n of p.noten) if (n.guete) this.koennen.melde({ note: n, id: p.figur.rhythmus, bpm, getroffen: gut(n.guete), taste: gut(n.guete), d: gut(n.guete) ? n.d : null, messen: p.art === 'messen' }) }
    if (p.einzaehlen != null && p.getippt && !p.gestoert && p.noten[0].guete) { this.imTakt = gut(p.noten[0].guete); this.koennen.eins(this.imTakt) }
    if (p.noten.length && p.getippt && !p.gestoert && !p.klopfen) { const l = p.noten, z = f => l.filter(f).length, weg = n => !gut(n.guete) && n.guete !== 'griff'; this.koennen.merke([l.length, z(n => gut(n.guete)), z(n => weg(n) && n.daneben < 0), z(n => weg(n) && n.daneben >= 0), z(n => n.guete === 'griff'), z(n => weg(n) && n.daneben === undefined), this.koennen.mitte, this.koennen.sd.auf[0], this.uhr.versatz * 1000]) }
    if (p.letzte) this.#schichte(p)
  }
  /** Der letzte Durchlauf wird zur Schleife. Es zählt, was wirklich kam. Kam zu wenig, bleibt die Stelle einfach frei. */
  #schichte(p) {
    const da = p.noten.filter(n => gut(n.guete)); if (da.length < Math.max(2, p.noten.length * .5)) return
    const ab = Math.ceil((this.uhr.schlagGeplant() + this.vorlauf * this.bpm / 60 + .05 - p.ab) / p.laenge) * p.laenge + p.ab, s = new Schicht({ s: p.s, noten: da.map(n => ({ b: n.s - p.ab, finger: n.finger })), laenge: p.laenge, ab, tasten: da.map(n => n.k) })
    this.schichten.push(s); this.bus.sende('takt-schicht', { stimme: p.s.id, name: p.s.name, schlag: ab, zahl: this.schichten.length })
  }
  /** Wie sehr die Menge mitgeht. Treffer heben es, verfehlte Noten senken es nie. */
  get druck() { return .5 + .5 * Math.min(1, this.gespielt.reduce((a, p) => a + p.ergebnis.filter(gut).length, 0) / 60) }
  /** Wie die Runde lief. Phrasen, in denen niemand getippt hat, zählen nicht. */
  bilanz() {
    const l = this.gespielt.filter(p => p.getippt && !p.gestoert).flatMap(p => p.noten.filter(n => n.guete)), da = l.filter(n => gut(n.guete)), tasten = [...new Set(da.map(n => n.k))]
    return { noten: l.length, treffer: da.length, genau: l.filter(n => n.guete === 'genau').length, tasten, finger: [...new Set(tasten.map(k => tasteFuer(k)?.finger))], schichten: this.schichten.length }
  }

  #nachklang
  /** Der Ausschnitt am Ohr. Auch über die Eins hinweg behält jede Note ihren Schlag. */
  #bahn(jetzt) {
    const von = jetzt - 2.5, bis = jetzt + 6, noten = [], schlaege = [], punkte = []
    let grenze = null, einsatz = null, anlauf = null, sauber = null
    for (let s = Math.ceil(von); s <= bis; s++) schlaege.push({ s, eins: s % 4 === 0, zahl: 0 })
    for (let i = -1; i < this.plan.length; i++) {
      const p = i < 0 ? this.#nachklang : this.plan[i]
      if (!p || p.ab + p.laenge < von) continue
      if (p.einzaehlen) {
        const ab = p.ab - p.einzaehlen
        for (const t of schlaege) if (t.s >= ab && t.s < p.ab && (p.ab - t.s) % p.jeder === 0) t.zahl = (p.ab - t.s) / p.jeder
        // Wer die letzten beiden mitklopft, kann schon auf der ersten Zahl einsetzen.
        if (ab >= jetzt && ab <= bis) {
          anlauf = ab
          for (const n of p.noten) {
            const s = n.s - p.einzaehlen
            if (s > bis || s >= p.ab) break
            punkte.push(s)
          }
        }
      }
      if (p.ab > bis) continue
      if (p.einsatz && p.einsatz.s >= von) { grenze = p.ab; einsatz = p.einsatz.s }
      const vor = !!p.vor.length, l = vor ? p.vor : p.noten, viele = (p.zeigt ?? p.figur)?.tasten.length > 1
      let ende = p.ab + PHRASE, alle = !p.gestoert
      for (let j = 0; j < l.length; j++) {
        const n = l[j]
        if (n.s > bis) break
        if (n.s >= ende) { ende += PHRASE; alle = !p.gestoert }
        alle &&= gut(n.guete)
        if (n.s < von || n.erlassen) continue // sie sähe spielbar aus, zählt aber nicht
        const zustand = vor && n.s <= jetzt ? 'vorgemacht' : n.guete ?? 'offen'
        noten.push({ s: n.s, k: n.k, finger: n.finger, art: vor ? 'vor' : 'dran', zustand, wo: n.wo ?? 0, mit: !!n.mit, viele, luft: n.luft })
        if (alle && (l[j + 1]?.s ?? Infinity) >= ende) sauber = n.s
      }
    }
    return { jetzt, noten, schlaege, grenze, einsatz, anlauf, punkte, sauber }
  }

  /**
   * Was auf der Tafel steht: eine Reihe, acht Schläge, dieselbe beim Vormachen und beim Nachmachen. licht ist der Schlag darin, von knapp vor der Eins bis zum Ende.
   * taste: die nächste, die kommt, in den letzten zwei Schlägen auch über das Ende der Reihe hinaus.
   * wo je Note: So viele Schläge neben dem Punkt kam sein Anschlag, minus ist früh. daneben: Anschläge, die nirgends hingehörten.
   * @returns {{bahn:object, licht:number, zaehlt:number, spuren:number[]|null, phase:'vor'|'dran'|'antwort'|'luft'|'zaehlen', gross:string|null, dran:string|null, hinweis:string|null, rest:number, taste:{k:string, finger:number}|null, schritte:{k:string, b:number, zustand:string, finger:number, wo:number, mit:boolean}[], daneben:number[], seite:number}|null}
   */
  bild(schlag = this.uhr.schlagAmOhr()) {
    if (!this.an) return null; const s = schlag + BLICK, frueher = q => q.danach?.einzaehlen ? 0 : q.vor?.length ? Math.max(BLICK, Math.min(ANLAUF, q.ab + q.laenge - q.vor.at(-1).s - .55)) : BLICK, p = this.plan.find(q => schlag + frueher(q) < q.ab + q.laenge) ?? this.plan.at(-1); if (!p) return null
    const zaehlt = p.einzaehlen && schlag >= p.ab - p.einzaehlen && schlag < p.ab ? Math.ceil((p.ab - schlag) / p.jeder) : 0
    const kurz = p.laenge < PHRASE ? PHRASE - p.laenge : 0, von = p.ab - kurz + Math.floor(Math.max(0, Math.min(s - p.ab, p.laenge - .001) + kurz) / PHRASE) * PHRASE, dran = this.urteil.offen.find(x => x.p === p && x.s > schlag - .3) ?? null
    const l = (p.noten.length ? p.noten : p.vor ?? []).filter(x => x.s >= von - 1e-6 && x.s < von + PHRASE - 1e-6), phase = zaehlt ? 'zaehlen' : p.vor?.length ? 'vor' : p.noten.length ? 'dran' : p.art === 'antwort' ? 'antwort' : 'luft'
    const alt = p.art === 'antwort' && !l.length && p.gross ? this.geklopft?.noten ?? [] : null // Beim Applaus bleibt stehen, was er geklopft hat
    const schritte = (alt ?? l).map(x => ({ k: x.k, b: alt ? x.s - x.p.ab : x.s - von, finger: x.finger, wo: x.wo ?? 0, mit: !!x.mit, zustand: phase === 'vor' ? (x.s <= schlag + .02 ? 'vorgemacht' : 'offen') : x === dran ? 'dran' : x.guete ?? (x.griff ? 'griff' : 'offen') }))
    const hinweis = zaehlt ? p.gross ? satz('einsatz', { taste: p.gross.toUpperCase() }) : satz('gleich du') : phase === 'vor' && p.ab + p.laenge - schlag <= 2.3 && p.laenge > 4 ? satz('gleich du') : p.hinweis ?? null
    const tasten = schlag < von + PHRASE - 2 ? l : this.plan.flatMap(q => q.noten.length ? q.noten : q.vor ?? [])
    // Der Ring steht auf dem hörbaren Schlag. Nur das Urteil zieht den persönlichen Vorlauf ab.
    const spuren = alt && schlag >= p.ab ? alt.filter(n => gut(n.guete)).slice(-3).map(n => n.d * this.uhr.bpmBei(n.s) / 60000) : null
    return { bahn: this.#bahn(schlag), spuren, licht: schlag - von, phase, zaehlt, gross: p.gross ?? null, dran: dran?.k ?? null, art: p.art, hinweis, rest: p.ab + p.laenge - schlag, schritte, taste: tasten.find(x => !x.guete && !x.erlassen && x.s > schlag - .2) ?? null, daneben: (p.tupfer ?? []).filter(x => x >= von - .5 && x < von + PHRASE).map(x => x - von), seite: von }
  }
}
