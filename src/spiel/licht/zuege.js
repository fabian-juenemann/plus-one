/**
 * Fährt die Abläufe eines Raums über seinem Lichtbuch, wie jemand am Lichtpult: Das Lichtbuch sagt, wie hell und in welcher Farbe ein Moment ist, der Ablauf bewegt dieses Licht durch den Raum.
 * Welcher Ablauf wann dran ist, entscheidet ablauf.js auf der Phrase. Was die Musik spielt, sagt puls.js. Hier kommt beides zusammen, dazu die Griffe des Spielers am Pult:
 * Filter zu macht das Licht enger und dunkler, Höhen raus nimmt die feinen Lichter weg, ein Echo wirft das Licht nach hinten nach, im Hall schwebt es, ein Loop wiederholt genau einen Lichtschlag.
 * Läuft nach dem Lichtbuch und vor antwort.js und dem Blitzschutz.
 *
 * Ein Raum gibt vor: { liste, lampen, ton(L, z), koepfe(K), anteil(z, s), strahlanteil(z, s), steht(K, z, s) }
 *   lampen  [[RegExp, { x: -1 links bis 1 rechts, q: 0 am Pult bis 1 ganz hinten, art, fein, tau }]]. Was hier fehlt (Tafel, Pult, Himmel), bewegt kein Ablauf. tau: so viele Sekunden braucht eine Lampe, die nicht springen darf (Rot)
 *   tafel   Tiefe der Tafel in Metern, dann trifft kein Strahl sie
 *   dazu(z) dämpft, was Abläufe an Lampenlicht dazugeben: Hat das Lichtbuch die Lampen für den Tag oder den Aufbau ausgemacht, bleiben sie aus
 *   kraft(z, s)  so viel stärker leuchten die Strahlen im Dunst. Quer zum Blick streut Dunst wenig, mit Stärke 1 sieht man dort nichts (gesehen 25.12. 13:04). Auf den Menschen bleibt ihr Licht wie es war
 *   Große Momente (gross.js) kommen wenige Male je Nacht: Dann schweigen die Abläufe, und das Bild gehört ganz dem einen Moment.
 *   Ein Ablauf: { name, takte, bild(L, k) => Faktor oder [Faktor, dazu], strahl(K, k) => { an, dazu, dreh, neig, kegel } }, k = { b, p, s, z, m: Musik }
 */
import { Ablaeufe, Griff } from './ablauf.js'
import { Puls } from './puls.js'
import { Gross } from './gross.js'

const TAU = Math.PI * 2, NICHTS = [1, 0], HALT = ['dreh', 'neig', 'kegel', 'staerke']
export const klemm = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
export const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
/** 1 bei ganzen Zahlen, 0 dazwischen, rund. */
export const rund = x => .5 + .5 * Math.cos(TAU * x)
/** Ein Lichtfleck um 0, bei der Breite b ist er zu Ende. */
export const fleck = (d, b) => { const x = 1 - (d / b) ** 2; return x > 0 ? x * x : 0 }
/** 0 nach 1 und zurück, gleichmäßig, eine Runde je 1. */
export const pendel = x => { x = ((x % 1) + 1) % 1; return x < .5 ? 2 * x : 2 - 2 * x }
/** Ein Anschlag, der verklingt. */
export const klang = (alter, lang) => alter < 0 ? 0 : Math.exp(-3 * alter / lang)
/** Offen zwischen a und b, mit weichen Kanten der Breite w. */
export const fenster = (x, a, b, w = .5) => weich((x - a) / w + .5) * (1 - weich((x - b) / w + .5))
export const rest = (x, n) => ((x % n) + n) % n
const naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
/** Die Tafel im Bild (x 360 bis 1560, y 330 bis 530), gesehen vom Auge auf 2,05 m: Steigung oben, unten und halbe Breite. */
const AUGE = 2.05, OBEN = .2025, UNTEN = .0525, BREIT = .45, NEBEN = .08
/**
 * Kein Strahl leuchtet auf die Tafel. Rechnet für einen Kopf, der auf uns zu strahlt, zwischen welchen Neigungen sein Kegel sie träfe, und legt ihn an den näheren Rand: knapp darüber oder darunter auf die Leute.
 * wie: 'genau' rechnet den Kegelrand für steile Strahlen genau, 'breit' führt breite Köpfe immer unter der Tafel durch (beides nimmt anlage.js).
 * Muss er daran vorbei, ist er in der Mitte dunkel. Im Drop (sofort) reißt er ohne Dunkel auf, sonst wäre das ein zweiter Blitz. Schreibt b.neig und gibt zurück, wie viel vom Licht bleibt.
 */
