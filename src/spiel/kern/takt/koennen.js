/**
 * Was dieser Mensch im Takt kann, und was er bei einer Figur treffen wird. Daraus folgt, was als Nächstes kommt: so schwer, dass rund 88 Prozent gelingen.
 * Drei Dinge entscheiden, ob eine Note sitzt: wie stark die Anschläge um den Schlag streuen, ob die Taste sicher ist, und ob die Zeit für den Griff reicht.
 * Alles beginnt mit einer Annahme, die wie ein paar Noten zählt, und wird mit jeder Note genauer. Zeiten in Millisekunden.
 */
import { tasteFuer } from '../lernen/tastatur.js'
import { RHYTHMEN, BELEGUNGEN, HOECHSTE, REIHEN, baue, baueWort, rhythmus, schlaege, setze, spielbar, worteMit } from './figuren.js'

export const ZIEL = .88
/** Halbe Fensterbreite je Art, engste und weiteste. Dazwischen folgt sie seiner Streuung. Nachbarn dürfen sich nie überlappen, darum gilt außerdem: höchstens 46 Prozent des Abstands. */
export const FENSTER = { auf: 55, neben: 55, eng: 45 }, WEIT = { auf: 320, neben: 200, eng: 120 }
/** So viele Streuungen ist das Fenster breit: 96 von 100 Anschlägen auf die richtige Taste liegen darin. Am Anfang ist es dreimal so weit, mit jeder Note weiß man mehr und es wird enger. */
const BREIT = 2.1, OFFEN = 6
/** Zusätzlicher Regler, falls es trotzdem zu oft oder zu selten klappt. */
const ENG = .6, ENDE = 1.6
/** Menschen klopfen etwas vor dem Ton. Mit diesem Wert rechnet auch die Klopfzeile (kern/abgleich.js). */
export const VORSPRUNG = -30
/** Wer dieselbe Taste noch einmal drückt, trifft sie fast immer. Unsicher ist nur der neue Griff. */
const SD = { auf: 45, neben: 55, eng: 45 }, SD_N = 6, PATZER = .02, UNGEUEBT = -.25
/** So weit darf seine Mitte vom Ton weg liegen. Ein falsch gemessener Kopfhörer verschiebt sie leicht um 80 ms. */ const MITTE = 140
const klemme = (x, a, b) => Math.min(b, Math.max(a, x))
const ANFANG = 2400, KURZ = 1000, MAXIMAL = 3000 // Zeit zum Einsteigen, unabhängig vom Tempo
/** Fläche der Normalverteilung links von x. */
export const phi = x => { const t = 1 / (1 + .2316419 * Math.abs(x)), d = .3989423 * Math.exp(-x * x / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p }
/** Wer nur Treffer sieht, sieht die weiten Ausreißer nicht. So viel der wahren Streuung (Quadrat) bleibt übrig, wenn das Fenster a Streuungen breit ist. */
const gestutzt = a => a > 4 ? 1 : Math.max(.12, 1 - 2 * a * .3989423 * Math.exp(-a * a / 2) / (2 * phi(a) - 1))
const logit = p => Math.log(p / (1 - p)), logist = x => 1 / (1 + Math.exp(-x))

const erlaubt = (k, r, stufe) => r.stufe <= stufe && !(r.stufe > 0 && k.quote < .84 && (k.rhythmen.get(r.id)?.[1] ?? 0) < 8)
/** Was im Break vorgemacht werden kann, ohne schon eine Figur auszuwürfeln. */
export function fuerEinlage(k) {
  const stufe = k.stufe ?? 0
  return RHYTHMEN.filter(r => erlaubt(k, r, stufe) && (k.rhythmen?.get(r.id)?.[2] ?? .8) >= .8).map(r => r.id)
}

export class TaktKoennen {
  /** @param {object|null} roh früheres alsJSON(), fehlende Felder sind erlaubt @param {{zeitTaste?:(k:string)=>number, genauTaste?:(k:string)=>number}} o aus dem Lernmodell: Zeit je Taste beim Schreiben und Anteil richtig */
  constructor(roh = null, { zeitTaste = () => 900, genauTaste = () => .9 } = {}) {
    this.zeitTaste = zeitTaste; this.genauTaste = genauTaste; const z = (x, sonst) => Number.isFinite(x) ? x : sonst, o = roh && typeof roh === 'object' ? roh : {}
    this.mitte = klemme(z(o.mitte, VORSPRUNG), -MITTE, MITTE); this.mitteN = Math.max(0, z(o.mitteN, 0))
    /** Streuung je Art: [Millisekunden, wie viele Noten] */ this.sd = Object.fromEntries(Object.keys(SD).map(a => [a, [klemme(z(o.sd?.[a]?.[0], SD[a]), 10, 160), Math.max(0, z(o.sd?.[a]?.[1], 0))]]))
    /** So viel von der Schreibzeit braucht ein Griff, den man kommen sieht. */ this.vorschau = klemme(z(o.vorschau, .7), .08, 2)
    /** Je Rhythmus: [Zuschlag auf der Logit-Skala, Noten, gleitende Trefferquote] */ this.rhythmen = new Map(Object.entries(o.rhythmen ?? {}).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, [klemme(z(v[0], 0), -3, 3), z(v[1], 0), klemme(z(v[2], .8), 0, 1)]]))
    this.weite = klemme(z(o.weite, 1), ENG, ENDE); /** Wie viel besser oder schlechter es bei ihm läuft als gerechnet, für alles zusammen, auf der Logit-Skala */ this.rest = klemme(z(o.rest, 0), -2, 1.5); /** Noten seit dem Hinsetzen. Neuer Abend, andere Kopfhörer: Erst wieder weit, dann eng. */ this.frisch = 0
    /** Je Durchlauf: [Noten, getroffen, zu früh, zu spät, falsche Taste, keine Taste, seine Mitte, seine Streuung, Tonausgleich]. Die letzten achtzig, nur auf diesem Rechner. */ this.verlauf = (Array.isArray(o.verlauf) ? o.verlauf : []).filter(v => Array.isArray(v) && v.length === 9 && v.every(Number.isFinite)).slice(-80)
    /** Welche Figur beim Mitklopfen in der Nacht dran ist, siehe KLOPFER in runde.js. Halbe Stufen heißen: noch einmal dieselbe */ this.klopf = klemme(Math.round(2 * z(o.klopf, 0)) / 2, 0, 5)
    this.noten = z(o.noten, 0); this.treffer = z(o.treffer, 0); this.zuletzt = []
    // Alte Spielstände kennen das Einzählen noch nicht. Auch wer sicher klopft, sieht den Ablauf zum ersten Mal: einen Takt, nach zwei Treffern keinen mehr
    const sicher = this.noten >= 120 && this.treffer >= .85 * this.noten && this.sd.auf[0] < 45
    this.anlauf = Number.isFinite(o.anlauf) && o.anlauf >= 0 && o.anlauf <= MAXIMAL ? o.anlauf : sicher ? KURZ : ANFANG
    /** Wie es wirklich lief, über rund zwanzig Noten. Liegt das unter dem Ziel, wird etwas leichter gewählt, bis es stimmt. */ this.quote = klemme(z(o.quote, ZIEL), .4, 1)
  }
  alsJSON() {
    const r = (x, n = 3) => Math.round(x * 10 ** n) / 10 ** n
    return { v: 1, mitte: r(this.mitte, 1), mitteN: this.mitteN, sd: Object.fromEntries(Object.entries(this.sd).map(([a, [s, n]]) => [a, [r(s, 1), n]])), vorschau: r(this.vorschau), rhythmen: Object.fromEntries([...this.rhythmen].map(([k, v]) => [k, [r(v[0]), v[1], r(v[2])]])), weite: r(this.weite), rest: r(this.rest), quote: r(this.quote), noten: this.noten, treffer: this.treffer, klopf: this.klopf, anlauf: this.anlauf, verlauf: this.verlauf }
  }
  /** Eine verpasste Eins wiegt mehr als ein Treffer. Bei großer Streuung behutsamer verkürzen. */
  eins(getroffen) { this.anlauf = klemme(this.anlauf + (getroffen ? this.sd.auf[0] < 45 ? -600 : -150 : 1200), 0, MAXIMAL) }
  #r(id) { let r = this.rhythmen.get(id); if (!r) this.rhythmen.set(id, r = [this.#neu(id), 0, .8]); return r }
  /** Ein dichterer Rhythmus, den er noch nie gespielt hat, geht erfahrungsgemäß schlechter als gerechnet, und zwar umso mehr, je stärker er streut. */ #neu(id) { return (rhythmus(id)?.stufe ?? 1) > 0 ? UNGEUEBT * (1 + Math.max(0, this.sd.auf[0] - 45) / 20) : 0 }
  /** Bis zu welcher Stufe darf es gehen? Eine über der höchsten, die schon sitzt. Wer sicher trifft, überspringt eine. Wer stark streut, muss es vorher sicherer können. */
  get stufe() { let s = 0; const sitzt = .84 + klemme((this.sd.auf[0] - 45) / 500, 0, .08); for (const r of RHYTHMEN) { const v = this.rhythmen.get(r.id); if (v) s = Math.max(s, v[1] >= 8 && v[2] >= .92 && this.sd.auf[0] < 60 ? r.stufe + 2 : v[1] >= 12 && v[2] >= sitzt ? r.stufe + 1 : 0) } return Math.min(s, HOECHSTE) }
  /** Seine Streuung für diese Art. Was er noch kaum gespielt hat, wird aus den Anschlägen auf dem Schlag geschätzt. */
  streu(art) { const [s, n] = this.sd[art]; return art === 'auf' ? s : (s * n + this.sd.auf[0] * (art === 'neben' ? 1.2 : 1) * 8) / (n + 8) }

  /** Halbe Fensterbreite dieser Note in Millisekunden. luft in Schlägen. */
  fenster({ art, luft }, bpm) { const n = Math.min(this.sd.auf[1] + this.sd.neben[1] + this.sd.eng[1], this.frisch * 3 + 3); return Math.min(WEIT[art], Math.max(FENSTER[art], BREIT * this.streu(art) * (1 + OFFEN / (n + 3)) * this.weite), luft * 60000 / bpm * .46) }
  /** Reicht die Zeit für den Griff? Dieselbe Taste noch einmal ist fast nur eine Frage der Fingerkraft. */
  bereit(n, bpm) {
    const zeit = n.seit * 60000 / bpm; if (!n.neu) return phi(Math.log(zeit / 135) / .22)
    return phi(Math.log(zeit / (klemme(this.zeitTaste(n.k), 160, 2600) * this.vorschau * (n.bekannt ? .6 : 1))) / .4)
  }
  /** Wahrscheinlichkeit, dass die richtige Taste kommt, und dass sie im Fenster liegt. */
  teile(n, bpm) { const w = this.fenster(n, bpm), s = this.streu(n.art); return { taste: (n.neu ? klemme(this.genauTaste(n.k), .4, .995) : .985) * this.bereit(n, bpm), zeit: (1 - PATZER) * (2 * phi(w / s) - 1) } }
  note(n, bpm, id) { const t = this.teile(n, bpm); return logist(logit(klemme(t.taste * t.zeit, .01, .985)) + this.rest + (this.rhythmen.get(id)?.[0] ?? this.#neu(id))) }
  /** Erwartete Trefferquote einer ganzen Figur. */
  vorhersage(f, bpm) { return f.noten.reduce((a, n) => a + this.note(n, bpm, f.rhythmus), 0) / f.noten.length }

  /**
   * Eine Note ist vorbei. d: Abstand zum Schlag in Millisekunden, null wenn niemand kam. taste: Kam die richtige?
   * @param {{note:object, id:string, bpm:number, getroffen:boolean, taste:boolean, d:number|null, messen?:boolean}} e
   */
  melde({ note, id, bpm, getroffen, taste, d, messen = false }) {
    if (d !== null) {
      this.mitteN++; this.mitteS = (this.mitteS ?? 0) + 1; this.mitte = klemme(this.mitte + (d - this.mitte) * Math.max(1 / (this.mitteS + 3), .03), -MITTE, MITTE)
      const s = this.sd[note.art], a = Math.max(1 / (s[1] + SD_N), .02), q = (d - this.mitte) ** 2 / gestutzt((note.fenster ?? 1e3) / s[0]); s[1]++; s[0] = klemme(Math.sqrt(s[0] ** 2 + (q - s[0] ** 2) * a), 10, 160)
    }
    this.frisch++; const r = this.#r(id); if (messen) { r[1]++; r[2] += ((getroffen && Math.abs(d - this.mitte) < 150 ? 1 : 0) - r[2]) / (r[1] + 4); return }
    const p = this.note(note, bpm, id), e = (getroffen ? 1 : 0) - p; r[1]++; this.rest = klemme(this.rest + e * Math.max(.06, .8 / (this.noten + 6)), -2, 1.5)
    r[0] = klemme(r[0] + e * Math.max(.1, .9 / (r[1] + 4)), -3, 3); r[2] += ((getroffen ? 1 : 0) - r[2]) * Math.max(1 / (r[1] + 4), .05); this.noten++; if (getroffen) this.treffer++; this.quote += ((getroffen ? 1 : 0) - this.quote) * .05
    if (note.neu) this.vorschau = klemme(this.vorschau * Math.exp(-((taste ? 1 : 0) - this.teile(note, bpm).taste) * .12), .08, 2)
  }

  /**
   * Die nächste Figur: unter allen, die in Frage kommen, die nächste am Ziel. Was eben dran war, tritt etwas zurück.
   * @param {{offen:string[], bpm:number, zufall?:()=>number, ziel?:number, nur?:(id:string)=>boolean, schwach?:(k:string)=>number}} o schwach: 0 sitzt, 1 braucht Übung. Einen Rhythmus, den er noch nicht kennt, gibt es nur, wenn es gerade gut läuft
   */
  waehle({ offen, bpm, zufall = Math.random, ziel = ZIEL, nur = () => true, schwach = () => 0 }) {
    // Es fängt mit F und J an, mit je 24 Treffern kommt eine Taste dazu, erst die Grundstellung
    const warm = this.frisch < 24; ziel = klemme(ziel + (warm ? .05 : 0) + klemme((ZIEL - this.quote) * 1.6, -.05, .1), .5, .97); const t = spielbar(offen), darf = this.stufe, l = [], vorn = t.slice(0, 2 + Math.max(0, Math.floor((this.treffer - 24) / 24))), aus = x => x[Math.floor(zufall() * x.length)]
    const links = k => tasteFuer(k).finger < 5, eine = () => aus(vorn), andere = a => { const h = vorn.filter(x => x !== a), g = h.filter(x => links(x) !== links(a)); return aus(g.length && zufall() < .75 ? g : h) }
    for (const r of RHYTHMEN) {
      if (!erlaubt(this, r, darf) || !nur(r.id)) continue
      for (const b of warm ? ['eine', 'block'] : Object.keys(BELEGUNGEN)) for (let i = 0; i < 2; i++) { // beim Warmwerden bleibt eine Taste mindestens einen Takt lang dieselbe
        let k; if (b === 'reihe') { const m = REIHEN.filter(x => [...x].every(z => vorn.includes(z))); if (!m.length) continue; k = [...m[Math.floor(zufall() * m.length)]] } else { k = [eine()]; if (BELEGUNGEN[b].tasten > 1) k.push(andere(k[0])) }
        l.push(baue(r.id, b, k, { variante: Math.floor(zufall() * r.muster.length) }))
      }
    }
    if (nur('wort') && darf >= 1) for (const w of worteMit(vorn)) { l.push(baueWort(w, 1)); if (w.length <= 4) l.push(baueWort(w, 2)); if (darf >= 4 && w.length >= 4) l.push(baueWort(w, .5)) }
    let best = null, guete = Infinity
    for (const f of l) {
      f.p = this.vorhersage(f, bpm); const zuletzt = this.zuletzt.indexOf(f.rhythmus)
      const g = Math.abs(f.p - ziel) * (f.p < ziel ? 2 : 1) + (zuletzt === 0 ? .05 : zuletzt === 1 ? .02 : 0) + (f.rhythmus === 'ganz' ? .04 : 0) - .02 * Math.max(...f.tasten.map(schwach)) + zufall() * .03
      if (g < guete) { guete = g; best = f }
    }
    if (best) { this.zuletzt = [best.rhythmus, ...this.zuletzt.filter(x => x !== best.rhythmus)].slice(0, 3); this.#weite(best.p - ziel) }
    return best
  }
  /** Das Fenster folgt seiner Streuung. Klappt es trotzdem zu selten, geht es weiter auf, und ist auch das Schwerste zu leicht, wird es enger. */
  #weite(d) { this.weite = klemme(this.weite * (this.quote < .84 ? 1.1 : d > .03 && this.quote > .92 ? .92 : 1 + (1 / this.weite - 1) * .15), ENG, ENDE) }
  /** Ein Durchlauf ist vorbei. Zählt, was mit den Noten war, damit man später nachsehen kann, woran es lag. @param {number[]} v siehe verlauf */
  merke(v) { this.verlauf.push(v.map(x => Math.round(x))); if (this.verlauf.length > 80) this.verlauf.shift() }
}
/** Der Wirbel vor dem Drop: halbe, Viertel, Achtel, bei Sicheren am Ende Sechzehntel. So dicht, wie es noch gut gelingt. @returns {object} eine Figur aus vier Takten */
export function wirbel(koennen, { taste = 'f', andere = 'j', bpm, ziel = .86 }) {
  const folge = [['x...x...', 'x.x.x.x.', 'xxxxxxxx', 'x.x.x.x.x.x.xxxx'], ['x...x...', 'x.x.x.x.', 'x.x.x.x.', 'xxxxxxxx'], ['x.......', 'x...x...', 'x.x.x.x.', 'x.x.xxxx'], ['x.......', 'x...x...', 'x...x...', 'x.x.x.x.'], ['x.......', 'x.......', 'x...x...', 'x...x...']]
  let f; for (const m of folge) { f = ausMustern(m, [taste, taste, andere, andere]); if (koennen.vorhersage(f, bpm) >= ziel) break } return f
}
function ausMustern(muster, tasten) { const b = [], z = []; muster.forEach((m, t) => { for (const s of schlaege(m)) { b.push(t * 4 + s); z.push(tasten[t]) } }); return { ...setze(b, z, muster.length * 4), rhythmus: 'rolle', belegung: 'halbe', name: 'Wirbel vor dem Drop' } }
