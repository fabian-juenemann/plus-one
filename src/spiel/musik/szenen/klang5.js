// Relative dB im vorhandenen Raum. Die Hüllkurven folgen dem Blick,
// nicht jeder einzelnen Lichtkante oder jedem Anschlag.
function weich(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
}

function bogen(t, an, voll, bis, aus) {
  return weich((t - an) / (voll - an)) * weich((aus - t) / (aus - bis))
}

export function klang(q) {
  const t = q.seit, v = q.variante
  if (!(t > 0 && t < 32 && q.staerke > 0) || (v !== 1 && v !== 2) ||
      (q.raum !== 'kstreet' && q.raum !== 'housegarden')) {
    return { raum: 0, menge: 0, nah: 0 }
  }
  // Die ersten vier Schläge des Drops bleiben allein der bestehenden Regie.
  const k = Math.min(1, q.staerke) * (q.art === 'eins' ? weich((t - 4) / 5) : 1)
  let raum, menge, nah
  if (q.raum === 'kstreet') {
    if (v === 1) {
      // +12 ist der Hof noch offen. Erst wenn das Licht vorn ankommt,
      // weicht auch der Zug hinter der Gasse der nahen Gruppe.
      menge = -2.65 * bogen(t, 3.5, 14.5, 17.75, 28.5)
      raum = -2.05 * bogen(t, 11.75, 16, 19.25, 26)
      nah = 1.18 * bogen(t, 13.5, 16, 16.4, 20.25)
    } else {
      // Die Gasse bleibt tief. Eine einzige Öffnung über beide Torflügel,
      // der vorbeigehende Rücken bekommt keinen eigenen Lautstärkewechsel.
      nah = -3.25 * bogen(t, 4.5, 14.75, 18.5, 26)
      menge = -1.45 * bogen(t, 7, 15, 20.5, 30)
      raum = .96 * bogen(t, 10, 15.9, 16.6, 23.75)
    }
  } else if (v === 1) {
    // Die Jacke verdeckt die nächste Reihe. Das entfernte Stimmenfeld
    // bleibt noch zurück, wenn der Stoff an den Schultern vorbeigleitet.
    raum = -1.55 * bogen(t, 3, 12, 16.75, 20.25)
    menge = -2.35 * bogen(t, 9.5, 19, 21.75, 30.75)
    nah = -.95 * bogen(t, 8, 14.75, 16.25, 20) + .78 * bogen(t, 17.5, 20.25, 21, 26.75)
  } else {
    // Die beiden Lichtflecken gehören zur selben Vorbeifahrt.
    // Am Glas nur ein kurzer Akzent. Die Nähe kehrt zuletzt zurück.
    menge = -2.15 * bogen(t, 2.5, 11.75, 19.5, 26.25)
    nah = -2.85 * bogen(t, 8.5, 18.75, 21, 31)
    raum = 1.04 * bogen(t, 16.75, 19.95, 20.35, 23.75)
  }
  return { raum: k * raum || 0, menge: k * menge || 0, nah: k * nah || 0 }
}
