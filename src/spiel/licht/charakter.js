/**
 * Was bleibt, wenn man den Ton abdreht. Die Platte gibt fünf Regler vor,
 * der Raum bestimmt, welche Lampe man damit überhaupt erreichen kann.
 * Einmal beim Auflegen rechnen, auch ohne Stil und ohne Partitur.
 */
const klemm = x => Math.max(0, Math.min(1, x))
const spanne = (x, unten, oben) => Number.isFinite(x) ? klemm((x - unten) / (oben - unten)) : .5
const mitte = () => ({ haerte: .5, ruhe: .5, weite: .5, waerme: .5, dichte: .5 })
const REGLER = ['haerte', 'ruhe', 'weite', 'waerme', 'dichte']

// Die Energie ist auf den lautesten Takt jeder einzelnen Platte bezogen.
// Über die ganze Seite mitteln. Pegel dagegen nur dort vergleichen, wo sie spielt.
function gewicht(p) {
  const e = p.energieJeTakt, P = p.pegelJeTakt, d = P?.schlagzeug, b = P?.bass, r = P?.rest
  let summe = 0, zahl = 0, hoch = 0, trommel = 0, bass = 0, rest = 0, n = 0, nb = 0
  for (let i = 0; i < e?.length; i++) if (Number.isFinite(e[i])) { summe += e[i]; zahl++; hoch = Math.max(hoch, e[i]) }
  for (let i = 0; i < d?.length; i++) {
    if (e?.[i] < .75 * hoch || d[i] < -45 || !Number.isFinite(d[i]) || !Number.isFinite(r?.[i])) continue
    trommel += 10 ** (d[i] / 10); rest += 10 ** (r[i] / 10); n++
    if (Number.isFinite(b?.[i])) { bass += 10 ** (b[i] / 10); nb++ }
  }
  // Ein Bass, der noch im Schlagzeug steckt, ist kein Beweis für einen harten Tritt.
  const getrennt = nb > 0 && bass / nb > 1e-5
  return { energie: spanne(summe / zahl, .63, .93), trocken: n ? spanne(10 * Math.log10(trommel / rest), 1, 23) : .5, vorn: getrennt ? spanne(10 * Math.log10(trommel * nb / (bass * n)), -5, 16) : .5 }
}

// In der Datei steht je Sechzehntel eine Hexziffer, im Puls bereits ihr Wert.
// Leises Übersprechen unter drei zählt auch beim Spielen nicht als Anschlag.
const anschlag = (zeile, i) => (typeof zeile === 'string' ? parseInt(zeile[i], 16) : zeile?.[i]) >= 3
function satz(n) {
  if (!n?.kick?.length) return .5
  let zahl = 0, schlaege = 0
  for (let i = 0; i < n.kick.length; i += 16) {
    let tritt = 0, oben = 0
    for (let j = i; j < i + 16; j++) {
      if (anschlag(n.kick, j)) tritt++
      if (anschlag(n.klatsche, j)) oben++
      if (anschlag(n.hihat, j)) oben++
    }
    if (tritt < 2) continue
    schlaege += tritt + oben; zahl++
  }
  return spanne(schlaege / zahl, 8, 14)
}

