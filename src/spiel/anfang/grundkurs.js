/**
 * Reiner pädagogischer Kern für die erste Sitzung am Tastenfeld (QWERTZ und QWERTY).
 * Kein DOM, keine Imports, keine Zeitmessung und keine Punktewertung.
 */

const STAND_VERSION = 1
const MAX_ZEILE = 12
const MAX_HINWEIS = 82
const PATZER_GRENZE = 2
const PATZER_MAX = 9
const MAX_EXTRAS = 2

const REIHENFOLGE = ['f', 'j', ' ', 'a', 'd', 's', 'l', 'e', 'n', 'k', 'ö']

const FINGER_NAMEN = [
  'linker kleiner Finger',
  'linker Ringfinger',
  'linker Mittelfinger',
  'linker Zeigefinger',
  'linker Daumen',
  'rechter Daumen',
  'rechter Zeigefinger',
  'rechter Mittelfinger',
  'rechter Ringfinger',
  'rechter kleiner Finger'
]

const FERTIG_HINWEIS = 'Alle Starttasten sind offen. Im Spiel kannst du sie weiter üben.'
const FINGER_EN = ['left little finger', 'left ring finger', 'left middle finger', 'left index finger',
  'left thumb', 'right thumb', 'right index finger', 'right middle finger', 'right ring finger', 'right little finger']

// Das Gespräch folgt dem Menü. Die Antwort gehört zur laufenden Tippzeile.
const MINA = {
  'fa fa fa': {
    bis: 2,
    de: ['Mina · „Spielst du mir das vor?“', 'Mina summt dein Fa. „Das Pult gehört dir.“'],
    en: ['Mina · “Play me a note?”', 'Mina hums your note. “The decks are yours.”']
  },
  'ja ja ja': {
    bis: 2,
    de: ['Mina · „Spielst du heute für uns?“', 'Mina schiebt dir die Platte rüber. „Du bist dran.“'],
    en: ['Mina · “Will you play for us? Ja means yes.”', 'Mina slides the record over. “Your turn.”']
  },
  'a fa a fa': {
    bis: 4,
    de: ['Mina · „Spielst du mir das vor?“', 'Mina summt dein Fa. „Das Pult gehört dir.“'],
    en: ['Mina · “Play me a note?”', 'Mina hums your note. “The decks are yours.”']
  }
}

const FEHLER_HINWEISE = {
  f: 'Die kleine Kante auf F. Lege den linken Zeigefinger darauf.',
  j: 'Die kleine Kante auf J. Lege den rechten Zeigefinger darauf.',
  ' ': 'Rechter Daumen auf die lange Leertaste ganz unten.',
  a: 'A ist ganz links in der Mitte, kleiner linker Finger.',
  s: 'S liegt direkt links neben D, linker Ringfinger.',
  d: 'D liegt direkt links neben F, linker Mittelfinger.',
  l: 'L liegt zwei Tasten rechts von J, rechter Ringfinger.',
  k: 'K liegt direkt rechts neben J, rechter Mittelfinger.',
  e: 'E liegt eins über D, linker Mittelfinger.',
  n: 'N liegt schräg links unter J, rechter Zeigefinger.',
  ö: 'Ö liegt direkt rechts neben L, rechter kleiner Finger.'
}

const EXTRA_HINWEISE = {
  f: 'Kurz nachüben: F mit dem linken Zeigefinger auf der Kante.',
  j: 'Kurz nachüben: J mit dem rechten Zeigefinger auf der Kante.',
  ' ': 'Kurz nachüben: Leertaste mit dem rechten Daumen unten.',
  a: 'Kurz nachüben: A ganz links mit dem kleinen linken Finger.',
  d: 'Kurz nachüben: D direkt links neben F, linker Mittelfinger.',
  s: 'Kurz nachüben: S direkt links neben D, linker Ringfinger.',
  l: 'Kurz nachüben: L zwei rechts von J, rechter Ringfinger.',
  e: 'Kurz nachüben: E eins über D mit dem linken Mittelfinger.',
  n: 'Kurz nachüben: N schräg links unter J, rechter Zeigefinger.',
  k: 'Kurz nachüben: K direkt rechts neben J, rechter Mittelfinger.',
  ö: 'Kurz nachüben: Ö direkt rechts neben L, rechter kleiner Finger.'
}

