// Ein Durchlauf gehört immer zum Schlag am Ohr. Kein Gedächtnis pro Bild.
function auf(t, von, bis) {
  if (t <= von) return 0
  if (t >= bis) return 1
  const x = (t - von) / (bis - von)
  return x * x * (3 - 2 * x)
}

// Am Farblicht nur den Dimmer anfassen. Weiß kommt ausschließlich aus
// benannten Deckenleuchten. Bei halber Stärke bleibt das halbe Original.
function lampe(rgb, i, anteil, rest, weiss = 0) {
  const k = 1 - anteil * (1 - rest)
  const w = anteil * weiss
  rgb[i] = rgb[i] * k + .95 * w
  rgb[i + 1] = rgb[i + 1] * k + .975 * w
  rgb[i + 2] = rgb[i + 2] * k + w
}

function berghall(L, t, a, links) {
  // Das dünne Profil hängt in 24,4 m Tiefe. Es erlischt ganz, bevor
  // vorn der einzelne äußere Scheinwerfer an Traverse 1 sichtbar wird.
  const horizont = auf(t, 1, 5) * (1 - auf(t, 6, 9.5))
  const vorn = auf(t, 11.75, 13) * (1 - auf(t, 21, 28))
  const seite = links ? 'rand_links_1' : 'rand_rechts_1'
  // Die vierzig dicht benachbarten Lampen der Kante hängen unter
  // Traverse 3. Ein gemeinsamer Zug, mit Luft bis zur beleuchteten Decke.
  const tiefe = auf(t, 15.75, 16.65) * (1 - auf(t, 18.5, 23.5))
  const hoehe = auf(t, 16.5, 20.5) * (1 - auf(t, 22, 27))
  const heim = auf(t, 22, 28)
  const ruhig = .055 + .23 * (1 - auf(t, 1, 7))
  const rgb = L.roh
  for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
    const name = L.gruppen[j].name
    switch (name) {
      case 'linie': lampe(rgb, i, a, .05, .28 * horizont); break
      case 'kante': lampe(rgb, i, a, .06, 1.65 * tiefe); break
      case 'decke_2': lampe(rgb, i, a, ruhig, .18 * hoehe); break
      case 'decke_4': lampe(rgb, i, a, ruhig, .32 * hoehe); break
      case 'decke_1': case 'decke_3':
      case 'reihe_1': case 'reihe_2': case 'reihe_3': case 'reihe_4':
      case 'gegen_hoch': case 'vollweiss':
        lampe(rgb, i, a, ruhig)
        break
      case 'rand_links_1': case 'rand_rechts_1':
      case 'rand_links_2': case 'rand_rechts_2':
      case 'rand_links_3': case 'rand_rechts_3':
      case 'rand_links_4': case 'rand_rechts_4':
        lampe(rgb, i, a, .22 + .32 * heim, name === seite ? 1.22 * vorn : 0)
        break
      case 'bar': case 'nischen': case 'fassade':
        lampe(rgb, i, a, .12 + (links ? .78 : .22) * heim)
        break
      case 'treppe': case 'oben': case 'unten':
        lampe(rgb, i, a, .10 + (links ? .22 : .78) * heim)
        break
    }
  }
}

function rombus(L, t, a, links, puls) {
  // Erst bleibt die Seite der letzten Hand offen. Gegenüber antwortet
  // der zweite Plattenton aus den Leisten und den Säulen.
  const hier = 1 - auf(t, 3.5, 6.5)
  const dort = auf(t, 3, 5) * (1 - auf(t, 6, 8.5))
  const breite = auf(t, 12, 17) * (1 - auf(t, 21, 28))
  const l = .23 + .70 * (links ? hier : dort) + .67 * breite
  const r = .23 + .70 * (links ? dort : hier) + .67 * breite

  // Der einzelne Spot sitzt über der Mitte bei 20,5 m. Sein Kegel
  // endet 2,9 m näher am Pult. Bei +16 bleibt zwischen den Bindern
  // eine dunkle Mitte stehen, obwohl die Halle jetzt am weitesten ist.
  const mitte = auf(t, 7.75, 8.6) * (1 - auf(t, 14.5, 16))
  const spot = mitte * (.94 + .03 * puls)
  const hinten = auf(t, 11, 15.5) * (1 - auf(t, 18, 24))
  const vor = auf(t, 14, 17) * (1 - auf(t, 20, 25))
  const rgb = L.roh
  for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
    switch (L.gruppen[j].name) {
      case 'spot_mitte': lampe(rgb, i, a, .05, spot); break
      case 'gegenlicht': lampe(rgb, i, a, .09, .29 * hinten); break
      case 'traeger_1': lampe(rgb, i, a, .15, .26 * vor); break
      case 'traeger_2': lampe(rgb, i, a, .12); break
      case 'traeger_3': lampe(rgb, i, a, .15, .31 * hinten); break
      case 'blinder': lampe(rgb, i, a, .055); break
      case 'streif_boden': lampe(rgb, i, a, .10 + .54 * breite); break
      case 'leisten_links_1': case 'leisten_links_2': case 'leisten_links_3':
      case 'saeulen_links': case 'boxen_links':
        lampe(rgb, i, a, l)
        break
      case 'leisten_rechts_1': case 'leisten_rechts_2': case 'leisten_rechts_3':
      case 'saeulen_rechts': case 'boxen_rechts':
        lampe(rgb, i, a, r)
        break
    }
  }
}

export function zauber(L, s, q) {
  if (!q || !(q.staerke > 0) || !(q.seit > 0 && q.seit < q.dauer)) return
  const t = q.seit
  const a = q.staerke * auf(t, 0, 3) * (1 - auf(t, 25, 32))
  if (q.raum === 'berghall') berghall(L, t, a, q.hand === 'l')
  else if (q.raum === 'rombus') rombus(L, t, a, q.hand === 'l', q.impuls ?? 0)
}
