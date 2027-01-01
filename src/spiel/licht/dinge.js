/**
 * Die Umwelt antwortet auf das, was man schreibt: Steht „Decke“ in der Zeile, läuft im selben Schlag Licht an der Decke entlang, bei „Nudeln“ geht das Nudelschild an.
 * Die Marken und was sie sonst noch auslösen, stehen in daten/wirkungen.json, die Einträge mit "ding". Hier steht nur, welche Lampen dazu gehören.
 * Läuft neben antwort.js: nach dem Lichtbuch und den Abläufen, vor Trägheit und Blitzschutz. Es kommt nur Licht dazu, nie geht etwas weg, und jede Lampe behält die Farbe, die sie gerade hat.
 * Im Aufbau, in der Stille und am Anfang eines Drops geschieht nichts, da gehört das Licht der Musik.
 */
const klemm = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }

/**
 * Wie eine Antwort aussieht, Zeiten in Schlägen: auf (geht auf), haelt, ab (verklingt), folge (jede Lampe der Liste so viel später, dann läuft es), plus (so viel Gewicht dazu), mal (Anteil vom eigenen Licht dazu).
 * stufen: geht wie eine alte Röhre in zwei Schritten an, der zweite einen Schlag später. Beide gehen aufwärts, es flackert nicht zurück. schlaege: so viele Schläge lang bei jedem Schlag, wie die Kick.
 */
