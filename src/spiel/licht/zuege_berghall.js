/**
 * Die Abläufe im Berghall. Streng und senkrecht: Ein Ablauf zeigt eine Linie, eine Säule oder eine Kante, der Rest bleibt schwarz.
 * Bewegt wird langsam oder gar nicht. Was springt, sind ganze Reihen, und die nie dichter als ein Schlag.
 * Rot gibt es hier nicht. Alles, was sich bewegt, ist Stahlweiß und hängt an einer Traverse. Blau gehört der Bar, Warm dem Treppenhaus, beide stehen.
 */
import { weich, rund, fleck, pendel, klang, fenster, rest } from './zuege.js'

const l = (x, q, art, mehr) => ({ x, q, art, ...mehr })
const LAMPEN = [
  ...[1, 2, 3, 4].flatMap(n => [[new RegExp(`^reihe_${n}`), l(0, (n - 1) / 3, 'reihe', { nummer: n - 1 })], [new RegExp(`^decke_${n}`), l(0, (n - 1) / 3, 'decke', { nummer: n - 1 })],
    [new RegExp(`^rand_links_${n}`), l(-.9, (n - 1) / 3, 'rand', { nummer: n - 1 })], [new RegExp(`^rand_rechts_${n}`), l(.9, (n - 1) / 3, 'rand', { nummer: n - 1 })]]),
  [/^gegen_hoch/, l(0, .95, 'gegen')], [/^linie/, l(0, .75, 'linie')], [/^unten/, l(0, .85, 'unten')],
  [/^treppe/, l(.8, .3, 'treppe')], [/^oben/, l(.9, .5, 'oben')], [/^nischen/, l(-.85, .5, 'nische')], [/^bar/, l(-1, .5, 'bar')], [/^fassade/, l(-1, .6, 'fassade')],
  [/^boxen/, l(0, .4, 'box')]
]
/** Neigung der Köpfe, wenn man ihre Strahlen sehen soll: knapp über der Tafel auf uns zu. Was tiefer zielt, hebt tafelfrei() in zuege.js an. */
const ZU_UNS = -.17, STEIL = -1.35
const paarweise = k => 1 - Math.abs(rest(k.b, 2) - 1)  // Dreieck über zwei Schläge