const FEHLER_EN = {
  f: 'Rest your left index finger on the small ridge on F.',
  j: 'Rest your right index finger on the small ridge on J.',
  ' ': 'Press the long space bar with your right thumb.',
  a: 'Left little finger on A, three keys to the left of F.',
  d: 'Left middle finger on D, one key to the left of F.',
  s: 'Left ring finger on S, one key to the left of D.',
  l: 'Right ring finger on L, two keys to the right of J.',
  e: 'Move your left middle finger up from D to E.',
  n: 'Move your right index finger down and left from J to N.',
  k: 'Right middle finger on K, one key to the right of J.',
  ö: 'Right little finger on Ö, one key to the right of L.'
}

// Für beide Layouts gelten dieselben Griffe. Die Beispiele stammen aus der
// aktuellen Zeile, damit kein Wort der anderen Tastatur vorweggenommen wird.
const HINWEISE_EN = {
  f: [FEHLER_EN.f, 'Tap F four more times. Keep your finger on the ridge.'],
  j: [FEHLER_EN.j, 'Two taps on F, then two on J.', 'Take turns with your index fingers. F, J, F, J.'],
  ' ': [FEHLER_EN[' '], 'Two Fs, space, two Js, space, two Fs.'],
  a: [FEHLER_EN.a, 'Alternate A and F. Keep your little finger relaxed.'],
  d: [FEHLER_EN.d, 'Alternate D and F. Your fingers can stay side by side.'],
  s: [FEHLER_EN.s, 'Alternate S and D. Keep your fingers relaxed.'],
  l: [FEHLER_EN.l, 'Alternate L and J with your right hand.'],
  e: [FEHLER_EN.e, 'Reach up for E and return to D.'],
  n: [FEHLER_EN.n, 'Reach down for N and return to J.'],
  k: [FEHLER_EN.k, 'Right hand · J index finger · K middle finger · L ring finger'],
  ö: [FEHLER_EN.ö, 'Alternate L and Ö. Keep your little finger relaxed.']
}

const LEKTIONEN_DE = {
  f: [
    ['ffff', 'Die kleine Kante auf F. Lege den linken Zeigefinger darauf.'],
    ['ffff', 'Noch viermal ruhig F tippen. Der Finger bleibt auf F.']
  ],
  j: [
    ['jjjj', 'Die kleine Kante auf J. Lege den rechten Zeigefinger darauf.'],
    ['ffjj', 'Erst zweimal links F, dann zweimal rechts J.'],
    ['fjfj', 'Jetzt links und rechts im Wechsel: F und J.']
  ],
  ' ': [
    ['f j f j', 'Rechter Daumen auf die lange Leertaste ganz unten.'],
    ['ff jj ff', 'Zwei F, Leertaste, zwei J, Leertaste, zwei F.']
  ],
  a: [
    ['aaaa', 'Vier Finger links nebeneinander, Zeigefinger auf F. Ganz links liegt A.'],
    ['af fa af', 'A und F im Wechsel. Der kleine Finger bleibt locker.'],
    ['ja ja ja', MINA['ja ja ja'].de[0]]
  ],
  d: [
    ['dddd', 'Linker Mittelfinger auf D, direkt links neben F.'],
    ['df fd df', 'D und F nebeneinander, ruhig im Wechsel.'],
    ['da ja da', 'Zwei kurze Wörter: da und ja.'],
    ['ja da fad', 'Alle neuen Tasten zusammen in kurzen Wörtern.']
  ],
  s: [
    ['ssss', 'Linker Ringfinger auf S, direkt links neben D.'],
    ['sd ds sd', 'S und D im Wechsel. Alle Finger bleiben locker.'],
    ['das fass', 'Neue Wörter mit S: das und fass.'],
    ['ja das da', 'Noch eine kurze Runde mit bekannten Tasten.']
  ],
  l: [
    ['llll', 'Vier Finger rechts ab J nebeneinander. Der Ringfinger liegt auf L.'],
    ['lj jl lj', 'L und J rechts im Wechsel.'],
    ['saal fall', 'Kurze Wörter mit L: saal und fall.'],
    ['lass das', 'Ruhig durchtippen, beide Hände bleiben liegen.']
  ],
  e: [
    ['eeee', 'Linker Mittelfinger geht von D eins hoch auf E, dann zurück.'],
    ['de ed de', 'Von D kurz hoch zu E und wieder zurück auf D.'],
    ['das feld', 'Erste Wörter mit E aus der oberen Reihe.'],
    ['jede seele', 'Langsam lesen und tippen, ohne Zeitdruck.']
  ],
  n: [
    ['nnnn', 'Rechter Zeigefinger geht von J schräg links runter auf N.'],
    ['jn nj jn', 'Von J kurz runter zu N und wieder zurück auf J.'],
    ['land sand', 'Kurze Wörter mit N aus der unteren Reihe.'],
    ['jeden faden', 'Alle Reihen mischen, Finger kehren in die Mitte zurück.']
  ],
  k: [
    ['kkkk', 'Rechter Mittelfinger auf K, genau zwischen J und L.'],
    ['jk kj kl', 'Rechte Hand · J Zeigefinger · K Mittelfinger · L Ringfinger'],
    ['keks klee', 'Kurze Wörter mit K: keks und klee.'],
    ['danke falke', 'Beide Hände zusammen in ruhigem Takt.']
  ],
  ö: [
    ['öööö', 'Rechter kleiner Finger auf Ö, direkt rechts neben L.'],
    ['lö öl lö', 'L und Ö im Wechsel. Der kleine Finger bleibt locker.'],
    ['öfen löffel', 'Wörter mit Ö: öfen und löffel.'],
    ['können lösen', 'Ruhig bis zum Schluss, alle Starttasten sind dabei.']
  ]
}

