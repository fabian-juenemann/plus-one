/** Einlinige Schrift (SVG-Font) in Glasrohr-Linien verwandeln. Rechnet nur, fasst keine Grafik an. */

/** Liest einen SVG-Font. Ergebnis: Map Zeichen -> {weit, zuege:[[x,y,...]]} in Geviert-Einheiten (1 = Schriftgrad). */
export function liesSchrift(svg) {
  const em = +(/units-per-em="([\d.]+)"/.exec(svg)?.[1] ?? 1000), z = new Map(), klar = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
  for (const [, a] of svg.matchAll(/<glyph\s([^>]*?)\/>/g)) {
    const w = Object.fromEntries([...a.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]])), c = klar(w.unicode ?? '')
    if ([...c].length === 1) z.set(c, { weit: (+w['horiz-adv-x'] || 400) / em, zuege: zuege(w.d ?? '', em) })
  }
  return z
}
function zuege(d, em) {
  const t = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) ?? [], aus = []; let i = 0, p = null, c = '', x = 0, y = 0
  const n = () => +t[i++] / em
  while (i < t.length) {
    if (/[A-Za-z]/.test(t[i])) c = t[i++]
    if (c === 'M') { x = n(); y = n(); aus.push(p = [x, y]); c = 'L' }
    else if (c === 'L') { x = n(); y = n(); p.push(x, y) }
    else if (c === 'C') { const a = [n(), n(), n(), n(), n(), n()]; for (let k = 1; k <= 8; k++) { const u = k / 8, v = 1 - u; p.push(v * v * v * x + 3 * v * v * u * a[0] + 3 * v * u * u * a[2] + u * u * u * a[4], v * v * v * y + 3 * v * v * u * a[1] + 3 * v * u * u * a[3] + u * u * u * a[5]) } x = a[4]; y = a[5] }
    else throw Error('Schrift: unbekannter Befehl ' + c)
  }
  return aus
}
/** Eckige Linien runden: Catmull-Rom, gleichmäßig abgetastet. Glas lässt sich nicht knicken. */
function runde(p, schritt) {
  const n = p.length / 2; if (n < 3) return p
  const weg = [0]; for (let i = 1; i < n; i++) weg.push(weg[i - 1] + Math.hypot(p[2 * i] - p[2 * i - 2], p[2 * i + 1] - p[2 * i - 1]))
  const L = weg[n - 1], m = Math.max(2, Math.round(L / schritt)), aus = []; let j = 0
  const q = (i, k) => p[2 * Math.min(n - 1, Math.max(0, i)) + k]
  for (let s = 0; s <= m; s++) {
    const w = L * s / m; while (j < n - 2 && weg[j + 1] < w) j++
    const u = weg[j + 1] > weg[j] ? (w - weg[j]) / (weg[j + 1] - weg[j]) : 0
    for (let k = 0; k < 2; k++) { const a = q(j - 1, k), b = q(j, k), c = q(j + 1, k), d = q(j + 2, k); aus.push(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u)) }
  }
  return aus
}
function kasten(schrift, wort) {
  const roh = []; let x = 0
  for (const c of wort) { const g = schrift.get(c) ?? schrift.get(c.toLowerCase()); if (!g) { x += .3; continue } for (const z of g.zuege) roh.push(z.map((v, i) => i % 2 ? v : v + x)); x += g.weit }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  for (const z of roh) for (let i = 0; i < z.length; i += 2) { x0 = Math.min(x0, z[i]); x1 = Math.max(x1, z[i]); y0 = Math.min(y0, z[i + 1]); y1 = Math.max(y1, z[i + 1]) }
  return { roh, x0, x1, y0, y1 }
}
/** Schildermaler strecken lange Wörter in die Höhe und kurze ein wenig in die Breite. */
function massstab({ x0, x1, y0, y1 }, breite, hoehe, rohr) {
  const rand = rohr * 2, w = (breite * .94 - 2 * rand) / (x1 - x0), h = (hoehe - 2 * rand) / Math.max(y1 - y0, .72), k = Math.min(w, h); return [Math.min(w, k * 1.18), Math.min(h, k * 1.45)]
}
/** Höhe eines kleinen Buchstabens in Metern, wenn das Wort in diesen Kasten gesetzt wird. Danach wählen sich Platz und Schrift. */
export function buchstabenhoehe(schrift, wort, breite, hoehe, rohr = .009) { const q = kasten(schrift, wort); if (!q.roh.length) return 0; const n = kasten(schrift, 'n'); return massstab(q, breite, hoehe, rohr)[1] * (n.y1 - Math.max(0, n.y0)) }

