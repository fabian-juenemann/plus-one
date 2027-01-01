import { sichtbar, frei } from './crew.js'

const weich = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
const ort = T => .5 + T.x / T.tiefe * (1333 / 1920)
const ruhig = m => m === 'ankommen' || m === 'groove'

// Die Platte darf einen anderen Puls haben als die vorige. Wenn zwei
// Menschen Platz haben, entscheidet der musikalische Akzent zwischen ihnen.
function platz(B, hand, aussen) {
  const M = B.menschen, F = M?.film
  if (B.raum?.id !== 'globe' || F?.d?.id !== 'globe' || F.M !== M ||
      F.szenenTempo || !ruhig(F.moment)) return
  const x = hand === 'l' ? (aussen ? .25 : .42) : (aussen ? .81 : .69)
  let gast
  for (const T of F.T) {
    const c = T.f?.tanz?.[T.tanz]
    if (!c?.hoch || T.schub || !(T.tempo > .94) || (ort(T) < .5) !== (hand === 'l') ||
        !frei(F, T, c) || !sichtbar(M, T, 4.65)) continue
    const weg = Math.abs(ort(T) - x)
    if (!gast || weg < gast.weg) gast = { F, T, c, weg }
  }
  return gast
}

// Nur das Stabpaar der eigenen Seite antwortet. Dieselbe Farbe und
// derselbe Lichtschutz wie am Pult. Die nächste Fingerlampe bleibt additiv.
function paar(L, hand) {
  const i = hand === 'l' ? 0 : 1
  const reihe = nr => 3 * L.gruppen.findIndex(g => g.rolle === 'staebe' && g.nr === nr + i)
  const vorn = reihe(4), mitte = reihe(2)
  if (vorn >= 0 && mitte >= 0 && L.roh?.length > Math.max(vorn, mitte) + 2) return { vorn, mitte }
}

function belegt(z, s) {
  return !ruhig(z.moment) || !z.ton || z.schluss ||
    s >= z.tausch?.ab && s < z.tausch?.schlag ||
    ['dunkel','strahl','weiss','hell'].some(name => {
      const t = s - z.wirkung?.get(name)?.schlag
      return t >= 0 && t < 12
    })
}

export function galerie(B) {
  let gast, ab, ende, letzter
  function los() {
    if (gast?.F.szenenTempo === tempo) gast.F.szenenTempo = null
    gast = null
  }
  function passt() {
    const { F, T, c } = gast
    return F === B.menschen?.film && F.d?.id === 'globe' && F.T.includes(T) &&
      F.szenenTempo === tempo && ruhig(F.moment) && !T.schub &&
      frei(F, T, c) && sichtbar(F.M, T, 4.65)
  }
  function tempo(T, normal, moment) {
    if (!gast || T !== gast.T) return normal
    if (normal !== 1 || !ruhig(moment) || !passt()) { los(); return normal }
    // tanze() glättet den Schritt und findet selbst in den Beat zurück.
    return letzter >= gast.einsatz && letzter < ende ? gast.ziel : normal
  }
  function bereit(L, s, hand) {
    const z = L.zustand, p = L.puls?.aus
    if (!L.gruppen || belegt(z, s)) return false
    const lampen = paar(L, hand)
    if (!lampen) return false
    // Keine erfundene Kick bei fehlender Partitur. Nur die echte Spur
    // am Ohr darf die Richtung der kurzen Bewegung umkehren.
    const aussen = !!(p?.echt && p.deck?.laeuft && p.kick > .22 && p.kick > p.hihat && p.kick > p.klatsche)
    const wahl = platz(B, hand, aussen)
    if (!wahl) return false
    const einsatz = hand === 'l' ? .75 : 1.5
    gast = { ...wahl, ...lampen, einsatz, aussen, ziel: aussen ? .31 : .38 }
    ab = s
    letzter = 0
    ende = einsatz + (aussen ? 1.125 : 1.25)
    gast.F.szenenTempo = tempo
    return true
  }
  function bild(L, s, hand, treffer) {
    const z = L.zustand, t = s - ab
    if (!gast || t < letzter || t - letzter >= .5 || t >= 4 || belegt(z, s) || !passt()) {
      los()
      return null
    }
    letzter = t
    const { aussen, vorn, mitte, T, einsatz } = gast
    const druck = weich((t - .25) / .95) * weich((4 - t) / 2)
    const weg = weich((t - .45) / 1.65)
    const hub = druck * (z.sanft === false ? .16 : .115)
    // Ein einmaliger weicher Zug zwischen den zwei Reihen. Keine neue
    // Helligkeitsspitze bei schnellem Weitertippen oder nächster Kick.
    for (const [i, anteil] of [[vorn, aussen ? weg : 1 - weg], [mitte, aussen ? 1 - weg : weg]]) {
      const w = L.roh, platz = 1 - weich(Math.max(w[i], w[i + 1], w[i + 2]) / .85)
      for (let k = 0; k < 3; k++) w[i + k] += z.ton[k] * hub * anteil * platz
    }
    return { raum: 'globe', galerie: true, hand, treffer, seit: t, dauer: 4, staerke: druck,
      figur: T.figur, x: ort(T), aussen, einsatz, ziel: t >= einsatz && t < ende ? gast.ziel : 1 }
  }
  return { bereit, bild, los }
}
