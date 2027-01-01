/** Plakat-Ansicht für +One (reine DOM-Darstellung zu plakat.css).
 * Keine Steuerung, keine externen Abhängigkeiten.
 * Nutzt das neue Menümodell und sprache.js für alle DE/EN-Texte, Fingerbilder,
 * Fußzeile, Tasten, Zugänglichkeit, Zahlen sowie die Seiten 'karriere' und 'comic'. */

import { LETTERN, TITEL } from './druck.js'
import { normalisiereSprache, uebersetzer, kurzWort } from './sprache.js'
import { crewgruss } from './einladung.js'
import { PHRASE, ROUTE } from '../kern/karriere.js'
import { setkopf, ausblick } from '../kern/zeitbild.js'

const SVG_NS = 'http://www.w3.org/2000/svg'

/** Exakte Holzschnitt-Lettern aus druck.js für scharfe Vektor-Ausgabe bis 4K. */
export { LETTERN }

const STANDARD_RAEUME = Object.freeze({
  kstreet: { name: 'K-Street', minuten: 30 },
  rombus: { name: 'Rombus', minuten: 30 },
  kisskat: { name: 'KissKat', minuten: 30 },
  housegarden: { name: 'House Garden', minuten: 30 },
  barn: { name: 'Hinter der Scheune', nameEn: 'Behind the Barn', minuten: 30 },
  berghall: { name: 'Berghall', minuten: 20 },
  waterbridge: { name: 'Waterbridge', minuten: 20 },
  'elise-yard': { name: 'Elise Yard', minuten: 20 },
  trezor: { name: 'Trezor', minuten: 30 },
  globe: { name: 'Globe', minuten: 20 },
  'elise-indoor': { name: 'Elise Indoor', minuten: 20 },
  sunrise: { name: 'Sunrise', minuten: 20 }
})

// Aktionen wie der Comic können selbst ein Raumfoto haben. Nur die
// Raumzeilen verwenden den Raumnamen auch als Menü-ID.
const istFloor = o => !!o?.raum && o.id === o.raum

// Nach der ersten gespielten Panorama-Phrase. Die Einladung bleibt
// beim selbst gewählten Foto, bis die Regie den Scheitel festhält.
const zugaben = {
  barn: ['Mina · Noch mal? Ich üb die Drehung seit Dienstag.', 'Mina · One more spin? I’ve been practising since Tuesday.'],
  'elise-yard': ['Karo · Darf ich wieder die erste aussuchen?', 'Karo · Can I pick the first one again?'],
  'elise-indoor': ['Mina · Noch eine? Schau mal hoch.', 'Mina · One more? Look up.'],
  waterbridge: ['Mina · Eine Zugabe für uns zwei und die Spree?', 'Mina · One last track for us and the river?'],
  kstreet: ['Karo · Wie wär’s mit einer Runde nach dem Abbau?', 'Karo · One more after we pack up?'],
  housegarden: ['Mina · Noch mal mit mir unters Glas?', 'Mina · Meet me under the glass again?'],
  rombus: ['Mina · Spielst du eine für die letzte Reihe?', 'Mina · Play one for us at the back?'],
  kisskat: ['Karo · Spielst du mir noch eine zum Mittanzen?', 'Karo · Play one more so I can dance?'],
  trezor: ['Mina · Noch mal links, dann rechts? Ich bleib hier.', 'Mina · Left, then right again? I’ll stay here.'],
  globe: ['Mina · Kommst du diesmal einfach so vorbei?', 'Mina · Come over just to hang out this time?'],
  berghall: ['Mina · Ich hab frei. Spielst du eine für mich?', 'Mina · I’m off duty. Play one for me?'],
  sunrise: ['Mina · Bleibst du mit mir bis zum Licht?', 'Mina · Stay with me till the light comes in?']
}

// Einladung am Startplakat. Der aktuelle Spielstand allein entscheidet,
// ob sich Karo meldet. Der Schlüssel ist das Ziel, erzählt wird vom letzten Set.
const empfehlungen = {
  'elise-indoor': ['Lou hat gerade angerufen.', 'Lou just called.'],
  'elise-yard': ['Die Elise will dich wieder. Diesmal draußen.', 'Elise wants you back. Outside this time.'],
  waterbridge: ['Hab dich im Waterbridge empfohlen.', 'I put in a good word at Waterbridge.'],
  globe: ['Kommen die Boxen mit?', 'Are we bringing the speakers?'],
  trezor: ['Die dritte Aufnahme hat sich gelohnt.', 'Take three paid off.'],
  rombus: ['Ich pfeif immer noch mit.', 'I’m still whistling along.'],
  housegarden: ['Lou hat den Saal für uns.', 'Lou’s saved us the hall.'],
  kstreet: ['Hast du kurz Zeit für mich?', 'Got a minute for me?'],
  kisskat: ['Bring die Platte mit. Beide Seiten.', 'Bring the record. Both sides.'],
  berghall: ['Sie haben nach dir gefragt.', 'They asked for you by name.'],
  sunrise: ['Die Probe sitzt. Wir sehen uns oben.', 'You nailed it. See you upstairs.']
}

function empfehlung(m, eintrag, sprache) {
  const f = m.f, k = m.karte, ziel = k?.naechster
  if (!f || f.fehler || f.extra || f.abend || !k?.begonnen) return ''
  if (k.plus && ziel?.raum === eintrag?.raum && ['weiter', 'karriere'].includes(f.id)) {
    const satz = crewgruss(k, sprache)
    if (satz) return satz
  }
  if (k.zweiterBarn) {
    if (m.weiter?.fortsetzen || eintrag?.raum !== 'barn' || !['weiter', 'karriere'].includes(f.id)) return ''
    return sprache === 'en' ? 'Karo · Who’s on the gate with me tonight?' : 'Karo · Wer macht heute mit mir den Einlass?'
  }
  if (f.id !== 'karriere' || !ziel?.offen || ziel.besucht || eintrag?.raum !== ziel.raum ||
      !ziel.lernziel?.erreicht || !k.orte?.[ziel.nr - 1]?.gespielt) return ''
  const en = sprache === 'en'
  // Der Lichtmoment im KissKat ist im Karrierebesuch gespeichert.
  if (ziel.raum === 'berghall') {
    if ([1, 2].includes(m.stand?.karriere?.besuche?.kisskat?.szene))
      return en ? 'Karo · Vera got as far as the door. Then she came back.' : 'Karo · Vera war schon an der Tür. Dann kam sie zurück.'
    if (k.buch?.wahl?.[7] === 0)
      return en ? 'Karo · You had the whole bar tapping along!' : 'Karo · Die ganze Bar hat mitgeklopft!'
    if (k.buch?.wahl?.[7] === 1)
      return en ? 'Karo · I whistled along with myself at KissKat!' : 'Karo · Ich hab im KissKat mit mir selbst gepfiffen!'
  }
  const satz = empfehlungen[ziel.raum]?.[Number(en)]
  return satz ? 'Karo · ' + satz : ''
}

function zugabe(m, raum, sprache) {
  const k = m.karte, f = m.f
  if (f?.id === raum && !f.fehler && !f.extra && !f.abend) {
    const erneut = m.versuch1483?.(raum, sprache)
    if (erneut) return erneut.ziel
  }
  if (m.seite !== 'karriere' || f?.id !== raum || f.fehler || f.extra || f.abend ||
      !k?.orte?.at(-1)?.gespielt || k.orte.at(-1).raum !== 'sunrise') return ''
  const ort = k.orte.find(v => v.raum === raum)
  const stand = m.stand?.karriere?.besuche?.[raum]
  if (!ort?.offen || !ort.gespielt || !stand || stand.szene) return ''
  const w = k.buch?.wahl, en = sprache === 'en'
  if (raum === 'globe' && w?.[3] === 0)
    return en ? 'Mina · Come find your thumbprint on the speaker.' : 'Mina · Komm, wir suchen deinen Abdruck im Lack.'
  if (raum === 'kisskat' && w?.[7] === 1)
    return en ? 'Karo · One more for that wonky whistle?' : 'Karo · Noch eine für meinen schiefen Pfiff?'
  if (raum === 'kisskat' && w?.[7] === 0)
    return en ? 'Mina · One more? I’ll tap along at the bar.' : 'Mina · Noch eine? Ich klopf an der Bar mit.'
  if (raum === 'sunrise' && w?.[10] === 0)
    return en ? 'Mina · I know it’s your turn. Can I play one more?' : 'Mina · Ich weiß, du bist dran. Darf ich noch eine?'
  if (raum === 'sunrise' && w?.[10] === 1)
    return en ? 'Mina · One more for me? I’ll be by the window.' : 'Mina · Noch eine für mich? Ich bin am Fenster.'
  return zugaben[raum]?.[Number(en)] ?? ''
}

const KARRIERE_BESCHREIBUNG = Object.freeze({
  barn: { de: 'Pfützen, Papierlampen, erstes Set.', en: 'Puddles, paper lamps, first set.' },
  kstreet: { de: 'Langer Gang, schwerer Bass.', en: 'Long hallway, heavy bass.' },
  rombus: { de: 'Warm am Feuer, klare Schläge.', en: 'Warm by the fire, crisp beats.' },
  kisskat: { de: 'Dichter Raum, schnelles Tempo.', en: 'Dense floor, fast tempo.' },
  housegarden: { de: 'Unter Glas, langer Atem.', en: 'Under glass, steady flow.' },
  berghall: { de: 'Hohe Halle, harter Druck.', en: 'Tall hall, heavy pressure.' },
  waterbridge: { de: 'Lichtdecke direkt über der Spree.', en: 'Light ceiling right over the Spree.' },
  'elise-yard': { de: 'Offener Hof am Wasser.', en: 'Open courtyard by the water.' },
  trezor: { de: 'Unten im Gewölbe, Stahl und Nebel.', en: 'Down in the vault, steel and fog.' },
  globe: { de: 'Oben über dem Gewölbe, warmer Groove.', en: 'Upstairs above the vault, warm groove.' },
  'elise-indoor': { de: 'Drinnen neben dem Hof, direkter Ton.', en: 'Indoors next to the yard, direct sound.' },
  sunrise: { de: 'Oben am Sonntagmorgen, offene Blenden.', en: 'Upstairs on Sunday morning, open blinds.' }
})

const STANDARD_COMIC_KAPITEL = Object.freeze([
  {
    id: 'kapitel-1',
    raum: 'barn',
    titel: { de: '1. Nasse Lampe', en: '1. Wet Lamp' },
    kontext: { de: 'Erster Morgen auf der Wiese unter Papierlampen.', en: 'First morning in the field under paper lamps.' }
  },
  {
    id: 'kapitel-2',
    raum: 'kstreet',
    titel: { de: '2. Langer Gang', en: '2. Long Hall' },
    kontext: { de: 'Von der Wiese in die K-Street. Der Bass kommt zuerst.', en: 'From the field to K-Street. The bass arrives first.' }
  },
  {
    id: 'kapitel-3',
    raum: 'rombus',
    titel: { de: '3. Am Feuer', en: '3. By the Fire' },
    kontext: { de: 'Wärme draußen, klare Schläge am Pult.', en: 'Warmth outside, crisp beats at the decks.' }
  },
  {
    id: 'kapitel-4',
    raum: 'elise-yard',
    titel: { de: '4. Spree am Mittag', en: '4. Spree at Noon' },
    kontext: { de: 'Nachmittag am Wasser, offener Himmel.', en: 'Afternoon by the water, open sky.' }
  },
  {
    id: 'kapitel-5',
    raum: 'trezor',
    titel: { de: '5. Unten im Gewölbe', en: '5. Down in the Vault' },
    kontext: { de: 'Stahl, Nebel und späte Platten.', en: 'Steel, fog and late records.' }
  },
  {
    id: 'kapitel-6',
    raum: 'sunrise',
    titel: { de: '6. Helles Fenster', en: '6. Bright Window' },
    kontext: { de: 'Sonntagmorgen oben. Die Blenden gehen auf.', en: 'Sunday morning upstairs. The blinds open.' }
  }
])

const SEITEN_AUS_SPRACHE = Object.freeze([
  'start', 'nacht', 'ort', 'endlos', 'takt', 'buch', 'eintrag',
  'hilfe', 'runde', 'finger', 'bedienung', 'einstellungen', 'licht',
  'spieler', 'neu', 'umbenennen', 'frage', 'zahlen'
])

export const traum = sprache => sprache === 'en'
  ? 'Your dream? To play Berlin’s coolest clubs.'
  : 'Dein Traum? In den coolsten Clubs Berlins auflegen.'

