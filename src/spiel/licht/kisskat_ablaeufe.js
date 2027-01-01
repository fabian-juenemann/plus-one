/**
 * Die Lichtabläufe im KissKat, für ablauf.js. Es tragen immer nur wenige Lampen das Bild: die Fächer von der Decke, die gemalten Punkte, das Tuch.
 * Jeder Ablauf verteilt nur das Licht, das kisskat.js dem Moment gibt. Pult, Bildschirme und Tafel fasst keiner an: Der Text bleibt überall gleich gut lesbar.
 * Alles schwillt über mindestens einen halben Schlag, nichts springt. Die roten Stoffbahnen bleiben immer zu sehen und bewegen sich höchstens über zwei Takte.
 */
const klemm = x => x < 0 ? 0 : x > 1 ? 1 : x, weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }, rest = (x, n) => (x % n + n) % n
/** Ein runder Berg um 0, halbe Breite b. */
const berg = (d, b) => Math.abs(d) >= b ? 0 : .5 + .5 * Math.cos(Math.PI * d / b), ringweg = (d, n) => { d = rest(d, n); return Math.min(d, n - d) }
/** Auf nach `auf` Schlägen, steht, ab `zu` wieder zu. */
const offen = (b, ab, zu, auf = 1.5) => weich((b - ab) / auf) * (1 - weich((b - zu) / 2.5))

/** Ein Rundgang: von den Augen weit hinten links nach vorn, über die Decke nach rechts, das Tuch hinunter. */
export const RUNDE = ['bild_hinten', 'faecher_l1', 'faecher_l2', 'punkte_links', 'faecher_m1', 'punkte_mitte', 'faecher_m2', 'punkte_rechts', 'faecher_r1', 'faecher_r2', 'tuch_a', 'tuch_b', 'tuch_c']
const PLATZ = Object.fromEntries(RUNDE.map((n, i) => [n, i])), WEITE = RUNDE.length
/** Bilder, Punkte und Fächer: die Lampen, die der Spieler füllt */
const HAUPT = g => g.rolle === 'bild' || g.rolle === 'faecher'
/** Wie weit hinten eine Lampe sitzt, 0 am Pult, 5 auf der Bühne. */
const TIEFE = g => g.ort ?? { kern: 1, segel: 2, uv: 2, lauf: 4.5, leisten: 5, bar: 5, buehne: 5 }[g.rolle] ?? 2
const nur = (g, rollen, sonst) => rollen[g.rolle] ?? sonst
const vorn = i => i >= 10 // die zwei Strahler über dem Pult, die auf die Gäste zeigen
/** Was nicht dran ist, fällt fast ganz weg: Mit halbem Licht sieht das Auge keinen Unterschied, es stellt sich nach. */
const LEER = { flut: .30, segel: .7, buehne: .4, leisten: .5, lauf: .5, bar: .9, kern: .3 }