const GROOVE = [
  { name: 'Seitenschiff', takte: 8, bild(L, k) { // links und rechts je ein Strahl, ein Paar nach dem andern, vom Pult in die Tiefe
      if (L.art !== 'rand') return .22
      const h = fleck(rest(k.b, 16) / 4 - L.nummer + .1, 1.0); return [.10 + 1.6 * h, .75 * h] }, strahl: () => ({ an: .1 }) },
  { name: 'Senkrechte', takte: 8, bild(L, k) { // acht Lichtsäulen, alle zwei Schläge eine Reihe weiter hinten, dann zurück
      if (L.art !== 'reihe') return L.art === 'gegen' ? .5 : .30
      const x = rest(k.b / 2, 6), nr = x < 4 ? Math.floor(x) : 6 - Math.floor(x), h = L.nummer === nr ? .35 + .65 * klang(rest(k.b, 2), 3.2) : 0; return [.05, .95 * h] }, strahl: () => ({ an: .1 }) },
  { name: 'Links, dann rechts', takte: 8, bild(L, k) {
      if (L.art !== 'rand') return .28
      const li = fenster(rest(k.b, 8), 0, 4, .5) + fenster(rest(k.b, 8), 8, 12, .5), h = L.x < 0 ? li : 1 - li; return [.1 + 1.3 * h, .60 * h * (.55 + .45 * k.m.kick)] }, strahl(K, k) { const li = fenster(rest(k.b, 8), 0, 4, .5) + fenster(rest(k.b, 8), 8, 12, .5); return { dazu: .5 * (K.links ? li : 1 - li), dreh: 0, neig: STEIL } } },
  { name: 'Suchscheinwerfer', takte: 8, bild(L) { return L.art === 'unten' ? .5 : .12 }, strahl(K, k) { return K.r === 2 && K.innen && K.links ? { an: 0, dazu: 1.6, dreh: .75 * Math.sin(k.b * Math.PI / 16), neig: ZU_UNS + .04 * Math.sin(k.b * Math.PI / 11), kegel: 2.6 } : { an: 0 } } },
  { name: 'Aus dem Treppenhaus', takte: 8, bild(L, k) { // von unten scheint es warm herauf, darüber geht hinten eine Reihe an und aus
      const a = rund(k.b / 16); if (L.art === 'unten') return [.6 + .5 * a, .20 + .35 * a]
      return L.art === 'reihe' && L.nummer === 3 ? [.05, .55 * (1 - a) * (.5 + .5 * k.m.kick)] : .18 }, strahl: () => ({ an: .1 }) },
  { name: 'Ein Strich', takte: 8, bild(L, k) { return L.art === 'linie' ? [.3 + 1.1 * k.m.bass, .35 + .55 * k.m.bass] : L.art === 'box' ? [.4 + k.m.kick, .10 * k.m.kick] : .15 }, strahl: () => ({ an: .05 }) },
  { name: 'Gegenlicht atmet', takte: 8, bild(L, k) { const a = rund(k.b / 16 + .5); return L.art === 'gegen' ? [.5 + a, .16 + .50 * a] : L.art === 'rand' ? [.3, .12 * (1 - a)] : .18 }, strahl(K, k) { return K.r === 2 ? { dazu: .35 * rund(k.b / 16 + .5), dreh: 0, neig: ZU_UNS } : { an: 0 } } },
  { name: 'Wand aus Licht', takte: 8, bild(L) { return L.art === 'gegen' ? .4 : .2 }, strahl(K, k) { const a = weich(pendel(k.b / 32)); return { dazu: .55 + .25 * k.m.kick * (K.r === 0), dreh: 0, neig: K.r === 0 ? STEIL + .55 * a : ZU_UNS - .10 * a } } },
  { name: 'Von der Mitte nach außen', takte: 8, bild(L, k) { const x = rest(k.b, 8) / 8, h = fleck(Math.abs(L.x) - (1.5 * x - .2), .5); return L.art === 'rand' ? [.18 + 1.4 * h, .45 * h] : L.art === 'gegen' ? [.5, .16 * (1 - h)] : .2 }, strahl(K, k) { return { dazu: .8 * fleck(K.o - (1.5 * rest(k.b, 8) / 8 - .2), .4), dreh: 0, neig: STEIL } } }
]
const BREAK = [
  { name: 'Nur von unten', takte: 8, bild(L, k) { return L.art === 'unten' ? [1, .20 + .35 * k.m.stimme] : L.art === 'oben' ? [1, .18] : .2 }, strahl: () => ({ an: 0 }) },
  { name: 'Unter der Decke', takte: 8, bild(L, k) { // sehr langsam zieht das Licht über den Traversen nach hinten und zurück: So hoch ist es hier
      const x = 1 - Math.abs(rest(k.b, 32) / 16 - 1); return L.art === 'decke' ? [.2, .42 * fleck(L.q - (1.3 * x - .15), .5)] : .25 }, strahl: () => ({ an: 0 }) },
  { name: 'Einer steht', takte: 8, bild(L, k) { return L.art === 'gegen' ? [1, .06 + .14 * k.m.stimme] : .3 }, strahl(K, k) { return K.r === 0 && K.innen && !K.links ? { an: 0, dazu: 2.2, dreh: 0, neig: -Math.PI / 2 + .12 * Math.sin(k.b * Math.PI / 32), kegel: 4 } : { an: 0 } } }
]
const stufe = f => f < .4 ? 4 : f < .75 ? 2 : 1 // nie dichter als ein Schlag: bei 138 bpm sind das 435 ms
const AUFBAU = [
  { name: 'Reihen rücken an', takte: 16, bild(L, k) { const f = k.z.fortschritt, h = klang(rest(k.b, stufe(f)), stufe(f)); if (L.art !== 'reihe') return .3 * (1 - f); const nr = Math.min(3, Math.floor(f * 4.2)); return [.05, 3 - L.nummer === nr ? (.35 + .60 * f) * (.3 + .7 * h) : 0] }, strahl: () => ({ an: .1 }) },
  { name: 'Einer nach dem andern geht aus', takte: 16, bild(L, k) { const f = k.z.fortschritt; if (L.art === 'rand') { const da = 1 - weich((f * 4.6 - (3 - L.nummer) * .95 - (L.x > 0 ? .48 : 0)) / .4); return [da, .60 * da] } return L.art === 'linie' ? [.3, .5 * f] : .3 * (1 - f) }, strahl: () => ({ an: .1 }) },
  { name: 'Fallbeil', takte: 16, bild(L, k) { return L.art === 'gegen' ? [.4, .18 * k.z.fortschritt] : .25 * (1 - k.z.fortschritt) }, strahl(K, k) { const f = weich(k.z.fortschritt); return K.r === 1 ? { an: 0 } : { an: .1, dazu: .3 + .6 * f, dreh: 0, neig: K.r === 0 ? STEIL + 1.0 * f : ZU_UNS } } }
]
const ROLLEN = [
  { name: 'Kick vorn, Klatsche hinten', takte: 8, bild(L, k) { const m = k.m; return L.art === 'reihe' ? [.2, L.nummer < 2 ? .8 * m.kick : .8 * m.klatsche] : L.art === 'gegen' ? .5 + .5 * m.klatsche : L.art === 'box' ? [.4 + m.bass, .12 * m.bass] : .4 }, strahl: () => ({ an: .4, dreh: 0, neig: STEIL }) },
  { name: 'Lauf durchs Schiff', takte: 8, bild(L, k) { if (L.art !== 'reihe' && L.art !== 'rand') return .4; const x = rest(k.b, 4), h = klang(rest(x - L.q * 3, 4), 2.6); return [.15 + .8 * h, (L.art === 'reihe' ? .8 : .5) * h] }, strahl: () => ({ an: .3, dreh: 0, neig: STEIL }) },
  { name: 'Schere', takte: 8, bild(L) { return L.art === 'gegen' ? 1.1 : .45 }, strahl(K, k) { const d = .85 * Math.cos(k.b * Math.PI / 16); return { an: 1.1, dreh: (K.links ? 1 : -1) * d, neig: K.r === 0 ? -Math.atan(.42 * Math.cos(d)) : -.18 } } },
  { name: 'Wand', takte: 8, bild(L, k) { return L.art === 'linie' ? [.6, .5 * k.m.bass] : .4 }, strahl(K, k) { const a = weich(pendel(k.b / 16)); return { an: 1, dazu: .3 * k.m.kick * (K.r === 0), dreh: 0, neig: K.r === 0 ? -.35 - .55 * a : -.15 - .08 * a } } },
  { name: 'Kreuzgang', takte: 8, bild(L, k) { const li = rest(Math.floor(k.b / 4), 2) === 0, h = L.x < 0 ? li : !li; return L.art === 'rand' ? (h ? [1.3, .60 * (.4 + .6 * k.m.kick)] : .1) : .45 }, strahl(K, k) { const li = rest(Math.floor(k.b / 4), 2) === 0; return { an: K.links === li ? 1.1 : .15, dreh: .35 * K.sg, neig: K.r === 0 ? -.5 : -.17 } } },
  { name: 'Alle senkrecht', takte: 8, bild(L, k) { return L.art === 'reihe' ? [.3, .35 + .45 * klang(rest(k.b, 2), 2.4)] : .35 }, strahl(K, k) { return { an: .5, dreh: 0, neig: STEIL } } }
]
const EXTRA = [{ // acht Takte, wenn jemand die Lichttechnik lobt: Reihe für Reihe, die Seiten, die Linie, zuletzt die Decke
  name: 'Hochamt', takte: 8,
  bild(L, k) { const b = k.b; if (L.art === 'reihe') { const h = weich((b - L.nummer * 2) / .6); return [.2, .9 * h * (.6 + .4 * paarweise(k))] } if (L.art === 'rand') return [.3, .6 * weich((b - 8 - L.nummer * 2) / .8)]; return L.art === 'linie' ? [.4, .8 * weich((b - 16) / 1)] : L.art === 'decke' ? [.4, .55 * weich((b - 18 - L.nummer * 1.5) / 2)] : .5 },
  strahl(K, k) { const b = k.b, h = weich((b - 16 - K.rang * .4) / 1); return { an: .2, dazu: .9 * h, dreh: 0, neig: K.r === 0 ? STEIL + .8 * weich((b - 22) / 6) : ZU_UNS } }
}]

