/**
 * Die Einladungen gehören zum Spieler. Sie bleiben beim erneuten Besuch
 * eines Clubs und nach einem Wechsel der Tastenbelegung erhalten.
 * Ein Set kennt keine Mindestgeschwindigkeit. Nur echte, hörbare
 * Anschläge am Pult zählen, eine Pause setzt die Hand nicht zurück.
 */
import { koennen, notiere, lernziel, unsicher, validiereKoennen } from './koennen.js'
import { nachtbuch, istNachtbuch } from './nachtbuch.js'
import { Auftrittsabend, istAuftrittsabend, kopiereAbend } from './auftrittsabend.js'
import { PHRASE, neuerRuf, istRuf, kopiereRuf, rufVeraltet, belegt, beginneRuf, griffe, schliesseRuf } from './ruf.js'
export { PHRASE }

// Die alten Trefferziele dienen noch der Prüfung früherer Spielstände.
// Für einen neuen Clubtitel zählen die belegten Sets auf allen Floors.
const CLUBZIEL = 3
const abende = [
  ['barn', 'Hinter der Scheune', '', 35, 'Behind the Barn'],
  ['elise-indoor', 'Elise Indoor', 'Elise', 95],
  ['elise-yard', 'Elise Yard', 'Elise', 70],
  ['waterbridge', 'Waterbridge', 'Waterbridge', 120],
  ['globe', 'Globe', 'Trezor', 240],
  ['trezor', 'Trezor', 'Trezor', 220],
  ['rombus', 'Rombus', 'RZO', 180],
  ['housegarden', 'House Garden', 'Fantastiphos', 160],
  ['kstreet', 'K-Street', 'Fantastiphos', 145],
  ['kisskat', 'KissKat', 'KissKat', 195],
  ['berghall', 'Berghall', 'Berghall', 265],
  ['sunrise', 'Sunrise', 'Berghall', 290]
]
export const ROUTE = Object.freeze(abende.map(([raum, name, club, ziel, nameEn], nr) =>
  Object.freeze({ raum, name, ...(nameEn ? { nameEn } : {}), club, ziel, nr, adresse: '/?auftritt=' + raum })))
export const CLUBS = Object.freeze([...new Set(ROUTE.map(v => v.club).filter(Boolean))])
export const ort = raum => ROUTE.find(v => v.raum === raum)
// Vor route:2 galt diese Reihenfolge. Eine alte Einladung galt einem
// konkreten Raum, auch wenn dort noch nie gespielt wurde. Bis zu diesem
// Namen bleibt die frühere Reihenfolge bestehen. Danach kommen genau die
// noch fehlenden Räume in der neuen Reihenfolge. Die Lernziele folgen
// der persönlichen Stufe.
const damals = ['barn', 'elise-yard', 'elise-indoor', 'waterbridge', 'kstreet',
  'housegarden', 'rombus', 'kisskat', 'trezor', 'globe', 'berghall', 'sunrise']
const nachNamen = namen => namen.map((raum, nr) => ({ ...ort(raum), nr }))
const frueher = nachNamen(damals)
const strecken = new Map(damals.slice(1).map(raum => {
  const alt = damals.slice(0, damals.indexOf(raum) + 1)
  const rest = ROUTE.map(v => v.raum).filter(r => !alt.includes(r))
  return [raum, nachNamen([...alt, ...rest])]
}))
const strecke = k => k?.route === 2 ? strecken.get(k.vorroute) ?? ROUTE : frueher
const stufe = v => v?.stufe ?? v?.nr
const helfenIn = plus => plus === 1 ? 'barn' : plus === 2 ? 'elise-indoor' : ''

const anzahl = n => Number.isSafeInteger(n) && n > 0 ? Math.min(n, 10000000) : 0
const sauber = () => ({ treffer: 0, drops: 0, fenster: '', sicher: false })
const gespielt = s => s?.treffer >= PHRASE && s.wechsel === true
// Wer das nächste Lernziel mitbringt, spielt im neuen Raum erst eine Zeile.
// Barn hat Minas Einstieg, Berghall die drei Texte der Generalprobe.
export const erstImRaum = (ort, ziel, hand) => ort.nr > 0 && ort.nr < 10 && !ort.wechsel &&
  stufe(ziel) === stufe(ort) + 1 && (ziel.lernziel.erreicht || !!hand && lernziel(hand, stufe(ziel)).erreicht)

