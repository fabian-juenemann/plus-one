import {oeffne177} from './kickkarte.js'
/**
 * Die Kulisse: Man hört, dass man nicht allein ist. Keine Effekte, sondern Leute mit festen Plätzen und ein Raum, der lebt.
 *  - Stammplätze: Am Pult, außerhalb des Bildes, stehen fünf Leute. Wer lacht, lacht immer dort, wo er steht, und mit seiner Stimme. Sein Glas steht auch dort.
 *  - Mit eigen laufen die leisen Betten weiter. Die Platte verdeckt die Geräusche selbst.
 *  - Mitklatschen wächst: Nach einer langen sauberen Serie klatscht einer auf 2 und 4, dann die Nachbarn. Es bröckelt von selbst, nie wegen eines Fehlers.
 *  - Eigene Welt je Raum: Tropfen, Boote, Dielen, Planschen nebenan. Und auf den Drop antwortet das Material: Gitter, Scheiben, Gläser.
 *  - Genannte Dinge klingen dort, wo sie stehen (klang.orte), nicht aus den Boxen.
 *  - Macht der Spieler eine Pause, hört man die Leute reden. Ohne Drängeln.
 * Regeln: nie auf einen Fehler antworten, nie dieselbe Aufnahme zweimal in zwanzig Minuten, höchstens eine deutliche Reaktion je acht Takte außerhalb des Drops, nur die Antworten auf die Musik liegen auf dem Raster.
 * Schalter: Fehlen die Klänge (raeume/kulisse), bleibt sie still und alles klingt wie vorher.
 */
import { lebt } from '../kern/leben.js'
import { Regler } from './mischer.js'
import { halbton } from './motiv.js'
import { Nachklang, material } from './umgebung.js'
/** Schalter: false lässt einzelne Leute und die Geräusche des Orts weg und fragt auch nicht nach ihren Daten. */
const KULISSE = true
const dB = x => 10 ** (x / 20), klemm = (x, a, b) => Math.min(b, Math.max(a, x)), GRAD = Math.PI / 180
const WIEDER = 1200 // Sekunden, bis dieselbe Aufnahme noch einmal darf

/** Wie laut der Raum selbst ist, in Dezibel: unter der Musik nur zu ahnen, im Break da, in der Stille allein. */
const WELT = { einlass: -60, ankommen: -8, groove: -9.5, klein: -4, break: 0, aufbau: -8, halt: -3, drop: -16, rollen: -9.5, uebergang: -4, gehen: -60, rast: -60, ausklang: 0, ende: 2 }
/** In diesen Momenten laufen keine Betten. */
/** Sekunden vor dem Drop, in denen kein einzelnes Geräusch mehr klingt. Auch ein leiser Tick nimmt dem Schlag die Kraft (26.12.). */
export const RUHIG = .5
const LEER = new Set(['aufbau', 'drop'])
/** Wie laut Leute und Dinge am Pult sind. Unter voller Musik etwas lauter, sonst wären sie weg. */
const NAHE = { einlass: -9, groove: 0, rollen: 0, aufbau: 0, drop: 2, break: -5, klein: -4, uebergang: -3, ankommen: -3, ausklang: -6, ende: -8 }
/** Was hart anschlägt, ist leiser: Direkt und laut klang jedes Glas nach zehn Minuten wie ein Effekt (26.12.). */
const HART = new Set(['glas', 'eis', 'anstossen', 'flasche', 'feuerzeug'])
/** Sekunden bis zur nächsten Kleinigkeit am Pult, von bis. */
const GROOVE = [25, 60]
const ABSTAND = { einlass: [10, 19], ankommen: [10, 19], groove: GROOVE, rollen: GROOVE, drop: GROOVE, break: [9, 17], klein: [10, 19], uebergang: [12, 22], ausklang: [12, 22] }
// Der Schritt bleibt links. Rechts kommt ein Satz aus dem Gespräch.
const WIESE = [
  { art: 'reden', ort: [32, 0, 4], bewegung: [36, 0, 4], db: -10, bis: 4.8, nur: k => k.name === 'k_reden_nah_1' && k.dauer >= 5 }
]
/** Was zusammenpasst, auch wenn gerade keiner lacht. Ein Glas abstellen, das Eis rutscht nach. */
const PAARE = [['glas', 'eis'], ['eis', 'faecher'], ['schnippen', 'faecher'], ['flasche', 'anstossen'], ['feuerzeug', 'jacke'], ['flasche', 'jacke'], ['schnippen', 'anstossen'], ['anstossen', 'reden']]

/**
 * Wer wo steht: Grad nach rechts, Grad nach oben, Meter. Alle neben oder hinter dem Pult, im Bild sucht man sie nicht. Keiner näher als dreieinhalb Meter: Was direkt am Ohr lacht, schluckt oder atmet, klang nach zehn Minuten gestellt (26.12.).
 * arten: was von dort kommt und wie oft. stimme: welche der Stimmen (Nummer im Namen der Aufnahme) dieser Mensch hat.
 */
export const PLAETZE = {
  bar: { ort: [-76, -6, 4], stimme: 1, arten: { glas: 3, eis: 3, lachen: 2, ohh: 1 } },
  freundin: { ort: [64, 2, 3.6], stimme: 2, arten: { lachen: 3, faecher: 2, eis: 1, schnippen: 1 } },
  paar: { ort: [118, 0, 4], stimme: 3, arten: { lachen: 3, anstossen: 3, ohh: 1 } },
  hinten: { ort: [-138, 0, 4.4], stimme: 4, arten: { jacke: 2, feuerzeug: 1, flasche: 2, lachen: 2 } },
  stammgast: { ort: [-48, 3, 4], stimme: 5, arten: { schnippen: 3, lachen: 1, anstossen: 1, flasche: 1 } }
}
/**
 * Was ein Raum für sich allein macht. bett: läuft leise durch, von zwei Seiten. ab_und_zu: Klang, Sekunden dazwischen, Orte, Pegel. selten: nur wenn wenig Musik läuft.
 * bass: was klirrt, wenn der Bass auf dem Drop landet, und wo. stille: was man in der Lücke vor dem Drop manchmal hört, sonst raschelt dort höchstens eine Jacke. Nie Wasser: Blubbern direkt vor dem Drop klang in drei blinden Durchgängen nach Badezimmer, und einzelne Tropfen hielt der Zuhörer über zehn Minuten für jemanden, der schluckt (26.12.). faecher: So oft klackt hier ein Fächer. hoehe: Stimmen etwas höher oder tiefer.
 */
