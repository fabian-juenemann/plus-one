/**
 * Muster für die bewegten Köpfe. Die Engine bringt fünf mit (0 Blätter, 1 Balken, 2 Punkte, 3 Strahlenkranz, 4 Fenster), hier kommen die Prismen dazu.
 * Ein Prisma teilt den Strahl: Im Dunst stehen dann drei, fünf oder acht dünne Strahlen aus einem Gerät, und sie drehen sich um ihre Mitte. Das kostet kein bisschen mehr als ein einfacher Strahl.
 * Hier steht nur die Form, ohne three. Die Textur daraus macht bild/mustertextur.js, eingesetzt wird sie im Vermittler. Die Reihenfolge steht in MUSTER.
 */

export const MUSTER = { blaetter: 0, balken: 1, punkte: 2, kranz: 3, fenster: 4, dreier: 5, fuenfer: 6, kaefig: 7, reihe: 8, schlitz: 9, scherben: 10, spirale: 11, ringe: 12 }
const st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Die eigenen Muster als Funktionen über -1 bis 1. w: Breite einer weichen Kante. */
export function eigene(w) {
  const punkt = (x, y, a, b, r) => 1 - st(r - w, r + w, Math.hypot(x - a, y - b)), kreis = (n, r, g, ab = 0) => (x, y) => { let v = 0; for (let i = 0; i < n; i++) { const a = ab + i / n * 2 * Math.PI; v = Math.max(v, punkt(x, y, Math.cos(a) * r, Math.sin(a) * r, g)) } return v }
  const fuenf = kreis(4, .72, .13), scherben = Array.from({ length: 11 }, (_, i) => { const a = i * 2.39996, r = .22 + .62 * Math.sqrt((i + .5) / 11), t = i * 1.7; return [Math.cos(a) * r, Math.sin(a) * r, Math.cos(t), Math.sin(t), .10 + .05 * (i % 3), .030 + .012 * (i % 2)] })
  return [
    kreis(3, .60, .20, Math.PI / 2),                                                                 // dreier
    (x, y) => Math.max(fuenf(x, y), punkt(x, y, 0, 0, .13)),                                           // fuenfer
    kreis(8, .80, .060),                                                                              // kaefig: acht Stäbe aus Licht rund um eine leere Mitte
    (x, y) => { let v = 0; for (let i = 0; i < 7; i++) v = Math.max(v, punkt(x, y, -.84 + i * .28, 0, .075)); return v }, // reihe: ein Fächer aus sieben Strahlen
    (x, y) => (1 - st(.045 - w, .045 + w, Math.abs(y))) * (1 - st(.90, .97, Math.abs(x))),             // schlitz: ein Vorhang
    (x, y) => { let v = 0; for (const [a, b, c, s, l, d] of scherben) { const p = (x - a) * c + (y - b) * s, q = (y - b) * c - (x - a) * s; v = Math.max(v, (1 - st(l - w, l + w, Math.abs(p))) * (1 - st(d - w, d + w, Math.abs(q)))) } return v },
    (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x) / 6.28318 * 3 + r * 1.6, d = Math.abs(((a % 1) + 1) % 1 - .5); return st(.24 - w * 2, .24 + w * 2, d) * st(.10, .18, r) },
    (x, y) => { const r = Math.hypot(x, y); return Math.max(1 - st(.07 - w, .07 + w, Math.abs(r - .82)), 1 - st(.06 - w, .06 + w, Math.abs(r - .40))) }
  ]
}
