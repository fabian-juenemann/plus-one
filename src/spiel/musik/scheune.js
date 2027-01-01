// Erste eigene Landung auf der Wiese. Alle Pegel sind Rücknahmen in dB.
// Die gemeinsame Kurve regelt die Rampen und schützt die tragenden Spuren.
export function scheune({ plan, phase, f, stueck, takt, werte }) {
  if (plan?.raum !== 'barn' || plan.nr !== 1 || plan.id !== stueck?.id ||
      plan.natuerlich || plan.ohneNachsatz || plan.bogen === 'handruhe' ||
      !werte || !Number.isFinite(takt) || takt < 0) return

  const p = stueck?.pegelJeTakt, t = Math.floor(takt + .015)
  const d = p?.schlagzeug?.[t], b = p?.bass?.[t]
  if (![d, b].every(Number.isFinite) || d < -24 || b < -29) return

  if (plan.id === 'ag' && plan.art === 'schwebe' && plan.haupt === 4 && phase === 'nach') {
    // Die Kick trägt bei AG die Tiefe. Sie darf schon auf die Eins, die
    // eigene Bassfigur und die volle Breite antworten einen Takt später.
    if (d < b + 3) return
    return { ...werte, tief: 0, bass: 9, enge: .22 }
  }

  // Bei Estate läuft neben der Trommel ein fast gleich starker Bass.
  // Den Anfang der Geste der Trommel lassen. Erst zum Satzende tritt
  // auch die Bassfigur zurück. Die Eins öffnet beide unverändert.
  if (plan.id !== 'estate' || plan.art !== 'trommel' || plan.haupt !== 0 ||
      Math.abs(d - b) > 6) return
  if (phase === 'hand') {
    if (!Number.isFinite(f) || f <= .38 || f > 1) return
    const x = (f - .38) / .62
    const zug = x * x * (3 - 2 * x)
    return { ...werte, bass: 1.8 * zug, tief: 1.6 * zug }
  }
  if (phase === 'vor') return { ...werte, bass: 3.2, tief: 3.1 }
  if (phase === 'spitze') return { ...werte, bass: 4.2, tief: 4.7 }
}