export const RAEUME = {
  kstreet: { bett: [['zug', -15, [8, 0, 5], [172, 0, 5]]], selten: [['oben', 150, 280, [[10, 80, 3]], 0]], bass: ['rieseln', [[-40, 70, 2], [50, 65, 2.4]], -9], stimme: 1 },
  rombus: { ab_und_zu: [['stahl', 26, 60, [[-120, 25, 9], [95, 35, 11]], -7]], bass: ['blech', [[-85, 20, 4], [100, 10, 4]], -9], stille: 'stahl', stimme: .95 },
  berghall: { ab_und_zu: [['stahl', 18, 45, [[-110, 40, 12], [70, 45, 14], [165, 20, 10]], -4]], bass: ['blech', [[-70, 40, 6], [125, 35, 6]], -11], stille: 'stahl', stimme: .92 },
  trezor: { ab_und_zu: [['schluessel', 70, 140, [[112, -10, 3]], -7]], bass: ['gitter', [[0, 4, 1.6], [-75, 0, 2.2], [75, 0, 2.2]], -5], stille: 'gitter', stimme: .95 },
  kisskat: { ab_und_zu: [['planschen', 34, 70, [[-128, 5, 6]], -5], ['absatz', 45, 95, [[-100, -30, 2.4], [105, -30, 2.4]], -6]], bass: ['glaeser', [[17, -4, 5]], -9], faecher: 2, stimme: 1.05 },
  housegarden: { schauer: ['regen', -8, [-60, 62, 3], [62, 62, 3]], ab_und_zu: [['holz', 22, 50, [[-30, -65, 1.7], [120, -50, 2]], -8], ['scheibe', 40, 90, [[-30, 5, 7], [-20, 35, 5]], -8]], bass: ['scheiben', [[-30, 5, 7], [-20, 35, 5]], -9], stille: 'scheibe', stimme: 1 },
  waterbridge: { bett: [['wasser', -20, [30, -14, 9], [62, -16, 7]]], selten: [['boot', 130, 240, [[45, -5, 12]], -3], ['hochbahn', 170, 300, [[29, 2, 14]], -4]], bass: ['scheiben', [[38, -2, 5], [58, 0, 4]], -8], stimme: 1 },
  sunrise: { ab_und_zu: [['jalousie', 60, 130, [[-92, 18, 4]], -9]], bass: ['glaeser', [[29, -5, 6]], -8], stille: 'glaeser', stimme: 1 },
  'elise-indoor': { ab_und_zu: [['glas', 16, 38, [[-9, -5, 8], [-14, -5, 8]], -9], ['flasche', 34, 80, [[-6, -5, 8]], -9]], stimme: 1 },
  'elise-yard': { bett: [['wasser', -22, [160, -12, 9], [-170, -12, 9]]], selten: [['hochbahn', 140, 260, [[150, 8, 14]], -3]] /* die Brücke liegt im Rücken, der Zug fährt von rechts nach links darüber */, ab_und_zu: [['dielen', 18, 40, [[-35, -62, 1.7], [60, -55, 1.9]], -8]], bass: ['bretter', [[-60, -30, 2], [70, -25, 2]], -10], stille: 'dielen', stimme: 1 },
  globe: { ab_und_zu: [['holz', 30, 60, [[120, -50, 2]], -9]], bass: ['glaeser', [[-31, -6, 5]], -9], stille: 'glaeser', stimme: 1 },
  barn: { stimme: .97 } // hier singt der Himmel, siehe himmel.js
}
/** Wo die genannten Dinge stehen. Ein Zimmer hat seine Bar immer auf derselben Seite. */
const DINGE = {
  nebel: [48, -14, 3], tuer: [148, 0, 6], regen: [0, 72, 3], tropfen: [-52, 55, 3], glas: [-76, -6, 2.1], bar: [-76, -6, 2.4], trinken: [-76, -6, 2.1], klirren: [-76, -6, 2.4], schritte: [-112, -35, 2.2], holz: [30, -60, 1.7], boden: [0, -70, 1.7],
  wand: [96, 0, 3], decke: [0, 80, 2.5], bahn: [-120, 6, 20], voegel: [-60, 50, 8], wind: [140, 20, 6], laub: [120, 30, 4], rollladen: [-92, 15, 4], fenster: [-88, 8, 3], jalousie_auf: [-92, 18, 4], jalousie_zu: [-92, 18, 4],
  faecher: [64, 2, 1.7], quietschen: [130, 0, 3], klappern: [-100, -10, 3], klick: [32, -30, 1], schluessel: [112, -10, 2.4], summen: [100, 50, 3], aquarium: [-120, 0, 2.6], popcorn: [70, -10, 2], ente: [86, -20, 2], feuer: [-100, -10, 3], schild: [40, 35, 4], rille: [22, -35, .9], regler: [12, -40, .8]
}

/** Eine späte Sprechpause im bereits geladenen Ausschnitt. Zwölf Proben je
 * Zehntelsekunde genügen. Wo nur die Länge bekannt ist, auf den letzten Atem warten. */
export function sprechpause(ton, ab, dauer) {
  const hz = ton?.sampleRate, d = hz && ton.getChannelData?.(0)
  const von = dauer * .71, bis = dauer - .16
  if (!d || bis <= von) return dauer * .86
  let platz = dauer * .86, amWenigsten = Infinity
  for (let t = von; t <= bis; t += .05) {
    let leistung = 0
    for (let j = 0; j < 12; j++) {
      const x = d[Math.round((ab + t + j * .008) * hz)] ?? 0
      leistung += x * x
    }
    if (leistung < amWenigsten) { platz = t; amWenigsten = leistung }
  }
  return platz + .05
}

