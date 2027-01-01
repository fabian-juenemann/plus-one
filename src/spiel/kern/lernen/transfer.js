// Nachtbuch: zwei gleich schwere, ungewohnte Texte. Einer am Anfang, einer am Ende, ohne Zeitdruck, ohne Musik im Nacken.
// Sie kommen nie im Textvorrat vor. Welche Seite zuerst kommt, entscheidet das Los, damit ein Textunterschied nicht als Lernen zaehlt.
// Sechs Paare wechseln sich ab. Nur nach Abbruch kommen andere Sätze aus diesem Vorrat.

/**
 * Aus je 14 bis 16 Saetzen so gewaehlt, dass Laenge, Grossbuchstaben, Umlaute, Handwechsel, gleiche Finger, Reihen und
 * Gelaeufigkeit der Buchstabenpaare in jedem Paar gleich sind. Wer langsam tippt, bekommt nur die ersten drei, auch die sind gleich schwer.
 */
import { LAYOUT } from '../../layouts/aktiv.js'
import { SPRACHE } from '../../sprachen/aktiv.js'
import { kennung } from './texte.js'
import { SEITEN_EN, GRUPPEN_EN } from './vergleich-en.js'
const englisch = SPRACHE.id === 'en'
const wort = (de, us) => LAYOUT.id === 'us' ? us : de
export const SEITEN = englisch ? SEITEN_EN : Object.freeze({
  A: Object.freeze([
    'In einer Tasche klingelte stundenlang ein Wecker.',
    `Gegen ${wort('fünf', 'acht')} riecht der Raum nach Regen und Wolle.`,
    'Manche holen ihren Schal erst nach einer Woche ab.',
    `Auf Nummer neun hing ${wort('früher', 'damals')} immer ein gelber Hut.`,
    'Wer seine Marke verliert, beschreibt den Kragen.',
    'Der Haken ganz rechts wackelt seit vielen Jahren.',
  ]),
  B: Object.freeze([
    'Ohrringe landen beim Fegen in einem Glas an der Kasse.',
    'Am Boden sieht man hinterher, wie die Nacht war.',
    `Morgens um neun ${wort('glänzt', 'blitzt')} der Boden wie ein See.`,
    'Unter der Bank lag morgens einmal ein ganzer Kuchen.',
    'Zu Hause muss der Hausmeister nie staubsaugen.',
    `Auch so ein Besen hat gute und schlechte ${wort('Nächte.', 'Abende.')}`,
  ]),
  C: Object.freeze([
    'Die erste Bahn fuhr um kurz nach vier am Kanal los.',
    `Am Fenster zogen ${wort('Gärten vorbei und nasse Dächer.', 'Felder vorbei und nasse Wiesen.')}`,
    'Eine Frau teilte ihre Brezel mit dem ganzen Wagen.',
    'Ein Kind zeigte in der Bahn auf den Glitzer im Gesicht.',
    `Der ${wort('Busfahrer grüßte jeden, als wäre es Mittag.', 'Fahrer hat die ganze Fahrt leise gepfiffen.')}`,
    'An der letzten Station blieb einer einfach sitzen.',
  ]),
  D: Object.freeze([
    'In der Schlange vor dem Klo lernt man Leute kennen.',
    `Wer auf dem Klo weint, bekommt ${wort('sofort Taschentücher.', 'bald ein Taschentuch.')}`,
    'Der Trockner war kaputt, also wurde gewedelt.',
    `${wort('Über dem Spiegel stand mit Stift ein halbes', 'Auf dem Spiegel stand mit Stift ein kleines')} Gedicht.`,
    'Ein Fremder lieh mir am Waschbecken seinen Kamm.',
    `An der Wand klebten Zettel ${wort('für verlorene Handys.', 'mit den Abfahrzeiten.')}`,
  ]),
  E: Object.freeze([
    'Auf der Bank im Hof redet man anders als drinnen.',
    `Eine Freundin schlief im Sitzen und ${wort('lächelte.', 'murmelte.')}`,
    `${wort('Von draußen', 'Vom Hof aus')} klang der Bass wie ein Nachbar, der umzieht.`,
    `Im Hof ${wort('erklärte mir einer drei Stunden seinen', 'zeigte mir einer die Bilder aus seinem')} Garten.`,
    `Das Feuer in der Tonne ${wort('wärmte immer nur die', 'reichte kaum bis ans')} Knie.`,
    wort('Über der Mauer fuhr ein Zug mit leeren Wagen.', 'Hinterm Tor fuhr ein Zug mit leeren Wagen ab.'),
  ]),
  F: Object.freeze([
    `Der Kellner kannte ${wort('keine Namen, aber jedes Getränk.', 'keinen Namen, aber jeden Wunsch.')}`,
    `Um drei ${wort('fehlten beim Zählen immer zwei Gläser.', 'fehlte an der Kasse ein einziger Cent.')}`,
    'An der Bar brannte immer eine einzelne Kerze.',
    'Der Tresen war so blank, dass man sich darin sah.',
    `Im Notizbuch an der Bar standen nur Rezepte ${wort('für Suppe.', 'und Namen.')}`,
    'Der Kellner stellte sich selbst eine Kerze hin.',
  ]),
  G: Object.freeze([
    `Die Technikerin ${wort('trägt ihr Werkzeug in', 'holt ihr Werkzeug aus')} einer Brotdose.`,
    'Eine Lampe oben links flackert seit zwei Wintern.',
    'Der Sicherungskasten summt in einem tiefen Ton.',
    'Ein Hund schlief im Koffer neben den Ersatzteilen.',
    'Manchmal hilft nur ein leichter Schlag mit der Hand.',
    `Das ${wort('längste', 'dickste')} Kabel hat seit Jahren einen Vornamen.`,
  ]),
  H: Object.freeze([
    `${wort('Draußen regnete es, und keiner ging', 'Es hat geregnet, und niemand wollte')} nach Hause.`,
    'Ein Fahrrad ohne Sattel lehnte dort seit Ostern.',
    `Der Regen ${wort('hörte auf, genau als wir drin waren.', 'war vorbei, als wir drinnen standen.')}`,
    'Vier Fremde standen unter einem kleinen Schirm.',
    `Die ${wort('Pfütze', 'Katzen')} vor dem Zaun kannte jeder beim Namen.`,
    'Vorn ging es nie weiter, hinten wurde gelacht.',
  ]),
  I: Object.freeze([
    wort('In der Küche brannte noch das kleine Licht am Herd.', 'Im Wohnzimmer brannte noch die Lampe auf dem Tisch.'),
    `Die ${wort('Vögel hatten längst', 'Amseln hatten schon')} ohne uns angefangen.`,
    `Der ${wort('Kühlschrank brummte fast wie der Bass vorhin.', 'Ventilator summte fast wie der Bass von eben.')}`,
    'Das Brot war hart, mit Butter ging es trotzdem.',
    'In den Ohren blieb ein Ton, so hoch wie ein Glas.',
    'Auf dem Tisch lag ein Zettel, den keiner verstand.',
  ]),
  J: Object.freeze([
    'Der Taxifahrer fragte nie, wie die Nacht gewesen war.',
    `Auf der ${wort('Rückbank lagen schon Perücken', 'Sitzbank lagen schon Zitronen')} und Kuchen.`,
    'Der Umweg am Fluss kostete keinen Cent extra.',
    'An jeder Ampel trommelte der Fahrer auf das Lenkrad.',
    wort('Über der Brücke wurde der Himmel langsam grün.', 'Am Himmel sah man ganz langsam das erste Blau.'),
    'Die Tochter vom Taxifahrer legt selber Platten auf.',
  ]),
  K: Object.freeze([
    `Am Rand stand einer, der seit ${wort('dreißig', 'zwanzig')} Jahren kam.`,
    wort('Früher war alles lauter, sagte dort keiner.', 'Er fragte, seit wann der Bass so leise sei.'),
    'Wer den Alten am Rand fragte, bekam ein Pflaster.',
    'Manche tanzen nur mit den Schultern, und das reicht.',
    `Im Winter trug einer Sandalen, keiner ${wort('weiß', 'ahnt')} warum.`,
    'Manche gehen immer kurz vor dem letzten Lied.',
  ]),
  L: Object.freeze([
    `In der Kiste ${wort('für', 'mit')} Fundsachen lag ein halbes Leben.`,
    `Niemand fragte je nach dem kleinen ${wort('Plüschhasen.', 'Stoffdackel.')}`,
    'Im gefundenen Buch steckte eine Karte aus Lissabon.',
    `Ein ${wort('Schlüssel aus der Kiste passte zu keinem Schloss.', 'Ohrring aus der Kiste hatte noch ein Preisschild.')}`,
    'Drei Brillen warteten in der Kiste auf eine Nase.',
    `Im Januar wird alles verschenkt, ${wort('außer den Briefen.', 'Briefe bleiben da.')}`,
  ]),
});

