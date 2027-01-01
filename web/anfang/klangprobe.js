/**
 * Optionale Klangprobe vor dem Spiel (Plakat-Menü, eigene Seite).
 *
 * Ablauf:
 *   1. 'links'  (Taste 'f')  : kurzer, leiser, unmusikalischer Testklick links.
 *   2. 'rechts' (Taste 'j')  : kurzer, leiser Testklick rechts, danach ruhiger Takt.
 *   3. 'takt'   (Taste ' ')  : 12-mal im ruhigen Takt klopfen (optional, jederzeit überspringbar).
 *   4. 'fertig' (Taste 'r')  : grobe Schätzung (oder Hinweis), Wiederholung mit 'r'.
 *
 * Einbindung im Plakat-Menü (ohne DOM, ohne Speicherzugriff):
 *   const probe = new Klangprobe({ ctx: vorhoeren.ctx, laut: stumm ? 0 : einstellungen.laut })
 *   // Vorhören während der Probe leise/stumm stellen, gemeinsamen AudioContext weiterverwenden.
 *   // Lautstärke/Stumm vom Menü weiterreichen:
 *   probe.stelle(stumm ? 0 : einstellungen.laut)
 *   // Tasten (Caller filtert e.repeat und behält Enter, Escape, F9):
 *   if (probe.tippe(e.key)) zeichne(probe.ansicht())
 *   // Ergebnis nur auf ausdrücklichen Wunsch des Spielers übernehmen (nie automatisch speichern):
 *   const stand = probe.ansicht()
 *   if (stand.fertig && stand.ergebnis) {
 *     einstellungen.versatz[stand.ergebnis.weg] = stand.ergebnis.versatz
 *   }
 *   // Beim Verlassen der Seite immer aufräumen (schließt/suspendiert ctx nicht):
 *   probe.ende()
 *
 * Abgleich und keine Doppelkorrektur:
 *   Der Testklick wird auf der Tonuhr (ctx.currentTime) geplant. Der Mensch hört ihn erst nach
 *   der gesamten Ausgabeverzögerung (Web Audio + System + Funk) und klopft im Mittel um VORSPRUNG
 *   (30 ms) zu früh mit. Der geschätzte Versatz enthält ctx.outputLatency bereits vollständig,
 *   genau wie kern/abgleich.js und spiel.js. ctx.outputLatency wird daher NICHT zusätzlich addiert,
 *   sondern nur zur Einordnung in 'funk' oder 'kabel' herangezogen.
 */

/** Mittlerer menschlicher Vorlauf beim Mitklopfen in Sekunden (wie kern/abgleich.js). */
export const VORSPRUNG = 0.03

/** Abstand zwischen zwei ruhigen Taktklicks in Sekunden (120 BPM). */
export const SCHLAG = 0.5

/** Anzahl der Klopfschläge für den optionalen Taktabgleich. */
export const KLOPFER_ZIEL = 12

const VORLAUF = 0.5 // ruhige Pause zwischen Rechts-Klick und erstem Taktklick
const VORAUS = 1.05 // Vorlaufzeit der Web-Audio-Planung (mindestens zwei Schläge voraus)
const TAKT_INTERVALL_MS = 100
const KLICK_DAUER = 0.022 // 22 ms kurzer, weicher Rauschimpuls ohne Tonhöhe
const MAX_PEGEL = 0.14 // sehr leiser, ohrenschonender Höchstpegel für Testklicks
const START_LAUT = 0.25 // sehr leiser Standardwert, falls kein laut übergeben wird
const RAMPE_AN = 0.012 // weiche Glättung gegen Pegelsprünge
const RAMPE_AUS = 0.006 // schnelles, klickfreies Stummschalten
const MIN_SCHLAEGE = 5 // Mindestzahl verwertbarer Klopfer (wie kern/abgleich.js)
const MAX_STREUUNG = 0.06 // maximale Kreisstreuung in Sekunden (wie kern/abgleich.js)
const AUSREISSER_GRENZE = 0.065 // Vorprüfung gegen planloses Klopfen (wie kern/abgleich.js)
const AUSREISSER_ZIEL = 0.035 // Zielstreuung für schrittweise Ausreißer-Entfernung
const AUSREISSER_ENG = 0.025 // enge Grenze für einzelne harte Gegenphasen-Ausreißer
const MAX_VERSATZ = 0.45 // obere Plausibilitätsgrenze in Sekunden (wie spiel.js)
const FUNK_AB = 0.12 // Standardschwelle für Funk-Ausgabe (wie spiel.js)
const FUNK_MITTE = 0.06 // untere Meldeschwelle bei hohem Klopfversatz (wie spiel.js)
const FUNK_VERSATZ = 0.13 // Klopfversatz-Grenze für Funk-Einordnung (wie spiel.js)

