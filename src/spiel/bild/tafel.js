/**
 * Die Leuchttafel über der Gasse. Der Text steht fest, jeder richtige Buchstabe zündet.
 * Zwei Reihen: oben die Zeile, die dran ist, darunter kleiner und dunkler die nächste. Gezeichnet wird nur, wenn sich etwas ändert.
 * Was die Nacht selbst schreibt, steht dünner und kühler da als das Eigene. Unter dem nächsten Buchstaben liegen zwei Hände in Grundstellung: der Finger,
 * der dran ist, leuchtet und geht zu seiner Taste, ein Pfeil sagt wohin, nach dem Anschlag geht er wieder heim. Mit dem Können verschwinden sie, je Taste einzeln.
 * Im Drop ruft die Tafel das Ende der letzten Zeile in den Raum, so groß es geht, und die Buchstaben tanzen auf dem Schlag.
 */
import { lebt } from '../kern/leben.js'
import { rufwort } from '../kern/rufwort.js'
import { FARBE, griff, NAMEN, NAMEN_EN } from './finger.js'
import { Serienzeichen } from './serienzeichen.js'
import { leertaste206, Schriftglanz, eineWeiter, spaeter as erstDann } from './schriftglanz.js'
import { zeitwahl } from './kisskatzeit.js'

const RAND = 40
const FLAECHEN = ['aus', 'an', 'schein', 'kern', 'spur', 'rohr', 'band', 'licht'] // in dieser Reihenfolge braucht sie eine Zeile, die getippt wird
const FLAECHEN_NEU = ['aus', 'an', 'schein', 'kern', 'spaeter', 'spur', 'rohr', 'band', 'licht'] // in lebendigen Räumen wird das nächste Wort ab dem ersten Anschlag heller gezeigt
const brauchtSpaeter = (r, pos) => { const ab = Math.max(1, pos - r.von); if (ab >= r.text.length) return false; const leer = r.text.indexOf(' ', ab); return leer >= 0 && leer + 1 < r.text.length }
const HEBEN = 250 // ms, der kleine Finger geht von Umschalt hoch
// Eine sichere Taste darf man erst selbst suchen. Beim Zögern kommt die Hilfe weich zurück.
const WARTEN = 2200, EIN = 240, AUS = 180
const blende = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
const GESCHENKT = { an: '#a9c3da', aus: '#9cb0c5', spaeter: '#96a9bd', schein: '#5f86a8' } // kühl und leise, in jedem Raum gleich
// So lang sind die Finger im Verhältnis, kleiner Finger bis Daumen und zurück
const LAENGE = [.66, .86, 1, .88, .56, .56, .88, 1, .86, .66]
export const FARBEN = {
  kstreet: { an: '#ffd9a0', schein: '#ff9a3c', aus: '#cfc3b2', spaeter: '#b0a495', marke: '#ffb65c', fehler: '#e0a24a' },
  rombus: { an: '#eaf1ff', schein: '#4f86ff', aus: '#bcc3ce', spaeter: '#a0a7b2', marke: '#8fb2ff', fehler: '#d9b06a' },
  berghall: { an: '#f2f7ff', schein: '#9fc0e8', aus: '#bcc2ca', spaeter: '#9fa6b0', marke: '#b9d2f2', fehler: '#d9b06a' },
  kisskat: { an: '#ffd9f4', schein: '#ff3fb0', aus: '#c9bdd0', spaeter: '#ab9eb5', marke: '#6ff0e2', fehler: '#e0c04a' },
  hof: { an: '#ffdcae', schein: '#ff8a2c', aus: '#cdbfae', spaeter: '#afa293', marke: '#ffb65c', fehler: '#e0a24a' },
  housegarden: { an: '#fff0c4', schein: '#e8a83a', aus: '#ccc6b0', spaeter: '#aca790', marke: '#a8dc8c', fehler: '#e09a5a' },
  waterbridge: { an: '#f6f1ff', schein: '#8b86ff', aus: '#c4c2ce', spaeter: '#a6a4b2', marke: '#ffb878', fehler: '#e0a24a' },
  barn: { an: '#fff4de', schein: '#ffb870', aus: '#d6cfc4', spaeter: '#b8b0a5', marke: '#ffd08a', fehler: '#d99a60' },
  sunrise: { an: '#fff4de', schein: '#ffb870', aus: '#d6cfc4', spaeter: '#c8c0b4', marke: '#ffd08a', fehler: '#d99a60' }
}
for (const raum of ['trezor', 'globe', 'elise-yard', 'elise-indoor']) FARBEN[raum] = FARBEN.kstreet // warm wie in K-Street. Fehlt ein Raum hier, behält die Tafel die Farben des vorigen
FARBEN.weg = { ...FARBEN.kstreet, an: '#ffe2bb', schein: '#ff8f35' } // Straßenlaternen

/** So groß steht ein Rufwort höchstens, in Pixeln. */
export const RUFGROESSE = 168

