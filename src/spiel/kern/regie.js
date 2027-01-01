import { platteneins } from './zweiterweg.js'
/**
 * Die Regie der Nacht. Reine Logik: hört auf den Bus, entscheidet, was als Nächstes geschieht und auf welchem Schlag.
 * Sie fasst weder Ton noch Bild an. Wer auf 'moment' und 'wirkung' hört, bekommt immer den Schlag dazu, auf dem es am Ohr passiert.
 */
import { lebt } from './leben.js'
import { SPIELARTEN, DECKEL, UNVERAENDERT } from './boegen.js'
import { freieTakte } from './handruhe.js'
import { eigene } from './spieler.js'
import { handaufbau, handplan } from './handaufbau.js'
import { zweiterweg } from './zweiterweg.js'
/** Was die Hand an dieser Zeile noch selbst schreibt. */ const fehlt = (z, pos) => z ? Math.max(0, z.text.length - pos - (z.geschenkt?.filter(i => i >= pos).length ?? 0)) : 0
export const BOGEN = {
  // Takte und Zeilen, die ein Moment mindestens dauert
  ankommen: { takte: 8, zeilen: 1 }, groove: { takte: 32, zeilen: 4 }, klein: { takte: 8, zeilen: 1 },
  break: { takte: 8, zeilen: 2 }, drop: { takte: 4 }, rollen: { takte: 32, zeilen: 3 }, uebergang: { takte: 8 },
  ...SPIELARTEN
}
/** Die ersten zwei Minuten eines Abends: schnell hinein, der erste Drop kommt nach gut einer Minute. */
export const EROEFFNUNG = { ablauf: ['einlass', 'ankommen', 'groove', 'break', 'aufbau', 'drop', 'rollen', 'uebergang'], bogen: { ankommen: { takte: 4, zeilen: 1 }, groove: { takte: 8, zeilen: 1 }, break: { takte: 4, zeilen: 1, zeichen: 45 }, aufbau: { zeichen: 70 } } }
/** Wer nach einem Absturz wiederkommt, steht schon drinnen: dasselbe ohne das Tor. */
export const WIEDER = { ...EROEFFNUNG, ablauf: EROEFFNUNG.ablauf.slice(1) }
/** Von Raum zu Raum: hinaus, ein Stück gehen, und der Weg ist selbst der Aufbau. Der letzte Buchstabe macht die Tür auf. */
export const WECHSEL = { ablauf: ['gehen', 'aufbau', 'drop', 'rollen', 'uebergang'], bogen: { gehen: { takte: 8, zeilen: 1 }, aufbau: { zeichen: 110 } } }
/** Zur Halbzeit führt der Weg über den Hof: ein paar Minuten am Feuer, die Hände haben frei. */
export const RAST = { ablauf: ['gehen', 'rast', 'aufbau', 'drop', 'rollen', 'uebergang'], bogen: { gehen: { takte: 8, zeilen: 0 }, aufbau: { zeichen: 110 } } }
/** Der Schluss einer Nacht: noch ein paar Zeilen, dann ist es still. Danach kommt nichts mehr, außer man bleibt. */
export const SCHLUSS = { ablauf: ['ausklang', 'ende'], bogen: { ausklang: { takte: 24, zeilen: 6 } } }
/** Momente, in denen Zeile auf Zeile folgt und immer die nächste schon grau dasteht. */
const FLUSS = ['ankommen', 'groove', 'klein', 'rollen', 'uebergang'], fliesst = n => FLUSS.includes(n?.split('.')[0]) // die Spielart zählt nicht: 'rollen.kurz' ist Rollen
/** In diesen Momenten läuft der Boden durch. Was dazwischenkommt, beendet die Strecke. */
const STRECKE = new Set(['ankommen', 'groove', 'drop', 'rollen', 'uebergang'])
/** In diesen Momenten zeigt die Tafel nur, was jetzt zählt. */ const OHNE_VORSCHAU = new Set(['einlass', 'gehen', 'aufbau', 'halt', 'break'])
/** Sekunden: So lange gilt noch die alte graue Zeile, wenn eine andere ihren Platz bekam. Schneller liest niemand um. */ const NACHSICHT = .4
/** Anschläge je Minute: Darunter zählt im Break jede Zeile mit, die noch offen ist. Zwanzig Buchstaben sind dort eine halbe Minute ohne Bass. */ const LANGSAM = 110
/** Sekunden: So lange bleibt es für diese Hände höchstens ohne Bass, vom Break bis zum Drop. Der Aufbau wird schon beim Break gewählt und gekürzt, der Break bekommt, was übrig bleibt, und nie mehr als BREAK_BIS. */ const OHNE_BASS = 54, BREAK_BIS = 32
/** Sekunden: So lang ist der Aufbau für diese Hände höchstens und mindestens, im Gipfel darf er weiter ausholen. */ const AUFBAU = 25, AUFBAU_GROSS = 31, AUFBAU_KURZ = 15, LUFT = 10
/** Sekunden von einem Raum in den nächsten, vom Zufallen der Tür bis zum Öffnen, für jedes Tempo. Der Text an der Tür wird so bestellt, dass es dabei bleibt. */ const WEG = 42, TUER = 28
/** Sekunden: So viel darf an einer offenen Zeile noch fehlen, wenn der Bass geht. */ const OFFEN = 10, VORLAUF_TAKTE = 1.5
/** Sekunden: Länger schreibt niemand an einem Plattenwechsel. Und so lange dauert am Ende der Nacht der Ausklang. */ const WECHSELZEIT = 32, AUSKLANG = 75
/** Anschläge je Minute: Ab hier passt auf den Weg noch eine Zeile im Gang vor die an der Tür. */ const GANGZEILE = 116
// Eine Frage und die Antwort bilden zusammen den Schluss der Folge.
const fragt = z => z.fragt || z.text.endsWith('?'), schlussAb = l => l.findIndex(fragt)
const GEWINN = { taste: 0.006, wort: 0.012, sauber: 0.012, zeile: 0.03 }
const EINZELGRIFFE = new Set(['kick_weg', 'bass_weg', 'hoehen_weg'])
const KURSANKUNFT = new Set(['barn', 'elise-yard', 'elise-indoor'])

