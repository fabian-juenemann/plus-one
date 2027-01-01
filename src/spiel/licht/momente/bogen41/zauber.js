// Ein Haus, zwei laufende Platten. Alles hängt an der gehörten Phrase.
// Die Lichtbücher schreiben roh vor jedem Bild neu, auch nach einer Pause.
function auf(b, von, bis) {
  if (b <= von) return 0
  if (b >= bis) return 1
  const u = (b - von) / (bis - von)
  return u * u * (3 - 2 * u)
}

function pegel(w, i) {
  return Math.max(w[i], w[i + 1], w[i + 2])
}

function mal(w, i, k) {
  w[i] *= k
  w[i + 1] *= k
  w[i + 2] *= k
}

// Der Grund der kleinen Handzeichen bleibt stehen. Nur vom Licht darüber
// nehmen wir etwas weg. Die Farbe einer brennenden Lampe bleibt exakt ihre.
function form(w, i, a, ab, dazu, grund) {
  const h = pegel(w, i)
  if (h > 0) mal(w, i, 1 + a * (dazu - ab * Math.max(0, h - grund)) / h)
}

// Kontinuierliches schwaches Streulicht wie im Break des Trezor-Lichtbuchs.
// Nur den großen Sprung der Grundregie zurücknehmen. Der Anschlag läuft
// unter dem Streiflicht in seiner eigenen Stärke weiter.
function streif(w, i, a, ab, licht, grund) {
  const h = pegel(w, i)
  if (h > 0) {
    form(w, i, a, ab, licht, grund)
  } else if (licht > 0) {
    // Kalte Röhre aus trezor.js, auch im Moment zwischen zwei Einsätzen.
    w[i] = .93 * a * licht
    w[i + 1] = .97 * a * licht
    w[i + 2] = a * licht
  }
}

function trezor(gruppen, w, q) {
  const b = q.seit, a = q.staerke
  // Zwei Takte lang geht der Blick zum roten Durchbruch links. Dahinter
  // bleiben die acht blauen Punkte stehen, während der Gang an Tiefe verliert.
  const gang = auf(b, 1, 7.5) * (1 - auf(b, 8, 12))
  const zu = auf(b, 8, 14.5) * (1 - auf(b, 23, 31))
  const leise = auf(b, 2, 8) * (1 - auf(b, 24, 31.5))
  const ferne = auf(b, 7, 13) * (1 - auf(b, 15, 20))
  // Die ferne Deckenreihe sitzt bei y=8 m. Von dort wandert der Schatten
  // langsam zur einzelnen senkrechten Röhre hinter dem Gitter auf Handseite.
  // Das Ganglicht führt die Überblendung auch bei einem Plattenwechsel.
  // Im schwarzen Zwischenraum wird keine Röhre von allein eingeschaltet.
  let ganglicht = 0
  for (let j = 0; j < gruppen.length; j++) {
    if (gruppen[j].name === 'rot_gang') {
      ganglicht = pegel(w, 3 * j)
      break
    }
  }
  const offen = auf(b, 15.25, 16.25) * (1 - auf(b, 22, 26)) * auf(ganglicht, .01, .20)
  const nah = auf(b, 17, 20.5)
  const eins = (q.impuls ?? 0) * (1 - auf(b, 16, 16.75))
  const hinten = (.185 + .009 * eins) * offen * (1 - nah)
  const vorn = (q.hand === 'r' ? .09 : .11) * offen * nah
  const hand = q.hand === 'r' ? 'blitz_menge_r' : 'blitz_menge_l'
  // Erst wenn der Schatten am Gitter steht, streift eine einzige Röhre
  // neben der Schulter die Gesichter. Das Rot kommt erst danach zurück.
  const schulter = q.hand === 'r' ? 'blitz_hinten_r' : 'blitz_hinten_l'
  const gesicht = .042 * offen * auf(b, 18.75, 21) * (1 - auf(b, 21.5, 24))
  for (let j = 0, i = 0; j < gruppen.length; j++, i += 3) {
    const name = gruppen[j].name
    switch (name) {
      case 'rot_gang':
        mal(w, i, 1 + a * (.16 * gang - .91 * zu))
        break
      case 'blau_punkte':
        mal(w, i, 1 + a * (.22 * ferne - .19 * offen))
        break
      case 'blitz_decke_3':
        streif(w, i, a, .978 * leise, hinten, 0)
        break
      case 'blitz_menge_l': case 'blitz_menge_r':
        streif(w, i, a, .974 * leise, name === hand ? vorn : 0, .056)
        break
      case 'blitz_decke_1': case 'blitz_decke_2':
        mal(w, i, 1 - a * .977 * leise)
        break
      case 'blitz_hinten_l': case 'blitz_hinten_r':
        streif(w, i, a, .974 * leise, name === schulter ? gesicht : 0, .030)
        break
      case 'blitz_rohr':
        form(w, i, a, .94 * leise, 0, .03)
        break
    }
  }
}

