// Nach der Tür findet dieselbe Hand ihre Seite in der Menge wieder.
// Eine feste Lampengruppe. Der nächste Finger behält seinen eigenen Anschlag.
const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)

export function antwort(L, s, q) {
  if (q?.raum !== 'rombus' || L?.raum?.name !== 'rombus' || !Number.isFinite(s) ||
      !(q.seit > 0 && q.seit < 8 && q.staerke > 0 && q.staerke <= 1) ||
      !Number.isInteger(q.treffer) || q.treffer < 6 ||
      (q.hand !== 'l' && q.hand !== 'r')) return

  const z = L.zustand
  if (!z || z.raum !== 'rombus' || (z.moment !== 'ankommen' && z.moment !== 'groove') ||
      z.ruht || z.bogen === 'handruhe' || z.handlauf || z.handschluss || z.getragen ||
      z.vier || z.frei || z.art === 'vier' || z.art === 'frei' || z.art === 'eigen' ||
      z.gipfel || z.gipfelBald || z.gipfelAb >= 0 || z.schluss || z.weissMal > 0 ||
      z.gross > .01 || z.zuege?.grossAnteil > 0 || z.schlaglicht || L.aus?.schlaglicht ||
      L.inszenierung?.hauptbild || L.schlaglicht?.nach || L.beginn || L.drops?.e ||
      L.saal < .9 || L.saalZiel < .98 || s - z.letzterDrop < 8 ||
      (s >= z.tausch?.ab && s < z.tausch?.schlag)) return

  // Die ersten Finger liegen frei. Eine einzige weiche Öffnung hält über
  // die Taktgrenze. Kein erneuter Anschlag auf die nächste Eins.
  const t = q.seit
  const an = weich((t - .32) / 1.53) * weich((8 - t) / 4.25)
  const dunkel = z.wirkung?.get('dunkel'), alt = s - dunkel?.schlag
  const frei = alt >= 0 ? 1 - .85 * dunkel.staerke * Math.min(1, alt / .5) *
    Math.exp(-3 * Math.max(0, alt - 5) / 8) : 1
  const k = q.staerke * an * frei * (1 - (z.motivda ?? 0))
  if (!(k > 0 && k <= 1)) return

  const links = q.hand === 'l', name = links ? 'saeulen_links' : 'saeulen_rechts'
  const w = L.roh
  if (!w || !L.gruppen) return
  for (let j = 0; j < L.gruppen.length; j++) {
    const g = L.gruppen[j]
    if (g.name !== name || g.rolle !== 'saeule' || g.seite !== q.hand) continue
    const i = 3 * j, m = Math.max(w[i], w[i + 1], w[i + 2])
    if (!(m >= 0 && m < .4)) return

    // Die beiden Töne der Torlampen. Der vorhandene Wert bleibt
    // als Grundlicht stehen. Trägheit und Schutz folgen in licht.js.
    const p = k * (z.sanft === false ? .12 : .09) * (1 - m / .4)
    w[i]     += p * (links ? .55 : 1)
    w[i + 1] += p * (links ? .80 : .68)
    w[i + 2] += p * (links ? .84 : .42)
    return
  }
}
