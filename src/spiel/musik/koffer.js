import { lies } from '../ladestrom.js'
import { entpacke } from './tonladen.js'
import { klangfolge, DUENN } from './klangfolge.js'
/** Der Plattenkoffer: weiß, was in welchem Raum läuft, lädt das nächste Stück rechtzeitig und gibt das alte frei. */
/** Weiter zieht ein DJ eine Platte für den Übergang nicht (Prozent Tempo), weiter dürfen zwei sicher erkannte Tonarten im Quintenzirkel nicht auseinander liegen. */
export const PASST = { tempo: 6, quinten: 2, sicher: .2 }
/** So verschieden sollen zwei Platten zur Wahl klingen: Abstand aus Druck und Wärme, beide 0 bis 10, blind gehört (musik/wahl.json). */
export const VERSCHIEDEN = 2
/** So viele Sterne (Feld sterne im Katalog, 1 bis 5) machen eine Platte zu einer guten. Ohne Sterne gilt sie wie mit dreien. */
export const GUT = 4
export const sterne = s => s.sterne ?? 3
/** Womit ein Titel beginnt, ohne Akzent und in klein. Zwei Platten zur Wahl beginnen nie gleich, auch Ä und A gelten als gleich, egal welche Tastatur gewählt ist. */
export const anfang = text => (text ?? '').normalize('NFD')[0]?.toLowerCase() ?? ''
const mittel = (l, a, b) => { const x = (l ?? []).slice(a, b).filter(v => v > -90); return x.length ? x.reduce((p, v) => p + v, 0) / x.length : null }
/** Für Platten, die noch niemand blind gehört hat: Druck und Wärme grob aus dem Katalog, aus Tempo und Vorsprung des Schlagzeugs vor den Klängen im Groove. null, wenn auch das fehlt. */
export function klangAusMessung(s) {
  const g = s.groove ?? 0, d = mittel(s.pegelJeTakt?.schlagzeug, g, g + 64), r = mittel(s.pegelJeTakt?.rest, g, g + 64); if (d === null || r === null) return null
  const druck = Math.max(0, Math.min(10, 6.3 + (d - r - 11) * .11 + ((s.spieltempo ?? s.bpm) - 129) * .05)); return { druck, waerme: Math.max(0, Math.min(10, 11.5 - druck)) }
}
const quinten = (a, b) => Math.abs(((a.grund - b.grund) * 7 % 12 + 18) % 12 - 6)
/** Ein Wunsch darf nie die letzte spielbare Platte streichen. */
function lieber(liste, passt) {
  const treffer = liste.filter(passt)
  return treffer.length ? treffer : liste
}

export class Koffer {
  /** Eine neue Seite kann dieselbe Nacht fortsetzen.
   * Nur beim Neuladen bleibt auch der Raum derselbe.
   * Der direkte Weg durch eine Tür zählt als Eintritt. */
  static ausStand({ einstellungen, wieder, heute, ...o }) {
    return new Koffer({
      ...o, gespielt: einstellungen.gespielt, folge: einstellungen.plattenfolge, anfaenge: einstellungen.plattenanfaenge,
      heute: (wieder ?? heute)?.platten,
      raum: wieder ? einstellungen.plattenraum ?? wieder.raum : null
    })
  }
  get stand() {
    return { gespielt: this.abende, plattenfolge: this.gespielt, plattenanfaenge: this.anfaenge, plattenraum: this.raum }
  }

  /**
   * In der Datei bleibt gespielt die Abendnummer. Für die Auswahl
   * zählt intern die Reihenfolge, bei alten Ständen der Abend.
   * Gleiche Tage lassen sich nicht weiter auflösen.
   * anfaenge merkt je Raum höchstens drei Einstiege.
   * raum gilt nur beim Fortsetzen einer laufenden Nacht.
   * heute enthält die Platten dieser Nacht in Reihenfolge.
   */
  constructor({ ctx, katalog, wurzel = 'musik/', gespielt = {}, folge = {}, anfaenge = {}, raum = null, heute = [], abend = () => 1, klang = {}, tipp = s => s.titel, zurWahl = true, barnset = false }) {
    Object.assign(this, { ctx, wurzel, raum, abend, klang, tipp, zurWahl, barnset })
    const verfuegbar2629 = new Set(katalog.stuecke.filter(s=>s.dateien&&s.id!=='mode-two').map(s=>s.id))
    const nummern = o => Object.fromEntries(Object.entries(o ?? {}).filter(([id, n]) => verfuegbar2629.has(id) && Number.isSafeInteger(n) && n >= 0))
    this.abende = nummern(gespielt)
    this.gespielt = { ...this.abende, ...nummern(folge) }
    this.anfaenge = Object.fromEntries(Object.entries(anfaenge ?? {}).filter(([, ids]) => Array.isArray(ids)).map(([r, ids]) => [r, ids.filter(id=>verfuegbar2629.has(id)).slice(-3)]))
    if (!Array.isArray(heute)) heute = []; else heute = heute.filter(id => verfuegbar2629.has(id))
    this.heute = new Map(heute.map((id, i) => [id, i + 1]))
    this.nr = Math.max(heute.length, ...Object.values(this.gespielt))
    this.zuletzt = heute.at(-1) ?? null
    this.kaputt = new Set(); this.da = new Map(); this.laeuft = new Map()
    this.verklungen = new Set()
    /** Zwei Platten, nur gepackt, bis eine gewählt ist. */
    this.paare = new Map()
    /** Die nächste steht fest, auch wenn sie noch auspackt. */
    this.naechste = new Map()
    this.stuecke = katalog.stuecke.filter(s => s.dateien && s.id !== 'mode-two')
    this.nachId = new Map(this.stuecke.map(s => [s.id, s]))
    // Nur gehörte Plätze des laufenden Besuchs. Auch nach einem
    // Neuladen reicht die vorhandene Plattenliste.
    this.ring = new Set(this.stuecke.filter(s => s.platz?.kisskat).map(s => s.id))
    this.imKreis = new Set()
    if (raum === 'kisskat') {
      const ab = heute.findLastIndex(id => !this.ring.has(id))
      for (const id of heute.slice(ab + 1)) this.#gehoert(id)
    }
    // Vor den gespeicherten Anfängen galt im KissKat die Platzfolge ab eins.
    if (!this.anfaenge.kisskat?.length) {
      const alt = this.stuecke.filter(s => s.platz?.kisskat && this.abende[s.id] != null)
        .sort((a, b) => this.abende[b.id] - this.abende[a.id] || a.platz.kisskat - b.platz.kisskat)[0]
      if (alt) this.anfaenge.kisskat = [alt.id]
    }
    this.fortsetzung = new Set(this.stuecke.map(s => s.folgt).filter(id => this.nachId.has(id)))
  }

