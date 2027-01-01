/**
 * Die Abläufe in Elise Indoor: ein Raumschiff im Nebel. Fünf Dreiecke hintereinander unter der Decke, Licht läuft fast immer zwischen hinten und vorn, denn so fährt das Schiff.
 * Was läuft, ist Bernstein oder Blau, nie das tiefe Orange der stehenden Dreiecke: Das zählt als sattes Rot und darf nicht springen. Solange Rot allein steht, bewegt sich nichts.
 * Die Seitenwände haben keine Lampen. Was dort schimmert (folie), ist der Widerschein der blauen Köpfe und geht nur mit ihnen.
 */
import { weich, rund, fleck, pendel, klang, fenster, rest } from './zuege.js'

const l = (x, q, art, mehr) => ({ x, q, art, ...mehr }), KANTE = { a: 0, b: .4, c: -.4 }
const LAMPEN = [
  ...[1, 2].flatMap(n => ['a', 'b', 'c'].map((k, i) => [new RegExp(`^dreieck_${n}${k}`), l(KANTE[k], (n - 1) / 4, 'dreieck', { nummer: n - 1, kante: i })])),
  ...[3, 4, 5].map(n => [new RegExp(`^dreieck_${n}`), l(0, (n - 1) / 4, 'dreieck', { nummer: n - 1, kante: 0 })]),
  ...[1, 2, 3].map(n => [new RegExp(`^led_${n}`), l(0, (n - 1) / 3, 'led', { nummer: n - 1, fein: true })]), [/^rost/, l(0, 1, 'rost')],
  [/^blau_links/, l(-.9, .5, 'folie')], [/^blau_rechts/, l(.9, .5, 'folie')], [/^violett_links/, l(-.2, 1, 'violett')], [/^violett_rechts/, l(.2, 1, 'violett')], [/^gegen/, l(0, .95, 'gegen')], [/^boxen/, l(0, .9, 'box')]
]
/** Neigung der Köpfe, wenn man ihre Strahlen sehen soll: knapp über der Tafel auf uns zu. Was tiefer zielt, hebt tafelfrei() in zuege.js an. */
const ZU_UNS = -.17, STEIL = -1.30
/** Ein Lichtfleck, der in `takt` Schlägen von ganz hinten nach vorn über uns hinwegläuft. */
const anflug = (q, b, takt, breit = .42) => fleck(q - (1.25 - 1.5 * rest(b, takt) / takt), breit)

