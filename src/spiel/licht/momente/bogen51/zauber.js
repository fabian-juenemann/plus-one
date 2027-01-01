// Einmal auftauchen, kurz im Licht bleiben und mit anderer Geschwindigkeit gehen.
function weich(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
}

function bogen(t, von, auf, bis, aus) {
  return weich((t - von) / (auf - von)) * weich((aus - t) / (aus - bis))
}

// Leistung des vorhandenen Lichts. Der Zuschlag ist ein Höchstwert im
// stärksten Kanal. Erloschene Lampen bleiben aus, auch eine dunkle Scheibe.
function licht(rgb, i, anteil, schatten, plus = 0, schwelle = .27) {
  let k = -schatten
  if (plus > 0) k += plus / Math.max(schwelle, rgb[i], rgb[i + 1], rgb[i + 2])
  if (!k) return
  k = 1 + anteil * k
  rgb[i] *= k
  rgb[i + 1] *= k
  rgb[i + 2] *= k
}

function kstreet(L, t, a, links, puls) {
  // Der erste Blick hinunter geht fast daneben. Ein Spalt am Ende der
  // Gasse, kurz verdeckt, dann sieht man die Leute dort im Gegenlicht.
  const u = t + (links ? .55 : -.45)
  const spalt = bogen(u, 3.7, 5.9, 6.35, 8.5)
  const hof = bogen(t, 8, 11.6, 13.6, 16.9)
  const fern = bogen(t, 4, 9.5, 12, 16.8)
  const davor = bogen(t, 2, 9.5, 14, 15.75)
  const gasse = bogen(t, 3, 10.6, 19.8, 29)

  // Das letzte Stück Licht fehlt über den Köpfen. Der Blick springt
  // auf +16 nach vorn, während das Tor noch einen Spalt offen steht.
  // Im Groove sind die Kreuzstrahler ganz aus. Die Papierlaternen vorn
  // holen die Gesichter schon einen halben Schlag vor ihnen aus dem Dunkel.
  const papier = bogen(t, 13.65, 15.65, 16.85, 21.5)
  const nah = bogen(t, 14.45, 15.88, 17.85, 22.8)
  const saum = bogen(t, 16.9, 19, 20.25, 26.4)
  const kante = bogen(t, 15.4, 15.9, 16.15, 16.85) * puls
  const wieder = bogen(t, 20.5, 22.9, 23.8, 28.5)
  const erste = bogen(t, 6, 11, 15.75, 21.3)
  const zweite = bogen(t, 3.8, 9, 18.5, 24.7)
  const dritte = bogen(t, 2.5, 6.8, 17.4, 27.1)
  const vierte = bogen(t, 1, 5.2, 14.7, 28.8)
  const rgb = L.roh
  // Schilder, Daumenfenster und die Ketten einer guten Zeile bleiben frei.
  for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
    switch (L.gruppen[j].name) {
      case 'hoftor_licht': licht(rgb, i, a, 0, .079 * spalt + .24 * hof, .05); break
      case 'laternen_hinten': licht(rgb, i, a, .31 * fern, .095 * wieder); break
      case 'neon_oben_4': licht(rgb, i, a, .74 * vierte); break
      case 'neon_oben_3': licht(rgb, i, a, .78 * dritte); break
      case 'neon_oben_2': licht(rgb, i, a, .69 * zweite); break
      case 'neon_oben_1': licht(rgb, i, a, .61 * erste); break
      case 'lampions': licht(rgb, i, a, .69 * gasse); break
      case 'kugel_licht': licht(rgb, i, a, .63 * gasse); break
      case 'drop_vorn': licht(rgb, i, a, .77 * davor, .375 * nah + .018 * kante, .41); break
      case 'laternen_vorn': licht(rgb, i, a, .64 * davor, .36 * papier + .11 * saum, .39); break
    }
  }
}

function housegarden(L, t, a, links, puls) {
  // Das Glas liegt immer links, die Fransenlampe immer rechts. Die
  // gespielte Seite bemerkt die andere zuerst. Beide verpassen sich.
  const suche = bogen(t, 1.3, 4.9, 5.8, 9.6)
  const gegenueber = bogen(t, 7.3, 9.45, 10.35, 13.5)
  const linksDa = links ? suche : gegenueber
  const rechtsDa = links ? gegenueber : suche
  const leise = bogen(t, 1, 8.8, 21.1, 30.9)
  // Eine Schulter vor hellem Putz. Dann schiebt sich der Schatten
  // der Jacke von einer Seite vor die andere. Das Glas bleibt stehen.
  const tiefe = bogen(t, 8, 13.6, 18.2, 21.2)
  const putz = bogen(t, 11.25, 15, 16.65, 19.65)
  const zuerst = bogen(t, 10.6, 14.25, 17.3, 19.75)
  const danach = bogen(t, 12.2, 15.85, 19.45, 21.35)
  const schattenL = links ? zuerst : danach
  const schattenR = links ? danach : zuerst
  // Auf +20 ist nur eine Gesichtshälfte frei. Erst einen Schlag später
  // treffen sich die beiden schrägen Fluter in der zweiten Reihe.
  const fund = bogen(t, 17.8, 19.8, 21.7, 25.25)
  const antwort = bogen(t, 19.8, 21.1, 23.2, 27.7)
  const l = links ? fund : antwort
  const r = links ? antwort : fund
  const kante = bogen(t, 19.55, 19.95, 20.2, 20.8) * puls
  const glanz = bogen(t, 20.7, 22.1, 22.5, 24.35)
  const bleibt = bogen(t, 22.6, 24.6, 26.6, 31.7)
  const rgb = L.roh
  for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
    switch (L.gruppen[j].name) {
      case 'wand': licht(rgb, i, a, .81 * leise * (1 - .8 * putz), .235 * putz, .08); break
      case 'balken': licht(rgb, i, a, .81 * leise); break
      case 'gegenlicht': licht(rgb, i, a, .36 * fund, .50 * tiefe, .52); break
      case 'scheiben_blau': licht(rgb, i, a, 0, .176 * linksDa, .37); break
      case 'scheiben_gelb': licht(rgb, i, a, 0, .21 * l, .41); break
      case 'pflanzen_links': licht(rgb, i, a, 0, .123 * linksDa + .093 * l); break
      case 'pflanzen_rechts': licht(rgb, i, a, 0, .117 * rechtsDa + .092 * r); break
      case 'fransenlampe': licht(rgb, i, a, .34 * schattenR, .138 * rechtsDa + .16 * bleibt); break
      case 'stehlampen': licht(rgb, i, a, .38 * schattenR, .14 * r); break
      case 'spots_links': licht(rgb, i, a, .76 * schattenL, (.425 + .02 * kante) * l, .46); break
      case 'spots_rechts': licht(rgb, i, a, .76 * schattenR, (.425 + .02 * kante) * r, .46); break
      case 'pailletten': licht(rgb, i, a, 0, .16 * glanz); break
    }
  }
}

export function zauber(L, s, q) {
  const t = q.seit
  if (!(q.staerke > 0 && t > 0 && t < 32)) return
  const a = q.staerke * (q.art === 'eins' ? weich(t / 4) : 1)
  const links = q.hand === 'l', puls = q.impuls ?? 0
  if (q.raum === 'kstreet') kstreet(L, t, a, links, puls)
  else if (q.raum === 'housegarden') housegarden(L, t, a, links, puls)
}