/** haerte: Kante, ruhe: lange Bögen, weite: Öffnung, waerme: Mischung, dichte: gleichzeitige Gesten. Keine davon gibt die Blitzrate vor. */
export function charakter(platte, noten) {
  const p = platte ?? {}, bpm = p.spieltempo || p.bpm, stil = (p.genre ?? '').toLowerCase()
  if (!bpm && !stil && !p.energieJeTakt?.length && !p.pegelJeTakt?.schlagzeug?.length && !noten?.kick?.length && !Number.isFinite(p.fliesst) && !p.bassstrecken?.length) return mitte()
  const t = spanne(bpm, 115, 149), { energie: e, trocken: d, vorn: b } = gewicht(p), n = satz(noten)
  let laenge = 0
  if (p.bassstrecken) for (const teil of p.bassstrecken) laenge += Math.max(0, teil.laenge || 0)
  const fluss = spanne(p.fliesst, .42, .98), zug = p.bassstrecken && p.takte > 0 ? klemm(laenge / p.takte) : .5
  const dub = stil.includes('dub'), haus = stil.includes('house'), sanft = stil.includes('deep house') || /downtempo|nu jazz/.test(stil)
  const trance = stil.includes('trance') || p.id === 'heads-earth' // Hörprobe 33 s: Säurefigur über offenem Akkord, trotz leerem Stilfeld
  const stahl = /industrial|hard techno|hardtechno|schranz/.test(stil)
  const minimal = stil.includes('minimal') || p.id === 'dance-by-dawn' // 33 s: zwei trockene Rufe und viel Luft, der Bass steckt im Drumkanal
  const kante = stahl ? .19 : sanft ? -.20 : haus ? -.10 : dub ? -.19 : minimal ? -.12 : trance ? -.065 : 0
  const haerte = klemm(.52 * t + .26 * d + .09 * b + .09 * e + .04 * n + .07 * (.5 - fluss) + kante)
  const ruhe = klemm(.35 * (1 - t) + .27 * fluss + .17 * zug + .21 * (1 - n) + (dub ? .33 : minimal ? .12 : stahl ? -.13 : 0))
  const weite = klemm(.56 * (1 - haerte) + .24 * (1 - d) + .20 * fluss + (trance ? .36 : haus || sanft ? .10 : dub ? -.17 : 0))
  const waerme = klemm(.58 * (1 - haerte) + .24 * (1 - b) + .18 * (1 - d) + (haus || sanft ? .13 : stahl ? -.10 : 0))
  const dichte = klemm(.36 * n + .24 * e + .18 * t + .12 * zug + .10 * (1 - fluss) + (dub ? -.28 : minimal ? -.12 : trance ? .10 : 0))
  return { haerte, ruhe, weite, waerme, dichte }
}

const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const gleich = (a, b) => a === b || (a?.id && a.id === b?.id)

/** Am Pult läuft das nächste Stück schon, bevor man es hört. Nur die Uhr am Ohr darf umschalten.
 * Das Deck im Film liefert mitunter bei jedem Aufruf ein neues Objekt mit derselben Kennung. */
export class Plattenlicht {
  constructor(puls) {
    this.puls = puls; this.aus = mitte(); this.wert = mitte()
    this.vorn = this.hinten = this.erwartet = null; this.bis = -Infinity; this.anteil = 0
  }
  #lies(p, alt) {
    const noten = p.id ? this.puls.hole(p.id) : null
    if (alt && gleich(alt.p, p) && alt.noten === noten) return alt
    return { p, noten, regler: charakter(p, noten) }
  }
  /** Im Hintergrund laden, wenn der Tonregisseur das zweite Deck öffnet. */
  kuendigeAn(p, s) {
    if (!p) return
    this.erwartet = p; this.bis = s; this.bereit = this.#lies(p, this.hinten)
  }
  mische(p, s) {
    if (!p) return
    this.hinten = this.#lies(p, null); this.ab = s; this.anteil = 0
  }
  bild(z, s, dt, halb) {
    let p = this.puls.kanal?.(s)?.deck?.stueck
    if (this.erwartet && s < this.bis && gleich(p, this.erwartet)) p = this.vorn?.p
    if (this.erwartet && s >= this.bis) {
      p = this.erwartet; this.erwartet = null
      this.vorn = this.#lies(p, this.bereit); this.bereit = this.hinten = null; this.anteil = 0
    }
    if (!p) p = this.vorn?.p
    if (!p) return null
    const start = !this.da
    this.vorn = this.#lies(p, this.vorn)
    if (this.hinten && z.moment === 'uebergang' && s >= this.ab) {
      this.hinten = this.#lies(this.hinten.p, this.hinten)
      // Handbetrieb hält in der Schleife. Automatisch öffnet der Mischer das zweite Deck über 28 Schläge.
      const seit = s - this.ab, tausch = z.tausch
      let ziel = z.vonHand ? .22 * weich(seit / 12) + .64 * klemm(z.fortschritt || 0) : .86 * weich(seit / 28)
      if (tausch && tausch.ab >= this.ab && s >= tausch.ab) ziel = .86 + .14 * weich((s - tausch.ab) / Math.max(.01, tausch.schlag - tausch.ab))
      this.anteil = Math.max(this.anteil, ziel)
    } else if (z.moment !== 'uebergang' && s > this.ab) { this.hinten = null; this.anteil = 0 }
    const a = this.vorn.regler, b = this.hinten?.regler ?? a, k = start ? 1 : 1 - Math.exp(-Math.max(0, Math.min(dt, .1)) / .34)
    for (let i = 0; i < REGLER.length; i++) {
      const n = REGLER[i], ziel = a[n] + this.anteil * (b[n] - a[n])
      const x = this.wert[n] += (ziel - this.wert[n]) * k
      this.aus[n] = halb ? .5 + (x - .5) * .5 : x
    }
    this.da = true
    return this.aus
  }
}
