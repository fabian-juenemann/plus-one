/**
 * Die Abläufe in der Sunrise. Der Saum hinter den Quadern bewegt sich, die warmen Punkte und die Theke stehen.
 * Alles läuft ruhig: Ein Bild wandert über vier bis acht Schläge von Quader zu Quader. Was auf einen Schlag springt, ist höchstens ein Feld.
 * Am Tag (Jalousien offen) schweigen die Abläufe, dann gehört das Bild der Sonne.
 */
import { weich, rund, fleck, pendel, klang, fenster, rest } from './zuege.js'

const l = (x, q, art, mehr) => ({ x, q, art, ...mehr }), RAUTE = [0, 1, 4, 5, 2, 3, 6] // so läuft ein Lauf durch die sieben Felder: vorn, an den Fenstern nach hinten, durch die Mitte zurück, an den Pfeilern nach hinten
const LAMPEN = [
  [/^decke_a/, l(0, 0, 'decke', { nummer: 0 })], ...[1, 2, 3].flatMap(n => [[new RegExp(`^decke_b${n}`), l(n - 2, .45, 'decke', { nummer: n })], [new RegExp(`^decke_c${n}`), l(n - 2, 1, 'decke', { nummer: n + 3 })]]),
  [/^rohr_1/, l(-1, .2, 'rohr', { nummer: 0 })], [/^rohr_2/, l(-1, .7, 'rohr', { nummer: 1 })], [/^theke/, l(0, 1.1, 'theke')], [/^gegen/, l(0, 1.1, 'gegen')], [/^strahl_links/, l(-.6, .5, 'strahl')], [/^strahl_rechts/, l(.6, .5, 'strahl')], [/^boxen/, l(0, .4, 'box')], [/^industrie/, l(1, .5, 'pfeiler')]
]
/** Neigung der Köpfe, wenn man ihre Strahlen sehen soll: knapp über der Tafel auf uns zu. */
const ZU_UNS = -.20, AUF_DIE_LEUTE = -.85, STEIL = -1.35

