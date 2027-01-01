/**
 * Die Abläufe der Gasse. Hier spielen die Läden: Schilder, Fenster, Laternen und die Neonreihen über der Gasse geben sich das Licht weiter wie Nachbarn, die sich etwas zurufen.
 * Mond und Fisch hängen über der Tafel und halten still, Sonne und Himmel gehören dem Abend. Das rote Schild springt nie (tau).
 */
import { F } from './farben.js'
import { weich, rund, fleck, pendel, klang, fenster, rest } from './zuege.js'

const l = (x, q, h, art, mehr) => ({ x, q, h, art, ...mehr }) // h: 0 Boden bis 1 über der Gasse
const LAMPEN = [
  [/^schild_tee/, l(-1, .1, .45, 'schild', { nr: 0 })], [/^schild_nudeln/, l(1, .1, .45, 'schild', { nr: 1 })], [/^schild_pfeil/, l(-1, .5, .5, 'schild', { nr: 2 })], [/^schild_schluessel/, l(1, .2, .5, 'schild', { nr: 3 })],
  [/^schild_bad/, l(-1, .7, .5, 'schild', { nr: 4 })], [/^schild_offen/, l(1, .5, .45, 'schild', { nr: 5, tau: .6 })], [/^schild_ente/, l(-1, .85, .5, 'schild', { nr: 6 })], [/^schild_teigtaschen/, l(1, .7, .5, 'schild', { nr: 7 })], [/^schild_schuhe/, l(1, .85, .5, 'schild', { nr: 8 })],
  [/^fenster_links/, l(-.9, .4, .2, 'fenster')], [/^fenster_rechts/, l(.9, .4, .2, 'fenster')], [/^laternen_vorn/, l(0, .2, .65, 'laterne')], [/^laternen/, l(0, .8, .65, 'laterne')], [/^lichterkette/, l(0, .5, .85, 'kette', { fein: true })], [/^lampions/, l(0, .6, .8, 'lampion', { fein: true })],
  [/^neon_oben_1/, l(0, 0, 1, 'neon')], [/^neon_oben_2/, l(0, .33, 1, 'neon')], [/^neon_oben_3/, l(0, .66, 1, 'neon')], [/^neon_oben_4/, l(0, 1, 1, 'neon')]
]
const SCHILDER = 9, warm = a => a === 'fenster' || a === 'laterne' || a === 'kette' || a === 'lampion'
/** Wie nah Lampe nr an der Stelle x im Kreis von n ist, 1 genau dran. breit: halbe Breite in Lampen. */
const reihum = (nr, x, n, breit) => { let d = Math.abs(rest(x, n) - nr); d = Math.min(d, n - d); return fleck(d, breit) }

