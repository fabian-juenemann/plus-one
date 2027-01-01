// Die Lichtbücher setzen in jedem Bild ihre eigenen Pegel. Eine Blende
// verändert nur das Verhältnis der Leuchten untereinander, nie ihren Farbton.
function weich(x) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  return x * x * (3 - 2 * x)
}

function bogen(t, an, da, bis, aus) {
  return weich((t - an) / (da - an)) * weich((aus - t) / (aus - bis))
}

function pegel(rgb, i, anteil, zug) {
  const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2]
  if (zug > 0) {
    // Kein zusätzlicher Anschlag auf Rot oder Orange. Auch auf den anderen
    // Farben höchstens 0,08 im stärksten Kanal. Dunkles bleibt dunkel.
    const spitze = Math.max(r, g, b)
    if (spitze <= 0 || spitze >= 1) return
    if (r > 0) zug *= weich((Math.max(g, b) / r - .44) / .24)
    zug = Math.min(zug, Math.min(.08, 1 - spitze) / spitze)
  }
  const k = 1 + zug * anteil
  rgb[i] = r * k
  rgb[i + 1] = g * k
  rgb[i + 2] = b * k
}

// KissKat. Die Hand am Pult darf jederzeit in die Szene greifen. Das
// Lichtbuch kennt den weichen Verlauf beider Fächerhälften bereits.
// Den eigenen Schatten am getroffenen Kopf lösen, ohne einen neuen
// Anschlag zu erzeugen. Das gilt auch bei schnell wechselnden Händen.
function freigeben(zug, griff) {
  return zug < 0 ? zug * (1 - .86 * griff) : zug
}

function bitte(L, q, t, an) {
  const rahmen = bogen(t, an, 6.75, 23.5, 31.7)
  const ruf = bogen(t, an, 6.25, 8, 11.75)
  const antwort = bogen(t, 8.75, 12, 14.25, 17.75)
  const beide = bogen(t, 17.75, 20, 21.75, 26.5)
  const mitte = bogen(t, 20.25, 22.75, 24.5, 29)
  const links = q.hand === 'l'
  const l = links ? ruf : antwort, r = links ? antwort : ruf
  const gemeinsam = .93 * beide
  const linksNah = -.78 * rahmen + .97 * l + gemeinsam
  const rechtsNah = -.78 * rahmen + .97 * r + gemeinsam
  const h = L.zustand?.handruf, kraft = L.zustand?.handKraft ?? 0
  const l1 = kraft * (h?.l?.ruf ?? 0), l2 = kraft * (h?.l?.echo ?? 0)
  const r1 = kraft * (h?.r?.ruf ?? 0), r2 = kraft * (h?.r?.echo ?? 0)
  // Die Bar rechts und die Bühne links stehen weit hinter den Menschen.
  // Erst dreht die Hand oben das Licht, dann zeichnet es die Schultern.
  const fern = bogen(t, an + 1.25, 7.5, 8.75, 12.75)
  const zurueck = bogen(t, 10.25, 13, 14.75, 18)
  const hintenL = links ? fern : zurueck, hintenR = links ? zurueck : fern
  const rgb = L.roh
  for (let j = 0; j < L.gruppen.length; j++) {
    let zug
    switch (L.gruppen[j].name) {
      // Das Schwarzlicht, die gemalten Punkte, das Tuch und das Licht
      // auf der ersten Reihe behalten durchgehend das Bild des Spielers.
      case 'flut_links': zug = freigeben(linksNah, .55 * l2); break
      case 'flut_rechts': zug = freigeben(rechtsNah, .55 * r2); break
      case 'faecher_l1': zug = freigeben(linksNah, l1); break
      case 'faecher_l2': zug = freigeben(linksNah, l2); break
      case 'faecher_r1': zug = freigeben(rechtsNah, r1); break
      case 'faecher_r2': zug = freigeben(rechtsNah, r2); break
      case 'faecher_m1': zug = freigeben(-.78 * rahmen + .8 * mitte, l2); break
      case 'faecher_m2': zug = freigeben(-.78 * rahmen + .8 * mitte, r2); break
      case 'blender': zug = -.80 * rahmen; break
      case 'segel': zug = -.48 * rahmen; break
      case 'bar': zug = -.8 * rahmen + .8 * hintenR + .51 * mitte; break
      case 'buehne': zug = -.8 * rahmen + .8 * hintenL + .51 * mitte; break
      case 'lauf_1': case 'lauf_2': case 'lauf_3': case 'leisten':
        zug = -.8 * rahmen + .36 * hintenL; break
      case 'flut_hinten': zug = -.74 * rahmen + .82 * mitte; break
      default: continue
    }
    pegel(rgb, 3 * j, q.staerke, zug)
  }
}