const PLAKAT_TEXTE = Object.freeze({
  de: Object.freeze({
    menueLabel: 'Menü',
    buehneLabel: 'Ort',
    tastaturLabel: 'Tastatur',
    grundreiheLabel: 'Grundreihe',
    titelWeg: 'Dein Weg',
    titelKarriere: 'Karriere',
    titelComic: 'Comic',
    kickerNeu: 'BERLIN · HINTER DER SCHEUNE · ERSTER FLOOR',
    satzNeu: 'Vom nassen Gras unter Papierlampen bis in alle zwölf Räume.',
    satzZurueck: 'Dein Pult wartet, eine Taste führt den Abend weiter.',
    kontextWeg: 'Von der nassen Wiese hinter der Scheune durch alle zwölf Berliner Räume.',
    kontextComicStart: 'Kurze Kapitel aus deiner Nacht durch Berlin.',
    kontextWeiterBarn: 'Nasses Gras unter Papierlampen. Dein erstes Set.',
    kontextWeiterNeu: 'Direkt ans Pult. Eine Nacht quer durch Berlin.',
    kontextFreiesSpiel: 'Freies Spiel von K-Street bis Hinter der Scheune.',
    gespielt: 'Gespielt',
    floorSchritt: (nr, gesamt) => 'Floor ' + nr + ' von ' + gesamt,
    kapitelSchritt: (nr, gesamt) => 'Kapitel ' + nr + ' von ' + gesamt,
    kapitelAnzahl: n => n === 1 ? '1 Kapitel' : n + ' Kapitel',
    kapitelOffen: (offen, gesamt) => offen + ' von ' + gesamt + ' Kapiteln frei',
    seiteLabel: (nr, gesamt) => 'Seite ' + nr + ' von ' + gesamt,
    zeichenLabel: (anzahl, max) => anzahl + ' von ' + max + ' Zeichen',
    labelWert: 'WERT',
    labelTaste: 'TASTE',
    labelPult: 'PULT',
    labelKlang: 'KLANG',
    labelLicht: 'LICHT',
    labelFloor: 'FLOOR',
    labelKapitel: 'KAPITEL',
    anzeigeJa: 'JA'
  }),
  en: Object.freeze({
    menueLabel: 'Menu',
    buehneLabel: 'Floor',
    tastaturLabel: 'Keyboard',
    grundreiheLabel: 'Home row',
    titelWeg: 'Your Path',
    titelKarriere: 'Career',
    titelComic: 'Comic',
    kickerNeu: 'BERLIN · BEHIND THE BARN · FIRST FLOOR',
    satzNeu: 'From wet ground under paper lamps to all twelve floors.',
    satzZurueck: 'The decks are ready when you are.',
    kontextWeg: 'From the wet grass behind the barn through all twelve Berlin floors.',
    kontextComicStart: 'Short chapters from your night across Berlin.',
    kontextWeiterBarn: 'Wet grass under paper lamps. Your first set.',
    kontextWeiterNeu: 'Straight to the decks. One night across Berlin.',
    kontextFreiesSpiel: 'Free play from K-Street to Behind the Barn.',
    gespielt: 'Played',
    floorSchritt: (nr, gesamt) => 'Floor ' + nr + ' of ' + gesamt,
    kapitelSchritt: (nr, gesamt) => 'Chapter ' + nr + ' of ' + gesamt,
    kapitelAnzahl: n => n === 1 ? '1 chapter' : n + ' chapters',
    kapitelOffen: (offen, gesamt) => offen + ' of ' + gesamt + ' chapters open',
    seiteLabel: (nr, gesamt) => 'Page ' + nr + ' of ' + gesamt,
    zeichenLabel: (anzahl, max) => anzahl + ' of ' + max + ' characters',
    labelWert: 'VALUE',
    labelTaste: 'KEY',
    labelPult: 'DECKS',
    labelKlang: 'SOUND',
    labelLicht: 'LIGHT',
    labelFloor: 'FLOOR',
    labelKapitel: 'CHAPTER',
    anzeigeJa: 'YES'
  })
})

const ZAHLEN_IDS = new Set(['laut', 'koerper', 'raum'])
const WEG_IDS = new Set(['weg', 'karriere', 'kampagne'])
const MODUS_IDS = new Set(['nacht', 'ort', 'takt', 'endlos', 'marathon'])
const NEBEN_IDS = new Set(['buch', 'hilfe', 'einstellungen'])
const RAUM_SEITEN = new Set(['ort', 'endlos', 'takt', 'zahlen', 'eintrag', 'karriere'])
const UEBUNG = 'fj ja'

export function trifftAnfang(text, wort) {
  const such = kurzWort(wort)
  if (!such || !kurzWort(text).startsWith(such)) return 0
  let i = 1
  while (i < text.length && kurzWort(text.slice(0, i)).length < such.length) i++
  return i
}

const grundreihe = layout => 'asdfjkl' + (layout === 'us' ? ';' : 'ö')

function enthaeltKnoten(eltern, kind) {
  for (let n = kind; n; n = n.parentNode) if (n === eltern) return true
  return false
}

function seitentitelMap(u, extra = {}) {
  const p = PLAKAT_TEXTE[u.sprache]
  const map = {
    weg: p.titelWeg,
    karriere: p.titelKarriere,
    comic: p.titelComic
  }
  for (const s of SEITEN_AUS_SPRACHE) map[s] = u.t('titel.' + s)
  return { ...map, ...extra }
}

function fussTexteMap(u, extra = {}) {
  return {
    tippen: u.t('fuss.startLinks'),
    esc: u.t('fuss.escZurueck'),
    eingabe: u.t('fuss.eingabe'),
    anlegen: u.t('fuss.anlegen'),
    namenSetzen: u.t('fuss.namenSetzen'),
    waehlen: u.t('fuss.waehlen'),
    neu: u.t('fuss.neu'),
    benennen: u.t('fuss.benennen'),
    ueben: u.t('fuss.ueben'),
    tasteDruecken: u.t('fuss.tasteDruecken'),
    raeumeZahlen: u.t('start.zahlenHinweis'),
    weitereRaeume: u.t('orte.weitereRaeume'),
    loeschen: u.t('spieler.loeschen'),
    leer: u.t('spieler.leer'),
    zurueckSeite: u.t('spieler.listeZurueck'),
    mehrSeite: u.t('spieler.listeMehr'),
    ...extra
  }
}

function ortEintrag(m, k) {
  return m.stand?.orte?.find(o => o.raum === k) ?? null
}

function ortName(m, k, texte, sprache) {
  if (!k) return ''
  if (texte?.raeume?.[k]) return texte.raeume[k]
  const ort = ortEintrag(m, k), standard = STANDARD_RAEUME[k]
  const name = ort?.name || standard?.name || k
  return sprache === 'en' ? ort?.nameEn || standard?.nameEn || name : name
}

function ortMinuten(m, k) {
  const ausStand = ortEintrag(m, k)?.minuten
  return ausStand ?? STANDARD_RAEUME[k]?.minuten ?? 20
}

function istRaumGesperrt(m, raum, eintrag = null) {
  if (eintrag?.gesperrt === true) return true
  if (!raum) return false
  if (m.seite === 'karriere') {
    if (eintrag?.id && !istFloor(eintrag)) return false
    const ort = m.karte?.orte.find(v => v.raum === raum)
    if (ort) return !ort.offen
  }
  if (typeof m.istGesperrt === 'function') return m.istGesperrt(raum) === true
  return ortEintrag(m, raum)?.gesperrt === true
}

function sperrInfoFuerRaum(m, raum, u, texte) {
  if (m.seite === 'karriere' && typeof m.aufgabe === 'function' && m.sprache === u.sprache) {
    const ort = m.karte?.orte.find(v => v.raum === raum)
    if (ort) return m.aufgabe(ort)
  }
  const freischalt = ortEintrag(m, raum)?.freischalt
  if (freischalt && typeof freischalt === 'object') {
    return u.sperrHinweis(freischalt, k => ortName(m, k, texte, u.sprache))
  }
  if (typeof m.sperrInfo === 'function' && (!m.sprache || normalisiereSprache(m.sprache) === u.sprache)) {
    return m.sperrInfo(raum)
  }
  return u.sperrHinweis(null, k => ortName(m, k, texte, u.sprache))
}

const STARTTASTEN = new Map([['hilfe', '?'], ['einstellungen', 'I']])

function formatiereInfo(seite, o, u, m) {
  if (seite === 'start' && STARTTASTEN.has(o?.id))
    return u.t('start.kuerzel', { taste: STARTTASTEN.get(o.id) })
  const roh = String(o?.info ?? '')
  if (seite === 'einstellungen' && ZAHLEN_IDS.has(o?.id)) {
    const treffer = /^\s*(\d+)\s*%$/.exec(roh)
    if (treffer) return u.prozent(Number(treffer[1]) / 100)
  }
  if (seite === 'buch' && !roh) {
    const eintrag = m?.stand?.buch?.[+o?.id]
    if (Number.isFinite(eintrag?.von)) return u.datum(eintrag.von, true)
  }
  return roh
}

function baueKarriereListe(m, u, texte) {
  const p = PLAKAT_TEXTE[u.sprache]
  const quelle = Array.isArray(m.stand?.orte) && m.stand.orte.length
    ? m.stand.orte
    : ROUTE.map(({ raum }) => ({
        raum,
        name: STANDARD_RAEUME[raum].name,
        minuten: STANDARD_RAEUME[raum].minuten
      }))
  const gespielt = new Set((m.stand?.buch || []).map(b => b?.raum).filter(Boolean))
  return quelle.map(o => {
    const raum = o.raum
    const zu = istRaumGesperrt(m, raum, o)
    const weiterUhr = !zu && m.stand?.ort?.raum === raum ? m.stand.ort.uhr : ''
    const info = zu
      ? u.t('gesperrt.kurz')
      : weiterUhr
        ? u.t('orte.weiterInfo', { uhr: weiterUhr })
        : o.neuFrei
          ? u.t('gesperrt.neuFrei')
          : raum === 'barn'
            ? u.t('gesperrt.startfloor')
            : gespielt.has(raum)
              ? p.gespielt
              : u.t('gesperrt.frei')
    return {
      id: raum,
      text: ortName(m, raum, texte, u.sprache),
      info,
      raum,
      ...(zu ? { gesperrt: true } : {})
    }
  })
}

function baueComicListe(m, u, texte) {
  const eigene = Array.isArray(m.stand?.comic) && m.stand.comic.length
    ? m.stand.comic
    : Array.isArray(m.stand?.kapitel) && m.stand.kapitel.length
      ? m.stand.kapitel
      : null
  if (eigene) {
    return eigene.map((k, i) => {
      const raum = k.raum || 'barn'
      const zu = istRaumGesperrt(m, raum, k)
      const titel = typeof k.titel === 'object' ? (k.titel[u.sprache] ?? k.titel.de) : (k.titel || k.name || k.text)
      const kontext = typeof k.kontext === 'object' ? (k.kontext[u.sprache] ?? k.kontext.de) : (k.kontext || k.zeile || '')
      return {
        id: String(k.id ?? 'kapitel-' + (i + 1)),
        text: titel || PLAKAT_TEXTE[u.sprache].kapitelSchritt(i + 1, eigene.length),
        info: zu ? u.t('gesperrt.kurz') : (k.info ?? ortName(m, raum, texte, u.sprache)),
        raum,
        ...(kontext ? { kontext } : {}),
        ...(zu ? { gesperrt: true } : {})
      }
    })
  }
  return STANDARD_COMIC_KAPITEL.map(k => {
    const zu = istRaumGesperrt(m, k.raum)
    return {
      id: k.id,
      text: k.titel[u.sprache],
      info: zu ? u.t('gesperrt.kurz') : ortName(m, k.raum, texte, u.sprache),
      raum: k.raum,
      kontext: k.kontext[u.sprache],
      ...(zu ? { gesperrt: true } : {})
    }
  })
}