const klemm = (x, a, b) => Math.min(b, Math.max(a, x))

/**
 * Rechnet eine normierte Lautstärke (0..1) in einen sehr leisen Web-Audio-Pegel um.
 * Folgt der Spielkurve (laut ** 1.7), bleibt aber deutlich unter Musikpegel.
 * @param {number} laut normiert 0..1
 * @returns {number} Web-Audio-Gain in [0, MAX_PEGEL]
 */
export function pegelFuer(laut) {
  if (!Number.isFinite(laut) || laut <= 0) return 0
  return MAX_PEGEL * (Math.min(1, laut) ** 1.7)
}

/**
 * Ordnet den Ausgabeweg nach den Konventionen von spiel.js als 'funk' oder 'kabel' ein.
 * @param {{outputLatency?: number, baseLatency?: number, versatz?: number}} [daten]
 * @returns {'funk'|'kabel'}
 */
export function erkenneWeg({ outputLatency = 0, baseLatency = 0, versatz = 0 } = {}) {
  const out = Number.isFinite(outputLatency) && outputLatency > 0 ? outputLatency : 0
  const basis = Number.isFinite(baseLatency) && baseLatency > 0 ? baseLatency : 0
  const gemeldet = out || basis
  if (gemeldet > FUNK_AB) return 'funk'
  if (gemeldet > FUNK_MITTE && versatz > FUNK_VERSATZ) return 'funk'
  if (!out && versatz > FUNK_VERSATZ) return 'funk'
  return 'kabel'
}

function kreismittel(zeiten, start, schlagdauer) {
  let x = 0
  let y = 0
  for (const t of zeiten) {
    const p = (((t - start) / schlagdauer) % 1 + 1) % 1
    const w = p * 2 * Math.PI
    x += Math.cos(w)
    y += Math.sin(w)
  }
  const n = zeiten.length || 1
  const r = Math.hypot(x, y) / n
  const mitte = (Math.atan2(y, x) / (2 * Math.PI) + 1) % 1
  const streuung = Math.sqrt(Math.max(0, -2 * Math.log(Math.max(r, 1e-6)))) / (2 * Math.PI) * schlagdauer
  let versatz = mitte * schlagdauer + VORSPRUNG
  if (versatz > schlagdauer * 0.97) versatz -= schlagdauer
  return { versatz: Math.max(0, versatz), streuung }
}

function entferneAusreisser(liste, start, schlagdauer, hoechstens, ziel = AUSREISSER_ZIEL) {
  let aktuell = liste
  const streu = x => kreismittel(x, start, schlagdauer).streuung
  const minRest = Math.max(6, liste.length - hoechstens)
  for (let k = 0; k < hoechstens && aktuell.length > minRest && streu(aktuell) > ziel; k++) {
    let beste = aktuell
    let besteStreu = Infinity
    for (let i = 0; i < aktuell.length; i++) {
      const ohne = aktuell.filter((_, j) => j !== i)
      const s = streu(ohne)
      if (s < besteStreu) {
        besteStreu = s
        beste = ohne
      }
    }
    aktuell = beste
  }
  return aktuell
}

function median(werte) {
  if (!werte.length) return 0
  const sortiert = [...werte].sort((a, b) => a - b)
  const m = Math.floor(sortiert.length / 2)
  return sortiert.length % 2 ? sortiert[m] : (sortiert[m - 1] + sortiert[m]) / 2
}

