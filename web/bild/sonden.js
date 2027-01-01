/**
 * Wie viel Licht jeder Lampengruppe an einem Platz in der Menge ankommt, aus sechs Richtungen. Kommt aus sonden.json.
 * Fehlt sie, wird aus den Lampenorten in raum.json geschätzt und an der Helligkeit des Raumfotos geeicht.
 */
const RICHTUNG = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]                    // three.js: rechts, links, oben, unten, zum Pult, in die Tiefe
const NAMEN = ['+x', '-x', '+z', '-z', '-y', '+y']                                                       // dieselben in Blenderachsen

export class Sonden {
  /** @param messung Inhalt von sonden.json oder null, dann wird geschätzt */
  constructor(d, plate, messung = null) {
    this.gruppen = plate.groups; const S = messung ?? (typeof d.raum.sonden === 'object' ? d.raum.sonden : null); this.echt = !!S?.gruppen
    if (this.echt) { this.S = S; deckele(S); this.folge = NAMEN.map(n => S.richtungen.indexOf(n)) } else this.lampen = lampenAus(d.raum)
  }

  /** Faktoren eines Platzes. x nach rechts, tiefe vom Pult weg, in Metern. */
  platz(x, tiefe, alt = null) {
    const n = this.gruppen.length, K = alt?.K.fill(0) ?? new Float32Array(n * 18)
    for (let g = 0; g < n; g++) this.echt ? this.#lies(this.gruppen[g].name, x, tiefe, K, g * 18) : this.#schaetze(this.gruppen[g], x, tiefe, K, g * 18)
    return alt ?? { K, summe(w, aus, o) {
      for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) { let s = 0; for (let g = 0, k = r * 3 + c; g < n; g++, k += 18) s += w[3 * g + c] * K[k]; aus[o + r * 4 + c] = s }
    } }
  }
  #lies(name, x, y, K, o) {
    const S = this.S, G = S.gruppen[name]; if (!G) return
    const [i, u] = stelle(S.x, x), [j, v] = stelle(S.y, y), n = S.x.length
    for (const [a, b, f] of [[i, j, (1 - u) * (1 - v)], [i + 1, j, u * (1 - v)], [i, j + 1, (1 - u) * v], [i + 1, j + 1, u * v]]) if (f > 0)
      for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) K[o + r * 3 + c] += f * G[((b * n + a) * 6 + this.folge[r]) * 3 + c]
  }
  #schaetze(g, x, y, K, o) {
    const L = this.lampen(g.name), m = g.mean ?? [.02, .02, .02]; if (!L.length) return
    // Mindestens .16: Wände und Boden werfen in der schmalen Gasse aus jeder Richtung etwas zurück
    const licht = (px, py, r) => { let s = 0; for (const [a, b, h, st = 1] of L) { const dx = a - px, dy = h - 1.45, dz = py - b, q = dx * dx + dy * dy + dz * dz, l = Math.sqrt(q); s += st * Math.max(.16, (dx * r[0] + dy * r[1] + dz * r[2]) / l) / (q + .8) } return s }
    let eich = 0; for (const py of [3, 5, 8]) for (const px of [-1, 1]) for (const r of RICHTUNG) eich += licht(px, py, r) / 36
    for (let r = 0; r < 6; r++) { const s = licht(x, y, RICHTUNG[r]) / eich * (r === 3 ? .5 : 1); for (let c = 0; c < 3; c++) K[o + r * 3 + c] = s * m[c] / .22 * (g.name === 'tafel' ? .15 : g.name === 'pultlicht' ? .45 : 1) }     // die Textwand leuchtet zum Pult, nicht in die Menge
  }
}
/** Ein Messpunkt in einem Sonnenstreifen gilt nicht für den ganzen Platz ringsum: kein Punkt ist mehr als doppelt so hell wie sein hellster Nachbar. */
export function deckele(S) {
  if (S.gedeckelt) return S; S.gedeckelt = true; const nx = S.x.length, ny = S.y.length
  const alt = new Float64Array(nx * ny * 18)
  for (const G of Object.values(S.gruppen)) { alt.set(G); const hell = (i, j, r) => { const o = ((j * nx + i) * 6 + r) * 3; return Math.max(alt[o], alt[o + 1], alt[o + 2]) }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (let r = 0; r < 6; r++) {
      const h = hell(i, j, r), n = Math.max(i ? hell(i - 1, j, r) : 0, i < nx - 1 ? hell(i + 1, j, r) : 0, j ? hell(i, j - 1, r) : 0, j < ny - 1 ? hell(i, j + 1, r) : 0); if (h <= 2 * n + .02) continue
      const f = (2 * n + .02) / h, o = ((j * nx + i) * 6 + r) * 3; for (let c = 0; c < 3; c++) G[o + c] = alt[o + c] * f
    } }
  return S
}
function stelle(a, w) { let i = 0; while (i < a.length - 2 && w > a[i + 1]) i++; return [i, Math.min(1, Math.max(0, (w - a[i]) / (a[i + 1] - a[i])))] }

