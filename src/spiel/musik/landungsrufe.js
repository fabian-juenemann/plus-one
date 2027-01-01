// Die Stimme kommt aus der Lücke, die die Platte lässt. Wo der Bass später
// einsetzt, antwortet zunächst nur eine Hand. Alle Abstände ab der hörbaren
// Eins bzw. dem Nachsatz. Platz und Tiefe sind Wünsche für die Gastwahl.
const H = 'klatscher', R = 'wuhu', P = 'pfiff', L = 'lachen', A = 'aufschrei', M = 'raunen'
const ORTE = {
  barn:        { nah: .15, seite: .29, arten: [L, R, H], rufe: ['mann_1', 'mann_2'] },
  'elise-indoor':  { nah: .19, seite: .39, arten: [L, H, R, A], chor: ['jauchz', 'party_4'] },
  'elise-yard':    { nah: .38, seite: .73, arten: [R, P, H, L], rufe: ['doppelt', 'bar_1'] },
  waterbridge:     { nah: .22, seite: .66, arten: [M, R, H, L] },
  globe:        { nah: .38, seite: .55, arten: [R, A, L, P, H], chor: ['warm', 'party_5'] },
  trezor:        { nah: .13, seite: .23, arten: [R, M, H, A], rufe: ['mann_1', 'mann_2'] },
  rombus:         { nah: .53, seite: .76, arten: [A, R, H, P], chor: ['rau', 'party_2'] },
  housegarden:  { nah: .25, seite: .46, arten: [H, L, R, M] },
  kstreet:        { nah: .14, seite: .42, arten: [R, H, P, M], rufe: ['mann_1', 'bar_1'] },
  kisskat:        { nah: .21, seite: .62, arten: [L, R, A, P, H], chor: ['jauchz', 'party_4'] },
  berghall:      { nah: .65, seite: .53, arten: [M, A, R, H], chor: ['tief', 'rau'] },
  sunrise:   { nah: .35, seite: .68, arten: [M, L, R, H, P] }
}
const GESTEN = {
  boden: [R, A, M], trommel: [H, R, P], sonne: [L, P, A], roh: [M, R],
  staffel: [A, R], antwort: [P, R, L], sog: [M, A, L], druck: [R, H, A],
  scherenschnitt: [H, P, L], schwebe: [L, M, R], versatz: [R, L], flut: [A, P, R]
}
const STUECK = {
  'elise-indoor': { 'bare-en-maind': R, regular: R }, 'elise-yard': { 'bare-en-maind': R, razor: P },
  kisskat: { 'sweet-dreams': L }, trezor: { 'stand-your-ground': R }, rombus: { 'stand-your-ground': A },
  berghall: { 'stand-your-ground': M }, kstreet: { smallface: R }, housegarden: { iris: H },
  globe: { iris: R }, barn: { arcturus: L, estate: H }, waterbridge: { white: M, envy: R }, sunrise: { footwork: M }
}
export function gueltig(e) {
  return !!e && e.bogen !== 'handruhe' && Object.hasOwn(ORTE, e.raum) && Object.hasOwn(GESTEN, e.art) &&
    typeof e.id === 'string' && e.id.length > 0 && Number.isFinite(e.schlag) &&
    Number.isInteger(e.nr) && e.nr > 0 && Number.isFinite(e.haupt) && e.haupt >= 0 && e.haupt <= 8 &&
    Number.isFinite(e.kraft) && e.kraft >= .55 && e.kraft <= 1
}

// Ein Pfiff trägt dort, wo die Platte Platz in den oberen Mitten lässt.
// Die enge Trommel in K-Street bekommt erst eine Hand, dann den Nachbarn.
const PFIFF = {
  'elise-yard': ['versatz', 'antwort'], globe: ['sonne'], kstreet: ['scherenschnitt'],
  rombus: ['antwort'], kisskat: ['scherenschnitt'], sunrise: ['flut']
}

