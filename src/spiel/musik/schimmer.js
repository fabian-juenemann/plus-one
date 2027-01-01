// Die Hand bewegt die Farbe. Erst wenn die letzte Taste die Eins festlegt,
// nehmen wir den Körper zurück. Alle Werte sind Ziele der vorhandenen
// Regler, vor Kraft und Pegelschutz. Nur der Hochpass ist in Hz angegeben.
const spuren = ['schlagzeug', 'bass', 'rest']

function hand(p) {
  const { f, wort, plan: { art, raum } } = p
  const x = .17 + .64 * f ** .77
  if (art === 'flut') {
    // Im Waterbridge zweimal dunkel und wieder hell. Im Sunrise öffnet
    // sich eine lange Welle. Keine Bewegung durch verstrichene Zeit.
    const welle = Math.sin(Math.PI * f * (raum === 'waterbridge' ? 2 : 1)) ** 2
    return { hoch: x * (2 + 7 * welle), blech: x * (.18 + .4 * welle),
      rest: x * (4 + 6 * welle), enge: x * (.25 + .45 * welle),
      tief: 2 * x, bass: 4 * x, schnitt: 10 + 32 * x }
  }
  if (art === 'schwebe') {
    // Die Figur bleibt vorn, während ihr Raum schmaler wird.
    return { schlagzeug: 2 * x, bass: 7 * x, rest: x, tief: 2 * x,
      hoch: 3 * x, blech: .44 * x, enge: .78 * x, schnitt: 10 + 38 * x }
  }
  if (art === 'antwort') {
    // Die Frage der ursprünglichen Kurve bleibt am Wortwechsel hörbar.
    const hinten = .5 + .5 * Math.cos(wort * Math.PI / 2)
    return { hoch: (1 + 3 * hinten) * x, blech: (.55 - .4 * hinten) * x }
  }
  // Den Fuß bis zur Bestätigung tragen lassen, auch auf langen Aufgaben.
  if (art === 'boden') return { tief: 3 * x, bass: 9 * x }
  if (art === 'sonne') return { rest: 6 * x, hoch: 5 * x, bass: 2 * x }
  return { bass: 2 * x, tief: x }
}

// Zwei Rampenziele pro Figur. Das erste gibt der Platte Platz zum Atmen.
// An der Spitze bleibt die obere Mitte stehen oder zieht sich mit zurück.
function halt(art, raum, spitze, spaet) {
  switch (art) {
    case 'flut':
      // Bei geteilter Flut bleibt die Fläche noch nach der Eins hinten.
      // Daher die Öffnung mit Kick und Bass tragen, den Rest nicht auf
      // der Eins erst absenken. Im Sunrise zuerst dunkel, dann heller.
      if (raum === 'sunrise') return spitze
        ? { bass: 9, tief: 2, schnitt: 82, schlagzeug: 4.4, rest: 12, hoch: 6, blech: .43, enge: .67 }
        : { bass: 5, tief: 2, schnitt: 44, schlagzeug: 2, rest: 7, hoch: 8, blech: .59, enge: .4 }
      return spitze
        ? { bass: 10, tief: 3, schnitt: 96, schlagzeug: 4.6, rest: 12, hoch: 8, blech: .64, enge: .7 }
        : { bass: 5, tief: 2, schnitt: 53, schlagzeug: 2, rest: 6, hoch: 2, blech: .23, enge: .48 }
    case 'trommel':
      // Der Rhythmus tritt zuerst zurück, danach die Tiefe.
      return spitze
        ? { schlagzeug: 12, blech: .6, bass: 4, tief: 2, schnitt: 71, hoch: 3, enge: .36 }
        : { schlagzeug: 10, blech: .45, bass: 1, tief: 1, schnitt: 28, hoch: 1, enge: .2 }
    case 'boden':
      // Im Garten sitzt der Bass oft in der Kick. Der kurze dunkle
      // Nachsatz öffnet sich erst nach der Rückkehr der tiefen Spur.
      if (raum === 'housegarden') return spitze
        ? { bass: 9, tief: 3, schnitt: 76, schlagzeug: 4, blech: .58, hoch: 6, enge: .31 }
        : { bass: 5, tief: 1, schnitt: 41, schlagzeug: 2, blech: .2, hoch: 2, enge: .16 }
      return spitze
        ? { bass: 12, tief: 3, schnitt: 93, schlagzeug: 3, blech: .5, hoch: 6, enge: .64 }
        : { bass: 6, tief: 2, schnitt: 58, schlagzeug: 1, blech: .65, hoch: 7, enge: .44 }
    case 'sonne':
      return spitze
        ? { rest: 9, hoch: 3, blech: .31, enge: .74, schlagzeug: 4, bass: 7, tief: 2, schnitt: 83 }
        : { rest: 6, hoch: 7, blech: .51, enge: .58, schlagzeug: 2, bass: 3, tief: 1, schnitt: 42 }
    case 'antwort':
      // Wenn kaum eine Figur da ist, antworten sich Trommel und Bass.
      // Der jeweils andere trägt weiter. Keine Lücke zwischen den beiden.
      if (raum === 'sunrise') return spitze
        ? { schlagzeug: 6, bass: 9, tief: 2, schnitt: 82, blech: .65, hoch: 5, enge: .62 }
        : { schlagzeug: 2, bass: 8, tief: 2, schnitt: 54, blech: .24, hoch: 2, enge: .28 }
      return spitze
        ? { schlagzeug: 5, bass: 10, tief: 2, schnitt: 88, blech: .41, hoch: 3, enge: .4 }
        : { schlagzeug: 6, bass: 2, tief: 1, schnitt: 32, blech: .58, hoch: 5, enge: .2 }
    case 'schwebe':
      if (!spitze) return { schlagzeug: 2, bass: 6, rest: 1, tief: 2, schnitt: 53, hoch: 5, blech: .5, enge: .68 }
      // Bei späterem Bass müssen Trommel und Figur den ersten Schlag
      // tragen. Bei gemeinsamer Eins bleibt die Melodie durchgehend vorn.
      return spaet
        ? { schlagzeug: 6, bass: 14, rest: 5, tief: 7, schnitt: 74, hoch: 6, blech: .62, enge: .8 }
        : { schlagzeug: 4.5, bass: 10, rest: 1.5, tief: 2, schnitt: 98, hoch: 2, blech: .32, enge: .8 }
  }
}

