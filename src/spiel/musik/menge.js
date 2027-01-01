import {oeffne177} from './kickkarte.js'
/**
 * Die drei Gespräche laufen über den Schnitt hinweg. Jedes hat seine eigenen Pausen
 * und seinen festen Platz. Vor der Eins bleibt nur der Raum, hinter ihr tanzen alle.
 * eigen: false stellt die bisherige Regie wieder her, auch für die Fassung ohne Kulisse.
 * Zu jedem Zuruf geht 'zuruf' auf den Bus, damit im Bild derselbe Mensch im selben Augenblick ruft:
 *   { stufe: 1 einer | 2 ein paar | 3 der Raum, schlag, dauer (Schläge), art: 'wuhu' | 'pfiff' | 'jubel', platz: -1 links bis 1 rechts, wer: Kennung, Liste oder null }
 * Ausgang ist der Zug `raus`. Er gehört in den Mengen-Eingang des Raumklangs: Die Leute stehen vor dem Pult, nicht in den Boxen.
 */
import { lebt } from '../kern/leben.js'
import { Regler } from './mischer.js'
import { gruppenort, RUHE_NACH_DROP } from '../kern/komboraum.js'
import { ABEND } from '../kern/plattenende.js'
import { antwort, bereitePublikum, SCHRITT } from './publikum.js'
import { applausplan } from './setapplaus.js'
import { gueltig, landungsrufe } from './landungsrufe.js'
const dB = x => 10 ** (x / 20), klemm = (x, a, b) => Math.min(b, Math.max(a, x))
/** Gemurmel je Moment in Dezibel. Es liegt tief unter der Musik, gehört wird die einzelne Reaktion. In der Stille reden sie leise weiter, in jeder dritten ist es ganz leer (stille). */
/** Gemurmel in dB. Bei -26 lag es im Groove 22 dB unter der Musik, auch in den Mitten: Niemand hörte es, und der Raum wirkte leer (gemessen 26.12., kl_nacht3). */
const REDEN = { einlass: -34, ankommen: -18, groove: -15.5, klein: -16, break: -14, aufbau: -15, halt: -16, drop: -19, rollen: -14.5, uebergang: -15, gehen: -60, rast: -24, ausklang: -16, ende: -15 }
/**
 * Jeder Raum hat seine eigenen Leute. auf: wessen Aufschrei beim Drop (Namen im Klangsatz crowd). stimme: Abspieltempo, unter 1 klingen alle tiefer und schwerer.
 * laut in dB, weite: wie weit außen sie stehen, pfiff: wie oft ein Ruf ein Pfiff ist, eng: wie nah (0 fern, 1 direkt vor dem Pult).
 */
export const RAEUME = {
  kstreet: { rede: 1.5, auf: ['warm', 'party_1', 'party_3'], stimme: .97, laut: 3, weite: .6, pfiff: .22, eng: .9 },
  rombus: { rede: 6, auf: ['rau', 'party_2', 'party_5'], stimme: .9, laut: 1, weite: 1, pfiff: .15, eng: .5 },
  kisskat: { rede: 5.5, auf: ['party_1', 'party_3', 'warm', 'jauchz'], stimme: 1.05, laut: 2, weite: 1, pfiff: .28, eng: .8, lachen: .35 },
  housegarden: { rede: 1, auf: ['warm', 'party_1', 'bar_1'], stimme: .99, laut: 2, weite: .9, pfiff: .1, eng: .7 },
  barn: { rede: 6, auf: ['barn', 'warm'], stimme: .94, laut: -3, weite: .8, pfiff: .06, eng: .6 },
  berghall: { rede: 6.5, auf: ['tief', 'rau'], stimme: .86, laut: 2, weite: 1, pfiff: .08, eng: .3, wenige: true },
  waterbridge: { rede: 4.5, auf: ['party_1', 'warm', 'party_4'], stimme: 1, laut: 0, weite: 1, pfiff: .2, eng: .8 },
  sunrise: { rede: 4.5, auf: ['warm', 'party_1', 'barn'], stimme: .99, laut: 1, weite: .9, pfiff: .15, eng: .7 },
  trezor: { rede: 4, auf: ['rau', 'tief', 'party_2'], stimme: .92, laut: 2, weite: .5, pfiff: .18, eng: .95 },
  globe: { rede: 4, auf: ['warm', 'party_3', 'party_5'], stimme: 1, laut: 1, weite: .95, pfiff: .12, eng: .6, lachen: .2 }
}
/** Drei Grüppchen, die den ganzen Abend an derselben Stelle stehen, jedes mit eigenen Stimmen: links zwei Freundinnen, rechts vorn die Jungs, hinten die von der Bar. So erkennt man Leute wieder, statt nur Rufe zu hören. */
const GRUPPEN = [{ platz: -.62, tiefe: .3, stimmen: ['doppelt', 'bar_8'] }, { platz: .48, tiefe: .12, stimmen: ['mann_1', 'mann_2'] }, { platz: .12, tiefe: .85, stimmen: ['bar_1', 'bar_8'] }]
export const gruppe = (pan, tiefe) => GRUPPEN.reduce((b, g, i) => { const d = Math.abs(g.platz - pan) + .9 * Math.abs(g.tiefe - tiefe); return d < b[0] ? [d, i] : b }, [9, 0])[1]
/** Wie der Raum auf den Drop antwortet, wenn es keine Konserve sein soll: [Schlag, Pegel, Gruppe] je Ruf, dazu wie laut alle zusammen aufatmen (null: gar nicht). Nie zweimal nacheinander dasselbe. */
const ANTWORTEN = [
  { alle: -10, rufe: [[.7, -5, 1], [1.5, -7, 0], [2.75, -8, 2], [4.5, -9, 0]] },
  { alle: null, rufe: [[.9, -5, 0], [2.9, -10, 2]], lachen: [4.2, -9] },
  { alle: -8, rufe: [[3.5, -8, 1]], pfiff: 2.5 },
  { alle: -13, rufe: [[.7, -6, 0], [1.2, -8, 0], [2.7, -6, 1], [3.2, -8, 1]] }
]
/** Solange es den Klangsatz crowd nicht gibt, springen die alten Aufnahmen ein. */
const ALT = { aufschrei: 'jubel', wuhu: 'rufe', pfiff: 'pfiffe', klatscher: 'klatschen' }
/** Diese Klänge macht ein Mund. Jeder meldet sich mit 'stimme', sobald er eingeplant ist. */
const MUND = new Set(['wuhu', 'aufschrei', 'lachen', 'pfiff', 'noch'])
const SAUBER = .97, HAENDE = 9

/** Diese Rufe und Pfiffe spielen nicht mehr: In drei blinden Durchgängen klangen sie nasal, tierisch, abgeschnitten oder wie aus der Geräuschesammlung. Lieber fünf gute als vierzehn. */
export const RAUS = new Set(['bar_3', 'bar_5', 'nah_1', 'klein_1', 'klein_2', 'hoch_2', 'hoch_3', 'hoch_4', 'frau_1', 'finger_1', 'finger_2', 'saal_1', 'saal_4', 'saal_5', 'saal_7'])
/** Zwanzig Minuten Pause je Aufnahme, auch nach einem Raumwechsel.
 * Ausnahmen bei erschöpftem Vorrat siehe #gast. */
const PAUSE = 20 * 60
const EINZELPAUSE = 150

