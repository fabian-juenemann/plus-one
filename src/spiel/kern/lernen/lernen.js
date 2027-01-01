// Fassade des Lernkerns. Das Spiel braucht laden.js, diese Datei und anschluss.js.
import { Fingerruhe } from './fingerruhe.js';
import { Anpassung } from './adaptiv.js';
import { Wortwechsel, gewoehnlich } from './wortwechsel.js';
import { Ruhewoerter } from '../grundstellung.js';
import { Handlast } from '../spieler.js';
import { Paarfolge } from './paarfolge.js';
import { Modell } from './modell.js';
import { Griffstand, HALB, SITZT } from './griffstand.js';
import { STUFEN, LETZTE, zeichenBis, darfWeiter, darfWeiterLernt } from './stufen.js';
import { Auswahl, neuerStand, SCHONUNG } from './auswahl.js';
import { Soundcheck, ZEHN } from './einstufung.js';
import { Wiedersehen } from './wiedersehen.js';
import { Mitschrift, Merkzettel } from './mitschrift.js';
import { fasse, amStueck } from './texte.js';
import { tasteFuer, tasteFuerCode, umschaltFuer, UMSCHALT } from './tastatur.js';
import { LAYOUT } from '../../layouts/aktiv.js';
import { satz, SPRACHE } from '../../sprachen/aktiv.js';
import { schluessel, SL, SR } from './modell.js';
import { SEITEN, seite, reihenfolge, auswerten, vergleiche, Kurzvergleich } from './transfer.js';
import { zufall } from './zufall.js';

export const VERSION = 1;
const NACHTPAUSE = 5 * 3600e3; // nach fuenf Stunden Ruhe beginnt eine neue Nacht
const klemme = (x, a, b) => (x < a ? a : x > b ? b : x);
/** Wo der Finger ruht, zu dem eine Taste gehoert. */
const HEIM = LAYOUT.heim;
/** Die Grundreihe, der Reihe nach vom Zeigefinger nach aussen. Dahinter die Leertaste: mit ihr geht das Tor auf. */
export const PROBE = [3, 6, 2, 7, 1, 8, 0, 9].map((f) => LAYOUT.heim[f]).join('') + ' ';
const GRUNDSATZ = satz('finger hin');
const englisch = SPRACHE.id === 'en';
const rand896 = LAYOUT.heim[9] === ';' ? (englisch ? 'semicolon' : 'Semikolon') : LAYOUT.heim[9].toUpperCase();
const grund896 = englisch
  ? 'Work outwards from F and J. Right little finger on ' + rand896 + '.'
  : 'Von F und J nach außen. Rechter kleiner Finger auf ' + rand896 + '.';
// Beide Seiten einer Messung müssen dieselbe Sprache haben. Ältere
// Stände enthalten nur die deutschen Seiten. Die Hand gehört dem Layout.
const gleicheSeiten = tr => (tr?.sprache ?? 'de') === SPRACHE.id;
const LERNTEMPO = 45; // Annahme fuer den Anfang mit neuen Fingern, Anschlaege je Minute
const MIN_ZEITEN = 6; // so viele Treffer mitten im Wort braucht ein Buchstabe fuer den Vergleich

export class Lernkern {
  /**
   * @param {{einheiten: import('./texte.js').Einheit[], klangwoerter: string[]}} vorrat aus laden.js
   * @param {{zustand?: any, jetzt?: number, start?: number, lernen?: number}} [o]
   *   zustand: frueheres zustand(), jetzt: Date.now(), start: Startwert fuer den Zufall, lernen: 0 schaltet die Anpassung ab (Vergleich)
   */
  constructor(vorrat, { zustand = null, jetzt = Date.now(), start = jetzt >>> 0, lernen = 1 } = {}) {
    this.vorrat = vorrat; this.los = zufall(start);
    this.anpassung = new Anpassung();
    this.auswahl = new Auswahl(vorrat.einheiten, { klangwoerter: vorrat.klangwoerter, zufall: this.los, lernen });
    this.stand = neuerStand(); this.eingestuft = null; this.verlauf = []; this.transfer = { folge: reihenfolge(this.los), seiten: {}, nr: 0 };
    /** 'lernt': zehn Finger, von der Grundreihe an. 'frei': alles offen. null: steht nach dem Soundcheck fest. @type {'lernt'|'frei'|null} */ this.weg = null;
    /** Was der andere Weg gelernt hat. Zwei Finger und zehn Finger sind zwei verschiedene Spieler, ihre Zeiten kommen nie zusammen. */ this.ruht = null;
    /** Tempo der letzten Zeilen auf dem Lernweg, daran faellt ein Rueckfall auf. */ this.eigen = null; /** So viele Zeilen lang gilt: Da sucht wieder jemand mit zwei Fingern. */ this.rueckfall = 0;
    /** Wie viel Hilfe jede Taste gerade braucht. */ this.griffe = this.#neueGriffe(); /** Kanalproben bisher. */ this.proben = 0; this.begruesst = false; /** Was dieser Spieler schon einmal gezeigt oder gesagt bekam, siehe kern/einfuehrung.js. @type {Set<string>} */ this.einmal = new Set(); this.beobachter = new Modell();
    this.ruhewoerter = new Ruhewoerter();
    this.vorbehalt = []; this.schnelleZeilen = 0;
    this.unten = new Set(); this.modifikatoren = new Set(); this.letzteTaste = null; this.umschalt = null; this.zuletzt = 0; this.mitschrift = null; this.messen = false;
    this.nachGross = null; this.spaet = false; this.aufGesehen = false;
    const gut = pruefeZustand(zustand);
    this.kurz = new Kurzvergleich(gleicheSeiten(gut?.tr) ? gut?.tr?.kurz : null);
    this.handlast = new Handlast(); this.paare = new Paarfolge(gut?.w?.paare);
    this.fingerruhe = new Fingerruhe();
    this.wortwechsel = new Wortwechsel(gut?.w?.ww, this.auswahl.einseitig);
    this.modell = new Modell(gut?.m); this.wiedersehen = new Wiedersehen(gut?.ws);
    if (gut) this.#lade(gut, jetzt);
    /** Laeuft, bis der Einstieg feststeht. */ this.check = this.eingestuft ? null : new Soundcheck(vorrat.einheiten);
    this.auswahl.waermeAuf(this.modell); this.auswahl.stelleEin(this.stand);
    /** Warum ein alter Zustand nicht uebernommen wurde, sonst null. */
    this.hinweis = zustand && !gut ? (englisch ? 'Could not read the saved progress. Starting fresh.' : 'Zustand unlesbar oder aus neuerer Fassung, neu begonnen') : null;
  }

