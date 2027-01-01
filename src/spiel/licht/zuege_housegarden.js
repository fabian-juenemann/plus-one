/**
 * Die Abläufe des House Gardens. Ein Wohnzimmer hat keinen Lichtmenschen, hier geht jemand herum und macht Lampen an und aus. Nichts blitzt, alles schwillt.
 * Das Fenster (Laterne, Blau, Sonne) gehört der Tageszeit und bleibt unberührt. Die bunten Scheiben leuchten nur, wenn es draußen hell wird (z.scheibenTag aus housegarden.js, 0 nachts, 1 bei Tag), nachts kommt das Licht von der Decke. Kein Kegel darf die Tafel treffen (5 m vor uns, 2,3 bis 3,1 m hoch), darum neigen sich die Strahler immer steil.
 * Die rote Scheibe schwillt nur (tau), Wand und Balken bremst zuege.js, solange sie rot sind.
 */
import { F } from './farben.js'
import { weich, rund, fleck, pendel, fenster, rest } from './zuege.js'

const l = (x, q, h, art, mehr) => ({ x, q, h, art, ...mehr }) // h: 0 Boden bis 1 Decke. platz: Reihenfolge, wenn jemand durchs Zimmer geht
const LAMPEN = [
  ...['rot', 'gelb', 'gruen', 'blau'].map((f, k) => [new RegExp(`^scheiben_${f}`), l(-.7, .5, .6, 'scheibe', { k, tau: k ? 0 : 1 })]),
  [/^fransenlampe/, l(.8, .2, .35, 'fransen', { platz: 0 })], [/^stehlampen/, l(.8, .7, .4, 'lampe', { platz: 1 })], [/^bar/, l(.7, .8, .35, 'bar', { platz: 2 })], [/^pflanzen_hinten/, l(0, 1, .3, 'pflanzen', { platz: 3 })],
  [/^kronleuchter/, l(0, .5, 1, 'leuchter', { platz: 4 })], [/^ente/, l(-.6, .7, .2, 'ente', { platz: 5 })], [/^pflanzen_links/, l(-1, .3, .3, 'pflanzen', { platz: 6 })], [/^lichterkette_1/, l(-.5, .4, .85, 'kette', { platz: 7, fein: true })],
  [/^lichterkette_2/, l(.5, .4, .85, 'kette', { fein: true })], [/^pflanzen_rechts/, l(1, .3, .3, 'pflanzen')], [/^popcorn/, l(.6, .6, .3, 'klein')], [/^aquarium/, l(.8, .6, .35, 'aquarium')],
  [/^pailletten/, l(.6, .6, .6, 'pailletten', { fein: true })], [/^roehren/, l(.5, .7, .8, 'roehren')], [/^wand/, l(0, .7, .6, 'wand')], [/^balken/, l(0, .4, 1, 'balken')], [/^spots_links/, l(-.4, .3, .1, 'fluter')], [/^spots_rechts/, l(.4, .3, .1, 'fluter')], [/^gegenlicht/, l(0, 1.1, .5, 'gegen')]
]
const nacht = z => 1 - (z.scheibenTag ?? 1)
const RUNDE = 8, gluehend = a => a === 'leuchter' || a === 'fransen' || a === 'lampe' || a === 'bar' || a === 'kette'
const nah = (i, x, n, breit) => { let d = Math.abs(rest(x, n) - i); d = Math.min(d, n - d); return fleck(d, breit) }
/** Ein Kegel, der um die eigene Mitte schwenkt. aus: Ausschlag, tief: 0 flach bis 1 steil, beides so begrenzt, dass die Tafel frei bleibt. */
const kegel = (K, dreh, tief, mehr) => ({ dreh: K.mitte + dreh, neig: (K.vor < 0 ? -1.02 : -1.20) - .14 * tief, ...mehr })

