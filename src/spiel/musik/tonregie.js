import {suchstand213} from "../../einstellungen.js"
/**
 * Übersetzt die Dramaturgie in Griffe am Mischpult. Hört auf 'moment', 'fortschritt', 'wirkung', 'taste', 'pause'.
 * Hier steht, WAS der DJ tut. Wie ein Regler sich bewegt, weiß der Mischer.
 */
import { lebt } from '../kern/leben.js'
import { AUS, EINS } from '../kern/vier.js'
import { GESANG } from '../kern/vierplatte.js'
import { rolle } from './motiv.js'
import { Gehoertes } from './gehoertes.js'
import { auflegen, uebernimm, loese, barBereit } from './auslauf.js'
import { FREI } from '../kern/plattenende.js'
import { letzterTon } from './letzterton.js'
import { eigenerBass } from '../kern/boegen.js'
import { handaufbau, handplan } from '../kern/handaufbau.js'
import { Handpult } from './handpult.js'
import { Landung } from './landung.js'
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const misch = (a, b, x) => a + (b - a) * x
const hz = (a, b, x) => a * (b / a) ** klemm(x)

/** Wie viel die Musik je Moment hergibt, in Dezibel, und über wie viele Schläge der Wechsel geht. */
const KRAFT = { einlass: [-2.5, 0], ankommen: [-2.5, 0], groove: [-2.5, 8], klein: [-2, 2], break: [0, 2], aufbau: [0, 0], halt: [0, 0], drop: [0, 0], rollen: [0, 0], uebergang: [-2, 16], gehen: [0, 8], rast: [0, 0] }
/** Dezibel mehr Bauch auf der Eins nach dem Drop, siehe #wucht */
const WUCHT = 3.5
/** In den ersten vier Takten nach dem Drop steht das Schlagzeug so viele Dezibel vor und der Bass so viele zurück. Ein Ausweichen des Basses auf jeden Kick bringt nichts, das haben 30 von 31 Platten schon in sich (gemessen). */
const VOR = 2
/** Die Filter gehen vor der Eins auf, in der Stille: Sonst liegt der Anfang der Kick noch hinter dem Hochpass. In Schlägen, etwa 6 ms. */
const VORAB = .0125
/** Takte vor dem Ende einer Platte, ab denen das Netz in tick() greift. Die Regeln darüber lassen immer mehr übrig */
const NETZ = 4
// Ein stiller Dateirand gehört nicht zur Reserve für einen offenen Satz.
// Nur den durchgehend leisen Schluss abziehen, nie einen Break im Stück.
const raender = new WeakMap()
function spielende(s) {
  if (raender.has(s)) return raender.get(s)
  const p = s.pegelJeTakt, namen = ['schlagzeug', 'bass', 'rest']
  if (p?.stimme || s.puffer?.stimme || s.dateien?.stimme) namen.push('stimme')
  if (!Number.isInteger(s.takte) || !namen.every(n => p?.[n]?.length === s.takte)) return s.takte
  let ende = s.takte
  while (ende && namen.every(n => Number.isFinite(p[n][ende - 1]) && p[n][ende - 1] < -55)) ende--
  if (ende < (s.groove ?? s.einstieg ?? 0) + 16) ende = s.takte
  raender.set(s, ende)
  return ende
}
const FLUSS = new Set(['ankommen', 'groove', 'klein', 'break', 'aufbau', 'halt', 'drop', 'rollen', 'uebergang'])
const KICKLOS = 320, LANDUNG = 2.5 // Dezibel mehr Bauch, wenn Bass oder Kick nach einem Schlag Lücke zurückkommt, danach acht Schläge lang wieder weg
/**
 * Wie eine Platte die andere ablöst. 'fest': Kick und Bass der alten tragen bis einen Schlag vor der Eins, darüber liegen schon Mitten und Höhen der neuen, dann ein Schlag Luft und der neue Bass. 'schwebend': die alte dünnt aus und fällt mit dem letzten Buchstaben ins Echo.
 * Gemessen am 26.12. an sieben Übergängen: Schwebend fehlt der Bauch (unter 110 Hz) 14 bis 16 Schläge lang, über sieben Sekunden. Da bleibt die Tanzfläche stehen.
 */
const NAHT = 'fest'
/** Ein DJ zieht Platten ein paar Prozent hoch oder herunter. spieltempo steht im Katalog, wenn es vom Original abweicht. */
const tempo = s => s.spieltempo ?? s.bpm
const dB = x => 10 ** (x / 20), energie = l => 10 * Math.log10(l.reduce((a, x) => a + 10 ** (x / 10), 0) + 1e-12)
const mittel = (a, von, n) => { const l = a.slice(von, von + n); return l.length ? energie(l) - 10 * Math.log10(l.length) : -60 }

/** Der erste Schlag im Raster von `ab` aus, der nicht vor `ziel` liegt. Gerechnet statt hochgezählt: Mit einem unendlichen Wert endete das Zählen nie. null: Es gibt keinen. */
export const imRaster = (ab, ziel, n = 16) => { const s = ab + Math.max(0, Math.ceil((ziel - ab) / n)) * n; return Number.isFinite(s) ? s : null }

/** Takte, in denen eine Stimme singt oder lacht, [von, bis). Keine kurze Schleife schneidet hinein: Das halbe Lachen im Kreis störte in beiden Hörproben über zehn Minuten am meisten. Nach Gehör bestimmt, prav und purgatory wahrscheinlich. Frei durchlaufen dürfen die Takte. */
 
const gesungen = (s, takt, laenge) => { const g = GESANG[s?.id]; return !!g && takt < g[1] && takt + laenge > g[0] }

/** Auch ohne passende Katalogstelle keine Stimme zerschneiden. Alle markierten Stellen haben davor mindestens sechzehn Takte Platz. */
const ohneGesang = (s, takt, laenge) => gesungen(s, takt, laenge) ? Math.floor((GESANG[s.id][0] - laenge) / 4) * 4 : takt

/** Die Stelle, die am Feuer herüberklingt und hinter der Tür läuft. */
export const tuerTakt = s => ohneGesang(s, s.groove ?? 0, 8)

/** Genannte Leute antworten selbst, in musik/menge.js. */
const LEUTE = new Set(['reden', 'lachen', 'pfiffe', 'rufe', 'raunen', 'klatschen', 'jubel']), LAEUFT = new Set(['ankommen', 'groove', 'rollen', 'ausklang'])

/** Schalter für die ruhige Fassung. Der Katalog nennt die Stellen mit beiden Füßen am Boden. */
export const ATEM = true
const bogen = (x, a, b) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t) }

/** Die Platte bestimmt die Reihenfolge. Wo der Bass in der Trommel steckt, lässt er sich nicht gesondert zurückholen. */
export function rueckkehr(s, takt, letzte) {
  const p = s.pegelJeTakt, bass = eigenerBass(s), laut = n => p?.[n]?.length ? mittel(p[n], takt, 8) : -60
  const rest = laut('rest') - laut('schlagzeug'), tief = laut('bass') - laut('schlagzeug')
  const reihe = bass && tief > -10 ? ['boden', 'nah', 'offen'] : rest > -11 ? ['nah', 'offen', 'boden'] : ['offen', 'nah', 'boden']
  return reihe.find(n => n !== letzte && (n !== 'boden' || bass))
}

/** Ein Stück am Stück lassen. Die ersten vier Takte müssen tragen, eine kurze Schleife darf keine Stimme treffen.
 * Kein freier Platz voraus: erst hinter der laufenden Stelle, dann in den gemessenen Strecken suchen. */
export function atemStelle(s, hier, meide) {
  const p = s.pegelJeTakt?.schlagzeug, ende = s.takte - 4
  if (!p?.length || !Number.isFinite(hier) || !Number.isFinite(ende)) return null
  const voll = mittel(p, s.groove ?? 0, 16), grenze = Math.min(ende, p.length)
  const suche = (t, max) => {
    if (!Number.isInteger(t) || t < 0 || t + 4 > grenze) return null
    let n = 0
    for (; n < max && t + n + 4 <= grenze; n += 4) {
      if (gesungen(s, t + n, 4) || mittel(p, t + n, 4) < voll - 5) break
      if (p.slice(t + n, t + n + 4).some(x => x < voll - 9)) break
    }
    return n ? { takt: t, laenge: n >= 16 ? 16 : n >= 8 ? 8 : 4 } : null
  }
  const jetzt = suche(hier, 16)
  // Die Nadel bleibt, wo sie ist. Auch der Teil hinter uns kann in die Schleife, die erste Runde hört man nur ihren Schluss.
  if (jetzt && jetzt.laenge < 16) {
    for (const n of [4, 8, 12]) {
      const v = suche(hier - n, 16)
      if (v?.laenge === 16 && v.takt !== meide) return v
    }
  }
  if (jetzt && (jetzt.laenge >= 8 || hier !== meide)) return jetzt
  const orte = [hier - 4, hier - 8, ...(s.bassstrecken ?? []).map(b => b.takt), s.groove, ...(s.schleifen ?? []).filter(l => l.art === 'groove').map(l => l.takt)]
  const frei = orte.filter(t => t !== meide && t >= 0 && t % 4 === 0).map(t => suche(t, 16)).filter(Boolean)
  return frei.find(x => x.laenge >= 8) ?? jetzt ?? frei[0] ?? null
}

/** Hat ein deutlicher eigener Einsatz mindestens acht Takte Trommeln und eine ganze Phrase vor sich, darf er vor dem lautesten Teil landen. */
export function einsatzTakt(s) {
  if (s.drops?.some(x => x.takt === s.hoehepunkt && x.staerke >= .6)) return s.hoehepunkt
  const d = s.drops?.find(x => x.staerke >= .75 && x.takt % 4 === 0 && x.takt + 16 <= (s.ausstieg ?? s.takte) && !gesungen(s, x.takt, 8))
  const p = s.pegelJeTakt?.schlagzeug
  if (!d || !p?.length || d.takt + 8 > p.length) return s.hoehepunkt
  const voll = mittel(p, s.groove ?? 0, 16)
  return mittel(p, d.takt, 8) >= voll - 4 && p[d.takt] >= voll - 6 ? d.takt : s.hoehepunkt
}

/** Übergänge. Das Ohr hört die Tonart bei der Geschwindigkeit der anderen Platte. Relative Dur- und Molltonarten teilen den Quintenzirkel. */
export const NAHTLOS = true
export function paarung(a, b) {
  const schnell = Math.abs(Math.log2(tempo(a) / tempo(b))) > Math.log2(1.055)
  if (schnell || a.id === b.id || !a.bpm || !b.bpm) return 'kurz'
  const sicher = s => s.tonart?.sicher >= .14 && Number.isFinite(s.tonart.grund)
  if (sicher(a) && sicher(b)) {
    const grund = s => s.tonart.grund + (s.tonart.cent ?? 0) / 100 + (s.tonart.moll ? 3 : 0)
    const abstand = grund(b) - grund(a) + 12 * Math.log2(a.bpm / b.bpm)
    if ([0, 5, 7].some(i => Math.abs(abstand - i - Math.round((abstand - i) / 12) * 12) <= .34)) return 'offen'
  }
  return 'trommeln'
}

/** Die Hände entscheiden, wann die Eins kommt. Dahinter mindestens vier Takte Nachlauf. Nur Schlagzeug und, bei passender Tonart, die alte Farbe.
 * Über lange Pausen hinaus niemals eine zweite Bassspur aufziehen. */
export function nachlauf(art, takte) {
  if (art === 'kurz') return 8
  const ziel = takte < 24 ? 32 : takte < 36 ? 48 : 64
  return klemm(ziel - Math.ceil(takte / 4) * 4, 4, 28)
}

/** Schutz der Eins. Nur wenn die Platte sonst wirklich auf der Eins tritt und gerade dieser Takt aussetzt,
 * nehmen wir den gleichen Platz vier Takte weiter. Gebrochene Rhythmen bleiben gebrochen. Kein fremder Schlag. */
export function ersteEins(s, takt, karte) {
  const p = s.pegelJeTakt?.schlagzeug
  if (!p?.length || !Number.isInteger(takt)) return takt
  const voll = mittel(p, s.groove ?? 0, 16)
  const tritt = t => karte?.muster?.[karte.takte?.[t]]?.[0]
  if (p[takt] >= voll - 8 && tritt(takt) !== '0') return takt
  if (p[takt] >= voll - 8 && ![1, 2, 3].every(n => Number(tritt(takt + n)) > 0)) return takt
  for (const n of [4, 1, 8]) {
    const t = takt + n
    if (t + 8 <= s.takte && !gesungen(s, t, 4) && p[t] >= voll - 5 && tritt(t) !== '0') return t
  }
  return takt
}

