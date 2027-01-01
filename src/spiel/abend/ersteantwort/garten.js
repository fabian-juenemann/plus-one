// Einmal nach dem eigenen Satz. Die Spielleitung liefert seit, Hand und Blende.
// Die Kamera bleibt am Pult. Jede Lampe durchläuft höchstens einen Bogen.
const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
const weg = (t, an, da, bis, aus) => weich((t - an) / (da - an)) * weich((aus - t) / (aus - bis))

// Ein Zuschlag in der vorhandenen Lichtfarbe. Bei kleinen Grundwerten
// verschwindet er mit der Lampe. Auch ein weiterer Griff bleibt wirksam.
function warm(r, i, wert, schwelle) {
  if (!(wert > 0)) return
  const k = 1 + wert / Math.max(schwelle, r[i], r[i + 1], r[i + 2])
  r[i] *= k
  r[i + 1] *= k
  r[i + 2] *= k
}

export function antwort(L, s, q) {
  if (!q || !(q.seit > 0 && q.seit < 8 && q.staerke > 0 && q.staerke <= 1) ||
      !Number.isInteger(q.treffer) || q.treffer < 1 || (q.hand !== 'l' && q.hand !== 'r')) return
  const z = L.zustand, raum = q.raum, gasse = raum === 'kstreet'
  if ((!gasse && raum !== 'housegarden') || L.raum?.name !== raum || z?.raum !== raum ||
      (z.moment !== 'ankommen' && z.moment !== 'klein' && z.moment !== 'groove') ||
      z.ruht || z.frei || z.gipfel || z.schlaglicht || z.handschluss || z.vier || z.getragen ||
      z.bogen === 'handruhe' || z.gross > .01 || z.zuege?.grossAnteil > 0 || L.beginn ||
      (s >= z.tausch?.ab && s < z.tausch.schlag)) return

  const t = q.seit, links = q.hand === 'l', k = q.staerke * (z.sanft === false ? 1 : .72)
  const r = L.roh
  if (gasse) {
    // „Wir tragen die Dinger zusammen.“ Zwei Enden einer Last,
    // ein kurzes gemeinsames Gewicht. Keine neue Hand am Tor oder an den Schildern.
    const erst = weg(t, 0, 1.65, 2.45, 4.85)
    const dann = weg(t, 1.85, 3.65, 4.25, 7.1)
    for (let j = 0; j < L.gruppen.length; j++) {
      switch (L.gruppen[j].name) {
        case 'laternen_vorn': warm(r, j * 3, .15 * k * (links ? erst : dann), .30); break
        case 'laternen_hinten': warm(r, j * 3, .19 * k * (links ? dann : erst), .30); break
      }
    }
  } else {
    // Nach dem Frühstück. Der Platz auf dem Sofa ist noch frei.
    // Auf dem Putz bei der Uhr und an der kleinen Lampe rechts
    // bleibt ein Streifen Wärme, während hinten jemand im Licht steht.
    const nah = weg(t, 0, 1.65, 2.5, 5.3)
    const antwort = weg(t, 1.8, 3.75, 4.65, 7.4)
    const schatten = 1 - .26 * k * weg(t, .7, 2.85, 3.5, 6.05)
    for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
      switch (L.gruppen[j].name) {
        case 'wand': warm(r, i, .23 * k * (links ? nah : antwort), .12); break
        case 'stehlampen': warm(r, i, .24 * k * (links ? antwort : nah), .28); break
        case 'gegenlicht':
          r[i] *= schatten
          r[i + 1] *= schatten
          r[i + 2] *= schatten
          break
      }
    }
  }
}