const GROOVE = [
  { name: 'Jemand geht durchs Zimmer', takte: 8, bild(L, k) { const h = L.platz == null ? 0 : nah(L.platz, k.b / 4, RUNDE, 1.05); return [.30 + 1.6 * h, .34 * h] }, strahl: (K, k) => kegel(K, 0, 0, { an: .6 }) },
  { name: 'Scheibe für Scheibe', takte: 8, bild(L, k) { const h = L.art === 'scheibe' ? nah(L.k, k.b / 4, 4, 1.05) : 0; return L.art === 'scheibe' ? [.15 + 1.6 * h, .55 * h] : L.art === 'balken' ? .7 + .6 * nacht(k.z) * nah(1, k.b / 4, 2, 1.05) : (gluehend(L.art) ? .55 : .7) + .3 * nacht(k.z) }, strahl: (K, k) => kegel(K, .20 * Math.sin(k.b * Math.PI / 16 + K.rang), 0, { an: .4 + .8 * nacht(k.z) }) },
  { name: 'Pflanzen fragen, Lampen antworten', takte: 8, bild(L, k) { const x = rest(k.b, 16), a = fenster(x, 0, 8, 2) + fenster(x, 16, 24, 2); return L.art === 'pflanzen' || L.art === 'scheibe' ? [.25 + 1.5 * a, .28 * a] : gluehend(L.art) ? [.25 + 1.3 * (1 - a), .16 * (1 - a)] : .6 } },
  { name: 'Das Zimmer atmet', takte: 8, bild(L, k) { const a = rund(k.b / 16 + .5); return L.art === 'scheibe' ? .3 + 1.2 * (1 - a) : [.35 + 1.15 * a, .10 * a] }, strahl: (K, k) => kegel(K, .18 * K.x * rund(k.b / 16), rund(k.b / 16), { an: .4 + 1.2 * rund(k.b / 16 + .5) }) },
  { name: 'Vom Boden zur Decke', takte: 8, bild(L, k) { const h = fleck(L.h - (rest(k.b, 16) / 16 * 1.5 - .2), .38); return [.30 + 1.5 * h, .30 * h] } },
  { name: 'Kegel wandern', takte: 8, bild: L => gluehend(L.art) ? .5 : .55, strahl(K, k) { const h = fleck(K.rang - (pendel(k.b / 32) * (K.n + 1) - 1), 1.6); return kegel(K, .30 * Math.sin(k.b * Math.PI / 8 + K.rang), h, { an: .15, dazu: .55 * h }) } },
  { name: 'Wind im Grün', takte: 8, bild(L, k) { const h = fleck(L.x + 1.3 * Math.cos(k.b * Math.PI / 12), .9); return L.art === 'pflanzen' ? [.4 + 1.8 * h, .60 * h] : L.art === 'scheibe' ? .7 : .45 }, strahl: (K, k) => kegel(K, .12 * Math.sin(k.b * Math.PI / 12), 0, { an: .4 }) },
  { name: 'Jeder sein Instrument', takte: 8, bild(L, k) { const m = k.m; return L.art === 'fluter' ? .4 + .9 * m.kick : L.art === 'leuchter' || L.art === 'balken' ? .6 + .5 * m.bass : L.art === 'pailletten' ? [.3 + 1.6 * m.hihat, .10 * m.hihat] : L.art === 'scheibe' ? [.3 + 1.0 * m.stimme, .25 * m.stimme] : L.art === 'roehren' ? .4 + .9 * m.klatsche : L.art === 'kette' ? .5 + .6 * m.hihat : .6 } }
]
const BREAK = [
  { name: 'Nur die Fransenlampe', takte: 8, bild(L, k) { return L.art === 'fransen' ? [1, .12 + .20 * k.m.stimme] : L.art === 'scheibe' ? .4 : .25 }, strahl: () => ({ an: .1 }) },
  { name: 'Grün hinter Glas', takte: 8, bild(L, k) { const a = rund(k.b / 16 + (L.x < 0 ? 0 : .5)); return L.art === 'pflanzen' ? [1, .42 * a] : L.art === 'aquarium' ? [1.6, .25] : L.art === 'fransen' ? .45 : .3 }, strahl: () => ({ an: .1 }) },
  { name: 'Ein Kegel sucht jemanden', takte: 8, bild: L => L.art === 'pailletten' ? [1, .14] : .5, strahl(K, k) { return K.rang === (K.n >> 1) ? kegel(K, .42 * Math.sin(k.b * Math.PI / 16), .5 + .5 * Math.sin(k.b * Math.PI / 12), { an: 0, dazu: .85, kegel: 8 }) : { an: 0 } } }
]
const stufe = f => f < .4 ? 8 : f < .75 ? 4 : 2
const AUFBAU = [
  { name: 'Lampe für Lampe aus', takte: 16, bild(L, k) { const n = L.platz ?? 3 + (L.k ?? 2), da = 1 - weich((k.z.fortschritt * 1.15 - n / RUNDE) / .12); return [da * 1.6, .34 * da] } },
  { name: 'Verdichten', takte: 16, bild(L, k) { const f = k.z.fortschritt, d = stufe(f), h = .5 - .5 * Math.cos(rest(k.b, d) / d * Math.PI * 2); return L.art === 'scheibe' ? (L.k ? [.6 + h, .30 * h * (.4 + .6 * f)] : 1) : L.art === 'fluter' ? [.6 + .8 * h, .12 * h * f] : 1 } },
  { name: 'Alles zieht ins Fenster', takte: 16, bild(L, k) { const f = k.z.fortschritt, da = 1 - weich((f * 1.3 - (1 - L.x) / 2) / .3); return L.art === 'scheibe' ? [1, (L.k ? .40 : .20) * weich(f * 1.2)] : L.art === 'balken' ? Math.max(da * (1 - .5 * f), .6 * nacht(k.z)) : da * (1 - .5 * f) }, strahl: (K, k) => kegel(K, -.35 * k.z.fortschritt, k.z.fortschritt, { an: .6 }) }
]
const DROP = [
  { name: 'Die Decke atmet', takte: 8, bild(L, k) { const a = rund(k.b / 8); return L.art === 'wand' ? .8 : L.art === 'balken' ? .5 + 1.2 * (1 - a) : L.art === 'fluter' ? .7 + .3 * a : 1 }, strahl: (K, k) => kegel(K, .20 * Math.sin(k.b * Math.PI / 8 + K.rang), 0, { an: 1 }) },
  { name: 'Die Kegel ziehen einen Kreis', takte: 8, bild: L => L.art === 'fluter' ? .7 : 1, strahl: (K, k) => kegel(K, .36 * Math.sin(k.b * Math.PI / 4 + K.rang * .9), .5 + .5 * Math.cos(k.b * Math.PI / 4 + K.rang * .9), { an: 1.9 }) },
  { name: 'Die Pailletten funkeln', takte: 8, bild(L, k) { return L.art === 'pailletten' ? [1.2 + .8 * k.m.hihat, .3] : L.art === 'gegen' ? 1.1 : L.art === 'wand' ? 1 : L.art === 'fluter' ? .6 : .8 }, strahl: (K, k) => kegel(K, .25 * K.x, 1, { an: .5 }) }
]
const ROLLEN = [
  { name: 'Farbe geht reihum', takte: 8, bild(L, k) { const h = L.art === 'scheibe' ? nah(L.k, k.b / 2, 4, 1.1) : 0; return L.art === 'scheibe' ? [.25 + 1.3 * h, .40 * h] : L.art === 'balken' ? .7 + .5 * nacht(k.z) * rund(k.b / 8) : L.art === 'wand' ? .65 : .7 }, strahl: (K, k) => kegel(K, .22 * Math.sin(k.b * Math.PI / 8 + K.rang), 0, { an: 1 + .5 * nacht(k.z) }) },
  { name: 'Links nach rechts und zurück', takte: 8, bild(L, k) { const h = fleck(L.x + 1.1 * Math.cos(k.b * Math.PI / 8), .95); return L.x ? [.25 + 1.35 * h, .28 * h] : .75 }, strahl: (K, k) => kegel(K, .30 * Math.sin(k.b * Math.PI / 8), 0, { an: .25 + 1.6 * fleck(K.x + Math.cos(k.b * Math.PI / 8), .8) }) },
  { name: 'Kegel im Gegentakt', takte: 8, bild: L => L.art === 'fluter' ? .5 : .8, strahl: (K, k) => kegel(K, (K.i % 2 ? 1 : -1) * .36 * Math.sin(k.b * Math.PI / 8), .5, { an: 1.8 }) },
  { name: 'Lampen tanzen mit', takte: 8, bild(L, k) { const m = k.m; return L.art === 'kette' ? .35 + (L.x < 0 ? .9 * m.kick : .9 * m.klatsche) : L.art === 'fransen' ? .8 + .4 * m.bass : L.art === 'pailletten' ? .4 + 1.3 * m.hihat : L.art === 'fluter' ? .5 + .8 * m.kick : L.art === 'pflanzen' ? [.5 + m.stimme, .15 * m.stimme] : .8 } },
  { name: 'Aus der Tiefe nach vorn', takte: 8, bild(L, k) { const h = fleck(L.q - (1.25 - rest(k.b, 8) / 8 * 1.6), .42); return [.35 + 1.4 * h, .30 * h] } },
  { name: 'Unten dunkel, oben Farbe', takte: 8, bild(L, k) { const a = weich(pendel(k.b / 32) * 1.4 - .2); return L.h > .55 ? .5 + 1.0 * a : 1.2 - .85 * a }, strahl: (K, k) => kegel(K, 0, 1, { an: 1.3 - 1.0 * weich(pendel(k.b / 32) * 1.4 - .2) }) }
]
const EXTRA = [{ // jemand macht acht Lampen nacheinander an, dann laufen die Scheiben, dann alles zusammen
  name: 'Ehrenrunde', takte: 8,
  bild(L, k) { const b = k.b, da = L.platz != null ? weich((b - L.platz * 1.2) / 1) : L.art === 'scheibe' ? weich((b - 10 - L.k * 1.5) / 1.5) : weich((b - 16) / 3), tanz = b > 18 ? .15 * Math.cos(b * Math.PI / 2 + L.nr) : 0; return [.25 + (1.35 + tanz) * da, .30 * da] },
  strahl: (K, k) => kegel(K, .34 * Math.sin(k.b * Math.PI / 8 + K.rang * .7), .5, { an: 1, dazu: .5 * weich((k.b - 14) / 4) })
}]