function kopfTitel(m, name, u, texte, titelMap, aktivEintrag, aktivRaum) {
  const s = m.seite
  const f = m.f || {}
  if (['ort', 'takt', 'endlos', 'zahlen'].includes(s)) return ortName(m, aktivRaum, texte, u.sprache)
  if (s === 'karriere') return (istFloor(aktivEintrag) ? ortName(m, aktivRaum, texte, u.sprache) : aktivEintrag?.text) || titelMap.karriere
  if (s === 'comic') return titelMap.comic
  if (s === 'nacht') return aktivEintrag?.text || m.marke?.text || name
  if ((s === 'buch' && (aktivEintrag || m.marke)) || s === 'eintrag') return ortName(m, aktivRaum, texte, u.sprache) || u.t('druck.buch')
  if (s === 'einstellungen') {
    const k = {
      licht: u.t('druck.licht'),
      bildbreite: u.sprache === 'en' ? 'Graphics' : 'Grafik',
      layout: u.t('druck.layout'),
      sprache: u.t('druck.sprache'),
      ohneKombo: u.t('druck.ohneKombo'),
      ohneLichter: u.t('druck.ohneLichter')
    }
    return texte?.einstellungKopf?.[f.id] ?? k[f.id] ?? u.t('druck.klang')
  }
  if (s === 'licht') return u.t('druck.licht')
  if (['hilfe', 'bedienung', 'finger'].includes(s)) return texte?.titel?.hilfe ?? u.t('druck.hilfe')
  if (s === 'runde') return texte?.deinPult ?? u.t('druck.runde')
  if (['neu', 'spieler', 'umbenennen', 'frage'].includes(s)) return texte?.wer ?? u.t('druck.wer')
  if (s === 'weg') return texte?.deinWeg ?? titelMap.weg
  return name
}

function standardKontext(m, u, texte, aktivEintrag, sichtbar, aktivRaum) {
  const s = m.seite
  const f = m.f || {}
  const id = f.id
  const w = m.weiter
  const p = PLAKAT_TEXTE[u.sprache]
  const ort = k => ortName(m, k, texte, u.sprache)
  const stand = a => [u.wochentag(a?.tag), ort(a?.raum), a?.uhr].filter(Boolean).join(' · ')

  if (f.fehler && ['start', 'ort', 'endlos', 'takt', 'zahlen', 'eintrag', 'karriere', 'comic'].includes(s)) {
    return f.fehler
  }
  if (s === 'karriere' && !istFloor(aktivEintrag)) {
    return aktivEintrag?.kontext || aktivEintrag?.text || ''
  }
  if (RAUM_SEITEN.has(s) && istRaumGesperrt(m, aktivRaum, aktivEintrag)) {
    return sperrInfoFuerRaum(m, aktivRaum, u, texte)
  }
  if (s === 'comic' && aktivEintrag?.gesperrt) {
    return sperrInfoFuerRaum(m, aktivRaum, u, texte)
  }

  if (s === 'start') {
    if (f.extra) return u.t(f.extra === 'endlos' ? 'kontext.start.extraEndlos' : 'kontext.start.extraMarathon')
    if (f.abend) {
      const a = m.stand?.abende?.find(v => v.wort === f.abend)
      return u.t('kontext.start.abend', { name: a?.name ?? f.abend })
    }
    if (WEG_IDS.has(id)) return p.kontextWeg
    if (id === 'comic') return p.kontextComicStart
    if (id === 'weiter' && m.crewabend) return m.aufgabe(m.karte.naechster)
    const orte = m.stand?.orte || []
    const gesperrt = orte.filter(o => o.gesperrt).length
    return ({
      tutorial: u.t(m.stand?.uebt ? 'kontext.start.tutorialUebt' : 'kontext.start.tutorialNeu'),
      soundcheck: u.t('kontext.start.soundcheck'),
      weiter: w?.art === 'marathon'
        ? stand(w)
        : !w?.fortsetzen && m.stand?.amPult
          ? u.t('kontext.start.weiterAmPult')
          : !w?.fortsetzen && (w?.raum === 'barn' || aktivRaum === 'barn')
            ? p.kontextWeiterBarn
            : w?.fortsetzen
              ? stand(w)
              : w?.art === 'nacht' && w.adresse === '/'
                ? p.kontextFreiesSpiel
                : p.kontextWeiterNeu,
      nacht: u.t(m.gefuehrt ? 'kontext.start.touren' : 'kontext.start.nacht'),
      ort: m.gefuehrt ? u.t('kontext.start.besucht') : gesperrt
        ? u.t('kontext.start.ortFortschritt', { offen: orte.length - gesperrt, gesamt: orte.length })
        : u.t('kontext.start.ort'),
      endlos: u.t('kontext.start.endlos'),
      marathon: m.stand?.marathon ? stand(m.stand.marathon) : u.t('kontext.start.marathon'),
      takt: u.t('kontext.start.takt'),
      buch: u.t('kontext.start.buch'),
      hilfe: u.t('kontext.start.hilfe'),
      einstellungen: u.t('kontext.start.einstellungen'),
      spieler: u.t('kontext.start.spieler')
    })[id] ?? ''
  }

  if (s === 'karriere') {
    if (aktivEintrag?.kontext) return aktivEintrag.kontext
    const ort = m.karte?.orte.find(v => v.raum === aktivRaum)
    if (ort && typeof m.aufgabe === 'function' && m.sprache === u.sprache) return m.aufgabe(ort)
    const pos = Math.max(0, sichtbar.findIndex(o => o.id === aktivEintrag?.id))
    const gesamt = sichtbar.length
    const schritt = p.floorSchritt(pos + 1, gesamt)
    const minuten = u.t('orte.minuten', { minuten: ortMinuten(m, aktivRaum) })
    const ortObj = ortEintrag(m, aktivRaum)
    if (m.stand?.ort?.raum === aktivRaum && m.stand?.ort?.uhr) {
      return u.t('orte.weiterInfo', { uhr: m.stand.ort.uhr }) + ' · ' + minuten + ' · ' + schritt
    }
    if (ortObj?.neuFrei) {
      return u.t('gesperrt.neuFrei') + ' · ' + minuten + ' · ' + schritt
    }
    if (aktivRaum === 'barn') {
      return u.t('gesperrt.startfloor') + ' · ' + minuten + ' · ' + KARRIERE_BESCHREIBUNG.barn[u.sprache]
    }
    if (m.stand?.buch?.some(b => b?.raum === aktivRaum)) {
      return p.gespielt + ' · ' + minuten + ' · ' + schritt
    }
    const beschreibung = KARRIERE_BESCHREIBUNG[aktivRaum]?.[u.sprache]
    return beschreibung
      ? schritt + ' · ' + minuten + ' · ' + beschreibung
      : u.t('gesperrt.frei') + ' · ' + minuten + ' · ' + schritt
  }

  if (s === 'comic') {
    if (aktivEintrag?.kontext) return aktivEintrag.kontext
    if (aktivEintrag?.zeile) return aktivEintrag.zeile
    const norm = STANDARD_COMIC_KAPITEL.find(k => k.id === aktivEintrag?.id)
    if (norm) return norm.kontext[u.sprache]
    const pos = Math.max(0, sichtbar.findIndex(o => o.id === aktivEintrag?.id))
    const gesamt = sichtbar.length
    if (!gesamt) return p.kontextComicStart
    const ortText = aktivRaum ? ' · ' + ort(aktivRaum) : ''
    return p.kapitelSchritt(pos + 1, gesamt) + ortText
  }

  if (s === 'weg') return p.kontextWeg

  if (s === 'einstellungen') return ({
    licht: u.t('einstellungen.kontext.licht'),
    bildbreite: u.sprache === 'en' ? 'Applies next time you start at the decks. Text on the board stays the same.' : 'Beim nächsten Start am Pult. Die Schrift auf der Tafel bleibt gleich.',
    laut: u.t('einstellungen.kontext.laut'),
    koerper: u.t('einstellungen.kontext.koerper'),
    raum: u.t('einstellungen.kontext.raum'),
    anlage: u.t('einstellungen.kontext.anlage'),
    ohneLichter: u.t('einstellungen.kontext.ohneLichter'),
    ohneKombo: u.t('einstellungen.kontext.ohneKombo'),
    layout: u.t(m.v?.layout === 'us' ? 'einstellungen.kontext.layoutUs' : 'einstellungen.kontext.layoutDe'),
    sprache: u.t(m.v?.sprache === 'en' ? 'einstellungen.kontext.spracheEn' : 'einstellungen.kontext.spracheDe')
  })[id] ?? ''

  if (s === 'endlos') return u.t('orte.endlosKontext')
  if (s === 'takt') return u.t('orte.taktKontext')
  if (s === 'ort') return u.t('orte.minuten', { minuten: ortMinuten(m, aktivRaum) })
  if (s === 'zahlen') return u.t(f.blatt ? 'orte.zahlenBlatt1' : 'orte.zahlenBlatt0')
  if (s === 'nacht') {
    const ab = m.stand?.abende?.find(a => a.wort === id)
    return ab ? u.abendZeile(ab) : u.t('modi.standardZeile')
  }
  if (s === 'buch' && (aktivEintrag || m.marke)) return m.stand?.buch?.[+id]?.platte ?? ''
  if (s === 'spieler') {
    if (id === 'neu') return u.t('spieler.kontextNeu')
    if (id === 'umbenennen') {
      const o = m.gaeste?.find(g => g.namenlos)
      return o ? u.t('spieler.kontextUmbenennen', { name: o.name }) : ''
    }
    const g = m.gaeste?.[+id]
    return g ? (g === m.gast ? u.t('spieler.kontextAktiv') : u.t('spieler.kontextWechsel', { name: g.name })) : ''
  }
  if (s === 'neu') return u.t('spieler.neuKontext')
  if (s === 'umbenennen') {
    return f.altName
      ? u.t('spieler.umbenennenKontextMit', { altName: f.altName })
      : u.t('spieler.umbenennenKontextOhne')
  }
  return ''
}

function pultAnzeige(m, u, texte, aktivEintrag, sichtbar, aktivRaum) {
  const s = m.seite
  const f = m.f || {}
  const p = PLAKAT_TEXTE[u.sprache]
  const a = texte?.anzeige ?? {}
  const griff = f.griff ?? UEBUNG[f.schritt]

  if (s === 'karriere' && !istFloor(aktivEintrag)) return { label: '', wert: '' }
  if (RAUM_SEITEN.has(s) && istRaumGesperrt(m, aktivRaum, aktivEintrag)) {
    return { label: texte?.floorLabel ?? p.labelFloor, wert: a.gesperrt ?? u.t('gesperrt.anzeige') }
  }
  if (s === 'comic' && aktivEintrag?.gesperrt) {
    return { label: texte?.kapitelLabel ?? p.labelKapitel, wert: a.gesperrt ?? u.t('gesperrt.anzeige') }
  }
  if (s === 'einstellungen') {
    return {
      label: texte?.einstellungLabel ?? p.labelWert,
      wert: formatiereInfo(s, aktivEintrag ?? m.marke, u, m)
    }
  }
  if (s === 'runde' || f.griff) {
    return {
      label: texte?.tasteLabel ?? p.labelTaste,
      wert: griff === ' '
        ? (a.leer ?? u.t('anzeige.leer'))
        : griff
          ? griff.toUpperCase()
          : (a.ja ?? p.anzeigeJa)
    }
  }
  if (s === 'start' && f.id === 'tutorial') return m.erstesSet ? { label: '', wert: 'Enter' } : { label: texte?.pultLabel ?? p.labelPult, wert: 'F  J' }
  if (s === 'start' && f.id === 'soundcheck') return { label: texte?.klangLabel ?? p.labelKlang, wert: 'F  J' }
  if (s === 'start' && f.id === 'weiter') {
    // Beim Set steht oben die verbleibende Zeit. Die fiktive Tageszeit
    // am Bildrand wäre leicht als zweite Zeitangabe zu verstehen.
    if (m.weiter?.art === 'auftritt') return { label: '', wert: '' }
    const uhr = m.weiter?.uhr || (aktivRaum === 'barn' ? '06:00' : '19:00')
    return { label: texte?.pultLabel ?? p.labelPult, wert: uhr }
  }
  if (s === 'karriere') {
    if (m.karte) return { label: 'Set', wert: ausblick(aktivRaum, m.stand?.auftritt, u.sprache) }
    const fortsetzung = m.stand?.ort
    const weiterUhr = fortsetzung?.raum === aktivRaum ? fortsetzung.uhr : ''
    const pos = Math.max(0, sichtbar.findIndex(o => o.id === aktivEintrag?.id))
    return {
      label: texte?.floorLabel ?? p.labelFloor,
      wert: weiterUhr || (pos + 1) + '/' + sichtbar.length
    }
  }
  if (s === 'comic' && sichtbar.length) {
    const pos = Math.max(0, sichtbar.findIndex(o => o.id === aktivEintrag?.id))
    // Die zweite Wiese und beide Crewseiten haben eigene Lesezeichen.
    // Ihre Kapitelnummern auf dem Pult bleiben 01 und 04.
    const nr = aktivEintrag?.comic ?? Number(aktivEintrag?.id)
    return {
      label: texte?.kapitelLabel ?? p.labelKapitel,
      wert: m.kapitelzahl && Number.isInteger(nr) ? String(nr + 1).padStart(2, '0') : (pos + 1) + '/' + sichtbar.length
    }
  }
  return {
    label: texte?.lichtLabel ?? p.labelLicht,
    wert: m.v?.sanft ? (a.sanft ?? u.t('anzeige.sanft')) : (a.voll ?? u.t('anzeige.voll'))
  }
}

