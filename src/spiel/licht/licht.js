import {suchstand213} from "../../einstellungen.js"
const wahl208=new URLSearchParams(suchstand213??'').getAll('harmonie208')
const aktiv208=wahl208.length===0?false:wahl208.length===1&&wahl208[0]==='1'
/**
 * Das Licht spielt den Track mit. Es kennt den Moment, den Schlag am Ohr und die Finger, nie die Lautstärke.
 * Jede Lampengruppe hat eine Rolle. Ein Lichtbuch je Raum sagt, was die Rollen in welchem Moment tun.
 * Der Griff steht sofort, die Platte läuft auf uhr.schlagAmOhr(). Der Blitzschutz sitzt dahinter. Er bremst nur im sanften Licht: zustand.sanft ist true, bis der Spieler am Warnschild volles Licht wählt.
 * Wie ein Drop kommt, entscheiden die Dropformen (drops.js). Sie malen nach der Trägheit, damit ein Blitz genau ein gezeichnetes Bild dauert.
 */
import { Blitzschutz } from './blitzschutz.js'
import { Antwort } from './antwort.js'
import { Dinge } from './dinge.js'
import { DROPFORMEN, Drops } from './drops.js'
import { Anlage } from './anlage.js'
import { Puls } from './puls.js'
import { handaufbau } from '../kern/handaufbau.js'
import { LICHTREGIE, RECHT, darf } from '../kern/rechte.js'
import { Handlicht } from './handlicht.js'
import { frontlicht } from './frontlicht.js'
import { Nahlicht, ORTE } from './nahlicht.js'
import { Saallicht, hatSaallicht } from './saallicht.js'
import { Plattenlicht } from './charakter.js'
import { Schlaglicht } from './schlaglicht.js'
import { aussenlicht } from './aussen.js'
import { AUS, EINS } from '../kern/vier.js'
import { Raumzug } from './raumzug.js'
import { Dropregie } from './dropregie.js'


const ALLE_NOTEN = new Set(['kisskat', 'housegarden', 'elise-yard'])
const klemm = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
export const huelle = (schlaege, laenge) => schlaege < 0 ? 0 : Math.exp(-3 * schlaege / laenge) // 1 beim Anschlag, nach `laenge` Schlägen fast 0

/** Der zweite Drop einer Platte kommt manchmal aus der Platte selbst: moment 'rollen', art 'eigen' (plan/einbau/boegen.md, Abschnitt 3). Für das Licht ist das so viele Schläge lang ein Drop, sonst bliebe ausgerechnet der größere dunkel. In diesen Räumen ändert sich nichts. */
const ALS_DROP = 32, SCHONT = new Set(['kisskat', 'housegarden', 'elise-yard', 'trezor',
  'berghall', 'waterbridge', 'elise-indoor', 'sunrise', 'barn']) // diese fünf warten auf ein angenommenes Bild: Name heraus, und der zweite Drop gilt dort