  /** Erst die Übernahme zählt. Vorhören und Laden nicht. */
  aufgelegt(raum, s, abend = this.abend()) {
    if (s?.id === 'mode-two') return
    if (this.naechste.get(raum)?.id === s.id) this.naechste.delete(raum)
    if (raum !== this.raum) {
      this.anfaenge[raum] = [...(this.anfaenge[raum] ?? []), s.id].slice(-3)
      this.raum = raum
    }
    if (raum === 'kisskat') this.#gehoert(s.id)
    else this.imKreis.clear()
    this.zuletzt = s.id
    this.abende[s.id] = abend
    this.gespielt[s.id] = ++this.nr
    this.heute.set(s.id, this.nr)
  }

  #gehoert(id) {
    if (!this.ring.has(id)) return
    if (this.imKreis.size === this.ring.size) this.imKreis.clear()
    this.imKreis.add(id)
  }

  /** Eine fortgesetzte Nacht kennt auch bei alten Ständen
   * die genaue Reihenfolge der darin gespielten Platten. */
  #alter(a, b) {
    return (this.heute.get(a.id) ?? 0) - (this.heute.get(b.id) ?? 0)
      || (this.gespielt[a.id] ?? -1) - (this.gespielt[b.id] ?? -1)
  }

  waehle(raum, wunsch) { return this.#reihe(raum, wunsch)[0] ?? null }

  /** Erst die spielbaren Platten, dann die älteste.
   * Nur bei Gleichstand zählen Klang und Sterne. */
  #reihe(raum, wunsch = {}) {
    let l = this.stuecke.filter(s => s.raeume?.includes(raum) && !this.kaputt.has(s.id))
    if (raum === 'barn' && this.barnset) {
      // Eigene Auswahl nur für den Auftritt. Die gespeicherten laufenden
      // Decks werden in bereite() vor der Neuwahl wieder aufgenommen.
      const warm = l.filter(s => !['bot-10243', 'qayllakuy'].includes(s.id))
      const passt = s => s.id !== this.zuletzt && (!wunsch.mitBreak || !s.ohneBreak) && this.#passt(s, wunsch)
      // Der Einzelraum ist von Anfang an der letzte Raum. Die Streicher
      // erst nach den heute noch ungespielten, anschließbaren Grooves.
      if (wunsch.schluss && warm.some(s => !s.schluss && !this.heute.has(s.id) && passt(s)))
        wunsch = { ...wunsch, schluss: false }
      const bereit = s => passt(s) && (!s.schluss || wunsch.schluss && !this.heute.has(s.id))
      if (warm.some(bereit) || !l.some(bereit)) {
        if (warm.length) l = warm
      } else {
        // Bei einer fehlenden Brücke bleibt ein spielbarer Anschluss.
        l = lieber(l, s => s.id !== 'qayllakuy')
      }
      if (this.raum !== raum) l.sort((a, b) => Number(b.id === 'ag') - Number(a.id === 'ag'))
    }
    return klangfolge(this, raum, wunsch, l, frei => this.#ordne(frei, raum, wunsch))
  }
  #ordne(l, raum, { bpm = null, tonart = null, energie = null, schluss = false, mitBreak = false, danach = null }) {
    if (l.length < 2) return l
    const einstieg = this.raum !== raum, letzte = this.anfaenge[raum] ?? []
    const davor = this.nachId.get(this.zuletzt)
    const folgt = !einstieg || this.raum == null ? davor?.folgt : null
    l = lieber(l, s => !s.schluss || schluss && !this.heute.has(s.id))
    l = lieber(l, s => !this.fortsetzung.has(s.id) || s.id === folgt)
    if (!einstieg || bpm) l = lieber(l, s => s.id !== this.zuletzt)

    // Passt keine Tonart, halten wir wenigstens das Tempo.
    if (bpm) l = lieber(l, s => this.#passt(s, { bpm }))
    if (tonart) l = lieber(l, s => this.#passt(s, { bpm, tonart }))
    if (mitBreak) l = lieber(l, s => !s.ohneBreak)
    if (einstieg) {
      // Bei kleinen Koffern zuerst den ältesten freigeben.
      for (let i = letzte.length - 1; i >= 0; i--) l = lieber(l, s => s.id !== letzte[i])
      l = lieber(l, s => s.id !== this.zuletzt)
    }
    const weiter = l.find(s => s.id === folgt)
    if (weiter) return [weiter]
    const ende = l.find(s => s.schluss && schluss && !this.heute.has(s.id))
    if (ende) return [ende]

    // KissKat läuft im Kreis. Beim Eintritt zählt der
    // letzte Anfang, im Set die laufende Platte.
    const kreis = raum === 'kisskat'
    const fest = l.filter(s => s.platz?.[raum] && (kreis || !this.heute.has(s.id)))
    if (fest.length) {
      fest.sort((a, b) => a.platz[raum] - b.platz[raum])
      if (!kreis) return fest
      const anker = einstieg ? this.nachId.get(letzte.at(-1)) : davor
      const platz = anker?.platz?.[raum] ?? 0
      const i = Math.max(0, fest.findIndex(s => s.platz[raum] > platz))
      if (einstieg) return [fest[i]]
      // Auch nach einem ganzen Umlauf liegen zwei Titel in der festen Folge da.
      return [...fest.slice(i), ...fest.slice(0, i)]
    }

    // Manche Platten stehen in zwei Nachbarräumen.
    // Dieselbe nicht für beide Decks vormerken. Hat der
    // nächste Raum nur einen möglichen Anfang, gehört
    // ihm diese Platte schon vor dem Laden.
    let belegt = this.naechste.get(einstieg ? this.raum : danach)?.id
    if (!belegt && !einstieg && danach && danach !== raum && l.some(s => s.raeume.includes(danach))) {
      const frei = this.#reihe(danach)
      if (frei.length === 1) belegt = frei[0].id
    }
    if (belegt && (this.gespielt[belegt] != null || l.some(s => s.id !== belegt && this.gespielt[s.id] == null))) {
      l = lieber(l, s => s.id !== belegt)
    }

    const spaet = s => s.spaeter?.includes(raum) ? 1 : 0
    const wert = s => {
      let w = 0
      if (bpm) w += Math.max(0, Math.abs((s.spieltempo ?? s.bpm) - bpm) / bpm * 100 - 1) * 1.2
      if (tonart && s.tonart) w += quinten(s.tonart, tonart) * .6 * (s.tonart.sicher ?? .5)
      if (energie != null && s.energie != null) w += Math.abs(s.energie - energie) * 6
      // Ohne laufendes Tempo bleibt bei Gleichstand die
      // Katalogfolge. Sterne helfen erst beim Mischen.
      if (bpm && !this.heute.has(s.id) && sterne(s) >= GUT) w -= (sterne(s) - 3) * 2.5
      return w
    }
    // Alte Aufrufer geben bei leerem Stand einen Abend an.
    if (!bpm && !this.nr) {
      const ab = (this.abend() - 1) % l.length
      if (ab) l = [...l.slice(-ab), ...l.slice(0, -ab)]
    }
    return l.sort((a, b) => this.#alter(a, b) || spaet(a) - spaet(b) || wert(a) - wert(b))
  }
  /** Wie die Platte klingt: gehört, sonst gemessen. */
  klangVon(s) { return this.klang[s.id] ?? klangAusMessung(s) }
  /** Lässt sich diese Platte sauber in die laufende mischen? */
  #passt(s, { bpm, tonart }) {
    const t = s.spieltempo ?? s.bpm; if (bpm && Math.abs(t - bpm) / bpm * 100 > PASST.tempo) return false
    return !(tonart && s.tonart && Math.min(tonart.sicher ?? 0, s.tonart.sicher ?? 0) >= PASST.sicher && quinten(s.tonart, tonart) > PASST.quinten)
  }
  /**
   * Zwei Platten, die sauber in die laufende passen, die besser passende zuerst. Erst zwei schreibbare Titel, sonst auf dem Lernweg zwei verschiedene Tasten.
   * Vorlieben, die stärkste zuerst: eine mit vier oder fünf Sternen ist dabei, die beiden klingen verschieden, die sonst fällige ist dabei. Fehlt etwas davon, gibt es die Wahl trotzdem. null: keine zwei passenden.
   */
  waehleZwei(raum, wunsch = {}) {
    const l = this.#reihe(raum, wunsch), a = l[0]; if (l.length < 2 || a.schluss || this.fortsetzung.has(a.id)) return null
    const kreis = raum === 'kisskat' && !!a.platz?.kisskat, laeuft = this.nachId.get(this.zuletzt), reihe = s => !!s.platz?.[raum] && (kreis || !this.heute.has(s.id)), spaet = s => !!s.spaeter?.includes(raum), fest = reihe(a)
    const zur = l.filter(s => s !== laeuft && !s.schluss && !this.fortsetzung.has(s.id)
      && !(wunsch.mitBreak && s.ohneBreak) && (kreis || this.heute.has(s.id) === this.heute.has(a.id)
      && (this.gespielt[s.id] == null) === (this.gespielt[a.id] == null))
      && spaet(s) === spaet(a) && reihe(s) === fest && this.#passt(s, wunsch))
    const ganz = zur.filter(s => anfang(this.tipp(s)))
    const nimm = (liste, passt) => {
      const paar = this.#paar(liste, a, fest, passt)
      if (!kreis || !paar) return paar
      // Links bleibt die automatische Wahl. Nur rechts einmal
      // um den Kreis, mit genau denselben Schreib- und Mischregeln.
      const i = liste.indexOf(paar[0])
      for (let j = 1; j < liste.length; j++) {
        const s = liste[(i + j) % liste.length]
        if (!this.imKreis.has(s.id) && passt(paar[0], s)) return [paar[0], s]
      }
      return paar
    }
    return nimm(ganz, (x, y) => anfang(this.tipp(x)) !== anfang(this.tipp(y))) ?? (this.eineTaste ? nimm(zur, this.eineTaste) : null)
  }
  #paar(zur, a, fest, passt) {
    const gleich = (x, y) => { const p = this.klangVon(x), q = this.klangVon(y); return !p || !q || Math.hypot(p.druck - q.druck, p.waerme - q.waerme) < VERSCHIEDEN }, gut = zur.some(s => sterne(s) >= GUT); let paar = null, bester = Infinity
    zur.forEach((x, i) => {
      // Ohne Tastendruck darf keine jüngere vorrücken.
      if (this.#alter(x, a) !== 0) return
      for (const y of zur.slice(i + 1)) {
        if (!passt(x, y)) continue
        const w = (gut && Math.max(sterne(x), sterne(y)) < GUT ? 4 : 0) + (!fest && gleich(x, y) ? 2 : 0) + (x === a ? 0 : 1)
        if (w < bester) { bester = w; paar = [x, y] }
      }
    })
    return paar
  }
  /** Alle Spuren einer Platte, noch gepackt: rund 25 MB. Ausgepackt sind es 280 bis 700. */
  async #lade(s) {
    if (s?.id === 'mode-two') throw Error('1437'); return holeMischung(this.ladeplan, s.id) }
  async #packAus(s, spuren, freigabe, gilt) {
    const gepackt = await spuren
    if (freigabe) await freigabe
    if (!gilt()) return null
    const puffer = await mischeEinzeln(this.ctx, this.ladeplan, s.id, gepackt, gilt)
    return puffer ? { ...s, puffer } : null
  }
  // Der Wunsch zählt einmal, vor der nächsten Rotation.
  // Ausschließlich beim Einlass aus der Kampagne. Die Seite liefert
  // eine Kennung. Dateien und Tempo kommen immer aus dem Spielkatalog.
  #anfang(raum, w) {
    if (!w?.startplatte || w.fortsetzen || this.vorn || this.raum != null) return null
    const paar = w.startpaar
    if (paar?.raum !== raum || typeof w.startplatte !== 'string' ||
        !paar.a?.id || !paar.b?.id || paar.a.id === paar.b.id ||
        (w.startplatte !== paar.a.id && w.startplatte !== paar.b.id)) return null
    const s = this.nachId.get(w.startplatte)
    if (!s || !Array.isArray(s.raeume) || !s.raeume.includes(raum) ||
        this.kaputt.has(s.id) || DUENN.has(s.id) || s.schluss || this.fortsetzung.has(s.id) ||
        !Object.keys(s.dateien).length || !(s.bpm > 0) || !Number.isFinite(s.spieltempo ?? s.bpm) ||
        (s.spieltempo ?? s.bpm) <= 0) return null
    if (raum === 'barn' && this.barnset && ['bot-10243', 'qayllakuy'].includes(s.id)) return null
    return s
  }
  /** Im Hintergrund vorbereiten, je Raum ein Stück. */
  bereite(raum, wunsch, freigabe) {
    const start = this.#anfang(raum, wunsch)
    if (start) {
      this.angebot2587 = {
        raum, id: start.id, kurz2615: wunsch.kurz2615,
        paar: [wunsch.startpaar.a.id, wunsch.startpaar.b.id]
      }
      // Eine andere, noch unterwegs befindliche Vorbestellung ist
      // überholt. Ihr gilt()-Schutz verhindert spätes Überschreiben.
      const paar = this.paare.get(raum)
      if (paar?.platten.some(s => s.id === start.id)) return this.entscheide(raum, start.id)
      if (this.naechste.get(raum)?.id !== start.id) this.verwirf(raum)
      if (this.laeuft.has(raum)) return this.laeuft.get(raum)
      if (this.da.get(raum)?.id === start.id) return Promise.resolve(this.da.get(raum))
      return this.#nimmVor(raum, start, this.#lade(start), wunsch, freigabe)
    }
    if (this.laeuft.has(raum)) return this.laeuft.get(raum); if (this.da.has(raum)) return Promise.resolve(this.da.get(raum)); if (this.paare.has(raum)) return this.entscheide(raum)
    // Beim Fortsetzen ist es dieselbe Platte, auch wenn sie in der Rotation schon hinten liegt.
    const alt = this.nachId.get(wunsch?.fortsetzen)
    if (alt && !this.kaputt.has(alt.id) && alt.raeume?.includes(raum) && (this.raum === raum || !DUENN.has(alt.id))) return this.#nimmVor(raum, alt, this.#lade(alt), wunsch, freigabe)
    const l = this.#reihe(raum, wunsch)
    // Die Platte hinter der Tür muss noch spielbar sein.
    const s = wunsch?.platte && l.find(x => x.id === wunsch.platte) || l[0]
    return s ? this.#nimmVor(raum, s, this.#lade(s), wunsch, freigabe) : Promise.resolve(null)
  }
  #nimmVor(raum, s, spuren, wunsch, freigabe) {
    this.naechste.set(raum, s)
    const gilt = () => this.laeuft.get(raum) === p
    const p = this.#packAus(s, spuren, freigabe, gilt).then(x => {
      if (gilt() && x) this.da.set(raum, x)
      return x
    }, e => {
      if (!gilt() || this.ladeplan?.signal.aborted) return null
      console.warn('Stück fehlt', s.id, e.message)
      this.kaputt.add(s.id)
      this.laeuft.delete(raum)
      this.naechste.delete(raum)
      return this.bereite(raum, wunsch, freigabe)
    }).finally(() => { if (gilt()) this.laeuft.delete(raum) })
    this.laeuft.set(raum, p)
    return p
  }
  // Nur im frisch eröffneten freien Einzelraum. Kann der laufende Koffer
  // nicht eindeutig dem Set zugeordnet werden, gilt die normale Reihenfolge.
  #ersteFolge3131(raum, w) {
    if (raum !== 'barn' || this.raum !== raum || this.barnset || !this.zurWahl ||
        this.heute.size !== 1 || !this.heute.has(this.zuletzt) ||
        !['ag','estate'].includes(this.zuletzt) || w?.schluss !== true ||
        w.mitBreak || w.nachGipfel || w.gipfel || w.danach || w.fortsetzen || w.platte || w.startplatte ||
        globalThis[Symbol.for('plus-one.modus2942')]?.frei !== true) return null
    const s = globalThis.spiel
    if (s?.koffer !== this || s.tor?.spiel !== s || s.tor.ohneStand || s.tor.signal?.aborted) return null
    const { nacht: n, regie: r } = s, e = s.tor.einstieg
    if (e?.art !== 'ort' || e.wieder || e.geht || e.spiel?.karriere ||
        n?.art !== 'ort' || n.freiesSet !== true || n.endlos !== false || n.bseite ||
        n.nr !== 0 || n.plan?.length !== 1 || n.hier?.raum !== raum || n.hier.minuten !== 30 ||
        !Number.isFinite(n.rest) || n.rest <= 1200 || n.ausklang || n.abschluss ||
        r?.raum !== raum || r.letzte || r.setziel || r.naechsterRaum || r.boegen?.vergeben || r.auslauf?.plan ||
        this.stuecke.some(t => t.id.startsWith('eigen-') && t.raeume.includes(raum))) return null
    // Nur anstelle der sonst zwingenden einzelnen Schlussplatte. Eine
    // Wahl mit zwei Titeln wird nie ersetzt. Bei gleicher Vorgeschichte
    // entscheidet AG für gleiches Tempo, Estate für den bisherigen Weg.
    const reihe = this.#reihe(raum, w), ende = reihe[0]
    if (reihe.length !== 1 || ende.id !== 'todo-sigue' || !ende.schluss ||
        (ende.spieltempo ?? ende.bpm) !== 123 || !this.#passt(ende, w)) return null
    const vor = this.nachId.get(this.zuletzt)
    const tempo = vor.id === 'ag' ? 124 : 130
    if (vor.folgt || (vor.spieltempo ?? vor.bpm) !== tempo || w.bpm !== tempo) return null
    const b = this.#reihe(raum, { ...w, schluss: false }).find(t => t.id === 'arcturus')
    if (!b || b.schluss || b.folgt || this.fortsetzung.has(b.id) || b.spaeter?.includes(raum) ||
        DUENN.has(b.id) || (b.spieltempo ?? b.bpm) !== 124 || !this.#passt(b, w) ||
        !this.#passt(ende, { bpm: 124, tonart: b.tonart }) ||
        !(Math.abs(vor.phaseMs - b.phaseMs) <= 12 && Math.abs(ende.phaseMs - b.phaseMs) <= 12)) return null
    const alter = this.#alter(b, ende)
    return alter < 0 || (alter === 0 && vor.id === 'ag') ? b : null
  }
  /** Zwei Platten zur Wahl holen und gepackt liegen lassen. Gibt es keine echte Wahl, wird die nächste gleich ausgepackt wie sonst. @returns {Promise<object[]|null>} */
  async packe(raum, wunsch) {
    if (this.ladeplan?.signal?.aborted) return null
    if (this.paare.has(raum) || this.laeuft.has(raum) || this.da.has(raum)) return this.angebot(raum)
    const folge = this.#ersteFolge3131(raum, wunsch)
    if (folge) { await this.#nimmVor(raum, folge, this.#lade(folge), wunsch); return null }
    const platten = this.zurWahl ? this.waehleZwei(raum, wunsch) : null; if (!platten) { await this.bereite(raum, wunsch); return null }
    const paar = { platten, wunsch, gepackt: platten.map(s => this.#lade(s)), da: false }; this.paare.set(raum, paar)
    const fehlt = (await Promise.allSettled(paar.gepackt)).map((r, i) => r.status === 'rejected' ? platten[i] : null).filter(Boolean); if (this.paare.get(raum) !== paar) return null // schon entschieden oder verworfen
    // Beim Rückweg ins Menü bricht der Ladeplan auch intakte Stücke ab.
    if (this.ladeplan?.signal?.aborted) { this.paare.delete(raum); return null }
    if (fehlt.length) { for (const s of fehlt) { console.warn('Stück fehlt', s.id); this.kaputt.add(s.id) } this.paare.delete(raum); return this.packe(raum, wunsch) }
    paar.da = true; return platten
  }
  /** Die zwei Platten, die zur Wahl liegen, die besser passende zuerst. null: keine Wahl. */
  angebot(raum) { const p = this.paare.get(raum); return p?.da ? p.platten : null }
  /** Eine der beiden wird die nächste und packt aus, die andere bleibt im Koffer und kann später kommen. Ohne id die besser passende. */
  entscheide(raum, id = null) {
    const p = this.paare.get(raum); if (!p) return this.bereite(raum); const i = Math.max(0, p.platten.findIndex(s => s.id === id)); this.paare.delete(raum); p.gepackt[1 - i].catch(() => {}); return this.#nimmVor(raum, p.platten[i], p.gepackt[i], p.wunsch)
  }
  bereit(raum) { return this.da.get(raum) ?? null }
  /** Deck B kann noch zurückgeben. Gezählt wird erst
   * beim Ereignis stueck-an oder radio. */
  ansDeck(raum) {
    const s = this.da.get(raum) ?? null
    this.da.delete(raum)
    if (!s && this.paare.has(raum)) this.entscheide(raum)
    return s
  }
  /** Ohne zweites Deck fällt die Übernahme aufs Nehmen. */
  nimm(raum) {
    const s = this.ansDeck(raum)
    if (s) this.aufgelegt(raum, s)
    return s
  }
  /** Eine Platte, die schon herausgenommen war und nie übernahm, liegt wieder bereit. Hat der Raum inzwischen eine andere oder passt sie nicht hierher, bleibt es dabei. */
  zurueck(raum, s) { if (s?.id === 'mode-two' || !s?.raeume?.includes(raum) || (this.raum !== raum && DUENN.has(s.id)) || this.da.has(raum) || this.paare.has(raum) || this.laeuft.has(raum)) return false; this.da.set(raum, s); this.naechste.set(raum, s); return true }
  /** Beim Aufbruch zählt die Wahl vor der vorbestellten Platte. Vorgemerkt ist noch nicht gespielt, beide bleiben also frisch. */
  nimmMit(von, ziel, id) {
    if (this.naechste.get(von)?.id !== id) return false
    const s = this.bereit(von), andere = this.bereit(ziel)
    if (von === ziel) return !!s?.raeume.includes(ziel)
    const passt = !DUENN.has(id) && !!s?.raeume.includes(ziel) && !(andere && andere.id !== id && this.anfaenge[ziel]?.at(-1) === id)
    this.verwirf(passt ? ziel : von)
    if (passt) { this.verwirf(von); this.zurueck(ziel, s) }
    return passt
  }
  /** Ein Titel und seine Takte bleiben am Pult lesbar. Die großen
   * Spuren braucht nur ein laufendes oder ein vorbereitetes Deck. */
  amPult(stueck) {
    if (stueck?.id === 'mode-two') return
    if (this.vorn && this.vorn !== stueck) this.verklungen.add(this.vorn)
    this.vorn = stueck
    this.verklungen.delete(stueck)
  }
  gibFrei(mischer, schlag) {
    const hinten = mischer.hinten.deck
    for (const s of this.verklungen) {
      if (s === mischer.vorn.deck.stueck || s === this.vorn) continue
      let bereit = false
      for (const imKoffer of this.da.values()) if (s === imKoffer) bereit = true
      if (bereit) continue
      if (s === hinten.stueck) {
        // Derselbe Sicherheitsabstand wie in Deck.tick. Auch bei
        // vorgeplanten Schnitten die letzte Quelle ausklingen lassen.
        if (hinten.laeuft || hinten.schleifen || hinten.laeufe.some(l => l.bis > schlag - 8)) continue
        hinten.stumm()
        hinten.stueck = null
      }
      this.verklungen.delete(s)
      if (!s.puffer) continue
      let bytes = 0
      for (const p of Object.values(s.puffer)) bytes += p.length * p.numberOfChannels * 4
      s.puffer = null
      this.ladeplan?.notiere('Platte frei/' + s.id, bytes)
    }
  }
  /** Räume, in die es nicht mehr geht, brauchen nichts mehr. */
  verwirf(raum) { for (const m of [this.da, this.paare, this.laeuft, this.naechste]) m.delete(raum) }
  /** Nur dieser Raum braucht noch etwas. */
  behalte(raum) {
    // Eine noch ladende Platte aus dem alten Raum darf
    // beim nächsten Besuch nicht den Einstieg festlegen.
    for (const r of new Set([...this.da.keys(), ...this.paare.keys(), ...this.laeuft.keys(), ...this.naechste.keys()])) {
      if (r !== raum) this.verwirf(r)
    }
  }
}

const mischReihe = new WeakMap()
function mischPfad(id) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,120}$/.test(id))
    throw Error('Ungültige Plattenkennung')
  return '/ton/stuecke/' + id + '/mix.'
}
async function liesMasken(bin) {
  if (bin.byteLength >= 18 && new DataView(bin).getUint16(0) === 0x1f8b) {
    const n = new DataView(bin).getUint32(bin.byteLength - 4, true)
    if (n < 16 || n > 16 + 10 * (Math.ceil(48000 * 900 / 1536) + 1)) throw Error('MIX1-Packgröße')
    const strom = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))
    const ziel = new Uint8Array(n)
    let pos = 0
    for await (const x of strom) { ziel.set(x, pos); pos += x.length }
    if (pos !== n) throw Error('MIX1 unvollständig')
    bin = ziel.buffer
  }
  if (bin.byteLength < 16) throw Error('MIX1-Kopf fehlt')
  const v = new DataView(bin), n = v.getUint32(4, true), faktor = v.getFloat32(8, true)
  const frames = v.getUint32(12, true)
  if (v.getUint32(0) !== 0x4d495831 || !n || n > 48000 * 900 ||
      !(faktor > 0 && faktor <= 1.6) || frames !== Math.ceil(n / 1536) + 1 ||
      bin.byteLength !== 16 + 10 * frames) throw Error('Ungültiger MIX1-Kopf')
  const masken = new Uint8Array(bin, 16)
  for (let i = 0; i < masken.length; i++)
    if ((masken[i] >> 4) + (masken[i] & 15) > 15) throw Error('Ungültige MIX1-Anteile')
  return { bin, n, faktor }
}
function opusRand(ogg, n) {
  const v = new DataView(ogg), ende = v.byteLength
  const seite = i => v.getUint32(i) === 0x4f676753 && v.getUint8(i + 4) === 0
  if (ende < 74 || !seite(0) || v.getUint8(26) !== 1 || v.getUint8(27) !== 19 ||
      v.getUint32(28) !== 0x4f707573 || v.getUint32(32) !== 0x48656164 ||
      v.getUint8(36) !== 1 || v.getUint8(37) !== 2) throw Error('Ogg-Stereokopf fehlt')
  const skip = v.getUint16(38, true), seriennummer = v.getUint32(14, true)
  // 27 Byte Kopf, höchstens 255 Segmente mit je einem Längenbyte und 255 Nutzbytes.
  for (let i = ende - 27; i >= Math.max(47, ende - 65307); i--) {
    if (!seite(i) || !(v.getUint8(i+5) & 4) || v.getUint32(i+14, true) !== seriennummer) continue
    const teile = v.getUint8(i+26)
    let bis = i + 27 + teile
    if (bis > ende) continue
    for (let j = 0; j < teile; j++) bis += v.getUint8(i+27+j)
    if (bis !== ende) continue
    if (v.getBigUint64(i+6, true) !== BigInt(n + skip)) throw Error('Ogg-Länge passt nicht zu MIX1')
    return { skip, ende: (960 - (n + skip) % 960) % 960 }
  }
  throw Error('Ogg-Endseite fehlt')
}
function opusStart(rand, skip, ende) {
  // Entweder sind beide Schnitte erfolgt oder der Decoder hat einen
  // vollständigen Opus-Rahmen am Ende bzw. den Vorlauf stehen gelassen.
  if (rand === 0 || rand === ende) return 0
  if (rand === skip || rand === skip + ende) return skip
  throw Error('Unbekannter Ogg-Beschnitt (' + rand + ')')
}
async function holeMischung(plan, id) {
  const basis = mischPfad(id)
  const hole = async typ => {
    const pfad = basis + typ
    if (plan) return lies(plan, pfad, 'bytes')
    const r = await fetch(pfad, { mode: 'same-origin', redirect: 'error' })
    if (!r.ok) throw Error(pfad)
    return r.arrayBuffer()
  }
  const { bin, n } = await liesMasken(await hole('bin'))
  const ogg = depot461.lies(id,plan?.signal) ?? await hole('ogg')
  return { bin, n, ogg, ...opusRand(ogg, n) }
}
function mischeEinzeln(ctx, plan, id, daten, gilt) {
  const kette = mischReihe.get(ctx) ?? Promise.resolve()
  const job = kette.then(() => teileMischung(ctx, plan, id, daten, gilt))
  mischReihe.set(ctx, job.then(() => {}, () => {}))
  return job
}
async function teileMischung(ctx, plan, id, daten, gilt) {
  const signal = plan?.signal, aktiv = () => ctx.state !== 'closed' && !signal?.aborted && gilt()
  if (!aktiv()) return null
  const t0 = performance.now()
  let beendet = false, gesendet = false
  const lesenEST = ["estate"].includes(id)
    ? liesOriginale(ctx, plan, id, daten.n, () => !beendet && aktiv()) : null
  let mix
  try { mix = await entpacke(ctx, plan, id + '/mix', depot461.dekodieren(daten.ogg), aktiv) }
  catch (e) { if (!aktiv()) return null; throw e }
  if (!aktiv()) return null
  const t1 = performance.now(), laenge = daten.n, rand = mix.length - laenge
  if (mix.sampleRate !== 48000 || mix.numberOfChannels !== 2)
    throw Error('MIX1 und dekodierte Platte passen nicht zusammen (' + rand + ')')
  const vor = opusStart(rand, daten.skip, daten.ende)
  const puffer = { schlagzeug: ctx.createBuffer(2, laenge, 48000),
    bass: ctx.createBuffer(1, laenge, 48000), rest: mix }
  const t2 = performance.now()
  const zusatz = lesenEST ? await lesenEST : null
  if (!aktiv()) return null
  const url = URL.createObjectURL(new Blob(['(', tonarbeiter.toString(), ')(self)'],
    { type: 'text/javascript' }))
  let dienst
  try { dienst = new Worker(url, { type: 'module', name: 'B166 MIX1' }) }
  finally { URL.revokeObjectURL(url) }

  // Je Paket 96 Masken und an beiden Seiten der Überhang ganzer Fenster.
  // Nächsten Eingang vor dem Überschreiben des alten Mixes übergeben.
  const menge = 96 * 1536, R = 3584, s = menge + 2 * R
  const neu = () => new Float32Array(5 * s)
  let msWorker = 0, msKopie = 0, maxKopie = 0, stop
  try {
    const original = zusatz?.starten()
    const fertig = await new Promise((ja, nein) => {
      stop = () => ja(false)
      signal?.addEventListener('abort', stop, { once: true })
      dienst.onerror = e => nein(Error(e.message || 'MIX1-Worker'))
      dienst.onmessageerror = () => nein(Error('MIX1-Übertragung'))
      function weiter(start, block) {
        const n = Math.min(menge, laenge - start)
        const ab = Math.max(start - R, 0), bis = Math.min(laenge, start + n + R)
        const i = R + ab - start, j = i + bis - ab
        for (const k of [0, s]) {
          block.fill(0, k, k+i)
          mix.copyFromChannel(block.subarray(k+i, k+j), k ? 1 : 0, ab + vor)
          block.fill(0, k+j, k+s)
        }
        const bin = start ? undefined : daten.bin
        if (original && !gesendet && start + n > zusatz.erste) {
          gesendet = true
          const ab = performance.now()
          original.then(d => {
            if (beendet || !aktiv()) return stop()
            zusatz.info.warteMs = performance.now()-ab
            if (!d) return dienst.postMessage({ start, n, block, bin }, bin ? [block.buffer, bin] : [block.buffer])
            const transfer = [block.buffer, ...d.transfer]
            if (bin) transfer.push(bin)
            dienst.postMessage({ start, n, block, bin, originale: d.fenster }, transfer)
            zusatz.info.status = 'eingesetzt'
          }).catch(nein)
        } else dienst.postMessage({ start, n, block, bin }, bin ? [block.buffer, bin] : [block.buffer])
      }
      let frei = neu()
      dienst.onmessage = ({ data }) => {
        try {
          if (!aktiv()) return stop()
          if (data.fehler) throw Error(data.fehler)
          const ab = performance.now()
          const { block, start, n, ms } = data
          msWorker += ms
          if (start + n < laenge) weiter(start + n, frei)
          const teil = k => block.subarray(k*s + R, k*s + R + n)
          mix.copyToChannel(teil(0), 0, start)
          mix.copyToChannel(teil(1), 1, start)
          puffer.schlagzeug.copyToChannel(teil(2), 0, start)
          puffer.schlagzeug.copyToChannel(teil(3), 1, start)
          puffer.bass.copyToChannel(teil(4), 0, start)
          frei = block
          const dauer = performance.now() - ab
          msKopie += dauer
          maxKopie = Math.max(maxKopie, dauer)
          if (start + n === laenge) ja(true)
        } catch (e) { nein(e) }
      }
      weiter(0, neu())
    })
    if (!fertig || !aktiv()) return null
    depot461.merke(id,daten.ogg)
    if (rand) {
      const nullen = new Float32Array(rand)
      mix.copyToChannel(nullen, 0, laenge)
      mix.copyToChannel(nullen, 1, laenge)
    }
    const info = { id, samples: laenge, rand, vor, skip: daten.skip, endPad: daten.ende, msDecoder: t1 - t0,
      msPuffer: t2 - t1, msWorker, msKopie, maxKopie, msGesamt: performance.now() - t0,
      pcmBytes: 20 * laenge + 8 * rand, wechselBytes: 2 * s * 5 * 4 }
    if (zusatz) {
      info.estate = zusatz.info
      if (zusatz.info.status === 'mix1') console.warn('EST1 fehlt, MIX1 spielt', id, zusatz.info.grund)
    }
    plan?.notiere('MIX1/' + id, 12 * laenge, 0, 0, info)
    try { globalThis.probeTonMessung?.(info) } catch {}
    return puffer
  } finally {
    signal?.removeEventListener('abort', stop)
    beendet = true
    dienst.terminate()
  }
}
function tonarbeiter(port) {
  const N = 4096, H = 1536, R = N / 2 + H
  const kanten = [50, 80, 120, 180, 270, 500, 1000, 2500, 6000, 24000]
  const weg = new Uint16Array(N), band = new Uint8Array(N)
  const feld = () => new Float64Array(N)
  const fenster = feld(), cs = feld(), sn = feld()
  const l = feld(), r = feld(), u = feld(), v = feld(), b = feld(), c = feld()
  for (let i = 0; i < N; i++) {
    let m = i, j = 0
    for (let h = 0; h < 6; h++) { j = j * 4 + (m & 3); m >>= 2 }
    weg[i] = j
    const hz = Math.min(i, N - i) * 48000 / N
    while (band[i] < 9 && hz >= kanten[band[i]]) band[i]++
    cs[i] = Math.cos(2 * Math.PI * i / N)
    sn[i] = Math.sin(2 * Math.PI * i / N)
    fenster[i] = .5 - .5 * cs[i]
  }

  // Komplexe Radix-4-FFT. Der Aufrufer schreibt schon in umgekehrter
  // Ziffernfolge. Tauschen der Felder vor und nach der FFT kehrt sie um.
  function fft(x, y) {
    for (let d = 1; d < N; d *= 4) {
      const step = N / (4 * d)
      for (let a = 0; a < N; a += 4 * d) {
        for (let i = a, k = 0; i < a + d; i++, k += step) {
          const j = i + d, p = j + d, q = p + d
          const x1 = x[j] * cs[k] + y[j] * sn[k], y1 = y[j] * cs[k] - x[j] * sn[k]
          const x2 = x[p] * cs[2*k] + y[p] * sn[2*k], y2 = y[p] * cs[2*k] - x[p] * sn[2*k]
          const x3 = x[q] * cs[3*k] + y[q] * sn[3*k], y3 = y[q] * cs[3*k] - x[q] * sn[3*k]
          const ax = x[i] + x2, ay = y[i] + y2, bx = x[i] - x2, by = y[i] - y2
          const cx = x1 + x3, cy = y1 + y3, dx = x1 - x3, dy = y1 - y3
          x[i] = ax + cx; y[i] = ay + cy
          x[j] = bx + dy; y[j] = by - dx
          x[p] = ax - cx; y[p] = ay - cy
          x[q] = bx - dy; y[q] = by + dx
        }
      }
    }
  }

  let masken, faktor, norm
  function teile({ block, start, n, bin }) {
    const s = block.length / 5
    if (bin) {
      masken = new Uint8Array(bin, 16)
      faktor = new DataView(bin).getFloat32(8, true)
      norm = new Float32Array(s)
    }
    // Zwei Eingangskanäle mit Rand und drei freie Ebenen für die Schätzungen.
    block.fill(0, 2 * s)
    norm.fill(0)
    const von = Math.max(0, start / H - 1)
    const bis = Math.min(masken.length / 10, Math.ceil((start + n + N/2) / H))
    for (let f = von; f < bis; f++) {
      const a = f * H - start + R - N/2
      // Reelle, gespiegelte Masken für beide Kanäle. Links und rechts
      // passen daher zusammen in den Real- und Imaginärteil einer FFT.
      for (let i = 0; i < N; i++) {
        const j = weg[i]
        l[j] = block[a+i] * fenster[i]
        r[j] = block[s+a+i] * fenster[i]
      }
      fft(l, r)
      let hatBass = 0
      for (let i = 0; i < N; i++) {
        const j = weg[i], m = masken[f*10 + band[i]], drum = m >> 4, bass = m & 15
        u[j] = l[i] * drum; v[j] = r[i] * drum
        b[j] = l[i] * bass; c[j] = r[i] * bass
        hatBass |= bass
      }
      fft(v, u)
      if (hatBass) fft(c, b)
      // Hann in Analyse und Synthese, auch die beiden Dateiränder normieren.
      for (let i = 0; i < N; i++) {
        const k = a + i, w = fenster[i]
        norm[k] += w * w
        block[2*s+k] += u[i] * w
        block[3*s+k] += v[i] * w
        if (hatBass) block[4*s+k] += (b[i] + c[i]) * (.5 * w)
      }
    }
    const skala = faktor / (N * 15)
    for (let k = R; k < R + n; k++) {
      const gain = skala / norm[k]
      block[2*s+k] *= gain
      block[3*s+k] *= gain
      block[4*s+k] *= gain
      // Die Differenz zur dekodierten Summe nach Float32-Rundung bilden.
      block[k] = faktor * block[k] - block[2*s+k] - block[4*s+k]
      block[s+k] = faktor * block[s+k] - block[3*s+k] - block[4*s+k]
    }
  }
  let originale
function originalEinblenden(fenster, block, start, n) {
  const schritt = block.length / 5
  while (fenster.length) {
    const f = fenster[0], links = Math.max(start, f.start)
    const rechts = Math.min(start+n, f.start + f.laenge)
    if (links >= rechts) break
    for (let t = links; t < rechts; t++) {
      const i = t - f.start, j = 3584 + t - start
      const rand = Math.min(i, f.laenge-1-i)
      const w = rand >= f.fade ? 1 : Math.fround(.5 - .5*Math.cos(Math.PI*rand/f.fade))
      for (let k = 0; k < 5; k++) {
        const pos = j + k * schritt
        block[pos] = (1-w)*block[pos] + w*f.x[k][i]
      }
    }
    if (rechts < f.start + f.laenge) break
    fenster.shift()
  }
}
  port.onmessage = ({ data }) => {
    try {
      const ab = performance.now()
      teile(data)
      if (data.originale) originale = data.originale
      if (originale?.length) originalEinblenden(originale, data.block, data.start, data.n)
      const { block, start, n } = data
      port.postMessage({ block, start, n, ms: performance.now() - ab }, [block.buffer])
    } catch (e) { port.postMessage({ fehler: String(e.message ?? e) }) }
  }
}
async function liesOriginale(ctx, plan, id, n, aktiv) {
  const url = '/ton/stuecke/' + id + '/original.bin'
  const info = { id, status: 'laedt', bytes: 0, pcmBytes: 0, ms: 0, warteMs: 0 }
  const ab = performance.now()
  function pruefe(ok) { if (!ok) throw Error('EST1-Daten passen nicht zur Aufnahme') }
  function weiter() { if (!aktiv()) throw new DOMException('Schon weiter', 'AbortError') }
  function aus(e) {
    info.status = aktiv() ? 'mix1' : 'abbruch'
    info.grund = String(e?.message || e).slice(0, 120)
    info.ms = performance.now() - ab
    return null
  }
  async function liesSeiten(ogg, kanaele, dauer, tabelle) {
    const b = new Uint8Array(ogg), v = new DataView(ogg)
    pruefe(b.length >= 74 && b[26] === 1 && b[27] === 19 &&
      v.getUint32(28) === 0x4f707573 && v.getUint32(32) === 0x48656164 &&
      b[36] === 1 && b[37] === kanaele && !b[44] && !b[45] && !b[46])
    const skip = v.getUint16(38, true), serie = v.getUint32(14, true)
    pruefe(skip < 960 && (dauer + skip) % 960 === 0)
    let nr = 0, zuletzt = 0
    for (let i = 0; i < b.length;) {
      pruefe(i + 27 <= b.length && v.getUint32(i) === 0x4f676753 && !b[i+4] &&
        v.getUint32(i+14, true) === serie && v.getUint32(i+18, true) === nr++)
      const ab = i + 27 + b[i+26]
      let ende = ab
      for (let j = i + 27; j < ab; j++) ende += b[j]
      pruefe(ende <= b.length && !!(b[i+5] & 4) === (ende === b.length))
      if (ende === b.length) pruefe(v.getBigUint64(i+6, true) === BigInt(dauer + skip))
      const soll = v.getUint32(i+22, true)
      v.setUint32(i+22, 0, true)
      let crc = 0
      for (let j = i; j < ende; j++) crc = (crc << 8) ^ tabelle[(crc >>> 24) ^ b[j]]
      v.setUint32(i+22, soll, true)
      pruefe((crc >>> 0) === soll)
      i = ende
      if (i - zuletzt >= 131072) {
        zuletzt = i
        if (globalThis.scheduler?.yield) await globalThis.scheduler.yield()
        else await new Promise(resolve => setTimeout(resolve, 0))
        weiter()
      }
    }
    return skip
  }
  async function lesen() {
    weiter()
    let bin
    if (plan) bin = await lies(plan, url, 'bytes')
    else {
      const r = await fetch(url, { mode: 'same-origin', redirect: 'error' })
      if (!r.ok) throw Error('EST1 ' + r.status)
      bin = await r.arrayBuffer()
    }
    weiter()
    const v = new DataView(bin)
    info.bytes = bin.byteLength
    pruefe(bin.byteLength >= 12 && bin.byteLength <= 2500000 &&
      v.getUint32(0) === 0x45535431 && v.getUint32(4, true) === n)
    const anzahl = v.getUint32(8, true)
    pruefe(anzahl > 0 && anzahl <= 2)
    if (id === 'estate') pruefe(anzahl === 2 && n >= 287*48000 && n <= 290*48000)
    let pos = 12, ende = 0
    const u32 = () => { const x = v.getUint32(pos, true); pos += 4; return x }
    const liste = []
    for (let i = 0; i < anzahl; i++) {
      const start = u32(), laenge = u32(), fade = u32()
      pruefe(start >= ende && start+laenge <= n && laenge >= 8*48000 && laenge <= 12*48000 &&
        fade >= 12000 && fade <= 28800)
      ende = start + laenge
      const spuren = []
      for (const [kanal, zahl] of [[2,2],[4,1],[0,2]]) {
        const bytes = u32(), dauer = u32(), von = u32()
        pruefe(bytes > 0 && bytes <= 850000 && pos+bytes <= bin.byteLength &&
          von >= 86400 && von <= 115200 && von+laenge <= dauer && dauer <= 720000)
        spuren.push({ kanal, zahl, dauer, von, pos, bytes })
        pos += bytes
      }
      liste.push({ start, laenge, fade, spuren })
    }
    pruefe(pos === bin.byteLength)
    return { bin, liste }
  }
  async function dekodiere({ bin, liste }) {
    const tabelle = new Uint32Array(256)
    for (let j = 0; j < 256; j++) {
      let crc = j << 24
      for (let k = 0; k < 8; k++) crc = (crc << 1) ^ (crc < 0 ? 0x04c11db7 : 0)
      tabelle[j] = crc
    }
    const fenster = [], transfer = []
    for (const { start, laenge, fade, spuren } of liste) {
      const x = []
      for (const { kanal, zahl, dauer, von, pos, bytes } of spuren) {
        weiter()
        const ogg = bin.slice(pos, pos+bytes)
        const skip = await liesSeiten(ogg, zahl, dauer, tabelle)
        weiter()
        const p = await entpacke(ctx, plan, id + '/EST1/' + start + '/' + kanal, ogg, aktiv)
        weiter()
        pruefe(p.sampleRate === 48000 && p.numberOfChannels === zahl)
        const ab = von + opusStart(p.length-dauer, skip, 0)
        for (let k = 0; k < zahl; k++) {
          const spur = x[kanal+k] = new Float32Array(laenge)
          p.copyFromChannel(spur, k, ab)
          transfer.push(spur.buffer)
          info.pcmBytes += spur.byteLength
        }
      }
      fenster.push({ start, laenge, fade, x })
    }
    info.status = 'bereit'
    info.ms = performance.now() - ab
    return { fenster, transfer }
  }
  // Während des Hauptdecodes nur lesen. Die kurzen Opus-Dekodierungen
  // beginnen nach dem Hauptdecode und laufen parallel zur MIX1-Trennung.
  const daten = await lesen().catch(aus)
  return { info, erste: daten?.liste[0].start ?? Infinity,
    starten: () => daten ? dekodiere(daten).catch(aus) : null }
}
const depot461=(function jeDokument461(mb,anzahl,erzeuge,ziel=globalThis){
 const key=Symbol.for('plus-one.tonpuffer.v461.'+mb+'.'+anzahl)
 if(!Object.hasOwn(ziel,key))Object.defineProperty(ziel,key,{value:Object.freeze(erzeuge(mb*1024*1024,anzahl))})
 return ziel[key]
})(9,1,function puffer461(limit,anzahl){
 const map=new Map()
 let bytes=0
 function raus(key){
  const wert=map.get(key)
  if(wert){bytes-=wert.groesse;map.delete(key)}
 }
 function merke(key,daten){
   if(!(daten instanceof ArrayBuffer)||daten.byteLength===0||daten.byteLength>limit)return
   raus(key)
   while(map.size&&(map.size>=anzahl||bytes+daten.byteLength>limit))raus(map.keys().next().value)
   map.set(key,{daten,groesse:daten.byteLength});bytes+=daten.byteLength
 }
 function lies(key,signal){
   signal?.throwIfAborted()
   const alt=map.get(key)
   if(!alt)return
   raus(key)
   if(alt.daten.byteLength!==alt.groesse)return
   merke(key,alt.daten)
   return alt.daten
 }
 // decodeAudioData übernimmt den Puffer. Nur die Kopie wird übergeben.
 function dekodieren(daten){return daten.byteLength<=limit?daten.slice(0):daten}
 return {lies,merke,dekodieren,get bytes(){return bytes}}
})
