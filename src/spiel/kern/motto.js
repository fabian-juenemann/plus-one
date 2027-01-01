/**
 * Mottos: derselbe Raum, ein anderer Abend. Ein Motto ist eine Datei mit Daten in spiel/mottos/, hier steht, was damit geschieht:
 * eigene Zeilen unter denen des Raums, umgefärbte Lampen, Klangdetails, Deko und ein besonderer Moment.
 * Der Lernstand weiß davon nichts. Welche Zeilen des Mottos schon dran waren, merkt sich das Motto selbst (einstellungen.mottos).
 */
import { Pause } from './pause.js'
import { Auswahl, neuerStand } from './lernen/auswahl.js'
import { zeichenBis } from './lernen/stufen.js'
import { liesTexte } from './lernen/texte.js'
import { SPRACHE, textPfad } from '../sprachen/aktiv.js'

const FARBE = f => Array.isArray(f) && f.length === 3 && f.every(x => x >= 0 && x <= 1.2)
/** Sattes Rot darf nie blitzen. Darum darf keine Farbe eines Mottos so rot sein, dass sie überhaupt als sattes Rot zählt (WCAG: R / (R + G + B) ab 0,8). */
export const zuRot = ([r, g, b]) => r / Math.max(1e-6, r + g + b) >= .8
/** Lampenlicht fällt auf Holz, und das schluckt Grün und Blau. Gemessen in K-Street: Bei [1, .19, .10] galt fast die Hälfte aller Flächen als sattes Rot (26 Rotblitze in 142 s), beim Neonorange des Raums ein Sechstel. */
const HOLZ = [1, .78, .64]
export const rotAufHolz = f => { const [r, g, b] = f.map((v, i) => (v * .9 + .1 * hell(f)) * HOLZ[i]); return r / Math.max(1e-6, r + g + b) >= .78 }
const hell = f => .2126 * f[0] + .7152 * f[1] + .0722 * f[2], misch = (a, b, x) => a.map((v, i) => v + (b[i] - v) * x), klemm = (x, a, b) => Math.min(b, Math.max(a, x))

/** Was an einer Mottodatei fehlt oder nicht geht. Leer heißt gut. */
export function pruefeMotto(m) {
  const f = [], soll = (ok, t) => { if (!ok) f.push(`${m?.id ?? '?'}: ${t}`) }
  soll(/^[a-z0-9-]{2,20}$/.test(m?.id ?? ''), 'id'); for (const k of ['name', 'raum', 'texte', 'zettel', 'wort']) soll(typeof m?.[k] === 'string' && m[k], k)
  soll((m.zettel ?? '').length <= 60, 'zettel zu lang'); soll((m.wort ?? '').length <= 16 && m.wort === m.wort?.toLowerCase(), 'wort klein und kurz')
  soll(m.licht?.neon?.length >= 2 && m.licht.neon.every(p => p.length === 2 && p.every(FARBE)), 'licht.neon: Paare von Farben'); soll(Object.values(m.licht?.rollen ?? {}).every(FARBE), 'licht.rollen')
  for (const c of [...(m.licht?.neon ?? []).flat(), ...Object.values(m.licht?.rollen ?? {})]) soll(!zuRot(c) && !rotAufHolz(c), `Farbe ${c} ist auf Holz sattes Rot`)
  for (const k of m.klang?.details ?? []) soll(k.klang && ['wort', 'zeile'].includes(k.auf) && k.staerke > 0 && k.staerke <= 1, 'klang.details')
  soll(!m.ohne || m.ohne.every(w => typeof w === 'string' && w), 'ohne'); soll(typeof m.deko?.art === 'string', 'deko.art'); soll(m.moment?.schlaege >= 16 && m.moment.schlaege <= 128, 'moment.schlaege')
  return f
}

/** Die Frage am Tor: ein Zettel, drei Antworten. Die erste nimmt an, was dasteht. */
const ANNEHMEN = 'passt', OHNE = 'wie immer'
const ZETTEL_EN = {
  duckside: 'A note on the gate. Tonight we land on the moon.',
  highnachten: 'A note on the gate. Highnachten at K-Street tonight.'
}