/** Zwei Seiten sind nur innerhalb ihres Paars verglichen, nie ueber Paare hinweg. */
export const PAARE = Object.freeze([['A', 'B'], ['C', 'J'], ['D', 'G'], ['E', 'L'], ['F', 'I'], ['H', 'K']]);
/** Die zwei Seiten eines Abends in geloster Reihenfolge. nr: wie viele Abende schon gemessen wurden. @returns {[string, string]} */
export const reihenfolge = (los, nr = 0) => { const [a, b] = PAARE[nr % PAARE.length]; return los() < 0.5 ? [a, b] : [b, a]; };
// Nach Abbruch sechs andere Sätze. Buchstabe und Index ab null. Für jede Paarung nach denselben Grenzen geprüft.
const ERSATZ = {
  A: 'H3K2L5C2G1L1', B: 'E4G2G4D5H5L2', C: 'A1I5K2E4F5G0', J: 'D5H3L3D1E3H1',
  D: 'A5C0K2B0C1K0', G: 'A2E1J3B1C3I2', E: 'B0B2B5D3I2J3', L: 'A0B3C1F0H1J0',
  F: wort('E4L0L1B0E5H5', 'D1D5K5C5E4J2'), I: wort('B5G3J4C5K4L4', 'B2B3J4A0B0E5'),
  H: 'F5I1J3C5G2L1', K: 'B4C0F1B1E1F3'
}
/** Unter 110 Anschlägen pro Minute nur die erste Hälfte. */
export const seite = (name, tempo = 200, neu = false) => (neu ? ERSATZ[name].match(/../g).map(([s, i]) => SEITEN[s][i]) : SEITEN[name]).slice(0, tempo < 110 ? 3 : 6);

