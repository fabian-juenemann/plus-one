// Schläge am Ohr. Die Flanken treffen mit waagerechter Tangente ein.
function auf(t, von, bis) {
  if (t <= von) return 0
  if (t >= bis) return 1
  const x = (t - von) / (bis - von)
  return x * x * (3 - 2 * x)
}

function bogen(t, von, da, los, bis) {
  return auf(t, von, da) * (1 - auf(t, los, bis))
}

// Relative dB. Es gibt keinen zusätzlichen Hallweg und keine neuen Einsätze.
export function klang(q) {
  const aus = { raum: 0, menge: 0, nah: 0 }
  if (!q || !(q.seit > 0 && q.seit < 32) || !(q.staerke > 0) ||
      (q.variante !== 1 && q.variante !== 2)) return aus

  const t = q.seit
  // Auf der Eins darf der vorhandene Ruf ausklingen. Im freien Fenster
  // kann die Verschiebung der Perspektive schon am Anfang einsetzen.
  const a = Math.min(1, q.staerke) * (q.art === 'eins' ? auf(t, 2, 5) : 1)
  if (!a) return aus

  if (q.raum === 'berghall') {
    if (q.variante === 1) {
      // Vor dem nahen Strahl weicht zuerst das Stahlgeräusch. Wenn die
      // Kante aufgeht, ist die Menge schon wieder da, das Pult noch frei.
      aus.raum = -4.4 * bogen(t, 2, 9.5, 14, 22)
      aus.menge = -3.2 * bogen(t, 4, 10, 12, 17.5)
      aus.nah = -3.9 * bogen(t, 7, 11.5, 19, 29)
    } else {
      // Die räumliche Gewichtung dreht sich zwischen den beiden
      // Auftakten um. Das Nahsignal bleibt anschließend allein lesbar.
      aus.raum = -2.6 * bogen(t, 2, 5.5, 15, 23)
      aus.menge = -3.6 * bogen(t, 7, 13, 16, 25.5)
      aus.nah = -3.1 * bogen(t, 0, 5, 6.5, 12.5) + .6 * bogen(t, 12.5, 13.5, 13.75, 15.5)
    }
  } else if (q.raum === 'rombus') {
    if (q.variante === 1) {
      // Die erste Antwort gehört der Fläche. Im Lichtkegel bleibt eine
      // einzelne Person greifbar. Hinten öffnet sich die Halle vor +16.
      aus.raum = -3.5 * bogen(t, 1, 6.5, 10.5, 16)
      aus.menge = -3.1 * bogen(t, 4.5, 8.5, 11, 16)
      aus.nah = -2.1 * bogen(t, 0, 3.5, 4, 8) - 2.8 * bogen(t, 12, 16.5, 19, 28)
    } else {
      // Platz für die ausgelassene Eins. Die Antwort kommt zuerst aus
      // der Menge, der vordere Mensch erst drei Schläge später.
      aus.raum = -4.1 * bogen(t, 9, 15, 21, 28)
      aus.menge = -3.8 * bogen(t, 10, 15.5, 17, 20)
      aus.nah = -3.3 * bogen(t, 7, 14.5, 20, 23) + .55 * bogen(t, 22, 23, 23.25, 25)
    }
  } else return aus

  // Normalisiere auch -0 in den Pausen der einzelnen Wege.
  aus.raum = a * aus.raum || 0
  aus.menge = a * aus.menge || 0
  aus.nah = a * aus.nah || 0
  return aus
}