function lesefeld250(e){
  return e.raum === 'waterbridge' && (e.nach === 'aufbau' || e.nach === 'groove' || e.nach === 'rollen') &&
        e.bogen !== 'handruhe' && e.art !== 'frei' && !e.freiBis && !e.vier
}
export class Tafel {
  lesefeldFort250(r,o){
    if(r.raum!=='waterbridge')return
    const a=o.angekuendigt
    const e=a?.nach===r.moment&&(!a.raum||a.raum===r.raum)?a:null
    const licht=o.licht?.moment===r.moment&&o.licht?.raum===r.raum?o.licht:null
    const art=e?.art??r.ablauf?.[r.stelle]?.split?.('.')?.[1]??licht?.art
    const ruhe=r.karte?.name==='handruhe'||e?.bogen==='handruhe'||licht?.wasserruhe
    this.leseglas=lesefeld250({raum:r.raum,nach:r.moment,art,bogen:ruhe?'handruhe':null,
      freiBis:r.freieHand||licht?.frei,vier:art==='vier'})
    this.schmutzig=true
  }
  /** @param {{canvas:HTMLCanvasElement, bus, hilfe?:(zeichen:string)=>(number|{staerke:number, neu?:boolean, heben?:number|null}|null), fingerhilfe?:((zeichen:string)=>boolean|null)|null, sprache?:string, vorschau?:()=>({text:string, geschenkt?:number[]}|null), schlag?:()=>number, lage?:{x,y,w,h}, farben?}} o */
  constructor({ canvas, bus, raum, jetzt = () => performance.now(), hilfe = () => 1, fingerhilfe = null, sprache = 'de', vorschau = () => null, schlag = null, lage = { x: 360, y: 330, w: 1200, h: 200 }, farben = null }) {
    // Die Tafel ist eine Anzeige. Das Spiel liest ihre
    // Pixel nie zurück. Den Zeichenweg auch zwischen
    // zwei Aufnahmen der Tafel beibehalten.
    this.kisskat = raum === 'kisskat'; this.neu = lebt(raum); this.jetzt = jetzt; this.canvas = canvas; this.c = canvas.getContext('2d', { willReadFrequently: false })
    this.hilfe = hilfe; this.vorschau = vorschau; this.schlag = schlag; this.ruf = null; /** Zwei Platten zur Wahl, siehe plattenpaar.js */ this.paar = null; this.farben = farben ?? FARBEN[raum] ?? FARBEN.kstreet; this.moment = ''
    this.fingerhilfe = fingerhilfe; this.fingernamen = sprache === 'en' ? NAMEN_EN : NAMEN; this.fingerlicht = null
    /** Wie viele Flächen bisher gezeichnet sind */ this.gelegt = 0; this.zeitwahl = zeitwahl()
    this.serie = new Serienzeichen({ bus, schlag, jetzt, raum }); this.lage = lage; canvas.width = lage.w + 2 * RAND; canvas.height = lage.h + 2 * RAND
    this.glanz = new Schriftglanz({ bus, schlag, jetzt, raum }); this.rahmen = { x: RAND - 7, y: RAND - 7, w: lage.w + 14, h: lage.h + 14 }
    bus.hoere('kombo-an', e => { this.serie.an = e.an; this.schmutzig = true })
    this.text = ''; this.pos = 0; this.geschenkt = new Set(); this.klopfen = false; /** Kanalprobe am Tor: jeder Finger wird vorgestellt */ this.probe = false; /** Der letzte eigene Griff, sein Finger geht gerade heim */ this.vorgriff = null; /** Wie oft eine neue Taste schon richtig kam: Die ersten drei Male steht der Finger in Worten dabei */ this.geuebt = new Map(); /** Ein kleiner Satz unter der Zeile, siehe fluester() */ this.leise = null; /** Mehr Abstand zur zweiten Reihe, wenn darunter Hände stehen */ this.luft = 0; this.reihen = []; this.reihe = 0; this.zuendung = -1e9; this.fehler = -1e9; this.wechsel = -1e9; this.verloschen = 0; this.schmutzig = true
    const anfang839 = bruecke839(raum, sprache, !!fingerhilfe)
    this.wiese1373 = raum === 'barn' && !!fingerhilfe
    bus.hoere('zeile-neu', z => {
      // Nur ein echter Wechsel übernimmt den letzten eigenen Griff. Die Uhr
      // läuft ab der Taste weiter, auch wenn bis dahin kein Bild dazwischenlag.
      this.nachglut = !z.pos && !z.probe && !z.klopfen && !z.wahl ? this.schlussgriff : null
      this.schlussgriff = null
      this.#zeile(z, z.pos ?? 0, anfang839(z))
      if(this.ruf?.naht2177&&dran2177(this,z)){this.ruf=null;this.schmutzig=true}
    })
    bus.hoere('taste', e => { if (e.richtig) { const z1187 = e.zeichen
      if (!/^[a-zäöüß;]$/i.test(z1187)) { if (!this.messen && !e.geschenkt && (this.probe || this.fingerlicht?.an || this.#hilfe(e.zeichen).neu)) this.geuebt.set(e.zeichen, (this.geuebt.get(e.zeichen) ?? 0) + 1); }
      else if (!this.messen && !this.klopfen && !this.vorher && !e.geschenkt && !e.still && !e.maustaste && !e.repeat && e.soll === z1187) {
        // Bei bereits voller Hilfe feuert taste-wieder nicht erneut.
        if (e.erster === false && this.#hilfe(z1187).neu) this.geuebt.delete(z1187)
        if (e.erster === true && (this.probe || this.fingerlicht?.an || this.#hilfe(z1187).neu)) {
          this.geuebt.set(z1187, Math.min(3, (this.geuebt.get(z1187) ?? 0) + 1))
        }
      }
      this.vorgriff = e.geschenkt ? null : griff(e.zeichen); this.pos = e.neu; this.zuendung = this.jetzt(); this.fehler = -1e9
      if (this.tipp1373?.text) this.tipp1373 = {}
      if (this.wort1792?.text) this.wort1792 = {}
      const a = this.reihen?.[this.reihe]
      if (a && e.neu > a.von && e.neu <= a.von + a.text.length && !e.still && !e.geschenkt) {
        this.serie.punkt(e.t, Math.round((canvas.width - a.w) / 2) + RAND + a.x[e.neu - a.von] - 3, (this.oben ?? 5) + RAND + a.groesse * .85,
          (this.oben ?? 5) + RAND + a.groesse * 1.27 + 2)
        let ende277=e.neu
        while(ende277<this.text.length&&this.geschenkt.has(ende277))ende277++
        if (ende277 === this.text.length && !this.geschenkt.has(e.neu - 1) &&
            !this.vorher && !this.ruf && (this.glanz.aktiv || this.glanz.lokal)) {
          const i = e.neu - a.von
          const x = Math.round((canvas.width - a.w) / 2) + RAND + (a.x[i - 1] + a.x[i]) / 2
          this.schlussgriff = { x, seit: this.zuendung, hof: this.glanz.hof[this.vorgriff?.finger] ?? this.glanz.warm }
        }
      }
      if (this.fuehlenBis && e.neu >= this.fuehlenBis) this.#gibFrei()
      this.#folge()
      if (this.daumenhilfe) this.#daumenwechsel()
      if (this.adaptiv) this.#naechsterGriff(this.zuendung)
    } else {
      this.fehler = this.jetzt()
      const nachgriff1750 = this.daumenhilfe && !this.vorher && e.richtig === false && !e.still &&
        !e.geschenkt && !e.repeat && !e.maustaste && e.pos === this.pos && e.soll === this.text[this.pos] &&
        this.reihen.at(-1)?.folge === '' && this.#hilfe(e.soll).staerke > .03
      if (nachgriff1750) this.#daumenwechsel()
      if (this.wort1792 && !this.wort1792.text && !this.luft && !this.vorher && !this.daumenhilfe &&
          !e.still && !e.geschenkt && !e.repeat && !e.maustaste && e.richtig === false &&
          e.pos === this.pos && e.soll === this.text[this.pos] && /^[enkö]$/.test(e.soll) &&
          this.#hilfe(e.soll).neu && (this.geuebt.get(e.soll) ?? 0) < 3) {
        const text = e.soll.toUpperCase() + ' · ' + this.fingernamen[griff(e.soll).finger]
        this.wort1792 = { text, pos: this.pos }
      }
      if (this.tipp1373 && !this.vorher && !e.still && !e.geschenkt && !e.maustaste && !e.repeat &&
          e.richtig === false && (e.soll === 'f' || e.soll === 'j' || e.soll === ' ') &&
          e.pos === this.pos && e.soll === this.text[this.pos]) {
        const en = this.fingernamen === NAMEN_EN, z = e.soll
        const gross = (z === 'f' || z === 'j') && e.code === 'Key' + z.toUpperCase() && e.zeichen === z.toUpperCase()
        const text = (e.code === 'Space' && e.zeichen === ' ' && z !== ' '
          ? (en ? 'Wait for ␣ to tap Space. ' : 'Leertaste erst bei ␣. ')
          : gross ? (en ? 'Release Shift. ' : 'Umschalt loslassen. ') :
          (en ? 'No need to delete. ' : 'Nichts löschen. ')) + (z === 'f'
            ? (en ? 'Tap F with your left index finger.' : 'Tipp F mit dem linken Zeigefinger.')
            : z === 'j' ? (en ? 'Tap J with your right index finger.' : 'Tipp J mit dem rechten Zeigefinger.')
            : (en ? 'Tap the space bar with either thumb.' : 'Tipp die Leertaste mit einem Daumen.'))
        if (this.tipp1373.text !== text) this.tipp1373 = { text, pos: this.pos }
      }
      if (!e.still && !e.geschenkt && !this.vorher && this.fingerlicht && !this.fingerlicht.an) {
        const f = this.#finger(this.fehler)
        f.von = Math.max(.4, f.staerke); f.ab = this.fehler; f.an = true
      }
    }
    this.schmutzig = true })
    bus.hoere('grau-weg', () => { const f = l => l.filter(r => !r.fremd || r.hinweis); this.reihen = f(this.reihen); if (this.vorher) this.vorher.reihen = f(this.vorher.reihen); this.schmutzig = true }) // Die Regie zieht die graue Zeile zurück, siehe kern/regie.js
    bus.hoere('taste-wieder', e => { this.geuebt.delete(e.zeichen); this.schmutzig = true }) // Der Finger kommt wieder: auch hier noch einmal mit Namen
    bus.hoere('droplob', e => {
      // Bei aktiver Röhre bleibt beim Drop nur das eigene letzte Wort.
      if (this.neu || this.serie.an && this.serie.stand?.gipfel != null) return
      if (this.ruf) this.ruf.lob = this.#setze(e.text, 0, 34)
      this.schmutzig = true
    })
    bus.hoere('moment', e => {
      if (e.raum) { this.kisskat = e.raum === 'kisskat'; this.neu = lebt(e.raum) }
      this.leseglas = lesefeld250(e)
      this.moment = e.nach; this.schmutzig = true; if (!farben && FARBEN[e.raum]) this.farben = FARBEN[e.raum]
      if (e.neuerRaum || ['halt', 'drop', 'rast', 'ende'].includes(e.nach)) this.schlussgriff = this.nachglut = null
      if (e.nach === 'gehen' && this.text) this.ausgang = { schlag: e.schlag }
      if (e.nach === 'halt') this.#rufe(e.drop)
      else if (e.nach === 'drop') {
        // Die Regie meldet den Drop vor der Eins am Ohr.
        if (e.neuerRaum && this.ruf && (this.neu || !this.ruf.bild.glyph279)) {
          const alt = this.ruf
          this.#rufe(e.schlag)
          if (this.ruf) this.ruf.kleinBis = alt.kleinBis
        }
        if (!this.neu || !this.ruf) this.leere()
        if (this.ruf) this.ruf.bis = e.schlag + (e.gipfel ? 30 : 14)
        if(this.ruf&&ziel2177(globalThis.location?.search,e)) this.ruf.naht2177=true
        if (kurzerSchriftzug1875(globalThis.location?.search,e,this.ruf,this.neu)) this.ruf.kurz1875 = true
      } else this.ruf = null
    })
  }
  /** Das Zeichen, das gerade dran ist, für die Anzeige am Pult. null: nichts zu greifen (Pause, Wahl, Klopfzeile, Zeile fertig). */
  dran() {
    if (this.sagt || this.neu && (this.selbst || this.geschenkt.has(this.pos)) || this.wahl || this.liste || this.ruhe || this.paar?.offen || this.klopfen || (this.ruf && this.schlag() >= this.ruf.schlag) || !this.reihen.length || this.pos >= this.text.length) return null
    const d = { zeichen: this.text[this.pos], geschenkt: this.geschenkt.has(this.pos) }
    if (this.fingerlicht && !this.vorher) d.hilfe = this.#finger(this.jetzt())
    return d
  }
  // Nur bei einer neuen Position nach dem Können fragen, auch bei zwei gleichen Buchstaben.
  // null lässt die normale Hilfe gelten, etwa bei einer manuell gewählten Einstellung.
  #naechsterGriff(t) {
    const z = this.text[this.pos]
    // Das Karrieremodell zählt a bis z und die Leertaste. Umlaute und Sonderzeichen
    // behalten ihre Hilfe. Ein sicherer Kleinbuchstabe beweist keinen sicheren Umschaltgriff.
    const an = z && /^[a-z ]$/i.test(z) && !this.geschenkt.has(this.pos) && !this.vorher ? this.fingerhilfe(z) : null
    if (an == null || !an && z !== z.toLowerCase() && this.#hilfe(z).neu) { this.fingerlicht = null; return }
    const von = an ? 1 : this.fingerlicht?.staerke ?? 0
    this.fingerlicht = { an, von, ab: t, staerke: von, neu: an }
  }
  #finger(t) {
    const f = this.fingerlicht, seit = t - f.ab
    f.staerke = f.an ? f.von + (1 - f.von) * blende(seit / EIN)
      : seit < AUS ? f.von * (1 - blende(seit / AUS)) : blende((seit - WARTEN) / EIN)
    f.neu = f.staerke > .03
    return f
  }
  /** Ein kleiner Satz ganz unten auf der Tafel, einige Sekunden lang. Die Zeile darüber bewegt sich dabei nicht. */
  fluester(text, ms = 5500) { if (this.fuehlenBis) return; this.gerade?.sah('fluester', text); this.leise = { bild: this.#blatt(text, 0, 27, 'an'), bis: this.jetzt() + ms }; this.schmutzig = true }
  /** Eine Reihe fertig vorgezeichnet, für Bilder neben der laufenden Zeile. */
  zeichneReihe(text, groesse) { return this.#setze(text, 0, groesse) }
  /** Einmal beim Laden: Für große Schrift übersetzt Chrome ein eigenes Programm. Ohne das geschah es beim ersten Rufwort,
   * mitten in der Stille vor dem ersten Drop, und kostete dort ein Bild von 43 bis 48 ms (gemessen 27.12., danach 12 bis 18). */
  waermeVor() { this.#setze('Bass', 0, RUFGROESSE) }
  #hilfe(z) { const h = this.hilfe(z); return typeof h === 'number' ? { staerke: h, neu: false } : { staerke: h?.staerke ?? 0, neu: !!h?.neu, heben: h?.heben } }
  static async schrift(url = 'schrift/atkinson.woff2') { const f = new FontFace('Tafel', `url(${url})`, { weight: '200 800' }); document.fonts.add(await f.load()) }
  /** Eigener Text außerhalb des Spiels, für die Pause. null holt die laufende Zeile zurück. */
  zeige(z) {
    if (z) this.schlussgriff = this.nachglut = null
    if (z) this.gerade?.fremd(z)
    if (z?.selbst && this.selbst && z.text === this.text) { this.pos = z.pos; this.schmutzig = true; return }
    this.selbst = this.neu && !!z?.selbst
    if (z && this.ruhe) { this.ruheVorher = this.ruhe; this.ruhe = null }
    if (!z && this.ruheVorher) { this.ruhe = this.ruheVorher; this.ruheVorher = null }
    this.sagt = !!z?.sagt
    this.wahl = z?.worte ? this.#wahl(z) : null; this.liste = z?.zeilen ? this.#liste(z) : null
    if (z) { this.vorher ??= { text: this.text, pos: this.pos, reihen: this.reihen, reihe: this.reihe, allein: this.allein, geschenkt: this.geschenkt, klopfen: this.klopfen, luft: this.luft }; this.#neu(z.text, z.hinweis); this.pos = z.pos; this.zuendung = this.jetzt() }
    else if (this.vorher) {
      Object.assign(this, this.vorher); this.vorher = null; this.wechsel = this.jetzt(); this.schmutzig = true
      // Pausenzeit ist keine Suchzeit. Auch eine geänderte Hilfe gilt sofort.
      if (this.daumenhilfe) this.#daumenwechsel()
      if (this.adaptiv) this.#naechsterGriff(this.wechsel)
    }
  }
  /**
   * Die Tafel in der langen Pause: Sätze blenden sich ein und aus, die linke Stimme steht links, die rechte rechts.
   * {} beginnt, {zeile, seite, dauer} spricht, {wort, pos} zeigt unten das Wort, das zurückführt, null beendet.
   * alter() liefert bei einer fest vertonten Zeile die Sekunden am Ohr seit ihrem Beginn.
   */
  rast(o) {
    this.gerade?.rast(o)
    if (o === null) { this.ruhe = null; this.leere(); return }
    const r = this.ruhe ??= { zeile: null, wort: null, pos: 0 }; if (!Object.keys(o).length) { this.leere(); return }
    if (o.zeile) r.zeile = { bild: this.#umbruch(o.zeile, 52).map(([a, b]) => this.#setze(o.zeile.slice(a, b), a, 52)), seite: o.seite, von: this.jetzt(), dauer: o.dauer * 1000, alter: o.alter }
    if ('wort' in o) {
      if (o.wort && !r.wort) r.wortAb = this.jetzt()
      // Auf Englisch kann die erste Taste die Sprache des Befehls wechseln.
      // Nur den Schriftzug austauschen, die Einblendung läuft weiter.
      if (r.wort?.text !== o.wort) r.wort = o.wort && this.#setze(o.wort, 0, 34)
      r.pos = o.pos
    }
  }
  /** Mehrere Wörter stehen zur Wahl: oben die Frage, darunter alle Wörter nebeneinander. Das angefangene leuchtet. */
  #wahl({ frage, worte, text, pos, raten = false }) {
    const alt = this.wahl, kennung = raten ? 'raten' : frage + '|' + worte.join('|') // raten: Der Titel steht in Punkten da und wird Buchstabe für Buchstabe sichtbar (kern/vorhin.js)
    const w = alt?.kennung === kennung && !raten ? alt : this.#wahlreihen(worte, frage)
    w.kennung = kennung
    w.von = alt?.kennung === kennung ? alt.von : this.jetzt()
    w.nr = worte.indexOf(text); w.pos = pos; return w
  }
  // Ein langer Pausensatz braucht zwei Reihen. Einmal nach der wirklichen Schriftbreite
  // aufteilen, damit beim Tippen alles an seinem Platz bleibt.
  #wahlreihen(worte, frage) {
    const { w, h } = this.lage, platz = w - 90, c = this.c
    c.font = '560 50px Tafel, sans-serif'
    const summe = [0]
    for (const t of worte) summe.push(summe.at(-1) + Math.ceil(c.measureText(t).width) + 35)
    const n = worte.length, breite = (a, b) => summe[b] - summe[a] - 35
    let schnitt = n, lang = breite(0, n)
    if (lang > platz) for (let i = 1; i < n; i++) {
      const l = Math.max(breite(0, i), breite(i, n))
      if (l < lang) { lang = l; schnitt = i }
    }
    const zwei = schnitt < n, klein = zwei ? 32 : 40
    const fragen = frage ? this.#umbruch(frage, klein).slice(0, 2).map(([a, b]) => this.#blatt(frage.slice(a, b), a, klein, 'aus')) : []
    const ab = fragen.length * (klein + 7)
    const schritt = (h - ab) / (zwei ? 2 : 1)
    const g = Math.floor(Math.min(50, schritt / 1.48, 50 * platz / Math.max(1, lang)))
    const bilder = worte.map(t => this.#setze(t, 0, g, null, false, true))
    function reihe(a, b, nr) {
      let gesamt = 0
      for (let i = a; i < b; i++) gesamt += bilder[i].w - 2 * RAND
      const luft = Math.min(76, (platz - gesamt) / Math.max(1, b - a - 1))
      let x = (w - gesamt - luft * (b - a - 1)) / 2
      for (let i = a; i < b; i++) {
        const bild = bilder[i]
        bild.links = Math.round(x)
        bild.oben = Math.round(ab + schritt * (nr + .5) - g * .65)
        x += bild.w - 2 * RAND + luft
      }
    }
    reihe(0, schnitt, 0)
    if (zwei) reihe(schnitt, n, 1)
    return { frage: fragen, worte: bilder }
  }
  #wahlbild(jetzt) {
    const c = this.c, L = this.lage, w = this.wahl, da = Math.min(1, (jetzt - w.von) / 350)
    c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.globalAlpha = da
    w.frage.forEach((b, i) => c.drawImage(b.aus, Math.round((L.w - b.w + 2 * RAND) / 2), i * (b.groesse + 7)))
    w.worte.forEach((b, i) => {
      const dran = i === w.nr && w.pos > 0, s = RAND + b.x[dran ? w.pos : 0], x0 = b.links, y = b.oben
      c.globalAlpha = da * (w.pos > 0 && !dran ? .5 : 1); c.drawImage(b.aus, s, 0, b.w - s, b.h, x0 + s, y, b.w - s, b.h)
      if (dran) { this.#weich(b.schein, 0, s, x0, y, 1, false); c.globalAlpha = 1; c.drawImage(b.an, 0, 0, s, b.h, x0, y, s, b.h) }
      if (!w.pos || dran) { c.globalAlpha = da * .85; c.fillStyle = this.farben.marke; c.fillRect(x0 + s, y + RAND + b.groesse * 1.17, Math.max(12, (b.x[(dran ? w.pos : 0) + 1] ?? b.x.at(-1) + 12) - (s - RAND)), 3) }
    }); c.globalAlpha = 1; return true
  }
  /** Der Abspann: eine kleine Überschrift und bis zu vier Zeilen. Alle Zeilen einer Seite sind gleich groß, die längste gibt es vor. */
  #liste({ text, zeilen }) { this.c.font = '560 28px Tafel, sans-serif'; const breit = Math.max(1, ...zeilen.map(z => this.c.measureText(z).width)), g = Math.min(28, Math.floor(28 * (this.lage.w - 72) / breit)); return { von: this.jetzt(), kopf: this.#blatt(text, 0, 26, 'aus'), zeilen: zeilen.map(z => this.#blatt(z, 0, g, 'an')) } }
  #listenbild(jetzt) {
    const c = this.c, L = this.lage, l = this.liste, da = Math.min(1, (jetzt - l.von) / 400), male = (b, art, y) => c.drawImage(b[art], Math.round((L.w - (b.w - 2 * RAND)) / 2), Math.round(y - b.groesse)); c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    c.globalAlpha = da * .8; male(l.kopf, 'aus', 32); c.globalAlpha = da; l.zeilen.forEach((b, i) => male(b, 'an', 78 + 36 * i)); c.globalAlpha = 1; return true
  }
  #ruhebild(jetzt) {
    const c = this.c, L = this.lage, r = this.ruhe, z = r.zeile, weich = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    if (z) {
      const t = z.alter ? z.alter() * 1000 : jetzt - z.von, k = weich(t / 900) * weich((z.dauer + 500 - t) / 1100); if (t > z.dauer + 600) r.zeile = null
      z.bild.forEach((b, i) => { const frei = L.w - (b.w - 2 * RAND), x = Math.round(z.seite === 'l' ? 48 : z.seite === 'r' ? frei - 48 : frei / 2), y = L.h / 2 - 66 + (i - (z.bild.length - 1) / 2) * 68; c.globalAlpha = k * .8; c.drawImage(b.schein, x, y); c.globalAlpha = k; c.drawImage(b.an, x, y) })
    }
    if (r.wort) { const b = r.wort, x = Math.round((L.w - (b.w - 2 * RAND)) / 2), y = L.h - 58, s = RAND + b.x[r.pos], k = weich((jetzt - r.wortAb) / 2500); c.globalAlpha = .5 * k; c.drawImage(b.spaeter, s, 0, b.w - s, b.h, x + s, y, b.w - s, b.h); if (r.pos) { c.globalAlpha = k; c.drawImage(b.an, 0, 0, s, b.h, x, y, s, b.h) } }
    c.globalAlpha = 1; return true
  }
  /** Holt die Zeile zurueck, auf die gerade gewartet wird. */
  hole(z, pos) { this.schlussgriff = this.nachglut = null; this.ruhe = null; this.#zeile(z, pos) }
  // Nur die zweite Reihe wechseln. Der Zeiger, die Hände und der Auftrag bleiben liegen.
  #steg1373(b) {
    const p = this.tipp1373 ?? this.wort1792
    if (!p?.text || this.vorher || this.leise || this.ruf || this.sagt || this.selbst ||
        !b?.hinweis || p.pos !== this.pos || this.#hilfe(this.text[this.pos]).staerke <= .03) return b
    if (p === this.wort1792 && (this.luft || !this.#hilfe(this.text[this.pos]).neu)) return b
    if (!p.blatt) {
      this.c.font = '560 38px Tafel, sans-serif'
      const k = Math.min(38, Math.floor(38 * (this.lage.w - 72) / this.c.measureText(p.text).width))
      if (k < 25) return b
      p.blatt = this.#grau(p.text, k, null)
      p.blatt.nenntF = true
    }
    return p.blatt
  }
  #zeile(z, pos, hilfe839) {
    this.wort1792 = this.wiese1373 && z.grundkurs && z.art === 'grundkurs' && z.hinweis &&
      !z.klopfen && !z.messen && !z.fuehlen && !z.probe && !z.geschenkt?.length && !z.wahl &&
      !z.warm && !z.gemischt && !z.barnRueckkehr && !z.wortVor && !z.daumenfolge &&
      !z[Symbol.for('plus-one.nachgriff1729')] && !z.wirkungen?.length &&
      /^[a-zö]+(?: [a-zö]+)+$/.test(z.text) && /[a-zö]{3}/.test(z.text) && /[enkö]/.test(z.text) ? {} : null
    this.tipp1373 = this.wiese1373 && z.grundkurs && z.art === 'grundkurs' && z.hinweis &&
      !z.klopfen && !z.messen && !z.fuehlen && !z.geschenkt?.length && !z.wahl &&
      !z.warm && z.text !== 'f j fj' && !z.gemischt && !z.barnRueckkehr && /^[fj ]{1,8}$/.test(z.text) ? {} : null
    this.vorgelesen = this.neu && this.reihen[this.reihe + 1]?.danach === z
    this.ausgang = null; this.fehler = -1e9
    this.wirkungen = z.wirkungen ?? []; this.probe = !!z.probe; this.messen = !!z.messen && !this.probe; this.glanz.neu(z, pos); this.serie.zeile()
    this.fuehlenBis = pos < z.fuehlen?.bis ? z.fuehlen.bis : 0
    // Ein Satz zum vorigen Griff endet, sobald die neue Taste erklärt wird.
    // Auch nach einer Pause kann von der Buchstabenzeile nur ein Zeichen übrig sein.
    if (this.fuehlenBis || this.leise && z.grundkurs && z.hinweis && !z.klopfen &&
        (z.daumenfolge || /^(\p{L})\1*$/u.test(z.text))) this.leise = null
    // Beim letzten Kanal gehört der Daumen zur Aufgabe. Nur die Tafel zeigt das Zeichen aus dem Grundkurs.
    const anzeige = hilfe839?.anzeige ?? z.anzeige ?? (this.probe && !z.klopfen && z.text.endsWith(' ') ? z.text.slice(0, -1) + '␣' : z.text)
    const leer1729 = !z.daumenfolge && z.art === 'grundkurs' && !z.wortVor && !z.fuehlen && z[Symbol.for('plus-one.nachgriff1729')]
    this.daumenhilfe = z.grundkurs && (z.daumenfolge || leer1729) && !this.fuehlenBis && !z.klopfen ? new Map() : null
    this.#neu(z.text, this.fuehlenBis ? z.fuehlen.text : hilfe839?.hinweis ?? z.hinweis, z.klein, z.geschenkt, z.klopfen, anzeige); this.pos = pos
    if (this.daumenhilfe) {
      if (leer1729) {
        const anfang = this.reihen.at(-1)
        this.daumenhilfe.set(z.text[0], anfang)
        this.daumenhilfe.set(' ', this.#grau(leer1729, anfang.groesse, null))
      } else this.daumenhilfe.set(' ', this.reihen.at(-1))
      this.#daumenwechsel()
    } else if (z.grundkurs && !z.klopfen && !this.fuehlenBis && /^f+$/.test(z.text)) {
      const satz = this.reihen.at(-1)
      if (satz?.hinweis && satz.text.includes(this.fingernamen[griff('f').finger])) satz.nenntF = true
    } else if (this.wiese1373 && z.grundkurs && z.art === 'grundkurs' && !z.klopfen && !z.messen &&
        !z.probe && !z.geschenkt?.length && !z.fuehlen && !z.wortVor && !z.warm && !z.gemischt &&
        !z.wahl && !z.wirkungen?.length && !z.barnRueckkehr && /^([jadslenkö])\1{3}$/u.test(z.text)) {
      const satz = this.reihen.at(-1), taste = z.text[0]
      if (satz?.hinweis && satz.text === z.hinweis && satz.text.startsWith(taste.toUpperCase() + ' · ')) {
        const finger = this.fingernamen[griff(taste).finger].toLowerCase(), text = satz.text.toLowerCase()
        if (text.includes(finger) || text.includes(finger.replace(/ pinky$/, ' little finger'))) satz.nenntFinger1859 = true
      }
    }
    this.adaptiv = !!this.fingerhilfe && !z.grundkurs && !z.probe && !z.messen && !z.klopfen
    this.fingerlicht = null
    if (this.adaptiv) this.#naechsterGriff(this.wechsel)
    if (pos) for (const _ of this.reihen) this.#folge()
  }
  // Wechsel nur beim Auflegen, nach einem richtigen Anschlag oder nach Pause.
  // Das Schreibblatt bleibt liegen. Jeder Hinweis entsteht höchstens einmal je Zeile.
  #daumenwechsel() {
    if (this.vorher || !this.reihen.at(-1)?.hinweis) return
    const z = this.text[this.pos], hilfen = this.daumenhilfe
    const key = z && this.#hilfe(z).staerke > .03 ? z : ''
    if (!hilfen.has(key)) {
      const k = hilfen.get(' ').groesse
      const text = key ? key.toUpperCase() + ' · ' + this.fingernamen[griff(key).finger] : ''
      const blatt = this.#blatt(text, 0, k, 'spaeter')
      hilfen.set(key, Object.assign(blatt, { fremd: true, hinweis: true, folge: text }))
    }
    this.reihen[this.reihen.length - 1] = hilfen.get(key)
  }
  #gibFrei() {
    this.fuehlenBis = 0
    if (!this.reihen.at(-1)?.hinweis) return
    this.reihen.pop()
    const danach = this.vorschau(), folge = danach?.anzeige ?? danach?.text
    if (folge) this.reihen.push(this.#grau(folge, Math.round(this.reihen[0].groesse * (this.luft ? .7 : .84)), danach))
  }
  leere() { this.schlussgriff = this.nachglut = null; this.daumenhilfe = null; this.fuehlenBis = 0; this.ausgang = null; this.text = ''; this.reihen = []; this.schmutzig = true }
  #rufe(schlag) {
    const wort = rufwort(this.text, 16, this.wirkungen); this.ruf = null; if (!wort || !this.schlag || schlag == null) return
    const c = this.c; c.font = '560 100px Tafel, sans-serif'; const g = Math.min(grenze1768(RUFGROESSE,globalThis.location?.search), 100 * (this.lage.w - 80) / c.measureText(wort).width); this.ruf = { bild: this.#setze(wort, 0, g, null, false, false, false, null, true), schlag, bis: schlag + 14 }
    if (this.neu) {
      this.ruf.alt = this.reihen
      this.ruf.kleinBis = this.jetzt() + 480
    }
  }
  #rufbild(jetzt) {
    const c = this.c, L = this.lage, r = this.ruf, b = r.bild, s = this.schlag(), da = Math.max(0, Math.min(1, (r.bis - s) / 2))
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    if (this.neu) {
      if (r.alt === this.reihen) { this.leere(); r.alt = null }
      this.gerade?.ruf(r, false)
      const stoss = Math.exp(-4.6 * (s - Math.floor(s))), hub = b.groesse * (.11 + .012 * (this.glanz.stufe - 1))
      const x = Math.round((c.canvas.width - b.w) / 2), y = Math.round((c.canvas.height - b.h) / 2 + b.groesse * .02 - hub * stoss)
      const schrift = schrift1875(r,s,da)
      c.globalAlpha = schrift * (.62 + .38 * stoss); c.drawImage(b.schein, x, y)
      c.globalAlpha = schrift; c.drawImage(b.an, x, y)
    } else {
      const n = Math.floor(s), stoss = Math.exp(-3.2 * (s - n))
      const x0 = Math.round((L.w - (b.w - 2 * RAND)) / 2), y0 = Math.round((c.canvas.height - b.h) / 2 + b.groesse * .02), hub = b.groesse * .05 * stoss
      // Erst ein Takt nur für den Ruf. Die Antwort darunter gehört nie den Tasten.
      if (r.lob && s >= r.schlag + 4) r.bisLob ??= jetzt + 1500
      const antwort = jetzt < r.bisLob
      this.gerade?.ruf(r, antwort)
      if (antwort) { c.drawImage(r.lob.an, Math.round((c.canvas.width - r.lob.w) / 2), L.h - 46); c.save(); c.translate(c.canvas.width * .15, c.canvas.height * .15 - 25); c.scale(.7, .7) }
      c.globalAlpha = da * (.62 + .38 * stoss); c.drawImage(b.schein, x0, y0); c.globalAlpha = da
      if(b.glyph279){
        let j=n
        for(const z of b.glyph279)c.drawImage(b.an,z.l,0,z.w,b.h,x0+z.x,y0+(j++%2?hub:-hub),z.w,b.h)
      }else c.drawImage(b.an,x0,y0)
      if (antwort) c.restore()
    }
    // Die Gläser kommen mit dem letzten Wort vorn an.
    const anzahl = this.serie.ernte?.lampen ?? 0
    if (anzahl && this.serie.an) {
      c.fillStyle = '#64ffe0'
      for (let i = 0; i < anzahl; i++) {
        const an = Math.min(1, Math.max(0, (s - r.schlag - i * .5) * 3))
        c.globalAlpha = da * (.42 + .58 * an)
        c.fillRect(c.canvas.width / 2 + 88 * (i - (anzahl - 1) / 2) - 30, c.canvas.height - 17, 60, 6)
      }
    }
    c.globalAlpha = 1; if (s > r.bis) { this.ruf = null; this.schmutzig = true } return true
  }

  #umbruch(text, groesse) {
    const c = this.c, platz = this.lage.w - 70, r = []; c.font = `560 ${groesse}px Tafel, sans-serif`
    let von = 0, letzte = -1
    for (let i = 0; i <= text.length; i++) {
      if (i < text.length && text[i] !== ' ') continue
      if (c.measureText(text.slice(von, i)).width > platz && letzte > von) { r.push([von, letzte + 1]); von = letzte + 1 }
      letzte = i
    }
    r.push([von, text.length])
    if (r.length > 1) { // ausgewogen teilen: kein einzelnes Wort allein in der letzten Reihe
      const [a, ] = r.at(-2), ende = r.at(-1)[1]; let best = r.at(-1)[0], guete = 1e9
      for (let i = a + 1; i < ende; i++) if (text[i] === ' ') { const l = c.measureText(text.slice(a, i)).width, m = c.measureText(text.slice(i + 1, ende)).width; if (Math.max(l, m) <= platz && Math.abs(l - m * 1.15) < guete) { guete = Math.abs(l - m * 1.15); best = i + 1 } }
      r.at(-2)[1] = best; r.at(-1)[0] = best
    }
    return r
  }
  /** anzeige: derselbe Text, wie man ihn liest, gleich lang. „Páramo“ steht da, getippt wird Paramo. */
  #neu(text, hinweis, klein = false, geschenkt = [], klopfen = false, anzeige = text) {
    this.geschenkt = new Set(geschenkt ?? []); this.klopfen = !!klopfen; this.text = text; this.pos = 0; this.reihe = 0; this.wechsel = this.jetzt()
    const allein = this.moment === 'einlass' || this.moment === 'gehen' || this.moment === 'aufbau' || this.moment === 'halt' || this.moment === 'break'
    // Wer eine Taste dieser Zeile noch lernt, bekommt Platz für die Hände unter dem Buchstaben. Gilt für die ganze Zeile, damit nichts springt
    this.luft = !this.sagt && !this.selbst && !klopfen && [...new Set(text)].some(z => { const h = this.#hilfe(z); return h.neu || this.probe && h.staerke > .3 || this.daumenhilfe && !this.vorher && h.staerke > .03 }) ? 1 : 0
    let g = klein ? 44 : allein ? (this.luft ? 60 : 66) : 54; if (this.luft && this.#umbruch(text, g).length > 1) g = 46     // zwei Zeilen und Hände passen nur so in den Rahmen
    const danach = hinweis || allein ? null : this.vorschau(), folge = hinweis ?? danach?.anzeige ?? danach?.text
    this.reihen = this.#umbruch(text, g).map(([a, b]) => this.#setze(anzeige.slice(a, b), a, g, this.geschenkt, !this.vorher, true))
    if (folge) { // ein langer Hinweis wird kleiner, bis er ganz in seine Zeile passt
      this.c.font = '560 38px Tafel, sans-serif'; const k = hinweis ? Math.max(25, Math.min(38, Math.floor(38 * (this.lage.w - 72) / this.c.measureText(hinweis).width))) : Math.round(g * (this.luft ? .7 : .84))
      this.reihen.push(this.#grau(folge, k, danach)) }
    this.allein = allein && !hinweis; this.schmutzig = true
  }
  #grau(folge, k, danach) {
    if (!this.neu) {
      const [a, b] = this.#umbruch(folge, k)[0]
      return Object.assign(this.#setze(folge.slice(a, b), a, k, new Set(danach?.geschenkt ?? []), false, true, true), { fremd: true, hinweis: !danach, danach, folge })
    }
    if (danach?.wahl && danach.paar && this.paar) return { ...this.paar.vorschau(danach, k), fremd: true, danach, folge }
    // Dieselbe erste Reihe und dieselbe linke Kante wie gleich oben.
    const normal = danach && !danach.wahl, text = danach?.text ?? folge
    let g = normal ? danach.klein ? 44 : 54 : k, reihen = this.#umbruch(text, g)
    if (normal && reihen.length > 1 && [...new Set(text)].some(z => this.#hilfe(z).neu)) {
      g = 46; reihen = this.#umbruch(text, g)
    }
    if (normal) k = this.luft ? Math.min(k, 38) : g
    const [a, b] = reihen[0]
    const landung = k === g ? null : Math.round((this.lage.w - Math.ceil(this.c.measureText(folge.slice(a, b)).width)) / 2)
    return Object.assign(this.#setze(folge.slice(a, b), a, k, new Set(danach?.geschenkt ?? []), false, true, true), { fremd: true, hinweis: !danach, danach, folge, landung })
  }
  // Unveränderliche Texte ohne Cursor benötigen nur eine Fläche und die gesamte Breite.
  #blatt(text, von, groesse, art) {
    return this.#setze(text, von, groesse, null, false, false, false, art)
  }
  /** Eine Reihe einmal dunkel und einmal leuchtend vorzeichnen. Danach wird nur noch kopiert.
   * einzeln: Jede Fläche entsteht erst, wenn sie gebraucht wird oder in bild() an der Reihe ist. Rufwort und Lob stehen sofort fertig da. */
  #setze(text, von, groesse, geschenkt = null, glanz = false, einzeln = false, vorschau = false, nur = null, ruf279 = false) {
    const x = [], c = this.c; c.font = `560 ${groesse}px Tafel, sans-serif`
    if (nur && !text.includes('␣')) x.push(0, c.measureText(text).width)
    else for (let i = 0; i <= text.length; i++) x.push(c.measureText(text.slice(0, i)).width)
    const w = Math.ceil(x.at(-1)) + 2 * RAND, h = Math.ceil(groesse * 1.35) + 2 * RAND, F = this.farben
    const mal = (fn, breite = w, hoehe = h) => { this.gelegt++; const o = new OffscreenCanvas(breite, hoehe), k = o.getContext('2d'); k.font = `560 ${groesse}px Tafel, sans-serif`; k.textBaseline = 'alphabetic'; fn(k, RAND, RAND + groesse); return o }
    // Eigenes und Geschenktes in Stücken. Geschenktes ist dünner, steht aber genau auf seinem Platz, damit nichts wandert
    const stuecke = []; for (let i = 0; i < text.length;) { const g = !!geschenkt?.has(von + i); let e = i + 1; while (e < text.length && text[i] !== '␣' && text[e] !== '␣' && !!geschenkt?.has(von + e) === g && (!g || text[e] !== ' ')) e++; stuecke.push([i, e, g]); i = e }
    const schreibe = (k, a, b, farbe, kuehl) => { for (const [i, e, g] of stuecke) {
      const wort = text.slice(i, e); if (farbe) k.fillStyle = g ? kuehl : farbe
      if (wort === '␣') { leertaste206(k, a + x[i], b, x[e] - x[i], groesse, g); continue }
      if (!g) { k.fillText(wort, a + x[i], b); continue }
      k.font = `300 ${groesse}px Tafel, sans-serif`; for (let j = i; j < e; j++) k.fillText(text[j], a + x[j] + (x[j + 1] - x[j] - k.measureText(text[j]).width) / 2, b); k.font = `560 ${groesse}px Tafel, sans-serif`
    } }
    // Eine fremde Reihe zeigt nur das graue Blatt.
    // #folge springt nie hinein. Ihre eigene Zeile
    // setzt #neu später mit dem dann gültigen Text.
    const grau = vorschau && this.kisskat && this.zeitwahl.tafelcache, neu = this.neu
    const reihe = { text, von, x, w, h, aus: null, an: null, schein: null, spaeter: null, groesse }
    const lege = (name, fn) => { if (nur && name !== nur) return; if (einzeln) erstDann(reihe, name, () => mal(fn)); else reihe[name] = mal(fn) }
    if (!ruf279&&!grau) lege('aus', (k, a, b) => { schreibe(k, a, b, F.aus, GESCHENKT.aus) })
    if(!ruf279)lege('spaeter', (k, a, b) => { schreibe(k, a, b, neu && glanz ? F.an : F.spaeter, neu && glanz ? GESCHENKT.aus : GESCHENKT.spaeter) })
    if (grau) return reihe
    if(ruf279&&!neu){
      let breite=0
      const teile=reihe.glyph279=[]
      let i=0
      for(const zeichen of text){
        const m=c.measureText(zeichen)
        i+=zeichen.length
        const ursprung=RAND+x[i]-m.width
        const links=Math.floor(ursprung-(m.actualBoundingBoxLeft??groesse*.25))-2
        const rechts=Math.ceil(ursprung+(m.actualBoundingBoxRight??m.width+groesse*.25))+2
        const platz=Math.max(1,rechts-links)
        teile.push({l:breite,w:platz,x:links,zeichen,stift:breite+ursprung-links})
        breite+=platz
      }
      reihe.an=mal((k,a,b)=>{
        for(const z of teile){
          k.globalAlpha=1;k.fillStyle=F.an;k.fillText(z.zeichen,z.stift,b)
          k.globalAlpha=.55;k.fillStyle='#fff6e6';k.fillText(z.zeichen,z.stift,b)
        }
      },Math.max(1,breite))
    }else lege('an', (k, a, b) => { schreibe(k, a, b, F.an, GESCHENKT.an); k.globalAlpha = .55; schreibe(k, a, b, '#fff6e6', GESCHENKT.an) })
    // Der Schein allein, ohne die Buchstaben: sie werden außerhalb der Fläche gezeichnet, nur ihr Schatten fällt hinein
    lege('schein', (k, a, b) => { k.shadowOffsetX = 4000; for (const [i, e, g] of stuecke) { k.shadowColor = g ? GESCHENKT.schein : F.schein; if (g) k.globalAlpha = .45; for (const r of [30, 10]) { k.shadowBlur = r; if (text[i] === '␣') leertaste206(k, a - 4000 + x[i], b, x[e] - x[i], groesse, g); else k.fillText(text.slice(i, e), a - 4000 + x[i], b) } k.globalAlpha = 1 } })
    if (glanz) this.glanz.bereite(reihe, mal, stuecke, F.schein)
    return reihe
  }
  #folge() { const r = this.reihen[this.reihe]; if (r && this.pos >= r.von + r.text.length && this.reihen[this.reihe + 1] && !this.reihen[this.reihe + 1].fremd) { this.reihe++; this.wechsel = this.jetzt() } }

  /** Ausschnitt mit weichen Rändern kopieren, damit Licht nicht an einer Kante endet. */
  #weich(bild, von, bis, x, y, staerke, links = true) {
    const c = this.c, h = bild.height, N = 7, B = 4; von = Math.max(0, von); bis = Math.min(bild.width, bis); if (bis <= von) return
    c.globalAlpha = staerke; c.drawImage(bild, von, 0, bis - von, h, x + von, y, bis - von, h)
    for (let i = 0; i < N; i++) {
      c.globalAlpha = staerke * (1 - (i + .5) / N) ** 1.5; const r = bis + i * B, l = von - (i + 1) * B
      if (r + B <= bild.width) c.drawImage(bild, r, 0, B, h, x + r, y, B, h); if (links && l >= 0) c.drawImage(bild, l, 0, B, h, x + l, y, B, h)
    }
  }

  /**
   * Zwei Hände in Grundstellung unter dem Buchstaben, je fünf Finger, die Daumen innen. Der Finger, der dran ist, ist ausgefüllt und schiebt sich in Richtung
   * seiner Taste, alle anderen sind nur Umriss. Die Hand, die greift, ist heller als die andere. Nach dem Anschlag rutscht der Finger heim.
   * seit: ms seit dem letzten Anschlag, wort: den Finger beim Namen nennen
   */
  #haende(x, y, g, k, gross, seit, wort, heben, adaptiv) {
    const c = this.c, F = this.farben, v = this.vorgriff, sanft = a => { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a) }, hin = sanft(seit / 110), her = 1 - sanft(seit / 240)
    const hoch = heben == null ? 0 : sanft(seit / HEBEN)
    if (heben != null) k = Math.max(k, .65 * (1 - hoch)) // auch bei einer sicheren Taste sieht man kurz, zu welcher Hand der Finger gehört
    // Klein, für Tasten, die fast sitzen: zehn Striche, einer leuchtet
    if (!gross) {
      x = Math.round(adaptiv ? Math.max(8, Math.min(c.canvas.width - 162, x - 77)) : x - 77)
      // Auf engen Zeilen verbinden zwei Handflächen die Finger. Gleicher Platz wie die zehn Striche.
      if (adaptiv) for (let seite = 0; seite < 2; seite++) {
        c.fillStyle = F.aus; c.globalAlpha = k * (g.reihe === 'leer' || seite === +(g.finger >= 5) ? .6 : .24)
        c.fillRect(x + seite * 85, y + 16, 69, 3)
      }
      for (let f = 0; f < 10; f++) {
        const ist = f === g.finger || f === g.umschalt || (g.reihe === 'leer' && f === 4), h = ist ? 20 : adaptiv ? Math.round(12 * LAENGE[f]) + 3 : 10, links = x + f * 15 + (f > 4 ? 10 : 0)
        c.globalAlpha = k * (ist ? 1 : .28); c.fillStyle = ist ? FARBE[f] : F.spaeter; c.fillRect(links, y + 19 - h, 9, h)
        if (f === heben) { c.globalAlpha = 1 - hoch * hoch; c.fillStyle = F.an; c.fillRect(links, y + 10 - 16 * hoch, 9, 10) }
      }
      c.globalAlpha = 1; return
    }
    const B = 20, S = 26, L = 45, HAND = 5 * S + 16, LUECKE = 34, ganz = 2 * HAND + LUECKE, oben = y + 14, dranLinks = g.finger < 5 && g.reihe !== 'leer', beide = g.reihe === 'leer'
    x = Math.round(Math.max(RAND + 8, Math.min(c.canvas.width - RAND - 8 - ganz, x - (beide ? ganz / 2 : dranLinks ? HAND / 2 : ganz - HAND / 2)))); c.lineWidth = 2.2;     // die Hand, die greift, liegt unter dem Buchstaben
    c.lineJoin = 'round'
    for (const rechts of [false, true]) {
      const x0 = rechts ? x + ganz : x, r = rechts ? -1 : 1, aktiv = beide || rechts !== dranLinks, wach = aktiv ? .78 : g.umschalt != null ? .6 : .34
      // Handteller: hält die Finger zusammen, so sieht man auf einen Blick, welche Hand es ist
      c.globalAlpha = k * wach; c.strokeStyle = aktiv ? F.aus : F.spaeter; c.beginPath(); c.moveTo(x0 + r * 1, oben + L + 1); c.lineTo(x0 + r * 2, oben + L + 11); c.quadraticCurveTo(x0 + r * 5, oben + L + 20, x0 + r * 16, oben + L + 20); c.lineTo(x0 + r * (4 * S - 14), oben + L + 20); c.quadraticCurveTo(x0 + r * (4 * S - 1), oben + L + 19, x0 + r * (4 * S + 3), oben + L + 11); c.stroke()
      for (let i = 0; i < 5; i++) {
        const f = rechts ? 9 - i : i, daumen = i === 4, ist = beide ? daumen : f === g.finger, halt = f === g.umschalt, l = L * LAENGE[f], w = ist ? [g, hin] : v?.finger === f ? [v, her] : null, dx = w ? w[0].seit * 7 * w[1] : 0, dy = w ? -Math.sign(w[0].hoch) * (Math.abs(w[0].hoch) > 1 ? 11 : 8) * w[1] : 0
        const form = (a, b) => { c.beginPath(); if (daumen) { c.save(); c.translate(x0 + r * (4 * S + 4) + a, oben + L + 11 + b); c.rotate(r * .62); c.roundRect(-B / 2, -L * .74, B, L * .74, [B / 2, B / 2, 4, 4]); c.restore() } else { const q = x0 + r * (i * S + B / 2) - B / 2; c.roundRect(q + a, oben + L - l + b, B, l, [B / 2, B / 2, 4, 4]) } }
        c.globalAlpha = k * wach * (w && (dx || dy) ? .6 : 1); c.strokeStyle = aktiv ? F.aus : F.spaeter; form(0, 0); c.stroke()
        if (f === heben) { c.globalAlpha = 1 - hoch * hoch; c.fillStyle = F.an; form(0, 4 - 20 * hoch); c.fill() }
        const nach = !ist && w ? her : 0; if (!ist && !halt && nach <= .02) continue
        c.globalAlpha = k * (ist ? 1 : halt ? .9 : .7 * nach); c.fillStyle = FARBE[f]; if (ist) { c.shadowColor = FARBE[f]; c.shadowBlur = 12 } form(dx, dy); c.fill(); c.shadowBlur = 0
        const mx = daumen ? 0 : x0 + r * (i * S + B / 2); if (halt) { this.#pfeil(mx, oben + L - l - 9, 0, -1, 6.5); continue }
        if (ist && (g.hoch || g.seit)) { // Pfeil vor der Fingerspitze. Zwei Reihen weit (Zahlen): zwei Pfeile
          const sx = g.seit * .8, sy = -Math.sign(g.hoch), n = Math.hypot(sx, sy), px = mx + dx + Math.sign(g.seit) * (g.hoch > 0 ? 6 : g.hoch ? 4 : 16), py = g.hoch > 0 ? oben + L - l + dy - 9 : g.hoch < 0 ? oben + L + dy + 9 : oben + L - l * .62
          c.globalAlpha = k * hin; this.#pfeil(px, py, sx / n, sy / n, 7.5); if (g.hoch > 1) this.#pfeil(px + sx / n * 8, py + sy / n * 8, sx / n, sy / n, 7.5)
        }
      }
    }
    // Eine neue Taste nennt ihren Finger die ersten drei Male beim Namen, auf der Seite der Hand
    if (wort) {
      const links = g.finger < 5, name = this.fingernamen[g.finger]; c.font = '540 30px Tafel, sans-serif'; const b = c.measureText(name).width; let l = links && !beide ? x - 22 - b : x + ganz + 22; if (l < 16) l = x + ganz + 22; if (l + b > c.canvas.width - 16) l = x - 22 - b
      c.globalAlpha = k * .95; c.fillStyle = FARBE[g.finger]; c.fillText(name, l, oben + L * .72); if (g.umschalt != null) { c.font = '480 24px Tafel, sans-serif'; const t = `${this.fingernamen === NAMEN_EN ? 'Shift' : 'Umschalt'}: ${this.fingernamen[g.umschalt]}`, m = c.measureText(t).width; c.fillStyle = FARBE[g.umschalt]; c.fillText(t, l < x ? x - 22 - m : l, oben + L * .72 + 28) }
    }
    c.globalAlpha = 1
  }
  #pfeil(x, y, dx, dy, r) { const c = this.c; c.beginPath(); c.moveTo(x + dx * r, y + dy * r); c.lineTo(x - dx * r * .7 - dy * r, y - dy * r * .7 + dx * r); c.lineTo(x - dx * r * .7 + dy * r, y - dy * r * .7 - dx * r); c.closePath(); c.fill() }

  /** Jedes Bild rufen. Zeichnet nur bei Bedarf. jetzt = this.jetzt()
   * Danach kommt höchstens eine Fläche der laufenden Zeile dazu, und nur, wenn gerade nichts Neues zu zeigen war: Eine Taste wartet nie darauf. */
  bild(jetzt) {
    if (this.antwort) return this.antwort.bild()
    const neues = this.schmutzig, vorher = this.gelegt, gemalt = this.#bild(jetzt)
    if (!neues && this.gelegt === vorher) {
      const hell = this.neu && !this.vorher && this.glanz.aktiv && !(this.kisskat && this.zeitwahl.ohne?.glanz)
      for (let i = this.reihe; i < this.reihen.length; i++) {
        const r = this.reihen[i]
        if (!r.fremd && eineWeiter(r, hell && brauchtSpaeter(r, this.pos) ? FLAECHEN_NEU : FLAECHEN)) break
      }
    }
    return gemalt
  }
  #bild(jetzt) {
    if (this.wahl) return this.#wahlbild(jetzt)
    if (this.liste) return this.#listenbild(jetzt)
    if (this.ruhe) return this.#ruhebild(jetzt)
    if (this.ruf) {
      const s = this.schlag(), r = this.ruf
      if (s >= r.schlag) return this.#rufbild(jetzt)
      // Das kleine Wort behält den letzten Griff. Eine Lücke bleibt auch bei kurzem Halt.
      if (this.neu && !this.vorher && r.alt === this.reihen && (jetzt >= r.kleinBis || s >= r.schlag - .25)) {
        if (r.dunkel && !this.schmutzig) return false
        r.dunkel = true; this.schmutzig = false
        this.c.clearRect(0, 0, this.canvas.width, this.canvas.height)
        return true
      }
    }
    if (this.leise && jetzt > this.leise.bis) { this.leise = null; this.schmutzig = true }
    if (this.paar?.male(jetzt)) return true
    // Die letzte Zeile geht mit dem Saallicht aus (licht.js). Auf die Hand wartet sie noch.
    const weg = this.ausgang
    let licht = null
    if (weg && !this.vorher && this.pos >= this.text.length && (!this.schlag || weg.schlag == null || this.schlag() >= weg.schlag)) {
      weg.ab ??= jetzt
      licht = Math.exp(-(jetzt - weg.ab) / 1100)
      if (licht < .05) this.leere()
      this.schmutzig = true
    }
    const a = this.reihen[this.reihe], aktiv = a && !this.vorher && this.glanz.aktiv && !(this.kisskat && this.zeitwahl.ohne?.glanz)
    const finger = a && !this.vorher && this.fingerlicht ? this.#finger(jetzt) : null
    // Beim Warten bleibt die Tafel im Cache, bis sich wirklich die Helligkeit ändert.
    if (finger && this.fingerGemalt !== finger.staerke) { this.fingerGemalt = finger.staerke; this.schmutzig = true }
    const seit = jetzt - this.zuendung, wsl = jetzt - this.wechsel
    const hand = wsl < 160 || (seit < 240 && this.vorgriff && this.luft) || jetzt - this.fehler < 320
    const antwort = a && !this.vorher && !this.sagt && !this.selbst && !this.ruf && !this.paar?.offen &&
      !a.fremd && this.glanz.lokal && jetzt < this.glanz.lokalBis
    const rest = this.nachglut
    const glimmen = rest && a && !this.vorher && !this.ruf && !this.paar?.offen && jetzt - rest.seit < 360
    const bewegt = hand || antwort || glimmen || aktiv && (this.glanz.bewegt(jetzt) || this.serie.bewegt(jetzt))
    if (!this.schmutzig && !bewegt && !this.warBewegt) {
      if (!aktiv || !this.glanz.atmet(a)) return false
      if (this.auslassen) { this.auslassen = false; return false }
    }
    this.auslassen = true // Für das Atmen allein reicht jedes zweite Bild
    this.warBewegt = bewegt; this.schmutzig = false
    const c = this.c, L = this.lage, F = this.farben; c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    if (!a) return true
    if (glimmen) {
      // Ein einzelner weicher Farbhof in den freien 33 px unter der Röhre.
      // Keine alte Schrift, keine zweite Marke, kein zusätzlicher Bildspeicher.
      c.globalAlpha = .8 * (1 - blende((jetzt - rest.seit) / 360))
      c.drawImage(rest.hof, rest.x - 48, c.canvas.height - 28, 96, 24)
      c.globalAlpha = 1
    }
    // Im Waterbridge spiegelt sich der Rand der Decke im Glas.
    // Nur unter der Schrift und in der vorhandenen Zeichenfläche.
    if (this.kisskat) leseglasB166(this, c, L, RAND, licht)
    if (F === FARBEN.waterbridge) {
      // Bei Lernzeilen bis unter die Marke stärker tönen. Die Kante folgt keinem Griff.
      const lesen = this.leseglas && this.luft && !this.vorher && !this.sagt && !this.selbst &&
        !this.klopfen && !this.probe && !this.paar?.offen && !this.ruf && !this.ausgang
      if (lesen && !this.glas && c.createLinearGradient) {
        const glas = c.createLinearGradient(0, RAND + 90, 0, RAND + 118)
        glas.addColorStop(0, 'rgba(0,0,0,.75)')
        glas.addColorStop(1, 'rgba(0,0,0,.40)')
        this.glas = glas
      }
      c.fillStyle = lesen && this.glas || 'rgba(0,0,0,.40)'
      c.fillRect(RAND, RAND, L.w, L.h)
    }
    // Nach einem Fehler kann aus dem Lob eine andere Zeile geworden sein. Nur die graue Reihe neu setzen.
    const grau = this.reihen[this.reihe + 1], folge = grau?.danach?.anzeige ?? grau?.danach?.text
    if (folge && folge !== grau.folge) { this.reihen[this.reihe + 1] = Object.assign(this.#grau(folge, grau.groesse, grau.danach), { ab: jetzt }); if (!this.leise) this.gerade?.sah('ersetzt', folge) }
    const b = this.#steg1373(this.reihen[this.reihe + 1]), G = a.groesse, hoch = G * 1.5, mitteY = RAND + L.h / 2, zweite = b && (!this.allein || !b.fremd), block = G * .91 + 88
    // Mit Händen liegt alles fest: Oberkante der Buchstaben 12 Punkte unter dem Rahmen, darunter Marke, Hände und mit 7 Punkten Abstand die zweite Reihe. Ohne zweite Reihe steht der Block in der Mitte
    const kopf = zweite ? 12 : (L.h - block) / 2, y0 = this.luft ? kopf - G * .26 : (this.allein && !b ? mitteY : mitteY - hoch * .52) - RAND - G * .66, y1 = !zweite ? 0 : this.luft ? kopf + block + 7 - b.groesse * .27 : y0 + hoch + (b.fremd ? G - b.groesse + 6 : 0), glatt = 1 - Math.pow(1 - Math.min(1, wsl / 150), 3)
    if (!this.vorher) this.gerade?.reihe(a, b, zweite && !this.leise, this.pos)
    this.oben = y0
    // Obere Reihe: gezündet bis pos, danach unbeleuchtetes Glas
    const n = Math.max(0, Math.min(a.text.length, this.pos - a.von)), schnitt = RAND + a.x[n], ax = Math.round((c.canvas.width - a.w) / 2)
    if (licht != null) { c.globalAlpha = licht; c.drawImage(a.an, ax, y0); c.globalAlpha = 1; return true }
    // Der rechte Lampenkranz liegt im 1920er Bühnenbild bei x 1090 bis 1136.
    // Nur die Vorschau. Die aktuelle Taste hat bereits ihre eigene Fassung.
    if (this.kisskat && !this.vorher && !this.sagt && !this.selbst && !this.klopfen &&
        !this.probe && !this.ruf && !this.paar?.offen && !this.ausgang && !a.fremd &&
        n + 1 < a.text.length && (this.moment === 'drop' || this.moment === 'rollen')) {
      const links = 1070 - L.x + RAND, oben = y0 + RAND, breite = 88
      const ab = Math.max(0, Math.ceil(ax + RAND + a.x[n + 1]) - links)
      if (ab < breite && ax + a.w - RAND > links && L.y + y0 < 392 && L.y + y0 + G > 341) {
        if (!a.lampenrand) {
          const rand = new OffscreenCanvas(breite, Math.ceil(1.16 * G))
          const k = rand.getContext('2d')
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
            k.drawImage(a.aus, ax - links + dx, dy - RAND)
          k.globalCompositeOperation = 'source-in'
          k.fillStyle = 'rgba(11,5,21,.92)'
          k.fillRect(0, 0, breite, rand.height)
          a.lampenrand = rand
        }
        const h = a.lampenrand.height
        c.drawImage(a.lampenrand, ab, 0, breite - ab, h, links + ab, oben, breite - ab, h)
      }
    }
    // Eine dunkle Fassung unmittelbar um das gesuchte Zeichen und die Marke.
    if (this.kisskat && !this.vorher && !this.sagt && n < a.text.length && !this.geschenkt.has(a.von + n) && c.strokeText) {
      const x = ax + schnitt, y = y0 + RAND, breit = Math.max(12, a.x[n + 1] - a.x[n])
      c.save()
      c.font = `560 ${G}px Tafel, sans-serif`
      c.textBaseline = 'alphabetic'
      c.lineJoin = 'round'
      c.lineWidth = 5
      c.shadowColor = 'rgba(11,5,21,.65)'
      c.shadowBlur = 4
      c.fillStyle = c.strokeStyle = 'rgba(11,5,21,.88)'
      if (a.text[n] === '␣') leertaste206(c, x, y + G, a.x[n + 1] - a.x[n], G, false, c.lineWidth)
      else {
        c.strokeText(a.text[n], x, y + G)
        c.fillText(a.text[n], x, y + G)
      }
      c.fillRect(x - 2, y + G * 1.17 - 2, breit + 4, jetzt - this.fehler < 320 ? 9 : 7)
      c.restore()
    }
    if (aktiv) {
      // Neben „ein Tipp“ könnte die Serienzahl wie eine zweite Anweisung wirken.
      this.serie.ort(a, ax + RAND, y0 + RAND, n, !!this.daumenhilfe && this.text[this.pos] === ' ')
      this.serie.male(c, this.rahmen, F, jetzt, this.kisskat && this.zeitwahl.tafelcache)
    }
    const da = this.neu && aktiv && (this.vorgelesen || this.reihe) ? 1 : Math.min(1, .72 + glatt * .28)
    const eigenB166 = !this.vorher && !this.sagt && !this.selbst && !this.klopfen &&
      !this.ruf && !this.paar?.offen && !a.fremd && n < a.text.length && !this.geschenkt.has(a.von + n)
    c.globalAlpha = eigenB166 && n && !this.geschenkt.size ? .82 * da : da; if (n < a.text.length) c.drawImage(a.aus, schnitt, 0, a.w - schnitt, a.h, ax + schnitt, y0, a.w - schnitt, a.h)
    if (this.neu && aktiv && n && n < a.text.length) {
      // Das nächste Wort heller, ohne Zündung. Das eigene Licht endet weiter am Schnitt.
      const leer = a.text.indexOf(' ', n)
      if (leer >= 0 && leer + 1 < a.text.length) {
        const bis = a.text.indexOf(' ', leer + 1), l = RAND + a.x[leer + 1], w = RAND + a.x[bis < 0 ? a.text.length : bis] - l
        if (w > 0) { c.globalAlpha = .44; c.drawImage(a.spaeter, l, 0, w, a.h, ax + l, y0, w, a.h) }
      }
    }
    if (n > 0) {
      if (aktiv) this.glanz.male(c, a, n, ax, y0, RAND, jetzt)
      else {
        c.globalAlpha = 1; c.drawImage(a.an, 0, 0, schnitt, a.h, ax, y0, schnitt, a.h)
        if (antwort) this.glanz.bestaetige(c, a, n, ax, y0, RAND, jetzt, F.an)
      }
    }
    c.globalAlpha = 1
    if(eigenB166&&this.ziel769)strich769(this,c,a,n,ax+RAND,y0+RAND)
    // Marke unter dem nächsten Buchstaben. Ihre zehn Striche sind die Finger, einer leuchtet. Mit dem Können verschwinden sie.
    if (!this.sagt && n < a.text.length && (!this.neu || !this.selbst && !this.geschenkt.has(a.von + n))) {
      const z = this.text[a.von + n], links = ax + RAND + a.x[n], breit = Math.max(12, a.x[n + 1] - a.x[n]), unten = y0 + RAND + a.groesse * 1.17, hier = jetzt - this.fehler < 320 // danebengegriffen: Die Marke wird kurz kräftiger, sie zeigt nur, wo es weitergeht
      if (eigenB166) tasteB166(this, c, a, n, links, y0 + RAND, RAND, F.marke)
      if (hier && !this.vorher && !this.klopfen && !this.sagt && !this.geschenkt.has(a.von + n)) {
        // Eine kurze Klammer am erwarteten Zeichen. Sie beginnt bei jedem
        // Fehlgriff neu und bleibt nicht unter der nächsten Taste hängen.
        const k = 1 - blende((jetzt - this.fehler) / 320)
        const h = 4 + 3 * k, ecke = 3 + 5 * k
        c.globalAlpha = .86; c.fillStyle = '#130f1d'
        c.fillRect(links - 1, unten - 2, breit + 2, h + 4)
        c.globalAlpha = 1; c.fillStyle = F.fehler
        c.fillRect(links, unten, breit, h)
        for (const x of [links, links + breit - 3]) c.fillRect(x, unten - ecke, 3, ecke + 1)
      } else {
        c.fillStyle = F.marke; c.globalAlpha = .9; c.fillRect(links, unten, breit, 3)
        if (this.erste2073 && !this.vorher && a.von + n === 0) this.erste2073.reihe = a
      }
      const h = this.#hilfe(z), g = griff(z)
      // Auch bei halber Stärke die Hand zeigen. Aus bleibt aus.
      if (this.daumenhilfe && !this.vorher && h.staerke > .03) h.neu = true
      if (finger) { h.staerke = finger.staerke; h.neu = finger.neu }
      const heben = !this.vorher && seit < HEBEN ? h.heben : null
      const eigen = g && !this.klopfen && !this.geschenkt.has(a.von + n)
      if (eigen && !this.vorher) this.gerade?.griff(g, h.staerke > .03, this.luft && (h.neu || this.probe), heben)
      if ((h.staerke > .03 || heben != null) && eigen) {
        if (heben != null) this.warBewegt = true
        // Der volle Satz unter den Händen nennt den Finger schon.
        const beschriftet = !this.vorher && zweite && b.hinweis && !this.leise && (this.daumenhilfe || b.nenntF || b.nenntFinger1859)
        const nennen = !beschriftet && (!finger || finger.an || jetzt - finger.ab >= WARTEN)
        this.#haende(links + breit / 2, unten + 9, g, h.staerke, this.luft > 0 && (h.neu || this.probe), seit, nennen && (h.neu || this.probe) && (this.geuebt.get(z) ?? 0) < 3, heben, !!finger)
      }
      c.globalAlpha = 1
    }
    if (this.leise && (!b || b.fremd && (!this.neu || !b.danach?.wahl))) c.drawImage(this.leise.bild.an, Math.round((c.canvas.width - this.leise.bild.w) / 2), L.h - 38) // an Stelle der Vorschau, die danach wiederkommt
    else if (this.rat && !this.vorher && (!this.neu || !b?.danach?.wahl) && (!b || b.fremd && !b.hinweis)) {
      c.save(); c.font = this.luft ? '540 26px Tafel' : '540 28px Tafel'; c.textAlign = 'center'; c.fillStyle = F.an
      c.fillText(this.rat, c.canvas.width / 2, L.h + (this.luft ? 34 : 24), L.w - 116); c.restore()
    } else if (zweite) {
      if (b.ab != null && jetzt - b.ab < 150) { c.globalAlpha = (jetzt - b.ab) / 150; this.schmutzig = true }
      c.drawImage(b.fremd ? b.spaeter : b.aus, b.landung ?? Math.round((c.canvas.width - b.w) / 2), y1); c.globalAlpha = 1
    }
    this.paar?.schiebe(jetzt); return true
  }
}

function leseglasB166(t, c, L, rand, licht) {
  if (!t.scheibeB166 && c.createLinearGradient) {
    const glas = c.createLinearGradient(0, rand, 0, rand + L.h)
    glas.addColorStop(0, 'rgba(8,4,16,.22)')
    glas.addColorStop(.055, 'rgba(8,4,16,.96)')
    glas.addColorStop(.945, 'rgba(8,4,16,.96)')
    glas.addColorStop(1, 'rgba(8,4,16,.22)')
    t.scheibeB166 = glas
  }
  c.save()
  c.globalAlpha = licht ?? 1
  c.fillStyle = t.scheibeB166 || 'rgba(8,4,16,.96)'
  c.fillRect(rand, rand, L.w, L.h)
  c.restore()
}
function tasteB166(t, c, a, n, x, y, rand, farbe) {
  const w = a.x[n + 1] - a.x[n], oben = Math.floor(a.groesse * .13)
  const h = Math.ceil(a.groesse * 1.24) - oben
  if (!(w > 0) || a.text[n] === ' ') return
  const p = t.kappeB166 ??= { bild: new OffscreenCanvas(96, 96) }
  const zeile = a.satzB166 ??= {}
  if (p.n !== n || p.farbe !== farbe || p.zeile !== zeile) {
    const bild = p.bild
    if (w > bild.width) bild.width = Math.ceil(w)
    if (h > bild.height) bild.height = h
    const k = bild.getContext('2d')
    k.save()
    k.clearRect(0, 0, bild.width, bild.height)
    k.drawImage(a.aus, rand + a.x[n], rand + oben, w, h, 0, 0, w, h)
    k.globalCompositeOperation = 'source-in'
    k.fillStyle = '#100a1a'
    k.fillRect(0, 0, w, h)
    k.globalCompositeOperation = 'destination-over'
    k.fillStyle = farbe
    k.globalAlpha = .84
    k.fillRect(0, 0, w, h)
    k.restore()
    p.n = n
    p.farbe = farbe
    p.zeile = zeile
  }
  c.drawImage(p.bild, 0, 0, w, h, x, y + oben, w, h)
}

function strich769(t,c,a,n,x,y){
 const z=t.ziel769
 if(!z||t.text!==z.text||t.vorher||t.sagt||t.selbst||t.klopfen||t.ruhe||t.wahl||
    t.ruf||t.probe||t.paar?.offen||t.antwort||t.ausgang||t.fuehlenBis||a.fremd)return
 const p=t.bis769-1,i=p-a.von
 if(!(i>n&&i<a.text.length)||t.geschenkt.has(p)||t.pos>=p)return
 const l=a.x[i],r=a.x[i+1],w=Math.round(Math.min(25,(r-l)*.79))
 if(!(w>=3))return
 const links=Math.round(x+(r+l-w)*.5),oben=Math.round(y+a.groesse*1.17)
 const farbe=c.fillStyle
 c.fillStyle='#160d12'
 c.fillRect(links-1,oben-1,w+2,5)
 c.fillStyle='#ffcb73'
 c.fillRect(links,oben,w,3)
 c.fillStyle=farbe
}

function bruecke839(raum, sprache, karriere) {
  let imKurs = false, gezeigt = false
  return z => {
    if (!karriere || raum !== 'barn' || gezeigt) return
    if (z.grundkurs) {
      imKurs = true
      return
    }
    if (!imKurs || z.art !== 'soundcheck' || !['groove','ankommen'].includes(z.moment) ||
        z.hinweis || z.anzeige || z.fuehlen || z.pos || z.probe || z.klopfen || z.messen ||
        z.wahl || z.oder || z.gemischt || z.warm || z.uebergabe || !z.geschenkt?.length) return
    const hilfe = new Set(z.geschenkt)
    if (!z.text.split('').some((k,i) => k !== ' ' && !hilfe.has(i))) return
    // Ein automatisch ergänzter Zwischenraum darf nicht zum Tippen auffordern.
    const anzeige = z.text.replaceAll(' ', (_,i) => hilfe.has(i) ? ' ' : '␣')
    const en = sprache === 'en'
    const hinweis = anzeige.includes('␣')
      ? (en ? 'Tap Space for ␣. Pale letters play themselves.' : '␣ heißt Leertaste. Blasse Buchstaben kommen von allein.')
      : (en ? 'Type the bright letters. Pale ones play themselves.' : 'Tipp die hellen Buchstaben. Blasse kommen von allein.')
    gezeigt = true
    return {anzeige, hinweis}
  }
}

function grenze1768(g,suche){
 const werte=new URLSearchParams(suche).getAll('ruf1768')
 return werte.length===1&&werte[0]==='1'?Math.min(g,64):g
}

function kurzerSchriftzug1875(search,e,r,neu){
 if(!neu||e.raum!=='elise-indoor'||e.nach!=='drop'||e.gipfel||e.neuerRaum||
    r?.bild?.text!=='Länger'||r.bild.groesse!==64||r.schlag!==e.schlag)return false
 const q=new URLSearchParams(search)
 return ['ruf1768','tafel1875'].every(k=>q.getAll(k).length===1&&q.get(k)==='1')
}
function schrift1875(r,s,da){
 if(!r.kurz1875)return da
 // Erste zwei Schläge wie bisher. Auf drei und vier weich ausblenden.
 const t=Math.max(0,Math.min(1,(s-r.schlag-2)/2))
 return da*(1-t*t*(3-2*t))
}

function ziel2177(suche,e){
 if(!['trezor','kstreet'].includes(e.raum)||e.nach!=='drop'||e.bogen==='handruhe'||e.art==='frei'||
    e.freiBis!=null||e.neuerRaum||e.vier||e.gipfel)return false
 const w=new URLSearchParams(suche).getAll('naht2177')
 return w.length===1&&w[0]==='1'
}
function dran2177(t,z){
 const r=t.ruf
 return !!(r?.naht2177&&t.neu&&t.moment==='drop'&&!t.ruhe&&!t.vorher&&!t.antwort&&!t.wahl&&!t.liste&&!t.paar?.offen&&
   !t.klopfen&&!t.sagt&&!t.selbst&&!z.probe&&!z.grundkurs&&!z.messen&&!z.wahl&&
   t.text&&t.text===z.text&&t.pos<t.text.length&&t.reihen?.length&&r.alt!==t.reihen&&t.schlag()>=r.bis)
}