// Elise Indoor. Vorn unter der Decke und oben auf dem Rost stehen zwei
// Gruppen. In der Mitte fehlt Licht, bis beide denselben Schritt machen.
function oben(L, q, t, an) {
  const nah = bogen(t, an, 6.75, 9, 12.5)
  const abstand = bogen(t, an, 9.5, 20, 24)
  const rost = bogen(t, 8.5, 12, 14.5, 18)
  // Während die Hände noch oben sind, verschwinden die Beine über
  // der Bar im Schatten. Auf +24 zeichnet das wiederkehrende Gegenlicht
  // die Menschen in der Mitte unter dem dritten Dreieck nach.
  const schatten = bogen(t, 14.5, 19, 20.25, 24)
  const zusammen = bogen(t, 20.25, 24, 25.75, 31.75)
  // Auf +24 löst sich nur das mittlere Dreieck aus der Lücke. Die
  // beiden Nachbarn und der Glanz an den Wänden kommen später zurück.
  const neben = bogen(t, an, 9.5, 25, 31.5)
  const kante = bogen(t, an, 6.75, 8, 12.25)
  const links = q.hand === 'l'
  const l = links ? kante : 0, r = links ? 0 : kante
  const rgb = L.roh
  for (let j = 0; j < L.gruppen.length; j++) {
    let zug
    switch (L.gruppen[j].name) {
      // Kante b liegt vom Pult aus rechts, c links. Die schmale Seite
      // am zweiten Dreieck übernimmt den Griff, bevor der Rost antwortet.
      case 'dreieck_1a': zug = .08 * nah - .72 * zusammen; break
      case 'dreieck_1b': zug = .10 * r - .69 * l - .72 * zusammen; break
      case 'dreieck_1c': zug = .10 * l - .69 * r - .72 * zusammen; break
      case 'dreieck_2a': zug = -.72 * neben; break
      case 'dreieck_2b': zug = -.72 * neben + .50 * r; break
      case 'dreieck_2c': zug = -.72 * neben + .50 * l; break
      case 'dreieck_3': zug = -.80 * abstand + .14 * zusammen; break
      case 'dreieck_4': zug = -.73 * neben; break
      case 'dreieck_5': zug = -.64 * nah + .12 * rost - .61 * zusammen; break
      case 'led_1': zug = .08 * nah - .56 * zusammen; break
      case 'led_2': zug = -.76 * abstand + .13 * zusammen; break
      case 'led_3': zug = -.67 * neben + .42 * rost; break
      case 'rost': zug = -.72 * nah + .21 * rost - .74 * schatten; break
      case 'gegen': zug = -.77 * abstand + .14 * zusammen; break
      case 'violett_links': case 'violett_rechts': zug = -.67 * neben; break
      // a zeigt auf die erste Reihe, b auf die Folie. Der Reflex
      // gegenüber erreicht die Wand gleichzeitig mit dem Schritt oben.
      case 'blau_links_a': zug = .11 * l - .68 * r - .66 * neben * (1 - kante); break
      case 'blau_rechts_a': zug = .11 * r - .68 * l - .66 * neben * (1 - kante); break
      case 'blau_links_b': zug = -.74 * neben + (links ? 0 : .79 * rost); break
      case 'blau_rechts_b': zug = -.74 * neben + (links ? .79 * rost : 0); break
      default: continue
    }
    pegel(rgb, 3 * j, q.staerke, zug)
  }
}

export function zauber(L, s, q) {
  if (!q || !(q.staerke > 0 && q.seit > 0 && q.seit < q.dauer)) return
  if (L.raum?.name && L.raum.name !== q.raum) return
  // Das Lichtbuch hält die ersten vier Schläge des Drops für sich.
  const t = 32 * q.seit / q.dauer, an = q.art === 'eins' ? 4 : 0
  if (t <= an) return
  if (q.raum === 'kisskat') bitte(L, q, t, an)
  else if (q.raum === 'elise-indoor') oben(L, q, t, an)
}