const LEKTIONEN_US = {
  f: LEKTIONEN_DE.f,
  j: LEKTIONEN_DE.j,
  ' ': LEKTIONEN_DE[' '],
  a: [
    ['aaaa', 'Vier Finger links nebeneinander, Zeigefinger auf F. Ganz links liegt A.'],
    // Das erste freistehende „fa“ bleibt der Antwort an Mina vorbehalten.
    ['af af af', 'A und F im Wechsel. Der kleine Finger bleibt locker.'],
    ['a fa a fa', MINA['a fa a fa'].de[0]]
  ],
  d: [
    ['dddd', 'Linker Mittelfinger auf D, direkt links neben F.'],
    ['df fd df', 'D und F nebeneinander, ruhig im Wechsel.'],
    ['add dad', 'Erste kurze Wörter mit D: add und dad.'],
    ['dad add fad', 'Bekannte Tasten zusammen in kurzen Wörtern.']
  ],
  s: [
    ['ssss', 'Linker Ringfinger auf S, direkt links neben D.'],
    ['sd ds sd', 'S und D im Wechsel. Alle Finger bleiben locker.'],
    ['dad adds', 'Kurze Wörter mit S: dad adds.'],
    ['as dad adds', 'Noch eine kurze Runde mit bekannten Tasten.']
  ],
  l: [
    ['llll', 'Vier Finger rechts ab J nebeneinander. Der Ringfinger liegt auf L.'],
    ['lj jl lj', 'L und J rechts im Wechsel.'],
    ['all fall', 'Kurze Wörter mit L: all und fall.'],
    ['a salad', 'Ruhig durchtippen, beide Hände bleiben liegen.']
  ],
  e: [
    ['eeee', 'Linker Mittelfinger geht von D eins hoch auf E, dann zurück.'],
    ['de ed de', 'Von D kurz hoch zu E und wieder zurück auf D.'],
    ['feel safe', 'Erste Wörter mit E aus der oberen Reihe.'],
    ['a jade leaf', 'Langsam lesen und tippen, ohne Zeitdruck.']
  ],
  n: [
    ['nnnn', 'Rechter Zeigefinger geht von J schräg links runter auf N.'],
    ['jn nj jn', 'Von J kurz runter zu N und wieder zurück auf J.'],
    ['land sand', 'Kurze Wörter mit N aus der unteren Reihe.'],
    ['send a fan', 'Alle Reihen mischen, Finger kehren in die Mitte zurück.']
  ],
  k: [
    ['kkkk', 'Rechter Mittelfinger auf K, genau zwischen J und L.'],
    ['jk kj kl', 'Rechte Hand · J Zeigefinger · K Mittelfinger · L Ringfinger'],
    ['desk lake', 'Kurze Wörter mit K: desk und lake.'],
    ['a jade lake', 'Ruhig bis zum Schluss, alle Starttasten sind dabei.']
  ]
}