export const ZUEGE_BERGHALL = {
  zufall: 18, tafel: 7, lampen: LAMPEN,
  kraft: (z, s) => s - (z.letzteNote ?? -99) < 5 ? 1 : z.moment === 'drop' ? 4 : 7,
  liste: { groove: GROOVE, klein: [GROOVE[5], GROOVE[4], GROOVE[6]], uebergang: [GROOVE[8], GROOVE[0]], break: BREAK, aufbau: AUFBAU, rollen: ROLLEN, extra: EXTRA },
  /** r: 0 vorderste Traverse, 1 die kurzen Längstraversen, 2 zweite Quertraverse. */
  koepfe: K => ({ r: K.tiefe < 14.5 ? 0 : K.o < .8 && K.tiefe > 14.9 && K.tiefe < 18.5 ? 1 : 2, innen: K.o < .5, fein: false }),
  /** Alles Bewegte ist stahlweiß. Warm ist nur, was aus dem Treppenhaus oder aus der Tür scheint, blau die Bar. */
  ton: (L, z) => L.art === 'oben' || L.art === 'unten' ? z.warm : L.art === 'bar' || L.art === 'nische' ? z.barton : L.art === 'fassade' ? z.kalklicht : z.stahl,
  /** Im Gipfel gehört das Bild der Kante. Solange das Motiv klingt, hält der Ablauf still. */
  anteil(z, s) { return weich((s - (z.letzteNote ?? -99) - 5) / 3) * (1 - (z.gross ?? 0)) }
}