/** Erzeugt den scharfen Vektor-Druckstock für Wörter aus dem Lettern-Satz von druck.js. */
export function druckstockSvg(wort, doc = document) {
  const zeichen = [...String(wort ?? '')]
  if (!zeichen.length || !zeichen.every(k => LETTERN[k])) return null
  const abstand = 17
  const breite = zeichen.reduce((w, k) => w + LETTERN[k][0] + abstand, -abstand)
  const tief = wort.includes('p')
  const hoehe = tief ? 348 : 284
  const svg = doc.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('class', 'plakat-druckstock')
  svg.setAttribute('viewBox', '0 10 ' + breite + ' ' + hoehe)
  svg.setAttribute('preserveAspectRatio', 'xMinYMid meet')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  let x = 0
  for (const k of zeichen) {
    const [w, pfad] = LETTERN[k]
    if (pfad) {
      const p = doc.createElementNS(SVG_NS, 'path')
      p.setAttribute('d', pfad)
      p.setAttribute('fill-rule', 'evenodd')
      if (x) p.setAttribute('transform', 'translate(' + x + ' 0)')
      svg.append(p)
    }
    x += w + abstand
  }
  return svg
}

// Separat gezeichnete Metalllettern für das reale Schild über dem Floor.
// Die Höhe beträgt 80 Einheiten. Die Laufweite schrumpft bei langen Namen.
const SCHILD = {
  A: [68, 'M0 80L34 0L68 80M13 51H55'],
  B: [58, 'M0 40H32C62 40 62 0 32 0H0V80H35C65 80 65 40 35 40'],
  E: [52, 'M52 0H0V80H52M0 40H40'],
  F: [52, 'M52 0H0V80M0 40H40'],
  G: [76, 'M69 12A40 40 0 1 0 74 61V42H44'],
  H: [60, 'M0 0V80M60 0V80M0 40H60'],
  I: [0, 'M0 0V80'],
  K: [62, 'M0 0V80M59 0L0 55M25 32L62 80'],
  L: [48, 'M0 0V80H48'],
  M: [80, 'M0 80V0L40 58L80 0V80'],
  N: [64, 'M0 80V0L64 80V0'],
  O: [80, 'M40 0A40 40 0 1 0 40 80A40 40 0 1 0 40 0Z'],
  P: [56, 'M0 80V0H30C65 0 65 46 30 46H0'],
  R: [59, 'M0 80V0H31C65 0 65 44 31 44H0M30 44L59 80'],
  S: [56, 'M53 9C33 -10 3 0 3 19C3 44 55 34 55 59C55 81 22 90 0 70'],
  T: [66, 'M0 0H66M33 0V80'],
  U: [62, 'M0 0V49A31 31 0 0 0 62 49V0'],
  W: [98, 'M0 0L24 80L49 12L74 80L98 0'],
  '-': [36, 'M0 40H36'],
  ' ': [22, '']
}

function saalnameStandard(doc, stadt, name) {
  const zeichen = [...name.toUpperCase()].map(k => SCHILD[k])
  const ort = el(doc, 'span', 'plakat-saal', name)
  const schild = el(doc, 'span', 'plakat-schild')
  schild.append(el(doc, 'span', 'plakat-stadt', stadt), el(doc, 'span', 'sr-nur', ' · '), ort)
  if (!zeichen.length || zeichen.some(k => !k)) return schild
  const abstand = zeichen.length > 9 ? 25 : 34
  const svg = doc.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('class', 'plakat-metall')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  let x = 6
  for (const [breite, linie] of zeichen) {
    if (linie) {
      const p = doc.createElementNS(SVG_NS, 'path')
      p.setAttribute('d', linie)
      p.setAttribute('transform', 'translate(' + x + ' 6)')
      svg.append(p)
    }
    x += breite + abstand
  }
  svg.setAttribute('viewBox', '0 0 ' + (x - abstand + 6) + ' 92')
  ort.className = 'sr-nur'
  schild.append(svg)
  return schild
}

function el(doc, tag, cls, text) {
  const node = doc.createElement(tag)
  if (cls) node.className = cls
  if (text !== undefined) node.textContent = text
  return node
}

function knopf(doc, cls, text, was) {
  const b = el(doc, 'button', cls, text)
  b.type = 'button'
  if (was) b.was = was
  return b
}

function setzeWortMitTreffer(ziel, text, anzahl, doc) {
  ziel.replaceChildren()
  if (!anzahl || anzahl <= 0) {
    ziel.textContent = text
    return
  }
  const mark = el(doc, 'mark', 'plakat-treffer', text.slice(0, anzahl))
  ziel.append(mark)
  if (anzahl < text.length) ziel.append(doc.createTextNode(text.slice(anzahl)))
}

/** Baut das feste Plakat-Gerüst in eltern (kompatibel zu vorraum.js und wechsel.js). */
export function erstellePlakatBuehne(eltern, doc = document) {
  const haupt = el(doc, 'main')
  haupt.id = 'einlass'

  const hinten = el(doc, 'div', 'plakat-hinten')
  hinten.setAttribute('aria-hidden', 'true')
  const licht = el(doc, 'div', 'plakat-licht')
  const vorn = el(doc, 'div', 'plakat-vorn')
  const strom = el(doc, 'div', 'plakat-strom')
  licht.append(vorn, strom)
  hinten.append(licht)

  const druck = el(doc, 'div', 'plakat-druck')
  const blatt = el(doc, 'div', 'plakat-blatt')
  druck.append(blatt)

  const leiste = el(doc, 'section', 'plakat-leiste')
  leiste.setAttribute('aria-label', 'Menü')

  const kopf = el(doc, 'header', 'plakat-kopf')
  const kopfLinks = el(doc, 'span', 'plakat-ortmarke', 'AM PULT')
  const werkzeug = el(doc, 'div', 'plakat-werkzeug')
  const gastKnopf = knopf(doc, 'plakat-gast', '', { auf: 'spieler' })
  const spracheKnopf = el(doc, 'div', 'plakat-sprache')
  spracheKnopf.setAttribute('role', 'group')
  spracheKnopf.id = 'sprache'
  const langDe = knopf(doc, '', 'DE', null)
  langDe.dataset.wert = 'de'
  langDe.dataset.lang = 'de'
  langDe.setAttribute('aria-pressed', 'true')
  const langTrenn = el(doc, 'span', 'plakat-trenn', ' / ')
  langTrenn.setAttribute('aria-hidden', 'true')
  const langEn = knopf(doc, '', 'EN', null)
  langEn.dataset.wert = 'en'
  langEn.dataset.lang = 'en'
  langEn.setAttribute('aria-pressed', 'false')
  spracheKnopf.append(langDe, langTrenn, langEn)
  werkzeug.append(gastKnopf, spracheKnopf)
  kopf.append(kopfLinks, werkzeug)

  const titelblock = el(doc, 'div', 'plakat-titelblock')
  const auftakt = el(doc, 'div', 'plakat-auftakt')
  const kicker = el(doc, 'p', 'plakat-kicker')
  const satz = el(doc, 'p', 'plakat-satz')
  auftakt.append(kicker, satz)

  const koerper = el(doc, 'div', 'plakat-koerper')
  const vorspann = el(doc, 'div', 'plakat-vorspann')
  vorspann.hidden = true
  const nav = el(doc, 'nav', 'plakat-nav')
  nav.setAttribute('aria-label', 'Am Pult')
  const wegSlot = el(doc, 'div', 'plakat-weg-slot')
  wegSlot.hidden = true
  const zusatz = el(doc, 'div', 'plakat-zusatz')
  zusatz.hidden = true
  koerper.append(vorspann, nav, wegSlot, zusatz)

  const fuss = el(doc, 'footer', 'plakat-fuss')
  leiste.append(kopf, titelblock, auftakt, koerper, fuss)

  const buehne = el(doc, 'aside', 'plakat-buehne')
  buehne.setAttribute('aria-label', 'Ort')
  const fotoRahmen = el(doc, 'div', 'plakat-foto-rahmen')
  let fotoAlt = el(doc, 'img', 'plakat-foto-alt')
  fotoAlt.alt = ''
  fotoAlt.hidden = true
  let fotoNeu = el(doc, 'img', 'plakat-foto')
  fotoNeu.alt = ''
  fotoNeu.decoding = 'async'
  const lichtfall = el(doc, 'div', 'plakat-lichtfall')
  lichtfall.setAttribute('aria-hidden', 'true')
  const pultuhr = el(doc, 'div', 'plakat-pultuhr')
  pultuhr.setAttribute('aria-hidden', 'true')
  const pultLabel = el(doc, 'span', 'plakat-pultuhr-label')
  const pultWert = el(doc, 'strong', 'plakat-pultuhr-wert')
  pultuhr.append(pultLabel, pultWert)
  fotoRahmen.append(fotoAlt, fotoNeu, lichtfall, pultuhr)

  const bildlegende = el(doc, 'div', 'plakat-bildlegende')
  const orttafelSlot = el(doc, 'div', 'plakat-orttafel-slot')
  const kontext = el(doc, 'p', 'plakat-kontext')
  kontext.setAttribute('aria-live', 'polite')
  bildlegende.append(orttafelSlot, kontext)
  const nachricht = el(doc, 'p', 'plakat-zugabe')
  nachricht.hidden = true
  bildlegende.append(nachricht)

  buehne.append(fotoRahmen, bildlegende)
  blatt.append(leiste, buehne)

  const hinweis = el(doc, 'div', 'plakat-hinweis')
  hinweis.setAttribute('role', 'status')
  hinweis.setAttribute('aria-live', 'polite')

  haupt.append(hinten, druck, hinweis)
  if (eltern) eltern.append(haupt)

  let aktuellesFoto = ''
  let fotoLauf = 0
  function aktualisiereFoto(url,bild323) {
    if (!url || url === aktuellesFoto) return
    const vorher = aktuellesFoto
    aktuellesFoto = url
    const nr = ++fotoLauf
    if(bild323 && bild323.ownerDocument===doc && bild323.tagName==='IMG' &&
       bild323.src===url && bild323.complete && bild323.naturalWidth>0 &&
       ((!bild323.parentNode && bild323!==fotoNeu && bild323!==fotoAlt) ||
        (bild323===fotoAlt && vorher && fotoAlt.parentNode===fotoRahmen && fotoNeu.parentNode===fotoRahmen))){
      bild323.className='plakat-foto'
      bild323.alt=''
      bild323.hidden=false
      bild323.decoding='async'
      if(vorher){
        fotoAlt.remove()
        fotoAlt=fotoNeu
        fotoAlt.className='plakat-foto-alt'
        fotoAlt.hidden=false
        delete fotoAlt.dataset.laedt
        bild323.dataset.laedt='true'
        fotoAlt.after(bild323)
      }else fotoNeu.replaceWith(bild323)
      fotoNeu=bild323
      if(vorher)requestAnimationFrame(()=>{
        if(nr===fotoLauf)requestAnimationFrame(()=>{
          if(nr===fotoLauf)delete bild323.dataset.laedt
        })
      })
      return
    }
    if (vorher) {
      fotoAlt.src = vorher
      fotoAlt.hidden = false
      fotoNeu.dataset.laedt = 'true'
    }
    fotoNeu.src = url
    const fertig = () => {
      if (nr !== fotoLauf) return
      delete fotoNeu.dataset.laedt
    }
    if (typeof fotoNeu.decode === 'function') fotoNeu.decode().then(fertig, fertig)
    else fertig()
  }

  return {
    doc,
    el: haupt,
    hinten,
    licht,
    vorn,
    strom,
    druck,
    blatt,
    leiste,
    kopf,
    werkzeug,
    gastKnopf,
    sprache: spracheKnopf,
    langDe,
    langEn,
    titelblock,
    auftakt,
    kicker,
    satz,
    koerper,
    vorspann,
    nav,
    wegSlot,
    zusatz,
    fuss,
    buehne,
    get fotoAlt(){return fotoAlt},
    get fotoNeu(){return fotoNeu},
    pultuhr,
    pultLabel,
    pultWert,
    orttafelSlot,
    nachricht,
    kontext,
    hinweis,
    aktualisiereFoto,
    _zustand: { schluessel: '', zeilen: [], kopfText: '', seite: '' }
  }
}