/** Bisheriger Schalter für die eigene Trezor-Regie. */
export const KLANG = new Set()
export class Licht {
  /** @param {{bus, uhr, raum, buch, charakter}} o raum.gruppen: [{name, rolle, seite, tiefe 0..1, farbe, flaeche}]. charakter: Die Platte formt das Licht. ?charakter=aus schaltet es ab */
  constructor({ bus, uhr, raum, buch, puls622, regie = 'aus', saalwahl = name => name === 'globe', charakter = new URLSearchParams(suchstand213 ?? '').get('charakter') !== 'aus' }) {
    this.bus = bus; this.uhr = uhr; this.mitCharakter = charakter; this.plattenlicht = null; this.saalwahl = saalwahl
    this.zustand = {
      moment: 'einlass', seit: 0, vorher: null, drop: 1e9, letzterDrop: -1e9, nummer: 0, alsDropBis: null, druck: 0, fortschritt: 0, ruht: false, nacht: 0, tausch: { ab: -99, schlag: -99 },
      sanft: true, finger: new Float32Array(10).fill(-99), hand: { l: -99, r: -99 }, schilder: [], wirkung: new Map()
    }
    this.aus = { werte: null, strahler: [], kugel: { an: 0, drehung: 0, farbe: [1, 1, 1] }, nebel: .3, belichtung: 1, biss: 0, fader: new Float32Array(10) }
    this.saal = 1; this.saalZiel = 1; this.fort = false // Saallicht: geht beim Gehen aus und ist im neuen Raum mit dem Drop da
    this.wartend = [] // Ereignisse, die erst auf ihrem Schlag am Ohr sichtbar werden
    this.schlaglicht = new Schlaglicht(bus, this)
    const z = this.zustand
    if (regie === 'an' || regie === 'farbe') z.plattenRuhe = true
    if (regie === 'an' || regie === 'zug') this.raumzug = new Raumzug()
    if (regie === 'an') this.dropregie = new Dropregie()
    this.anschlag207 = spieleLicht207(false,RECHT)
    this.paar289 = einlass289(this, RECHT)
    const hand = handaufbau(bus, uhr)
    if (versuch197) this.kaesten197 = kaesten197(this, bus, z)
    hand.stueck = s => this.puls.kanal?.(s)?.deck?.stueck
    bus.hoere('handgriff', e => {
      // e.schlag terminiert den Ton. Die Lampe ist mechanisch
      // mit dem Griff verbunden, auch bei 200 ms Funkversatz.
      if (z.handschluss || !this.beginn && z.moment !== 'aufbau') return
      const f = this.handlicht.schonen || !this.voll ? e.zeichenanteil : e.f
      if (this.beginn) {
        this.beginn.anteil = f
        this.beginn.frueh = true
      } else z.fortschritt = f
      this.gegriffen = true
      this.raumzug?.griff(e, this.beginn, f)
      this.dropregie?.griff(e, this.beginn)
      this.handlicht.griff(e)
      if (e.wort && this.mitPlan) this.#wort(f)
    })
    bus.hoere('zeilenlicht', e => {
      if (z.moment === 'groove' && !z.frei && !this.beginn) this.handlicht.groove(e)
    })
    bus.hoere('handplan', p => { this.mitPlan = !!p })
    // Beim Fortsetzen kann die Regie die Eins schon kennen, das Ohr noch nicht.
    this.kuendigeMomentAn = (e, anfang = null) => this.#spaeter(e.schlag, () => {
      z.frei = !!(e.freiBis || e.vier || e.art === 'frei' || e.art === 'vier')
      this.schlaglicht.moment(e, this)
      const eigen = e.nach === 'rollen' && e.art === 'eigen' && !SCHONT.has(this.raum.name)
      if (eigen) e = { ...e, nach: 'drop' }
      z.alsDropBis = eigen ? e.schlag + ALS_DROP : null
      if (SCHONT.has(this.raum.name) && e.nummer != null) e = { ...e, nummer: undefined }
      z.nummer = e.nach === 'drop' ? e.nummer ?? 0 : e.nach === 'rollen' ? z.nummer : 0
      z.nochEiner = e.nach === 'drop' ? e.nummer === 1 : !!z.nochEiner && !['uebergang', 'gehen', 'rast'].includes(e.nach)
      z.vorEinsatz = e.nach === 'groove' && e.art === 'eigen' && e.bis ? e.schlag + e.bis * 4 : null
      z.vorher = z.moment
      if(e.nach!=='einlass')reset287()
      z.moment = e.nach
      this.paar289.aus()
      z.art = e.art ?? null
      z.seit = e.schlag
      z.fortschritt = anfang?.anteil ?? 0
      if (!anfang?.frueh) this.handlicht.neu()
      if (e.nach === 'aufbau') z.ruht = false
      if (e.nach === 'halt' && e.taktmodus) z.handschluss = this.gegriffen
      else if (e.nach !== 'halt' && !anfang) z.handschluss = false
      if (e.nach === 'drop') z.letzterDrop = e.schlag
      z.ziel = e.ziel ?? z.ziel
      const tuer = this.raum.name === 'gang'
      this.saalZiel = tuer && e.raum === 'weg' ? (e.nach === 'halt' ? 0 : 1)
        : e.nach === 'gehen' || (e.nach === 'rast' && this.raum.name !== e.raum) ||
          (e.nach === 'aufbau' && e.von === 'rast') ? 0 : e.raum === 'weg' ? .05 : 1
      z.raum = e.raum
      z.gipfel = !!e.gipfel
      this.dropregie?.moment(this, e, anfang)
      this.buch.moment?.(z, e, this)
      this.raumzug?.moment(e, anfang)
      this.nah?.moment(z, anfang)
      if (this.beginn === anfang) this.beginn = null
    }, true)
    bus.hoere('moment', e => {
      if (e.nach === 'aufbau') {
        this.gegriffen = false
        this.mitPlan = !!e.handplan
        this.handlicht.neu()
        this.beginn = { worte: 0, anteil: 0 }
      } else if (e.nach === 'halt' && !e.taktmodus && this.gegriffen) {
        // Der Schnitt gehört der letzten Taste, auch vor der
        // hörbaren Stille. Die Dropuhr läuft unberührt weiter.
        z.handschluss = true
        this.handlicht.neu()
        // Im Strobo blitzt der letzte Buchstabe noch einmal, dann ist es dunkel.
        const hand = this.schlaglicht.hand
        if (this.voll && hand?.offen.length) this.schlaglicht.abschluss = hand.offen.at(-1)
        hand?.aus()
        this.schlaglicht.anlauf?.hand?.aus?.()
        if (this.voll && !this.handlicht.schonen) {
          this.nah?.aus()
          this.handlicht.halt(this.aus)
        }
      }
      // Ein Prüfstand kann mehrere Abschnitte im Voraus ansagen.
      // Nur der gerade angekündigte Aufbau darf frühe Griffe sammeln.
      if (e.nach !== 'aufbau') this.beginn = null
      this.kuendigeMomentAn(e, this.beginn)
    })
    // Ein Einsatz, der in der Platte steckt: kein Drop, aber der Raum merkt ihn
    bus.hoere('einsatz', e => this.#spaeter(e.schlag, () => { for (const name of ['strahl', 'kugel', 'hell']) z.wirkung.set(name, { schlag: e.schlag, staerke: .5 + .4 * e.staerke, einsatz: true }); this.buch.einsatz?.(z, e, this) }))
    // Auf der hörbaren Eins antworten die ersten Reihen. Das vorhandene Licht bleibt bei seinem Raum.
    bus.hoere('plattenzeit', e => {
      if (!e.an) return
      z.wirkung.set('haende', { schlag: e.schlag, staerke: .65 })
      z.wirkung.set('hell', { schlag: e.schlag, staerke: .55 })
    })
    bus.hoere('wirkung', e => {
      const blitz = e.name === 'strobo'
      if (blitz) { if (!this.voll || z.schlaglicht) return; this.wortblitz = e }
      this.#spaeter(e.schlag, () => {
        if (blitz && (this.wortblitz !== e || !this.voll || z.schlaglicht)) return
        z.wirkung.set(e.name, { schlag: e.schlag, staerke: e.staerke, wer: e.wer }); this.buch.wirkung?.(z, e, this)
      })
    })
    bus.hoere('schild', e => {
      if (z.handlicht && z.moment === 'aufbau') return
      // Das Wort am Schild gehört der Hand. Der Ton zum
      // selben Wort behält seinen Termin auf dem Spielbus.
      const ort = this.raum
      if (z.handlicht && e.griff != null) this.buch.schild?.(z, { ...e, schlag: e.griff }, this)
      else this.#spaeter(e.schlag, () => { if (this.raum === ort) this.buch.schild?.(z, e, this) })
    })
    // Die nächste Platte: ab dem letzten Buchstaben fehlt der Bass, auf `schlag` kommt der neue. Dazwischen hält der Raum kurz die Luft an.
    bus.hoere('tausch', e => {
      const raum300 = this.raum
      if(bus.musikfluss && raum300?.name==='kisskat')return
      this.#spaeter(e.ab, () => {
        if(this.raum!==raum300)return
        z.tausch = { ab: e.ab, schlag: e.schlag }
        this.buch.tausch?.(z, e, this)
      })
    })
    bus.hoere('fortschritt', f => {
      if (this.mitPlan && (this.beginn || z.moment === 'aufbau')) return
      if (this.beginn) this.beginn.anteil = f
      else z.fortschritt = f
    })
    bus.hoere('wort', () => {
      if (!this.mitPlan) this.#wort(this.beginn?.anteil ?? z.fortschritt)
    })
    // Welche Platte am Ohr vorn ist und wie sie zur Eins zurückkommt
    // In Rombus und Berghall liest die Partitur jetzt mit.
    // Die neue Platte ist erst auf ihrer Eins vorn.
    bus.hoere('uebergang', e => { if (this.plattenlicht) this.#spaeter(e.schlag, () => this.plattenlicht?.mische(e.stueck, e.schlag)) })
    for (const name of ['stueck-an', 'radio']) bus.hoere(name, e => this.plattenlicht?.kuendigeAn(e.stueck, e.schlag))
    bus.hoere('moment', e => { if (this.plattenlicht && e.nach === 'uebergang') this.#spaeter(e.schlag, () => { z.vonHand = !!e.vonHand }) })
    bus.hoere('rueckkehr', e => { if (this.plattenlicht) this.#spaeter(e.schlag, () => { z.rueckkehr = e.art; z.rueckkehrBei = e.schlag }) })
    // Das Motiv im Drop kommt aus den letzten Wörtern des Spielers. Solange es jedes Mal klingt, zeigt das Licht jede Note.
    // spielt(Takt seit dem Drop, Sechzehntel im Takt) sagt, ob man die Note auch hört: Antwortet die Musik nur jeden vierten Takt, schweigt das Licht dazwischen, und die Köpfe übernehmen.
    // Zündet eine Note große Flächen (buch.grosseNoten) und liegt sie enger als 380 ms an der letzten, glimmt sie nur: sonst wären es zwei Blitze zu dicht hintereinander.
    // Räume in ALLE_NOTEN zeigen weiter jede Note, auch die stummen. z.motiv: für die Leute, ein Stammgast erkennt die Stelle wieder (hoeren.js).
    bus.hoere('motiv', ({ schlag, noten, spielt }) => {
      z.motiv = { schlag, spielt }; if (ALLE_NOTEN.has(this.raum.name)) spielt = null; const eng = .38 * (uhr.bpmBei?.(schlag) ?? 130) / 60; let voll = -99
      for (let r = 0; r < 4; r++) for (const n of noten) { const s = schlag + r * 8 + n.pos / 4, nah = s - voll < eng, kraft = n.kraft * (nah && this.buch.grosseNoten ? .35 : 1); if (!nah) voll = s; this.#spaeter(s, () => { if ((z.moment === 'drop' || z.moment === 'rollen') && spielt?.(r * 2 + (n.pos >> 4), n.pos % 16) !== false) this.buch.motiv?.(z, { schlag: s, stufe: n.stufe, kraft }, this) }) }
    })
    let offen287=false, letzte298=null
    const reset287=()=>{z.elise287=null}
    bus.hoere('zeile-neu', q=>{
      offen287=!!q && (!q.moment||q.moment==='einlass') && !q.klopfen && !q.trezor &&
        !q.grundkurs && !q.probe && !q.wahl && !q.gemischt && (!q.messen || q.barnRueckkehr===true)
      if(!offen287 && q?.moment==='einlass')reset287()
      this.zeile287=offen287?q:null
    })
    bus.hoere('pause',reset287)
    bus.hoere('taste',e=>{
      const raum=this.raum?.name
      if(!offen287||!this.zeile287||z.moment!=='einlass'||(raum!=='elise-indoor'&&raum!=='elise-yard')||
         !e?.eigen213||!e.richtig||e.still||e.geschenkt||e.repeat||e.maustaste||
         (e.hand!=='l'&&e.hand!=='r')||z.ruht||z.vier||z.getragen||z.schlaglicht||z.gipfel||z.frei||
         this.beginn||this.drops?.e||this.saalZiel<.98)return
      const mask=this.belegt?.()??0
      if(mask&(RECHT.wechsel|RECHT.pause|RECHT.takt|RECHT.handruhe|RECHT.moment|RECHT.schlag|RECHT.leiter))return
      if((mask&RECHT.messung)&&!this.zeile287.barnRueckkehr)return
      const ab=this.uhr.schlagAmOhr()
      if(letzte298===e)return
      letzte298=e
      const von307=raum==='elise-indoor'?weg307(ab,z.elise287):0
      const alt308=z.elise287
      const start308=alt308&&ab>=alt308.ab&&ab-alt308.ab<1.46?
        stand308(ab,alt308,z.sanft!==false):null
      z.elise287={ab,vor:alt308?.ab??-Infinity,hand:e.hand,raum,von307,start308,rahmen345:raum==='elise-indoor'?schritt345(z,ab):null}
    })
    bus.hoere('taste', e => { // Der Finger wird sofort sichtbar, am Pult
      this.anschlag207?.taste(e,z)
      const s = this.uhr.schlagAmOhr(); if (e.richtig && !e.still) { z.finger[e.finger] = s; z.hand[e.hand] = s; if (z.moment === 'einlass') this.paar289.taste(e, s) }
      if (this.nah && e.richtig && !e.still && (e.hand === 'l' || e.hand === 'r')) {
        if (this.beginn) this.beginn.hand ??= e.hand
        else if (z.moment === 'aufbau') this.nah.griff(e.hand)
      }
    })
    // Im Takt: jeder Treffer am Pult, und im Drop spielen die Lampen und die Decke die Noten mit. Enger als 380 ms glimmt es nur, wie beim Motiv
    let taktVoll = -99; bus.hoere('takt-taste', e => {
      if (e.finger === null) return; const s = this.uhr.schlagAmOhr(), gut = e.guete === 'genau' || e.guete === 'weich'; if (!gut) return; z.finger[e.finger] = s; z.hand[e.finger < 5 ? 'l' : 'r'] = s
      const nah = s - taktVoll < .38 * (uhr.bpmBei?.(s) ?? 130) / 60; if (!nah) taktVoll = s; if (z.moment === 'drop' || z.moment === 'rollen') this.buch.motiv?.(z, { schlag: s, stufe: e.finger % 5, kraft: (e.guete === 'genau' ? 1 : .55) * (nah ? .35 : 1) }, this)
    })
    bus.hoere('pause', () => { this.anschlag207?.leere(); if (z.moment !== 'aufbau') z.ruht = true }); bus.hoere('weiter', () => z.ruht = false)
    this.antwort = new Antwort({ bus, uhr, direkt: () => z.handlicht, fuehre: (e, s) => {
      const anlage = this.anlage, h = anlage.handstrahl
      if (z.handlicht && (this.beginn || z.moment === 'aufbau')) return true
      if (!darf('handstrahl', (this.belegt?.() ?? 0) | (z.frei ? RECHT.moment : 0))) return false
      h.taste(e, s)
      return h.fuehrt(z, s, anlage.gipfel, this.drops.e?.name)
    } }) // was ein Buchstabe, ein Wort, eine fehlerfreie Zeile im Raum bewegt
    this.dinge = new Dinge({ uhr }) // was ein Hauptwort meint: „Decke“, „Bar“, „Mond“
    this.drops = new Drops(); this.nr = 0; this.zaehler = null // zaehler: Nummer des gezeichneten Bilds, setzt der Vermittler. Ohne ihn spielt nur das Lichtbuch, ohne Dropformen
    this.anlage = new Anlage({ bus, uhr }) // verschiedene Geräte: Strahlen, Wash, Muster, Prismen, Laser, Stäbe
    this.puls = puls622 ?? new Puls({ uhr }) // von Anfang an da, auch wenn der erste Raum ihn nicht braucht: spiel.js gibt ihm nur einmal den Kanal des Pults, und alle Räume danach nehmen diesen
    this.setzeRaum(raum, buch)
  }
  /** Volles Licht: Der Spieler hat es gewählt, und die Dropformen sind eingebaut. Sonst gilt überall das sanfte Licht mit Blitzschutz. */
  get voll() { return DROPFORMEN && this.zustand.sanft === false }
  setzeRaum(raum, buch) {
    // Der Drop hinter der Tür ist schon angekündigt. Nur die
    // späteren Einsätze der Lampen im alten Raum verfallen.
    if (this.raum && this.raum.name !== raum.name) {
      this.wartend = this.wartend.filter(e => e.moment)
      this.zustand.motiv = null
    }
    if (raum.name === 'gang') this.saalZiel = 1; else if (this.zustand.moment === 'aufbau' && this.zustand.raum === 'weg') this.saalZiel = .05; else if (this.zustand.moment === 'rast' && raum.name === this.zustand.raum) this.saalZiel = 1 // Vom Hof her: erst wenn der neue Raum steht, schimmert er durch
    this.zustand.tausch ??= { ab: -99, schlag: -99 } /* KissKat legt null ab, die anderen Räume lesen das Feld */
    this.zustand.charakter = null
    this.plattenlicht = this.mitCharakter && KLANG.has(raum.name) ? new Plattenlicht(this.puls) : null
    this.roehren = raum.name === 'trezor' ? raum.gruppen.map(g => !!g.name?.startsWith('blitz_')) : null
    this.anschlag207?.raum(raum)
    this.harmonie208 = aktiv208 ? farbregie208(raum) : null
    this.schlaglicht.raum(raum)
    this.raumzug?.raum(raum)
    this.dropregie?.raum(this, raum)
    this.handlicht = new Handlicht(raum)
    this.fuehrung = LICHTREGIE[raum.name]
    // Nach dem Hof kommt der Gang vier Schläge in denselben Aufbau hinein.
    const unterwegs = this.zustand.raum === 'weg' && this.zustand.moment === 'aufbau'
    if (!unterwegs) this.gegriffen = this.mitPlan = false
    this.zustand.handschluss = this.zustand.schlaglicht = false
    this.aus.schlaglicht = this.aus.staebe = this.aus.kante = this.aus.laser = null
    this.aus.halo = this.aus.pixel = this.aus.blitz = null
    this.aus.blendeHalten = false
    this.zustand.wirkung.clear()
    this.zustand.finger.fill(-99)
    this.zustand.elise287 = this.zeile287 = null
    this.zustand.hand.l = this.zustand.hand.r = -99
    this.paar289.aus()
    this.zustand.frei = false
    this.zustand.vier = null
    this.zustand.vierAufbau = this.zustand.getragen = false
    this.raum = raum; this.buch = buch; this.gruppen = raum.gruppen; this.aus.biss = 0; this.aus.decke = null // die LED-Decke setzt nur das Lichtbuch, das eine hat
    this.roh = new Float32Array(raum.gruppen.length * 3); this.aus.werte = new Float32Array(raum.gruppen.length * 3)
    this.aus.bodennebel = 0; this.ruhe = new Float32Array(raum.gruppen.length * 3); this.schutz = new Blitzschutz(raum.gruppen.map(g => ({ flaeche: g.flaeche ?? .1, seite: g.seite === 'l' || g.seite === 'r' ? g.seite : 'm' })))
    this.aus.strahler = (raum.strahler ?? []).map(() => ({ dreh: 0, neig: 0, staerke: 0, farbe: [1, 1, 1], kegel: 6 }))
    this.nah = Object.hasOwn(ORTE, raum.name) ? new Nahlicht(raum) : null
    this.beginn = null
    this.aus.nah = null
    this.zustand.schilder = raum.gruppen.map(() => ({ an: 0, zuletzt: -99 })); this.buch.beginne?.(this.zustand, this); this.antwort.raum(raum); this.dinge.raum(raum); this.drops.raum(raum, this.gruppen, buch?.drops); this.front = frontlicht(raum.name, this.gruppen); // Pro Raum steuert ein einziges Programm die Leuchten. Die Regie kann das Saalprogramm getrennt prüfen.
    const saal = this.saalwahl(raum.name) && hatSaallicht(raum.name)
    this.anlage.raum(raum, this.gruppen, saal)
    if (this.anlage.partitur) this.plattenlicht = new Plattenlicht(this.puls)
    this.aus.saal = null
    this.aussen = aussenlicht(raum)
    this.saallicht = this.mitCharakter && saal ? new Saallicht(this) : null
    // Nach Puls.bild steht das Deck am Ohr schon fest.
    // Auch die Prüfseite braucht keinen zweiten Kanal.
    if (this.saallicht) this.plattenlicht = new Plattenlicht({
      kanal: () => this.puls.aus,
      hole: id => this.puls.hole(id)
    })
  }
  #wort(f) {
    if (this.beginn) {
      this.beginn.worte++
      this.beginn.fertig = f
    } else if (this.zustand.moment === 'aufbau') this.nah?.wort(f)
  }
  #spaeter(schlag, fn, moment = false) {
    // Ein Motiv kommt meist schon in Schlagfolge. Bei Gleichstand zählt die Reihenfolge der Anmeldung.
    const w = this.wartend, e = { schlag, fn, moment }
    let i = w.length
    w.push(e)
    while (i > 0 && w[i - 1].schlag > schlag) {
      w[i] = w[i - 1]
      i--
    }
    w[i] = e
  }

  /** Ein Bild. t in Sekunden (Bildschirmzeit), nur für weiche Übergänge und den Blitzschutz. */
  bild(t, dt) {
    const s = this.uhr.schlagAmOhr(), z = this.zustand
    while (this.wartend.length && this.wartend[0].schlag <= s + 0.01) {
      // Das letzte Bild im Menü darf den Moment nicht bereits im
      // Toleranzfenster verbrauchen. Die Platte kann hier anhalten.
      const e = this.wartend[0]
      if (e.moment && e.schlag > s && (this.belegt?.() & RECHT.pause)) break
      this.wartend.shift().fn()
    }
    if (z.alsDropBis != null && s >= z.alsDropBis) { const schlag = z.alsDropBis; z.alsDropBis = null; Object.assign(z, { vorher: 'drop', moment: 'rollen', seit: schlag, fortschritt: 0 }); this.buch.moment?.(z, { nach: 'rollen', von: 'drop', schlag, raum: z.raum }, this) }
    this.saallicht?.vorher(this.aus)
    if (this.plattenlicht && !this.saallicht) {
      const C = this.plattenlicht.bild(z, s, dt, false)
      z.charakter = !this.anlage.partitur && z.sanft === false ? C : null
    }
    this.aus.schlaglicht = null
    z.handlicht = this.voll && !this.handlicht.schonen
    this.schlaglicht.vorher(this, s)
    this.anlage.partitur?.lies(z, s, this.plattenlicht, dt)
    const roh = this.roh; roh.fill(0)
    const setze = this.setze ??= (i, farbe, staerke) => { const o = i * 3, r = this.roh; r[o] += farbe[0] * staerke; r[o + 1] += farbe[1] * staerke; r[o + 2] += farbe[2] * staerke }
    const v = z.vier, seit = v ? s - v.ab : -1, getragen = seit >= AUS && seit < EINS
    z.getragen = getragen
    const mal = this.puls.mal
    const aussen = z.raum === 'weg' ? null : this.aussen
    if (this.aussen) this.aus.blendeHalten = false
    this.harmonie208?.beginn(z,s)
    this.aus.lampion321=false
    this.aus.hof328=null
    this.anlage.vorher(this.aus)
    if (getragen) {
      this.anlage.abend?.leer()
      this.buch.getragen(z, setze, this)
      this.puls.bild(s, z.moment)
      const p = this.puls.aus
      p.kick = p.bass = p.stimme = p.hihat = p.klatsche = 0
    } else {
      this.buch.bild(z, s, setze, this, t, dt)
      aussen?.merken(this)
      if (this.puls.mal === mal) this.puls.bild(s, z.moment)
      this.dropregie?.verteile(this, s)
      this.anlage.bild(z, s, dt, roh, this.aus, this)
      if (z.dropweg?.eins == null) this.raumzug?.bild(this, s, dt)
      this.inszenierung?.vorGlatt(this, s)
      this.buch.nachSzene?.(z, s, this, dt)
      if (!(z.handlicht && z.moment === 'aufbau')) this.antwort.bild(z, s, roh, this.aus)
      this.dinge.bild(z, s, roh)
      if (v) this.buch.haende(z, s, setze, this)
      aussen?.vorGlatt(this)
    }
    const zu = this.saalZiel, S = this.saal += (zu - this.saal) * (1 - Math.exp(-dt / (zu < this.saal ? (z.moment === 'halt' ? .06 : z.moment === 'rast' ? .45 : z.moment === 'aufbau' ? .5 : 1.1) : z.moment === 'drop' ? 1e-6 : z.moment === 'rast' ? 4 : 1.5)))
    if (S < .999) {
      const unterwegs = this.fort && z.raum === 'weg' // Wer geht, hat kein Pult vor sich. Ohne Bild vom Gang bleibt es als Anker stehen
      for (let i = 0; i < this.gruppen.length; i++) { const r = this.gruppen[i].rolle; if ((r === 'pult' || r === 'bildschirm') && !unterwegs) continue; for (let c = 0; c < 3; c++) roh[i * 3 + c] *= S }
      // Unterwegs ziehen Straßenlaternen über das Pult, alle zwölf Schläge eine
      if (!this.fort && z.raum === 'weg' && z.moment === 'gehen') { const p = ((s - z.seit) % 12) / 12, l = Math.max(0, Math.sin(p * Math.PI)) ** 3 * (1 - S); for (let i = 0; i < this.gruppen.length; i++) if (this.gruppen[i].rolle === 'pult') this.setze(i, [1, .52, .20], 1.1 * l) }
      for (const b of this.aus.strahler) b.staerke *= S; this.aus.kugel.an *= S; if (S < .5) this.aus.laser = this.aus.staebe = null
    }
    // Lampen haben Trägheit: Glühlicht träge, Neon flink. Beides verhindert harte Kanten von Bild zu Bild.
    const ruhe = this.ruhe, sofort = getragen || seit >= EINS && seit < EINS + 1
    if (sofort) {
      ruhe.set(roh)
    } else {
      const schlagartig = z.moment === 'drop' && s - z.letzterDrop < 1 // Im Drop geht alles im selben Augenblick auf, sonst sind es zwei Blitze kurz hintereinander
      const roehren = this.voll && z.trezorDunst != null ? this.roehren : null // Im weißen Trezor taktet das Buch die Röhre selbst, kein Nachlauf in der schwarzen Pause
      const kKurz = schlagartig || roehren ? 1 - Math.exp(-dt / 1e-6) : 0
      const kTrAuf = 1 - Math.exp(-dt / 0.09), kFlAuf = 1 - Math.exp(-dt / 0.018)
      const kTrAb = 1 - Math.exp(-dt / 0.22), kFlAb = 1 - Math.exp(-dt / 0.07)
      const gruppen = this.gruppen
      for (let i = 0, o = 0; i < gruppen.length; i++, o += 3) {
        const g = gruppen[i], kurz = roehren?.[i], traege = g.traege
        const kAuf = schlagartig || kurz ? kKurz : traege ? kTrAuf : kFlAuf
        // Einzelne Lampen klingen im Halt schneller aus. Der Anschlag bleibt unverändert.
        const kAb = kurz ? kKurz : z.moment === 'halt' && g.haltAb ? 1 - Math.exp(-dt / g.haltAb) : traege ? kTrAb : kFlAb
        const d0 = roh[o] - ruhe[o], d1 = roh[o + 1] - ruhe[o + 1], d2 = roh[o + 2] - ruhe[o + 2]
        ruhe[o] += d0 * (d0 > 0 ? kAuf : kAb)
        ruhe[o + 1] += d1 * (d1 > 0 ? kAuf : kAb)
        ruhe[o + 2] += d2 * (d2 > 0 ? kAuf : kAb)
      }
    }
    this.aus.werte.set(ruhe)
    this.anschlag207?.bild(z,s,dt,this.aus.werte,this.belegt?.()??0)
    if (!getragen && this.raum.name === 'kisskat') this.kisskatRechts?.nachGlatt?.(z, s, this.aus.werte)
    const nr = DROPFORMEN && this.zaehler ? this.zaehler() ?? this.nr++ : null
    if (!getragen && nr != null) this.drops.bild(z, s, this.aus, { nr })
    if (!getragen) this.anlage.stoss(z, s, this.aus, this.drops.e?.name)
    const schnitt = z.handlicht && z.handschluss
    if (!schnitt && this.voll && !z.frei && !this.anlage.lampe?.da) this.handlicht.bild(z, dt, this.aus.werte, S)
    this.kaesten197?.(dt, S)
    const rechte = this.belegt?.() ?? 0
    const h = this.anlage.handstrahl, form = this.drops.e?.name, g = this.anlage.gipfel
    const platz = rechte | (z.frei || getragen ? RECHT.moment : 0)
    const fuehrt = darf('handstrahl', platz | (z.moment === 'aufbau' ? RECHT.aufbau : 0)) &&
      h.fuehrt(z, s, g, form)
    const sperre = (fuehrt ? RECHT.handstrahl : 0) | (z.frei ? RECHT.moment : 0) | (schnitt ? RECHT.schlag : 0)
      | (rechte & (RECHT.wechsel | RECHT.pause))
    this.anlage.partitur?.toene(this.anlage, this.aus, z, this.drops.e && (z.moment === 'drop' || z.moment === 'rollen'))
    this.aus.nah = this.nah && darf('nah', sperre) ? this.nah.bild(this, s, dt) : null
    if (this.nah && !this.aus.nah && sperre) this.nah.aus()
    if (z.schlaglicht && darf('schlag', sperre)) this.schlaglicht.bild(this, s, nr)
    if (this.saallicht) {
      this.plattenlicht.bild(z, s, dt, false)
      // Ein getragener Moment und das freie Zuhören haben ihr eigenes Licht.
      if (getragen || z.frei) this.saallicht.davor = false
      else this.saallicht.bild(this, s, dt)
    }
    // Nach dem Strobo kommt der Saal in acht Takten zurück, und zwar in den Farben der Platte. Sonst spränge er am Ende um.
    if (!z.schlaglicht && this.schlaglicht.nach && darf('schlag', sperre)) this.schlaglicht.bild(this, s, nr)
    if (schnitt && !this.aus.schlaglicht?.an) {
      this.handlicht.halt(this.aus)
      this.aus.nebel = this.aus.bodennebel = 0
    }
    this.dropregie?.trage(this, s, dt)
    if (darf('leiter', platz) && !this.aus.schlaglicht && !this.anlage.lampe?.da)
      h.bild(z, s, dt, this.aus, g, form, schnitt, this.anlage.strahlen, this.inszenierung?.hauptbild)
    if (aussen && !getragen) aussen.ausgabe(this, s)
    this.harmonie208?.feld(this.aus)
    if (this.voll) this.schutz.sieh(this.aus.werte, t); else this.schutz.pruefe(this.aus.werte, t, dt)
    this.front?.bild(this, s, t, dt)
    for (let f = 0; f < 10; f++) this.aus.fader[f] = huelle(s - z.finger[f], 1.2)
    return this.aus
  }
}
export { klemm }


const versuch197 = new URLSearchParams(suchstand213 ?? '').get('kstreet197') === '1'

function kaesten197(L, bus, z) {
  const sperren = RECHT.pause | RECHT.wechsel | RECHT.messung | RECHT.takt |
    RECHT.handruhe | RECHT.moment | RECHT.schlag | RECHT.leiter
  const weich = x => { x = klemm(x); return x*x*(3-2*x) }
  const namen = ['schild_schluessel', 'schild_nudeln']
  const pegel = [0, 0]
  let pause = false, quelle = null, finger = -1, alter = 0
  function aus() {
    quelle = null
    pegel[0] = pegel[1] = 0
  }
  function frei() {
    return L.raum?.name === 'kstreet' && z.raum === 'kstreet' &&
      z.moment === 'aufbau' && z.sanft === false && L.voll && L.gegriffen &&
      !pause && !L.beginn && !z.handschluss && !z.ruht && !z.frei &&
      !z.getragen && !z.vier && !z.gipfel && !z.gross && !z.schlaglicht &&
      !L.schlaglicht?.nach && !L.anlage?.lampe?.da && !L.inszenierung?.hauptbild &&
      L.aus.blitz == null && !L.drops?.e?.strobo && !(L.belegt?.() & sperren)
  }
  bus.hoere('moment', aus)
  bus.hoere('pause', () => { pause = true; aus() })
  bus.hoere('weiter', () => { pause = false; aus() })
  bus.hoere('taste', e => {
    if (e.hand !== 'r' || (e.finger !== 6 && e.finger !== 7) ||
        e.richtig !== true || e.still || e.repeat || e.geschenkt || e.maustaste ||
        e.code === 'Enter' || e.code === 'NumpadEnter' || !frei()) return
    const h = L.handlicht
    if (quelle !== h) aus()
    quelle = h
    finger = e.finger - 6
    alter = 0
  })
  return (dt, saal) => {
    if (!quelle) return
    if (L.handlicht !== quelle || !frei() || !z.handlicht || !(dt >= 0 && dt < .25)) return aus()
    alter += dt
    if (alter >= .72) return aus()
    // Ein gemeinsamer Strom für beide Schilder. Ein Fingerwechsel überblendet.
    const ziel = 1 - weich((alter - .08) / .205)
    const folge = 1 - Math.exp(-dt / .071)
    const kraft = saal * (1 - weich((z.fortschritt - .86) / .14))
    const rgb = L.aus.werte
    for (let j = 0; j < 2; j++) {
      pegel[j] += ((j === finger ? ziel : 0) - pegel[j]) * folge
      if (!(pegel[j] > 0)) continue
      const i = quelle.finger[6+j], g = quelle.gruppen[i]
      if (!g?.kasten || g.name !== namen[j] || g.seite !== 'r') continue
      const o = 3*i, hell = Math.max(rgb[o], rgb[o+1], rgb[o+2])
      if (!(hell > .0001 && hell < .155)) continue
      // Nur das ungenutzte Budget des Handlichts. Niemals das Endbild hochziehen.
      const rest = Math.min(.025, quelle.deckel[i]) - quelle.ist[i]
      const hub = .56 * rest * pegel[j] * kraft * (1 - weich((hell - .045) / .110))
      if (!(hub > 0)) continue
      const k = 1 + hub / hell
      rgb[o] *= k
      rgb[o+1] *= k
      rgb[o+2] *= k
    }
  }
}

function spieleLicht207(menue,recht){
  const q=new URLSearchParams(suchstand213??'')
  const werte=q.getAll('anschlag207')
  if(!(werte.length===0?menue:werte.length===1&&werte[0]==='1'))return null
  // Links und rechts bilden die Enden des Weges. Bei drei oder mehr Stationen
  // wandert ein Teil des Gewichts langsam von dort in die Tiefe.
  // Hub in linearen Lampenwerten, Ausklang in Sekunden, Bewegung in rad/s.
  const buch={
    barn:       [.130,.59,2.1,'lichterkette_2 lampions lichterkette_1'],
    'elise-indoor': [.144,.39,3.8,'blau_links_a violett_links violett_rechts blau_rechts_a'],
    'elise-yard':   [.132,.66,1.9,'laub_kastanie wand_links_1 wand_rechts_1 laub_ahorn'],
    waterbridge:    [.078,.56,1.8,'bar spots'],
    globe:       [.130,.43,3.6,'staebe_1 staebe_3 staebe_4 staebe_6'],
    trezor:       [.096,.61,1.6,'blau_punkte'],
    rombus:        [.138,.38,3.1,'boxen_links traeger_1 traeger_2 traeger_3 boxen_rechts'],
    housegarden: [.164,.63,2.0,'pflanzen_links lichterkette_2 lichterkette_1 pflanzen_rechts'],
    kstreet:       [.159,.51,2.6,'fenster_links lampions fenster_rechts'],
    kisskat:       [.137,.47,3.2,'lauf_1 lauf_2 lauf_3'],
    berghall:     [.106,.53,2.3,'nischen treppe bar'],
    sunrise:  [.126,.68,1.7,'rohr_1 isolator regal rohr_2']
  }
  const tabu=recht.pause|recht.wechsel|recht.handruhe|recht.moment
  let name,weg,platz,zeit,fluss,licht,seite,ziel,bogen
  function leere(){
    zeit=10
    fluss=licht=seite=ziel=bogen=0
  }
  function raum(r){
    leere()
    name=r.name
    weg=Object.hasOwn(buch,name)?buch[name]:null
    if(!weg)return
    platz=weg[3].split(' ').map(n=>3*r.gruppen.findIndex(g=>g.name===n))
    if(platz.some(o=>o<0))weg=null
  }
  function still(z){
    return z.raum!==name||z.ruht||z.frei||z.getragen||z.vier||z.gross||z.gipfel||z.handschluss||
      z.schlaglicht||z.moment==='halt'||z.moment==='gehen'||z.moment==='rast'||z.moment==='ausklang'||
      z.moment==='einlass'||name==='waterbridge'&&z.wasserruhe
  }
  function taste(e,z){
    if(!weg||!e.richtig||e.still||e.geschenkt||e.repeat||still(z)||
       (e.hand!=='l'&&e.hand!=='r'))return
    const hand=e.hand==='l'?-1:1
    if(zeit>.9)seite=hand
    // Ein Bündel zwischen zwei Bildern wirkt wie eine Taste, nicht wie ein Blitz.
    if(zeit>=.055&&zeit<.62)fluss+=(1-fluss)*.46*Math.min(1,(.62-zeit)/.32)
    ziel=hand
    zeit=0
  }
  function bild(z,s,dt,w,belegt){
    if(!weg||zeit>=10)return
    if(still(z)||belegt&tabu||!(dt>=0)||dt>.32){leere();return}
    const m=z.moment
    if((m==='drop'||m==='rollen')&&s-z.letzterDrop<8){leere();return}
    if(dt===0)return
    const d=Math.min(dt,.05),sanft=z.sanft!==false
    // Einzeltaste mit ruhigem Anstieg. Der Fluss ändert vor allem den Ort des
    // Schwerpunkts. Weitere Treffer erhöhen nie die Obergrenze.
    const huelle=zeit<=.12?1:Math.exp(-(((zeit-.12)/weg[1])**2))
    licht+=(huelle-licht)*(1-Math.exp(-d/(huelle>licht?(sanft ? .095:.066):.17)))
    seite+=(ziel-seite)*(1-Math.exp(-d/.23))
    fluss*=Math.exp(-d/.75)
    bogen+=weg[2]*d*(.36+fluss)*(sanft ? .82:1)
    zeit+=dt
    if(zeit>1.5&&licht<.0005){leere();return}
    let anteil=1
    if(m==='aufbau')anteil=z.handlicht?0:Math.max(0,1-z.fortschritt*1.35)
    if(m==='drop'||m==='rollen')anteil=.42*Math.min(1,(s-z.letzterDrop-8)/4)
    if(!(anteil>0))return
    const kraft=licht*anteil*(sanft ? .68:1)
    const lauf=Math.sin(bogen)*fluss
    const mitte=seite*(.86-.65*fluss)+.81*lauf
    for(let i=0;i<platz.length;i++){
      const o=platz[i],r=w[o],g=w[o+1],b=w[o+2],an=Math.max(r,g,b)
      // Keine neue Schicht anwerfen. Keine rote Fläche aufhellen.
      if(!(an>0))continue
      const rot=Math.min(1,Math.max(0,(2.6*Math.max(g,b)-r)/an))
      if(!rot)continue
      const x=platz.length===1?0:2*i/(platz.length-1)-1
      const mal=platz.length===1 ? .83+.14*lauf:.24+.76/(1+3.4*(mitte-x)**2)
      const plus=rot*kraft*mal*Math.min(name==='elise-yard'?2:.5,weg[0]/(.075+an))
      w[o]=r*(1+plus);w[o+1]=g*(1+plus);w[o+2]=b*(1+plus)
    }
  }
  return {raum,taste,bild,leere}
}

function farbregie208(raum) {
  // Warmes Licht, farbige Mitte, Tiefe, heller Übergang. Lineare Lampenfarben.
  const paletten = {
    barn:        [[1,.58,.23],[1,.38,.38],[.38,.48,1],[1,.78,.62]],
    'elise-yard':    [[1,.59,.22],[1,.32,.49],[.15,.42,1],[.52,.83,1]],
    'elise-indoor':  [[1,.43,.09],[.89,.19,.52],[.29,.17,1],[.59,.55,1]],
    kstreet:        [[1,.51,.13],[1,.23,.49],[.34,.22,1],[.86,.55,.72]],
    housegarden:  [[1,.64,.24],[.98,.33,.50],[.14,.58,1],[.55,.86,1]],
    kisskat:        [[1,.44,.28],[1,.14,.56],[.42,.12,1],[.64,.48,1]],
    rombus:         [[1,.52,.25],[.76,.36,.78],[.16,.33,1],[.47,.72,1]],
    berghall:      [[1,.53,.27],[.67,.42,.71],[.22,.39,1],[.56,.74,1]],
    waterbridge:     [[1,.45,.17],[.91,.24,.46],[.09,.32,1],[.26,.79,1]],
    trezor:        [[1,.48,.30],[.66,.35,.72],[.12,.25,1],[.56,.73,1]],
    globe:        [[1,.54,.24],[.95,.25,.49],[.23,.33,1],[.39,.74,1]],
    sunrise:   [[1,.55,.17],[1,.34,.43],[.38,.34,1],[1,.71,.64]]
  }
  const id = raum.name
  if (!Object.hasOwn(paletten,id)) return null
  const p = paletten[id], dauer = ['barn','elise-yard','rombus','sunrise'].includes(id) ? 64 : 32
  const stellen = []
  for (let i=0;i<raum.gruppen.length;i++) {
    const g=raum.gruppen[i]
    if (/^(pult|tafel|bildschirm|notausgang|arbeit|himmel|sonne|aussen|blitz_|rot_|feuer|platz_|led_b\d|led_sicht)/.test(g.name) ||
        /^(pult|tafel|sonne|himmel|arbeit)$/.test(g.rolle)) continue
    stellen.push(3*i)
  }
  // Keine Änderung an den Originalfarben aus den Büchern, auch wenn sie von mehreren Lampen geteilt werden.
  const lampen=[], koepfe=[], kugel=[], laser=[], staebe=[], decke=[], wort=[], kopien=[], temp=[0,0,0]
  let s=0, bis=-Infinity, last=-Infinity, anker=0, ziel=0, ruhe=false
  function beginn(z,schlag) {
    // Ein Stab hält unter Umständen seine frühere Farbe über mehrere Bilder.
    for(const k of kopien) if(k && k.geraet.farbe===k.aus)k.geraet.farbe=k.vor
    const ds=schlag-last
    if(ds<0 || ds>4){
      for(const liste of [lampen,koepfe,kugel,laser,staebe,decke,wort])liste.length=0
      bis=-Infinity;anker=ziel=0
    } else anker+=(ziel-anker)*Math.min(1,ds/3)
    s=last=schlag
    // Beim Pausieren keine Rückschaltung auf die ungefilterten Lampen.
    ruhe=!!(z.schlaglicht || z.getragen || z.wasserruhe)
  }
  // Die Farbe bekommt Zeit, die Hüllkurve bleibt beim Instrument.
  function setze(w,o,liste,i) {
    const r=w[o],g=w[o+1],b=w[o+2], h=Math.max(r,g,b), tief=Math.min(r,g,b)
    if(!(h>1e-7))return
    if(tief>=.48*h || Math.max(g,b)<.4*r){
      // Nach Weiß oder einer fest inszenierten roten Röhre keine alte Farbe zurückholen.
      if(liste[i])liste[i].s=-Infinity
      return
    }
    const rot=r/h, gruen=g/h, blau=b/h
    const gruenlich=gruen>=.92
    const ton=gruenlich ? 3 : rot>blau && blau<.52 ? 0 : rot>=.55 && blau>=.52 ? 1 : 2
    const f=p[ton]
    const teil=gruenlich ? 1 : (.42+.12*(ton===2?anker:-anker))*Math.min(1,(.48-tief/h)*7)
    let R=rot+(f[0]-rot)*teil, G=gruen+(f[1]-gruen)*teil, B=blau+(f[2]-blau)*teil
    // Weit auseinander liegende Quellen treffen sich über helles, gebrochenes Licht.
    let a=liste[i]
    if(!a)a=liste[i]={r:R,g:G,b:B,s:-Infinity}
    const ds=s-a.s
    if(ds>=0 && ds<=4) {
      const weg=Math.max(Math.abs(R-a.r),Math.abs(G-a.g),Math.abs(B-a.b))
      const q=weg>.00001 ? Math.min(1,ds*.56/weg) : 1
      R=a.r+(R-a.r)*q; G=a.g+(G-a.g)*q; B=a.b+(B-a.b)*q
    }
    a.r=R; a.g=G; a.b=B; a.s=s
    // Auch beim Kreuzen von Gold und Blau keine grüne Spitze und kein neues sattes Rot.
    G=Math.min(G,Math.max(R,B))
    if(Math.max(G,B)<.42*R)G=.42*R
    const y=.2126*r+.7152*g+.0722*b
    const k=Math.min(h/Math.max(R,G,B),y/(.2126*R+.7152*G+.0722*B))
    w[o]=R*k;w[o+1]=G*k;w[o+2]=B*k
  }
  function feld(aus) {
    ruhe=ruhe||!!aus.schlaglicht
    if(ruhe)return
    const w=aus.werte
    // Eine neue Grundtendenz wird frühestens nach einer Phrase vom Buch übernommen.
    // Es gibt keinen Wechsel ohne eine tatsächliche neue Lichtstimmung.
    if(s>=bis){
      let warm=0,kalt=0
      for(const i of stellen){warm+=w[i];kalt+=w[i+2]}
      if(warm+kalt>.01){
        if(warm>1.3*kalt)ziel=1
        else if(kalt>1.3*warm)ziel=-1
        bis=s+dauer
      }
    }
    for(const i of stellen)setze(w,i,lampen,i)
  }
  function sonder(aus,reihe) {
    if(ruhe)return
    if(aus.laser)for(let i=0;i<aus.laser.length;i++)setze(aus.laser[i].farbe,0,laser,i)
    for(let i=0;i<reihe.length;i++){
      const g=reihe[i]
      if(!g.farbe || !(g.glut>0))continue
      const k=kopien[i]??={aus:[0,0,0]}
      k.geraet=g;k.vor=g.farbe
      for(let j=0;j<3;j++)k.aus[j]=g.farbe[j]
      setze(k.aus,0,staebe,i)
      g.farbe=k.aus
    }
  }
  function motoren(liste,speicher){
    for(let i=0;i<liste.length;i++){
      const c=liste[i].colour
      temp[0]=c.x;temp[1]=c.y;temp[2]=c.z
      setze(temp,0,speicher,i)
      c.set(temp[0],temp[1],temp[2])
    }
  }
  const wasser=Array.from({length:4},()=>[0,0,0])
  function spree(welt) {
    if(ruhe)return welt
    for(let i=0;i<4;i++){
      for(let j=0;j<3;j++)wasser[i][j]=welt[i][j]
      setze(wasser[i],0,decke,i)
    }
    return wasser
  }
  return {beginn,feld,sonder,spree,
    strahl(h,k){if(!ruhe){motoren(h,koepfe);motoren(k,kugel)}},
    neon(c){if(ruhe)return c;const v=c.slice();setze(v,0,wort,0);return v}
  }
}

function einlass289(licht,recht){
  const z=licht.zustand
  const sperren=recht.pause|recht.wechsel|recht.takt|recht.handruhe|recht.moment|recht.schlag|recht.leiter
  let zeile=null
  const hand={l:null,r:null}
  let schluss305=null
  const aus=()=>{hand.l=hand.r=hand.rest305=schluss305=hand.akt321=null}
  function frei(s){
    if(z.moment!=='einlass'||(z.raum!=='housegarden'&&z.raum!=='kstreet')||
       licht.raum?.name!==z.raum||z.ruht||z.frei||z.gipfel||z.vier||z.getragen||
       z.handschluss||z.schlaglicht||licht.beginn||licht.fort||licht.saalZiel<.98||
       (s>=z.tausch?.ab&&s<z.tausch.schlag))return false
    const belegt=licht.belegt?.()??0
    return !(belegt&sperren)&&(!(belegt&recht.messung)||zeile?.barnRueckkehr===true||!!hand.rest305)
  }
  licht.bus.hoere('zeile-neu',w=>{
    const alt=zeile
    zeile=w
    if(hand.rest305)aus()
    const ende=schluss305
    schluss305=null
    if(ende&&ende.zeile===alt&&w&&!w.klopfen&&!w.grundkurs&&!w.fingerprobe&&
       !w.gemischt&&!w.wahl&&!w.oder&&!w.barnRueckkehr&&
       (w.probe===true||w.art==='soundcheck')&&(!w.moment||w.moment==='einlass')){
      hand.rest305={ab:ende.ab,pegel:.12+.3*z.fortschritt}
      return
    }
    hand.akt321=null
    if(!w||w.klopfen||w.probe||w.fingerprobe||w.gemischt||w.messen&&!w.barnRueckkehr)aus()
  })
  licht.bus.hoere('pause',aus)
  function taste(e,s){
    if(!frei(s)){aus();return}
    if(hand.rest305)return
    schluss305=null
    const h=e.hand
    if(h!=='l'&&h!=='r')return
    const selbst=e.eigen213===true&&e.richtig===true&&!e.still&&!e.geschenkt&&!e.repeat&&
      !e.maustaste&&e.code!=='Enter'&&e.code!=='NumpadEnter'&&
      Number.isInteger(e.finger)&&e.finger>=0&&e.finger<=9&&(e.finger<5?'l':'r')===h
    hand[h]=selbst&&zeile&&!zeile.klopfen&&!zeile.probe&&!zeile.fingerprobe&&!zeile.gemischt&&
      (!zeile.messen||zeile.barnRueckkehr===true)&&e.zeichen===zeile.text?.[e.pos]&&
      e.soll===e.zeichen&&e.neu===e.pos+1?s:null
    if(z.raum==='kstreet'){
      const frisch=hand.akt321==null||s<hand.akt321||s-hand.akt321>=1.1
      if(frisch||h!==hand.fuehrt330){
        von359=frisch?(h==='l'?-1:1):seite359(s)
        ab359=s
      }
    }
    hand.fuehrt330=h
    hand.akt321=hand[h]===s&&z.raum==='kstreet'&&(zeile.art==='zeile'||zeile.art==null&&!zeile.messen)&&
      !zeile.oder&&!zeile.wahl&&!zeile.grundkurs&&!zeile.trezor&&!zeile.daumenfolge&&
      !zeile.geschenkt?.includes(e.pos)&&(!zeile.moment||zeile.moment==='einlass')?s:null
    if(hand[h]===s&&zeile.barnRueckkehr===true&&zeile.art==='zeile'&&zeile.messen===true&&
       zeile.moment==='einlass'&&!zeile.grundkurs&&!zeile.wahl&&!zeile.oder&&
       !zeile.geschenkt?.includes(e.pos)&&e.neu===zeile.text.length)schluss305={zeile,ab:s}
  }
  function bild(s){
    if(hand.l===null&&hand.r===null)return null
    if(!frei(s)){aus();return null}
    if(hand.rest305){
      if(s<hand.rest305.ab||s-hand.rest305.ab>=5){aus();return null}
      return hand
    }
    for(const h of ['l','r']){
      const t=hand[h]
      if(t!==null&&(t!==z.hand[h]||t<z.seit||s<t))hand[h]=null
    }
    return hand
  }
  let von359=0,ab359=0
  function seite359(s){
    const a=Math.max(0,Math.min(1,(s-ab359)/.24))
    const ziel=hand.fuehrt330==='l'?-1:1
    return von359+(ziel-von359)*a*a*(3-2*a)
  }
  return {taste,bild,aus,seite359}
}

function weg307(s,e){
 if(!e||!Number.isFinite(s)||!Number.isFinite(e.ab))return 0
 const t=s-e.ab
 if(!(t>=0&&t<1.46))return 0
 const folge=e.ab-e.vor
 if(!(folge>=0&&folge<1.46))return 0
 const von=e.von307||0
 const an=Math.min(1,t/.58),ab=Math.min(1,Math.max(0,(t-.67)/.79))
 return (von+(1-von)*an*an*(3-2*an))*(1-ab*ab*(3-2*ab))
}

function stand308(s,e,sanft){
 const t=s-e.ab,alt=s-e.vor
 const f=x=>{const a=Math.min(1,Math.max(0,x/(sanft?.245:.155))),b=Math.max(0,Math.min(1,(x-.28)/1.18));return a*(2-a)*(1-b*b*(3-2*b))}
 const hub=f(t),spur=f(alt),wert=Math.min(1.19,Math.max(hub,spur)+.19*hub*spur)
 const a=Math.min(1,t/(sanft?.245:.155)),b=(1-a)*(1-a)
 const hell=e.start308&&a<1?e.start308.hell+(wert-e.start308.hell)*a*(2-a):wert
 return {hell,seite:(e.start308?.seite??0)*b+(e.hand==='l'?-1:1)*.056*hub}
}

function dach345(z,g,s){
 const e=z.elise287,r=e?.rahmen345
 if(z.moment!=='einlass'||e?.raum!=='elise-indoor'||!r||!(g.nr>=0&&g.nr<5))return 0
 const t=s-r.ab
 if(!(t>=0&&t<1.7))return 0
 const x=Math.min(1,t/.28),u=Math.max(0,(t-.28)/1.42)
 const a=x*x*(3-2*x),d=1-u*u*(3-2*u)
 const nr=r.nr<=4?r.nr:8-r.nr
 return ((r.vor[g.nr]||0)*(1-a)+(g.nr===nr?a:0))*d
}
function schritt345(z,s){
 const alt=z.elise287?.rahmen345
 const folgt=alt&&s>=alt.ab&&s<alt.ab+1.7
 const vor=alt?.vor??new Float32Array(5)
 if(folgt)for(let i=0;i<5;i++)vor[i]=dach345(z,{nr:i},s)
 else vor.fill(0)
 return {nr:folgt?(alt.nr+1)%8:0,ab:s,vor}
}
