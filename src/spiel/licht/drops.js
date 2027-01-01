import {suchstand213} from "../../einstellungen.js"
/**

 * Eine Form gehört zu einem Drop und reicht vom Aufbau davor bis in die ersten Takte danach. Sie malt über das fertige Licht des Lichtbuchs, nach der Trägheit, damit ein Blitz genau ein Bild lang ist.
 *
 * Zwei Betriebsarten, gelesen in jedem Bild: z.sanft === false heißt volles Licht. Alles andere ist sanft: kein Strobo, kein Pixelbild, kein schneller Wechsel von Rot und Blau, und der Blitzschutz dahinter bremst wie immer.
 * Schaltet der Spieler mitten in einer Salve auf sanft, bleibt sie im selben Bild dunkel.
 *
 * Eine Form: { name, voll, ohneHalt, lang, vorher(k, P), drop(k, P) }
 *   voll      gibt es nur bei vollem Licht
 *   strobo    blitzt. Höchstens eine von drei Formen, nach jeder kommt eine ohne: Dauerfeuer wirkt nicht
 *   einmal    höchstens einmal je Raum und Abend, frühestens ab diesem Anteil der Raumzeit, dann aber sicher
 *   ohneHalt  passt auch, wenn der Aufbau treibt und nie dunkel wird
 *   lang      Schläge nach dem Drop, dann gibt sie über vier Schläge an das Lichtbuch zurück
 *   vorher    läuft in Aufbau und Stille. k.f: Fortschritt 0 bis 1, k.still: Schläge seit Beginn der Stille oder -1, k.b: Schläge seit Beginn des Aufbaus
 *   drop      k.b: Schläge seit dem Drop
 * Ein Raum meldet im Lichtbuch an, was er hat, alles freiwillig: drops: { formen: [Namen], lage: { hinten, decke, wand, vorn, boden: je [Rollen] }, blitzorte: [[Lampennamen], ...], eine: Farbe, eigen: Anteil, zuerst: true }.
 *   blitz: { kraft, dunst, umriss: [mal, dazu] }, wie stark die Blitzorte und der Dunst sind und wie viel Licht die Leute im Blitz bekommen. Ohne Angabe 1, 1, [1, .3].
 *   blitzorte: Lampen, die zusammen von einer Stelle blitzen, in der Reihenfolge, in der die Blitze springen. Ohne Angabe: hinten links, hinten rechts, Wand links, Wand rechts, Decke.
 *   eigen: Anteil der Drops, die ganz dem Lichtbuch gehören, ohne Form. Sonst ein Drittel. Sie wechseln sich ab, gewürfelt wird nicht. zuerst: Schon der erste Drop im Raum gehört dem Lichtbuch, der Raum zeigt sich zuerst als er selbst.
 * P ist der Pinsel. Er lässt Tafel, Bildschirme und Pult immer in Ruhe: Lesen geht vor.
 */
import { DUNKEL } from './anlage.js'
/** Die eine Stelle zum Abschalten: false heißt keine Dropformen, kein volles Licht, der Blitzschutz bremst immer. Alles ist dann wie vor dem Einbau. */
export const DROPFORMEN = true // einzelne Formen je Raum: WARTET weiter unten

const klemm = x => x < 0 ? 0 : x > 1 ? 1 : x, weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }, rest = (x, n) => ((x % n) + n) % n, fall = (x, lang) => x < 0 ? 0 : Math.exp(-3 * x / lang)
const hell = (r, g, b) => r * .2126 + g * .7152 + b * .0722
export const WEISS = [.92, .96, 1], WARM = [1, .74, .46], BLAU = [.05, .16, 1], BLAUSTARK = [.065, .205, 1.28], ROT = [1, .05, .06], VIOLETT = [.62, .10, 1], EIS = [.42, .68, 1], ROSA = [1, .10, .42], TUERKIS = [.06, .85, .80], BERNSTEIN = [1, .46, .10], GRUEN = [.16, 1, .34]
const STERNE = new Set(['ketten', 'kette', 'sterne', 'punkte', 'kugellicht', 'kerze', 'lichterkette', 'leuchter'])
const FEST = new Set(['tafel', 'bildschirm', 'pult', 'not'])
/** Welche Lampen eines Raums was sind. hinten: Gegenlicht, decke: oben, wand: seitlich, vorn: trifft die Leute von vorn, boden. Was fehlt, ist Grund und wird nur gedimmt. */
const LAGE = {
  rombus: { hinten: ['gegen', 'blinder'], decke: ['binder', 'leiste'], wand: ['saeule'], vorn: ['senkrecht'], boden: ['boden'] },
  berghall: { hinten: ['gegen', 'kante', 'linie'], decke: ['reihe', 'decke'], wand: ['rand'], vorn: ['voll'], boden: ['treppe'] },
  kisskat: { hinten: ['kern', 'buehne'], decke: ['faecher', 'segel'], wand: ['flut'], vorn: [], boden: ['lauf', 'leisten'] },
  kstreet: { hinten: ['hoftor', 'fenster'], decke: ['neon_oben'], wand: ['schild'], vorn: ['dropvorn'], boden: [] }
}
/** Strenge Räume bekommen statt Glühlicht und Blau ihr eigenes Weiß. */
const STAHL = [.80, .88, 1], TON = { berghall: { warm: STAHL, blau: WEISS } }
/** Weiß flutet den Dunst, dann ist der Raum grau statt schwarz, und kein Strahl steht mehr darin. Darum bekommt Weiß je Lage nur diesen Anteil, satte Farben ihren vollen. Am Prüfbild eingestellt. */
const FLUT = { rombus: { decke: .12, hinten: .42, wand: .45, vorn: .6 }, kstreet: { decke: .5, hinten: .85, wand: .6 }, berghall: { decke: .4, hinten: .5, vorn: .3 } }, FLUTSONST = { decke: .4, hinten: .7, wand: .6, vorn: .7 }
const EINE = { kstreet: ROSA, kisskat: ROSA, housegarden: BERNSTEIN, trezor: ROT, berghall: STAHL } // die eine Farbe, wenn der Raum nur eine hat
/** Wo die Strahler nah an den Leuten hängen, brennt ihr Weiß die Gesichter aus. */
const KOPF = { kisskat: .4 }
const GRUND = { berghall: ['box', 'arbeit', 'unten'] } // groß, aber kein Deckenlicht
const art = (raum, g, eigen) => { if (FEST.has(g.rolle)) return 'fest'; for (const [a, l] of Object.entries(eigen ?? LAGE[raum] ?? {})) if (l.includes(g.rolle)) return a; return !GRUND[raum]?.includes(g.rolle) && (g.flaeche ?? 0) >= .25 ? 'decke' : 'grund' }

