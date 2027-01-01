const raumStartwerte = {__proto__:null,"barn":{"folge":849177863,"platz":1989,"wahl":111,"blick":6,"gesicht":127},"elise-indoor":{"folge":-606387195,"platz":3238,"wahl":108,"blick":10,"gesicht":131},"elise-yard":{"folge":616127154,"platz":2612,"wahl":108,"blick":8,"gesicht":125},"waterbridge":{"folge":-1589197253,"platz":2914,"wahl":97,"blick":9,"gesicht":146},"globe":{"folge":674538717,"platz":1986,"wahl":108,"blick":6,"gesicht":121},"trezor":{"folge":1051977046,"platz":1992,"wahl":114,"blick":6,"gesicht":134},"rombus":{"folge":309090172,"platz":1676,"wahl":111,"blick":5,"gesicht":129},"housegarden":{"folge":-1858863407,"platz":3861,"wahl":105,"blick":12,"gesicht":155},"kstreet":{"folge":1055010607,"platz":1995,"wahl":117,"blick":6,"gesicht":134},"kisskat":{"folge":786441743,"platz":1983,"wahl":105,"blick":6,"gesicht":125},"berghall":{"folge":2035040925,"platz":2605,"wahl":101,"blick":8,"gesicht":122},"sunrise":{"folge":-469644521,"platz":3540,"wahl":97,"blick":11,"gesicht":145}};
/**
 * Ein Bogen je Platte. Nach dem Punkt steht die Spielart.
 * Fehlende Längen kommen aus BOGEN in regie.js.
 */
const EINMAL = ['break', 'aufbau', 'drop', 'rollen']
export const BOEGEN = {
  klassisch: { ablauf: ['ankommen', 'groove', 'klein', 'groove', ...EINMAL, 'uebergang'], zugabe: true },
  // Die Kick hört nie auf: Der DJ dreht nur den Bass heraus und gibt ihn zurück. So hält ein Resident den Boden.
  treibend: { ablauf: ['ankommen', 'groove', 'klein', 'groove', 'aufbau.treibend', 'drop', 'rollen', 'uebergang'], zugabe: true },
  // Dasselbe ohne die kleine Pause davor
  schub: { ablauf: ['ankommen', 'groove', 'aufbau.treibend', 'drop', 'rollen', 'uebergang'], zugabe: true },
  // Schnell zur Sache
  kurz: { ablauf: ['ankommen', 'groove', ...EINMAL, 'uebergang'], bogen: { break: { takte: 4, zeilen: 1, zeichen: 45 }, aufbau: { zeichen: 70 } }, zugabe: true },
  // Kein Drop aus Text: die Platte läuft, wie sie gepresst wurde, mit ihren eigenen Einsätzen. Die Hände laufen mit.
  strom: { ablauf: ['ankommen', 'groove', 'uebergang'], bogen: { groove: { takte: 32, zeilen: 4 } }, fliesst: true },
  // Kaum gelandet, geht es noch einmal hinauf
  doppelt: { ablauf: ['ankommen', 'groove', ...EINMAL, 'klein', 'aufbau.kurz', 'drop', 'rollen', 'uebergang'] },
  // Der letzte Buchstabe, die Stille, und dann kommt nur Luft. Vier Takte später meint sie es ernst.
  taeuschung: { ablauf: ['ankommen', 'groove', 'klein', 'groove', 'break', 'aufbau', 'break.luft', 'aufbau.kurz', 'drop', 'rollen', 'uebergang'] },
  // Einmal je Raum, zum Schluss: Drei bis fünf Minuten läuft nur der Groove, dann holt der DJ am weitesten aus. Darauf läuft der ganze Raum zu.
  gipfel: { ablauf: ['ankommen', 'groove', ...EINMAL, 'uebergang'], bogen: { break: { takte: 16, zeilen: 4 }, aufbau: { zeichen: 190 }, drop: { takte: 8 }, rollen: { takte: 48, zeilen: 5 } }, gipfel: true }
}
export const SPIELARTEN = { 'aufbau.kurz': { zeichen: 60 }, 'aufbau.treibend': { zeichen: 100 }, 'break.luft': { takte: 4, zeilen: 0 } }
/** Jeder Raum hat sein eigenes Auf und Ab. Das erste Stück steht nicht hier, es ist die Eröffnung oder die Ankunft durch die Tür. `strom` hat keinen Drop und steht nur im letzten Raum, die lange Strecke gehört überall sonst dem Gipfel. */
export const PROGRAMM = {
  kstreet: ['treibend', 'kurz', 'taeuschung', 'schub', 'klassisch'],
  rombus: ['schub', 'klassisch', 'treibend', 'doppelt', 'kurz'],
  berghall: ['treibend', 'klassisch', 'taeuschung', 'schub', 'doppelt'],
  kisskat: ['kurz', 'treibend', 'klassisch', 'taeuschung', 'doppelt'],
  housegarden: ['schub', 'klassisch', 'treibend', 'taeuschung'],
  waterbridge: ['treibend', 'klassisch', 'schub', 'taeuschung', 'kurz'],
  barn: ['strom', 'strom']
}
/** Hat die Platte einen Bass auf eigener Spur? Bei manchen Stücken trennt das Modell ihn nicht von der Kick, gemessen an den lauten Takten. */
export const eigenerBass = s => { const laut = a => a?.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length * .8)] : null, p = s?.pegelJeTakt, b = laut(p?.bass), k = laut(p?.schlagzeug); return b == null || k == null || b > k - 16 }
/**
 * Zwei Stellen derselben Platte, auf denen ein Drop landen kann, die schwächere zuerst. eigen: Hier hat die Platte selbst einen Break und danach ihren eigenen Einsatz.
 * @returns {{platte:string, klein:number, gross:number, eigen:{takt:number, vor:number, staerke:number}|null}|null}
 */