/**
 * Reine Schätzfunktion für den Taktabgleich (kompatibel mit kern/abgleich.js und spiel.js).
 * Filtert ungültige Werte und zu schnelle Doppelanschläge, verwirft bei >= 10 Schlägen die
 * ersten beiden Einschwing-Schläge, bereinigt höchstens zwei Ausreißer und meldet nur dann
 * ein Ergebnis, wenn Streuung und Plausibilität sicher sind.
 *
 * @param {number[]} klopfer Zeitpunkte der Anschläge in Sekunden der Tonuhr
 * @param {{start?: number, schlagdauer?: number, outputLatency?: number, baseLatency?: number}} [optionen]
 * @returns {{
 *   versatz: number,
 *   streuung: number,
 *   sicher: boolean,
 *   zahl: number,
 *   weg: 'funk'|'kabel',
 *   ergebnis: {weg: 'funk'|'kabel', versatz: number, zahl: number}|null
 * }}
 */
export function schaetzeVersatz(
  klopfer,
  { start = 0, schlagdauer = SCHLAG, outputLatency = 0, baseLatency = 0 } = {}
) {
  const leer = {
    versatz: 0,
    streuung: Infinity,
    sicher: false,
    zahl: 0,
    weg: erkenneWeg({ outputLatency, baseLatency, versatz: 0 }),
    ergebnis: null
  }
  if (!Array.isArray(klopfer) || !Number.isFinite(start) || !Number.isFinite(schlagdauer) || schlagdauer <= 0) {
    return leer
  }

  // Ungültige Zeitstempel aussortieren und chronologisch ordnen
  const gueltig = klopfer.filter(t => typeof t === 'number' && Number.isFinite(t)).sort((a, b) => a - b)
  if (!gueltig.length) return leer

  // Doppelanschläge und schnelles Hämmern erkennen (unter 35 % einer Schlagdauer)
  const minAbstand = schlagdauer * 0.35
  const einzeln = []
  let doppelt = 0
  for (const t of gueltig) {
    if (einzeln.length > 0 && t - einzeln[einzeln.length - 1] < minAbstand) {
      doppelt++
      continue
    }
    einzeln.push(t)
  }

  const zahl = einzeln.length
  const maxDoppelt = Math.min(2, Math.floor(gueltig.length / 4))
  if (zahl < MIN_SCHLAEGE || doppelt > maxDoppelt) {
    return { ...leer, zahl }
  }

  // Erste zwei Schläge zum Einfinden verwerfen, sobald genug Schläge vorliegen
  const kern = einzeln.slice(einzeln.length >= 10 ? 2 : 0)
  const roh = kreismittel(kern, start, schlagdauer)
  const maxAusreisser = kern.length > 8 ? 2 : kern.length >= 7 ? 1 : 0

  let bereinigt = kern
  let auswertung = roh
  let sicher = false

  if (roh.streuung <= AUSREISSER_GRENZE) {
    if (maxAusreisser > 0) {
      bereinigt = entferneAusreisser(kern, start, schlagdauer, maxAusreisser)
      auswertung = kreismittel(bereinigt, start, schlagdauer)
    }
    sicher = bereinigt.length >= MIN_SCHLAEGE && auswertung.streuung < MAX_STREUUNG
  } else if (maxAusreisser > 0) {
    // Gegen einzelne harte Ausreißer robust bleiben, aber gegen planloses Klopfen streng prüfen
    const eng = entferneAusreisser(kern, start, schlagdauer, maxAusreisser, AUSREISSER_ENG)
    const engWert = kreismittel(eng, start, schlagdauer)
    if (eng.length >= MIN_SCHLAEGE && engWert.streuung < AUSREISSER_ENG) {
      bereinigt = eng
      auswertung = engWert
      sicher = true
    }
  }

  const versatz = (Math.round(Math.max(0, auswertung.versatz) * 1000) / 1000) || 0
  if (versatz >= MAX_VERSATZ) sicher = false

  const weg = erkenneWeg({ outputLatency, baseLatency, versatz })
  return {
    versatz,
    streuung: auswertung.streuung,
    sicher,
    zahl,
    weg,
    ergebnis: sicher ? { weg, versatz, zahl } : null
  }
}