export const LISTE = {
  groove: [
    { name: 'reihum', takte: 16, bild: (g, k) => HAUPT(g) ? .10 + 1.8 * berg(ringweg(k.b / 4 - PLATZ[g.name], WEITE), 2.4) * (g.seite === 'm' ? 2 : 1) : nur(g, LEER, 1) }, // einmal rund um den Raum
    { name: 'farbwelle', takte: 8, bild: (g, k) => nur(g, { uv: 1, bar: 1, segel: 1, pult: 1, bildschirm: 1, tafel: 1 }) ?? .10 + 1.6 * (.5 + .5 * Math.cos(2 * Math.PI * (k.b / 8 - TIEFE(g) / 6))) ** 1.6 }, // vom Pult zur Bühne, alle zwei Takte eine
    { name: 'schere', takte: 8, bild: (g, k) => g.rolle === 'faecher' ? 1.5 : g.rolle === 'bild' ? .15 : nur(g, { ...LEER, flut: .18 }, 1), strahl: (i, n, k) => vorn(i) ? null : { an: 2.2, dreh: (i % 2 ? 1 : -1) * .85 * Math.cos(k.b * Math.PI / 16), neig: -.08 } }, // nur Strahlen, die sich über den Köpfen kreuzen
    { name: 'sternenhimmel', takte: 16, bild: (g, k) => { const zu = 56; if (g.punkte) return .4 + (g.seite === 'm' ? 3.8 : 1.4) * offen(k.b, g.seite === 'l' ? 0 : g.seite === 'm' ? 8 : 16, zu, 12); return 1 - (HAUPT(g) ? .85 : g.rolle === 'flut' ? .75 : g.rolle === 'lauf' ? .6 : 0) * offen(k.b, 0, zu, 10) } }, // die gemalten Punkte gehen langsam auf, alles andere tritt zurück
    { name: 'wechsel', takte: 8, bild: (g, k) => { if (g.seite !== 'l' && g.seite !== 'r' || g.rolle === 'bar') return HAUPT(g) ? .2 : nur(g, { flut: .5, lauf: .6 }, 1); const links = .5 + .5 * Math.cos(Math.PI * k.b / 4); return .06 + 1.5 * weich((g.seite === 'l' ? links : 1 - links) * 1.5 - .25) } },
    { name: 'birnen', takte: 8, bild: g => nur(g, { ...LEER, bild: .15, faecher: .15, lauf: 2.6, leisten: 2, bar: 1.4, buehne: 1.8 }, 1), lauf: (nr, k) => .05 + .95 * berg(ringweg(k.s + nr, 3), .95), kugel: () => .25 }, // hinten die Bühne, rückwärts laufend, mit rundem Licht statt in Schritten
    { name: 'gast', takte: 8, bild: g => nur(g, { ...LEER, bild: .35, faecher: .2 }, 1), strahl: i => vorn(i) ? { an: 3, kegel: 8 } : { an: .1 }, kugel: () => .15 }
  ],
  break: [
    { name: 'kugel', takte: 8, bild: g => nur(g, { bild: .15, faecher: .05, kern: .1, uv: .4, segel: .5, buehne: .3, lauf: .3, leisten: .3, bar: .8 }, 1), kugel: () => 1.35, strahl: i => vorn(i) ? { an: .4 } : { an: .4 } },
    { name: 'kern', takte: 8, bild: g => nur(g, { kern: 1.5, bild: .15, faecher: .1, uv: .6, segel: 1.4 }, 1), kugel: () => .12, strahl: i => vorn(i) ? null : { an: .15 } }, // nur der helle Kern im Dunst atmet
    { name: 'atem', takte: 8, bild: (g, k) => { const t = Math.sin(Math.PI * k.b / 8); return HAUPT(g) && g.seite !== 'm' ? .05 + (g.rolle === 'faecher' ? 1.6 : 2.4) * weich(.5 + .5 * (g.seite === 'l' ? t : -t)) : HAUPT(g) || g.rolle === 'kern' ? .06 : nur(g, { segel: .5, bar: .7 }, 1) }, kugel: () => .12, strahl: i => vorn(i) ? null : { an: .3 } }, // links und rechts atmen im Wechsel, zwei Takte ein und zwei aus
    { name: 'tiefsee', takte: 8, bild: (g, k) => { if (g.rolle === 'faecher' || g.rolle === 'kern') return .04; if (g.rolle !== 'bild') return nur(g, { segel: .3, buehne: .3, uv: 2, bar: .6 }, 1); const i = WEITE - 1 - PLATZ[g.name]; return .05 + 2.6 * weich(k.b / 5 - i * .3) * (.75 + .25 * Math.sin(k.b * Math.PI / 8 - i)) }, kugel: () => .3 } // steigt vom Tuch rechts über die Decke nach links hinten
  ],
  drop: [
    { name: 'alles', takte: 8 },
    { name: 'ruf', takte: 8, bild: (g, k) => { if (g.rolle === 'bar' || g.seite !== 'l' && g.seite !== 'r') return HAUPT(g) ? .4 : 1; const l = .5 + .5 * Math.cos(Math.PI * k.b / 2); return .10 + 1.35 * weich((g.seite === 'l' ? l : 1 - l) * 1.5 - .25) } }, // links ruft, rechts antwortet, je zwei Schläge
    { name: 'strudel', takte: 8, bild: (g, k) => HAUPT(g) ? .10 + 1.5 * berg(ringweg(k.b * WEITE / 8 - PLATZ[g.name], WEITE), 3.6) : nur(g, { flut: .5, lauf: 1.3 }, 1), kugel: () => 1.5 },
    { name: 'herz', takte: 8, bild: (g, k) => { const puls = berg(rest(k.s + .5, 2) - .5, 1); return g.seite === 'm' && HAUPT(g) ? .35 + 1.05 * puls : HAUPT(g) ? .25 : nur(g, { flut: .7 }, 1) }, strahl: (i, n, k) => vorn(i) ? { an: 1.25 } : { an: .6 + .8 * berg(rest(k.s + .5, 2) - .5, 1) } } // nur die Mitte der Decke schlägt
  ],
  rollen: [
    { name: 'gegenlicht', takte: 8, bild: g => g.wo === 'h' ? 2 : nur(g, { bild: .15, faecher: .10, flut: .05, buehne: 2.6, leisten: 2, lauf: .5, bar: 1, kern: 0 }, 1), strahl: i => vorn(i) ? { an: .22 } : { an: .2 }, kugel: () => .3 }, // das einzige Mal, dass die Menge ein Schattenriss sein darf
    { name: 'hautnah', takte: 8, bild: g => nur(g, { uv: 2.2, bild: 1, faecher: .05, flut: .04, segel: .4, lauf: .06, buehne: .05, bar: .5, leisten: .1, kern: 0 }, 1), strahl: i => vorn(i) ? { an: .7 } : { an: .1 }, kugel: () => .1 }, // nur Schwarzlicht: weiße und bunte Kleider leuchten
    { name: 'zonen', takte: 8, bild: (g, k) => { if (!HAUPT(g)) return nur(g, { flut: .4 }, 1); const h = weich((.5 + .5 * Math.cos(Math.PI * k.b / 4)) * 1.6 - .3); return .05 + 1.6 * (PLATZ[g.name] % 2 ? h : 1 - h) } }, // was eben leuchtete, macht dem Nachbarn Platz
    { name: 'sturm', takte: 16, bild: (g, k) => g.rolle === 'faecher' ? 1.3 : g.rolle === 'bild' ? .15 : nur(g, { lauf: 1.6, flut: .35 }, 1), lauf: (nr, k) => .10 + .90 * berg(ringweg(k.s - nr, 3), 1), strahl: (i, n, k) => vorn(i) ? null : { an: 3, kegel: 3, neig: -.06 - .10 * (i % 3), dreh: (i % 2 ? 1 : -1) * (.12 + .10 * i + .30 * Math.sin(k.b * Math.PI / 16)) } },
    { name: 'gaeste', takte: 8, bild: g => nur(g, { ...LEER, bild: .4, faecher: .3 }, 1), strahl: i => vorn(i) ? { an: 2.2, kegel: 9 } : { an: .3 }, kugel: () => 1.2 }
  ],
  extra: [ // die Lichttechnik verbeugt sich: alles, was sie hat, einmal reihum, dann zusammen
    { name: 'verbeugung', takte: 8, bild: (g, k) => HAUPT(g) ? .10 + (1.7 * berg(ringweg(k.b / 1.25 - PLATZ[g.name], WEITE), 2.2)) * (1 - weich((k.b - 16) / 4)) + 1.6 * weich((k.b - 17) / 4) * (1 - weich((k.b - 28) / 4)) * (g.seite === 'm' ? 2.2 : 1) : nur(g, { lauf: 2.2, leisten: 2 }, 1), kugel: () => 1.8, strahl: (i, n, k) => vorn(i) ? null : { an: 3, kegel: 3, neig: -.08, dreh: (i % 2 ? 1 : -1) * (.1 + .9 * weich(k.p * 2) * (.3 + .08 * i)) } }
  ]
}