// Der gemeinsame Pegelschutz arbeitet vor EQ. Zusätzlich Hochpass und
// Klang begrenzen, wenn in einem überstrichenen Takt nur ein Träger bleibt.
function schone(p, ziel) {
  const { stueck, takt, bis, s } = p
  const erster = Math.floor(takt)
  const letzter = Math.min(erster + 5, Math.floor(takt + (bis - s) / 4))
  for (let t = erster; t <= letzter; t++) {
    const db = spuren.map(n => stueck.puffer && !stueck.puffer[n] ? -Infinity : stueck.pegelJeTakt[n]?.[t])
    const max = Math.max(...db)
    if (!Number.isFinite(max)) return
    const traeger = db.filter(v => v >= Math.max(-35, max - 10))
    // Bei Kairo trägt die Trommel den Bass mit. Auch eine noch hörbare
    // Figur ist dann kein Grund, den ganzen Fuß wegzufiltern.
    const kickAllein = max === db[0] && db[1] < max - 16
    if (traeger.length >= 2 && max > -31 && !kickAllein) continue
    const tritt = max === db[0] && max > -28
    const grenzen = { schnitt: tritt ? 45 : 23, tief: tritt ? 1.8 : .8,
      hoch: tritt ? 4 : 2, blech: tritt ? .43 : .26, enge: .38 }
    for (const [n, grenze] of Object.entries(grenzen)) if (ziel[n] > grenze) ziel[n] = grenze
    for (const n of spuren) if (ziel[n]) ziel[n] = Math.min(ziel[n], tritt ? 3.8 : 2.5)
  }
  return ziel
}

export function schimmer(p) {
  const { plan, phase, s, bis, eins, takt, stueck, werte } = p
  if (!plan || plan.natuerlich || plan.ohneNachsatz || plan.bogen === 'handruhe' ||
      !stueck?.pegelJeTakt || stueck.id !== plan.id || !werte ||
      !Number.isFinite(takt) || takt < 0 || !Number.isFinite(s) || !Number.isFinite(bis) || bis < s) return
  const { art, raum } = plan
  if (!(raum === 'waterbridge' && ['flut', 'boden', 'trommel'].includes(art) ||
        raum === 'housegarden' && ['boden', 'sonne', 'antwort'].includes(art) ||
        raum === 'sunrise' && ['flut', 'antwort', 'schwebe'].includes(art))) return
  const griff = phase === 'hand'
  if (griff ? !(Number.isFinite(p.f) && p.f > 0 && p.f <= 1 && Number.isFinite(p.wort)) :
    !['vor', 'spitze'].includes(phase) || !Number.isFinite(eins) || s >= eins) return
  const zug = griff ? hand(p) : halt(art, raum, phase === 'spitze', plan.haupt > 0)
  return schone(p, { ...werte, ...zug })
}
