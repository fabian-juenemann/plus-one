// Zeiten ab dem musikalischen Einsatz, in Schlägen. Jede Blende hat an
// beiden Enden waagerechte Tangenten, auch bei einem Sprung der Bildzeit.
function anstieg(t, a, b) {
  if (t <= a) return 0
  if (t >= b) return 1
  const x = (t - a) / (b - a)
  return x * x * (3 - 2 * x)
}

function bogen(t, a, b, c, d) {
  return anstieg(t, a, b) * (1 - anstieg(t, c, d))
}

// Den Lampenton der Platte behalten. Aus bleibt aus. Ein heller Schein
// bekommt weniger Verstärkung als eine kleine Glut. Der Hub ist in
// jedem einzelnen Kanal kleiner als die angegebene Zugabe.
function licht(rgb, i, anteil, schatten, zugabe = 0) {
  const spitze = Math.max(rgb[i], rgb[i + 1], rgb[i + 2])
  const k = 1 + anteil * (zugabe / (.32 + spitze) - schatten)
  rgb[i] *= k
  rgb[i + 1] *= k
  rgb[i + 2] *= k
}

function wiese(L, t, links, kraft, puls) {
  const z = L.zustand
  // Der eine Sonnenaufgang gehört ganz dem Lichtbuch.
  if (z?.durch != null) return
  const hand = z?.barnHand
  const zug = kraft * (1 - (z?.lampenAus ?? 0))
  const leise = bogen(t, 0, 6, 21, 32)
  const hinten = bogen(t, 3, 8, 10, 15)
  const warten = bogen(t, 4, 9, 15, 23)
  const fern = bogen(t, 10, 16, 21, 30)
  const gegenueber = bogen(t, 0, 6, 10.5, 12)
  const antwort = bogen(t, 10.5, 12, 13, 18)
  const schatten = bogen(t, 1, 7, 13, 16)
  const mitte = bogen(t, 13, 16, 17.5, 24)
  const atem = puls * bogen(t, 15.4, 16, 16.15, 16.9)
  const heim = bogen(t, 16, 20, 21, 28)
  const eigene = links ? 'lichterkette_2' : 'lichterkette_1'

  for (let j = 0; j < L.gruppen.length; j++) {
    const name = L.gruppen[j].name, i = j * 3
    switch (name) {
      case 'neon_rest':
        licht(L.roh, i, zug, .79 * leise)
        break
      case 'laterne':
        // Erst hinten ein einzelner Bezugspunkt. Mit der Antwort
        // verschwindet er allmählich hinter dem Licht über der Menge.
        licht(L.roh, i, zug, .53 * fern, .12 * hinten)
        break
      case 'lichterkette_1':
      case 'lichterkette_2': {
        const pegel = name === 'lichterkette_2' ? hand?.l?.pegel : hand?.r?.pegel
        const frei = zug * (1 - (pegel ?? 0))
        if (name === eigene) {
          licht(L.roh, i, frei, .62 * warten, .23 * heim)
        } else {
          licht(L.roh, i, frei, .69 * gegenueber, .44 * antwort)
        }
        break
      }
      case 'lampions':
        licht(L.roh, i, zug * (1 - (hand?.mitte?.pegel ?? 0)),
          .59 * schatten, .39 * mitte + .04 * atem)
        break
    }
  }
}

// Die vorhandene Hüllkurve einer echten Taste lässt der gewählten Seite
// Vorrang, auch wenn mitten in der Pause weitergespielt wird.
function handpegel(z, von, seite) {
  let pegel = z?.handSeiteWert?.[seite] ?? 0
  const finger = z?.handWert
  if (finger) for (let i = von; i < von + 5; i++) pegel = Math.max(pegel, finger[i])
  return pegel
}

function hof(L, t, links, kraft, puls) {
  const z = L.zustand
  // Draußen bei Tageslicht bleibt die Sonne führend. Die orangefarbenen
  // Röhren an den Containern bleiben immer genau auf ihrem alten Stand.
  const zug = kraft * (1 - (z?.gross ?? 0)) * (.35 + .65 * (z?.lampen ?? 1))
  const l = zug * (1 - handpegel(z, 0, 'l'))
  const r = zug * (1 - handpegel(z, 5, 'r'))
  const dach = Math.min(l, r)
  const raum = bogen(t, 0, 5.5, 20, 32)
  const vorn = bogen(t, 1, 4, 5, 9)
  const hinten = bogen(t, 6.75, 8, 10, 15)
  const ruf = puls * bogen(t, 7.5, 8, 8.15, 8.8)
  const rand = bogen(t, 8, 11, 12, 18)
  const ahorn = bogen(t, 10, 13.5, 14, 19.5)
  const kastanie = bogen(t, 13, 16, 18, 26)
  const nah = bogen(t, 16, 19.5, 21, 28)
  const anfang = links ? 'wand_links_1' : 'wand_rechts_1'
  const echo = links ? 'wand_rechts_2' : 'wand_links_2'

  for (let j = 0; j < L.gruppen.length; j++) {
    const name = L.gruppen[j].name, i = j * 3
    switch (name) {
      case 'wand_links_1':
      case 'wand_links_2':
      case 'wand_rechts_1':
      case 'wand_rechts_2': {
        // Die beiden diagonal gegenüberliegenden Container tragen im
        // Lichtbuch denselben Farbton. Nur dieses Paar bekommt das Wort.
        const seite = name === 'wand_links_1' || name === 'wand_links_2' ? l : r
        if (name === anfang) {
          licht(L.roh, i, seite, .58 * raum * (1 - vorn) * (1 - .65 * nah), .16 * vorn)
        } else if (name === echo) {
          licht(L.roh, i, seite, .69 * raum * (1 - hinten), .45 * hinten + .04 * ruf)
        } else {
          licht(L.roh, i, seite, .67 * raum)
        }
        break
      }
      case 'gegen':
        licht(L.roh, i, zug, .62 * raum * (1 - rand), .18 * rand)
        break
      case 'laub_ahorn':
        licht(L.roh, i, r, .55 * raum * (1 - ahorn), .24 * ahorn)
        break
      case 'laub_kastanie':
        licht(L.roh, i, l, .60 * raum * (1 - kastanie), .35 * kastanie)
        break
      case 'reihe_3':
      case 'reihe_2':
      case 'reihe_1': {
        // Unter dem Dach kommt die Antwort zurück, gegen die Richtung
        // der normalen Wortbewegung vom Pult nach hinten.
        const lichtsaum = name === 'reihe_3' ? rand : name === 'reihe_2' ? ahorn : nah
        licht(L.roh, i, dach, .68 * raum * (1 - lichtsaum), .16 * lichtsaum)
        break
      }
    }
  }
}

export function zauber(L, s, q) {
  const t = q.seit
  if (!(q.staerke > 0 && t > 0 && t < 32)) return
  const links = q.hand === 'l'
  if (q.raum === 'barn') wiese(L, t, links, q.staerke, q.impuls ?? 0)
  else if (q.raum === 'elise-yard') hof(L, t, links, q.staerke, q.impuls ?? 0)
}
