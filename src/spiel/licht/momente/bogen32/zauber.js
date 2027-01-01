function weich(x) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  return x * x * (3 - 2 * x)
}

// Schläge am Ohr. Die Blende erreicht ihr Ziel auf dem Einsatz.
function licht(b, an, voll, los, aus) {
  return weich((b - an) / (voll - an)) * weich((aus - b) / (aus - los))
}

function pegel(r, i, faktor) {
  r[i] *= faktor
  r[i + 1] *= faktor
  r[i + 2] *= faktor
}

// Nur an den Traversen. Das weiße Licht ist ein eigener Anteil am
// schon vorhandenen Licht. Auf einem hellen Kegel bleibt es klein.
function weiss(r, i, anteil, schatten, dazu) {
  const mal = 1 - anteil * schatten
  const w = anteil * dazu / (1 + .20 * Math.max(r[i], r[i + 1], r[i + 2]))
  r[i] = r[i] * mal + w
  r[i + 1] = r[i + 1] * mal + w
  r[i + 2] = r[i + 2] * mal + w
}

// Die farbigen Leisten nehmen ihren Ton direkt von der Platte.
// Eine geschlossene Leiste bleibt zu. Vorn erreicht das Licht auch
// Gesichter und Mischpult, dort geben wir entsprechend weniger dazu.
function leiste(r, i, kraft) {
  if (kraft > 0) pegel(r, i, 1 + kraft / (.038 + Math.max(r[i], r[i + 1], r[i + 2])))
}

function berghall(L, b, hand, a, puls) {
  // Ein Außenstrahler und erst zweieinhalb Schläge später seine Reihe.
  // Hinter der Brüstung fallen die Kegel bis ins untere Geschoss.
  // Kein Aufhellen des Dunstes durch das quer hängende Profil.
  const fern = licht(b, 4.4, 5.5, 6.7, 9)
  const hinten = licht(b, 7.1, 8, 8.8, 11.6)
  // Dieselbe Figur in 14,4 m Tiefe. Diesmal trifft sie die Tanzfläche.
  // Wenn die Mitte schließt, steht außen noch der erste Strahl.
  const nah = licht(b, 12.4, 13.5, 18, 26)
  const senkrecht = licht(b, 15.25, 16, 17.75, 21.5)
  const dunkel = licht(b, 0, 4, 21, 31.5)
  const pause = licht(b, 9.5, 12, 14.5, 16)
  const rand = .86 * dunkel + .09 * pause
  const reihe = .82 * dunkel + .12 * pause
  const seite = hand === 'l' ? 'rand_links_1' : 'rand_rechts_1'
  const erste = hand === 'l' ? 'rand_links_4' : 'rand_rechts_4'
  const r = L.roh
  for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
    const n = L.gruppen[j].name
    switch (n) {
      case 'bar': case 'fassade': case 'nischen': case 'treppe':
      case 'oben': case 'unten':
        pegel(r, i, 1 - a * rand)
        break
      case 'gegen_hoch': case 'linie':
        pegel(r, i, 1 - a * .94 * dunkel)
        break
      case 'decke_1': case 'decke_2': case 'decke_3': case 'decke_4': {
        // Licht einer bereits erspielten Traverse bleibt stehen.
        const verdient = L.zustand?.himmelteil?.[L.gruppen[j].nr ?? Number(n[6]) - 1] ?? 0
        pegel(r, i, 1 - a * .78 * dunkel * (1 - verdient))
        break
      }
      case 'reihe_4':
        weiss(r, i, a, reihe, .48 * hinten)
        break
      case 'reihe_3': case 'reihe_2':
        pegel(r, i, 1 - a * reihe)
        break
      case 'reihe_1':
        weiss(r, i, a, reihe * (1 - .42 * senkrecht), 1.08 * senkrecht * (.98 + .02 * puls))
        break
      // Kein Abdunkeln der Fingerfelder. Auf der gespielten Seite
      // steht der äußere Kegel noch, wenn die sechs schon weg sind.
      case 'rand_links_4': case 'rand_rechts_4':
        if (n === erste) weiss(r, i, a, 0, .66 * fern)
        break
      case 'rand_links_1': case 'rand_rechts_1':
        if (n === seite) weiss(r, i, a, 0, .87 * nah)
        break
    }
  }
}