const GROOVE = [
  { name: 'Die Gasse hinunter', takte: 8, bild(L, k) { const h = fleck(L.q - (rest(k.b, 8) / 8 * 1.7 - .3), .40); return [.25 + 1.7 * h, .30 * h] }, strahl(K, k) { return { dazu: .45 * fleck((K.tiefe - 6.8) / 7.6 - (rest(k.b, 8) / 8 * 1.7 - .3), .4), dreh: .10 * K.sg, neig: -.32 } } },
  { name: 'Über die Straße', takte: 8, bild(L, k) { return L.art === 'schild' ? [.10 + 2.0 * reihum(L.nr, k.b / 2, SCHILDER, 1.1), .55 * reihum(L.nr, k.b / 2, SCHILDER, 1.1)] : L.art === 'neon' ? .35 : .6 } },
  { name: 'Links fragt, rechts antwortet', takte: 8, bild(L, k) { const x = rest(k.b, 8), li = fenster(x, 0, 4, .8) + fenster(x, 8, 12, .8), re = fenster(x, 4, 8, 1.2); return !L.x ? .40 : L.x < 0 ? [.12 + 1.7 * li * (.5 + .5 * k.m.kick), .34 * li] : [.12 + 1.7 * re, .34 * re * (.6 + .4 * k.m.stimme)] }, strahl(K, k) { const x = rest(k.b, 8), an = K.links ? fenster(x, 0, 4, .8) + fenster(x, 8, 12, .8) : fenster(x, 4, 8, 1.2); return { dazu: .5 * an, dreh: K.sg * .5, neig: -.30 } } },
  { name: 'Ein Laden hat auf', takte: 8, bild(L, k) { const n = rest(Math.floor(k.b / 8), 4), dran = [0, 7, 2, 8][n], x = rest(k.b, 8), an = fenster(x, .2, 7.6, 1.2); if (L.art === 'schild') return L.nr === dran ? [2.2, .85 * an] : .10; if (L.art === 'fenster') return (L.x < 0) === (dran % 2 === 0 && dran !== 8) ? [1.6, .25 * an] : .25; return .28 } },
  { name: 'Glühlicht gegen Neon', takte: 8, bild(L, k) { const a = weich(rund(k.b / 16) * 1.3 - .15); return warm(L.art) ? [.18 + 1.6 * a, .20 * a] : [.10 + 1.7 * (1 - a), (L.art === 'neon' ? .16 : .30) * (1 - a)] } },
  { name: 'Fächer', takte: 8, bild(L, k) { return L.art === 'neon' ? .45 + .4 * k.m.kick : .45 }, strahl(K, k) { const auf = weich(pendel(k.b / 16)); return { dazu: .60, dreh: -K.sg * K.o * (.05 + .75 * auf), neig: -.26 - .14 * auf } } },
  { name: 'Vom Fenster bis zum Neon', takte: 8, bild(L, k) { const h = fleck(L.h - (rest(k.b, 8) / 8 * 1.5 - .1), .34); return [.22 + 1.8 * h, .32 * h] } },
  { name: 'Jeder sein Instrument', takte: 8, bild(L, k) { const m = k.m; return L.art === 'laterne' ? .25 + 1.5 * m.kick : L.art === 'kette' || L.art === 'lampion' ? .45 + .40 * m.hihat : L.art === 'fenster' ? [.3 + 1.6 * m.stimme, .12 * m.stimme] : L.art === 'neon' ? .2 + 1.6 * m.bass * (L.q < .5 ? 1 : .4) : L.nr % 2 ? .3 + 1.5 * m.klatsche : .35 } }
]
const BREAK = [
  { name: 'Licht hinter den Fenstern', takte: 8, bild(L, k) { const a = rund(k.b / 16 + (L.x < 0 ? .5 : 0)); return L.art === 'fenster' ? [1, .42 * a * (.55 + .6 * k.m.stimme)] : L.art === 'laterne' && L.q > .5 ? [1, .10] : .25 }, strahl: () => ({ an: .2 }) },
  { name: 'Die Kette glimmt', takte: 8, bild(L, k) { return L.art === 'kette' || L.art === 'lampion' ? [1, .20 + .34 * rund(k.b / 8)] : L.art === 'neon' ? [1, .10 * fleck(L.q - pendel(k.b / 32), .4)] : .2 }, strahl: () => ({ an: 0 }) },
  { name: 'Zwei suchen sich', takte: 8, bild: () => .5, strahl(K, k) { const er = K.rang === 0 || K.rang === K.n - 1; return er ? { an: 0, dazu: .95, dreh: K.sg * (.42 + .55 * Math.sin(k.b * Math.PI / 16)), neig: -.34 - .10 * Math.sin(k.b * Math.PI / 11) } : { an: 0 } } }
]
const stufe = f => f < .4 ? 4 : f < .75 ? 2 : 1
const AUFBAU = [
  { name: 'Verdichten', takte: 16, bild(L, k) { const f = k.z.fortschritt, d = stufe(f), h = klang(rest(k.b, d), d * .8); return L.art === 'schild' ? [.3 + h, .30 * h * (.3 + .7 * f)] : L.art === 'neon' ? [.4 + h, .24 * h * f] : .5 } },
  { name: 'Laden um Laden macht zu', takte: 16, bild(L, k) { const f = k.z.fortschritt, da = 1 - weich((f * 1.2 - (L.art === 'schild' ? L.nr / SCHILDER : L.q)) / .08); return L.art === 'schild' ? [da, .50 * da] : L.art === 'neon' ? [1, .30 * weich(f * 1.3 - .3) * (L.q > .8 ? 1 : 0)] : da * .8 } },
  { name: 'Sog in die Tiefe', takte: 16, bild(L, k) { const f = k.z.fortschritt, h = fleck(L.q - (rest(k.b, f < .6 ? 4 : 2) / (f < .6 ? 4 : 2) * 1.6 - .2), .42), da = 1 - weich((f * 1.15 - L.q) / .25); return [da * (.3 + 1.2 * h), da * .28 * h] }, strahl(K, k) { return { an: .4, dazu: .5 * k.z.fortschritt, dreh: .04 * K.sg, neig: -.24 } } }
]
const DROP = [ // greifen erst vier Schläge nach der Eins, dann bleibt das Bild stehen
  { name: 'Krone', takte: 8, bild: L => L.art === 'neon' ? .8 : 1, strahl: K => ({ an: 1.2, dreh: -K.sg * (.12 + .70 * K.o), neig: -.24 }) },
  { name: 'Wand gegen Wand', takte: 8, bild(L, k) { const x = rest(k.b, 8), li = fenster(x, 0, 4, .8) + fenster(x, 8, 12, .8); return !L.x ? .7 : L.x < 0 ? .15 + 1.3 * li : .15 + 1.3 * (1 - li) }, strahl(K, k) { const x = rest(k.b, 8), li = fenster(x, 0, 4, .8) + fenster(x, 8, 12, .8); return { an: K.links ? .2 + li : 1.2 - li, dreh: .45 * K.sg, neig: -.32 } } },
  { name: 'Neon Reihe für Reihe', takte: 8, bild(L, k) { return L.art === 'neon' ? .25 + 1.3 * reihum(Math.round(L.q * 3), k.b, 4, 1.1) : .75 }, strahl: K => ({ an: .7, dreh: .15 * K.sg, neig: -.45 }) }
]
const ROLLEN = [
  { name: 'Jagd durch die Läden', takte: 8, bild(L, k) { const h = L.art === 'schild' ? reihum(L.nr, k.b, SCHILDER, 1.3) : 0; return L.art === 'schild' ? [.15 + 1.5 * h, .40 * h] : .55 } },
  { name: 'Schere', takte: 8, bild: L => L.art === 'neon' ? .5 : .7, strahl(K, k) { return { an: 1.5, dreh: (K.i % 2 ? 1 : -1) * .75 * Math.cos(k.b * Math.PI / 8), neig: -.32 } } },
  { name: 'Alle pendeln', takte: 8, bild(L, k) { const h = fleck(L.x - 1.1 * Math.sin(k.b * Math.PI / 8), .95); return L.x ? [.15 + 1.5 * h, .25 * h] : .55 }, strahl(K, k) { return { an: 1.3, dreh: .62 * Math.sin(k.b * Math.PI / 8), neig: -.28 } } },
  { name: 'Kick gegen Hi-Hat', takte: 8, bild(L, k) { const m = k.m; return L.art === 'neon' ? .2 + 1.4 * m.kick : L.art === 'laterne' ? .3 + 1.2 * m.bass : L.fein ? .45 + .40 * m.hihat : L.art === 'fenster' ? .3 + 1.3 * m.stimme : .35 + .9 * m.klatsche }, strahl(K, k) { return { an: K.vor < 0 ? .3 + 1.2 * k.m.kick : .6, dreh: .28 * K.sg, neig: -.40 } } },
  { name: 'Treppe in die Tiefe', takte: 8, bild(L, k) { const x = rest(k.b, 4), da = weich((x - L.q * 2.6) / .35) * (1 - weich((x - 3.4) / .6)); return [.15 + 1.35 * da, L.art === 'schild' ? .30 * da : 0] }, strahl: () => ({ an: .5 }) },
  { name: 'Einmal rund um die Gasse', takte: 8, bild(L, k) { if (!L.x) return .4; const ort = L.x < 0 ? L.q : 2 - L.q, h = reihum(ort, k.b / 4, 2, .5); return [.12 + 1.6 * h, .42 * h] }, strahl(K, k) { return { an: .8, dreh: .5 * Math.sin(k.b * Math.PI / 4 + K.rang * .6), neig: -.34 } } }
]
const EXTRA = [{ // acht Takte: Schild für Schild an, dann der Fächer, dann alles
  name: 'Ehrenrunde', takte: 8,
  bild(L, k) { const b = k.b, da = L.art === 'schild' ? weich((b - L.nr * .8) / .8) : L.art === 'neon' ? weich((b - 8 - L.q * 4) / 1) : weich((b - 14) / 2); return [.2 + 1.3 * da, (L.art === 'schild' ? .55 : .20) * da] },
  strahl(K, k) { const b = k.b, auf = weich((b - 8) / 4), dreht = weich((b - 14) / 3); return { an: 1, dazu: .9 * auf, dreh: -K.sg * K.o * .75 * auf * (1 - dreht) + .6 * Math.sin((b - 14) * Math.PI / 8) * (K.i % 2 ? 1 : -1) * dreht, neig: -.30 } }
}]

