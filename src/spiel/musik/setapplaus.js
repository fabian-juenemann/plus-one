// Einsatzpunkte der sichtbaren Personen in Schlägen. Innerhalb einer
// Bewegung liegen die Abstände in Sekunden, unabhängig vom Plattentempo.
const MINA = .108, KARO = -.136, NACHBAR = .706

// Aus welcher Ecke kommt die Antwort? Im Hof und auf der Wiese nur
// einzelne Menschen. In den Kellergewölben bleibt der Vordergrund frei.
//                  zuerst, Breite, Tiefe, hintere Gruppe, kurzer Zuruf
const ORTE = {
  kstreet:        [-.37, .57, .33, 'klein', 'wuhu'],
  'elise-yard':    [ .58, .98, .16, null,    'lachen'],
  'elise-indoor':  [-.52, .72, .44, 'klein', null],
  waterbridge:     [ .63, .97, .35, 'kurz',  'pfiff'],
  housegarden:  [-.29, .75, .21, 'klein', 'lachen'],
  trezor:        [ .22, .45, .68, 'kurz',  null],
  globe:        [-.49, .92, .36, 'klein', 'wuhu'],
  kisskat:        [ .41, .98, .25, 'kurz',  'lachen'],
  rombus:         [-.61, .96, .61, 'kurz',  'pfiff'],
  berghall:      [ .34, .94, .81, 'kurz',  null],
  sunrise:   [ MINA,.89, .32, 'klein', 'wuhu']
}

export function applausplan(raum, bpm, zufall = Math.random, eigeneBoxen = false) {
  const plan = []
  function hand(seit, pan, tiefe, rate, db, n, abstand) {
    // Dieselbe Person bleibt am Platz. Sie legt kurz zu, schont dann
    // die Hände. Das letzte Paar des Nachbarn steht für sich.
    for (let i = 0; i < n && seit <= 21.4; i++) {
      plan.push({ art: 'klatscher', seit, pan, tiefe, rate: rate + .03 * (zufall() - .5),
        db: db - 1.8 * zufall() - (n === 1 ? 0 : Math.max(0, i - n + 4) * .78) })
      seit += abstand * (.84 + .24 * zufall() + .20 * (i / n) ** 2) * bpm / 60
    }
  }
  function letzter() {
    hand(19, NACHBAR, .21, .91, -9, 1, 0)
    hand(20.2, NACHBAR, .21, .91, -11, 1, 0)
  }
  if (raum === 'barn') {
    hand(0, MINA, .12, 1.02, -8, 8, .318)
    hand(.85, KARO, .17, 1.065, -9, 10, .267)
    hand(2.6, NACHBAR, .21, .91, -9, 7, .405)
    if (eigeneBoxen) {
      // Gleiche 17 Hände, jetzt aus vier Richtungen. Unter den beiden
      // äußeren Freunden entsteht eine Lücke, bevor Mina wieder anfängt.
      hand(4.6, -.586, .34, .97, -11, 5, .295)
      hand(5.37, .38, .44, 1.04, -11, 4, .347)
      hand(6.32, -.32, .46, 1.04, -12, 4, .306)
      hand(7.11, .566, .43, .95, -12, 4, .345)
    } else {
      hand(4.6, -.54, .34, .97, -11, 9, .295)
      hand(5.37, .38, .44, 1.04, -11, 8, .347)
    }
    hand(7.84, MINA, .12, 1.02, -10, 7, .31)
    hand(9.26, KARO, .17, 1.065, -11, 6, .355)
    hand(12.32, NACHBAR, .21, .91, -10, 5, .427)
    letzter()
  } else {
    const [nah, breite, tiefe, gruppe, ruf] = ORTE[raum] ?? ORTE.kstreet
    const seite = Math.sign(nah) * breite, tief = tiefe > .55, bar = raum === 'sunrise'
    hand(0, nah, .17, tief ? .93 : 1.02, -8, 8, tief ? .382 : .315)
    hand(.85, bar ? KARO : -.6 * seite, .25, 1.05, -10, 9, .298)
    hand(2.6, .83 * seite, tiefe, .96, -10, 11, .33)
    hand(3.12, -.44 * seite, .34, 1.06, -12, 8, .286)
    hand(4.41, -.91 * seite, tiefe, .92, -10, 9, .381)
    // Ein einziger, nach hinten gesetzter Raum. Die Gegenwelle
    // besteht wieder aus Menschen, auch ohne verfügbare Aufnahme.
    if (gruppe) plan.push({ art: 'applaus', seit: 2.6, pan: .23 * seite,
      tiefe: .42 + .48 * tiefe, rate: tief ? .95 : 1.01, db: -7, nur: [gruppe] })
    hand(7.6, -.76 * seite, .31, .99, -10, 11, .352)
    hand(8.15, -.23 * seite, tiefe, 1.02, -11, 9, .305)
    hand(9.01, .7 * seite, tiefe, .94, -12, 10, .364)
    hand(12.2, nah, .17, tief ? .93 : 1.02, -10, 6, .402)
    if (ruf) {
      const nur = ruf === 'pfiff' ? ['saal_2', 'saal_3', 'saal_6'] :
        ruf === 'lachen' ? ['lachen_3', 'lachen_4'] : ['doppelt', 'mann_1', 'mann_2']
      plan.push({ art: ruf, seit: 7.72 + .52 * zufall(), pan: -.68 * seite,
        tiefe: ruf === 'pfiff' ? .61 : tiefe, db: -10, nur })
    }
    if (bar) letzter()
    else hand(17.37, -.76 * seite, .31, .99, -11, 3, .46)
  }
  return plan.sort((a, b) => a.seit - b.seit)
}