export function tafelfrei(b, ort, tiefe, sofort = false, wie = null) {
  const [x0, y0, z0] = ort, c = Math.cos(b.dreh), t = -Math.tan(b.neig); if (y0 <= tiefe || c < .05 || t > 6) return 1
  const W = (b.kegel + .4) * Math.PI / 180, w = Math.tan(W), seit = Math.tan(b.dreh); let ueber = 9, unter = 0, neben = 0
  if (wie === 'breit') { if (t > 0) b.neig = Math.min(b.neig, -(Math.atan((z0 - AUGE - UNTEN * tiefe) * c / (y0 - tiefe)) + (b.kegel + 1) * Math.PI / 180)); return 1 } // breite Köpfe: ihr oberer Rand geht unter der Tafel durch auf die Leute, ohne Sprung
  for (let i = 0; i < 6; i++) { // von der Tafel bis kurz vor uns
    const y = tiefe * (1 - i * .17), weg = (y0 - y) / c, r = weg * w; if (i < 3) neben = NEBEN * Math.max(0, Math.abs(x0 + seit * (y0 - y)) - r - BREIT * y) // Geht der Kegel seitlich vorbei, wird das verbotene Band mit jedem Meter schmaler. Dicht vor uns huscht er zu schnell vorbei, dort zählt der letzte Wert
    if (wie) { ueber = Math.min(ueber, Math.tan(Math.atan((z0 - AUGE - OBEN * y) / weg) - W) + neben); unter = Math.max(unter, Math.tan(Math.atan((z0 - AUGE - UNTEN * y) / weg) + W) - neben); continue } // genau, auch für steile Strahlen von oben
    ueber = Math.min(ueber, (z0 - r - AUGE - OBEN * y) / weg + neben); unter = Math.max(unter, (z0 + r - AUGE - UNTEN * y) / weg - neben)
  }
  if (t <= ueber || t >= unter) return 1
  const mitte = (ueber + unter) / 2, halb = (unter - ueber) / 2; b.neig = -Math.atan(t < mitte ? ueber : unter); return sofort ? 1 : 1 - (1 - weich(Math.abs(t - mitte) / halb * 1.8 - .5)) * weich(halb / .03)
}
const HUB = .04, PAUSE = .38 // ab dieser Änderung zählt es als Aufhellung (gemessen wird bei .10, dazwischen liegt das Nachleuchten der trägen Lampen), und so viele Sekunden liegen dazwischen
const LOB = /licht(technik|mensch|crew|regie|pult|show|frau|mann|leute)/i