/**
 * Setzt ein Wort in einen Kasten (Meter, Ursprung unten links). Ergebnis: Rohrstücke als [ax,ay,bx,by, weg0,weg1, laenge, art], dazu Halter.
 * weg zählt vom Anfang des ganzen Worts, damit das Zünden dem Rohr entlangläuft. art 0 Rohr, 1 Kabel.
 */
export function setze(schrift, wort, breite, hoehe, { hoechstens = 420, rohr = .009 } = {}) {
  const q = kasten(schrift, wort), { roh, x0, x1, y0, y1 } = q; if (!roh.length) return null
  // Punkte über ä, ö, ü und i: kurze Rohrstummel statt Krümel
  for (const z of roh) { let l = 0; for (let i = 2; i < z.length; i += 2) l += Math.hypot(z[i] - z[i - 2], z[i + 1] - z[i - 1]); if (l < .06) { const mx = z[0], my = z[1]; z.length = 0; z.push(mx - .012, my - .03, mx + .012, my + .035) } }
  const [kx, ky] = massstab(q, breite, hoehe, rohr), k = Math.min(kx, ky), ox = (breite - kx * (x1 - x0)) / 2 - kx * x0, oy = (hoehe - ky * (y1 - y0)) / 2 - ky * y0
  let linien = roh.map(z => z.map((v, i) => i % 2 ? v * ky + oy : v * kx + ox))
  // Enden, die sich berühren, sind ein Rohr
  for (let a = 0; a < linien.length; a++) for (let b = 0; b < linien.length; b++) if (a !== b && linien[a].length && linien[b].length) {
    const p = linien[a], q = linien[b]; if (Math.hypot(p.at(-2) - q[0], p.at(-1) - q[1]) < .035 * k) { linien[a] = p.concat(q.slice(2)); linien[b] = []; b = -1 }
  }
  linien = linien.filter(z => z.length > 2)
  let schritt = Math.max(.006, .035 * k), glatt
  for (;;) { glatt = linien.map(z => runde(z, schritt)); if (glatt.reduce((s, z) => s + z.length / 2 - 1, 0) <= hoechstens) break; schritt *= 1.15 }
  const stuecke = [], halter = []; let weg = 0
  for (const z of glatt) {
    let l = 0; for (let i = 2; i < z.length; i += 2) l += Math.hypot(z[i] - z[i - 2], z[i + 1] - z[i - 1])
    let w = 0, naechster = Math.min(.05, l * .3)
    for (let i = 2; i < z.length; i += 2) {
      const d = Math.hypot(z[i] - z[i - 2], z[i + 1] - z[i - 1]); stuecke.push([z[i - 2], z[i - 1], z[i], z[i + 1], w, w + d, l, weg])
      while (w + d >= naechster) { const u = (naechster - w) / Math.max(d, 1e-6); halter.push([z[i - 2] + (z[i] - z[i - 2]) * u, z[i - 1] + (z[i + 1] - z[i - 1]) * u]); naechster += .24 }
      w += d
    }
    weg += l
  }
  return { stuecke, halter, weg, breite, hoehe, von: kx * x0 + ox, bis: kx * x1 + ox, anfang: glatt[0].slice(0, 2), ende: glatt.at(-1).slice(-2) }
}