function satz2943(m,o,satz,en) {
  if(m.f?.fehler || m.f?.extra || m.f?.abend)return satz
  if(o?.modus2943==='frei')return en
    ? 'Pick a room and play a set. No invitation needed.'
    : 'Such dir einen Raum aus und leg auf. Ohne Einladung.'
  if(o?.modus2943==='story' && m.erstesSet && !m.karte.buch?.letzte && satz===traum(en?'en':'de'))
    return en ? 'Learn to touch type, one set at a time. Earn your first invite.'
      : 'Lerne mit zehn Fingern zu tippen. Set für Set bis zur ersten Einladung.'
  return satz
}

function kontext2943(m,o,info,en) {
  if(m.f?.fehler || m.f?.extra || m.f?.abend)return info
  if(m.seite==='start' && o?.modus2943==='frei')
    return en?'Your story progress stays the same.':'Dein Story-Stand bleibt unverändert.'
  if(m.seite==='start' && o?.id==='ort' && m.stand.ort)
    return en?'Resume your saved room. Only career sets count towards a residency.'
      :'Set im gespeicherten Raum fortsetzen. Nur Karrieresets zählen für die Residency.'
  if(m.seite==='ort' && m.frei2944===true)
    return en ? 'Use ↑ ↓ or type a room name. No story progress.' : 'Mit ↑ ↓ wählen oder Namen tippen. Kein Story-Fortschritt.'
  return info
}

function zeilenStufe(seite, o, index) {
  if (seite !== 'start') return ''
  if (index === 0 || o.modus2943) return 'haupt'
  if (NEBEN_IDS.has(o.id)) return 'neben'
  return ''
}

function zeilenRolle(seite, o) {
  if (seite === 'start' && WEG_IDS.has(o.id)) return 'weg'
  if (seite === 'spieler' && o.id === 'neu') return 'neu'
  return ''
}

function zeilenTrenner(seite, o, index, liste) {
  if (seite !== 'start' || index === 0) return ''
  const vorher = liste[index - 1]
  if (NEBEN_IDS.has(o.id) && !NEBEN_IDS.has(vorher?.id)) return 'linie'
  if (MODUS_IDS.has(o.id) && !MODUS_IDS.has(vorher?.id) && !NEBEN_IDS.has(vorher?.id)) return 'luft'
  return ''
}

function aktualisiereZeile(eintrag, { seite, o, aktiv, wort, doc, m, u, texte }) {
  const { reihe, hauptKnopf, nameSpan, infoSpan, nebenKnopf, wertKnopf } = eintrag
  const infoText = formatiereInfo(seite, o, u, m)
  const zu = RAUM_SEITEN.has(seite) ? istRaumGesperrt(m, o.raum, o) : !!o.gesperrt
  reihe.dataset.aktiv = aktiv ? 'true' : 'false'
  if (o.modus2943) reihe.dataset.modus2943=o.modus2943
  if (o.modus2943==='frei') hauptKnopf.setAttribute('aria-keyshortcuts','F')
  if (o.modus2943==='story') hauptKnopf.setAttribute('aria-label',
    Array.from(new Set([o.text, o.info, o.bisher2943, o.raum && m.raumtitel(o.raum)].filter(Boolean))).join(' · '))
  if (zu) reihe.dataset.gesperrt = 'true'
  else delete reihe.dataset.gesperrt
  hauptKnopf.setAttribute('aria-current', aktiv ? 'true' : 'false')
  if (seite === 'start' && STARTTASTEN.has(o.id)) hauptKnopf.setAttribute('aria-keyshortcuts', STARTTASTEN.get(o.id))
  hauptKnopf.tabIndex = aktiv ? 0 : -1
  if (zu) {
    hauptKnopf.setAttribute('aria-disabled', 'true')
    if (o.raum) {
      hauptKnopf.setAttribute('aria-label', u.t('gesperrt.a11y', {
        raum: o.text,
        hinweis: sperrInfoFuerRaum(m, o.raum, u, texte)
      }))
    }
  }
  const treffer = seite === 'spieler' && (o.id === 'neu' || o.id === 'umbenennen') ? 0 : trifftAnfang(o.text, wort)
  setzeWortMitTreffer(nameSpan, o.text, treffer, doc)
  if (infoSpan) infoSpan.textContent = infoText
  if (nebenKnopf) nebenKnopf.textContent = seite === 'start' && o.id === 'takt' ? infoText + ' ›' : infoText
  if (wertKnopf) {
    wertKnopf.textContent = infoText
    if (infoText) wertKnopf.setAttribute('aria-label', o.text + ': ' + infoText)
  }
}

function baueZeile(doc, { seite, o, index, liste, aktiv, wort, ort, m, u, texte }) {
  const reihe = el(doc, 'div', 'plakat-reihe')
  reihe.dataset.id = o.id
  const stufe = zeilenStufe(seite, o, index)
  const rolle = zeilenRolle(seite, o)
  const trenner = zeilenTrenner(seite, o, index, liste)
  if (stufe) reihe.dataset.stufe = stufe
  if (rolle) reihe.dataset.rolle = rolle
  if (trenner) reihe.dataset.trenner = trenner

  const zu = RAUM_SEITEN.has(seite) ? istRaumGesperrt(m, o.raum, o) : !!o.gesperrt
  const zahl = seite === 'einstellungen' && ZAHLEN_IDS.has(o.id)
  const sprung = seite === 'start' && o.id === 'takt'
  const nur = seite === 'zahlen' && !!o.info && !zu

  const hauptKnopf = knopf(doc, 'plakat-zeile', undefined, { id: o.id })
  const nameSpan = el(doc, 'span', 'plakat-zeile-name')
  hauptKnopf.append(nameSpan)

  let infoSpan = null
  let nebenKnopf = null
  let wertKnopf = null

  if (!zahl && !sprung && !nur) {
    infoSpan = el(doc, 'span', 'plakat-zeile-info')
    hauptKnopf.append(infoSpan)
  }

  reihe.append(hauptKnopf)

  if (zahl) {
    const regler = el(doc, 'div', 'plakat-regler')
    const minus = knopf(doc, 'plakat-schrittknopf', '−', { id: o.id, d: -1 })
    minus.setAttribute('aria-label', texte?.senken ? o.text + ' ' + texte.senken : u.t('einstellungen.senken', { text: o.text }))
    minus.tabIndex = -1
    wertKnopf = knopf(doc, 'plakat-wertknopf', formatiereInfo(seite, o, u, m), { id: o.id })
    wertKnopf.tabIndex = -1
    const plus = knopf(doc, 'plakat-schrittknopf', '+', { id: o.id, d: 1 })
    plus.setAttribute('aria-label', texte?.erhoehen ? o.text + ' ' + texte.erhoehen : u.t('einstellungen.erhoehen', { text: o.text }))
    plus.tabIndex = -1
    regler.append(minus, wertKnopf, plus)
    reihe.append(regler)
  } else if (sprung || nur) {
    const was = sprung ? { auf: 'takt' } : { id: o.id, d: 'nur' }
    nebenKnopf = knopf(doc, 'plakat-nebenknopf', '', was)
    nebenKnopf.setAttribute('aria-label', sprung
      ? (texte?.taktOrt ?? u.t('aktion.ortFuerTakt'))
      : (texte?.nurHier ? texte.nurHier + ' ' + ort(o.raum) : u.t('aktion.nurOrt', { ort: ort(o.raum) })))
    nebenKnopf.tabIndex = -1
    reihe.append(nebenKnopf)
  }

  const eintrag = { id: o.id, reihe, hauptKnopf, nameSpan, infoSpan, nebenKnopf, wertKnopf }
  aktualisiereZeile(eintrag, { seite, o, aktiv, wort, doc, m, u, texte })
  return eintrag
}

function baueTastenreihe(doc, zeichen, aktivTaste, layout, gross, u) {
  const reihe = el(doc, 'div', 'plakat-tastenreihe' + (gross ? ' grundreihe' : ''))
  if (!gross) reihe.style.setProperty('--spalten', String(zeichen.length))
  let aktiverKnopf = null
  for (let i = 0; i < zeichen.length; i++) {
    if (gross && i === 4) {
      const luecke = el(doc, 'span', 'plakat-luecke')
      luecke.setAttribute('aria-hidden', 'true')
      reihe.append(luecke)
    }
    const k = zeichen[i]
    const an = aktivTaste === k
    const b = knopf(doc, 'plakat-taste', k === 'ß' ? k : k.toUpperCase(), { taste: k })
    b.setAttribute('aria-label', gross ? u.finger(layout, k) : (k === ' ' ? u.t('a11y.leertaste') : k))
    b.setAttribute('aria-current', an ? 'true' : 'false')
    b.tabIndex = an ? 0 : -1
    if (gross && (k === 'f' || k === 'j')) b.dataset.kante = 'true'
    if (an) aktiverKnopf = b
    reihe.append(b)
  }
  return { reihe, aktiverKnopf }
}