/** Der Pinsel: malt auf Lampen, Köpfe, Ringe und Pixelbild. */
/** So hell steht der Nebel im Blitz von „Eingefroren“, sonst 1,5. Im Rombus stehen die hinteren Reihen als Umrisse davor. */
const NEBELBLITZ = { rombus: 3.4 }
export class Pinsel {
  constructor() { this.nr = 0; this.je = 30; this.voll = false; this.blitzNr = 0 }
  raum(name, gruppen, koepfe, eigen = {}) {
    this.warm = TON[name]?.warm ?? WARM; this.blau = TON[name]?.blau ?? BLAU; this.nebelblitz = NEBELBLITZ[name] ?? 1.5; this.streng = name === 'berghall'; this.eine = eigen.eine ?? EINE[name] ?? BLAU; this.flut = { ...FLUTSONST, ...FLUT[name], ...eigen.flut }; this.eigenBlitz = { kraft: 1, dunst: 1, umriss: [1, .3], ...eigen.blitz }; this.senkrecht = name === 'berghall' ? -1.35 : -1.45; this.kopf = KOPF[name] ?? 1
    this.gruppen = gruppen; this.L = gruppen.map((g, i) => ({ i, g, art: art(name, g, eigen.lage), x: g.seite === 'l' ? -1 : g.seite === 'r' ? 1 : 0, tiefe: g.tiefe ?? .5 }))
    this.orte = eigen.blitzorte?.map(o => this.L.filter(l => o.includes(l.g.name))) ?? [['hinten', -1], ['hinten', 1], ['wand', -1], ['wand', 1], ['decke', 0]].map(([a, x]) => this.L.filter(l => l.art === a && (a === 'decke' || l.x === x || a === 'hinten' && l.x === 0))); this.orte = this.orte.filter(o => o.length); if (!this.orte.length) this.orte = [this.L.filter(l => l.art !== 'fest')]
    const ort = k => k.ort ?? [0, 12, 4], xs = koepfe.map(k => ort(k)[0]), weit = Math.max(1e-3, ...xs.map(Math.abs)); this.K = koepfe.map((k, i) => ({ i, x: ort(k)[0] / weit, tiefe: ort(k)[1], zuUns: (k.richtung ?? (ort(k)[1] < 9 ? -1 : 1)) > 0, links: ort(k)[0] < 0 }))
    const vorn = this.K.filter(k => k.zuUns), held = (vorn.length ? vorn : this.K).slice().sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0]; this.K.forEach(k => k.held = k === held) // der eine Strahl, wenn nur einer steht: von hinten auf uns zu, denn die anderen verdeckt die Tafel
    const r = this.K.slice().sort((a, b) => a.x - b.x || a.i - b.i); r.forEach((k, n) => { k.rang = n; k.n = r.length })
  }
  beginne(aus, z, s, { nr, je }) { this.aus = aus; this.w = aus.werte; this.z = z; this.ds = this.s === undefined ? 0 : Math.max(0, s - this.s); this.s = s; this.nr = nr; this.je = je; this.voll = z.sanft === false; this.ruhig = false; aus.halo = null; aus.pixel = null; aus.kante = null; aus.blitz = null; aus.gegenlicht = null; aus.blendeHalten = false }
  /** Klingt auf dieser Lampe oder diesem Kopf gerade ein Ton des Spielers? 1 beim Anschlag. Seine Töne sieht man in jeder Form, auch im Schwarz. */
  tonLampe(i) { const n = this.z.note?.[i]; return n > -50 ? fall(this.s - n, 1.5) : 0 }
  tonKopf(i) { const n = this.z.koepfe?.[i]?.note; return n ? fall(this.s - n.schlag, 1.5) : 0 }
  /** Der ganze Raum auf diesen Anteil, Pult und Tafel nicht. */
  raumAuf(x, ausser) { if (this.aus.gegenlicht?.dazu === undefined || !this.aus.gegenlicht.dazu) this.umriss(Math.max(.1, x), 0); for (const l of this.L) { if (l.art === 'fest' || ausser?.includes(l.g.rolle)) continue; const q = Math.max(x, this.tonLampe(l.i)); for (let c = 0; c < 3; c++) this.w[l.i * 3 + c] *= q } }
  /** Licht dazu. kraft: Zahl oder Funktion der Lampe. */
  male(arten, farbe, kraft) { for (const l of this.L) { if (!arten.includes(l.art)) continue; const k = typeof kraft === 'function' ? kraft(l) : kraft; if (k > 0) { const f = typeof farbe === 'function' ? farbe(l) : farbe, satt = klemm((1 - Math.min(...f) / Math.max(...f)) * 1.25), q = k * (satt + (1 - satt) * (this.flut[l.art] ?? 1)); for (let c = 0; c < 3; c++) this.w[l.i * 3 + c] += f[c] * q } } }
  /** Licht nur an einem Blitzort, n zählt durch und beginnt wieder von vorn. */
  ort(n, farbe, kraft) { for (const l of this.orte[rest(n, this.orte.length)]) if (l.art !== 'fest') for (let c = 0; c < 3; c++) this.w[l.i * 3 + c] += farbe[c] * kraft * this.eigenBlitz.kraft }
  /** Andere Farbe, gleiche Helligkeit. farbe: Funktion der Lampe oder eine Farbe. */
  faerbe(farbe, anteil = 1, mal = 1) {
    for (const l of this.L) { if (l.art === 'fest') continue; const o = l.i * 3, f = typeof farbe === 'function' ? farbe(l) : farbe, q = hell(this.w[o], this.w[o + 1], this.w[o + 2]) / Math.max(.06, hell(...f)) * mal; for (let c = 0; c < 3; c++) this.w[o + c] += (Math.min(6, f[c] * q) - this.w[o + c]) * anteil }
  }
  /** Köpfe: fn liefert null für dunkel, undefined für „bleibt, wie er ist“ oder { dreh, neig, kegel, farbe, staerke }. */
  koepfe(fn) { for (const K of this.K) { const b = this.aus.strahler[K.i], r = fn(K); if (r === undefined || !b || this.tonKopf(K.i) > .25) continue; if (!r) { b.staerke = 0; continue } if (r.mal !== undefined) b.staerke *= r.mal; if (r.staerke !== undefined) { b.staerke = r.staerke * this.kopf; b.gobo = -1; b.vor = undefined } for (const n of ['dreh', 'neig', 'kegel', 'farbe', 'ort', 'weich', 'schein']) if (r[n] !== undefined) b[n] = r[n] } }
  /** Strobo auf Bilder genau: Jeder Blitz ist genau ein gezeichnetes Bild. hz wird auf 15, 10, 7,5, 6, 5 gerundet. Bei sanftem Licht nie. */
  blitz(hz, versatz = 0) { if (!this.voll || this.ruhig) return false; const alle = Math.max(2, Math.round(this.je / hz)); return rest(this.nr + versatz, alle) === 0 }
  /** Ein Blitz auf jedem Teil eines Schlags, teile = 4 sind Sechzehntel. Auch er dauert genau ein gezeichnetes Bild. */
  schlag(teile) { const q = Math.floor(this.s * teile + 1e-6) / teile; if (q > (this.teil ?? -1e9) + 1e-6 || q < this.teil - 1) { this.teil = q; this.teilNr = this.nr; this.gezaehlt = false } else if (this.nr > this.teilNr && !this.gezaehlt) { this.gezaehlt = true; this.blitzNr++ } if (this.voll) this.aus.blitz = this.blitzNr; const an = this.voll && !this.ruhig && this.nr === this.teilNr; if (an) this.umriss(...this.eigenBlitz.umriss); return an } // aus.blitz zählt im Dunkeln nach jedem Blitz hoch: Dann wechselt die Menge ungesehen die Haltung
  /** Wechsel zwischen zwei Zuständen, ohne Dunkel dazwischen. Bei sanftem Licht steht er. */
  wechsel(hz) { return this.voll && rest(Math.floor(this.nr / Math.max(1, Math.round(this.je / hz / 2))), 2) === 1 }
  /** Die kleinsten Lichter etwas heller, damit sie allein ein Bild ergeben. */
  sterne(kraft) { for (const l of this.L) if (STERNE.has(l.g.rolle)) for (let c = 0; c < 3; c++) this.w[l.i * 3 + c] = Math.max(this.w[l.i * 3 + c], WARM[c] * .5 * kraft); this.aus.kugel && (this.aus.kugel.an = Math.max(this.aus.kugel.an, .8 * kraft)) }
  arbeit(kraft) { for (const l of this.L) if (l.g.rolle === 'arbeit') for (let c = 0; c < 3; c++) this.w[l.i * 3 + c] += [.86, .95, 1][c] * kraft }
  /** Licht von hinten oben auf die Menge. Folgt sonst dem Lichtbuch, in einer Form dem Raum: im Schwarz fast nichts, auf dem Blitz helle Schultern. */
  umriss(mal, dazu) { this.aus.gegenlicht = { mal, dazu } }
  halo(ringe) { this.aus.halo = ringe }
  /** Kante von oben auf Haar und Schultern der ersten Reihen. Malt die Menge selbst (bild/menschen.js), wenn sie es kann. */
  kante(farbe, kraft) { this.aus.kante = { farbe, kraft } }
  /** Pixelbild, 0 bis 1. korn: Kachelbreite in Bildpunkten. */
  pixel(o) { if (this.voll) this.aus.pixel = o }
  /** Obergrenze für das ganze Bild: Darüber wird der Dunst zur weißen Wand, Farben werden blass, und die Schrift auf der Tafel verliert ihren Grund. Zählt den stärksten Kanal, sonst käme Blau zu hell durch. */
  deckel(grenze) {
    let m = 0; for (const l of this.L) if (l.art !== 'fest') m += Math.max(this.w[l.i * 3], this.w[l.i * 3 + 1], this.w[l.i * 3 + 2]) * (l.g.flaeche ?? .1); m *= this.aus.belichtung
    if (m > grenze) { const q = grenze / m; for (const l of this.L) if (l.art !== 'fest') for (let c = 0; c < 3; c++) this.w[l.i * 3 + c] *= q } return m
  }
  blende(x) { this.aus.belichtung = x }
  nebel(x) { this.aus.nebel = x * this.eigenBlitz.dunst }
  halte() { this.aus.blendeHalten = true }
}

/** Wie schnell Rot und Blau die Seiten tauschen: Schläge je Tausch, nach dem Fortschritt im Aufbau. */
const TAUSCH = [[0, 8], [.30, 4], [.50, 2], [.75, 1], [.88, .5], [.94, .25]] // schneller als Sechzehntel nie: Darüber sieht das Auge nur noch Violett, und um 15 Wechsel je Sekunde ist Rot gegen Blau am gefährlichsten
export const tauschlang = f => TAUSCH.reduce((a, [ab, l]) => f >= ab ? l : a, 8)
const ringe = (n, h, hellt, farbe, o = {}) => Array.from({ length: n }, (_, i) => ({ y: 9.5 - i * .2, r: 5.4 - i * 1.15, h: h(i), hell: hellt(i), farbe, schleier: o.schleier ?? .5 }))
/** Salven statt Dauerfeuer: zwei Schläge Blitz, zwei Schläge Pause. */
const salve = (b, an = 2, aus = 2) => b >= 0 && rest(b, an + aus) < an