const ART = {
  bass: { auf: .25, haelt: 6, ab: 4, plus: .24, mal: .35 }, kick: { schlaege: 4, auf: .08, ab: .9, plus: .16, mal: .25 }, rille: { auf: .8, haelt: 2, ab: 4, plus: .12, mal: .5 }, regler: { auf: .25, haelt: .4, ab: 2, plus: .10, mal: .35 },
  wand: { auf: .6, haelt: .4, ab: 3, folge: .5, plus: .16, mal: .3 }, saeule: { auf: 1, haelt: 3, ab: 6, plus: .24, mal: .3 }, boden: { auf: .15, haelt: .3, ab: 2.5, folge: .25, plus: .22, mal: .3 }, decke: { auf: .4, haelt: .3, ab: 2, folge: .5, plus: .26, mal: .35 },
  bar: { auf: .6, haelt: 4, ab: 6, plus: .24, mal: .4 }, neon: { auf: .12, haelt: 4, ab: 5, plus: .50, mal: .3, stufen: true }, himmel: { auf: 2, haelt: 4, ab: 8, plus: .06, mal: .45, nurAn: true }, laub: { auf: .6, haelt: 2, ab: 5, folge: .5, plus: .16, mal: .3 }, kleid: { auf: .5, haelt: 6, ab: 5, plus: .34, mal: .3 }
}
const reihe = (n, von, bis, mehr = '') => Array.from({ length: bis - von + 1 }, (_, i) => `${n}${von + i}${mehr}`), NEON = art => l => ({ art, lampen: l }), PULT = { rille: ['pultlicht'], regler: ['pultlicht'] }
const neon = NEON('neon')
/** Marke zu Lampen, je Raum. Was es im Raumbild nicht gibt, antwortet nicht. */
export const DINGE = {
  kstreet: { ...PULT, bass: ['drop_vorn'], kick: reihe('neon_oben_', 1, 4), decke: reihe('neon_oben_', 1, 4), boden: ['laternen_vorn', 'laternen_hinten'], wand: ['fenster_links', 'fenster_rechts'], himmel: ['himmel'], kleid: reihe('platz_', 1, 6),
    schild: neon(['schild_teigtaschen']), fisch: neon(['schild_fisch']), mond: neon(['schild_mond']), schluessel: neon(['schild_schluessel']), nudeln: neon(['schild_nudeln']) },
  // Wände bleiben dunkel: An der Wand hängt in der Halle nur das Arbeitslicht, das genügt als Antwort
  rombus: { ...PULT, bass: ['boxen_links', 'boxen_rechts'], kick: ['streif_boden'], boden: ['streif_boden'], decke: ['leisten_links_1', 'leisten_links_2', 'leisten_links_3'].flatMap(n => [[n, n.replace('links', 'rechts')]]), wand: ['arbeitslicht'], saeule: [['saeulen_links', 'saeulen_rechts']], himmel: ['himmel_nacht', 'fenster_hoch'], kleid: reihe('platz_', 1, 4) },
  kisskat: { ...PULT, bass: ['flut_links', 'flut_rechts'], kick: ['lauf_1'], boden: reihe('lauf_', 1, 3), decke: ['punkte_mitte'], wand: ['tuch_a', 'tuch_b', 'tuch_c'], bar: ['bar'], kleid: reihe('platz_', 1, 4) },
  housegarden: { ...PULT, bass: ['roehren'], kick: ['roehren'], decke: ['balken'], wand: ['wand'], himmel: ['fenster_nacht', 'fenster_blau', 'fenster_gold'], bar: ['bar'], aquarium: { art: 'bar', lampen: ['aquarium'] }, laub: ['pflanzen_links', 'pflanzen_hinten', 'pflanzen_rechts'], kleid: reihe('platz_', 1, 3) },
  barn: { ...PULT, bass: ['pultlicht'], decke: ['lampions'], himmel: ['himmel_blau', 'himmel_rosa', 'himmel_gold'], kleid: reihe('platz_', 1, 3) },
  gang: { wand: ['notlicht', 'kaefiglampe'], decke: ['roehre'], himmel: ['himmel'], bass: ['fuge'] },
  hof: { himmel: ['himmel_nacht'], kleid: ['platz_1'] },
  berghall: { ...PULT, bass: ['boxen'], kick: ['unten'], boden: ['unten'], decke: reihe('decke_', 1, 4), wand: ['nischen'], bar: ['bar'] },
  sunrise: { ...PULT, bass: ['boxen'], decke: ['decke_a', 'decke_b2', 'decke_c2'], wand: ['bild'], saeule: ['industrie'], bar: ['regal'], himmel: ['himmel_1', 'himmel_2', 'himmel_3'], kleid: ['platz_1', 'platz_2'] },
  // Kein Licht, das nur den Boden trifft. Boxen und Stäbe schweigen, solange der Abend rot ist, darum antwortet beim Bass auch das Pult
  globe: { ...PULT, bass: [['boxen', 'pultlicht']], kick: [['boxen', 'pultlicht']], decke: [['staebe_1', 'staebe_2'], ['staebe_3', 'staebe_4'], ['staebe_5', 'staebe_6']], wand: ['arbeit'], bar: ['theke_warm'] },
  waterbridge: { himmel: ['aussen_nacht', 'aussen_blau', 'aussen_morgen'], bar: ['bar'], boden: ['spots'], kleid: ['platz_1'] } // das Pult antwortet dort schon im Lichtbuch
}
const rot = (w, o) => w[o] > .02 && w[o] > 2.6 * Math.max(w[o + 1], w[o + 2])
/** Wie viel gerade antworten darf. */
export function darf(z, s) {
  const M = z.moment; if (M === 'halt' || M === 'einlass') return 0
  if (M === 'aufbau') return 1 - weich((s - z.seit) / 2) // was vorher begonnen hat, klingt aus, neu kommt nichts
  if (M === 'drop' || M === 'rollen') return weich((s - z.letzterDrop - 8) / 4)
  return 1
}