export class Mottos {
  /**
   * @param {{liste:object[], bus, uhr, kern, klang?:any, lies:(pfad:string)=>Promise<string>, merk?:object, merke?:()=>void, rest?:()=>number, zufall?:()=>number}} o
   * merk: das Fach in den Einstellungen, merke speichert es. lies: Pfade relativ zu spiel/. rest: Sekunden, die im Raum noch bleiben.
   */
  constructor({ liste, bus, uhr, kern, klang = null, lies, merk = {}, merke = () => {}, rest = () => Infinity, zufall = Math.random }) {
    Object.assign(this, { liste, bus, uhr, kern, klang, lies, merk, merke, rest, zufall }); this.raeume = new Map(); this.hier = null
    /** Was die Deko wissen muss. hand: letzter Anschlag je Hand, wort: letztes Wort, ab und bis: der besondere Moment, alles in Schlägen. */
    this.z = { hand: { l: -99, r: -99 }, wort: -99, sauber: false, zeile: -99, ab: Infinity, bis: -Infinity, war: false }
    const roh = { waehle: kern.waehle.bind(kern), uebergang: kern.uebergang.bind(kern) }
    kern.waehle = ctx => this.#text(ctx) ?? roh.waehle(ctx); kern.uebergang = ctx => this.#text({ ...ctx, moment: 'uebergang' }) ?? roh.uebergang(ctx)
    bus.hoere('taste', e => { if (e.richtig && !e.still && e.hand) { this.z.hand[e.hand] = uhr.schlagAmOhr(); this.#tritt() } })
    bus.hoere('schild', e => { this.z.wort = e.schlag; this.z.sauber = !!e.sauber; this.#klinge('wort', e.sauber, e.schlag) })
    bus.hoere('zeile', e => { this.z.zeile = uhr.naechster(1, .03); this.#klinge('zeile', e.sauber, this.z.zeile) })
    bus.hoere('moment', e => this.#moment(e))
    bus.hoere('raum', e => this.#betritt(e.raum))
  }

  // Wahl ---------------------------------------------------------------------------------------------------------------

  fuer(raum) { return this.liste.filter(m => m.raum === raum) }
  get abend() { return this.kern.stand.abend ?? 1 }
  /**
   * Was heute in diesem Raum dran ist. Der erste Abend gehört dem Raum allein. Danach wechseln sich die Mottos ab, das am längsten nicht gesehene zuerst.
   * @returns {{id:string|null, fragen:boolean}} fragen: noch nicht entschieden, der Zettel hängt am Tor
   */
  vorschlag(raum) {
    const l = this.fuer(raum), m = this.merk[raum]; if (!l.length || this.abend < 2) return { id: null, fragen: false }
    if (m?.abend === this.abend) return { id: l.some(x => x.id === m.id) ? m.id : null, fragen: false } // heute schon entschieden, etwa nach einem Neustart
    const reihe = m?.reihe ?? []; return { id: l.map(x => x.id).sort((a, b) => reihe.indexOf(a) - reihe.indexOf(b))[0], fragen: true }
  }
  /**
   * Hängt den Zettel auf die Tafel und wartet auf ein getipptes Wort. Ohne offene Frage geht es sofort weiter.
   * @param {string} raum @param {{zeige:(z:object|null)=>void, fertig:()=>void}} o
   */
  frage(raum, { zeige, fertig }) {
    this.hier = raum // Hier beginnt der Abend. Während der Zettel hängt, lädt die Nacht vielleicht schon den nächsten Raum
    const v = this.vorschlag(raum), ende = id => { this.tafel?.zu(); this.tafel = null; zeige(null); this.#entscheide(raum, id, v.id); fertig() }
    if (!v.fragen) { this.#entscheide(raum, v.id, v.id); fertig(); return false }
    const dran = this.fuer(raum).find(m => m.id === v.id), worte = { [ANNEHMEN]: () => ende(v.id) }
    for (const m of this.fuer(raum)) if (m.id !== v.id) worte[m.wort] = () => ende(m.id)
    worte[OHNE] = () => ende(null)
    const zettel = SPRACHE.id === 'en' ? ZETTEL_EN[dran.id] ?? dran.zettel : dran.zettel
    this.tafel = new Pause({ worte, zeige }); this.tafel.auf(zettel); return true
  }
  get offen() { return !!this.tafel }
  /** Nach der Pausentafel noch einmal hinhängen. */
  nochmal() { this.tafel?.auf(this.tafel.frage) }
  tippe(z) { this.tafel?.tippe(z) }
  /** Ohne Frage übernehmen, was dran ist: für Räume, die man mitten in der Nacht betritt. */
  uebernimm(raum) { const v = this.vorschlag(raum); this.#entscheide(raum, v.id, v.id); return this.motto(raum) }
  /** Prüfläufe: genau dieses Motto, ohne etwas zu merken. */
  erzwinge(raum, id) { this.nurPruefung = true; this.#entscheide(raum, id, id); return this.motto(raum) }
  motto(raum = this.hier) { return this.raeume.get(raum)?.motto ?? null }

  #entscheide(raum, id, vorgeschlagen) {
    const motto = this.liste.find(m => m.id === id) ?? null; this.raeume.set(raum, { motto, auswahl: null, stand: null, letzte: -99, nr: {} }); this.hier ??= raum
    if (this.abend >= 2 && vorgeschlagen && !this.nurPruefung) {
      const alt = this.merk[raum] ?? {}, dran = id ?? vorgeschlagen // auch ein abgelehntes war dran, barn kommt das andere
      if (alt.abend !== this.abend) { this.merk[raum] = { abend: this.abend, id, reihe: [...(alt.reihe ?? []).filter(x => x !== dran), dran], gesehen: alt.gesehen ?? {} }; this.merke() }
    }
  }
  #betritt(raum) { if (raum === this.hier) return; this.hier = raum; this.#sperre(); Object.assign(this.z, { ab: Infinity, bis: -Infinity, war: false }) }

  /** Texte und Klänge des Mottos laden. Fehlt etwas, bleibt der Raum einfach, wie er ist. */
  async lade(raum) {
    const R = this.raeume.get(raum), m = R?.motto; if (!m) return null
    await Promise.all([this.#ladeTexte(R, raum, m).catch(e => console.warn('Mottotexte fehlen', m.id, e.message)), m.klang && this.klang?.lade(m.id, 'mottos/').catch(e => console.warn('Mottoklänge fehlen', m.id, e.message))]); return m
  }
  async #ladeTexte(R, raum, m) {
    const { wirkungen } = JSON.parse(await this.lies('daten/wirkungen.json')), { einheiten } = liesTexte(await this.lies(textPfad(`texte/${m.texte}.txt`)), { wirkungen })
    this.#sperre(); const S = R.stand = neuerStand(), A = R.auswahl = new Auswahl(einheiten.filter(e => e.raum === raum), { zufall: this.zufall }), gesehen = this.merk[raum]?.gesehen?.[m.id] ?? []
    // Ein Motto wiederholt sich nicht, solange noch die Hälfte ungesagt ist. Danach beginnt es von vorn, Ungesagtes zuerst. Sonst hinge der Zettel am Tor, und drinnen käme davon nichts mehr
    const voll = gesehen.filter(id => A.nachId.has(id)).length > A.alle.length / 2; for (const id of gesehen) if (voll) S.frueher.set(id, this.abend - 2); else S.gesehen.add(id)
  }

  /** Was zu diesem Abend nicht passt, bleibt weg: barfuß an Heiligabend. `ohne` nennt ganze Wörter oder ganze Zeilen. */
  #sperre() {
    const A = this.kern.auswahl, l = this.motto()?.ohne; if (!l?.length) { A.gesperrt = null; return }
    const klein = t => t.toLowerCase(), zeilen = new Set(l.map(klein)), worte = l.filter(w => !/\s/.test(w)).map(klein)
    const weg = u => u.zeilen.some(z => zeilen.has(klein(z.text)) || klein(z.text).split(/[^\p{L}\d-]+/u).some(w => worte.includes(w)))
    A.gesperrt = new Set([...A.alle, ...A.anlaesse].filter(weg).map(u => u.id))
  }

  // Texte --------------------------------------------------------------------------------------------------------------

  /** Etwa jede dritte Zeile, jeder zweite Aufbau und der Gipfel gehören dem Motto. Passt gerade nichts zum Können oder zur Länge, spricht der Raum. */
  #text(ctx) {
    const R = this.raeume.get(ctx.raum), A = R?.auswahl; if (!A) return null
    const K = this.kern.stand, S = R.stand, M = ctx.moment, folge = ['aufbau', 'break', 'uebergang'].includes(M)
    if (folge || ctx.echt) { const n = R.nr[M] = (R.nr[M] ?? 0) + 1; if (!ctx.gipfel && n % 2 !== (M === 'aufbau' || M === 'drop' ? 1 : 0)) return null } // Aufbau und Drop: das erste Mal gleich mit Motto. Break und Plattenwechsel: das zweite
    else if (K.zeilen - (R.letzte > K.zeilen ? -99 : R.letzte) < 3) return null
    Object.assign(S, { stufe: K.stufe, pegel: K.pegel, schonung: K.schonung, abend: K.abend, zeilen: K.zeilen, worte: K.worte, lernt: K.lernt, neuAb: K.neuAb }); A.stelleEin(S)
    const offen = zeichenBis(K.stufe), tempo = this.kern.modell.tempo, wunsch = folge ? Math.min(ctx.zeichen ?? 110, M === 'uebergang' ? 110 : tempo * .57) : 0
    const passt = u => !S.gesehen.has(u.id) && (!u.zeit || (ctx.imRaum >= u.zeit[0] && ctx.imRaum <= u.zeit[1])) && (K.lernt ? u.fruehe <= K.stufe : u.fehlt === 0) && (!u.schluss || offen.has(u.schluss)) &&
      (folge ? u.art === 'folge' && u.moment === M && (
        (ctx.kurz && u.kannKurz && u.kurz.n <= wunsch && (!u.gipfel || ctx.gipfel)) ||
        (M === 'uebergang' ? u.n <= wunsch : u.gipfel && ctx.gipfel ? u.n / tempo * 60 <= 41 : !u.gipfel && u.n <= 1.35 * wunsch && u.n >= (M === 'aufbau' ? .5 : .3) * wunsch)
      ) : u.art === 'zeile' && u.moment === M)
    if (!A.alle.some(passt)) return null
    // Zeilen für das Ankommen und den Drop nur, wenn sie dafür geschrieben sind
    const u = M === 'uebergang' ? A.uebergang(ctx, S) : A.waehle({ ...ctx, echt: M === 'ankommen' || M === 'drop' }, this.kern.modell, S); if (!u || u.ersatzFuer) return null
    K.zeilen = S.zeilen; if (!folge) R.letzte = S.zeilen // nur der Zähler, der die Zeilen auf Abstand hält
    const m = this.merk[ctx.raum]; if (m && !this.nurPruefung) { (m.gesehen ??= {})[R.motto.id] = [...S.gesehen]; this.merke() }
    return u
  }

  // Licht --------------------------------------------------------------------------------------------------------------

  /** Das Lichtbuch des Raums in den Farben des Mottos. Helligkeit und Takt bleiben, der Blitzschutz sitzt dahinter. */
  buch(raum, buch) {
    const L = this.motto(raum)?.licht; if (!L) return buch
    const neu = Object.create(buch), rollen = L.rollen ?? {}
    neu.neonfarbe = (z, tiefe) => { const p = L.neon[(z.farbfolge ?? 0) % L.neon.length]; return misch(p[0], p[1], tiefe) }
    neu.bild = function (z, s, setze, licht, t, dt) {
      const faerbe = (i, farbe, staerke) => { const f = rollen[licht.gruppen[i].rolle]; if (!f) return setze(i, farbe, staerke); setze(i, f, staerke * klemm(hell(farbe) / hell(f), .4, 2)) }
      buch.bild.call(this, z, s, faerbe, licht, t, dt)
    }
    return neu
  }

  // Klang und Moment ---------------------------------------------------------------------------------------------------

  /** Kleine Zugabe zum Fingerklang, immer auf dem Raster und nie dichter als `abstand` Schläge. */
  #klinge(auf, sauber, schlag) {
    const m = this.motto(); if (!m?.klang || !this.klang) return
    for (const k of m.klang.details) {
      if (k.auf !== auf || (k.sauber && !sauber) || (k.momente && !k.momente.includes(this.moment))) continue
      const s = k.off ? (this.uhr.naechster(1, .02) - .5 > this.uhr.schlagGeplant() + .03 ? this.uhr.naechster(1, .02) - .5 : this.uhr.naechster(1, .02) + .5) : schlag
      if (s < (k.zuletzt ?? -99) + (k.abstand ?? 1)) continue; k.zuletzt = s
      this.klang.spiele(k.klang, s, { staerke: k.staerke * (.7 + .3 * this.zufall()), satz: m.id })
    }
  }
  /** Im besonderen Moment klingt jeder Schlag, auf den hin getippt wurde: die Schellen am Schuh, das Watscheln der Ente. Höchstens einmal je Schlag. */
  #tritt() {
    const m = this.motto(), z = this.z; if (!m?.moment.tritt || !this.klang) return
    const s = this.uhr.naechster(1, .02); if (s < z.ab || s >= z.bis || s <= (this.getreten ?? -99)) return
    this.getreten = s; this.klang.spiele(m.moment.tritt, s, { staerke: .4 + .12 * this.zufall(), satz: m.id })
  }
  /** Der besondere Moment beginnt mit dem Drop, den die letzten getippten Buchstaben ausgelöst haben. Einmal je Raum: im Gipfel, und wenn keiner mehr käme, im letzten Drop davor. */
  #moment(e) {
    this.moment = e.nach; const m = this.motto(); if (!m || e.nach !== 'drop' || e.raum !== this.hier || this.z.war || !(e.gipfel || this.rest() < 200)) return
    Object.assign(this.z, { war: true, ab: e.schlag, bis: e.schlag + m.moment.schlaege })
    if (m.moment.klang) this.klang?.spiele(m.moment.klang, e.schlag + (m.moment.klangNach ?? 0), { staerke: m.moment.staerke ?? 1, satz: m.id })
    this.bus.sende('motto-moment', { id: m.id, schlag: e.schlag, bis: this.z.bis })
  }
}