/** Lampenorte je Gruppe in Blenderachsen [x, Tiefe, Höhe, Stärke]. */
function lampenAus(R) {
  const reihe = (x, h, von, bis, n = 5) => Array.from({ length: n }, (_, i) => [x, von + (bis - von) * i / Math.max(1, n - 1), h])
  // Breite Halle: Wände außerhalb der Tanzfläche. Auf welcher Seite eine Gruppe hängt, steht in raum.json (seite).
  const f = R.tanzflaeche, wand = f && f.x[1] - f.x[0] > 6 ? Math.max(-f.x[0], f.x[1]) + 1.1 : 2.4, ende = f?.y?.[1] ?? 15, seite = Object.fromEntries((R.gruppen ?? []).map(g => [g.name, g.seite])), teil = (n, von, bis) => { const k = +(/_(\d)$/.exec(n)?.[1] ?? 0); return k ? [von + (bis - von) * (k - 1) / 3, von + (bis - von) * k / 3] : [von, bis] }
  return name => {
    const p = [...(R.schilder ?? []), ...(R.laternen ?? [])].filter(s => (s.gruppe ?? s.name) === name || s.name === name).map(s => s.ort), n = (R.neonplaetze ?? []).filter(q => q.gruppe === name).map(q => [q.ecke[0] + q.rechts[0] * q.breite / 2, q.ecke[1], q.ecke[2] + q.hoehe / 2])
    if (p.length || n.length) return [...p, ...n]
    if (/gegenlicht|blinder/.test(name)) return reihe(-wand * .6, 4.6, ende + 1, ende + 1, 1).concat([[0, ende + 1, 4.6], [wand * .6, ende + 1, 4.6]]); if (/traeger/.test(name)) { const [a, b] = teil(name, 3, ende); return [...reihe(-1.6, 5.5, a, b, 3), ...reihe(1.6, 5.5, a, b, 3)] }
    if (/fenster.*links/.test(name)) return reihe(-2.4, 1.6, 3.5, 13); if (/fenster.*rechts/.test(name)) return reihe(2.4, 1.6, 3.5, 13)
    if (/laternen_hinten/.test(name)) return [...reihe(-1.5, 3, 11, 20, 4), ...reihe(1.5, 3, 11, 20, 4)]
    if (/lichterkette/.test(name)) return [...reihe(-1.6, 2.7, 4, 16), ...reihe(1.6, 2.7, 4, 16)]
    if (/neon_oben_[13]/.test(name)) return reihe(-.7, 4, 6, 12, 3); if (/neon/.test(name)) return reihe(.7, 4, 6, 12, 3)
    if (/sonne/.test(name)) return [[-1.5, 16, 5], [0, 14, 4.5]]; if (/tor/.test(name)) return [[0, 24, 2]]
    if (/pultlicht/.test(name)) return [[-.6, .5, 1.5]]; if (/bildschirm/.test(name)) return [[-1.1, 1.2, 1.3], [1.1, 1.2, 1.3]]; if (/tafel/.test(name)) return [[0, 4.8, 2.1]]
    if (seite[name] === 'links' || seite[name] === 'rechts') return reihe(seite[name] === 'links' ? -wand : wand, 2.6, ...teil(name, 3, ende))
    return reihe(0, 5, 3, 15)
  }
}

/**
 * Lichtsonden: liegt ein Punkt zufällig genau in einem schmalen Sonnenstreifen, würden alle Menschen bis zu den Nachbarpunkten zu hell.
 * Werte über 1, die mehr als doppelt so hell sind wie jeder Nachbar, werden mitsamt ihrer Farbe zurückgenommen. Schilder in der Nähe bleiben.
 */
export function begrenze(S) {
  const nx = S.x.length, ny = S.y.length, nr = S.richtungen.length
  const hell = new Float64Array(nx * ny * nr)
  for (const G of Object.values(S.gruppen)) {
    for (let i = 0; i < hell.length; i++) hell[i] = Math.max(G[3 * i], G[3 * i + 1], G[3 * i + 2])
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) for (let r = 0; r < nr; r++) {
      const i = (y * nx + x) * nr + r; if (hell[i] <= 1) continue; let um = 0
      for (let b = Math.max(0, y - 1); b <= Math.min(ny - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(nx - 1, x + 1); a++) if (a !== x || b !== y) um = Math.max(um, hell[(b * nx + a) * nr + r])
      const f = Math.max(1, 2 * um) / hell[i]; if (f < 1) for (let c = 0; c < 3; c++) G[3 * i + c] *= f
    }
  }
  return S
}

/** Schützt alle 24 Lichtwerte. Pro Auftritt reicht eine Meldung. */
export function lichtpruefung() {
  let gemeldet = false
  return (werte, woher) => {
    for (let i = 0; i < 24; i++) {
      if (Number.isFinite(werte[i])) continue
      // Ein ungültiger Farbkanal macht die gesamte Richtung unbrauchbar.
      // Sonst färbt ein fehlendes Grün die Haut für ein Bild violett.
      if (woher === 'Gewichte') {
        const anfang = i - i % 4
        werte.fill(0, anfang, anfang + 4)
      } else werte[i] = 0
      if (!gemeldet) {
        gemeldet = true
        console.warn('Ungültiges Licht auf den Leuten nach:', woher)
      }
    }
  }
}