/** Alle Formen. Die Höhe eines Rings ist in Metern über dem Boden, das Auge sitzt auf 2,05. */
export const FORMEN = [
  { name: 'Halos', einmal: .45, lang: 16, // Selten: höchstens einmal je Raum und Abend. Weiße Ringe kommen im Dunkeln von der Decke, einer nach dem anderen. Auf der Eins zünden sie und schießen nach oben, dann fällt mit jedem Schlag einer
    vorher(k, P) {
      const f = k.still >= 0 ? 1 : k.f; P.raumAuf(1 - .97 * weich(f / .45)); P.koepfe(() => ({ mal: 1 - weich(f / .35) })); P.nebel(.62); P.blende(.95)
      P.halo(ringe(4, i => 7.6 - (4.9 - i * 1.0) * weich((f - .22 - i * .14) / .38), i => .16 * weich((f - .20 - i * .14) / .2) * (k.still >= 0 ? .55 + .45 * weich(k.still / 2) : 1), WEISS))
    },
    drop(k, P) {
      const b = k.b, zu = 1 - weich((b - 13) / 3), t = Math.floor(b / 4); P.raumAuf(.05 + .95 * weich((b - 13) / 3)); P.nebel(.72); P.blende(1.35)
      P.male(['vorn'], WEISS, .5 * fall(b, 6) + .16); P.male(['hinten'], WEISS, .25 * fall(b, 4)); P.koepfe(() => b < 13 ? null : undefined); P.kante(WEISS, 1.4 * fall(b, 6) + .5 * zu) // kein Flutlicht: Die Ringe allein zeichnen Nebel, Haare und Schultern, der Raum bleibt schwarz
      P.halo(ringe(4, i => b < 1 ? 2.7 + i + 4.6 * weich(b) : 7.3 + i * .3 - (4.6 - i * .7) * weich((rest(b, 8) - 1 - i) / .7), i => (b < 1 ? 3 * fall(b, 2.5) + .5 : (rest(b, 8) >= 1 + i ? .35 + 1.6 * fall(rest(b, 8) - 1 - i, 1.5) : .12) + (t >= 2 ? .8 * fall(rest(b, 4), 1.5) : 0)) * zu, WEISS, { schleier: 1.6 }))
    } },
  { name: 'Rot gegen Blau', voll: true, strobo: true, lang: 24, // Links Rot, rechts Blau, sie tauschen immer schneller die Seiten. In der Stille verschmelzen sie zu Violett, auf der Eins reißt Weiß alles auf, dann stehen beide
    vorher(k, P) {
      const still = k.still >= 0, f = still ? 1 : k.f, l = tauschlang(f), t = rest(Math.floor(k.b / l), 2) === 1, an = still ? .55 : .35 + .65 * f, q = x => still || x === 0 ? VIOLETT : (x < 0) !== t ? ROT : BLAUSTARK
      P.raumAuf(.03); P.nebel(.5); P.blende(.7); P.halte(); P.male(['wand', 'decke', 'hinten'], a => q(a.x), a => (a.x ? .62 : still ? .35 : .05) * an)
      P.koepfe(K => ({ farbe: q(K.links ? -1 : 1), staerke: (K.zuUns ? 1.1 : .5) * an, kegel: 4.5, dreh: (K.links ? 1 : -1) * .35, neig: K.zuUns ? -.17 : -.35 }))
    },
    drop(k, P) {
      const b = k.b, t = b >= 16 && rest(Math.floor(b / 4), 2) === 1, q = x => x === 0 ? VIOLETT : (x < 0) !== t ? ROT : BLAUSTARK, z = P.schlag(4); P.nebel(.7); P.blende(1.3)
      if (b < 2) { P.halte(); P.raumAuf(0); P.nebel(.45); if (z) P.male(['hinten'], WEISS, 1.5); P.koepfe(K => z ? { staerke: 5, farbe: WEISS, kegel: 3, dreh: K.x * .8, neig: K.zuUns ? -.17 : -.30 } : null); return } // nur von hinten: Mit Decke und Vorderlicht war der Blitz eine graue Fläche
      P.raumAuf(.04); P.male(['wand', 'decke', 'hinten'], a => q(a.x), a => a.x ? .85 : .10); P.koepfe(K => ({ farbe: q(K.links ? -1 : 1), staerke: K.zuUns ? 1.6 : .9, kegel: 4 }))
    } },
  { name: 'Pixelbild', voll: true, strobo: true, lang: 16, ohneHalt: true, // Der Raum wird zum Computerbild von früher: nur noch Schwarz, Blau, Rot und Weiß, die Bildpunkte werden gröber, Zeilen verrutschen, Rot und Blau tauschen die Rollen. Nur das Weiß blitzt
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f, a = weich((f - .2) / .5); P.blende(1.2); P.pixel({ an: a, korn: 5 + 2 * Math.floor(5 * weich((f - .3) / .7)), tausch: Math.floor(k.b / tauschlang(f)) % 2, riss: k.still >= 0 ? 1 : .8 * weich((f - .7) / .3) * fall(rest(k.b, 1), 1.2), lauf: Math.floor(k.b), weiss: 0 }) },
    drop(k, P) {
      const b = k.b, blitz = b < 8 && salve(b, 1, 3) && P.schlag(4), korn = b < 4 ? 20 : b < 8 ? 15 : b < 12 ? 10 : 6; P.halte(); P.blende(1.4)
      P.pixel({ an: 1 - weich((b - 13) / 3), korn, tausch: Math.floor(b / (b < 8 ? 1 : 2)) % 2, riss: fall(rest(b, b < 8 ? 1 : 4), 1.5), lauf: Math.floor(b), weiss: blitz ? 1 : 0 })
    } },
  { name: 'Ohne Dunkel', ohneHalt: true, lang: 12, // Es wird vor dem Drop nicht dunkel, sondern immer heller und blasser. Auf der Eins kippt alles in tiefes Blau
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f, a = weich((f - .2) / .8); P.faerbe(P.warm, a); P.male(['decke', 'hinten'], P.warm, .95 * a * a); P.koepfe(() => ({ mal: 1 - a })); P.nebel(.5 + .3 * a); P.blende(1 + .35 * a) },
    drop(k, P) { const b = k.b, z = fall(rest(b, 1), 1.2), a = 1 - weich((b - 10) / 2); P.faerbe(BLAU, a, .8 + .5 * z); P.koepfe(K => ({ farbe: K.rang % 3 ? BLAU : WEISS, mal: 1.2 })); P.blende(1.35) } },
  { name: 'Falscher Drop', lang: 16, // Auf der Eins kommt nur ein kleines blaues Bild, als wäre es das gewesen. Einen Schlag schwarz, dann reißt es auf
    vorher(k, P) { if (k.still >= 0) P.raumAuf(.4) },
    drop(k, P) {
      const b = k.b; if (b < 7) { P.raumAuf(.05); P.male(['boden', 'wand'], P.blau, .30 + .25 * fall(rest(b, 1), 1)); P.koepfe(K => K.held ? { staerke: 1.1, farbe: P.blau, kegel: 3, dreh: 0, neig: K.zuUns ? -.17 : -.6 } : null); P.blende(.8); return }
      if (b < 8) { P.raumAuf(0); P.koepfe(() => null); P.blende(.5); return }
      const o = b - 8; P.nebel(.6); P.raumAuf(.3 + .7 * weich((o - 4) / 4)); P.blende(1.4); P.male(['hinten'], WEISS, 1.3 * fall(o, 6)); P.koepfe(() => ({ farbe: o < 4 ? WEISS : undefined, mal: 1.8 }))
    } },
  { name: 'Eingefroren', voll: true, strobo: true, lang: 24, // Dichter Nebel, Blitze nur von hinten: zwei Takte Viertel, einen Takt Achtel, einen Takt Sechzehntel, dann volles Licht. Von der Menge bleiben Umrisse, bei jedem Blitz in einer anderen Haltung
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f; P.nebel(.6 + .4 * f); P.raumAuf(1 - .9 * weich((f - .5) / .5)) },
    drop(k, P) {
      const b = k.b; P.nebel(.6); if (b < 16) { P.halte(); const an = P.schlag(b < 8 ? 1 : b < 12 ? 2 : 4); P.raumAuf(0); P.koepfe(K => K.zuUns && an ? { staerke: 3.2, farbe: WEISS, kegel: 4, dreh: K.x * .5, neig: -.16 } : null); if (an) P.male(['hinten'], WEISS, P.nebelblitz); P.blende(1.05); return }
      P.male(['hinten'], WEISS, 1.2 * fall(b - 16, 6)); P.blende(1.3)
    } },
  { name: 'Der Nebel blitzt', voll: true, strobo: true, lang: 16, // Wie im alten Keller: kein Strahl, keine Lampe zu sehen, der Nebel selbst blitzt. Einen Takt Sechzehntel, mit jedem Schlag von einer anderen Stelle, einen Takt fast nur ein roter Rest, einen Takt Achtel, wieder der Rest
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f; P.nebel(.5 + .5 * weich((f - .4) / .4)); P.raumAuf(1 - .96 * weich((f - .3) / .6)); P.koepfe(() => ({ mal: 1 - weich((f - .3) / .4) })) },
    drop(k, P) { const b = k.b, t = Math.floor(b / 4); P.nebel(1); P.halte(); P.raumAuf(0); P.koepfe(() => null); if (t % 2 === 0) { if (P.schlag(t === 0 ? 4 : 2)) P.ort(t === 0 ? Math.floor(b) : Math.floor(b * 2), WEISS, 2.6) } else P.male(['wand', 'boden'], P.streng ? P.warm : ROT, .16); P.blende(1.3) } },
  { name: 'Links, rechts', voll: true, strobo: true, lang: 40, // Der Blitz springt: zwei Takte links, rechts, links, rechts auf jeden Schlag, zwei Takte durch alle Blitzorte des Raums. Vier Takte dunkel, dann noch einmal zwei
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f, seite = f < .5 ? -1 : 1, an = k.still >= 0 ? 0 : weich((f - .1) / .1) * (1 - weich((f - .88) / .06)); P.raumAuf(1 - .97 * weich(f / .4)); P.koepfe(() => ({ mal: 1 - weich(f / .3) })); P.male(['wand', 'decke'], P.eine, l => l.x === seite ? .45 * an : 0); P.nebel(.7) },
    drop(k, P) { const b = k.b, neu = P.schlag(1), n = Math.floor(b), an = b < 16 || (b >= 32 && b < 40); P.raumAuf(0); P.koepfe(() => null); P.halte(); if (an && neu) P.ort(b < 8 || b >= 32 ? n % 2 : n, WEISS, 3); P.male(['boden'], P.eine, .10); P.nebel(.85); P.blende(1.3) } },
  { name: 'Weiße Salve', voll: true, strobo: true, lang: 16, // Nur Weiß und nur Schwarz: zwei Schläge Sechzehntel, zwei Schläge nichts, dazu schmale Kegel senkrecht von oben
    vorher(k, P) { if (k.still >= 0) P.raumAuf(0) },
    drop(k, P) { const b = k.b, an = rest(b, 4) < 2, neu = P.schlag(4); P.halte(); P.raumAuf(0); if (an && neu) { P.male(['decke', 'hinten'], WEISS, 1.7); P.male(['vorn'], WEISS, .6) } P.koepfe(() => an && neu ? { staerke: 4, farbe: WEISS, kegel: 2.4, dreh: 0, neig: P.senkrecht } : null); P.nebel(.7); P.blende(1.3) } },
  { name: 'Wand aus Licht', lang: 14, // Eine einzige Wand aus warmem Licht hinter den Leuten, und dann glüht sie nur noch aus. Kein Strobo, keine Bewegung
    vorher(k, P) { if (k.still >= 0) P.raumAuf(.1) },
    drop(k, P) { const b = k.b, g = fall(b, 14), f = P.warm === WARM ? [1, .74 - .30 * weich(b / 10), .46 - .36 * weich(b / 10)] : P.warm; P.raumAuf(.05 + .95 * weich((b - 10) / 4)); P.male(['hinten'], f, 3.4 * g); P.male(['decke'], f, .5 * g); P.koepfe(() => b < 10 ? null : undefined); P.nebel(.8); P.blende(1.3) } },
  { name: 'Einer, zwei, alle', lang: 16, // Ein Strahl, dann zwei, vier, acht, alle. Mit jedem Schlag doppelt so viele
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f, m = k => k.held; P.raumAuf(1 - .95 * weich(f / .6)); P.koepfe(K => m(K) ? { staerke: 1.4 * (.5 + .5 * f), farbe: WEISS, kegel: 6 - 4.5 * f, dreh: 0, neig: K.zuUns ? -.22 : -.45 } : { mal: 1 - weich(f / .4) }); P.nebel(.7) },
    drop(k, P) { const b = k.b, n = 2 ** Math.min(4, 1 + Math.floor(b)); P.raumAuf(b < 4 ? .05 : .12 + .55 * weich((b - 8) / 4)); /* ab dem dritten Takt kommt der Raum zurück, sonst standen die Leute in Takt vier im Dunkeln */ P.koepfe(K => { const d = Math.abs(K.rang + .5 - K.n / 2); if (d * 2 > n) return null; return { staerke: (b < 4 ? 3.2 : 4.5) * (.6 + .4 * fall(rest(b, 1), 1)), farbe: WEISS, kegel: 2.4, dreh: K.x * .8, neig: K.zuUns ? -.17 : -.30 } }); if (b >= 4) P.male(['hinten'], WEISS, .6 * fall(b - 4, 6)); P.nebel(.6); P.blende(1.35) } },
  { name: 'Schwarz auf die Eins', ohneHalt: true, lang: 32, // Umgekehrt: Der Aufbau wird immer heller, auf der Eins ist alles aus. Zwei Takte nichts, zwei Takte nur der Boden auf der Kick, dann ein einziger Strahl, im neunten Takt der Raum
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f, a = weich((f - .25) / .75); P.male(['decke', 'hinten'], EIS, 1.1 * a * a); P.nebel(.42 + .1 * a); P.blende(1 + .35 * a) },
    drop(k, P) { const b = k.b; P.raumAuf(0); P.koepfe(K => b >= 16 && K.held ? { staerke: 2.6 * weich((b - 16) / .5), farbe: WEISS, kegel: 3, dreh: .30 * Math.sin((b - 16) * Math.PI / 16), neig: K.zuUns ? -.17 : -.5 } : null); if (b >= 8) P.male(['boden', 'hinten'], EIS, l => (l.art === 'boden' ? .8 : .14) * fall(rest(b, 1), .8)); P.nebel(.7); P.blende(1.1) } },
  { name: 'Kreuzfeuer', lang: 16, // Links, rechts, links, rechts, auf jede Kick eine Seite. In der zweiten Hälfte doppelt so schnell
    vorher(k, P) { if (k.still >= 0) P.raumAuf(.2) },
    drop(k, P) { const b = k.b, t = P.voll ? b < 8 ? 1 : .5 : 2, li = rest(Math.floor(b / t), 2) === 0, a = fall(rest(b, t), t * 1.4), an = 1 - weich((b - 13) / 3); P.raumAuf(1 - .93 * an); const meins = x => x === 0 ? .25 : (x < 0) === li ? 1 : 0; P.male(['wand', 'decke'], l => l.x < 0 ? EIS : BERNSTEIN, l => (l.art === 'wand' ? .5 : .14) * meins(l.x) * a * an); P.koepfe(K => (K.links === li) ? { staerke: 4 * a * an, farbe: K.links ? EIS : BERNSTEIN, dreh: (K.links ? .25 : -.25) + K.x * .5, neig: K.zuUns ? -.17 : -.3, kegel: 2.6 } : null); P.nebel(.6); P.blende(1.3) } },
  { name: 'Das Tor', lang: 16, // Zwei weiße Strahlen stehen Seite an Seite und trennen sich in acht Schlägen bis zu den Wänden, dahinter geht die Halle auf
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f; P.raumAuf(1 - .96 * weich(f / .7)); P.koepfe(() => ({ mal: 1 - weich(f / .7) })) },
    drop(k, P) { const b = k.b, auf = weich(b / 8); P.raumAuf(.05 + .95 * weich((b - 7) / 1)); P.koepfe(K => { const innen = Math.abs(K.x) < .35; if (b < 8 && !innen) return null; return { staerke: 4.5, farbe: WEISS, kegel: 3.6, dreh: (K.links ? -1 : 1) * (b < 8 ? .04 + 1.05 * auf : .2 + .8 * Math.abs(K.x)), neig: K.zuUns ? -.12 : -.25 } }); P.male(['hinten'], WEISS, .25 * auf + (b >= 8 ? 1.6 * fall(b - 8, 6) : 0)); P.nebel(.75); P.blende(1.35) } },
  { name: 'Farbsturz', ohneHalt: true, lang: 16, // Jeder Takt eine andere Farbe für den ganzen Raum, hart geschnitten auf die Eins
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f; P.faerbe(WEISS, weich(f)); P.raumAuf(1 - .5 * f) },
    drop(k, P) { const b = k.b, t = Math.min(3, Math.floor(b / 4)), F = [VIOLETT, TUERKIS, BERNSTEIN, BLAU][t], an = 1 - weich((b - 14) / 2); P.faerbe(F, an, 1 + .35 * fall(rest(b, 1), 1)); P.koepfe(() => ({ farbe: F })); P.blende(1.4) } },
  { name: 'Eine Farbe', lang: 34, // Der ganze Raum in genau einer Farbe, acht Takte lang, nichts bewegt sich. Im neunten Takt ein einziger weißer Strahl
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f, m = K => K.held; P.raumAuf(1 - .93 * weich(f / .7)); P.faerbe(P.eine, weich(f / .5)); P.koepfe(K => m(K) ? { farbe: P.eine } : { mal: 1 - weich(f / .6) }) },
    drop(k, P) { const b = k.b; P.raumAuf(.25); P.male(['decke', 'hinten', 'wand'], P.eine, l => l.art === 'wand' ? .7 : 1.1); P.koepfe(K => b >= 32 ? K.held ? { staerke: 4, farbe: WEISS, kegel: 3, dreh: 0, neig: K.zuUns ? -.17 : -.45 } : null : { staerke: K.rang % 2 ? 1.3 : 0, farbe: P.eine, kegel: 4, dreh: -K.x * .5, neig: K.zuUns ? -.17 : -.4 }); P.nebel(.65); P.blende(1.35) } },
  { name: 'Geht langsam auf', lang: 36, // Auf der Eins nur ein Fleck in der Mitte. Alle zwei Takte kommt etwas dazu: hinten, Decke, Seiten, und im neunten Takt alles
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f; P.raumAuf(1 - .95 * weich(f / .8)) },
    drop(k, P) { const b = k.b, an = x => weich((b - x) / .25), kick = .75 + .25 * fall(rest(b, 1), 1), alles = an(32); P.raumAuf(alles); P.male(['boden'], WARM, .5 * kick * (1 - alles)); P.male(['hinten'], P.blau, .9 * an(8) * kick * (1 - alles)); P.male(['decke'], P.blau, .38 * an(16) * kick * (1 - alles)); P.male(['wand'], P.blau, .9 * an(24) * kick * (1 - alles)); P.male(['hinten', 'decke'], WEISS, 2 * alles * fall(b - 32, 5))
      P.koepfe(K => { const d = Math.abs(K.rang + .5 - K.n / 2); return b >= 32 ? { mal: 1.4 } : d < 1 + Math.floor(b / 8) * 1.7 ? { staerke: 1.9, farbe: b < 8 ? WARM : P.blau, kegel: 3.4, dreh: -K.x * .5, neig: K.zuUns ? -.17 : -.5 } : null }); P.nebel(.7); P.blende(1.25) } },
  { name: 'Schachbrett', ohneHalt: true, lang: 24, // Jede Lampe ist entweder Rosa oder Blau, keine Mischung. Erst zwei Blöcke, dann vier, dann jede für sich. Nach dem Drop kippt das Muster vier Takte lang mit der Kick, dann friert es ein
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f, n = f < .5 ? 1 : f < .75 ? 2 : 4, t = Math.floor(k.b / (P.voll ? f < .88 ? 4 : 2 : 8)); P.faerbe(l => (Math.floor((l.x * .5 + .5) * n + l.tiefe * n) + (n > 3 ? l.i : 0) + t) % 2 ? BLAUSTARK : ROSA, weich(f / .25), .9) },
    drop(k, P) { const b = k.b, t = Math.floor(Math.min(b, 16) / (P.voll ? 1 : 4)); P.raumAuf(.3); P.faerbe(l => (l.i + t) % 2 ? BLAUSTARK : ROSA); P.male(['decke', 'wand', 'hinten'], l => (l.i + t) % 2 ? BLAUSTARK : ROSA, .75); P.koepfe(K => ({ farbe: (K.rang + t) % 2 ? BLAUSTARK : ROSA, staerke: 1.5 })); P.blende(1.2) } },
  { name: 'Vollbremsung', ohneHalt: true, lang: 36, // Die Strahlen kreisen, immer schneller. Auf der Eins stehen alle still, senkrecht, in einer Linie, acht Takte lang. Nur die Menge tanzt
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f, a = weich(f / .3); P.dreh = (P.dreh ?? 0) + (.03 + .30 * f * f) * Math.min(1, P.ds); P.raumAuf(1 - .75 * a); P.koepfe(K => ({ staerke: 1.3 * a, farbe: WEISS, kegel: 3, dreh: .75 * Math.sin(P.dreh * 6.283 + K.rang * .52), neig: (K.zuUns ? -.17 : -.35) + .10 * Math.cos(P.dreh * 6.283 + K.rang * .52) })); P.nebel(.7) },
    drop(k, P) { const b = k.b; P.dreh = 0; P.raumAuf(.10 + .9 * weich((b - 32) / 4)); P.male(['hinten'], P.blau, .35); P.koepfe(() => ({ staerke: 3 * (1 - .5 * weich((b - 32) / 4)), farbe: WEISS, kegel: 2.4, dreh: 0, neig: P.senkrecht })); P.nebel(.75); P.blende(1.3) } },
  { name: 'Seitenwechsel', voll: true, ohneHalt: true, lang: 36, // Links Rot, rechts Blau, der ganze Aufbau ohne Änderung. Auf der Eins getauscht, mehr nicht. Danach immer seltener
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f, a = weich(f / .25); P.raumAuf(1 - .95 * a); P.male(['wand', 'decke'], l => l.x < 0 ? ROT : BLAUSTARK, l => l.x ? .6 * a : 0); P.koepfe(K => ({ farbe: K.links ? ROT : BLAUSTARK, staerke: 1.1 * a, kegel: 4, dreh: K.links ? .3 : -.3, neig: K.zuUns ? -.17 : -.4 })); P.blende(1.05) },
    drop(k, P) { const b = k.b, n = [0, 8, 16, 32].filter(x => b >= x).length, li = n % 2 === 0, q = x => (x < 0) === li ? ROT : BLAUSTARK; P.raumAuf(.05); P.male(['wand', 'decke'], l => q(l.x), l => l.x ? .85 : 0); P.koepfe(K => ({ farbe: q(K.x), staerke: 1.7, kegel: 4, dreh: K.links ? -.3 : .3, neig: K.zuUns ? -.17 : -.4 })); P.nebel(.65); P.blende(1.25) } },
  { name: 'Nur die Sterne', ohneHalt: true, lang: 36, // Vorher fast taghell. Auf der Eins ist alles aus bis auf die kleinsten Lichter
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f, a = weich((f - .1) / .8); P.male(['decke', 'hinten'], WARM, 1.1 * a * a); P.blende(1 + .3 * a) },
    drop(k, P) { const b = k.b; P.raumAuf(.04, [...STERNE]); P.koepfe(() => null); if (b >= 32) P.male(['hinten'], P.blau, .10 + .6 * weich((b - 32) / 4)); P.sterne(1); P.blende(1.2) } },
  { name: 'Die Sonne', lang: 28, // Kein Schlag: Hinten beginnt ein warmes Licht zu glimmen und steigt vier Takte lang
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f; P.raumAuf(1 - .96 * weich(f / .9)); P.koepfe(() => ({ mal: 1 - weich(f / .7) })) },
    drop(k, P) { const b = k.b, a = weich(b / 15), z = weich((b - 22) / 6), f = [1, .40 + .34 * a, .08 + .36 * a]; P.raumAuf(.03 + .97 * z); P.male(['hinten'], f, (.10 + 2.4 * a) * (1 - z)); P.male(['decke'], f, .30 * a * (1 - z)); P.koepfe(() => b < 20 ? null : undefined); P.nebel(.75); P.blende(1.1 + .3 * a) } },
  { name: 'Die schwarze Wand', ohneHalt: true, lang: 34, // Oben geht aus, von hinten kommt volles Weiß in den Dunst. Von der Menge bleibt eine schwarze Kante mit erhobenen Händen. Im fünften Takt wird das Weiß zur Farbe
    vorher() {},
    drop(k, P) { const b = k.b, f = b < 16 ? WEISS : P.eine; P.raumAuf(0); P.male(['hinten'], f, 2.2 + .8 * fall(b, 4)); P.koepfe(K => K.zuUns && K.rang % 2 ? { staerke: .9, farbe: f, kegel: 6, dreh: -K.x * .3, neig: -.15 } : null); P.nebel(.85); P.blende(1.15) } },
  { name: 'Ruck', lang: 24, // Kein Blitz: Die Köpfe springen auf jeden zweiten Schlag in eine neue Stellung, danach nur noch je Takt
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f; P.raumAuf(1 - .97 * weich(f / .7)); P.koepfe(() => ({ mal: 1 - weich(f / .6) })) },
    drop(k, P) { const b = k.b, je = b < 16 ? 2 : 4, n = Math.floor(b / je), da = weich(rest(b, je) / .4), st = (i, K) => { const q = i % 4; return q === 0 ? -K.x * .8 : q === 1 ? K.x * .5 : q === 2 ? .45 : -.45 }; P.raumAuf(.08); P.male(['hinten'], P.blau, .5); P.koepfe(K => ({ staerke: 3.4, farbe: WEISS, kegel: 2.8, dreh: st(n - 1 + 4, K) * (1 - da) + st(n, K) * da, neig: K.zuUns ? -.17 : -.42 })); P.nebel(.7); P.blende(1.3) } },
  { name: 'Ein Herzschlag zu lang', lang: 16, // Die Musik ist da, das Licht nicht. Einen ganzen Takt bleibt es schwarz, dann kommt alles
    vorher(k, P) { if (k.still >= 0) P.raumAuf(.1) },
    drop(k, P) { const b = k.b; if (b < 4) { P.raumAuf(0); P.koepfe(() => null); P.blende(.6); return } P.male(['hinten', 'decke'], WEISS, 1.8 * fall(b - 4, 8)); P.koepfe(() => ({ mal: 1.6, farbe: b < 8 ? WEISS : undefined })); P.nebel(.7); P.blende(1.45) } },
  { name: 'Der Raum wird tief', lang: 28, // Zuerst nur die vorderste Reihe. Mit jedem Takt eine Reihe weiter hinten, erst dann sieht man, wie groß die Halle ist
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f; P.raumAuf(1 - .95 * weich(f / .7)); P.koepfe(() => ({ mal: 1 - weich(f / .7) })) },
    drop(k, P) { const b = k.b, an = 1 - weich((b - 24) / 4), reihe = q => weich((b - q * 12) / .2) * (.6 + .5 * fall(b - q * 12, 4)); P.raumAuf(1 - .96 * an); P.male(['decke', 'wand'], EIS, l => .75 * reihe(l.tiefe) * an); P.male(['hinten'], EIS, 1.3 * weich((b - 14) / .2) * an); P.koepfe(K => b < 14 ? null : { mal: 1.2 }); P.nebel(.65); P.blende(1.3) } },
  { name: 'Boom und weg', ohneHalt: true, lang: 34, // Es wird vorher nicht dunkel. Auf der Eins ein einziger weißer Schlag, dann ist alles weg, zwei Takte lang. Nach zwei Sekunden trifft eine einzelne Lampe die Leute vorn (`vorn`, nur K-Street hat sie), sonst sah man acht Schläge lang niemanden. Danach kommt der Raum Lage für Lage zurück
    vorher() {},
    drop(k, P) { const b = k.b; if (b < 8) { P.raumAuf(0); P.koepfe(() => null); P.male(['hinten', 'decke', 'vorn'], WEISS, 3 * fall(b, 1.6)); P.male(['vorn'], P.eine, .7 * weich((b - 2) / 2)); P.blende(1.3); return } const o = b - 8, an = x => weich((o - x) / .3); P.raumAuf(an(24)); const zu = 1 - an(24); P.male(['boden'], P.eine, .7 * zu); P.male(['wand'], P.eine, .7 * an(8) * zu); P.male(['decke'], P.eine, .8 * an(16) * zu); P.male(['hinten'], P.eine, .5 * zu); P.male(['vorn'], P.eine, .7 * (1 + .5 * weich(o / 2)) * zu); P.koepfe(() => o < 24 ? null : { mal: 1.4 }); P.nebel(.65); P.blende(1.3) } },
  { name: 'Das Putzlicht', lang: 20, // In der Stille geht das kalte Arbeitslicht an, und alle sehen sich an. Auf der Eins ist es aus, und es bleibt sehr dunkel
    einmal: .6, vorher(k, P) { if (k.still >= 0) { P.raumAuf(.2); P.arbeit(1.1 * weich(k.still / .15)); P.nebel(.2); P.blende(1.15) } },
    drop(k, P) { const b = k.b; P.raumAuf(0); if (b < 4 && P.schlag(2)) P.male(['hinten'], WEISS, 1.2); P.koepfe(() => null); if (b >= 4) { P.male(['boden', 'wand'], P.streng ? P.warm : ROT, .22 + .10 * fall(rest(b, 1), 1)); P.male(['hinten'], P.streng ? P.warm : ROT, .12) } P.nebel(.7); P.blende(1.1) } },
  { name: 'Welle', lang: 12, // Von ganz hinten rollt eine Wand aus Licht nach vorn, vier Schläge lang, und bricht über dem Pult
    vorher(k, P) { const f = k.still >= 0 ? 1 : k.f; P.raumAuf(1 - .9 * weich(f / .8)); P.male(['hinten'], EIS, .5 * f * f) },
    drop(k, P) { const b = k.b, w = l => fall(b - (1 - Math.min(1, l.tiefe)) * 3.5, 5); P.raumAuf(.05 + .95 * weich((b - 4) / 3)); P.male(['hinten'], WEISS, 1.8 * fall(b, 4)); P.male(['decke', 'wand'], WEISS, l => 1.5 * w(l)); if (b >= 4) P.male(['vorn'], WEISS, 2 * fall(b - 4, 4)); P.koepfe(K => ({ mal: weich((b - (K.zuUns ? 0 : 3)) / .5), farbe: b < 6 ? WEISS : undefined })); P.nebel(.7); P.blende(1.4) } },
  { name: 'Sog', voll: true, strobo: true, lang: 16, // Der Drop kommt klein und zieht acht Schläge lang an, bis das Strobo alles zerreißt
    vorher(k, P) { if (k.still >= 0) P.raumAuf(.15) },
    drop(k, P) { const b = k.b, a = weich(b / 8), blitz = b >= 6 && b < 10 && P.schlag(b < 8 ? 2 : 4); P.raumAuf(.15 + .85 * a); P.halte(); P.male(['hinten'], P.blau, .8 * a * (.6 + .4 * fall(rest(b, 1), 1))); if (b >= 6 && b < 10) P.raumAuf(blitz ? 1 : .05); if (blitz) P.male(['hinten', 'decke'], WEISS, 1.8); P.koepfe(() => b >= 6 && b < 10 ? { staerke: blitz ? 4 : 0, farbe: WEISS } : { mal: .3 + .9 * a }); P.nebel(.6 + .3 * a); P.blende(1.1 + .3 * a) } }
]
/** Welcher Raum welche Formen hat. Jeder hat seine eigene Mischung. */
export const RAUMFORMEN = {
  rombus: ['Halos', 'Rot gegen Blau', 'Das Tor', 'Eingefroren', 'Schwarz auf die Eins', 'Falscher Drop', 'Einer, zwei, alle', 'Kreuzfeuer', 'Geht langsam auf', 'Vollbremsung', 'Seitenwechsel', 'Die schwarze Wand', 'Ruck', 'Der Raum wird tief', 'Das Putzlicht'],
  kstreet: ['Pixelbild', 'Ohne Dunkel', 'Schachbrett', 'Farbsturz', 'Welle', 'Falscher Drop', 'Eine Farbe', 'Nur die Sterne', 'Die Sonne', 'Boom und weg', 'Ein Herzschlag zu lang'],
  berghall: ['Weiße Salve', 'Halos', 'Eingefroren', 'Schwarz auf die Eins', 'Wand aus Licht', 'Sog', 'Einer, zwei, alle', 'Das Tor', 'Vollbremsung', 'Die schwarze Wand', 'Ruck', 'Der Raum wird tief', 'Ein Herzschlag zu lang'],
  kisskat: ['Rot gegen Blau', 'Eine Farbe', 'Pixelbild', 'Schachbrett', 'Farbsturz', 'Sog', 'Ohne Dunkel', 'Geht langsam auf', 'Seitenwechsel', 'Boom und weg', 'Eingefroren', 'Links, rechts'],
  trezor: ['Der Nebel blitzt', 'Links, rechts', 'Schwarz auf die Eins', 'Eingefroren', 'Eine Farbe', 'Geht langsam auf', 'Die schwarze Wand', 'Ein Herzschlag zu lang'],
  // Waterbridge hat keine Formen: Dort trägt die Decke aus Lichtpunkten das Bild, und die malt sein eigenes Lichtbuch (waterbridge.js)
  housegarden: ['Welle', 'Ohne Dunkel', 'Eine Farbe', 'Nur die Sterne', 'Die Sonne'], barn: ['Ohne Dunkel', 'Die Sonne', 'Nur die Sterne']
}
/** Je Raum: Diese Formen kommen noch nicht, weil sie im Bild noch niemand gesehen hat oder weil sie dort nicht gut aussahen. Name heraus, und sie spielt mit. Zum Ansehen geht ?drop=Name trotzdem. */
export const WARTET = {
  rombus: ['Vollbremsung', 'Die schwarze Wand'], // zu grau: Die Leute sind von vorn hell, die senkrechten Strahlen sieht man nicht
  kstreet: ['Pixelbild'], // im Bild gut, aber der weiße Vollblitz ist zu hart, und was es an Bildzeit kostet, ist nicht gemessen
  berghall: ['Halos', 'Wand aus Licht', 'Weiße Salve', 'Eingefroren', 'Sog', 'Vollbremsung', 'Die schwarze Wand', 'Ruck', 'Ein Herzschlag zu lang'],
  kisskat: ['Pixelbild', 'Eine Farbe', 'Farbsturz', 'Sog', 'Links, rechts', 'Geht langsam auf'], // die ersten fünf im neuen Raum zu hell und ohne Schwarz, die letzte dort noch nicht gesehen
  trezor: RAUMFORMEN.trezor, // neuer Raum, dort noch nicht gesehen
  housegarden: ['Eine Farbe'], // alles orange, kein Schwarz
  barn: ['Ohne Dunkel', 'Nur die Sterne'] // Die Sonne wird dort nicht blau und geht nicht aus
}
/** Der zweite, größere Drop einer Platte zeigt in diesen Räumen immer eine dieser Formen, im Bild gesehen und angenommen. Sie gehen alle auch ohne Stille davor. Bleibt nur eine, kommt sie auch zweimal hintereinander. */
export const ZWEITER_FORMEN = { kstreet: ['Ohne Dunkel', 'Farbsturz'], rombus: ['Rot gegen Blau', 'Seitenwechsel', 'Ruck'], globe: ['Eine Farbe', 'Ohne Dunkel'] }
const NACH = Object.fromEntries(FORMEN.map(f => [f.name, f])), EIGEN = 1 / 3, ZURUECK = 4, DECKEL = 1.15 // am Prüfbild der Halle eingestellt