const GROOVE = [
  { name: 'Der Saum wandert', takte: 8, bild(L, k) { const h = fleck(L.q - (1.5 * pendel(k.b / 32) - .25), .6); return L.art === 'decke' ? [.40 + .95 * h, .10 * h] : .8 }, strahl: () => ({ an: .4 }) },
  { name: 'Von den Fenstern zu den Pfeilern', takte: 8, bild(L, k) { const h = fleck(L.x + 1.35 * Math.cos(k.b * Math.PI / 16), 1); return L.art === 'decke' || L.art === 'rohr' ? [.40 + .95 * h, .10 * h] : .8 }, strahl(K, k) { return { an: .3, dazu: .45 * fleck(K.x + 1.2 * Math.cos(k.b * Math.PI / 16), .7), dreh: 0, neig: AUF_DIE_LEUTE } } },
  { name: 'Ein Quader nach dem andern', takte: 8, bild(L, k) { if (L.art !== 'decke') return .7; const x = rest(k.b / 4, 7), w = Math.abs(x - RAUTE.indexOf(L.nummer) - .5), h = 1 - weich((Math.min(w, 7 - w) - .4) / .3); return [.45 + .85 * h, .14 * h] }, strahl: () => ({ an: .4 }) },
  { name: 'Röhren auf der Klatsche', takte: 8, bild(L, k) { return L.art === 'rohr' ? [.3 + .5 * k.m.klatsche, .34 * k.m.klatsche * (rest(Math.floor(k.b / 2), 2) === L.nummer ? 1 : .35)] : L.art === 'decke' ? .72 : .8 }, strahl: () => ({ an: .5 }) },
  { name: 'Bar und Decke im Wechsel', takte: 16, bild(L, k) { const a = rund(k.b / 32); return L.art === 'theke' ? [.7 + 1.2 * (1 - a), .12 * (1 - a)] : L.art === 'decke' ? .45 + .6 * a : .7 }, strahl(K, k) { const a = rund(k.b / 32); return { an: .3 + .5 * a } } },
  { name: 'Kreuz unter der Decke', takte: 8, bild(L) { return L.art === 'decke' ? .62 : .7 }, strahl(K, k) { const q = Math.sin(k.b * Math.PI / 16); return { an: .3, dazu: .55, dreh: K.sg * (.15 + .75 * q), neig: K.r ? ZU_UNS - .12 : AUF_DIE_LEUTE } } },
  { name: 'Bass hinten, Kick vorn', takte: 8, bild(L, k) { return L.art === 'decke' ? L.q > .6 ? [.62 + .55 * k.m.bass, .06 * k.m.bass] : [.70 + .35 * k.m.kick, 0] : L.art === 'box' ? 1.2 : .8 }, strahl: () => ({ an: .5 }) },
  { name: 'Atmen', takte: 8, bild(L, k) { const a = rund(k.b / 16 + .5); return L.art === 'decke' ? .55 + .6 * a : L.art === 'rohr' ? .5 + .6 * (1 - a) : .85 }, strahl(K, k) { const a = rund(k.b / 16 + .5); return { an: .5, dazu: .25 * a, dreh: K.sg * .45 * a * K.o, neig: AUF_DIE_LEUTE + .25 * a } } }
]
const BREAK = [
  { name: 'Nur die Bar', takte: 8, bild(L, k) { return L.art === 'theke' ? [1.6, .10 + .14 * k.m.stimme] : L.art === 'decke' ? .45 : .5 }, strahl: () => ({ an: 0 }) },
  { name: 'Eine Seite schläft', takte: 8, bild(L, k) { return L.art === 'decke' ? .30 + 1.1 * fleck(L.x - Math.cos(k.b * Math.PI / 32), 1.1) : .6 }, strahl: () => ({ an: 0 }) },
  { name: 'Einer sucht', takte: 8, bild(L) { return L.art === 'decke' ? .5 : .7 }, strahl(K, k) { return K.rang === K.n >> 1 ? { an: 0, dazu: 1.3, dreh: .7 * Math.sin(k.b * Math.PI / 16), neig: ZU_UNS - .10 - .06 * Math.sin(k.b * Math.PI / 11), kegel: 2.6 } : { an: 0 } } }
]
const stufe = f => f < .4 ? 4 : f < .75 ? 2 : 1 // nie dichter als ein Schlag: bei 128 bpm sind das 469 ms
const AUFBAU = [
  { name: 'Quader für Quader aus', takte: 16, bild(L, k) { const f = k.z.fortschritt; if (L.art !== 'decke') return 1 - .6 * f; const da = 1 - weich((f * 7.6 - RAUTE.indexOf(L.nummer)) / .7); return [.15 + 1.1 * da, .10 * da * k.m.kick] }, strahl: (K, k) => ({ an: .5 * (1 - k.z.fortschritt) }) },
  { name: 'Zur Bar hin', takte: 16, bild(L, k) { const f = k.z.fortschritt, da = weich((L.q * 1.1 - f + .25) / .3); return L.art === 'theke' || L.art === 'gegen' ? 1 + .5 * f : [da, .12 * da * klang(rest(k.b, stufe(f)), stufe(f))] }, strahl(K, k) { const f = k.z.fortschritt; return { an: .5, dreh: 0, neig: STEIL + (1 - f) * .3 } } },
  { name: 'Die Köpfe kommen herunter', takte: 16, bild(L, k) { return .85 - .4 * k.z.fortschritt }, strahl(K, k) { const f = weich(k.z.fortschritt); return { an: .4, dazu: .25 + .5 * f, dreh: K.sg * .6 * (1 - f) * K.o, neig: ZU_UNS - 1.1 * f } } }
]
const ROLLEN = [
  { name: 'Schachbrett', takte: 8, bild(L, k) { return L.art === 'decke' ? (L.nummer + Math.floor(k.b / 2)) % 2 ? .50 : 1.2 : .8 }, strahl(K, k) { return { an: .5, dreh: 0, neig: AUF_DIE_LEUTE } } },
  { name: 'Lauf zur Bar', takte: 8, bild(L, k) { const x = rest(k.b, 4), h = klang(rest(x - L.q * 2.4, 4), 2.8); return L.art === 'decke' || L.art === 'theke' ? [.50 + .7 * h, .10 * h] : .7 }, strahl(K, k) { return { an: .4 + .6 * klang(rest(k.b - K.r * 1.2, 4), 2.6), dreh: 0, neig: -.45 } } },
  { name: 'Schere', takte: 8, bild: L => L.art === 'decke' ? .8 : .9, strahl(K, k) { return { an: 1.1, dreh: K.sg * .85 * Math.cos(k.b * Math.PI / 16), neig: K.r ? ZU_UNS - .06 : -.55 } } },
  { name: 'Fensterseite, Pfeilerseite', takte: 8, bild(L, k) { const li = fenster(rest(k.b, 8), 0, 4, .8) + fenster(rest(k.b, 8), 8, 12, .8); return L.x ? (L.x < 0 ? .5 + .8 * li : .5 + .8 * (1 - li)) : .8 }, strahl(K, k) { const li = fenster(rest(k.b, 8), 0, 4, .8) + fenster(rest(k.b, 8), 8, 12, .8); return { an: .3 + .8 * (K.links ? li : 1 - li), dreh: .3 * K.sg, neig: -.40 } } },
  { name: 'Fächer', takte: 8, bild: L => L.art === 'gegen' ? 1.3 : .85, strahl(K, k) { const auf = weich(pendel(k.b / 16)); return { an: 1, dreh: -K.sg * (.15 + K.o) * (.1 + .8 * auf), neig: K.r ? ZU_UNS - .05 * auf : -.5 } } }
]
const EXTRA = [{ // acht Takte, wenn jemand die Lichttechnik lobt: ein Quader nach dem andern geht an, dann die Röhren, zuletzt alle Köpfe
  name: 'Applaus für das Licht', takte: 8,
  bild(L, k) { return L.art === 'decke' ? [.25, .80 * weich((k.b - RAUTE.indexOf(L.nummer) * 2) / .8)] : L.art === 'rohr' ? [.3, .5 * weich((k.b - 14 - L.nummer) / 1)] : .8 },
  strahl(K, k) { const h = weich((k.b - 17 - K.rang * .4) / 1); return { an: .2, dazu: .9 * h, dreh: K.sg * .5 * K.o * weich((k.b - 23) / 6), neig: ZU_UNS - .08 } }
}]
const NACHTS = z => !z.auf // Ein großer Moment setzt alles Licht selbst, am Tag machte er die Sonne aus
/** Große Momente, jeder einmal je Nacht. Der größte steht nicht hier: Die Jalousien gehören dem Lichtbuch. */
export const GROSS_SUNRISE = [
  { name: 'Nur die Theke', wann: ['groove', 'klein'], von: .12, bis: .40, takte: 8, geht: NACHTS, licht: g => g.rolle === 'theke' ? [1, .75, [1, .95, .88]] : g.rolle === 'birne' || g.rolle === 'regal' || g.rolle === 'ritzen' || g.rolle === 'pult' || g.rolle === 'not' ? 1 : 0 },
  { name: 'Ein Quader leuchtet', wann: ['break'], bleibt: ['break'], sofort: true, von: .15, bis: .70, takte: 8, geht: NACHTS, licht: g => g.name === 'decke_b2' ? [1, .9, [1, .78, .50]] : g.rolle === 'birne' || g.rolle === 'ritzen' || g.rolle === 'pult' || g.rolle === 'not' ? 1 : 0 },
  { name: 'Alles eine Farbe', wann: ['groove', 'rollen'], von: .30, bis: .75, takte: 8, geht: NACHTS, licht: (g, L, k) => g.rolle === 'decke' || g.rolle === 'rohr' ? [0, .8, k.z.haupt] : g.rolle === 'theke' || g.rolle === 'voll' ? [0, .25, k.z.haupt] : g.rolle === 'ritzen' || g.rolle === 'not' ? 1 : g.rolle === 'pult' ? .5 : 0 }
]