export class TonRegie {
  /** @param {{bus, uhr, mischer, folge:()=>object|null, klang?:{spiele:(name, schlag, o)=>void}}} o folge() liefert das nächste geladene Stück (Katalogeintrag plus puffer) */
  constructor({ bus, uhr, mischer, folge, klang, steigung, zugabe, atem = ATEM, nahtlos = NAHTLOS }) {
    this.nahtlos = nahtlos
    this.atem = atem
    this.gehoertes = new Gehoertes()
    Object.assign(this, { bus, uhr, mischer, folge, klang, steigung, zugabe })
    mischer.handklang208?.(this)
    if (bus.musikfluss) mischer.musikfluss = true
    this.moment = null; this.offen = 1; this.uebergang = null; this.fortschritt = 0; this.hub = 0; this.freiAb = 0
    bus.hoere('taste', e => {
      const f = this.eintritt
      if (f && e.richtig && !e.still && !e.geschenkt && uhr.schlagAmOhr() >= f.ab && mischer.vorn === f.kanal) {
        f.kanal.pegel.auf(.53 + .47 * ++f.n / 12, uhr.schlagGeplant(), .38)
        if (f.n >= 12) this.eintritt = null
      }
      const p = mischer.pult?.paar
      if (!e.richtig || !p) return
      if (p.einzeilig && !e.geschenkt) p.abstand = uhr.jetzt() - this.letzterGriff
      this.letzterGriff = uhr.jetzt()
    })
    // Das Pult muss vorausplanen. Die Plattenliste wartet bis zur Eins am Ohr.
    bus.hoere('stueck-an', e => { this.uebernahme = e })
    bus.hoere('radio', e => { this.uebernahme = { ...e, radio: true } })
    handaufbau(bus, uhr)
    if (bus.musikfluss) this.landung = new Landung(this)
    if(bus.musikfluss){
      bus.hoere('deckfrage248',w=>{
        if(this.moment!=='uebergang'||this.landung?.ruht||this.auslauf||this.uebergang?.ende!=null){
          w.wartet248=true
          return
        }
        if(!this.uebergang)this.#vorbereiten(w.ab)
        if(this.uebergang)return
        w.wartet248=true
        const s=uhr.schlagGeplant()
        this.offen248={w,ab:s+.25,bis:Math.min(w.schlag-2,s+3),platte:this.mischer.vorn.deck.stueck}
        bus.sende('decklaedt248',w)
        const offen=this.offen248
        if(offen?.w===w)bus.ladeende672?.(w,()=>{
          if(this.offen248!==offen)return
          const t=uhr.schlagGeplant()
          if(!Number.isFinite(t)||t>offen.bis)return
          // Nur den Abstand zwischen zwei Ladeabfragen verkürzen.
          // offen.w.ab, offen.bis und offen.w.schlag bleiben unverändert.
          offen.ab=Math.min(offen.ab,t)
          this.#nachladen248(t)
        })
      })
      for(const name of ['moment','abbruch','pause','deckpause249','plattenende','radio','stueck-an'])
        bus.hoere(name,()=>{if(this.offen248)this.#absage248()})
    }
    bus.hoere('handgriff', e => {
      if (this.handpult) { this.fortschritt = e.f; this.handpult.griff(e) }
    })
    bus.hoere('zeilenlicht', e => {
      if (bus.musikfluss || this.moment !== 'groove' || !this.mischer.vorn?.hoch) return
      const k = this.mischer.vorn
      // Eine kurze erste Zeile kann vor der Einblendung enden.
      // Auch dann darf ihr Einsatz die Platte nur öffnen.
      const g = this.grooveHand ??= {
        k, zurueck: k.hoch.ziel ?? -4,
        von: k.hoch.bei(this.uhr.zeitFuer(e.schlag))
      }
      const platz = Math.max(0, Math.min(6.25, 2.25 - g.von))
      // Nur die Platte selbst öffnet sich. Das Seitensignal
      // tritt vor, die gemeinsame Mitte bleibt gleich.
      const auf = 1 - (1 - e.auf) ** 1.55
      k.hoch.auf(g.von + platz * auf, e.schlag, .46)
      k.breite?.(1 + .26 * auf, e.schlag, .7)
    })
    this.fehlt = new Map()
    bus.hoere('moment', e => {
      if (this.grooveHand) {
        this.grooveHand.k.hoch.auf(this.grooveHand.zurueck, e.schlag, 3)
        this.grooveHand.k.breite?.(1, e.schlag, 3)
        this.grooveHand = null
      }
      this.handpult?.ende(e.schlag)
      this.handpult = null
      // Beim Ausklang müssen die Regler vor dem letzten Plan wieder
      // frei sein. Beim Eintritt ist das neue Deck erst danach vorn.
      if (!FLUSS.has(e.nach)) this.landung?.moment(e)
      this.#moment(e)
      if (FLUSS.has(e.nach)) this.landung?.moment(e)
      if (!bus.musikfluss && e.nach === 'aufbau' && this.stueck) {
        this.handpult = new Handpult(this, e.schlag)
      }
    }); bus.hoere('fortschritt', f => this.#aufbau(f)); bus.hoere('wirkung', e => this.#wirkung(e)); bus.hoere('tausch', e => this.#tausche(e)); bus.hoere('jalousien', e => this.#jalousien(e)); bus.hoere('dropstufe', e => { this.kombo = e.stufe; this.groesse = e.groesse; this.lampen = e.lampen ?? 0 })
    this.handAn = true; this.gipfel = 1
    bus.hoere('kombo-an', e => {
      this.handAn = e.an
      if (!e.an) {
        this.gipfel = this.kombo = 1; this.los = null; this.lampen = this.groesse = 0; this.tragBis = null
        this.mischer.frei?.auf(1, uhr.schlagGeplant(), .25)
      }
    })
    bus.hoere('raumstufe', e => {
      const war = this.gipfel
      this.gipfel = this.handAn ? e.gipfel ?? e.stufe : 1
      if (this.gipfel >= 5 && war < 5) this.los = e.schlag
      if (this.gipfel < 5) this.los = null
      if (this.gipfel === 6 && e.neu && this.#frei()) this.#platz({ schlag: e.schlag, dauer: 4 }, .78)
    })
    bus.hoere('wortwechsel', e => this.#platz(e, .39))
    bus.hoere('allein', e => this.#platz(e, 0))
    bus.hoere('zeile', () => {
      const g = mischer.pult?.clapFertig?.(uhr.schlagGeplant())
      if (g) bus.sende('griff', { name: 'hall_clap', ...g, bpm: uhr.bpmBei(g.schlag) })
    })
  }
  get thekeBereit() { return barBereit(this.klang) }
  plattenende(schlag, bereit, abend) { return auflegen(this, schlag, bereit, abend) }
  get stueck() { return this.mischer.vorn.deck.stueck }
  /** Fürs Licht zählt die Eins am Ohr. Für die Tonplanung ist dann schon längst getauscht. */
  kanalBei(schlag = this.uhr.schlagAmOhr()) { const u = this.uebergang; return u?.tausch != null && schlag < u.tausch ? u.a : this.mischer.vorn }
  beginne(schlag) {
    const s = this.folge() ?? this.stueck, k = this.mischer.vorn; if (!s) return // nichts bereit: lieber dieselbe Platte noch einmal als Stille
    k.deck.lade(s); k.offen(schlag); k.pegel.auf(1, schlag); k.deck.springe(schlag, s.groove ?? s.einstieg ?? 0); this.bus.sende('stueck-an', { stueck: s, schlag })
  }

  /** Die gezählte Platte wieder ans Ohr holen. Kein zweiter Drop auf
   * dem Bus. Die Stille wartet auf die noch offene Eins. */
  fortsetzen(s, ton, r) {
    const k = this.mischer.vorn, d = k.deck, ab = this.uhr.schlagGeplant()
    const nach = r.moment, art = r.ablauf[r.stelle]?.split('.')[1]
    d.lade(s); k.offen(ab); this.drops = ton.drops; this.moment = nach; this.weg = r.raum === 'weg'
    // Das Buch kennt das neue Deck schon, der Hörzähler wartet noch auf die Eins.
    if (ton.amOhr) this.uebernahme = { ...ton.amOhr, stueck: s }
    if (this.bus.musikfluss && FLUSS.has(nach)) {
      // Ein im alten Halt gespeichertes Deck kann bereits stehen.
      // Die gezählte Position bleibt der Anker, ohne zweite Landung.
      const takt = Number.isFinite(ton.takt) ? ton.takt : s.groove ?? s.einstieg ?? 0
      // Deck.springe holt die seit dem logischen Start verstrichene
      // Tonzeit beim Quellenstart nach. Über eine Tempogrenze zählt
      // stattdessen die Uhr die inzwischen vergangenen Schläge.
      const anker = Number.isFinite(ton.wiederAb) ? ton.wiederAb : ab
      const sprung = anker < ab && this.uhr.wechselNach(anker).some(s => s <= ab) ? ab : anker
      // Nach dem Tauschbefehl gehört die gespeicherte Nadel schon zu B.
      // Vor der Übergabe liest merkeStelle ihren Takt erst am Tauschschlag.
      const wechsel = Number.isFinite(ton.tausch) && ton.amOhr?.schlag === ton.tausch
      const uebergabe = wechsel ? Math.max(anker, ton.tausch) : anker
      const bezug = nach === 'drop' ? Math.max(uebergabe, r.seit) : uebergabe
      const vorlauf = (bezug - sprung) / 4
      const ende = spielende(s)
      const start = takt >= ende - 1.25 ? s.groove ?? s.einstieg ?? 0 : takt
      // Fehlt vor Takt null genügend Material, beginnt das neue Deck
      // erst an der ersten belegten Stelle. Die Eins bleibt an ihrem Ort.
      const abB = uebergabe > anker && start < vorlauf ? bezug - 4 * start : sprung
      d.springe(abB, Math.min(s.takte - .25, Math.max(0, start - vorlauf)))
      k.pegel.auf(1, ab)
      this.#folgePlatte(d, ab)
      const regieAktiv = this.landung?.fortsetzen(k, r, ab)
      this.innenAufbau = !regieAktiv && nach === 'aufbau' && r.raum === 'elise-indoor' && r.ablauf[r.stelle + 1] === 'drop' ? s : null
      if (!regieAktiv && nach === 'halt' && r.raum === 'elise-indoor' && r.ablauf[r.stelle + 1] === 'drop' && r.geplant?.nach === 'drop')
        this.#innenHalt(k, ab, r.geplant.schlag)
      if (nach === 'drop') this.freiAb = r.seit + 8
      if (nach === 'uebergang' && ton.daneben) this.#vorbereiten(ab)
      return
    }
    if (nach === 'halt') {
      k.pegel.auf(0, ab)
      if (r.zug) { this.kombo = r.zug.stufe; this.groesse = r.zug.groesse; this.lampen = r.zug.lampen }
      return
    }
    const schlag = nach === 'drop' ? Math.max(ab, r.seit) : nach === 'uebergang' ? Math.max(ab, ton.tausch ?? ab) : ab
    if (nach === 'drop' && r.seit > ab && this.atem && ton.art) {
      this.freiAb = r.seit + 8
      this.#lande(k, r.seit, ton.takt, 'halt', ton.art)
      return
    }
    k.pegel.auf(1, schlag); d.springe(schlag, Math.min(s.takte - .25, Math.max(0, ton.takt)))
    if (nach === 'rast') { k.hochpass.auf(150, ab); k.tiefpass.auf(6500, ab); k.pegel.auf(.65, ab) }
    else if (nach === 'aufbau' && this.weg) {
      this.tuerHand = lebt(r.ziel)
      if (!this.tuerHand) { k.tiefpass.auf(150, ab); k.pegel.auf(.4, ab) }
      else {
        // Der Wiedereinstieg sendet absichtlich keinen zweiten Moment.
        // Vom gespeicherten Stand aus zählen nur die noch offenen Griffe.
        const hand = handaufbau(this.bus, this.uhr)
        const pult = this.handpult = new Handpult(this, ab)
        hand.moment = nach; hand.ab = ab; hand.schritt = 0
        hand.f = hand.anteil = pult.f = this.fortschritt = klemm(r.fortschritt ?? 0)
        hand.setze(handplan(r.schreiben?.zeile, r.schreiben?.pos, r.schlange ?? []))
        pult.stelle(ab, 0)
      }
    }
    else if (nach === 'drop') this.freiAb = r.seit + 8
    else if (nach !== 'uebergang' || ton.daneben) {
      this.#moment({ nach, schlag, raum: r.raum, art, gipfel: r.karte?.gipfel, fliesst: r.karte?.fliesst, vonHand: r.vonHand })
      if (nach === 'aufbau' || nach === 'uebergang') this.#aufbau(r.fortschritt)
    }
    if (nach === 'aufbau') {
      this.fortschritt = r.fortschritt
      this.handpult = new Handpult(this, ab)
      this.handpult.weiter(ton.pult, r.seit, r.fortschritt)
    }
    if (ton.schleife) d.schleife(ton.schleife.takt, ton.schleife.laenge)
  }

  #moment({ von, nach, schlag, druck = 0, drop, raum, art, fliesst = false, gipfel = false, vonHand = false, ziel, platte, stelle, danach, vier, bogen, setende }) {
    if (raum) this.merken = !['kstreet', 'waterbridge', 'weg', 'hof'].includes(raum)
    this.absicht = art === 'eigen' || art === 'frei' || art === 'kurz' || fliesst
    this.gebunden = !!vier || art === 'frei' || art === 'vier' || art === 'eigen' ||
      bogen === 'plattenende' && FREI.includes(art)
    if (this.gebunden) this.los = null
    if (this.vierBis != null) {
      // Bei einem echten Abbruch (etwa Takt-Modus) darf kein späterer
      // Reglerpunkt in die nächste Platte fallen.
      const t = this.uhr.zeitFuer(schlag)
      if (t < this.vierBis) {
        const g = this.mischer.summe.gain
        g.cancelScheduledValues(t)
        g.setValueAtTime(1, t)
      }
      this.vierBis = null
    }
    if (this.auslauf) uebernimm(this)
    if (bogen === 'plattenende' && raum === 'globe' && nach === 'groove' && FREI.includes(art)) { this.moment = 'groove'; return }
    if (this.auslauf) loese(this, schlag)
    if (this.eintritt && nach !== 'groove') {
      this.eintritt.kanal.pegel.auf(1, schlag, 1)
      this.eintritt = null
    }
    this.weg = raum === 'weg'; this.fliesst = fliesst
    if (nach === 'drop') this.freiAb = schlag + 8
    const pult = this.mischer.pult
    if ((pult?.paar || pult?.bis?.wurf > schlag) && (!LAEUFT.has(nach) || this.weg)) pult.offen(schlag)
    const k = this.mischer.vorn, d = k.deck, s = d.stueck, vorher = this.moment; this.moment = nach
    if (this.innenBis != null) {
      if (schlag < this.innenBis && this.innenKanal.deck.stueck === this.innenPlatte)
        this.innenKanal.tief.auf(0, schlag, .12)
      this.innenBis = this.innenPlatte = this.innenKanal = null
    }
    if (this.tragBis > schlag && nach !== 'rollen' && nach !== 'drop') {
      this.mischer.frei?.auf(1, schlag, .125); this.tragBis = null
    }
    if (this.antwortBis > schlag && !this.#frei()) { this.mischer.frei?.auf(1, schlag, .08); this.antwortBis = null }
    if (this.gipfel >= 5 && this.#frei()) this.los = schlag
    this.fehlt.clear(); if (!s) return
    const takt = Math.round(d.taktBei(schlag) * 4) / 4
    const ruhig = this.atem && !!s.pegelJeTakt?.schlagzeug?.length && !!s.pegelJeTakt?.bass?.length && !!s.pegelJeTakt?.rest?.length && Array.isArray(s.bassstrecken)
    const u = this.uebergang
    if (u?.mix207 && schlag >= u.tausch && schlag < u.ende &&
        ['break', 'aufbau', 'halt', 'drop', 'gehen', 'rast', 'ausklang', 'ende'].includes(nach)) {
      const dauer = Math.min(1, u.ende - schlag)
      u.a.pegel.auf(0, schlag, dauer)
      u.ende = schlag + dauer
    }
    if ((u?.art || u?.kurz) && u.ende && !LAEUFT.has(nach) && nach !== 'uebergang') this.#deckBweg(schlag)
    if (u && !u.ende && von === 'uebergang' && nach === 'ankommen') this.#deckBweg(schlag) // mitten im Mischen in den Takt-Modus: Die neue Platte, die niemand hereingeschrieben hat, liefe sonst über eine Minute darunter mit
    if (this.bus.musikfluss && FLUSS.has(nach)) {
      // Der reguläre Halt trägt keine Raumkennung. Nur der zugehörige
      // Aufbau darf die laufende Platte für die nächste Eins zurücknehmen.
      if (nach === 'halt' && vorher === 'aufbau' && von === 'aufbau' && this.innenAufbau === s &&
          (!raum || raum === 'elise-indoor')) this.#innenHalt(k, schlag, drop)
      this.innenAufbau = !s.pegelJeTakt?.schlagzeug?.length && nach === 'aufbau' && raum === 'elise-indoor' &&
        (bogen !== 'taeuschung' || art === 'kurz') ? s : null
      this.#durchlauf(nach, von ?? vorher, schlag, ziel)
      return
    }
    if (nach !== 'aufbau' || von !== 'break') {
      if (this.atemBogen) this.steigung?.wurf?.auf(0, schlag, .04)
      this.atemBogen = null
    }
    // Der Aufbau übernimmt den Break samt Kurven. Bei jedem Abbruch
    // räumen wir auch die noch ausstehenden Griffe auf. Maßgeblich
    // ist der letzte Ton, selbst wenn die Takt-Runde ihr eigenes von hat.
    if (vorher === 'break' && nach !== 'break' && nach !== 'aufbau' && nach !== 'halt' && nach !== 'drop') k.offen(schlag, .25)
    if (KRAFT[nach]) this.mischer.kraft.auf(dB(KRAFT[nach][0]), schlag, KRAFT[nach][1])
    // Die neue Platte landet mit voller Kraft und nimmt sich erst nach zwölf Takten zurück: Der Aufbau hat etwas versprochen
    if (nach === 'groove' && von === 'uebergang') { this.mischer.kraft.auf(1, schlag); this.mischer.kraft.auf(dB(KRAFT.groove[0]), schlag + 48, 32) }
    if (nach !== 'halt' && nach !== 'aufbau') this.steigung?.ende(schlag)
    if (nach === 'aufbau') this.mischer.pult?.clapZu?.(schlag)
    if (['drop', 'halt', 'gehen', 'rast', 'ende'].includes(nach)) this.mischer.pult?.offen(schlag, nach === 'gehen' ? 2 : 0)
    if (nach !== 'drop' && nach !== 'rollen') this.zugabe?.ende(schlag, nach === 'uebergang' ? 16 : nach === 'gehen' ? 3 : 0)
    switch (nach) {
      case 'einlass': // Draußen vor dem Tor: nur der dumpfe Rest der Anlage
        k.tiefpass.auf(170, schlag); k.pegel.auf(.5, schlag); this.#halteImGroove(schlag); break
      case 'ankommen': case 'groove':
        if (vier && raum === 'rombus' && art === 'vier') {
          // Ein einziger Lauf, auch während die Hände tragen. Keine Schleife,
          // kein Neustart auf der Dreizehn und kein Timer für die Rückkehr.
          this.#deckBweg(schlag)
          this.mischer.pult?.offen(schlag)
          d.schleife(null)
          this.einsaetze = []
          this.kreis = this.ziel = null
          this.grenze = Infinity
          this.eins = schlag
          if (!d.laeuft || Math.abs(d.taktBei(schlag) - stelle) > 1e-6) d.springe(schlag, stelle)
          k.offen(schlag)
          k.pegel.auf(1, schlag)
          this.mischer.kraft.auf(1, schlag)
          // Beide Decks, Griffe, zusätzliche Stimmen und Kombo liegen vor
          // diesem Punkt. Der Raum dahinter darf ausklingen, Menge separat.
          const g = this.mischer.summe.gain, zu = this.uhr.zeitFuer(schlag + AUS)
          this.vierBis = this.uhr.zeitFuer(schlag + EINS)
          g.setValueAtTime(1, zu - .005)
          g.linearRampToValueAtTime(0, zu)
          g.setValueAtTime(1, this.vierBis)
          break
        }
        if (art === 'eigen' && platte === s.id) { // Zweiter Drop aus der Platte selbst: Sie bricht und kommt von allein wieder, niemand hält sie fest
          d.schleife(null); d.springe(schlag, stelle, .5); this.einsaetze = []; this.kreis = null; this.ziel = null; this.grenze = Infinity; k.offen(schlag, 1); break
        }
        // Beim Ausstieg aus dem Takt kennt die Nacht weder Aufbau noch Halt. Der Drop, der sonst alles zurückholt, fällt aus.
        if (vorher === 'aufbau' || vorher === 'halt') k.offen(schlag)
        if (!d.laeuft) d.springe(schlag, s.groove ?? s.einstieg ?? 0)
        if (von === 'einlass') { k.tiefpass.auf(this.mischer.ctx.sampleRate / 2, schlag, 1.5); k.pegel.auf(1, schlag, .5) }
        if (von === 'klein' && !(schlag >= this.kleinBis) || von === 'break') { k.spur.schlagzeug.auf(1, schlag); k.spur.bass.auf(1, schlag); k.hochpass.auf(10, schlag, 0.25) }
        k.hoch.auf(-4, schlag, 8) // das Glitzern gehört dem Drop
        this.#halteImGroove(schlag); break
      case 'klein': // kurzes Loch: der Bass geht, nach acht Takten kommt er zurück
        k.spur.bass.auf(0, schlag); k.hochpass.auf(140, schlag, 2)
        // Die Zeile bleibt. Spätere Griffe ersetzen diese beiden
        // Ziele direkt im Regler, auch über die nächste Phrase.
        this.kleinBis = raum === 'kstreet' || raum === 'waterbridge' ? Infinity : schlag + 32
        if (Number.isFinite(this.kleinBis)) {
          k.hochpass.auf(10, this.kleinBis - .25, .25)
          k.spur.bass.auf(1, this.kleinBis)
        }
        if (!this.atem) this.klang?.spiele('beckenRueck', schlag + 32, { rueck: true }); break
      case 'break': {
        if (ruhig && art !== 'luft' && this.#atme(schlag, takt, false, false)) break
        const l = this.#reste, b = l[art === 'luft' && l.length > 1 ? 1 : 0] ?? this.#suche('break') ?? { takt: ohneGesang(s, Math.floor(takt / 8) * 8, 8), laenge: 8 }
        // Dort, wo Fläche, Melodie oder Stimme allein am besten tragen
        d.springe(schlag, b.takt); d.schleife(b.takt, b.laenge); this.hub = this.#hub(b); k.spur.rest.auf(dB(this.hub - 2), schlag, 4)
        k.spur.schlagzeug.auf(0, schlag); k.spur.bass.auf(0, schlag); k.hochpass.auf(90, schlag, 1); k.tiefpass.auf(5200, schlag, 16)
        if (art !== 'luft') { k.spur.schlagzeug.auf(dB(-11), schlag + 16, 12); k.hochpass.auf(190, schlag + 16, 12) } // die Becken kommen dünn zurück, damit die Beine etwas haben
        break // Kein Atemzug mehr: Niemand steht so nah am Pult, dass man ihn atmen hört (zwei Hörproben über zehn Minuten, 26.12.)
      }
      case 'gehen': // Die Tür fällt hinter uns zu. Eine Weile hört man noch, was wir verpassen.
        if (this.bus.musikfluss) {
          this.#deckBweg(schlag)
          k.tiefpass.auf(700, schlag, 4)
          k.pegel.auf(.65, schlag, 6)
          break
        }
        k.tiefpass.auf(260, schlag, 3); k.pegel.auf(.5, schlag, 6); k.pegel.auf(0, schlag + 20, 28); this.#halteImGroove(schlag); d.schleife(ohneGesang(s, this.#suche('groove')?.takt ?? s.groove ?? 0, 8), 8); break
      case 'rast': this.#amFeuer(schlag); break
      case 'aufbau': {
        if (this.weg) { this.#anDerTuer(schlag, ziel); break }
        this.treibt = art === 'treibend' || (art === 'kurz' && von === 'klein')
        if (ruhig && this.#atme(schlag, takt, true, this.treibt)) break
        this.atemBogen = null
        if (this.treibt) { // Die Kick hört nicht auf: Der Bass kommt noch einmal, dann dreht der DJ ihn langsam heraus, während alles weiterläuft
          const t = Math.floor(takt / 4) * 4, v = !gesungen(s, t, 4) && this.#ohneBoden(t) >= t + 4 ? { takt: t, laenge: 4 } : this.#rundlauf(s.takte - 8); if (v.takt !== takt) d.springe(schlag, v.takt)
          if (vorher === 'break') k.tiefpass.auf(this.mischer.ctx.sampleRate / 2, schlag, .25)
          this.aufbauSchleife = { takt: v.takt, laenge: 4 }; this.stufe = 4; this.fortschritt = 0; d.schleife(v.takt, 4); for (const n of ['schlagzeug', 'bass', 'rest']) k.spur[n].auf(1, schlag); k.hochpass.auf(10, schlag, .25); break
        }
        const l = this.#reste, a = l[1] ?? l[0] ?? this.#suche('aufbau') ?? this.#suche('break') ?? this.#suche('groove') ?? { takt: ohneGesang(s, Math.floor(takt / 4) * 4, 4), laenge: 4 }
        this.hub = this.#hub(a); k.spur.rest.auf(dB(this.hub - 1), schlag)
        this.aufbauSchleife = { takt: a.takt, laenge: 4 }; this.stufe = 4; this.fortschritt = 0
        d.springe(schlag, a.takt); d.schleife(a.takt, 4)
        k.spur.schlagzeug.auf(von === 'break' && art !== 'kurz' ? dB(-11) : 0, schlag); k.spur.bass.auf(0, schlag); k.hochpass.auf(110, schlag, 0.5); k.tiefpass.auf(4200, schlag, 0.5); break
      }
      case 'halt': // Alles weg. Nur der Raum klingt aus.
        d.stoppe(schlag, this.atem ? .004 : .03); this.#deckBweg(schlag); this.steigung?.ende(schlag)
        if (!this.atem) this.klang?.spiele('sog', schlag, { bis: drop }); break
      case 'drop': {
        this.wuchtMehr = this.kombo >= 4 ? 1 : 0
        this.wuchtLang = 16 + 16 * (this.lampen || 0) + 10 * (this.groesse ?? 0)
        if (this.kombo >= 4) {
          // Länger tragender Bass statt neuer Spitzen. Nur die Platte.
          this.mischer.frei?.auf(.81, schlag - .08, .08)
          this.mischer.frei?.auf(.91, schlag + 16, 6)
          this.tragBis = schlag + Math.max(22, this.wuchtLang) + 8
          this.mischer.frei?.auf(1, this.tragBis - 8, 8)
        }
        this.kombo = this.lampen = 0; this.groesse = 0
        this.drops = (this.drops ?? 0) + 1; const z = { takt: platte === s.id && stelle != null ? stelle : this.#hoehepunkt(s, this.drops) }; this.danach = platte === s.id ? danach ?? null : null // danach: Dort liegt der zweite Drop, das Rollen läuft nicht über ihn hinweg
        if (ruhig) {
          const gesetzt = platte === s.id && stelle != null
          this.#lande(k, schlag, gesetzt ? z.takt : ersteEins(s, z.takt, this.steigung?.herz?.karte?.[s.id]), von); break
        }
        k.offen(schlag - VORAB); this.#wucht(k, schlag); k.pegel.auf(1, schlag); d.schleife(null); d.springe(schlag, z.takt)
        if (!this.atem) { this.klang?.spiele('einschlag', schlag); this.zugabe?.beginne(schlag) }
        // Acht Takte lang führt das Motiv des Spielers, die Melodiespur des Stücks macht Platz. Dann kommt sie als zweite Stufe dazu.
        const wer = rolle(this.#eigeneMelodie(s, z.takt)); if (this.motiv) this.motiv.rolle = wer.rolle; this.senke = wer.platz
        this.platz = this.motiv?.bereit && this.senke ? schlag + 32 : 0; if (this.platz) { k.spur.rest.auf(dB(this.senke), schlag); k.spur.rest.auf(1, this.platz, 1) } break
      }
      case 'rollen': k.offen(schlag, 1); this.#wucht(k, schlag, this.wuchtAb ?? -99); if (this.platz > schlag) { k.spur.rest.auf(dB(this.senke ?? -7), schlag); k.spur.rest.auf(1, this.platz, 1); if (!this.atem) this.klang?.spiele('beckenRueck', this.platz, { rueck: true, staerke: .7 }) } if (art !== 'kurz') this.danach = null; this.#bleibImBass(schlag, this.danach > takt ? Math.min(this.danach, s.takte - 8) : s.takte - 8); break
      case 'uebergang': this.#beginneUebergang(schlag, vonHand); break
      case 'ausklang': this.#halteImGroove(schlag); k.hoch.auf(-5, schlag, 64); break
      case 'ende': // Der Bass geht zuerst nach Hause, dann der Rest
        if (setende && letzterTon(this, schlag, setende)) break
        k.spur.bass.auf(0, schlag, 8); k.spur.schlagzeug.auf(0, schlag + 16, 16); k.tiefpass.auf(900, schlag + 24, 40); k.pegel.auf(0, schlag + 32, 36); break
    }
  }
  /** So viel darf der Rest allein lauter werden, damit Break und Aufbau tragen: Ziel ist fünf Dezibel unter dem vollen Groove, die Filter nehmen noch etwas weg. */
  #hub({ takt, laenge }) {
    const p = this.stueck.pegelJeTakt; if (!p) return 6
    const g = this.stueck.groove ?? 0, voll = energie(['schlagzeug', 'bass', 'rest'].map(n => mittel(p[n], g, 16)))
    return klemm(voll - 5 - mittel(p.rest, takt, laenge), 0, 12)
  }

  #innenHalt(k, ab, eins) {
    // Einmalig das 140-Hz-Shelf der Platte bewegen, auch die Kick liegt
    // dort. Die Mitten laufen durch. Kurz vor dem Anschlag wieder neutral.
    const n = eins - ab
    if (!k.deck.laeuft || !Number.isFinite(n) || n < .75 || n > 5.01 || k.tief.ziel !== 0) return
    this.innenKanal = k; this.innenPlatte = k.deck.stueck; this.innenBis = eins
    // Nur dieser Regler braucht während der kurzen Fahrt stetige
    // Koeffizienten. Blockweise Schritte können die Mitten anregen.
    if (k.tief.param?.automationRate === 'k-rate') {
      k.tief.param.automationRate = 'a-rate'
      this.innenRate = { param: k.tief.param, bis: eins }
    }
    k.tief.auf(-15, ab, Math.min(.65, n * .4))
    k.tief.auf(0, eins - .14, .13)
  }

  // Text und Bild behalten den gezählten Halt. Die Uhr der Platte läuft
  // weiter, samt den Pausen, die tatsächlich auf der Aufnahme stehen.
  #durchlauf(nach, von, schlag, ziel) {
    if (nach === 'aufbau' && this.weg) {
      this.#deckBweg(schlag)
      this.#anDerTuer(schlag, ziel)
      return
    }
    const k = this.mischer.vorn, d = k.deck
    if (!d.laeuft) {
      d.springe(schlag, d.stueck.groove ?? d.stueck.einstieg ?? 0)
      k.offen(schlag); k.pegel.auf(1, schlag)
    }
    if (von === 'einlass') {
      k.tiefpass.auf(this.mischer.ctx.sampleRate / 2, schlag, 1.5)
      k.pegel.auf(1, schlag, .5)
      this.mischer.kraft.auf(1, schlag, 1.5)
      if (d.taktBei(schlag) < d.stueck.takte - 8) d.schleife(null)
    }
    if (this.flussDeck !== d || this.flussStueck !== d.stueck || von === 'einlass') this.#folgePlatte(d, schlag)
    if (nach === 'uebergang') this.#vorbereiten(schlag)
    if (nach === 'drop') {
      this.kombo = this.lampen = this.groesse = 0
      this.drops = (this.drops ?? 0) + 1
    }
  }

  #folgePlatte(d, schlag) {
    this.flussDeck = d; this.flussStueck = d.stueck
    this.eins = schlag; this.grenze = Infinity
    this.ziel = this.kreis = null
    const t = d.taktBei(schlag)
    this.einsaetze = (d.stueck.drops ?? []).filter(e => e.takt > t && e.takt < d.stueck.takte)
      .sort((a, b) => a.takt - b.takt)
  }

  #absage248(){
    const a=this.offen248
    this.offen248=null
    if(a)this.bus.sende('deckbleibt248',a.w)
  }
  #nachladen248(s){
    const a=this.offen248
    if(this.moment!=='uebergang'||this.landung?.ruht||this.auslauf||this.uebergang||s>a.bis||
       this.mischer.vorn.deck.stueck!==a.platte||!this.mischer.vorn.deck.laeuft){
      this.#absage248()
      return
    }
    if(s<a.ab && a.bis-s>.25)return
    a.ab=s+.25
    const ab=Math.max(a.w.ab,this.uhr.naechster(1,.15))
    if(ab>a.w.schlag-1){this.#absage248();return}
    this.#vorbereiten(ab)
    if(!this.uebergang||this.offen248!==a)return
    this.offen248=null
    if(a.w.schlag-a.w.ab>=4 && a.w.schlag-ab<4 && a.w.raum259==='waterbridge')
      this.uebergang.nachgeladen259=true
    this.bus.sende('tausch',{ab,schlag:a.w.schlag,wartend248:a.w})
  }
  #vorbereiten(schlag) {
    this.#deckBweg(schlag)
    const neu = this.folge()
    if (!neu) return
    const a = this.mischer.vorn, b = this.mischer.hinten
    b.deck.lade(neu)
    a.deck.tempo(this.uhr.gleite(schlag, tempo(neu), 16))
    this.uebergang = { neu, a, b, fluss: true }
    this.bus.sende('uebergang', { schlag, stueck: neu })
  }

  #ueberblenden(u, schlag, ab, taste1301, taste1332, raum1734) {
    // Bis zur echten Übergabe trägt A in voller Breite. B fängt auf
    // seiner Phrase an. Kurze, komplementäre Blende statt Kickloch.
    const { a, b, neu } = u
    // Mit tausche() wandert die Aufsicht sofort zu B. A muss noch bis
    // zum Ende der geplanten Blende Musik haben, auch bei früher Zusage.
    this.#reserve(a.deck, schlag + 2, 0)
    const cue207 = this.#eintritt(neu)
    const p207 = aktiv207 && a.deck.stueck && plan207(u, ab, schlag, this.uhr, cue207, this.#ohneBoden(cue207, neu), spielende(a.deck.stueck), gesungen, mittel)
    if(p207&&taste1301===true)zug1301(this,u,p207)
    if(p207&&taste1332)zug1332(this,u,p207,taste1332,gesungen)
    if (p207) blende207(u, p207, passt1734(this,u,p207,raum1734),raum1734==='rombus'&&this.bus.einlass1905===true)
    else {
      b.offen(schlag)
      b.deck.springe(schlag, cue207)
      b.pegel.auf(1, schlag, 2, 0)
      a.pegel.auf(0, schlag, 2)
    }
    u.tausch = schlag; u.ende = schlag + (p207?.dauer ?? 2); this.drops = 0
    this.mischer.tausche()
    this.#folgePlatte(b.deck, schlag)
    this.bus.sende('stueck-an', { stueck: neu, schlag, tausch280: {ab,schlag,id:neu.id} })
  }
  /** Der Takt, auf dem der Drop landet: ein Einsatz, nach dem das Stück am vollsten ist. Der zweite Drop desselben Stücks landet an einer anderen Stelle. */
  #hoehepunkt(s, nr = 1) {
    if (this.atem && s.bassstrecken && s.hoehepunkt != null) {
      const eins = einsatzTakt(s)
      if (nr % 2) return eins
      if (eins !== s.hoehepunkt && Math.abs(eins - s.hoehepunkt) >= 16) return s.hoehepunkt
    }
    if (s.hoehepunkt != null && nr % 2) return s.hoehepunkt
    if (s.hoehepunkt2 != null && !(nr % 2)) return s.hoehepunkt2
    const e = s.energieJeTakt, w = d => (e ? e.slice(d.takt, d.takt + 16).reduce((a, x) => a + x, 0) / 16 : 0) + .1 * (d.staerke ?? 0)
    return (s.drops ?? []).filter(d => d.takt + 24 < s.takte && (nr % 2 || Math.abs(d.takt - (s.hoehepunkt ?? -99)) >= 16)).sort((a, b) => w(b) - w(a))[0]?.takt ?? s.hoehepunkt ?? s.groove ?? 0
  }
  /** Die Menge steht für ein Wort im Vordergrund. Nie in den Aufbau hinein. */
  #platz(e, pegel) {
    if (this.bus.musikfluss) return
    if (!this.handAn || !this.#frei()) return
    const f = this.mischer.frei, s = e.schlag
    if (!f) return
    this.antwortBis = e.bis ?? s + (e.dauer ?? 4)
    f.auf(pegel, s - .125, .125)
    if (!pegel && e.rueckBis > this.antwortBis) {
      // Während die vier Gruppen übernehmen, bleibt für ihre
      // Anschläge knapp ein Dezibel Platz unter der Platte.
      f.auf(.91, this.antwortBis, .07)
      f.auf(1, e.rueckBis, 4)
      this.antwortBis = e.rueckBis + 4
    } else f.auf(1, this.antwortBis, pegel ? .7 : .07)
  }
  #frei() {
    return !this.weg && !this.gebunden && !this.auslauf && (this.moment === 'groove' || this.moment === 'rollen' || this.moment === 'ankommen' || this.moment === 'klein')
  }
  #loslassen(jetzt, d) {
    if (this.los == null || jetzt + .65 < this.los || !this.#frei() || !d.laeuft || !d.stueck) return
    // Nur die Schleife der Regie lösen. Die Hände behalten ihre eigenen Griffe.
    if (d.schleifen && (this.kreis?.deck !== d || this.kreis.marke !== d.schleifen)) return
    const s = this.los
    this.los = null
    if (this.moment === 'rollen' && this.danach != null) return // reservierter zweiter Einsatz
    const ende = d.taktBei(s) >= d.stueck.takte - 8
    if (ende && !d.schleifen) return // das Netz am Plattenende bleibt
    d.schleife(null)
    if (ende) d.springe(s, this.#eintritt(d.stueck))
    this.kreis = null; this.ziel = null
    this.grenze = d.stueck.takte - 4
    this.bus.sende('platte-frei', { schlag: s })
  }

  /** Vor dem neuen Raum: seine Musik läuft schon, dumpf hinter der Tür, im eigenen Tempo. Sie wartet auf uns. */
  #anDerTuer(schlag, raum) {
    const neu = this.folge() ?? this.stueck, alt = this.mischer.vorn, k = this.mischer.hinten
    alt.deck.stoppe(schlag, .4); this.uhr.setzeTempo(schlag, tempo(neu)); k.deck.lade(neu)
    if (this.bus.musikfluss) {
      k.offen(schlag)
      k.pegel.auf(1, schlag, .4 * this.uhr.bpmBei(schlag) / 60, 0)
      k.deck.springe(schlag, this.#eintritt(neu))
      this.drops = 0; this.mischer.tausche()
      this.#folgePlatte(k.deck, schlag)
      this.bus.sende('stueck-an', { stueck: neu, schlag, raum })
      return
    }
    // Vor den vier Millisekunden Anlauf. Danach führt allein das Handpult.
    this.tuerHand = lebt(raum)
    const ab = this.tuerHand ? this.uhr.schlagGeplant() : schlag
    k.offen(ab); k.tiefpass.auf(150, ab); k.pegel.auf(this.tuerHand ? .15 : 0, ab)
    const g = tuerTakt(neu); k.deck.springe(schlag, g); k.deck.schleife(g, 8); this.drops = 0
    this.mischer.tausche(); this.bus.sende('stueck-an', { stueck: neu, schlag, raum }) // raum: Die Platte gehört schon dorthin, das Ereignis 'raum' kommt erst auf dem Drop
  }
  /** Der Hof hat sein eigenes kleines Radio. Gibt es dafür kein Stück, hört man von fern die Halle, aus der wir kommen. */
  #amFeuer(schlag) {
    const alt = this.mischer.vorn, neu = this.folge('hof')
    if (this.bus.musikfluss) {
      if (!neu) return
      const k = this.mischer.hinten
      alt.deck.stoppe(schlag, .4); this.uhr.setzeTempo(schlag, tempo(neu))
      k.deck.lade(neu); k.offen(schlag)
      k.hochpass.auf(150, schlag); k.tiefpass.auf(6500, schlag)
      k.pegel.auf(.65, schlag, .4 * this.uhr.bpmBei(schlag) / 60, 0)
      k.deck.springe(schlag, neu.einstieg ?? 0)
      this.mischer.tausche(); this.bus.sende('radio', { stueck: neu, schlag })
      return
    }
    if (!neu) { alt.tiefpass.auf(190, schlag, 8); alt.pegel.auf(.2, schlag, 32); return }
    const k = this.mischer.hinten; alt.deck.stoppe(schlag, .05); this.uhr.setzeTempo(schlag, tempo(neu)); k.deck.lade(neu); k.offen(schlag); k.hochpass.auf(150, schlag); k.tiefpass.auf(6500, schlag)
    k.pegel.auf(0, schlag); k.pegel.auf(.65, schlag + 4, 24); k.deck.springe(schlag, neu.einstieg ?? 0); this.mischer.tausche(); this.bus.sende('radio', { stueck: neu, schlag })
  }
  /** Stellen, an denen Fläche oder Melodie allein tragen. Ohne die gesungenen: Ein Lachen, das im Break alle sieben Sekunden wiederkommt, wird zur Maschine. Nach einem Drop kommen die Stellen in anderer Folge, sonst klingt der zweite Break der Platte wie der erste. */
  get #reste() { const s = this.stueck; const l = (s.restschleifen ?? []).filter(x => !gesungen(s, x.takt, x.laenge)); return (this.drops ?? 0) % 2 && l.length > 3 ? [l[3], l[4] ?? l[1], l[0], ...l.slice(1, 3)] : l }
  #suche(art) { return (this.stueck.schleifen ?? []).filter(x => x.art === art && !gesungen(this.stueck, x.takt, Math.max(4, x.laenge))).sort((a, b) => b.guete - a.guete)[0] }

  /** Damit nie die Musik ausgeht: vor dem Ende des Stücks zurück in die beste Schleife. */
  #halteImGroove(schlag) {
    const d = this.mischer.vorn.deck, s = d.stueck, t = d.taktBei(schlag)
    d.schleife(null); this.einsaetze = []; this.eins = schlag; this.ziel = null
    if (this.fliesst && this.moment === 'groove') { // Die Platte darf ihre eigene Geschichte erzählen, mit ihren eigenen Einsätzen
      this.grenze = (s.ausstieg ?? s.takte) - 2; this.einsaetze = (s.drops ?? []).filter(x => x.takt > t + 2 && x.takt < this.grenze).sort((a, b) => a.takt - b.takt); return
    }
    // Die Liste ist nach Stärke geordnet. Hier zählt die Zeit.
    let naechsterDrop = Infinity
    for (const x of s.drops ?? []) if (x.takt > t + 8 && x.takt < naechsterDrop) naechsterDrop = x.takt
    if (!Number.isFinite(naechsterDrop)) naechsterDrop = s.ausstieg ?? s.takte
    this.#bleibImBass(schlag, Math.min(naechsterDrop - 8, s.takte - 8))
  }

  /** Viele Platten haben ihre eigene lange Pause ohne Bass. Beim Rollen und beim Übergang darf sie nicht kommen: kurz davor geht es zurück in den Groove. */
  #bleibImBass(schlag, hoechstens) {
    const d = this.mischer.vorn.deck, t = Math.round(d.taktBei(schlag) * 4) / 4, leer = this.#ohneBoden(t); this.grenze = Math.min(hoechstens, leer); this.eins = schlag; this.ziel = null
    if (leer - t < 4) { const v = this.#rundlauf(this.stueck.takte - 8); d.springe(schlag, v.takt); this.#kreise(v, schlag) }
  }
  /** Setzt eine Groove-Schleife und merkt sich, seit wann sie läuft. Jeder andere Aufruf von deck.schleife() macht den Merker ungültig: Was Aufbau, Übergang und Pult absichtlich kreisen lassen, zählt nicht. */
  #kreise(v, ab) {
    const d = this.mischer.vorn.deck, alt = this.kreis; d.schleife(v.takt, v.laenge)
    const weiter = alt && alt.deck === d && alt.stueck === d.stueck && alt.takt === v.takt && alt.laenge === v.laenge && ab - alt.zuletzt < 64 // Ein neuer Moment, dieselbe Schleife: Für die Ohren läuft sie weiter
    this.kreis = { deck: d, stueck: d.stueck, marke: d.schleifen, takt: v.takt, laenge: v.laenge, ab: weiter ? alt.ab : ab, zuletzt: ab }
    if (!weiter) this.orte = [...(this.orte ?? []).filter(o => o.stueck === d.stueck), { stueck: d.stueck, von: v.takt, bis: v.takt + v.laenge }].slice(-6)
  }
  get #freieWahl() {
    return this.merken && !this.absicht && !this.danach && !this.mischer.pult?.paar &&
      (this.moment === 'groove' || this.moment === 'klein' || this.moment === 'ankommen' ||
        this.moment === 'rollen' || this.moment === 'uebergang' && !this.uebergang?.stufe && !this.uebergang?.ende)
  }
  #weiterAb(v, schlag) {
    const d = this.mischer.vorn.deck
    d.schleife(null); d.springe(schlag, v.takt); this.kreis = null
    this.ziel = { ...v, ab: schlag }; this.grenze = v.grenze
    this.orte = [...(this.orte ?? []), { stueck: d.stueck, von: v.takt, bis: v.grenze }].slice(-6)
  }
  /** Eine automatische Schleife würde dieselben Takte noch
   * einmal spielen. Frei weiterlaufen darf nur ein sauberer
   * Abschnitt. Eine vom Spieler gehaltene Figur bleibt stehen. */
  #frisch(jetzt) {
    if (!this.#freieWahl || !Number.isFinite(this.eins)) return
    const d = this.mischer.vorn.deck, k = this.kreis
    if (!d.laeuft || d.schleifen && (k?.deck !== d || k.marke !== d.schleifen)) return
    const schlag = imRaster(this.eins, jetzt + .5)
    if (schlag === null || jetzt < schlag - 2 || this.geprueft === schlag || this.ziel?.ab >= schlag) return
    this.geprueft = schlag
    const t = Math.round(d.taktBei(schlag))
    if (d.schleifen) {
      // Erst die laufende Runde beenden. Kurze Figuren dürfen
      // sich bis zur Länge einer ganzen Phrase wiederholen.
      const seit = Math.round((schlag - k.ab) * 4) / 4
      if (seit < 64 || seit % (4 * k.laenge) !== 0 || !this.gehoertes.wert(d.stueck, k.takt, k.laenge)) return
    } else {
      if (this.grenze < t + 16 || this.gehoertes.wert(d.stueck, t, 16) < 2) return
      if (this.moment === 'rollen' && schlag < this.eins + 64) return
    }
    const v = this.#andereStelle(d.schleifen ? k : { takt: t, laenge: 16 }, true)
    if (v) this.#weiterAb(v, schlag)
  }
  /** Eine Schleife trägt nur eine Weile. Danach springt die Platte auf der Phrase an eine andere Stelle ihres Grooves und spielt von dort frei weiter, bis zur nächsten Grenze. */
  #weiterImGroove(jetzt) {
    const d = this.mischer.vorn.deck, k = this.kreis; if (!k || k.deck !== d || k.marke !== d.schleifen || !d.laeuft) return
    k.zuletzt = jetzt; if (this.weg || !(LAEUFT.has(this.moment) || this.moment === 'klein' || (this.moment === 'uebergang' && !this.uebergang?.ende && !this.uebergang?.stufe))) return
    const mal = this.moment === 'ausklang' ? 12 : k.laenge <= 4 ? 8 : k.laenge <= 8 ? 4 : 3 // Sechzehn Takte dreimal: Viermal wären schon 64 gleiche Takte am Stück
    const schlag = imRaster(this.eins + Math.floor((k.ab + mal * k.laenge * 4 - this.eins) / 16) * 16, jetzt + .5)
    if (schlag === null || jetzt < schlag - 2) return
    const v = this.#andereStelle(k); if (!v) return
    this.#weiterAb(v, schlag)
  }
  /** Im Übergang hängt die alte Platte in vier Takten, bis der Spieler weiter ist. Lief dieselbe Schleife schon vorher, zählt das mit. */
  #merkeHaenger(u, jetzt) {
    const k = this.kreis, d = u.a.deck; u.ab = k && k.deck === d && k.marke === d.schleifen && k.takt === u.takt && k.laenge === 4 ? k.ab : jetzt - (d.taktBei(jetzt) - u.takt) * 4
  }
  /** Langsame Hände halten den Übergang lange auf. Nach dem achten Mal hängt die alte Platte an einer anderen Stelle, sonst ändert sich nichts. */
  #weiterImUebergang(jetzt) {
    const u = this.uebergang; if (!u || u.ende || u.stufe !== 4 || u.ab == null || !u.a.deck.laeuft) return
    const schlag = imRaster(u.ab + 8 * 16, jetzt + .5)
    if (schlag === null || jetzt < schlag - 2) return
    const v = this.#andereStelle({ takt: u.takt, laenge: 4 }); if (!v) return
    u.a.deck.springe(schlag, v.takt); u.a.deck.schleife(v.takt, 4); u.takt = v.takt; u.ab = schlag; this.orte = [...(this.orte ?? []), { stueck: u.a.deck.stueck, von: v.takt, bis: v.takt + 4 }].slice(-6)
  }
  /** Nach vier Umgängen ist die Frage gestellt. Lässt die Hand sie offen, wird die Schleife wieder weit.
   * Beim langen Übergang läuft die Platte ohnehin weiter. Hier atmen nur die Höhen aus. Niemand löst den Tausch aus. */
  #atmeImWechsel(jetzt) {
    const u = this.uebergang
    if (!u || u.ende || !(u.art || u.kurz) || u.voran == null || !Number.isFinite(jetzt)) return
    const a = u.a, d = a.deck
    if (u.kurz && !u.frei && u.engAb != null && u.stufe > 0 && u.stufe < 4 && jetzt >= u.engAb + 16 * u.stufe - 1.75) {
      const stelle = u.engAb + 16 * u.stufe, eins = imRaster(stelle, jetzt + .25, 4)
      if (eins == null) return
      const t = Math.floor(d.taktBei(eins) / 4) * 4
      const l = this.#festerBoden(d.stueck.takte - 8) ?? this.#rundlauf(d.stueck.takte - 8)
      const hier = t >= 0 && t + 8 <= d.stueck.takte - 4 && !gesungen(d.stueck, t, 8) && this.#ohneBoden(t) >= t + 8
      const ort = hier ? { takt: t, laenge: 8 } : l
      if (gesungen(d.stueck, ort.takt, ort.laenge)) return
      d.springe(eins, ort.takt); this.#kreise(ort, eins)
      u.frei = true; u.stufe = 0; u.takt = null; this.eins = eins
    }
    if (u.entlastet || !(u.fort >= .8) || jetzt - u.voran < 16) return
    const ab = this.uhr.naechster(1, .1)
    u.entlastet = true
    a.hoch.auf(-5, ab, 8); u.b.hoch.auf(-5, ab, 8)
  }
  /** Eine andere Stelle mit vollem Boden: möglichst eine, die lange nicht lief, die lange trägt und nicht schon den Höhepunkt verrät. */
  #andereStelle(k, nurFrisch = false) {
    const s = this.stueck, spitzen = [s.hoehepunkt, s.hoehepunkt2].filter(x => x != null), fern = (a, b, c, d) => b <= c || a >= d
    const feste = []; for (let t = s.groove ?? 0; t + 8 <= s.takte - 8; t += 8) feste.push({ takt: t, laenge: 8, guete: 0 })
    if (this.#freieWahl) {
      const ohr = this.gehoertes
      let beste = null, kosten = Infinity, wert = -Infinity
      const pruefe = x => {
        const t = x.takt, n = Math.min(16, Math.max(4, x.laenge))
        if (t % 4 || !fern(t, t + n, k.takt, k.takt + k.laenge)) return
        const ende = Math.min(this.#ohneBoden(t), t + 32, k.takt > t ? k.takt : Infinity)
        for (let l = n; t + l <= ende; l += n) {
          if (!ohr.frei(s, t + l - n, n, gesungen)) break
          const preis = ohr.wert(s, t, l)
          if (preis > kosten || nurFrisch && preis > 0) continue
          const rang = (l >= 16 ? 2 : 0) + (x.guete ?? 0) + Math.min(l, 24) / 24
          if (preis === kosten && rang <= wert) continue
          beste = { takt: t, laenge: n, grenze: t + l }
          kosten = preis; wert = rang
        }
      }
      for (const x of s.schleifen ?? []) if (x.art === 'groove') pruefe(x)
      for (let t = s.groove ?? 0; t + 8 <= s.takte - 8; t += 4) pruefe({ takt: t, laenge: 8 })
      if (beste || nurFrisch) return beste
    }
    const pruefe = l => l.filter(x => x.takt % 4 === 0 && x.takt + x.laenge <= s.takte - 8 && fern(x.takt, x.takt + x.laenge, k.takt, k.takt + k.laenge) && !gesungen(s, x.takt, x.laenge) && this.#ohneBoden(x.takt) >= x.takt + x.laenge)
      .map(x => { const ende = Math.min(this.#ohneBoden(x.takt), s.takte - 8, ...[...spitzen, k.takt].filter(y => y > x.takt).map(y => Math.max(y, x.takt + x.laenge))), laenge = Math.max(4, Math.min(x.laenge, 16)); let grenze = x.takt + Math.max(laenge, Math.min(32, Math.floor((ende - x.takt) / laenge) * laenge)); while (grenze > x.takt + laenge && gesungen(s, grenze - laenge, laenge)) grenze -= laenge; return { takt: x.takt, laenge, guete: x.guete ?? 0, grenze } })
      .map(x => ({ ...x, wert: x.guete + Math.min(24, x.grenze - x.takt) / 24 - 1.5 * (this.orte ?? []).filter(o => o.stueck === s && !fern(x.takt, x.grenze, o.von, o.bis)).length - (spitzen.some(h => !fern(x.takt, x.grenze, h, h + 16)) ? 1 : 0) })).sort((a, b) => b.wert - a.wert)[0]
    return pruefe((s.schleifen ?? []).filter(x => x.art === 'groove')) ?? pruefe(feste)
  }
  /**
   * Der erste Takt ab t, in dem der Boden für mindestens zwei Takte fehlt, auf vier Takte abgerundet. Boden heißt Bass und Kick: Manche Platte lässt nur die Trommeln
   * aus und den Bass stehen, ein treibender Aufbau lief dort zwölf Sekunden lang ohne Kick (stand-your-ground, Takt 88). Handtrommeln allein liegen genau 6 dB tiefer, darum 5,5. Steckt der Bass in der Trommelspur, zählt nur sie.
   */
  #ohneBoden(t, s = this.stueck) {
    const P = s.pegelJeTakt; if (!P?.bass) return Infinity
    const bekannt = this.merken && this.gehoertes.grenzen.get(s)
    if (bekannt) return bekannt[Math.floor(t)] ?? Infinity
    const g = s.groove ?? 0, spuren = [[P.schlagzeug, 5.5], ...(eigenerBass(s) ? [[P.bass, 9]] : [])].filter(x => x[0]?.length).map(([b, ab]) => [b, mittel(b, g, 16) - ab])
    if (this.merken) return this.gehoertes.boden(s, spuren)[Math.floor(t)] ?? Infinity
    for (let i = Math.floor(t); i < P.bass.length - 1; i++) if (spuren.some(([b, voll]) => b[i] < voll && b[i + 1] < voll)) return Math.floor(i / 4) * 4
    return Infinity
  }
  /** Keine vorgemerkte Schleife passt: irgendwelche acht Takte vor der Grenze, in denen Kick und Bass durchlaufen. */
  #festerBoden(grenze) { for (let t = Math.floor((grenze - 8) / 8) * 8; t >= (this.stueck.groove ?? 0); t -= 8) if (!gesungen(this.stueck, t, 8) && this.#ohneBoden(t) >= t + 8) return { takt: t, laenge: 8 }; return null }
  /** Eine Schleife mit vollem Bass, die an der Grenze ohne Holpern aufgeht. Sonst die acht Takte davor noch einmal. */
  #rundlauf(grenze) {
    const l = (this.stueck.schleifen ?? []).filter(x => x.art === 'groove' && x.takt + x.laenge <= grenze && !gesungen(this.stueck, x.takt, x.laenge) && this.#ohneBoden(x.takt) >= x.takt + x.laenge).sort((a, b) => b.guete - a.guete)
    if (this.#freieWahl) {
      const ohr = this.gehoertes, s = this.stueck
      const passt = x => (grenze - x.takt) % x.laenge === 0 && ohr.frei(s, x.takt, x.laenge, gesungen)
      const orte = l.filter(passt)
      if (grenze >= 8 && grenze % 4 === 0 && this.#ohneBoden(grenze - 8) >= grenze) {
        const hier = { takt: grenze - 8, laenge: 8 }
        if (passt(hier)) orte.push(hier)
      }
      let beste, kosten = Infinity
      for (const x of orte) {
        const preis = ohr.wert(s, x.takt, x.laenge)
        if (preis < kosten) { beste = x; kosten = preis }
      }
      if (beste) return { takt: beste.takt, laenge: Math.max(4, Math.min(beste.laenge, 16)) }
    }
    const v = l.find(x => (grenze - x.takt) % x.laenge === 0) ?? (grenze % 4 === 0 && grenze >= 8 && !gesungen(this.stueck, grenze - 8, 8) && this.#ohneBoden(grenze - 8) >= grenze ? { takt: grenze - 8, laenge: 8 } : l[0]) ?? this.#festerBoden(grenze) ?? { takt: ohneGesang(this.stueck, Math.max(0, grenze - 8), 8), laenge: 8 }
    return { takt: v.takt, laenge: Math.max(4, Math.min(v.laenge, 16)) }
  }

  /** Was die Platte im Drop selbst zu sagen hat: Pegel ihrer Melodiespur gegen Schlagzeug und Bass über acht Takte, und ob dort Töne liegen oder nur Geräusch. */
  #eigeneMelodie(s, takt) {
    const p = s.pegelJeTakt; if (!p?.rest?.length) return {}; const rest = mittel(p.rest, takt, 8) - energie([mittel(p.schlagzeug ?? [], takt, 8), mittel(p.bass ?? [], takt, 8)])
    const l = (s.restschleifen ?? []).slice().sort((a, b) => Math.abs(a.takt - takt) - Math.abs(b.takt - takt)); return { rest, tonal: l[0]?.tonal ?? 0, sicher: s.tonart?.sicher }
  }

  // Einlass und Wechsel haben weiterhin ihren eigenen Regler.
  // Im Aufbau ist allein der Handgriff der gemeinsame Einsatz.
  #aufbau(f) {
    if (this.moment === 'einlass') {
      const k = this.mischer.vorn
      k.tiefpass.folge(hz(170, 1100, f ** 1.5), .1)
      k.pegel.folge(.5 + .25 * f, .1)
    } else if (!this.bus.musikfluss && this.moment === 'uebergang') this.#mische(f)
  }

  /** Im Break gehen zuerst die Tiefen, dann die Spitzen der Trommeln. Bei einer leisen Melodiespur trägt weiter der Rhythmus. */
  #atme(schlag, takt, aufbau, treibt) {
    const k = this.mischer.vorn, d = k.deck, s = d.stueck
    const weiter = aufbau && this.atemBogen?.deck === d && this.atemBogen.stueck === s && this.atemBogen.marke === d.schleifen
    const a = weiter ? this.atemBogen : atemStelle(s, takt, this.letzterOrt)
    if (!a) return false
    if (!weiter) {
      if (takt < a.takt || takt >= a.takt + a.laenge) d.springe(schlag, a.takt)
      d.schleife(a.takt, a.laenge); this.letzterOrt = a.takt
      this.atemBogen = { ...a, deck: d, stueck: s, marke: d.schleifen, hub: Math.min(5, this.#hub(a)) }
    }
    const hub = this.atemBogen.hub
    if (!aufbau) {
      k.spur.bass.auf(0, schlag, 4); k.hochpass.auf(62, schlag, 9)
      k.spur.rest.auf(dB(hub), schlag, 10); k.spur.schlagzeug.auf(dB(-4), schlag, 9)
      k.tiefpass.auf(4600, schlag, 14); return true
    }
    this.treibt = treibt; this.aufbauSchleife = a; this.fortschritt = 0; this.stufe = a.laenge
    this.atemBogen.treibt = treibt
    if (!weiter) {
      k.hochpass.auf(treibt ? 10 : 74, schlag, 2); k.spur.bass.auf(treibt ? 1 : 0, schlag, 3)
      k.spur.rest.auf(1, schlag, 4); k.tiefpass.auf(treibt ? this.mischer.ctx.sampleRate / 2 : 8000, schlag, 4)
      k.spur.schlagzeug.auf(treibt ? 1 : dB(-4), schlag, 3)
    }
    // Nur der Send des laufenden Decks. Keine zweite Kick unter der ersten.
    this.steigung?.wurf?.auf(0, schlag)
    return true
  }
  /** Erst die Trommel aus der Platte. Dann Bauch, Nähe oder offene Höhen. Die Filter ruhen schon vor der Eins in ihrer neuen Lage. */
  #lande(k, schlag, takt, von, wieder) {
    const s = k.deck.stueck, art = this.letzteArt = wieder ?? rueckkehr(s, takt, this.letzteArt)
    this.bus.sende('rueckkehr', { schlag, art, platte: s.id, takt })
    const ab = von === 'halt' ? schlag - .125 : schlag, nah = art === 'nah', boden = art === 'boden'
    k.offen(ab); k.pegel.auf(1, ab); this.#wucht(k, schlag)
    k.deck.schleife(null); k.deck.springe(schlag, takt)
    const eigen = eigenerBass(s), ziel = eigen ? dB(-VOR) : 1
    k.spur.bass.auf(0, ab); k.spur.bass.auf(ziel, schlag + (boden ? 3.75 : 1), boden ? .25 : .45); k.spur.bass.auf(1, schlag + 16, 24)
    const unsicher = !(s.tonart?.sicher >= .1)
    if (this.motiv) this.motiv.rolle = unsicher ? 'schlagwerk' : 'antwortet'
    this.senke = 0; this.platz = 0
    k.spur.rest.auf(0, ab); k.spur.rest.auf(1, schlag + (nah ? 1 : boden ? 8 : 12), nah ? 3 : 4)
    if (nah) { k.hoch.auf(-6, ab); k.hoch.auf(0, schlag + 12, 4) }
  }

  /** Die nächste Platte schleicht sich ohne Bass herein und wartet in einer Schleife, bis der Spieler sie hereinschreibt. */
  #beginneUebergang(schlag, vonHand) {
    const neu = this.folge(); if (!neu) { this.#halteImGroove(schlag); return }
    const a = this.mischer.vorn, b = this.mischer.hinten, start = neu.einstieg ?? 0, laenge = Math.max(4, Math.min(16, Math.floor(((neu.groove ?? start + 8) - start) / 4) * 4)), ein = ohneGesang(neu, start, laenge)
    this.#halteImGroove(schlag)
    b.deck.lade(neu); b.offen(schlag); b.spur.bass.auf(0, schlag); b.tief.auf(-24, schlag)
    const gemeinsam = this.nahtlos && a.deck.stueck.pegelJeTakt && a.deck.stueck.bassstrecken && neu.pegelJeTakt && neu.bassstrecken
    if (gemeinsam && paarung(a.deck.stueck, neu) !== 'kurz') return this.#anstossen(schlag, vonHand, a, b, neu, ein, laenge)
    // Große Temposprünge tragen nur kurz. Die alte Kick behält den letzten Takt, die fremde Melodie wartet bis zur Eins.
    if (gemeinsam) { b.spur.rest.auf(0, schlag); b.hochpass.auf(280, schlag) }
    b.deck.springe(schlag, ein); b.deck.schleife(ein, laenge)
    if (vonHand) { b.pegel.auf(.3, schlag, 12, 0); b.hoch.auf(-10, schlag) } else { b.pegel.auf(.85, schlag, 28, 0); b.hoch.auf(-8, schlag); b.hoch.auf(-1, schlag, 40) }
    const p = this.uhr.gleite(schlag, tempo(neu), 16); a.deck.tempo(p); b.deck.tempo(p)
    this.uebergang = { neu, a, b, kurz: !!gemeinsam }
    this.bus.sende('uebergang', { schlag, stueck: neu })
  }
  /** Jeder Buchstabe schiebt die neue Platte herein und nimmt der alten Boden weg. Zum Schluss hängt die alte in immer kürzeren Schleifen, dann lässt der letzte Buchstabe sie los. */
  #mische(f) {
    const u = this.uebergang; if (!u || u.ende) return; const { a, b } = u, spaet = klemm((f - .45) / .55), jetzt = this.uhr.naechster(1)
    if (u.art || u.kurz) {
      if (!Number.isFinite(f) || (u.fort === f && u.voran != null)) return
      u.voran = this.uhr.schlagGeplant(); u.entlastet = false
      if (u.art) return this.#herueber(u, f)
      u.fort = klemm(f)
    }
    b.pegel.folge(.3 + .65 * f, .3); b.hoch.folge(-10 + 9 * f, .3); a.hoch.folge(-4 - 5 * f, .3); if (NAHT === 'fest') a.spur.rest.folge(1 - .5 * spaet, .3); else { a.hochpass.folge(hz(10, 170, spaet), .15); a.spur.bass.folge(1 - .9 * klemm((f - .78) / .17), .15) }
    if (!this.atem && !u.kurz && spaet > 0) { if (!u.steigt) { u.steigt = true; this.steigung?.beginne(jetzt, { kurz: true }) } this.steigung?.fortschritt(.8 * spaet) }
    if (u.frei) return
    const stufe = f > .93 ? 1 : f > .8 ? 2 : f > .6 ? 4 : 0; if (stufe !== (u.stufe ?? 0)) {
      if (u.takt == null) {
        const t = Math.floor(a.deck.taktBei(jetzt) / 4) * 4; u.takt = t
        if (gesungen(a.deck.stueck, t, 4)) { u.takt = this.#rundlauf(a.deck.stueck.takte - 8).takt; a.deck.springe(jetzt, u.takt) }
      }
      if (stufe === 4) this.#merkeHaenger(u, jetzt)
      if (u.kurz) {
        if (stufe > 0 && stufe < 4) {
          const s = a.deck.taktBei(jetzt)
          u.engAb = jetzt - ((s - u.takt) % stufe + stufe) % stufe * 4
        }
      }
      u.stufe = stufe; a.deck.schleife(u.takt, stufe)
    }
  }
  /** Die neue Platte beginnt im eigenen Schlagzeug. Nur bei passenden Tonarten übergibt die alte Melodie an die neue. */
  #anstossen(schlag, vonHand, a, b, neu, ein, laenge) {
    const art = paarung(a.deck.stueck, neu), offen = art === 'offen'
    const s = atemStelle(neu, ein) ?? { takt: ein, laenge }
    b.deck.springe(schlag, s.takt); b.deck.schleife(s.takt, s.laenge)
    b.spur.rest.auf(0, schlag); b.hochpass.auf(280, schlag)
    b.hoch.auf(-9, schlag); b.hoch.auf(-3, schlag + 2, 26)
    b.pegel.auf(vonHand ? .22 : .63, schlag, vonHand ? 14 : 28, 0)
    if (offen && !vonHand) { a.spur.rest.auf(dB(-7), schlag + 8, 20); b.spur.rest.auf(.58, schlag + 16, 16) }
    const p = this.uhr.gleite(schlag, tempo(neu), 16); a.deck.tempo(p); b.deck.tempo(p)
    this.uebergang = { neu, a, b, art, seit: schlag, fort: 0 }
    this.bus.sende('uebergang', { schlag, stueck: neu })
  }
  #herueber(u, f) {
    const { a, b, art } = u, offen = art === 'offen'
    const x = u.fort = Math.max(u.fort, klemm(f)), mitte = bogen(x, .35, .9)
    b.pegel.folge(.71 * bogen(x, 0, .95), .5)
    b.hoch.folge(-10 + 9 * x, .5); a.hoch.folge(-3 - 6 * x, .5)
    if (offen) b.spur.rest.folge(.78 * mitte, .5)
    a.spur.rest.folge(dB((offen ? -13 : -6) * mitte), .45)
  }
  #uebergib(u, ab, schlag) {
    const { a, b, neu, art } = u, offen = art === 'offen'
    const luft = Math.max(ab, schlag - 1), ende = schlag + 4 * nachlauf(art, (schlag - u.seit) / 4)
    // Die alte Platte verliert ihre Tiefe im letzten Schlag, ihr Anschlag führt bis dahin allein.
    a.spur.rest.auf(offen ? .22 : 0, ab, Math.max(.25, luft - ab))
    a.spur.bass.auf(0, luft, .125); a.hochpass.auf(350, luft, .5)
    a.tief.auf(-24, luft, .25); a.pegel.auf(.54, luft, .75)
    a.hoch.auf(-6, luft, 2); a.spur.schlagzeug.auf(.71, luft, 1)
    // Die Höhen bleiben nach der Übergabe, ganz zuletzt zieht die alte Hihat über acht Takte davon.
    const lang = ende - schlag
    a.hoch.auf(-14, schlag + lang * .43, lang * .55)
    a.pegel.auf(0, schlag + lang * .21, lang * .79)
    if (offen) a.spur.rest.auf(0, schlag + 2, Math.min(20, lang - 2))
    b.hoch.auf(-1, ab, 2); b.pegel.auf(.87, ab, Math.max(1, schlag - ab))
    b.pegel.auf(1, schlag, 4)
    // Keine Bassspur in der Vorblende. Die Filter gehen erst auf, wenn die abgehende Kick den Bauch verloren hat.
    b.hochpass.auf(10, schlag - .32, .31); b.tief.auf(0, schlag - .32, .31)
    b.deck.schleife(null); b.deck.springe(schlag, this.#eintritt(neu))
    b.spur.bass.auf(1, schlag); b.spur.rest.auf(1, schlag, offen ? 4 : 6)
    b.spur.schlagzeug.auf(1, schlag); b.hoch.auf(0, schlag, 2)
    this.steigung?.ende(schlag); this.wuchtAb = -99
    u.ende = ende; u.tausch = schlag; this.drops = 0; this.mischer.tausche()
    this.bus.sende('stueck-an', { stueck: neu, schlag })
  }

  /** Auf der Eins steht der Bauch vier Takte lang höher und kommt dann in sechs Takten unmerklich zurück. So dreht ein DJ den Bass herein. Das Rollen beginnt mittendrin: Dort geht es von der Höhe weiter, auf der es gerade steht. */
  #wucht(k, schlag, ab = schlag) {
    if (schlag === ab) this.wuchtAb = ab; const trag = this.wuchtLang ?? 16, halt = Math.max(schlag, ab + trag), rest = ab + trag + 24 - halt; if (rest <= 0) return
    const v = eigenerBass(k.deck.stueck) ? VOR * rest / 24 : 0; k.tief.auf((WUCHT + (this.wuchtMehr ?? 0)) * rest / 24, schlag); k.tief.auf(0, halt + .01, rest)
    for (const [n, db] of [['schlagzeug', v], ['bass', -v]]) { k.spur[n].auf(dB(db), schlag); k.spur[n].auf(1, halt + .01, rest) }
  }
  /** Wo die neue Platte einsetzt: an der ersten Stelle, an der sie schon satt klingt und bis zu ihrem nächsten großen Einsatz noch Zeit hat. Ihr Höhepunkt bleibt für den Drop. */
  #eintritt(s) {
    const g = s.groove ?? s.einstieg ?? 0, r = s.pegelJeTakt?.rest; if (!r) return g
    const ende = (s.ausstieg ?? s.takte) * .7, orte = []
    for (let t = g; t + 24 <= ende; t += 8) if (this.#ohneBoden(t, s) >= t + 16 && ![s.hoehepunkt, s.hoehepunkt2].some(h => h != null && t > h - 16 && t < h + 16) && !(s.drops ?? []).some(d => d.staerke >= .5 && d.takt > t && d.takt < t + 16)) orte.push([t, mittel(r, t, 8)])
    if (!orte.length) return g
    const voll = Math.max(...orte.map(o => o[1])); return orte.find(o => o[1] >= voll - 5)[0]
  }
  /** Der Tausch: ab hier fehlt der Bass, auf `schlag` kommt der neue, und die Platte springt auf ihren vollen Groove. Der Alte geht in acht Takten. */
  #tausche({ ab, schlag, taste1301 = false, taste1332 = null, raum1734 = null }) {
    const u = this.uebergang; if (!u || u.ende) return; const { a, b, neu } = u
    if (u.fluss) return this.#ueberblenden(u, schlag, ab, taste1301, taste1332, raum1734)
    if (u.art) return this.#uebergib(u, ab, schlag)
    if (u.kurz) a.spur.rest.auf(0, ab, Math.max(.25, schlag - ab - .25))
    // Mit dem letzten Buchstaben gehören Mitten und Höhen der neuen Platte, unten trägt noch die alte. Ein Schlag Luft, dann der neue Bass auf der Eins.
    const luft = NAHT === 'fest' ? Math.max(ab, schlag - 1) : ab; if (luft > ab) { if (!u.kurz) a.spur.rest.auf(dB(-9), ab, .5); a.hoch.auf(-14, ab, .5) }
    a.spur.bass.auf(0, luft); a.tief.auf(-24, luft); a.pegel.auf(dB(-14), luft, luft > ab ? .1 : .5); b.pegel.auf(1, ab, 1); b.hochpass.auf(170, ab, .25); this.steigung?.ende(schlag); if (!this.atem && !u.kurz) this.klang?.spiele('beckenRueck', schlag, { rueck: true, staerke: .7 })
    b.offen(schlag); this.#wucht(b, schlag); b.deck.schleife(null); b.deck.springe(schlag, this.#eintritt(neu)); if (u.stufe) a.deck.schleife(u.takt, 4)
    // Vier Takte lang reden die beiden noch miteinander: Vom Alten bleiben die Becken und die Farbe, ohne Bauch. Ein glatter Schnitt klang im blinden Hören klinisch.
    if (luft > ab) { a.spur.rest.auf(u.kurz ? 0 : dB(-3), schlag, 1); a.hoch.auf(-4, schlag, 1) }
    a.hochpass.auf(340, schlag, 1); a.spur.schlagzeug.auf(dB(-4), schlag, 1); a.spur.schlagzeug.auf(0, schlag + 16, 12); a.hoch.auf(-10, schlag + 8, 20); a.pegel.auf(dB(-3), schlag, 2); a.pegel.auf(0, schlag + 12, 20)
    u.tausch = schlag; u.ende = schlag + 32; this.drops = 0; this.mischer.tausche(); if (!this.atem && !u.kurz) this.klang?.spiele('einschlag', schlag, { staerke: .7 }); this.bus.sende('stueck-an', { stueck: neu, schlag })
  }
  /** Was vom Übergang noch läuft, verstummt: nach dem Tausch die alte Platte, davor die neue, die noch keiner gehört hat. */
  #deckBweg(schlag) { const u = this.uebergang; if (u) { const nie = u.ende ? null : u.b.deck.stueck; (u.ende ? u.a : u.b).deck.stoppe(schlag, 0.03); this.uebergang = null; if (nie) this.bus.sende('stueck-zurueck', { stueck: nie }) } } // sie übernahm nie, etwa weil der Takt-Modus dazwischenkam: zurück in den Koffer, sonst käme in diesem Raum keine neue mehr

  /** Bass oder Kick kommt. War die Spur gar nicht weg, fehlt sie erst einen Schlag lang und landet dann mit etwas mehr Bauch. So stimmt „Der Bass darf rein.“ auch ohne Vorgeschichte. */
  #kommt(k, n, schlag) {
    const u = this.uebergang; if (u?.ende && schlag < (u.tausch ?? u.ende - 32)) return // der Tausch steht schon fest, Bass und Kick der neuen Platte kommen auf ihrer Eins
    const spur = k.spur[n], bass = n === 'bass', da = spur.bei(this.uhr.zeitFuer(schlag)) > .5, land = schlag + 1
    if (!da || (u && !u.ende) || !['groove', 'drop', 'rollen'].includes(this.moment)) { spur.auf(1, schlag); if (bass) k.hochpass.auf(10, schlag); return }
    if (bass) { spur.auf(0, schlag); spur.auf(1, land) } // bei der Kick laufen die Becken weiter. Mit dem ganzen Schlagzeug weg klang die Lücke wie ein Aussetzer (blind 5 von 10)
    k.hochpass.auf(bass ? 130 : KICKLOS, schlag, .1); k.hochpass.auf(10, land - .25, .25) // springt er in einem Zug auf, schlägt der Bauch 8 dB zu laut ein (gemessen)
    k.tief.auf(LANDUNG, land); k.tief.auf(0, land + 8, 8)
  }

  /** Sechs Motoren ziehen sechs Metalljalousien, jeder an seinem Fenster links vom Pult. 'alle': fast zugleich, 'reihe': Fenster für Fenster vom Pult zur Bar. */
  #jalousien({ schlag, auf = true, wie = 'alle', takte = 2 }) {
    for (let i = 0; i < 6; i++) this.klang?.spiele(auf ? 'jalousie_auf' : 'jalousie_zu', schlag + (wie === 'reihe' ? i * takte * 4 / 6 : [0, .22, .09, .31, .15, .4][i]), { variante: i, satz: 'dinge', staerke: wie === 'reihe' ? 1 : .7 })
  }

  /** Wörter, die am Pult drehen. Immer am Ohr hörbar, nie zerstörerisch. */
  #wirkung({ name, schlag, staerke, paar, einzeilig, begrenzt }) {
    if (this.auslauf) return
    if (this.bus.musikfluss && FLUSS.has(this.moment) &&
        (this.moment !== 'groove' && this.moment !== 'ankommen' || paar ||
          ['kick', 'bass', 'kick_weg', 'kick_da', 'bass_weg', 'bass_da', 'still', 'stampfen',
            'loop', 'loop_los', 'hall', 'hall_clap', 'dumpf', 'hoehen_weg', 'hoehen_da', 'echo', 'hihat'].includes(name))) {
      // Ein eigenes Wort darf seine Spur kurz hervorheben. Keine
      // Unterbrechung der übrigen Spuren, kein erneuter Anschlag.
      if ((this.moment === 'groove' || this.moment === 'ankommen') &&
          ['kick', 'bass'].includes(name) && !this.uebergang) {
        const spur = this.mischer.vorn.spur[name === 'kick' ? 'schlagzeug' : 'bass']
        spur.auf(dB(.75), schlag, .25); spur.auf(1, schlag + .5, 1)
      }
      return
    }
    const k = this.mischer.vorn, imAufbau = this.moment === 'aufbau' || this.moment === 'halt'
    if (name === 'still') this.mischer.pult?.clapZu?.(schlag)
    const klein = this.moment === 'klein' && Number.isFinite(this.kleinBis)
    if (this.handpult && (name === 'kick_da' || name === 'bass_da')) {
      const n = name === 'kick_da' ? 'schlagzeug' : 'bass'
      const x = this.fehlt.get(n)
      if (x) {
        x.bis = schlag
        if (n === 'schlagzeug') this.handpult.kickFehlt = true
        if (this.weg) k.spur[n].auf(1, schlag, .16)
        else this.handpult.stelle(schlag, .16)
      }
      return
    }
    if (paar) {
      const bassgriff = klein && (name === 'bass_weg' || name === 'bass_da')
      if (this.weg || schlag < this.freiAb || !(LAEUFT.has(this.moment) || this.moment === 'drop' || bassgriff)) return
      const g = this.mischer.pult?.greife(name, schlag, paar, name === 'kick_weg' ? k.spur.schlagzeug : k.spur.bass, einzeilig, begrenzt)
      if (g && bassgriff && name === 'bass_da') k.hochpass.auf(10, schlag, .1)
      if (g) { this.letzterGriff = this.uhr.jetzt(); this.bus.sende('griff', { name, paar, schlag, ...g, bpm: this.uhr.bpmBei(schlag) }) }
      return
    }
    if (name === 'rollladen' && imAufbau) return // die sechs Motoren laufen auf der Eins an, siehe #jalousien. Hier käme derselbe Klang fast eine Sekunde zu früh
    if (name === 'hall_clap' && (imAufbau || schlag < (this.wuchtAb ?? -Infinity) + 8)) return
    const zurueck = klein && name === 'bass_weg' ? Math.max(this.kleinBis, schlag + 16) : schlag + 16
    switch (name) {
      case 'bass_weg': if (this.moment === 'aufbau') this.fehlt.set('bass', { ab: schlag, bis: Infinity }); k.spur.bass.auf(0, schlag); k.hochpass.auf(130, schlag, 1); if (!imAufbau) { k.spur.bass.auf(1, zurueck); k.hochpass.auf(10, zurueck) } break
      case 'bass_da': if (!imAufbau) this.#kommt(k, 'bass', schlag); break
      case 'kick_weg': if (this.moment === 'aufbau') { this.fehlt.set('schlagzeug', { ab: schlag, bis: Infinity }) } k.spur.schlagzeug.auf(0, schlag); if (!imAufbau) k.spur.schlagzeug.auf(1, zurueck); break
      case 'kick_da': if (!imAufbau) this.#kommt(k, 'schlagzeug', schlag); break
      case 'still': if (this.weg) break; k.pegel.auf(.18, schlag, .25); k.pegel.auf(1, schlag + 1, .25); break // ein Schlag, wie in daten/wirkungen.json. Vier klangen in Break und Aufbau wie ein Ausfall. Hinter einer Tür steht der Pegel anders, dort nichts
      // Wer den Bass oder die Kick beim Namen nennt, bekommt sie: Sie tritt vor, alles andere einen Schritt zurück. Er fehlt dabei nie. Nur wo beide laufen, in Break und Aufbau hat der DJ anderes vor
      case 'bass': if (!LAEUFT.has(this.moment) || this.uebergang && !(this.uebergang.tausch <= schlag)) break; k.hochpass.auf(10, schlag); k.spur.bass.auf(dB(2.5), schlag, .25); k.spur.schlagzeug.auf(dB(-3), schlag, .25); k.spur.rest.auf(dB(-6), schlag, .25); for (const s of Object.values(k.spur)) s.auf(1, schlag + 8, .5); break
      case 'kick': if (!LAEUFT.has(this.moment) || this.uebergang && !(this.uebergang.tausch <= schlag)) break; k.spur.schlagzeug.auf(1, schlag); for (const n of ['bass', 'rest']) { k.spur[n].auf(dB(-10), schlag, .1); k.spur[n].auf(1, schlag + 4) } break
      case 'stampfen': for (let i = 0; i < 4; i++) this.klang?.spiele(name, schlag + i, { staerke: staerke * (i % 2 ? .85 : 1), satz: 'dinge' }); break
      default: {
        if (LEUTE.has(name)) break
        // Vor der Tür, im Gang und am Feuer gibt es kein Pult. Im Übergang gleitet das Tempo, dort liefe ein Loop auseinander: Es wird ein Echo
        const pult = !this.weg && !['einlass', 'halt', 'gehen', 'rast', 'ende'].includes(this.moment), griff = name === 'loop' && this.uebergang ? 'echo' : name, g = pult ? this.mischer.pult?.greife(griff, schlag) : null
        if (g) this.bus.sende('griff', { name: griff, schlag, bis: g.bis, bpm: this.uhr.bpmBei(schlag) }); else if (!this.klang?.spiele(name, schlag, { staerke, satz: 'dinge' })) this.klang?.spiele(name, schlag, { staerke }) // erst das genannte Ding, dann die Klänge des Raums
      }
    }
  }

  #reserve(d, jetzt, vorlauf = NETZ) {
    if (!d.stueck || !d.laeuft || d.schleifen) return
    const ende = this.bus.musikfluss ? spielende(d.stueck) : d.stueck.takte
    if (!(d.taktBei(jetzt) > ende - vorlauf)) return
    const v = this.#rundlauf(ende - 8)
    d.springe(this.uhr.naechster(4, .1), v.takt)
    d.schleife(v.takt, v.laenge)
  }

  /** Etwa 40 mal je Sekunde. */
  tick() {
    this.landung?.echo.pruefe()
    this.landung?.wirbel.pruefe()
    if (this.innenRate && this.uhr.schlagGeplant() >= this.innenRate.bis) {
      this.innenRate.param.automationRate = 'k-rate'
      this.innenRate = null
    }
    // Eine Platte kann später im Nachbarraum wiederkommen.
    // In K-Street und Waterbridge bleibt nur die Auswahl unangetastet.
    this.gehoertes.hoere(this.mischer, this.uhr)
    const neu = this.uebernahme
    if (neu && this.uhr.schlagAmOhr() >= neu.schlag) {
      this.uebernahme = null
      if (this.stueck === neu.stueck) this.bus.sende(neu.radio ? 'radio-am-ohr' : 'stueck-am-ohr', neu)
    }
    const jetzt = this.uhr.schlagGeplant()
    if(this.offen248)this.#nachladen248(jetzt)
    if (this.auslauf) {
      uebernimm(this)
      if (jetzt < this.auslauf.p.text) { this.mischer.tick(jetzt + 1.5); return }
      this.auslauf = null
    }
    const d = this.mischer.vorn.deck; this.handpult?.tick(jetzt)
    const pult = this.mischer.pult, paar = pult?.paar
    if (paar && !paar.ruht) {
      const stille = this.uhr.jetzt() - this.letzterGriff
      if (paar.einzeilig) {
        // Vor der letzten möglichen Eins reicht schon ein ausgebliebener Anschlag.
        const letzte = Math.floor(pult.bis[paar.name] / 4) * 4
        if (stille >= 5 || (jetzt >= letzte - .25 && stille > paar.abstand)) {
          const ende = pult.ruhe(this.uhr.naechster(4))
          if (ende) this.bus.sende('griff-ende', ende)
        }
      } else if (!paar.begrenzt && stille >= 12) pult.ruhe(jetzt)
    }
    if (jetzt >= this.uebergang?.ende) { this.uebergang.a.deck.stoppe(this.uhr.naechster(1)); this.uebergang = null }
    if (!this.bus.musikfluss) this.#loslassen(jetzt, d)
    // Groove verlängern, solange noch getippt wird: an der Grenze acht Takte zurück, auf der Phrase
    if ((this.moment === 'groove' || this.moment === 'ankommen' || this.moment === 'klein' || this.moment === 'einlass' || this.moment === 'rollen' || this.moment === 'ausklang' || (this.moment === 'uebergang' && !this.uebergang?.ende)) && this.grenze && !d.schleifen && d.laeuft && d.taktBei(jetzt) > this.grenze - 2) {
      if (!this.ziel || jetzt >= this.ziel.ab) { const v = this.ziel ? { takt: this.grenze - this.ziel.laenge, laenge: this.ziel.laenge } : this.#rundlauf(this.grenze), t = d.taktBei(jetzt); const ende = imRaster(jetzt + (v.takt + v.laenge - t) * 4, jetzt, v.laenge * 4) ?? jetzt; this.#kreise(v, ende - v.laenge * 4) }
    }
    if (!this.bus.musikfluss && this.merken) this.#frisch(jetzt)
    this.#atmeImWechsel(jetzt); this.#weiterImGroove(jetzt); this.#weiterImUebergang(jetzt)
    // Das letzte Netz: Was auch immer schiefging, eine Platte läuft nie in ihr Ende. Vier Takte davor geht es in den Groove und dort im Kreis, bis jemand etwas anderes will
    if (this.moment !== 'ende' && (this.bus.musikfluss || this.moment !== 'halt')) this.#reserve(d, jetzt)
    // Einsätze, die schon in der Platte stehen, bekommt das Licht einen Schlag vorher gesagt
    if (this.bus.musikfluss && this.einsaetze?.length) {
      while (this.einsaetze.length && this.einsaetze[0].takt < d.taktBei(jetzt) - .025) this.einsaetze.shift()
    }
    const e = this.einsaetze?.[0]; if (e && (this.moment === 'groove' || this.bus.musikfluss && this.moment === 'rollen') && d.laeuft && !d.schleifen && d.taktBei(jetzt) > e.takt - .3) { this.einsaetze.shift(); this.bus.sende('einsatz', { schlag: Math.round((jetzt + (e.takt - d.taktBei(jetzt)) * 4) * 4) / 4, staerke: e.staerke ?? .5 }) }
    this.mischer.tick(jetzt + 1.5); this.steigung?.tick(); this.zugabe?.tick()
  }
}