  /** Naechste Zeile des Soundchecks oder null, wenn er vorbei oder nie noetig war. */
  soundcheckZeile() { return this.check?.naechste() ?? null; }
  get lernt() { return this.weg === 'lernt'; }
  /** Schreibt da gerade jemand wieder mit zwei Fingern? Nie ein Tadel, nur die Hilfe kommt zurueck und die Tasten bleiben etwas laenger dieselben. */
  get sucht() { return this.lernt && this.rueckfall > 0; }

  /** Wechselt zwischen Lernweg und offenem Spiel. Jeder Weg behaelt seine Stufe und seine Zeiten. @param {'lernt'|'frei'} weg @returns {boolean} ob sich etwas geaendert hat */
  stelleWeg(weg, gewaehlt = true) {
    if (weg === this.weg) return false;
    this.gewaehlt = gewaehlt; this.#aufloesen(); this.fingerruhe.leere();
    this.anpassung = new Anpassung();
    this.nachGross = null; this.spaet = false;
    this.wiedersehen.steht = null;
    const s = this.stand, neu = this.ruht ?? {};
    this.ruht = { m: this.modell.alsJSON(), ww: this.wortwechsel.alsJSON(), paare: this.paare.alsJSON(), fest: this.griffe.fest, leise: this.griffe.leise, stufe: s.stufe, seit: s.seitStufe, pegel: s.pegel };
    this.kurz = new Kurzvergleich(); this.handlast = new Handlast(); this.paare = new Paarfolge(neu.paare); this.wortwechsel = new Wortwechsel(neu.ww, this.auswahl.einseitig);
    this.modell = new Modell(neu.m, { tempo: weg === 'lernt' ? LERNTEMPO : undefined }); this._griffN = undefined;
    s.stufe = weg === 'frei' ? LETZTE : klemme(neu.stufe | 0, 0, LETZTE); s.seitStufe = neu.seit ?? 0; s.pegel = neu.pegel ?? (weg === 'lernt' ? 0.35 : 0.5); s.lernt = weg === 'lernt';
    this.eingestuft ??= { stufe: s.stufe, tempo: 0, genau: 0, art: 'wort' };
    this.weg = weg; this.eigen = null; this.rueckfall = 0; this.schnell = null; this.griffe = this.#neueGriffe(neu.fest, neu.leise); this.check = null; this.auswahl.stelleEin(s);
    return true;
  }

