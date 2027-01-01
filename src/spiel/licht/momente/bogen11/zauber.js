// Eine Böe auf der Wiese, eine Lücke zwischen den Blättern am Hof.
// Alle Zeiten in Schlägen am Ohr. Das Lichtbuch liefert jedes Bild neu.
function weich(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
}

function bogen(t, ab, voll, bis, aus) {
  if (t <= ab || t >= aus) return 0
  if (t < voll) return weich((t - ab) / (voll - ab))
  return t > bis ? weich((aus - t) / (aus - bis)) : 1
}

// Schatten nimmt einen Anteil weg. Ein Lichtsaum darf höchstens den
// angegebenen Betrag hinzufügen, auch auf schon sehr hellen Gruppen.
// Der gemeinsame Faktor erhält die aktuelle Farbe und lässt Schwarz stehen.
function licht(rgb, i, anteil, schatten, saum, knie = .22) {
  const spitze = Math.max(rgb[i], rgb[i + 1], rgb[i + 2])
  if (!(spitze > 0)) return
  const k = 1 + anteil * (saum / (knie + spitze) - schatten)
  rgb[i] *= k
  rgb[i + 1] *= k
  rgb[i + 2] *= k
}

function wiese(L, t, links, a, puls) {
  const z = L.zustand
  // Das erste F und der Sonnenaufgang gehören dem Lichtbuch.
  if (z?.moment === 'einlass' || z?.durch != null) return
  a *= 1 - (z?.lampenAus ?? 0)
  const hand = z?.barnHand
  // Die ferne Laterne bleibt als Orientierung stehen. Eine Seite
  // verschwindet früher hinter dem Papier als die am letzten Finger.
  const fern = bogen(t, .7, 8.5, 17.4, 29)
  const davor = bogen(t, 2.2, 8.9, 18.6, 23.8)
  const nah = bogen(t, 5.3, 10.1, 13.7, 15.85)
  const gehalten = bogen(t, 1.7, 6.2, 8.8, 12.3)
  const schmal = bogen(t, 8.8, 13.4, 16.25, 18.8)
  // Das Papier dreht die helle Seite zu uns. Die Glühwendel braucht
  // rund zwei Zehntel Schlag, deshalb liegt das Ziel kurz vor der Eins.
  const papier = bogen(t, 13.45, 15.8, 17.3, 21)
  // Auf +16 steht das warme Papier allein über der ersten Reihe.
  // Erst wenn der Schein kippt, folgt die Kette der letzten Hand.
  const boden = bogen(t, 16.25, 18.9, 19.7, 23.7)
  const zurueck = bogen(t, 20.1, 22.45, 22.7, 26.65)
  const bleibt = bogen(t, 21.4, 24.7, 25.2, 31.7)
  const warm = .69 * papier + .025 * puls * bogen(t, 15.5, 16, 16.15, 16.8) + .18 * zurueck
  const r = L.roh
  for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
    const name = L.gruppen[j].name
    switch (name) {
      case 'neon_rest':
        licht(r, i, a, .65 * fern, 0)
        break
      case 'lampions':
        // Im Schatten bleibt der Anschlag frei. Beim Aufhellen bleibt
        // der Saum stehen, damit eine neue Taste das Licht nie senkt.
        licht(r, i, a, .60 * nah * (1 - (hand?.mitte?.pegel ?? 0)), warm)
        break
      case 'lichterkette_2':
      case 'lichterkette_1': {
        const linke = name === 'lichterkette_2'
        const frei = 1 - ((linke ? hand?.l : hand?.r)?.pegel ?? 0)
        if (linke === links) {
          licht(r, i, a, .49 * schmal * frei, .22 * gehalten + .34 * boden)
        } else {
          licht(r, i, a, .71 * davor * frei, .17 * bleibt)
        }
        break
      }
    }
  }
}

