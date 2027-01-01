// Nach klein.vorGlatt, vor nachSzene, Lampenträgheit und Blitzschutz.
// Einmal je Phrase vom Aufrufer gestartet. Die Hand bleibt bis zum Ende fest.
// Nur die aktuellen Rohwerte. Keine Uhr, kein eigener Speicher für Nachläufe.
const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
const bogen = (t, an, scheitel, aus) =>
  t <= scheitel ? weich((t - an) / (scheitel - an)) : weich((aus - t) / (aus - scheitel))

// Lokales Licht mit Reserve. Im bereits hellen Bild ist dieselbe Geste kleiner.
// Die Farben der Stoffe sind in den beleuchteten Texturen selbst enthalten.
function streifen(w, i, k, r, g, b) {
  const m = Math.max(w[i], w[i + 1], w[i + 2])
  if (!(k > 0 && m < .9)) return
  const rest = k * (1 - m / .9)
  w[i] += r * rest
  w[i + 1] += g * rest
  w[i + 2] += b * rest
}

function kisskat(g, w, i, t, k, hand) {
  // Zwei Hände und ein gemeinsamer Plattentitel. Die gemalten Ränder werden
  // nacheinander sichtbar. In der Mitte steht für einen Moment dasselbe Motiv.
  if (g.rolle !== 'bild') return
  let a
  if (g.name === 'bild_hinten' || g.name === 'tuch_b') {
    a = g.seite === hand ? .235 * bogen(t, 0, 1.65, 5.2) : .195 * bogen(t, 1.8, 4.65, 7.7)
  } else if (g.name === 'punkte_mitte') a = .145 * bogen(t, 1.15, 3.15, 6)
  else return
  streifen(w, i, k * a, 1, 1, 1)
}

function globe(g, w, i, t, k, hand) {
  // Der Anfang ein zweites Mal. Zwei parallele Bündel wiederholen die
  // gleiche Bewegung mit einer kleinen Pause, in der Farbe des Abends.
  if (g.rolle !== 'staebe' || g.nr < 2) return
  const nah = g.nr >= 4, hier = (g.nr % 2 === 0) === (hand === 'l')
  const ort = hier ? 3.15 : 0
  const u = t - ort
  const kraft = nah ? bogen(u, 0, 1.25, 3.4) : bogen(u, .55, 2.15, 4.7)
  // Die Bewegung ist eine Abschattung. Die eigene Hand und die andere
  // lassen je ein Stabpaar stehen. Unter dem roten Licht kein weiterer Hub.
  const faktor = 1 - k * kraft * (nah ? .57 : .49)
  w[i] *= faktor
  w[i + 1] *= faktor
  w[i + 2] *= faktor
}

function rombus(g, w, i, t, k, hand) {
  // Die eigene Platte. Vom ersten kurzen Stück der Traverse ein einziger
  // kalter Zug weit in die leere Halle. Keine zusätzliche Wandbeleuchtung.
  if (g.rolle === 'leiste' && g.seite === hand && g.tiefe === 0) {
    streifen(w, i, .065 * k * bogen(t, 0, 1.2, 3.4), .12, .36, 1)
  } else if (g.rolle === 'binder') {
    const u = t - 3.25 * g.tiefe
    streifen(w, i, .135 * k * bogen(u, .35, 1.85, 4.65), .32, .59, 1)
  }
}

export function antwort(L, s, q) {
  if (!q || !(q.seit > 0 && q.seit < 8 && q.staerke > 0 && q.staerke <= 1) ||
      (q.hand !== 'l' && q.hand !== 'r') || q.raum !== L?.raum?.name ||
      !Number.isFinite(s) || !L.roh || !L.gruppen) return
  const fn = q.raum === 'kisskat' ? kisskat : q.raum === 'globe' ? globe : q.raum === 'rombus' ? rombus : null
  const z = L.zustand
  if (!fn || !z || (z.moment !== 'einlass' && z.moment !== 'ankommen' && z.moment !== 'groove' &&
      !(q.raum === 'globe' && z.moment === 'klein')) ||
      L.inszenierung?.hauptbild || L.beginn || L.aus?.schlaglicht || L.schlaglicht?.nach ||
      L.drops?.e || L.saalZiel < .98 || z.ruht || z.vier || z.getragen || z.schlaglicht ||
      z.handschluss || z.gipfel || z.gipfelAb >= 0 || z.frei || z.art === 'frei' ||
      z.art === 'vier' || z.art === 'eigen' || z.schluss || s - z.letzterDrop < 8 ||
      (z.raum && z.raum !== q.raum) ||
      (q.raum === 'kisskat' && (z.tausch || s - z.tauschAb < 16))) return
  const k = q.staerke * (z.sanft === false ? 1 : .76) * (1 - (z.motivda ?? 0))
  if (!(k > 0)) return
  for (let j = 0; j < L.gruppen.length; j++) fn(L.gruppen[j], L.roh, 3 * j, q.seit, k, q.hand)
}