const GROOVE = [
  { name: 'Das Schiff fährt', takte: 8, bild(L, k) { const h = anflug(L.q, k.b, 8); return L.art === 'dreieck' ? [.55 + .5 * h, .42 * h] : L.art === 'led' ? .4 : .8 }, strahl: () => ({ an: .5 }) },
  { name: 'Blau von links, Blau von rechts', takte: 8, bild(L, k) { if (L.art !== 'folie') return .6; const x = rest(k.b, 8), li = fenster(x, 0, 4, .8) + fenster(x, 8, 12, .8), h = L.x < 0 ? li : 1 - li; return [.2 + 1.2 * h, .16 * h] },
    strahl(K, k) { if (K.hinten) return { an: .3 }; const x = rest(k.b, 8), li = fenster(x, 0, 4, .8) + fenster(x, 8, 12, .8), h = K.links ? li : 1 - li; return { an: .15 + .85 * h, dazu: .45 * h, dreh: .42 * K.sg, neig: -.50 - .10 * K.r } } },
  { name: 'Kante um Kante', takte: 8, bild(L, k) { // Das vorderste Dreieck zeichnet sich selbst: eine Kante nach der andern, dann das zweite
      if (L.art !== 'dreieck') return .6; const x = rest(k.b / 2, 6), h = L.nummer < 2 ? weich((x - L.nummer * 3 - L.kante) / .5) * (1 - weich((x - 5.4) / .6)) : 0; return [.55, .38 * h] }, strahl: () => ({ an: .4 }) },
  { name: 'Violett kreuzt', takte: 8, bild(L, k) { const a = rund(k.b / 16 + .5); return L.art === 'violett' ? [.6 + .6 * a, .22 * a] : L.art === 'dreieck' ? .6 : .7 }, strahl(K, k) { return K.hinten ? { dazu: .9, dreh: .75 * K.sg * Math.cos(k.b * Math.PI / 16), neig: ZU_UNS - .10, kegel: 2.8 } : { an: .35 } } },
  { name: 'Die Bank atmet', takte: 8, bild(L, k) { return L.art === 'led' ? [.6 + .5 * k.m.kick, .06 * k.m.kick] : L.art === 'folie' ? .7 + .5 * k.m.bass : .8 }, strahl(K, k) { const a = rund(k.b / 32 + .5); return K.hinten ? { an: .3 } : { an: .6, dazu: .25 * a, dreh: K.sg * (.10 + .55 * a), neig: -.80 + .30 * a } } },
  { name: 'Schatten auf der Brücke', takte: 8, bild(L, k) { const a = rund(k.b / 16 + .5); return L.art === 'rost' ? [.7 + .8 * a, .26 * a] : L.art === 'gegen' ? [1, .08 * a] : .45 }, strahl: () => ({ an: .3 }) }, // Licht von unten durch den Rost, davor stehen die Leute oben als Schatten
  { name: 'Eine wandert', takte: 8, bild: () => .6, strahl(K, k) { const x = rest(k.b / 4, K.n), w = Math.abs(x - K.rang - .5), h = 1 - weich((Math.min(w, K.n - w) - .38) / .24); return { an: .15, dazu: 1.1 * h, dreh: .30 * K.sg, neig: K.hinten ? ZU_UNS : -.48 } } },
  { name: 'Tief im Nebel', takte: 8, bild(L, k) { const a = rund(k.b / 16 + .5); return L.art === 'gegen' ? [.5 + a, .14 * a] : L.art === 'dreieck' ? [.35 + .75 * L.q, .10 * a * L.q] : .5 }, strahl(K, k) { return K.r >= 3 ? { dazu: .40 * rund(k.b / 16 + .5), dreh: 0, neig: ZU_UNS } : { an: .15 } } },
  { name: 'Welle über die Seiten', takte: 8, bild(L, k) { return L.art === 'folie' ? .6 + .6 * rund(k.b / 8 + (L.x > 0 ? .5 : 0)) : .7 }, strahl(K, k) { return K.hinten ? { an: .3 } : { an: .55 + .45 * rund(k.b / 8 - K.r * .18 + (K.links ? 0 : .5)), dreh: .30 * K.sg, neig: -.55 - .22 * Math.sin(k.b * Math.PI / 8 - K.r * .9) } } }
]
const BREAK = [
  { name: 'Nur das letzte Dreieck', takte: 8, bild(L, k) { return L.art === 'dreieck' ? [.15, L.nummer === 4 ? .16 + .30 * k.m.stimme : 0] : L.art === 'violett' ? 1 : .3 }, strahl: () => ({ an: 0 }) },
  { name: 'Langsam vorüber', takte: 8, bild(L, k) { return L.art === 'dreieck' ? [.2, .34 * anflug(L.q, k.b, 32, .5)] : .5 }, strahl: () => ({ an: 0 }) },
  { name: 'Zwei suchen sich', takte: 8, bild: L => L.art === 'gegen' ? [1, .06] : .35, strahl(K, k) { return K.hinten ? { an: 0, dazu: 1.4, dreh: .70 * K.sg * Math.cos(k.b * Math.PI / 32), neig: ZU_UNS - .06, kegel: 2.4 } : { an: 0 } } }
]
const stufe = f => f < .4 ? 4 : f < .75 ? 2 : 1 // nie dichter als ein Schlag: bei 128 bpm sind das 469 ms
const AUFBAU = [
  { name: 'Triebwerk', takte: 16, bild(L, k) { const f = k.z.fortschritt, d = stufe(f), h = klang(rest(k.b, d), d * .9); return L.art === 'led' ? [.4, (.08 + .30 * f) * h] : L.art === 'gegen' ? 1 : .5 * (1 - f) }, strahl: () => ({ an: .2 }) },
  { name: 'Es kommt näher', takte: 16, bild(L, k) { const f = k.z.fortschritt, d = f < .5 ? 8 : 4; return L.art === 'dreieck' ? [.4, (.18 + .30 * f) * anflug(L.q, k.b, d)] : .4 * (1 - f) }, strahl: () => ({ an: .2 }) },
  { name: 'Strahlen richten sich auf', takte: 16, bild(L, k) { return L.art === 'gegen' ? 1 : .4 * (1 - k.z.fortschritt) }, strahl(K, k) { const f = weich(k.z.fortschritt); return { an: .2, dazu: .25 + .45 * f, dreh: .5 * K.sg * (1 - f), neig: STEIL + (K.hinten ? 1.0 : .75) * (1 - f) } } }
]
const ROLLEN = [
  { name: 'Volle Fahrt', takte: 8, bild(L, k) { const h = anflug(L.q, k.b, 4); return L.art === 'dreieck' ? [.45 + .4 * h, .60 * h] : L.art === 'led' ? .6 : .8 }, strahl: () => ({ an: .8, dreh: 0, neig: -.45 }) },
  { name: 'Schere', takte: 8, bild: L => L.art === 'gegen' ? 1.1 : .6, strahl(K, k) { const d = .80 * Math.cos(k.b * Math.PI / 16); return { an: 1.1, dreh: K.sg * d, neig: K.hinten ? ZU_UNS : -.40 } } },
  { name: 'Kick auf der Bank', takte: 8, bild(L, k) { const m = k.m; return L.art === 'led' ? [.35 + .6 * m.kick, .28 * m.kick] : L.art === 'violett' ? .4 + m.klatsche : L.art === 'folie' ? .5 + .6 * m.bass : .5 }, strahl: (K, k) => ({ an: K.hinten ? .4 + .8 * k.m.klatsche : .55, dreh: .34 * K.sg, neig: -.50 }) },
  { name: 'Reihe um Reihe', takte: 8, bild: () => .6, strahl(K, k) { if (K.hinten) return { an: .4 }; const x = rest(k.b - K.r, 4); return { an: .20 + 1.3 * klang(x, 3) * weich(x / .15), dreh: .22 * K.sg, neig: -.36 - .06 * K.r } } },
  { name: 'Tor', takte: 8, bild: L => L.art === 'dreieck' ? .9 : .6, strahl(K, k) { const a = weich(pendel(k.b / 16)); return { an: 1, dreh: K.hinten ? .3 * K.sg * a : K.sg * (-.25 + .85 * a), neig: K.hinten ? ZU_UNS : -.42 } } },
  { name: 'Violett führt', takte: 8, bild: L => L.art === 'violett' ? 1.4 : L.art === 'folie' ? .4 : .5, strahl(K, k) { return K.hinten ? { an: 1.2, dazu: .5, dreh: K.sg * (.15 + .65 * rund(k.b / 16)), neig: ZU_UNS - .05 } : { an: .30, dreh: .2 * K.sg, neig: -.7 } } }
]
const EXTRA = [{ // acht Takte, wenn jemand die Lichttechnik lobt: Dreieck um Dreieck, dann die Seiten, dann das Kreuz
  name: 'Alle Lampen melden sich', takte: 8,
  bild(L, k) { const b = k.b; if (L.art === 'dreieck') return [.3, .55 * weich((b - (4 - L.nummer) * 2) / .6)]; return L.art === 'led' ? [.4, .32 * weich((b - 12 - L.nummer) / .6)] : L.art === 'violett' ? [.5, .5 * weich((b - 22) / 1)] : .6 },
  strahl(K, k) { const b = k.b, h = weich((b - (K.hinten ? 22 : 16) - K.r * .8) / .8); return { an: .2, dazu: .9 * h, dreh: K.sg * (K.hinten ? .5 : .35), neig: K.hinten ? ZU_UNS : -.45 } }
}]