/**
 * Erzeugt einen kurzen, weichen, unmusikalischen Rauschimpuls ohne Tonhöhe (Mono-Grundform).
 * Deterministisch, gleichstromfrei und mit sanftem Ein- und Ausblenden an beiden Rändern.
 */
function baueGrundklick(sampleRate) {
  const fs = Number.isFinite(sampleRate) && sampleRate > 0 ? sampleRate : 48000
  const laenge = Math.max(32, Math.round(fs * KLICK_DAUER))
  const roh = new Float32Array(laenge)

  // Deterministischer LCG für reproduzierbares, neutrales Rauschen
  let zustand = 0x5a17c3d1
  const zufall = () => {
    zustand = (Math.imul(zustand, 1664525) + 1013904223) >>> 0
    return (zustand / 0x100000000) * 2 - 1
  }

  // Bandformung (ca. 450 Hz bis 1900 Hz): gut hörbar ohne scharfes Zischen und ohne Tonhöhe
  const aHp = Math.exp(-2 * Math.PI * Math.min(450, fs * 0.1) / fs)
  const aTp = 1 - Math.exp(-2 * Math.PI * Math.min(1900, fs * 0.25) / fs)
  let xAlt = 0
  let hp = 0
  let tp1 = 0
  let tp2 = 0
  let summe = 0

  for (let i = 0; i < laenge; i++) {
    const x = zufall()
    hp = aHp * (hp + x - xAlt)
    xAlt = x
    tp1 += aTp * (hp - tp1)
    tp2 += aTp * (tp1 - tp2)
    roh[i] = tp2
    summe += tp2
  }

  const mittel = summe / laenge
  const probe = new Float32Array(laenge)
  let spitze = 0

  for (let i = 0; i < laenge; i++) {
    const t = i / fs
    const rest = (laenge - 1 - i) / fs
    const ein = t < 0.002 ? 0.5 - 0.5 * Math.cos(Math.PI * t / 0.002) : 1
    const ab = Math.exp(-t / 0.0055)
    const aus = rest < 0.003 ? 0.5 - 0.5 * Math.cos(Math.PI * rest / 0.003) : 1
    const w = ((roh[i] - mittel) * ein * ab * aus) || 0
    probe[i] = w
    const a = Math.abs(w)
    if (a > spitze) spitze = a
  }

  if (spitze > 0) {
    for (let i = 0; i < laenge; i++) probe[i] = (probe[i] / spitze) || 0
  }
  return { probe, fs }
}

function baueStereoPuffer(ctx, probe, fs, seite) {
  const puffer = ctx.createBuffer(2, probe.length, fs)
  if (!puffer || typeof puffer.getChannelData !== 'function') return puffer
  const links = puffer.getChannelData(0)
  const rechts = puffer.getChannelData(1)
  if (seite === 'links') {
    for (let i = 0; i < probe.length; i++) links[i] = probe[i]
  } else if (seite === 'rechts') {
    for (let i = 0; i < probe.length; i++) rechts[i] = probe[i]
  } else {
    // Gleiche Lautheit in der Mitte wie auf einem Einzelkanal
    for (let i = 0; i < probe.length; i++) {
      const w = probe[i] * Math.SQRT1_2
      links[i] = w
      rechts[i] = w
    }
  }
  return puffer
}

function rampe(param, ziel, zeit, tau) {
  if (!param) return
  if (typeof param.cancelScheduledValues === 'function') param.cancelScheduledValues(zeit)
  if (typeof param.setTargetAtTime === 'function') {
    param.setTargetAtTime(ziel, zeit, tau)
  } else if (typeof param.linearRampToValueAtTime === 'function') {
    if (typeof param.setValueAtTime === 'function') {
      param.setValueAtTime(Number.isFinite(param.value) ? param.value : 0, zeit)
    }
    param.linearRampToValueAtTime(ziel, zeit + tau)
  } else {
    param.value = ziel
  }
}

function pruefeKontext(ctx) {
  if (!ctx || typeof ctx !== 'object') return 'nicht-unterstuetzt'
  if (
    typeof ctx.createGain !== 'function' ||
    typeof ctx.createBuffer !== 'function' ||
    typeof ctx.createBufferSource !== 'function' ||
    !ctx.destination
  ) {
    return 'nicht-unterstuetzt'
  }
  if (ctx.state === 'closed') return 'abgelehnt'
  return null
}