/** Wohin ein Kopf schauen muss, damit sein Strahl den Punkt [x, Tiefe, Höhe] trifft. */
const zielt = (K, [x, y, z]) => { const dx = x - K.ort[0], dy = (K.ort[1] - y) * K.vor; return { dreh: Math.atan2(dx, dy), neig: Math.atan2(z - K.ort[2], Math.hypot(dx, dy)) } }
const TUERKIS = [.12, .82, 1], ABENDROT = [1, .46, .30], KUGEL = [.06, 6.15, 3.93]
/** Fünf große Momente, jeder höchstens einmal je Nacht (gross.js). Der sechste ist der Gipfel im Lichtbuch: Laden um Laden geht alles an. */
export const GROSS_KSTREET = [
  { name: 'Nur die Kugel', wann: ['break'], von: .20, bis: .75, takte: 8, sofort: true, // Die Gasse ist aus. Zwei schmale Strahlen treffen die Kugel, ihre Punkte sind das einzige Licht auf den Leuten
    licht: (g, L, k) => g.rolle === 'kugellicht' ? [0, .50 + .12 * rund(k.b / 16), F.weiss] : g.rolle === 'nacht' ? .5 : g.rolle === 'abend' ? .12 : g.rolle === 'pult' ? .35 : 0,
    strahl: K => K.tiefe < 7 && K.o > .8 ? { ...zielt(K, KUGEL), kegel: 1.2, staerke: 3, farbe: F.weiss } : null, kugel: () => 1, kugelfarbe: F.weiss, nebel: () => .55 },
  { name: 'Ein einziger Strahl', wann: ['groove', 'klein'], von: .30, bis: .90, takte: 8, // Ein weißer Schacht fällt hinter der Tafel in die Menge und geht in 32 Schlägen einmal durch sie hindurch
    licht: g => g.rolle === 'nacht' ? .4 : g.rolle === 'abend' ? .10 : g.rolle === 'pult' ? .4 : 0,
    strahl: (K, k) => K.tiefe < 7 && K.rang === (K.n >> 1) ? { ...zielt(K, [-2.4 + 4.8 * weich(k.p), 8.4, 1.2]), kegel: 4.5, staerke: 5, farbe: F.weiss } : null, kugel: () => 0, nebel: () => .7 },
  { name: 'Die Farbe kippt', wann: ['drop'], bleibt: ['drop', 'rollen'], von: .35, bis: 1, takte: 16, sofort: true, mitDropweg: true, geht: z => !(z.gipfelAb >= 0), // Der ganze Drop in einer Farbe. Nach acht Takten kippt sie auf der Eins in die andere
    licht: (g, L, k) => g.rolle === 'pult' || g.rolle === 'nacht' ? 1 : { um: k.b < 32 ? TUERKIS : ABENDROT }, strahl: (K, k) => ({ um: k.b < 32 ? TUERKIS : ABENDROT }) },
  { name: 'Das Gebälk läuft', wann: ['groove', 'rollen'], von: .45, bis: 1, takte: 16, // Nur was unter der Decke hängt: Reihe für Reihe von hinten nach vorn, nach acht Takten doppelt so schnell
    licht(g, L, k) { if (g.rolle === 'nacht') return .4; if (g.rolle === 'pult') return .5; if (!(L?.h > .75)) return g.rolle === 'schild' || g.rolle === 'fenster' ? .06 : 0; const t = k.b < 32 ? 8 : 4, h = fleck(L.q - (1.25 - 1.5 * rest(k.b, t) / t), .42); return [0, (L.art === 'neon' ? .95 : .35) * h] } },
  { name: 'Nur noch die Fenster', wann: ['groove', 'klein', 'uebergang'], von: .62, bis: 1, takte: 8, // Vier Uhr früh: Alles ist aus, hinter den Scheiben brennt noch Licht, zwei Läden haben offen. Die Leute stehen als Schatten davor
    licht: (g, L, k) => g.rolle === 'fenster' ? [.15, .40 + .08 * k.m.stimme] : L?.art === 'schild' && (L.nr === 5 || L.nr === 6) ? [0, .17] : g.rolle === 'nacht' ? .75 : g.rolle === 'ketten' ? .08 : g.rolle === 'pult' ? .4 : 0, kugel: () => 0, nebel: () => .5 }
]

