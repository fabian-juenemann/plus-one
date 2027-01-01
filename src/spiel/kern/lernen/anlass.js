// Zeilen, die einen Anlass brauchen: nach einem guten Moment, vor der naechsten Platte, ueber jemanden, der gerade vorn steht.
// Lob gibt es nur bei guter Leistung, gemessen
// am eigenen Koennen und nie nach etwas Holprigem. Fehlt es, faellt kein Wort darueber. Ansagen nennen nur, was wirklich als Naechstes kommt.
import { glaette, tasteFuer } from './tastatur.js';
import { SPRACHE } from '../../sprachen/aktiv.js';

/** So viele Zeilen liegen mindestens zwischen zwei Lobzeilen aus dem Fluss und zwischen zwei Komplimenten. */
const ABSTAND = { zeile: 12, outfit: 8 };
const STIMMEN = SPRACHE.id === 'en'
  ? ['Front left: “Right on time.”', 'By the decks: “I’ll remember that one.”', 'Front row: “You held that beat.”']
  : ['Vorn links: „Das saß.“', 'Einer am Pult: „Den merk ich mir.“', 'Sie in der ersten Reihe: „Das hat gehalten.“'];
const FLUSS = new Set(['ankommen', 'groove', 'rollen']);

/** Ein Titel, wie man ihn auf der deutschen Tastatur schreibt: ohne Klammerzusatz, fremde Akzente glatt. null, wenn das nicht geht. */
export function schreibbar(s) {
  const t = glaette(String(s ?? '').replace(/\s*[([].*$/, '').replace(/[^ -~äöüÄÖÜß]/g, (c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
  return t.length >= 2 && [...t].every((c) => tasteFuer(c)) ? t : null;
}

/** Setzt Werte in die Luecken <so> einer Zeile, Wirkungen bleiben am Wort. null, sobald einer fehlt. @returns {import('./texte.js').Zeile|null} */
export function fuelle(zeile, werte) {
  const schub = []; let fehlt = false, um = 0;
  const text = zeile.text.replace(/<(\w+)>/g, (ganz, name, ab) => { const w = werte?.[name]; if (w === null || w === undefined || w === '') { fehlt = true; return ganz; } um += String(w).length - ganz.length; schub.push([ab, um]); return String(w); });
  if (fehlt) return null; const neu = (i) => i + (schub.findLast(([ab]) => ab < i)?.[1] ?? 0);
  return { ...zeile, text, wirkungen: zeile.wirkungen.map((w) => ({ ...w, von: neu(w.von), bis: neu(w.bis) })) };
}

/** Ein Stueck Tippen, das fuer sich beurteilt wird: ein Aufbau oder ein Plattenwechsel. */
class Strecke {
  constructor() { this.n = 0; this.falsch = 0; this.ms = 0; this.mitZeit = 0; this.luecke = 0; this.zuletzt = null; }
  taste(e) {
    if (e.geschenkt) return; if (e.erster) { this.n++; if (!e.richtig) this.falsch++; }
    if (!e.richtig) return; const ms = this.zuletzt === null || e.pos === 0 ? null : e.t - this.zuletzt; this.zuletzt = e.t;
    if (ms !== null && ms >= 0) { this.ms += ms; this.mitZeit++; this.luecke = Math.max(this.luecke, ms); }
  }
  /** So gut wie sonst, nicht viel langsamer und ohne Loch. @returns {false|'gut'|'rein'} rein: kein einziger Fehler */
  urteil({ tempo, genau }) {
    if (this.n < 8 || this.mitZeit < 5) return false;
    const schnell = 60000 / (this.ms / this.mitZeit) >= 0.8 * tempo, ohneLoch = this.luecke <= Math.max(2500, 3 * 60000 / Math.max(20, tempo));
    return this.falsch / this.n <= 1 - genau && schnell && ohneLoch && (this.falsch ? 'gut' : 'rein');
  }
}

export class Anlass {
  /**
   * @param {{bus:{hoere:Function, sende:Function}, kern:import('./lernen.js').Lernkern, zufall?:()=>number}} o
   * lage: was gerade stimmt, siehe lageVon. Ohne sie gibt es keine Ansagen und keine Komplimente.
   */
  constructor({ bus, kern, zufall = Math.random }) {
    this.kern = kern; this.zufall = zufall; /** @type {() => {naechste?:{titel?:string, kuenstler?:string, bpm?:number}|null, takte?:number|null, kommt?:boolean, da?:Set<string>|null}} */ this.lage = () => ({});
    this.drops = this.stimme = 0; this.strecke = null; /** Was gerade gelungen ist und noch kein Wort bekommen hat. */ this.gelungen = null; /** Buchstaben und ganze Zeilen seit dem letzten Fehler. */ this.serie = this.ganz = 0; this.angesagt = false; this.lob = this.kompliment = -99;
    bus.hoere('taste', (e) => { this.strecke?.taste(e); if (!e.geschenkt && e.erster) this.serie = e.richtig ? this.serie + 1 : 0; else if (!e.richtig && !e.still) this.serie = 0; if (!this.serie) this.ganz = 0; });
    bus.hoere('zeile', () => this.ganz++); bus.hoere('platte-gewaehlt', () => { this.angesagt = true; }); // Wer die Platte selbst ausgesucht hat, braucht keine Ansage
    bus.hoere('moment', (e) => {
      if (e.nach === 'aufbau' || e.nach === 'uebergang') { this.strecke = new Strecke(); this.aufbau = false; this.gelungen = null; }
      if (e.nach === 'halt') this.aufbau = this.#urteil();
      if (e.nach === 'drop') {
        // Erst nach drei Drops darf jemand antworten. Die Stimme geht nur ans Bild.
        if (++this.drops >= 3 && this.aufbau) { this.drops = 0; bus.sende('droplob', { text: STIMMEN[this.stimme++ % STIMMEN.length] }); }
        this.aufbau = false;
      }
      if (e.nach === 'uebergang' || e.nach === 'gehen') this.angesagt = false;
    });
    bus.hoere('tausch', () => { this.gelungen = this.#urteil() && { wann: 'groove', namen: ['uebergang'] }; });
  }
  /** Waehrend jemand wieder mit zwei Fingern sucht, gibt es kein Lob: Es wuerde den alten Weg belohnen. Und keinen Tadel. */
  #urteil() { const s = this.strecke; this.strecke = null; return !!s && !this.kern.check && !this.kern.sucht && s.urteil({ tempo: this.kern.tempo, genau: this.kern.modell.genauGesamt }); }

  /** Direkt nach dem Plattenwechsel, hoechstens einmal. @returns Einheit oder null */
  sofort({ raum, moment, imRaum }) {
    const g = this.gelungen; if (!g || g.wann !== moment) return null; this.gelungen = null;
    const u = this.#nimm({ art: 'danach', namen: [g.namen[Math.floor(this.zufall() * g.namen.length)]], raum, imRaum }) ?? this.#nimm({ art: 'danach', namen: ['gut'], raum, imRaum }); if (u) this.lob = this.kern.stand.zeilen; return u;
  }

  /** Im Fluss der Zeilen: die Ansage der naechsten Platte, ein Lob nach einer langen Strecke ohne Fehler, ein Kompliment. art wie in der Regie. */
  imFluss({ raum, art, imRaum }) {
    if (this.kern.check || !FLUSS.has(art)) return null; const n = this.kern.stand.zeilen, l = this.lage();
    if (l.kommt && !this.angesagt) {
      const s = l.naechste, u = this.#nimm({ art: 'ansage', raum, imRaum, werte: { titel: schreibbar(s?.titel), name: schreibbar(s?.kuenstler), bpm: s?.bpm ? Math.round(s.bpm) : null, takte: l.takte >= 2 ? l.takte : null } });
      if (u) { this.angesagt = true; return u; }
    }
    // Wie unwahrscheinlich ist so eine Strecke fuer genau diese Haende? Wer 85 Prozent trifft, hat nach 25 Buchstaben am Stueck etwas geschafft, wer 98 trifft, nach rund 95
    if (art !== 'rollen' && n - this.lob >= ABSTAND.zeile && this.ganz >= 2 && this.serie >= 25 && !this.kern.sucht && Math.min(0.99, this.kern.modell.genauGesamt) ** this.serie < 0.15) {
      const u = this.#nimm({ art: 'danach', namen: ['zeile'], raum, imRaum }) ?? this.#nimm({ art: 'danach', namen: ['gut'], raum, imRaum }); if (u) { this.lob = n; this.serie = this.ganz = 0; return u; }
    }
    if (l.da?.size && n >= 4 && n - this.kompliment >= ABSTAND.outfit && this.zufall() < 0.4) { const u = this.#nimm({ art: 'outfit', raum, imRaum, da: l.da }); if (u) { this.kompliment = n; return u; } }
    return null;
  }
  #nimm(ctx) { return this.kern.anlass(ctx); }
}

/**
 * Was gerade stimmt, aus der laufenden Nacht. Die Ansage kommt nur, wenn nach diesem Moment wirklich die Platte wechselt, sie schon geladen ist
 * und der Raum nicht vorher zu Ende geht: Dann kaeme eine andere, hinter der naechsten Tuer. Kann noch eine Zugabe kommen, also noch ein Aufbau mit Drop, wartet sie ab.
 * @param {{regie:any, nacht:any, koffer:any, uhr:any, menschen?:()=>any}} o
 */
export const lageVon = ({ regie, nacht, koffer, uhr, menschen = () => null }) => () => {
  const wechselt = regie.ablauf[regie.stelle + 1] === 'uebergang' && !regie.naechsterRaum && !regie.letzte && !(regie.moment === 'rollen' && regie.karte?.zugabe) && regie.raum !== 'weg' && FLUSS.has(regie.moment), bleibt = nacht.rest > Math.min(140, nacht.hier.minuten * 20) + 120;
  const s = wechselt && bleibt ? koffer.bereit(regie.raum) : null, g = regie.geplant, m = menschen();
  // Gemeint ist, wen man sieht: da, nicht verdeckt von der dritten Reihe an und nicht durch eine 3D-Figur ersetzt (bild/filmleute.js setzt film)
  const da = m?.leute?.length ? new Set(m.leute.filter((x) => x.auf && !x.film && x.tiefe < 5.4).map((x) => m.posen[x.pose]?.person)) : null;
  for (const p of m?.vorn3d?.() ?? []) da?.add(p.person);     // die 3D-Leute vorn sieht man auch
  return { kommt: !!s, naechste: s && { titel: s.titel, kuenstler: s.kuenstler, bpm: s.spieltempo ?? s.bpm }, takte: s && g?.nach === 'uebergang' ? Math.floor((g.schlag - uhr.schlagAmOhr()) / 4) : null, da };
};
