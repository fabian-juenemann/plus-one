// Waterbridge. Die Bühne berechnet led_b00 bis led_b23 erst nach Licht.bild.
// Daher nur Bar und Deckenspots im Raum sowie genau ein Einsatz über die
// vorhandene Tipp-Liste der Decke. Das Muster und die Griffe laufen weiter.
const spur = new WeakMap()

function weich(x) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  return x * x * (3 - 2 * x)
}

function bogen(b, an, voll, los, aus) {
  return weich((b - an) / (voll - an)) * weich((aus - b) / (aus - los))
}

// Am letzten sichtbaren Fingerpunkt die Farbe und die Spalte ablesen.
// Wörter, Ringe und ungespielte Spalten kommen dafür nicht infrage.
function merke(p, D, z, s, hand) {
  if (!z?.finger || !D.tipps.length) return
  for (let i = D.tipps.length - 1; i >= 0; i--) {
    const t = D.tipps[i]
    if (t.art !== 'point' || !t.farbe || (t.x < 0) !== (hand === 'l')) continue
    const f = Math.round((t.x + 1) * 4.5)
    if (f < 0 || f > 9 || Math.abs(t.x - (f - 4.5) / 4.5) > .001) continue
    const alt = s - z.finger[f]
    if (!(alt >= 0 && alt < .25)) continue
    p.x = t.x
    p.r = t.farbe[0]
    p.g = t.farbe[1]
    p.b = t.farbe[2]
    return
  }
}

function rueckgabe(L, s, q, a) {
  const D = L.aus?.decke, z = L.zustand
  if (!D?.tipps || q.seit > 16 || !Number.isFinite(s)) return
  const ab = s - q.seit
  let p = spur.get(L.gruppen)
  if (!p || Math.abs(p.ab - ab) > 16) {
    p = { ab, gesendet: false, x: 0, r: 0, g: 0, b: 0 }
    spur.set(L.gruppen, p)
  }
  if (p.gesendet) return
  if (D.tipps.length) {
    merke(p, D, z, s, q.hand)
    return // Echte Griffe und Wortwellen haben den ganzen Frame für sich.
  }
  if (q.seit < 15.5 || !(D.an > .1)) return
  const links = q.hand === 'l'
  const getroffen = p.x !== 0 && (p.x < 0) === links
  const farbe = getroffen ? [p.r, p.g, p.b] : D.farben?.[links ? 1 : 2]
  if (!farbe || !Number.isFinite(farbe[0] + farbe[1] + farbe[2])) return
  // Auch eine einzelne Taste lange vor der Szene genügt. Ohne neue
  // Fingerspur sitzt der Ring in der mittleren Spalte dieser Hand.
  const x = getroffen ? p.x : (links ? -5 : 5) / 9
  // Der Fokus liegt 3,10 m ab Deckenbeginn, der beginnt 1,25 m hinter
  // dem Auge. Bei 1,5 m je Schlag kommt der Bogen auf 16 ins Blickfeld.
  const kraft = (z?.sanft === false ? .65 : .52) * a
  D.tipps.push({ art: 'ring', x, kraft, tempo: 1.5,
    farbe: getroffen ? farbe : [farbe[0], farbe[1], farbe[2]] })
  p.gesendet = true
}

export function zauber(L, s, q) {
  if (q?.raum !== 'waterbridge' || q.art !== 'fenster' || !(q.staerke > 0) ||
      !(q.seit > 0 && q.seit < 32) || (q.hand !== 'l' && q.hand !== 'r')) return
  const z = L.zustand
  if (z && (z.frei || z.art === 'frei' || z.ruht || z.getragen || z.vier ||
      z.gipfel || (z.gipfelAb != null && z.gipfelAb >= 0) || z.himmel?.sonne > 0 ||
      (z.moment !== 'groove' && z.moment !== 'rollen'))) return
  const a = q.staerke * weich((.50 - (z?.tag ?? z?.nacht ?? 0)) / .05)
  if (!(a > 0)) return
  rueckgabe(L, s, q, a)

  // An der Bar hinten hebt jemand sein Glas. Das Glas verschwindet
  // vor dem Einsatz aus dem Licht. Die sechs Deckenleuchten über der
  // Menge nehmen die Geste auf, beim Auslaufen antwortet die Bar.
  const b = q.seit
  const glas = bogen(b, 1, 6, 6.5, 11)
  const blick = bogen(b, 8, 14.5, 17.5, 22)
  const ankunft = bogen(b, 19.5, 22, 23, 31)
  const bar = 1 + a * (.42 * glas - .51 * blick + .29 * ankunft)
  const licht = a * bogen(b, 12, 16, 16.8, 22) * (.97 + .03 * (q.impuls ?? 0))
  const r = L.roh
  for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
    const name = L.gruppen[j].name
    let k
    if (name === 'bar') k = bar
    else if (name === 'spots') {
      // Das originale Handlicht bleibt vollständig erhalten. Die
      // Spots bekommen höchstens .14 dazu, in ihrem bisherigen Ton.
      k = 1 + .14 * licht / (.10 + Math.max(r[i], r[i + 1], r[i + 2]))
    } else continue
    r[i] *= k
    r[i + 1] *= k
    r[i + 2] *= k
  }
}