// Bei den kleineren Antworten nur ein Gegenlaut. Bei Ausfall des Hauptlauts oder gesperrtem Ausschnitt
// entfällt er ganz. Er darf die vorige Stimme am Ausklang noch treffen.
function gegenruf(e, art, o) {
  if (art === P) return { art: R, nach: 1.25, tiefe: .26, o }
  if (art === M && e.raum === 'waterbridge' && e.art === 'trommel')
    return { art: R, nach: 1.75, tiefe: .14, o: { ...o, rufe: ['mann_2', 'doppelt'] } }
  // Auf das Raunen antwortet am Wasser eine einzelne leisere Stimme.
  // Nur im freien dritten Platz, nie bei Handruhe oder eigener Platteneins.
  if (art === M && e.raum === 'waterbridge')
    return { art: R, nach: e.haupt ? 1.25 : 1.75, tiefe: .51, o }
  if (art === L && !e.haupt) return { art: R, nach: 1.25, tiefe: .52, o }
  if (art !== R || e.haupt) return
  if (e.raum === 'elise-indoor' && e.art === 'trommel')
    return { art: A, nach: 1.5, tiefe: .58, o: { ...o, chor: ['party_4'] } }
  if (e.raum === 'globe' && e.art === 'trommel')
    return { art: R, nach: 1.75, tiefe: .63, o: { ...o, rufe: ['mann_2', 'doppelt'] } }
  if (e.raum === 'waterbridge' && e.art === 'boden')
    return { art: M, nach: 1.25, tiefe: .57, o }
}

// Die kurzen Innenraumgruppen vertragen einen späten Einsatz. Der volle
// Saal im Keller braucht seinen Platz gleich neben der Eins. Die Reihenfolge
// ist auch die Ausweichfolge, wenn ein Ausschnitt gerade schon dran war.
const GRUPPEN = {
  'elise-indoor': ['jauchz', 'party_4', 'party_5'],
  'elise-yard': ['party_3', 'party_1', 'party_5'],
  waterbridge: ['party_5', 'party_4', 'jauchz'],
  globe: ['warm', 'party_5', 'party_3'],
  trezor: ['tief', 'rau', 'party_2'],
  rombus: ['party_2', 'rau', 'party_5'],
  housegarden: ['party_1', 'warm', 'party_3'],
  kstreet: ['party_3', 'party_1', 'warm'],
  kisskat: ['jauchz', 'party_4', 'party_5'],
  berghall: ['rau', 'tief', 'party_2'],
  sunrise: ['warm', 'party_1', 'party_5']
}

// Die kurze Trommel von Neunziger lässt den Ruf aus der ersten
// Reihe ganz bewusst vor der gemeinsamen Antwort stehen.
function trommelAntwort(e) {
  return e.raum === 'rombus' && e.id === 'neunziger' && e.art === 'trommel'
}

function saal(e, sauber) {
  if (e.raum === 'barn' || e.natuerlich || e.kraft < .68) return false
  if (e.raum === 'waterbridge') return e.kraft >= .8 && e.art === 'flut'
  if (e.raum === 'globe' && e.art === 'roh' || trommelAntwort(e)) return true
  return e.kraft >= .80 || sauber && e.kraft >= .71 || e.art === 'sog' && e.raum === 'rombus'
}