export class Kulisse {
  /**
   * @param {{ctx, uhr, bus, klang, menge, nah:AudioNode, hall:AudioNode, zufall?:()=>number}} o nah: hinter dem Raumklang (raumton.sum), von hier kommt, was am Kopf ist. hall: Eingang der Menge (menge.raus), dort hört man den Raum dazu.
   * `laut` gehört zu den Reglern der Lautstärke, wie bei Himmel.
   */
  constructor({ ctx, uhr, bus, klang, menge, nah, hall, eigen = menge?.eigen ?? true, zufall = Math.random, hole = p => fetch(p).then(r => r.ok ? r.json() : null) }) {
    Object.assign(this, { ctx, uhr, bus, klang, menge, hall, zufall, hole, eigen }); this.raum = null; this.moment = ''; this.war = new Map(); this.betten = []; this.serie = 0; this.haende = 0; this.frei = 0; this.klatschRuhe = 0; this.ruht = 0; this.einzelnAn = new Set()
    this.laut = ctx.createGain(); this.laut.connect(nah)
    // Nur die Welt samt ihrem Hallanteil. Pult, Hände, Einzelantworten
    // und Stummschaltung benutzen weiterhin direkt laut und hall.
    this.szeneWelt = ctx.createGain(); this.szeneWelt.connect(this.laut)
    this.szeneHall = ctx.createGain(); this.szeneHall.connect(hall)
    this.welt = ctx.createGain(); this.welt.gain.value = 0; this.welt.connect(this.szeneWelt); this.weltpegel = new Regler(this.welt.gain, uhr, { wert: 0 })
    this.weltHall = ctx.createGain(); this.weltHall.gain.value = 0; this.weltHall.connect(this.szeneHall); this.hallpegel = new Regler(this.weltHall.gain, uhr, { wert: 0 })
    this.nachklang = new Nachklang(bus, uhr, () => this.#beendeMaterial())
    this.materialJeRaum = new Map()
    bus.hoere('landungsruf', e => {
      if (e.raum !== this.raum || !Number.isFinite(e.schlag)) return
      // Erst wenn tatsächlich jemand antwortet, klingt das Material hinter
      // der Stimme aus. Auch die Szenenfahrt und der Raumhall bleiben frei.
      const t = Math.max(ctx.currentTime, uhr.zeitFuer(e.schlag))
      for (const an of this.einzelnAn) {
        if (!an.antwort || an.eins !== e.eins || an.ende <= t) continue
        const ziel = dB(e.art === 'klatscher' ? -3 : -5)
        if (ziel >= (an.leiser ?? 1)) continue
        an.leiser = ziel
        an.platz.gain.setTargetAtTime(ziel, t, .025)
      }
    })
    bus.hoere('moment', e => this.#moment(e))
    bus.hoere('plattenende', p => this.#bar(p))
    bus.hoere('plattenende-aus', () => {
      this.barBis = this.kleinAb = 0; this.#kleinAus(ctx.currentTime + .03, true)
    })
    bus.hoere('taste', e => {
      // Schreiben markiert rasch wiederholte Fehler als still.
      if (this.#wiese && e.richtig === false) {
        this.wieseRuhe = Math.max(this.wieseRuhe ?? 0, ctx.currentTime + 8)
        this.wiesenpause()
      }
      if (e.still) return
      if (this.#wiese && this.wieseWartet && e.richtig && e.zeichen && e.zeichen !== ' ' &&
          !e.geschenkt && !e.repeat && !e.maustaste && e.zeichen === e.soll) {
        this.wieseWartet = false
        this.wiesenSatzAb = Math.max(this.wiesenSatzAb, ctx.currentTime + 2)
      }
      if (!e.richtig && this.serie >= 60) this.riss = uhr.schlagGeplant()
      this.serie = e.richtig ? this.serie + 1 : 0
      if (this.gegenwinkel && e.richtig && !e.geschenkt && e.zeichen !== ' ') {
        if (e.hand === 'l' || e.hand === 'links') this.gegenseite = 1
        if (e.hand === 'r' || e.hand === 'rechts') this.gegenseite = -1
      }
    })
    bus.hoere('pause', () => { this.ruht = ctx.currentTime; this.wiesenpause(true) })
    bus.hoere('weiter', () => this.#weiter())
    bus.hoere('tausch', e => { if (!this.#wiese && this.serie >= 40) this.plane(e.schlag + 5, () => this.#staunen(e.schlag + 5), { bleibt: 1 }) }) // Der Groove der neuen Platte beginnt genau auf dem Wechsel und würfe die Reaktion darauf sonst wieder weg
    bus.hoere('motiv', e => { this.motiv = e.noten; if (!this.gepfiffen.has(this.raum)) this.pfeiftAb = e.schlag + 56 }); this.gepfiffen = new Set() // höchstens einmal je Raum, sonst ist es keine Überraschung
    bus.hoere('wirkung', e => this.#genannt(e)); this.geplant = []; this.karte = null; bus.hoere('zeile-neu', z => { this.zeile = z?.text ?? '' })
    klang.orte = (name, wann, dauer) => this.#stelle(name, wann, dauer); if (menge) menge.einzeln = () => this.da
    if (menge) menge.wieseBesetzt = () => this.ruht || ctx.currentTime < this.wieseRuhe || this.einzelnAn.size
  }
  voraus(raum) {
    if (KULISSE && RAEUME[raum] && raum !== 'barn') return this.klang.voraus('kulisse/' + raum)
  }
  /** Lädt die Leute und die Welt dieses Raums. Fehlt etwas, bleibt nur das still. */
  bereite(raum) { if (!KULISSE) return Promise.resolve(); this.holt ??= Promise.resolve().then(() => this.hole('/musik/orte.json')).then(oeffne177).then(k => { this.karte = k }, () => {}); const n = ['kulisse', 'gemurmel', ...(RAEUME[raum] && raum !== 'barn' ? ['kulisse/' + raum] : [])]; return Promise.all(n.map(x => this.klang.lade(x).catch(e => { if (e?.name !== 'AbortError') console.warn('Kulisse fehlt', x, e.message) }))) }
  get da() { return this.klang.saetze.has('kulisse') }
  get ort() { return RAEUME[this.raum] ?? {} }
  get #wiese() { return this.ersterBarn && this.raum === 'barn' }
  /** Hier darf eine deutliche Reaktion kommen: acht Takte nach der letzten, und nicht, während die Leute selbst schon rufen. */
  #darf(schlag, danach = 32) { if (schlag < this.frei || schlag < (this.menge?.ruhe ?? 0) - 24) return false; this.frei = schlag + danach; return true }
  /** bleibt: So viele Momentwechsel überlebt das Geplante, 0 heißt, der nächste wirft es weg. Reaktionen auf etwas eben Geschehenes brauchen einen. */
  plane(schlag, tu, { bleibt = 0 } = {}) { this.geplant.push({ schlag, tu, bleibt }) }

  #suche(art, nur, erneut = false) {
    for (const n of ['kulisse/' + this.raum, 'kulisse']) { const s = this.klang.saetze.get(n), l = s?.satz.wirkungen?.[art]; if (!l?.length) continue
      const jetzt = this.ctx.currentTime, da = l.filter(i => (!nur || nur(s.satz.klaenge[i])) && (erneut || jetzt - (this.war.get(n + i) ?? -1e9) > WIEDER)); if (!da.length) return null
      const i = da[Math.floor(this.zufall() * da.length * .999)]; return { s, k: s.satz.klaenge[i], merke: t => this.war.set(n + i, t) } }
    return null
  }
  /** Ein Platz im Raum um den Kopf herum: Grad nach rechts, Grad nach oben, Meter. */
  /** Ein Ort. nah: mit Kopf gerechnet (HRTF), das kostet je Klang spürbar Rechenzeit und lohnt nur bei Menschen und Dingen am Pult. Sonst reicht links und rechts, und was hinten steht, ist etwas mehr in der Mitte. */
  #platz([rechts, hoch, meter], nah = true) {
    if (!nah) { const p = this.ctx.createStereoPanner(); p.pan.value = .9 * Math.sin(rechts * GRAD) * Math.cos(hoch * GRAD); return p }
    const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1e4; const c = Math.cos(hoch * GRAD); p.positionX.value = Math.sin(rechts * GRAD) * c * meter; p.positionY.value = Math.sin(hoch * GRAD) * meter; p.positionZ.value = -Math.cos(rechts * GRAD) * c * meter; return p
  }
  /** Eine Aufnahme an einem Platz. Weit weg heißt: leiser, dumpfer, mehr Raum. @returns {number} Dauer in Sekunden, 0 wenn nichts Frisches da ist */
  #spiele(art, zeit, pegel, ort, { nur, fund, bewegung, rate = 1, welt = false, bis, geht, ab = 0, wiesensatz = false, antwort = false } = {}) {
    const f = fund ?? this.#suche(art, nur); if (!f) return 0; const { s, k } = f, { ctx } = this, t = Math.max(zeit, ctx.currentTime), d = Math.min((k.dauer - ab) / rate, bis ?? 99), m = ort[2]; f.merke(t)
    const q = ctx.createBufferSource(), g = ctx.createGain(), p = this.#platz(ort, !welt || m < 4), h = ctx.createGain(), sp = ctx.createStereoPanner(), knoten = [q, g, p, h, sp]; q.buffer = s.ton; q.playbackRate.value = rate; g.gain.value = dB((k.pegel ?? 0) + pegel - 3 * Math.log2(Math.max(1, m / 2)))
    if (bis && bis < k.dauer / rate) {
      const v = g.gain.value
      if (art === 'reden' && (this.#wiese || this.einSatz && this.ruht)) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .25) }
      g.gain.setValueAtTime(v, t + d * .7); g.gain.linearRampToValueAtTime(0, t + d)
    }
    let aus = g; if (m > 5) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 14000 / (m / 5); b.Q.value = -3; g.connect(b); aus = b; knoten.push(b) }
    if (geht) { const x = p.pan ?? p.positionX; x.setValueAtTime(x.value, t); x.linearRampToValueAtTime(-x.value * geht, t + d) } // Jemand geht vorbei. Was weit weg ist, hat nur links und rechts (#platz), keinen Ort im Raum
    if (bewegung) this.#wandere(p, ort, bewegung, t, d) // Nur der direkte Klang bewegt sich. Der Raum antwortet weiter vom Stammplatz.
    h.gain.value = dB(-8 + 6 * klemm((m - 1.5) / 5, 0, 1)); sp.pan.value = Math.sin(ort[0] * GRAD) * .8
    const platz = antwort ? ctx.createGain() : null
    if (platz) { knoten.push(platz); q.connect(platz).connect(g) }
    else q.connect(g)
    aus.connect(p).connect(antwort ? this.szeneWelt : welt ? this.welt : this.laut)
    aus.connect(h).connect(sp).connect(antwort ? this.szeneHall : welt ? this.weltHall : this.hall)
    const an = { q, g, ende: t + d, bewegung }; this.einzelnAn.add(an)
    if (antwort) { an.antwort = true; an.eins = this.vorschlag.schlag; an.platz = platz }
    if (wiesensatz) an.satzAb = t
    q.start(t, k.start + ab, d * rate); q.onended = () => { this.einzelnAn.delete(an); knoten.forEach(x => x.disconnect()) }; return d
  }
  /** Genannte Dinge klingen an ihrem Platz. Liefert den Eingang dafür, null für alles, was aus den Boxen kommen soll. */
  #wandere(p, a, b, t, dauer) {
    const ort = ([rechts, hoch, meter]) => { const c = Math.cos(hoch * GRAD); return p.pan ? { pan: .9 * Math.sin(rechts * GRAD) * c } : { positionX: Math.sin(rechts * GRAD) * c * meter, positionY: Math.sin(hoch * GRAD) * meter, positionZ: -Math.cos(rechts * GRAD) * c * meter } }, von = ort(a), nach = ort(b)
    for (const n in von) { p[n].setValueAtTime(von[n], t); p[n].linearRampToValueAtTime(nach[n], t + dauer) }
  }
  /** Wo das genannte Ding klingt: dort, wo der Satz es hinstellt („Rechts die Treppe“), sonst wo es in diesem Raum steht, sonst am alten Platz. Manche Sätze schicken es auf den Weg, dann gibt es ein zweites Ziel. */
  wohin(name) { const k = this.karte?.[this.raum]; return k?.z[this.zeile]?.[name] ?? (k?.m[name] ? [k.m[name]] : DINGE[name] ? [DINGE[name]] : null) }
  #stelle(name, wann, dauer) {
    const [o, zu] = this.wohin(name) ?? [], tor = name === 'tor' && this.raum === 'barn'
    if (!o || !this.da || !this.raum || this.raum === 'weg') {
      // Vor dem Laden der Ortskarte kommt das Tor noch aus der Anlage.
      if (!tor || !this.klang.effekte) return null
      if (!this.torLeise) {
        this.torLeise = this.ctx.createGain()
        this.torLeise.gain.value = dB(-6)
        this.torLeise.connect(this.klang.effekte)
      }
      return this.torLeise
    }
    const e = this.ctx.createGain(), p = this.#platz(o), h = this.ctx.createGain()
    if (tor) e.gain.value = dB(-6)
    h.gain.value = Math.min(.7, .24 + .02 * o[2]) /* was weiter weg steht, klingt mehr nach Raum */; if (zu) this.#wandere(p, o, zu, Math.max(wann, this.ctx.currentTime), Math.min(dauer, 4)); e.connect(p).connect(this.laut); e.connect(h).connect(this.hall); const u = this.ctx.createConstantSource(); u.offset.value = 0; u.connect(this.laut); u.start(); u.stop(Math.max(wann, this.ctx.currentTime) + dauer + 1.5); u.onended = () => [e, p, h, u].forEach(x => x.disconnect()); return e
  }

  #bar({ ab, ende, text }) {
    const t = this.uhr.zeitFuer(ende)
    this.barBis = text; this.kleinAb = this.uhr.zeitFuer(text) + 10 + this.zufall() * 18
    this.geplant = []; this.haende = 0; this.#kleinAus(this.uhr.zeitFuer(ab), true)
    // Ein Stück Gespräch, das schon unter der Platte angefangen hat. Der letzte Atemzug hat Platz.
    const rede = this.#suche('reden', k => k.dauer >= 4, true)
    if (rede) {
      const d = Math.min(7, rede.k.dauer), von = (rede.k.dauer - d) * this.zufall()
      const pause = sprechpause(rede.s.ton, rede.k.start + von, d)
      this.#spiele('reden', t + .82 - pause, -8, [52, 1, 3.2], { fund: rede, ab: von, bis: pause + .12 })
    }
    const nah = art => this.#suche(art) ?? this.#suche(art, null, true)
    const glas = this.#spiele('glas', t + .19, -17, [-68, -5, 3.2], { fund: nah('glas') })
    // Die erste Holzaufnahme ist wood-creak. Die zwei anderen sind kurze Brüche.
    // Derselbe Hocker im großen und im kleinen Bau, auch wenn die Dielen des Raums fehlen.
    const s = this.klang.saetze.get('gemeinsam'), i = s?.satz.wirkungen?.holz?.[0]
    const fund = i != null ? { s, k: s.satz.klaenge[i], merke: zeit => this.war.set('gemeinsam' + i, zeit) } : nah('holz')
    const holz = this.#spiele('holz', t + .51, -14, [-54, -28, 3.5], { fund, rate: .94, bewegung: [-61, -28, 3.6] })
    if (glas) this.bus.sende('kulisse', { art: 'Glas', schlag: this.uhr.schlagFuer(t + .19), dauer: glas })
    if (holz) this.bus.sende('kulisse', { art: 'Hocker', schlag: this.uhr.schlagFuer(t + .51), dauer: holz, quelle: i == null ? 'globe' : 'gemeinsam' })
  }

  #moment({ nach, schlag, raum, drop, vier, art }) {
    this.einSatz = this.eigen && !vier && art !== 'frei' && lebt(raum ?? this.raum)
    this.vier = vier
    if (vier) { this.haende = 0; this.geplant = []; this.#kleinAus(this.uhr.zeitFuer(schlag), true) }
    const wechselt = raum && raum !== this.raum, ab = this.uhr.zeitFuer(schlag)
    if (wechselt && this.#wiese) this.ersterBarn = false
    if (wechselt || !ABSTAND[nach] || nach === 'drop') {
      const halt = nach === 'halt', bis = halt && drop != null ? Math.min(ab, this.uhr.zeitFuer(drop) - RUHIG) : ab
      this.#kleinAus(bis, halt); this.kleinAb = 0
      if (this.gerede) this.#redeAus(bis, .02)
    }
    if (ABSTAND[nach] && nach !== this.moment && (!this.eigen || !this.kleinAb)) {
      if (ABSTAND[nach] !== GROOVE) this.kleinAb = Math.max(ab + 4 + 5 * this.zufall(), (this.kleinSeit ?? -99) + 6)
      else if (ABSTAND[this.moment] !== GROOVE) this.kleinAb = 0
    }
    this.moment = nach; this.seit = schlag
    const offen = this.bus.musikfluss && ['elise-yard', 'barn', 'waterbridge'].includes(raum ?? this.raum)
    this.still = nach === 'halt' && !!this.menge?.stille?.(schlag) && !offen
    if (!this.eigen && LEER.has(nach) && !offen) this.#ruhe(schlag, nach === 'drop' ? .5 : 6)
    if (wechselt) { this.#leer(schlag); this.raum = raum; this.bereite(raum); this.dran = new Map() }
    if (wechselt || nach === 'aufbau') this.gegenseite = 0
    this.gegenwinkel = this.eigen && (this.raum === 'trezor' ? 75 : this.raum === 'sunrise' ? 29 : 0)
    const zu = !RAEUME[this.raum], leer = this.still
    // Wasser und Wände stehen fest. Der Zug steht nicht auf dem Regler der Platte.
    const boden = this.eigen && !['einlass', 'gehen', 'rast', 'ende', 'ausklang'].includes(nach)
    const w = zu || leer ? 0 : dB(boden ? -8.5 : WELT[nach] ?? -10)
    if (this.weltpegel.ziel !== w) {
      const dauer = leer ? .15 /* Die leere Stille ist sofort leer, auch wo Zug und Wasser sonst langsam gehen */ : this.eigen ? 6 : nach === 'halt' ? .15 : nach === 'drop' ? .5 : 6
      const ab = this.eigen && nach === 'drop' ? schlag + 9.7 : schlag
      this.weltpegel.auf(w, ab, dauer); this.hallpegel.auf(w, ab, dauer)
    }
    const darfBleiben = ['groove', 'rollen', 'break'].includes(nach); this.geplant = this.geplant.filter(g => g.schlag <= schlag || (darfBleiben && g.bleibt-- > 0)); if (!['groove', 'rollen', 'break', 'uebergang'].includes(nach)) this.haende = 0; if (zu || !this.da) return
    const t = s => this.uhr.zeitFuer(s)
    if (!this.eigen && nach === 'halt' && !leer) { // Ein Mensch ist zu hören, mal lacht eine, mal raschelt eine Jacke, mal ist da nur der Raum. In jeder dritten Stille ist gar nichts (menge.js, stille)
      const ruhig = t(drop) - RUHIG, ab = schlag + .5 + .6 * this.zufall(), platz = ruhig - t(ab), lacht = this.zufall() < .3 && this.#spiele('lachen', t(ab), -10, PLAETZE.freundin.ort, { welt: false, nur: k => k.dauer <= platz })
      if (lacht) this.bus.sende('kulisse', { art: 'lacht in die Stille', wer: 'freundin', schlag: ab }) // Eine lacht in die Stille, ganz, und ist vor dem Bass fertig
      else if (this.zufall() < .5 && ruhig - t(schlag + .6) > .4) this.#spiele(this.ort.stille ?? 'jacke', t(schlag + .6), this.ort.stille ? -9 : -12, this.ort.stille ? this.#wo(this.ort.stille) : PLAETZE.hinten.ort, { welt: false, bis: ruhig - t(schlag + .6) })
    }
    if (nach === 'drop') {
      const b = this.ort.bass
      if (b && !this.bus.musikfluss) for (const [s, p] of this.eigen ? [[1.02, -3], [3.02, -8]] : [[.02, 0], [1.02, -3], [2.02, -5], [3.02, -8]]) {
        // Gitter und Glas lassen die ersten zwei Takte der Hand und
        // antworten gegenüber dem letzten echten Buchstaben.
        const ort = b[1][Math.round(s) % b[1].length], winkel = this.gegenwinkel * this.gegenseite
        this.#spiele(b[0], t(schlag + s + (this.gegenwinkel ? 7 : 0)), b[2] + p, winkel ? [winkel, ort[1], ort[2]] : ort)
      }
      this.kleinAb = this.eigen ? t(schlag + 32) + 2.3 + 9.4 * this.zufall() : t(schlag + 16) + 9 + 8 * this.zufall(); this.frei = schlag + 32 }
  }
  /** Die Betten ganz abstellen, nicht nur leise. tick() stellt sie wieder an, sobald man sie hören kann. */
  #ruhe(schlag, s) { const t = this.uhr.zeitFuer(schlag); for (const b of this.betten) { b.g.gain.setTargetAtTime(0, t, s / 4); b.q.stop(t + s) } this.betten = []; this.nasse = null; this.nass = false; this.bettAn = false }
  #wo(art) { const l = [...(this.ort.ab_und_zu ?? []), ...(this.ort.selten ?? [])].find(x => x[0] === art); return l ? l[3][0] : this.ort.bass?.[0] === art ? this.ort.bass[1][0] : this.ort.bett?.[0]?.[2] ?? [-70, 10, 4] }
  /** Der Raum läuft leer: Betten blenden aus, der nächste bringt seine eigenen mit. */
  #leer(schlag) { const t = this.uhr.zeitFuer(schlag); for (const b of this.betten) { b.g.gain.setTargetAtTime(0, t, .4); b.q.stop(t + 2.5) } this.betten = []; this.bettAn = false; if (this.raum) { const n = 'kulisse/' + this.raum; setTimeout?.(() => { if (this.raum !== n.slice(8)) this.klang.vergiss(n) }, 9000) } }
  #bett(art, pegel, ...orte) {
    const s = [this.klang.saetze.get('kulisse/' + this.raum), this.klang.saetze.get('kulisse')].find(s => s?.satz.wirkungen?.[art]); if (!s) return []; const k = s.satz.klaenge[s.satz.wirkungen[art][0]]
    return orte.map((o, i) => { const q = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.#platz(o, art === 'reden'); q.buffer = s.ton; q.loop = true; q.loopStart = k.start; q.loopEnd = k.start + k.dauer; q.playbackRate.value = i ? .94 : 1; g.gain.value = 0; const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = art === 'wasser' ? 900 : 16000; f.Q.value = -3; q.connect(g).connect(f).connect(p).connect(this.welt); q.start(0, k.start + k.dauer * (.1 + .5 * i)); q.onended = () => { q.disconnect(); g.disconnect(); f.disconnect(); p.disconnect() }; const b = { q, g, voll: dB((k.pegel ?? 0) + pegel) }; this.betten.push(b); return b })
  }

  /** Ein leises „ohh“, wenn etwas schön war. Meist einer, manchmal ein paar. */
  #staunen(schlag) { if (!this.#darf(schlag, 32)) return; if (this.zufall() < .5) this.#spiele('ooh', this.uhr.zeitFuer(schlag), -6, [-20, 0, 4]); else { const p = this.#person('ohh'); if (p) this.#spiele('ohh', this.uhr.zeitFuer(schlag), -4 + (NAHE[this.moment] ?? 0), p.ort, { nur: p.nur('ohh') }) } }
  #person(art) { const l = Object.entries(PLAETZE).filter(([n, p]) => p.arten[art] && n !== this.letzter), [n, p] = l[Math.floor(this.zufall() * l.length * .999)] ?? []; if (!p) return null; this.letzter = n; return { ...p, name: n, nur: a => a === 'lachen' || a === 'ohh' ? k => +k.name.match(/\d+$/)?.[0] === (a === 'ohh' ? (p.stimme - 1) % 4 + 1 : p.stimme) : undefined } }
  /** Auch die schon auf die Tonuhr gelegte Antwort darf nicht in den Aufbau hineinragen. */
  #kleinAus(t, alle = false) {
    for (const an of this.einzelnAn) {
      const {q,g,ende,bewegung}=an
      if(!(alle||bewegung)||!(ende>t)) continue
      if(this.atmo864?.raum===this.raum && an.satzAb!=null){
        const ab=Math.max(this.ctx.currentTime,t-.23)
        if(ab<t && an.satzAb<ab && g.gain.cancelAndHoldAtTime){
          g.gain.cancelAndHoldAtTime(ab)
          g.gain.linearRampToValueAtTime(0,t)
          q.stop(t)
          an.ende=t
          continue
        }
        an.ende=t
      }
      const ab = Math.max(this.ctx.currentTime, t - .03); g.gain.cancelScheduledValues(ab); g.gain.setTargetAtTime(0, ab, .005); q.stop(t)
    }
  }
  /** Erst schauen, wer noch eine ganze kleine Geschichte hat. Die Stimme gehört zum Platz, Rufe gehören zur Musik. */
  #kleinigkeit(t) {
    const wahl = []
    for (const [wer, p] of Object.entries(PLAETZE)) {
      if (wer === this.letzter) continue
      const da = {}, dinge = Object.keys(p.arten).filter(a => a !== 'ohh' && a !== 'lachen')
      for (const a of dinge) da[a] = this.#suche(a)
      if (!this.eigen || t >= (this.lachenAb ?? 0)) da.lachen = this.#suche('lachen', k => +k.name.match(/\d+$/)?.[0] === p.stimme)
      if (wer === 'paar' && this.moment !== 'drop' && !this.ruht) da.reden = this.#suche('reden', k => k.dauer >= 4)
      for (const [a, b] of [...PAARE, ...dinge.map(a => [a, 'lachen']), ['reden', 'lachen']]) {
        if (!da[a] || !da[b]) continue
        const gewicht = (this.eigen && b === 'lachen' && a !== 'reden' ? .22 : 1) * (p.arten[a] ?? 2) * (a === 'faecher' || b === 'faecher' ? this.ort.faecher ?? .5 : 1)
        wahl.push({ wer, p, da, a, b, gewicht })
      }
    }
    if (!wahl.length) return false
    let z = this.zufall() * wahl.reduce((s, w) => s + w.gewicht, 0)
    const { wer, p, da, a, b } = wahl.find(w => (z -= w.gewicht) <= 0) ?? wahl.at(-1), folge = [a, b]
    if (b !== 'lachen' && da.lachen && this.zufall() < (this.eigen ? .09 : .35)) folge.push('lachen')
    this.letzter = wer; this.kleinSeit = t
    const [rechts, hoch, meter] = p.ort, seite = this.zufall() < .5 ? 1 : -1
    let pause
    for (const [i, art] of folge.entries()) {
      if (i) t += pause ?? (.3 + .6 * this.zufall())
      const fund = da[art], spricht = art === 'reden', lacht = art === 'lachen', pegel = NAHE[this.moment] + (spricht ? -7 : lacht ? -10 : HART.has(art) ? -16 : -13)
      const bewegung = [rechts + seite * (art === 'jacke' ? 12 : 3 + 3 * this.zufall()), hoch, meter]
      // Der Satz hat seine eigene Länge. Er kann schon unter der Kick anfangen und über den Wechsel hinausgehen.
      const bis = spricht ? Math.min(fund.k.dauer, 6 + 4 * this.zufall()) : 0
      const satz = spricht ? { ab: this.zufall() * (fund.k.dauer - bis), bis } : {}
      if (this.eigen && spricht && folge[i + 1] === 'lachen') pause = sprechpause(fund.s.ton, fund.k.start + satz.ab, bis)
      if (this.eigen && lacht) this.lachenAb = t + 78 + 48 * this.zufall()
      this.#spiele(art, t, pegel - i, p.ort, { fund, bewegung, rate: lacht ? this.ort.stimme ?? 1 : spricht ? 1 : .97 + .06 * this.zufall(), ...satz })
      this.bus.sende('kulisse', { art: spricht ? 'ins Ohr' : art, wer, schlag: this.uhr.schlagFuer(t) })
    }
    return true
  }
  /** Mitklatschen: erst einer, dann die Nachbarn, alle zwei Takte ändert sich höchstens einer mehr oder weniger. */
  #klatscht(b) {
    if (this.eigen || this.menge?.kannKlatschen === false) { this.haende = 0; return }
    if (b % 8 === 0) { const s = this.serie, haelt = this.haende && b - (this.riss ?? -99) < 24, darf = ['groove', 'rollen', 'break'].includes(this.moment) && b >= this.klatschRuhe && b - (this.seit ?? 0) >= 16 && !this.ruht, will = !darf ? 0 : haelt ? this.haende : s < 60 ? 0 : s < 105 ? 1 : s < 150 ? 3 : 5 // Nach einem Fehler bleibt es sechs Takte, wie es war: Niemand hört auf, aber es kommt auch keiner dazu, das klänge nach Spott
      if (!this.haende && will) { if (!this.#darf(b, 48)) return; this.klatschAb = b } if (this.haende && b - this.klatschAb >= 96) this.klatschRuhe = b + 256; this.haende += Math.sign((b < this.klatschRuhe ? 0 : will) - this.haende); if (!this.haende && this.klatschAb && b > this.klatschAb) { this.klatschRuhe = Math.max(this.klatschRuhe, b + 128); this.klatschAb = 0 } }
    if (this.haende && b % 2 === 1) this.menge?.klatscht?.(b, this.haende, this.moment === 'break' ? -15 : -11)
  }
  /** Eine frühere Blende darf die Stimme am Ende nicht wieder hochziehen. */
  #redeAus(bis, tau) {
    const t = this.ctx.currentTime
    for (const { q, g, ende } of this.gerede) {
      if (t >= ende - .4 && bis >= ende) continue
      if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(t)
      else g.gain.cancelScheduledValues(t)
      const jetzt = g.gain.value
      g.gain.setTargetAtTime(0, t, tau)
      if (bis < ende) q.stop(bis)
      else {
        g.gain.setValueAtTime(jetzt * Math.exp(-(ende - .4 - t) / tau), ende - .4)
        g.gain.linearRampToValueAtTime(0, ende)
      }
    }
    this.gerede = this.ruht ? [] : null
  }
  #weiter() { if (!this.ruht) return; const lang = this.ctx.currentTime - this.ruht > 6; this.ruht = 0; if (this.gerede) this.#redeAus(this.ctx.currentTime + 4, .5); if (lang) this.menge?.reden && this.menge.gespraech?.(false) }
  #pause(t) {
    if (t - this.ruht < 1.5 || ['halt', 'aufbau', 'drop'].includes(this.moment)) return
    if (this.einSatz) {
      if (this.offen || this.uhr.schlagGeplant() < Math.max(this.menge?.tanztBis ?? 0, this.menge?.ruftBis ?? 0)) return
      this.offen = true; this.menge?.gespraech?.(true)
      // Das Paar spricht zu Ende. Danach bleibt das Gemurmel.
      const fund = this.#suche('reden', k => k.dauer >= 5); if (!fund) return
      const bis = Math.min(fund.k.dauer - .1, 4 + 3 * this.zufall()), ab = (fund.k.dauer - bis) * this.zufall()
      if (this.kleinAb) this.kleinAb = Math.max(this.kleinAb, t + bis + 1)
      this.#spiele('reden', t, -7, PLAETZE.paar.ort, { fund, ab, bis, bewegung: [122, 0, 4] })
      return
    }
    if (!this.gerede) {
      const gruppe = this.gerede = [] // Auch leer bis zur nächsten Taste behalten.
      const fund = this.#suche('reden')
      if (fund) {
        const { s, k } = fund, ab = k.dauer * .1, dauer = k.dauer - ab, ende = t + dauer, aus = Math.max(0, dauer - .4)
        const q = this.ctx.createBufferSource(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(), p = this.#platz([122, 0, 2.2])
        q.buffer = s.ton; q.loop = false; f.type = 'lowpass'; f.frequency.value = 16000; f.Q.value = -3
        q.connect(g).connect(f).connect(p).connect(this.welt)
        const voll = dB((k.pegel ?? 0) - 3) / Math.max(.1, this.welt.gain.value || .1)
        g.gain.value = 0; g.gain.setTargetAtTime(voll, t, 1.2)
        g.gain.setValueAtTime(voll * (1 - Math.exp(-aus / 1.2)), t + aus); g.gain.linearRampToValueAtTime(0, ende)
        fund.merke(t); gruppe.push({ q, g, ende })
        q.onended = () => { gruppe.length = 0; q.disconnect(); g.disconnect(); f.disconnect(); p.disconnect() }
        q.start(t, k.start + ab, dauer)
      }
    }
    if (!this.offen) { this.offen = true; this.menge?.gespraech?.(true) }
  }
  /** Einer pfeift die Figur nach, die der Spieler sich im Aufbau erschrieben hat: nur die Antwort, langsam, für sich. */
  #pfeift(schlag) {
    const l = (this.motiv ?? []).filter(n => n.pos >= 16), s = this.klang.saetze.get('kulisse')?.satz; if (l.length < 3 || !s?.wirkungen.pfeifen) return; const t0 = 86 + ((this.klang.tonart - 86) % 12 + 12) % 12, ort = [-38, 3, 3.6]; let jetzt = schlag
    for (const [i, n] of l.entries()) { const ziel = t0 + halbton(n.stufe, this.klang.skala) - 12, k = s.wirkungen.pfeifen.map(j => s.klaenge[j]).sort((a, b) => Math.abs(a.grund - ziel) - Math.abs(b.grund - ziel))[0], lang = i === l.length - 1 ? 2.4 : 1; this.#ton(k, this.uhr.zeitFuer(jetzt), Math.min(k.dauer * .95, lang * 60 / this.uhr.bpmBei(jetzt)), 2 ** ((ziel - k.grund) / 12), ort, -11); jetzt += lang }
    this.bus.sende('kulisse', { art: 'pfeift nach', schlag })
  }
  #ton(k, t, d, rate, ort, pegel) { const q = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.#platz(ort), v = dB((k.pegel ?? 0) + pegel); q.buffer = this.klang.saetze.get('kulisse').ton; q.playbackRate.setValueAtTime(rate * .975, t); q.playbackRate.linearRampToValueAtTime(rate, t + .07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.setValueAtTime(v, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d); q.connect(g).connect(p).connect(this.laut); g.connect(this.hall); q.start(t, k.start, d * rate + .1); q.onended = () => { q.disconnect(); g.disconnect(); p.disconnect() } }
  /** Was er schreibt, geschieht im Raum: Die Tür geht wirklich auf, und einen Augenblick lang ist draußen Nacht. */
  #genannt({ name, schlag }) {
    if (this.vier) return
    if (this.#wiese && name === 'still') this.wieseRuhe = Math.max(this.wieseRuhe ?? 0, this.uhr.zeitFuer(schlag + 4))
    if (name === 'still') { this.#kleinAus(this.uhr.zeitFuer(schlag)); if (this.kleinAb) this.kleinAb = Math.max(this.kleinAb, this.uhr.zeitFuer(schlag + 1) + .3 + this.zufall()) }
    if (name === 'tuer' && this.da && RAEUME[this.raum] && !['halt', 'drop'].includes(this.moment)) this.#spiele('tuer', this.uhr.zeitFuer(schlag), -3, this.wohin('tuer')[0])
  }

  // Der späte Teil des Satzes kann wie Lachen klingen. Nur diesen
  // einen Laut zurücknehmen, vor der Verzweigung in Direktsignal und Hall.
  wiesenpause(tippause864=false) {
    if (!this.#wiese) return
    const t = this.ctx.currentTime
    this.wiesenSatzAb = Math.max(this.wiesenSatzAb ?? 0, t + 8)
    this.wieseWartet = true
    for (const an of this.einzelnAn) {
      if (an.satzAb == null || an.ende <= t) continue
      const weich864 = this.atmo864?.raum === this.raum && tippause864
      const bis = t <= an.satzAb ? t : Math.min(an.ende, t + (weich864 ? .18 : .035))
      const g = an.g.gain, v = g.value
      g.cancelScheduledValues(t)
      g.setValueAtTime(bis === t ? 0 : v, t)
      if (bis > t) g.linearRampToValueAtTime(0, bis)
      an.q.stop(bis)
      an.ende = bis
      an.satzAb = null
    }
  }

  // Erst nach F. Warten und weiterschreiben dürfen keine Antwort auslösen.
  #wiesenleben(t, jetzt) {
    const i = this.wiesenSpur ?? 0
    if (!WIESE[i] || this.moment === 'einlass') return
    const zweite864 = (this.nacht1156 || (this.atmo864?.raum === 'barn' && this.atmo864.zwei)) && i === 0
    this.wieseAb ??= Math.max(t, this.uhr.zeitFuer(this.seit)) + (zweite864 ? 7 : 23) + 5 * this.zufall()
    if (t < this.wieseAb) return
    if (this.wieseWartet || t < this.wiesenSatzAb || this.klang.stumm || this.menge?.bestwert ||
        this.ruht || t < this.wieseRuhe || this.einzelnAn.size ||
        !ABSTAND[this.moment] || this.moment === 'drop' || this.moment === 'ausklang' ||
        jetzt < (this.menge?.tanztBis ?? 0) || jetzt < (this.menge?.ruftBis ?? 0)) {
      this.wieseAb = t + 5 + 3 * this.zufall()
      return
    }
    const { art, ort, db, bewegung, nur, bis, ab = 0 } = zweite864 ?
      { ...WIESE[i], ort:[-48,0,3.8], bewegung:[-25,0,3], db:-8, ab:11.85, bis:5.35,
        nur:k=>WIESE[i].nur(k) && k.dauer>=17.2 } : WIESE[i]
    this.wiesenSpur = i + 1
    this.wieseAb = t + 21 + 15 * this.zufall()
    const dauer = this.#spiele(art, t + .04, db + NAHE[this.moment], ort, { bewegung, nur, bis, ab, wiesensatz: true })
    if (dauer) this.bus.sende('kulisse', { art, schlag: jetzt, dauer })
  }

  pause(an) { this.nachklang.pause(an) }

  #beendeMaterial() {
    const t = this.ctx.currentTime
    for (const an of this.einzelnAn) {
      if (!an.antwort || an.ende <= t) continue
      const gain = an.g.gain
      gain.cancelScheduledValues(t)
      gain.setTargetAtTime(0, t, .008)
      an.ende = Math.min(t + .04, an.ende)
      an.q.stop(an.ende)
      an.antwort = false
    }
  }

  #material(t, jetzt) {
    const e = this.nachklang.einsatz
    if (this.vorschlag !== e) {
      this.vorschlag = e
      this.plan = material(e, this.materialJeRaum.get(e.raum))
    }
    const p = this.plan
    if (!p) { this.nachklang.einsatz = null; return }
    if (!this.nachklang.faellig(p.versatz, p.sekunden)) return
    if (this.vier || this.ruht || this.still || this.klang.stumm || this.menge?.bestwert || this.menge?.schluss ||
        jetzt < this.barBis || jetzt < this.menge?.ruftBis || t < this.materialAb ||
        this.einzelnAn.size) return
    const { art, db } = p
    const beton = art === 'schritt_beton'
    const ort = beton ? [[-61, -33, 3.1], [92, -27, 3.6]] :
      art === 'stahl' ? [[-110, 40, 8], [70, 45, 9]] :
      art === 'faecher' ? [PLAETZE.freundin.ort] : art === 'eis' ? [PLAETZE.bar.ort] :
      art === 'dielen' ? [[-35, -62, 1.7], [60, -55, 1.9]] :
      art === 'bretter' && this.raum === 'elise-indoor' ? [[-12, -38, 4], [-35, -32, 3]] :
      this.ort.bass?.[0] === art ? this.ort.bass[1] : [this.#wo(art)]
    const o = ort[e.nr % ort.length]
    const winkel = this.gegenwinkel * this.gegenseite
    const platz = winkel && ['gitter', 'glaeser'].includes(art) ? [winkel, o[1], o[2]] : o
    let fund
    if (beton) {
      // Die Betonschritte liegen im schon geladenen gemeinsamen Satz.
      const s = this.klang.saetze.get('gemeinsam')
      const i = s?.satz.wirkungen?.[art]?.find(i => t - (this.war.get('gemeinsam' + i) ?? -Infinity) > WIEDER)
      if (i != null) fund = { s, k: s.satz.klaenge[i], merke: zeit => this.war.set('gemeinsam' + i, zeit) }
    } else {
      fund = this.#suche(art, k => k && (!k.name || t - (this.war.get('material/' + k.name) ?? -Infinity) > WIEDER))
    }
    if (!fund?.s.ton || !(fund.k?.dauer > 0) || !(fund.k.start >= 0) ||
        fund.k.start + fund.k.dauer > fund.s.ton.duration + .001) return
    const bis = art === 'gitter' ? .84 : art === 'stahl' ? 1.45 : undefined
    const dauer = this.#spiele(art, t, db, platz, { fund, bis, antwort: true })
    if (!dauer) return
    if (fund.k.name) this.war.set('material/' + fund.k.name, t)
    this.materialJeRaum.set(e.raum, art)
    this.materialAb = t + 12
    this.bus.sende('kulisse', { art, schlag: jetzt, dauer, quelle: 'landung' })
  }

  tick() {
    if (!this.da || !RAEUME[this.raum]) return; const jetzt = this.uhr.schlagGeplant(), t = this.ctx.currentTime
    if (this.nachklang.einsatz) this.#material(t, jetzt)
    if (jetzt < this.barBis) return
    const dran = this.geplant.filter(g => g.schlag <= jetzt + .5); if (dran.length) { this.geplant = this.geplant.filter(g => !dran.includes(g)); for (const g of dran) if (g.schlag > jetzt - 1) g.tu() }
    if (!this.bettAn && !this.still && (this.eigen ? this.moment !== 'halt' : !LEER.has(this.moment)) && (this.klang.saetze.has('kulisse/' + this.raum) || this.raum === 'barn')) { this.bettAn = true; for (const [art, pegel, ...orte] of this.ort.bett ?? []) for (const b of this.#bett(art, pegel, ...orte)) b.g.gain.setTargetAtTime(b.voll, t, this.moment === 'halt' ? .1 : 1.5) }
    if (this.vier) { this.bis = Math.ceil(jetzt + .4); return }
    if (this.#wiese) return this.#wiesenleben(t, jetzt)
    if (this.ruht) this.#pause(t); else if (this.offen) { this.offen = false; this.menge?.gespraech?.(false) }
    this.bis = Math.max(this.bis ?? 0, Math.ceil(jetzt)); while (this.bis < jetzt + .4) this.#klatscht(this.bis++)
    if (this.pfeiftAb && jetzt >= this.pfeiftAb - .4) { if (this.moment === 'rollen' && !this.eigen && this.#darf(this.pfeiftAb, 32)) { this.gepfiffen.add(this.raum); this.#pfeift(this.pfeiftAb) } this.pfeiftAb = 0 }
    const ruft = jetzt < (this.menge?.ruftBis ?? 0) // Wenn jemand ruft, klirrt nicht auch noch ein Glas: Das hört keiner, kostet Rechenzeit und wird zu viel auf einmal
    // Die eigene Welt des Raums, jeder Klang auf seiner eigenen, unregelmäßigen Uhr
    for (const [i, [art, a, b, orte, pegel]] of [...(this.ort.ab_und_zu ?? []), ...(this.ort.selten ?? [])].entries()) {
      const selten = i >= (this.ort.ab_und_zu?.length ?? 0), w = this.dran.get(art) ?? this.dran.set(art, t + (selten ? a * .4 : 2) + (selten ? a * .5 : a) * this.zufall()).get(art); if (t < w) continue
      if (this.moment === 'halt' || this.moment === 'drop' || this.eigen && this.moment === 'aufbau') {
        // Kein Rückstau von Dielen und Gläsern auf dem ersten Schlag nach der Pause.
        if (this.eigen) this.dran.set(art, t + 3.7 + 7.5 * this.zufall())
        continue
      } if (ruft) { this.dran.set(art, t + 3 + 5 * this.zufall()); continue }
      if (selten && !this.eigen && !['break', 'klein', 'uebergang', 'ausklang', 'ankommen'].includes(this.moment)) continue; this.dran.set(art, t + a + (b - a) * this.zufall()); if (this.#spiele(art, t + .05, pegel, orte[Math.floor(this.zufall() * orte.length * .999)], { welt: true, geht: art === 'absatz' || this.raum === 'elise-yard' && art === 'hochbahn' ? 1 : art === 'boot' || art === 'hochbahn' ? -.4 : 0 })) this.bus.sende('kulisse', { art, schlag: jetzt })
    }
    this.#schauer(t)
    const abstand = ABSTAND[this.moment]; if (!abstand || this.eigen && jetzt < (this.menge?.tanztBis ?? 0)) return
    const [von, bis] = abstand
    if (!this.kleinAb) this.kleinAb = Math.max(t, this.uhr.zeitFuer(this.seit)) + von + (bis - von) * this.zufall()
    if (t + .08 < this.kleinAb) return
    if (ruft || this.haende) { this.kleinAb = t + 3 + 2 * this.zufall(); return }
    // Der nächste tick kommt alle 25 ms. Der Klang dazwischen hat seine eigene Zeit, auch wenn die Hände ruhen.
    const wann = Math.max(this.kleinAb, t + .025 + .025 * this.zufall())
    this.kleinAb = wann + (this.#kleinigkeit(wann) ? von + (bis - von) * this.zufall() : 5)
  }
  /** Ein Regenschauer zieht über das Glasdach: kommt in zwanzig Sekunden, bleibt eine Weile, geht. */
  #schauer(t) {
    const s = this.ort.schauer; if (!s) return; this.schauerAb ??= t + 20 + 40 * this.zufall()
    if (t >= this.schauerAb) { const an = !this.nass; if (an && !this.nasse?.some(b => this.betten.includes(b))) this.nasse = this.#bett(...s); this.nass = an; for (const b of this.nasse ?? []) b.g.gain.setTargetAtTime(an ? b.voll : 0, t, 7); this.schauerAb = t + (an ? 50 + 40 * this.zufall() : 90 + 90 * this.zufall()) }
  }
}
