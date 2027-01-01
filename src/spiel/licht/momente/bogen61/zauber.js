// Sunrise. Drei Anschläge wandern vom Pult weg. Den vierten schickt
// die Bar zurück. Beim Öffnen haben die Jalousien zwei Takte für sich.
function weich(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
}

function klang(t, gipfel, an, steht, aus) {
  const b = t - gipfel
  return b < 0 ? weich(1 + b / an) : 1 - weich((b - steht) / aus)
}

// Pro Fenster die letzten benutzten Finger festhalten. Das Lichtbuch kennt
// nur einen Zeitstempel je Finger. Bei weniger als vier verschiedenen Fingern
// spiegelt sich die letzte Hand. Neue Eingaben haben weiter ihr eigenes Licht.
const wege = new WeakMap()

function weg(gruppen, finger, ab, rechts) {
  const alt = wege.get(gruppen)
  if (alt && alt.rechts === rechts && Math.abs(alt.ab - ab) < .01) return alt
  const hand = rechts ? 1 : -1
  const x = [hand * .80, -hand * .68, -hand * .96, hand * .95]
  let vor = ab + .001
  for (let j = 3; j >= 0 && finger; j--) {
    let letzter = ab - 32, f = -1
    for (let i = 0; i < 10; i++) {
      if (finger[i] >= 0 && finger[i] > letzter && finger[i] < vor) {
        letzter = finger[i]
        f = i
      }
    }
    if (f < 0) break
    vor = letzter
    // Kleine Finger ganz außen, Daumen näher zur Mitte. Beim vierten
    // Anschlag gibt die von der Regie übergebene Hand die Richtung vor.
    const seite = j === 3 ? hand : f < 5 ? -1 : 1
    const ort = .55 + .10 * Math.abs(f - 4.5)
    x[j] = seite * (j === 3 ? .6 + .4 * ort : ort)
  }
  const spur = { ab, rechts, x }
  wege.set(gruppen, spur)
  return spur
}

function anteil(ort, x) {
  return Math.max(0, 1 - Math.abs(ort - x))
}

// Nur die Intensität einer bereits leuchtenden Quelle ändern. Unterhalb
// der Schwelle läuft auch ihr Akzent mit dem Grundlicht weich auf null.
function licht(rgb, i, kraft, abzug, akzent = 0, ziel = 0, schwelle = .04) {
  const h = Math.max(rgb[i], rgb[i + 1], rgb[i + 2])
  if (!(h > 0)) return
  const dazu = akzent * Math.max(0, ziel - h * (1 - abzug)) / Math.max(h, schwelle)
  const k = 1 + kraft * (dazu - abzug)
  rgb[i] *= k
  rgb[i + 1] *= k
  rgb[i + 2] *= k
}

export function zauber(L, s, q) {
  if (q?.raum !== 'sunrise' || !(q.seit >= 0 && q.seit < 32)) return
  if (L.raum?.name && L.raum.name !== q.raum) return
  const z = L.zustand, t = q.seit, rgb = L.roh
  if (z?.moment === 'halt' || z?.moment === 'rast' || z?.moment === 'aufbau') return
  const x = weg(L.gruppen, z?.finger, s - t, q.hand === 'r').x
  const tag = z?.tag ?? 0
  const motor = z?.auf ? weich((tag - .82) / .18) : 1
  const kraft = q.staerke * motor * weich(t / 6) * weich((32 - t) / 4.5)
  if (!(kraft > 0)) return

  // B liegt über der Tanzfläche, C hinten an der Bar. In der Lücke nach
  // dem dritten Echo treten auch die warmen Punkte zurück.
  const b1 = klang(t, 8, 1.2, .3, 2.8)
  const b2 = klang(t, 12, 1.2, .3, 2.8)
  const b3 = klang(t, 16, 1.2, .45, 2.4)
  const c1 = klang(t, 10, 1.65, .35, 3.25)
  const c2 = klang(t, 14, 1.65, .35, 3.25)
  const c3 = klang(t, 18, 1.65, .25, 2.1)
  const stille = klang(t, 20, 2.75, 2.9, 2.6)
  const c4 = klang(t, 24, 1.05, 1.05, 4) * (.93 + .07 * (q.impuls ?? 0))
  const b4 = klang(t, 26, 1.85, 1.25, 4)
  const rueck = weich((t - 27) / 5)
  const schatten = (.54 + .25 * stille) * (1 - .72 * rueck)
  const sonne = tag * (1 - (z?.wolke ?? 0))
  const wand = klang(t, 24.75, 1.6, 1.5, 4) * sonne
  const saeule = klang(t, 26.5, 2.5, 1, 4) * sonne
  const glas = klang(t, 27.5, 3, 1, 3.5)
  // Im freien Nachklang am Tag stehen die Isolatorbirnen für die
  // Lichterkette der ersten vier Tasten in Barn. Kein neues Farbmotiv.
  const kette = q.art === 'fenster' ? tag * (.36 * (c1 + c2 + c3) + .84 * b4) : 0

  for (let i = 0; i < L.gruppen.length; i++) {
    const g = L.gruppen[i], j = i * 3
    if (g.rolle === 'decke') {
      let ort, hinten = false
      switch (g.name) {
        case 'decke_b1': ort = -1; break
        case 'decke_b2': ort = 0; break
        case 'decke_b3': ort = 1; break
        case 'decke_c1': ort = -1; hinten = true; break
        case 'decke_c2': ort = 0; hinten = true; break
        case 'decke_c3': ort = 1; hinten = true; break
        default: continue
      }
      const drei = (hinten ? c1 : b1) * anteil(ort, x[0]) +
        (hinten ? c2 : b2) * anteil(ort, x[1]) +
        (hinten ? c3 : b3) * anteil(ort, x[2])
      const vier = (hinten ? c4 : b4) * anteil(ort, x[3])
      const ziel = hinten ? .81 - .59 * tag : .94 - .69 * tag
      const note = z?.felder?.[g.nr]?.note
      const frisch = note ? weich(1 - (s - note.schlag) / 1.3) : 0
      const griff = ort === 0 ? 0 : z?.impuls?.[ort < 0 ? 0 : 1] ?? 0
      const frei = 1 - .85 * Math.max(frisch, griff)
      licht(rgb, j, kraft, schatten * frei, .79 * drei + vier, ziel)
      continue
    }
    switch (g.name) {
      case 'gegen':
      case 'voll':
      case 'boxen':
        licht(rgb, j, kraft, schatten)
        break
      case 'rohr_1':
      case 'rohr_2':
        licht(rgb, j, kraft, .68 * schatten * (1 - (z?.impuls?.[0] ?? 0)))
        break
      case 'isolator':
        licht(rgb, j, kraft, .22 + .58 * stille, kette, .265)
        break
      case 'regal':
        licht(rgb, j, kraft, .18 + .67 * stille, glas, .48 - .21 * tag)
        break
      case 'theke':
        licht(rgb, j, kraft, schatten, .7 * c4, .45 - .36 * tag)
        break
      // Nur bei Tageslicht. Erst das Schwingungsbild über dem Regal,
      // dann die beiden warmen Leuchten an den rechten Pfeilern.
      case 'bild':
        licht(rgb, j, kraft, .45 * schatten, wand, .14, .003)
        break
      case 'industrie':
        licht(rgb, j, kraft, .6 * schatten * (1 - (z?.impuls?.[1] ?? 0)), saeule, .075, .002)
        break
    }
  }
}