function fortschritt(l) {
  let erledigt = 0, aktiveMs = 0;
  for (const p of l) if (Number.isFinite(p.aktivMs) && p.aktivMs > 0) { erledigt++; aktiveMs += p.aktivMs; }
  return { erledigt, aktiveMs, fortschritt: aktiveMs ? 60000 * erledigt / aktiveMs : null };
}

/**
 * Wertet eine Seite aus.
 * @param {{i:number, soll:string, ok:boolean, ms:number|null}[][]} protokolle je Zeile das Protokoll aus Mitschrift
 */
export function auswerten(protokolle) {
  const alle = protokolle.flat();
  const zeiten = alle.map((p) => p.ms).filter((x) => x !== null).sort((a, b) => a - b);
  const med = zeiten.length ? zeiten[zeiten.length >> 1] : 0;
  return {
    n: alle.length, ...fortschritt(alle),
    genau: alle.length ? alle.filter((p) => p.ok).length / alle.length : 0,
    tempo: zeiten.length ? 60000 / (zeiten.reduce((s, x) => s + Math.min(x, 5 * med), 0) / zeiten.length) : 0,
    zoegern: zeiten.length ? zeiten.filter((x) => x > 2.2 * med).length / zeiten.length : 0, // Suchen oder Hinsehen, nur ein Hinweis
    worte: worte(protokolle, med),
  };
}
function worte(protokolle, med) {
  const r = [];
  for (const z of protokolle) {
    let w = [0, 0, 0, 0, 0, 0]; // Anschlaege, richtig, Zeit, Zeitwerte
    for (const p of z) {
      w[0]++; if (p.ok) w[1]++; if (p.ms !== null) { w[2] += Math.min(p.ms, 5 * med); w[3]++; }
      if (Number.isFinite(p.aktivMs) && p.aktivMs > 0) { w[4] += p.aktivMs; w[5]++; }
      if (p.soll === ' ') { r.push(w); w = [0, 0, 0, 0, 0, 0]; }
    }
    if (w[0]) r.push(w);
  }
  return r.map((w) => w.map(Math.round));
}

