// Eine Bewegung pro Ort. Die Zeiten sind Schläge seit Beginn des Fensters.
// Glühlampen brauchen in licht.js noch etwa einen Fünftelschlag bis zum Licht.
function auf(b, von, bis) {
  if (b <= von) return 0
  if (b >= bis) return 1
  const x = (b - von) / (bis - von)
  return x * x * (3 - 2 * x)
}

function bogen(b, an, da, bis, aus) {
  return auf(b, an, da) * (1 - auf(b, bis, aus))
}

function mal(r, i, f) {
  if (f === 1) return
  r[i] *= f
  r[i + 1] *= f
  r[i + 2] *= f
}

// Nur den vorhandenen Ton anheben. Aus bleibt aus. Bei schwachem Licht
// läuft der Zusatz proportional mit, darüber bleibt er absolut begrenzt.
// So bleibt auch bei einem weiteren Anschlag der Helligkeitszuwachs erhalten.
function schein(r, i, zusatz, schwelle) {
  if (zusatz <= 0) return
  mal(r, i, 1 + zusatz / Math.max(schwelle, r[i], r[i + 1], r[i + 2]))
}

function kstreet(L, b, k, puls) {
  // Das Hoftor ist ganz unten in der Gasse. Die Gruppe "tor" liegt
  // dagegen hinter uns am Pult. Schilder, Fenster und Ketten bleiben frei.
  const nah = k * bogen(b, 2, 11.5, 17.5, 27)
  const fern = k * bogen(b, 6, 14.5, 21, 31.5)

  // Jemand bleibt im Türspalt stehen, hält dem Nächsten das Tor auf.
  // Der Rücken unterbricht das Licht nur ein Stück, dann fällt das Tor zu.
  const spalt = bogen(b, 7.25, 10.25, 10.6, 14.7)
  const offen = bogen(b, 13.65, 15.85, 20.25, 24.5)
  const vorbei = bogen(b, 17.35, 18.3, 18.55, 19.95)
  const kante = bogen(b, 15.25, 15.92, 16.1, 16.85)
  const hof = k * (.105 * spalt + .43 * offen * (1 - .38 * vorbei) + .022 * kante * puls)

  // Im Gegenlicht bleiben die letzten Laternen als warmer Rahmen stehen.
  // Nach dem Zufallen sind zuerst die nahen Papierlaternen wieder da.
  const rahmen = k * bogen(b, 9.5, 14, 16.25, 23)
  const rueck = k * bogen(b, 22.25, 25.75, 26.4, 31.5)
  const r = L.roh
  for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
    switch (L.gruppen[j].name) {
      case 'hoftor_licht': schein(r, i, hof, .048); break
      case 'laternen_hinten': schein(r, i, .145 * rahmen, .17); break
      case 'laternen_vorn': mal(r, i, 1 - .43 * nah + .27 * rueck); break
      case 'lampions': mal(r, i, 1 - .32 * nah + .14 * rueck); break
      case 'neon_oben_1': mal(r, i, 1 - .43 * nah); break
      case 'neon_oben_2': mal(r, i, 1 - .34 * nah - .12 * fern); break
      case 'neon_oben_3': mal(r, i, 1 - .41 * fern); break
      case 'neon_oben_4': mal(r, i, 1 - .25 * fern); break
    }
  }
}

function housegarden(L, b, k, hand) {
  // Zwischen zwei hellen Wagen wird die Scheibe für einen Moment zum
  // Spiegel. Die beiden Leute auf den gegenüberliegenden Seiten hören
  // nacheinander hin. Der zweite bleibt bis über die nächste Eins da.
  const a = k * (L.zustand?.sanft === false ? 1 : .65)
  const links = hand === 'l'
  const ankunft = bogen(b, 3.5, 9.5, 10.75, 12.75)
  const luecke = bogen(b, 10.75, 13.25, 16, 18.75)
  const vorbei = bogen(b, 16.25, 19.75, 21.25, 24.75)
  const putz = a * bogen(b, 2, 12.75, 21.75, 28.5)
  const holz = a * bogen(b, 6, 14, 22.25, 31.5)
  // Links die Scheibe, rechts der schmale Rand des Vorhangs. Der erste
  // Schimmer liegt auf der gespielten Seite, der zweite gegenüber.
  const glas = a * ((links ? .22 : .08) * ankunft + (links ? .06 : .23) * vorbei)
  const metall = a * ((links ? 0 : .18) * ankunft + (links ? .25 : .08) * vorbei)
  const hinten = a * (.16 * ankunft + .12 * bogen(b, 16.75, 18.25, 18.5, 19.75))
  const wasser = a * bogen(b, 21.25, 23.75, 24.75, 30)
  const r = L.roh
  for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
    switch (L.gruppen[j].name) {
      case 'wand': mal(r, i, 1 - .68 * putz); break
      case 'balken': mal(r, i, 1 - .72 * holz); break
      case 'gegenlicht': {
        // Ein einziger Faktor erhält auch im Übergang den Farbton.
        const hell = Math.max(.28, r[i], r[i + 1], r[i + 2])
        mal(r, i, 1 + hinten / hell - a * (.76 * luecke + .52 * vorbei))
        break
      }
      case 'scheiben_blau': schein(r, i, glas, .24); break
      case 'scheiben_gelb': schein(r, i, .12 * a * vorbei, .23); break
      case 'pailletten': schein(r, i, metall, .26); break
      case 'aquarium': schein(r, i, .19 * wasser, .15); break
    }
  }
}

export function zauber(L, s, q) {
  const b = q.seit
  if (!(b > 0 && b < 32 && q.staerke > 0)) return
  const k = q.staerke * (q.art === 'eins' ? auf(b, 4, 9) : 1)
  if (q.raum === 'kstreet') kstreet(L, b, k, q.impuls)
  else if (q.raum === 'housegarden') housegarden(L, b, k, q.hand)
}