const aktiv207 = new URLSearchParams(suchstand213).get("uebergang207") !== "0"
function plan207(u, ab, eins, uhr, cue, boden, ende, gesang, mittel) {
  const d = u.a.deck, alt = d.stueck, neu = u.neu
  if (!alt || alt.id === neu.id || !d.laeuft || !Number.isInteger(cue) || cue < 0 ||
      !Number.isFinite(ab) || !Number.isFinite(eins) || eins - uhr.schlagGeplant() < .5 ||
      ![alt, neu].every(s => s.pegelJeTakt?.rest?.length === s.takte &&
        s.pegelJeTakt?.schlagzeug?.length === s.takte && s.bpm > 0)) return null
  const tempo = s => s.spieltempo ?? s.bpm
  const sprung = Math.abs(tempo(neu) / tempo(alt) - 1)
  if (sprung > .15) return null
  const knapp = boden < cue + 8
  const loop = d.schleifen
  let t = d.taktBei(eins)
  if (loop && t >= loop.takt + loop.laenge && loop.laenge > 0)
    t = loop.takt + ((t - loop.takt) % loop.laenge)
  if (!Number.isFinite(t) || t < 0 || !Number.isFinite(ende) || cue + 4 >= neu.takte) return null

  // Kein neues Aufsetzen von A für die lange Blende. Die vorhandene
  // Schleife bleibt unter Deck.tick. Ohne Schleife zählen die echten Ränder.
  let raum = 8
  if (loop) raum = Math.min(4, loop.laenge)
  else {
    raum = Math.min(raum, ende - t - .125)
    for (const p of Object.values(alt.puffer ?? {}))
      if (p?.duration > 0) raum = Math.min(raum, (p.duration - alt.erster) * alt.bpm / 240 - t - .125)
    if (t >= alt.ausstieg) raum = Math.min(raum, 2)
    else if (t < alt.ausstieg) raum = Math.min(raum, alt.ausstieg - t)
    for (const x of alt.drops ?? []) if (x.staerke >= .5 && x.takt >= t)
      raum = Math.min(raum, Math.max(1, x.takt - t))
  }
  for (const x of neu.drops ?? []) if (x.staerke >= .5 && x.takt > cue)
    raum = Math.min(raum, x.takt - cue)
  const stimme = gesang(alt, t, raum) || gesang(neu, cue, raum)
  if (knapp || sprung > .06 || stimme) raum = Math.min(raum, 4)
  if (sprung > .11 || Math.abs(alt.phaseMs - neu.phaseMs) > 12) raum = Math.min(raum, 2)
  const takte = [8, 4, 2, 1].find(n => n <= raum + 1e-5)
  if (!takte) return null

  // Der erste Ton von B darf nie vor der Freigabe liegen. Nur ganze
  // Takte der vorhandenen Aufnahme vor dem ausgewählten Einstieg nehmen.
  const frei = eins - Math.max(ab, uhr.schlagGeplant() + .2)
  let vor = [16, 8, 4].find(n => n <= frei + 1e-5 && n <= takte * 4 &&
    cue - n / 4 >= (neu.einstieg ?? 0) && !gesang(neu, cue - n / 4, n / 4) &&
    mittel(neu.pegelJeTakt.schlagzeug, cue - n / 4, n / 4) >= -33) ?? 0
  if(!vor&&u.nachgeladen259&&((alt.id==='wishes'&&neu.id==='blossom'&&cue===64)||(aktiv1198&&passt1198(u,t,cue,ab,eins,takte,stimme)))&&
     frei>=1&&cue-1>=(neu.einstieg??0)&&!gesang(neu,cue-1,1)&&
     mittel(neu.pegelJeTakt.schlagzeug,cue-1,1)>=-33)vor=1
  const farbe = mittel(alt.pegelJeTakt.rest, Math.floor(t), Math.min(takte, 4)) -
    mittel(neu.pegelJeTakt.rest, cue, Math.min(takte, 4))
  const restA = stimme ? .19 : Math.min(.77, Math.max(.32, .68 * 10 ** (-farbe / 40)))
  const restB = stimme || farbe < -5 ? .94 : .69
  return { ab, eins, vor, takt: cue - vor / 4, cue, dauer: takte * 4,
    restA, restB, knapp, stimme, sprung, schleife: !!loop }
}
function blende207(u, plan, ankunft1734=false, wahl1905=false) {
  const { a, b } = u
  const { eins: s, vor, takt, dauer: n, restA, restB } = plan
  const beginn = s - vor
  const gain834=einstieg834(u,plan)
  const gain1734=ankunft1734?10**(-3/20):gain834
  // B war stumm. Auch bei Cue null die Regler vor dem ersten Kick öffnen.
  b.offen(beginn - .125)
  const einlass1905=passt1905(u,plan,ankunft1734,wahl1905)
  b.deck.springe(beginn, takt)
  if (vor) {
    // Deck.springe setzt die Quellen vier Millisekunden früher an.
    b.pegel.auf(0, beginn - .1, 0, 0)
    b.tief.auf(-18, beginn - .08)
    b.spur.bass.auf(0, beginn - .08)
    b.spur.rest.auf(.38, beginn - .08)
    b.hoch.auf(-2, beginn - .08)
    if (!vorlauf892(u,plan,gain834,aktiv892)) {
      b.pegel.auf(.42, beginn, vor - .75, 0)
      b.pegel.auf(gain1734, s - .75, .73)
    }
    b.hoch.auf(0, s - 1, .98)
    b.tief.auf(0, s - .5, .48)
    b.spur.bass.auf(1, s - .3, .28)
    b.spur.rest.auf(restB, s - .75, .73)
  } else {
    b.pegel.auf(gain1734, s - .115, .095, 0)
    b.spur.rest.auf(restB, s - .08)
  }
  // Unter 140 Hz trägt auch die Kick. A daher als ganzen Zug filtern.
  // B führt ab der Eins. Die Mitten wechseln langsamer als die Tiefen.
  const weich = vor===1 ? Math.min(1.5,s-plan.ab) : vor ? 1.5 : .48
  const m228=a.deck.stueck?.id==='see-the-abyss'&&b.deck.stueck?.id==='morovvat'&&plan.cue===16&&n>=8&&s-plan.ab>=1.5
  const ab226=m228?ausblendung226(plan,b.deck.uhr):null
  const band228=ab226!==null
  if(band228){
    a.spur.bass.auf(0,s-.28,.26)
    a.hochpass.auf(390,s-.48,.47)
    a.spur.schlagzeug.auf(.76,s-.53,.53)
    a.spur.schlagzeug.auf(.49,s,3.8)
    a.spur.schlagzeug.auf(0,s+3.8,4.2)
  } else {
  a.hochpass.auf(190, s - .48, .46)
  a.spur.bass.auf(0, s - .35, .33)
  a.spur.schlagzeug.auf(.38, s - .45, .43)
  }
  a.spur.rest.auf(einlass1905 ? .55 : restA, s - weich, weich)
  if(!einlass1905)a.hoch.auf(band228?-.4:-3, s - weich, weich)
  a.pegel.auf(.86, s - weich, weich)
  const mitte = Math.min(8, n * .5)
  if(ankunft1734)b.pegel.auf(1,s+1,5)
  else if(gain834<1){b.pegel.auf(1,s,4);plan.gain834=gain834}
  b.spur.rest.auf(1, s, mitte)
  a.spur.rest.auf(.08, einlass1905 ? s+1 : s, mitte)
  if (ab226 === null) a.spur.schlagzeug.auf(.23, s, n * .5)
  if(!einlass1905)a.hoch.auf(-9, s, band228?8:n)
  a.pegel.auf(.68, s, n * .5)
  a.pegel.auf(0, s + n * .5, n * .5)
  if(einlass1905)farbe1905(u,s)
  u.mix207 = plan
}