function hof(L, t, links, a, puls, regen) {
  const z = L.zustand
  a *= 1 - (z?.gross ?? 0)
  const finger = z?.handWert
  let l = z?.handSeiteWert?.l ?? 0, rHand = z?.handSeiteWert?.r ?? 0
  if (finger) for (let j = 0; j < 5; j++) {
    l = Math.max(l, finger[j])
    rHand = Math.max(rHand, finger[j + 5])
  }
  const frei = 1 - Math.max(l, rHand)
  // Der Wind kommt zuerst oben in den Bäumen an. Deren feste Orte
  // bleiben gleich, nur die zeitliche Reihenfolge folgt der letzten Hand.
  const kastanie = bogen(t, 1.1, 5.4, 6.6, 11.7)
  const ahorn = bogen(t, 4.7, 9.3, 10.25, 16.4)
  const vorn = bogen(t, 2.8, 11.7, 20.8, 26.8)
  const hinten = bogen(t, 6.85, 13.1, 16.4, 19.65)
  const blatt = bogen(t, 9.4, 14.5, 17.5, 21.2)
  // Für einen Moment steht nur hinten Licht zwischen den Köpfen.
  // Unter dem Dach bleibt es trocken. Die orangen Röhren laufen weiter.
  const spalt = bogen(t, 18.1, 19.95, 21.5, 25.8)
  const kante = bogen(t, 17.4, 19.65, 20.45, 23.5)
  const rand = bogen(t, 19.6, 21.35, 22.4, 27.1)
  const rest = bogen(t, 23.1, 26.15, 26.8, 31.85)
  // Im Tagesgroove liegen am Gegenlicht nur .05 * .06 an. Ein
  // flacher Anstieg ließ die Öffnung hinter den Köpfen verschwinden.
  // Nur diese drei festen Leuchten bekommen dort früher ihren Saum.
  const gegen = .48 * spalt + .02 * puls * bogen(t, 19.5, 20, 20.1, 20.8)
  // Wenn draußen das Wasser abläuft, streift die erste Traverse die
  // Schultern unter dem Dach. Die hintere Öffnung schließt sich schon.
  const schulter = bogen(t, 21.35, 23.8, 24.7, 29.7)
  // Nur im Schauer verliert die direkte Mittagssonne an Kraft.
  const tag = 1 - Math.min(1, Math.max(0, z?.lampen ?? 1))
  const schatten = regen ? bogen(t, 5.75, 15.75, 16.25, 23.5) * tag * (z?.sanft === false ? .34 : .22) : 0
  const r = L.roh
  for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
    const name = L.gruppen[j].name
    switch (name) {
      case 'sonne_hoch':
        if (schatten > 0) licht(r, i, a, schatten, 0)
        break
      case 'laub_kastanie':
        licht(r, i, a, .51 * blatt * (1 - l), .28 * (links ? kastanie : ahorn) + .13 * rest)
        break
      case 'laub_ahorn':
        licht(r, i, a, .43 * hinten * (1 - rHand), .25 * (links ? ahorn : kastanie) + .26 * kante)
        break
      case 'wand_links_1':
      case 'wand_rechts_1':
        licht(r, i, a, .52 * vorn * (1 - (name === 'wand_links_1' ? l : rHand)), 0)
        break
      case 'wand_links_2':
      case 'wand_rechts_2':
        licht(r, i, a, .47 * hinten * (1 - (name === 'wand_links_2' ? l : rHand)),
          (name === 'wand_links_2') === links ? .07 * rand : .24 * rand)
        break
      case 'reihe_1':
        licht(r, i, a, .45 * vorn * frei * (1 - schulter), .26 * schulter, .04)
        break
      case 'reihe_2':
        licht(r, i, a, .45 * vorn * frei, .08 * rest)
        break
      case 'reihe_3':
        licht(r, i, a, .51 * hinten * frei, .17 * spalt)
        break
      case 'gegen':
        licht(r, i, a, .42 * hinten, gegen, .012)
        break
    }
  }
}

export function zauber(L, s, q) {
  if (!q || !(q.staerke > 0) || !(q.seit > 0 && q.seit < q.dauer)) return
  if (L.raum?.name && L.raum.name !== q.raum) return
  const t = q.seit * 32 / q.dauer
  const a = Math.min(1, q.staerke) * (q.art === 'eins' ? weich((t - 2) / 4) : 1)
  const puls = Math.max(0, Math.min(1, q.impuls || 0))
  if (q.raum === 'barn') wiese(L, t, q.hand === 'l', a, puls)
  if (q.raum === 'elise-yard') hof(L, t, q.hand === 'l', a, puls, q.art === 'fenster')
}