const DRAUSSEN = ['laterne', 'blau', 'gold', 'farbe']
/** Große Momente des House Gardens, jeder höchstens einmal je Nacht (gross.js). Hier macht jemand alle Lampen aus bis auf eine. */
export const GROSS_HOUSEGARDEN = [
  { name: 'Nur der Kronleuchter', wann: ['break'], von: .08, bis: .60, takte: 8, sofort: true, licht: (g, L, k) => L?.art === 'leuchter' ? [1.4, .10 + .03 * rund(k.b / 16)] : DRAUSSEN.includes(g.rolle) ? .30 : g.rolle === 'pult' ? .4 : 0 },
  { name: 'Das Aquarium', wann: ['groove', 'klein'], von: .22, bis: .70, takte: 8, blende: () => 1.35, licht: (g, L, k) => L?.art === 'aquarium' ? [.5, 2.6 + .35 * rund(k.b / 8), [.45, .86, 1]] : L?.art === 'bar' ? .30 : DRAUSSEN.includes(g.rolle) ? .45 : g.rolle === 'pult' ? .4 : 0 },
  { name: 'Nur das Fenster', wann: ['groove', 'rollen', 'uebergang'], von: .62, bis: 1, takte: 16, licht: g => DRAUSSEN.includes(g.rolle) ? 1.15 : g.rolle === 'pult' ? .5 : 0 } // Der Tag allein. Danach gehen drinnen alle Lampen wieder an
]