function ausblendung226(plan, uhr) {
  const { ab, eins, vor, dauer } = plan
  if (vor !== 0 || !Number.isFinite(ab) || !Number.isFinite(eins) ||
      eins - ab < .5 || ![4, 8, 16, 32].includes(dauer)) return null
  const ende = uhr.zeitFuer(eins), start = ende - .005
  const von = uhr.schlagFuer(start)
  if (!(Number.isFinite(von) && von >= ab && von < eins &&
        Number.isFinite(ende) && start >= uhr.jetzt())) return null
  return von
}

const aktiv834 = new URLSearchParams(globalThis.location?.search).get('wechsel834')==='1'
function einstieg834(u,plan) {
  const d=u.a.deck, ziel=u.b.deck.stueck
  if (!aktiv834 || !d.laeuft || d.schleifen || plan.schleife || plan.stimme ||
      d.stueck?.id!=='happy-people' || !Number.isFinite(plan.eins) ||
      Math.abs(d.taktBei(plan.eins)-152)>1e-6 || !Number.isFinite(d.taktBei(plan.eins)) ||
      plan.dauer<4 || !ziel || u.neu!==ziel) return 1
  // Die B-Kick bleibt auf der Eins. Die ersten vier Schläge führen
  // den ganzen Zug in den bestehenden Abgleich. Keine zweite Bassfahrt.
  const db = ziel.id==='kerfuffle-gil' && plan.cue===80 ? 1.5 :
    ziel.id==='footwork' && plan.cue===28 ? .75 : 0
  return 10**(-db/20)
}