function rombus(L, b, hand, a, puls) {
  // Hinten unter dem Dach zwei ungleich lange Antworten. Eine Seite
  // fängt an, die andere hält den zweiten Einsatz in der Luft.
  const ruf = licht(b, 3.25, 4, 4.35, 6.5)
  const antwort = licht(b, 6.25, 7, 7.85, 12)
  const quer = licht(b, 6.25, 7, 9.5, 13)
  const luft = licht(b, 10, 14.5, 19, 22)
  // Auf 16 bleibt die erwartete Antwort aus. Auf 20 und 23 tragen
  // die beiden Seiten den Abstand von drei Schlägen bis in die Mitte.
  const drueben = licht(b, 19, 20, 20.8, 22.8)
  const hier = licht(b, 22, 23, 24.5, 29)
  const mitte = licht(b, 22.25, 23, 25, 28.5)
  const dach = licht(b, 22.5, 24, 25.5, 30)
  const dunkel = licht(b, 0, 3.5, 25, 32)
  const rand = .79 * dunkel + .15 * luft
  const seite = hand === 'l' ? 'leisten_links_1' : 'leisten_rechts_1'
  const r = L.roh
  for (let j = 0, i = 0; j < L.gruppen.length; j++, i += 3) {
    const n = L.gruppen[j].name
    switch (n) {
      case 'gegenlicht':
        // Acht Linsen streuen sehr weit. Die zweite Antwort liegt
        // im Stahl darüber, die Halle braucht dafür keinen zweiten Fluter.
        weiss(r, i, a, .89 * dunkel, .15 * ruf)
        break
      case 'streif_boden':
        pegel(r, i, 1 - a * (.78 * dunkel + .16 * luft))
        break
      case 'traeger_3':
        weiss(r, i, a, rand, .17 * ruf)
        break
      case 'traeger_2':
        weiss(r, i, a, rand, .21 * antwort)
        break
      case 'traeger_1':
        weiss(r, i, a, rand, .15 * dach)
        break
      case 'leisten_links_3': case 'leisten_rechts_3':
        if ((n === 'leisten_links_3') === (hand === 'l')) leiste(r, i, .085 * a * ruf)
        break
      case 'leisten_links_2': case 'leisten_rechts_2':
        if ((n === 'leisten_links_2') !== (hand === 'l')) leiste(r, i, .085 * a * quer)
        break
      // Vorne fällt das Licht der langen Leisten schräg auf die
      // Schläfen der Tanzenden. Die Fluter allein erreichen sie kaum.
      case 'leisten_links_1': case 'leisten_rechts_1':
        leiste(r, i, a * (n === seite ? .067 * hier : .049 * drueben))
        break
      // Je zwei steile Fluter bei 12,6 und 20,5 m. Die gespielte
      // Seite kommt zuletzt und fasst den einzelnen Spot ein.
      case 'saeulen_links': case 'saeulen_rechts':
        weiss(r, i, a, 0, (n === 'saeulen_links') === (hand === 'l') ? .14 * hier : .095 * drueben)
        break
      case 'spot_mitte':
        weiss(r, i, a, .76 * dunkel, .79 * mitte * (.98 + .02 * puls))
        break
    }
  }
}

export function zauber(L, s, q) {
  if (!q || !(q.staerke > 0) || !(q.seit > 0 && q.seit < 32)) return
  const a = q.staerke, puls = q.impuls ?? 0
  if (q.raum === 'berghall') berghall(L, q.seit, q.hand, a, puls)
  else if (q.raum === 'rombus') rombus(L, q.seit, q.hand, a, puls)
}
