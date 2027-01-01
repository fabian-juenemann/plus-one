// t zählt Schläge seit dem Anfang der Phrase am Ohr.
function zug(t, von, bis) {
  if (t <= von) return 0
  if (t >= bis) return 1
  const x = (t - von) / (bis - von)
  return x * x * (3 - 2 * x)
}

function dimme(w, i, anteil) {
  const k = 1 - anteil
  w[i] *= k
  w[i + 1] *= k
  w[i + 2] *= k
}

function pegel(w, i) {
  return Math.max(w[i], w[i + 1], w[i + 2])
}

// Kleine Bewegungen der Hand weitergeben, starke Ortssprünge abfangen.
// Die weißen Röhren im Lichtbuch haben auch im Dauerlicht diesen Weißpunkt.
function roehre(w, i, anteil, schein, knick) {
  const x = pegel(w, i)
  if (x > 0) {
    const ziel = schein + x / (1 + knick * x)
    dimme(w, i, anteil * (1 - ziel / x))
  } else if (schein > 0) {
    w[i] = .93 * schein * anteil
    w[i + 1] = .97 * schein * anteil
    w[i + 2] = schein * anteil
  }
}

function trezor(gruppen, w, t, q, anteil) {
  // Die blauen Punkte stehen hinter den Pfeilern. Wenn auch sie erlöschen,
  // kein Dauerlicht in eine schwarze Pause der weißen Fassung setzen.
  let punkte = 0
  for (let j = 0; j < gruppen.length; j++) {
    if (gruppen[j].name === 'blau_punkte') {
      punkte = pegel(w, j * 3)
      break
    }
  }
  const k = anteil * zug(punkte, .02, .30)
  if (k <= 0) return

  // Seitliches Gegenlicht auf Augenhöhe, dann für einen Moment freie Sicht.
  // Rechts trifft die Röhre mehr Dunst in der zweiten Raumhälfte.
  const links = q.hand === 'l'
  const vorhang = zug(t, 2, 10) * (1 - zug(t, 13.5, 15.65))
  const spalt = zug(t, 15.85, 16.95) * (1 - zug(t, 19, 25))
  // Ein Teil des fernen Weiß fällt von der anderen Schulter ins Gesicht.
  // Auf der Seite der letzten Hand bleibt der Dunst noch einen Moment stehen.
  const antwort = .037 * spalt * (1 - zug(t, 19, 21.25))
  const rueck = zug(t, 19, 25)
  const gang = zug(t, 20, 25.5) * (1 - zug(t, 25.5, 31))
  const nah = vorhang * (.97 + .03 * (q.impuls ?? 0))
  // Die dritte Reihe bleibt ortsfest bei acht Metern. Nur der Schein im
  // Vordergrund bewegt sich. Das Rot kommt aus dem Nebenraum zurück.
  for (let j = 0, i = 0; j < gruppen.length; j++, i += 3) {
    switch (gruppen[j].name) {
      case 'blitz_menge_l': roehre(w, i, k, links ? .13 * nah : 0, 30); break
      case 'blitz_menge_r': roehre(w, i, k, links ? 0 : .10 * nah, 30); break
      case 'blitz_decke_1': dimme(w, i, .95 * k); break
      case 'blitz_decke_2': roehre(w, i, k, .048 * vorhang * zug(t, 7, 13), 34); break
      case 'blitz_decke_3': roehre(w, i, k, .21 * spalt - antwort, 28); break
      case 'blitz_hinten_l': roehre(w, i, k, links ? 0 : antwort, 24); break
      case 'blitz_hinten_r': roehre(w, i, k, links ? antwort : 0, 24); break
      case 'blitz_rohr': roehre(w, i, k, 0, 24); break
      case 'rot_gang': dimme(w, i, k * (.88 * (1 - rueck) - .18 * gang)); break
      case 'blau_punkte': dimme(w, i, k * (.37 * vorhang - .16 * spalt)); break
    }
  }
}

function globe(gruppen, w, t, q, anteil) {
  // Die Plattenpause hat ihre eigene Regie. Wenn die Stäbe verlöschen,
  // weder die Theke noch die Decke aus dieser Pause zurückholen.
  let dach = 0
  for (let j = 0; j < gruppen.length; j++) {
    if (gruppen[j].name.startsWith('staebe_')) dach += pegel(w, 3 * j)
  }
  const k = anteil * zug(dach, .08, 1.15)
  if (k <= 0) return

  // Die hintere Ecke antwortet der Hand schräg gegenüber. Beide Lichtinseln
  // geben an die Mitte ab, die der Hand zugewandte Hälfte etwas früher.
  const links = q.hand === 'l'
  const antwort = zug(t, 11.85, 13.1)
  const mitte = zug(t, 16, 20)
  const gegen = zug(t, 17.75, 20)
  const nah = (.64 - .21 * antwort) * (1 - mitte)
  const fern = .74 * antwort * (1 - gegen)
  const senken = 1 - .50 * zug(t, 22, 27)
  const ankunft = zug(t, 18, 20) * (1 - zug(t, 20, 24))
  const tisch = zug(t, 20, 26)
  for (let j = 0, i = 0; j < gruppen.length; j++, i += 3) {
    const name = gruppen[j].name
    if (name.startsWith('staebe_')) {
      const x = pegel(w, i)
      if (x <= 0) continue
      let ziel = 0
      switch (name) {
        case 'staebe_5': if (links) ziel = nah; break
        case 'staebe_6': if (!links) ziel = nah; break
        case 'staebe_1': if (!links) ziel = fern; break
        case 'staebe_2': if (links) ziel = fern; break
        case 'staebe_3': ziel = (links ? mitte : gegen) * senken * (.43 + .12 * ankunft); break
        case 'staebe_4': ziel = (links ? gegen : mitte) * senken * (.43 + .12 * ankunft); break
        default: continue
      }
      // Nur den Pegel stellen. Jeder Stab behält seine eigenen RGB-Anteile.
      dimme(w, i, k * (1 - ziel / x - 1 / (1 + 20 * x)))
      continue
    }
    switch (name) {
      case 'boxen': dimme(w, i, k * (.80 - .25 * ankunft)); break
      case 'wand': dimme(w, i, k * (.76 - .62 * antwort * (1 - gegen))); break
      case 'theke_rot': dimme(w, i, k * (.76 - .55 * tisch)); break
      case 'podest_rot': dimme(w, i, k * (.69 - .52 * tisch)); break
      case 'theke_warm': dimme(w, i, k * (.38 - .52 * tisch)); break
    }
  }
}

export function zauber(L, s, q) {
  const t = q.seit
  if (!(t > 0 && t < 32 && q.staerke > 0)) return
  const anteil = q.staerke * zug(t, q.art === 'eins' ? 3 : 0, 7) * (1 - zug(t, 25, 32))
  if (anteil <= 0) return
  if (q.raum === 'trezor') trezor(L.gruppen, L.roh, t, q, anteil)
  else if (q.raum === 'globe') globe(L.gruppen, L.roh, t, q, anteil)
}