export function zweiStellen(s) {
  const h = [s?.hoehepunkt2, s?.hoehepunkt]; if ((s?.drops?.length ?? 0) < 2 || h.some(x => x == null || x + 24 > s.takte) || Math.abs(h[0] - h[1]) < 16) return null
  const kraft = t => s.drops.find(d => Math.abs(d.takt - t) < 2)?.staerke ?? 0, [klein, gross] = h.sort((a, b) => kraft(a) - kraft(b)) // Bei Gleichstand bleibt der Hauptdrop der zweite
  return { platte: s.id, klein, gross, eigen: eigenerEinsatz(s) }
}
/** Der stärkste Einsatz der Platte, vor dem Kick oder Bass wirklich fehlen (3 bis 24 Takte) und nach dem der Boden 16 Takte steht. vor: So viele Takte davor steigt man ein, mindestens sechs davon noch mit vollem Boden. */
export function eigenerEinsatz(s) {
  const p = s?.pegelJeTakt, g = s?.groove ?? 0, m = (a, i) => { const x = a.slice(i, i + 16); return x.reduce((u, v) => u + v, 0) / x.length }; if (!p?.schlagzeug?.length) return null
  const k = m(p.schlagzeug, g) - 5.5, b = p.bass?.length && eigenerBass(s) ? m(p.bass, g) - 9 : -Infinity, leer = i => p.schlagzeug[i] < k || p.bass?.[i] < b; let gut = null
  for (const d of s.drops ?? []) {
    if (d.staerke < .5 || d.takt % 4 || d.takt + 24 > (s.ausstieg ?? s.takte)) continue; let ab = d.takt; while (ab > 0 && leer(ab - 1)) ab--
    const lang = d.takt - ab, vor = Math.ceil((lang + 6) / 8) * 8; if (lang < 3 || lang > 24 || d.takt - vor < 0) continue
    let voll = 0; for (let i = 0; i < 16; i++) voll += !leer(d.takt + i); if (voll >= 13 && ![0, 1, 2, 3].some(i => leer(d.takt + i)) && !leer(d.takt - vor) && !leer(d.takt - vor + 1) && !(gut?.staerke >= d.staerke)) gut = { takt: d.takt, vor, staerke: d.staerke }
  }
  return gut
}
/** Diese Bögen brauchen eine Stelle ohne Kick. Platten mit `ohneBreak` (Stücke aus ganzen Sets) haben keine. */
const MIT_BREAK = new Set(['klassisch', 'kurz', 'doppelt', 'taeuschung'])
/** Diese drehen den Bass heraus, dafür muss er auf eigener Spur liegen. */
const TREIBT = new Set(['treibend', 'schub'])
/** So geht es nach dem ersten von zwei Drops weiter. text: noch einmal hinauf, die Kick bleibt stehen. frueh: gleich hinterher, ohne Vorwarnung. eigen: Die Platte bricht und kommt von selbst wieder, die Hände schreiben weiter. soll: Sekunden zwischen den beiden */
const ZWEITER = {
  text: { teil: ['rollen.kurz', 'klein', 'aufbau.kurz', 'drop', 'rollen'], soll: 90, wert: 4 },
  frueh: { teil: ['rollen.kurz', 'aufbau.kurz', 'drop', 'rollen'], soll: 58, wert: 2.5 },
  eigen: { teil: ['rollen.kurz', 'groove.eigen', 'rollen.eigen'], soll: 80, wert: 5 }
}
const NACHSCHLAG = ['klein', 'aufbau.kurz', 'drop', 'rollen']
const ZWEI_KNAPP = 260 + ZWEITER.text.soll