function vorlauf892(u,p,gain,aktiv) {
  if(!aktiv || gain!==1 || !u?.fluss || u.nachgeladen259 || p?.vor!==4 ||
     p.dauer!==32 || p.cue!==80 || p.takt!==79 || p.schleife || p.stimme ||
     !Number.isFinite(p.eins) || !Number.isFinite(p.ab) || p.eins-p.ab!==4) return false
  const a=u.a?.deck,b=u.b?.deck,alt=a?.stueck,neu=b?.stueck
  if(!a?.laeuft || !b?.laeuft || a.schleifen || b.schleifen ||
     alt?.id!=='happy-people' || neu?.id!=='kerfuffle-gil' || u.neu!==neu ||
     alt.bpm!==121 || neu.bpm!==125 || alt.raeume?.length!==1 || alt.raeume[0]!=='sunrise' ||
     !neu.raeume?.includes('sunrise') || !a.uhr || a.uhr!==b.uhr) return false
  const s=p.eins,takt=a.taktBei(s)
  if(!Number.isFinite(takt) || Math.abs(takt-152)>1e-6) return false
  const uhr=a.uhr
  const [start,zwei,altKnick,halb,offen]=[-4,-2,-.75,-.5,-.02].map(x=>uhr.zeitFuer(s+x))
  if(![start,zwei,altKnick,halb,offen].every(Number.isFinite) ||
     !(uhr.jetzt()<start && start<zwei && zwei<altKnick && altKnick<halb && halb<offen)) return false
  // Regler.auf interpoliert in Sekunden. Den alten Weg an beiden
  // Grenzen auch bei einer Tempotreppe in derselben Einheit berechnen.
  const von=.42*(zwei-start)/(altKnick-start)
  const bis=.42+.58*(halb-altKnick)/(offen-altKnick)
  if(!(von>0&&von<.42&&bis>.54&&bis<1)) return false
  const r=u.b.pegel
  r.auf(von,s-4,2,0)
  r.auf(.54,s-2,1)
  r.auf(bis,s-1,.5)
  r.auf(1,s-.5,.48)
  p.bruecke892=true
  return true
}
const schalter892 = new URLSearchParams(globalThis.location?.search)
const aktiv892 = !aktiv834 && schalter892.getAll('bruecke892').length===1 && schalter892.get('bruecke892')==='1'