/**
 * Zustands- und Tonsteuerung für die optionale Klangprobe im Plakat-Menü.
 */
export class Klangprobe {
  #ctx = null
  #uhr
  #laut
  #phase = 'links'
  #grund = null // null | 'nicht-unterstuetzt' | 'abgelehnt'
  #beendet = false
  #ausgang = null
  #taktRegler = null
  #puffer = null
  #quellen = new Set()
  #timer = null
  #taktStart = 0
  #ctxStart = 0
  #naechsterSchlag = 0
  #klopfer = []
  #outProben = []
  #basisProben = []
  #ergebnis = null

  /**
   * @param {{ctx?: AudioContext, laut?: number, jetzt?: () => number}} [optionen]
   *   ctx: bestehender gemeinsamer AudioContext (wird nie geschlossen, ersetzt oder suspendiert)
   *   laut: normierte Lautstärke 0..1 (0 = stumm; fehlt der Wert, startet die Probe sehr leise)
   *   jetzt: optionale Zeitquelle in Sekunden, Standard () => ctx.currentTime
   */
  constructor({ ctx = null, laut, jetzt } = {}) {
    this.#ctx = ctx
    this.#uhr = typeof jetzt === 'function' ? jetzt : () => this.#ctxZeit()
    this.#laut = Number.isFinite(laut) ? klemm(laut, 0, 1) : START_LAUT

    const fehler = pruefeKontext(ctx)
    if (fehler) {
      this.#grund = fehler
      this.#phase = 'fertig'
      return
    }

    try {
      const ausgang = this.#ausgang = ctx.createGain()
      const taktRegler = this.#taktRegler = ctx.createGain()
      // Immer still beginnen und ohne Sprung auf den leisen Zielpegel führen
      ausgang.gain.value = 0
      taktRegler.gain.value = 0
      taktRegler.connect(ausgang)
      ausgang.connect(ctx.destination)

      const { probe, fs } = baueGrundklick(ctx.sampleRate)
      this.#puffer = {
        links: baueStereoPuffer(ctx, probe, fs, 'links'),
        rechts: baueStereoPuffer(ctx, probe, fs, 'rechts'),
        mitte: baueStereoPuffer(ctx, probe, fs, 'mitte')
      }

      const ziel = pegelFuer(this.#laut)
      if (ziel > 0) rampe(ausgang.gain, ziel, this.#ctxZeit(), RAMPE_AN)
    } catch {
      this.#bereinigeKnoten()
      this.#grund = 'nicht-unterstuetzt'
      this.#phase = 'fertig'
    }
  }

  /**
   * Ändert die Lautstärke sofort und ohne Pegelsprung. 0 schaltet sofort stumm.
   * @param {number} laut normiert 0..1
   */
  stelle(laut) {
    if (!Number.isFinite(laut)) return
    this.#laut = klemm(laut, 0, 1)
    if (this.#beendet || this.#grund || !this.#ausgang) return
    const ziel = pegelFuer(this.#laut)
    rampe(this.#ausgang.gain, ziel, this.#ctxZeit(), ziel === 0 ? RAMPE_AUS : RAMPE_AN)
  }

  /**
   * Verarbeitet rohe Tastendrücke (e.key; Aufrufer filtert e.repeat und behält Enter/Escape/F9).
   * @param {string} key roher Wert von e.key ('f', 'j', ' ', 'r')
   * @returns {boolean} true, wenn die Taste von der Klangprobe verarbeitet wurde
   */
  tippe(key) {
    if (this.#beendet || this.#grund || typeof key !== 'string') return false
    if (this.#ctx?.state === 'closed') {
      this.#blockiere('abgelehnt')
      return false
    }

    const taste = key === ' ' ? ' ' : key.toLowerCase()

    if (this.#phase === 'links' && taste === 'f') {
      this.#wecke()
      if (this.#grund || !this.#spieleKlick('links', this.#ctxZeit(), this.#ausgang)) return false
      this.#phase = 'rechts'
      return true
    }

    if (this.#phase === 'rechts' && taste === 'j') {
      this.#wecke()
      const ctxJetzt = this.#ctxZeit()
      if (this.#grund || !this.#spieleKlick('rechts', ctxJetzt, this.#ausgang)) return false
      this.#starteTakt(ctxJetzt)
      return !this.#grund
    }

    if (this.#phase === 'takt' && taste === ' ') {
      this.#wecke()
      if (this.#grund) return false
      this.#klopfer.push(this.#jetzt())
      this.#messeLatenz()
      if (this.#klopfer.length >= KLOPFER_ZIEL) {
        this.#schliesseTaktAb()
      } else {
        this.#planeKlicks()
      }
      return true
    }

    if (this.#phase === 'fertig' && taste === 'r') {
      this.#stoppeTakt()
      this.#stoppeQuellen()
      this.#klopfer = []
      this.#outProben = []
      this.#basisProben = []
      this.#ergebnis = null
      this.#phase = 'links'
      return true
    }

    return false
  }

  /**
   * Liefert die aktuelle Ansichtsbeschreibung für den Bildschirm des Plakat-Menüs.
   * @returns {{
   *   phase: 'links'|'rechts'|'takt'|'fertig',
   *   titel: string,
   *   hinweis: string,
   *   taste: 'f'|'j'|' '|'r'|null,
   *   n: number,
   *   von: number,
   *   fertig: boolean,
   *   ergebnis: {weg: 'funk'|'kabel', versatz: number, zahl: number}|null
   * }}
   */
  ansicht() {
    if (!this.#grund && !this.#beendet && this.#ctx?.state === 'closed') {
      this.#blockiere('abgelehnt')
    }

    const von = KLOPFER_ZIEL
    const n = this.#klopfer.length
    const ergebnis = this.#ergebnis ? { ...this.#ergebnis } : null

    if (this.#grund === 'nicht-unterstuetzt') {
      return {
        phase: 'fertig',
        titel: 'Ton hier nicht verfügbar',
        hinweis: 'Web Audio wird hier nicht unterstützt oder ist nicht bereit. Überspring die Probe ohne Abgleich.',
        taste: null,
        n: 0,
        von,
        fertig: true,
        ergebnis: null
      }
    }

    if (this.#grund === 'abgelehnt') {
      return {
        phase: 'fertig',
        titel: 'Ton nicht freigegeben',
        hinweis: 'Der Browser gibt die Tonausgabe nicht frei. Überspring die Probe ohne Abgleich.',
        taste: null,
        n: 0,
        von,
        fertig: true,
        ergebnis: null
      }
    }

    const stumm = this.#laut === 0

    if (this.#phase === 'links') {
      return {
        phase: 'links',
        titel: 'Linkes Ohr',
        hinweis: stumm
          ? 'Ton ist stumm. Mach erst etwas lauter, dann drück f für einen Klick links.'
          : 'Drück f für einen leisen Klick links. Du kannst die Probe jederzeit überspringen.',
        taste: this.#beendet ? null : 'f',
        n: 0,
        von,
        fertig: false,
        ergebnis: null
      }
    }

    if (this.#phase === 'rechts') {
      return {
        phase: 'rechts',
        titel: 'Rechtes Ohr',
        hinweis: stumm
          ? 'Ton ist stumm. Mach erst etwas lauter, dann drück j für einen Klick rechts.'
          : 'Klick links gespielt. Drück j für einen leisen Klick rechts.',
        taste: this.#beendet ? null : 'j',
        n: 0,
        von,
        fertig: false,
        ergebnis: null
      }
    }

    if (this.#phase === 'takt') {
      return {
        phase: 'takt',
        titel: 'Taktabgleich (optional)',
        hinweis: stumm
          ? 'Ton ist stumm. Mach erst etwas lauter, sonst hörst du den Takt nicht.'
          : n === 0
            ? 'Klick rechts gespielt. Klopf 12-mal mit der Leertaste zum leisen Klick, oder überspring ohne Abgleich.'
            : 'Im ruhigen Takt mit der Leertaste weiterklopfen, oder ohne Abgleich überspringen.',
        taste: this.#beendet ? null : ' ',
        n,
        von,
        fertig: false,
        ergebnis: null
      }
    }

    if (ergebnis) {
      const wegText = ergebnis.weg === 'funk' ? 'Funk' : 'Kabel'
      return {
        phase: 'fertig',
        titel: 'Schätzung bereit',
        hinweis: `Die Schätzung für ${wegText} beruht auf ${ergebnis.zahl} Schlägen. Eingabe speichert sie. Mit R nochmal testen oder mit Esc zurück.`,
        taste: this.#beendet ? null : 'r',
        n,
        von,
        fertig: true,
        ergebnis
      }
    }

    return {
      phase: 'fertig',
      titel: 'Schätzung unklar',
      hinweis: 'Für eine Schätzung waren die Abstände zu unterschiedlich. Mit R nochmal testen oder mit Esc zurück. Dein bisheriger Wert bleibt erhalten.',
      taste: this.#beendet ? null : 'r',
      n,
      von,
      fertig: true,
      ergebnis: null
    }
  }

  /**
   * Räumt Timer, aktive Quellen und eigene Knoten vollständig und idempotent auf.
   * Der gemeinsame AudioContext bleibt offen und unverändert.
   */
  ende() {
    if (this.#beendet) return
    this.#beendet = true
    this.#stoppeTakt()
    this.#stoppeQuellen()
    this.#bereinigeKnoten()
    this.#puffer = null
  }

  #jetzt() {
    const t = this.#uhr()
    return Number.isFinite(t) ? t : 0
  }

  #ctxZeit() {
    const t = this.#ctx?.currentTime
    return Number.isFinite(t) ? t : 0
  }

  #wecke() {
    if (!this.#ctx || this.#ctx.state !== 'suspended') return
    if (typeof this.#ctx.resume !== 'function') {
      this.#blockiere('abgelehnt')
      return
    }
    try {
      const versprechen = this.#ctx.resume()
      if (versprechen && typeof versprechen.then === 'function') {
        versprechen.catch(() => {
          if (!this.#beendet) this.#blockiere('abgelehnt')
        })
      }
    } catch {
      this.#blockiere('abgelehnt')
    }
  }

  #blockiere(grund) {
    this.#grund = grund
    this.#phase = 'fertig'
    this.#ergebnis = null
    this.#stoppeTakt()
    this.#stoppeQuellen()
  }

  #messeLatenz() {
    if (!this.#ctx || this.#ctx.state === 'suspended' || this.#ctx.state === 'closed') return
    if (Number.isFinite(this.#ctx.outputLatency) && this.#ctx.outputLatency > 0) {
      this.#outProben.push(this.#ctx.outputLatency)
    }
    if (Number.isFinite(this.#ctx.baseLatency) && this.#ctx.baseLatency > 0) {
      this.#basisProben.push(this.#ctx.baseLatency)
    }
  }

  #starteTakt(ctxJetzt) {
    this.#stoppeTakt()
    this.#phase = 'takt'
    this.#klopfer = []
    this.#outProben = []
    this.#basisProben = []
    this.#ergebnis = null

    const jetzt = this.#jetzt()
    this.#taktStart = jetzt + VORLAUF
    this.#ctxStart = ctxJetzt + VORLAUF
    this.#naechsterSchlag = 0
    this.#messeLatenz()

    // Taktklicks sanft einfahren, damit kein plötzlicher Pegelsprung entsteht
    if (this.#taktRegler?.gain) {
      const g = this.#taktRegler.gain
      if (typeof g.cancelScheduledValues === 'function') g.cancelScheduledValues(ctxJetzt)
      if (typeof g.setValueAtTime === 'function') g.setValueAtTime(0.55, ctxJetzt)
      else g.value = 0.55
      if (typeof g.setTargetAtTime === 'function') g.setTargetAtTime(1, this.#ctxStart, 0.35)
      else if (typeof g.linearRampToValueAtTime === 'function') g.linearRampToValueAtTime(1, this.#ctxStart + SCHLAG * 2)
      else g.value = 1
    }

    this.#planeKlicks()
    if (this.#beendet || this.#grund || this.#phase !== 'takt') return
    this.#timer = setInterval(() => this.#planeKlicks(), TAKT_INTERVALL_MS)
    this.#timer?.unref?.()
  }

  #planeKlicks() {
    if (this.#beendet || this.#grund || this.#phase !== 'takt') return
    if (this.#ctx?.state === 'closed') {
      this.#blockiere('abgelehnt')
      return
    }
    this.#messeLatenz()

    const jetzt = this.#jetzt()
    const minSchlag = Math.ceil((jetzt - this.#taktStart - 0.001) / SCHLAG)
    if (minSchlag > this.#naechsterSchlag) this.#naechsterSchlag = minSchlag

    let geplant = 0
    while (this.#taktStart + this.#naechsterSchlag * SCHLAG <= jetzt + VORAUS && geplant < 4) {
      const k = this.#naechsterSchlag++
      const ctxZeit = Math.max(this.#ctxZeit(), this.#ctxStart + k * SCHLAG)
      this.#spieleKlick('mitte', ctxZeit, this.#taktRegler)
      geplant++
    }
  }

  #schliesseTaktAb() {
    this.#stoppeTakt()
    this.#stoppeQuellen()
    const auswertung = schaetzeVersatz(this.#klopfer, {
      start: this.#taktStart,
      schlagdauer: SCHLAG,
      outputLatency: median(this.#outProben),
      baseLatency: median(this.#basisProben)
    })
    this.#ergebnis = auswertung.ergebnis
    this.#phase = 'fertig'
  }

  #spieleKlick(seite, zeit, ziel) {
    if (this.#beendet || this.#grund || !this.#ctx || !this.#puffer || !ziel) return false
    const ctxJetzt = this.#ctxZeit()
    if (this.#quellen.size > 64) {
      for (const alt of [...this.#quellen]) {
        if (ctxJetzt <= alt.ende) continue
        this.#quellen.delete(alt)
        try { alt.quelle.onended = null } catch {}
        if (!alt.getrennt) {
          alt.getrennt = true
          alt.beendet = true
          try { alt.quelle.disconnect() } catch {}
        }
      }
    }
    try {
      const startZeit = Math.max(ctxJetzt, zeit)
      const quelle = this.#ctx.createBufferSource()
      quelle.buffer = this.#puffer[seite]
      quelle.connect(ziel)
      const eintrag = { quelle, getrennt: false, beendet: false, ende: startZeit + KLICK_DAUER + 0.2 }
      const loesen = () => {
        if (eintrag.getrennt) return
        eintrag.getrennt = true
        eintrag.beendet = true
        this.#quellen.delete(eintrag)
        try { quelle.onended = null } catch {}
        try { quelle.disconnect() } catch {}
      }
      quelle.onended = loesen
      this.#quellen.add(eintrag)
      quelle.start(startZeit)
      return true
    } catch {
      this.#blockiere('abgelehnt')
      return false
    }
  }

  #stoppeTakt() {
    if (this.#timer != null) {
      clearInterval(this.#timer)
      this.#timer = null
    }
    if (this.#taktRegler?.gain) {
      rampe(this.#taktRegler.gain, 0, this.#ctxZeit(), RAMPE_AUS)
    }
  }

  #stoppeQuellen() {
    for (const eintrag of [...this.#quellen]) {
      this.#quellen.delete(eintrag)
      const { quelle } = eintrag
      try { quelle.onended = null } catch {}
      if (!eintrag.beendet) {
        eintrag.beendet = true
        try { quelle.stop() } catch {}
      }
      if (!eintrag.getrennt) {
        eintrag.getrennt = true
        try { quelle.disconnect() } catch {}
      }
    }
  }

  #bereinigeKnoten() {
    if (this.#taktRegler) {
      try {
        rampe(this.#taktRegler.gain, 0, this.#ctxZeit(), RAMPE_AUS)
        this.#taktRegler.disconnect()
      } catch {}
      this.#taktRegler = null
    }
    if (this.#ausgang) {
      try {
        rampe(this.#ausgang.gain, 0, this.#ctxZeit(), RAMPE_AUS)
        this.#ausgang.disconnect()
      } catch {}
      this.#ausgang = null
    }
  }
}
