/** Die Nachtliste. Ein Druck, ein Schritt, auch nach einer halben Stunde Pause.
 * Die Antworten sind Aufträge an die Tür. Hier laufen weder Ton noch Zeit. */
import { raumliste, abende, raumname, JE_SEITE } from '../kern/raumwechsel.js'
import { karte, laufbahn, CLUBS, PHRASE, erstImRaum } from '../kern/karriere.js'
import { GERUHT, NACH } from '../kern/handruhe.js'
import { aufgabe } from '../kern/nachtbuch.js'
import { unsicher } from '../kern/koennen.js'
import { anfang, spielart } from '../kern/anfang.js'
import { freigabe } from '../kern/freigabe.js'
import {
  normalisiereSprache, text, datumText, prozentText, fingerText,
  sperrHinweis, startBefehl, abendTreffer, frageAntwort, kurzWort
} from './sprache.js'

const z = (id, text, info = '', raum, adresse, gesperrt = false) =>
  gesperrt ? { id, text, info, raum, adresse, gesperrt: true } : { id, text, info, raum, adresse }
const normal = t => t.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de')
const ERLAUBT_ZEICHEN = /^[\p{L}\p{M}\p{N} .'-]$/u
const MAX_NAME = 24
export function bereinigeName(roh) {
  const n = String(roh ?? '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '')
    .replace(/(^|[^\p{L}\p{M}])\p{M}+/gu, '$1')
    .replace(/\s+/g, ' ')
    .trim()
  return [...n].slice(0, MAX_NAME).join('').trim()
}
export const kurz = kurzWort
export const trifft = (text, wort) => {
  const such = kurz(wort)
  if (!such || !kurz(text).startsWith(such)) return 0
  let i = 1
  while (i < text.length && kurz(text.slice(0, i)).length < such.length) i++
  return i
}
const start = () => ({ seite: 'start', id: 'weiter', wort: '' })

function nachholen2467(k, zu, s) {
  const r = k.ruf, griff = zu.lernziel.ueben
  if (!s.uebt || !s.amPult || s.auftritt || s.nacht || s.marathon || s.ort || s.endlos ||
      k.naechster.raum !== 'barn' || zu.raum !== 'elise-indoor' || zu.stufe !== 1 ||
      !r.gut || r.bis !== 0 || !r.barn || !r.lauf?.beendet || r.lauf.beginn <= r.barn ||
      s.karriere.koennen.layout !== s.einstellungen.layout || !k.koennen.wort || griff?.length !== 1) return false
  const i = 'abcdefghijklmnopqrstuvwxyz '.indexOf(griff)
  return 'fj a'.includes(griff) && k.koennen.best[i] > 0
}
const uebungsname = (k, zu, s, de) => k.begonnen && zu && !zu.lernziel.erreicht && k.naechster.besucht && (k.naechster.nr > 0 || s.geuebt || nachholen2467(k, zu, s))
  ? (de ? 'Gezielt üben' : 'Targeted practice') : ''
export const uebung = 'fj ja'
export const reihe = layout => 'asdfjkl' + (layout === 'us' ? ';' : 'ö')
export const finger = (layout, k, sprache = 'de') => fingerText(sprache, layout, k)
const SEITEN = [
  'start', 'nacht', 'ort', 'endlos', 'takt', 'buch', 'eintrag',
  'hilfe', 'runde', 'finger', 'bedienung', 'einstellungen', 'licht',
  'spieler', 'neu', 'umbenennen', 'frage', 'zahlen'
]
// Deutsche Standardtitel bleiben als Export für bestehende Aufrufer stabil.
export const titel = Object.fromEntries(SEITEN.map(s => [s, text('de', 'titel.' + s)]))
export const seitentitel = (seite, sprache = 'de') => text(sprache, 'titel.' + seite)
export const zahlen = ['laut', 'koerper', 'raum']
export function grundstand(liste = { aktiv: '', liste: [] }) {
  const mensch = liste.liste.find(g => g.id === liste.aktiv) ?? { name: '' }
  const leer = anfang({ gaeste: liste, mensch, lies: () => null })
  // Erst leseStand kennt die Laufbahn des ausgewählten Spielers.
  for (const ort of [...leer.orte, ...leer.abende]) delete ort.gesperrt
  return leer
}
const lokal = raumliste()
const mehrraum = new Set(['endlos', 'marathon', 'zahlen'])
const historie = (w, art) => ({ ...w, art, fortsetzen: true })
const richtig = (a, v) => Array.isArray(a) ? a.includes(v) : Number.isFinite(v) && v >= a.min && v <= a.max
export function leseStand(d, liste) {
  const s = grundstand(liste ?? undefined)
  if (!d || typeof d !== 'object') d = {}
  s.name = typeof d.name === 'string' ? d.name : s.name
  for (const [k, a] of Object.entries(s.erlaubt)) if (richtig(a, d.einstellungen?.[k])) s.einstellungen[k] = d.einstellungen[k]
  s.lichtGewaehlt = d.lichtGewaehlt === true && typeof d.einstellungen?.sanft === 'boolean'
  s.getippt = d.getippt === true
  s.uebt = d.uebt === true
  s.amPult = d.amPult === true
  s.geuebt = d.geuebt === true
  s.karriere = laufbahn(d.karriere)
  const frei = freigabe(s.karriere)
  const pfad = p => typeof p === 'string' && /^\/(?:\?[^#\\\r\n]*)?$/.test(p)
  for (const k of ['nacht', 'marathon', 'endlos', 'ort', 'auftritt']) {
    const w = d[k]
    // Auch der Comic und der Grundkurs fragen direkt nach s.auftritt.
    if (k === 'auftritt' && (typeof w?.raum !== 'string' || w.adresse !== '/?auftritt=' + w.raum)) continue
    if (!w || !frei.raum(w.raum) && !(k === 'auftritt' && w.raum === 'barn') || !pfad(w.adresse)) continue
    try {
      const spiel = spielart(w.adresse.slice(1))
      if (spiel.art !== k || (k !== 'nacht' && !w.adresse.startsWith('/?' + k + '='))) continue
      if (k === 'auftritt' || frei.wahl(spiel) &&
          (k === 'endlos' || spiel.plan.some(p => p.raum === w.raum))) s[k] = w
    } catch { /* Alte oder beschädigte Adresse. Den gespeicherten Stand nicht verändern. */ }
  }
  s.orte = s.orte.map(o => {
    o = { ...o }
    const r = Array.isArray(d.orte) && d.orte.find(v => v?.raum === o.raum)
    for (const k of ['adresse', 'endlos', 'takt', 'ort']) if (pfad(r?.[k])) o[k] = r[k]
    if (!frei.raum(o.raum) || r?.gesperrt === true) o.gesperrt = true
    if (r?.freischalt && typeof r.freischalt === 'object') o.freischalt = { ...r.freischalt }
    if (r?.neuFrei === true) o.neuFrei = true
    return o
  })
  if (Array.isArray(d.abende)) s.abende = abende().map(a => {
    const b = d.abende.find(v => v?.wort === a.wort)
    return pfad(b?.adresse) ? { ...a, adresse: b.adresse } : a
  })
  if (Array.isArray(d.buch)) s.buch = d.buch.filter(n => Number.isFinite(n?.von)).slice(0, 3)
  if (Array.isArray(d.spieler)) s.spieler = d.spieler.filter(n => typeof n === 'string')
  return s
}

function modi2943(m,zeilen) {
  const en=m.sprache==='en'
  const story=zeilen.find(o=>o.id==='mina2252') ??
    (zeilen[0]?.id==='weiter' && m.weiter.art!=='auftritt'
      ? zeilen.find(o=>o.id==='karriere') : zeilen[0])
  const anfang=story.id==='tutorial'
  const info=anfang
    ? m.erstesSet ? en?'Recommended':'Empfohlen'
      : m.stand.uebt ? en?'Resume':'Fortsetzen' : en?'First set':'Erstes Set'
    : m.generalprobe && story.id==='karriere' ? story.info
    : story.id==='weiter' && m.weiter.fortsetzen ? en?'Resume':'Fortsetzen'
    : story.text
  const haupt={...story,modus2943:'story',bisher2943:story.text,
    text:en?'Story mode':'Story-Modus',info}
  const frei={id:'frei2942',modus2943:'frei',text:en?'Free play':'Freies Spiel',info:en?'All 12 rooms':'Alle 12 Räume'}
  const rest=zeilen.filter(o=>o!==story && (o.id!=='ort'||m.stand.ort)).map(o=>{
    if(o.id==='ort')return {...o,bisher2943:o.text,text:en?'Saved room':'Ort fortsetzen'}
    return o
  })
  return [haupt,frei,...rest]
}

export class Menue {
  constructor(stand = grundstand(), liste = null, { sprache = 'de', vorraum = false, frei2944 = false } = {}) {
    this.frei2944 = vorraum && frei2944 === true
    this.vorraum = vorraum
    this._sprache = normalisiereSprache(sprache)
    this.f = start()
    this.weg = []
    this.auswahl = {}
    this.lade(stand, liste)
    this.f.id = this.erster
    if (this.frei2944) this.auf('ort')
  }
  get sprache() { return this._sprache }
  t(schluessel, werte) { return text(this._sprache, schluessel, werte) }
  raumtitel(raum) {
    const ort = this.karte.orte.find(v => v.raum === raum)
    return (this.sprache === 'en' && ort?.nameEn) || ort?.name || raumname(raum)
  }
  get seitentitel() {
    if(this.seite==='ort' && this.frei2944===true)return this._sprache==='en'?'Free play':'Freies Spiel'
    if (this.seite === 'nacht' && this.gefuehrt && !this.frei2944) return this.sprache === 'en' ? 'Tours' : 'Touren'
    return seitentitel(this.seite, this._sprache)
  }
  /** Schaltet die Menüsprache um, ohne Tastaturlayout, Spieltext, Seite oder Eingaben zu verlieren. */
  setzeSprache(lang) {
    this._sprache = normalisiereSprache(lang)
    this.karte = karte(this.stand.karriere, this._sprache, this.v.layout)
    if (this.f.fehlerInfo) {
      const { schluessel, werte, raum } = this.f.fehlerInfo
      if (schluessel === 'gesperrt.meldung' && raum) {
        this.f.fehler = this.t(schluessel, { raum: this.raumtitel(raum), hinweis: this.sperrInfo(raum) })
      } else {
        this.f.fehler = this.t(schluessel, werte)
      }
    }
    if (!['neu', 'umbenennen', 'spieler'].includes(this.seite)) {
      this.f.wort = ''
      delete this.f.abend
      delete this.f.extra
    }
    return this._sprache
  }
  setzeFehler(schluessel, werte = null) {
    this.f.fehlerInfo = { schluessel, werte }
    this.f.fehler = this.t(schluessel, werte)
  }
  loescheFehler() {
    this.f.fehler = ''
    delete this.f.fehlerInfo
  }
  ortEintrag(raum) { return this.stand.orte.find(o => o.raum === raum) }
  istGesperrt(raum) {
    if (raum === 'waterbridge' && this.crewabend) return true
    return this.ortEintrag(raum)?.gesperrt === true || this.gefuehrt && !this.besucht.has(raum)
  }
  sperrInfo(raum) {
    if (raum === 'waterbridge' && this.crewabend) return this.aufgabe(this.karte.orte[3])
    if (this.gefuehrt && !this.besucht.has(raum)) return this.t('gesperrt.einladung')
    return sperrHinweis(this._sprache, this.ortEintrag(raum)?.freischalt, r => this.raumtitel(r))
  }
  sperrMeldung(raum) {
    const hinweis = this.sperrInfo(raum)
    this.f.fehlerInfo = { schluessel: 'gesperrt.meldung', raum }
    this.f.fehler = this.t('gesperrt.meldung', { raum: this.raumtitel(raum), hinweis })
    return { gesperrt: raum, hinweis: this.f.fehler }
  }
  get crewabend() {
    const p = this.karte.plus
    return p === 1 || p === 2 ? p : 0
  }
  get wiederImWaterbridge() {
    const k = this.karte
    return k.plus === 3 && k.naechster.raum === 'waterbridge' && !k.naechster.besucht
  }
  get erstesSet() {
    return this.gefuehrt && !this.karte.begonnen && !this.stand.uebt &&
      !this.stand.geuebt && !this.weiter.fortsetzen
  }
  // Ein zweiter Abend oder ein Umweg mit der Crew gehört zum selben Kapitel.
  get kapitelzahl() {
    const k = this.karte
    return k.orte.filter(v => v.offen || this.crewabend && v.nr === 3).length + Number(k.fertig)
  }
  // Die erste Einladung führt immer ins Kapitel. Die Probe kommt erst
  // beim Wiedersehen im Berghall infrage. Weiter bleibt ein eigener Weg.
  get generalprobe() {
    const k = this.karte, ziel = k.orte.find(v => !v.offen)
    return k.naechster.raum === 'berghall' && k.naechster.besucht &&
      ziel?.raum === 'sunrise' && !ziel.lernziel.erreicht && !ziel.lernziel.ueben
  }
  get erster() {
    const s = this.stand
    if (this.gefuehrt) {
      if (this.generalprobe || this.karte.begonnen && !this.karte.naechster.besucht) return 'karriere'
      return this.weiter.fortsetzen || this.karte.begonnen ? 'weiter' : 'tutorial'
    }
    if (this.karte.begonnen && !this.karte.naechster.besucht) return 'karriere'
    if (this.karte.begonnen && !s.auftritt && !s.nacht && !s.marathon) return 'karriere'
    return !this.weiter.fortsetzen && !s.amPult && !s.getippt && !s.geuebt && !s.ort && !s.endlos && !s.buch.length ? 'tutorial' : 'weiter'
  }
  lade(stand, liste) {
    this.stand = leseStand(stand, liste)
    this.spaeter2252 = null
    this.karte = karte(this.stand.karriere, this._sprache, this.v.layout)
    // Ein alter Abend, das Nachtbuch oder ein anderer Spieler geben
    // keinen Floor frei. Nur besuchte Kapitel zählen fürs freie Spiel.
    const s = this.stand
    // Die Tastatur gilt am Gerät. Den Kursstand hat jeder Gast pro Belegung.
    const status = k => ({ uebt: k?.uebt === true, amPult: k?.amPult === true, geuebt: k?.geuebt === true })
    const anderer = status(stand?.andererKurs)
    this.kurse = { [s.einstellungen.layout]: status(s), [s.einstellungen.layout === 'de' ? 'us' : 'de']: anderer }
    this.frei = freigabe(s.karriere)
    this.besucht = new Set(this.karte.orte.filter(v => this.frei.raum(v.raum)).map(v => v.raum))
    this.gefuehrt = !this.frei.alle
    // Feste Touren kennen alle Stationen. Wie beim Direkteinstieg muss
    // jeder Floor bereits in genau dieser Karriere besucht worden sein.
    this.touren = this.gefuehrt
      ? [{ wort: 'ganz', raum: 'kstreet', adresse: '/' }, ...abende()]
        .filter(o => this.darfStarten({ art: 'nacht', raum: o.raum, adresse: o.adresse }))
      : []
    this.gaeste = liste?.liste ?? this.stand.spieler.map(name => ({ name }))
    this.gast = (liste?.aktiv ? this.gaeste.find(g => g.id === liste.aktiv && g.name === this.stand.name) : null)
      ?? this.gaeste.find(g => g.name === this.stand.name)
      ?? (liste?.aktiv ? this.gaeste.find(g => g.id === liste.aktiv) : undefined)
  }
  namenlos() { return this.gaeste.find(g => g.namenlos && g.id) }
  spielerIndex(id) {
    if (id === 'neu') return -1
    return this.liste.slice(1).findIndex(v => v.id === id)
  }
  get v() { return this.stand.einstellungen }
  get seite() { return this.f.seite }
  // Das Plakat meldet nur bei zwei sichtbaren Reihen deren Spaltenzahl.
  setzeStartspalten(spalten) { this.startspalten = spalten }
  get weiter() {
    const s = this.stand
    if (this.crewabend) {
      const { raum, adresse } = this.karte.naechster, plus = this.crewabend
      if (s.auftritt?.raum === raum && s.auftritt.adresse === adresse && !s.auftritt.probe &&
          s.karriere.ruf?.plus === plus)
        return { ...historie(s.auftritt, 'auftritt'), plus }
      return { art: 'auftritt', raum, adresse, kapitel: 3, plus, neu: true }
    }
    if (s.auftritt && this.karte.orte.some(o => o.offen && o.raum === s.auftritt.raum && o.adresse === s.auftritt.adresse &&
      (!this.gefuehrt || o.besucht || !o.nr))) return historie(s.auftritt, 'auftritt')
    if (this.gefuehrt) {
      // Ohne laufendes Set führt Weiter zur gleichen Auswahl wie die Karrierekarte.
      const ort = this.karte.naechster.besucht ? this.karte.naechster
        : this.karte.orte.find(v => v.raum === this.karte.aktiv)
      const ziel = { art: 'auftritt', raum: ort.raum, adresse: ort.adresse, leicht: !ort.nr && !s.geuebt }
      if (!ort.nr && this.karte.zweiterBarn) return { ...ziel, neu: true, kapitel: 0,
        geschichte: { ...s.geschichte, zweiterBarn: true } }
      return ziel
    }
    return s.nacht ? historie(s.nacht, 'nacht') : s.marathon ? historie(s.marathon, 'marathon')
      : { art: 'nacht', raum: 'kstreet', adresse: '/', uhr: '19:00' }
  }
  versuch1483(raum, sprache = this.sprache) {
    if (this.seite !== 'karriere' || raum !== 'sunrise') return null
    const k = this.karte, lauf = k.ruf?.lauf, ort = k.naechster, w = k.buch?.wahl?.[10]
    if (k.fertig || ort?.raum !== raum || !ort.offen || !ort.besucht || ort.sets ||
        lauf?.raum !== raum || !lauf.beendet || lauf.ueben || (w !== 0 && w !== 1)) return null
    const en = sprache === 'en'
    return {
      status: en ? 'Try again' : 'Noch mal',
      ziel: w === 0
        ? (en ? 'Play with Mina until the applause.' : 'Spiel mit Mina bis zum Applaus.')
        : (en ? 'Play for Mina until the applause.' : 'Spiel für Mina bis zum Applaus.'),
      hilfe: en ? 'Hit 12 letters in each of two thirds. At least two must be different.'
        : 'Triff in zwei Dritteln je 12 Buchstaben. Zwei davon müssen verschieden sein.'
    }
  }
  aufgabe(v, mitStand = true) {
    const de = this.sprache !== 'en'
    const k = this.karte
    const zu = k.orte.find(v => !v.offen)
    if (this.crewabend && (v.raum === k.naechster.raum || !v.offen)) {
      if (!v.offen) return this.crewabend === 1
        ? (de ? 'Vor Waterbridge spielt ihr zusammen auf der Wiese und bei Elise Indoor.'
          : 'Before Waterbridge, play together in the meadow and at Elise Indoor.')
        : (de ? 'Erst mit der Crew bei Elise Indoor spielen. Dann kommt Waterbridge.'
          : 'Play at Elise Indoor with the crew first. Waterbridge comes next.')
      const schritt = (de ? 'Crewabend ' : 'Crew night ') + this.crewabend + '/2 · '
      if (this.weiter.fortsetzen) return schritt + (de ? 'Set fortsetzen. Spiel bis zum Applaus.' : 'Resume the set. Play through to the applause.')
      return schritt + (this.crewabend === 1
        ? (de ? 'Eure Boxen. Zwei Drittel, je 12 Ersttreffer auf mind. 2 Buchstaben. Bis zum Applaus.' : 'Your speakers. Two thirds, 12 first-try hits each. Use at least two letters per third. Play to the applause.')
        : (de ? 'Elise zu dritt. Zwei Drittel, je 12 Ersttreffer auf mind. 2 Buchstaben. Bis zum Applaus.' : 'Elise as a trio. Two thirds, 12 first-try hits each. Use at least two letters per third. Play to the applause.'))
    }
    if (this.wiederImWaterbridge && v.raum === 'waterbridge')
      return de ? 'Zwei Sets als Plus One. Öffne die Einladung ins Waterbridge.'
        : 'Two sets as Plus One. Open the Waterbridge invitation.'
    if (this.seite === 'karriere' && v.raum === 'sunrise' && this.generalprobe) {
      // Auf dem Plakat steht der Stand bereits in der Zeile. Im zugänglichen Namen bleibt er erhalten.
      const stand = mitStand ? (de ? 'Texte ' : 'Texts ') + k.koennen.abschnitte + '/3 · ' : ''
      return stand + (de ? 'Oben „Generalprobe“ wählen. Je Text 57/60 auf Anhieb.'
        : 'Choose “Dress rehearsal” above. 57/60 first-try hits per text.')
    }
    if (v.raum === 'sunrise' && v.offen && !v.besucht) {
      if (this.seite === 'start') return de ? 'Öffne die Einladung und wähle Sunrise.' : 'Open the invitation and choose Sunrise.'
      if (this.seite === 'karriere' && this.vorabend1217)
        return de ? 'Mina wartet oben. Enter öffnet den Comic. Pos1 fürs Warm-up.'
          : 'Mina’s upstairs. Enter opens the comic. Home for a warm-up.'
      return de ? 'Mina wartet oben. Mit Klick oder Enter öffnest du den Comic.'
        : 'Mina’s upstairs. Click or press Enter to open the comic.'
    }
    // Lernziel und erste Phrase können schon vor der letzten Platte
    // sitzen. Die Einladung wartet dann noch auf den regulären Abschluss.
    const hier = k.naechster
    if (k.zweiterBarn && !this.weiter.fortsetzen && (v.raum === hier.raum || v.raum === zu?.raum)) {
      const weg = de ? 'Zweiter Abend · Lou kommt auf die Wiese. Sie kann dich der Elise empfehlen.' : 'Second night · Lou’s coming to the meadow. She can put in a word for you at Elise.'
      return zu?.lernziel.erreicht ? weg : weg + ' ' + zu.lernziel.hinweis
    }
    if (zu?.lernziel.erreicht && hier.gespielt && k.ruf?.bis === hier.nr &&
        (v.raum === hier.raum || v.raum === zu.raum)) {
      const anfang = hier.raum !== 'barn' || k.barn === 2 ? this.raumtitel(hier.raum) + ' · '
        : k.zweiterBarn ? (de ? 'Zweiter Abend · ' : 'Second night · ') : (de ? 'Erster Abend · ' : 'First night · ')
      const lauf = k.ruf.lauf
      const weiter = this.stand.auftritt?.raum === hier.raum && lauf?.raum === hier.raum && !lauf.beendet
      const geschafft = weiter ? lauf.drittel.filter(p => p.n === PHRASE && p.wechsel).length : 0
      const fehlt = (k.ruf.gut ? 1 : 2) - geschafft
      if (fehlt <= 0) return anfang + (de ? 'Spiel bis zum Applaus.' : 'Play through to the applause.')
      if (fehlt === 1) return anfang + (de
        ? (geschafft ? 'Noch ein Drittel. ' : 'Ein Drittel. ') + '12 Ersttreffer auf mind. 2 Buchstaben. Bis zum Applaus.'
        : (geschafft ? 'One more third. ' : 'One third. ') + '12 first-try hits on at least two letters. Play to the applause.')
      return anfang + (de ? 'Zwei Drittel, je 12 Ersttreffer auf mind. 2 Buchstaben. Bis zum Applaus.'
        : 'Two thirds, 12 first-try hits each. Use at least two letters per third. Play to the applause.')
    }
    if (zu?.raum === 'sunrise' && zu.lernziel.erreicht && k.naechster.raum === 'berghall' &&
        (v.raum === zu.raum || v.raum === 'berghall')) {
      const ort = k.naechster
      if (ort.treffer >= PHRASE && !ort.wechsel)
        return de ? 'Probe geschafft. Im Berghall zwei verschiedene Buchstaben direkt nacheinander treffen.'
          : 'Rehearsal passed. At Berghall, hit two different letters in a row.'
      return de ? 'Probe geschafft. Im Berghall zählen ' + PHRASE + ' Treffer und ein Buchstabenwechsel.'
        : 'Rehearsal passed. At Berghall, land ' + PHRASE + ' hits and type two different letters in a row.'
    }
    const probe = this.seite === 'karriere' && zu?.lernziel.ueben && uebungsname(k, zu, this.stand, de)
    const lernweg = ziel => this.raumtitel(ziel.raum) + ' · ' + (ziel.lernziel.erreicht
      ? (de ? k.naechster.raum === 'barn' ? 'Lernziel erreicht. Spiele zuerst hinter der Scheune.'
          : 'Lernziel erreicht. Spiele zuerst ' + this.raumtitel(k.naechster.raum) + '.'
        : k.naechster.raum === 'barn' ? 'Typing goal met. Play behind the barn first.'
          : 'Typing goal met. Play ' + this.raumtitel(k.naechster.raum) + ' first.')
      : ziel.lernziel.hinweis + (probe ? ' → ' + probe : ''))
    if (!v.offen) return zu ? lernweg(zu) : ''
    if (v.raum === 'sunrise' && v.besucht && !k.fertig) {
      const erneut = this.versuch1483(v.raum)
      if (erneut) return erneut.hilfe
      const lauf1443 = k.ruf?.lauf
      if (this.seite === 'karriere' && lauf1443?.raum === v.raum && lauf1443.beendet && !lauf1443.ueben)
        return de ? 'Spiel bis zum Applaus. In zwei Dritteln je 12 Treffer auf mindestens zwei Buchstaben.'
          : 'Play to the applause. In any two thirds, get 12 hits each on at least two letters.'
      return de ? 'Spiel Sunrise bis zum Applaus. Danach wartet Mina in Kapitel 13.'
        : 'Play Sunrise through to the applause. Mina’s waiting in chapter 13.'
    }
    if (!v.gespielt) {
      if (erstImRaum(v, zu)) {
        if (this.seite === 'karriere' && v.raum === hier.raum && v.treffer === 0 &&
            v.nr >= 4 && v.nr <= 9 && v.stufe === v.nr && zu?.nr === v.nr + 1 && zu.stufe === zu.nr) {
          const griff1297 = {
            globe: ['Leg die Zeigefinger auf F und J.', 'Rest your index fingers on F and J.'],
            trezor: ['Lies einen Buchstaben voraus.', 'Look one letter ahead.'],
            rombus: ['Zwei verschiedene Buchstaben nebeneinander.', 'Find two different letters side by side.'],
            housegarden: ['Nimm für die Leertaste den Daumen.', 'Use your thumb for spaces.'],
            kstreet: ['Doppelbuchstabe? Tipp die Taste zweimal.', 'Double letter? Tap the key twice.'],
            kisskat: ['Vertippt? Schau noch mal auf den Buchstaben.', 'Missed a key? Check the letter again.']
          }[v.raum]
          if (griff1297) return griff1297[de ? 0 : 1]
        }
        const zaehler = ' · ' + Math.min(v.treffer, PHRASE) + '/' + PHRASE + (de ? ' Treffer' : ' hits')
        const anfang = v.nr <= 3
          ? (de ? 'Griffe sitzen' : 'Typing goal met') + zaehler + '. '
          : ''
        return anfang + (de
          ? 'Ab der zweiten Zeile nach dem Einlass zwei verschiedene Buchstaben in Folge treffen.'
          : 'Once inside, type two different letters in a row from line two onward.')
      }
      if (v.treffer >= PHRASE) return de ? 'Zwei verschiedene Buchstaben direkt nacheinander treffen.' : 'Hit two different letters in a row.'
      return (de ? 'Dein Set' : 'Your set') + ' · ' + v.treffer + '/' + PHRASE + (de ? ' Treffer' : ' hits') +
        (v.wechsel ? '' : de ? ' · Buchstaben wechseln' : ' · Type two different letters in a row')
    }
    if (zu && k.naechster.raum === v.raum) return lernweg(zu)
    // Nur ein Blick zurück auf einen selbst gewählten, abgeschlossenen Floor.
    if (this.seite === 'karriere' && this.f.id === 'waterbridge' && v.raum === 'waterbridge' &&
        v.gemeistert && k.aktiv !== v.raum && k.naechster.raum !== v.raum && this.stand.auftritt?.raum !== v.raum) {
      const a = this.stand.karriere.abend, m = a?.momente
      const seit = a && (Date.now() - a.zeit) / 1000
      // Kurz vor der frühesten freien Platte. Ob sie passt, weiß erst die Regie.
      if (a && seit >= 0 && seit + a.still < GERUHT && a.sekunden >= NACH * .8 - 120 &&
          m.dazwischen && !m.gesehen.includes('handruhe') && !m.gestern.includes('waterbridge/handruhe') &&
          m.zeiten.filter(t => a.gesamt - t < 7200).length < 2 && (m.feuer === null || a.gesamt - m.feuer >= 900))
        return de ? 'Am Fenster ist noch Platz, wenn du länger bleiben magst.'
          : "There's room by the window if you'd like to stay a while."
    }
    if (v.club) {
      if (v.gemeistert) return v.club + (de ? ' · Du bist hier Resident.' : ' · You’re a resident here.')
      const stand = v.club + ' · ' + v.clubSets + '/3 Sets'
      const fehlt = k.orte.find(o => o.offen && v.clubOffen.includes(o.raum))
      if (fehlt) return stand + (de ? ' · Für die Residency fehlt noch ein Set auf ' :
        ' · For a residency, play a full set on ') + this.raumtitel(fehlt.raum) + '.'
      if (v.clubOffen.length) return stand + (de ? ' · Für die Residency zählt jeder Floor im Club.'
        : ' · A residency takes a set on every floor in the club.')
      return stand + (v.clubSets === 2
        ? de ? ' · Noch ein ganzes Set für die Residency.' : ' · One more full set for a residency.'
        : de ? ' · Noch zwei ganze Sets für die Residency.' : ' · Two more full sets for a residency.')
    }
    const extra = aufgabe(k.buch, v.raum, this.sprache)
    if (!extra.erledigt) return extra.text
    return de ? 'Geschafft. Dein Platz am Pult bleibt frei für dich.' : 'You can play here again anytime.'
  }
  get vorabend1217() {
    const k = this.karte, ort = k.naechster, s = this.stand
    if (ort?.raum !== 'sunrise' || ort.nr !== 11 || !ort.offen || ort.besucht ||
        !k.begonnen || k.fertig || this.crewabend || s.auftritt || s.nacht || s.marathon ||
        s.amPult || s.uebt || s.ort || s.endlos || this.weiter.fortsetzen) return null
    const hand = k.koennen
    if (hand.abschnitte !== 3 || hand.proben?.length !== 3 || !hand.patzer?.some(n => n >= 4)) return null
    const griffe = unsicher(hand)
    return griffe.length === 2 ? griffe.toUpperCase().replace(' ', '␣').split('').join(' + ') : null
  }
  get warm843() {
    const k = this.karte
    const schwach = !this.crewabend && k.begonnen && k.naechster.besucht && unsicher(k.koennen)
    return schwach && schwach.toUpperCase().replace(' ', '␣').split('').join(' + ')
  }
  get liste() {
    const s = this.stand, w = this.weiter, v = this.v, a = this.auswahl
    const t = (k, p) => this.t(k, p)
    const name = raum => this.raumtitel(raum)
    const an = b => t(b ? 'einstellungen.aus' : 'einstellungen.an')
    switch (this.seite) {
      case 'start': {
        const lang = w.art === 'marathon', h = w.fortsetzen ? w.uhr : '19:00'
        const uebung = !w.fortsetzen && s.amPult
        const spielen = z('weiter', lang ? t('start.marathon') : w.fortsetzen || uebung ? t('start.weiter') : t('start.neueNacht'), uebung ? t('start.amPult') : h, w.raum)
        const fortKurs = s.uebt && !this.karte.begonnen && !w.fortsetzen
        const kurs = z('tutorial', t(this.erstesSet ? 'start.erstesSet' : 'start.tutorial'),
          t(s.geuebt ? 'start.tutorialNochmal' : fortKurs ? 'start.tutorialWeiter' : 'start.tutorialNeu'), 'barn')
        if (this.erstesSet) kurs.kontext = this.sprache === 'en'
          ? 'Start your dream at the decks.'
          : 'Den Traum am Pult starten.'
        const hoeren = z('soundcheck', t('start.soundcheck'), t('start.soundcheckInfo'), this.gefuehrt ? w.raum : 'rombus')
        const k = this.karte, neu = k.begonnen && !k.naechster.besucht
        const lauf = z('karriere', t(neu ? 'start.einladung' : 'start.karriere'),
          this.generalprobe ? (this.sprache === 'en' ? 'Dress rehearsal' : 'Generalprobe') :
            name(k.naechster.raum), k.naechster.raum)
        const gast = z('spieler', t('start.spieler'), t('start.spielerInfo'))
        const hilfe = z('hilfe', t('start.hilfe')), optionen = z('einstellungen', t('start.einstellungen'), 'I')
        if (this.gefuehrt) {
          const titel = this.crewabend && !w.fortsetzen
            ? (this.sprache === 'en' ? 'Crew night ' : 'Crewabend ') + this.crewabend + '/2'
            : k.zweiterBarn && !w.fortsetzen
            ? (this.sprache === 'en' ? 'Second night' : 'Zweiter Abend') : t('start.weiter')
          const warm843 = k.zweiterBarn && !s.auftritt && !w.fortsetzen && this.warm843
          if (warm843) lauf.info = 'Warm-up · ' + warm843
          const fort = w.fortsetzen || k.begonnen && !neu
            ? [z('weiter', titel, name(w.raum), w.raum)] : []
          if (!k.begonnen) return modi2943(this, [...fort, kurs, hoeren, lauf, gast, hilfe, optionen])
          const besuch = r => [r, w.raum, ...this.besucht].find(v => v && !this.istGesperrt(v))
          const ort = besuch(s.ort?.raum ?? a.ort), takt = besuch(a.takt)
          return modi2943(this, [
            ...(neu || this.generalprobe ? [lauf, ...fort] : [...fort, lauf]),
            ...(this.crewabend === 1 ? [] : [kurs, hoeren]), gast,
            ...(this.touren.length ? [{ ...z('nacht', this.sprache === 'en' ? 'Tours' : 'Touren', '›', this.touren[0].raum), bisher2943: t('start.nacht') }] : []),
            ...(ort ? [z('ort', t('start.ort'), name(ort), ort), z('takt', t('start.takt'), name(takt), takt)] : []),
            ...(s.buch.length ? [z('buch', t('start.buch'))] : []), hilfe, optionen
          ])
        }
        return modi2943(this, [
          ...(this.mina2252 ? [z('mina2252', this.sprache === 'en' ? 'Back to Mina' : 'Zu Mina', 'Sunrise', 'sunrise')] : []),
          ...(this.erster === 'tutorial' ? [kurs, hoeren, lauf, spielen] :
            this.erster === 'karriere' ? [lauf, spielen, kurs, hoeren] : [spielen, lauf, kurs, hoeren]),
          gast,
          z('nacht', t('start.nacht'), '›', 'kstreet'),
          z('ort', t('start.ort'), s.ort?.uhr, s.ort?.raum ?? a.ort ?? w.raum),
          z('takt', t('start.takt'), name(a.takt ?? 'rombus'), a.takt ?? 'rombus'),
          z('buch', t('start.buch')),
          hilfe, optionen
        ])
      }
      case 'karriere': {
        const k = this.karte, de = this.sprache !== 'en'
        const zu = k.orte.find(v => !v.offen)
        const vorabend1217 = this.vorabend1217
        const schwach = this.warm843
        const probe = !this.crewabend && uebungsname(k, zu, s, de)
        const club = v => {
          if (this.crewabend === 2 && v.raum === k.naechster.raum) return 'Crew 2/2'
          if (v.gemeistert) return 'Resident'
          if (!v.besucht) return t('start.neu')
          const erneut = this.versuch1483(v.raum)
          if (erneut) return erneut.status
          return v.sets ? '✓' : de ? 'Set offen' : 'No set yet'
        }
        const fortschritt = v => {
          if (this.crewabend && v.raum === 'waterbridge') return de ? 'Nach der Crew' : 'After crew sets'
          if (v !== zu) return t('gesperrt.kurz')
          // Sobald die Griffe sitzen, zählen oben die drei ganzen Texte.
          if (v.raum === 'sunrise' && !v.lernziel.ueben)
            return (de ? 'Texte ' : 'Texts ') + k.koennen.abschnitte + '/3'
          return v.lernziel.erreicht ? t('gesperrt.kurz') : Math.floor(100 * v.lernziel.fortschritt) + ' %'
        }
        return [
          ...(vorabend1217 ? [z('warm', de ? 'Sunrise mit Warm-up' : 'Sunrise with warm-up', vorabend1217, k.naechster.raum)] : []),
          ...(k.alleResident ? [z('bseite', de ? 'B-Seite' : 'B-side', name('barn'), 'barn')] : []),
          ...(schwach ? [z('warm', 'Warm-up', schwach,
            w.art === 'auftritt' && w.fortsetzen ? w.raum : k.naechster.raum)] : []),
          ...(this.generalprobe ? [{
            ...z('fingerprobe', de ? 'Generalprobe' : 'Dress rehearsal', k.koennen.abschnitte + '/3 · Sunrise', 'berghall'),
            kontext: de ? 'Drei verschiedene Texte. Je 57 von 60 beim ersten Griff. Lass dir Zeit.'
              : 'Three different texts. At least 57/60 first-try hits per text. Take your time.'
          }] : probe ? [{ ...z('fingerprobe', probe, name(zu.raum), k.naechster.raum), kontext: zu.lernziel.hinweis }] : []),
          z('sammlung', de ? 'Meine Flyer' : 'My flyers', k.fertig ? de ? 'Deine Platte' : 'Your record'
            : k.resident.length ? k.resident.length + '/' + CLUBS.length : ''),
          z('comic', t('titel.comic'), k.fertig ? t('start.finale').replace(/\s+/g, ' ') : String(this.kapitelzahl)),
          ...k.orte.map(v => z(v.raum, String(v.nr + 1).padStart(2, '0') + '  ' + name(v.raum),
            !v.offen ? fortschritt(v) : v.club ? club(v)
              : this.crewabend && v.raum === k.naechster.raum ? 'Crew ' + this.crewabend + '/2'
              : !v.nr && k.zweiterBarn ? (de ? '2. Abend' : '2nd night')
              : v.gespielt ? '✓' : !v.besucht ? t('start.neu') : Math.min(PHRASE, v.treffer) + ' / ' + PHRASE, v.raum, v.adresse, !v.offen))
        ]
      }
      case 'comic': return [
        ...this.karte.orte.filter(v => v.offen || this.crewabend && v.nr === 3).flatMap(v => {
          if (v.nr === 3 && this.karte.plus) {
            const de = this.sprache !== 'en'
            return [
              z('3', '04  ' + name('barn'), 'Crew 1/2', 'barn'),
              ...(this.karte.plus >= 2 ? [{ ...z('14', '04  ' + name('elise-indoor'), 'Crew 2/2', 'elise-indoor'), comic: 3, zusatz: 1 }] : []),
              ...(this.karte.plus === 3 ? [{ ...z('15', '04  ' + name(v.raum), this.wiederImWaterbridge ? (de ? 'Mitschnitt' : 'Recording') : de ? 'Rückruf' : 'Call back', v.raum), comic: 3, zusatz: 2 }] : [])
            ]
          }
          const eintrag = z(String(v.nr), String(v.nr + 1).padStart(2, '0') + '  ' + name(v.raum), '', v.raum)
          if (v.nr || !(this.karte.barn >= 1)) return [eintrag]
          // Die zweite Wiese ist ein eigenes Lesezeichen, aber kein neuer Floor.
          return [eintrag, { ...z('13', '01  ' + name(v.raum), this.sprache === 'en' ? 'Second night' : 'Zweiter Abend', v.raum), comic: 0, zusatz: 2 }]
        }),
        ...(this.karte.fertig ? [z('12', t('start.finale'), '', 'sunrise')] : [])
      ]
      case 'zahlen': return lokal.slice(this.f.blatt * JE_SEITE, (this.f.blatt + 1) * JE_SEITE)
        .map((o, i) => {
          const zu = this.istGesperrt(o.raum)
          return z(o.raum, (i + 1) + '  ' + name(o.raum), zu ? t('gesperrt.kurz') : o.nur ? t('orte.nurHier') : '', o.raum, o.adresse, zu)
        })
      case 'ort': case 'endlos': case 'takt': {
        const a = this.seite, alt = s[a]
        const sichtbar = s.orte.filter(o => !this.gefuehrt || !this.istGesperrt(o.raum))
        if (a === 'ort' && this.frei2944) {
          const folge = new Map(this.karte.orte.map((v, i) => [v.raum, i]))
          if (sichtbar.every(v => folge.has(v.raum))) sichtbar.sort((x, y) => folge.get(x.raum) - folge.get(y.raum))
        }
        return sichtbar.map(o => {
          const offen = !o.gesperrt && alt?.raum === o.raum
          const info = o.gesperrt ? t('gesperrt.kurz')
            : offen ? t('orte.weiterInfo', { uhr: alt.uhr })
            : o.neuFrei ? t('gesperrt.neuFrei') : ''
          return z(o.raum, name(o.raum), info, o.raum, offen ? alt.adresse : o[a], !!o.gesperrt)
        })
      }
      case 'nacht': {
        const ganz = z('ganz', t('modi.ganzeNacht'), t('modi.ganzeNachtInfo'), 'kstreet', '/')
        const abend = o => z(o.wort, o.name, t('modi.minutenKurz', { minuten: o.minuten }), o.raum, o.adresse)
        if (this.gefuehrt) return this.touren.map(o => o.wort === 'ganz' ? ganz : abend(o))
        return [
          ganz, ...s.abende.map(abend),
          z('endlos', t('modi.endlos'), s.endlos?.uhr ?? t('modi.endlosInfo'), s.endlos?.raum ?? a.endlos ?? w.raum),
          z('marathon', t('modi.marathon'), s.marathon?.uhr ?? t('modi.marathonInfo'), s.marathon?.raum ?? 'kstreet')
        ]
      }
      case 'hilfe': return [
        ...(this.crewabend === 1 ? [] : [
          z('tutorial', t('hilfe.tutorial'), '', 'barn'),
          z('soundcheck', t('hilfe.soundcheck'), '', this.gefuehrt ? w.raum : 'rombus')
        ]),
        z('runde', t('hilfe.runde')),
        z('bedienung', t('hilfe.bedienung')),
        z('finger', t('hilfe.finger'))
      ]
      case 'buch': return s.buch.map((n, i) => z(String(i), name(n.raum) || t('buch.abendFallback'), datumText(this._sprache, n.von, true), n.raum))
      case 'eintrag': {
        const o = s.orte.find(o => o.raum === this.f.blatt.raum)
        if (!o || this.gefuehrt && !this.besucht.has(o.raum)) return []
        return [z('ort', o.gesperrt ? t('gesperrt.kurz') : t('buch.hierSpielen'), '', o.raum, o.ort, !!o.gesperrt)]
      }
      case 'spieler': {
        const ohne = this.namenlos()
        return [
          z('neu', t('spieler.neuZeile')),
          ...this.gaeste.map((g, i) => z(String(i), g.name, g === this.gast ? t('spieler.aktivInfo') : '')),
          ...(ohne ? [z('umbenennen', t('spieler.umbenennenZeile', { name: ohne.name }), t('spieler.standBehalten'))] : [])
        ]
      }
      case 'frage': return [
        z('ja', t('spieler.ja'), t('spieler.standBehalten')),
        z('nein', t('spieler.nein'), t('spieler.neuAnfangen'))
      ]
      case 'einstellungen': return [
        z('licht', t('einstellungen.licht'), !s.lichtGewaehlt ? t('einstellungen.lichtWaehlen') : v.sanft ? t('einstellungen.lichtSanft') : t('einstellungen.lichtVoll')),
        z('bildbreite', this.sprache === 'en' ? '3D graphics' : '3D-Bild',
          (this.sprache === 'en' ? { 1920: 'Native', 1600: 'Standard', 1440: 'Compact', 1280: 'Low' }
            : { 1920: 'Nativ', 1600: 'Standard', 1440: 'Kompakt', 1280: 'Sparsam' })[v.bildbreite] + ' · ' + v.bildbreite),
        z('laut', t('einstellungen.laut'), prozentText(this._sprache, v.laut)),
        z('koerper', t('einstellungen.koerper'), prozentText(this._sprache, v.koerper)),
        z('raum', t('einstellungen.raum'), prozentText(this._sprache, v.raum)),
        z('anlage', t('einstellungen.anlage'), t('einstellungen.anlage.' + v.anlage)),
        z('ohneLichter', t('einstellungen.ohneLichter'), an(v.ohneLichter)),
        z('ohneKombo', t('einstellungen.ohneKombo'), an(v.ohneKombo)),
        z('layout', t('einstellungen.layout'), v.layout.toUpperCase()),
        z('sprache', t('einstellungen.sprache'), t(v.sprache === 'de' ? 'einstellungen.spracheDe' : 'einstellungen.spracheEn'))
      ]
      default: return []
    }
  }
  get marke() { const l = this.liste; return l.find(x => x.id === this.f.id) ?? l[0] }
  get raum() { return this.marke?.raum || this.weiter.raum }
  // Das Nachspiel und die Platte gehören zu Sunrise. Die B-Seite ist eine Zugabe.
  get mina2252() {
    return !!this.spaeter2252 && this.spaeter2252 === this.gast?.id && !this.gefuehrt &&
      this.karte.fertig === true && [0, 1].includes(this.karte.buch?.wahl?.[10])
  }
  nachklang() {
    const k = this.karte, id = this.f.id, de = this.sprache === 'de'
    if (!k.fertig || this.f.fehler || this.f.extra || this.f.abend) return ''
    if (this.seite === 'start' && id === 'mina2252' && this.mina2252)
      return de ? 'Nach dem Applaus · Weiter im Comic' : 'After the applause · Continue the comic'
    if (this.seite === 'start' && (id === 'karriere' || id === 'weiter' && this.weiter.art === 'auftritt'))
      return de ? 'Karriere → Comic → 13 · Dein Nachspiel mit Mina. Deine Platte liegt bei „Meine Flyer“.'
        : 'Career → Comic → 13 · Your epilogue with Mina. Your record is in “My flyers”.'
    if (this.seite !== 'karriere') return ''
    if (id === 'comic') return de ? 'Kapitel 13 · Dein Nachspiel mit Mina.' : 'Chapter 13 · Your epilogue with Mina.'
    if (k.alleResident && id === k.naechster.raum)
      return de ? 'Resident in allen sieben Clubs. Auf der B-Seite machst du Licht für Mina.'
        : 'Resident at all seven clubs. Run the lights for Mina on the B-side.'
    return ''
  }
  auf(seite, extra = {}) {
    if (this.frei2944 && seite !== 'ort' && !(this.seite === 'ort' && seite === 'einstellungen')) return
    // Zahlen beginnen eine Nacht ab dem gewählten Ort, Endlos wechselt
    // nach dem ersten Set den Floor. Beides sind Mehrraumwege.
    if (this.gefuehrt && (mehrraum.has(seite) ||
        seite === 'nacht' && !this.touren.length ||
        ['ort', 'takt'].includes(seite) && !this.besucht.size)) return
    this.weg.push(this.f)
    this.f = { seite, wort: '', ...extra }
    if (seite === 'umbenennen') {
      const ohne = this.namenlos()
      this.f.gast ??= ohne?.id
      this.f.altName ??= ohne?.name
    }
    const l = this.liste
    let id = this.auswahl[seite]
    if (['ort', 'takt', 'endlos'].includes(seite)) {
      id = this.stand[seite]?.raum ?? id ?? (seite === 'takt' && !this.gefuehrt ? 'rombus' : this.weiter.raum)
      if (this.gefuehrt && this.istGesperrt(id)) id = this.weiter.raum
    }
    if (seite === 'spieler') {
      const i = this.gaeste.indexOf(this.gast)
      id = i >= 0 ? String(i) : 'neu'
      this.f.anker = Math.max(0, i)
    }
    if (seite === 'karriere') id = this.generalprobe ? 'fingerprobe' : this.karte.naechster.raum
    if (seite === 'comic') id = this.crewabend === 1 ? '3' : this.crewabend === 2 ? '14'
      : this.wiederImWaterbridge ? '15' : this.karte.fertig ? '12' : this.karte.zweiterBarn ? '13' : String(this.karte.naechster.nr)
    if (seite === 'nacht') id ??= this.stand.abende.find(a => a.adresse === this.stand.nacht?.adresse)?.wort
    this.f.id = l.find(v => v.id === id)?.id ?? l[0]?.id
  }
  zurueck() {
    if (this.frei2944 && this.seite === 'ort') return { wechsel2944: false }
    if (!this.weg.length) { this.f = start(); this.f.id = this.erster; return }
    this.f = this.weg.pop()
    this.f.frisch = true
    this.loescheFehler()
    delete this.f.extra
    delete this.f.abend
  }
  markieren(id) {
    delete this.f.abend
    delete this.f.extra
    if (!this.liste.some(v => v.id === id)) return
    Object.assign(this.f, { id, wort: '', fehler: '', frisch: false })
    delete this.f.fehlerInfo
    if (this.seite === 'spieler') {
      const idx = this.spielerIndex(id)
      if (idx >= 0) this.f.anker = idx
    }
  }
  setzeLayout397(layout) {
    if (layout !== 'de' && layout !== 'us') return
    this.v.layout = layout
    Object.assign(this.stand, this.kurse[layout])
    this.karte = karte(this.stand.karriere, this._sprache, layout)
  }
  stelle(d) {
    if (this.seite !== 'einstellungen') return
    const k = this.f.id
    if (k === 'licht') return { licht: true }
    const a = this.stand.erlaubt[k], x = this.v[k]
    if (!a) return
    if (Array.isArray(a)) this.v[k] = a[(a.indexOf(x) + a.length + d) % a.length]
    else this.v[k] = Math.min(a.max, Math.max(a.min, Math.round(100 * (x + (a.schritt ?? .1) * d)) / 100))
    if (k === 'layout') this.setzeLayout397(this.v.layout)
    this.f.wort = ''
    return { stelle: k, wert: this.v[k] }
  }
  darfStarten(ziel) {
    if (!ziel || typeof ziel.adresse !== 'string' || !ziel.adresse.startsWith('/')) return false
    if (this.frei2944 && (ziel.art !== 'ort' || ziel.kapitel != null || ziel.geschichte != null || ziel.plus != null)) return false
    const { art, raum, adresse } = ziel
    if (art === 'auftritt') {
      const ort = this.karte.orte.find(v => v.raum === raum)
      if (!ort?.offen || ort.adresse !== adresse) return false
      const k = this.karte
      if (ziel.geschichte?.bseite) return k.alleResident === true && raum === 'barn' &&
        ziel.kapitel === 12 && !ziel.fortsetzen && !ziel.plus
      // Beim ersten Bauabend ist die Wahl gerade gefallen. Der Stand wird
      // erst beim Eintritt gespeichert. Später zählt ausschließlich die Etappe.
      if (ziel.plus === 1 && !k.plus) {
        const w = ziel.geschichte?.entscheidung
        return !ziel.fortsetzen && raum === 'barn' && ziel.kapitel === 3 && w?.nr === 3 && w.antwort === 0 &&
          k.orte[3].offen && !k.orte[3].besucht && k.naechster.raum === 'waterbridge' &&
          k.buch?.wahl?.[3] == null
      }
      if (this.crewabend && raum === k.naechster.raum)
        return ziel.plus === this.crewabend && (ziel.fortsetzen ? !!this.weiter.fortsetzen : ziel.kapitel === 3)
      if (this.wiederImWaterbridge && raum === 'waterbridge')
        return ziel.plus === 3 && ziel.kapitel === 3 && !ziel.fortsetzen
      if (ziel.plus || this.crewabend && raum === 'waterbridge') return false
      return ort.besucht || !ort.nr || ziel.kapitel === ort.nr
    }
    if (this.istGesperrt(raum) || !this.frei.raum(raum)) return false
    if (this.gefuehrt && !['ort', 'takt', 'nacht'].includes(art)) return false
    try {
      const w = spielart(adresse.slice(1))
      if (w.art !== art || !this.frei.wahl(w)) return false
      if (art === 'ort' || art === 'takt') {
        return w.raum === raum && (adresse === '/?' + art + '=' + raum || '/' + w.adresse === adresse)
      }
      return w.plan.every(p => !this.istGesperrt(p.raum)) &&
        (art === 'endlos' && ziel.fortsetzen || w.plan.some(p => p.raum === raum))
    } catch { return false }
  }
  start(ziel) {
    if (!this.darfStarten(ziel)) return this.sperrMeldung(ziel.raum)
    return { spiel: { ...ziel, spieler: this.stand.name } }
  }
  wer(g) { return g ? { gast: g.id ? { id: g.id } : { name: g.name } } : undefined }
  // Prüft einen neuen Namen auf Leere, gültige Zeichen und Kollision (Groß/Klein, NFC, Leerzeichen).
  pruefeName(roh) {
    this.loescheFehler()
    const rohText = String(roh ?? '').normalize('NFC').trim()
    if (!rohText) {
      this.setzeFehler('fehler.nameLeer')
      return null
    }
    const n = bereinigeName(roh)
    if (!n || !/[\p{L}\p{N}]/u.test(n)) {
      this.setzeFehler('fehler.nameZeichenFehlt')
      return null
    }
    const da = this.gaeste.find(g => typeof g?.name === 'string' && normal(g.name) === normal(n))
    if (da) {
      this.setzeFehler('fehler.nameDoppelt', { name: da.name.normalize('NFC') })
      return null
    }
    return n
  }
  name(roh) {
    const n = this.pruefeName(roh)
    if (!n) return
    return { gast: { name: n } }
  }
  umbenennen(roh) {
    const id = this.f.gast ?? this.namenlos()?.id
    if (!id) { this.setzeFehler('fehler.keinNamenloser'); return }
    const n = this.pruefeName(roh)
    if (!n) return
    return { gast: { id, name: n } }
  }
  tippeName(k) {
    const f = this.f
    const basis = f.frisch ? '' : f.wort
    const c = k.normalize('NFC')
    if (c === ' ') {
      if (!basis || basis.endsWith(' ')) return
      if ([...basis].length >= MAX_NAME) { this.setzeFehler('fehler.nameZuLang'); return }
      f.wort = basis + ' '
      f.frisch = false
      return
    }
    if (!ERLAUBT_ZEICHEN.test(c)) {
      if ([...c].length === 1) this.setzeFehler('fehler.zeichenVerboten')
      return
    }
    if (/^\p{M}$/u.test(c) && !/[\p{L}\p{M}]$/u.test(basis)) return
    const t = (basis + c).normalize('NFC')
    if ([...t].length > MAX_NAME) { this.setzeFehler('fehler.nameZuLang'); return }
    f.wort = t
    f.frisch = false
  }
  waehlen(nur = false) {
    const { f, seite: s, stand: d, marke: m } = this
    if (!this.frei2944 && s === 'start' && m?.id === 'frei2942' && !m.gesperrt) return { wechsel2944: true }
    if (m?.id === 'tutorial' || m?.id === 'soundcheck') return { kurs: m.id }
    if (s === 'neu') return this.name(f.wort)
    if (s === 'umbenennen') return this.umbenennen(f.wort)
    if (s === 'frage') {
      const n = bereinigeName(f.name)
      if (!n || !/[\p{L}\p{N}]/u.test(n)) { this.setzeFehler('fehler.nameZeichenFehlt'); return }
      return { gast: { name: n, ...(f.id === 'ja' && f.gast && { id: f.gast }) } }
    }
    if (s === 'spieler') {
      if (f.id === 'neu') return f.wort && !f.frisch ? this.name(f.wort) : this.auf('neu')
      if (f.id === 'umbenennen') return this.auf('umbenennen')
      return m ? this.wer(this.gaeste[+m.id]) : this.auf('neu')
    }
    if (s === 'finger') return this.auf('runde', { schritt: 0 })
    if (s === 'runde') {
      if (f.schritt === uebung.length) {
        if (!d.getippt && !this.weiter.fortsetzen) return this.gefuehrt ? { kurs: 'tutorial' } : this.start(this.weiter)
        this.zurueck()
      }
      return
    }
    if (!m) return this.zurueck()
    if (s === 'comic') return m.zusatz ? { comic: m.comic, zusatz: m.zusatz } : { comic: Number(m.id) }
    if (s === 'karriere') {
      if (m.id === 'comic') return this.auf('comic')
      if (m.id === 'sammlung') return { sammlung: true }
      if (m.id === 'bseite' && this.karte.alleResident) return this.start({
        art: 'auftritt', raum: 'barn', adresse: this.karte.orte[0].adresse, neu: true, kapitel: 12, geschichte: { bseite: true } })
      if (m.id === 'warm' && this.vorabend1217) {
        const ort = this.karte.naechster
        return this.start({ art: 'auftritt', raum: ort.raum, adresse: ort.adresse, kapitel: ort.nr,
          neu: true, fortsetzen: false, leicht: false, geschichte: { vorlauf: true } })
      }
      if (m.id === 'fingerprobe' || m.id === 'warm') {
        const ort = this.karte.naechster
        if (!ort?.offen || !ort.besucht) return
        const art = m.id === 'warm' ? 'warm' : 'ueben'
        const block = art === 'ueben' && this.generalprobe ? 'generalprobe' : art
        // Ein freiwilliger Auftakt gehört vor genau den gespeicherten
        // Auftritt, auch wenn gerade ein anderer Floor empfohlen wird.
        if (art === 'warm' && d.auftritt) {
          const offen = this.weiter
          if (offen.art !== 'auftritt' || !offen.fortsetzen) return this.sperrMeldung(d.auftritt.raum)
          return this.start({ art: 'auftritt', raum: offen.raum, adresse: offen.adresse,
            neu: false, fortsetzen: true, geschichte: { nurWeiter: true, vorlauf: d.auftritt.probe !== 'warm' } })
        }
        if (art === 'warm' && this.karte.zweiterBarn) {
          const abend = this.weiter
          if (abend.geschichte?.zweiterBarn)
            return this.start({ ...abend, geschichte: { ...abend.geschichte, vorlauf: true } })
        }
        const weiter = d.auftritt?.raum === ort.raum && d.auftritt.probe === block
        return this.start({ art: 'auftritt', raum: ort.raum, adresse: ort.adresse,
          neu: !weiter, fortsetzen: weiter, geschichte: { [art]: true } })
      }
      const ort = this.karte.orte.find(v => v.raum === m.raum)
      if (!ort?.offen) return { gesperrt: m.raum, hinweis: this.aufgabe(ort ?? this.karte.naechster) }
      if (this.crewabend && ort.raum === this.karte.naechster.raum) return this.start(this.weiter)
      if (this.wiederImWaterbridge && ort.raum === 'waterbridge')
        return this.start({ art: 'auftritt', raum: ort.raum, adresse: ort.adresse, kapitel: 3, plus: 3, neu: true })
      if (!ort.nr && this.karte.zweiterBarn) return this.start(this.weiter)
      return this.start({ art: 'auftritt', raum: ort.raum, adresse: ort.adresse, fortsetzen: d.auftritt?.raum === ort.raum,
        leicht: !ort.nr && !d.geuebt, kapitel: ort.besucht || ort.nr === 0 ? null : ort.nr })
    }
    if (m.gesperrt || (m.raum && ['ort', 'endlos', 'takt', 'zahlen', 'eintrag'].includes(s) && this.istGesperrt(m.raum))) {
      return this.sperrMeldung(m.raum)
    }
    if (s === 'buch') return this.auf('eintrag', { blatt: d.buch[+m.id] })
    if (s === 'einstellungen') return this.stelle(1)
    if (s === 'start' || s === 'nacht') {
      if (f.extra) return this.klick(f.extra)
      if (s === 'start' && m.id === 'mina2252' && this.mina2252) return { comic: 12, zusatz: 'applaus857' }
      if (m.id === 'weiter') return this.start(this.weiter)
      if (m.id === 'marathon') return this.start(d.marathon ? historie(d.marathon, 'marathon') :
        { art: 'marathon', raum: 'kstreet', adresse: '/?marathon=neu' })
      if (m.id === 'takt') {
        if (this.istGesperrt(m.raum)) return this.sperrMeldung(m.raum)
        return this.start({ art: 'takt', raum: m.raum, adresse: d.orte.find(o => o.raum === m.raum).takt })
      }
    }
    if (m.adresse) {
      const art = s === 'eintrag' ? 'ort' : s === 'zahlen' ? 'nacht' : s
      this.auswahl[s] = m.id
      const adresse = !this.gefuehrt && nur && lokal.find(o => o.raum === m.raum)?.nur || m.adresse
      return this.start({ art, raum: m.raum, adresse, neu: s === 'nacht', fortsetzen: d[art]?.adresse === adresse && s !== 'nacht' })
    }
    this.auf(m.id, m.id === 'runde' ? { schritt: 0 } : {})
  }
  klick(id, d) {
    if (this.gefuehrt && mehrraum.has(id)) return
    if (this.seite === 'start' && id === 'endlos') return this.auf('endlos')
    if (this.seite === 'start' && id === 'marathon') {
      this.auf('nacht')
      return this.klick(id, d)
    }
    if (!this.liste.some(o => o.id === id)) return
    this.markieren(id)
    return d === 1 || d === -1 ? this.stelle(d) : this.waehlen(d === 'nur')
  }
  ziffer(i, umschalt) {
    if (this.gefuehrt) return
    const seite = this.f.blatt ?? 0
    if (i === 0) {
      if (this.seite === 'start') this.auf('zahlen', { blatt: 1 })
      else { this.f.blatt = (seite + 1) % Math.ceil(lokal.length / JE_SEITE); this.markieren(this.liste[0].id) }
      return
    }
    const r = lokal[seite * JE_SEITE + i - 1]
    if (!r) return
    if (this.istGesperrt(r.raum)) return this.sperrMeldung(r.raum)
    return this.start({ art: 'nacht', raum: r.raum, adresse: umschalt && r.nur || r.adresse })
  }
  tippen(t) {
    const f = this.f
    const quelle = this.seite === 'spieler' ? this.liste.filter(x => x.id !== 'neu' && x.id !== 'umbenennen') : this.liste
    if (this.seite === 'nacht') {
      // F vor Full Night, Fu bleibt Full Night. Nur sichtbare Touren wählen.
      const abend = abendTreffer(this.stand.abende, t)
      if (abend && quelle.some(x => x.id === abend.wort)) {
        f.id = abend.wort
        f.wort = t
        return true
      }
    }
    const l = quelle.filter(x => trifft(x.text, t) || x.bisher2943 && trifft(x.bisher2943,t) ||
      this.seite === 'start' && x.id === 'tutorial' && trifft(this.t('start.tutorial'), t) ||
      this.seite === 'start' && x.id === 'spieler' && this.sprache === 'de' && trifft('Spieler', t))
    if (this.seite === 'frage') {
      const w = kurz(t)
      if (w && ('ja'.startsWith(w) || 'yes'.startsWith(w))) { f.id = 'ja'; f.wort = t; return true }
      if (w && ('nein'.startsWith(w) || 'no'.startsWith(w))) { f.id = 'nein'; f.wort = t; return true }
    }
    if (this.seite === 'start') {
      const w2943=kurz(t)
      const ziel2943=l.find(o=>o.modus2943==='frei' && trifft(o.text,t) ||
        o.modus2943==='story' && w2943.length>=2 && trifft(o.text,t))
      if(ziel2943){this.markieren(ziel2943.id); f.wort=t; return true}
      const bef = startBefehl(this._sprache, t, { abende: this.gefuehrt ? [] : this.stand.abende, trefferAnzahl: l.length })
      if (bef && (!this.gefuehrt || bef.art === 'marke' && quelle.some(o => o.id === bef.id))) {
        if (bef.art === 'abendSofort') return this.start({ art: 'nacht', adresse: bef.abend.adresse, raum: bef.abend.raum })
        if (bef.art === 'abend') { f.wort = t; f.id = 'nacht'; f.abend = bef.abend.wort; return true }
        if (bef.art === 'extra') { this.markieren(bef.id); f.extra = bef.extra; f.wort = t; return true }
        if (bef.art === 'marke') { this.markieren(bef.id); if (bef.wort !== false) f.wort = t; return true }
      }
    }
    if (!l.length) return false
    delete f.extra
    f.id = l.find(x => normal(x.text) === normal(t))?.id
      ?? l.find(x => x.raum && kurz(this.raumtitel(x.raum)) === kurz(t))?.id
      ?? l.find(x => x.id === f.id)?.id
      ?? l[0].id
    f.wort = t
    if (this.seite === 'spieler') {
      const idx = this.spielerIndex(f.id)
      if (idx >= 0) f.anker = idx
    }
    return true
  }
  taste(k, e = {}) {
    const { f, seite: s } = this
    if (e.repeat && !k.startsWith('Arrow') && k !== 'Backspace') return
    if (this.frei2944 && s === 'ort' && !f.wort && (k === 'i' || k === 'I')) return this.auf('einstellungen')
    if (k === 'Escape') return this.zurueck()
    if (s === 'runde') {
      if (f.schritt === uebung.length) return k === 'Enter' ? this.waehlen() : undefined
      if (k.toLowerCase() === uebung[f.schritt]) { f.schritt++; f.falsch = false }
      else if (k.length === 1) f.falsch = true
      return
    }
    if (s === 'finger' && k !== 'Enter') {
      const a = reihe(this.v.layout) + ' '
      if (a.includes(k.toLowerCase())) f.griff = k.toLowerCase()
      else if (k.startsWith('Arrow')) f.griff = a[(a.indexOf(f.griff ?? 'f') + a.length + (['ArrowLeft', 'ArrowUp'].includes(k) ? -1 : 1)) % a.length]
      return
    }
    if (s === 'start' || s === 'zahlen') {
      const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1] ?? (/^\d$/.test(k) ? k : null)
      if (n != null) return this.ziffer(+n, e.shiftKey)
      if (k === 'Tab') return this.auf('spieler')
      if (k === '+' && s === 'start') { this.auf('spieler'); return this.auf('neu') }
      if (s === 'start' && f.id === 'takt' && k === 'ArrowRight') return this.auf('takt')
    }
    if (k === 'Enter') {
      if (!this.gefuehrt && s === 'start' && f.abend) { const a = this.stand.abende.find(x => x.wort === f.abend); return this.start({ art: 'nacht', adresse: a.adresse, raum: a.raum }) }
      return this.waehlen(e.shiftKey)
    }
    this.loescheFehler(); delete f.abend; delete f.extra
    if (k === 'Backspace') {
      f.wort = [...f.wort].slice(0, -1).join(''); f.frisch = false
      if (s === 'spieler') {
        if (f.wort && !this.tippen(f.wort)) f.id = 'neu'
      } else if (s !== 'neu' && s !== 'umbenennen' && f.wort) this.tippen(f.wort)
      return
    }
    if (s === 'neu' || s === 'umbenennen') {
      this.tippeName(k)
      return
    }
    if (s === 'spieler') {
      if (k === '+') return this.markieren('neu')
      const c = k.normalize('NFC')
      if (ERLAUBT_ZEICHEN.test(c)) {
        // Steht die Markierung auf "+ Neuer Spieler", öffnet direktes Tippen sofort die Eingabe.
        if (f.id === 'neu' && (!f.wort || f.frisch)) {
          this.auf('neu')
          this.tippeName(k)
          return
        }
        this.tippeName(k)
        if (f.wort && !this.tippen(f.wort)) f.id = 'neu'
        return
      }
      if ([...c].length === 1) {
        this.setzeFehler('fehler.zeichenVerboten')
        return
      }
    }
    if (s === 'einstellungen' && ['ArrowLeft', 'ArrowRight', '+', '-'].includes(k))
      return this.stelle(k === 'ArrowRight' || k === '+' ? 1 : -1)
    const l = this.liste
    if (!l.length) return
    if (k === 'Home' || k === 'End') {
      this.markieren(l[k === 'Home' ? 0 : l.length - 1].id)
      if (s === 'spieler' && k === 'Home') f.anker = 0
      return
    }
    if (k === 'PageUp' || k === 'PageDown') {
      const pos = Math.max(0, l.findIndex(x => x.id === f.id))
      const ziel = Math.max(0, Math.min(l.length - 1, pos + (k === 'PageDown' ? 6 : -6)))
      this.markieren(l[ziel].id)
      if (s === 'spieler' && ziel === 0) f.anker = 0
      return
    }
    if (k.startsWith('Arrow') || k === 'Tab') {
      const d = ['ArrowUp', 'ArrowLeft'].includes(k) || k === 'Tab' && e.shiftKey ? -1 : 1
      const von = l.findIndex(x => x.id === f.id)
      if (s === 'start' && this.startspalten === Math.ceil(l.length / 2) &&
          von >= 0 && (k === 'ArrowUp' || k === 'ArrowDown')) {
        const n = this.startspalten
        const ziel = von < n ? Math.min(von + n, l.length - 1) : von - n
        return this.markieren(l[ziel].id)
      }
      const ziel = (von + d + l.length) % l.length
      this.markieren(l[ziel].id)
      if (s === 'spieler' && ziel === 0 && von === l.length - 1) f.anker = 0
      return
    }
    if (k.length !== 1) return
    const wort = (f.frisch ? '' : f.wort) + k
    f.frisch = false
    const r = this.tippen(wort) || this.tippen(k)
    if (s === 'frage' && frageAntwort(this._sprache, f.wort)) return this.waehlen()
    if (r && r !== true) return r
  }
}