// Innerhalb der freigegebenen Formen des Raums. Der Schalter, das Lichtbuch,
// Tageslicht, die zweite Eins und die Sperre nach einer Salve gehen immer vor.
// Je Form: gesuchte Härte, Ruhe, Weite, Dichte. Leere Plätze lässt man leer.
export const NEIGUNG = {
  'Halos': [.45, .29, .84, .70],
  'Rot gegen Blau': [.84, .16, .37, .82],
  'Pixelbild': null, // auf der Tafel liegt Text, davor gehört kein Raster
  'Ohne Dunkel': [.18, .58, .92, .42],
  'Falscher Drop': null, // eine zweite Eins gegen die des Pults
  'Eingefroren': [.91, .21, .22, .69],
  'Der Nebel blitzt': [.97, .18, .16, .75],
  'Links, rechts': [.87, .28, .23, .6],
  'Weiße Salve': [.95, .15, .12, .8],
  'Wand aus Licht': [.32, .76, .9, .27],
  'Einer, zwei, alle': [.52, .23, .85, .79],
  'Schwarz auf die Eins': [.76, .54, .23, .42],
  'Kreuzfeuer': [.89, .22, .29, .81],
  'Das Tor': [.36, .51, .79, .53],
  'Farbsturz': null, // die Farbe wechselt auch ohne musikalischen Grund
  'Eine Farbe': [.42, .93, .38, .25],
  'Geht langsam auf': [.19, .8, .83, .31],
  'Schachbrett': [.71, .31, .46, .71],
  'Vollbremsung': [.81, .34, .18, .66],
  'Seitenwechsel': [.74, .39, .41, .5],
  'Nur die Sterne': [.18, .83, .58, .2],
  'Die Sonne': [.13, .72, .94, .36],
  'Die schwarze Wand': [.72, .64, .3, .24],
  'Ruck': [.97, .25, .08, .74],
  'Ein Herzschlag zu lang': null, // die Stille gehört dem letzten Buchstaben
  'Der Raum wird tief': [.4, .77, .52, .42],
  'Boom und weg': [.87, .39, .2, .53],
  'Das Putzlicht': null, // das Weiß nimmt die Lesefläche mit
  'Welle': [.42, .34, .88, .6],
  'Sog': [.68, .18, .82, .88]
}
function passt(raum, f, C) {
  const a = NEIGUNG[f.name]
  if (!a || (f.strobo && (C.haerte < .58 || C.ruhe > .68))) return -Infinity
  if (C.haerte < .4 && a[0] > .65 || C.haerte > .72 && a[0] < .33 && C.weite < .65) return -Infinity
  if (raum === 'globe' && f.name === 'Eine Farbe') return 1 - .7 * (1 - Math.max(C.ruhe, C.haerte)) - .25 * C.weite
  return 1 - .48 * Math.abs(a[0] - C.haerte) - .21 * Math.abs(a[1] - C.ruhe) - .21 * Math.abs(a[2] - C.weite) - .10 * Math.abs(a[3] - C.dichte)
}
// Eine Form wird nur einmal je Aufbau gewählt. Bei ähnlich guten Treffern
// zählt die länger nicht gesehene. Keine Liste, die im Leerlauf weiterläuft.
function nachPlatte(d, z, geht) {
  const C = z.charakter, zuletzt = d.war.length - 1
  const pause = NACH[d.war[zuletzt]]?.strobo || NACH[d.war[zuletzt - 1]]?.strobo
  let wert = -Infinity, beste = null
  for (const f of geht) {
    if (f.name === d.war[zuletzt] || (pause && f.strobo)) continue
    const vor = d.war.lastIndexOf(f.name)
    const alt = vor < 0 ? 0 : .18 * Math.max(0, 1 - (zuletzt - vor) / Math.max(1, d.merke))
    const jetzt = passt(d.name, f, C) - alt
    if (jetzt > wert) { wert = jetzt; beste = f }
  }
  return beste
}