function wechselZaehlt(ort, ziel, hand, regie) {
  if (!regie || !ort.nr) return true
  const z = regie.schreiben?.zeile
  if (z?.fingerprobe && !z.gemischt && !z.trezor) return false
  if (!erstImRaum(ort, ziel, hand)) return true
  // Regie zählt fertige Zeilen pro Moment und speichert beides beim Pausieren.
  return regie.moment !== 'einlass' && (regie.moment !== 'ankommen' || regie.zeilen > 0)
}

const setGespielt = (s, v) => s.treffer >= v.ziel && s.drops > 0
const basis = ['treffer', 'drops', 'fenster', 'sicher']
const buchstabe = z => typeof z === 'string' && /^[a-zäöüß]$/.test(z)
const gut = s => s.fenster.length === 60 && s.fenster.split('0').length <= 7
const frueherQualifiziert = (s, v) => gespielt(s) && setGespielt(s, v) && s.sicher
const bewahrt = (s, v, alt, ruf, nummern) => {
  const treffer = anzahl(s.treffer)
  // Nach dem ersten sicheren Fenster bleibt genau dieser Beleg stehen.
  const fenster = v.club && typeof s.fenster === 'string' && /^[01]{0,60}$/.test(s.fenster) &&
    s.fenster.split('1').length - 1 <= treffer ? s.fenster : ''
  const b = { treffer, drops: treffer ? anzahl(s.drops) : 0, fenster, sicher: gut({ fenster }) }
  if (treffer >= 6 && (s.szene === 1 || s.szene === 2)) {
    b.szene = s.szene
    if (s.szeneBeginn === null || Number.isSafeInteger(s.szeneBeginn) && s.szeneBeginn >= 0)
      b.szeneBeginn = s.szeneBeginn
  }
  if (treffer >= 12 && v.raum === 'elise-yard' && s.wiedersehen === true) b.wiedersehen = true
  if (treffer >= 2 && s.wechsel === true || alt && setGespielt(b, v)) b.wechsel = true
  else if (treffer && buchstabe(s.vorher)) b.vorher = s.vorher
  // Einladungen und Trefferfenster belegen keinen vollständigen Abend.
  // Aufsteigende Buchungen je Floor, nie dieselbe in zwei Räumen.
  const a = s.beifall
  if (v.club && Array.isArray(a) && a.length >= 1 && a.length <= CLUBZIEL &&
      treffer >= 2 * PHRASE * a.length &&
      Array.from(a).every((n, i) => belegt(ruf, v.raum, n) && !nummern.has(n) && (!i || a[i - 1] < n))) {
    b.beifall = a.slice()
    for (const n of a) nummern.add(n)
    // Frühere Titel bleiben auch nach einem dritten Set belegbar.
    if (a.length >= 2 && s.ausgezeichnet === true && frueherQualifiziert(b, v)) b.ausgezeichnet = true
  }
  return b
}