export class Zuege {
  constructor(licht, raum) {
    Object.assign(this, { licht, B: raum }); this.A = new Ablaeufe(raum.liste, { zufall: raum.zufall ?? 7 })
    licht.griff ??= new Griff(licht.bus); licht.puls ??= new Puls({ uhr: licht.uhr })
    if (!licht.lobHoert) { licht.lobHoert = true; licht.bus.hoere('schild', e => { if (LOB.test(e.text ?? '')) licht.zustand.zuege?.A.extra(e.schlag) }) } // Wer die Lichttechnik lobt, bekommt eine Extrarunde
    this.lampen = []; licht.gruppen.forEach((g, i) => { const t = raum.lampen.find(([m]) => m.test(g.name))?.[1]; if (t) this.lampen.push({ i, name: g.name, x: 0, q: .5, art: g.rolle, seite: g.seite, ...t, f: 1, war: 1, nach: 0 }) }); this.lampen.forEach((L, nr) => { L.nr ??= nr; L.n = this.lampen.length }); this.nach = new Map(this.lampen.map(L => [L.i, L]))
    const S = licht.raum.strahler ?? [], weit = Math.max(1, ...S.map(o => Math.abs(o.ort?.[0] ?? 0)))
    this.koepfe = S.map((o, i) => { const x = (o.ort?.[0] ?? 0) / weit, K = { i, n: S.length, ort: o.ort ?? [0, 8, 4], x, o: Math.abs(x), links: x < 0, sg: x < 0 ? 1 : -1, tiefe: o.ort?.[1] ?? 8, vor: o.richtung ?? ((o.ort?.[1] ?? 8) < 9 ? -1 : 1), dreh: 0, neig: 0, nd: 0, nn: 0, frei: 1, farbe: [1, 1, 1], gut: { dreh: 0, neig: -.4, kegel: 4, staerke: 0 } }; return Object.assign(K, raum.koepfe?.(K)) })
    this.koepfe.slice().sort((a, b) => a.x - b.x || a.tiefe - b.tiefe).forEach((K, r) => { K.rang = r }) // von links nach rechts durchgezählt
    this.moment = null; this.seit = 0; this.kraft = null; this.k = 1; this.wach = { t: 0, ab: -9, tief: 0, hoch: 0, oben: false, zu: false, rest: 0 }; if (raum.gross) this.grossAn(); this.still = false // still: nur das Lichtbuch, für Tests und Vergleiche
  }
  /** Schaltet die großen Momente des Raums ein, wenn er welche hat. */
  grossAn(liste = this.B.gross) { this.gross = liste?.length ? new Gross(liste) : null; return this.gross }
  /** Am Ende von bild() des Lichtbuchs rufen: verändert licht.roh und licht.aus an Ort und Stelle. dimm: Anteil, den Wörter wie „dunkel“ gerade übrig lassen. */
  male(z, s, dt, dimm = 1) {
    if (this.still) return
    const { licht, B } = this, G = licht.griff, roh = licht.roh, aus = licht.aus, gs = G.schlag(s), Q = this.A.jetzt(z, gs), m = licht.puls.bild(gs, z.moment); this.m = m; this.Q = Q
    // Die Züge laufen noch innerhalb des Lichtbuchs, vor der späteren Sicherung in Licht.bild.
    const aussen = z.raum === 'weg' ? null : licht.aussen
    const blende = aus.belichtung
    aussen?.merken(licht)
    Q.ka.m = Q.kb.m = m; const X = this.gross?.bild(z, s, m); this.grossAnteil = X?.an ?? 0; const teil = (z.moment === 'halt' ? 0 : B.anteil?.(z, s) ?? 1) * (1 - (X?.an ?? 0)), st = teil * (B.strahlanteil?.(z, s) ?? 1), mix = Q.mix
    const neu = z.moment !== this.moment || z.seit !== this.seit, eins = z.moment === 'drop' && s - z.letzterDrop < 1; const ruhe = z.moment === 'halt' ? .05 : .45; this.moment = z.moment; this.seit = z.seit
    const zu = G.an('dumpf', s), ohne = G.an('hoehen_weg', s), hell = Math.max(G.an('hihat', s), .7 * G.an('hoehen_da', s)), hall = G.an('hall', s), echo = G.echo(s), E = echo > .001 ? G.alle.find(g => g.name === 'echo') : null, wurf = E ? Math.floor((s - E.schlag) / .75) * .28 : 0

    const dazu = B.dazu?.(z) ?? 1
    for (const L of this.lampen) {
      const a = Q.a?.bild ? paar(Q.a.bild(L, Q.ka)) : NICHTS; let f = a[0], p = a[1]; if (mix) { const b = Q.b?.bild ? paar(Q.b.bild(L, Q.kb)) : NICHTS; f += (b[0] - f) * mix; p += (b[1] - p) * mix }
      if (!Number.isFinite(f + p)) { this.unsinn ??= `${Q.a?.name} oder ${Q.b?.name}, ${L.name}`; f = 1; p = 0 } // Ein ungültiger Wert würde über Dunst und Glühen das ganze Bild schwärzen und in L.f und L.nach stehen bleiben. Dann gilt das Lichtbuch, und unsinn nennt die Stelle für den Test
      const folgt = B.folgt?.(L, z) ?? 1; f = 1 + (f - 1) * teil * folgt; p *= teil * dimm * dazu * folgt * (B.lampe?.(L, z) ?? 1) // folgt: 0 heißt, diese Lampe gehört gerade einem Wort des Spielers
      if (hall) f += ((.85 + .25 * Math.sin(s * Math.PI / 4 - L.q * 4)) - f) * .75 * hall
      if (zu) { const rand = Math.max(Math.abs(L.x), L.fein ? 1 : 0); f *= 1 - zu * (.22 + .62 * rand); p *= 1 - .8 * zu }
      if (ohne) { f *= 1 - ohne * (L.fein ? .92 : .10); if (L.fein) p *= 1 - ohne }
      if (hell && L.fein) f *= 1 + hell * (.35 + .20 * m.hihat)
      if (E) f *= 1 + .9 * echo * fleck(L.q - wurf, .5)
      // Wechselt der Moment, blendet ablauf.js über. Was trotzdem springt, klingt nach. In der Stille ist sofort Ruhe, auf der Eins des Drops ist alles sofort da
      if (eins) L.nach = 0; else { if (neu) L.nach = L.war - f; L.nach *= Math.exp(-dt / ruhe) } f = Math.max(0, f + L.nach)
      const o = L.i * 3, tau = L.tau || (roh[o] > .02 && roh[o] > 2.5 * Math.max(roh[o + 1], roh[o + 2]) ? .6 : 0) // Trägt eine Lampe gerade sattes Rot, ändert der Ablauf sie nur langsam
      if (tau && !eins) f = L.f = naehert(L.f, Math.min(f, 1.25), dt, Math.min(tau, ruhe * 2)); else L.f = f
      L.war = f; const h = Math.max(roh[o], roh[o + 1], roh[o + 2])
      if (h > 1e-4) { const v = f + p / h; for (let c = 0; c < 3; c++) roh[o + c] *= v } else if (p > 0) { const t = B.ton(L, z); for (let c = 0; c < 3; c++) roh[o + c] = t[c] * p }
    }

    if (X) this.gross.lampen(licht.gruppen, roh, i => this.nach.get(i), (L, i) => B.ton(L ?? { i }, z))
    // Die Wache muss bereits den tatsächlichen Himmel mitmessen.
    aussen?.buchlicht(roh)
    this.#wache(roh, dt, z.moment === 'halt' || eins)
    const kraftziel = this.kraft ?? B.kraft?.(z, s) ?? 1, kraft = this.k = eins ? kraftziel : naehert(this.k, kraftziel, dt, z.moment === 'halt' ? .05 : .5) // nie in einem Schritt, sonst blitzt der Wechsel
    for (const K of this.koepfe) {
      // Wird ein Kopf verdient oder verfällt er, geht er dunkel hinüber und im neuen Bild wieder an
      const b = aus.strahler[K.i]; for (const n of HALT) if (!Number.isFinite(b[n])) { this.unsinn ??= `Lichtbuch, Kopf ${K.i}, ${n}`; b[n] = K.gut[n] } else K.gut[n] = b[n] // Auch das Lichtbuch kann sich verrechnen. Dann gilt der letzte gültige Wert, und ins Gedächtnis kommt nichts Falsches
      if (X && !B.steht?.(K, z, s) && this.gross.kopf(K, b)) { // ein verdienter Strahl bleibt auch im großen Moment stehen
        K.dreh = b.dreh; K.neig = b.neig; K.nd = K.nn = 0; K.frei = 0; if (B.tafel && K.vor > 0) b.staerke *= tafelfrei(b, K.ort, B.tafel); continue }
      const fest = !!(b.ort || B.steht?.(K, z, s)); K.frei = b.ort || eins ? +!fest : klemm(K.frei + (fest ? -dt : dt) / .5); if (K.frei < .5 || b.ort) { K.dreh = b.dreh; K.neig = b.neig; K.nd = K.nn = 0; if (!b.ort) { if (B.tafel && K.vor > 0) b.staerke *= tafelfrei(b, K.ort, B.tafel, z.moment === 'drop'); b.staerke *= weich(1 - 2.5 * K.frei) * kraft; b.schein = 1 / kraft } continue }
      const x = Q.a?.strahl?.(K, Q.ka), y = Q.b?.strahl?.(K, Q.kb), wert = (n, sonst) => { const u = x?.[n] ?? sonst, v = mix ? y?.[n] ?? sonst : u, r = u + (v - u) * mix; if (Number.isFinite(r)) return r; this.unsinn ??= `${Q.a?.name} oder ${Q.b?.name}, Kopf ${K.i}, ${n}`; return sonst }
      let an = 1 + (wert('an', 1) - 1) * st, p = wert('dazu', 0) * st * dimm, d = b.dreh + (wert('dreh', b.dreh) - b.dreh) * st, h = b.neig + (wert('neig', b.neig) - b.neig) * st, kegel = b.kegel + (wert('kegel', b.kegel) - b.kegel) * st
      if (b.staerke > .04 && b.farbe[0] > 2.5 * Math.max(b.farbe[1], b.farbe[2])) { K.nd = K.dreh - d; K.nn = K.neig - h; d = K.dreh; h = K.neig } else { const w = Math.exp(-dt / .4); if (eins) K.nd = K.nn = 0; else if (neu) { K.nd = K.dreh - d; K.nn = K.neig - h } K.nd *= w; K.nn *= w; d += K.nd; h += K.nn } // Sattes Rot steht still, bis es blasser oder dunkel ist
      if (zu) { an *= 1 - .45 * zu; p *= 1 - .45 * zu; d *= 1 - .6 * zu; kegel *= 1 - .4 * zu }
      if (ohne) { const w = 1 - ohne * (K.fein ? .85 : .2); an *= w; p *= w }
      if (hell) { an *= 1 + .25 * hell * m.hihat; p *= 1 + .25 * hell * m.hihat }
      if (hall) kegel *= 1 + .5 * hall
      if (E) p += .45 * echo * fleck(K.rang / K.n - wurf * .8, .35) * dimm
      K.dreh = b.dreh = d; K.neig = b.neig = h; b.kegel = kegel; const alt = b.staerke * an, sum = alt + p, sicht = weich(2.5 * K.frei - 1.5)
      if (p > 1e-4) { const t = B.ton(K, z), w = p / sum; for (let c = 0; c < 3; c++) K.farbe[c] = b.farbe[c] + (t[c] - b.farbe[c]) * w; b.farbe = K.farbe } b.staerke = sum * sicht * kraft; b.schein = 1 / kraft; if (B.tafel && K.vor > 0) b.staerke *= tafelfrei(b, K.ort, B.tafel, z.moment === 'drop')
    }
    if (X) { for (const K of this.koepfe) { const um = !B.steht?.(K, z, s) && this.gross.farbe(K); if (um) aus.strahler[K.i].farbe = um } this.gross.raum(aus) }
    if (zu) aus.belichtung *= 1 - .10 * zu; if (hall) aus.nebel = klemm(aus.nebel + .14 * hall)
    if (aussen && (licht.raum.name !== 'sunrise' || z.tag > 0)) aus.belichtung = blende
  }
  /**
   * Das ganze Bild wird höchstens alle 380 ms heller. Kick, Klatsche und Hi-Hat hellen verschiedene Lampen auf, jede für sich in Ruhe, zusammen aber wären das bis zu fünf Aufhellungen je Sekunde.
   * Kommt die nächste zu früh, wird das Bild so weit gedämpft, dass sie nicht zu sehen ist. Auf der Eins des Drops zählt die Uhr neu. Die Tafel zählt nicht mit: Sie antwortet auf jede Taste, und davon darf der Raum nicht dunkler werden.
   */
  #wache(roh, dt, neu) {
    const G = this.licht.gruppen, W = this.wach; let S = 0; W.t += dt; for (let i = 0; i < G.length; i++) if (G[i].rolle !== 'tafel') S += (roh[i * 3] * .2126 + roh[i * 3 + 1] * .7152 + roh[i * 3 + 2] * .0722) * (G[i].flaeche ?? .1)
    if (neu) { W.tief = W.hoch = S; W.oben = true; W.ab = W.t; return }
    if (W.oben) { W.hoch = Math.max(W.hoch, S); if (S < W.hoch - HUB) { W.oben = false; W.tief = S } return }
    W.tief = Math.min(W.tief, S); if (S <= W.tief + HUB) { W.zu = false; return }
    const frueh = W.t - W.ab < PAUSE; if (frueh) { W.zu = true; W.rest = S } else W.rest = Math.min(W.rest, S)
    if (!frueh && (!W.zu || S > W.rest + HUB)) { W.oben = true; W.zu = false; W.hoch = S; W.ab = W.t; return } // Was zu früh kam, bleibt zu, bis ein neuer Anschlag kommt. Sonst nähme sein Ausklang der nächsten Kick den Platz weg
    const q = (W.tief + HUB) / S; for (const L of this.lampen) for (let c = 0; c < 3; c++) roh[L.i * 3 + c] *= q
  }
}
const paar = r => typeof r === 'number' ? [r, 0] : r ?? NICHTS