export class Regie {
  #gegriffen = new Set()
  /**
   * @param {{bus, uhr, schreiben, texte:{zeile:(o)=>object, folge:(o)=>object[]}, ablauf:{moment:string}[][], vorlauf?:number}} o
   * ablauf: Liste der Momente je Stück, z.B. ['ankommen','groove','break','aufbau','drop','rollen','uebergang']
   * boegen: wählt für jedes Stück einen Bogen (boegen.js). Ohne ihn läuft jedes Stück nach `ablauf`.
   */
  constructor({ bus, uhr, schreiben, texte, raum = 'kstreet', ablauf, eroeffnung = null, boegen = null, vorlauf = 0.06 }) {
    Object.assign(this, { bus, uhr, schreiben, texte, raum, boegen, vorlauf }); this.karte = null
    this.standard = ablauf ?? ['ankommen', 'groove', 'klein', 'groove', 'break', 'aufbau', 'drop', 'rollen', 'uebergang']
    this.ablauf = eroeffnung?.ablauf ?? this.standard; this.bogen = { ...BOGEN, ...(eroeffnung?.bogen ?? {}) }
    this.stelle = 0; this.stueckNr = 0; this.naechsterRaum = null; this.letzte = false; /** Zwei Platten zur Wahl, setzt sich selbst ein (plattenwahl.js) */ this.wahl = null; /** Hat einen eigenen Bogen, wenn die Hände lange genug getippt haben (handruhe.js) */ this.handruhe = null; /** Fragt einmal je Nacht nach einem Titel (vorhin.js) */ this.vorhin = null
    this.moment = null; this.seit = 0; this.zeilen = 0; /** Wie weit der Raum mit der Kombo ist, 1 bis 4 (komboraum.js) */ this.raumstufe = 1
    this.druck = 0; this.fortschritt = 0; this.anschlaege = 200
    this.schlange = []; this.textAb = 0; this.geplant = null; this.paarBis = -Infinity; this.letzteTaste = -1e9; this.ruht = false
    // Nur das Pult weiß, ob die Freigabe zur gerade gehaltenen Wirkung gehört.
    bus.hoere('griff', e => { if (e.paar === 'fest') this.paarBis = Infinity; else if (e.paar === 'los') this.paarBis = e.schlag })
    // Die Schlusszeile bestimmt den Zeitpunkt. Hier wird ausschließlich
    // das Stück NACH dem Aufbau verlängert. Keine Uhr treibt den Text.
    bus.hoere('dropstufe', e => { if (e.schlag != null) this.zug = e })
    bus.hoere('allein', e => {
      if (!Number.isFinite(e.rueckBis) || this.eigen || this.geplant ||
          (this.moment !== 'groove' && this.moment !== 'rollen')) return
      // Nur den laufenden, noch offenen Abschnitt verlängern.
      // Die nächste Zeile liegt wie immer sofort bereit.
      const takte = Math.ceil((e.rueckBis - this.seit) / 4)
      if (this.eintrag?.takte < takte)
        this.eintrag = { ...this.eintrag, takte }
    })
    bus.hoere('kombo-an', e => {
      if (e.an) return
      this.zug = this.nachlauf = null
      if (this.freieHand) { this.textAb = this.seit; this.freieHand = false }
    })
    bus.hoere('lernweg', () => { this.bereit = null }) // der vorbereitete Aufbau war für den anderen Weg verteilt
    bus.hoere('halt-fruehestens', sekunden => { if (this.moment === 'aufbau') this.haltAb = uhr.jetzt() + sekunden })
    bus.hoere('takt-taste', () => { if (this.ruht) { this.ruht = false; bus.sende('weiter', {}) } }) // wer mitklopft, ist wieder da
    // Vor der Regie eintragen. Im Tonpult und am Licht
    // liegt an diesem Bus dieselbe Hand.
    this.hand = handaufbau(bus, uhr)
    this.pult208 = pultsteuerung208(this)
    bus.hoere('taste', e => this.#taste(e)); bus.hoere('wort', e => this.#wort(e)); bus.hoere('zeile', e => this.#zeile(e)); bus.hoere('raumstufe', e => { this.raumstufe = e.stufe }); /** Die graue Zeile, die gerade auf der Tafel steht, siehe bild/tafel.js */ this.grau = null; /** und die, deren Platz eben eine andere bekam @type {{zeile:object, bis:number}|null} */ this.grauWar = null
    bus.hoere('zeile-neu', z => { this.#gegriffen.clear(); const g = this.grau; this.grauWar = g && g !== z && !g.wahl ? { zeile: g, bis: uhr.jetzt() + NACHSICHT } : null; this.grau = z.hinweis || z.klopfen || OHNE_VORSCHAU.has(this.moment) ? null : this.vorschau() })
    schreiben.nachlegen = z => { this.tick(); if (!schreiben.zeile) this.#nimmGraue(z) }; schreiben.doch = z => this.#dochGraue(z)
  }
  /** Nach diesem Stück geht es woanders hin. rast: {raum, sekunden} legt eine lange Pause auf den Weg. */
  wechsle(raum, rast = null) { this.naechsterRaum = raum; this.rast = rast }
  /** Eine Zeile, die warten kann, etwa das Klopfen für neue Ohrhörer. Sie kommt zwischen zwei Zeilen, sobald Kick und Bass laufen: Im Aufbau zerrisse sie den Satz, in Break, Stille und Rast gibt es nichts zu treffen. */
  schiebEin(zeile) { this.einschub = zeile }
  platzVorhin(frage, geduld) {
    const bis = this.seit + 4 * (this.eintrag.takte - VORLAUF_TAKTE), grau = this.schlange[0]
    return grau && !this.#gehtGleich && this.#sekunden([frage, grau]) + geduld <= this.uhr.zeitFuer(bis) - this.uhr.jetzt()
  }
  /** Genug ausgeruht. */
  brichAuf() {
    if (this.eintrag?.frei) {
      this.ablauf = this.ablauf.filter((m, i) => i <= this.stelle || !m.endsWith('.frei'))
      this.#weiter(this.seit + Math.max(0, Math.ceil(this.takte())) * 4); this.textAb = this.uhr.schlagAmOhr() // die Platte auf der nächsten Eins, die Hände sofort
    } else if (this.moment === 'rast') { this.geplant = null; this.#plane('aufbau', this.#phrase(1)) }
  }
  /** Nach diesem Stück ist die Nacht zu Ende. */
  schliesse() { this.letzte = true }
  /** Doch noch nicht heim: es geht im selben Raum weiter. */
  /** Auch der Weg zurück aus dem Takt-Modus: Dessen Momente gehen an der Regie vorbei, darum zählen Runde und Strecke von hier an neu. Die längste Strecke des Raums (laengste) bleibt, sie ist wirklich gelaufen. */
  bleibe(schlag) { this.karte = null; this.dropNr = 0; this.eigen = false; this.dropSeit = null; this.runde = 0; this.streckeSeit = null; this.letzte = false; this.schreiben.setze(null); this.ablauf = this.standard; this.bogen = BOGEN; this.starte(schlag) }
  starte(schlag) {
    // Nach Neuladen oder Takt trägt schon der erste gespielte Aufbau den offenen Gipfel.
    if (this.boegen?.gipfelOffen && this.boegen.raum === this.raum) this.karte = { name: 'gipfel', gipfel: true }
    this.stelle = 0; this.bereit = this.ohneSeit = null; this.#beginne(this.ablauf[0], schlag)
  }
  takte(schlag = this.uhr.schlagGeplant()) { return (schlag - this.seit) / 4 }

  #beginne(eintrag, schlag, mehr = {}) {
    const naht = zweiterweg(this, eintrag, schlag)
    if (naht?.eintrag) eintrag = naht.eintrag
    // Die erste lange Zeile kann vor der nächsten Eins beginnen. Ihre
    // Zuordnung bleibt auch beim Fortsetzen im gespeicherten Plan stehen.
    const kursImAnlauf = this.geplant?.kursAnlauf === true && this.geplant.nach === 'aufbau' &&
      KURSANKUNFT.has(this.raum) && this.moment === 'ankommen' && this.stueckNr === 0
    const von = this.moment, [moment, art] = eintrag.split('.'), masse = this.eintrag = this.bogen[eintrag] ?? this.bogen[moment]
    // Nach einer Pause kann der eigene Einsatz der Platte schon vorbei sein. Dann rollt sie einfach weiter.
    // Die Aufnahme läuft ab der Eins weiter. Genau vier Takte des
    // anschließenden Rollens übernehmen hier die Dauer der entfallenen Landung.
    const vorlauf3220 = moment === 'rollen' && !art && mehr.rollt2940 === true &&
      this.geplant?.vorlauf3220 === 4 && this.geplant.schlag === schlag &&
      this.bogen.drop?.takte === 4 && Number.isInteger(masse?.takte) && masse.takte > 0
    const Z = this.karte?.zweiter, spaet = Z && art === 'eigen' && moment === 'rollen' && this.uhr.schlagGeplant() > schlag + 2
    const eigen = this.eigen = !!Z && art === 'eigen' && !spaet
    if (art && !spaet) mehr = { ...mehr, art }
    if (this.karte) mehr = { ...mehr, bogen: this.karte.name, fliesst: !!this.karte.fliesst, gipfel: !!this.karte.gipfel }
    // Zwei Drops auf einer Platte: Wer reagiert, weiß, der wievielte es ist und auf welchem Takt der Platte er liegt
    if (Z && (moment === 'drop' || (eigen && moment === 'rollen'))) { const nummer = ++this.dropNr + (Z.ohneErste3032 ? 1 : 0); mehr = { ...mehr, nummer, drops: 2, platte: Z.platte, stelle: Z.stellen[nummer - 1], ...(nummer === 1 ? { danach: Z.stellen[1] - (Z.vor ?? 0) } : {}) } }
    if (eigen && moment === 'groove') mehr = { ...mehr, platte: Z.platte, stelle: Z.stellen[1] - Z.vor, bis: Z.vor }
    if (moment === 'drop' || (eigen && moment === 'rollen')) { this.runde = this.dropSeit == null ? 0 : (schlag - this.dropSeit) / 4; this.dropSeit = schlag }
    if (moment === 'drop' && this.karte?.gipfel && this.boegen?.gipfelOffen) this.gipfelBei = schlag
    if (moment === 'drop' && this.raum === 'weg') { this.raum = this.ziel; mehr = { ...mehr, neuerRaum: true } }
    this.#strecke(moment, schlag); if (eigen && moment === 'rollen') this.streckeSeit = schlag
    if (moment === 'gehen') mehr = { ...mehr, ziel: this.rast?.raum ?? this.ziel } // hinter der nächsten Tür liegt vielleicht erst der Hof
    if (moment === 'aufbau' && this.raum === 'weg') { this.wahl?.anDerTuer?.(this.von, this.ziel); mehr = { ...mehr, ziel: this.ziel } }
    if (moment === 'rast') mehr = { ...mehr, sekunden: this.rast.sekunden }
    const p = this.karte?.plan, auslauf = !!p && this.karte.name === 'plattenende' && moment === 'groove'
    if (auslauf && art) mehr = { ...mehr, ende: p.ende, eins: p.eins, haende: p.haende, platte: p.alt, freiBis: p.text }
    if (art === 'frei') {
      this.grau = null; const danach = moment === 'groove' ? this.bogen['break.frei']?.takte ?? 0 : 0, t = freieTakte(this.uhr, schlag, masse.takte + danach)
      this.eintrag = { ...masse, takte: t - danach, frei: true }; mehr = { ...mehr, sekunden: this.uhr.zeitFuer(schlag + 4 * t) - this.uhr.zeitFuer(schlag) }
    }
    // Eine Karte darf den Abschnitt selbst spielen. Seine Länge und die
    // Angaben an Ton und Bild kommen ausschließlich aus der Karte.
    const freispiel = masse?.freispiel
    if (freispiel) {
      this.grau = this.grauWar = null
      mehr = { ...mehr, ...freispiel(schlag, this.uhr), freiBis: schlag + masse.takte * 4 }
    }
    // Was die Vorschau grau angekündigt hat, kommt auch. Nur vor einer Tür, einem Aufbau oder einem Drop endet der Satz.
    const knapp = art !== 'frei' && this.anschlaege < LANGSAM, offen = knapp ? fehlt(this.schreiben.zeile, this.schreiben.pos ?? 0) : 0 // so viel fehlt noch an der laufenden Zeile
    const wechselVoll = knapp && moment === 'uebergang' && offen * 60 / this.anschlaege + this.#sekunden(this.schlange.slice(0, 1)) > WECHSELZEIT / 2 // auch am Plattenwechsel: Was noch offen ist, hat die halbe Zeit schon verbraucht
    const zuViel = (moment === 'break' && offen > 2) || wechselVoll; if (zuViel) this.#grauWeg() // langsame Hände: Die laufende Zeile füllt den Break schon, die graue darunter käme erst nach einer halben Minute
    const zuLang = knapp && moment === 'break' && this.#sekunden(this.schlange.slice(0, 1)) > 28 // auch eine lange graue Zeile hält den Drop nicht auf. Wer sie schon anfängt, bekommt sie (#nimmGraue)
    const behalten = art !== 'frei' && !freispiel && !zuViel && !zuLang && FLUSS.includes(von) && (FLUSS.includes(moment) || moment === 'break') && !this.schlange[0]?.wahl ? this.schlange[0] : undefined
    if (moment === 'break' || moment === 'aufbau') this.ohneSeit ??= schlag; else this.ohneSeit = null
    if (!['ankommen', 'groove', 'rollen'].includes(moment)) this.paarBis = -Infinity
    this.moment = moment; this.seit = schlag; this.zeilen = 0; this.geplant = null; this.fortschritt = 0
    if (freispiel) this.#plane(this.#danach(), mehr.freiBis)
    if (naht?.weiter != null) this.#plane(this.#danach(), naht.weiter)
    if (art === 'frei') this.#plane(this.#danach(), schlag + 4 * this.eintrag.takte) // auch nach einem Hänger bleibt die Eins dieselbe
    this.schlange = behalten ? [behalten] : []; this.behalten = behalten
    if (['einlass', 'drop', 'rast', 'ende'].includes(moment)) this.grau = null // hier räumt die Tafel auf
    if (auslauf) {
      this.grau = this.grauWar = null
      this.schlange = []
      if (art) {
        this.textAb = Infinity
        this.#plane(this.#danach(), art === 'auslauf' ? p.ende : art === 'raumton' ? p.eins : p.text)
        if (art === 'nadel') { this.stueckNr++; this.dropNr = 0; this.bus.sende('stueck', { nr: this.stueckNr, schlag, bogen: this.karte.name }) }
      } else {
        this.textAb = p.text
        this.schlange.push(this.auslauf.zeile())
      }
    } else if (moment === 'einlass') { // Hinter dem Tor. Es wartet, bis man es aufschreibt.
      this.schlange = this.texte.einlass?.() ?? [{ text: 'mach das tor auf', wirkungen: [{ name: 'tor', von: 9, bis: 12 }] }]
      this.gesamt = this.schlange.reduce((a, z) => a + z.text.length, 0); this.getippt = 0; this.textAb = schlag
    } else if (moment === 'aufbau' && this.karte?.aufbauzeile) {
      this.haltAb = this.getippt = 0
      this.schlange = [this.karte.aufbauzeile(this.anschlaege, this.texte.kern)]
      this.gesamt = eigene(this.schlange[0])
      mehr = { ...mehr, handplan: handplan(null, 0, this.schlange) }
      this.bereit = null
      this.textAb = schlag
    } else if (moment === 'aufbau') {
      this.haltAb = 0
      // Rund 22 Sekunden für jeden, nur der Gipfel darf doppelt so lang atmen. Blind gehört: Eine Minute ohne Bass ist zu viel.
      const gross = !!this.karte?.gipfel, soll = Math.min(masse?.zeichen ?? (gross ? 190 : 100), Math.max(art === 'kurz' ? 34 : 45, this.anschlaege * (art === 'kurz' ? .28 : gross ? .55 : .38))) * (gross ? 1 : [1, 1, 1.15, 1.3][this.raumstufe - 1]) // Mit hoher Kombo holt der Aufbau weiter aus, der Gipfel ist schon lang
      const z = this.schreiben.zeile, platz = knapp ? this.#platz(this.stelle, (schlag - this.ohneSeit) * 60 / this.uhr.bpmBei(schlag)) - offen * 60 / this.anschlaege : 0 // die Zeile aus dem Break zählt mit
      const vorschlag = knapp && this.raum !== 'weg' ? this.bereit ?? this.#hinauf(platz) : null
      this.schlange = this.raum === 'weg' ? this.#tuerText(schlag, fehlt(z, this.schreiben.pos ?? 0)) : vorschlag ? this.#kuerze(vorschlag, platz) : this.texte.folge({ raum: this.raum, art: 'aufbau', zeichen: soll, gipfel: gross }).slice()
      // Die erste der beiden Übungen hat bereits begonnen. Auch wenn sie
      // inzwischen fertig ist, zählt sie weiter als Teil dieses Aufbaus.
      if (kursImAnlauf && this.texte?.kurs?.an && this.schlange.length === 2 &&
          this.schlange.every(z => z.grundkurs)) this.schlange.shift()
      vorschlag?.merke?.(this.schlange); this.bereit = null; this.gesamt = this.schlange.reduce((a, x) => a + x.text.length, 0) + (z ? Math.max(0, z.text.length - this.schreiben.pos) : 0); this.getippt = 0; this.textAb = schlag
      mehr = { ...mehr, handplan: handplan(z, this.schreiben.pos, this.schlange) }
    } else if (art === 'luft' || art === 'frei' || freispiel) this.textAb = Infinity, this.breakLangsam = false // nichts zu tippen, nur staunen
    else if (moment === 'break') {
      // Rund 16 Sekunden Text, die mitgenommene Zeile zählt mit
      const g = !!this.karte?.gipfel, rest = Math.min(masse?.zeichen ?? (g ? 90 : 60), Math.max(34, this.anschlaege * (g ? .4 : .26))) - (behalten?.text.length ?? 0) * (g ? 0 : 1)
      this.breakLangsam = knapp; if (knapp) this.#knapperBreak(offen + (behalten ? eigene(behalten) : 0))
      else if (rest > 8) for (let n = masse?.folgen ?? 1; n > 0; n--) this.schlange.push(...this.texte.folge({ raum: this.raum, art: 'break', zeichen: Math.max(26, rest) }).slice(0, 3)); this.textAb = schlag + 4 // folgen: Vor dem großen Drop hat auch der Lernweg im langen Break genug zu tippen
    } else if (moment === 'uebergang') { // Die nächste Platte legt der Spieler auf: mit dem letzten Buchstaben fliegt der alte Bass, kurz darauf kommt der neue
      let f = this.#kuerze(this.texte.folge({ raum: this.raum, art: 'uebergang', zeichen: Math.min(110, Math.max(14, this.anschlaege * .42)) }) ?? [], WECHSELZEIT - (offen + (behalten && knapp ? eigene(behalten) : 0)) * 60 / this.anschlaege) // Offenes und Graues zählen mit, der letzte Satz bleibt immer
      const alt799=this.schreiben.zeile
      if(alt799&&!this.schreiben.fertig&&(alt799.pult208==='echo'||alt799.pult208==='hoehen')){
        if(Object.getOwnPropertyDescriptor(alt799,'pult208')?.configurable)delete alt799.pult208
        if(!f.length&&!this.schlange.length&&!behalten)
          f=[{text:'f',raum:this.raum,moment,art:'zeile',wirkungen:[],geschenkt:[]}]
      }
      this.schlange.push(...f); this.vonHand = f.length > 0 || !!(behalten || offen || (!this.schreiben.fertig && this.schreiben.zeile?.pult208)); const z = this.schreiben.zeile // was von der laufenden Zeile noch fehlt, zählt mit, sonst käme die Spannung zu früh
      this.gesamt = this.schlange.reduce((a, x) => a + x.text.length, 0) + (z ? Math.max(0, z.text.length - (this.schreiben.pos ?? 0)) : 0); this.getippt = 0; this.textAb = Math.max(this.textAb === Infinity ? 0 : this.textAb, schlag - 8)
    } else if (moment === 'gehen') { this.wegSeit = schlag; this.textAb = masse?.zeilen ? schlag + 16 : Infinity } // erst einmal nur gehen, die Hände hängen
    else if (moment === 'rast') { this.wegSeit = null; this.textAb = Infinity; this.schreiben.setze(null) }
    else if (moment === 'drop') this.textAb = schlag + masse.takte * 4 - 2 // Hände frei, Kopf hoch
    else this.textAb = Math.max(this.textAb === Infinity ? 0 : this.textAb, schlag - 8)
    if (vorlauf3220) {
      this.eintrag = { ...masse, takte: masse.takte + 4, vorlauf3220: 4 }
      this.textAb = schlag + 14
    }
    if (moment === 'drop') {
      this.nachlauf = this.zug; this.zug = null
      if (this.nachlauf) {
        const { lampen, frei, groesse } = this.nachlauf
        mehr = { ...mehr, lampen, groesse }
        if (frei) this.textAb = Infinity
      }
    }
    this.freieHand = false
    if (moment === 'rollen' && von === 'drop' && this.nachlauf) {
      // Die Platte rollt vier weitere Takte pro Licht. Sonst bleibt der
      // Einsatz der Hände genau da, wo er war. Nur einmal spielen sie nicht.
      const { lampen, frei } = this.nachlauf
      const bonus = 4 * (lampen ?? 0), freiBis = frei ? schlag + 64 : 0
      this.nachlauf = null
      if (bonus || frei) {
        this.eintrag = { ...masse, takte: masse.takte + bonus + (frei ? 16 : 0), bonus }
        mehr = { ...mehr, bonus }
        if (frei) {
          this.freieHand = true; this.textAb = freiBis
          this.grau = null; this.bus.sende('fluss-frei', { schlag, bis: freiBis })
        }
      }
    }
    if (moment === 'ausklang' && this.vorSetende) mehr = { ...mehr, schlussSet: true }
    if(this.schreiben.zeile && !this.schreiben.fertig && !this.schlange.length &&
       (moment==='aufbau'||moment==='uebergang'&&this.vonHand))this.pult208.neu(this.schreiben.zeile)
    this.bus.sende('moment', { von, nach: moment, schlag, druck: this.druck, raum: moment === 'rast' ? this.rast.raum : this.raum, ...(behalten ? { behalten } : {}), ...(moment === 'uebergang' ? { vonHand: this.vonHand } : {}), ...mehr })
    if (eigen && moment === 'rollen') this.bus.sende('einsatz', { schlag, staerke: Z.staerke, eigen: true, nummer: 2, drops: 2 })
    if (moment === 'rast') this.eintrag = { takte: Math.max(8, Math.round(this.rast.sekunden * this.uhr.bpmBei(schlag) / 240 / 4) * 4) } // erst jetzt: Am Feuer läuft eine langsame Platte (75 statt 140), mit dem alten Tempo gezählt dauerte die Rast doppelt so lang
  }
  /** Misst, wie lange der Groove schon ohne Pause läuft, und merkt sich je Raum die längste Strecke vor einem gewöhnlichen Drop. Der Gipfel richtet sich danach. */
  #strecke(moment, schlag) {
    if (this.streckeRaum !== this.raum) { this.streckeRaum = this.raum; this.laengste = 0; this.streckeSeit = null }
    if (STRECKE.has(moment)) { this.streckeSeit ??= schlag; return }
    if (this.streckeSeit != null && (moment === 'break' || moment === 'aufbau') && !this.karte?.gipfel) this.laengste = Math.max(this.laengste, (schlag - this.streckeSeit) / 4)
    this.streckeSeit = null
  }
  /** Auf dem Weg zur nächsten Tür: Die letzte verlangte Zeile ist gleich zu Ende. Sonst entschiede eine halbe Sekunde über acht Takte mehr. */
  #fastFertig(b) { const z = this.schreiben.zeile; return this.moment === 'gehen' && this.#danach() !== 'rast' && !!z && this.zeilen === (b.zeilen ?? 0) - 1 && (z.text.length - (this.schreiben.pos ?? 0)) * 60 / this.anschlaege < 3.5 }
  #zuLang(schlag) { return this.moment === 'groove' && !!this.karte && !this.karte.gipfel && !this.karte.fliesst && this.streckeSeit != null && (schlag - this.streckeSeit) * 60 / this.uhr.bpmBei(schlag) >= DECKEL }
  /** Sekunden, die der Aufbau an dieser Stelle des Ablaufs dauern darf, wenn davor schon so viele ohne Bass vergangen sind. Kommen bis zum Drop zwei Anläufe, teilen sie sich den Rest. */
  #platz(stelle, vorbei) {
    const l = this.ablauf.slice(stelle), bis = l.slice(0, Math.max(1, l.indexOf('drop'))), n = Math.max(1, bis.filter(x => x.startsWith('aufbau')).length), luft = bis.filter(x => x === 'break.luft').length * LUFT
    return Math.max(AUFBAU_KURZ, Math.min(this.karte?.gipfel ? AUFBAU_GROSS : AUFBAU, (OHNE_BASS - vorbei - luft) / n))
  }
  /** Eine Folge für den Aufbau, bestellt in Sekunden. */
  #hinauf(sekunden) {
    const vorschlaege = new Set()
    let best = null // der letzte Satz bleibt immer, darum darf er nicht allein schon zu lang sein: bis zu drei Vorschläge
    for (let i = 0; i < 3; i++) {
      const l = this.texte.folge({ raum: this.raum, art: 'aufbau', zeichen: Math.max(14, sekunden * this.anschlaege / 60), gipfel: !!this.karte?.gipfel, kurz: true, vorschlaege })
      if (!l.length && best) break
      if (l.kurz?.length || l.ersatzFuer) return l
      const ende = this.#sekunden(l.slice(schlussAb(l))); if (!best || ende < best.ende) best = { l, ende }; if (ende <= sekunden * 1.2) break
    }
    return best.l
  }
  #sekunden(l) { return l.reduce((a, z) => a + eigene(z), 0) * 60 / this.anschlaege }
  /** Die Kurzfassung bleibt zusammen. Sonst verliert die Folge ihre Mitte, der letzte Satz trägt den Einsatz. */
  #kuerze(l, sekunden) {
    // Nach dem Break und nach einer geliehenen grauen Zeile wird noch einmal gemessen.
    if (l.kurz?.length) return Object.assign((this.#sekunden(l) > sekunden ? l.kurz : l).slice(), { kurz: l.kurz })
    const ab = schlussAb(l)
    if (ab >= 0 && this.#sekunden(l) > sekunden) return l.slice(ab)
    l = l.slice(); while (l.length > 1 && this.#sekunden(l) > sekunden) l.splice(l.length > 2 ? 1 : 0, 1); return l
  }
  /** Der Break für langsame Hände: erst der Aufbau, dann bleibt für den Break der Rest, und nur so viel Text, wie darin Platz hat. Passt keine Zeile, haben die Hände acht Takte frei. */
  #knapperBreak(schonDa) {
    const ab = this.ablauf.indexOf('aufbau', this.stelle), n = this.ablauf.slice(this.stelle + 1, this.ablauf.indexOf('drop', this.stelle)), spaeter = n.includes('break.luft') ? LUFT + AUFBAU_KURZ : 0; let auf = AUFBAU_KURZ
    if (ab === this.stelle + 1) { const p = this.#platz(ab, 15), l = this.#hinauf(p); this.bereit = this.#kuerze(l, p); this.bereit.merke = l.merke; auf = this.#sekunden(this.bereit) }
    this.breakBis = Math.min(BREAK_BIS, Math.max(13, OHNE_BASS - spaeter - auf)); let frei = (this.breakBis - 2) * this.anschlaege / 60 - schonDa
    if (frei > 8) {
      const l = this.texte.folge({ raum: this.raum, art: 'break', zeichen: Math.max(9, frei), kurz: true })
      if (l.kurz?.length) {
        const zeit = frei * 60 / this.anschlaege, f = this.#kuerze(l, zeit)
        if (this.#sekunden(f) <= zeit) this.schlange.push(...f)
      } else for (const z of l) { if (eigene(z) > frei * 1.15) break; this.schlange.push(z); frei -= eigene(z) }
    }
  }
  /** Was an der Tür steht, nach der Zeit, die vom Weg noch bleibt. Vorn wird gekürzt: Die letzten Sätze gehören zusammen, und der letzte Buchstabe öffnet. */
  #tuerText(schlag, offen) {
    const vorbei = this.wegSeit == null ? WEG - TUER : (schlag - this.wegSeit) * 60 / this.uhr.bpmBei(schlag), platz = Math.min(110, Math.max(AUFBAU_KURZ, WEG - 2 - vorbei - offen * 60 / this.anschlaege) * this.anschlaege / 60)
    const l = this.texte.folge({ raum: this.raum, art: 'aufbau', zeichen: Math.max(60, platz) }), n = l.length; let von = n - 1, summe = n ? eigene(l[n - 1]) : 0
    while (von > 0 && (summe + eigene(l[von - 1]) <= platz * 1.1 || (summe < platz * .5 && summe + eigene(l[von - 1]) <= platz * 1.4))) summe += eigene(l[--von])
    if (von > 0 && l.kurz?.length) return l.kurz.slice()
    const frage = schlussAb(l)
    return l.slice(Math.max(0, frage < 0 ? von : Math.min(von, frage)))
  }
  /** Langsame Hände schreiben an einer offenen Zeile bis zu einer Minute. Break und Weg beginnen erst, wenn höchstens OFFEN Sekunden davon übrig sind, bis dahin läuft der Boden vier Takte weiter. Wer aufhört zu schreiben, hält nichts auf. */
  #wartetNoch(g) {
    const weg = g.nach === 'gehen' || (g.nach === 'uebergang' && !!this.naechsterRaum); if (!weg && g.nach !== 'break') { this.gewartet = 0; return false }
    if (fehlt(this.schreiben.zeile, this.schreiben.pos ?? 0) * 60 / this.anschlaege <= OFFEN || this.ruht || (this.gewartet ?? 0) >= 8) { this.gewartet = 0; return false }
    this.gewartet = (this.gewartet ?? 0) + 1; return true
  }
  get #langsamerBreak() { return this.moment === 'break' && this.breakLangsam } // beim Beginn entschieden: Springt die Schätzung mittendrin nach oben, hinge ein Break ohne Text sonst für immer
  /** Passt die nächste Zeile noch in den Break? Was schon grau dastand, kommt immer. */
  #nochEine(schlag) { const z = this.schlange[0]; return !this.#langsamerBreak || !z || z === this.behalten || this.takte(schlag) * 240 / this.uhr.bpmBei(schlag) + eigene(z) * 60 / this.anschlaege <= this.breakBis + 4 }
  #plane(nach, schlag, mehr) { if (this.geplant) return; this.geplant = { nach, schlag, mehr }; const z = this.schreiben.zeile; if ((nach === 'break' || nach === 'gehen') && this.anschlaege < LANGSAM && (z ? fehlt(z, this.schreiben.pos ?? 0) > 2 : this.#sekunden(this.schlange.slice(0, 1)) > 28)) this.#grauWeg() }
  /** Die graue Zeile verschwindet von der Tafel, solange noch an der laufenden geschrieben wird. Sonst schriebe man sie mit, und der Break dauerte eine halbe Minute länger. */
  #grauWeg() { const z = this.schlange[0]; if (!z || z.wahl) return; if (z.danach && this.moment === 'ausklang') this.texte.streicheAntwort?.(z); this.schlange = []; this.grau = this.grauWar = null; this.bus.sende('grau-weg', {}) }
  #weiter(schlag, mehr) {
    if (this.geplant?.auslauf && !this.naechsterRaum && !this.letzte) {
      const k = this.momentwahl.ende(schlag)
      if (k) {
        this.karte = k; this.ablauf = k.ablauf; this.bogen = { ...BOGEN, ...k.bogen }; this.stelle = 0
        this.#beginne(k.ablauf[0], schlag); return
      }
    }
    if(this.geplant?.hand2940&&!this.bus.weiter2940?.(this.geplant.hand2940,schlag)){
      this.bus.aus2940?.()
      this.bus.sende('aufbau2940',{schlag,raum:this.raum,grund:'Eins verloren'})
      mehr={rollt2940:true}
    }
    if(mehr?.rollt2940&&this.ablauf[this.stelle+1]==='drop'&&rollt3032(this)){
      // Der zweite Platz der Karte bleibt der zweite. Ein bloßer Aufbau
      // zählt nicht als gespielter Drop und verbraucht keinen Musiktakt.
      const z=this.karte?.zweiter
      if(z&&!this.dropNr&&this.ablauf.indexOf('drop')===this.stelle+1)
        this.karte={...this.karte,zweiter:{...z,ohneErste3032:true}}
      this.zug=null
      this.stelle++
    }
    this.stelle++
    // Ein angenommener Titel gehört vor den Abschied, bis sein Bass am Ohr ist.
    if (this.ablauf[this.stelle] === 'uebergang' && (this.naechsterRaum || this.letzte && !this.wahl?.wunsch)) {
      const w = this.naechsterRaum ? this.rast ? RAST : WECHSEL : SCHLUSS; this.ablauf = w.ablauf; this.bogen = { ...BOGEN, ...w.bogen, ...this.boegen?.tuer?.() }; this.stelle = 0; this.stueckNr++; this.karte = null; if (w === SCHLUSS) this.bogen.ausklang = { takte: 24, zeilen: Math.round(Math.min(6, Math.max(2, AUSKLANG / (Math.min(46, Math.max(13, this.anschlaege / 8)) * 60 / this.anschlaege)))) }; if (w === WECHSEL && this.anschlaege >= 240) this.bogen.gehen = { takte: 8, zeilen: 2 } // sehr schnelle Hände wären sonst in zwanzig Sekunden da
      if (w === WECHSEL && this.anschlaege < GANGZEILE) this.bogen.gehen = { takte: 4, zeilen: 0 } // die Zeile an der Tür ist dann schon der ganze Weg
      if (this.naechsterRaum) { this.von = this.raum; this.ziel = this.naechsterRaum; this.naechsterRaum = null; this.raum = 'weg' }
    } else if (this.stelle >= this.ablauf.length) {
      const k = this.karte = (this.momentwahl ? this.momentwahl.karte(schlag) : this.handruhe?.karte()) ?? this.boegen?.naechster(this.raum, { offen: this.dropSeit == null ? undefined : (schlag - this.dropSeit) / 4, runde: this.runde, laengste: this.laengste ?? 0 }) ?? null; this.ablauf = k?.ablauf ?? this.standard; this.bogen = k ? { ...BOGEN, ...k.bogen } : BOGEN; this.stelle = 1; this.stueckNr++; this.dropNr = 0; this.bus.sende('stueck', { nr: this.stueckNr, schlag, bogen: k?.name })
    }
    this.#beginne(this.ablauf[this.stelle], schlag, mehr)
  }
  /** Nächste Phrasengrenze, von diesem Moment aus gezählt. */
  kurz296(s) {
    const b=this.eintrag
    if(!b||this.geplant||this.moment!=='rollen'||this.naechsterRaum||
       this.#danach()!=='uebergang'||b.bonus||this.zeilen+1<(b.zeilen??0)||
       this.takte(s)<b.takte-VORLAUF_TAKTE)return false
    const rest=this.#phrase(8)-s
    return rest>=.62&&rest<1.06
  }
  #phrase(takte) {
    const frueh = this.uhr.naechster(1, this.vorlauf + 0.1), n = takte * 4
    // Das Raster beginnt dort, wo vorher der Drop endete. 40 + 4
    // Takte enden dadurch nach 44, auch auf einer Achterphrase.
    const ab = this.moment === 'rollen' && this.eintrag?.vorlauf3220 === 4 ? this.seit + 16 : this.seit
    return ab + Math.max(1, Math.ceil((frueh - ab) / n - 1e-6)) * n
  }

  #taste(e) {
    this.letzteTaste = this.uhr.jetzt()
    if (!e.geschenkt && this.geplant?.nach === 'ende') {
      if (this.geplant.verlassen) this.geplant = null
      else this.geplant.geduld = 0
    }
    if (this.ruht) { this.ruht = false; this.bus.sende('weiter', {}) }
    if (!e.richtig) return // Danebengreifen kostet nichts, weder Druck noch Stimmung
    // „Loslassen.“ gehört dem n. Das Wort selbst zählt wie bisher erst mit dem Punkt.
    const z = this.schreiben.zeile
    for (const w of z?.wirkungen ?? []) {
      if (w.bis !== e.neu) continue
      if (w.paar) this.bus.sende('wirkung', { name: w.name, paar: w.paar, ...(w.einzeilig ? { einzeilig: true } : {}), ...(w.begrenzt ? { begrenzt: true } : {}), staerke: e.erster ? 1 : .75, schlag: this.uhr.naechster(1, this.vorlauf), wort: z.text.slice(w.von, w.bis) })
      else if (this.moment === 'groove' && this.raum !== 'kstreet' && !UNVERAENDERT.has(this.raum) && EINZELGRIFFE.has(w.name) && !e.still && !e.geschenkt && !this.#gegriffen.has(w)) {
        const wort = this.schreiben.woerter[this.schreiben.wort]
        if (!wort || !/^\p{P}+$/u.test(z.text.slice(w.bis, wort.bis))) continue
        this.#gegriffen.add(w)
        this.bus.sende('wirkung', { name: w.name, staerke: wort.sauber ? 1 : .75, schlag: this.uhr.naechster(1, this.vorlauf), wort: z.text.slice(w.von, w.bis), ...(z.wer ? { wer: z.wer } : {}) })
      }
    }
    if (!(lebt(this.raum) && z?.platte && z.marke != null && e.geschenkt)) this.druck = Math.min(1, this.druck + GEWINN.taste * (e.erster ? 1 : 0.3))
    if (this.moment === 'aufbau' && this.karte?.aufbauzeile) {
      if (e.geschenkt) return
      this.gesamt = this.getippt + 1 + fehlt(z, e.neu)
    }
    if (this.moment === 'aufbau' || this.moment === 'einlass' || (this.moment === 'uebergang' && this.vonHand)) {
      this.getippt++
      this.fortschritt = this.moment === 'aufbau' && this.hand.plan
        ? this.hand.f : Math.min(1, this.getippt / this.gesamt)
      this.bus.sende('fortschritt', this.fortschritt)
    }
  }
  #wort(e) {
    this.druck = Math.min(1, this.druck + GEWINN.wort + (e.sauber ? GEWINN.sauber : 0))
    const schlag = this.uhr.naechster(1, this.vorlauf), wer = this.schreiben.zeile?.wer // wen ein Kompliment meint, damit genau diese Person antwortet
    // Schreiben liefert die Namen in Markenreihenfolge, auch zweimal denselben.
    const marken = e.wirkung.length && this.schreiben.zeile?.wirkungen?.filter(w => w.bis > e.von && w.bis <= e.bis)
    for (const [i, name] of e.wirkung.entries()) if (name !== 'jetzt' && !marken?.[i]?.paar && !this.#gegriffen.has(marken?.[i])) this.bus.sende('wirkung', { name, staerke: e.sauber ? 1 : 0.75, schlag, wort: e.text, ...(wer ? { wer } : {}) })
    this.bus.sende('schild', { text: e.text, sauber: e.sauber, schlag, griff: this.uhr.schlagAmOhr() })
  }
  #zeile(e) {
    if(!e.zeile || e.zeile!==this.schreiben.zeile || !this.schreiben.fertig)return
    if(this.pult208.fehlt213(e.zeile)){
      this.schlange.push({text:'f',raum:this.raum,moment:this.moment,art:'zeile',wirkungen:[],geschenkt:[]})
      this.gesamt=this.getippt+1
      if(this.moment==='aufbau')this.bus.sende('handplan','2')
    }
    const hand208 = this.pult208.fertig(e)
    this.zeilen++; this.druck = Math.min(1, this.druck + (e.sauber ? GEWINN.zeile : GEWINN.zeile * 0.4))
    this.schreiben.setze(null)
    if (this.moment === 'einlass' && !this.schlange.length) { this.#plane('ankommen', this.uhr.naechster(4, this.vorlauf + .02)); return }
    if (this.moment === 'uebergang' && this.vonHand && !this.schlange.length && !this.geplant) { // Der Bass fällt sofort, auf der übernächsten Eins kommt der neue: ein kleiner Drop
      const ab = this.uhr.naechster(1, this.vorlauf); let eins = this.seit + Math.ceil((ab + (hand208?4:3) - this.seit) / 4 - 1e-6) * 4; if(!hand208)eins = Math.max(eins, this.seit + 16)
      if (this.#danach() !== 'ankommen') {
        const w={ab,schlag:eins,raum259:this.raum}
        if(this.bus.musikfluss)this.bus.sende('deckfrage248',w)
        if(!w.wartet248){
          const wechsel1301={ab,schlag:eins}
          if(auftrag1301(this,e.zeile,hand208))wechsel1301.taste1301=true
          const raum1332=auftrag1332(this,e.zeile,hand208)
if(raum1332)wechsel1301.taste1332=raum1332
const raum1734=auftrag1734(this,e.zeile,hand208)
if(raum1734)wechsel1301.raum1734=raum1734
this.bus.sende('tausch',wechsel1301)
        }
      }
      this.#plane(this.#danach(), eins)
      return
    }
    if (this.moment === 'aufbau' && !this.schlange.length) { // Der letzte Buchstabe
      const {halt,eins}=zeit2940.call(this,hand208)
      let hand2940
      // Die erste Lernzeile kann ohne Pultmarke enden. Eine Landung
      // setzt dann die sichere Eins der laufenden Aufnahme voraus.
      // Bei einer schwachen Stelle löst sich der Aufbau ins Rollen.
      let frei3043=true
      if(!hand208&&gilt2940(this)&&this.stueckNr===0&&this.karte==null&&
         this.stelle===2&&this.ablauf.join(',')==='einlass,ankommen,aufbau,drop,rollen,uebergang'){
        const d=this.bus.zweitesDeck?.(null,this.raum)
        frei3043=!!d&&this.bus.eigen3032?.(this,d,Math.round(d.taktBei(eins)),eins)===true
      }
      // Der erste Anlauf vor break.luft bleibt unangetastet.
      const einzel3220=!hand208&&!this.karte?.zweiter&&this.karte?.name==='taeuschung'&&
        this.ablauf[this.stelle-1]==='break.luft'&&this.ablauf[this.stelle]==='aufbau.kurz'&&
        this.ablauf[this.stelle+1]==='drop'&&this.ablauf[this.stelle+2]==='rollen'&&
        this.ablauf[this.stelle+3]==='uebergang'&&gilt2940(this,true)
      if(einzel3220){
        const d=this.bus.zweitesDeck?.(null,this.raum)
        frei3043=!!d&&this.bus.eigen3032?.(this,d,Math.round(d.taktBei(eins)),eins)===true
      }
      if(!hand208&&this.karte?.zweiter&&gilt2940(this,true)){
        const d=this.bus.zweitesDeck?.(null,this.raum)
        frei3043=!!d&&d.stueck?.id===this.karte.zweiter.platte&&
          this.bus.eigen3032?.(this,d,Math.round(d.taktBei(eins)),eins)===true
      }
      if(!frei3043||hand208&&e.zeile.pult208==='drop'&&gilt2940(this)){
        if(frei3043)hand2940=this.bus.nadel2940?.(this,e.zeile,halt,eins,true)
        if(!hand2940){
          this.bus.aus2940?.()
          this.bus.sende('aufbau2940',{schlag:halt,raum:this.raum,grund:'Ohne sichere Eins'})
          this.textAb=Infinity
          this.#plane('rollen',eins,{rollt2940:true})
          if(!hand208&&!frei3043&&this.geplant?.mehr?.rollt2940&&
             this.karte?.name==='doppelt'&&this.karte.zweiter?.art==='text'&&
             !this.dropNr&&this.ablauf.indexOf('drop')===this.stelle+1&&
             this.ablauf.slice(this.stelle+1,this.stelle+6).join(',')==='drop,rollen,klein,aufbau.kurz,drop')
            this.geplant.vorlauf3220=4
          if(einzel3220&&this.geplant?.mehr?.rollt2940)this.geplant.vorlauf3220=4
          return
        }
      }
      this.moment = 'halt'; this.bus.sende('moment', { von: 'aufbau', nach: 'halt', schlag: halt, drop: eins, griff230:hand208?e.zeile:null, ...(this.raum === 'weg' && lebt(this.ziel) ? { raum: 'weg' } : {}) })
      this.#plane('drop', eins)
      if(hand2940){this.geplant.hand2940=hand2940;this.bus.sende('pult2940',{...hand2940,halt})}
    }
  }