export const ZUEGE_SUNRISE = {
  zufall: 31, tafel: 7, lampen: LAMPEN, gross: GROSS_SUNRISE,
  kraft: (z, s) => s - (z.letzteNote ?? -99) < 5 ? 1 : z.moment === 'drop' ? 3 : 5,
  liste: { ankommen: [GROOVE[7], GROOVE[4]], groove: GROOVE, klein: [GROOVE[4], GROOVE[7], GROOVE[0]], uebergang: [GROOVE[0], GROOVE[1]], break: BREAK, aufbau: AUFBAU, rollen: ROLLEN, ausklang: [GROOVE[7]], extra: EXTRA },
  /** r: 0 die vorderen Paare über dem Pult, 1 die mittleren, 2 das hinterste. */
  koepfe: K => ({ r: K.tiefe < 5.6 ? 0 : K.tiefe < 9 ? 1 : 2, fein: false }),
  ton: (L, z) => L.art === 'theke' ? [1, .95, .88] : L.art === 'pfeiler' ? [1, .66, .36] : L.art === 'decke' ? z.felder?.[L.nummer]?.farbe ?? z.haupt : L.r === 1 || L.art === 'rohr' && L.nummer ? z.neben : z.haupt,
  /** Am Tag und solange das Motiv klingt, halten die Abläufe still. */
  anteil: (z, s) => weich((s - (z.letzteNote ?? -99) - 5) / 3) * (1 - weich((z.tag ?? 0) * 2)) * (z.gipfelBald && (z.moment === 'aufbau' || z.moment === 'halt') ? 0 : 1),
  dazu: z => 1 - weich((z.tag ?? 0) * 2)
}