// Der Ton meldet die Familie erst zur Eins. Keine Uhr im Licht, keine
// Neuwahl in der Stille. Nur vorhandenes Licht wird zurückgehalten.
// Boden bringt den getrennten Bass auf +4. Nah hält die Mitte bis +4 eng.
// In beiden Fällen öffnet die Höhe erst mit dem Rest der Musik.
function rueckkehr(z, s, P) {
  if (!z.charakter || !z.rueckkehr || z.rueckkehrBei !== z.letzterDrop || P.aus.blendeHalten || P.aus.blitz != null) return
  const b = s - z.letzterDrop, art = z.rueckkehr
  if (b < 0 || b >= 16 || (z.moment !== 'drop' && z.moment !== 'rollen') || z.gipfel) return
  if (art !== 'boden' && art !== 'offen' && art !== 'nah') return
  const oben = 1 - weich((b - (art === 'boden' ? 8 : 12)) / 4)
  const mitte = art === 'nah' ? 1 - weich((b - 1) / 3) : 0
  const unten = art === 'boden' ? 1 - weich((b - 4) / 1.5) : 0
  for (let i = 0; i < P.L.length; i++) {
    const l = P.L[i], a = l.art
    const teil = a === 'decke' ? .34 * oben : a === 'boden' ? .55 * unten : a === 'wand' ? .38 * mitte : a === 'hinten' ? .18 * mitte : 0
    if (teil === 0 || P.tonLampe(l.i) > .05) continue
    for (let k = 3 * i; k < 3 * i + 3; k++) P.w[k] *= 1 - teil
  }
  for (let i = 0; i < P.K.length; i++) {
    const a = P.aus.strahler[i]
    if (a && P.tonKopf(i) <= .05) a.staerke *= 1 - .22 * oben - .16 * mitte * Math.abs(P.K[i].x)
  }
}
// Der House Garden hat keine rückwärtige Scheinwerferbank. Die Sonne
// wandert von der linken Kette über den Leuchter zu den Fransen rechts.
// Nur vorhandene Glühbirnen freigeben, nie ein Fenster oder eine Note dimmen.
function gartensonne(P, anteil, b) {
  for (const { i, g } of P.L) {
    const ab = g.rolle === 'kette' ? (g.nr === 0 ? 0 : 4)
      : g.rolle === 'kronleuchter' ? 3 : g.rolle === 'fransen' ? 7 : -1
    if (ab < 0) continue
    const q = Math.max(P.tonLampe(i), 1 - .38 * anteil * (1 - weich((b - ab) / 8)))
    for (let c = 0; c < 3; c++) P.w[i * 3 + c] *= q
  }
}

