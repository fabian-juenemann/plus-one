// Rollen aus dem jeweiligen Lichtbuch. Dasselbe Wort kann drinnen ein Scheinwerfer sein.
const FENSTER = {
  barn: ['himmel', 'sonne', 'tagsonne', 'blau', 'rosa', 'gold'],
  'elise-yard': ['himmel', 'sonne', 'pult'],
  kstreet: ['abend', 'nacht', 'sonne', 'hoftor'],
  waterbridge: ['nacht', 'blau', 'morgen', 'fenster', 'sonne'],
  housegarden: ['laterne', 'blau', 'gold', 'farbe'],
  sunrise: ['ritzen', 'himmel', 'sonne', 'aussen'],
  rombus: ['nacht', 'hof']
}

export function aussenlicht({ name, gruppen }) {
  const natur = FENSTER[name]
  if (!natur) return null
  const kanal = []
  gruppen.forEach((g, i) => { if (natur.includes(g.rolle)) kanal.push(3 * i, 3 * i + 1, 3 * i + 2) })
  if (!kanal.length) return null
  const wert = new Float32Array(kanal.length)
  let blende, biss, kante, erstesBild = true
  const warm = name === 'barn' || name === 'elise-yard'
  const basis = warm ? gruppen.flatMap((g,i) => g.traege || natur.includes(g.rolle) ? [3*i,3*i+1,3*i+2] : []) : []
  let rest, roehren, beginn
  return {
    // Nur das träge Grundlicht vor dem Blitzschutz, niemals ein ganzes Effektbild.
    stand({ ruhe, saal, zustand }) {
      if (!warm || erstesBild || saal !== 1 || zustand.raum !== name) return
      return basis.map(i => Math.round(1000 * ruhe[i]))
    },
    weiter(r) {
      roehren = beginn = undefined
      rest = warm && Array.isArray(r) && r.length === basis.length &&
        r.every(x => Number.isInteger(x) && x >= 0 && x <= 8000) ? r : null
    },
    merken({ roh, aus }) {
      // Pro Bild neu, damit Wetter, Sonnenstand und echte Jalousien weiterlaufen.
      for (let j = 0; j < kanal.length; j++) wert[j] = roh[kanal[j]]
      blende = aus.belichtung
      biss = aus.biss
      kante = aus.kante
    },
    buchlicht(roh) {
      for (let j = 0; j < kanal.length; j++) roh[kanal[j]] = wert[j]
    },
    vorGlatt({ roh, ruhe, saal, voll }) {
      // Auch das Gedächtnis der trägen Lampen darf keine schwarze Pause lernen.
      this.buchlicht(roh)
      if (rest && saal === 1) {
        // Einmalig vom letzten Filterstand weiterlaufen. Keine alte Sonnenrichtung
        // zurückholen, keine erloschene Lampe zünden. Der aktuelle Sollwert begrenzt
        // den Startwert auch bei einem beschädigten Stand.
        for (let j = 0; j < basis.length; j++) {
          const i = basis[j], x = roh[i]
          ruhe[i] = x > 0 ? Math.max(x - .20, Math.min(x + .20, rest[j] / 1000)) : 0
          if (name === 'elise-yard' && !voll && i % 3 === 0 && x > 0 && rest[j] > 0 &&
              gruppen[i / 3].rolle === 'roehre') (roehren ??= []).push(i)
        }
      } else if (erstesBild && saal === 1) {
        for (let j = 0; j < kanal.length; j++) ruhe[kanal[j]] = wert[j]
      }
      rest = null
      erstesBild = false
    },
    ausgabe({ ruhe, aus, zustand: z, buch, voll }, s) {
      // Hinter der Hand und dem Drop, vor beiden Blitzwächtern. Der Raumwechsel bleibt im Signal.
      for (let j = 0; j < kanal.length; j++) aus.werte[kanal[j]] = ruhe[kanal[j]]
      if (roehren) {
        const seit = s - (beginn ??= s)
        if (voll || seit < 0 || seit >= 4 || z.moment === 'halt' || z.moment === 'drop' || !buch?.rohrlicht) roehren = null
        else for (const i of roehren) buch.rohrlicht(aus.werte, i, seit)
      }
      if (name === 'elise-yard') aus.kante = kante
      if (name !== 'sunrise' || z.tag > 0) {
        aus.belichtung = blende
        aus.biss = biss
        // PlateEye weiter mit der normalen Raumhelligkeit einmessen. Keine Gegenfahrt auf die Eins.
        if (z.moment === 'break' || z.moment === 'aufbau' || z.moment === 'halt' ||
            z.moment === 'drop' || z.moment === 'rollen' && s - z.letzterDrop < 8 ||
            aus.schlaglicht) aus.blendeHalten = true
      }
      // Die Röhren stehen schon in werte. Der exklusive Blitzpfad würde auch Menschen,
      // Streulicht und Dunst zwischen zwei Schlägen vollständig aus dem Bild nehmen.
      aus.schlaglicht = null
    }
  }
}
