// Sunrise. Der Schatten einer Wolke gibt auf der fünften Eins
// die gemeinsame Lichtkante auf den Schultern wieder frei.
function weich(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
}

export function zauber(L, s, q) {
  if (q.raum !== 'sunrise' || !(q.staerke > 0 && q.seit > 0 && q.seit < q.dauer)) return
  const z = L.zustand
  if (z && (z.ruht || z.moment === 'halt' || z.moment === 'aufbau' ||
            z.moment === 'rast' || z.handschluss)) return

  // Alle sechs Motoren und das erste Licht gehören der geschriebenen Zeile.
  // Die beiden letzten Plätze im Feld offen sind reserviert.
  const t = q.seit, rest = q.dauer - t
  let anteil = Math.min(1, q.staerke)
  if (z?.auf) {
    if (s >= z.auf.zu) return
    if (z.offen) for (let i = 0; i < 6; i++) if (z.offen[i] < 1) return
    const fahrt = 2.6 * (z.auf.bpm ?? 124) / 60 + .4
    anteil *= weich((s - z.auf.ab - fahrt) / 4)
    if (!(anteil > 0)) return
  }

  // Vom Pult zur Bar geht das elektrische Licht zurück. Der Quader der
  // letzten Hand bleibt etwas länger stehen. Hinten kehrt die Farbe zuerst zurück.
  const vorn = weich(t / 7) * weich(rest / 6)
  const mitte = weich((t - 2) / 8) * weich((rest - 1) / 7)
  const hinten = weich((t - 5) / 8) * weich((rest - 3) / 7)
  const letzte = weich((t - 9) / 7) * weich((rest - 2) / 8)
  const spur = q.hand === 'r' ? 'decke_b3' : 'decke_b1'
  const handL = Math.min(1, (z?.impuls?.[0] ?? 0) + (z?.glimm?.[0] ?? 0))
  const handR = Math.min(1, (z?.impuls?.[1] ?? 0) + (z?.glimm?.[1] ?? 0))

  // Das diffuse Fensterlicht bleibt stehen. Nur der vorhandene direkte Strahl
  // verliert Kraft. Bei der Wanderung der Sonne bleiben beide Schatten getrennt.
  // Die Lampe braucht etwa 0,09 s bis zum Anstieg, daher die kleine Vorverlegung.
  const frei = weich((t - 14.15) / 3.3)
  const schatten = weich((t - 3) / 9) * (1 - frei)
  const punkt = weich((t - 11) / 6) * weich((rest - 4) / 8)
  const roh = L.roh, gruppen = L.gruppen
  for (let i = 0; i < gruppen.length; i++) {
    const name = gruppen[i].name, o = 3 * i
    let ab
    switch (name) {
      case 'sonne_a':
      case 'sonne_b':
        // Bei geschlossenen Jalousien kein Eingriff. Ist bereits eine Wolke
        // unterwegs, nimmt sie einen Teil des Schattens vorweg.
        if (!z?.auf || !(roh[o] > 0)) continue
        ab = .78 * schatten * weich(roh[o])
        break
      case 'decke_a': ab = .78 * vorn * (1 - Math.max(handL, handR)); break
      case 'decke_b1':
      case 'decke_b3':
        ab = .87 * (name === spur ? letzte : mitte) * (1 - (name === 'decke_b1' ? handL : handR))
        break
      case 'decke_b2': ab = .89 * mitte; break
      case 'decke_c1':
      case 'decke_c2':
      case 'decke_c3': ab = .86 * hinten; break
      case 'voll': ab = .70 * vorn; break
      case 'gegen': ab = .78 * hinten; break
      case 'theke': ab = .64 * hinten; break
      case 'regal': ab = .67 * punkt; break
      case 'isolator': ab = .56 * schatten; break
      default: continue
    }
    if (!(ab > 0)) continue
    const k = 1 - anteil * ab
    roh[o] *= k
    roh[o + 1] *= k
    roh[o + 2] *= k
  }
}