// Nur kontinuierliche Wege dehnen. Blitze, einzelne Einsätze und das Ende
// einer Form bleiben auf ihrem Schlag. Die Kurve trifft beide Endpunkte.
function verlauf(form, b, C) {
  if (!C || b <= 0 || b >= form.lang || form.strobo) return b
  if (form.name !== 'Das Tor' && form.name !== 'Welle' && form.name !== 'Die Sonne' && form.name !== 'Wand aus Licht') return b
  const q = b / form.lang
  return b + (C.haerte - .5) * 1.25 * b * (1 - q)
}

// Zwei nicht als Strobo markierte Formen würden die
// Auswahl umgehen. Das Putzlicht blitzt achtmal im Takt,
// Schwarz auf die Eins hält den Saal acht Schläge zu.
const erlaubt = (f, z) => z.kleinesStrobo !== false ||
  !f.strobo && f.name !== 'Das Putzlicht' && f.name !== 'Schwarz auf die Eins'

/** So lange klingt ein Wort nach, in Schlägen. */
const WORT = { strobo: 4, halo: 20 }
export class Drops {
  /** @param merke so viele letzte Formen kommen nicht noch einmal, über alle Räume */
  constructor({ merke = 5, war = [], wuerfel = Math.random, wartet = WARTET } = {}) { Object.assign(this, { merke, war: [...war], wuerfel, wartet }); this.P = new Pinsel(); this.gezeigt = new Set(); this.konto = {}; this.eigen = 0; this.frei = false; this.e = null; this.moment = null; this.wunsch = Drops.wunschAus(suchstand213) }
  /** Zum Ansehen: ?drop=Halos spielt immer diese Form, ?drop=alle alle Formen des Raums der Reihe nach. */
  static wunschAus(suche) { const w = suche ? new URLSearchParams(suche).get('drop') : null; return w || null }
  /** eigen: das Feld drops aus dem Lichtbuch. */
  raum(raum, gruppen, eigen) { this.name = raum.name; this.fassung = eigen?.fassung; this.P.raum(raum.name, gruppen, raum.strahler ?? [], eigen ?? {}); this.formen = (eigen?.formen ?? RAUMFORMEN[raum.name] ?? []).filter(n => !this.wartet[raum.name]?.includes(n)); this.eigen = eigen?.eigen ?? EIGEN; this.konto[raum.name] ??= eigen?.zuerst ? 1 - this.eigen : 0; this.e = null; this.frei = false; this.geplant = false }
  /** Sucht die Form für den nächsten Drop. Der zweite, größere einer Platte (z.nochEiner, z.nummer 2) nimmt keine, die vom Dunkel lebt: nie die letzte, möglichst keine der letzten fünf, von den übrigen die am längsten nicht gesehene. */
  waehle(z) {
    if (z.dropweg && !this.wunsch) return null
    if (this.wunsch === 'alle') { const l = this.formen.filter(n => !NACH[n].voll || z.sanft === false); return l.length ? NACH[l[(this.reihum = (this.reihum ?? -1) + 1) % l.length]] : null }
    if (this.wunsch) { const f = NACH[this.wunsch]; return f && (!f.voll || z.sanft === false) ? f : null } // Prüfstand: genau diese Form, ein unbekannter Name heißt keine
    if (z.gipfel) return null // der Gipfel hat sein eigenes großes Bild
    if ((z.lampen ?? 1) < .4) return null // draußen bei Tag: Da arbeitet der Himmel, und eine Form sähe man kaum
    if (this.#zweiter(z)) return this.#fuerZweiten(z)
    const treibt = z.art === 'treibend', n = z.nacht ?? 0, geht = this.formen.map(n => NACH[n]).filter(f => erlaubt(f, z) && (!f.voll || z.sanft === false) && (!treibt || f.ohneHalt) && (!(z.nochEiner || z.nummer === 2) || !DUNKEL.has(f.name)) && (!f.einmal || n >= f.einmal && !this.gezeigt.has(this.name + f.name))); if (!geht.length) return null
    if (z.charakter && this.name !== 'kisskat' && this.name !== 'housegarden' && this.name !== 'elise-yard') return nachPlatte(this, z, geht)
    const jetzt = geht.find(f => f.einmal && f.name !== this.war.at(-1)); if (jetzt) return jetzt
    const letzte = this.war.slice(-this.merke), ohne = this.war.slice(-2).some(n => NACH[n]?.strobo) ? geht.filter(f => !f.strobo) : geht, frisch = ohne.filter(f => !letzte.includes(f.name)), alt = f => this.war.lastIndexOf(f.name)
    if (frisch.length) { const nie = frisch.filter(f => alt(f) < 0), a = nie.length ? nie : frisch; return a[Math.min(a.length - 1, Math.floor(this.wuerfel() * a.length))] }
    const r = (ohne.length > 1 ? ohne : geht).filter(f => f.name !== this.war.at(-1)).sort((a, b) => alt(a) - alt(b)); return r[0] ?? null
  }
  #zweiter(z) { return (z.nochEiner || z.nummer === 2) && !!ZWEITER_FORMEN[this.name] }
  /** Die am längsten nicht gesehene, nach einer Salve zuerst eine ohne Strobo. Gibt es nur eine, dann die. */
  #fuerZweiten(z) {
    const geht = ZWEITER_FORMEN[this.name].filter(n => this.formen.includes(n)).map(n => NACH[n]).filter(f => erlaubt(f, z) && (!f.voll || z.sanft === false)), ruhig = this.war.slice(-2).some(n => NACH[n]?.strobo) ? geht.filter(f => !f.strobo) : geht
    const l = ruhig.length ? ruhig : geht, alt = Math.min(...l.map(f => this.war.lastIndexOf(f.name))), a = l.filter(f => this.war.lastIndexOf(f.name) === alt); return a[Math.min(a.length - 1, Math.floor(this.wuerfel() * a.length))] ?? null
  }
  /** Der nächste Drop: eine Form oder, im vereinbarten Anteil, das Lichtbuch allein. Das gilt dann bis zum Ende dieses Drops. */
  #naechste(z) {
    if (z.dropweg && !this.wunsch) { this.frei = true; return null }
    this.frei = false; if (!this.wunsch && !z.gipfel && !this.#zweiter(z)) { const k = this.konto[this.name] = (this.konto[this.name] ?? 0) + this.eigen; if (k > 1 - 1e-6) { this.konto[this.name] = k - 1; this.frei = true; return null } } return this.waehle(z)
  }
  /** Marken aus den Tippzeilen, nur wenn gerade keine Form läuft. strobo: mit dem letzten Buchstaben eine Salve von vier Schlägen. halo: Die Ringe gehen über der Menge an, einer je Schlag. */
  #worte(z, s, P) {
    if (z.moment === 'aufbau' || z.moment === 'halt' || z.moment === 'gehen') return
    const x = z.wirkung?.get('strobo'), y = z.wirkung?.get('halo'), a = x ? s - x.schlag : -1, h = y ? s - y.schlag : -1
    if (a >= 0 && a < WORT.strobo && P.voll && !(z.dropweg && z.moment === 'drop')) { const an = P.schlag(4); P.halte(); P.raumAuf(an ? .6 : .06); if (an) P.male(['hinten', 'decke'], WEISS, 1.4); P.koepfe(() => an ? { staerke: 3, farbe: WEISS } : null) }
    if (h >= 0 && h < WORT.halo) { P.raumAuf(1 - .5 * weich(h) * (1 - weich((h - 16) / 4))); P.halo(ringe(4, i => 3.0 + i * .95, i => (.5 * weich((h - i) / .15) + .9 * fall(h - i, 1.5)) * (1 - weich((h - 16) / 4)), WEISS, { schleier: .8 })) }
  }
  /** Malt über das fertige Licht. nr: Nummer des gezeichneten Bilds, je: gezeichnete Bilder je Sekunde. Gibt den Namen der Form zurück, solange sie läuft. */
  bild(z, s, aus, zaehler) {
    const name = this.#male(z, s, aus, zaehler)
    if (this.name === 'rombus' || this.name === 'berghall' || this.name === 'kstreet') rueckkehr(z, s, this.P)
    return name
  }
  #male(z, s, aus, { nr, je = 30 }) {
    const P = this.P; P.beginne(aus, z, s, { nr, je }); const m = z.moment
    // Nach kurzem Fokusverlust gilt die Sperre auch für die schon gewählte Form.
    if (this.e && !this.wunsch && !erlaubt(this.e, z)) { this.e = null; this.frei = true }
    // Keine zweite Form hinter der Salve und kein Nachleuchten
    // der alten Form, wenn die vier Schläge vorüber sind.
    if (z.schlaglicht && P.voll) {
      this.e = null
      this.moment = m
      this.frei = true
      return null
    }
    if (m !== this.moment) {
      const vor = this.moment
      if (m === 'aufbau') { this.geplant = true; this.e = this.#naechste(z); this.ab = z.seit; this.stille = null } else if (m === 'halt') this.stille = z.seit
      else if (m === 'drop') { if (!this.e && (!this.frei || this.#zweiter(z) && z.nummer === 2) && !z.gipfel) this.e = this.geplant && (vor === 'aufbau' || vor === 'halt') /* Der Aufbau im Gang zählt nicht: Sonst verlöre Rombus seinen reservierten ersten Drop */ ? this.waehle({ ...z, art: 'treibend' }) : this.#naechste({ ...z, art: 'treibend' }); if (z.gipfel || this.name === 'kisskat' && s - (z.wirkung?.get('schwarzlicht')?.schlag ?? -99) < 12) this.e = null; /* Wer „Schwarzlicht“ schreibt, bekommt es: Eine Form löschte sonst genau dieses Licht */ this.eins = z.letzterDrop; if (this.e) { this.war = [...this.war, this.e.name].slice(-40); if (this.e.einmal) this.gezeigt.add(this.name + this.e.name) } } else if (m !== 'rollen') this.e = null
      this.moment = m
    }
    let e = this.e
    // Ein Raum ohne Köpfe kann die Form mit seinen eigenen Lampen spielen.
    // Es gelten dieselbe Wahl, Länge und Freigabe wie für den großen Pinsel.
    if (z.charakter && this.fassung && (!e?.voll || P.voll)) {
      if (e && (m === 'drop' || m === 'rollen') && s - this.eins > e.lang + ZURUECK) e = this.e = null
      if (this.fassung(z, s, this.e, P)) return this.e?.name ?? null
    }
    if (!e) { this.#worte(z, s, P); return null }
    if (e.voll && !P.voll) { if (m === 'aufbau' || m === 'halt') { this.e = this.waehle(z); return null } this.e = null; return null } // auf sanft gestellt: Die Form endet in diesem Bild
    if (this.name === 'housegarden' && e.name === 'Die Sonne') {
      const vor = m === 'aufbau' || m === 'halt'
      const b = vor ? 0 : Math.max(0, s - this.eins)
      if (b > e.lang + ZURUECK) { this.e = null; return null }
      const anteil = m === 'aufbau' ? weich((z.fortschritt ?? 0) / .9) : 1
      gartensonne(P, anteil, verlauf(e, b, z.charakter))
      return e.name
    }
    if (m === 'aufbau' || m === 'halt') { e.vorher?.({ f: z.fortschritt, b: s - this.ab, still: m === 'halt' ? s - this.stille : -1, z, s }, P); P.deckel(DECKEL); return e.name }
    const b = Math.max(0, s - this.eins); if (b > e.lang + ZURUECK) { this.e = null; return null }
    if (b <= e.lang) { e.drop({ b: verlauf(e, b, z.charakter), z, s }, P); P.deckel(DECKEL); return e.name }
    // Zurück an das Lichtbuch: vier Schläge lang mischen
    const w = this.halt ??= new Float32Array(aus.werte.length), q = weich((b - e.lang) / ZURUECK), buch = this.buch ??= new Float32Array(aus.werte.length); if (w.length !== aus.werte.length) { this.halt = this.buch = null; return null }
    buch.set(aus.werte); const bel = aus.belichtung, neb = aus.nebel; P.ruhig = true; e.drop({ b: e.lang - .01, z, s }, P); P.deckel(DECKEL); for (let i = 0; i < buch.length; i++) aus.werte[i] += (buch[i] - aus.werte[i]) * q; aus.belichtung += (bel - aus.belichtung) * q; aus.nebel += (neb - aus.nebel) * q; aus.blendeHalten = false; aus.pixel = null
    if (aus.halo) for (const r of aus.halo) r.hell *= 1 - q; return e.name
  }
}