/** Ein beschädigter Eintrag öffnet keine späteren Räume. */
export function laufbahn(roh) {
  const neu = roh?.route === 2
  const bekannt = roh?.vorroute === undefined || neu && strecken.has(roh.vorroute)
  const gespeichert = roh?.v === 1 && bekannt && (neu || roh.route === undefined) ? roh : null
  const weg = strecke(gespeichert)
  const alt = gespeichert && gespeichert.koennen === undefined
  const hand = koennen(gespeichert?.koennen), buch = nachtbuch(gespeichert?.buch)
  const schritt = gespeichert?.ruf?.plus
  const stimmig = schritt === undefined || neu && buch.wahl[3] === 0 &&
    (!helfenIn(schritt) || !gespeichert.besuche?.waterbridge)
  const ruf = !gespeichert || !neu && gespeichert.ruf === undefined ? null
    : stimmig && istRuf(gespeichert.ruf, weg) ? kopiereRuf(gespeichert.ruf) : neuerRuf(0)
  const besuche = {}, nummern = new Set()
  let letzter = 'barn', vormals = 0
  for (const v of weg) {
    if (ruf && v.nr > ruf.bis) break
    const s = gespeichert?.besuche?.[v.raum]
    if (!s || typeof s !== 'object' || Array.isArray(s)) break
    const besuch = bewahrt(s, v, alt, neu ? ruf : null, nummern)
    if (v.nr) {
      const davor = weg[v.nr - 1], b = besuche[davor.raum]
      if (!gespielt(b)) break
      // Nur bereits besuchte Räume der lückenlosen alten Route bleiben
      // ohne neuen Tastennachweis offen. Die nächste Einladung braucht ihn.
      const uebernommen = alt || Number.isInteger(gespeichert.vormals) && v.nr <= gespeichert.vormals
      if (v.nr === vormals + 1 && uebernommen && setGespielt(b, davor) &&
          basis.every(f => s[f] === besuch[f] && gespeichert.besuche[davor.raum][f] === b[f])) vormals++
      else if (!lernziel(hand, v.nr).erreicht) break
    }
    letzter = v.raum
    besuche[v.raum] = besuch
  }
  // Nur die alte Fassung ohne Ruf durfte allein mit Können und Phrase
  // einladen. Diese Grenze vor dem Sortieren genau einmal feststellen.
  const nr = weg.findIndex(v => v.raum === letzter), nach = weg[nr + 1]
  const zusage = nach && gespielt(besuche[letzter]) && lernziel(hand, nach.nr).erreicht
  const bis = nr + Number(!!zusage)
  const stand = ruf ?? neuerRuf(bis)
  stand.bis = Math.min(stand.bis, bis)
  if (!gespielt(besuche[weg[stand.bis].raum])) stand.gut = false
  if (!stand.bis && !stand.barn) stand.gut = false
  if (!gespielt(besuche.barn)) delete stand.barn
  if (stand.lauf && !besuche[stand.lauf.raum]) delete stand.lauf
  if (stand.bis < 3 || !stand.lauf) delete stand.plus
  const vorroute = neu ? gespeichert?.vorroute : stand.bis >= 1 ? weg[stand.bis].raum : undefined
  const aktiv = ort(gespeichert?.aktiv) && besuche[gespeichert.aktiv] ? gespeichert.aktiv : letzter
  const folge = gespeichert?.folge
  return { v: 1, aktiv, besuche, koennen: hand, buch, ...(vormals ? { vormals } : {}),
    route: 2, ruf: stand, ...(vorroute ? { vorroute } : {}),
    ...(istAuftrittsabend(gespeichert?.abend) ? { abend: kopiereAbend(gespeichert.abend) } : {}),
    ...(Number.isSafeInteger(folge) && folge > 0 ? { folge } : {}) }
}

/** Auf der Platte nur vollständige Einträge annehmen. Bei einem Fehler
 * darf der Server noch die letzte gute Kopie heranziehen. */
