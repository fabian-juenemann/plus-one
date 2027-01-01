/** Lampenfarben, linear. Helligkeit 1 heißt: so stark wie im vorgerechneten Bild. */
export const F = {
  gluehbirne: [1, .62, .30], kerze: [1, .48, .17], gold: [1, .55, .16], weiss: [1, .93, .84], kalt: [.72, .88, 1],
  neonrosa: [1, .16, .42], neonrot: [1, .06, .035], neonblau: [.10, .30, 1], neontuerkis: [.05, .85, .72], neongruen: [.16, 1, .28], neonorange: [1, .32, .05], neonviolett: [.50, .12, 1], neongelb: [1, .78, .12]
}
export const mische = (a, b, x) => [a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * x, a[2] + (b[2] - a[2]) * x]
