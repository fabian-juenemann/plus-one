// Drei Stellen im Set. Die Regie bestimmt den Zeitpunkt und schließt
// die Filterfahrt ab. Hier nur Werte vor Kraft und Spurenschutz ändern.
export function maschine({ plan, phase, f, wort, stueck, takt, werte }) {
  if (!plan || !werte || plan.id !== stueck?.id || plan.haupt !== 0 ||
      plan.natuerlich || plan.ohneNachsatz || plan.bogen === 'handruhe' ||
      !Number.isFinite(takt) || takt < 0) return
  const hand = phase === 'hand', spitze = phase === 'spitze'
  if (hand ? !(Number.isFinite(f) && f > 0 && f <= 1) : !spitze && phase !== 'vor') return

  const gasse = plan.raum === 'kstreet' && plan.id === 'nightshift' && plan.art === 'boden'
  const keller = plan.raum === 'trezor' && plan.id === 'neogafric' && plan.art === 'boden'
  const halle = plan.raum === 'berghall' && plan.id === 'angular' && plan.art === 'sonne'
  if (!gasse && !keller && !halle) return

  // Ein einzelner Träger bekommt keinen zusätzlichen Filter. Eine
  // abgesenkte oder fehlende Bassspur ist bei Angular gerade der Normalfall.
  const t = Math.floor(takt)
  const pegel = n => stueck.puffer && !stueck.puffer[n] ? undefined : stueck.pegelJeTakt?.[n]?.[t]
  const d = pegel('schlagzeug'), b = pegel('bass'), r = pegel('rest')
  const zusammen = (a, z) => Number.isFinite(a) && Number.isFinite(z) &&
    Math.max(a, z) > -27 && Math.min(a, z) > -36 && Math.abs(a - z) < 14
  const zug = hand ? f * f * (3 - 2 * f) : spitze ? 1 : .78

  if (gasse) {
    // Clip 25. Im letzten Takt verschwinden Teile der Drums schon von
    // selbst. Die Akkorde tragen dort den Bass mit. Kein zweiter Tiefenschnitt.
    if (!zusammen(b, d) && !zusammen(b, r)) return
    const duenn = !(d > -28) || d < b - 10
    return { ...werte,
      bass: Math.min(werte.bass, duenn ? 7 : 12),
      tief: Math.min(werte.tief, duenn ? 2 : 5),
      schlagzeug: Math.min(werte.schlagzeug, duenn ? 1 : 2.8),
      blech: Math.max(werte.blech, .68 * zug),
      hoch: (duenn ? 4.5 : 3) * zug,
      enge: Math.max(werte.enge, .56 * zug) }
  }
  if (keller) {
    // Clip 17. Die federnde Kick bleibt. Die Klicks wechseln mit den
    // Wörtern zwischen nah und fern, erst im Halt schließen sie sich.
    if (!zusammen(d, b) || d < b) return
    const farbe = hand ? (wort % 2 ? .52 : .24) * zug : spitze ? .72 : .54
    return { ...werte, blech: hand ? werte.blech * (1 - zug) + farbe : farbe,
      hoch: 2.5 * farbe }
  }
  // Clip 33. Ab Takt 144 trägt die Trommel den Tiefbass. Der Anstieg
  // davor gehört der Aufnahme. Erst im bestätigten Halt weicht der Fuß,
  // das hohle Metall über ihm bleibt als Puls stehen.
  if (hand || !zusammen(d, r) || d <= r || !(d > b + 15 || b == null)) return
  return { ...werte, schnitt: spitze ? 61 : 44,
    rest: Math.min(werte.rest, spitze ? 9 : 7), schlagzeug: spitze ? 2.6 : 1.8 }
}