// Auch in der anderen Sprache bleibt die Zeilenzahl gleich. Keine Zeile
// wird länger als der alte Slot derselben Tastatur, auch im schnellen Kurs.
// So akzeptiert die bisherige Profilprüfung jeden neuen Zwischenstand.
const EN_DE = {
  ...LEKTIONEN_US,
  a: [...LEKTIONEN_US.a.slice(0, 2), ['fa fa fa', MINA['fa fa fa'].de[0]]],
  d: [...LEKTIONEN_US.d.slice(0, 3), ['a fad', 'Ein kurzes Wort mit D.']],
  s: [...LEKTIONEN_US.s.slice(0, 3), ['sad dad', 'Beide Hände bleiben locker.']],
  e: [...LEKTIONEN_US.e.slice(0, 2), ['see dad', 'E in einem kurzen Wort.'], ['a leaf', 'Zurück in die Mitte.']],
  ö: [LEKTIONEN_DE.ö[0], ['l ö l ö', 'L und Ö im Wechsel.'],
    ['ö lake ö', 'Zwischen den Griffen ein kurzes Wort.'], ['ö fade ö', 'Ruhig bis zum Schluss.']]
}
const DE_US = {
  ...LEKTIONEN_DE,
  d: [...LEKTIONEN_DE.d.slice(0, 2), ['da ja', 'Zwei kurze Wörter.'], LEKTIONEN_DE.d[3]],
  l: [...LEKTIONEN_DE.l.slice(0, 2), ['saal', 'Ein kurzes Wort mit L.'], ['all das', 'Ruhig weitertippen.']],
  n: [...LEKTIONEN_DE.n.slice(0, 3), ['den faden', 'Alle Reihen mischen.']]
}
const katalogFuer = (layout, text) => layout === 'us'
  ? text === 'de' ? DE_US : LEKTIONEN_US
  : text === 'en' ? EN_DE : LEKTIONEN_DE

// Nur der Schluss der Lektion. Derselbe neue Griff kommt mindestens
// ebenso oft im Wort vor. Die angefangene Variante gehört zum Layout.
const WORTFOLGE = new Map([
  ['all das', 'lass das da'], ['den faden', 'nadeln lesen'],
  ['lass das', 'lass das da'], ['a salad', 'add a salad'],
  ['jeden faden', 'nadeln lesen'], ['send a fan', 'endless fans'],
  ['danke falke', 'kanal senken'], ['a jade lake', 'a sleek fade']
])

function wortfolge(lektion, z) {
  if (z !== lektion.zeilen.length - 1) return null
  const zeile = lektion.zeilen[z]
  const text = WORTFOLGE.get(zeile.text)
  return alleOffen(text, lektion.offenMenge) ? { ...zeile, text } : null
}

const EXTRA_TEXTE_DE = {
  f: ['ff f ff', 'ffjf', 'ffff'],
  j: ['jj j jj', 'jjfj', 'jjjj'],
  ' ': ['f j f j'],
  a: ['ja aa ja', 'af fa af', 'aaaa'],
  d: ['da df da', 'df fd df', 'dddd'],
  s: ['sd das sd', 'sd ds sd', 'ssss'],
  l: ['lj all lj', 'lj jl lj', 'llll'],
  e: ['de see de', 'de ed de', 'eeee'],
  n: ['jn an jn', 'jn nj jn', 'nnnn'],
  k: ['jk keks', 'jk kj kl', 'kkkk'],
  ö: ['lö öl lö', 'öööö']
}

const EXTRA_TEXTE_US = {
  f: EXTRA_TEXTE_DE.f,
  j: EXTRA_TEXTE_DE.j,
  ' ': EXTRA_TEXTE_DE[' '],
  a: ['fa aa fa', 'af fa af', 'aaaa'],
  d: ['dad df d', 'df fd df', 'dddd'],
  s: ['sd as sd', 'sd ds sd', 'ssss'],
  l: EXTRA_TEXTE_DE.l,
  e: ['de fee de', 'de ed de', 'eeee'],
  n: ['jn fan jn', 'jn nj jn', 'nnnn'],
  k: ['jk ask jk', 'jk kj kl', 'kkkk']
}

const EXTRA_DE_US = { ...EXTRA_TEXTE_DE, s: ['sd das s', 'sd ds sd', 'ssss'] }
const EXTRA_EN_DE = { ...EXTRA_TEXTE_US, n: ['jn fan n', 'jn nj jn', 'nnnn'], k: ['jk ask', 'jk kj kl', 'kkkk'], ö: ['l ö l ö', 'öööö'] }

function kuerzeHinweis(text) {
  return text.length <= MAX_HINWEIS ? text : text.slice(0, MAX_HINWEIS)
}

function tastenLabel(zeichen) {
  return zeichen === ' ' ? 'Leertaste' : zeichen.toUpperCase()
}

function fingerName(finger) {
  return FINGER_NAMEN[finger] || 'passender Finger'
}