/** So lang läuft der reine Groove vor dem Gipfel, und so lang höchstens vor jedem anderen Drop. Sekunden, vom letzten Drop an gezählt. */
export const STRECKE = 235, SONST = 165
/** Gemessen statt geschätzt: Läuft der Groove vor einem gewöhnlichen Drop schon so viele Sekunden, endet er an der nächsten Phrase, auch wenn noch Zeilen offen sind. Der Text fließt weiter. */
export const DECKEL = 205
/** So viele Sekunden früher kommt der Gipfel in diesen Räumen. In der Sunrise gehen mit ihm die Jalousien auf, danach spielt man noch ein Stück im Morgenlicht. */
const FRUEHER = { sunrise: 360 }
/** Zwei Runden hintereinander sind mindestens so verschieden lang. */
const ABSTAND = .22
/** Zufall aus der Saat der Nacht: Derselbe Abend erzählt sich nach einem Absturz genauso weiter. */
const los = saat => {
  const wurf = () => { saat = saat + 0x6D2B79F5 | 0; let t = Math.imul(saat ^ saat >>> 15, 1 | saat); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  wurf.stand = () => saat
  return wurf
}
const auf = (x, n) => Math.ceil(x / n - 1e-6) * n, klemm = (x, a, b) => Math.min(b, Math.max(a, x))

export const UNVERAENDERT = new Set(['kisskat', 'housegarden', 'elise-yard', 'waterbridge'])

export class Boegen {
  /** @param {{abend?:()=>number, saat?:()=>number, tempo?:()=>number, rest?:()=>number, bpm?:()=>number, letzter?:()=>boolean, einzelzeit?:()=>number, traegt?:()=>number, basst?:()=>boolean, ohneBreak?:()=>boolean, zweite?:()=>object|null, nur?:string[]}} o
   * zweite liefert zweiStellen() der Platte. nur setzt die Folge fest.
   * rest und einzelzeit in Sekunden. Auf einer Route ist einzelzeit 0.
   * letzter gilt fürs Finale einer Route. tempo zählt Anschläge je Minute.
   */
  constructor({ abend = () => 1, saat = null, tempo = () => 200, rest = () => Infinity, bpm = () => 132, letzter = () => false, einzelzeit = () => 0, traegt = () => 1, basst = () => true, ohneBreak = () => false, zweite = () => null, nur = null } = {}) { Object.assign(this, { abend, saat: saat ?? abend, tempo, rest, bpm, letzter, einzelzeit, traegt, basst, ohneBreak, zweite, nur }); /** Hatte die Platte davor zwei Drops? */ this.zweimal = false; this.raum = null; this.nr = 0; this.seitZugabe = 9; /** Der Bogen davor, seine Runde in Takten und was seit dem letzten Drop schon läuft */ this.vorher = null; this.runde = 0; this.offen = 36; this.laengste = 0; this.gespielt = [] }
  get takt() { return 240 / this.bpm() }

  /** Längen in Takten ab dem letzten Drop. @param {string} raum @param {{offen?:number, runde?:number, laengste?:number}} [echt] */
  naechster(raum, echt = {}) {
    if (raum !== this.raum) { this.raum = raum; this.nr = 0; this.oben = this.gipfelOffen = false; this.offen = 36; this.laengste = 0 }
    if (raum !== this.gewuerfelt) { this.gewuerfelt = raum; this.wuerfel = los(this.wurf ?? this.saat() * 7919 + (raumStartwerte[raum]?.folge ?? [...String(raum)].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7))); this.wurf = null } // eigener Merker: Nach einem Absturz steht der Raum schon fest (wiederkehr.js), der Würfel fehlte dort, und die Regie blieb stehen
    if (this.nur?.length) return this.#karte(this.nur[this.nr++ % this.nur.length])
    this.echt = echt.offen; if (echt.runde > 0) this.runde = echt.runde
    if (echt.laengste != null) this.laengste = echt.laengste
    let name = this.waehle(raum); const z = this.#wuerfleZweiten(name)
    // Die Täuschung hat schon zwei Anläufe. Kommt die Platte nicht selbst wieder, lieber anders anfangen.
    if (name === 'taeuschung' && z && z.p.eigen?.takt !== z.p.gross) name = this.anders('schub')
    let m = this.#miss(this.#mitZweitem(this.#karte(name), z))
    // Passt keine Länge dieses Ablaufs zur Runde davor, erzählt der DJ das Stück anders
    if (m.unter < ABSTAND) for (const n of this.#lange()) { if (n === name || n === this.vorher || !this.#geht(n)) continue; const x = this.#miss(this.#mitZweitem(this.#karte(n), z)); if (x.unter > m.unter) m = x; if (m.unter >= ABSTAND) break }
    if (m.z.runden.length) this.runde = m.z.runden.at(-1); this.offen = m.z.offen; if (!m.k.gipfel && echt.laengste == null) this.laengste = Math.max(this.laengste, m.z.lang); this.vorher = m.k.name; this.zweimal = !!m.k.zweiter; this.gespielt = [...this.gespielt.filter(x => x !== m.k.name), m.k.name]; return m.k
  }
  // Die Planung blockiert eine zweite Karte. Erst der gehörte Drop schließt die erste ab.
  get vergeben() { return this.oben || this.gipfelOffen }
  #gipfel() {
    this.gipfelOffen = true
    return 'gipfel'
  }
  waehle(raum) {
    const l = PROGRAMM[raum] ?? PROGRAMM.kstreet; this.seitZugabe++
    // Im letzten Raum ist der Gipfel die zweite Platte: Mit ihr bricht die Sonne durch, danach fließt nur noch, was Barn will
    // Langsame Hände schaffen dort nur ein Stück: Dann ist es gleich der Gipfel
    if (this.letzter() && (this.nr > 0 || (this.tempo() < 100 && this.rest() < this.stueckSekunden + this.gipfelSekunden))) { this.nr++; if (!this.vergeben) return this.#gipfel(); return this.anders(this.traegt() < .45 ? 'klassisch' : 'strom') }
    // Vor der Tür kann schon das erste Stück der Gipfel sein.
    if (!this.vergeben && this.bisGipfel < (this.nr || this.einzelzeit() ? this.reif : this.stueckSekunden + (this.letzter() ? 140 : 200))) { this.nr++; return this.#gipfel() }
    // An jedem Abend beginnt die Reihe an einer anderen Stelle
    return this.anders(l[(this.nr++ + (this.abend() - 1) * 2) % l.length])
  }
  /** Was die Platte kann, und nie derselbe Ablauf zweimal hintereinander. Ohne Break bleibt die Kick stehen, der DJ dreht nur den Bass heraus. Geht auch das nicht, läuft die Platte durch. */
  anders(n) {
    const l = [n, ...this.#lange().filter(x => x !== n)].filter(x => this.#geht(x))
    return l.find(x => x !== this.vorher) ?? l[0] ?? 'strom'
  }
  /** Die Abläufe mit Drop, zuerst der, der am längsten nicht dran war. */
  #lange() { return ['treibend', 'klassisch', 'schub', 'kurz', 'taeuschung', 'doppelt'].sort((a, b) => this.gespielt.indexOf(a) - this.gespielt.indexOf(b)) }
  /** Als Nächstes käme schon der Gipfel. Er hat denselben Ablauf wie `kurz`, darum steht der nie davor. Auch `doppelt` beginnt so. */
  get bald() { return !this.vergeben && (this.letzter() || this.bisGipfel - Math.max(260, this.stueckSekunden) < this.reif) }
  get bisGipfel() { return this.rest() - (this.einzelzeit() ? 0 : FRUEHER[this.raum] ?? 0) }
  /** Spätester Spielraum für die Gipfelplatte. */
  get reif() {
    // Nacht.tick meldet den Abschied 140 s vorher. Allein bleibt bis zum letzten Drittel davor das normale Programm.
    const solo = this.einzelzeit()
    if (solo) return 140 + Math.min((solo - 140) / 3, STRECKE + 120)
    return Math.max(this.gipfelSekunden + 120, (this.tempo() < 60 ? Math.max(this.langes, this.stueckSekunden) : this.stueckSekunden) + 200)
  }
  /** Ein gewöhnliches Stück, geschätzt aus dem Tempo: 6,6 Minuten bei 40 Anschlägen, 4 bei 200. */
  get langes() { return 200 + 7800 / this.tempo() }
  /** Die knappen Bögen brauchen keine sechs Minuten bis zum ersten Drop. Die lange Strecke zum Gipfel bleibt in beiden Fällen frei. */
  get #platzFuerZwei() {
    const dauer = this.knapp ? ZWEI_KNAPP : Math.max(260, this.stueckSekunden) + 110 + 60
    return !this.vergeben && !this.letzter() && this.bisGipfel >= dauer + this.gipfelSekunden
  }
  #geht(x) { return !(x === 'kurz' && (this.bald || this.vorher === 'gipfel')) && !(x === 'doppelt' && (this.vorher === 'kurz' || this.tempo() < 40 || !this.#platzFuerZwei)) && !(this.ohneBreak() && MIT_BREAK.has(x)) && !(TREIBT.has(x) && !this.basst()) && !(x === 'strom' && this.traegt() < .45) }
  /** Tür und Gipfel haben nur einen Drop. Passen davor nur noch ein oder zwei Platten mit zwei Drops, nutzen wir die Gelegenheit öfter. */
  #wuerfleZweiten(name) {
    const p = this.zweite(); if (!p || name === 'gipfel' || name === 'strom' || this.vergeben || this.letzter()) return null
    const w = this.wuerfel(), art = this.wuerfel(), lang = this.wuerfel(); if (!this.#platzFuerZwei) return null
    const wenige = this.bisGipfel - this.gipfelSekunden < 3 * ZWEI_KNAPP
    const chance = wenige ? (this.zweimal ? .88 : .96) : (this.zweimal ? .45 : .8)
    return w < chance ? { p, art, lang } : null
  }
  /** Hängt den zweiten Drop an. Der erste landet auf der schwächeren Stelle der Platte, der zweite auf der stärkeren. */
  #mitZweitem(k, z) {
    if (k.name === 'doppelt') { const p = this.zweite(); return p ? { ...k, zweiter: { art: 'text', platte: p.platte, stellen: [p.klein, p.gross] } } : k }
    if (!z || k.gipfel || k.fliesst) return k; const { p } = z
    const geht = { text: this.basst() && this.tempo() >= 40, frueh: !this.ohneBreak(), eigen: p.eigen?.takt === p.gross }
    const l = Object.entries(ZWEITER).filter(([n]) => geht[n] && (n === 'eigen' || k.name !== 'taeuschung')); if (!l.length) return k // Die Täuschung hat schon zwei Anläufe
    let w = z.art * l.reduce((a, [, x]) => a + x.wert, 0); const [art, x] = l.find(([, y]) => (w -= y.wert) < 0) ?? l.at(-1), vor = p.eigen?.vor ?? 0
    const bogen = { ...k.bogen, ...(art === 'eigen' ? { 'groove.eigen': { takte: vor, zeilen: 0 } } : {}) }, b = { ...bogen, ...(this.grund?.(k) ?? {}) }
    const rest = x.soll * (.85 + .3 * z.lang) / this.takt - 4 - x.teil.slice(1, -1).reduce((a, m) => a + (m === 'drop' ? 0 : this.#dauer(m, b)), 0), takte = klemm(Math.round(rest / 8) * 8, 8, 32)
    bogen['rollen.kurz'] = { takte, zeilen: Math.max(1, Math.floor(takte * .6 / this.zeile)) }
    return { ...k, zugabe: false, ablauf: [...k.ablauf.slice(0, k.ablauf.lastIndexOf('drop') + 1), ...x.teil, 'uebergang'], bogen, zweiter: { art, platte: p.platte, stellen: [p.klein, p.gross], ...(art === 'eigen' ? { vor, staerke: p.eigen.staerke } : {}) } }
  }
  #karte(name) { const b = BOEGEN[name]; return { name, ...b, ablauf: b.ablauf.slice(), bogen: { ...(b.bogen ?? {}) } } }

  /** Takte, die eine Zeile braucht. Die Länge der Zeilen folgt dem Tempo (lernen/auswahl.js). */
  get zeile() { const t = this.tempo(); return klemm(t / 8, 20, 46) * 60 / t * 1.15 / this.takt }
  get gipfelSekunden() { return STRECKE + (this.tempo() < 100 ? 150 : 110) }
  /** Wer langsam schreibt, braucht schon für Rollen und Plattenwechsel zwei Minuten. */
  get sonst() { return this.tempo() < 140 ? SONST + 25 : SONST }
  get stueckSekunden() { return this.runde && !this.zweimal ? this.runde * this.takt : Math.max(260, this.langes) }
  /** Zur Wahl stehende Längen für Groove und Rollen dieses Stücks. */
  laengen() { const l = []; for (const g of [16, 24, 32, 40]) for (const r of [16, 24, 32, 40]) l.push({ groove: { takte: g, zeilen: g / 8 }, rollen: { takte: r, zeilen: Math.max(1, Math.round(r / 11)) } }); return l }
  /** Längen im Gipfel, die vom Tempo abhängen. */
  gross() { return {} }
  /** Ungefähr so lang wird ein Moment, in Takten. */
  #dauer(m, b) { const x = b[m] ?? b[m.split('.')[0]] ?? {}, t = this.tempo(), text = z => z * 60 / t / this.takt
    switch (m.split('.')[0]) {
      case 'groove': case 'rollen': case 'klein': return auf(Math.max(x.takte ?? 8, (x.zeilen ?? 1) * this.zeile), 8)
      case 'break': return m === 'break.luft' ? 4 : auf(Math.max(x.takte ?? 8, 1 + text(Math.min(x.zeichen ?? 60, Math.max(34, t * .26)))), 2)
      case 'aufbau': return 1 + text(Math.min(x.zeichen ?? (m === 'aufbau.kurz' ? 60 : 100), Math.max(m === 'aufbau.kurz' ? 34 : 45, t * (m === 'aufbau.kurz' ? .28 : .38))))
      case 'uebergang': return auf((25 + 2300 / t) / this.takt, 4) // gemessen an zwölf Nächten: 90 s bei 40 Anschlägen, 35 s bei 230
      case 'drop': return x.takte ?? 4
      default: return 0
    } }
  /** Gibt dem Stück seine Längen: nie zwei Runden hintereinander gleich lang, und nur vor dem Gipfel läuft der Groove richtig lange. */
  #miss(k) {
    const vor = this.echt ?? this.offen + this.#dauer('uebergang', {})
    const zaehle = b => { // Takte bis zum ersten Drop, die längste Strecke davor, und was nach dem letzten Drop offen bleibt
      let runde = vor, strecke = vor, lang = 0; const runden = []
      for (const m of k.ablauf.slice(1, -1)) { const d = this.#dauer(m, b), fest = /^(groove|rollen|drop)/.test(m); if (m === 'drop' || m === 'rollen.eigen') { runden.push(runde); runde = strecke = 0 } runde += d; if (fest) { strecke += d; if (!runden.length) lang = Math.max(lang, strecke) } else strecke = 0 }
      return { runden, lang: Math.max(lang, vor), offen: strecke }
    }
    const unter = x => { const l = [this.runde, ...x.runden]; return Math.min(1, ...l.slice(1).map((y, i) => l[i] ? Math.abs(y - l[i]) / Math.max(y, l[i]) : 1)) }
    if (k.gipfel) {
      let sek = klemm(this.laengste * this.takt + 25, STRECKE, 290) - vor * this.takt
      // Nur den Groove einteilen. Vor dem letzten Drittel bleibt der Boden, danach brauchen Aufbau, Rollen und Abschied noch Platz.
      const solo = this.einzelzeit()
      if (solo) sek = klemm(sek, this.rest() - solo / 3, this.rest() - 200) // rund 60 s für Break und Aufbau, 140 für Rollen und Abschied
      const g = klemm(Math.round(sek / this.takt / 8) * 8, 16, 96)
      k.bogen = { ...k.bogen, ...this.gross(), groove: { takte: g, zeilen: Math.max(1, Math.floor(g * .6 / this.zeile)) } }
    }
    else if (k.fliesst) k.bogen = { ...k.bogen, groove: { takte: this.vergeben ? 64 : 32, zeilen: 4 } } // Vor dem Gipfel kurz, damit die Strecke bis zu ihm nicht länger als fünf Minuten wird
    else {
      const grund = this.grund?.(k) ?? {}, l = this.laengen(k).map(x => { const b = { ...k.bogen, ...grund, ...x }; return { b, ...zaehle(b), w: this.wuerfel() } }), grenze = this.sonst / this.takt
      const kurz = l.filter(x => x.lang <= grenze), feld = kurz.length ? kurz : l.sort((a, b) => a.lang - b.lang).slice(0, 3), gut = feld.filter(x => unter(x) >= ABSTAND)
      k.bogen = (gut.length ? gut.sort((a, b) => a.w - b.w) : feld.sort((a, b) => unter(b) - unter(a)))[0].b
    }
    const z = zaehle(k.bogen); return { k, z, unter: k.gipfel || k.fliesst ? 1 : unter(z) }
  }
  /** Die Leute wollen noch einen: nur wenn es gerade richtig läuft, und nicht zweimal kurz hintereinander. */
  nachschlag(druck) { if (druck < .72 || this.seitZugabe < 2 || this.vergeben || this.letzter() || this.bisGipfel < this.gipfelSekunden + ZWEITER.text.soll) return null; this.seitZugabe = 0; return NACHSCHLAG }
}