/**
 * Vergleicht zwei Seiten. Unsicherheit durch Ziehen ganzer Woerter mit Zuruecklegen (Bootstrap).
 * belastbar ist ein Unterschied nur, wenn das 90-Prozent-Intervall die Null nicht enthaelt.
 * sicher verlangt 98 Prozent. Nur das darf dem Spieler gesagt werden: ohne echten Fortschritt lobt es in etwa einer von fuenfzig Naechten.
 */
export function vergleiche(vorher, nachher, los = Math.random, ziehungen = 800) {
  const bekannt = s => Number.isFinite(s.fortschritt) && s.fortschritt > 0 && s.worte.length &&
    s.worte.every(w => w.length >= 6 && Number.isFinite(w[4]) && Number.isFinite(w[5]));
  const aktiv = bekannt(vorher) && bekannt(nachher);
  const zieh = ws => {
    let n = 0, richtig = 0, zeit = 0, zeiten = 0, ms = 0, weiter = 0;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[Math.floor(los() * ws.length)];
      n += w[0]; richtig += w[1]; zeit += w[2]; zeiten += w[3];
      if (aktiv) { ms += w[4]; weiter += w[5]; }
    }
    return { genau: richtig / Math.max(1,n), tempo: zeit ? 60000 * zeiten / zeit : 0, voran: ms ? 60000 * weiter / ms : null };
  };
  const dg = [], dt = [], df = [];
  for (let i = 0; i < ziehungen; i++) {
    const a = zieh(vorher.worte), b = zieh(nachher.worte);
    dg.push(b.genau - a.genau); dt.push(b.tempo - a.tempo);
    if (aktiv) df.push(a.voran !== null && b.voran !== null ? b.voran - a.voran : 0);
  }
  const band = (l) => { l.sort((x, y) => x - y); return [0.05, 0.95, 0.01, 0.99].map((q) => l[Math.floor(l.length * q)]); };
  const mach = (d, l) => { const b = band(l); return { unterschied: d, von: b[0], bis: b[1], belastbar: b[0] > 0 || b[1] < 0, sicher: b[2] > 0 || b[3] < 0 }; };
  return { fortschritt: aktiv ? mach(nachher.fortschritt - vorher.fortschritt, df) : null, genau: mach(nachher.genau - vorher.genau, dg), tempo: mach(nachher.tempo - vorher.tempo, dt), zoegern: nachher.zoegern - vorher.zoegern };
}


// Kurze Sätze für den Lernweg. Die beiden Spalten teilen Griffe in verschiedenen Wörtern.
export const GRUPPEN = englisch ? GRUPPEN_EN : {
  0: [
    ['lass es knallen', 'danke allen'],
    ['dann kaffee', 'kanal elf'],
    ['kann das an', 'alles anlassen'],
    ['den sessel da', 'alle essen'],
    ['lass es enden', 'das kennen alle'],
    ['dann das ende', 'allen danke'],
    ['alle nass', 'lass alle da'],
    ['kasse öffnen', 'kaffee fassen'],
  ],
  3: [
    ['licht da rein', 'ich kann das'],
    ['die rille', 'still hier'],
    ['eins reicht', 'leicht rein'],
    ['nadel drehen', 'da stehen alle'],
    ['den klick da', 'es klickt leise'],
    ['die seite da', 'ein titel'],
    ['alles leiser', 'ich allein'],
    ['da ist hall', 'alle still'],
  ],
  7: [
    ['wenig nebel', 'neben der bar'],
    ['platte eins', 'platz am fenster'],
    ['der bass geht', 'passt schon'],
    ['eine welle', 'allein vorn'],
    ['ein ton noch', 'leicht daneben'],
    ['hier am pult', 'die pulle da'],
    ['wieder licht', 'ich bleib hier'],
    ['lass mal los', 'wasser holen'],
  ],
};