const BLEIBT = { not: 1, pult: .6, bildschirm: 1, neon: .25, bar: .5 }, BERN = [1, .42, .08], EIS = [.66, .84, 1], KOBALT = [.05, .24, 1]
/** Große Momente, jeder höchstens einmal je Nacht (gross.js). Der größte bleibt der Anflug im Gipfel. */
export const GROSS_ELISE = [
  { name: 'Nur ein Dreieck', wann: ['groove', 'klein'], von: .10, bis: .55, takte: 8, // Alles ist aus, das vorderste Dreieck zeichnet sich Kante um Kante über uns und bleibt stehen
    licht: (g, L, k) => L?.art === 'dreieck' && L.nummer === 0 ? [0, .95 * weich((k.b - L.kante * 4) / .5), BERN] : BLEIBT[g.rolle] ?? 0, nebel: () => .55 },
  { name: 'Das Schiff fährt an', wann: ['groove', 'rollen'], von: .35, bis: 1, takte: 16, geht: z => !(z.gipfelAb >= 0), // Ein Licht läuft durch alle Dreiecke auf uns zu, erst in acht Schlägen, nach acht Takten doppelt so schnell. Dahinter stehen die Leute als Schatten
    licht: (g, L, k) => L?.art === 'dreieck' ? [0, .95 * anflug(L.q, k.b, k.b < 32 ? 8 : 4), BERN] : g.rolle === 'gegen' ? [0, .30, EIS] : BLEIBT[g.rolle] ?? 0, nebel: () => .75 },
  { name: 'Unter Wasser', wann: ['drop'], bleibt: ['drop', 'rollen'], von: .45, bis: 1, takte: 16, sofort: true, geht: z => !(z.gipfelAb >= 0), // Der ganze Raum ist blau, alle Strahlen stehen flach über den Köpfen. Nach acht Takten glühen im blauen Nebel die Dreiecke auf, und die Strahlen werden weiß. Vorher wurde dann alles Eis, und der Raum stand sechzehn Schläge lang grau da (Prüfspiel, 26.12.)
    licht: (g, L, k) => g.rolle in BLEIBT ? 1 : L?.art === 'dreieck' && k.b >= 32 ? { um: BERN, mal: 1 + 1.6 * weich((k.b - 32) / 8) } : { um: KOBALT, mal: 1 }, strahl(K, k) { const n = k.z.koepfe[K.i].note; return n && k.s - n.schlag < 2.5 ? { frei: true } : { um: k.b < 32 ? KOBALT : EIS } } }
]

