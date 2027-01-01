// Verbindet den Lernkern mit dem Spiel: liefert der Regie Zeilen und Folgen, hoert die Anschlaege auf dem Bus mit.
// Vor der Regie erzeugen. Die Regie bekommt dieses Objekt als texte.
import { tasteFuer } from './tastatur.js';
import { Anlass } from './anlass.js';
import { kuerzer, SEKUNDEN, ganzBis } from './kuerzer.js';

const MOMENT = { ankommen: 'ankommen', rollen: 'drop', drop: 'drop', ausklang: 'ausklang' };

/** Höchstens so viele Messsätze am Stück, danach gehört eine Zeile wieder dem Raum. Drei nacheinander fühlen sich wie eine Übung an. */ const MESS_AM_STUECK = 2;

export class Anschluss {
  /**
   * @param {{bus:{hoere:Function, sende:Function}, schreiben:any, kern:import('./lernen.js').Lernkern, spaeter?:(f:()=>void)=>void}} o
   *   spaeter: fuehrt etwas nach dem laufenden Ereignis aus, muss nach dem Tastendruck laufen, nicht mitten darin
   */
  constructor({ bus, schreiben, kern, spaeter = (f) => queueMicrotask(f) /* nackt uebergeben wirft Chrome Illegal invocation, Node nicht */ }) {
    Object.assign(this, { bus, schreiben, kern, spaeter });
    /** 0 Beginn der Nacht, 1 Ende. Das Spiel fuehrt nach, das Laecheln wartet auf 0.66. */ this.nacht = 0;
    /** Anteil der Zeit in diesem Raum, 0 bis 1. Das Spiel fuehrt nach (nacht.anteil). Zeilen ueber Sonne, Himmel und Dunkelheit richten sich danach, ohne Uhr bleiben sie weg. @type {number|undefined} */ this.imRaum = undefined;
    /** Wie hell es draussen gerade ist: 'tag', 'daemmerung', 'nacht' oder 'morgengrauen'. Das Spiel fuehrt nach. Ohne Angabe bleiben Zeilen weg, die eine Tageszeit nennen. @type {string|undefined} */ this.tageszeit = undefined; /** Die Nacht hat mehr als diesen einen Raum. Sonst bleiben Zeilen mit @durch weg. */ this.durch = false;
    /** Der Drop war eben, die naechste Zeile gehoert ihm. */ this.nachDrop = false; /** So viele Zeilen erzaehlen nach einem Tuer-Drop erst einmal vom neuen Raum. */ this.tuer = 0;
    /** Anschlaege je Minute, nach denen sich die Laenge der Zeilen richtet. Das Spiel darf eine bessere Quelle einsetzen. */ this.tempo = () => kern.tempo;
    this.moment = null; this.aktuell = null; this.ausgegeben = []; this.wartend = []; /** Im Drop schon als Vorschau geholt, gilt im Rollen weiter. */ this.gleich = []; this.buch = null; /** So viele Messsätze kamen direkt hintereinander. */ this.messFolge = 0;
    /** Lob, Ansagen, Komplimente. Das Spiel setzt anlass.lage. */ this.anlass = new Anlass({ bus, kern });
    bus.hoere('zeile-neu', (z) => this.#neu(z));
    bus.hoere('stueck', () => kern.wortwechsel?.platte());
    bus.hoere('raum', () => kern.wortwechsel?.platte());
    bus.hoere('pause', () => kern.pause?.());
    bus.hoere('taste', (e) => { const g = kern.anschlag(e); if (g) bus.sende(`taste-${g}`, { zeichen: e.soll }); if (!e.richtig && !e.still) this.#nehmeLobZurueck(); if (e.richtig && !e.geschenkt && this.aktuell?.geschenkt?.includes(e.pos + 1)) this.#schenke(); });
    bus.hoere('zeile', () => this.#ende());
    // Vorgemerktes geht nicht verloren. Was die Regie als Vorschau behaelt (e.behalten, dasselbe Objekt), bleibt bei ihr und kommt nicht noch einmal.
    bus.hoere('moment', (e) => { this.moment = e.nach; if (e.nach === 'drop') { if (kern.lernt && kern.ruhewoerter) kern.ruhewoerter.drop = true; this.nachDrop = true; this.tuer = e.neuerRaum ? (kern.modell.tempo < 110 ? 1 : 2) : 0; if (e.neuerRaum && this.imRaum !== undefined) this.imRaum = 0; } const l = [...this.gleich.splice(0), ...this.ausgegeben.splice(0)], rollt = (z) => e.nach === 'rollen' && (z.tuer || z.moment === 'drop');
      this.ausgegeben.push(...l.filter((z) => z === e.behalten)); this.gleich.push(...l.filter((z) => z !== e.behalten && rollt(z))); this.wartend.unshift(...l.filter((z) => z !== e.behalten && !rollt(z) && z.einzeln)); });
  }

  /** Der kurze Satz vor dem Tor. */
  einlass() { if (this.kurs?.an) return [this.kurs.zeile('einlass', true)]; const p = this.kern.probe(); return p ? p.map((z) => this.#merke({ ...z, einzeln: false })) : this.kern.einlass(); }

  /** Wechselt den Weg mitten im Abend, etwa durch ein Wort in der Pause. Was fuer den alten vorgemerkt war, faellt weg. */
  stelleWeg(weg) {
    const aus = weg === 'frei' && this.kurs?.an;
    if (aus) this.kurs.beenden();
    if (!this.kern.stelleWeg(weg) && !aus) return false;
    this.#neuerWeg('wort'); return true;
  }
  #neuerWeg(grund) { this.wartend.length = this.gleich.length = this.ausgegeben.length = 0; this.buch = null; this.bus.sende('lernweg', { lernt: this.kern.lernt, grund }); }

  /**
   * Eine Zeile fuer die Regie. Am ersten Abend kommen hier zuerst die Zeilen des Soundchecks, die Regie merkt davon nichts.
   * @param {{raum:string, art:string, nacht?:number, tempo?:number, bpm?:number}} o
   */
  zeile({ raum, art, nacht = this.nacht, tempo = this.tempo(), bpm, zeichen, paarPlatz }) {
    const erste = this.ankunft;
    if (erste) this.ankunft = null; // Nur die erste Anfrage, auch wenn eine Messung Vorrang hat.
    if (this.kurs?.an) return this.kurs.zeile(art);
    const griff = this.griff = { tempo, bpm, zeichen, paarPlatz, ganzBis: ganzBis(this.tempo()), vor: this.ausgegeben.at(-1), kuerze: (z) => this.#kuerze(z, moment === 'groove') };
    const moment = MOMENT[art] ?? MOMENT[this.moment] ?? 'groove', mit = (u) => this.#merke({ ...this.#zeilen(u, raum, moment)[0], einzeln: false, anlass: u.name }); // einzeln false: Was nicht gleich drankommt, stimmt spaeter nicht mehr
    if (moment === 'groove' || moment === 'ankommen') {
      const a = this.anlass.sofort({ raum, moment: 'groove', imRaum: this.imRaum, tageszeit: this.tageszeit, durch: this.durch }); if (a) return mit(a);
      const w = moment === 'groove' && this.kern.wieder({ raum, moment, tempo, bpm, zeichen: (this.tempo() / 60) * SEKUNDEN * 1.6, imRaum: this.imRaum, tageszeit: this.tageszeit, durch: this.durch }); if (w) return this.#merke({ ...this.#zeilen(w, raum, moment, true)[0], wieder: true });
      const i = this.wartend.findIndex((z) => (z.art !== 'nachtbuch' || this.messFolge < MESS_AM_STUECK) && (!z.raum || (z.raum === raum && z.moment === moment)));
      if (i >= 0) return this.#merke(this.wartend.splice(i, 1)[0]);
      const c = this.kern.soundcheckZeile() ?? this.kern.gruss(); if (c) return this.#merke({ ...c, art: 'soundcheck', moment });
      if (erste && art === 'ankommen') {
        const text = erste(this, raum, Math.min(griff.ganzBis, ganzBis(tempo), zeichen ?? Infinity));
        if (text) return this.#merke({ text, raum, moment, art: 'zeile', wirkungen: [], geschenkt: [], einzeln: false });
      }
    }
    if (moment === 'ausklang') { const i = this.wartend.findIndex((z) => z.raum === raum && z.moment === moment); if (i >= 0) return this.#merke(this.wartend.splice(i, 1)[0]); } // auch der Abschied sagt seinen Satz zu Ende
    if (moment === 'drop' && this.gleich.length) return this.#merke(this.gleich.shift());
    // Hinter der Tuer schaut man sich erst um: ein, zwei Zeilen aus [ankommen] des neuen Raums, danach gehoert die naechste dem Drop.
    if (moment === 'drop' && this.tuer > 0) {
      this.tuer--; const a = this.kern.waehle({ raum, moment: 'ankommen', nacht, imRaum: this.imRaum, tageszeit: this.tageszeit, durch: this.durch, echt: true, streng: true, ...griff });
      if (a) return this.#merke({ ...this.#zeilen(a, raum, 'groove')[0], tuer: true }); // als Groove vorgemerkt: unterbrochen kommt sie dort noch einmal
      this.tuer = 0;
    }
    const echt = moment === 'drop' && this.nachDrop; if (echt) this.nachDrop = false; // die erste Zeile nach dem Drop ist fuer ihn geschrieben
    if (!echt && moment === 'drop') {
      const i = this.wartend.findIndex(z => z.pult && z.raum === raum);
      if (i >= 0) return this.#merke(this.wartend.splice(i, 1)[0]);
    }
    if (!echt && art === 'rollen' && this.moment === 'rollen') {
      const z = this.plattensatz?.(raum); if (z) return this.#merke(z);
    }
    const a = !echt && this.anlass.imFluss({ raum, art, imRaum: this.imRaum, tageszeit: this.tageszeit, durch: this.durch }); if (a) return mit(a);
    if (art === 'groove' && moment === 'groove' && !this.buch && this.kern.lernt && this.kern.kurz?.stufe != null &&
        !this.ausgegeben.some((z) => z.gruppe != null) && !(this.aktuell?.gruppe != null && !this.schreiben.fertig) &&
        this.kurzErlaubt?.() && !this.kern.handlast.seite() && !this.kern.paare.jetzt(griff.vor)) {
      const z = this.kern.kurz.zeile(nacht);
      if (z) return this.#merke({ ...z, raum, moment });
    }
    const erster741 = this.ortstimme741 && art === 'groove' && moment === 'groove' && raum !== 'weg'
    if (erster741) this.ortstimme741 = false
    const ortstimme741 = erster741 && !this.buch && !this.kern.check && !this.kern.messen &&
      !this.kern.sucht && this.kern.weg === 'frei'
    const u = this.kern.waehle({ raum, moment, nacht, imRaum: this.imRaum, tageszeit: this.tageszeit, durch: this.durch, echt, ...griff, ortstimme741 }), l = this.#zeilen(u, raum, moment);
    if (moment === 'ausklang') {
      // Auch die mittleren Zeilen kennen den Rest. Die letzte Phrase kann
      // beginnen, während die Hand in Zeile zwei einer Geschichte steht.
      let rest = 0
      for (let i = l.length - 1; i > 0; i--) {
        l[i].fortsetzung = l[0]
        if (rest) l[i].danach = rest
        rest += l[i].text.length
      }
    }
    this.wartend.unshift(...l.slice(1)); // Geschichte: der Rest kommt als Naechstes
    if (l.length > 1) l[0].danach = l.slice(1).reduce((n, z) => n + z.text.length, 0); // so viel gehoert noch dazu, der Abschied faengt nichts an, was er nicht zu Ende sagen kann
    return this.#merke(l[0]);
  }

  /**
   * Eine ganze Folge. Die Laenge richtet sich nach dem Tempo des Spielers (Aufbau um 35 Sekunden), zeichen ist eine Obergrenze.
   * gipfel: true beim letzten grossen Stueck eines Raums, dann kommen die Folgen [aufbau Gipfel ...]. false haelt sie dafuer zurueck, ohne Angabe laufen sie mit.
   * art 'uebergang': der Griff zum Plattenwechsel, endet auf {tausch:...}. Die laengste Folge bis zeichen, die heute noch nicht dran war, oder [].
   * vorschlaege: Schon gepruefte Folgen. Erst merke(zeilen) zaehlt den gekuerzten Aufbau.
   * @param {{raum:string, art:'aufbau'|'break'|'uebergang', zeichen?:number, nacht?:number, gipfel?:boolean, kurz?:boolean, vorschlaege?:Set<string>}} o
   */
  folge({ raum, art, zeichen, gipfel, kurz, vorschlaege, nacht = this.nacht }) {
    if (this.kurs?.an) return this.kurs.folge(art);
    if (art === 'uebergang') { const u = this.kern.uebergang({ raum, zeichen, imRaum: this.imRaum, tageszeit: this.tageszeit, durch: this.durch }); return u ? this.#zeilen(u, raum, art) : []; }
    const u = this.kern.waehle({ raum, moment: art, nacht, imRaum: this.imRaum, tageszeit: this.tageszeit, durch: this.durch, zeichen, gipfel, kurz, vorschlaege });
    if (!u) return [];
    const l = this.#zeilen(u, raum, art);
    if (u.kurz) l.kurz = this.#zeilen({ ...u, zeilen: u.kurz }, raum, art);
    if (u.merke) l.merke = u.merke;
    if (u.ersatzFuer) l.ersatzFuer = u.ersatzFuer;
    return l;
  }

  /**
   * Nachtbuch: legt eine Seite in den Fluss der naechsten Groove-Zeilen, nie mehr als zwei Saetze am Stueck. Danach kommt das Ereignis 'nachtbuch' {wann, vergleich}.
   * vergleich steht erst nach der zweiten Seite fest, vorher null. @param {'vorher'|'nachher'} wann
   */
  nachtbuch(wann, neu = false) {
    if (this.kurs?.an) return;
    const l = this.kern.nachtbuch(wann, neu).zeilen.map(z => ({ ...z, art: 'nachtbuch', messen: true, einzeln: true }));
    this.buch = { wann, offen: new Set(l), protokolle: [] };
    this.wartend.unshift(...l);
  }

  streicheAntwort(frage) { this.wartend = this.wartend.filter(z => z.fortsetzung !== frage); }

  unterbrichMessung() {
    if (!this.buch) return false;
    this.buch = null; this.messFolge = 0;
    for (const k of ['wartend', 'gleich', 'ausgegeben']) this[k] = this[k].filter(z => z.art !== 'nachtbuch');
    return true;
  }

  /** Ein Lob fuer eine Strecke ohne Fehler steht schon grau darunter, und dann kommt doch einer: Aus dem Lob wird eine gewoehnliche Zeile. */
  #nehmeLobZurueck() {
    const z = this.ausgegeben.find((x) => x.anlass === 'zeile' || x.anlass === 'gut'); if (!z) return;
    const [neu, ...mehr] = this.#zeilen(this.kern.waehle({ raum: z.raum, moment: z.moment, nacht: this.nacht, imRaum: this.imRaum, tageszeit: this.tageszeit, durch: this.durch, ...this.griff }), z.raum, z.moment); this.wartend.unshift(...mehr); Object.assign(z, neu, { anlass: undefined });
  }

  /** ganz: Diesen Satz schreibt die Hand allein, er ist schon kurz genug gewaehlt. */
  #zeilen(u, raum, moment, ganz = false) { return u.zeilen.map((z) => ({ ...(ganz ? z : this.#kuerze(z, moment === 'groove')), ...(u.leichter ? { leichter: u.leichter } : {}), raum, moment, art: u.art, name: u.name, wer: u.wer, quelle: u.quelle, einzeln: moment === 'groove' || moment === 'ankommen' })); }
  #kuerze(z, groove = false) {
    const k = this.kern, paar = groove && k.lernt && k.auswahl.lernen ? (ab) => k.modell.schwaecheFolge(ab) : null;
    return kuerzer(z, this.tempo(), (c) => k.modell.schwaeche(c.toLowerCase()), paar);
  }
  #merke(z) { z.einzeln ??= true; this.messFolge = z.art === 'nachtbuch' ? this.messFolge + 1 : 0; this.ausgegeben.push(z); return z; }

  #neu(z) {
    this.aktuell = z; const i = this.ausgegeben.indexOf(z); if (i >= 0) this.ausgegeben.splice(i, 1);
    const j = this.wartend.indexOf(z); if (j >= 0) this.wartend.splice(j, 1); // geliehen, waehrend sie schon wieder vorgemerkt war: sonst kaeme derselbe Satz spaeter noch einmal
    this.kern.beginne(z, { messen: !!z.messen });
    if (z.geschenkt?.includes(0)) this.#schenke();
  }
  tasteFuerFortsetzung(c) { return tasteFuer(c); }
  holeGeschenkNach() { this.#schenke(); }
  /** Buchstaben, die noch nicht dran waren, spielt die Nacht. */
  #schenke() {
    const z = this.aktuell;
    this.spaeter(() => {
      const s = this.schreiben;
      while (s.zeile === z && !s.fertig && z.geschenkt.includes(s.pos)) { const t = tasteFuer(s.erwartet); s.tippe(s.erwartet, this.kern.zuletzt, { geschenkt: true, code: t?.code, finger: t?.finger, hand: t && t.finger < 5 ? 'l' : 'r' }); }
    });
  }
  #ende() {
    const weg = this.kern.weg, e = this.kern.beendeZeile(), b = this.buch; if (this.kern.weg !== weg) this.#neuerWeg('einstufung');
    if (e.neu) this.bus.sende('zeichen-neu', { zeichen: e.neu });
    if (b?.offen.delete(this.aktuell)) { // die Klopfzeile trägt auch messen, gehört aber nicht zur Seite
      b.protokolle.push(this.kern.mitschrift.protokoll); if (!b.offen.size) { this.buch = null; this.bus.sende('nachtbuch', { wann: b.wann, vergleich: this.kern.nachtbuchFertig(b.wann, b.protokolle) }); } }
  }

  /** Eigene Ohren fuer Umschaltseite und Ueberlappung, das kann Schreiben nicht wissen. @param {EventTarget} ziel */
  horche(ziel, schreibt = () => true) {
    ziel.addEventListener('keydown', (e) => { if (e.code === 'Escape') this.kern.pause?.(); else if (!e.repeat && schreibt()) this.kern.tasteAb(e.code, e.timeStamp); }, { capture: true });
    ziel.addEventListener('keyup', (e) => this.kern.tasteAuf(e.code), { capture: true });
    ziel.addEventListener('blur', () => this.kern.alleAuf());
  }
}