const frage1198=new URLSearchParams(globalThis.location?.search).getAll("vorlauf1198")
const aktiv1198=frage1198.length===1 && frage1198[0]==="1"
function passt1198(u,t,cue,ab,eins,takte,stimme) {
  const d=u?.a?.deck,b=u?.b?.deck,alt=d?.stueck,neu=u?.neu
  return u?.nachgeladen259===true && u.fluss===true && !u.ende &&
    d?.laeuft===true && !d.schleifen && b?.stueck===neu && !b?.laeuft && !b?.schleifen &&
    alt?.id==='white' && neu?.id==='ai-chous' &&
    alt.raeume?.includes('waterbridge')===true && neu.raeume?.includes('waterbridge')===true &&
    Math.abs(t-216)<1e-6 && cue===120 && takte===1 && !stimme &&
    [1,2].includes(eins-ab) && Math.abs(alt.phaseMs-neu.phaseMs)<=1 &&
    !(neu.drops??[]).some(x=>x.staerke>=.5 && x.takt>=119 && x.takt<=120)
}

function zug1301(t,u,p){
  if(!u||t.uebergang!==u||!u.fluss||u.ende!=null||t.moment!=='uebergang'||
     !t.bus?.musikfluss||t.bus.leise||t.weg||t.leise||t.auslauf||t.offen248||t.landung?.ruht||
     p.vor!==0||p.cue!==8||p.takt!==8||p.eins-p.ab!==7||p.dauer!==32||p.schleife||
     p.stimme||p.knapp||!Number.isInteger(p.ab))return false
  const {a,b}=u,d=a?.deck,alt=d?.stueck,neu=b?.deck?.stueck,h=a?.hoch
  if(!d?.laeuft||d.schleifen||!neu||neu!==u.neu||alt?.id!=='wishes'||neu.id!=='white'||
     t.mischer?.vorn!==a||t.mischer?.hinten!==b||h?.uhr!==t.uhr||b.hoch?.uhr!==t.uhr||
     !alt.raeume?.includes('waterbridge')||!neu.raeume?.includes('waterbridge')||
     !(Math.abs(d.taktBei(p.eins)-174)<.001)||!h?.kurve?.length)return false
  const jetzt=t.uhr.schlagGeplant(),start=p.ab-.5,stand=h.kurve.at(-1)
  if(!(start-jetzt>=.15&&start-jetzt<=.47)||t.uhr.bpmBei(jetzt)!==125||t.uhr.bpmBei(p.eins)!==125||
     !(Math.abs(d.taktBei(jetzt)+(p.eins-jetzt)/4-174)<.001)||
     !(stand.bis<=t.uhr.zeitFuer(jetzt))||stand.tau||stand.nach!==h.ziel||
     !Number.isFinite(h.ziel)||h.ziel< -6||h.ziel>2)return false
  const lauf=d.laeufe?.findLast(x=>x.ab<=jetzt&&x.bis>p.eins)
  if(!lauf||lauf.quellen?.length!==3||!lauf.quellen.every(q=>q.quelle?.buffer))return false
  // Die nächste Achtel nimmt die obere Kante zurück. Am ganzen Schlag
  // setzt die Rückfahrt ein und ist fünf Schläge vor dem Tausch beendet.
  const wert=h.ziel
  h.auf(wert-7,start,.18)
  h.auf(wert,p.ab,1.125)
  return true
}