export const ZUEGE_KSTREET = {
  gross: GROSS_KSTREET,
  /** Quer zum Blick streut der Dunst wenig: Mit 1 sieht man keinen Strahl, mit 6 liegt ein rosa Band über der Tafel. */
  kraft: z => z.moment === 'drop' ? 1.6 + 2.6 * (z.tief ?? 0) : z.moment === 'rollen' ? 2.6 + 1.4 * (z.tief ?? 0) : 2.6,
  zufall: 5, tafel: 5, lampen: LAMPEN, liste: { groove: GROOVE, klein: [GROOVE[3], GROOVE[4], GROOVE[6]], uebergang: [GROOVE[0], GROOVE[4]], break: BREAK, aufbau: AUFBAU, drop: DROP, rollen: ROLLEN, extra: EXTRA },
  koepfe: K => ({ fein: K.vor > 0 }),
  /** Ein Schild leuchtet immer in seiner eigenen Farbe, die Neonreihen in der Farbwelt der Platte. */
  ton: (L, z) => L.art === 'schild' ? z.farben[L.i] : L.art === 'neon' || L.art == null ? z.neonNun : F.gluehbirne,
  /** Im Gipfel geht Laden um Laden alles an und bleibt an, und solange das Motiv klingt, gehört das Licht ihm. Bei Tag trägt die Sonne, dann hält sich das Neon zurück. */
  anteil(z, s) { const oben = z.gipfelAb >= 0 ? s - z.gipfelAb : 1e3; return weich((oben - 60) / 8) * (1 - (z.spielt ?? 0)) * (.55 + .45 * weich(z.nacht * 2)) }
}
