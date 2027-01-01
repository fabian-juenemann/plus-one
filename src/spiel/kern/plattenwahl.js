/**
 * Zwei Platten zur Wahl. Kurz bevor im selben Raum die nächste Platte kommt, liegen zwei da. Beide Titel stehen auf der Tafel, der erste getippte Buchstabe entscheidet,
 * und den Rest schreibt die Hand oder die Nacht. Wer nichts tippt, verliert nichts: Nach acht Takten kommt die besser passende von selbst.
 * Bis zur Wahl liegen beide gepackt im Koffer. Ausgepackt wird mit dem ersten Buchstaben, der Übergang wartet, bis die Platte bereit ist.
 * Reine Logik ohne Bild. Die Regie fragt: naechsteZeile (kommt jetzt die Wahl?), haelt (darf der Übergang noch nicht kommen?), tick.
 */
import { lebt } from './leben.js'
import { EIGEN, eigenerAnteil, zeichenBis } from './lernen/stufen.js'
import { tasteFuer } from './lernen/tastatur.js'
import { anfang } from '../musik/koffer.js'

/** Takte: so viel Platz bleibt nach der Wahl bis zum Übergang, so lange wartet sie auf eine Hand, so lange wartet der Übergang höchstens auf eine Platte. */
export const VOR = 14, GEDULD = 8, HOECHSTENS = 48
const LANG = 22, ART = new Set(['groove', 'rollen'])

/**
 * Der Titel, wie man ihn sieht und wie man ihn tippt, Zeichen für Zeichen gleich lang. Ohne Klammerzusatz, ohne Wörter mit Ziffern, höchstens 22 Zeichen, nie mitten im Wort zu Ende.
 * Zeichen, die diese Tastatur nicht hat, gelten ohne Akzent: Páramo tippt man als Paramo. null, wenn nichts Tippbares bleibt. @returns {{anzeige:string, tipp:string}|null}
 */