function istEinzelzeichen(zeichen) {
  if (typeof zeichen !== 'string' || zeichen.length !== 1) return false
  // Nur sichtbare Zeichen oder die echte Leertaste ergeben einen Versuch.
  return zeichen === ' ' || /^[\p{L}\p{N}\p{P}\p{S}]$/u.test(zeichen)
}

function alleOffen(text, offenMenge) {
  if (typeof text !== 'string' || text.length < 1 || text.length > MAX_ZEILE) return false
  for (const z of text) {
    if (!offenMenge.has(z)) return false
  }
  return true
}

function leseFingerKarte(layout) {
  const karte = new Map()
  for (const reihe of layout.reihen) {
    if (!Array.isArray(reihe) || !Array.isArray(reihe[3])) continue
    for (const taste of reihe[3]) {
      if (!Array.isArray(taste) || taste.length < 4) continue
      const [, ohne, mit, finger] = taste
      if (!Number.isInteger(finger) || finger < 0 || finger > 9) continue
      if (typeof ohne === 'string' && ohne.length === 1 && !karte.has(ohne)) {
        karte.set(ohne, finger)
      }
      if (typeof mit === 'string' && mit.length === 1 && !karte.has(mit)) {
        karte.set(mit, finger)
      }
    }
  }
  if (Array.isArray(layout.heim)) {
    for (let f = 0; f < layout.heim.length && f <= 9; f++) {
      const z = layout.heim[f]
      if (typeof z === 'string' && z.length === 1) {
        // Auf der Leertaste nutzt der Kurs einheitlich den rechten Daumen (5), falls belegt.
        if (!karte.has(z) || (z === ' ' && f === 5)) {
          karte.set(z, f)
        }
      }
    }
  }
  return karte
}

function leseLehrfolge(layout, fingerKarte) {
  const nurTorQuelle = layout.nurTor
  const ausschluss = new Set(
    typeof nurTorQuelle === 'string' || Array.isArray(nurTorQuelle) ? [...nurTorQuelle] : []
  )
  const erlaubt = []
  const gesehen = new Set()
  for (const z of layout.stufen[0]) {
    if (typeof z !== 'string' || z.length !== 1) continue
    if (ausschluss.has(z) || gesehen.has(z) || !fingerKarte.has(z)) continue
    gesehen.add(z)
    erlaubt.push(z)
  }

  const folge = []
  const verplant = new Set()
  for (const z of REIHENFOLGE) {
    if (gesehen.has(z)) {
      folge.push(z)
      verplant.add(z)
    }
  }
  for (const z of erlaubt) {
    if (!verplant.has(z)) {
      folge.push(z)
      verplant.add(z)
    }
  }
  return folge
}

function baueErsatzZeilen(neu, offen, finger) {
  const label = tastenLabel(neu)
  const hinweis = kuerzeHinweis(`Neue Taste ${label}: ${fingerName(finger)}.`)
  const mitLeer = offen.includes(' ')
  const anker = offen.find(z => z !== neu && z !== ' ') || neu

  if (neu === ' ') {
    const zweiter = offen.find(z => z !== ' ' && z !== anker) || anker
    return [
      { text: `${anker} ${zweiter} ${anker} ${zweiter}`, hinweis },
      { text: `${anker}${anker} ${zweiter}${zweiter}`, hinweis: 'Ruhig tippen, dazwischen die Leertaste.' }
    ]
  }

  const zeilen = [{ text: neu.repeat(4), hinweis }]
  if (anker !== neu) {
    const wechsel = mitLeer
      ? `${neu}${anker} ${anker}${neu} ${neu}${anker}`
      : `${neu}${anker}${neu}${anker}`
    zeilen.push({ text: wechsel, hinweis: kuerzeHinweis(`${label} ruhig im Wechsel üben.`) })
  } else {
    zeilen.push({ text: neu.repeat(4), hinweis: kuerzeHinweis(`Noch viermal ruhig ${label} tippen.`) })
  }
  return zeilen
}

function baueLektionen(layout, fingerKarte, textSprache) {
  const lehrfolge = leseLehrfolge(layout, fingerKarte)
  if (lehrfolge.length === 0) {
    throw new TypeError('Layout hat keine gültigen Starttasten.')
  }

  const katalog = katalogFuer(layout.id, textSprache)
  const lektionen = []
  const offen = []

  for (const neu of lehrfolge) {
    offen.push(neu)
    const offenKopie = [...offen]
    const offenMenge = new Set(offenKopie)
    const vorlage = katalog[neu]
    let zeilen = null

    if (Array.isArray(vorlage) && vorlage.length > 0) {
      const geprueft = vorlage
        .filter(([text, hinweis]) => alleOffen(text, offenMenge) && typeof hinweis === 'string' && hinweis.length > 0)
        .map(([text, hinweis]) => ({ text, hinweis: kuerzeHinweis(hinweis) }))
      if (geprueft.length === vorlage.length) {
        zeilen = geprueft
      }
    }

    if (!zeilen) {
      zeilen = baueErsatzZeilen(neu, offenKopie, fingerKarte.get(neu))
    }

    lektionen.push({
      neu,
      offen: offenKopie,
      offenMenge,
      zeilen
    })
  }

  return lektionen
}