/** Zeichnet den vollständigen Menue-Zustand in das Plakat-DOM (ohne m zu verändern). */
export function renderPlakat(buehne, {
  m,
  titel = TITEL,
  sprache,
  fotoUrl, fotoKnoten323,
  texte = {},
  weg = null,
  seitenGroesse = 10,
  fokus = true
} = {}) {
  const doc = buehne.doc
  const s = m.seite
  const f = m.f || {}
  const haupt = s === 'start'
  const aktivSprache = normalisiereSprache(sprache || m.sprache || m.v?.sprache, 'de')
  const u = uebersetzer(aktivSprache)
  const p = PLAKAT_TEXTE[aktivSprache]
  const fussTexte = fussTexteMap(u, texte.fuss)
  const titelMap = seitentitelMap(u, texte.titel)
  const ort2943 = s==='ort' && m.frei2944===true
  if(ort2943) titelMap.ort = aktivSprache==='en'?'Free play':'Freies Spiel'
  const ort = k => ortName(m, k, texte, u.sprache)
  const physischLayout = m.v?.layout === 'us' ? 'us' : 'de'

  // Listenquelle bestimmen (mit Standardlisten für 'karriere' und 'comic' bei leerer m.liste)
  const gegebenListe = Array.isArray(m.liste) ? m.liste : []
  const liste = gegebenListe.length
    ? gegebenListe
    : s === 'karriere'
      ? baueKarriereListe(m, u, texte)
      : s === 'comic'
        ? baueComicListe(m, u, texte)
        : []

  const viele = s === 'spieler' && liste.length > seitenGroesse
  const fixNeu = viele && seitenGroesse >= 2 && liste[0]?.id === 'neu'
  const basis = fixNeu ? liste.slice(1) : liste
  const proSeite = fixNeu ? seitenGroesse - 1 : seitenGroesse
  const nr = basis.findIndex(x => x.id === f.id)
  const bezug = nr >= 0 ? nr : fixNeu ? Math.min(Math.max(0, f.anker ?? 0), Math.max(0, basis.length - 1)) : 0
  const von = viele ? Math.floor(bezug / proSeite) * proSeite : 0
  const sichtbar = viele
    ? (fixNeu ? [liste[0], ...basis.slice(von, von + proSeite)] : basis.slice(von, von + proSeite))
    : liste
  const fortschritt = s === 'karriere' ? sichtbar.filter(istFloor) : sichtbar

  const istAusweichListe = !gegebenListe.length && sichtbar.length > 0
  const brauchAuswahl = (istAusweichListe || s === 'karriere' || s === 'comic') &&
    sichtbar.length > 0 && !sichtbar.some(o => o.id === f.id)
  const effektivId = brauchAuswahl
    ? (s === 'comic'
        ? sichtbar[0].id
        : (fortschritt.find(o => o.raum === m.raum && !istRaumGesperrt(m, o.raum, o))?.id
            ?? fortschritt.find(o => !istRaumGesperrt(m, o.raum, o))?.id
            ?? sichtbar[0].id))
    : f.id
  const aktivEintrag = sichtbar.find(o => o.id === effektivId) ?? m.marke ?? null
  const aktivRaum = aktivEintrag?.raum || m.raum || f.blatt?.raum || 'barn'

  buehne.el.dataset.seite = s
  buehne.el.dataset.raum = aktivRaum
  buehne.el.dataset.sprache = aktivSprache
  buehne.el.dataset.layout = physischLayout
  buehne.el.setAttribute('lang', aktivSprache)
  buehne.leiste.setAttribute('aria-label', texte.menueLabel ?? p.menueLabel)
  buehne.buehne.setAttribute('aria-label', texte.buehneLabel ?? p.buehneLabel)

  // 1. Kopfzeile: Abschnitt/Zurück + Spieler + Sprachumschalter #sprache
  const kopfLabel = haupt
    ? (texte.amPult ?? (setkopf(m, aktivSprache) || titelMap.start.toUpperCase()))
    : '← ' + String(titelMap[s] ?? s).toUpperCase()
  const ersterKopf = buehne.kopf.firstElementChild
  const willZurueck = !haupt
  const zurueckLabel = texte.zurueck ?? u.t('aktion.zurueck')
  if (willZurueck && ersterKopf?.tagName !== 'BUTTON') {
    const b = knopf(doc, 'plakat-zurueck', kopfLabel, { taste: 'Escape' })
    b.setAttribute('aria-label', zurueckLabel)
    ersterKopf.replaceWith(b)
  } else if (!willZurueck && ersterKopf?.tagName !== 'SPAN') {
    ersterKopf.replaceWith(el(doc, 'span', 'plakat-ortmarke', kopfLabel))
  } else if (ersterKopf) {
    if (ersterKopf.textContent !== kopfLabel) ersterKopf.textContent = kopfLabel
    if (willZurueck) ersterKopf.setAttribute('aria-label', zurueckLabel)
  }

  const zeigeGast = !['spieler', 'neu', 'umbenennen', 'frage'].includes(s) && !!m.stand?.name
  const wer = m.frei2944 === true || m.gast?.namenlos === true ? (aktivSprache === 'en' ? 'Guest' : 'Gast') : m.stand.name
  if (m.frei2944 === true) {
    const hinweis = buehne.gastText ??= el(doc, 'span', 'plakat-gast')
    hinweis.style.minHeight = '0'
    hinweis.hidden = !zeigeGast
    if (hinweis.textContent !== wer) hinweis.textContent = wer
    if (buehne.gastKnopf.parentNode) buehne.gastKnopf.replaceWith(hinweis)
  } else {
    if (buehne.gastText?.parentNode) buehne.gastText.replaceWith(buehne.gastKnopf)
    buehne.gastKnopf.hidden = !zeigeGast
    if (zeigeGast) {
      if (buehne.gastKnopf.textContent !== wer) buehne.gastKnopf.textContent = wer
      buehne.gastKnopf.title = wer
      buehne.gastKnopf.setAttribute('aria-label', (texte.spielerWechseln ?? u.t('aktion.spielerWechseln')) + ': ' + wer)
    }
  }

  buehne.sprache.dataset.sprache = aktivSprache
  buehne.sprache.setAttribute('aria-label', texte.spracheLabel ?? (
    u.t('a11y.spracheGruppe') + ': ' + u.t('sprache.option.de') + ' / ' + u.t('sprache.option.en')
  ))
  for (const opt of u.schalter().optionen) {
    const b = opt.code === 'de' ? buehne.langDe : buehne.langEn
    b.setAttribute('lang', opt.code)
    b.setAttribute('aria-label', opt.ariaLabel)
    b.setAttribute('aria-pressed', opt.ariaPressed)
  }

  // 2. Signatur
  const kopfWort = innenTitel(m, titelMap, kopfTitel(m, titel, u, texte, titelMap, aktivEintrag, aktivRaum))
  const oeffnenLabel = u.t('aktion.oeffnen', { text: aktivEintrag?.text || kopfWort })
  if (buehne._zustand.kopfText !== kopfWort || buehne._zustand.seite !== s) {
    buehne._zustand.kopfText = kopfWort
    buehne._zustand.seite = s
    buehne.titelblock.replaceChildren()
    const svg = druckstockSvg(kopfWort, doc)
    const ueberschrift = el(doc, 'h1', 'plakat-titel')
    if (svg) {
      ueberschrift.setAttribute('aria-label', kopfWort)
      ueberschrift.append(svg)
    } else {
      ueberschrift.textContent = kopfWort
    }
    if (haupt) {
      const b = knopf(doc, 'plakat-titelknopf', undefined, { taste: 'Enter' })
      b.tabIndex = -1
      b.setAttribute('aria-label', oeffnenLabel)
      b.append(ueberschrift)
      buehne.titelblock.append(b)
    } else {
      buehne.titelblock.append(ueberschrift)
    }
  } else if (haupt) {
    const b = buehne.titelblock.firstElementChild
    if (b) b.setAttribute('aria-label', oeffnenLabel)
  }

  // 3. Kompakter Auftakt auf start: Kicker + ein Story-Satz
  buehne.auftakt.hidden = !haupt
  let empfehlungUnten = ''
  if (haupt) {
    const wiederkehr = !!(m.weiter?.fortsetzen || m.stand?.getippt || m.stand?.buch?.length)
    const kickerVorgabe = typeof texte.kicker === 'function' ? texte.kicker(m) : texte.kicker
    const satzVorgabe = typeof texte.satz === 'function' ? texte.satz(m) : texte.satz
    const kickerText = kickerVorgabe || (wiederkehr
      ? 'BERLIN · ' + ort(aktivRaum).toUpperCase()
      : p.kickerNeu)
    const ruf = empfehlung(m, aktivEintrag, aktivSprache)
    let satzText = satzVorgabe || (wiederkehr ? p.satzZurueck : p.satzNeu)
    if (ruf) {
      // Beim zweiten Abend ist Karos Frage selbst der persönliche Auftakt.
      // Ansonsten bleibt die Rückmeldung aus dem Nachtbuch oben.
      if (m.karte.zweiterBarn || m.karte.plus && (m.karte.plus < 3 || m.wiederImWaterbridge) ||
          !m.karte.buch?.letzte && satzVorgabe === traum(aktivSprache)) satzText = ruf
      else if (m.karte.buch?.letzte) empfehlungUnten = ruf
    }
    buehne.kicker.textContent = kickerText
    buehne.satz.textContent = satz2943(m,aktivEintrag,satzText,aktivSprache==='en')
  }

  // 4. Vorspann auf Spezialseiten
  buehne.vorspann.replaceChildren()
  buehne.vorspann.hidden = true
  if (s === 'spieler') {
    buehne.vorspann.hidden = false
    buehne.vorspann.append(el(doc, 'h2', 'plakat-vorspann-titel', texte.werLegtAuf ?? u.t('spieler.frageTitel')))
    const hinweisText = f.fehler || (
      f.wort
        ? u.t(f.id === 'neu' ? 'spieler.neuVorschau' : 'spieler.sucheVorschau', { wort: f.wort })
        : (m.gaeste?.length ? u.t('spieler.suchHinweis') : u.t('spieler.leerHinweis'))
    )
    buehne.vorspann.append(el(doc, 'p', 'plakat-vorspann-zeile ' + (f.fehler || f.wort ? 'meldung' : 'leise'), hinweisText))
  } else if (s === 'frage') {
    buehne.vorspann.hidden = false
    buehne.vorspann.append(el(doc, 'h2', 'plakat-vorspann-titel gelb', f.name || ''))
    buehne.vorspann.append(el(doc, 'p', 'plakat-vorspann-zeile', texte.schonAufgelegt ?? u.t('spieler.fragePrompt')))
  } else if (s === 'eintrag' && f.blatt) {
    const n = f.blatt
    buehne.vorspann.hidden = false
    const meta = Number.isFinite(n.von)
      ? u.t('buch.meta', { datum: u.datum(n.von, false), minuten: n.minuten ?? 0 })
      : u.t('modi.minutenKurz', { minuten: n.minuten ?? 0 })
    buehne.vorspann.append(el(doc, 'p', 'plakat-vorspann-zeile leise', meta))
    if (n.zeile) buehne.vorspann.append(el(doc, 'h2', 'plakat-vorspann-titel', u.t('buch.zitat', { zeile: n.zeile })))
    if (n.platte) buehne.vorspann.append(el(doc, 'p', 'plakat-vorspann-zeile', n.platte))
  } else if (s === 'buch' && !sichtbar.length) {
    buehne.vorspann.hidden = false
    buehne.vorspann.append(el(doc, 'h2', 'plakat-vorspann-titel', texte.nochKeinAbend ?? u.t('buch.leer')))
  } else if (s === 'bedienung') {
    buehne.vorspann.hidden = false
    buehne.vorspann.append(el(doc, 'h2', 'plakat-vorspann-titel', texte.anfangTippen ?? u.t('bedienung.titel')))
    const ul = el(doc, 'ul', 'plakat-bedienliste')
    const kurs = m.erstesSet ? aktivSprache==='en'?'Story mode':'Story-Modus' : u.t('start.tutorial')
    const zeilen = texte.bedienZeilen ?? (m.gefuehrt ? [
      'bedienung.karriere', 'bedienung.z2', 'bedienung.z3', 'bedienung.z4',
      'gesperrt.einladung', 'bedienung.z7'
    ] : [
      'bedienung.z1', 'bedienung.z2', 'bedienung.z3', 'bedienung.z4',
      'bedienung.z5', 'bedienung.z6', 'bedienung.z7'
    ]).map(k => k === 'bedienung.karriere' && m.crewabend === 1
      ? (aktivSprache==='en'?'Main menu · F for free play, I for settings.':'Hauptmenü · F für freies Spiel, I für Einstellungen.')
      : k === 'bedienung.karriere' || k === 'bedienung.z1'
      ? (aktivSprache==='en'?'Main menu · T for '+kurs+', F for free play, I for settings.':
        'Hauptmenü · T für '+kurs+', F für freies Spiel, I für Einstellungen.')
      : k==='gesperrt.einladung' ? (aktivSprache==='en'?'Invitations only apply in story mode.':'Einladungen brauchst du nur im Story-Modus.') : u.t(k))
    for (const z of zeilen) ul.append(el(doc, 'li', '', z))
    buehne.vorspann.append(ul)
  } else if (s === 'karriere' && fortschritt.length) {
    buehne.vorspann.hidden = false
    const offen = fortschritt.filter(o => !istRaumGesperrt(m, o.raum, o)).length
    buehne.vorspann.append(el(doc, 'p', 'plakat-vorspann-zeile leise',
      u.t('gesperrt.fortschritt', { offen, gesamt: fortschritt.length })))
  } else if (s === 'comic' && sichtbar.length) {
    buehne.vorspann.hidden = false
    const offen = sichtbar.filter(o => !o.gesperrt).length
    const kapitelText = offen < sichtbar.length
      ? p.kapitelOffen(offen, sichtbar.length)
      : p.kapitelAnzahl(m.kapitelzahl || sichtbar.length)
    buehne.vorspann.append(el(doc, 'p', 'plakat-vorspann-zeile leise', kapitelText))
  }

  // 5. Hauptliste mit DOM-Wiederverwendung (damit Klicks beim Überfahren stabil bleiben)
  buehne.nav.hidden = !sichtbar.length
  buehne.nav.setAttribute('aria-label', titelMap[s] ?? u.t('a11y.nav'))
  const schluessel = aktivSprache + '|' + s + '|' + sichtbar.map(o => {
    const zu = RAUM_SEITEN.has(s) ? istRaumGesperrt(m, o.raum, o) : !!o.gesperrt
    return o.id + (o.info && s === 'zahlen' && !zu ? '!' : '') + (zu ? 'x' : '')
  }).join(',')
  let aktivKnopf = null

  if (buehne._zustand.schluessel === schluessel && buehne._zustand.zeilen.length === sichtbar.length) {
    for (let i = 0; i < sichtbar.length; i++) {
      const o = sichtbar[i]
      const aktiv = effektivId === o.id
      aktualisiereZeile(buehne._zustand.zeilen[i], { seite: s, o, aktiv, wort: f.wort, doc, m, u, texte })
      if (aktiv) aktivKnopf = buehne._zustand.zeilen[i].hauptKnopf
    }
  } else {
    buehne.nav.replaceChildren()
    const zeilen = []
    for (let i = 0; i < sichtbar.length; i++) {
      const o = sichtbar[i]
      const aktiv = effektivId === o.id
      const eintrag = baueZeile(doc, { seite: s, o, index: i, liste: sichtbar, aktiv, wort: f.wort, ort, m, u, texte })
      zeilen.push(eintrag)
      buehne.nav.append(eintrag.reihe)
      if (aktiv) aktivKnopf = eintrag.hauptKnopf
    }
    buehne._zustand.schluessel = schluessel
    buehne._zustand.zeilen = zeilen
  }

  // 6. Optionaler Karriere-Slot 'Dein Weg' (nur wenn nicht bereits Teil von m.liste)
  const hatWegInListe = haupt && liste.some(o => WEG_IDS.has(o.id))
  buehne.wegSlot.replaceChildren()
  if (haupt && !hatWegInListe && weg) {
    buehne.wegSlot.hidden = false
    const wk = knopf(doc, 'plakat-weg-knopf', undefined, weg.was || { auf: 'karriere' })
    wk.dataset.rolle = 'weg'
    wk.setAttribute('aria-current', weg.aktiv ? 'true' : 'false')
    wk.append(
      el(doc, 'span', 'plakat-zeile-name', weg.text || (texte.deinWeg ?? titelMap.weg)),
      el(doc, 'span', 'plakat-zeile-info', weg.info || '')
    )
    buehne.wegSlot.append(wk)
    if (weg.aktiv) aktivKnopf = wk
  } else {
    buehne.wegSlot.hidden = true
  }

  // 7. Zusatzbereich (Blättern, 1-9 Räume, Einstellungen-Tipp, Buch-Zitat, Tastatur, Finger, Runde)
  buehne.zusatz.replaceChildren()
  buehne.zusatz.hidden = true

  if (viele) {
    buehne.zusatz.hidden = false
    const seiten = Math.max(1, Math.ceil(basis.length / proSeite))
    const seiteNr = Math.floor(von / proSeite) + 1
    const vorher = basis[von > 0 ? Math.max(0, von - proSeite) : (seiten - 1) * proSeite].id
    const weiter = basis[von + proSeite < basis.length ? von + proSeite : 0].id
    const bar = el(doc, 'div', 'plakat-blaettern')
    const standEl = el(doc, 'span', '', seiteNr + ' / ' + seiten)
    standEl.setAttribute('aria-label', p.seiteLabel(seiteNr, seiten))
    bar.append(
      knopf(doc, '', fussTexte.zurueckSeite, { idMarke: vorher }),
      standEl,
      knopf(doc, '', fussTexte.mehrSeite, { idMarke: weiter })
    )
    buehne.zusatz.append(bar)
  }

  if (haupt && !m.gefuehrt) {
    buehne.zusatz.hidden = false
    const zKnopf = knopf(doc, 'plakat-kurzweg', fussTexte.raeumeZahlen, { auf: 'zahlen', blatt: 0 })
    zKnopf.setAttribute('aria-label', texte.raeumeNachZahlen ?? u.t('aktion.raeumeNachZahlen'))
    zKnopf.tabIndex = -1
    buehne.zusatz.append(zKnopf)
  }

  if (s === 'zahlen') {
    buehne.zusatz.hidden = false
    buehne.zusatz.append(knopf(doc, 'plakat-aktion-knopf', fussTexte.weitereRaeume, { taste: '0' }))
  }

  if (s === 'einstellungen') {
    buehne.zusatz.hidden = false
    const tipp = f.id === 'licht'
      ? (texte.lichtOeffnen ?? u.t('einstellungen.hintLicht'))
      : (texte.pfeileAendern ?? u.t('einstellungen.hintPfeile'))
    buehne.zusatz.append(el(doc, 'p', 'plakat-hinweiszeile', tipp))
  }

  if (s === 'buch' && liste.length) {
    const n = m.stand?.buch?.[+f.id]
    if (n?.zeile) {
      buehne.zusatz.hidden = false
      buehne.zusatz.append(el(doc, 'blockquote', 'plakat-buchzitat', u.t('buch.zitat', { zeile: n.zeile })))
    }
  }

  if (s === 'neu' || s === 'umbenennen') {
    buehne.zusatz.hidden = false
    const benennen = s === 'umbenennen'
    if (benennen) {
      const alt = f.altName || 'Resident'
      buehne.zusatz.append(el(doc, 'p', 'plakat-vorspann-zeile', u.t('spieler.umbenennenUntertitel', { alt })))
    }
    const zeile = el(doc, 'div', 'plakat-eingabezeile')
    const laenge = [...(f.wort || '')].length
    const wortEl = el(doc, 'span', 'plakat-eingabewort', (f.wort || '') + '▏')
    const zaehler = el(doc, 'span', 'plakat-zaehler', laenge + '/24')
    zaehler.setAttribute('aria-label', p.zeichenLabel(laenge, 24))
    if (laenge >= 24) zaehler.dataset.voll = 'true'
    zeile.append(wortEl, zaehler)
    buehne.zusatz.append(zeile)

    const meldung = f.fehler || u.t(benennen ? 'spieler.eingabeUmbenennen' : 'spieler.eingabeNeu')
    buehne.zusatz.append(el(doc, 'p', 'plakat-vorspann-zeile ' + (f.fehler ? 'meldung' : 'leise'), meldung))

    // Bildschirmtastatur folgt immer der physischen Belegung (DE/US), nie der Menüsprache.
    const de = physischLayout !== 'us'
    const tastatur = el(doc, 'div', 'plakat-tastatur')
    tastatur.setAttribute('role', 'group')
    tastatur.setAttribute('aria-label', p.tastaturLabel)
    for (const r of ['1234567890', de ? 'qwertzuiopü' : 'qwertyuiop', de ? 'asdfghjklöä' : 'asdfghjkl', de ? 'yxcvbnmß-.' : 'zxcvbnm-.']) {
      tastatur.append(baueTastenreihe(doc, r, '', physischLayout, false, u).reihe)
    }
    const bed = el(doc, 'div', 'plakat-tasten-bedienung')
    bed.append(
      knopf(doc, '', fussTexte.loeschen, { taste: 'Backspace' }),
      knopf(doc, '', fussTexte.leer, { taste: ' ' })
    )
    tastatur.append(bed)
    buehne.zusatz.append(tastatur)
  }

  if (s === 'finger') {
    buehne.zusatz.hidden = false
    buehne.zusatz.append(el(doc, 'h2', 'plakat-vorspann-titel', u.t('finger.titel')))
    const griff = f.griff ?? 'f'
    const tastatur = el(doc, 'div', 'plakat-tastatur')
    tastatur.setAttribute('role', 'group')
    tastatur.setAttribute('aria-label', p.grundreiheLabel)
    const { reihe, aktiverKnopf } = baueTastenreihe(doc, grundreihe(physischLayout), griff, physischLayout, true, u)
    tastatur.append(reihe)
    buehne.zusatz.append(tastatur)
    buehne.zusatz.append(el(doc, 'p', 'plakat-vorspann-zeile', u.finger(physischLayout, griff)))
    buehne.zusatz.append(el(doc, 'p', 'plakat-hinweiszeile', u.t('finger.hinweis')))
    const cta = knopf(doc, 'plakat-aktion-knopf', u.t('finger.aktion'), { taste: 'Enter' })
    buehne.zusatz.append(cta)
    if (aktiverKnopf) {
      cta.tabIndex = -1
      aktivKnopf = aktiverKnopf
    } else {
      cta.setAttribute('aria-current', 'true')
      cta.tabIndex = 0
      aktivKnopf = cta
    }
  }

  if (s === 'runde') {
    buehne.zusatz.hidden = false
    const i = f.schritt ?? 0
    const k = UEBUNG[i]
    if (k) {
      buehne.zusatz.append(el(doc, 'h2', 'plakat-vorspann-titel',
        u.t(i < 2 ? 'runde.titelFJ' : i === 2 ? 'runde.titelLeer' : 'runde.titelJa')))
      const t = i < 2 ? 'fj' : i === 2 ? u.t('a11y.leertaste') : 'ja'
      const wortKnopf = knopf(doc, 'plakat-uebungswort', t, { taste: k })
      wortKnopf.setAttribute('aria-label', k === ' ' ? u.t('a11y.leertaste') : k)
      wortKnopf.tabIndex = -1
      buehne.zusatz.append(wortKnopf)
      buehne.zusatz.append(el(doc, 'p', 'plakat-vorspann-zeile', i >= 0 && i < UEBUNG.length ? u.t('runde.schritt' + i) : ''))
      const tastatur = el(doc, 'div', 'plakat-tastatur')
      tastatur.setAttribute('role', 'group')
      tastatur.setAttribute('aria-label', p.grundreiheLabel)
      const { reihe, aktiverKnopf } = baueTastenreihe(doc, grundreihe(physischLayout), k, physischLayout, true, u)
      tastatur.append(reihe)
      buehne.zusatz.append(tastatur)
      buehne.zusatz.append(el(doc, 'p', 'plakat-hinweiszeile',
        u.t(f.falsch ? 'runde.falsch' : i < 2 ? 'runde.hinweisFJ' : k === ' ' ? 'runde.hinweisLeer' : 'runde.hinweisGelb')))
      if (aktiverKnopf) {
        aktivKnopf = aktiverKnopf
      } else {
        wortKnopf.setAttribute('aria-current', 'true')
        wortKnopf.tabIndex = 0
        aktivKnopf = wortKnopf
      }
    } else {
      buehne.zusatz.append(el(doc, 'h2', 'plakat-vorspann-titel', u.t('runde.fertigTitel')))
      const cta = knopf(doc, 'plakat-aktion-knopf',
        u.t(!m.stand?.getippt && !m.weiter?.fortsetzen
          ? m.gefuehrt ? 'runde.barnStarten' : 'runde.nachtStarten'
          : 'runde.zurueck'),
        { taste: 'Enter' })
      cta.setAttribute('aria-current', 'true')
      cta.tabIndex = 0
      buehne.zusatz.append(cta)
      aktivKnopf = cta
    }
  }

  // 8. Plakatfuß
  buehne.fuss.replaceChildren()
  const ueben = s === 'runde' && (f.schritt ?? 0) < UEBUNG.length
  // Gleiche Schwellen wie in plakat.css. Die schmale Liste und alle
  // Unterseiten behalten die bisherige Bedienung.
  const quer = haupt && (doc.defaultView?.innerWidth ?? 0) >= 821
  const spalten = quer && sichtbar.length >= 8 ? Math.ceil(sichtbar.length / 2) : 0
  m.setzeStartspalten?.(spalten)
  const pfeile = spalten ? '← → ↑ ↓' : quer ? '← →' : '↑ ↓'
  const linksText = haupt ? fussTexte.tippen.replace('↑ ↓', pfeile) : fussTexte.esc
  if (haupt) {
    buehne.fuss.append(el(doc, 'span', 'plakat-fuss-links', linksText))
  } else {
    const links2943=ort2943 ? aktivSprache==='en'?'Esc · Menu':'Esc · Menü' : linksText
    buehne.fuss.append(knopf(doc, 'plakat-fuss-links', links2943, { taste: 'Escape' }))
    if(ort2943){
      const optionen=aktivSprache==='en'?'Settings':'Optionen'
      const i=knopf(doc,'frei-optionen2943',(f.wort?'':'I · ')+optionen,{auf:'einstellungen'})
      if(!f.wort)i.setAttribute('aria-keyshortcuts','I')
      buehne.fuss.append(i)
    }
  }

  const rechtsText = s === 'neu' ? fussTexte.anlegen
    : s === 'umbenennen' ? fussTexte.namenSetzen
    : s === 'spieler' ? (f.id === 'neu' ? (f.wort ? fussTexte.anlegen : fussTexte.neu) : f.id === 'umbenennen' ? fussTexte.benennen : fussTexte.waehlen)
    : s === 'finger' ? fussTexte.ueben
    : ueben ? fussTexte.tasteDruecken
    : fussTexte.eingabe

  const eingabeAktiv = s === 'neu' || s === 'umbenennen' || s === 'bedienung' ||
    ((s === 'buch' || s === 'eintrag' || s === 'licht') && !sichtbar.length)
  if (ueben) {
    buehne.fuss.append(el(doc, 'span', 'plakat-fuss-rechts', rechtsText))
  } else {
    const rb = knopf(doc, 'plakat-fuss-rechts', rechtsText, { taste: 'Enter' })
    const istAktiv = eingabeAktiv && !aktivKnopf
    rb.setAttribute('aria-current', istAktiv ? 'true' : 'false')
    rb.tabIndex = istAktiv ? 0 : -1
    if ((s === 'neu' || s === 'umbenennen') && f.wort) rb.setAttribute('aria-label', rechtsText + ' (' + f.wort + ')')
    buehne.fuss.append(rb)
    if (istAktiv) aktivKnopf = rb
  }

  // 9. Rechte Bühnen-Fotografie, Pultdisplay & Ausstellungs-Legende
  if (fotoUrl) buehne.aktualisiereFoto(fotoUrl,fotoKnoten323)
  const anzeige = pultAnzeige(m, u, texte, aktivEintrag, fortschritt, aktivRaum)
  buehne.pultuhr.hidden = !anzeige.wert
  buehne.pultuhr.setAttribute('aria-hidden', s === 'karriere' && anzeige.label === 'Set' ? 'false' : 'true')
  buehne.pultLabel.textContent = anzeige.label
  buehne.pultWert.textContent = anzeige.wert

  // Beim schnellen Blättern kommt die neue Aufnahme erst nach der
  // Auswahl. Der Schriftzug gehört bis dahin zum noch sichtbaren Foto.
  const motiv = fotoUrl?.match?.(/\/orte\/([a-z-]+)\.webp(?:[?#]|$)/)?.[1]
  const stadt = texte.stadt ?? 'Berlin', saal = ort(STANDARD_RAEUME[motiv] ? motiv : aktivRaum)
  const passt = !STANDARD_RAEUME[motiv] || motiv === aktivRaum
  const zettel = passt && istFloor(aktivEintrag) ? zugabe(m, aktivRaum, aktivSprache) : ''
  if (buehne.nachricht.textContent !== zettel) buehne.nachricht.textContent = zettel
  buehne.nachricht.hidden = !zettel
  const wahl = haupt && aktivEintrag?.modus2943!=='frei' && passt && (!m.gefuehrt || m.besucht.has(aktivRaum))
    ? (f.id === 'takt' ? 'takt' : 'ort') : ''
  const label = (texte.ortWaehlen ?? u.t('aktion.ortWaehlen')) + ': ' + saal
  const signatur = [stadt, saal, wahl, label].join('|')
  if (signatur !== buehne._zustand.signatur) {
    const ob = wahl
      ? knopf(doc, 'plakat-orttafel', undefined, { auf: wahl })
      : el(doc, 'div', 'plakat-orttafel plakat-orttafel-fest')
    if (wahl) {
      ob.setAttribute('aria-label', label)
      ob.tabIndex = -1
    }
    ob.append(saalname(doc, stadt, saal))
    buehne.orttafelSlot.replaceChildren(ob)
    buehne._zustand.signatur = signatur
  }

  const vorgabeKontext = typeof texte.kontext === 'function'
    ? texte.kontext(m)
    : typeof texte.kontext === 'string'
      ? texte.kontext
      : texte.kontext?.[s]?.[effektivId]
  // Hat das Buch oben das Wort, weicht nur der leere Trefferzähler
  // des noch nicht besuchten Ziels. Alle Weg- und Lernhinweise bleiben.
  const leer = aktivSprache === 'en'
    ? 'Your set · 0/' + PHRASE + ' hits · Type two different letters in a row'
    : 'Dein Set · 0/' + PHRASE + ' Treffer · Buchstaben wechseln'
  const infoText = empfehlungUnten && vorgabeKontext === leer
    ? empfehlungUnten
    : vorgabeKontext || standardKontext(m, u, texte, aktivEintrag, fortschritt, aktivRaum)
  buehne.kontext.textContent = kontext2943(m,aktivEintrag,infoText,aktivSprache==='en') || ''
  innenWeg(buehne, m, u, titelMap, kopfWort, aktivKnopf, sichtbar)

  // 10. Tastaturfokus nur setzen, wenn #sprache nicht aktiv bedient wird
  if (fokus && aktivKnopf && doc.activeElement !== aktivKnopf && !enthaeltKnoten(buehne.sprache, doc.activeElement)) {
    aktivKnopf.focus?.({ preventScroll: true })
  }

  return { aktiv: aktivKnopf }
}

// Eigene Versalien für das Schild. Grundlinie 100, optischer Überhang
// bei Rundungen 1. Keine Schriftdatei und keine Messung im Browser.
const FILMSCHRIFT = Object.freeze({
  A: [72, 'M0 100L23 0H49L72 100H51L47 79H24L20 100ZM27 62H44L36 20Z'],
  B: [63, 'M0 0H33Q61 0 61 24V28Q61 42 48 48Q63 52 63 70V74Q63 100 34 100H0ZM20 16V41H30Q41 41 41 30V27Q41 16 30 16ZM20 57V84H31Q43 84 43 72V69Q43 57 31 57Z'],
  C: [64, 'M64 39H44V29Q44 16 32 16Q20 16 20 30V70Q20 84 32 84Q44 84 44 71V58H64V70Q64 101 32 101Q0 101 0 68V32Q0 -1 32 -1Q64 -1 64 30Z'],
  D: [65, 'M0 0H32Q65 0 65 32V68Q65 100 32 100H0ZM20 17V83H31Q45 83 45 68V32Q45 17 31 17Z'],
  E: [55, 'M0 0H55V17H20V41H51V58H20V83H55V100H0Z'],
  F: [54, 'M0 0H54V17H20V43H50V60H20V100H0Z'],
  G: [66, 'M66 33H46V30Q46 16 33 16Q20 16 20 32V68Q20 84 33 84Q46 84 46 70V61H32V45H66V71Q66 101 33 101Q0 101 0 68V32Q0 -1 33 -1Q66 -1 66 29Z'],
  H: [66, 'M0 0H20V40H46V0H66V100H46V58H20V100H0Z'],
  I: [20, 'M0 0H20V100H0Z'],
  K: [68, 'M0 0H20V42L45 0H67L40 44L68 100H45L27 62L20 73V100H0Z'],
  L: [51, 'M0 0H20V83H51V100H0Z'],
  M: [84, 'M0 100V0H28L42 61L56 0H84V100H66V33L51 100H33L18 33V100Z'],
  N: [68, 'M0 0H21L49 61V0H68V100H47L19 39V100H0Z'],
  O: [67, 'M0 32Q0 -1 33.5 -1Q67 -1 67 32V68Q67 101 33.5 101Q0 101 0 68ZM20 32V68Q20 84 33.5 84Q47 84 47 68V32Q47 16 33.5 16Q20 16 20 32Z'],
  P: [62, 'M0 0H31Q62 0 62 29V36Q62 65 31 65H20V100H0ZM20 17V48H31Q42 48 42 35V30Q42 17 31 17Z'],
  R: [66, 'M0 0H32Q63 0 63 29V34Q63 53 49 59L66 100H44L30 63H20V100H0ZM20 17V46H31Q43 46 43 34V29Q43 17 31 17Z'],
  S: [62, 'M0 68H20V72Q20 85 32 85Q42 85 42 74Q42 66 33 61L17 52Q1 43 1 26Q1 -1 31 -1Q61 -1 61 27V31H41V27Q41 15 31 15Q21 15 21 25Q21 32 30 37L46 46Q62 55 62 73Q62 101 31 101Q0 101 0 72Z'],
  T: [60, 'M0 0H60V18H40V100H20V18H0Z'],
  U: [66, 'M0 0H20V69Q20 84 33 84Q46 84 46 69V0H66V69Q66 101 33 101Q0 101 0 69Z'],
  W: [98, 'M0 0H20L30 70L40 0H58L68 70L78 0H98L81 100H57L49 43L41 100H17Z'],
  Y: [68, 'M0 0H21L34 40L47 0H68L44 62V100H24V62Z'],
  Z: [61, 'M0 0H61V16L23 83H61V100H0V84L38 17H0Z'],
  '-': [36, 'M0 43H36V59H0Z'],
  ' ': [22, '']
})

const FILMPAARE = Object.freeze({ TA:-6, AT:-6, WA:-4, RT:-3, KA:-4, RA:-2, PA:-4, GA:-2, TE:-1, 'E-':2, '-H':2 })

// Pro Schriftzug ein Pfad mit mehreren Unterpfaden wäre beim Korrigieren
// der Laufweite unhandlich. Die Buchstaben bleiben einzeln gesetzt.
function filmwort(doc, wort, abstand) {
  const block = doc.createElementNS(SVG_NS, 'g')
  let breite = 0, vor = ''
  for (const k of wort) {
    if (vor) breite += abstand + (FILMPAARE[vor + k] ?? 0)
    const [mass, d] = FILMSCHRIFT[k]
    if (d) {
      const pfad = doc.createElementNS(SVG_NS, 'path')
      pfad.setAttribute('d', d)
      pfad.setAttribute('transform', 'translate(' + breite + ' 0)')
      block.append(pfad)
    }
    breite += mass
    vor = k
  }
  return { block, breite }
}

function saalname(doc, stadt, name) {
  const ort = name.toUpperCase(), stadtwort = stadt.toUpperCase()
  if (!ort || !stadtwort || [...ort + stadtwort].some(k => !FILMSCHRIFT[k]))
    return saalnameStandard(doc, stadt, name)
  const schild = el(doc, 'span', 'plakat-schild')
  schild.append(el(doc, 'span', 'sr-nur', stadt + ' · ' + name))
  const svg = doc.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('class', 'plakat-metall film-blech')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  svg.setAttribute('fill-rule', 'evenodd')
  const gross = filmwort(doc, ort, ort.length > 9 ? 7 : 9)
  const klein = filmwort(doc, stadtwort, 23)
  // Berlin läuft an der linken Kante von der Grundlinie bis zur Oberkante.
  const faktor = Math.min(.25, 100 / klein.breite)
  const steg = 100 * faktor + 16
  klein.block.setAttribute('transform', 'translate(0 100) rotate(-90) scale(' + faktor + ')')
  klein.block.setAttribute('class', 'film-stadt')
  gross.block.setAttribute('transform', 'translate(' + steg + ' 0)')
  svg.setAttribute('viewBox', '-2 -3 ' + (steg + gross.breite + 4) + ' 106')
  svg.append(klein.block, gross.block)
  schild.append(svg)
  return schild
}

// Eingehängt am Ende von renderPlakat. Alle Aktionen und die einzige
// Fokusentscheidung bleiben beim vorhandenen Menü.
function innenTitel(m, titelMap, wort) {
  if (!m.weg?.length) return wort
  switch (m.seite) {
    case 'spieler': case 'neu': case 'umbenennen': case 'frage':
    case 'bedienung': case 'finger': case 'runde':
      return titelMap[m.seite] || wort
    default: return wort
  }
}

function innenWeg(b, m, u, titelMap, titel, aktiv, sichtbar) {
  const seite = m.seite
  const vorher = seite==='ort' && m.frei2944===true ? 'start' : Array.isArray(m.weg) ? m.weg.at(-1)?.seite : null
  const feld = b._zustand
  if (seite === 'start' || !vorher) {
    if (feld.bereich) {
      feld.bereich.hidden = true
      feld.bereich.textContent = ''
    }
    return
  }

  // Der Pfeil bezeichnet das echte Ziel von Escape. Die aktuelle Rubrik
  // steht daneben, wenn der große Titel bereits der Auswahl gehört.
  const ziel = vorher === 'start' ? u.t('soundcheck.zurueck')
    : '← ' + (titelMap[vorher] || u.t('aktion.zurueck'))
  const links = b.kopf.firstElementChild
  links.textContent = ziel
  const zurueck = u.t('fuss.escZurueck') + ' · ' + ziel.slice(2)
  links.setAttribute('aria-keyshortcuts', 'Escape')
  links.setAttribute('aria-label', zurueck)
  const esc = b.fuss.firstElementChild
  esc.setAttribute('aria-keyshortcuts', 'Escape')
  esc.setAttribute('aria-label', zurueck)
  const rubrik = titelMap[seite]
  if (!feld.bereich) {
    feld.bereich = el(b.doc, 'span', 'innen-bereich')
    b.kopf.append(feld.bereich)
  }
  feld.bereich.hidden = !rubrik || rubrik === titel
  feld.bereich.textContent = rubrik || ''

  // Laufnummern bilden eine schmale Spalte. Die getippte Auswahl behält
  // ihren Markierungsbereich und der Inhalt jedes Schalters bleibt gleich.
  if (['karriere', 'comic', 'zahlen'].includes(seite)) {
    for (const { nameSpan } of feld.zeilen) {
      if (nameSpan.firstElementChild) continue
      const teile = /^(\d{1,2}  )(.+)$/.exec(nameSpan.textContent)
      if (!teile) continue
      nameSpan.replaceChildren(el(b.doc, 'span', 'innen-nummer', teile[1]), b.doc.createTextNode(teile[2]))
    }
  }

  // Der Eintrag selbst zeigt den Wert. Die Zeile am Foto erklärt ihn.
  // F9 setzt eine bereits bestätigte Lichtwahl voraus.
  if (seite === 'einstellungen') {
    b.pultuhr.hidden = true
    if (m.f.id === 'licht' && !m.stand.lichtGewaehlt) {
      b.kontext.textContent = u.t('einstellungen.hintLicht')
      b.zusatz.hidden = true
    }
  } else if (['spieler', 'neu', 'umbenennen', 'frage', 'hilfe', 'bedienung', 'buch'].includes(seite)) {
    b.pultuhr.hidden = true
  } else if (seite === 'eintrag' && aktiv?.getAttribute('aria-disabled') !== 'true') {
    b.pultuhr.hidden = true
  }
  if (seite === 'bedienung' || (!sichtbar.length && (seite === 'buch' || seite === 'eintrag'))) {
    const rechts = b.fuss.children[1]
    if (rechts?.was?.taste === 'Enter') rechts.textContent = u.t('aktion.zurueck') + ' ↵'
  }
}