  /** Etwa 40 mal je Sekunde rufen. */
  tick() {
    const { uhr } = this, jetzt = uhr.schlagGeplant(), zeit = uhr.jetzt()
    this.auslauf?.tick()
    if (this.gipfelBei != null && uhr.schlagAmOhr() >= this.gipfelBei) {
      this.boegen.oben = true; this.boegen.gipfelOffen = false; this.gipfelBei = null
      this.bus.sende('gipfel-am-ohr', { raum: this.raum })
    }
    const stille = zeit - this.letzteTaste
    if (!this.ruht && stille > 5 && this.schreiben.zeile && this.moment !== 'einlass') { this.ruht = true; this.bus.sende('pause', {}) }
    if (stille > 2.5 && this.schreiben.zeile && this.moment !== 'aufbau') this.druck = Math.max(0, this.druck - (zeit - (this.tickZeit ?? zeit)) * 0.03)
    this.tickZeit = zeit
    if (this.wartet) this.wahl?.imTakt?.(); if (!this.moment || this.wartet) return // wartet: der Soundcheck für die Ohren hat gerade die Tafel, oder der Takt-Modus lenkt
    this.wahl?.tick()
    if (this.plattenzeit?.an && this.plattenzeit.tick()) return
    // Moment beenden?
    const b = this.moment === 'halt' ? null : this.eintrag, t = this.takte(jetzt)
    if (b && !this.geplant) {
      const folge = this.moment === 'break' || (this.moment === 'uebergang' && this.vonHand) // eine Folge wird ausgeredet, sonst fehlt die Pointe
      const langsam = this.#langsamerBreak, genugZeit = t >= (langsam ? Math.min(8, b.takte) : b.takte) - VORLAUF_TAKTE || (this.#gehtGleich && this.schreiben.fertig && (this.#lohntNicht(t) || this.leerSeit === this.seit)), genugText = folge ? !this.schlange.length && this.schreiben.fertig && (this.zeilen > 0 || this.textAb === Infinity) : this.zeilen >= (b.zeilen ?? 0) && !(this.moment === 'gehen' && this.#danach() === 'rast' && !this.schreiben.fertig) || this.#zuLang(jetzt) || this.#fastFertig(b)
      const breakAus = langsam && (t * 240 / uhr.bpmBei(jetzt) >= this.breakBis - 1 || (this.schreiben.fertig && (!this.schlange.length || !this.#nochEine(jetzt))))
      // Erst die Grenze ohne Lampen bestimmen. Auch eine späte Zeile bekommt alle Takte dazu.
      if (b.bonus && genugText && t >= b.takte - b.bonus - VORLAUF_TAKTE)
        b.bonusBis ??= this.#phrase(this.#danach() === 'gehen' ? 4 : 8) + b.bonus * 4
      // Auch vor der letzten verlangten Zeile kann jemand gegangen sein.
      // Eine volle Minute bleibt ihm. Kommt er wieder, fällt dieser Plan weg.
      if (this.moment === 'ausklang' && genugZeit && !genugText && this.ruht && stille > 60) {
        this.#plane('ende', this.#phrase(8))
        this.geplant.verlassen = true
      } else if (genugZeit && (!b.bonus || jetzt >= b.bonusBis - 4 * VORLAUF_TAKTE) && (genugText || breakAus) && !(this.ruht && this.moment === 'groove' && !this.eigen)) {
        const zugabe = this.moment === 'rollen' && this.karte?.zugabe && !this.naechsterRaum && !this.letzte && this.#nachschlag()
        const nach = this.#danach(), wartet = this.wahl?.haelt(); if (this.moment === 'uebergang' && !this.vonHand && nach !== 'ankommen') this.bus.sende('tausch', { ab: this.#phrase(4) - 2, schlag: this.#phrase(4) })
        // Die Musik wechselt auf ganzen Phrasen. Läuft gerade noch eine Zeile, wartet sie die nächste ab, der Text fließt weiter.
        if (!wartet && nach === 'uebergang' && this.momentwahl?.vorWechsel?.()) {
          this.#grauWeg()
          this.#plane(nach, Math.max(this.#phrase(1), b.bonusBis ?? -Infinity))
          this.geplant.auslauf = true
        } else if (!wartet) this.#plane(nach, this.#phrase(this.moment === 'break' ? 2 : this.moment === 'drop' || this.moment === 'uebergang' || this.moment === 'gehen' || nach === 'gehen' || b.bonus % 8 === 4 ? 4 : 8))
        if (zugabe && this.geplant) this.bus.sende('zugabe', { schlag: this.geplant.schlag })
      }
    }
    // Text nachlegen
    if (this.schreiben.fertig && !this.wahl?.offen && !this.vorhin?.offen && this.moment !== 'halt' && this.moment !== 'ende' && !this.#gleichStill() && this.#nochEine(jetzt)) {
      if (!this.auslauf?.plan && uhr.schlagAmOhr() >= this.textAb && !((this.moment === 'break' || this.moment === 'einlass' || (this.moment === 'uebergang' && this.vonHand)) && !this.schlange.length)) this.schreiben.setze(this.#naechsteZeile())
    }
    // Fälliges auslösen, früh genug, damit der Ton geplant werden kann
    if(this.geplant?.nach==='uebergang')halten799(this,jetzt)
    else if(this.moment==='groove'&&this.geplant&&jetzt>=this.geplant.schlag-1)
      halten876(reserve876(this,this.schreiben.zeile,jetzt))
    if (this.geplant && jetzt >= this.geplant.schlag - 1) {
      const g = this.geplant
      if (g.auslauf && !this.schreiben.fertig) g.schlag += 4
      else if (g.nach === 'ende' && !g.verlassen && (this.schreiben.pos > 0 || this.schreiben.fehlerHier > 0 || this.schreiben.zeile?.fortsetzung) && (g.geduld = (g.geduld ?? 0) + 1) <= 4) { if (!this.schlange[0]?.fortsetzung) this.#grauWeg(); g.schlag += 32 } // den Satz noch zu Ende schreiben. Wer mitten im Satz weggeht, hält den Schluss nicht ewig auf
      else if (g.nach === 'klein' && this.#griffOffen(g.schlag) && (g.geduld = (g.geduld ?? 0) + 1) <= 8) g.schlag += 4
      else if (this.#wartetNoch(g)) g.schlag += 16
      else if (g.nach === 'ende' && this.vorSetende) {
        const setende = this.vorSetende(g.schlag)
        if (!setende) g.schlag += 32
        else this.#weiter(g.schlag, { ...g.mehr, setende })
      }
      else this.#weiter(g.schlag, g.mehr)
    }
  }
  #griffOffen(schlag) {
    if (this.paarBis >= schlag) return true
    if (UNVERAENDERT.has(this.raum)) return false
    // Auch die graue Zeile geht mit in die kleine Pause.
    return this.schreiben.zeile?.wirkungen?.some(w => w.paar === 'fest' && this.schreiben.pos < w.bis) ||
      this.schlange[0]?.wirkungen?.some(w => w.paar === 'fest')
  }
  #danach() { const n = this.ablauf[this.stelle + 1] ?? this.standard[1]; return n === 'uebergang' && this.naechsterRaum ? 'gehen' : n }
  /** Kommt gleich ein Moment, der eine leere Tafel braucht? Bis kurz davor fließt der Text weiter, sonst sitzen die Hände bis zu acht Takte untätig da. */
  #gleichStill() {
    const g = this.geplant
    if (g?.auslauf) return true
    // Vor dem Weg und am Schluss zählt schon vor der Tonplanung, ob die graue Zeile noch ganz hineinpasst.
    if ((this.moment === 'ausklang' || this.#gehtGleich) && this.zeilen >= (this.eintrag.zeilen ?? 0) && !this.schlange[0]?.wahl) {
      const z = this.schlange[0], bis = g?.schlag ?? this.seit + this.eintrag.takte * 4
      if (z?.fortsetzung) return false
      if (z && (eigene(z) + (this.moment === 'ausklang' ? z.danach ?? 0 : 0)) * 60 / this.anschlaege <= this.uhr.zeitFuer(bis) - this.uhr.jetzt()) return false
      this.leerSeit = this.seit; this.#grauWeg(); return true // nichts passt mehr hinein: Der Weg beginnt an der nächsten Phrase, die Hände warten nicht das Ende des Abschnitts ab
    }
    if (!g || fliesst(g.nach)) return false
    if (this.moment === 'break' || this.moment === 'uebergang' || this.moment === 'drop') return true
    const rest = (g.schlag - this.uhr.schlagAmOhr()) * 60 / this.uhr.bpmBei(g.schlag), laenge = this.schlange[0]?.text.length ?? 40
    if (KURSANKUNFT.has(this.raum) && this.stueckNr === 0 && this.moment === 'ankommen' &&
        g.nach === 'aufbau' && !this.schlange.length && this.texte?.kurs?.an &&
        (this.raum === 'barn' || !this.texte.kurs.bekannt && !this.texte.kurs.wort &&
          !this.karte && !this.letzte && !this.naechsterRaum)) {
      if (g.kursGrenze === true) return true
      const uebung = this.texte.kurs.zeile('ankommen')
      // Das Spielertempo wird nach jeder Übung aktualisiert. Einen Takt
      // zum Lesen reservieren. Keine Vorschau in den Kursstand schreiben.
      const frei = rest - 240 / this.uhr.bpmBei(g.schlag)
      if (frei >= this.#sekunden([uebung])) return false
      g.kursGrenze = true
      // Vor einer längeren Zeile reicht Platz für die erste Vierergruppe.
      // Die vollständige Zeile bleibt beim Basswechsel stehen, bis sie sitzt.
      if (uebung.text.length > 4 && frei >= 4 * 60 / this.anschlaege) {
        g.kursAnlauf = true
        return false
      }
      return true
    }
    return rest < laenge * 60 / this.anschlaege * (g.nach === 'break' ? .5 : .9) // In den Break darf ein angefangener Satz hineinlaufen
  }
  /** Der erste Buchstabe, den die Hand selbst schreibt. */
  #passt(zeile, z) { const i = [...zeile.text].findIndex((x, i) => !zeile.geschenkt?.includes(i)); return z.toLowerCase() === zeile.text[i]?.toLowerCase() }
  /** Er tippt den ersten Buchstaben der grauen Zeile, obwohl die Tafel gerade ruht, kurz vor einem Break oder Aufbau und in dessen ersten Schlägen. Was dasteht, zählt: Die Zeile läuft in den nächsten Moment hinein, wie ein angefangener Satz. */
  #nimmGraue(z) {
    const g = this.grau; if (!g || g.wahl || this.wartet || this.wahl?.offen || (['rast', 'ende'].includes(this.geplant?.nach) && this.moment !== 'gehen') || !this.#passt(g, z)) return
    if (this.geplant?.nach === 'rast') this.geplant = null // erst die Zeile, dann das Feuer
    if (this.schlange[0] === g) this.schreiben.setze(this.#naechsteZeile()); else this.#leihe(g)
  }
  /** Der Aufbau hat der grauen Zeile eben den Platz genommen, da kommt ihr erster Buchstabe. Sie kommt doch noch, die andere danach. @returns {boolean} */
  #dochGraue(z) {
    const w = this.grauWar, da = this.schreiben.zeile; if (!w || this.uhr.jetzt() > w.bis || this.wartet || !this.#passt(w.zeile, z) || this.#passt(da, z)) return false
    this.schlange = [da, ...this.schlange.filter(x => x !== w.zeile)]; this.#leihe(w.zeile); return true // stand sie noch in der Schlange, käme sie sonst zweimal
  }
  #leihe(zeile) { this.grauWar = null; if (this.moment === 'aufbau' || (this.moment === 'uebergang' && this.vonHand)) this.gesamt += zeile.text.length; if (this.moment === 'aufbau' && this.anschlaege < LANGSAM) { const n = () => this.schlange.reduce((a, x) => a + x.text.length, 0), alt = n(), jetzt = this.uhr.schlagGeplant(); this.schlange = this.#kuerze(this.schlange, this.#platz(this.stelle, (jetzt - this.ohneSeit) * 60 / this.uhr.bpmBei(jetzt)) - this.#sekunden([zeile])); this.gesamt -= alt - n() }
    if (this.moment === 'aufbau') this.bus.sende('handplan', handplan(zeile, 0, this.schlange))
    this.schreiben.setze(zeile) }
  /** Das Publikum gibt keine Ruhe: noch einmal hinauf, dann erst die nächste Platte. */
  #nachschlag() {
    const n = this.boegen?.nachschlag(this.druck); this.karte = { ...this.karte, zugabe: false }; if (!n) return
    this.ablauf = this.ablauf.toSpliced(this.stelle + 1, 0, ...n)
    return true
  }
  #bisEnde() { return (this.uhr.zeitFuer((this.geplant?.schlag ?? this.seit + 4 * this.eintrag.takte) - 1) - this.uhr.jetzt()) * this.anschlaege / 60 }
  #hole(vor) {
    const art = this.moment === 'drop' ? 'rollen' : ['rollen', 'ankommen', 'ausklang'].includes(this.moment) ? this.moment : 'groove'
    const zeichen = art === 'ausklang' ? this.#bisEnde() - (vor ? eigene(vor) : 0) : undefined
    // Vor der kleinen Pause müssen beide Wörter in die acht Takte Geduld passen.
    const paarPlatz = UNVERAENDERT.has(this.raum) ? undefined : this.moment === 'klein' ? 0 : this.#danach() === 'klein'
      ? (this.uhr.zeitFuer((this.geplant?.schlag ?? this.seit + 4 * this.eintrag.takte) + 30) - this.uhr.jetzt()) * this.anschlaege / 60 - (vor ? eigene(vor) : 0) : undefined
    return this.texte.zeile({ raum: this.raum, art, zeichen, paarPlatz, druck: this.druck, tempo: this.anschlaege, bpm: this.uhr.bpmBei(this.uhr.schlagGeplant()) })
  }
  #naechsteZeile() {
    this.letzteTaste = Math.max(this.letzteTaste, this.uhr.jetzt()) // Gewollte Ruhe vorher ist keine Pause des Spielers
    if (this.karte?.name === 'plattenende' && this.moment === 'groove' && this.zeilen === 0 && this.schlange.length) return this.schlange.shift()
    if (this.einschub && !this.geplant && ['groove', 'rollen'].includes(this.moment)) { const e = this.einschub; this.einschub = null; return e }
    const grau = this.schlange[0]
    if (this.moment === 'ausklang' && grau && fragt(grau) && eigene(grau) + (grau.danach ?? 0) > this.#bisEnde()) this.#grauWeg()
    let z = this.schlange.shift(); if (z?.wahl) { if (this.wahl?.oeffne()) return null; z = null } z ??= this.#hole()
    if (this.moment === 'ausklang' && this.geplant?.nach === 'ende' && z.danach && !this.schlange.length) this.schlange.push(this.#hole(z))
    // Immer eine Zeile voraus, damit das Auge weiterlesen kann. Aufbau und Break zeigen nur, was jetzt zählt.
    if (!this.texte?.kurs?.an && !this.schlange.length && !['aufbau', 'break', 'einlass', 'uebergang'].includes(this.moment) && !this.#letzteHier(z) && !(this.geplant && !fliesst(this.geplant.nach) && (this.geplant.nach !== 'break' || this.anschlaege < LANGSAM))) this.schlange.push((this.geplant ? null : this.wahl?.vorschau({ zeilen: this.zeilen + 1, takte: this.takte() + z.text.length * this.uhr.bpmBei(this.uhr.schlagGeplant()) / 4 / this.anschlaege })) ?? this.#hole(z))
    this.angebot?.(z)
    return z
  }
  get #gehtGleich() { return !this.eintrag?.bonus && !this.freieHand && !!this.naechsterRaum && this.moment === 'rollen' && this.ablauf[this.stelle + 1] === 'uebergang' }
  /** Gleich geht es in den nächsten Raum, und bis dahin bliebe nicht einmal Zeit für eine halbe Zeile: Dann geht man jetzt. Sonst liefe sie mit auf den Weg. */
  #lohntNicht(t) { const zeile = Math.min(46, Math.max(13, this.anschlaege / 8)) * this.uhr.bpmBei(this.uhr.schlagGeplant()) / 4 / this.anschlaege; return t + zeile / 2 >= (this.eintrag?.takte ?? 0) - VORLAUF_TAKTE }
  /** Ist das die letzte Zeile vor dem Weg in den nächsten Raum? Dann steht darunter keine graue, sonst schriebe man sie noch mit. */
  #letzteHier(z) { const b = this.eintrag; return this.#gehtGleich && this.zeilen + 1 >= (b?.zeilen ?? 0) && this.#lohntNicht(this.takte() + eigene(z) * this.uhr.bpmBei(this.uhr.schlagGeplant()) / 4 / this.anschlaege) }
  /** Eine Zeile von außen, die jetzt dran ist: der Titel der gewählten Platte. Darunter steht schon die nächste. */
  schreibe(zeile) { if (!this.schlange.length) this.schlange.push(this.#hole()); this.schreiben.setze(zeile) }
  /** Die Zeile danach, für die Vorschau. */
  vorschau() { return this.texte?.kurs?.an ? null : this.schlange[0] ?? null }
}

function pultsteuerung208(r){
  let doppelt1364=false
  const bus = r.bus, u = r.uhr
  bus.ansage2940=z=>{
    if(!gilt2940(r))return true
    if(z!==zeile||z!==r.schreiben.zeile||r.schreiben.pos!==ende213(z)-1)return false
    const {halt,eins}=zeit2940.call(r,true)
    const jetzt=bus.nadel2940?.(r,z,halt,eins,false)
    if(!jetzt||!r.karte?.zweiter||halt<eins-2)return !!jetzt
    // Ein Zweier bleibt auf der laufenden Platte. In der letzten Zählzeit
    // vor einer Lücke bleibt es beim Aufbau, wenn die nächste mögliche
    // Taste schon keine tragfähige Eins mehr bekäme. Die Reservierung
    // für eine rechtzeitige Taste bleibt erhalten.
    if((r.haltAb??0)>r.uhr.jetzt()+r.vorlauf)return true
    if(halt===eins-2&&platteneins(r,halt+1,eins+4)===eins)return true
    return !!bus.kurz3032?.(r,halt+1,eins+4)
  }
  let zuletzt = -Infinity, griff = 0, zeile = null, letzter = null, art = null
  const frei = z => z?.text && !z.klopfen && !z.grundkurs && !z.probe &&
    !z.gemischt && !z.messen && !z.wahl && !z.oder && ende213(z)>0
  const spiel = () => !r.wartet && !r.naechsterRaum && r.raum !== 'weg' && !r.eigen &&
    !r.auslauf?.plan && !['handruhe','plattenende','taeuschung'].includes(r.karte?.name) &&
    !r.wahl?.offen && !r.vorhin?.offen && !r.freieHand
  function marke(z,id) {
    if(!z || !Object.isExtensible(z)) return
    if(Object.getOwnPropertyDescriptor(z,'pult208')?.configurable)delete z.pult208
    if(!id)return
    Object.defineProperty(z,'pult208',{value:id,configurable:true})
    art=id
  }
  function neu(z){
    letzter=null; zeile=z; art=null; marke(z,null)
    if(!frei(z)||!spiel())return
    if(!r.schlange.length && r.moment==='aufbau'){marke(z,'drop');return}
    if(!r.schlange.length && r.moment==='uebergang' && r.vonHand && !r.geplant &&
        r.ablauf[r.stelle+1]!=='ankommen'){marke(z,'tausch');return}
    if(!['groove','rollen'].includes(r.moment)||z.hinweis||z.wer||z.danach||
       z.art==='geschichte'||z.marke!=null||z.schlussplatte||z.wirkungen?.length ||
       z.text.length<2 || r.geplant || r.paarBis>u.schlagAmOhr())return
    const s=u.schlagAmOhr()
    if(s-zuletzt<7.9)return
    const hoch654=griff===0&&r.raum!=='barn'&&r.moment==='groove'&&
      bus.hoch654?.(s)===true&&bus.pultmoeglich208?.('hoehen')!==false
    let id=griff%2||hoch654?'hoehen':'echo'
    if(id==='hoehen'&&!hoch654&&!doppelt1364&&bus.vorwahl1364&&passt1364(r,z,s,zuletzt))id='echo'
    id=wahl1649(r,z,id)
    if(bus.pultmoeglich208?.(id)===false)return
    if(z.art==='soundcheck'||!genug720(r,eigene(z),id))return
    marke(z,id)
  }
  bus.vorschau258=(a,z)=>z===zeile&&a===art&&spiel()&&
    ['groove','rollen'].includes(r.moment)&&(bus.pultmoeglich208?.(a,r.geplant?.schlag,true)!==false||!!reserve876(r,z,u.schlagGeplant()))
  bus.hoere('zeile-neu',neu)
  let zug1930=null
  bus.hoere('zeile-neu',z=>{zug1930=bus.zug1930?.(r,z)})
  bus.hoere('taste',e=>{
    if(zeile!==r.schreiben.zeile)return
    if(!zeile)return
    if(e.geschenkt && zeile.geschenkt?.includes(e.pos) && e.pos>=ende213(zeile))return
    letzter=e.eigen213&&e.richtig&&!e.geschenkt&&!e.still&&!e.repeat&&
      e.pos===e.neu-1 && e.zeichen===zeile.text[e.pos] && e.neu===r.schreiben.pos &&
      !zeile.geschenkt?.includes(e.pos) && e.neu===ende213(zeile) ? zeile:null
  })
  // In der Zeilenmeldung sind alle Tasten-Hörer schon durchgelaufen.
  function fertig(e){
    const echt=e.zeile && e.zeile===letzter && e.zeile===zeile && e.zeile===r.schreiben.zeile
    const aktiv=!!(art && art===zeile?.pult208 && echt)
    const eng876=aktiv&&r.moment==='groove'&&r.geplant&&
      bus.pultmoeglich208?.(art,r.geplant.schlag,true)===false&&
      reserve876(r,zeile,u.schlagGeplant(),true)
    const a=art; letzter=null; art=null; zeile=null
    if(!aktiv)return false
    if((a==='echo'||a==='hoehen') && spiel() && ['groove','rollen'].includes(r.moment)){
      const s=u.schlagGeplant()
      const bis=eng876?eng876.schlag+8:r.geplant?.schlag
      if(s-zuletzt>=3.75 && bus.hoerbar225?.()!==false){
        const e={art:a,schlag:s,angebot257:true,...(Number.isFinite(bis)?{bis}:{})}
        if(bus.pultmoeglich208?.(a,bis,true)===false)return false
        e.gespielt208=false
        if(a==='echo'&&r.kurz296?.(s))e.kurz296=true
        if(a==='hoehen'&&aktiv1735(globalThis.location?.search)){const ort=ort1735(r);if(ort)e.ort1735=ort}
        if(e.ort1735&&zug1930)zug1930(e)
        zug1930=null
        bus.sende('pultgriff208',e)
        const k=e.klang225
        if(e.gespielt208!==true||!k||k!==bus.klang225||k.art!==a)return false
        if(eng876&&r.geplant===eng876)halten876(eng876)
        doppelt1364=a==='echo'&&griff===1;zuletzt=s;griff=a==='echo'?1:2
        if(k.bis>k.ab&&bus.hoerbar225?.())bus.sende('pultklang225',k)
      }
    }
    return true
  }
  // Ein Wechsel der Belegung oder ein alter Stand kann bis zum Ende
  // nur noch Hilfe übrig lassen. Die nächste Zeile verlangt das vertraute f.
  // Kurs, Taktspiel und zeitgesteuerte Übergänge behalten ihre eigene Regie.
  function fehlt213(z){
    if(!z || z===letzter || !spiel() || r.schlange.length || r.geplant ||
       z.grundkurs || z.probe || z.gemischt || z.messen || z.klopfen || z.oder || z.wahl)return false
    return r.moment==='aufbau' || r.moment==='uebergang' && r.vonHand &&
      r.ablauf[r.stelle+1]!=='ankommen'
  }
  const offen799=z=>z===zeile&&z.pult208===art&&
    (art==='echo'||art==='hoehen')&&spiel()&&bus.hoerbar225?.()!==false&&
    bus.pultmoeglich208?.(art,undefined,true)!==false
  return {fertig,neu,fehlt213,offen799}
}

function ende213(z){
  let n=z?.text?.length??0
  while(n&&z.geschenkt?.includes(n-1))n--
  return n
}

function genug720(r,anzahl,id){
  if(id!=='echo'&&id!=='hoehen')return true
  const b=r.eintrag,u=r.uhr
  if(!b||!Number.isFinite(b.takte)||b.takte<=0||!Number.isFinite(r.seit)||
     !Number.isFinite(anzahl)||anzahl<=0||!Number.isFinite(r.anschlaege)||r.anschlaege<=0||
     !Number.isFinite(r.zeilen)||r.zeilen<(b.zeilen??0)||r.geplant||
     r.wahl?.offen||r.vorhin?.offen||
     typeof u?.zeitFuer!=='function'||typeof u?.jetzt!=='function')return true
  let ende=r.seit+4*b.takte
  // Eine Zugabe ist erst eindeutig, nachdem die Regie ihren Endschlag
  // gesetzt hat. Bei späterem Abschluss liegt das Ende auf einer späteren Phrase.
  if(b.bonus||b.bonusBis!=null){
    if(!Number.isFinite(b.bonus)||b.bonus<=0||!Number.isFinite(b.bonusBis))return true
    const abstand=b.bonusBis-ende
    if(abstand<-.00001||Math.abs(abstand-16*Math.round(abstand/16))>.00001)return true
    ende=b.bonusBis
  }
  // Die Regie darf den Einsatz einen Schlag vor der Eins übernehmen.
  // Darum Empfindlichkeit des Mischers mit einrechnen. Nur vorausschauend.
  const jetzt=u.jetzt()
  if(u.zeitFuer(ende)<=jetzt)return true
  const sek=u.zeitFuer(ende-(id==='echo'?1.35:1.5))-jetzt
  if(!Number.isFinite(sek))return true
  return sek*r.anschlaege>=anzahl*60
}

function halten799(r,jetzt){
  const g=r.geplant
  if(g?.nach!=='uebergang'||g.auslauf||g.pult799||g.verlassen||
     r.moment!=='rollen'||r.ruht||r.letzte||r.schreiben.fertig||
     !(g.schlag>jetzt&&g.schlag-jetzt<=2))return
  const z=r.schreiben.zeile
  const pos=r.schreiben.pos??0
  if(!z||!(pos>0)||!r.pult208.offen799(z)||!(fehlt(z,pos)>0)||
     !(fehlt(z,pos)<fehlt(z,0)))return
  g.pult799=true
  g.schlag+=r.eintrag?.bonus%8===4?16:32
}

function reserve876(r,z,jetzt,abschluss=false){
  const g=r.geplant
  if(r.moment!=='groove'||!(g?.nach==='klein'||g?.nach==='aufbau.treibend')||
     g.auslauf||g.verlassen||g.pult876||r.letzte||r.ruht||r.karte?.zweiter||
     r.karte?.gipfel||r.eintrag?.frei||r.eintrag?.freispiel||
     !(g.schlag>jetzt&&g.schlag-jetzt<=2)||!z||z!==r.schreiben.zeile)return
  const rest=fehlt(z,r.schreiben.pos??0),gesamt=fehlt(z,0)
  if(abschluss?(!r.schreiben.fertig||gesamt<2):
     (r.schreiben.fertig||!(rest>0&&rest<gesamt)))return
  if(r.streckeSeit!=null&&!(r.uhr.zeitFuer(g.schlag+8)-r.uhr.zeitFuer(r.streckeSeit)<=DECKEL))return
  if(r.pult208.offen799(z)&&r.bus.pultmoeglich208?.(z.pult208,g.schlag+8,true)!==false)return g
}
function halten876(g){
  if(g&&!g.pult876){g.pult876=true;g.schlag+=8}
}

function auftrag1301(r,z,hand,suche=globalThis.location?.search){
  if(hand!==true||z?.pult208!=='tausch'||r.raum!=='waterbridge'||r.moment!=='uebergang'||
     !r.bus?.musikfluss||r.bus.leise||r.karte?.name!=='klassisch'||r.karte?.art==='frei'||
     r.karte?.bogen==='handruhe'||r.freieHand||r.eintrag?.frei||r.wartet||!r.vonHand||
     r.schlange?.length!==0||r.geplant||r.naechsterRaum||r.eigen||r.auslauf?.plan||
     r.wahl?.offen||r.vorhin?.offen||z.gemischt||z.probe||z.klopfen||z.grundkurs||
     z.wahl||z.oder||z.messen||z.geschenkt?.includes(z.text?.length-1))return false
  const w=new URLSearchParams(suche).getAll('antwort1301')
  return w.length===1&&w[0]==='1'
}

function auftrag1332(r,z,hand,suche=globalThis.location?.search){
  if(hand!==true||z?.pult208!=='tausch'||!z.text?.length||!r?.raum||r.raum==='hof'||
    r.moment!=='uebergang'||!r.bus?.musikfluss||r.bus.leise||r.karte?.name!=='klassisch'||
    r.karte.art==='frei'||r.karte.bogen==='handruhe'||r.freieHand||r.eintrag?.frei||
    r.wartet||!r.vonHand||r.schlange?.length!==0||r.geplant||r.naechsterRaum||
    r.eigen||r.auslauf?.plan||r.wahl?.offen||r.vorhin?.offen||z.gemischt||
    z.probe||z.klopfen||z.grundkurs||z.wahl||z.oder||z.messen||
    z.geschenkt?.includes(z.text.length-1))return null
  const frage=new URLSearchParams(suche),w=frage.getAll('brueckenschlag1332')
  const a1415=frage.getAll('anschlag1415')
  if(a1415.length){if(a1415.length!==1||a1415[0]!=='1'||w.length||frage.has('antwort1301')||r.raum!=='waterbridge')return null}
  else if(w.length!==1||w[0]!=='1'||frage.has('antwort1301'))return null
  // Schon das früheste Ruhefenster schützen, den Kartengeber nie aufrufen.
  const h=r.handruhe
  if(h&&!(Number.isFinite(h.sekunden)&&h.sekunden>=0&&Number.isFinite(h.nach)&&
    h.sekunden<.8*h.nach))return null
  return a1415.length?{raum:r.raum,anschlag1415:true}:r.raum
}

function passt1364(r,z,s,zuletzt){
  const bus=r.bus,u=r.uhr,e=r.eintrag
  if(!bus?.vorwahl1364||!bus.musikfluss||bus.leise||!r.vonHand||r.moment!=='rollen'||
    r.raum==='barn'||r.raum==='weg'||r.eigen||r.ruht||r.letzte||r.wartet||
    r.naechsterRaum||r.geplant||r.auslauf?.plan||r.wahl?.offen||r.vorhin?.offen||r.freieHand||
    !r.karte||r.karte.zweiter||r.karte.gipfel||['handruhe','plattenende','taeuschung'].includes(r.karte.name)||
    !e||e.frei||e.freispiel||!(r.zeilen>=e.zeilen)||!Number.isFinite(r.seit)||
    !Number.isFinite(zuletzt)||!(s-zuletzt>=32)||!Number.isFinite(r.anschlaege)||r.anschlaege<=0||
    !z?.text||z.pult208||z.art==='soundcheck'||z.art==='geschichte'||z.probe||z.klopfen||z.grundkurs||
    z.gemischt||z.messen||z.wahl||z.oder||z.marke!=null||z.schlussplatte||z.wirkungen?.length)return false
  const jetzt=u.schlagGeplant(),n=z.text.length-(z.geschenkt?.length??0)
  const tippen=n*u.bpmBei(jetzt)/r.anschlaege
  const ende=e.bonus?e.bonusBis:r.seit+4*e.takte
  if(!(n>1&&tippen>0&&tippen<=12&&Number.isFinite(ende)&&ende-jetzt>=tippen+4)||
    u.wechselNach(jetzt).some(x=>x<=jetzt+tippen+4))return false
  return bus.hoerbar225?.()===true&&bus.pultmoeglich208?.('hoehen')===true&&
    bus.pultmoeglich208?.('echo')===true&&bus.vorwahl1364(s,jetzt+tippen)===true
}

function wahl1649(r,z,id){
 const w=r.wunsch1649
 return w?.zeile===z&&(w.art==='echo'||w.art==='hoehen')?w.art:id
}

function auftrag1734(r,z,hand,suche=globalThis.location?.search){
  if(hand!==true||z?.pult208!=='tausch'||!z.text?.length||z.gemischt||z.probe||z.klopfen||
    z.grundkurs||z.wahl||z.oder||z.messen||z.geschenkt?.includes(z.text.length-1)||
    !['kstreet','rombus'].includes(r?.raum)||r.moment!=='uebergang'||!r.bus?.musikfluss||
    r.bus.leise||r.schlange?.length!==0||r.karte?.art==='frei'||r.freieHand||r.eigen||
    ['handruhe','taeuschung','plattenende'].includes(r.karte?.name)||r.karte?.bogen==='handruhe'||
    r.auslauf?.plan||r.wahl?.offen||r.vorhin?.offen||r.naechsterRaum)return null
  const w=r.bus.ankunft1782??wahl1782(suche)??true
  return w===true?r.raum:null
}

function aktiv1735(suche){
 const q=new URLSearchParams(suche).getAll('griff1735')
 return !q.length||q.length===1&&q[0]==='1'
}
function ort1735(r){
 if(!r?.vonHand||r.moment!=='rollen'||r.ruht||r.wartet||r.naechsterRaum||
   r.geplant||r.auslauf?.plan||r.freieHand||r.wahl?.offen||r.vorhin?.offen||
   !r.karte||r.karte.zweiter||r.karte.gipfel||!r.eintrag||r.eintrag.frei||r.eintrag.freispiel)return null
 if(r.raum==='rombus'&&r.karte.name==='klassisch')return 'rombus'
 if(r.raum==='trezor'&&r.karte.name==='kurz')return 'trezor'
 return null
}

function wahl1782(suche){
  const q=new URLSearchParams(suche)
  const werte=[...q.getAll('ankunft1734'),...q.getAll('ankunft1782')]
  if(werte.length===0)return null
  return werte.length===1&&werte[0]==='1'
}

function rollt3032(r){
  const nach=r.ablauf[r.stelle+2]
  return nach==='rollen'||(nach==='rollen.kurz'&&!!r.karte?.zweiter)
}
function gilt2940(r,ohneHand3203=false){
  return !!r.bus.musikfluss&&r.moment==='aufbau'&&r.raum!=='weg'&&r.raum!=='hof'&&
    r.ablauf[r.stelle+1]==='drop'&&rollt3032(r)&&
    !r.freieHand&&!r.eigen&&!r.wartet&&!r.naechsterRaum&&
    !['handruhe','plattenende','vier'].includes(r.karte?.name)&&
    (r.karte?.name!=='taeuschung'||ohneHand3203&&r.ablauf[r.stelle-1]==='break.luft'&&r.ablauf[r.stelle]==='aufbau.kurz')&&
    !r.auslauf?.plan&&!r.wahl?.offen&&!r.vorhin?.offen
}
function zeit2940(hand208){
      const halt = this.uhr.naechster(1, Math.max(this.vorlauf, (this.haltAb ?? 0) - this.uhr.jetzt()))
      const normal = this.seit + Math.ceil((halt + 2 - this.seit) / 4 - 1e-6) * 4
      const natuerlich = platteneins(this, halt, normal)
      const eins = hand208 && natuerlich === normal && !this.karte?.zweiter && this.raum!=='weg' && !['handruhe','taeuschung'].includes(this.karte?.name) ? Math.min(normal,this.seit + Math.ceil((Math.max(halt,this.uhr.schlagGeplant())+.9-this.seit)/4 - 1e-6)*4) : natuerlich
      if(hand208&&gilt2940(this)&&!this.karte?.zweiter&&halt===eins-4){
        const frueh=this.uhr.naechster(.125,Math.max(this.vorlauf,(this.haltAb??0)-this.uhr.jetzt()))
        if(frueh===halt-.875&&this.bus.kurz3032?.(this,frueh,halt))
          return {halt:frueh,eins:halt}
      }
      return {halt,eins}
}