// Im Globe wandert eine einzige zusammenhängende Seite vom DJ weg.
// Vor dem Öffnen liegt fast ein Takt lang alles Gewicht hinten auf drei
// Stäben. Die gegenüberliegenden drei treten erst mit dem neuen Bass dazu.
function globe(gruppen, w, q, zustand) {
  const b = q.seit
  const zug = auf(b, 1, 6) * (1 - auf(b, 21, 31.5))
  const mitte = auf(b, 5, 9.5), fern = auf(b, 9.5, 13)
  const seite = q.hand === 'r' ? 1 : 0
  const quer = auf(b, 15.35, 16.25)
  const offen = quer * (1 - auf(b, 21, 29))
  const rand = auf(b, 3, 11) * (1 - auf(b, 20, 28))
  const antwort = (q.impuls ?? 0) * (1 - auf(b, 16, 16.8))
  // Die Schallwand liegt hinter der Menge. Dort zuerst den Abstand
  // sichtbar machen, das warme Licht auf den Fliesen folgt später.
  const theke = auf(b, seite ? 4 : 6, 12) * (1 - auf(b, 16, 20))
  const fliesen = auf(b, 17.5, 20.5) * (1 - auf(b, 21.5, 27))
  const schmal = auf(b, 9.5, 14) * (1 - quer)

  // Den heutigen Lauf auffangen. Maximal zweimal 40 Prozent der tatsächlich
  // verfügbaren Summe der Spitzenkanäle auf die neue Figur verteilen.
  // Bei echter Eingabe den Hub aus globe.js zusätzlich stehen lassen.
  // Eine pauschal hohe Reserve macht auch leere Röhren sichtbar.
  const spur = zustand?.handSpur
  const finger = zustand?.moment === 'drop' ? .01875 : .075
  let frei = 0
  let dach = 0
  for (let j = 0; j < gruppen.length; j++) {
    const g = gruppen[j]
    if (g.rolle !== 'staebe') continue
    const n = g.nr ?? (g.name.charCodeAt(7) - 49)
    const h = pegel(w, 3 * j)
    dach += h
    frei += Math.max(0, h - reserve(spur, n, finger))
  }
  // Im Plattenauslauf bleibt die warme Theke völlig eigenständig.
  const a = q.staerke * auf(dach, .08, .74)
  if (!a) return
  const licht = Math.min(.82, .40 * frei) * (1 - .52 * schmal)
  const ab = .987 * zug
  for (let j = 0, i = 0; j < gruppen.length; j++, i += 3) {
    const g = gruppen[j]
    if (g.rolle === 'staebe') {
      // Gerade Nummern im Lichtbuch links, ungerade rechts. Gruppe 0/1
      // hinten, 2/3 mittig, 4/5 vorn. Die Namen zählen ab eins.
      const n = g.nr ?? (g.name.charCodeAt(7) - 49)
      const ort = n < 2 ? fern : n < 4 ? mitte - fern : 1 - mitte
      const breite = (n & 1) === seite ? 1 : .012 + quer * (.938 + .05 * antwort)
      // Im Lauf der Eins fällt der Grundpegel bis auf .004.
      form(w, i, a, ab, ab * licht * ort * breite * auf(pegel(w, i), 0, .003), reserve(spur, n, finger))
      continue
    }
    switch (g.name) {
      case 'wand': {
        // Die Schallwand nimmt die Farbe der Platte auf. Der dunkle Gang
        // zwischen den Stäben bleibt noch über die erste Antwort hinaus frei.
        const h = pegel(w, i)
        const plus = Math.min(.24, 1.6 * h, Math.max(0, .46 - h))
        form(w, i, a, .91 * rand * (1 - quer), plus * offen, .024)
        break
      }
      case 'boxen':
        form(w, i, a, .84 * zug, 0, .15)
        break
      case 'theke_warm': {
        // Auch unter der roten Dropform bleibt dieser Stromkreis warm.
        // Die Lampe bleibt lesbar, der kleine Hub der Hand hat Vorrang.
        const h = pegel(w, i)
        const plus = Math.min(.16, .28 * h, Math.max(0, 1.02 - h))
        form(w, i, a, .82 * theke, plus * fliesen, .14 + .14 * (spur?.l ?? 0))
        break
      }
      case 'theke_rot': case 'podest_rot':
        form(w, i, a, .81 * rand, 0, .11)
        break
    }
  }
}

function reserve(spur, n, finger) {
  const seite = n & 1 ? spur?.r : spur?.l
  return .018 + finger * ((seite ?? 0) + (spur?.stab?.[n] ?? 0))
}

export function zauber(L, s, q) {
  if (!(q.staerke > 0 && q.seit > 0 && q.seit < q.dauer)) return
  if (q.raum === 'trezor') trezor(L.gruppen, L.roh, q)
  else if (q.raum === 'globe') globe(L.gruppen, L.roh, q, L.zustand)
}