export const ZUEGE_HOUSEGARDEN = {
  gross: GROSS_HOUSEGARDEN,
  /** Mit 1 sieht man im Dunst keinen Kegel, mit 8 stehen sie im Drop zu hart im Raum. */
  kraft: z => z.moment === 'drop' || z.moment === 'rollen' ? 5 : 7,
  zufall: 3, lampen: LAMPEN, liste: { groove: GROOVE, klein: [GROOVE[3], GROOVE[0], GROOVE[6]], uebergang: [GROOVE[0], GROOVE[6]], break: BREAK, aufbau: AUFBAU, drop: DROP, rollen: ROLLEN, extra: EXTRA },
  koepfe: K => ({ mitte: Math.atan2(-K.x * 2.42, 4.2) }),
  ton: (L, z) => L.art === 'scheibe' ? GLAS[L.k] : L.art === 'pflanzen' ? GRUEN : L.art == null ? z.kegelton ?? F.gluehbirne : F.gluehbirne,
  lampe: (L, z) => L.art === 'scheibe' ? z.scheibenTag ?? 1 : 1,
  /** Die Töne des Spielers spielen auf den Lampen, solange sie klingen, hält der Ablauf still. Im treibenden Aufbau gehen die Lampen der Reihe nach aus, da darf keine wiederkommen. */
  dazu: z => z.moment === 'aufbau' && z.art === 'treibend' ? 0 : z.drin ?? 1,
  anteil(z, s) { const klingt = z.moment === 'drop' || z.moment === 'rollen' ? weich((s - z.motivSchlag - 5) / 4) : 1; return klingt * (z.moment === 'aufbau' && z.art === 'treibend' ? 1 - weich(z.fortschritt * 1.8) : 1) }
}
const GLAS = [[1, .28, .22], [1, .92, .78], [.92, 1, .86], [.84, .94, 1]], GRUEN = [.40, 1, .42]