function stellen(text) {
  const l = [];
  for (const m of text.matchAll(/\p{L}+/gu)) {
    for (let i = 1; i < m[0].length; i++) l.push({ i: m.index + i, wort: m[0], paar: m[0].slice(i - 1, i + 1) });
  }
  return l;
}

/** Jeder Übergang zählt auf jeder Seite höchstens einmal. */
export function gemeinsam(a, b) {
  const frei = stellen(b), l = [];
  for (const x of stellen(a)) {
    const j = frei.findIndex((y) => y.paar === x.paar && y.wort !== x.wort);
    if (j >= 0) l.push([x.i, frei.splice(j, 1)[0].i, x.paar]);
  }
  return l;
}


const mitte = (l) => {
  const s = l.slice().sort((a, b) => a - b);
  return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0;
};
const summe = (l, wenn) => l.reduce((n, x) => n + (wenn(x) ? 1 : 0), 0);

export class Kurzvergleich {
  constructor(roh) {
    this.n = Number.isInteger(roh?.n) && roh.n >= 0 ? Math.min(100, roh.n) : 0;
    this.stufe = null; this.reihe = []; this.zeiten = []; this.aktiv = []; this.abstand = 0;
    if (this.n < 100 || ![0, 3, 7].includes(roh.stufe) || (!englisch && LAYOUT.id !== 'de')) return;
    if (!Array.isArray(roh.reihe) || roh.reihe.length !== 4 || !roh.reihe.every((i) => Number.isInteger(i) && i >= 0 && i < GRUPPEN[roh.stufe].length) || new Set(roh.reihe).size !== 4) return;
    if (!(roh.takt > 0 && roh.takt <= 6000) || !Array.isArray(roh.zeiten) || roh.zeiten.length > 8) return;
    this.stufe = roh.stufe; this.reihe = roh.reihe.slice(); this.richtung = roh.richtung === 1 ? 1 : 0;
    this.takt = roh.takt; this.abstand = roh.abstand === 1 ? 1 : 0;
    if (roh.zeiten.every((l, i) => Array.isArray(l) && l.length === this.text(i).length && l.every((x) => Number.isInteger(x) && x >= -1 && x <= 6000))) this.zeiten = roh.zeiten.map((l) => l.slice());
    else this.stufe = null;
    this.aktiv = this.zeiten.map((l,i) => {
      const v = roh.aktiv?.[i];
      return Array.isArray(v) && Number.isInteger(v[0]) && v[0] > 0 && v[0] < l.length && Number.isFinite(v[1]) && v[1] > 0
        ? [v[0],v[1]] : null;
    });
  }