export function istLaufbahn(o) {
  if (o?.v !== 1 || !o.besuche || typeof o.besuche !== 'object' || Array.isArray(o.besuche)) return false
  if (o.route !== undefined && (o.route !== 2 || !o.ruf)) return false
  if (o.vorroute !== undefined && (o.route !== 2 || !strecken.has(o.vorroute) ||
      damals.indexOf(o.vorroute) > o.ruf.bis)) return false
  const weg = strecke(o)
  if (o.abend !== undefined && !istAuftrittsabend(o.abend)) return false
  if (o.koennen !== undefined && !validiereKoennen(o.koennen) || o.buch !== undefined && !istNachtbuch(o.buch)) return false
  const k = laufbahn(o)
  if (o.ruf !== undefined && (!o.koennen || !istRuf(o.ruf, weg) || k.ruf.bis !== o.ruf.bis ||
      k.ruf.plus !== o.ruf.plus || k.ruf.gut !== o.ruf.gut || k.ruf.barn !== o.ruf.barn ||
      !!k.ruf.lauf !== !!o.ruf.lauf)) return false
  if (o.koennen !== undefined && k.vormals !== o.vormals) return false
  // Ein alter Menüstand konnte auch schon auf die erste unbesuchte
  // Einladung zeigen. Den Stand annehmen, den neuen Eintritt separat prüfen.
  const letzter = weg.find(v => v.raum === k.aktiv)
  const alteWahl = o.koennen === undefined && k.besuche[k.aktiv] && setGespielt(k.besuche[k.aktiv], letzter) &&
    weg[letzter.nr + 1]?.raum === o.aktiv && typeof o.aktiv === 'string'
  if (k.aktiv !== o.aktiv && !alteWahl || k.folge !== o.folge || Object.keys(k.besuche).length !== Object.keys(o.besuche).length) return false
  const felder = o.koennen === undefined ? [...basis, 'szeneBeginn'] :
    [...basis, 'wechsel', 'vorher', 'szene', 'szeneBeginn', 'wiedersehen']
  return Object.entries(k.besuche).every(([raum, s]) => {
    const b = o.besuche[raum]
    // bewahrt übernimmt die Liste nur vollständig oder gar nicht.
    return (s.beifall === undefined) === (b.beifall === undefined) &&
      s.ausgezeichnet === b.ausgezeichnet && felder.every(feld => s[feld] === b[feld])
  })
}

/** Auch ein Fehler ohne Treffer verändert die letzten 60 Anschläge.
 * Ein verspäteter Schreibauftrag darf diese Reihenfolge nicht umkehren. */
export function aelter(neu, alt) {
  // Ein später eintreffendes altes Fenster darf die einmal festgelegte
  // Strecke weder entfernen noch mit derselben Zahl einem anderen Raum geben.
  if (alt.route === 2 && neu.route !== 2) return true
  const vorher = neu.route === 2 && alt.route !== 2 ? laufbahn(alt) : alt
  if (neu.vorroute !== vorher.vorroute || rufVeraltet(neu.ruf, vorher.ruf)) return true
  if ((neu.abend?.nr ?? 0) < (alt.abend?.nr ?? 0)) return true
  // Alte 60er-Fenster vor dem vollständigen Alphabet zählen bei der
  // Migration nicht als Generalproben. Die Umstellung darf speichern.
  if (alt.koennen && (!neu.koennen || neu.koennen.v < alt.koennen.v ||
      neu.koennen.abschnitte < koennen(alt.koennen).abschnitte ||
      neu.koennen.bewahrt < alt.koennen.bewahrt || alt.koennen.wort && !neu.koennen.wort ||
      alt.koennen.best.some((n, i) => neu.koennen.best[i] < n))) return true
  if (alt.buch && (!neu.buch || Object.entries(alt.buch.wahl).some(([nr, w]) => neu.buch.wahl[nr] !== w) ||
      Object.entries(alt.buch.besuche).some(([raum, b]) => (neu.buch.besuche[raum]?.punkte ?? -1) < b.punkte))) return true
  if ((neu.vormals ?? 0) < (alt.vormals ?? 0)) return true
  return (neu.folge ?? 0) < (alt.folge ?? 0) || Object.entries(alt.besuche).some(([raum, s]) => {
    const n = neu.besuche[raum]
    if (s.ausgezeichnet && !n?.ausgezeichnet ||
        s.beifall?.some((beginn, i) => n?.beifall?.[i] !== beginn)) return true
    if (s.szeneBeginn !== undefined && n?.szeneBeginn === undefined) return true
    if (s.szeneBeginn != null && (n.szeneBeginn == null || n.szeneBeginn < s.szeneBeginn ||
        n.szeneBeginn === s.szeneBeginn && n.szene !== s.szene)) return true
    return !n || n.treffer < s.treffer || n.drops < s.drops || s.sicher && !n.sicher || s.wechsel && !n.wechsel || s.wiedersehen && !n.wiedersehen
  })
}

