/**
 * Die Abläufe von Barn. Der Lichtmensch ist die Sonne, die Lampen sind müde: Alles bewegt sich halb so schnell wie in den anderen Räumen, nichts blitzt, und auf die Kick antwortet nur ein Hauch.
 * Himmel und Sonne gehören dem Tag und bleiben unberührt. Vier Strahler hängen in den Bäumen, dazu Lampions, zwei Birnenketten, die Laterne und ein Rest Neon.
 */
import { weich, rund, fleck, pendel, fenster, rest } from './zuege.js'

const l = (x, q, art, platz, mehr) => ({ x, q, art, platz, ...mehr })
const LAMPEN = [
  [/^lichterkette_2/, l(-.7, .3, 'kette', 0, { fein: true })], [/^lampions/, l(0, .5, 'lampion', 1)], [/^lichterkette_1/, l(.7, .3, 'kette', 2, { fein: true })], [/^laterne/, l(.4, .9, 'laterne', 3)], [/^neon_rest/, l(.8, .7, 'neon', 4, { tau: 1 })]
]
const N = 5, nah = (i, x, n, breit) => { let d = Math.abs(rest(x, n) - i); d = Math.min(d, n - d); return fleck(d, breit) }
/** Strahl im Laub: dreh zählt zur Mitte hin, neig bleibt zwischen .3 und .9, darunter läge er auf der Tafel. */
const strahl = (K, dreh, neig, mehr) => ({ dreh: dreh * K.sg, neig: -Math.min(.9, Math.max(.3, neig)), ...mehr })

const GROOVE = [
  { name: 'Von Birne zu Birne', takte: 16, bild(L, k) { const h = nah(L.platz, k.b / 8, N, 1.05); return [.35 + 1.5 * h, .30 * h] } },
  { name: 'Zwei Ketten antworten sich', takte: 16, bild(L, k) { const a = rund(k.b / 16); return L.art === 'kette' ? [.3 + 1.3 * (L.x < 0 ? a : 1 - a), .28 * (L.x < 0 ? a : 1 - a)] : .55 }, strahl: (K, k) => strahl(K, .12, .55, { an: .4 + 1.0 * (K.links ? rund(k.b / 16) : 1 - rund(k.b / 16)) }) },
  { name: 'Die Strahlen öffnen sich', takte: 16, bild: () => .7, strahl(K, k) { const auf = weich(pendel(k.b / 32)); return strahl(K, .30 - .75 * auf, .62 - .18 * auf, { an: 1, dazu: .28 }) } },
  { name: 'Einer nach dem andern', takte: 16, bild: L => L.art === 'laterne' ? 1.2 : .6, strahl(K, k) { const h = nah(K.rang, k.b / 8, 4, 1.1); return strahl(K, .10, .50, { an: .15 + h, dazu: .45 * h }) } },
  { name: 'Lampions atmen', takte: 16, bild(L, k) { const a = rund(k.b / 16 + .5); return L.art === 'lampion' ? [.4 + 1.6 * a, .45 * a] : L.art === 'laterne' ? 1.1 - .5 * a : .5 }, strahl: K => strahl(K, .1, .6, { an: .35 }) }
]
const BREAK = [
  { name: 'Nur die Laterne', takte: 16, bild: (L, k) => L.art === 'laterne' ? [1.2, .15 + .10 * k.m.stimme] : .2 },
  { name: 'Ein Strahl dreht sich im Dunst', takte: 16, bild: L => L.art === 'laterne' ? .8 : .45, strahl: (K, k) => K.rang === 1 ? strahl(K, .45 * Math.sin(k.b * Math.PI / 24), .55, { an: 0, dazu: .55 }) : { an: 0 } }
]
const AUFBAU = [
  { name: 'Birne für Birne aus', takte: 16, bild(L, k) { const da = 1 - weich((k.z.fortschritt * 1.15 - L.platz / N) / .15); return [da * 1.4, .2 * da] } },
  { name: 'Die Strahlen legen sich zusammen', takte: 16, bild: (L, k) => 1 - .6 * k.z.fortschritt, strahl(K, k) { const f = weich(k.z.fortschritt); return strahl(K, -.45 * (1 - f) + .22 * f, .45 + .3 * f, { an: .8, dazu: .4 * f }) } }
]
const DROP = [
  { name: 'Kranz um die Sonne', takte: 16, bild: () => 1, strahl: K => strahl(K, -.35 - .35 * K.o, .34, { an: 1.4 }) },
  { name: 'Tor aus Licht', takte: 16, bild: L => L.art === 'lampion' ? 1.3 : .8, strahl: K => strahl(K, K.o > .7 ? .04 : .5, K.o > .7 ? .40 : .62, { an: 1.4 }) }
]
const ROLLEN = [
  { name: 'Alle pendeln', takte: 16, bild(L, k) { const h = fleck(L.x - .9 * Math.sin(k.b * Math.PI / 16), .9); return [.5 + .8 * h, .15 * h] }, strahl: (K, k) => ({ an: 1.2, dazu: .15, dreh: .40 * Math.sin(k.b * Math.PI / 16), neig: -.50 }) },
  { name: 'Laterne ruft, Birnen antworten', takte: 16, bild(L, k) { const x = rest(k.b, 16), a = fenster(x, 0, 6, 2) + fenster(x, 16, 22, 2); return L.art === 'laterne' ? [.5 + a, .12 * a] : [.4 + 1.0 * fenster(x, 6, 14, 2), .24 * fenster(x, 6, 14, 2)] }, strahl: K => strahl(K, .1, .6, { an: .5 }) },
  { name: 'Schere im Laub', takte: 16, bild: () => .7, strahl: (K, k) => strahl(K, (K.vor < 0 ? 1 : -1) * .5 * Math.cos(k.b * Math.PI / 16), .52, { an: 1.3, dazu: .2 }) },
  { name: 'Ein Hauch auf der Kick', takte: 16, bild: (L, k) => L.art === 'kette' ? .7 + .35 * k.m.kick : L.art === 'lampion' ? .8 + .3 * k.m.bass : .8, strahl: K => strahl(K, -.15, .45, { an: .9 }) }
]
const EXTRA = [{ name: 'Ehrenrunde', takte: 8, bild(L, k) { const da = weich((k.b - L.platz * 2.5) / 2); return [.35 + 1.4 * da, .30 * da] }, strahl(K, k) { const da = weich((k.b - 10 - K.rang * 1.5) / 2); return strahl(K, .3 - .8 * weich((k.b - 16) / 8), .5, { an: 1, dazu: .5 * da }) } }]