function zug1332(t,u,p,raum,gesang){
  const marke1415=raum?.anschlag1415===true?raum:null
  if(marke1415)raum=marke1415.raum
  if(!raum||!u||!p||t.uebergang!==u||!u.fluss||u.ende!=null||u.nachgeladen259||
    t.moment!=='uebergang'||!t.bus?.musikfluss||t.bus.leise||t.weg||t.leise||
    t.auslauf||t.offen248||t.landung?.ruht||p.vor!==0||p.dauer!==32||
    p.eins-p.ab!==7||!Number.isInteger(p.ab)||p.cue!==p.takt||!Number.isInteger(p.cue)||
    p.cue<0||p.schleife||p.stimme||p.knapp||!(p.sprung>=0&&p.sprung<=.06))return false
  const {a,b}=u,d=a?.deck,alt=d?.stueck,neu=b?.deck?.stueck,h=a?.hoch,c=t.uhr
  if(!c||!d?.laeuft||d.schleifen||!neu||neu!==u.neu||b.deck.laeuft||b.deck.schleifen||
    !alt?.id||!neu.id||alt.id===neu.id||!alt.raeume?.includes(raum)||!neu.raeume?.includes(raum)||
    t.mischer?.vorn!==a||t.mischer?.hinten!==b||h?.uhr!==c||b.hoch?.uhr!==c||
    !Array.isArray(alt.drops)||!Array.isArray(neu.drops)||
    !['schlagzeug','rest','bass'].every(k=>neu.puffer?.[k]))return false
  const jetzt=c.schlagGeplant(),start=p.ab-.5,sek=c.zeitFuer(jetzt),bis=p.eins-.48
  const warte=c.zeitFuer(start)-sek,bpm=c.bpmBei(jetzt),ziel=neu.spieltempo??neu.bpm
  if(!(warte>=.100&&warte<=.180&&c.zeitFuer(bis)-sek>=3.4&&bpm>0&&
    Math.abs(bpm-ziel)<.001&&Math.abs((bis-jetzt)*60/bpm-(c.zeitFuer(bis)-sek))<.00001)||
    ![start,p.ab,p.ab+1,bis,p.eins].every(n=>Math.abs(c.bpmBei(n)-bpm)<.001))return false
  const takt=d.taktBei(p.eins),von=d.taktBei(jetzt)
  if(!(von>=0&&Math.abs(von+(p.eins-jetzt)/4-takt)<.001)||
    gesang(alt,von,takt-von)||alt.drops.some(x=>x.staerke>=.5&&x.takt>=von&&x.takt<=takt)||
    neu.drops.filter(x=>x.staerke>=.5&&x.takt===p.cue).length!==1)return false
  const lauf=d.laeufe?.findLast(x=>x.ab<=jetzt&&x.bis>p.eins)
  if(lauf?.quellen?.length!==3||!lauf.quellen.every(q=>q.quelle?.buffer&&
    q.start226<=sek&&q.ende227>c.zeitFuer(p.eins))||!t.bus.hoerbar225?.(jetzt,alt.id))return false
  for(const regler of [h,a.pegel,a.spur?.schlagzeug,a.spur?.rest,a.spur?.bass]){
    const stand=regler?.kurve?.at(-1)
    if(!stand||!(stand.bis<=sek)||stand.tau||stand.nach!==regler.ziel||
      !Number.isFinite(regler.ziel)||(regler!==h&&regler.ziel<=0))return false
  }
  if(h.ziel< -6||h.ziel>2)return false
  if(marke1415)return t.mischer.hand1415?.(marke1415,u,p)===true
  const wert=h.ziel
  h.auf(wert-5,start,.18)
  h.auf(wert,p.ab,.75)
  return true
}

