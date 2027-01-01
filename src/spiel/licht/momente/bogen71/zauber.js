// Waterbridge. Ein Boot ist schon vorbei, als seine Welle am Ufer ankommt.
// Die Glasfront rechts wirft das Licht auf die Köpfe. Das Außenbild bleibt stehen.
function weich(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
}

function still(e, s) {
  if (!e) return 0
  const t = s - e.schlag
  return t > 0 && t < 12 ? weich(t / 1.5) * weich((12 - t) / 7) : 0
}

export function zauber(L, s, q) {
  if (q?.raum !== 'waterbridge' || q.art !== 'fenster' ||
      !(q.staerke > 0 && q.seit > 0 && q.seit < q.dauer)) return

  // Das Lichtbuch kennzeichnet die ganze Ruheplatte, auch wenn am Ohr
  // gerade kein „frei“ steht. Ein altes Fenster darf dort nie nachwirken.
  const z = L.zustand
  if (!z || z.wasserruhe || z.bogen === 'handruhe' ||
      (z.moment !== 'klein' && z.moment !== 'groove') ||
      z.frei || z.art || z.ruht || z.handschluss || z.getragen || z.vier ||
      z.gipfel || (z.gipfelAb != null && z.gipfelAb >= 0) ||
      (z.raum && z.raum !== 'waterbridge')) return

  // Der frühe Raum bleibt Nacht. Der reguläre Übergang ins Blau beginnt bei .50.
  const t = q.seit, rest = q.dauer - t
  const an = Math.min(1, q.staerke) * weich((.50 - Math.max(z.nacht ?? 0, z.tag ?? 0)) / .08)
  if (!(an > 0)) return

  // Bei einem Wunsch nach Dunkelheit bleibt das Glas ruhig.
  const w = z.wirkung
  const frei = 1 - Math.max(still(w?.get('dunkel'), s), still(w?.get('augen_zu'), s), still(w?.get('still'), s))

  // Zuerst ein schmaler Reflex, dann die Lücke. Die warme Bar weicht
  // vor dem Schwall zurück. Auf 16 kommt das Licht allein von rechts hinzu.
  const bug = weich((t - 1) / 4) * weich((10 - t) / 5)
  const welle = weich((t - 10) / 5.5) * weich((20 - t) / 3.5)
  const nachlauf = weich((t - 20) / 3) * weich((29 - t) / 6)
  const glas = .055 * bug + .30 * welle + .098 * nachlauf
  const tiefe = an * weich(t / 10) * weich((rest - 3) / 10)
  // Erst wenn die Welle bricht, antworten die warmen Spots auf den
  // Schultern dahinter. Bei 20 hat die Scheibe wieder ihr Nachtlicht.
  const saum = an * frei * weich((t - 16.5) / 3.5) * weich((25 - t) / 5)

  const roh = L.roh, gruppen = L.gruppen
  for (let i = 0; i < gruppen.length; i++) {
    const name = gruppen[i].name, o = 3 * i
    let k
    if (name === 'fenster') {
      // Nur die im Raum liegende Reflexion. Ihr Farbverhältnis bleibt erhalten.
      // Kein Anschalten einer dunklen Fläche, kein Überfahren eines Fensterworts.
      const b = roh[o + 2]
      if (!(b > 0 && b < .34 && glas > 0 && frei > 0)) continue
      k = 1 + an * frei * Math.min(glas, 9 * b, .34 - b) / b
    } else if (name === 'bar') {
      // Im hinteren Raum die warme Grundbeleuchtung zurücknehmen.
      // Das Plus von Glas, Bar und Trinken bleibt in voller Höhe stehen.
      const r = roh[o]
      if (!(r > 0 && tiefe > 0)) continue
      const grund = .36 * (z.mischung?.[1] ?? (z.moment === 'klein' ? 1 : .9))
      k = 1 - .73 * tiefe * Math.min(1, grund / r)
    } else if (name === 'spots') {
      // Auf dem normalen Grundlicht additiv. So bleibt der Lichtanteil
      // des einzelnen Griffs erhalten, auch bei einer schnellen Folge.
      const r = roh[o]
      if (!(r > 0 && saum > 0)) continue
      k = 1 + saum * Math.min(.32, .069 / r)
    } else continue
    roh[o] *= k
    roh[o + 1] *= k
    roh[o + 2] *= k
  }
}