export const ZUEGE_ELISE = {
  gross: GROSS_ELISE, zufall: 23, tafel: 5, lampen: LAMPEN,
  /** Muss am Bild eingestellt werden, sobald der Nebel des Raums steht. Bis dahin gelten die Werte des Berghalls. */
  kraft: (z, s) => s - (z.letzteNote ?? -99) < 5 ? 1 : z.moment === 'drop' ? 4 : 7,
  liste: { groove: GROOVE, ankommen: [GROOVE[0], GROOVE[2]], klein: [GROOVE[6], GROOVE[4], GROOVE[2]], uebergang: [GROOVE[0], GROOVE[7]], break: BREAK, aufbau: AUFBAU, rollen: ROLLEN, extra: EXTRA },
  /** r: Reihe von vorn, 0 bis 3. Die beiden violetten hängen hinten unter der Gitterbühne, darum an der Höhe zu erkennen. */
  koepfe: K => { const hinten = (K.ort[2] ?? 4) < 3, links = K.ort[0] < (hinten ? -.6 : -.5); return { hinten, links, sg: links ? 1 : -1, r: hinten ? 4 : Math.max(0, Math.min(3, Math.round((K.tiefe - 6) / 1.5))), fein: false } },
  /** Solange Rot allein steht, rührt sich keine Lampe und kommt keine andere Farbe dazu. */
  anteil(z, s) { return weich((s - (z.letzteNote ?? -99) - 5) / 3) * (1 - (z.gross ?? 0)) * (1 - weich((z.rotAn ?? 0) * 2)) },
  ton: (L, z) => L.hinten || L.art === 'violett' ? VIO : L.art === 'dreieck' ? BERN : L.art === 'gegen' ? EIS : L.art === 'led' && L.nummer === 0 ? GRUEN : KOBALT
}
const VIO = [.50, .10, 1], GRUEN = [.03, 1, .30]