function welle(e, rufe, { o, platz, sek, pfiff, vorher }) {
  const ziel = e.schlag + e.haupt
  const kurz = e.raum === 'elise-indoor' || e.raum === 'kisskat'
  const tief = ['rombus', 'trezor', 'berghall'].includes(e.raum)
  const weit = e.raum === 'elise-yard' || e.raum === 'kstreet'
  const hell = ['sonne', 'antwort', 'flut'].includes(e.art)
  const gross = e.kraft >= .80 || tief && e.art === 'sog'
  const frei = Math.max(3, (gross ? 5 : 4) - rufe.length)
  const chor = [...GRUPPEN[e.raum]]
  if (e.nr % 2 === 0 && !kurz && e.raum !== 'waterbridge') chor.push(chor.shift())
  // Die kleine Antwort auf den hellen Wirbel bleibt verfügbar, wenn
  // die erste Trommel desselben Titels bereits die Menge aufzieht.
  if (e.raum === 'elise-indoor' && e.id === 'ai-chous' && e.art === 'trommel') {
    chor.splice(0, chor.length, 'jauchz', 'party_5')
  }
  const ort = { ...o, chor, rufe: ['doppelt', 'mann_1', 'mann_2', 'bar_1'] }
  const reihe = []
  // Die Schläge halten den Zusammenhang mit der Musik. Die Einsätze
  // selbst liegen leicht daneben. Die Tiefe wechselt mit der Quelle.
  const ruf = (ab, art, tiefe, db, versatz = 0) => {
    const haupt = ab === 0
    const arten = art === H ? [H] : art === R ? [R, H] : [art, R, H]
    reihe.push({ schlag: ziel + ab, sek: sek + versatz, arten, o: ort, tiefe, db,
      welle: true, hauptruf: haupt, nebenruf: !haupt })
  }
  const schluss = pfiff ? P : H
  const spaet = kurz ? ['party_4', 'jauchz', 'party_5'] : ['party_5', 'party_1', 'party_3']
  if (e.raum === 'waterbridge') {
    // Nur an der Flut zieht die zweite Reihe mit. Keine Klatschserie.
    if (vorher === R) {
      ruf(0, A, .55, -1.8)
      ruf(1.5, R, .17, -2, .037)
      ruf(4.5, R, .42, -3, -.012)
    } else {
      ruf(0, R, .16, -1.6)
      ruf(1.25, A, .57, -2, .043)
      ruf(4, R, .29, -3.2, .072)
    }
  } else if (e.nr > 2 && e.nr % 5 === 0 && !e.haupt) {
    // Nach mehreren Öffnungen fängt einmal die Tanzfläche selbst an.
    // Zwei Hände ziehen einen Ruf nach, erst dann schließt sich der Raum an.
    ort.chor = e.raum === 'elise-indoor' && e.id === 'ai-chous' ? ['jauchz', 'party_5'] : spaet
    ruf(0, H, .15, -4.1)
    ruf(1, H, .44, -4.6, .029)
    ruf(1.75, R, .22, -1.8, .048)
    ruf(2.75, A, .58, -1.6, -.013)
    if (frei === 5) ruf(4.5, schluss, .26, pfiff ? -2.6 : -5.2, .032)
  } else if (e.nr > 2 && e.nr % 5 === 3 && vorher !== R) {
    // Der Ruf von vorn holt eine Antwort aus der Mitte, mit Abstand
    // meldet sich eine weitere Stimme. Auch mit zwei frühen Händen möglich.
    ort.chor = kurz ? ['jauchz', 'party_4', 'party_5'] : ['party_1', 'party_3', 'warm']
    ruf(0, R, .19, -1.6)
    ruf(1.25, A, .62, -1.8, .044)
    if (frei === 5) ruf(2.25, H, .32, -4.9, -.021)
    if (frei >= 4) ruf(3.25, H, .48, -5.4, .035)
    ruf(4.5, pfiff ? P : R, .27, -2.7, .019)
  } else if (e.raum === 'globe' && e.id === 'borokol' && e.art === 'boden') {
    // Die erste Reihe im Globe antwortet mit zwei Händen im Wechsel.
    // Der warme Chor ist erst hinter dem zweiten Schlag zu hören.
    ort.chor = ['warm', 'party_3']
    ort.rufe = ['bar_1', 'mann_2']
    ruf(0, H, .19, -4.4)
    ruf(.75, H, .36, -4.9, .019)
    ruf(1.75, A, .57, -1.7, .044)
    if (frei === 5) ruf(3.25, H, .24, -4.8, .009)
    ruf(4, R, .27, -2.2, .043)
  } else if (e.raum === 'globe' && e.art === 'roh' && vorher !== R) {
    // Auch beim zurückhaltenden ersten Öffnen beantwortet die warme
    // Gruppe den nahen Laut. Kein Pfiff über dem freien Anfang.
    if (e.nr === 1) ort.rufe = ['mann_2', 'bar_1']
    ruf(0, R, .18, -1.8)
    if (frei >= 4) ruf(.75, H, .33, -4.3, .025)
    ruf(1.5, A, .54, -2.1, -.019)
    if (frei === 5) ruf(3.5, H, .26, -5, .012)
    ruf(4.5, H, .4, -5.6, .041)
  } else if (e.raum === 'trezor' && e.art === 'roh' && vorher !== A) {
    if (e.nr === 1) ort.rufe = ['mann_1', 'mann_2']
    ruf(0, A, .55, -1.5)
    if (frei >= 4) ruf(1.25, H, .21, -4.2, .017)
    ruf(2.25, R, .13, -1.7, .067)
    if (frei === 5) ruf(3.5, H, .47, -5.2, .028)
    ruf(4.5, H, .24, -4.7, -.024)
  } else if (e.raum === 'rombus' && e.art === 'versatz' || trommelAntwort(e)) {
    // Hier kommt der gemeinsame Atem erst hinter der versetzten Trommel.
    ort.chor = ['party_5', 'party_3', 'rau']
    if (e.nr === 1) ort.rufe = ['mann_1', 'mann_2']
    ruf(0, R, .14, -1.6)
    if (frei >= 4) ruf(1, H, .38, -4.2, -.012)
    ruf(1.75, A, .57, -1.6, .058)
    if (frei === 5) ruf(3.25, H, .28, -5.2, .021)
    ruf(4.75, schluss, .45, pfiff ? -2.5 : -4.9, -.016)
  } else if (tief) {
    // Der lange gemeinsame Laut läuft unter der Antwort von vorn weiter.
    // Auf eine zweite Öffnung folgt zuerst der Einzelne.
    const einzeln = vorher === A || e.nr % 2 === 0
    if (e.nr === 1 && e.raum === 'rombus') ort.rufe = ['bar_1', 'doppelt']
    if (einzeln) ort.chor = ['party_2', 'warm', 'party_5']
    ruf(0, einzeln ? R : A, einzeln ? .16 : .49, -1.5)
    ruf(einzeln ? .75 : 1.25, einzeln ? A : R, einzeln ? .58 : .14, -1.9, .039)
    if (frei === 5) ruf(2.25, H, .23, -4.4, -.018)
    if (frei >= 4) ruf(3.25, H, .49, -5.3, .017)
    ruf(4.75, pfiff ? P : H, .35, pfiff ? -2.6 : -4.5, .043)
  } else if (weit && (e.art === 'roh' || e.art === 'versatz' || e.nr % 2 === 0)) {
    ruf(0, H, .16, -4)
    if (frei >= 4) ruf(1, pfiff ? P : R, .43, -2.1, -.016)
    ruf(2, A, .56, -1.5, .064)
    if (frei === 5) ruf(3.25, H, .22, -4.4, .005)
    ruf(4.25, R, .18, -2.7, .049)
  } else if (vorher !== A && (hell || vorher === R || e.nr % 3 === 0)) {
    ruf(0, A, kurz ? .27 : .45, -1.5)
    ruf(1.25, R, .12, -1.9, .067)
    if (frei === 5) ruf(2.5, H, .36, -4.6, .033)
    if (frei >= 4) ruf(3.5, H, .18, -4.1, -.017)
    ruf(4.5, pfiff ? P : R, .4, -2.7, .028)
  } else {
    // Zwei benachbarte Hände ziehen die hintere Reihe nach. Der späte
    // Gruppenruf bleibt kurz, damit der nächste Takt wieder offen ist.
    ort.chor = e.raum === 'elise-indoor' && e.id === 'ai-chous' ? ['jauchz', 'party_5'] : spaet
    ruf(0, R, .14, -1.5)
    if (frei >= 4) ruf(1, H, .22, -4.3, .033)
    if (frei === 5) ruf(2, H, .43, -5.1, -.021)
    ruf(kurz ? 2.75 : 2.5, A, .52, -1.7, .058)
    ruf(5, pfiff ? P : H, .25, pfiff ? -3 : -4.9, .041)
  }
  for (const [i, r] of reihe.entries()) {
    r.pan = (i % 2 ? -platz : platz) * (r.tiefe > .5 ? 1.12 : 1)
    rufe.push(r)
  }
  return rufe
}

