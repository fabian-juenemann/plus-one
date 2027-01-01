// Einmal nach einer echten Phrase. Die letzte Hand bleibt für acht Schläge
// dieselbe. Das Lichtbuch schreibt roh in jedem Bild vor uns neu.
function auf(t, a, b) {
  if (t <= a) return 0
  if (t >= b) return 1
  const x = (t - a) / (b - a)
  return x * x * (3 - 2 * x)
}

function dimmer(w, i, k) {
  w[i] *= k
  w[i+1] *= k
  w[i+2] *= k
}

function spitze(w, i) {
  return Math.max(w[i], w[i+1], w[i+2])
}

// Als drehte sich jemand zu uns. Erst der Umriss hinter
// den Stäben, dann für einen Augenblick die Wange im Rücklicht vom Pult.
// Eine laufende Handspur bleibt erhalten. Bei bereits heller Röhre
// verschwindet der Zusatz, ohne deren eigenen Anschlag zu dämpfen.
function reflektiere(w, i, hub) {
  const x = spitze(w, i)
  const h = hub / (1 + x / .04)
  if (x > 0) dimmer(w, i, 1 + h / x)
  else {
    w[i] = .93 * h
    w[i+1] = .97 * h
    w[i+2] = h
  }
}

function trezor(L, t, links, a) {
  const z = L.zustand, k = z.keller
  // Der Schalter, das Restlicht und die schwarze Fuge gehören dem Buch.
  const weiss = z.trezorDunst != null
  if (z.moment === 'einlass' || !k || k.kontakt && !k.kontakt.aus ||
      k.an < 1 || k.schwarz > 0 || weiss && z.trezorNebel) return
  const w = L.roh
  // Antwort gegenüber der letzten Hand, neben der laufenden Fingerspur.
  const rand = links ? 'blitz_menge_r' : 'blitz_menge_l'
  const rueck = links ? 'blitz_hinten_r' : 'blitz_hinten_l'
  let r = -1, h = -1, offen = weiss ? 1 : 0
  for (let j = 0; j < L.gruppen.length; j++) {
    const n = L.gruppen[j].name
    if (n === rand) r = j * 3
    if (n === rueck) h = j * 3
    if (!weiss && n === 'rot_gang') offen = auf(spitze(w, j * 3), .01, .12)
  }
  if (r < 0 || !offen || !weiss && h < 0) return
  // Keine neue Röhre in der weißen Fassung, auch zwischen ihren Blitzen.
  if (weiss) {
    const x = spitze(w, r)
    if (x > 0) dimmer(w, r, 1 + a * .38 / (1 + x / .04))
    return
  }
  const weiter = auf(t, 1.65, 3.65)
  const blick = weiter * (1 - auf(t, 4.1, 6.35))
  reflektiere(w, r, a * offen * (links ? .014 : .017) * (1 - .40 * weiter))
  if (blick) reflektiere(w, h, a * offen * .0045 * blick)
}

// Rechts schließt sich der Lichtspalt im Treppenhaus. Während die Wand
// dahinter dunkler wird, fällt die Antwort aus der Bar durch das Gitter.
// Mit der linken Hand läuft es umgekehrt.
// Nur bestehendes Licht umverteilen, samt den Filtern der laufenden Platte.
function berghall(L, t, links, a) {
  const w = L.roh
  const weg = auf(t, 1.55, 5.85)
  const dort = links ? weg : 1 - weg
  const leise = auf(t, .35, 2.1) * (1 - auf(t, 5.55, 7.55))
  for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
    const n = L.gruppen[j].name
    let ziel
    switch (n) {
      case 'nischen': case 'bar': ziel = 1 - dort; break
      case 'oben': case 'treppe': ziel = dort; break
      // Nur den Hintergrund senken. Der warme Spalt bleibt oben stehen.
      case 'unten': dimmer(w, i, 1 - a * leise * .47); continue
      default: continue
    }
    const x = spitze(w, i)
    if (x > 0) {
      const faktor = n === 'oben' || n === 'nischen' ? 1.9 : 1.15
      dimmer(w, i, 1 + a * (ziel * faktor / (1 + x / .068) - (1 - ziel) * .63))
    }
  }
}

export function antwort(L, s, q) {
  const z = L?.zustand
  if (!q || !z || !Number.isFinite(s) || !(q.seit > 0 && q.seit < 8) ||
      !(q.staerke > 0 && q.staerke <= 1) || !(q.treffer > 0) ||
      q.hand !== 'l' && q.hand !== 'r' || q.raum !== L.raum?.name ||
      z.raum !== q.raum || !L.roh || !L.gruppen?.length ||
      L.inszenierung?.hauptbild || L.saalZiel < .5 || L.drops?.e ||
      z.ruht || z.frei || z.getragen || z.vier || z.handschluss ||
      z.schlaglicht || L.schlaglicht?.nach || z.gipfel || z.gross > .01 ||
      z.art === 'eigen' || z.art === 'frei' || z.bogen === 'handruhe' ||
      (z.moment !== 'ankommen' && z.moment !== 'groove' &&
       z.moment !== 'klein' && z.moment !== 'einlass') ||
      s >= z.tausch?.ab && s < z.tausch?.schlag) return
  const dunkel = z.wirkung?.get('dunkel')
  if (dunkel && s >= dunkel.schlag && s < dunkel.schlag + 13) return
  const t = q.seit, links = q.hand === 'l'
  // Kein abermaliges Zünden bei schnellen Folgegriffen.
  const a = q.staerke * auf(t, 0, 1.55) * (1 - auf(t, 5.2, 8))
  if (q.raum === 'trezor') trezor(L, t, links, a)
  if (q.raum === 'berghall') berghall(L, t, links, a)
}
