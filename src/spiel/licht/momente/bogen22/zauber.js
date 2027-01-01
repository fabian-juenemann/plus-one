// Einmal auf, einmal zu. Die beiden Flanken müssen nicht gleich lang sein.
function rampe(x) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  return x * x * (3 - 2 * x)
}

function bogen(t, von, an, bis, aus) {
  return rampe((t - von) / (an - von)) * rampe((aus - t) / (aus - bis))
}

// Nur den Pegel ändern. Bei bereits hellen Lampen höchstens 0,16 Einheiten
// dazu, bei einer erloschenen Lampe gar nichts. Keine neue Farbmischung.
function licht(rgb, i, anteil, zug) {
  if (zug === 0) return
  if (zug > 0) zug = Math.min(zug, .16 / Math.max(.01, rgb[i], rgb[i + 1], rgb[i + 2]))
  const k = 1 + anteil * zug
  rgb[i] *= k
  rgb[i + 1] *= k
  rgb[i + 2] *= k
}

function kisskat({ gruppen, roh }, t, q) {
  const links = q.hand === 'l'
  const nah = bogen(t, q.art === 'eins' ? 4 : 0, 7, 8, 13)
  const grund = bogen(t, 4, 12, 17, 26)
  const rahmen = bogen(t, 8, 13, 17, 21)
  const bild = bogen(t, 14, 16, 17.5, 23)
  const hinten = bogen(t, 16, 20, 21, 26)
  const echo = bogen(t, 20, 24, 25, 32)
  const linksOben = links ? nah : echo
  const rechtsVorn = links ? echo : nah
  for (let j = 0, i = 0; j < gruppen.length; j++, i += 3) {
    let zug
    switch (gruppen[j].name) {
      // Das Tuch hängt rechts in Griffweite. Die gemalten Punkte über
      // den Köpfen und das Türkis im Tuch wechseln die Rollen beim Echo.
      case 'punkte_links': zug = .28 * linksOben; break
      case 'tuch_a': zug = .28 * rechtsVorn; break
      case 'tuch_c': zug = -.42 * rechtsVorn - .25 * grund; break
      case 'segel': zug = -.47 * grund; break
      case 'blender': zug = -.63 * grund; break
      case 'flut_rechts': zug = -.39 * grund - .21 * rechtsVorn; break
      case 'flut_links': zug = -.39 * grund - .21 * linksOben; break
      case 'bar': zug = -.62 * grund; break
      case 'flut_hinten': zug = -.65 * rahmen; break
      // Jede dritte Birne gehört zum selben Kreis. Im Gegenlicht alle
      // drei auf einen dünnen Saum begrenzen, dunkle Birnen bleiben dunkel.
      case 'lauf_1':
      case 'lauf_2':
      case 'lauf_3': {
        const pegel = Math.max(.045, roh[i], roh[i + 1], roh[i + 2])
        zug = (.045 / pegel - 1) * rahmen + .10 * hinten
        break
      }
      // Das Bild steht rund drei Meter hinter seinem Rahmen. Es soll
      // als Erstes auftauchen, erst danach die Bühne vor ihm.
      case 'bild_hinten': zug = (.33 + .02 * q.impuls) * bild; break
      case 'buehne': zug = -.45 * rahmen + .26 * hinten; break
      case 'leisten': zug = -.48 * rahmen + .14 * hinten; break
      default: continue
    }
    licht(roh, i, q.staerke, zug)
  }
}

function eliseIndoor({ gruppen, roh, zustand }, t, q) {
  // In beiden Dreiecken ist a der Querbalken, b die Schräge rechts,
  // c die Schräge links. Versetzt zwei gegensinnige Winkel freilegen.
  const links = q.hand === 'l'
  const eins = bogen(t, q.art === 'eins' ? 4 : 1, 8, 16, 23)
  const zwei = bogen(t, 7, 12, 18, 26)
  const schlitz = bogen(t, 10, 16, 20, 27)
  const oben = bogen(t, 17.5, 20, 21, 25)
  const tresenDunkel = bogen(t, 11, 16, 20, 24)
  // Das Lichtbuch selbst zieht bisweilen den Nebel auf. Nur dann ist
  // die warme Antwort unter dem Rost ganz zu sehen.
  const unten = bogen(t, 21, 24, 25, 32) * (.60 + .40 * (zustand?.offen ?? 0))
  for (let j = 0, i = 0; j < gruppen.length; j++, i += 3) {
    let zug
    switch (gruppen[j].name) {
      case 'dreieck_1a': zug = -.76 * eins; break
      case 'dreieck_1b': zug = (links ? -.48 : .19) * eins; break
      case 'dreieck_1c': zug = (links ? .19 : -.48) * eins; break
      case 'dreieck_2a': zug = -.76 * zwei; break
      case 'dreieck_2b': zug = (links ? .19 : -.48) * zwei; break
      case 'dreieck_2c': zug = (links ? -.48 : .19) * zwei; break
      case 'led_1': zug = -.52 * eins; break
      case 'led_2': zug = -.64 * zwei; break
      case 'led_3': zug = -.67 * schlitz; break
      case 'blau_links_b': zug = .23 * (links ? eins : zwei); break
      case 'blau_rechts_b': zug = .23 * (links ? zwei : eins); break
      // Die mittlere Deckenstrecke verschwindet teilweise im Nebel.
      // Hinter ihr bleibt das kleine, fünfte Dreieck frei stehen.
      case 'dreieck_3': zug = -.47 * schlitz; break
      case 'dreieck_4': zug = -.30 * schlitz; break
      case 'dreieck_5': zug = .24 * schlitz; break
      case 'gegen': zug = -.62 * schlitz; break
      // Am selben Ort wechselt das Licht die Höhe. Erst die Schatten
      // der Leute auf dem Gitter, dann der Tresen ein Stockwerk tiefer.
      case 'rost': zug = (.33 + .02 * q.impuls) * oben; break
      case 'bar': zug = -.71 * tresenDunkel + .31 * unten; break
      default: continue
    }
    licht(roh, i, q.staerke, zug)
  }
}

export function zauber(L, s, q) {
  const t = q.seit
  if (q.staerke <= 0 || t <= 0 || t >= q.dauer) return
  if (q.raum === 'kisskat') kisskat(L, t, q)
  else if (q.raum === 'elise-indoor') eliseIndoor(L, t, q)
}