const TAG = ['blau', 'rosa', 'gold', 'sonne', 'himmel', 'tagsonne']
/** Einmal am Morgen gehen alle Lampen aus, und es bleibt hell: Die Nacht ist vorbei. Nach sechzehn Takten geht die Kette wieder an. */
export const GROSS_BARN = [{ name: 'Nur der Tag', wann: ['groove', 'rollen'], von: .30, bis: .90, takte: 16, geht: z => !(z.lampenAus > .5) && !(z.neu > .1), licht: g => TAG.includes(g.rolle) ? 1 : g.rolle === 'pult' ? .6 : 0 }]

export const ZUEGE_BARN = {
  gross: GROSS_BARN,
  zufall: 9, tafel: 5, lampen: LAMPEN, liste: { groove: GROOVE, klein: [GROOVE[4], GROOVE[0]], uebergang: [GROOVE[1]], break: BREAK, aufbau: AUFBAU, drop: DROP, rollen: ROLLEN, extra: EXTRA },
  koepfe: K => ({ fein: false }),
  ton: (L, z) => L.art === 'lampion' ? [1, .60, .30] : L.art === 'laterne' || L.art == null ? [1, .95, .88] : [1, .80, .52],
  /** Sind die Lampen aus, weil der letzte Drop kommt oder die Sonne steht, geht keine wieder an. Solange die Töne des Spielers im Dunst stehen, hält der Ablauf still. */
  anteil(z, s) { const n = z.atem?.at(-1); return (1 - .75 * (z.lampenAus ?? 0)) * (n && (z.moment === 'drop' || z.moment === 'rollen') ? weich((s - n.schlag - 4) / 4) : 1) * (z.moment === 'aufbau' && z.art === 'treibend' ? 1 - .7 * z.fortschritt : 1) },
  dazu: z => (1 - (z.lampenAus ?? 0)) * (z.neu ? 1 - .7 * z.neu * (1 - z.uhr.lampen) : 1)
}