export function karte(roh, sprache = 'de', layout) {
  const stand = laufbahn(roh), weg = strecke(stand)
  const { besuche, aktiv, ruf, koennen: hand, buch, vormals = 0 } = stand
  // Die neue Tastatur bestimmt schon die nächste Übung. Für Einladungen
  // zählt weiterhin ausschließlich der tatsächlich gespielte Stand.
  const vorschau = layout !== hand.layout && (layout === 'de' || layout === 'us')
    ? { ...hand, layout, anfang: false } : hand
  // Die Wiese behält ihre eigene Zählung und vergibt keinen Clubtitel.
  const barn = ruf.bis > 0 || ruf.gut ? 2 : ruf.barn ? 1 : 0
  const plus = ruf.plus ?? 0, einsatz = helfenIn(plus)
  let davorGespielt = true
  const reise = weg.map(v => {
    const s = besuche[v.raum] ?? sauber()
    let ziel = lernziel(hand, v.nr, sprache)
    const offen = davorGespielt && (v.nr <= vormals || ziel.erreicht) && v.nr <= ruf.bis &&
      !(einsatz && v.raum === 'waterbridge')
    if (vorschau !== hand && !ziel.erreicht) {
      const neu = lernziel(vorschau, v.nr, sprache)
      // Das andere Tastenpaar saß schon. Erst nach einem echten Treffer
      // darf der Wechsel eine Einladung auslösen.
      if (neu.erreicht) {
        const ueben = unsicher(vorschau)
        const wechsel = layout === 'us' ? 'QWERTY' : 'QWERTZ'
        const tipp = sprache === 'en' ? 'Hit any prompt on your first try.' : 'Eine angezeigte Taste auf Anhieb treffen.'
        ziel = { ...ziel, ueben, hinweis: wechsel + ' · ' + tipp }
      } else ziel = neu
    }
    davorGespielt = offen && gespielt(s)
    return { ...ort(v.raum), stufe: v.nr, offen, lernziel: ziel, gespielt: davorGespielt, besucht: !!besuche[v.raum],
      treffer: s.treffer, wechsel: !!s.wechsel, drops: s.drops, sicher: s.sicher,
      sets: v.club ? s.beifall?.length ?? 0 : barn,
      clubSets: 0, clubOffen: [], gemeistert: false }
  })
  // UI und Comic indizieren immer nach aktueller Raumnummer. Nur die
  // gespeicherte Stufe zählt die persönlich erarbeiteten Einladungen.
  const orte = reise.slice().sort((a, b) => a.nr - b.nr)
  const resident = CLUBS.filter(club => {
    const floors = orte.filter(v => v.club === club)
    const clubSets = Math.min(CLUBZIEL, floors.reduce((summe, v) => summe + v.sets, 0))
    const clubOffen = floors.filter(v => !v.sets).map(v => v.raum)
    // Ein früherer Einraumtitel mit zwei Sets bleibt erhalten. Der
    // Raumzähler zeigt weiter die tatsächlich belegten Buchungen.
    const gemeistert = !clubOffen.length && (clubSets === CLUBZIEL ||
      floors.every(v => besuche[v.raum]?.ausgezeichnet === true))
    for (const v of floors) Object.assign(v, { clubSets, clubOffen: clubOffen.slice(), gemeistert })
    return gemeistert
  })
  const alleResident = resident.length === CLUBS.length
  const fertig = orte.some(v => v.raum === 'sunrise' && v.offen && v.sets > 0)
  const letzter = reise.findLast(o => o.offen)
  const naechster = einsatz ? orte.find(o => o.raum === einsatz)
    : !fertig ? letzter
    : orte.find(o => o.offen && o.club && !o.gemeistert && (!o.clubOffen.length || !o.sets)) ?? letzter
  return { aktiv, orte, plus, barn, zweiterBarn: barn === 1,
    ruf: { ...ruf, bis: letzter.nr }, resident, alleResident, fertig, naechster, begonnen: !!besuche.barn, buch, koennen: vorschau }
}

// Die erste Begegnung liegt auf der Treppe nach dem Trezor. Auch eine
// alte Route mit Rombus vor Trezor darf die Bookerin dort nicht vorziehen.
// Nur im laufenden Kapitel 09 steht sie zusätzlich rechts im KissKat.
export function verasAbend(lauf, auftritt, geschichte) {
  const ort = id => lauf.orte.find(v => v.raum === id)
  const trezor = ort('trezor')
  if (!trezor?.gespielt || !trezor.sets) return 'vorTreppe'
  const wahl = lauf.buch.wahl
  if (auftritt === 'kisskat' && !geschichte?.ueben && !geschichte?.warm &&
      ort('kisskat')?.offen && !ort('berghall')?.offen &&
      (wahl[7] === 0 || wahl[7] === 1) && wahl[10] == null) return 'kisskat'
  return null
}