  /**
   * Die Kanalprobe am Tor: Jeder Finger zieht seinen Fader hoch, der Daumen macht auf. Beim ersten Mal jeder Finger einzeln, spaeter in echten Woertern,
   * und nur, solange die Grundreihe noch nicht sitzt. Wer sicher mit zehn Fingern schreibt, bekommt keine.
   * Vor allem anderen kommen F und J: Es geht erst weiter, wenn beide Zeigefinger dort liegen. mehr: Danach folgt noch eine Zeile der Probe. @returns {object[]|null}
   */
  probe() {
    if (this.weg === 'frei' || (this.lernt && this.grundreiheSitzt)) return null;
    const leer = { wirkungen: [], geschenkt: [], probe: true }; if (this.proben++ === 0) return [{ text: PROBE, hinweis: grund896, messen: this.weg === null, ...leer }];
    const u = this.auswahl.probe(this.stand, this.#anforderung()); return u ? [{ text: LAYOUT.fuehlbar.join(''), hinweis: GRUNDSATZ, mehr: true, ...leer }, { ...u, probe: true }] : [{ text: PROBE, hinweis: grund896, ...leer }];
  }
  get grundreiheSitzt() { return [...PROBE].every((z) => z === ' ' || LAYOUT.nurTor.includes(z) || (this.modell.anzahl(z) >= 14 && (this.griffe.sitzt(z) || this.#koennen(z) > 0.7))); }

  /** Der erste Satz hinter dem Tor, einmal im Leben. Wer schon als Lernender eingestuft ist, hat keinen Soundcheck mehr und bekommt ihn hier. */
  gruss() {
    if (!this.lernt || this.begruesst || this.stand.abend > 1) return null; this.begruesst = true;
    const z = this.vorrat.einheiten.find((e) => e.art === 'soundcheck' && e.name === 'leicht')?.zeilen[0]; if (!z) return null;
    const f = amStueck(z, zeichenBis(this.stand.stufe)); return { text: f.text, wirkungen: f.wirkungen, geschenkt: f.fehlt };
  }

  /** Dieselbe Zeile fuer die Tasten, die jetzt offen sind. */
  fasse(z) { const f = (z.moment || z.geschenkt ? amStueck : fasse)(z, zeichenBis(this.stand.stufe)); return { text: f.text, wirkungen: f.wirkungen, geschenkt: f.fehlt }; }

  /** Nach jeder gehoerten Zeile steht der Einstieg ein Stueck fester. */
  #stufeEin(e) {
    const c = this.check, s = this.stand; c.melde(e); this.begruesst = true;
    const a = c.auswertung(this.modell); s.stufe = LETZTE; s.pegel = a.pegel; s.seitStufe = 0; s.schonung = SCHONUNG; this.auswahl.stelleEin(s);
    if (!c.genug) return;
    this.eingestuft = { stufe: a.stufe, tempo: Math.round(a.tempo), genau: Math.round(a.genau * 1000) / 1000, art: a.art, griff: a.griff, sicher: a.sicher, rollt: a.rollt };
    if (a.art !== 'geuebt') { this.stelleWeg('lernt', false); return; }
    this.weg = 'frei'; this.check = null; // derselbe Spieler, nur der Name des Wegs steht jetzt fest
  }
  /** Wer schon in der Kanalprobe jede Taste einzeln sucht, braucht keinen Soundcheck mit allen Buchstaben. Der erste Druck zaehlt nicht, da wird noch gelesen. */
  #ausProbe() {
    const p = this.mitschrift.protokoll.filter((a) => a.ok && a.ms !== null).map((a) => a.ms).sort((a, b) => a - b); if (p.length < 6) return false;
    const mitte = p[p.length >> 1]; this.check.einlass = mitte;
    if (mitte < 950) return false;
    this.eingestuft = { stufe: 0, tempo: Math.round(60000 / mitte), genau: 1, art: 'neu' }; return this.stelleWeg('lernt', false);
  }
  /** War das vorschnell? Wer als neu galt und dann ueber viele Zeilen schnell, genau und mit zehn Fingern schreibt, konnte es schon. Nie bei jemandem, der den Weg selbst gewaehlt hat oder mit zwei Fingern kam. */
  #konnteEsSchon(e) {
    if (this.gewaehlt || this.eingestuft?.art !== 'neu' || this.stand.abend > 1 || this.beobachter.anschlaege < 260) return false;
    const g = this.beobachter.griff(); return e.tempo >= 120 && this.eigen?.tempo >= 120 && this.beobachter.genauGesamt >= 0.93 && g.sicherheit >= 0.5 && g.wert >= 0.8;
  }

  #anforderung() {
    return (this.lernhand || this.adaptiv) && this.auswahl.lernen && !this.check
      ? this.anpassung.aufgabe(this.modell, this.stand, this.lernhand) : null;
  }

  /** Naechste Einheit: aufbau und break als ganze Folge, alles andere eine Zeile (oder eine kurze Geschichte). */
  waehle(ctx) {
    const aufgabe = this.#anforderung();
    const lauf = ctx.moment === 'groove' && !aufgabe?.ruhig && this.laufMs >= 120000 && !this.check && !this.sucht && !this.stand.schonung;
    const ueben = this.lernt && ctx.moment === 'groove' && this.auswahl.lernen && this.paare.offen.length;
    const paar = ueben ? this.paare.faellig(ctx.vor) : null, spaeter = ueben ? this.paare.spaeter(ctx.vor) : null;
    const leichter = ctx.moment === 'groove' && !this.check && this.handlast.seite(ctx.vor?.leichter);
    const paarJetzt = paar && this.paare.jetzt(ctx.vor);
    const ruhewort = !leichter && !lauf && !this.check && !paarJetzt && this.ruhewoerter.wunsch(this, ctx);
    const wortwechsel = ctx.moment === 'groove' && this.auswahl.lernen && !this.check && !ctx.vor?.einsatzHand && this.wortwechsel;
    const frei = (ctx.moment === 'groove' || ctx.moment === 'drop') && !ctx.echt && !ctx.streng && !ctx.vorschlaege;
    const finger = frei && this.auswahl.lernen ? this.fingerruhe.nimm() : null;
    const nachAnkunft = frei && ctx.moment === 'groove' && (ctx.vor ?? this.mitschrift?.zeile)?.moment === 'ankommen';
    const u = this.auswahl.waehle({ ...ctx, aufgabe, nachAnkunft, lauf, paar, paarJetzt, spaeter, leichter, ruhewort, wortwechsel, finger,
      lernhand: !this.check && this.lernhand, lernzielNr: this.lernzielNr }, this.modell, this.stand);
    if (lauf && u?.zeilen.length >= 3) this.laufMs = 0;
    return u;
  }
  /** Der Satz nach einer Pause oder null, siehe wiedersehen.js. Zweimal wird nicht gesucht: Passt in diesem Raum keiner, bleibt es heute dabei. */
  wieder(ctx) {
    const w = this.wiedersehen; if (!w.steht || w.zuletzt === this.stand.abend) return null;
    // Die Gedächtnisprobe erst nach der Erholung, dann im vollen Wortlaut.
    const aufgabe = this.#anforderung();
    if (aufgabe?.fehler >= 2 || aufgabe?.erholung || aufgabe?.anfang) return null;
    const u = this.auswahl.wieder(ctx, this.stand, (t) => w.neuIn(t));
    if (u) w.zuletzt = this.stand.abend; else w.steht = null;
    return u;
  }
  /** Die Tasten, die zuletzt neu waren. Wer alle hat, bei dem sind es die beiden, die am schlechtesten sitzen. */
  get neueste() {
    const l = this.weg === 'frei' ? this.modell.schwaechste(2).filter((x) => x.schwaeche > 0.15).map((x) => x.taste)
      : this.lernt && this.stand.stufe > 0 ? STUFEN[this.stand.stufe] : [];
    return l.filter((k) => /^[\p{L}\d]$/u.test(k));
  }
  /** Eine Zeile mit Anlass oder null, siehe anlass.js. */
  anlass(ctx) { return this.auswahl.anlass(ctx, this.stand); }
  /** Die Folge zum Plattenwechsel oder null. @param {{raum:string, zeichen?:number}} ctx */
  uebergang(ctx) { return this.auswahl.uebergang(ctx, this.stand, this.tempo, this.#anforderung()); }
  /** Der Satz, der das Tor oeffnet. Am ersten Abend der leichteste, danach möglichst ein anderer. */
  einlass() { return this.auswahl.einlass(this.stand, this.#anforderung()); }

  /** Eine Zeile beginnt. @param {{messen?:boolean}} [o] messen: Nachtbuch, lernt nicht mit */
  beginne(zeile, { messen = !!zeile.messen } = {}) {
    this.nachGross = null; this.spaet = false; this.gehoben = false;
    if (!messen && !this.check) {
      this.wortwechsel.beginne(zeile);
      if (gewoehnlich(zeile)) this.modell.umschaltGroove(zeile);
    }
    if (!messen && zeile.ruhewort) this.ruhewoerter.beginne(this, zeile);
    this.messen = messen; this.zettel = this.lernt && !messen ? new Merkzettel(this.modell.gelegenheiten) : null; this.mitschrift = new Mitschrift(zeile, messen ? null : this.zettel ?? this.modell);
    const frei = !messen && !this.check && !zeile.probe && !zeile.klopfen && zeile.art !== 'soundcheck';
    this.anpassung.laufend(frei ? this.mitschrift.protokoll : null);
    if (this.modifikatoren.size === 2) this.mitschrift.beideUnten();
    return this.mitschrift;
  }

  /** Ereignis 'taste' aus kern/schreiben.js. @returns {'fest'|'wieder'|null} ob die Hilfe fuer diese Taste gerade geht oder wiederkommt */
  anschlag(e) {
    this.zuletzt = e.t;
    const spaet = this.#loslassen(e);
    // Nur aktiv geschriebene Zeit. Eine Pause trägt keine Sekunden bei.
    if (!this.messen && !e.geschenkt && Number.isFinite(e.t)) {
      const dt = e.t - this.laufVor;
      if (!e.richtig && !spaet) this.laufMs = 0;
      else if (e.richtig && e.erster && dt > 0 && dt < 3000) this.laufMs = (this.laufMs ?? 0) + dt;
      this.laufVor = e.richtig ? e.t : undefined;
    }
    // Ein neuer Griff mit Umschalt ist kein Nachhall des vorigen Fehlers. Nur die Mitschrift bekommt ihn so, auf dem Bus bleibt alles gleich.
    this.mitschrift?.anschlag(spaet && e.still ? { ...e, still: false } : e, this.umschalt);
    if (this.messen || !this.weg || e.geschenkt || (e.still && !e.richtig && !spaet)) return null;
    const p = this.mitschrift?.versuch;
    const ohneUmschalt = !e.richtig && !!umschaltFuer(e.soll) && tasteFuer(e.soll)?.klein === e.zeichen;
    if (!this.lernt) return this.griffe.hoere(schluessel(e.soll), e.richtig || spaet || ohneUmschalt, e.erster);
    // Bei einer Lücke steht erst mit der nächsten Taste fest, ob hier ein Versuch war.
    const k = schluessel(e.soll);
    const anfang = e.richtig && e.erster && !e.still && (e.pos === 0 || e.pos === this.mitschrift?.geschenkt.size);
    const meldung = p || anfang ? this.griffe.hoere(k, anfang || p.ok || spaet || !!p.nurUmschalt, true) : null;
    if (e.richtig && !anfang && !p?.ok) this.griffe.hoere(k, true, false);
    return meldung;
  }

  // Nur der erste Griff direkt danach. Auch wenn der vorige Buchstabe noch unten ist, entscheidet allein die Reihenfolge von Umschalt und Buchstabe.
  #loslassen(e) {
    const vor = this.nachGross; this.nachGross = null;
    if (e.richtig && e.soll === ' ') this.gehoben = false;
    if (this.messen || !this.mitschrift || e.geschenkt || !e.erster) return false;
    if (vor && e.pos === vor.pos && e.soll === vor.z) {
      if (e.richtig && !this.umschalt) this.modell.losgelassen(false);
      if (!e.richtig && this.umschalt === vor.seite && e.zeichen === tasteFuer(e.soll)?.gross && /^\p{Lu}$/u.test(e.zeichen)) {
        this.spaet = true; return this.aufGesehen; // bis zum ersten Loslassen bleibt die gewohnte Tastenhilfe
      }
    }
    if (e.richtig && !e.still && this.umschalt && /^\p{Lu}$/u.test(e.soll)) {
      this.modell.grossbuchstabe();
      const pos = e.pos + 1, z = this.mitschrift.zeile.text[pos];
      if (/^\p{Ll}$/u.test(z) && !this.mitschrift.zeile.geschenkt?.includes(pos)) {
        const heben = this.aufGesehen && this.modell.nochZeigen && !this.gehoben ? UMSCHALT[this.umschalt].finger : null;
        this.nachGross = { pos, z, seite: this.umschalt, heben };
        if (heben !== null) this.gehoben = true;
      }
    }
    return false;
  }

  /** Rohe Tasten fuer Umschaltseite, Loslassen und Ueberlappung. */
  tasteAb(code, t) {
    if (code === 'ShiftLeft' || code === 'ShiftRight') { this.nachGross = null; this.spaet = false; this.modifikatoren.add(code);
      if (this.modifikatoren.size === 2) this.mitschrift?.beideUnten();
      this.umschalt = code; return; }
    if (!tasteFuerCode(code)) return;
    if (!this.messen && this.letzteTaste && t - this.letzteTaste.t < 700) this.modell.ueberlappung(this.unten.has(this.letzteTaste.code));
    this.unten.add(code); this.letzteTaste = this.messen ? null : { code, t };
  }
  tasteAuf(code) {
    if (code === this.umschalt) {
      if (this.spaet) this.modell.losgelassen(true);
      const andere = code === 'ShiftLeft' ? 'ShiftRight' : 'ShiftLeft';
      if (!this.messen) this.aufGesehen = true;
      this.spaet = false; this.umschalt = this.modifikatoren.has(andere) ? andere : null;
    }
    if (this.modifikatoren.delete(code) && !this.modifikatoren.size) this.mitschrift?.beideOben();
    this.unten.delete(code);
  }
  pause() { this.fingerruhe.leere(); this.mitschrift?.pause(); this.laufVor = undefined; this.letzteTaste = null; }
  /** Fenster verloren: nichts gilt mehr als gedrueckt. */
  alleAuf() { this.pause(); this.unten.clear(); this.modifikatoren.clear(); this.umschalt = null; this.nachGross = null; this.spaet = false; }

  /** Welcher Finger ist dran, und wie deutlich soll man es zeigen (0 gar nicht, 1 klar)? @param {string|undefined} z schreiben.erwartet */
  hilfe(z) {
    const t = z ? tasteFuer(z) : null; if (!t) return null;
    const u = umschaltFuer(z), k = schluessel(z);
    const g = this.griffe, uk = u && (u === 'ShiftLeft' ? SL : SR), dabei = uk ? [k, uk] : [k];
    let s = this.sucht ? 1 : Math.max(...dabei.map((x) => g.staerke(x)));
    // Umschalt hat keinen eigenen Anschlag in Griffstand. Auch nach einem sicheren Griff darf die leise Hilfe kommen und wieder gehen.
    if (this.lernt && uk && !this.sucht) s = Math.max(g.staerke(k), this.#koennen(uk) >= SITZT ? 0 : Math.max(HALB, g.staerke(uk)));
    if (!this.lernt) { const gr = this.griffwert(); s = klemme(0.08 + 1.1 * this.modell.schwaeche(k), 0, 1); if (gr.sicherheit > 0.4 && gr.wert < 0.45) s = Math.max(s, 0.5); if (g.kommtWieder(k)) s = 1; }
    const heben = this.nachGross?.z === z ? this.nachGross.heben : null;
    return { zeichen: z, code: t.code, finger: t.finger, hand: t.hand, reihe: t.reihe, heim: HEIM[t.finger], umschalt: u, umschaltFinger: u ? UMSCHALT[u].finger : null, heben, lernt: this.lernt, neu: this.lernt ? this.sucht || dabei.some((x) => g.gross(x)) : s > 0.6, staerke: Math.round(s * 100) / 100 };
  }
  #neueGriffe(fest, leise) {
    const liste = (l) => Array.isArray(l) ? l.filter((k) => typeof k === 'string') : [];
    if (this.lernt) {
      // Bereits verdiente Hilfezustände aus dem alten Stand ohne erfundene Versuche mitnehmen.
      fest = liste(fest); leise = liste(leise);
      for (const k of this.modell.tasten.keys()) if (!this.modell.gelegenheiten.von(k) && k.length === 1) {
        const wert = this.#koennen(k);
        if (wert >= SITZT) fest.push(k); else if (wert >= .3) leise.push(k);
      }
    }
    return new Griffstand({ koennen: (k) => this.#koennen(k), fenster: (k) => this.lernt && this.modell.gelegenheiten.von(k), fest: liste(fest), leise: liste(leise) });
  }
  /** Wie sicher eine Taste sitzt, 0 bis 1. Es zaehlen die ersten Versuche und der eigene Takt mitten im Wort. */
  #koennen(k) {
    const f = this.lernt && this.modell.gelegenheiten.von(k);
    if (f) return f.wert;
    // Umschalt und ältere Spielstände haben nur den bisherigen Schätzwert.
    const m = this.modell, sicher = klemme((m.genau(k) - 0.86) / 0.08, 0, 1) * klemme((m.anzahl(k) - 6) / 18, 0, 1);
    if (k === SL || k === SR) return sicher * (1 - 0.6 * m.handUebung(k)); if (!sicher) return 0;
    // Wortanfaenge und lange Pausen liefern keine Zeit. Ohne ein paar echte Zeiten bleibt die leise Hilfe.
    if (/\p{L}/u.test(k) && m.tasten.get(k).k < MIN_ZEITEN) return Math.min(sicher, 0.5);
    // Die Mitte der anderen vertrauten Buchstaben: Eine einzelne Suche zieht den Takt nicht mit.
    const zeiten = [];
    for (const [z, v] of m.tasten) if (z !== k && v.k >= MIN_ZEITEN && m.genau(z) >= 0.92 && /\p{L}/u.test(z)) zeiten.push(m.zeitTaste(z));
    zeiten.sort((a, b) => a - b);
    const ms = m.zeitTaste(k), takt = zeiten[zeiten.length >> 1] ?? Math.exp(m.mu);
    // Ein Fuenftel mehr Zeit ist ganz normal. Erst am Rand der Messung (2,5 s) zaehlt die Zeit selbst.
    return sicher * klemme((1.6 - ms / takt) / 0.4, 0, 1) * klemme((2500 - ms) / 300, 0, 1);
  }
  #aufloesen(nurTreffer = false) {
    for (const z of this.vorbehalt) z.gib(this.modell, nurTreffer);
    this.vorbehalt.length = 0;
    if (!nurTreffer) { this.schnell = null; this.schnelleZeilen = 0; }
  }

  // Tempo allein verrät keinen Fingersatz. Im Zweifel zählen alle Zeiten zum Lernweg.
  /**
   * Ist jemand auf dem Lernweg wieder in zwei Finger gefallen? Umsteiger schreiben mit neuen Fingern weit langsamer als mit den alten: Springt das Tempo
   * ploetzlich hoch, ohne dass der Griff nach zehn Fingern aussieht, waren es die alten.
   */
  #zweiFinger(e) {
    const frueher = this.eingestuft?.art === 'suchend' ? this.eingestuft.tempo : 0, grenze = this.eigen?.n >= 3 ? Math.max(90, 1.7 * this.eigen.tempo) : Math.max(100, frueher ? 0.65 * frueher : 140);
    if (e.n >= 6 && e.tempo >= grenze) { // Nur die schnellen Zeilen zaehlen: Sehen sie nach zehn Fingern aus, ist da einfach jemand schneller geworden
      const m = this.schnell ??= new Modell(null, { tempo: e.tempo });
      this.zettel.uebertrage(m); this.schnelleZeilen++;
      const paare = Object.values(m.arten).reduce((n, a) => n + a[1], 0);
      if (this.schnelleZeilen < 3 || (paare < 30 && this.schnelleZeilen < 6)) return 'offen';
      const g = m.griff();
      if (paare >= 30 && g.wert < ZEHN && (g.hinweise.includes('handWandert') || g.hinweise.includes('folgenAufEinerHandLangsam'))) return 'sucht';
      this.eigen = { n: this.schnelleZeilen - 1, tempo: m.tempo };
    }
    if (e.tempo && e.n >= 6) this.eigen = this.eigen ? { n: this.eigen.n + 1, tempo: this.eigen.tempo + 0.25 * (e.tempo - this.eigen.tempo) } : { n: 1, tempo: e.tempo };
    return null;
  }
  /** Anschlaege je Minute, die gerade wirklich ankommen. Schreibt jemand wieder mit zwei Fingern, sind es die schnellen Zeilen und nicht das Tempo, das er mit zehn Fingern uebt. */
  get tempo() { return this.rueckfall > 0 && this.schnell?.anschlaege >= 20 ? this.schnell.tempo : this.modell.tempo; }
  /** Dasselbe fuer die Laenge der Stuecke. Ein kurzer Rueckfall zaehlt nicht: Danach geht es langsam weiter, und ein langes Stueck waeren acht Minuten ohne Drop. */
  get stuecktempo() { return this.schnell?.anschlaege >= 600 ? this.tempo : this.modell.tempo; }
  griffwert() { return (this._griffN === this.modell.anschlaege ? this._griff : (this._griffN = this.modell.anschlaege, this._griff = this.modell.griff())); }

  /** Zeile abschliessen: Pegel nachfuehren, vielleicht neue Zeichen oeffnen. */
  beendeZeile() {
    this.anpassung.laufend(null);
    const original = this.mitschrift.zeile;
    const e = this.mitschrift.ergebnis();
    if (this.messen) {
      if (this.check && original.probe) this.#ausProbe();
      if (this.lernt && original.gruppe != null) this.kurz.fertig(original, this.mitschrift.protokoll, this.stand);
      return { ...e, neu: null };
    }
    if (this.check) { this.#stufeEin(e); return { ...e, neu: null }; }
    if (this.lernt && !this.zettel) return { ...e, neu: null }; // Mitten in der Zeile auf den Lernweg gewechselt (in der Pause "lernen" getippt): Sie begann auf dem anderen Weg und zaehlt hier nicht
    const { zeile, protokoll } = this.mitschrift;
    if (!zeile.probe && !zeile.klopfen && zeile.art !== 'soundcheck') {
      this.anpassung.zeile(protokoll);
      if (this.lernt) {
        this.paare.zeile(original.text, protokoll);
        if (!this.transfer.seiten.vorher) this.kurz.geuebt(e.n, this.stand, this.modell, this.auswahl.nachId);
      }
      this.fingerruhe.fertig(original, this.mitschrift.geschenkt);
      this.modell.umschaltZeile(original, protokoll);
      this.wortwechsel.fertig(original, protokoll);
      this.handlast.zeile(protokoll, this.modell, zeile.leichter);
    }
    if (zeile.wieder) this.wiedersehen.fertig(zeile.text, protokoll);
    this.wiedersehen.geuebt(zeile.text, this.neueste, zeile.geschenkt);
    const s = this.stand; s.schonung = Math.max(0, s.schonung - e.n); let dabei = e.n; // zaehlt als Uebung
    if (this.lernt) {
      const alt = this.zettel.liste.slice(); for (const [was, x] of alt) if (was === 'anschlag') this.beobachter.anschlag(x);
      const art = this.#zweiFinger(e);
      if (art === 'offen') { this.vorbehalt.push(this.zettel); this.zettel = null; }
      else {
        const sucht = art === 'sucht';
        this.#aufloesen(sucht); this.zettel.gib(this.modell, sucht);
        this.rueckfall = sucht ? 3 : Math.max(0, this.rueckfall - 1);
        if (this.rueckfall) dabei = e.n / (sucht ? 3 : 2);
      }
      if (!original.grundkurs && this.#konnteEsSchon(e)) { this.#aufloesen(); this.weg = 'frei'; s.stufe = LETZTE; s.seitStufe = 0; s.lernt = false; this.auswahl.stelleEin(s); return { ...e, neu: null }; }
    }
    if (e.n >= 5) { // Der Pegel gleitet dahin, wo die Genauigkeit um 95 Prozent liegt. Runter schneller als rauf.
      const hin = klemme(0.5 + 10 * (e.genau - 0.95), 0, 1);
      s.pegel += (hin - s.pegel) * (hin < s.pegel ? 0.12 : 0.06) * Math.min(1, e.n / 25);
    }
    // Die Vorübung trainiert die Tasten. Erst selbst geschriebene Wörter
    // im Spiel zählen zur nächsten Buchstabengruppe.
    if (!original.grundkurs) s.seitStufe += dabei;
    let neu = null;
    // Wer mit zwei Fingern sucht, bleibt laenger bei seinen Tasten, aber nie fuer immer: 600 gezaehlte sind 1800 geschriebene, bei 180 je Minute zehn Minuten
    if (!original.grundkurs && (this.sucht ? s.stufe < LETZTE && s.seitStufe > 600 : (this.lernt ? darfWeiterLernt : darfWeiter)(this.modell, s.stufe, s.seitStufe))) { s.stufe++; s.seitStufe = 0; s.neuAb = s.zeilen; neu = [...new Set(STUFEN[s.stufe].map((z) => (z === SL || z === SR ? (englisch ? 'Shift' : 'Umschalt') : z)))]; }
    const v = this.verlauf.at(-1);
    if (v && v[0] < 400) { const g = v[0] + e.n; v[2] += (e.genau - v[2]) * (e.n / g); if (e.tempo) v[1] += (e.tempo - v[1]) * (e.n / g); v[0] = g; }
    else this.verlauf.push([e.n, e.tempo ?? this.modell.tempo, e.genau]);
    if (this.verlauf.length > 200) this.verlauf.shift();
    return { ...e, neu };
  }

  /** Nachtbuch. wann: 'vorher' oder 'nachher'. Gibt die Zeilen, die getippt werden sollen. */
  nachtbuch(wann, neu = false) { const name = this.transfer.folge[wann === 'vorher' ? 0 : 1]; return { name, zeilen: seite(name, this.transfer.tempo ??= this.modell.tempo, neu).map((text) => ({ text, wirkungen: [], geschenkt: [] })) }; }
  /** @param {import('./mitschrift.js').Eintrag[][]} protokolle je Zeile */
  nachtbuchFertig(wann, protokolle) {
    this.transfer.seiten[wann] = auswerten(protokolle);
    const { vorher, nachher } = this.transfer.seiten;
    this.transfer.vergleich = vorher && nachher ? vergleiche(vorher, nachher, this.los) : null;
    return this.transfer.vergleich;
  }

  /** Beginnt eine neue Nacht: Zeilen von heute werden zu Zeilen von frueher. */
  neueNacht(stunden = 0) {
    this.anpassung = new Anpassung();
    this.ruhewoerter = new Ruhewoerter(); this.wortwechsel.platte(); this.fingerruhe.leere();
    this.#aufloesen(); this.rueckfall = 0; this.handlast = new Handlast(); this.kurz = new Kurzvergleich();
    this.laufMs = 0; this.laufVor = undefined;
    const s = this.stand, alt = neuerStand(); this.wiedersehen.neuerAbend({ abend: s.abend + 1, stunden, zeichen: this.neueste, modell: this.modell });
    for (const id of s.gesehen) s.frueher.set(id, s.abend);
    // Die kurze Begrüßung soll sich zwölf Abende lang nicht wiederholen.
    const tore = new Set(this.auswahl.tore.map(t => t.id))
    for (const [id, a] of s.frueher) if (s.abend - a > (tore.has(id) ? 11 : 5)) s.frueher.delete(id);
    Object.assign(s, { ...alt, stufe: s.stufe, seitStufe: s.seitStufe, pegel: s.pegel, lernt: s.lernt, frueher: s.frueher, abend: s.abend + 1 });
    const nr = (this.transfer.nr ?? 0) + (this.transfer.tempo === undefined ? 0 : 1); // nur ein Abend, an dem gemessen wurde, verbraucht sein Paar
    this.transfer = { folge: reihenfolge(this.los, nr), seiten: {}, nr };
  }

  /** Zeichen, die schon offen sind, fuer Takt und Tastenkarte. */
  offeneZeichen() { return zeichenBis(this.stand.stufe); }
  /** Eine Note aus dem Takt-Modus: Gelernt wird nur, ob die Taste stimmte. Das Tempo gab die Musik vor, es sagt nichts ueber das Schreiben. */
  takt({ soll, richtig }) { this.modell.anschlag({ soll, vor: null, ms: null, richtig, erfasst: true }); this.stand.seitStufe += 0.5; }

  /** Kurzer Ueberblick, etwa fuer das Nachtbuch oder die Fehlersuche. */
  bericht() {
    const m = this.modell;
    return { anschlaege: m.anschlaege, tempo: Math.round(m.tempo), genau: m.genauGesamt, rollanteil: m.rollanteil, stufe: this.stand.stufe, pegel: this.stand.pegel,
      offen: [...zeichenBis(this.stand.stufe)].length, schwach: m.schwaechste(6), griff: m.griff(), zeilen: this.stand.zeilen, eingestuft: this.eingestuft, weg: this.weg, sucht: this.sucht, verlauf: this.verlauf };
  }

  /** JSON-faehiger Zustand, unter 40 KB. Nach jeder Folge speichern reicht. */
  zustand(jetzt = Date.now(), abgabe = false) {
    const s = this.stand, naechte = {};
    let m = this.modell, dazu = 0;
    const offen = abgabe && this.lernt && this.zettel?.liste.length;
    if (offen || this.vorbehalt.length) {
      m = new Modell(m.alsJSON());
      for (const z of this.vorbehalt) z.uebertrage(m);
      const n = m.anschlaege;
      if (offen) this.zettel.uebertrage(m, this.sucht);
      dazu = this.mitschrift?.zeile?.grundkurs ? 0 : m.anschlaege - n; // fertige Zeilen stehen schon in seitStufe
    }
    for (const [id, a] of s.frueher) (naechte[a] ??= []).push(id);
    return { v: VERSION, zeit: jetzt, m: m.alsJSON(), e: this.eingestuft, w: { weg: this.weg, ww: this.wortwechsel.alsJSON(), paare: this.paare.alsJSON(), gewaehlt: !!this.gewaehlt, ruht: this.ruht, eigen: this.eigen, proben: this.proben, gruss: this.begruesst, fest: this.griffe.fest, leise: this.griffe.leise, einmal: [...this.einmal] },
      s: { stufe: s.stufe, seit: s.seitStufe + dazu, pegel: Math.round(s.pegel * 1000) / 1000, abend: s.abend, zeilen: s.zeilen },
      heute: [...s.gesehen].join(' '), frueher: Object.fromEntries(Object.entries(naechte).map(([a, l]) => [a, l.join(' ')])),
      ws: this.wiedersehen.alsJSON(), tr: { ...this.transfer, ...(englisch && { sprache: 'en' }), kurz: this.kurz.alsJSON() ?? null }, vl: this.verlauf.map((v) => [v[0], Math.round(v[1]), Math.round(v[2] * 1000) / 1000]) };
  }

  #lade(o, jetzt) {
    const s = this.stand, q = o.s, id = (t) => (typeof t === 'string' ? t.split(' ').filter(Boolean) : []);
    s.stufe = klemme(q.stufe | 0, 0, LETZTE); s.seitStufe = Number(q.seit) || 0; s.pegel = klemme(Number(q.pegel) || 0.5, 0, 1); s.abend = Math.max(1, q.abend | 0);
    s.zeilen = q.zeilen | 0;
    for (const i of id(o.heute)) s.gesehen.add(i);
    for (const [a, l] of Object.entries(o.frueher ?? {})) for (const i of id(l)) s.frueher.set(i, Number(a));
    this.eingestuft = o.e ?? null; this.verlauf = Array.isArray(o.vl) ? o.vl.filter(Array.isArray) : [];
    // Der Lernweg kam am 25.12.2026 dazu. Wer davor ohne sichtbare zehn Finger eingestuft wurde, beginnt ihn jetzt, mit eigenem Modell und bei der Grundreihe
    const w = o.w; if (w && typeof w === 'object') { this.weg = ['lernt', 'frei'].includes(w.weg) ? w.weg : null; this.ruht = w.ruht?.m ? w.ruht : null; this.eigen = w.eigen?.tempo > 0 ? w.eigen : null; this.proben = w.proben | 0; this.begruesst = !!w.gruss; s.lernt = this.lernt; this.griffe = this.#neueGriffe(w.fest, w.leise); if (Array.isArray(w.einmal)) this.einmal = new Set(w.einmal.filter((x) => typeof x === 'string')); }
    else if (this.eingestuft) { this.weg = 'frei'; if (this.eingestuft.art !== 'geuebt') { this.auswahl.stelleEin(s); this.stelleWeg('lernt', false); } }
    // Alte Stände unterscheiden die feste Wahl noch nicht von der ersten Einstufung.
    this.gewaehlt = w?.gewaehlt === true || this.eingestuft?.art === 'wort' || (w?.gewaehlt === undefined && w?.weg === 'lernt' && this.eingestuft?.art === 'neu');
    if (gleicheSeiten(o.tr) && Array.isArray(o.tr?.folge) && o.tr.folge.length === 2 && o.tr.folge.every(n => Object.hasOwn(SEITEN, n))) {
      this.transfer = { ...o.tr, seiten: o.tr.seiten ?? {} };
      const { vorher, nachher } = this.transfer.seiten;
      if (!this.transfer.vergleich && [vorher, nachher].every(s => Array.isArray(s?.worte) && s.worte.length && s.worte.every(Array.isArray)))
        this.transfer.vergleich = vergleiche(vorher, nachher, zufall(this.transfer.nr ?? 0));
    }
    if (!Number.isFinite(o.zeit)) this.neueNacht(); else if (jetzt - o.zeit > NACHTPAUSE) this.neueNacht((jetzt - o.zeit) / 36e5);
  }
}

/** Prueft und hebt aeltere Fassungen an. null, wenn nichts zu retten ist. Wirft nie. */
export function pruefeZustand(o) {
  if (!o || typeof o !== 'object' || !o.m || !o.s || !Number.isInteger(o.v) || o.v > VERSION) return null;
  return o; // Fassung 1 ist die erste. Spaetere Fassungen heben hier an.
}