export function tippfassung(titel, lang = LANG) {
  const worte = String(titel ?? '').normalize('NFC').replace(/\s*[([].*$/, '').replace(/[’'`´]/g, '').split(/[^\p{L}\p{N}]+/u).filter(w => w && !/\p{N}/u.test(w)); let anzeige = ''
  for (const w of worte) { if (anzeige && anzeige.length + 1 + w.length > lang) break; anzeige += (anzeige && ' ') + w }
  const tipp = [...anzeige].map(z => tasteFuer(z) ? z : z.normalize('NFD').replace(/[\u0300-\u036f]/g, '')).join('')
  return tipp.length > 1 && tipp.length === anzeige.length && [...tipp].every(z => tasteFuer(z)) ? { anzeige, tipp } : null
}

/** Kann diese Hand den Titel schon schreiben? Auf dem Lernweg gilt dieselbe Regel wie für jede Zeile, der erste Buchstabe gehört immer ihr. @returns {{anzeige:string, tipp:string}|null} */
export function schreibbar(titel, kern, lang = LANG) {
  const t = tippfassung(titel, lang); if (!t || kern.check) return t; const stufe = kern.stand.stufe; if (!zeichenBis(stufe).has(t.tipp[0].toLowerCase()) || eigenerAnteil(t.tipp, stufe) < EIGEN) return null
  const f = kern.fasse({ text: t.tipp, wirkungen: [] }); return f.text.length !== t.tipp.length || f.geschenkt.includes(0) || !kern.lernt && f.geschenkt.length ? null : t
}

/** Beide Marken zusammen setzen: zuerst Titelanfänge, dann Wortanfänge, dann möglichst weit vorn. */
function wahltitel(l, kern, lang = LANG) {
  const ganz = l.map(s => schreibbar(s.titel, kern, lang))
  if (ganz.every(Boolean)) return anfang(ganz[0].tipp) === anfang(ganz[1].tipp) ? null : ganz
  if (!kern.lernt || kern.check) return null
  const [a, b] = l.map(s => tippfassung(s.titel)); if (!a || !b) return null
  const offen = zeichenBis(kern.stand.stufe), n = a.tipp.length + b.tipp.length
  const wert = (text, i) => i === 0 ? 0 : i + (text[i - 1] === ' ' ? 2 : 3) * n // ein Titelanfang wiegt mehr als zwei Wortanfänge
  const stellen = text => [...text.toLowerCase()].flatMap((z, i) => z !== ' ' && offen.has(z) ? [{ z, i, wert: wert(text, i) }] : [])
  const links = stellen(a.tipp), rechts = stellen(b.tipp); let paar = null, bester = Infinity
  for (const x of links) for (const y of rechts) if (x.z !== y.z && x.wert + y.wert < bester) { bester = x.wert + y.wert; paar = [{ ...a, marke: x.i }, { ...b, marke: y.i }] }
  return paar
}

/** Die Textdatei: „wort id: dunkel“, „oder: oder“, „legende: …“, „eine: …“, „mehrere: …“. „druck: treibt / ruhiger“ und „waerme: wärmer / dunkler“ gelten für Platten ohne eigenes Wort. Was fehlt, bleibt leer. */
export function liesPlattenworte(text,sprache='de') {
  const w = { worte: {}, oder: 'oder', druck: 'treibt / ruhiger', waerme: 'wärmer / dunkler', legende: '', eine: [], mehrere: [] }
  if(sprache==='en'){ w.oder='or';w.druck='driving / laid back';w.waerme='warmer / cooler' }
  for (const zeile of String(text ?? '').split(/\r?\n/)) { const m = /^\s*(wort\s+(\S+)|oder|druck|waerme|legende|eine|mehrere)\s*:\s*(.+?)\s*$/.exec(zeile); if (!m) continue; if (m[2]) w.worte[m[2]] = m[3]; else if (Array.isArray(w[m[1]])) w[m[1]].push(m[3]); else w[m[1]] = m[3] }
  return w
}

/** Neue Platten haben noch kein Wort, und zwei gleiche Wörter nebeneinander sagen nichts. Dann steht da, worin sich die beiden am stärksten unterscheiden. */
export function woerter(worte, stuecke, klang) {
  const w = stuecke.map(s => worte.worte[s.id] ?? ''), [a, b] = klang; if (w[0] && w[1] && w[0] !== w[1] || !a || !b) return w[0] === w[1] ? ['', ''] : w
  const art = Math.abs(a.druck - b.druck) >= Math.abs(a.waerme - b.waerme) ? 'druck' : 'waerme', [mehr, weniger] = worte[art].split('/').map(x => x.trim()), v = a[art] > b[art] ? [mehr, weniger] : a[art] < b[art] ? [weniger, mehr] : ['', '']; return w[0] === w[1] ? v : w.map((x, i) => x || v[i])
}

/** Erst beim Aufbau hinter der Tür fällt die Entscheidung über den gewählten Titel. */
export function raeumeKofferAuf(bus, regie, koffer) {
  bus.hoere('moment', e => {
    if (e.nach === 'gehen' && regie.von !== regie.ziel && regie.wahl?.wunsch?.raum !== regie.von)
      koffer.verwirf(regie.von)
  })
  bus.hoere('raum', e => koffer.behalte(e.raum))
}

export class Plattenwahl {
  lichtfensterBis = null
  /**
   * @param {{bus, regie, koffer, kern, uhr, schreiben, worte:ReturnType<typeof liesPlattenworte>, darf?:()=>boolean, bleibt?:()=>boolean, ohneHand?:()=>boolean, zeige?:(z:object|null)=>void}} o
   * darf: false, solange etwas anderes die Tasten hat. bleibt: ob die nächste Platte sicher noch in diesem Raum läuft. ohneHand: der Takt-Modus lenkt, niemand schreibt. zeige: das Bild auf der Tafel (bild/plattenpaar.js), null räumt es weg
   */
  constructor({ sprache = "de", bus, regie, koffer, kern, uhr, schreiben, worte, wunsch = null, darf = () => true, bleibt = () => true, ohneHand = () => false, zeige = () => {}, melde = () => {} }) {
    Object.assign(this, { sprache, bus, regie, koffer, kern, uhr, schreiben, worte, darf, bleibt, ohneHand, zeige, melde }); this.offen = null; /** Diese Platte hatte ihre Wahl schon, gleich wie sie ausging. */ this.durch = false; this.seit = null; this.wunsch = wunsch
    regie.wahl = this; schreiben.ohneZeile = (z, t, extra) => this.tippe(z, t, extra)
    koffer.eineTaste = (a, b) => kern.lernt && !kern.check && !!wahltitel([a, b], kern)
    bus.hoere('stueck-am-ohr', e => {
      if (e?.wieder && this.wunsch?.id !== e.stueck.id) return
      this.durch = false; this.seit = this.wunsch = null
    })
    bus.hoere('moment', e => {
      if (!ART.has(e.nach)) this.#zu()
      if (e.nach === 'ausklang' && koffer.paare.has(regie.raum)) this.#vonSelbst() // falls man bleibt
    })
  }
  /** Bis zur Tür darf die Wahl noch auspacken. Beim Aufbau nimmt die Tonregie das erste Stück. */
  anDerTuer(von, ziel) {
    if (!this.wunsch) return
    if (this.koffer.nimmMit(von, ziel, this.wunsch.id)) this.wunsch = { raum: ziel, id: this.wunsch.id }
    else { this.wunsch = null; this.melde(this.sprache === 'en' ? 'The record is back in the crate.' : 'Die Platte liegt wieder in der Kiste.', 3500) }
  }
  /** Kommt nach diesem Moment die nächste Platte, hier im Raum? */
  get #wechselt() { const r = this.regie; return ART.has(r.moment) && r.raum !== 'weg' && !r.naechsterRaum && !r.letzte && r.ablauf[r.stelle + 1] === 'uebergang' && !r.karte?.zugabe }
  /** Die beiden Zeilen, wie diese Hände sie schreiben. Auch nach einem Stufenwechsel müssen die Marken zur Hand passen. */
  #paar() {
    const l = this.koffer.angebot(this.regie.raum); if (!l || this.kern.check) return null; const stufe = this.kern.stand.stufe, m = this.merk
    // Auch nach einem Aufstieg gilt der eben gezeigte Griff.
    if (m?.l === l && m.zeilen?.[0].marke != null && this.regie.grau?.paar === m.zeilen && this.kern.lernt && stufe >= m.stufe) return m.zeilen
    if (m?.l !== l || m.stufe !== stufe || m.lernt !== this.kern.lernt || Math.abs(Math.log(m.tempo / this.regie.anschlaege)) > .4) this.merk = { l, stufe, lernt: this.kern.lernt, tempo: this.regie.anschlaege, zeilen: this.#zeilen(l) }; return this.merk.zeilen
  }
  #zeilen(l) {
    const titel = wahltitel(l, this.kern, Math.min(LANG, Math.max(10, Math.round(this.regie.anschlaege * .4)))); if (!titel) return null // eine knappe halbe Minute, auch für langsame Hände: Dann steht nur der Anfang des Titels da
    const worte = woerter(this.worte, l, l.map(s => this.koffer.klangVon(s)))
    return l.map((stueck, i) => {
      const t = titel[i], f = this.kern.fasse({ text: t.tipp, wirkungen: [] })
      if (t.marke != null) { f.marke = t.marke; f.geschenkt = [...f.text].flatMap((z, j) => j === t.marke ? [] : [j]) }
      return { ...f, anzeige: f.text === t.tipp ? t.anzeige : t.anzeige.toLowerCase(), stueck, wort: worte[i], platte: true }
    })
  }
  /** Die Regie legt eine Zeile nach. nachdem: So viele Zeilen und Takte sind vorbei, wenn sie dran ist. Gibt den grauen Hinweis für die Vorschau zurück, wenn dann die Wahl kommt. */
  vorschau({ zeilen, takte }) {
    if (this.durch || this.offen || !this.#wechselt || !this.darf() || !this.bleibt()) return null; const b = this.regie.eintrag
    if (zeilen + 1 < (b.zeilen ?? 0) || takte < b.takte - VOR) return null
    // Nur einen noch nicht angekündigten Vorschlag verschieben. Die Regie
    // liefert stattdessen die nächste normale Zeile. Keine Wartezeit kürzen.
    if (this.seit == null && this.lichtfensterBis != null && this.uhr.schlagAmOhr() < this.lichtfensterBis) return null
    const l = this.#paar(); return l && { text: `${l[0].text} ${this.worte.oder} ${l[1].text}`, anzeige: `${l[0].anzeige} ${this.worte.oder} ${l[1].anzeige}`, wirkungen: [], geschenkt: [], wahl: true, ...(lebt(this.regie.raum) && { paar: l, oder: this.worte.oder }) }
  }
  /** Beide Titel kommen auf die Tafel. false, wenn es inzwischen doch keine Wahl mehr gibt. */
  oeffne() {
    const l = this.#wechselt && !this.durch && this.darf() && this.bleibt() && this.#paar(); if (!l) return false
    this.durch = true; this.offen = { zeilen: l, raum: this.regie.raum, bis: this.uhr.schlagAmOhr() + GEDULD * 4 }; this.zeige({ zeilen: l }); this.bus.sende('platten-wahl', { platten: l.map(z => z.stueck.id) }); return true
  }
  /** Der markierte Buchstabe entscheidet, Umschalt braucht er nicht. */
  tippe(z, t, extra) {
    if (this.regie.letzte) return this.#zu()
    const o = this.offen; if (!o || !this.darf()) return; const nr = o.zeilen.findIndex(x => x.text[x.marke ?? 0].toLowerCase() === z.toLowerCase()); if (nr < 0) return
    this.offen = null; const zeile = o.zeilen[nr]; this.wunsch = { raum: o.raum, id: zeile.stueck.id }; this.koffer.entscheide(o.raum, zeile.stueck.id); this.zeige({ zeilen: o.zeilen, nr }); this.bus.sende('platte-gewaehlt', { stueck: zeile.stueck, andere: o.zeilen[1 - nr].stueck, raum: o.raum })
    this.regie.schreibe(zeile)
    if (!zeile.marke) this.schreiben.tippe(zeile.text[0], t, extra)
    else queueMicrotask(() => { if (this.schreiben.zeile === zeile) this.schreiben.tippe(zeile.text[zeile.marke], t, extra) }) // Anschluss schenkt zuerst den Anfang
  }
  /** Die besser passende kommt von selbst, ohne ein Wort darüber. */
  #vonSelbst() { this.offen = null; this.durch = true; const r = this.regie.raum; if (this.koffer.paare.has(r)) { this.koffer.entscheide(r); this.bus.sende('platte-von-selbst', { stueck: this.koffer.naechste.get(r), raum: r }) } }
  #zu() { if (!this.offen) return; this.zeige(null); this.#vonSelbst() }
  /** Die Blende vor dem Anhalten kostet keine Wahlzeit. Auch die Obergrenze des Übergangs wartet mit. */
  pause(an) {
    const s = this.uhr.schlagAmOhr()
    if (an) { this.angehalten ??= s; return }
    if (this.angehalten == null) return
    const dauer = this.uhr.zeitFuer(s) - this.uhr.zeitFuer(this.angehalten)
    if (this.offen) this.offen.bis = this.uhr.schlagFuer(this.uhr.zeitFuer(this.offen.bis) + dauer)
    if (this.seit != null) this.seit += s - this.angehalten
    this.angehalten = null
  }
  /** Muss der Übergang noch warten? Auf die Wahl, solange sie aussteht oder offen ist, und auf das Auspacken. */
  haelt() {
    if (!this.#wechselt && !(this.regie.letzte && this.wunsch)) return false
    if (this.angehalten != null) return true
    const jetzt = this.uhr.schlagAmOhr(), r = this.regie; this.seit ??= jetzt
    if (!this.offen && !this.durch && (r.ruht || jetzt - this.seit > GEDULD * 8 || !this.darf() || !this.bleibt() || !this.#paar())) this.#vonSelbst() // niemand da, oder keine Wahl für diese Hände
    if (jetzt - this.seit > HOECHSTENS * 4) return false
    return !this.durch || !!this.offen || this.koffer.laeuft.has(r.raum)
  }
  /** Die Regie wartet. Im Takt-Modus schreibt niemand einen Titel, die Takt-Runde ruft den Übergang aber trotzdem: Dort packt die besser passende aus, sobald ein Paar daliegt. Sonst käme der Übergang ohne Platte, und die alte liefe endlos. */
  imTakt() { if (!this.ohneHand()) return; if (this.offen) this.#zu(); else if (this.koffer.paare.has(this.regie.raum)) this.#vonSelbst() }
  tick() {
    if (this.angehalten != null) return
    const o = this.offen; if (o && (this.regie.letzte || this.uhr.schlagAmOhr() >= o.bis)) this.#zu()
    // Wer hier keine Wahl bekommt, soll nicht warten: Seine Platte packt aus, sobald das letzte Stück Weg beginnt
    else if (!o && !this.durch && this.#wechselt && this.koffer.angebot(this.regie.raum) && !this.#paar()) this.#vonSelbst()
  }
}

const ZAHL = ['', '', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf']
/** Der Satz fürs Nachtbuch. Es zählt nur, was wirklich getippt wurde. Leer, wenn niemand gewählt hat. @param {{titel:string, gewaehlt?:boolean}[]} platten @param {number} nr die wievielte Nacht, damit nicht immer derselbe Satz dasteht */
export function wahlsatz(worte, platten, nr = 0) {
  const l = platten.filter(p => p.gewaehlt); if (!l.length) return ''; const s = l.length > 1 ? worte.mehrere : worte.eine
  return s.length ? s[nr % s.length].replace('<zahl>', ZAHL[l.length] ?? l.length).replace('<titel>', tippfassung(l.at(-1).titel)?.anzeige ?? l.at(-1).titel) : worte.legende
}
