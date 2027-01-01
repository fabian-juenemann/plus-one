// Rombus. Die Höhen zeigen, wie weit die nächste Eins noch weg ist.
// Eine ungewollte zweite Landung beginnt oft mit der Kick der Platte
// selbst, obwohl die Hand noch mitten im Satz ist.
const nahe = x => Math.min(1, Math.max(0, x))
const weich = x => nahe(x) ** 2 * (3 - 2 * nahe(x))
export function rombus({ plan, phase, f, wort, stueck, takt, werte }) {
  if (plan.raum !== 'rombus' || plan.natuerlich || plan.ohneNachsatz ||
      plan.bogen === 'handruhe' || stueck?.id !== plan.id || !stueck?.pegelJeTakt ||
      !Number.isFinite(takt) || takt < 0 || !['sog','boden','trommel'].includes(plan.art)) return
  const p = stueck.pegelJeTakt, t = Math.floor(takt + .015)
  const d = p.schlagzeug?.[t], b = p.bass?.[t], r = p.rest?.[t]
  if (![d,b,r].every(Number.isFinite)) return
  const hand = phase === 'hand', spitze = phase === 'spitze'
  if (hand && !(f >= 0 && f <= 1)) return
  const kurve = hand ? weich((f - .11) / .64) : 1
  const seite = (.5 + .5 * Math.cos(11.5 * f + .31 * wort))
  const zug = hand ? kurve * (.65 + .35 * f) : spitze ? 1 : .91
  const tausch = plan.art === 'sog'
  const spur = plan.art === 'boden'
  // Eine hohe, helle Figur braucht weniger Absenkung des ganzen Kanals.
  // Auf der Maschine bleibt das schmale Klicken der Trommel oben.
  const spurFrei = Math.max(r, b) > d - 16 || tausch && r > -34
  if (Math.max(d,b,r) < -39) return
  let schnitt = tausch ? 115 : spur ? 79 : 97
  if (!spurFrei) schnitt = Math.min(69, schnitt)
  if (hand && d < -35 && r > -34) {
    // Bis zur Rückkehr der Trommel keine Verdunkelung der letzten Figur.
    // Das untere Register ist trotzdem schon beim ersten Tritt geschlossen.
    return { ...werte, bass: 9 * zug, schlagzeug: zug * 3.8, rest: zug * 1.1,
      hoch: (.4 + 2.6 * seite) * zug, enge: .28 * zug, blech: .24 * zug,
      schnitt: 10 + (schnitt-10) * kurve, tief: 6.4 * zug }
  }
  const hell = hand ? .12 + .45 * seite : spitze ? .86 : .29
  const farbe = tausch ? 1 : spur ? .7 : .89
  const bass = tausch ? 9 : spur ? 16 : 9
  const drums = tausch ? 3.8 : spur ? 2 : 8
  const ziel = { ...werte, schnitt: 10 + (schnitt - 10) * kurve, tief:(spur ? 5.3 : 6) * zug,
    bass:bass * zug, schlagzeug: drums * zug, blech:hell * zug,
    enge:(hand ? .44 : spitze ? .86 : .58) * zug, hoch:farbe * zug * (hand ? 5.6 * seite : spitze ? 10 : 1.1),
    rest: (tausch ? 1.35 : spur ? 2.4 : 2.8) * zug }
  // Keine dunkle Lücke, wenn in der Aufnahme nur die Trommel übrig bleibt.
  if (!spurFrei) { ziel.blech *= .66; ziel.hoch *= .61; ziel.tief = Math.min(ziel.tief, 3.6) }
  return ziel
}
