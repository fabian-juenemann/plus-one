/** Eine Hand lernt weiter, auch wenn sie vom Plakat schon ins Spiel möchte.
 * Die Regie darf vorausplanen. Welcher Buchstabe wirklich folgt, entscheidet
 * erst die Hand beim Schreiben der letzten Zeile. */
import { Grundkurs } from '../anfang/grundkurs.js'

const nebenan = {
  f: 'F · linker Zeigefinger am Steg. Mittlere Reihe. In deinem Tempo.',
  j: 'J · rechter Zeigefinger am zweiten Steg',
  ' ': '␣ · Leertaste mit dem Daumen',
  a: 'A · linker kleiner Finger, drei Tasten links von F',
  d: 'D · linker Mittelfinger, links von F',
  s: 'S · linker Ringfinger, links von D',
  l: 'L · rechter Ringfinger, zwei Tasten rechts von J',
  e: 'E · linker Mittelfinger von D nach oben',
  n: 'N · rechter Zeigefinger von J nach links unten',
  k: 'K · rechter Mittelfinger, rechts von J',
  ö: 'Ö · rechter kleiner Finger, rechts von L'
}

const fingerEN = {
  f: 'F · Middle row. Left ridge, left index finger. Tap at your own pace.',
  j: 'J · Feel the other ridge with your right index finger.',
  ' ': '␣ · Press the space bar with your thumb',
  a: 'A · Left little finger, three keys left of F',
  d: 'D · Left middle finger, just left of F',
  s: 'S · Left ring finger, just left of D',
  l: 'L · Right ring finger, two keys right of J',
  e: 'E · Move your left middle finger up from D',
  n: 'N · Move your right index finger down and left from J',
  k: 'K · Right middle finger, just right of J',
  ö: 'Ö · Right little finger, just right of L'
}

