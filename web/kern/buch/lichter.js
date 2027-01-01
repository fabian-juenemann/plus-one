/**
 * Lichter: der Score der Nacht. Jede Platte kann bis zu 20 bringen, die fünf besten zählen, das sind höchstens 100. Rein, ohne Uhr und ohne Speicher.
 * Gemessen wird an einem selbst. Zeit allein bringt nichts, ein Fehler bringt nur nichts und zieht nie etwas ab, was schon leuchtet.
 */
export const BESTE = 5, VOLL = 20
/** Woher Lichter kommen und wie viele höchstens. So heißen sie auch im Buch. */
export const QUELLEN = { sauber: { voll: 8, name: 'Sauber durch' }, fluss: { voll: 5, name: 'Im Fluss' }, aufbau: { voll: 4, name: 'Aufgebaut' }, finger: { voll: 3, name: 'Alle Finger' } }
/** Bis man jemanden kennt. genau: Anteil richtig beim ersten Mal, tempo: Anschläge je Minute, gleich: Streuung der Abstände auf der ln-Skala, kleiner ist gleichmäßiger */
export const ANNAHME = { genau: .9, tempo: 60, gleich: .5 }
const GENUG = { anschlaege: 60, noten: 24 }
const klemme = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mittel = l => l.length ? l.reduce((a, x) => a + x, 0) / l.length : null
export const median = l => { const s = [...l].filter(Number.isFinite).sort((a, b) => a - b), n = s.length; return n ? n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2 : null }

/** Woran heute gemessen wird: die Mitte der letzten drei Nächte auf demselben Weg. Steht zu Beginn der Nacht fest, damit man sieht, wenn man besser wird. null: noch keine Nacht, dann gilt der Anfang von heute. */
export function massstab(naechte, weg = null) {
  const l = naechte.filter(n => n.anschlaege >= 200 && (n.weg ?? null) === weg).slice(-3); if (!l.length) return null
  return { genau: median(l.map(n => n.genau)) ?? ANNAHME.genau, tempo: median(l.map(n => n.tempo)) ?? ANNAHME.tempo, gleich: median(l.map(n => n.gleich)) ?? ANNAHME.gleich }
}

/** Eine Zeile gegen die eigene übliche Fehlerzahl: ohne Fehler 1, wie immer .6, ab dem Zweieinhalbfachen 0. neu: Anteil frischer Tasten, da sind mehr Fehler üblich. */
export function sauber({ n, fehler, neu = 0 }, mass) { const ueblich = Math.max(1, n * (1 - Math.min(.985, mass.genau)) * (1 + neu)); return klemme(1 - .4 * fehler / ueblich) }

/**
 * Was eine Platte bringt.
 * @param {{zeilen:{n:number, fehler:number, neu?:number, tempo:number|null, gleich:number|null, aufbau?:boolean}[], finger?:Record<string,[number,number]>, takt?:{noten:number, treffer:number}}} p finger: je Finger [verlangt, gleich richtig]
 * @returns {{lichter:number, quellen:Record<string,number>}|null} null: zu kurz, um etwas zu sagen. quellen: 0 bis 1, was die Platte nicht hergab, fehlt
 */
export function lichter(p, mass) {
  const m = { ...ANNAHME, ...mass }, z = p.zeilen ?? [], n = z.reduce((a, x) => a + x.n, 0), t = p.takt ?? { noten: 0, treffer: 0 }; if (n < GENUG.anschlaege && t.noten < GENUG.noten) return null
  const q = {}, normal = z.filter(x => !x.aufbau), gebaut = z.filter(x => x.aufbau), viel = l => l.reduce((a, x) => a + x.n, 0), gewogen = (l, f) => l.reduce((a, x) => a + f(x) * x.n, 0) / viel(l)
  if (viel(normal) >= 20) q.sauber = gewogen(normal, x => sauber(x, m))
  const im = [], fest = z.filter(x => x.tempo && x.n >= 8) // Tempo zählt nur, solange die Genauigkeit mitkommt
  if (fest.length) {
    const g = mittel(fest.filter(x => x.gleich != null).map(x => klemme(.6 + 1.6 * (m.gleich / Math.max(.08, x.gleich) - 1)))), haelt = 1 - fest.reduce((a, x) => a + x.fehler, 0) / viel(fest) >= m.genau - .03
    const s = haelt ? klemme(.6 + 2 * (gewogen(fest, x => x.tempo) / m.tempo - 1)) : 0; im.push([g === null ? s : (g + s) / 2, viel(fest)])
  }
  if (t.noten >= GENUG.noten) im.push([klemme((t.treffer / t.noten - .5) / .4), t.noten * 2]) // eine Note im Takt ist so viel wert wie zwei Buchstaben im eigenen Tempo
  if (im.length) q.fluss = im.reduce((a, [w, g]) => a + w * g, 0) / im.reduce((a, [, g]) => a + g, 0)
  if (viel(gebaut) >= 12) q.aufbau = gewogen(gebaut, x => sauber(x, m))
  const f = Object.values(p.finger ?? {}).filter(([v]) => v >= 3); if (f.length >= 2) q.finger = f.filter(([v, ok]) => ok / v >= Math.min(.9, m.genau - .05)).length / f.length
  const namen = Object.keys(q); if (!namen.length) return null
  const voll = namen.reduce((a, k) => a + QUELLEN[k].voll, 0), da = namen.reduce((a, k) => a + QUELLEN[k].voll * q[k], 0)
  return { lichter: Math.round(VOLL * da / voll), quellen: Object.fromEntries(namen.map(k => [k, Math.round(q[k] * 100) / 100])) }
}

/** Die Zahl der Nacht und welche Platten dafür zählen. @param {{lichter:number|null}[]} platten */
export function nachtlichter(platten) {
  const l = platten.map((p, i) => [p.lichter, i]).filter(([x]) => Number.isFinite(x)).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, BESTE); return { summe: l.reduce((a, [x]) => a + x, 0), zaehlt: l.map(([, i]) => i).sort((a, b) => a - b) }
}