  /** Ab dem hundertsten eigenen Versuch bleiben die beiden Seiten im gleichen Zeichenvorrat. */
  geuebt(n, stand, modell, vorrat) {
    if (!n) return;
    if (this.abstand) this.abstand--;
    if (this.n >= 100 || stand.stufe >= 10 || (!englisch && LAYOUT.id !== 'de')) return;
    this.n = Math.min(100, this.n + n);
    if (this.n < 100) return;
    const stufe = stand.stufe >= 7 ? 7 : stand.stufe >= 3 ? 3 : 0;
    const l = GRUPPEN[stufe], start = (stand.abend - 1) * 3;
    const frei = Array.from(l, (_, i) => (start + i) % l.length).filter((i) => !l[i].some((s) => stand.gesehen.has(kennung(s)) || vorrat?.has(kennung(s))));
    if (frei.length < 4) return;
    const zuletzt = (i) => Math.max(...l[i].map((s) => stand.frueher.get(kennung(s)) ?? 0));
    this.reihe = frei.sort((a, b) => zuletzt(a) - zuletzt(b)).slice(0, 4);
    this.stufe = stufe; this.richtung = (stand.abend >> 1) % 2;
    this.takt = Math.round(mitte(modell.gelegenheiten.zeiten[0]) || 60000 / modell.tempo);
  }
  text(i) { return GRUPPEN[this.stufe][this.reihe[i % 4]][(this.richtung + (i >= 4 ? 1 : 0)) % 2]; }
  zeile(nacht) {
    const i = this.zeiten.length;
    if (this.stufe === null || this.abstand || i >= 8 || (i < 4 ? nacht > .5 : nacht < .7)) return null;
    return { text: this.text(i), art: 'zeile', wirkungen: [], geschenkt: [], messen: true, gruppe: i, einzeln: false };
  }
  fertig(z, protokoll, stand) {
    const i = this.zeiten.length;
    if (this.stufe === null || i >= 8 || z.gruppe !== i || z.text !== this.text(i)) return;
    // 0 daneben, -1 ohne Zeit. Eine Korrektur ersetzt keinen ersten Versuch.
    const ms = Array(z.text.length).fill(0);
    for (const p of protokoll) if (p.ok) ms[p.i] = p.ms > 0 && p.ms <= 6000 ? Math.round(p.ms) : -1;
    const f = fortschritt(protokoll);
    this.aktiv.push(f.aktiveMs ? [f.erledigt, f.aktiveMs] : null);
    this.zeiten.push(ms); this.abstand = 1; stand.gesehen.add(kennung(z.text));
  }

  vergleich() {
    if (this.zeiten.length !== 8) return null;
    const alt = [], neu = [], paare = new Set();
    let einig = true, schneller = 0, richtigA = 0, richtigB = 0, griffe = 0;
    for (let i = 0; i < 4; i++) {
      const a = this.zeiten[i], b = this.zeiten[i + 4], anfang = alt.length;
      for (const [j, k, paar] of gemeinsam(this.text(i), this.text(i + 4))) {
        griffe++; richtigA += +(a[j] !== 0); richtigB += +(b[k] !== 0);
        if (a[j] <= 0 || b[k] <= 0 || !a[j - 1] || !b[k - 1]) continue;
        alt.push(a[j]); neu.push(b[k]); paare.add(paar);
        if (b[k] < a[j]) schneller++;
      }
      if (alt.length === anfang || mitte(neu.slice(anfang)) > .88 * mitte(alt.slice(anfang))) einig = false;
    }
    const werte = (l, r, seite) => ({
      ms: Math.round(mitte(l)), richtig: r, suchen: summe(l, (x) => x > 1.5 * this.takt),
      fehler: summe(seite.flat(), (x) => !x), stellen: seite.reduce((n, l) => n + l.length, 0),
    });
    const vorher = werte(alt, richtigA, this.zeiten.slice(0, 4)), nachher = werte(neu, richtigB, this.zeiten.slice(4));
    for (const [i,seite] of [vorher,nachher].entries()) {
      const l = this.aktiv.slice(i*4, i*4+4);
      seite.genau = 1 - seite.fehler / seite.stellen;
      seite.fortschritt = l.length === 4 && l.every(Boolean) ? 60000 * l.reduce((n,v) => n + v[0],0) / l.reduce((n,v) => n + v[1],0) : null;
    }
    const n = alt.length, sicher = vorher.fortschritt > 0 && nachher.fortschritt > vorher.fortschritt && n >= Math.max(8, .75 * griffe) && paare.size >= 6 && einig && schneller >= .9 * n && nachher.ms <= .8 * vorher.ms &&
      nachher.richtig >= vorher.richtig && nachher.fehler <= vorher.fehler && nachher.fehler * vorher.stellen <= vorher.fehler * nachher.stellen && nachher.suchen <= vorher.suchen;
    return { n, griffe, vorher, nachher, sicher };
  }
  alsJSON() {
    if (this.stufe === null) return this.n ? { n: this.n } : undefined;
    return { n: this.n, stufe: this.stufe, takt: this.takt, richtung: this.richtung, reihe: this.reihe.slice(), abstand: this.abstand, aktiv: this.aktiv.map(v => v && v.slice()), zeiten: this.zeiten.map((l) => l.slice()) };
  }
}