export class Pultkurs {
  #lernhand897
  constructor({ layout, stand, sichere, kern, sprache = 'de', melde, textSprache, schreiben }) {
    const rest = schreiben?.zeile?.grundkurs ? schreiben.zeile.text.slice(schreiben.pos) : ''
    this.textSprache = textSprache ?? (layout.id === 'us' ? 'en' : 'de')
    this.kurs = new Grundkurs({ layout, stand, sprache, textSprache: this.textSprache, rest })
    const bruecken = lang => lang === 'en' ? ['fall', layout.id === 'us' ? 'dad' : 'fa']
      : [layout.id === 'us' ? 'lass' : 'da ja', 'ja']
    this.bruecken = bruecken(this.textSprache)
    this.en = sprache === 'en'
    this.melde = melde
    this.sichere = sichere
    this.layout = layout
    this.#lernhand897 = kern?.lernhand
    this.standort = null
    this.bekannt = kern?.weg === 'frei' || (!!kern?.lernt && (kern?.stand?.stufe ?? 0) > 0)
    // Ein anderer Tastatursatz beginnt mit eigenen Griffen.
    if (stand?.v !== 1 || stand.layout !== layout.id || typeof stand.fertig !== 'boolean') stand = null
    // Vom Tutorial in den Raum geht es zuerst mit den vertrauten Tasten.
    const s = this.kurs.ansicht()
    // Nur wer die erste F-Zeile hier begonnen hat, hat die Hand schon
    // auf der Taste. Beim Wiedereinstieg erst den Ruheplatz zeigen.
    this.hierAmF = s.nr === 0 && !s.pos && this.kurs.zustand().z === 0
    this.amPult = !!stand?.amPult
    this.beendet = false
    this.warm = !s.fertig && s.nr >= 3 && !s.pos && (!this.amPult || stand?.warm)
      ? 'f j fj' : ''
    this.bruecke = !s.fertig ? 0 : !this.amPult ? 2 : [1, 2].includes(stand?.bruecke) ? stand.bruecke : 0
    const pos = stand?.wortpos
    if (this.bruecke && (pos > 0 || rest)) {
      const alt = bruecken(this.textSprache === 'en' ? 'de' : 'en')
      const wort = alt[this.bruecke - 1]
      if ((pos ?? 0) < wort.length && (pos >= this.ganzesWort.length || rest === wort.slice(pos ?? 0)))
        this.bruecken[this.bruecke - 1] = wort
    }
    this.wortpos = Number.isInteger(pos) && pos > 0 && pos < this.ganzesWort?.length ? pos : 0
    // Wer nur auffrischt, behält Weg und Modell. Ein abgebrochener alter
    // Einstufungslauf hat noch keinen Weg und beginnt auf der Grundreihe.
    if (this.an && !this.bekannt && !kern?.lernt) kern?.stelleWeg('lernt')
  }
  get an() { return !this.beendet && (!!this.warm || this.bruecke > 0 || !this.kurs.fertig) }
  beenden() {
    if (!this.an) return
    this.beendet = true
    this.standort = null
    this.merke()
  }
  stand() {
    return { ...this.kurs.zustand(), begleitet: this.an, amPult: this.amPult,
      ...(this.an && this.warm ? { warm: true } : {}),
      ...(this.an && this.bruecke ? { bruecke: this.bruecke } : {}),
      ...(this.an && this.wortpos ? { wortpos: this.wortpos } : {}) }
  }
  merke() { return this.sichere?.(this.stand()) }
  // Nach einem Sprachwechsel kann Minas laufende Antwort noch zur alten
  // Zeile gehören. Nur diese Antwort zählt weiter in ihrer eigenen Fassung.
  get minaWort() {
    if (!this.an || this.wort) return undefined
    if (!this.kurs.mina) return this.#nachwort897()
    return this.kurs.ansicht().text.split(' ').find(w => w === 'fa' || w === 'ja')
  }
  /** Für bereits abgeschlossene Übungen folgt erst einmal ein kurzes Wort. */
  get wort() { return this.ganzesWort?.slice(this.wortpos) }
  get ganzesWort() { return this.warm || this.bruecken[this.bruecke - 1] }
  #nachwort897() {
    if (this.#lernhand897?.wort !== false || !this.kurs.zustand().e) return
    const s = this.kurs.ansicht()
    if (s.neu === 'a' && (s.text === 'fa aa fa' || s.text === 'ja aa ja')) return s.text.slice(0, 2)
  }
  #leer1729() {
    return this.en
      ? '␣ means one tap on the space bar with either thumb.'
      : '␣ heißt Leertaste. Ein Tipp mit einem Daumen genügt.'
  }
  #hinweis(s, text, vor) {
    const wort897 = !this.wort && !s.pos && this.#nachwort897()
    if (wort897) return this.en
      ? 'Try “' + wort897 + '” again. Take your time and get both letters right on the first try.'
      : 'Noch einmal „' + wort897 + '“. Nimm dir Zeit und triff beide Buchstaben auf Anhieb.'
    if (this.warm) return this.en ? 'Index fingers on F and J. ␣ means space.' : 'F und J mit den Zeigefingern. ␣ ist die Leertaste.'
    if (this.bruecke) return this.en ? 'Take your time. Your fingers control the lights.' : 'Ganz in Ruhe. Deine Finger steuern das Licht.'
    // Erst vier sichere F. Bei Unsicherheit oder nach einer Unterbrechung
    // mitten in der Zeile bleibt die Lage der Taste wichtiger.
    if (this.hierAmF && s.nr === 0 && text === 'ffff') {
      const { z, e, p } = this.kurs.zustand()
      if (z === 1 && !e && !p[0]) return this.en
        ? 'F · Keep your left index finger there. Look up.'
        : 'F · linker Zeigefinger bleibt. Schau mal hoch.'
    }
    // Der Satz erklärt die Übung. Auf der Tafel folgt bei der
    // Leertaste der sichtbare Finger dem tatsächlichen Cursor.
    if ([...text].every(z => z === text[0])) return (this.en ? fingerEN : nebenan)[text[0]] || s.hinweis
    if (/^[fj]+$/.test(text)) return this.en ? 'Left index finger on F, right index finger on J.' : 'Linker Zeigefinger auf F, rechter Zeigefinger auf J.'
    if (s.neu === ' ') return this.#leer1729()
    if (text[0] === ' ') return this.en
      ? '␣ means space. The space bar is under your thumbs.'
      : '␣ steht für die Leertaste unter deinen Daumen.'
    // Nach F4 kann der erste Wortgriff für L oder K mitten im Wort liegen.
    // Nur der Hinweis nennt den Anfang. Die Schreibzeile beginnt am offenen Griff.
    if (vor && (s.neu === 'l' || s.neu === 'k') && text.includes(' ')) {
      const rest = text.split(' ')[0], wort = vor + rest
      if (wort.length >= 3) return this.en
        ? `You typed “${vor}”. “${rest}” finishes “${wort}”. ␣ means space.`
        : `„${vor}“ hast du schon. Mit „${rest}“ wird daraus „${wort}“. ␣ ist die Leertaste.`
    }
    // Bei Fehlern und Nachübungen beschreibt der Grundkurs nur einen Griff.
    const stand1657 = this.kurs.zustand()
    if (stand1657.e && !s.pos && !s.fehler && !this.wort && !vor && text === s.text) {
      const z = s.offen[stand1657.ez]
      const tipp = z === text[0] && (this.en ? fingerEN : nebenan)[z]
      if (tipp) return /^[dfjls]$/.test(z) && text.includes(' ') ? { tipp, leer1729: this.#leer1729() } : tipp
    }
    if (s.pos || s.fehler || stand1657.e) return this.en ? 'Take your time. Keep both hands relaxed.' : 'Lass dir Zeit. Beide Hände bleiben locker.'
    return s.hinweis
  }
  zeile(art, probe = false) {
    const s = this.kurs.ansicht()
    const text = this.wort || s.text.slice(s.pos) || this.bruecken[1]
    // Beim Laden bleibt nur der Rest auf der Tafel. Für den Wortbeleg
    // zählen Länge und Vokal des schon erledigten Teils im selben Wort.
    const davor = this.wort ? this.ganzesWort.slice(0, this.wortpos) : s.text.slice(0, s.pos)
    const vor = text[0] === ' ' ? '' : davor.slice(davor.lastIndexOf(' ') + 1)
    // Die Tafel gibt den Hinweisplatz beim letzten Buchstaben der Antwort frei.
    // Nach dem Laden zählt nur der noch sichtbare Teil des Worts.
    const mina = !this.wort && this.kurs.mina
    const frage = mina && s.pos < mina.bis
    const extra2207 = !this.wort && !frage && !probe && !this.bekannt && !s.fertig && s.neu !== ' ' &&
      s.text === 'f j f j' && text.includes(' ') && this.kurs.zustand()
    const leer2207 = extra2207?.e > 0 && s.offen[extra2207.ez] === ' '
    const hilfe1729 = frage ? mina.frage : leer2207 ? this.#leer1729() : this.#hinweis(s, text, vor)
    const hinweis = hilfe1729?.tipp ?? hilfe1729
    const wirkungen = art === 'uebergang' ? [{ name: 'tausch', von: text.lastIndexOf(' ') + 1, bis: text.length }] : []
    return { text, anzeige: text.replaceAll(' ', '␣'), hinweis, grundkurs: true,
      ...(hilfe1729?.leer1729 ? { [Symbol.for('plus-one.nachgriff1729')]: hilfe1729.leer1729 } : {}),
      ...(!this.wort && !s.fertig && (s.neu === ' ' || leer2207) && text.includes(' ') && /[fj]/.test(text) && /^[fj ]+$/.test(text)
        ? { daumenfolge: true } : {}),
      ...(vor ? { wortVor: vor.length, vokalVor: /[aeiouäöü]/i.test(vor) } : {}),
      ...(frage ? { fuehlen: { text: hinweis, bis: mina.bis - s.pos } } : {}),
      moment: art, art: 'grundkurs', wirkungen, probe, messen: this.bekannt, geschenkt: [] }
  }
  /** Vorschläge haben noch keine Wirkung auf den Kursstand. */
  folge(art) { return Array.from({ length: art === 'aufbau' ? 2 : 1 }, () => this.zeile(art)) }
  auflegen(z) {
    // Die kurze Begrüßung gehört dem Einlass. Der nächste Kursgriff bleibt derselbe.
    if (!z || z.klopfen || z.fingerprobe || z.barnRueckkehr === true || !this.an && !z.grundkurs) return z
    // Bei einer Korrektur kann eine zusätzliche Wiederholung fällig sein.
    // Eine vorausberechnete Zeile darf dann keine weitere Taste einführen.
    if (!this.an) {
      // Das letzte kurze Wort kann zugleich die nächste Platte starten.
      const text = this.bruecken[1]
      return { text, grundkurs: true, moment: z.moment, messen: this.bekannt || this.beendet, geschenkt: [],
        wirkungen: z.moment === 'uebergang' ? [{ name: 'tausch', von: 0, bis: text.length }] : [] }
    }
    const bereit = this.zeile(z.moment, !!z.probe)
    this.standort = bereit
    return bereit
  }
  // Zwei vollständige, flüssige Zeilen derselben Lektion. Das Warten
  // auf den nächsten Musiktakt zählt nicht zur Schreibzeit.
  #lauf = 0
  #von = 0
  #zuletzt = 0
  #fluss(e, zeile) {
    if (e.pos === 0) this.#von = e.t
    if (!e.richtig || !e.erster || e.still || e.maustaste || !Number.isFinite(e.t) ||
        e.pos > 0 && (e.t - this.#zuletzt < 45 || e.t - this.#zuletzt > 650)) {
      this.#lauf = 0
      this.#von = NaN
    }
    this.#zuletzt = e.t
    if (e.neu !== zeile.text.length) return false
    this.#lauf = e.pos >= 7 && e.t - this.#von <= 270 * e.pos ? this.#lauf + 1 : 0
    return this.#lauf >= 2
  }
  anschlag(e, zeile) {
    // Nur ein schneller Doppelanschlag an derselben Stelle ist ein Preller.
    if (!zeile?.grundkurs || zeile !== this.standort || e.geschenkt ||
        (e.still && !e.richtig && e.erster !== true) || e.soll == null) return
    this.amPult = true
    if (this.wort) {
      if (e.richtig) {
        this.wortpos++
        if (this.wortpos === this.ganzesWort.length) {
          this.wortpos = 0
          if (this.warm) this.warm = ''
          else this.bruecke--
          this.standort = null
        }
      }
      return
    }
    const schritt = this.kurs.tippe(e.zeichen, this.#fluss(e, zeile), this.#lernhand897?.wort === false)
    if (schritt.stufe) this.#lauf = 0
    if (schritt.zeile) this.standort = null
    else if (schritt.richtig && zeile.fuehlen && e.neu === zeile.fuehlen.bis) {
      const antwort = this.kurs.mina?.antwort
      // Erst alle Tastenhörer einschließlich der Tafel ausführen lassen.
      if (antwort && this.melde) queueMicrotask(() => {
        if (this.standort === zeile) this.melde(antwort, 2600)
      })
    }
  }
}