function baueExtraZeile(zeichen, offen, offenMenge, textSprache, finger, layoutId) {
  const katalog = textSprache === 'en'
    ? layoutId === 'us' ? EXTRA_TEXTE_US : EXTRA_EN_DE
    : layoutId === 'us' ? EXTRA_DE_US : EXTRA_TEXTE_DE
  const kandidaten = katalog[zeichen] || []
  let text = null

  for (const kandidat of kandidaten) {
    if (alleOffen(kandidat, offenMenge)) {
      text = kandidat
      break
    }
  }

  if (!text) {
    if (zeichen === ' ') {
      const a = offen.find(z => z !== ' ') || ' '
      const b = offen.find(z => z !== ' ' && z !== a) || a
      text = a === ' ' ? '   ' : `${a} ${b} ${a}`
    } else if (offenMenge.has(' ')) {
      text = `${zeichen}${zeichen} ${zeichen}${zeichen}`
    } else {
      text = zeichen.repeat(4)
    }
  }

  const hinweis = EXTRA_HINWEISE[zeichen]
    || kuerzeHinweis(`Kurz nachüben: ${tastenLabel(zeichen)}, ${fingerName(finger)}.`)

  return { text, hinweis }
}

function fehlerHinweisFuer(zeichen, finger) {
  return FEHLER_HINWEISE[zeichen]
    || kuerzeHinweis(`${tastenLabel(zeichen)}: ${fingerName(finger)}.`)
}

export class Grundkurs {
  #layoutId
  #textSprache
  #uebernommen = null
  #fingerKarte
  #sprache
  #lektionen
  #nr = 0
  #zeile = 0
  #pos = 0
  #wortfolge = null
  #extras = 0
  #extraZeichen = -1
  #patzer = []
  #fehler = false
  #fertig = false