/** Liefert Nachrichten nur beim ersten Erreichen eines Meilensteins. */
export class Karriere {
  constructor(roh, raum, melde = () => {}) {
    this.daten = laufbahn(roh)
    const { orte, zweiterBarn } = karte(this.daten)
    this.zweiterBarn = zweiterBarn
    const v = orte.find(x => x.raum === raum)
    if (!v?.offen) throw new RangeError('Hier fehlt noch die Einladung.')
    this.ort = v
    this.daten.folge = (this.daten.folge ?? 0) + 1
    this.daten.aktiv = raum
    this.s = this.daten.besuche[raum] ??= sauber()
    this.melde = melde
    // Eine bereits erlernte Einladung bleibt hinter Minas beiden Sets
    // verborgen. Das folgende Lernziel bleibt auch nach F5 dasselbe.
    this.ziel = orte.find(x => !x.offen && x.stufe > this.daten.ruf.bis)
    this.gemeistert = v.gemeistert
  }
  /** Vor der Handruhe nur im Kampagnenauftritt aufrufen. */
  auftritt(o) {
    if (!this.tour) {
      this.tour = new Auftrittsabend(this.daten.abend, this.ort.raum, o)
      this.sprache = o.sprache
      this.fortgesetzt = !!o.wieder
      this.set = beginneRuf(this.daten.ruf, this.ort.raum, o)
      this.ueben = o.ueben === true || !!o.wieder && this.set?.lauf.ueben === true
      if (this.set && this.ueben) this.set.lauf.ueben = true
    }
    return this.tour
  }
  get plus() { return this.daten.ruf.plus ?? 0 }
  /** Nur die aktuelle Entscheidung am ersten Pult nach dem Angebot zählt.
   * Eine Wahl im Buch einer früheren Fassung ist keine neue Zusage. */
  hilfMina() {
    const { ruf, buch, besuche } = this.daten
    if (this.ort.raum !== 'barn' || !this.set || this.set.lauf.beendet ||
        this.fortgesetzt || this.ueben || ruf.bis !== 3 || besuche.waterbridge ||
        this.plus || Object.hasOwn(buch.wahl, 3)) return false
    buch.wahl[3] = 0
    ruf.plus = 1
    this.daten.folge++
    return true
  }
  stand() {
    const daten = laufbahn(this.daten)
    const abend = this.tour?.stand()
    if (abend) daten.abend = abend
    return daten
  }
  anschlag(e, regie) {
    // Ein Klick kann die Zeile weiterschieben. Danach gehören die beiden
    // Tastaturanschläge links und rechts davon nicht mehr direkt zusammen.
    if (e?.maustaste) {
      if (e.richtig && (this.daten.koennen.anfang || this.s.vorher)) {
        notiere(this.daten.koennen, null)
        delete this.s.vorher
        this.daten.folge++
      }
      return
    }
    // Schreiben dämpft den Ton auch beim ersten Fehlgriff an einer neuen
    // Stelle, wenn die vorige erst kurz zurückliegt. Für die Hand ist es
    // trotzdem ein eigener Versuch. Stille Nachträge bleiben ungewertet.
    if (e?.still && e.richtig === false && e.erster === true && !e.geschenkt) e = { ...e, still: false }
    // Ein geschenkter zweiter Buchstabe unterbricht einen Wortnachweis.
    // Auch diese Änderung braucht eine eigene Reihenfolge beim Speichern.
    const hand = this.daten.koennen, anfang = hand.anfang
    if (e?.code === 'Enter' || e?.code === 'NumpadEnter') {
      const uebung895 = regie?.schreiben?.zeile
      const daumen855 = (uebung895?.grundkurs ||
        (uebung895?.barnRueckkehr === true && uebung895.anzeige?.[e.pos] === '␣') ||
        (uebung895?.probe === true && !uebung895.klopfen && e.pos === uebung895.text.length - 1) ||
        (regie?.schreiben?.zeile?.gemischt === true && e.gemischt === true)) &&
        e.soll === ' ' && e.zeichen === '↵' &&
        e.richtig === false && e.erster === true && !e.still && !e.geschenkt && !e.repeat
      notiere(hand, daumen855 ? { ...e, layout: hand.layout } : null)
      delete this.s.vorher
      this.daten.folge++
      return
    }
    const wechsel = e?.layout && e.layout !== hand.layout
    const treffer = e?.richtig && e.erster !== false && !['Enter', 'NumpadEnter'].includes(e.code)
    notiere(hand, wechsel && !treffer ? { ...e, layout: hand.layout } : e)
    if (!e || e.still || e.geschenkt || typeof e.richtig !== 'boolean' ||
        typeof e.soll !== 'string' || e.soll.length !== 1 || e.richtig && e.zeichen !== e.soll) {
      if (anfang !== hand.anfang) this.daten.folge++
      return
    }
    const s = this.s
    this.daten.folge++
    griffe(this.set, e, regie)
    if (e.richtig) s.treffer = anzahl(s.treffer + 1)
    if (!s.wechsel) {
      const z = e.soll.toLowerCase()
      if (e.richtig && buchstabe(z) && wechselZaehlt(this.ort, this.ziel, hand, regie)) {
        if (s.vorher && s.vorher !== z) { s.wechsel = true; delete s.vorher }
        else s.vorher = z
      } else delete s.vorher
    }
    if (this.ort.club && !s.sicher) {
      s.fenster = (s.fenster + (e.richtig ? '1' : '0')).slice(-60)
      s.sicher = gut(s)
    }
    // Der Ruf gehört zur bereits vollendeten Nacht. Eine gezielte Übung
    // schließt nur noch das Lernziel ab. Die Bühne bleibt dieselbe.
    const z = regie?.schreiben?.zeile, r = this.daten.ruf, ziel = this.ziel
    if (r.gut && stufe(ziel) === r.bis + 1 && this.ueben && this.set && !this.set.lauf.beendet &&
        e.richtig && regie?.moment === 'einlass' && z?.fingerprobe && !z.warm && !z.trezor && !z.bseite &&
        lernziel(this.daten.koennen, stufe(ziel)).erreicht) {
      r.bis = stufe(ziel)
      r.gut = false
      this.ziel = null
      this.melde({ einladung: ziel.name, resident: '', fertig: karte(this.daten).fertig, schluss: false,
        lernziel: null, ruf: true, hinweis: '', ueben: '', ziel: ziel.raum, nachgeholt: true })
    }
  }
  moment(e) {
    if (e?.nach !== 'drop' || e.von === 'drop' || e.fortsetzen || (e.raum && e.raum !== this.ort.raum)) return
    if (!this.s.treffer) return
    this.daten.folge++
    this.s.drops = anzahl(this.s.drops + 1)
  }
  // Auch nach dem Titel bleiben die ersten drei Belege je Floor erhalten.
  // Geschichte und Clubtitel können mit demselben Applaus zusammenfallen.
  #erfolge(bild = karte(this.daten)) {
    const resident = !this.gemeistert && bild.resident.includes(this.ort.club) ? this.ort.club : ''
    if (resident) this.gemeistert = true
    const schluss = this.ort.raum === 'sunrise' && !this.ort.sets && bild.fertig
    return { resident, fertig: bild.fertig, schluss }
  }
  /** Einziges Finale pro Auftritt, vor dem letzten sicheren Stand. */
  abschluss(beleg) {
    const ende = schliesseRuf(this.set, beleg)
    if (!ende) return null
    this.daten.folge++
    const r = this.daten.ruf, ziel = this.ziel
    const voll = !this.ueben && ende.regulaer && ende.phrasen >= 2
    if (voll && this.ort.club) {
      const a = this.s.beifall ??= []
      if (a.length < CLUBZIEL) a.push(beleg.beginn)
    }
    const sprache = this.sprache === 'en' ? 'en' : 'de'
    const t = (de, en) => sprache === 'en' ? en : de
    // Die Einladung bleibt intern beim alten Stand. Erst zwei eigene
    // normale Auftritte machen sie wieder sichtbar. Die Uhr und die
    // Phrasen stammen ausschließlich aus der aktuellen Buchung.
    const vollerAbend = () => !ende.regulaer
      ? t('Spiele bis zum letzten Ton und zum Applaus.', 'Play through the last note and the applause.')
      : t('Triff in zwei Dritteln des Sets je 12 Buchstaben auf Anhieb. Wechsle dabei die Taste.',
        'In two different thirds of the set, hit 12 letters on the first try. Use at least two keys per third.')
    const naechstesSet = ort => ort.raum === 'barn'
      ? t('Spiele das nächste Set hinter der Scheune.', 'Play your next set behind the barn.')
      : t('Spiele das nächste Set in ', 'Play your next set at ') + ort.name + '.'
    const faellig = helfenIn(this.plus)
    if (faellig) {
      const dort = this.ort.raum === faellig
      const gut = dort && voll
      if (gut) r.plus++
      const einladung = r.plus === 3 ? ort('waterbridge').name : ''
      const hinweis = gut ? '' : !dort || this.ueben
        ? naechstesSet(ort(faellig))
        : vollerAbend()
      const meldung = { plus: r.plus, einladung, ...this.#erfolge(), ruf: gut,
        regulaer: ende.regulaer, ziel: helfenIn(r.plus) || 'waterbridge', lernziel: null, ueben: '', hinweis }
      if (einladung || meldung.resident) this.melde(meldung)
      return meldung
    }
    const lernen = ziel && lernziel(this.daten.koennen, stufe(ziel), sprache)
    const dort = stufe(this.ort) === r.bis
    const gut = voll
    // Eine Übung kann den fehlenden Griff nachholen. Wer stattdessen
    // ein weiteres Set spielt, braucht eine eigene Phrase und das Finale.
    // Die erste Zusage gilt noch einmal derselben Wiese. Ein Restgriff
    // aus dem ersten Set, eine Übung am Einlass oder der erneute Empfang
    // desselben Finales bilden keine zweite Nacht.
    if (ziel && dort && gut && gespielt(this.s)) {
      if (!r.bis && !r.barn) {
        r.barn = beleg.beginn
        return { einladung: '', resident: '', fertig: false, schluss: false, regulaer: true, ruf: true,
          zweiterBarn: true, ziel: 'barn', lernziel: null, ueben: '',
          hinweis: t('Mina wartet auf dich. Spiel noch eine Nacht auf der Wiese.',
            'Mina is waiting for you. Play one more night in the meadow.') }
      }
      if (r.bis || beleg.beginn > r.barn) r.gut = true
    }
    const verdient = r.gut && ende.regulaer && ende.phrasen >= 1
    const weiter = ziel && stufe(ziel) === r.bis + 1 && verdient && lernen.erreicht
    const einladung = weiter ? ziel.name : ''
    const fehlt = lernen && !lernen.erreicht ? lernen : null
    let hinweis = fehlt?.hinweis ?? ''
    if (weiter) {
      r.bis = stufe(ziel)
      r.gut = false
      this.ziel = null
    } else if (ziel && !fehlt) {
      hinweis = !dort && !r.gut
        ? naechstesSet(strecke(this.daten)[r.bis])
        : r.gut && ende.regulaer
          ? t('Triff in einem Drittel 12 Buchstaben auf Anhieb. Wechsle dabei die Taste und spiel bis zum Applaus.', 'Hit 12 letters on the first try in one third. Use at least two keys and play through to the applause.')
          : vollerAbend()
    }
    const bild = karte(this.daten)
    const meldung = { einladung, ...this.#erfolge(bild),
      lernziel: fehlt, hinweis, ueben: fehlt?.ueben ?? '', ziel: ziel?.raum ?? (bild.fertig ? '' : bild.naechster.raum),
      ruf: gut || verdient, regulaer: ende.regulaer }
    if (einladung || meldung.resident || meldung.schluss) this.melde(meldung)
    return meldung
  }
}