export function landungsrufe(e, { vorher, sauber, seite: letzterGriff, lage = 0, davor, pfiffFrei }) {
  if (!gueltig(e)) return []
  const o = ORTE[e.raum], wiese = e.raum === 'barn'
  const stark = e.kraft >= .83 || sauber && e.kraft >= .71
  const folge = GESTEN[e.art], start = (e.nr - 1) % o.arten.length
  const reihe = [...o.arten.slice(start), ...o.arten.slice(0, start)]
  const offen = e.nr > 1 && stark && PFIFF[e.raum]?.includes(e.art)
  const hof = e.raum === 'elise-yard' && e.art === 'druck' && stark
  const gruppe = e.raum === 'globe' && e.art === 'antwort' && stark
  const wunsch = gruppe ? A : offen ? P : e.nr === 1 && STUECK[e.raum]?.[e.id]
  const darf = a => o.arten.includes(a) && (a !== A || stark) &&
    (a !== P || pfiffFrei && e.kraft >= .67 && davor !== P && (folge.includes(P) || wunsch === P || hof)) &&
    !(a === H && e.haupt) && !(a === L && (e.haupt >= 2 || e.raum === 'elise-yard' && vorher === P))
  // Bei anderer Platte am selben Ort soll die letzte Kontur aussteigen.
  const passt = [...new Set([wunsch, ...reihe.filter(a => folge.includes(a)), ...reihe])]
    .filter(darf).filter(a => a !== vorher)
  // Das dritte Mal nicht wieder dieselbe Unterhaltung von vorne anfangen.
  const arten = passt.filter(a => a !== davor)
  if (passt.includes(davor) && davor !== A) arten.push(davor)
  if (darf(vorher) && vorher !== P && vorher !== A) arten.push(vorher)
  if (!arten.includes(H)) arten.push(H)
  // Ein Lacher folgt auf eine Hand oder steht im Gespräch. Bei den langen
  // Pausen bleibt der Hauptakzent ganz den anderen Stimmen vorbehalten.
  const gespraech = e.raum === 'globe' && e.art === 'sonne' && vorher === P && sauber && stark && !e.natuerlich
  if (!e.haupt && arten[0] === L && !gespraech) {
    arten.splice(arten.indexOf(H), 1)
    arten.unshift(H)
  }
  if (!e.haupt && arten[0] !== H && arten.indexOf(L) > 0) arten.splice(arten.indexOf(L), 1)
  const seite = letzterGriff || (e.nr % 2 ? -1 : 1)
  const platz = o.seite * seite
  const rufe = []
  const hand = (schlag, sek, pan, db) => rufe.push({ schlag, sek, pan, arten: [H], db, o })
  const ziel = e.schlag + e.haupt
  // Lage des letzten Griffs zum nächsten ganzen Schlag in [-.5, .5].
  // Ein später Griff bleibt ein wenig hinten. Die andere Seite reagiert
  // leicht versetzt. Beim Versatz auf die Zwei den nächsten Angriff schonen.
  const griff = .006 * (letzterGriff || 0) + .012 * lage
  const zeit = .192 + .073 * o.nah + .025 * o.seite + griff + (e.nr % 3 - 1) * .004
  if (e.haupt) {
    hand(e.schlag, e.haupt === 1 ? .194 + .28 * (zeit - .19) : zeit, -platz, -8)
    if (e.haupt >= 4 && sauber) hand(e.schlag + (wiese ? 1.5 : .5), zeit + .021 - griff, platz, -10)
  }
  const sek = .21 + .15 * o.nah + (e.nr % 3) * .026 + (e.natuerlich ? .04 : 0) + griff
  // Der Trommelwirbel im Indoor behält Platz. Eine entfernte Gruppe
  // antwortet aus dem Raum, ohne die erste Reihe darüberzulegen.
  if (e.wirbel && e.raum === 'elise-indoor' && e.art === 'sonne' && e.id === 'ai-chous') {
    rufe.push({ schlag: ziel, sek, pan: platz, arten: [A, R, H],
      o: { ...o, chor: ['party_4'] }, tiefe: .31, db: -3 - 3 * (1 - e.kraft), hauptruf: true })
    return rufe
  }
  if (saal(e, sauber)) {
    // Im Hof den Pfiff für die Öffnung nach der ersten Trommel aufheben.
    const pfiffOrt = e.raum === 'elise-yard' ? e.art !== 'trommel' || wunsch === P
      : e.raum === 'rombus' || e.nr % 2 === 0 || folge.includes(P)
    const pfiff = pfiffFrei && vorher !== P && davor !== P && o.arten.includes(P) && pfiffOrt
    return welle(e, rufe, { o, platz, sek, pfiff, vorher })
  }
  // Eine kleine Antwort oder zwei frühe Hände lassen keinen Platz für
  // einen Gegenruf. Die Einzelstimme übernimmt dann den Platz der Gruppe.
  // Bei belegter Stimme gilt weiter die alte Ausweichfolge der Bank.
  const wasser = e.raum === 'waterbridge' && sauber && !e.natuerlich
  const einzeln = wasser && arten[0] === M && arten.includes(R) && (!stark || rufe.length === 2)
  if (einzeln) arten.unshift(...arten.splice(arten.indexOf(R), 1))
  const art = arten[0]
  const tiefe = einzeln ? .46 : art === M ? .54 : art === A ? Math.max(.31, o.nah) : art === P ? .59 : Math.min(.32, o.nah)
  rufe.push({ schlag: ziel, sek, pan: platz, arten, o, tiefe, db: -3 - 3 * (1 - e.kraft) - (einzeln ? 2 : 0), hauptruf: true })
  // Ein kurzer Klatscher allein verschwindet leicht im Schlagzeug. Darauf
  // kommt ein Laut von der anderen Seite. Wenn alle Stimmen pausieren,
  // übernimmt eine zweite Hand. Das Paar auf der Wiese bleibt klein.
  if (art === H) {
    const nachbarn = arten.slice(1).filter(a => a !== A && a !== vorher)
    if (e.raum === 'trezor' && nachbarn.includes(M)) nachbarn.unshift(M)
    const leise = wasser && nachbarn[0] === M && nachbarn.includes(R)
    if (leise) nachbarn.unshift(R)
    rufe.push({ schlag: ziel + (wiese ? 1 : 1.5), sek: sek + .035, pan: -platz,
      arten: [...new Set([...nachbarn, H])], o, db: leise ? -6 : -4, nurNachHand: true })
  } else if (stark && sauber && !wiese && !e.natuerlich && art !== A && rufe.length < 3) {
    const aus = gegenruf(e, art, o)
    if (aus) {
      rufe.push({ schlag: ziel + aus.nach, sek: sek + .032 + .061 * o.seite - griff, pan: -platz,
        arten: [aus.art], o: aus.o, tiefe: aus.tiefe, db: -4.7 - 2 * (1 - e.kraft), nebenruf: true, nachArt: art })
    } else if (!e.haupt && e.raum !== 'waterbridge') {
      hand(ziel + 1.5, sek + .035, -platz, -9)
    }
  }
  return rufe
}
