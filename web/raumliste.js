/**
 * Alle Räume in der Reihenfolge ihrer Zahlen, in der Raumwahl und in der Pause. Eine Zeile mehr meldet einen Raum an, eine Zeile weniger nimmt ihn heraus. Danach neu bauen.
 *   raum     Name des Ordners in raeume/ und des Lichtbuchs in licht/ (elise-yard heißt dort eliseYard)
 *   name     so steht er da, zeile: das Kleine darunter
 *   minuten  so lange bleibt man, wenn man den Raum für sich wählt
 *   nacht    gehört zur ganzen Nacht: so viele Minuten, dahinter die Rast am Feuer in Sekunden. Diese Räume stehen vorn
 *   nah      es gibt zwei Raumantworten, raumantwort_nah und raumantwort_weit. Ohne das gilt raumantwort.json
 *   neu      kommt nur in den Bau, wenn Lichtbuch und gepacktes Raumbild da sind
 */
export const RAEUME = [
  { raum: 'kstreet', name: 'K-Street', zeile: 'Fantastiphos', minuten: 30, nacht: '30', nah: true },
  { raum: 'rombus', name: 'Rombus', zeile: 'die Halle im RZO', minuten: 30, nacht: '30', nah: true },
  { raum: 'kisskat', name: 'KissKat', zeile: 'der große Raum', minuten: 30, nacht: '25:280', nah: true },
  { raum: 'housegarden', name: 'House Garden', zeile: 'buntes Glasdach', minuten: 30, nacht: '25', nah: true },
  { raum: 'barn', name: 'Hinter der Scheune', nameEn: 'Behind the Barn', zeile: 'draußen, zehn Minuten', minuten: 30, nacht: '10', nah: true },
  { raum: 'berghall', name: 'Berghall', zeile: '20 Minuten', minuten: 20, nah: true, neu: true },
  { raum: 'waterbridge', name: 'Waterbridge', zeile: '20 Minuten', minuten: 20, nah: true, neu: true },
  { raum: 'elise-yard', name: 'Elise Yard', zeile: 'neu, 20 Minuten', minuten: 20, nah: true, neu: true },
  { raum: 'trezor', name: 'Trezor', zeile: 'neu: Nebel und Strobo', minuten: 30, nah: true, neu: true },
  { raum: 'globe', name: 'Globe', zeile: 'neu: über dem Trezor', minuten: 20, nah: true, neu: true },
  { raum: 'elise-indoor', name: 'Elise Indoor', zeile: 'neu: drinnen im Nebel', minuten: 20, nah: true, neu: true },
  { raum: 'sunrise', name: 'Sunrise', zeile: 'neu: am Morgen Licht', minuten: 20, nah: true, neu: true },
]
/**
 * Abende, die man auf der Seite Raumwahl eintippt. Jeder bleibt in einer Gegend, wie man wirklich ausgeht. Die lange Nacht quer durch die Stadt steht oben bei den Räumen (nacht).
 *   wort   das tippt man, klein geschrieben. Kein Wort ist der Anfang eines anderen
 *   weg    Raum, Minuten, und als Drittes die Sekunden am Feuer auf dem Weg dorthin. Die Minuten richten sich danach, wie viele Platten ein Raum hat
 */
export const ABENDE = [
  { name: 'Fantastiphos', wort: 'fantastiphos', zeile: 'K-Street, am Feuer, House Garden, Hinter der Scheune', weg: [['kstreet', 45], ['housegarden', 30, 280], ['barn', 15]] },
  { name: 'Berghall', wort: 'berghall-tour', zeile: 'Berghall, dann hoch zu Sunrise', weg: [['berghall', 35], ['sunrise', 30]] },
  { name: 'Spree', wort: 'spree', zeile: 'Elise am Nachmittag, Waterbridge bis zum Morgen', weg: [['elise-yard', 25], ['elise-indoor', 20], ['waterbridge', 35]] },
  { name: 'Köpenicker Straße', wort: 'köpenicker', zeile: 'unten Trezor, oben Globe', weg: [['trezor', 30], ['globe', 35]] },
]
/** Diese gehören in jeden Bau, lassen sich aber nicht wählen */
export const UNTERWEGS = ['gang', 'hof']