  constructor(optionen) {
    const { layout, stand = null, sprache = 'de' } = optionen && typeof optionen === 'object' ? optionen : {}
    if (
      !layout ||
      typeof layout !== 'object' ||
      !Array.isArray(layout.reihen) ||
      !Array.isArray(layout.stufen) ||
      !Array.isArray(layout.stufen[0])
    ) {
      throw new TypeError('Layout fehlt oder ist ungültig.')
    }

    this.#layoutId = typeof layout.id === 'string' && layout.id.length > 0 ? layout.id : 'unbekannt'
    this.#sprache = sprache === 'en' ? 'en' : 'de'
    this.#fingerKarte = leseFingerKarte(layout)
    this.#textSprache = optionen.textSprache ?? (layout.id === 'us' ? 'en' : 'de')
    this.#lektionen = baueLektionen(layout, this.#fingerKarte, this.#textSprache)

    this.#neuStarten()
    if (stand !== null && stand !== undefined) {
      // Nur bei einer begonnenen Zeile die alte Textfassung zu Ende
      // führen. Der gespeicherte Rest kommt aus der geprüften Spielszene.
      // Kein fremder Text wird als neue Übung übernommen.
      if ((stand.pos > 0 || stand.pos === 0 && optionen.rest) && !optionen.eineFassung) {
        const alt = new Grundkurs({ layout, sprache, stand, eineFassung: true,
          textSprache: this.#textSprache === 'en' ? 'de' : 'en' })
        const a = alt.ansicht()
        if (a.pos === stand.pos && optionen.rest && a.text.slice(a.pos) === optionen.rest)
          this.#uebernommen = alt.#aktuelleZeile()
        this.#ladeStand(stand)
        if (stand.pos > 0 && !this.#pos && a.pos === stand.pos) {
          this.#uebernommen = alt.#aktuelleZeile()
          this.#ladeStand(stand)
        }
      } else this.#ladeStand(stand)
    }
  }

  #neuStarten() {
    this.#nr = 0
    this.#zeile = 0
    this.#pos = 0
    this.#extras = 0
    this.#extraZeichen = -1
    this.#patzer = new Array(this.#lektionen[0].offen.length).fill(0)
    this.#fehler = false
    this.#fertig = false
  }

  #aktuelleZeile() {
    if (this.#uebernommen) return this.#uebernommen
    const lektion = this.#lektionen[this.#nr]
    if (this.#extraZeichen >= 0) {
      const z = lektion.offen[this.#extraZeichen]
      return baueExtraZeile(z, lektion.offen, lektion.offenMenge, this.#textSprache, this.#fingerKarte.get(z), this.#layoutId)
    }
    return this.#wortfolge ?? lektion.zeilen[this.#zeile]
  }

  #findeSchwacheTaste() {
    let bester = -1
    let maxPatzer = PATZER_GRENZE - 1
    // Bei Gleichstand hat die zuletzt eingeführte Taste Vorrang.
    for (let i = 0; i < this.#patzer.length; i++) {
      if (i === this.#extraZeichen) continue
      if (this.#patzer[i] >= PATZER_GRENZE && this.#patzer[i] >= maxPatzer) {
        maxPatzer = this.#patzer[i]
        bester = i
      }
    }
    // Die zweite Nachübung gehört einem anderen Griff.
    // Dieselbe Nachübung kommt in dieser Lektion höchstens einmal.
    return bester
  }

  #ladeStand(stand) {
    if (!stand || typeof stand !== 'object' || Array.isArray(stand)) return
    if (stand.v !== STAND_VERSION) return
    if (stand.layout !== this.#layoutId) return
    if (typeof stand.fertig !== 'boolean') return

    if (stand.fertig) {
      const letzte = this.#lektionen.length - 1
      this.#nr = letzte
      this.#zeile = this.#lektionen[letzte].zeilen.length
      this.#pos = 0
      this.#extras = 0
      this.#extraZeichen = -1
      this.#patzer = []
      this.#fehler = false
      this.#fertig = true
      return
    }

    const { nr, z, pos, e, ez, p } = stand
    if (!Number.isInteger(nr) || nr < 0 || nr >= this.#lektionen.length) return

    const lektion = this.#lektionen[nr]
    if (!Number.isInteger(e) || e < 0 || e > MAX_EXTRAS) return
    if (!Number.isInteger(ez) || ez < -1 || ez >= lektion.offen.length) return

    if (ez === -1) {
      if (e !== 0) return
      if (!Number.isInteger(z) || z < 0 || z >= lektion.zeilen.length) return
    } else {
      if (e < 1 || z !== lektion.zeilen.length) return
    }

    if (!Array.isArray(p) || p.length !== lektion.offen.length) return
    for (const wert of p) {
      if (!Number.isInteger(wert) || wert < 0 || wert > PATZER_MAX) return
    }

    const folge = stand.wortfolge === true && ez === -1 ? wortfolge(lektion, z) : null
    const zeileObj = ez >= 0
      ? baueExtraZeile(
        lektion.offen[ez],
        lektion.offen,
        lektion.offenMenge,
        this.#textSprache,
        this.#fingerKarte.get(lektion.offen[ez]), this.#layoutId
      )
      : folge ?? lektion.zeilen[z]

    if (!Number.isInteger(pos) || pos < 0 || pos >= (this.#uebernommen ?? zeileObj).text.length) return

    this.#nr = nr
    this.#wortfolge = folge
    this.#zeile = z
    this.#pos = pos
    this.#extras = e
    this.#extraZeichen = ez
    this.#patzer = [...p]
    this.#fehler = false
    this.#fertig = false
  }

  get fertig() { return this.#fertig }

  get mina() {
    if (this.#fertig || this.#extraZeichen >= 0) return null
    const dialog = MINA[this.#aktuelleZeile().text]
    if (!dialog) return null
    const [frage, antwort] = dialog[this.#sprache]
    return { frage, antwort, bis: dialog.bis }
  }

  #hinweis(lektion, zeile, soll, finger) {
    const en = this.#sprache === 'en'
    const griff = z => FEHLER_EN[z] ?? `Use your ${FINGER_EN[this.#fingerKarte.get(z)] ?? 'finger'} for ${z.toUpperCase()}.`
    if (this.#fehler) return en ? griff(soll) : fehlerHinweisFuer(soll, finger)
    const mina = this.mina
    if (mina) return this.#pos < mina.bis ? mina.frage : mina.antwort
    if (!en) return zeile.hinweis
    if (this.#extraZeichen >= 0) return 'One more round. ' + griff(lektion.offen[this.#extraZeichen])
    return HINWEISE_EN[lektion.neu]?.[this.#zeile] ??
      (this.#zeile < 2 ? griff(lektion.neu) : `Take your time with “${zeile.text}”.`)
  }

  ansicht() {
    const lektion = this.#lektionen[this.#nr]
    const anzahl = this.#lektionen.length

    if (this.#fertig) {
      return {
        nr: this.#nr,
        anzahl,
        neu: lektion.neu,
        text: '',
        pos: 0,
        soll: null,
        hinweis: this.#sprache === 'en' ? 'You can now practise all your starting keys in the club.' : FERTIG_HINWEIS,
        finger: null,
        offen: [...lektion.offen],
        fehler: false,
        fertig: true
      }
    }

    const zeile = this.#aktuelleZeile()
    const soll = zeile.text[this.#pos]
    const finger = this.#fingerKarte.get(soll)
    const hinweis = this.#hinweis(lektion, zeile, soll, finger)

    return {
      nr: this.#nr,
      anzahl,
      neu: lektion.neu,
      text: zeile.text,
      pos: this.#pos,
      soll,
      hinweis,
      finger,
      offen: [...lektion.offen],
      fehler: this.#fehler,
      fertig: false
    }
  }

  tippe(zeichen, fluessig = false, wortOffen = false) {
    if (this.#fertig) {
      return { richtig: false, zeile: false, stufe: false, fertig: true }
    }

    if (!istEinzelzeichen(zeichen)) {
      return { richtig: false, zeile: false, stufe: false, fertig: false }
    }

    const lektion = this.#lektionen[this.#nr]
    const aktuelle = this.#aktuelleZeile()
    const soll = aktuelle.text[this.#pos]

    if (zeichen !== soll) {
      this.#fehler = true
      const idx = lektion.offen.indexOf(soll)
      if (idx >= 0 && this.#patzer[idx] < PATZER_MAX) {
        this.#patzer[idx] += 1
      }
      return { richtig: false, zeile: false, stufe: false, fertig: false }
    }

    this.#fehler = false
    this.#pos += 1

    if (this.#pos < aktuelle.text.length) {
      return { richtig: true, zeile: false, stufe: false, fertig: false }
    }

    this.#pos = 0

    this.#wortfolge = null
    this.#uebernommen = null
    // Weitere geplante Zeilen dieser Lektion
    if (this.#extraZeichen < 0 && this.#zeile + 1 < lektion.zeilen.length) {
      this.#zeile += 1
      if (fluessig === true && !this.#patzer.some(Boolean)) {
        this.#wortfolge = wortfolge(lektion, this.#zeile)
      }
      return { richtig: true, zeile: true, stufe: false, fertig: false }
    }

    // Bei gehäuften Patzern eine kurze Wiederholung für den unsicheren Finger einschieben
    const schwach = wortOffen && lektion.neu === 'a' && this.#extraZeichen < 0
      ? lektion.offen.indexOf('a') : this.#findeSchwacheTaste()
    if (schwach >= 0 && this.#extras < MAX_EXTRAS) {
      this.#zeile = lektion.zeilen.length
      this.#extraZeichen = schwach
      this.#extras += 1
      // Die zweite Übungszeile kann noch einem anderen Griff helfen.
      this.#patzer[schwach] = 0
      return { richtig: true, zeile: true, stufe: false, fertig: false }
    }

    // Letzte Lektion abgeschlossen
    if (this.#nr + 1 >= this.#lektionen.length) {
      this.#fertig = true
      this.#zeile = lektion.zeilen.length
      this.#extraZeichen = -1
      this.#patzer = []
      return { richtig: true, zeile: true, stufe: true, fertig: true }
    }

    // Nächste Lektion
    this.#nr += 1
    this.#zeile = 0
    this.#extras = 0
    this.#extraZeichen = -1
    this.#patzer = new Array(this.#lektionen[this.#nr].offen.length).fill(0)
    return { richtig: true, zeile: true, stufe: true, fertig: false }
  }

  zustand() {
    if (this.#fertig) {
      return {
        v: STAND_VERSION,
        layout: this.#layoutId,
        fertig: true
      }
    }

    return {
      v: STAND_VERSION,
      layout: this.#layoutId,
      nr: this.#nr,
      z: this.#zeile,
      pos: this.#pos,
      e: this.#extras,
      ez: this.#extraZeichen,
      p: [...this.#patzer],
      ...(this.#wortfolge ? { wortfolge: true } : {}),
      fertig: false
    }
  }
}