export class Dinge {
  constructor({ uhr } = {}) { this.uhr = uhr; this.liste = []; this.nr = 0 }
  /** Ein neuer Raum: Lampen einmal nachschlagen. platzVon: Name eines Gastes zu seinem Platzlicht, wenn die Menge ihn kennt. */
  raum(raum) {
    this.farbe = raum.gruppen.map(g => g.farbe ?? [1, 1, 1]); this.name = raum.name; this.liste = Object.entries(DINGE[raum.name] ?? {}).map(([marke, l]) => {
      const lampen = l.lampen ?? l, T = ART[l.art ?? marke], nr = lampen.map(q => [q].flat().map(n => raum.gruppen.findIndex(g => g.name === n)).filter(i => i >= 0)).filter(q => q.length)
      return { marke, T, nr, folge: nr.map((_, i) => i), s: -1e9, von: 0, k: 0, dran: -1 }
    }).filter(e => e.nr.length)
  }
  /** Welche Marken dieser Raum mit Licht beantwortet. */
  kann() { return this.liste.map(e => e.marke) }
  #hoehe(e, x) { // x: Schläge seit dem Wort. Kommt es noch einmal, geht es von der Höhe weiter, die gerade da ist
    const T = e.T; if (x <= 0) return 0
    if (T.schlaege) { const n = Math.min(Math.floor(x), T.schlaege - 1), y = x - n; return e.k * weich(y / T.auf) * Math.exp(-3 * Math.max(0, y - T.auf) / T.ab) }
    const auf = T.stufen ? .4 * weich(x / T.auf) + .6 * weich((x - 1) / T.auf) : weich(x / T.auf), aus = Math.exp(-3 * Math.max(0, x - T.auf - T.haelt) / T.ab)
    return Math.max(e.von * Math.exp(-3 * x / T.ab), e.k * auf * aus)
  }
  /** roh: Gewichte aus dem Lichtbuch, vor Trägheit und Blitzschutz. */
  bild(z, s, roh) {
    if (!this.liste.length) return
    const G = darf(z, s)
    for (const e of this.liste) {
      const w = z.wirkung.get(e.marke); if (w && w.schlag !== e.s && s >= w.schlag) { // ein neues Wort
        if (G > .5 && z.moment !== 'aufbau') { e.von = e.T.schlaege ? 0 : this.#hoehe(e, s - e.s); e.k = .7 + .3 * (w.staerke ?? 1); if (e.marke === 'kleid') { const p = w.wer ? this.platzVon?.(w.wer) : null, v = e.dran; e.dran = p ?? (this.nr++ * 2 + 1) % e.nr.length; if (v !== e.dran) e.von = 0 } } else e.k = e.von = 0
        e.s = w.schlag; let n = 0; e.nr.forEach((l, q) => { e.folge[q] = l.every(i => rot(roh, i * 3) || rot(this.farbe[i], 0) && Math.max(...roh.subarray(i * 3, i * 3 + 3)) < .02) ? -1 : n++ }) // satt rote Lampen werden übersprungen, die Reihe läuft ohne Lücke
      }
      if (G <= 0 || e.k <= 0) continue
      const T = e.T, n = e.nr.length, lang = (T.schlaege ?? T.auf + T.haelt) + T.ab * 1.8 + (T.folge ?? 0) * n + (T.stufen ? 1 : 0); if (s - e.s > lang) continue
      for (let q = 0; q < n; q++) {
        if (e.dran >= 0 ? q !== e.dran : e.folge[q] < 0) continue
        const h = G * this.#hoehe(e, s - e.s - (T.folge ?? 0) * (e.dran >= 0 ? 0 : e.folge[q])); if (h < .004) continue
        for (const i of e.nr[q]) {
          const o = i * 3, m = Math.max(roh[o], roh[o + 1], roh[o + 2]), F = this.farbe[i]; if (rot(roh, o) || m < .02 && rot(F, 0)) continue // sattes Rot bleibt ruhig, auch wenn die Lampe gerade aus ist
          const da = T.nurAn ? weich((m - .02) / .12) : 1, f = m > 1e-4 ? 1 + h * da * (T.mal + T.plus / Math.max(m, .05)) : 0; for (let c = 0; c < 3; c++) roh[o + c] = m > 1e-4 ? roh[o + c] * f : h * da * T.plus * F[c]
        }
      }
    }
  }
}