// Nur Stimmen der Landung. Der Abgleich des einzelnen Schnitts und die
// Tiefenstaffel bleiben erhalten. Hände bringen bereits bis zu 9,47 dB
// Abgleich mit. Pfiffe erhalten auch aus der letzten Reihe keinen Zuschlag.
function gastpegel(k, art, r, tiefe, raum, form) {
  const grund = (k.pegel ?? 0) - 3 * tiefe
  if (art === 'klatscher') return Math.min(1, grund + Math.min(r.welle ? -5.5 : -7, r.db))
  if (art === 'pfiff') return Math.min(-8, grund + r.db - 5)
  if (art === 'lachen') return Math.min(-5.8, grund + r.db)
  const chor = art === 'aufschrei', fern = art === 'raunen'
  const basis = grund + r.db - (chor ? 1 : 0)
  // Bei der großen Antwort zählt die hörbare Person, auch wenn sie der
  // Gruppe folgt. Der einzelne Mund darf vor den längeren Saal treten.
  if (r.welle) {
    const nah = raum === 'elise-indoor' || raum === 'trezor'
    const zug = (chor ? 5.7 : 4.8) + (nah ? .55 : 0) - (raum === 'elise-yard' ? .85 : 0)
    return Math.min(chor ? 0 : 1.5, basis + zug)
  }
  if (r.nebenruf) return Math.min(-6.5, basis + .45)
  // Im Freien trägt die einzelne Stimme bereits. Zwischen den Drums
  // braucht besonders das dunkle Raunen etwas mehr Platz als ein Ruf.
  const grenze = raum === 'barn' ? .5 : raum === 'elise-yard' ? .8
    : raum === 'waterbridge' && !fern ? 1.1 : 2.7
  const quelle = fern ? 2 : chor ? (k.dauer > 2 ? 1.1 : 1.75) : 1.55
  const dicht = ['trommel', 'antwort', 'sonne', 'druck', 'scherenschnitt'].includes(form)
  const mehr = Math.min(grenze, quelle + .55 * tiefe + (dicht ? .3 : 0))
  return Math.min(fern ? -3.8 : chor ? -3.5 : -3, basis + mehr)
}
/** Schläge nach dem Drop, nach denen der Dank kommt. */
const WANN = [10, 14, 18, 24, 30, 36, 44], RUHIG = .5 // Sekunden Stille vor dem Drop, wie in kulisse.js
export class Menge {
  /** @param {{ctx, uhr, bus, klang, zufall?:()=>number}} o klang.lade('gemeinsam') muss vorher fertig sein, sonst bleibt es still. klang.lade('crowd') bringt die echten Stimmen dazu. */
  constructor({ ctx, uhr, bus, klang, eigen = true, publikum = eigen, zufall = Math.random, hole = p => fetch(p).then(r => r.ok ? r.json() : null) }) {
    Object.assign(this, { ctx, uhr, bus, klang, zufall, eigen }); this.tanztBis = -Infinity;  this.raus = ctx.createGain(); this.moment = ''; this.bis = 0; this.ruhe = 0; this.zuletzt = new Map(); this.lief = new Map(); this.einzelnAn = new Set(); this.nr = 0; this.schwung = 0; this.mit = false; this.weg = false; this.geplant = []; this.f = 0
    /** Wer im Bild rufen kann: (anzahl, { hinten }) => [{ wer, platz, tiefe }]. Setzt spiel.js, sonst wird der Platz gewürfelt. */
    this.leute = null
    this.zeiten = null; this.fertig = Promise.resolve().then(() => hole('/musik/stimmen.json')).then(oeffne177).then(z => { this.zeiten = z }, () => {}) // wann in jeder Aufnahme wirklich etwas zu hören ist
    this.publikum = new Map()
    if (eigen && publikum) this.fertig = Promise.all([this.fertig, bereitePublikum(ctx, klang, this.publikum)])
    const g = ctx.createGain(); g.gain.value = 0; g.connect(this.raus); this.reden = new Regler(g.gain, uhr, { wert: 0 }); this.reden.knoten = g
    // Nur die laufenden Gespräche. Rufe, Tastenantworten und der kurze
    // Direktanteil in K-Street bleiben auf ihrem eigenen bisherigen Weg.
    this.szeneBreit = ctx.createGain(); this.szeneBreit.connect(g)
    this.szeneNah = ctx.createGain(); this.szeneNah.connect(g)
    // Neun Leute, die mitklatschen: jeder hat seinen Platz, seine Hände und seinen kleinen Verzug
    this.haende = Array.from({ length: HAENDE }, (_, i) => ({ pan: ((i * .618 + .2) % 1 - .5) * 1.7, tiefe: (i * .37) % 1, spaet: .004 + .026 * ((i * .73) % 1), hand: i }))
    bus.hoere('moment', e => { const a = this.ausloeser ?? this.pausenruf?.a
      if (e.nach === 'drop' && a && !e.neuerRaum && !e.vier && !e.setende &&
          e.bogen !== 'handruhe' && !e.taktmodus && e.art !== 'frei' && e.art !== 'luft' &&
          (e.raum ?? this.raum) === a.raum && Math.abs(e.schlag - a.schlag) < .001) return
      this.#moment(e); this.#eins(e) })
    if (eigen) {
      bus.hoere('landung', e => {
        if (this.tippause || !gueltig(e) || e.schlag === this.gerufen) return
        if (this.menupause) {
          // Bei Rückkehr meldet die Tonregie zuerst die im Menü bestätigte Eins.
          if (this.pausenruf && !this.pausenruf.plan && this.bus.landung === e) this.pausenruf.plan = e
          return
        }
        this.vorschlag = e
        this.#bestaetige()
      })
      bus.hoere('handgriff', e => {
        if (this.moment !== 'aufbau' || this.menupause || this.tippause || e.geschenkt || e.still || e.richtig === false) return
        if (e.hand === 'l' || e.hand === 'r') this.gegen = e.hand === 'r' ? -1 : 1
        if (Number.isFinite(e.schlag)) this.grifflage = e.schlag - Math.round(e.schlag)
      })
      bus.hoere('pause', () => { this.tippause = true; this.#absage(true) })
      bus.hoere('weiter', () => { this.tippause = false })
      bus.hoere('wirkung', e => { if (e.name === 'still') this.#absage() })
      for (const name of ['tausch', 'plattenende', 'abbruch', 'abschied']) bus.hoere(name, () => this.#absage())
    }
    bus.hoere('plattenende-aus', ({ schlag }) => {
      this.barBis = this.ruhe = 0; this.reden.auf(dB(this.#rede()), schlag, 2)
      for (const { q, bar } of this.einzelnAn) if (bar) q.stop(ctx.currentTime + .03)
    })
    bus.hoere('plattenende', p => {
      this.bittet = null; this.geplant = []; this.klatschtBis = 0; this.ruhe = p.text; this.barBis = p.text
      // In den langen Partyaufnahmen sind vereinzelt Pfiffe. Den Satz am Tresen davor lassen.
      this.reden.auf(dB(this.#rede() - 5), p.ende - 19, 12)
      this.reden.auf(dB(this.#rede()), p.eins + 3, 10)
      // Dieselbe Hand hat immer denselben Platz. Sie wartet weder auf die Zwei noch auf die Vier.
      const ende = uhr.zeitFuer(p.ende)
      if (!this.klang.saetze.get('crowd')?.satz.wirkungen?.klatscher?.length) return
      for (const hand of p.haende ?? ABEND.haende) for (const t of hand.wann) {
        this.#spiele('klatscher', uhr.schlagFuer(ende + t), hand.pegel, { ...hand, bar: true })
      }
    })
    bus.hoere('zeile', e => this.#zeile(e))
    bus.hoere('taste', e => { if (this.freude && e.richtig === false) this.freude = null })
    bus.hoere('pause', () => { this.freude = null })
    if (bus.musikfluss) {
      bus.hoere('aufbauwort', e => this.#mitgehen(e))
      bus.hoere('zeile-neu', () => { this.antwort1465=null; this.pfiffwort = ''; this.wunsch = null })
      bus.hoere('taste', e => {
        this.wunsch = null
        this.antwort1465 = null
        if (!e.richtig || !e.erster || e.still || e.geschenkt || e.maustaste || e.zeichen === ' ') {
          this.pfiffwort = ''
          return
        }
        this.pfiffwort = (e.imWort === 0 ? '' : this.pfiffwort ?? '') + e.zeichen
      })
      bus.hoere('wort', e => {
        this.antwort1465 = erkannt1465(this,e)
        if (e.sauber && e.wirkung?.includes('pfiffe') && this.pfiffwort === e.text) this.wunsch = e.text
        this.pfiffwort = ''
      })
    }
    bus.hoere('zugabe', e => this.#zugabe(e.schlag))
    bus.hoere('fortschritt', f => { if (f > this.f) this.voran = uhr.schlagGeplant(); this.f = f })
    this.handAn = true; this.gruppe = null
    bus.hoere('kombo-an', e => { this.handAn = e.an; if (!e.an) this.gruppe = null })
    bus.hoere('wortwechsel', e => this.#antwort(e, false))
    bus.hoere('allein', e => this.#antwort(e, true))
    bus.hoere('wirkung', e => this.#genannt(e)); bus.hoere('raumserie', e => this.#serie(e))
    // Der Dank für den Drop kann schon vor dem Rollen einsetzen. Den Platz für den Bestwert freihalten.
    bus.hoere('bestwert-offen', ({ offen }) => { this.bestwert = offen; if (offen && this.moment === 'drop') this.geplant = [] })
    bus.hoere('jalousien', e => this.#sonne(e))
  }
  gastspiel1651(s,db,ort) { return this.#spiele('klatscher',s,db,ort) }
  gastspiel1801(s,db,ort) { return this.#spiele('wuhu',s,db,ort) }
  get ort() { return RAEUME[this.raum] ?? RAEUME.kstreet }
  get #wiese() { return this.ersterBarn && this.raum === 'barn' }
  #quelle(art) {
    const c = this.klang.saetze.get(art === 'ohh' ? 'kulisse' : 'crowd'), g = this.klang.saetze.get('gemeinsam')
    return c?.satz.wirkungen?.[art]?.length ? [c, c.satz.wirkungen[art]] : [g, g?.satz.wirkungen?.[ALT[art] ?? art]]
  }
  /** Eine Aufnahme spielen. Von allen passenden kommt eine von denen, die am längsten nicht dran waren. tiefe: 0 vorn, 1 hinten, dort leiser und dumpfer. hoechstens: Sekunden, länger darf sie nicht sein. kurz: nach so vielen Sekunden blendet sie aus. */
  #spiele(art, schlag, pegel, { pan = (this.zufall() - .5) * 1.3 * this.ort.weite, rate = this.ort.stimme * (.965 + this.zufall() * .07), tiefe = 0, nur, hoechstens, freiImRaum = false, vor, kurz = Infinity, wer = null, spur = null, vier = false, bar = false, abschied = false, schluss = false, gebeten = false, freunde = false } = {}) {
    if (this.bus.musikfluss && !abschied && !vier && !bar) {
      if (art === 'pfiff' && !gebeten) return
      if (art === 'aufschrei') pegel -= 5
      if (art === 'wuhu' || art === 'pfiff') pegel -= 3
    }
    // Beim Debüt bleiben einzelne Hände und Stimmen übrig. Die gemeinsamen
    // Ersatzaufnahmen enthalten Clubpublikum, auch hinter einzelnen Rufen.
    if (this.#wiese && !(schluss && art === 'klatscher')) {
      if (art === 'aufschrei' || art === 'raunen' || art === 'applaus' ||
          art === 'noch' || art === 'schritt_beton') return
      if (!this.klang.saetze.get(art === 'ohh' ? 'kulisse' : 'crowd')?.satz.wirkungen?.[art]?.length) return
      if (!abschied && art !== 'klatscher' && (schlag < this.ruftBis || this.wieseBesetzt?.())) return
    }
    if (!abschied && (!!this.vier !== vier || !bar && schlag < this.barBis)) return
    if (!abschied && this.eigen && (this.moment === 'halt' || schlag < this.tanztBis)) return
    if (this.vier && (art === 'klatscher' || art === 'wuhu') && !this.klang.saetze.get('crowd')?.satz.wirkungen?.[art]?.length) return
    const stimme = art === 'wuhu' || art === 'pfiff', s0 = this.#quelle(art), s = s0[0], alle = stimme ? s0[1]?.filter(i => !RAUS.has(s.satz.klaenge[i].name)) : s0[1]; if (!alle?.length) return; if (art === 'pfiff') pegel -= 5; const w = art === 'wuhu' && !nur && !freiImRaum ? GRUPPEN[gruppe(pan, tiefe)].stimmen : null, fest = !!w && alle.some(i => w.includes(s.satz.klaenge[i].name)); if (fest) nur = w // Jede Stimme bleibt an ihrem Platz. Nur beim Zuruf kommt die, die am längsten geschwiegen hat, sonst hört man dieselbe nach jedem Drop
    const wann = this.uhr.zeitFuer(schlag), ab = Math.max(this.ctx.currentTime, wann), raum_ = vor == null ? Infinity : this.uhr.zeitFuer(vor) - RUHIG - ab; if (raum_ < .4 || wann < this.ctx.currentTime - .15) return; /* Was schon vorbei ist, fällt weg. Bei „Noch einer!“ meldet die Regie den Drop oft erst sechs Schläge vorher, dann schrien die überfälligen Rufe alle zugleich */ if (stimme && vor != null) hoechstens = raum_ // vor: Schlag, eine halbe Sekunde davor ist es still. Eine Stimme klingt ganz oder gar nicht, der Rest darf ausblenden
    const satz = art === 'ohh' ? 'kulisse' : s === this.klang.saetze.get('crowd') ? 'crowd' : 'gemeinsam'
    let i
    if (art === 'klatscher') {
      i = this.#hand(alle)
      // Nur die kurzen Einzelhände dürfen im Setende aus gemeinsam einspringen.
      if (schluss && satz === 'gemeinsam' && s.satz.klaenge[i].dauer > .21) return
      if (!this.wieBisher && !vier && !bar && !schluss && !freunde && this.leute && !wer) {
        const b = Math.round(schlag)
        if (this.klatschBei !== b) {
          this.klatschBei = b
          this.klatscher = this.leute(1, { klatschen: true })?.[0]
        }
        const vorn = this.klatscher
        if (!vorn) tiefe = .82 + .16 * tiefe
        else if (tiefe === 0) { pan = vorn.platz; tiefe = vorn.tiefe }
      }
    }
    else {
      // Für den einmaligen Einsatz die am längsten unbenutzte Einzelstimme.
      // In einer langen Nacht sind oft alle fünf in der 20-Minuten-Sperre.
      const frei = i => vier || ab - (this.lief.get(satz + i) ?? -Infinity) >= PAUSE
      const passt = nur || hoechstens ? alle.filter(i => (!nur || nur.includes(s.satz.klaenge[i].name)) && !(s.satz.klaenge[i].dauer / rate > hoechstens)) : []; if ((schluss || freunde || fest || (stimme && vor != null) || (this.vier && nur)) && !passt.some(frei)) return
      const l = (passt.some(frei) ? passt : alle).filter(frei).map(i => [this.zuletzt.get(satz + i) ?? -1, i]).sort((a, b) => a[0] - b[0]); if (!l.length) return
      i = l[freiImRaum ? 0 : Math.floor(this.zufall() * Math.ceil(l.length / 2) * .999)][1]; this.zuletzt.set(satz + i, this.nr++); this.lief.set(satz + i, ab)
    }
    const k = s.satz.klaenge[i]; if (!(this.gast1651?.ruf1801 && art === 'wuhu') && (stimme || art === 'aufschrei' || this.#wiese && art !== 'klatscher')) this.ruftBis = Math.max(this.ruftBis ?? 0, schlag + k.dauer / rate * this.uhr.bpmBei(schlag) / 60) // so lange hält die Kulisse still
    const db = (k.pegel ?? 0) + pegel + (art === 'klatscher' ? 0 : this.ort.laut) - 6 * tiefe
    return this.#ausgabe(s.ton, k, schlag, ab, { art, db, pan, tiefe, rate, grenze: Math.min(raum_, kurz), bar, schluss, wer, spur, z: this.zeiten?.[satz]?.[i] })
  }
  #ausgabe(ton, k, schlag, ab, { art, db, pan, tiefe, rate = 1, grenze = Infinity, bar = false, schluss = false, wer = null, spur, z, landung = false, nah = false }) {
    const hand408=art==='klatscher',mund408=art==='wuhu'||art==='aufschrei'||art==='lachen'
    if(!bar&&!landung&&(hand408||mund408)){
      const plus408=this.raum==='barn'?3.0:this.raum==='elise-indoor'?2.35:0
      if(plus408>0)db+=hand408?Math.min(schluss?1.15:1.75,plus408):plus408
    }
    if (this.gast1651 && (art === 'klatscher' || this.gast1651.ruf1801 && art === 'wuhu') && this.rufNah) nah = true
    const nahAmPult1584 = !bar && !landung && !schluss && !nah && platz1584(this,art)
    if (nahAmPult1584) { pan = nahAmPult1584.pan ?? pan; ab += nahAmPult1584.dt }
    const q = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.ctx.createStereoPanner(), kette = [q, g, p]; q.buffer = ton; q.playbackRate.value = rate; g.gain.value = dB(db); p.pan.value = klemm(pan, -1, 1)
    if (tiefe > .35 && this.ctx.createBiquadFilter) { const b = this.ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = nah ? 11000 - 3600 * tiefe : 9000 - 5500 * tiefe; b.Q.value = -3; kette.splice(1, 0, b) }
    // Genau ein Ausgang hinter dem Panner. Der normale Raum bleibt
    // vollständig erhalten, falls das Pult keinen Nahweg bereitstellt.
    const aus1584 = kette.reduce((a, b) => (a.connect(b), b))
    if (nah && this.gast1651 && this.weg1651) this.weg1651(aus1584,this.gast1651)
    else if (nahAmPult1584) this.weg1584(aus1584,art)
    else aus1584.connect(nah && this.rufNah || this.raus)
    const d = Math.min(k.dauer / rate, grenze)
    const saum408=hand408?Math.min(.012,d*.18):
      art==='applaus'?(k.aus851??Math.min(1.19,d*.39)):Math.min(.48,d*.26)
    const wert408=g.gain.value
    if(mund408||art==='applaus'){
      g.gain.setValueAtTime(0,ab)
      g.gain.linearRampToValueAtTime(wert408,ab+(k.ein851??Math.min(.012,d*.12)))
    }
    g.gain.setValueAtTime(wert408,ab+d-saum408)
    g.gain.linearRampToValueAtTime(0,ab+d)
    q.start(ab, k.start, d * rate)
    const an = { q, g, bis: ab + d, ab, bar, schluss, landung,
      stimme1159:landung && (art==='gruppe408'&&this.raum==='barn' ? 'hof' : art==='wuhu' ? 'wuhu' : null),
      ruf1156:landung && (art==='gruppe408' ? 2 : art==='wuhu'||art==='lachen' ? 1 : 0) }; this.einzelnAn.add(an); q.onended = () => { this.einzelnAn.delete(an); kette.forEach(x => x.disconnect()) }
    const rund = x => Math.round(Math.min(d, x / rate) * 100) / 100, silben = z?.s?.filter((x, j) => z.s[j - j % 2] / rate < d - .02).map(rund) ?? null
    if (spur && wer != null) {
      const beginn = rund(z?.v ?? 0), bpm = this.uhr.bpmBei(schlag)
      spur.push({ wer, ab: schlag + beginn * bpm / 60, dauer: (d - beginn) * bpm / 60 })
    }
    if (MUND.has(art)) this.bus.sende('stimme', { vorlauf: rund(z?.v ?? 0), silben, art, name: k.name, schlag, wann: ab, dauer: d, platz: Math.round(p.pan.value * 100) / 100, tiefe, wer }) // für die Münder: wann im Ton (Sekunden der Tonuhr), wie lange es klingt, und wer es im Bild ist. vorlauf: Sekunden bis zum ersten Laut. silben: [an, aus, an, aus ...] ab dem Einsatz, wenn sich die Stimme mehrmals öffnet
    return k.dauer / rate
  }
  /**
   * Drei Grüppchen reden: nah links, nah rechts, fern (Klangsatz gemurmel, echte Aufnahmen, je 41 bis 59 Sekunden). Jedes steht, wo auch seine Rufe herkommen (GRUPPEN).
   * Bis der Satz da ist, laufen die zwei alten Schleifen aus gemeinsam, dann blendet es über.
   */
  #murmeln() {
    const neu = this.klang.saetze.get('gemurmel'), s = neu ?? this.klang.saetze.get('gemeinsam'); if (!s || this.redet === s) return; this.redet = s; const t = this.ctx.currentTime, alt = this.schichten ?? []
    for (const a of alt) { a.g.setTargetAtTime(0, t, 2); a.q.stop?.(t + 12) }
    this.schichten = s.satz.wirkungen.murmeln.slice(0, neu ? 3 : 2).map((i, n) => {
      const k = s.satz.klaenge[i], q = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.ctx.createStereoPanner(), laut = k.pegel ?? 0, seite = neu ? GRUPPEN[n].platz : n ? .55 : -.55
      q.buffer = s.ton; q.loop = true; q.loopStart = k.start; q.loopEnd = k.start + k.dauer; q.playbackRate.value = neu ? 1 : n ? .93 : 1; p.pan.value = seite; if (alt.length) { g.gain.value = 0; g.gain.setTargetAtTime(dB(laut), t, 2) } else g.gain.value = dB(laut)
      q.connect(g).connect(p)
      // Nur die vordere rechte Gruppe hat in K-Street einen kurzen Direktanteil.
      // nah führt über den Lautstärkeregler der Kulisse hinter den Raumklang.
      const zug = (ziel, wert) => {
        const k = this.ctx.createGain()
        p.connect(k).connect(ziel)
        return new Regler(k.gain, this.uhr, { wert })
      }
      const vorne = this.eigen && neu && n === 1
      const ziel = n === 1 ? this.szeneNah : this.szeneBreit
      const raum = vorne && zug(ziel, 1), direkt = vorne && this.nah && zug(this.nah, 0)
      if (!vorne) p.connect(ziel)
      q.onended = () => { g.disconnect(); p.disconnect() }
      q.start(0, k.start + (neu || this.eigen ? this.zufall() * k.dauer : 0))
      return { q, p: p.pan, g: g.gain, laut, seite, fest: !!neu, raum, direkt }
    })
  }
  /** Das Gespräch geht herum: Alle zehn bis zwanzig Sekunden reden andere etwas lauter, und jede Gruppe rückt ein Stück um ihren Platz. Eine Schicht, die stillsteht, hört man nach einer Minute nicht mehr als Leute. */
  #wandert(jetzt) {
    if (this.eigen) {
      // Sekunden der Tonuhr. Wenn an der Bar jemand innehält, redet rechts noch
      // längst einer weiter. Die Plätze bleiben stehen, nur die Köpfe drehen.
      const t = this.ctx.currentTime
      if (!this.schichten || this.weg || this.moment === 'halt' || jetzt < this.tanztBis) return
      for (const [i, s] of this.schichten.entries()) {
        if (s.dran == null) s.dran = t + .8 + 1.9 * i + 2.4 * this.zufall()
        if (t < s.dran) continue
        s.redet = !s.redet
        s.dran = t + (s.redet ? 3.1 + 6.7 * this.zufall() : 4.6 + 10.1 * this.zufall())
        const v = s.redet ? .4 + 1.2 * this.zufall() : -4.5 - 4.5 * this.zufall()
        s.p.setTargetAtTime(s.seite + .06 * (this.zufall() - .5), t, 1.8)
        s.g.setTargetAtTime(dB(s.laut + v), t, s.redet ? .54 : 1.4)
      }
      return
    }
    if (!this.schichten || jetzt < (this.wanderAb ?? 0)) return; this.wanderAb = jetzt + 24 + 24 * this.zufall(); const t = this.ctx.currentTime
    // Eine Gruppe tritt hervor, die anderen treten zurück. Die Summe der Leistungen bleibt dabei gleich.
    const stimmen = this.schichten.map(s => { s.p.setTargetAtTime(s.fest ? klemm(s.seite + (this.zufall() - .5) * .24, -1, 1) : Math.sign(s.seite) * (.15 + .75 * this.zufall()), t, 5); return dB(2 - 6 * this.zufall()) })
    const voll = stimmen.length === 3 && ['groove', 'rollen'].includes(this.moment), summe = stimmen.reduce((a, x) => a + x * x, 0)
    if (voll) this.vorn = ((this.vorn ?? 0) + 1 + (stimmen[0] > stimmen[1] ? 1 : 0)) % 3
    this.schichten.forEach((s, i) => s.g.setTargetAtTime(dB(s.laut) * (voll ? Math.sqrt(summe * (i === this.vorn ? .6 : .2)) : stimmen[i]), t, 5))
  }
  /** Wie laut die Leute in diesem Moment reden, dB. rede: Zuschlag je Raum, damit sie überall gleich gut zu hören sind. */
  #rede(moment = this.moment) {
    // Gleicher Abstand zur Bar, ob die Platte läuft oder aussetzt.
    if (this.eigen && ['ankommen', 'groove', 'klein', 'break', 'aufbau', 'halt', 'drop', 'rollen', 'uebergang'].includes(moment)) return (this.bus.musikfluss ? -17 : -15) + (this.ort.rede ?? 0)
    return (REDEN[moment] ?? -18) + (this.ort.rede ?? 0) }
  /** Vor einer leeren Stille geht das Gemurmel im Aufbau mit dem Text fast ganz zurück, mit einem Schnitt hörte man den Schalter. Sonst bleibt es: Wenn die Musik aussetzt, hört man die Leute erst recht. Vorher schien sich vor jedem Drop der Raum mit abzuschalten, das störte beim Hören über zehn Minuten am meisten (26.12.). */
  #leiser() {
    if (this.eigen && !this.leerBald) return
    if (this.moment !== 'aufbau' || this.weg) return; const ziel = this.#rede('aufbau') + (this.wach ?? 0) - (this.leerBald ? 32 : 2) * klemm((this.f - .4) / .55, 0, 1); if (Math.abs(ziel - (this.leiseBei ?? 0)) < .5) return; this.leiseBei = ziel; this.reden.folge(dB(ziel), 1.5)
  }
  #leute(n, o) { const l = this.leute?.(n, o) ?? [], g = o?.hinten ? GRUPPEN[2] : GRUPPEN[Math.floor(this.zufall() * 1.999)]; return Array.from({ length: n }, (_, i) => l[i] ?? { wer: null, platz: klemm((l[0]?.platz ?? g.platz + (this.zufall() - .5) * .16) + (i ? (i % 2 ? .35 : -.35) * (.7 + this.zufall() * .6) : 0), -.95, .95), tiefe: o?.hinten ? .7 + .3 * this.zufall() : Math.max(g.tiefe * .8, (1 - this.ort.eng) * this.zufall()) }) }
  /**
   * Erst einer, dann seine Nachbarn, dann der Raum.
   * @param {number} hoch bis zu welcher Stufe es wächst
   */
  #zuruf(ab, hoch, pegel = -7, genau = false) {
    if (this.#wiese) hoch = 1
    const pfiff = !this.bus.musikfluss && this.zufall() < this.ort.pfiff, l = this.#leute(!this.wieBisher && hoch >= 3 && !pfiff ? 4 : 3, pfiff ? { hinten: true } : undefined), kurz = 60 / this.uhr.bpmBei(ab)
    const spur = this.wieBisher ? null : []
    const ruf = (p, schlag, laut, art = 'wuhu') => this.#spiele(art, genau && schlag === ab ? ab : schlag + (this.zufall() - .4) * .05, laut, { pan: p.platz * .9 * Math.max(.7, this.ort.weite), tiefe: p.tiefe, freiImRaum: true, wer: p.wer, spur })
    this.plane(ab, () => { const d = ruf(l[0], ab, pegel, pfiff ? 'pfiff' : 'wuhu'); if (!d) return; this.#melde(1, ab, d / kurz, pfiff ? 'pfiff' : 'wuhu', l[0].platz, l[0].wer, spur?.slice())
      if (hoch < 2 && !pfiff && this.zufall() < .5) this.#spiele('wuhu', ab + 2 + .5 * Math.floor(2 * this.zufall()), pegel - 5, { pan: GRUPPEN[2].platz * this.ort.weite, tiefe: .9, hoechstens: 1.2 }) }) // Manchmal antwortet einer kurz von hinten
    if (hoch >= 2) this.plane(ab + 4, () => {
      if (spur) spur.length = 0
      const m = this.zufall() < .5 || this.ort.wenige ? l.slice(1, 2) : l.slice(1, 3); if (hoch >= 3) m.push(l[3]?.wer != null ? l[3] : l[0]); let d = 0, n = 0
      for (const p of m) { const dauer = ruf(p, ab + 4 + n * .5, pegel + 1 - n); if (!dauer) break; d = Math.max(d, dauer / kurz + n * .5); n++ }
      if (!n) return; if (this.ort.lachen > this.zufall()) this.#spiele('lachen', ab + 6.5, pegel - 4)
      this.#melde(2, ab + 4, d, 'wuhu', m[0].platz, m.slice(0, n).map(p => p.wer).filter(w => w != null), spur?.slice())
    })
    if (hoch >= 3) this.plane(ab + 8, () => {
      const d = this.#spiele('aufschrei', ab + 8, pegel + 1, { pan: -.4 * Math.sign(l[0].platz || 1), nur: this.ort.auf }); if (!d) return; this.#spiele('wuhu', ab + 10, pegel, { pan: .6 }); this.#spiele('wuhu', ab + 11.5, pegel - 2, { pan: -.7 }); this.klatschtBis = ab + 8 + 16 // vier Takte lang klatschen alle mit
      this.#melde(3, ab + 8, d / kurz, 'jubel', l[0].platz, l[0].wer)
    })
    this.ruhe = ab + [0, 40, 64, 128][hoch]
  }
  #melde(stufe, schlag, dauer, art, platz, wer, spur) { this.bus.sende('zuruf', { ...(spur?.length && { spur }), stufe, schlag, dauer: Math.round(dauer * 10) / 10, art, platz: Math.round(platz * 100) / 100, wer: Array.isArray(wer) && !wer.length ? null : wer ?? null }) }
  /** Nach dem Wechsel ruft der Erste auf der Eins. */
  #serie({ art, schlag, getauscht }) {
    if (this.vier || this.uhr.schlagGeplant() < this.barBis || art !== 'bestwert' || this.weg || !['ankommen', 'groove', 'klein', 'drop', 'rollen'].includes(this.moment)) return
    this.geplant = [] // anstelle eines schon geplanten Zurufs
    const s = this.uhr.schlagGeplant(), ab = Number.isFinite(schlag) && schlag >= s + .6 ? schlag : Math.ceil((s + .8) / 4) * 4; this.#zuruf(getauscht ? ab : ab + 1, 2, -6, getauscht)
  }
  // Eine Antwort ersetzt die sonst dafür vorgesehenen Rufe oder Hände.
  // Die Sperre gilt über die Tür hinweg, genau wie für die Einzelstimmen.
  #beitrag(a, schlag, frage = false) {
    const k = this.publikum.get(a.name)
    if (!k || this.weg || this.vier || schlag < this.barBis || schlag < this.tanztBis) return false
    const t = this.uhr.zeitFuer(schlag)
    if (t < this.ctx.currentTime - .15 || t < this.antwortAb) return true
    if (t - (this.lief.get(a.name) ?? -Infinity) < PAUSE) return false
    if (this.gruppe || schlag < this.ruftBis || schlag < this.klatschtBis || schlag < this.bittet?.bis) return false
    const ab = t + a.verzug + .09 * this.zufall(), s = this.uhr.schlagFuer(ab)
    this.#ausgabe(k.ton, k, s, ab, a)
    this.lief.set(a.name, ab)
    this.antwortAb = ab + 8
    this.ruftBis = this.uhr.schlagFuer(ab + k.dauer)
    if (frage) this.#melde(2, s, this.ruftBis - s, 'wuhu', a.pan, null)
    return true
  }
  /** Jemand schreibt „Lachen“, „Pfiffe“, „Rufe“, „Raunen“ oder „Reden“: Dann kommt es aus dem Raum, von einem Menschen an seinem Platz. In der Stille nicht, die gehört dem einen vor dem Drop. */
  #genannt({ name, schlag, klatschBis, wort, staerke }) {const darf1465=gefragt1465(this,name,wort,staerke);
    if (this.bus.musikfluss && name === 'pfiffe') {
      const passt = !!wort && wort === this.wunsch && staerke === 1
      this.wunsch = null
      if (!passt || !['groove', 'rollen'].includes(this.moment)) return
    }
    if (this.vier) return
    if (schlag < this.barBis || this.eigen && schlag < this.tanztBis) return
    if (this.#wiese && (name === 'jubel' || name === 'raunen' || name === 'reden')) {
      if (this.moment !== 'halt') this.#kleineGruppe(schlag)
      return
    }
    if (this.publikum.size && !this.frei && klatschBis == null && ['groove', 'rollen', 'klein'].includes(this.moment)) {
      const a = antwort(this.raum, name, wort)
      if (a && this.#beitrag(a, schlag, name === 'rufe')) return
    }
    if (name === 'klatschen' && !this.weg && this.moment !== 'halt') {
      // Das Urteil kann spät kommen. Die nächste Zeile gehört schon wieder der Hand.
      if (this.wieBisher) klatschBis = null
      const ab = Math.ceil(schlag) + (klatschBis == null ?hand1465(this,schlag,wort,darf1465): 0)
      this.bittet = { ab, bis: klatschBis ?? ab + 16 }
      if (klatschBis == null) gruppe1584(this,ab,wort,darf1465,(zeit,db,ort)=>this.#spiele('klatscher',zeit,db,ort))
      return
    }
    if (name === 'jubel' && !this.weg && this.moment !== 'halt') { const s = schlag + 1, W = this.ort.weite, d = this.#spiele('aufschrei', s, -6, { pan: -.4 * W, nur: this.ort.auf }); if (!d) return; if (!this.ort.wenige) this.#spiele('aufschrei', s + .75, -9, { pan: .6 * W, nur: this.ort.auf }); for (const [x, p] of [[2.5, -8], [3.5, -9], [5, -11]]) this.#spiele('wuhu', s + x, p); this.ruhe = Math.max(this.ruhe, schlag + 32); this.#melde(3, s, d * this.uhr.bpmBei(schlag) / 60, 'jubel', -.4 * W, null); return }
    const art = { lachen: 'lachen', pfiffe: 'pfiff', rufe: 'wuhu', raunen: 'raunen' }[name]; if (this.weg || this.moment === 'halt' || !(art || name === 'reden')) return
    if (!art) { const l = dB(this.#rede()); this.reden.auf(Math.min(dB(-8), l * dB(12)), schlag, 1); this.reden.auf(l, schlag + 8, 4); return } // das Gemurmel hebt sich zwei Takte lang
    // „Wer hat morgen frei?“ Erst ruft einer, dann zwei neben ihm. Nach drei Schlägen ist es vorbei, dann schreibt der DJ schon seine Antwort
    if (name === 'rufe') { const l = this.#leute(this.ort.wenige ? 2 : 3), takt = 60 / this.uhr.bpmBei(schlag); const da = l.filter((p, i) => this.#spiele(art, schlag + i * .5, -5 - i, { pan: p.platz * .9, tiefe: p.tiefe, hoechstens: (3 - i * .5) * takt, wer: p.wer })); if(!da.length&&darf1465){const x=gast1465(this,schlag,takt,wort,GRUPPEN,gruppe,RAUS,PAUSE);if(x&&nah1584(this,'wuhu',()=>this.#spiele(art,schlag,-5,x.option)))da.push(x)} if (da.length) this.#melde(da.length > 1 ? 2 : 1, schlag, 3, art, da[0].platz, da.map(p => p.wer).filter(w => w != null)); return }
    const [p] = this.#leute(1, { hinten: art === 'pfiff' }), d = this.#spiele(art, schlag, name === 'raunen' ? -3 : -5, { gebeten: art === 'pfiff', pan: p.platz * .9, tiefe: p.tiefe, wer: p.wer }); if (d && art === 'pfiff') this.#melde(1, schlag, d * this.uhr.bpmBei(schlag) / 60, art, p.platz, p.wer)
  }
  /**
   * Die Jalousien gehen auf, die Sonne fällt herein. Einer merkt es zuerst, dann jubelt der Raum in zwei Wellen, die zweite kleiner. Danach sind alle wach und reden, es wird kein Dauerjubel: Das Tageslicht bleibt noch Minuten.
   * Ereignis 'jalousien': { schlag, auf: true | false, wie: 'alle' | 'reihe', takte: 2 }. Die Motoren spielt die Tonregie.
   */
  #sonne({ schlag, auf = true, wie = 'alle', takte = 2 }) {
    if (this.weg) return; const W = this.ort.weite, ruf = (s, p, pan, tiefe = .3) => this.#spiele('wuhu', schlag + s, p, { pan: pan * W, tiefe })
    if (!auf) { this.#spiele('raunen', schlag + 1, -9, { pan: -.4 * W }); ruf(takte * 4 + .5, -9, .4); return }
    const voll = wie === 'reihe' ? takte * 4 - 1 : 2; this.geplant = []; this.sonneAb = schlag; this.wachAb = schlag + voll + 8; this.wachBis = schlag + voll + 48; this.#spiele('raunen', schlag + .5, -7, { pan: -.5 * W }); ruf(voll * .6, -8, -.6) // links sind die Fenster, dort sieht man es zuerst
    if (wie === 'reihe') for (const [i, t] of [.4, .75, .9].entries()) ruf(voll * t, -9 + 2 * i, [.5, -.3, .7][i]) // mit jedem Fenster ruft einer mehr
    const auf_ = (s, p, pan) => this.#spiele('aufschrei', schlag + voll + s, p, { pan: pan * W, nur: this.ort.auf }), d = auf_(0, -4, -.5); auf_(1.5, -6, .5); ruf(voll + 2.5, -5, .2); ruf(voll + 3.5, -6, -.7); this.#spiele('pfiff', schlag + voll + 5, -8, { tiefe: .5 })
    auf_(9, -11, .3); ruf(voll + 12.5, -10, -.3, .5); ruf(voll + 18, -12, .6, .7); this.klatschtBis = schlag + voll + 18; this.ruhe = schlag + voll + 40
    if (d) this.#melde(3, schlag + voll, d * this.uhr.bpmBei(schlag) / 60, 'jubel', -.5 * W, null)
  }
  /** Nach dem Jubel reden zwölf Takte lang alle, dann senkt es sich wieder. Hängt nicht am Moment: Zwischen Drop und Rollen läuft es weiter. */
  #wach(jetzt) {
    const l = this.#rede() + (this.wachAb ? 5 : 0); if (this.wachAb && jetzt >= this.wachAb) { this.wachAb = 0; this.wach = 5; this.reden.auf(dB(l), jetzt + 1, 8) } else if (this.wach && jetzt >= this.wachBis) { this.wach = 0; this.reden.auf(dB(this.#rede()), jetzt + 1, 16) }
  }
  /** Die Hand gibt die Abstände vor. Eine Gruppe übernimmt das Wort,
   * in der Dunkelheit auch die andere Seite, mit kurzem, losem Versatz. */
  #antwort(e, solo) {
    if (!this.handAn || this.weg || !this.kannKlatschen || !e.schritte?.length) return
    this.gruppe = { ab: e.schlag, schritte: e.schritte, n: Math.min(7, e.anzahl ?? e.schritte.length),
      seite: e.gruppe ?? 0, i: 0, solo, rueckBis: e.rueckBis, bis: e.bis ?? e.schlag + (e.dauer ?? 4) }
  }
  #antworten(jetzt) {
    const g = this.gruppe
    if (!g) return
    if (this.weg || !this.handAn || !['groove', 'rollen', 'klein', 'ankommen'].includes(this.moment) || !g.n) {
      this.gruppe = null; return
    }
    while (g.i < g.n) {
      const t = g.ab + g.schritte[g.i]
      if (t > jetzt + .38) return
      if (t >= g.bis) break
      if (t > jetzt - .08) {
        const seitlich = gruppenort(g.seite)
        const haende = g.zurueck ? 2 : g.solo ? 3 : 2 + ((g.i + g.seite) % 3 === 0)
        for (let j = 0; j < haende; j++) {
          const p = this.haende[(j + g.seite * 3) % this.haende.length]
          const spaet = .006 + j * .021 + this.zufall() * .025
          this.#spiele('klatscher', t + spaet * this.uhr.bpmBei(t) / 60, (g.zurueck ? -12 : g.solo ? -8.5 : -6.5) - j * 2 - this.zufall() * 2,
            { pan: seitlich + p.pan * .22, tiefe: p.tiefe * .5, rate: .94 + .14 * ((p.hand * .41) % 1) })
        }
      }
      g.i++
    }
    if (g.solo && g.ab + 4 < g.bis) { g.ab += 4; g.seite++; g.i = 0 }
    else if (g.rueckBis > g.bis) {
      // Vier weitere Gruppen nehmen je einen Takt und geben
      // den zweiten Takt an die Finger zurück.
      g.ab = g.bis; g.bis += 8; g.seite++; g.i = 0
      g.solo = false; g.zurueck = true
    } else this.gruppe = null
  }

  /** Jede Hand einmal je Runde. Die zuletzt gehörte Hälfte wartet auch über die Grenze hinweg. Eine andere fängt an. */
  #hand(alle, versatz = 0) {
    const n = alle.length
    if (this.handvorrat?.alle !== alle) this.handvorrat = { alle, reihe: [...alle], rest: n }
    const h = this.handvorrat, von = !h.rest && n > 2 ? 1 : 0
    if (!h.rest) h.rest = n
    const bis = Math.min(h.rest, Math.ceil(n / 2)), j = von + (Math.floor(this.zufall() * (bis - von) * .999) + versatz) % (bis - von)
    const [i] = h.reihe.splice(j, 1); h.reihe.push(i); h.rest--; return i
  }
  get kannKlatschen() { return !!this.#quelle('klatscher')[1]?.length }
  /** Eine Antwort auf den gewählten Schluss, auch wenn die Tanzpause nach dem Drop noch läuft. */
  abschied(art) {
    if (art !== 'leise' && art !== 'hoch') return
    this.#absage()
    const t = this.ctx.currentTime, hoch = art === 'hoch'
    this.geplant = []; this.gruppe = this.bittet = null; this.klatschtBis = 0
    this.tanztBis = Math.max(this.tanztBis, this.uhr.schlagFuer(t + 3.5))
    const s = this.uhr.schlagFuer(t + (hoch ? .22 : .4))
    if (this.#wiese) {
      // Beim leisen Ende bleibt die Wiese für sich. Beim hohen Ende
      // klatscht erst einer links, dann jemand rechts mit.
      if (hoch) for (const [weg, pan, db] of [[.33, -.29, -9], [.69, -.29, -10], [.78, .36, -12], [1.08, -.29, -12], [1.23, .36, -14]]) {
        this.#spiele('klatscher', this.uhr.schlagFuer(t + weg), db, { abschied: true, pan, tiefe: .2, rate: pan < 0 ? 1 : .94 })
      }
      return
    }
    this.#spiele(hoch ? 'aufschrei' : 'raunen', s, (hoch ? -3 : -10) - this.ort.laut, {
      abschied: true, pan: hoch ? 0 : .28, tiefe: hoch ? .35 : .14, rate: 1,
      nur: hoch ? this.ort.auf : undefined, kurz: hoch ? 2.7 : 1.9
    })
  }
  /** Keine Chorschleife als Ersatz für eine fehlende Hand oder Einzelstimme. */
  get kannVier() {
    const crowd = this.klang.saetze.get('crowd')?.satz, w = crowd?.wirkungen
    const hat = (art, namen) => w?.[art]?.some(i => namen.includes(crowd.klaenge[i]?.name))
    return !!(w?.klatscher?.length >= 5 && hat('wuhu', ['mann_1', 'mann_2']) && hat('wuhu', ['doppelt']) &&
      hat('lachen', ['lachen_3', 'lachen_4']) && this.#quelle('schritt_beton')[1]?.length)
  }
  /** Mitklatschen von außen gezählt (musik/kulisse.js): n Hände auf diesen Schlag, die erste steht am nächsten. */
  klatscht(b, n, pegel = -12) { for (const [i, p] of this.haende.slice(0, n).entries()) if (this.zufall() > (i ? .1 : .03)) this.#spiele('klatscher', b + (p.spaet + (this.zufall() - .5) * .018) * this.uhr.bpmBei(b) / 60, pegel - 1.5 * i * (i < 3) - 3 * this.zufall(), { pan: p.pan * this.ort.weite, rate: .95 + .1 * ((p.hand * .41) % 1), tiefe: p.tiefe * .7 }) }
  /** Macht der Spieler eine Pause, reden die Leute lauter, bis er wieder schreibt. */
  gespraech(an) { if (this.weg || this.moment === 'halt') return; const l = this.#rede(); this.reden.auf(dB(an ? Math.max(l, Math.min(l + 8, -11)) : l), this.uhr.schlagGeplant() + .5, an ? 6 : 8) }
  /** Erst kurz vorher auslösen: Kommt inzwischen ein Break oder geht man weiter, ruft niemand mehr ins Leere. */
  plane(schlag, tu) { this.geplant.push({ schlag, tu }) }
  #zugabe(schlag) { for (let i = 0; i < 9; i++) { const p = this.#leute(1)[0]; this.#spiele(i % 4 === 2 ? 'pfiff' : 'wuhu', schlag - 8 + i + (this.zufall() - .4) * .08, -8 + i * .5, { pan: p.platz * .9, tiefe: p.tiefe, wer: p.wer }) } this.#spiele('noch', schlag - 4.5, -5, { pan: this.zufall() < .5 ? -.5 : .5, rate: 1 }); this.klatschtBis = schlag; this.klatschtJeden = true } // Noch einer! Alle klatschen auf jeden Schlag, bis er kommt
  /** Ist die Stille vor diesem Drop ganz leer? Etwa jede fünfte, nie zwei nacheinander: Selten macht die Leere den Drop größer, oft schaltet sie nur den Raum ab. Kulisse und Menge fragen beide und bekommen dieselbe Antwort. */
  stille(schlag) { if (schlag !== this.stilleBei) { this.stilleBei = schlag; this.leer = this.leerBald ?? (!this.eigen && this.#wuerfelt()); this.leerBald = undefined } return this.leer }
  #wuerfelt() { return this.leer === false && this.zufall() < .25 } // die erste des Abends ist es nie
  /** Die Anschläge der 28 Einzelhände liegen jeweils 4 ms im Sample.
   * Kontakt im Bild und Spitze am Ohr fallen zusammen. */
  #vier(v) {
    this.bittet = null
    this.klatschtBis = this.wachAb = this.wach = 0
    this.reden.auf(dB(this.#rede() + v.satz.raum), v.ab, 8)
    for (const { i, s, pegel, rate } of v.schlaege) {
      const ab = this.uhr.schlagFuer(this.uhr.zeitFuer(s) - .004 / rate)
      this.plane(ab, () => {
        const { pan, tiefe, wer } = v.haende[i]
        this.#spiele('klatscher', ab, pegel, { pan, rate, tiefe, wer, vier: true })
      })
    }
    const einzeln = (n, art, db, pan, rate, nur, kurz) => {
      const s = v.ab + n
      this.plane(s, () => this.#spiele(art, s, db, { pan, rate, nur, kurz, freiImRaum: true, vier: true }))
    }
    einzeln(v.schritt, 'schritt_beton', -6, -.46 * v.seite, .97)
    if (v.lacht || !this.#quelle('ohh')[1]?.length) einzeln(v.stimme, 'lachen', -12, .57 * v.seite, 1.03, ['lachen_4', 'lachen_3'])
    else einzeln(v.stimme, 'ohh', -10, .57 * v.seite, .99)
    einzeln(48.17, 'wuhu', 2.5, -.63 * v.seite, 1.01, ['mann_1', 'mann_2'], .87)
    einzeln(48.46, 'wuhu', 1, .57 * v.seite, 1.06, ['doppelt'], .89)
  }
  // Nur auf eine ausdrückliche Einladung im Text.
  #kleineGruppe(schlag) {
    if (this.wieseBesetzt?.()) return false
    return this.#beitrag({ name: 'gruppe_klein_nah', art: 'raunen', db: -16, pan: .36, tiefe: .28, verzug: .25 }, schlag)
  }
  #luftAus414(){
    if(!this.nebelton)return
    this.nebelton.ende(this.uhr.schlagFuer(this.ctx.currentTime),.029)
    this.nebelton=null
  }
  nebel408(seite){
    const t=this.ctx.currentTime
    if(!this.eigen||this.weg||this.menupause||this.tippause||this.vier||
       this.raum!=='elise-indoor'||this.schluss||t-(this.luft408??-Infinity)<18||
       !['aufbau','groove','rollen','klein'].includes(this.moment))return
    const ziel=this.ctx.createStereoPanner()
    ziel.pan.value=seite*.37
    ziel.connect(this.raus)
    // Die beiden Ventile des Raums wechseln sich ab. Ihr Pegel steht im Klangsatz.
    this.nebelton=this.klang.spiele('nebel',this.uhr.schlagFuer(t),{satz:this.raum,ziel})
    if(this.nebelton)this.luft408=t
    else ziel.disconnect()
  }
  #nachbarn408(a,r,art,t,pan){
    // Aus der Begegnung mit einer einzelnen Person darf sich einmal pro
    // Aufnahme eine Gruppe lösen. Kein zweiter Chor und kein Pfiff darüber.
    const w=this.raum==='barn'
    if((!w&&this.raum!=='elise-indoor')||!a.plan||a.plan.natuerlich||a.plan.bogen==='handruhe'||
       a.plan.kraft<.71||this.schluss||this.frei||r.nebenruf||
       !['wuhu','klatscher','lachen'].includes(art)||w&&this.wieseBesetzt?.()||
       this.nachrufe?.some(n=>n.arten?.[0]==='aufschrei'||n.arten?.[0]==='pfiff'))return
    if(!this.eigen||this.weg||this.menupause||this.tippause||this.vier)return
    const bank=this.klang.saetze.get('crowd'),name=w?'barn':'party_5'
    const i=bank?.satz.wirkungen?.aufschrei?.find(i=>bank.satz.klaenge[i]?.name===name)
    if(!bank?.ton||i==null||t-(this.lief.get('crowd'+i)??-Infinity)<PAUSE)return
    const k=bank.satz.klaenge[i],seite=pan>0?-1:1,zeit=t+(w?.32:.12)
    if(zeit<this.ctx.currentTime-.05||!(k.start>=0&&k.dauer>0&&k.start+k.dauer<=bank.ton.duration))return
    const ab=Math.max(zeit,this.ctx.currentTime),s=this.uhr.schlagFuer(ab)
    this.#ausgabe(bank.ton,k,s,ab,{art:'gruppe408',landung:true,db:(w?-7.6:-5.5)+(k.pegel??0),
      pan:seite*(w?.29:.38),tiefe:w?.26:.48})
    this.lief.set('crowd'+i,ab)
    this.zuletzt.set('crowd'+i,this.nr++)
    this.#melde(2,s,this.uhr.schlagFuer(ab+k.dauer)-s,'jubel',seite*.32,null)
  }
  // Hände und Raumantwort laufen auf der Tonuhr. Nur die optionale
  // Stimme wartet auf tick(), damit sie bis dahin keine Kulisse sperrt.
  #setapplaus(p, bogen) {
    if (this.weg || ![p.letzter, p.applaus, p.fertig].every(Number.isFinite) ||
        p.applaus < p.letzter || p.fertig <= p.applaus) return
    this.schluss = p
    p.haende = []
    this.gruppe = this.bittet = null
    this.klatschtBis = 0
    const bis = this.uhr.zeitFuer(p.fertig) - .45
    const plan = plan851(this,p,bogen) ?? applausplan(this.raum, this.uhr.bpmBei(p.applaus), this.zufall, this.eigeneBoxen === true && !this.frei)
    if(this.eigen&&!this.vier&&this.raum==='barn'&&bogen!=='handruhe'){
      // Erst Mina und Karo, dann ihre Freunde. Das letzte Händepaar am Zaun bleibt frei.
      const bank=this.klang.saetze.get('crowd')
      const i=bank?.satz.wirkungen?.applaus?.find(i=>bank.satz.klaenge[i]?.name==='lang')
      const k=bank?.satz.klaenge[i],seit=2.55
      const dauer=Math.min(5.4,Math.min(bis,this.uhr.zeitFuer(p.applaus+18.75))-this.uhr.zeitFuer(p.applaus+seit))
      if(k&&dauer>=1.8&&k.dauer>=dauer&&k.start+k.dauer<=bank.ton?.duration)
        plan.push({art:'applaus',seit,pan:-.24,tiefe:.27,db:-6+(k.pegel??0),
          saal851:{...k,start:k.start+k.dauer-dauer,dauer,ein851:.25}})
    }
    for (const a of plan) {
      const s = p.applaus + a.seit
      const spiele = () => {
        if (this.schluss !== p || this.moment !== 'ende') return
        const zeit = bis - Math.max(this.ctx.currentTime, this.uhr.zeitFuer(s))
        if (zeit < .26) return
        if(a.saal851){
          if(this.menupause||this.tippause)return
          const t=this.uhr.zeitFuer(s), ton=this.klang.saetze.get('crowd')?.ton
          if(!ton||t<this.ctx.currentTime-.05||zeit<a.saal851.dauer)return
          this.#ausgabe(ton,a.saal851,s,Math.max(this.ctx.currentTime,t),{...a,schluss:true})
          return
        }
        if (a.art === 'applaus' && a.nur?.length === 1 && ['klein', 'kurz'].includes(a.nur[0])) {
          if (bogen === 'handruhe' || this.menupause || this.tippause) return
          // Ein langsam auslaufender Hintergrund unter den folgenden
          // Einzelhänden, die letzte Person behält ihren eigenen Platz.
          const ende = p.applaus + (a.nur[0] === 'klein' ? 10.6 : 12.5)
          const kurz = Math.min(zeit, this.uhr.zeitFuer(ende) - Math.max(this.ctx.currentTime, this.uhr.zeitFuer(s)))
          if (!(kurz >= .26)) return
          // Genau ein passender Schnitt, ohne den Zufall der Einzelhände zu verschieben.
          return this.#spiele(a.art, s, a.db, { ...a, nur: ['dank'], freiImRaum: true,
            abschied: true, schluss: true, kurz })
        }
        const d = this.#spiele(a.art, s, a.db, { ...a, abschied: true, schluss: true,
          hoechstens: zeit, kurz: zeit })
        if (d && a.art === 'klatscher') {
          p.haende.push({ art: a.art, seit: a.seit, pan: a.pan })
          p.geklatscht = true
        }
      }
      if (a.art === 'klatscher' || a.art === 'applaus') spiele()
      else this.plane(s, spiele)
    }
  }
  #schlussAus() {
    this.schluss = null
    const t = this.ctx.currentTime
    for (const { q, g, bis, schluss } of this.einzelnAn) {
      if (!schluss || bis <= t) continue
      g.gain.cancelScheduledValues(t)
      g.gain.setTargetAtTime(0, t, .006)
      q.stop(t + .04)
    }
  }
  #moment({ nach, von, schlag, raum, neuerRaum, art, gipfel, drop, vier, taktmodus, setende, bogen }) {
    const wechselt = raum && raum !== this.raum
    if (this.schluss) {
      if (!wechselt && nach === 'ende' && setende?.applaus === this.schluss.applaus) return
      this.#schlussAus()
    }
    if (this.freude && (wechselt || !['einlass', 'ankommen', 'groove'].includes(nach))) this.freude = null
    if (wechselt && this.#wiese) this.ersterBarn = false
    this.frei = art === 'frei' || taktmodus
    this.wieBisher = vier || art === 'frei' || !lebt(raum ?? this.raum)
    if (wechselt) {
      this.tanztBis = -Infinity
      this.gruppe = this.klatschBei = null
      if (lebt(this.raum)) this.bittet = null
    }
    // Der Himmel über der Wiese bleibt hörbar. Keine der drei langen
    // Gesprächsschleifen und kein Ersatz aus dem Saal vor der ersten Taste.
    if (!this.ersterBarn || (raum ?? this.raum) !== 'barn') this.#murmeln()
    if(wechselt||bogen==='handruhe'||vier||nach==='ende'||nach==='gehen'||nach==='uebergang'||nach==='halt'||nach==='drop')this.#luftAus414()
    const sonne = Math.abs(schlag - (this.sonneAb ?? -99)) < 4, klatscht = this.klatschtBis; this.moment = nach; if (raum) this.raum = raum; if (nach !== 'halt') this.weg = raum === 'weg'; this.mit = false; this.f = 0; this.voran = schlag; this.seit = schlag; if (nach !== 'rollen') this.geplant = []; /* der Dank für den Drop fällt oft erst ins Rollen */ if (nach !== 'rollen') { this.klatschtBis = sonne ? klatscht : 0; this.klatschtJeden = false } // der Halt nennt keinen Raum
    this.vier = vier
    const vorn = this.schichten?.[1]
    if (vorn?.raum && (wechselt || nach === 'drop' || this.weg || nach === 'halt')) {
      // Die Schleife und ihr natürlicher Pegelverlauf bleiben durchgehend erhalten.
      vorn.raum.auf(1, schlag, .25)
      vorn.direkt?.auf(0, schlag, .25)
    }
    if (vier) return this.#vier(vier)
    if (this.weg) this.wach = this.wachAb = 0
    if (nach === 'aufbau') { this.leerBald = gipfel || (!this.eigen && this.#wuerfelt()); this.leiseBei = undefined; this.frueh = this.eigen && !this.leerBald && this.zufall() < (this.ort.wenige ? .25 : .54) ? .26 + .22 * this.zufall() : null } // schon hier entscheiden, damit der Raum davor allmählich leer wird
    if (nach === 'halt') { // Auch ein schon laufender Ruf aus dem Aufbau ist vor dem Drop zu Ende.
      this.bittet = null
      const t = this.eigen && drop != null ? this.uhr.zeitFuer(drop) - RUHIG : this.uhr.zeitFuer(schlag)
      for (const { q, g, bis } of this.einzelnAn) if (bis > t) { const ab = Math.max(this.ctx.currentTime, t - .03); g.gain.cancelScheduledValues(ab); g.gain.setTargetAtTime(0, ab, .005); q.stop(t) }
    }
    const leer = nach === 'halt' && this.stille(schlag)
    if (this.eigen) {
      const ziel = dB(this.weg || leer ? -60 : this.#rede(nach) + (this.wach ?? 0))
      if (wechselt || von === 'gehen' || !this.reden.ziel || this.weg || ['einlass', 'gehen', 'rast', 'ende', 'ausklang'].includes(nach)) this.reden.auf(ziel, schlag, 6)
      else if (leer) this.reden.auf(ziel, schlag, .75)
      else if (nach === 'drop' && this.leer) this.reden.auf(ziel, schlag + 32, 12)
      else if (nach !== 'drop' && nach !== 'halt' && this.reden.ziel !== ziel && !this.wach) this.reden.auf(ziel, schlag + 2.3, 10)
      if (nach === 'drop') {
        // Kein Dank auf Kommando. Erst acht Takte tanzen, dann darf eine der
        // Gruppen selbst zu Wort kommen. Nie alle drei im selben Augenblick.
        this.tanztBis = schlag + RUHE_NACH_DROP; this.ruhe = this.tanztBis
        this.gefoppt = 0; this.geplant = []; this.bittet = null
        for (const s of this.schichten ?? []) {
          const t = this.uhr.zeitFuer(schlag) + .36 + 2.8 * this.zufall()
          s.g.setTargetAtTime(dB(s.laut - 9 - 5 * this.zufall()), t, 1.3 + .8 * this.zufall())
          s.redet = false; s.dran = this.uhr.zeitFuer(this.tanztBis) + .5 + 8.5 * this.zufall()
        }
        if (this.raum === 'kstreet' && vorn?.raum && !this.leer) {
          const nah = vorn.direkt ? .1 : 0
          vorn.raum.auf(dB(2.5) - nah, schlag + 4, .75)
          vorn.raum.auf(1, schlag + 7, 1)
          vorn.direkt?.auf(nah * this.reden.bei(this.uhr.zeitFuer(schlag + 4)), schlag + 4, .75)
          vorn.direkt?.auf(0, schlag + 7, 1)
        }
        return
      }
    } else this.reden.auf(dB(this.weg || leer ? -60 : this.#rede(nach) + (this.wach ?? 0)), schlag, nach === 'halt' ? (leer ? .5 : 2) : nach === 'drop' ? .5 : 6)
    if (nach === 'ende' && setende) return this.#setapplaus(setende, bogen)
    if (sonne && nach === 'drop') { this.ruhe = schlag + 42; this.gefoppt = 0; return } // Geht mit dem Drop die Sonne auf, gilt der Jubel ihr. Beides zusammen wäre Stadion
    const O = this.ort, auf = (s, p, pan) => this.#spiele('aufschrei', schlag + s, p, { pan: pan * O.weite, nur: O.auf })
    if (nach === 'drop') { // Erst der Schlag, dann merkt es der Raum: der Aufschrei kommt kurz danach und von beiden Seiten, dann antworten Einzelne
      const verdient = this.schwung >= 2 || neuerRaum || gipfel || !!this.gefoppt; this.#schreit(schlag, gipfel || neuerRaum || this.gefoppt, verdient)
      if (this.einzeln?.()) { // Danach löst sich der Raum in einzelne Rufe auf, jeder von woanders
        this.antwort = (this.antwort === undefined ? Math.floor(this.zufall() * ANTWORTEN.length) : this.antwort + 1 + Math.floor(this.zufall() * (ANTWORTEN.length - 1))) % ANTWORTEN.length; const a = ANTWORTEN[this.antwort]
        for (const [s, p, g] of a.rufe.filter(x => x[0] > 2.4).slice(0, !verdient ? 1 : O.wenige ? 2 : 9)) /* mehr als einer ruft nur, wenn der Drop verdient ist */ this.#spiele('wuhu', schlag + s + .08 * this.zufall(), p, { pan: (GRUPPEN[g].platz + .1 * (this.zufall() - .5)) * O.weite, tiefe: GRUPPEN[g].tiefe }); if (a.lachen && verdient) this.#spiele('lachen', schlag + a.lachen[0], a.lachen[1], { pan: GRUPPEN[0].platz * O.weite, tiefe: .3 }); if (a.pfiff) this.#spiele('pfiff', schlag + a.pfiff, -8, { pan: GRUPPEN[2].platz, tiefe: .6 })
      }
      if (!this.einzeln?.() && this.schrie && this.zufall() < .35 + O.pfiff) this.#spiele('pfiff', schlag + 4.5, -7, { tiefe: .5 }); if (neuerRaum) auf(6, -10, 0)
      this.ruhe = schlag + 24; const w = WANN.filter(x => x !== this.dankAb), dank = this.dankAb = w[Math.floor(this.zufall() * w.length * .999)]; if (!this.bestwert && !gipfel && !this.gefoppt && this.zufall() < .7) this.#zuruf(schlag + dank, this.schwung >= 4 ? 3 : this.schwung >= 2 ? 2 : 1, -6) // Wer sich den Drop verdient hat, wird gefeiert, sobald der erste Schrei vorbei ist. Mal früh, mal spät, nie zweimal im selben Abstand, und in drei von zehn Fällen gar nicht: Zehn Sekunden nach jedem Drop wartete man schon darauf (26.12.)
    }
    // Eine angekündigte Eins, die sich als Luft entpuppt, verbraucht
    // keine der wenigen Stimmen. Alte Abende ohne Plan behalten den Dialog.
    if (art === 'luft' && this.vorschlag?.schlag === schlag) return
    // Hereingelegt: erst ein Raunen, dann Pfiffe und Lachen von allen Seiten
    if (art === 'luft') { this.#spiele('raunen', schlag + .5, -3); this.#spiele('pfiff', schlag + 3, -5, { pan: -.7 }); this.#spiele('wuhu', schlag + 5.5, -4, { pan: .7 }); this.#spiele('lachen', schlag + 7, -6); this.mit = true; this.gefoppt = 1; this.ruhe = schlag + 16 }
    if (nach === 'drop' && this.gefoppt) { this.gefoppt = 0; this.#spiele('wuhu', schlag + 1.8, -3, { pan: -.4 }); auf(5, -6, .3); this.#spiele('wuhu', schlag + 7.5, -3) } // Wer gefoppt wurde, freut sich lauter
    if (nach === 'drop' && gipfel) for (const [s, p, g] of [[9, -.9, -6], [13, .9, -5], [17, 0, -3]]) { auf(s, g, p); this.#spiele('wuhu', schlag + s + .6, g - 3, { pan: -p * .7 }); this.#spiele('wuhu', schlag + s + 1.7, g + 1, { pan: p * .4 }) } // Jede Welle ist größer als die davor
    if (!this.eigen && nach === 'ende') this.#applaus(schlag + 34)
    // In der Stille ruft und raunt niemand einzeln: Die wenigen Aufnahmen erkannte man nach dem zweiten Mal wieder, und sie klangen wie ein Atem am Ohr (26.12.). Die Leute reden einfach weiter
    if (nach === 'ankommen' && von === 'einlass') {
      if (this.raum === 'barn' && !this.frei && this.#beitrag(SCHRITT, schlag + 2)) return
      if (this.#wiese) return
      einlass2411(this,schlag+2,bogen,o=>this.#spiele('wuhu',schlag+2,-9,o),globalThis.location?.search)
    }
  }
  /** Der Drop ist da, und 200 bis 500 ms später merkt es der Raum: Drei bis fünf Leute schreien kurz auf, jeder von woanders, jedes Mal andere, in anderer Folge. Bei etwa jedem vierten Drop bleibt es still, nie zweimal nacheinander und nie auf dem Höhepunkt.
   * Vorher kamen immer dieselben zwei Schreie und zwei Rufe auf denselben Schlägen (26.12.). Die Tänzer im Bild bewegen beim Rufen den Mund nicht, darum meldet es keinen 'zuruf', nur 'schrei' { schlag, stimmen }. */
  #schreit(schlag, muss, viele = true) {
    const O = this.ort, still = !muss && this.schrie !== false && this.zufall() < .33; this.schrie = !still; if (still) return
    const je = this.uhr.bpmBei(schlag) / 60, wann = ms => schlag + ms / 1000 * je, seite = this.zufall() < .5 ? 1 : -1, l = [['aufschrei', 200 + 110 * this.zufall(), -4, -.55 * seite, .15], ['wuhu', 260 + 160 * this.zufall(), -6, .75 * seite, .35]]
    if (viele && !O.wenige) { l.push(['aufschrei', 300 + 150 * this.zufall(), -7, .6 * seite, .45]); if (this.zufall() < .6) l.push(['wuhu', 380 + 120 * this.zufall(), -8, -.15 * seite, .7]); if (this.zufall() < .35) l.push(['wuhu', 330 + 170 * this.zufall(), -8, -.9 * seite, .5]) }
    const da = l.filter(([art, ms, pegel, pan, tiefe]) => this.#spiele(art, wann(ms), pegel - 2 * this.zufall(), { pan: klemm(pan + .3 * (this.zufall() - .5), -1, 1) * O.weite, tiefe, nur: art === 'aufschrei' ? O.auf : undefined, kurz: 1.1 + .7 * this.zufall() }))
    this.schrie = !!da.length; if (this.schrie) this.bus.sende('schrei', { schlag: wann(Math.min(...da.map(x => x[1]))), stimmen: da.length })
  }
  /** Nach der letzten Platte: ein echter kleiner Saal klatscht, darüber einzelne Hände, erst viele, dann immer weniger, am Ende eine. Ohne Musik dürfen die Leute 9 dB lauter sein, sonst lägen sie 26 dB unter dem, was man eben noch gehört hat. Wie laut die Leute über der Musik sein müssen (ort.laut), zählt hier nicht mehr: Der Applaus ist in jedem Raum gleich laut. */
  #applaus(ab) {
    const s = 60 / this.uhr.bpmBei(ab), dank = this.raum === 'barn', h = 3 - this.ort.laut; this.#spiele('applaus', ab, 5 + h, { pan: 0, rate: 1, nur: [dank ? 'dank' : 'lang'] }); if (dank) this.#spiele('applaus', ab + 2 / s, 1 + h, { pan: .2, rate: .97, nur: ['lang'] })
    if (dank) this.#spiele('aufschrei', ab + .4 / s, h - 3, { pan: -.2, rate: 1, nur: ['barn'] }) // in den anderen Räumen steckt der erste Schrei schon in der Aufnahme
    // Der Saal ist eine echte Aufnahme von 32 Sekunden und verebbt ab der 13. Einzelne Hände hört man erst, wenn er dünner wird. Zu früh und zu nah klangen sie wie eine Rassel, zu lange wie vergessen
    for (let t = 19, i = 0; t < 35; i++) { const p = this.haende[i % HAENDE]; this.#spiele('klatscher', ab + t / s, -6 - (t - 19) * .25 - 3 * this.zufall(), { pan: p.pan, rate: .9 + .08 * this.zufall(), tiefe: .45 + .5 * p.tiefe }); t += (.5 + ((t - 19) / 15) ** 2.4 * .9) * (.6 + .8 * this.zufall()) }
    for (const t of dank ? [1.2, 3.1, 7.5, 12] : [4.4, 9, 15]) this.#spiele(t === 4.4 ? 'pfiff' : 'wuhu', ab + t / s, h - t * .4, { tiefe: .3 * this.zufall() })
  }
  /** Wer sauber und flüssig schreibt, steckt die Leute an. Nach zwei guten Zeilen im Break klatschen sie mit, im Groove ruft einer, beim nächsten Mal ein paar, dann alle. */
  // Das erste Lachen kommt aus Minas Richtung. Vier Schläge später
  // antworten auf Karos Seite zwei Hände. Ein Fehler oder eine andere
  // Szene dazwischen lässt die Antwort ausfallen, ohne sie nachzuholen.
  #freude(jetzt) {
    const f = this.freude
    // Die Aufrufabstände hängen vom Bild, nicht vom Plattentempo ab.
    // 36 ms reichen für einen 32-ms-Schritt und eine Tonpuffergrenze.
    if (this.uhr.zeitFuer(f.ab) > this.ctx.currentTime + .036) return
    this.freude = null
    if (jetzt > f.ab + .17 || !this.eigeneBoxen || this.raum !== 'barn' ||
        this.weg || this.frei || this.vier || this.schluss || this.gruppe || this.bestwert ||
        !['einlass', 'ankommen', 'groove'].includes(this.moment) ||
        f.ab < this.ruhe || f.ab < this.ruftBis || f.ab < this.klatschtBis ||
        f.ab < this.bittet?.bis || this.wieseBesetzt?.() ||
        this.klang.saetze.get('crowd') == null) return
    const s = f.ab
    if (!f.hand) {
      // Nur der einzelne kurze Schnitt. Kein Ersatz aus einer Clubaufnahme.
      if (!this.klang.saetze.get('crowd').satz.wirkungen?.lachen?.length) return
      const d = this.#spiele('lachen', s, -8, { pan: .108, tiefe: .12, rate: 1,
        nur: ['lachen_1'], hoechstens: 1.51, freiImRaum: true, freunde: true })
      if (d) this.freude = { ab: Math.max(f.karo, this.uhr.schlagFuer(this.uhr.zeitFuer(s) + d + .11)), hand: 1 }
      return
    }
    if (!this.klang.saetze.get('crowd').satz.wirkungen?.klatscher?.length) return
    const d = this.#spiele('klatscher', s, f.hand === 1 ? -10 : -12,
      { pan: -.136, tiefe: .17, rate: 1.065, freunde: true })
    if (d && f.hand === 1) this.freude = { ab: this.uhr.schlagFuer(this.uhr.zeitFuer(s) + .303), hand: 2 }
  }
  #zeile({ genauigkeit = 0, sauber }) {
    if (this.weg) return; this.schwung = genauigkeit >= SAUBER ? this.schwung + 1 : Math.max(0, this.schwung - 1)
    if (this.moment === 'aufbau') this.schlusszeile = sauber === true
    if (this.eigeneBoxen && this.eigen && !this.frei && this.raum === 'barn' && !this.vier &&
        sauber === true && !this.gefreut && ['einlass', 'ankommen', 'groove'].includes(this.moment)) {
      this.gefreut = true
      this.freude = { ab: this.uhr.schlagFuer(this.ctx.currentTime + .215), karo: this.uhr.schlagGeplant() + 4.12 }
    }
    if (this.eigen) return
    if (this.moment === 'break' && this.schwung >= 2) this.mit = true
    const s = this.uhr.schlagGeplant(); if (genauigkeit < SAUBER || this.schwung < 2 || s < this.ruhe || !['groove', 'rollen'].includes(this.moment) || this.zufall() > (this.ort.wenige ? .35 : .7)) return
    this.welle = this.welle >= 3 ? 1 : (this.welle ?? 0) + 1; this.#zuruf(Math.ceil(s + .6), this.welle)
  }
  // Ein Gast gegenüber der letzten Hand übernimmt einen einzelnen
  // Schlag. Im leeren Raum bleibt der Pultklang allein.
  #mitgehen({ schlag, rechts }) {
    if (!this.eigen || this.weg || this.vier || this.moment !== 'aufbau' ||
        this.raum === 'sunrise' || this.leerBald || this.f >= .7 ||
        this.gruppe || this.bittet || schlag < this.ruhe || schlag < this.ruftBis ||
        schlag < this.klatschtBis || this.wieseBesetzt?.() ||
        !this.klang.saetze.get('crowd')?.satz.wirkungen?.klatscher?.length) return
    const ort = rechts ? -.48 : .48
    const gast = (this.leute?.(4, { klatschen: true }) ?? [])
      .filter(p => p.wer != null && Number.isFinite(p.platz))
      .sort((a, b) => Math.abs(a.platz - ort) - Math.abs(b.platz - ort))[0]
    if (!gast) return
    this.#spiele('klatscher', schlag, -10, { pan: .9 * gast.platz,
      tiefe: gast.tiefe ?? .4, wer: gast.wer, rate: .98 })
  }

  /** Im Aufbau werden es immer mehr: jeder Schlag eine neue Chance, erst selten einer, kurz vor dem Drop fast auf jedem. */
  #schwillt(s) {
    if (this.bus.musikfluss) return // Das richtige Wort gibt den Einsatz.
    if (this.eigen) {
      if (this.moment !== 'aufbau' || this.weg || this.frueh == null || this.f < this.frueh) return
      this.frueh = null
      if (this.f > .58 || s < this.ruhe || s < (this.ruftBis ?? 0) || s - this.voran > 4) return
      // In der Sunrise bleibt der frühe Platz frei. Einladungen und Jalousien antworten wie bisher.
      if (!this.frei && this.raum === 'sunrise') return
      const p = this.#leute(1, { hinten: true })[0], wann = s + .18 + .51 * this.zufall()
      const d = this.#spiele('wuhu', wann, -8, { pan: p.platz * .9, tiefe: Math.max(.45, p.tiefe), wer: p.wer })
      if (d) this.#melde(1, wann, d * this.uhr.bpmBei(wann) / 60, 'wuhu', p.platz, p.wer)
      return
    }
    const f = this.f, geduld = 1 - klemm((s - (this.voran ?? s) - 8) / 16, 0, 1); /* Bleibt der Text stehen, klingt die Aufregung nach zwei Takten über vier Takte ab. Der Raum bleibt da, fordert aber nichts. */ if (this.moment !== 'aufbau' || this.weg || f < .45 /* vorher rufen sie nicht, sonst sind die wenigen guten Stimmen am Ende verbraucht */ || this.zufall() > (f - .2) ** 2 * (this.ort.wenige ? .5 : 1) * geduld) return; const p = this.#leute(1)[0]; const pfiff = f < .8 && this.zufall() < this.ort.pfiff * (f > .7 ? 1.5 : .6); this.#spiele(pfiff ? 'pfiff' : 'wuhu', s + (this.zufall() < .3 ? .5 : 0), -14 + 9 * f - 6 * (1 - geduld), { pan: p.platz * .9, tiefe: p.tiefe * (1.2 - f) }) }
  // Die Tonregie darf zuerst oder zuletzt am Bus hängen. Ein Plan allein
  // weckt niemanden. Die Pause für Bestwert und Wortspiel bleibt bestehen.
  pause(an, eins) {
    if (!!an === !!this.menupause) return
    this.menupause = an
    if (an) this.griff1556 = null
    if(an)this.#luftAus414()
    if (an) {
      // Noch nicht gestartete Antworten behalten die getroffene Auswahl.
      // Ein bereits angesetzter Gast wird nie ein zweites Mal gestartet.
      const a = this.ausloeser, rufe = this.nachrufe
      this.#absage()
      if (a?.plan && !a.gast && rufe?.length) this.pausenruf = { a, plan: a.plan, rufe }
      return
    }
    const offen = this.pausenruf
    this.pausenruf = null
    if (!offen || !eins || eins !== offen.plan || eins !== this.bus.landung ||
        this.moment !== 'drop' || this.raum !== eins.raum || this.weg || this.frei ||
        this.vier || this.tippause || this.schluss || eins.natuerlich ||
        !(eins.schlag > this.uhr.schlagAmOhr()) ||
        Math.abs(eins.schlag - offen.a.schlag) >= .001 || eins.raum !== offen.a.raum) return
    this.ausloeser = offen.a
    this.ausloeser.wieder = true
    if (offen.rufe) this.nachrufe = offen.rufe
    else {
      this.vorschlag = eins
      this.#bestaetige()
    }
  }
  #eins(e) {
    if (!this.eigen) return
    if (e.nach === 'aufbau') { this.gegen = this.grifflage = 0; this.schlusszeile = false }
    if (e.bogen === 'handruhe') return this.#absage()
    if (e.nach === 'rollen' && e.art !== 'eigen' && e.von === 'drop' &&
        !e.vier && this.ausloeser?.raum === this.raum) return
    const an = e.nach === 'drop' || e.nach === 'rollen' && e.art === 'eigen'
    const plan = this.vorschlag
    this.#absage()
    // Beim Eintritt steht im Halt noch "weg", erst die Eins nennt den Raum.
    if (e.nach === 'halt' && plan && plan.schlag === e.drop) this.vorschlag = plan
    if (!an || this.weg || e.vier || this.frei || e.setende || e.art === 'luft' ||
        this.tippause) return
    const a = { schlag: e.schlag, raum: this.raum, sauber: e.nach === 'drop' && this.schlusszeile,
      seite: e.nach === 'drop' ? this.gegen : 0, lage: e.nach === 'drop' ? this.grifflage : 0 }
    if (this.menupause) {
      if (e.nach === 'drop' && !e.neuerRaum) this.pausenruf = { a }
      return
    }
    this.ausloeser = a
    this.vorschlag = plan
    this.#bestaetige()
  }
  #bestaetige() {
    const e = this.vorschlag, a = this.ausloeser
    if (!a || !e || !(Math.abs(e.schlag - a.schlag) < .001) || e.raum !== a.raum ||
        e.schlag === this.gerufen || (!a.wieder && this.uhr.schlagGeplant() > e.schlag + .25)) return
    this.gerufen = e.schlag
    a.plan = e
    a.schlag = e.schlag
    a.id = e.id
    a.form = e.art
    a.ziel = e.schlag + e.haupt
    this.vorschlag = null
    this.nachrufe = landungsrufe(e, { ...a, vorher: this.vorigeArt, davor: this.artDavor,
      pfiffFrei: this.uhr.zeitFuer(e.schlag + e.haupt) >= (this.pfiffAb ?? -Infinity) })
    this.nachrufe = sonne532(e,a,kstreetruf226(e, antwortfolge207(this, e, this.nachrufe)))
    if(e.gast264&&a.sauber&&this.nachrufe.length===1&&e.id==='wishes'&&e.raum==='waterbridge'&&
       e.art==='sog'&&Math.abs(e.takt-160)<.001){
      const r=this.nachrufe[0]
      if(r.hauptruf&&!r.welle&&!r.nebenruf&&r.arten[0]==='wuhu'&&r.schlag===e.schlag&&e.gast264(e.schlag+6.75+1.4))
        this.nachrufe[0]={...r,schlag:e.schlag+6.75,gast264:true}
    }
  }
  #absage(tipp1156=false) {
    this.pausenruf = null
    if (this.ausloeser?.bis != null && this.ruftBis === this.ausloeser.bis) this.ruftBis = this.ausloeser.vorher
    this.vorschlag = this.ausloeser = this.nachrufe = null
    const t = this.ctx.currentTime
    const paarAktiv1159=tipp1156 && paar1159(this,t)
    for (const a of this.einzelnAn) if ((a.landung||a.aus1156) && a.bis > t) {
      if(ende1156(a,t,tipp1156,(paarAktiv1159 || this.auslauf1156) && this.raum==='barn' && !this.menupause))continue
      const tau = this.menupause ? .028 :
        this.tippause && this.atmo864?.raum === this.raum && a.ab < t ? .038 : .008
      if (a.g.gain.cancelAndHoldAtTime) a.g.gain.cancelAndHoldAtTime(t)
      else a.g.gain.cancelScheduledValues(t)
      a.g.gain.setTargetAtTime(0, t, tau)
      a.q.stop(a.ab > t ? t : Math.min(a.bis, t + 6 * tau))
      a.landung = false
    }
  }
  #reaktion() {
    const t = this.ctx.currentTime, a = this.ausloeser, plan = this.bus.landung
    if (a.wieder && plan !== a.plan) return this.#absage()
    if (plan !== undefined && (plan?.schlag !== a.schlag || plan.raum !== a.raum || plan.id !== a.id)) return this.#absage()
    if (this.weg || this.vier || this.schluss || a.raum !== this.raum ||
        !['drop', 'rollen'].includes(this.moment) || a.schlag < this.barBis ||
        Math.abs(a.schlag - (this.sonneAb ?? -Infinity)) < 4) return this.#absage()
    while (this.nachrufe.length) {
      const r = this.nachrufe[0], wann = this.uhr.zeitFuer(r.schlag) + r.sek
      if (wann > t + .04) return
      if(r.gast264){
        const ab=this.uhr.schlagFuer(Math.max(t,wann))
        if(!a.plan?.gast264||!a.plan.gast264(Math.max(ab,r.schlag+1.4))||
           !a.plan.gast264(ab)||ab<this.ruftBis)return this.#absage()
      }
      this.nachrufe.shift()
      if (t > wann + .08 || this.raum === 'barn' && this.wieseBesetzt?.()) continue
      if (r.nurNachHand && a.hauptart !== 'klatscher') continue
      if (r.nebenruf && (a.einzelreserve || !a.hauptart || (r.welle ? wann < a.hauptzeit + .09 :
          a.hauptart !== r.nachArt || wann < a.hauptzeit + .32))) continue
      const arten = r.gast264 || (r.nebenruf && !r.welle) ? r.arten.slice(0, 1) : r.arten
      if(steg245(this,a.plan,r)&&this.#gast('raunen',{...r,tiefe:.58,kurz245:true,abzug207:r.abzug207+4.5},Math.max(wann,t)))continue
      for (const art of arten) if (this.#gast(art, r, Math.max(wann, t))) break
    }
    this.nachrufe = null
  }
  // Nachbar und Hand antworten der tatsächlich gehörten Seite. Fehlt im
  // Bild dort ein Gast, bleibt der Ruf außerhalb der sichtbaren Gruppe.
  #platz(r, hand) {
    const ort = this.gaeste?.get(this.raum), vor = this.ausloeser.gast ?? ort?.haupt
    const tiefe = klemm(Number.isFinite(r.tiefe) ? r.tiefe : r.o.nah, 0, 1)
    const seite = vor?.pan ? -Math.sign(vor.pan) : Math.sign(r.pan) || 1
    const pan = r.welle ? seite * Math.max(.39, Math.abs(r.pan)) : vor?.pan ? seite * Math.abs(r.pan) : r.pan
    const abstand = p => Math.abs(p.platz - pan) + .42 * Math.abs((Number.isFinite(p.tiefe) ? p.tiefe : tiefe) - tiefe)
      + (ort?.letzter === p.wer ? 3 : 0)
    const p = this.leute?.(8, { klatschen: hand, hinten: tiefe > .5 })
      ?.filter(x => x.wer != null && x.wer !== vor?.wer && Number.isFinite(x.platz) &&
        (r.welle ? !this.ausloeser.besetzt?.has(x.wer) && x.platz * Math.sign(pan) >= .22 : !vor || x.platz * pan >= 0))
      .sort((a, b) => abstand(a) - abstand(b))[0]
    return { pan: klemm(p?.platz ?? pan, -.9, .9), wer: p?.wer ?? null,
      tiefe: Number.isFinite(p?.tiefe) ? klemm(p.tiefe, 0, 1) : tiefe }
  }
  // Nur freigegebene Ausschnitte der wirklich geladenen Bank. Keine festen
  // Startzeiten übernehmen. Die beiden Crowd-Schnitte sind verschieden.
  #gast(art, r, t, reserve = false) {
    const hand = art === 'klatscher', chor = art === 'aufschrei', a = this.ausloeser
    const haupt = r.hauptruf ?? (!r.nebenruf && !r.nurNachHand && r.schlag === a.ziel)
    if (!Number.isFinite(r.db)) return false
    // Erst wenn alle Stimmen vor der Ersatzhand fehlen, darf genau eine
    // davon zurückkehren. Ein geplanter Handauftakt bleibt an erster Stelle.
    if (hand && (this.raum === 'barn' || this.raum === 'waterbridge') &&
        !r.welle && !r.nebenruf && (haupt || r.nurNachHand) &&
        a.plan?.nr >= 9 && !a.plan.natuerlich && !a.einzelreserve) {
      for (const wunsch of r.arten) {
        if (wunsch === 'klatscher') break
        if (wunsch !== 'wuhu' && wunsch !== 'lachen' && !(wunsch === 'raunen' && this.raum === 'waterbridge')) continue
        if (this.#gast(wunsch, r, t, true)) return true
      }
    }
    if (art === 'pfiff' && t < this.pfiffAb) return false
    const s = this.klang.saetze.get('crowd'), bank = s?.satz, liste = bank?.wirkungen?.[art]
    if (!s?.ton || !liste?.length) return false
    const erlaubt = chor ? r.o.chor ?? this.ort.auf : art === 'wuhu' ? r.o.rufe : null
    const passend = liste.filter(i => {
      const k = bank.klaenge[i]
      if (!k || !Number.isFinite(k.start) || k.start < 0 || !(k.dauer > 0) || !Number.isFinite(k.pegel ?? 0) ||
          k.start + k.dauer > s.ton.duration + .001 || RAUS.has(k.name)) return false
      if (r.welle && a.gehoert?.has(k.name)) return false
      if (hand) return k.dauer <= .21
      if (r.kurz245 && (k.name!=='raunen_1'||k.dauer>1.55))return false
      if (art === 'lachen' && !['lachen_3', 'lachen_4'].includes(k.name)) return false
      return k.dauer <= (chor ? 3.6 : 1.9) && (!erlaubt || erlaubt.includes(k.name))
    })
    const zuletzt = i => this.lief.get('crowd' + i) ?? -Infinity
    let frei = hand ? passend : passend.filter(i => t - zuletzt(i) >= PAUSE)
    if (reserve) {
      const alt = passend.filter(i => Number.isFinite(zuletzt(i)) && t - zuletzt(i) >= EINZELPAUSE &&
        i !== this.letzteStimme?.[art])
      frei = alt.sort((i, j) => zuletzt(i) - zuletzt(j)).slice(0, 1)
    }
    if (!frei.length && r.welle && (chor || art === 'wuhu')) {
      // Ausschließlich der älteste zugelassene Schnitt. Keine Aufnahme
      // der vorigen Antwort oder derselben Person direkt hintereinander.
      const vorher = a.gehoert ? a.vorigeWelle : this.letzteWelle
      const alt = passend.filter(i => t - zuletzt(i) >= 20 &&
        !vorher?.has(bank.klaenge[i].name) && i !== this.letzteStimme?.[art])
      frei = alt.sort((i, j) => zuletzt(i) - zuletzt(j)).slice(0, 1)
    }
    if (!frei.length) return false
    const gast = this.#platz(r, hand), { pan, tiefe, wer } = gast
    const versatz = Math.round(3 * (pan + 1) + 5 * tiefe) + (haupt ? 1 : 0)
    const i = hand ? this.#hand(frei.length === liste.length ? liste : frei, versatz)
      : r.welle && chor && erlaubt ? frei.sort((i, j) =>
        erlaubt.indexOf(bank.klaenge[i].name) - erlaubt.indexOf(bank.klaenge[j].name))[0]
      : frei[Math.floor(this.zufall() * frei.length * .999)]
    let k = bank.klaenge[i], z = this.zeiten?.crowd?.[i]
    const rate = (hand ? 1 : klemm(this.ort.stimme, .94, 1.04)) * (.984 + this.zufall() * .032)
    const nah = !!r.welle && !hand && art !== 'pfiff'
    if (r.welle) {
      // Bei den freigegebenen Rufen variiert der Vorlauf bis zum ersten
      // Laut stark. Nur den leisen Vorlauf auslassen, die Silben mitziehen.
      if (nah && Number.isFinite(z?.v) && z.v > .02 && z.v < k.dauer - .1) {
        const vor = z.v - .012
        k = { ...k, start: k.start + vor, dauer: k.dauer - vor }
        z = { ...z, v: .012, s: z.s?.map(x => Math.max(0, x - vor)) }
      }
      
      if (!a.gehoert) {
        a.vorigeWelle = this.letzteWelle
        this.letzteWelle = a.gehoert = new Set()
      }
      a.gehoert.add(k.name)
      if (wer != null) (a.besetzt ??= new Set()).add(wer)
    }
    const laut = t + (z?.v ?? 0) / rate
    const tritt = this.uhr.zeitFuer(Math.round(this.uhr.schlagFuer(laut)))
    if (laut >= tritt - .026 && laut < tritt + .085) t += tritt + .086 - laut
    const s0 = this.uhr.schlagFuer(t)
    const ueberlappt207 = [...this.einzelnAn].some(x => x.landung && x.bis > t + (z?.v ?? 0) / rate + .08)
    const extra414=this.raum==='barn'?3:this.raum==='elise-indoor'?2.35:0
    const db = gastpegel(k, art, r, tiefe, this.raum, a.form) + r.abzug207 - (ueberlappt207 ? 1.4 : 0)
      + (hand?Math.min(1.75,extra414):['wuhu','aufschrei','lachen'].includes(art)?extra414:0)
    const d = this.#ausgabe(s.ton,k,s0,t,{art,db,pan,tiefe,rate,wer,z,landung:true,nah})
    const ab = this.uhr.schlagFuer(t + (z?.v ?? 0) / rate), bis = this.uhr.schlagFuer(t + d)
    if (!a.gast) this.antwortSeit207 = t
    if (chor) this.gruppeSeit207 = t
    a.gast = gast
    if (reserve) a.einzelreserve = true
    this.gaeste ??= new Map()
    this.gaeste.set(this.raum, { haupt: haupt ? gast : this.gaeste.get(this.raum)?.haupt, letzter: wer })
    if (haupt) { a.hauptart = art; a.hauptzeit = t + (z?.v ?? 0) / rate }
    if(haupt)this.#nachbarn408(a,r,art,a.hauptzeit,pan)
    // Erst wenn die erhoffte Stimme wirklich eingesetzt hat, bekommt
    // die wartende Antwort den Termin der Trommeln dieser Platte.
    if(haupt&&r.welle&&a.sauber&&!a.einzelreserve&&a.plan?.gast264&&this.nachrufe?.length===1){
      const p=a.plan,n=this.nachrufe[0],x=n.schlag-p.schlag
      let ziel=0
      if(n.nebenruf&&n.welle&&art==='wuhu'&&n.arten[0]==='aufschrei'){
        if(p.id==='footwork'&&p.raum==='sunrise'&&p.art==='schwebe'&&Math.abs(p.takt-72)<.001&&x===2.5)ziel=7.5
        if(p.id==='iris'&&p.raum==='globe'&&p.art==='druck'&&Math.abs(p.takt-100)<.001&&x===2.5)ziel=7.5
        if(p.id==='heads-earth'&&p.raum==='kisskat'&&p.art==='trommel'&&Math.abs(p.takt-196)<.001&&x===2.75)ziel=15.5
      }
      if(n.nebenruf&&n.welle&&art==='aufschrei'&&n.arten[0]==='wuhu'&&p.id==='iris'&&
         p.raum==='housegarden'&&p.art==='flut'&&Math.abs(p.takt-100)<.001&&x===1.25)ziel=8
      if(ziel&&p.gast264(p.schlag+ziel+1.4))this.nachrufe[0]={...n,schlag:p.schlag+ziel,gast264:true}
    }
    this.bus.sende('landungsruf', { eins: this.gerufen, schlag: ab, art, name: k.name, raum: this.raum,
      dauer: bis - ab, platz: pan, wer, db, tiefe, nebenruf: !!r.nebenruf,
      ...(r.welle ? { welle: true, nah: nah && !!this.rufNah } : {}) })
    // Einleitende Hände zählen nicht als eigener Ruf in der Folge.
    if (!r.nebenruf && (haupt || r.nurNachHand)) {
      if (!r.nurNachHand) this.artDavor = this.vorigeArt
      this.vorigeArt = art
    }
    if (hand) return true
    this.letzteStimme ??= {}
    this.letzteStimme[art] = i
    if (art === 'pfiff') this.pfiffAb = t + 120
    this.lief.set('crowd' + i, t)
    this.zuletzt.set('crowd' + i, this.nr++)
    if (bis > (this.ruftBis ?? 0)) {
      if (a.bis == null || this.ruftBis !== a.bis) a.vorher = this.ruftBis
      this.ruftBis = a.bis = bis
    }
    this.#melde(chor ? 3 : art === 'raunen' ? 2 : 1, ab, bis - ab, chor ? 'jubel' : art,
      pan, wer, wer == null ? null : [{ wer, ab, dauer: bis - ab }])
    return true
  }
  tick() {
    if (this.nachrufe) this.#reaktion()
    const jetzt = this.uhr.schlagGeplant(), s = jetzt + .4; if (this.bis < s - 2) this.bis = Math.ceil(s)
    this.#antworten(jetzt)
    if (this.freude) this.#freude(jetzt)
    this.#wach(jetzt); this.#wandert(jetzt); this.#leiser()
    const faellig = this.geplant.filter(g => g.schlag <= jetzt + .75); if (faellig.length) { this.geplant = this.geplant.filter(g => !faellig.includes(g)); for (const g of faellig) if (g.schlag > jetzt - 1) g.tu() }
    if (this.vier) { this.bis = Math.ceil(s); return }
    while (this.bis < s) { // Klatschen auf zwei und vier: einzelne Hände, keine genau gleich
      this.#schwillt(this.bis); const alle = this.bis < (this.klatschtBis ?? 0), b = this.bittet; if (b && this.bis >= b.ab && this.bis < b.bis && this.bis % 2 === 1 && !alle) erste1584(this,b,()=>this.klatscht(this.bis, Math.min(6, 2 + Math.floor((this.bis - b.ab) / 4)), -10))
      if ((alle && (this.klatschtJeden || this.bis % 2 === 1)) || (this.mit && this.moment === 'break' && this.bis % 2 === 1)) {
        const n = this.gefoppt ? Math.min(HAENDE, 1 + 2 * this.gefoppt++) : alle ? 7 : Math.min(6, 2 + this.schwung) // Kommt der Drop nicht, fordern sie ihn: erst drei, dann immer mehr
        for (const p of this.haende.slice(0, n)) if (this.zufall() > .08) this.#spiele('klatscher', this.bis + (p.spaet + (this.zufall() - .5) * .016) * this.uhr.bpmBei(this.bis) / 60, (this.gefoppt ? -9 : alle ? -11 : -13) - this.zufall() * 3, { pan: p.pan * this.ort.weite, rate: .95 + .1 * ((p.hand * .41) % 1), tiefe: p.tiefe * .7 })
      }
      this.bis++
    }
  }
}

const orte207 = {"kstreet":[0.17,0.51,12,-0.6,39],"rombus":[0.2,0.74,31,0,29],"kisskat":[0.1,0.45,8,-0.4,36],"housegarden":[0.23,0.62,36,-0.9,48],"barn":[0.14,0.28,54,-2,0],"berghall":[0.3,0.84,48,-0.4,44],"waterbridge":[0.19,0.58,44,-1.6,65],"elise-yard":[0.21,0.71,27,-0.8,41],"trezor":[0.1,0.6,6,-0.2,34],"globe":[0.22,0.57,21,-0.5,37],"elise-indoor":[0.12,0.42,14,-0.6,40],"sunrise":[0.27,0.66,39,-1,53]}
function antwortfolge207(m, e, rufe) {
  const ort = orte207[e.raum]
  if (!ort || !rufe.length || e.bogen === 'handruhe') return []
  const [vorn, hinten, ms, db, pause] = ort
  const ziel = e.schlag + e.haupt, zeit = m.uhr.zeitFuer(ziel)
  const seit = zeit - (m.antwortSeit207 ?? -Infinity)
  const wiese = e.raum === 'barn', wasser = e.raum === 'waterbridge'
  if (seit < 8 || wiese && m.wieseBesetzt?.()) return []
  const haupt = rufe.find(r => r.hauptruf)
  if (!haupt) return []
  const stark = e.kraft >= .8 || e.kraft >= .71 && m.ausloeser.sauber
  const gruppe = pause > 0 && !e.natuerlich && stark && seit >= 18 &&
    zeit - (m.gruppeSeit207 ?? -Infinity) >= pause &&
    (!wasser || e.art === 'flut')
  const gross = gruppe && haupt.welle
  const zweite864 = wiese && (m.nacht1156 || (m.atmo864?.raum === e.raum && m.atmo864.zwei)) &&
    m.ausloeser.sauber && e.kraft >= .62 && haupt.arten[0] === 'klatscher' &&
    rufe.some(r => r.nurNachHand && r.schlag > ziel)
  const anzahl = e.natuerlich || seit < 16 || (e.kraft < .66 && !zweite864) ? 1 :
    gross && !wasser && e.kraft >= .86 ? 3 : 2
  const art = r => r.arten[0]
  // Nur eine frühe Hand, wenn zwei volle Schläge bis zum Bass frei sind.
  // Auf der Wiese hört man erst die Platte, danach höchstens zwei Gäste.
  const vor = !wiese && !wasser && anzahl > 1 && e.haupt >= 2 &&
    zeit - m.uhr.zeitFuer(e.schlag) >= .7 &&
    rufe.find(r => r.schlag < ziel && art(r) === 'klatscher')
  const auswahl = vor ? [vor, haupt] : [haupt]
  const frei = rufe.filter(r => r.schlag > ziel)
  // Wer die erste Hand beantwortet, behält Vorrang. Beim großen Drop
  // haben Gruppenstimme und Pfiff Vorrang vor weiteren Händen.
  if (gross) {
    const reihe = art(haupt) === 'aufschrei'
      ? ['wuhu', 'pfiff', 'klatscher'] : ['aufschrei', 'pfiff', 'wuhu', 'klatscher']
    frei.sort((a, b) => reihe.indexOf(art(a)) - reihe.indexOf(art(b)))
  }
  for (const r of frei) {
    if (auswahl.length >= anzahl) break
    if (auswahl.some(x => Math.abs(r.schlag - x.schlag) < .75)) continue
    auswahl.push(r)
  }
  auswahl.sort((a, b) => a.schlag - b.schlag)
  return auswahl.map(r => {
    const arten = r.arten.filter(a =>
      (a !== 'aufschrei' || gruppe) && (a !== 'pfiff' || !wiese && !wasser && stark))
    const fern = arten[0] === 'aufschrei' || arten[0] === 'raunen' ||
      arten[0] === 'pfiff' || r !== haupt && r !== vor && art(haupt) !== 'aufschrei'
    const tiefe = fern ? hinten : vorn
    const versatz = (ms + 33 * tiefe) / 1000
    return { ...r, arten, tiefe, sek: Math.max(.19, r.sek + versatz),
      // Korrektur nach der vorhandenen Begrenzung, auch für leise Hände.
      abzug207: db - 4 * (1 - e.kraft) - (r === haupt ? 0 : .85) -
        (e.natuerlich ? 1.5 : 0) - (seit < 16 ? 2 : 0) }
  }).filter(r => r.arten.length)
}

function kstreetruf226(e, rufe) {
  if (e.raum !== 'kstreet' || !e.druck207 || e.haupt !== 0 || e.natuerlich ||
      e.ohneNachsatz || e.bogen === 'handruhe' || rufe.length !== 2 ||
      !Number.isFinite(e.takt)) return rufe
  const hand = false
  const ruf = e.id === 'cheese-burger' && Math.abs(e.takt - 8) <= .001 && e.art === 'sog'
  if (!hand && !ruf) return rufe
  const [vorn, gruppe] = rufe
  if (!vorn.welle || !vorn.hauptruf || vorn.schlag !== e.schlag ||
      vorn.arten[0] !== (hand ? 'klatscher' : 'wuhu') ||
      !gruppe.welle || !gruppe.nebenruf || gruppe.arten[0] !== 'aufschrei' ||
      gruppe.schlag !== e.schlag + (hand ? 2 : 2.5)) return rufe
  // Nach der kurzen Hand früher antworten als nach der längeren Stimme.
  // Der individuelle Zeitversatz in Sekunden bleibt jeweils erhalten.
  return [vorn, { ...gruppe, schlag: e.schlag + (hand ? .75 : 1) }]
}

function steg245(m,e,r){
 return !!(e?.hand245&&e.druck207&&e.raum==='waterbridge'&&e.id==='blossom'&&
   e.art==='trommel'&&e.haupt===0&&!e.natuerlich&&!e.ohneNachsatz&&
   e.bogen!=='handruhe'&&Number.isFinite(e.takt)&&Math.abs(e.takt-128)<=.001&&
   m.vorigeArt!=='raunen'&&m.artDavor!=='raunen'&&m.nachrufe.length===0&&
   r.hauptruf&&!r.nebenruf&&!r.welle&&r.schlag===e.schlag&&
   r.arten[0]==='wuhu'&&r.arten.includes('raunen'))
}

function sonne532(e,a,rufe){
 if(e.raum!=='sunrise'||e.id!=='happy-people'||e.takt!==96||
    !a.sauber||!e.druck207||e.nr!==1||e.haupt!==0||e.art!=='boden'||
    e.natuerlich||e.ohneNachsatz||e.bogen==='handruhe'||rufe.length!==2)return rufe
 const [ruf,antwort]=rufe
 if(!ruf.hauptruf||!ruf.welle||ruf.schlag!==e.schlag||ruf.arten[0]!=='wuhu'||
    !antwort.nebenruf||!antwort.welle||antwort.arten[0]!=='aufschrei'||
    antwort.schlag!==e.schlag+2.5)return rufe
 return [ruf,{...antwort,schlag:e.schlag+4.5}]
}

function plan851(m,p,bogen){
  if(m.schluss851!==true || !m.eigen || m.vier || m.weg || m.menupause ||
     m.tippause || bogen==='handruhe' || p.gespielt!==true ||
     Math.abs(p.fertig-p.applaus-24)>.001)return
  const bpm=m.uhr.bpmBei(p.applaus),bank=m.klang.saetze.get('crowd')
  if(!(bpm>=72&&bpm<=160) || !bank?.ton || !bank.satz?.wirkungen?.klatscher?.length)return
  const s=60/bpm, ab=p.applaus, dauer=m.uhr.zeitFuer(p.fertig)-m.uhr.zeitFuer(ab)
  if(!(dauer>=8.9))return
  const plan=[],rng=()=>m.zufall()
  // Einsatz in Schlägen. Innerhalb einer Handfolge bleibt das Tempo menschlich.
  // Eine gemeinsame letzte Hand kommt ohne hörbare Regelmäßigkeit zur Ruhe.
  function hand(seit,pan,tiefe,n,abstand,db=-9,rate=1){
    for(let i=0;i<n&&seit<=21.5;i++){
      const rest=n-i-1
      plan.push({art:'klatscher',seit,pan,tiefe,db:db-1.6*rng()-Math.max(0,3-rest)*.9,
        rate:rate+.036*(rng()-.5)})
      seit+=abstand*(.88+.23*rng()+.23*(i/n)**2)/s
    }
  }
  function stimme(seit,art,nur,pan,tiefe,db,rate=1){
    plan.push({art,seit:seit+.23*rng(),nur,pan,tiefe,db,rate})
  }
  // Ein Ausschnitt der vorhandenen Aufnahme. Der natürliche Auslauf bleibt
  // am rechten Rand stehen. Bei einem dichten Auftakt wird in den Auslauf
  // der anderen Gruppe überblendet. Kein Strecken und keine Wiederholung.
  function saal(name,seit,laenge,pan,tiefe,db,ein,aus,auftakt=false){
    const idx=bank.satz.wirkungen.applaus?.find(i=>bank.satz.klaenge[i]?.name===name)
    const k=bank.satz.klaenge[idx]
    if(!k || !Number.isFinite(k.start) || k.start<0 || !(k.dauer>=laenge-.001) ||
       !(bank.ton.duration>=k.start+k.dauer-.001))return
    const t=m.uhr.zeitFuer(ab+seit),frei=m.uhr.zeitFuer(p.fertig)-t-.85
    const d=Math.min(frei,laenge,k.dauer)
    if(!(d>=1.8))return
    const start=k.start+(auftakt?0:k.dauer-d)
    plan.push({art:'applaus',seit,pan,tiefe,db:db+(k.pegel??0),rate:1,
      saal851:{name,start,dauer:d,ein851:Math.min(ein,d*.25),aus851:Math.min(aus,d*.42)}})
  }
  const lachen=['lachen_3','lachen_4'], ruf=['doppelt','mann_1','mann_2']
  const pfiff=['saal_2','saal_3','saal_6']
  switch(m.raum){
    case 'waterbridge':
      // Am Fenster beginnt eine Person. Der Pfiff liegt in der Lücke der beiden Seiten.
      hand(0,.63,.17,9,.39,-8,.96)
      hand(1.7,-.64,.26,7,.35,-9,1.04)
      saal('dank',3.3,5.5,-.17,.54,-10,.7,.58)
      stimme(6.6,'pfiff',pfiff,.5,.4,-7)
      hand(9.4,-.79,.41,9,.34,-10)
      hand(12.6,.65,.19,7,.42,-10,.96)
      hand(19.3,.65,.19,2,.61,-10,.96)
      break
    case 'globe':
      // Zwei Nachbarn schaukeln sich hoch. Später antwortet ihnen die andere Seite.
      for(const [a,b] of [[0,.5],[3.5,4],[8.2,8.7],[13.2,13.7]]){
        hand(a,-.49,.18,4,.265,-8,1.04)
        hand(b,-.23,.23,4,.28,-9,.96)
      }
      stimme(2,'wuhu',ruf,-.36,.27,-7)
      saal('dank',4.7,6.1,.26,.45,-8,.65,.68)
      hand(5.3,.76,.41,13,.31,-10)
      hand(10.2,.43,.32,10,.37,-10)
      hand(18.9,-.49,.18,3,.44,-10,1.04)
      break
    case 'trezor':
      // Von den Gittern zurück zum Pult. Nur das echte Ende des Auftritts.
      hand(0,.22,.21,10,.35,-8,.93)
      hand(.72,-.32,.54,16,.29,-8,1.04)
      stimme(1.6,'aufschrei',['tief','rau','party_2'],.02,.68,-6,.96)
      hand(2.4,.36,.71,14,.32,-9,.94)
      hand(4.5,-.41,.63,14,.3,-9)
      saal('lang',6.4,6.3,.11,.73,-4,.64,.6)
      hand(9.3,.31,.34,10,.39,-10)
      hand(14.9,-.24,.23,5,.45,-10,.92)
      hand(20.4,.22,.21,1,.4,-10,.93)
      break
    case 'rombus':
      // Eine einzige breite Welle. Keine zweite Spitze nach dem Ruf.
      hand(0,-.61,.19,11,.33,-8)
      hand(.7,.47,.29,10,.304,-9,1.08)
      hand(1.5,-.84,.56,15,.28,-9,.95)
      saal('lang',2.1,5.7,.06,.64,-4,.39,1.85,true)
      hand(3.2,.81,.65,13,.316,-9)
      hand(6.3,-.24,.42,14,.28,-10)
      saal('dank',2.1+4.18/s,3.8,-.25,.42,-10,.95,.56)
      hand(10.6,.72,.44,9,.36,-10)
      hand(15.7,-.71,.41,5,.41,-11)
      break
    case 'housegarden':
      // Lachen löst das nahe Gespräch auf. Kurze Antwort vom Rand.
      hand(0,-.29,.17,6,.35,-8)
      stimme(1.3,'lachen',lachen,.33,.2,-8,1.01)
      hand(2.2,.42,.18,12,.29,-8,1.04)
      hand(3.6,.68,.39,9,.32,-10)
      hand(6.1,-.66,.24,10,.31,-9,.94)
      saal('dank',7.9,4.7,-.19,.42,-9,.52,.57)
      hand(10.9,.26,.19,9,.35,-9)
      hand(15.2,-.29,.17,6,.394,-10)
      break
    case 'kstreet':
      // Gegen den geraden Puls. Hände, kurzer Doppelruf und noch eine Antwort.
      hand(0,-.37,.19,9,.29,-8,1.04)
      hand(.62,.42,.32,7,.28,-9,.92)
      stimme(2.6,'wuhu',['doppelt','mann_2'],.31,.24,-8)
      for(const beat of [3.6,6.6,10.6,13.6]){
        hand(beat,-.41,.21,4,.22,-9,1.04)
        hand(beat+.72,.51,.28,4,.25,-9,.97)
        hand(beat+1.05,-.13,.37,4,.235,-10)
      }
      hand(7.7,.14,.54,13,.33,-10)
      hand(15.8,-.37,.19,5,.4,-10,1.04)
      hand(20.2,.42,.32,2,.49,-11,.92)
      break
    case 'kisskat':
      // Erst die lachende Person vorne, dann ein heller Gegenruf von hinten.
      hand(0,.41,.13,11,.244,-8,1.08)
      hand(.34,-.53,.17,13,.26,-8,.98)
      stimme(.84,'lachen',lachen,.55,.13,-8,1.04)
      hand(2.25,.82,.39,16,.291,-9)
      stimme(4.05,'aufschrei',['jauchz','party_4','warm'],-.59,.48,-7)
      hand(4.7,-.77,.44,13,.27,-9,.95)
      saal('lang',5.8,5.3,.1,.48,-4,.56,.47)
      hand(8.7,.26,.23,12,.31,-9,1.07)
      hand(12.44,-.45,.28,9,.36,-10)
      hand(17.67,.41,.13,4,.41,-10,1.08)
      break
    case 'berghall':
      // Wenige tiefe Hände. Die hinteren Reihen sind erst nach der Pause da.
      hand(0,.34,.26,4,.48,-9,.91)
      hand(2.6,-.26,.62,8,.442,-9,.92)
      saal('lang',4.48,7.35,-.04,.81,-3,1.32,.51)
      hand(5.2,.83,.68,11,.414,-10,.93)
      hand(6.35,-.8,.74,10,.44,-10,.96)
      hand(9.7,.16,.51,8,.45,-10,.94)
      hand(16.7,.34,.26,4,.52,-11,.91)
      break
    case 'sunrise':
      // Mina und Karo geben den Auftakt. Am Schluss bleibt der Nachbar der Wiese.
      hand(0,.108,.12,8,.318,-8,1.02)
      hand(.85,-.136,.17,10,.267,-9,1.065)
      saal('dank',2.55,8.3,.13,.43,-9,.045,.56)
      hand(3.9,.7,.31,9,.35,-10,.91)
      hand(5.2,-.58,.42,12,.323,-10)
      stimme(8.63,'wuhu',ruf,.31,.27,-9)
      hand(9.4,.24,.31,10,.33,-10)
      hand(13.45,-.136,.17,6,.35,-11,1.065)
      hand(19,.706,.21,1,.4,-9,.91)
      hand(20.2,.706,.21,1,.4,-11,.91)
      break
    default:return
  }
  return plan.sort((a,b)=>a.seit-b.seit)
}

function ende1156(a,t,tipp,an){
  if(a.aus1156){
    if(!tipp){ a.q.stop(t); a.bis=t; a.aus1156=false }
    return true
  }
  if(!tipp||!an||a.ab>=t||!a.landung||!a.ruf1156)return false
  const rest=a.bis-t
  if(!(rest>0))return false
  const p=a.g.gain
  if(!p.cancelAndHoldAtTime||!p.linearRampToValueAtTime)return false
  // Die Quelle bleibt am ursprünglichen Ort. Die Gruppe darf hinter der einzelnen
  // Stimme verschwinden. Kein neuer Start, kein Halt am Ausgang der Faltung.
  const dauer=a.ruf1156===2?.46:.235
  if(rest>dauer){
    p.cancelAndHoldAtTime(t)
    p.linearRampToValueAtTime(0,t+dauer)
    a.bis=t+dauer
    a.q.stop(a.bis)
  }
  a.aus1156=true
  a.landung=false
  return true
}

function paar1159(m,t){
  if(!m.ruf1159||m.raum!=='barn'||m.moment!=='drop'||m.weg||m.frei||m.vier||m.schluss||m.menupause)return false
  let hof=0,ruf=0
  for(const a of m.einzelnAn)if(a.landung&&a.ab<t&&a.bis>t){
    if(a.stimme1159==='hof')hof++
    else if(a.stimme1159==='wuhu')ruf++
    else return false
  }
  return hof===1&&ruf===1
}

function erkannt1465(m,e) {
  if (!e.sauber || e.wirkung?.length !== 1 || m.pfiffwort !== e.text ||
      !['klatschen','rufe'].includes(e.wirkung[0])) return null
  return {name:e.wirkung[0],wort:e.text}
}
function gefragt1465(m,name,wort,staerke) {
  const x = m.antwort1465
  if (!x || x.name !== name || x.wort !== wort) return false
  m.antwort1465 = null
  return !!((name !== 'klatschen' || m.groesse1584?.()) && m.tor1492?.(name) && m.bus.musikfluss && m.eigen && staerke === 1 && m.moment === 'groove' &&
    !m.vier && !m.weg && !m.frei && (!m.wieBisher ||
      m.raum === 'elise-yard' && new URLSearchParams(globalThis.location?.search??'').get('leben') !== 'alt'))
}
function hand1465(m,b,wort,frei) {
  // Bereits vorgeplante Schläge nicht nachträglich bespielen.
  return frei && /^(?:klatscht|klatschen|claps?)[.!?]?$/i.test(wort) &&
    Number.isInteger(b) && b%2 === 1 && m.bis <= b && b >= (m.klatschtBis ?? 0) &&
    !(b < m.bittet?.bis) ? 0 : 1
}
function gast1465(m,b,takt,wort,gruppen,gruppe,raus,pause) {
  const w = ({'elise-yard':/^oben[?]?$/i,sunrise:/^aufmachen[?]?$/i,
    trezor:/^(?:ruft|shout)[.,!?]?$/i,rombus:/^(?:hart|hinten)[?]?$/i,kstreet:/^jemand[?]?$/i})[m.raum]
  if (!w?.test(wort) || b < m.ruftBis || b < m.klatschtBis || b < m.bittet?.bis ||
      m.gruppe || m.wieseBesetzt?.()) return
  const s = m.klang.saetze.get('crowd')?.satz, rate = m.ort.stimme
  if (!s || !(rate > 0) || !(takt > 0)) return
  const zeit = m.uhr.zeitFuer(b)
  const frei = (s.wirkungen?.wuhu ?? []).filter(i=>{
    const k = s.klaenge[i]
    return k && !raus.has(k.name) && k.dauer / rate <= 3*takt &&
      zeit - (m.lief.get('crowd'+i) ?? -Infinity) >= pause
  }).sort((i,j)=>(m.zuletzt.get('crowd'+i)??-1)-(m.zuletzt.get('crowd'+j)??-1))
  for (const i of frei) {
    const name = s.klaenge[i].name
    const nr = gruppen.findIndex(g=>g.stimmen.includes(name))
    if (nr < 0) continue
    const g = gruppen[nr]
    const p = m.leute?.(8,{hinten:g.tiefe>.5})?.find(x=>Number.isFinite(x.platz) &&
      Number.isFinite(x.tiefe) && gruppe(x.platz*.9,x.tiefe)===nr) ?? g
    return {platz:p.platz,wer:p.wer??null,option:{pan:p.platz*.9,tiefe:p.tiefe,wer:p.wer??null,
      nur:[name],rate,hoechstens:3*takt,freiImRaum:true,freunde:true}}
  }
}

function nah1584(m,art,f) {
  if(!m.weg1584)return f()
  const vorher=m.kontakt1584
  m.kontakt1584={art,i:0}
  try{return f()}finally{m.kontakt1584=vorher}
}
function erste1584(m,b,spiel) {
  if(m.griff1556?.bitte!==b||b.ab!==m.bis||m.griff1556.raum!==m.raum||!m.tor1492?.('klatschen'))return spiel()
  return nah1584(m,'klatscher',spiel)
}
function platz1584(m,art) {
  if(!m.weg1584||m.moment!=='groove'||m.frei||m.vier||m.weg||m.raum==='barn'||m.menupause)return
  if(art==='klatscher'&&m.einzeln1556)return {dt:0}
  const k=m.kontakt1584
  if(!k||k.art!==art)return
  if(art==='wuhu')return {pan:.09,dt:0}
  if(k.i>=2)return
  return k.i++?{pan:.39,dt:.018}:{pan:-.36,dt:0}
}
function gruppe1584(m,b,wort,darf,spiele) {
  if(!darf||!m.weg1584||m.menupause||!m.tor1492?.('klatschen'))return
  const n=m.groesse1584?.()
  if(!n)return
  m.anzahl1556=n
  const vorher=m.griff1556
  gruppe1556(m,b,wort,darf,spiele)
  if(m.griff1556!==vorher)m.runde1584=(m.runde1584??0)+1
}
function zeit1584(m,t,beginn,person,dt) {
  const r=m.runde1584??0
  if(!r)return t
  return Math.max(beginn+.085,t+.009*Math.sin(r*2.37+person*1.5+dt*13))
}
function gruppe1556(m,b,wort,erlaubt,spiele) {
  if(!erlaubt||!m.bus.musikfluss||!m.eigen||m.moment!=='groove'||m.frei||m.vier||m.weg||
     m.gruppe||m.ersterBarn||m.traum||!m.tor1492?.('klatschen')||m.bittet?.ab!==b||
     !Number.isInteger(b)||b%2!==1||m.bis>b||b<m.ruftBis||b<m.klatschtBis||
     !/^(?:claps?|klatscht|klatschen)[.!?]?$/i.test(wort))return
  const jetzt=m.ctx.currentTime,von=m.uhr.zeitFuer(b),takt=60/m.uhr.bpmBei(b)
  if(von-jetzt<.34||von-jetzt>.59||jetzt<(m.haendeBis1556??0)||!(takt>.36&&takt<.6))return
  const bitte=m.bittet,raum=m.raum,drei=m.anzahl1556===3
  const leute=m.leute?.(8,{klatschen:true})??[]
  const personen=[-.36,.39,-.07].map((pan,i)=>{
    const tiefe=i===2?.41:.16
    const ort=leute.filter(p=>Number.isFinite(p.platz)&&Math.abs(p.platz-pan)<.28&&
      (i===2||Math.sign(p.platz)===Math.sign(pan))).sort((a,b)=>Math.abs(a.platz-pan)-Math.abs(b.platz-pan))[0]
    return {pan,tiefe,wer:ort?.wer??null,rate:[.953,1.008,.982][i]}
  })
  // Zeiten in Sekunden relativ zur vorgesehenen Zwei oder Vier.
  const plan=drei?
    [[0,-.339,-10],[1,-.242,-11],[2,-.102,-11.7],[2,.193,-12.1],[0,.263,-10.9],[1,.358,-11.3],[2,.483,-13.1],[1,.632,-12.8]]:
    [[0,-.329,-10],[1,-.208,-11.3],[0,.309,-11],[1,.415,-12.2]]
  const marke={bitte,raum}
  m.griff1556=marke;m.haendeBis1556=jetzt+12
  for(const [person,dt,db] of plan){
    const t=dt<0?jetzt+(von-jetzt)*(.46875+dt)/.46875:von+dt*takt/.46875
    const termin=zeit1584(m,t,jetzt,person,dt)
    const schlag=m.uhr.schlagFuer(termin)
    m.plane(schlag,()=>{
      if(m.griff1556!==marke||m.raum!==raum||m.bittet!==bitte||m.moment!=='groove'||
        m.vier||m.weg||m.frei||m.gruppe||m.tippause||m.menupause||!m.tor1492?.('klatschen')||m.ctx.currentTime>termin+.012||
        schlag<m.klatschtBis||schlag<m.barBis||schlag<m.tanztBis||schlag<m.ruftBis)return
      m.einzeln1556={person,zeit:termin}
      try{spiele(schlag,db,personen[person])}finally{m.einzeln1556=null}
    })
  }
}

function einlass2411(m,s,bogen,spiele,search){
 if(m.raum!=='elise-indoor'||m.moment!=='ankommen'||!m.bus.musikfluss||!m.eigen||
    m.traum||m.frei||m.weg||m.vier||m.gruppe||m.gast1651||m.tippause||m.menupause||
    m.schluss||bogen==='handruhe'||s<m.tanztBis||s<m.barBis||s<m.ruftBis||
    s<m.bittet?.bis||s<m.klatschtBis||m.geplant?.length||m.einzelnAn?.size)return spiele()
 const q=new URLSearchParams(search)
 if(q.getAll('einlass2411').join()!=='1'||q.get('leben')==='alt'||
    ['ruf1465','ruf1584','ruf1801'].some(n=>q.has(n)&&q.getAll(n).join()!=='1')||
    q.has('stufe1651'))return spiele()
 const bank=m.klang.saetze.get('crowd'),k=bank?.satz.klaenge[24],z=m.zeiten?.crowd?.[24]
 if(k?.name!=='bar_8'||k.start!==45.321||k.dauer!==2.4||k.pegel!==-3.07||
    !(bank.ton?.duration>=k.start+k.dauer)||z?.v!==.4||z.s?.join()!=='0.4,1.62,1.71,1.83'||
    ![14,15,16,24].every((i,j)=>bank.satz.wirkungen.wuhu?.includes(i)&&
      bank.satz.klaenge[i]?.name===['doppelt','mann_1','mann_2','bar_8'][j]&&
      !m.lief.has('crowd'+i)&&!m.zuletzt.has('crowd'+i)&&!m.lief.has(bank.satz.klaenge[i].name)))return spiele()
 // Dieselbe erste Ziehung wie #spiele. Nur aus der freien Mitte zur linken Gruppe.
 // Rate und Auswahl verbleiben bei #spiele. Bei nur einem passenden Gast weiterhin eine Ziehung.
 const breite=m.ort.weite,pan=(m.zufall()-.5)*1.3*breite
 if(Math.abs(pan)>=.18*breite)return spiele({pan})
 return spiele({pan:-.56*breite+pan*.38,nur:['bar_8'],freunde:true})
}