function passt1734(t,u,p,raum){
  if(!['kstreet','rombus'].includes(raum)||!p||!t?.bus?.musikfluss||t.bus.leise||t.weg||t.leise||
    t.moment!=='uebergang'||t.auslauf||!u?.fluss||u!==t.uebergang||u.ende||u.nachgeladen259||
    u.a!==t.mischer?.vorn||u.b!==t.mischer?.hinten||p.stimme!==false||p.schleife!==false||
    p.knapp!==false||!Number.isInteger(p.eins)||!Number.isInteger(p.ab))return false
  const a=u.a?.deck,b=u.b?.deck,alt=a?.stueck,neu=b?.stueck
  if(!a?.laeuft||a.schleifen||!b||b.laeuft||b.schleifen||u.neu!==neu||
    !alt?.raeume?.includes(raum)||!neu?.raeume?.includes(raum))return false
  const kstreet=raum==='kstreet'
  if(kstreet?!(alt.id==='paramo2-magdalena'&&alt.bpm===134&&neu.id==='neogafric'&&neu.bpm===130&&
    p.cue===32&&p.takt===31&&p.vor===4&&p.dauer===4&&p.eins-p.ab===6):
    !(alt.id==='ai-chous'&&alt.bpm===129&&neu.id==='torture-chamber'&&neu.bpm===136&&
    p.cue===0&&p.takt===0&&p.vor===0&&p.dauer===8&&p.eins-p.ab===7))return false
  const takt=a.taktBei(p.eins),tempo=t.uhr.bpmBei(p.eins)
  return Math.abs(takt-(kstreet?120:291))<.00001&&Math.abs(tempo-neu.bpm)<.00001
}

function passt1905(u,p,ankunft,wahl){
  if(ankunft!==true||wahl!==true||!u?.fluss||u.nachgeladen259||!Number.isInteger(p?.eins)||
    !Number.isInteger(p.ab)||p.eins-p.ab!==7||p.dauer!==8||p.vor!==0||p.takt!==0||p.cue!==0||
    p.stimme!==false||p.schleife!==false||p.knapp!==false||p.restB!==.69||
    !Number.isFinite(p.restA)||Math.abs(p.restA-.44205054625199575)>1e-10)return false
  const {a,b}=u,alt=a?.deck,neu=b?.deck,r=p.eins,zeit=alt?.uhr
  if(!alt?.laeuft||alt.schleifen||!neu||neu.laeuft||neu.schleifen||neu.stueck!==u.neu||
    alt.stueck?.id!=='ai-chous'||alt.stueck.bpm!==129||neu.stueck?.id!=='torture-chamber'||
    neu.stueck.bpm!==136||a.hoch?.ziel!==0||b.hoch?.ziel!==0||!zeit||
    typeof zeit.zeitFuer!=='function'||typeof zeit.jetzt!=='function'||typeof zeit.bpmBei!=='function'||
    typeof alt.taktBei!=='function'||!(Math.abs(alt.taktBei(r)-291)<.00001))return false
  const anfang=zeit.zeitFuer(p.ab),jetzt=zeit.jetzt(),rest=a.spur?.rest
  if(!Number.isFinite(jetzt)||!Number.isFinite(anfang)||jetzt>=anfang||
    !Array.isArray(rest?.kurve)||typeof rest.bei!=='function')return false
  for(let i=p.ab;i<=r+8;i++){
    if(!(Math.abs(zeit.bpmBei(i)-136)<.00001))return false
  }
  const z=rest.kurve.at(-1),start=zeit.zeitFuer(r-.48)
  return !!z&&!z.tau&&z.bis<=start&&Number.isFinite(start)&&rest.bei(start)===1
}
function farbe1905(u,r){
  const alt=[[1.45,-7,2],[3.25,-5,1.75],[3.5,-3.25,1],[1.8,-2.25,1.5],[.9,-.75,.75],
    [-2.1,0,3],[-7,3,3],[-9,6,2]]
  const neu=[[-10.35,-.09,.06],[-9.9,0,1],[-8.6,1,1],[-2,2,4],[-.65,6,1],[0,7,1]]
  for(const [z,k] of [[alt,u.a],[neu,u.b]])for(const [wert,ab,dauer] of z)k.hoch.auf(wert,r+ab,dauer)
}
