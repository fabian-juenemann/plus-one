/** Die Zeiten der Hände sind Sekunden nach dem letzten Ton, ohne Raster. */
export const ABEND = {
  pause: 3.46, keller: -25, tempo: 137,
  haende: [
    { pan: -.49, tiefe: .29, rate: .92, pegel: -17, wann: [1.03, 1.48] },
    { pan: .51, tiefe: .44, rate: 1.04, pegel: -18, wann: [1.69, 2.32] }
  ]
}

/** Zwei Hände bleiben zwei Hände. Die Seiten wechseln, die zweite wartet einmal etwas länger. */
export function besetzung(abend = 1) {
  const nr = Math.max(0, Math.floor(abend || 1) - 1)
  if (!nr) return ABEND.haende
  const rest = (n, k) => (n * k % 1) - .5
  return ABEND.haende.map((h, i) => ({
    ...h, pan: (nr % 2 ? -1 : 1) * (h.pan + .12 * rest(nr + i, .38197)),
    rate: h.rate + .036 * rest(nr + i, .72413),
    wann: h.wann.map((t, j) => t + .12 * rest(nr + i, .61803) + .09 * rest(nr + j + 2 * i, .4135))
  }))
}

// Aus den dekodierten Spuren der Titel. Takte ab der ersten Eins, Zeiten in Sekunden ab Datei.
// "bis" ist die letzte Spitze über -66 dBFS im musikalischen Ende, kein Stoppbefehl.
// "rand" markiert eine leere Stelle vor einem isolierten Impuls in den letzten 40 ms der Datei.
export const MARKEN = {
  'ryko-patry': { takt: 214, ohne: 9.16, bpm: 125, takte: 234, erster: .5286, dauer: 449.8595, bis: 446.52569, rand: 449.5795 },
  borokol: { takt: 144, ohne: 21.12, bpm: 123, takte: 164, erster: 7.81491, dauer: 327.8795, bis: 326.40983 },
  infinite: { takt: 214, ohne: 34.84, bpm: 124, takte: 234, erster: .023, dauer: 452.9995, bis: 450.43085, rand: 452.7195 },
  iris: { takt: 164, ohne: 20.26, bpm: 123.8, takte: 213, erster: .0876, dauer: 414.5395, bis: 351.10419, rand: 355 }
}
export const ENDEN = Object.fromEntries(Object.entries(MARKEN).map(([id, m]) => [id, m.takt]))
export const ANFAENGE = new Set(['borokol'])
export const FREI = ['auslauf', 'raumton', 'nadel']
export const ERLAUBNIS = 'Hände frei bis zur nächsten Platte.'
export const ZURUECK = 'Zwei Wasser, bitte.'

export function passt(stueck, lage) {
  const l = lage
  if (!l || l.raum !== 'globe' || !Object.hasOwn(ENDEN, stueck?.id)) return false
  if (!ANFAENGE.has(l.naechste?.id) || l.naechste.id === stueck.id) return false
  const h = l.stunde % 24
  if (!(h >= 2.5 && h < 5.5 && l.gesamt >= 1500 && l.getippt >= 1500)) return false
  return !l.schon && l.frei < 2 && l.feuer >= 900 && !l.wechsel && !l.gipfel && !l.wahl && !l.messung
}

export const Plattenende = {
  id: 'plattenende', raum: 'globe', passt,
  ablauf: ['groove.auslauf', 'groove.raumton', 'groove.nadel', 'groove', 'uebergang']
}

/** Vor dem Ansetzen Kennung, Raster und die tatsächlich geladenen Spuren prüfen.
 * Keine Kopie von Hunderten MB mit getChannelData auf dem Bildfaden. */
function geladen(s) {
  const m = MARKEN[s?.id]
  if (!m || m.bpm !== s.bpm || m.takte !== s.takte || !(Math.abs(m.erster - s.erster) < .002)) return false
  if (!s.puffer?.schlagzeug || !s.puffer.rest || (s.dateien && Object.keys(s.dateien).some(n => !s.puffer[n]))) return false
  const p = Object.values(s.puffer)
  // Der Nachbau speichert nur die Länge in ganzen Takten. Eine verkürzte Aufnahme bleibt im gewöhnlichen Mix.
  return p.every(b => b?.duration >= m.bis) && p.every(b => Math.abs(b.duration - m.dauer) < .1 || Math.abs(b.duration - (s.erster + s.takte * 240 / s.bpm)) < .002)
}

export function bekannt(s, neu) {
  return geladen(s) && ANFAENGE.has(neu?.id) && neu.id !== s.id && geladen(neu)
}

export function nachhall(s) {
  if (!geladen(s)) return null
  const m = MARKEN[s.id]
  return (m.bis - s.erster) * s.bpm / 60 - m.takt * 4
}

/** Die Eins der neuen Platte bekommt ihr eigenes Tempo und liegt wieder auf einem ganzen Takt.
 * Nur im Zwischenraum darf das unhörbare Raster kürzer oder länger sein. */
export function zeiten(s, neu, ab, uhr) {
  if (!bekannt(s, neu) || uhr.wechselNach(ab).length || !Number.isFinite(ab)) return null
  const lang = nachhall(s)
  const ende = ab + lang, eins = ab + 4 * Math.round((lang + ABEND.pause * uhr.bpmBei(ab) / 60) / 4)
  return { ab, ende, eins, text: eins + 32, takt: ENDEN[s.id], alt: s.id, neu: neu.id, pause: ABEND.pause }
}
