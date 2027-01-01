import {SPRACHE as sprache178} from '../../sprachen/aktiv.js'
import {LAYOUT as layout178} from '../../layouts/aktiv.js'
const deUS178=sprache178.id==='de'&&layout178.id==='us'
const ersatz178={ä:'ae',ö:'oe',ü:'ue',Ä:'Ae',Ö:'Oe',Ü:'Ue',ß:'ss',ẞ:'SS'}
export function sichtbar178(text){
  if(!deUS178)return text
  return text.replace(/[äöüÄÖÜßẞ]/g,c=>tasteFuer(c)?c:ersatz178[c])
}
function zeile178(z){
  const vorher=z.text
  const nachher=sichtbar178(vorher)
  if(nachher===vorher)return
  const lage=[0]
  for(let i=0;i<vorher.length;i++)lage.push(lage[i]+sichtbar178(vorher[i]).length)
  for(const w of z.wirkungen){
    w.von=lage[w.von]
    w.bis=lage[w.bis]
  }
  z.text=nachher
}
// Liest die Textdateien aus spiel/texte und bringt Zeilen in die Form, die der Spieler gerade tippen kann.
import { glaette, tasteFuer } from './tastatur.js';
import { verlangt } from './stufen.js';
import { SL, SR } from './modell.js';

export const RAEUME = ['kstreet', 'rombus', 'kisskat', 'housegarden', 'barn', 'berghall', 'waterbridge', 'elise-yard', 'elise-indoor', 'sunrise', 'trezor', 'globe', 'weg', 'ueberall'];
/** Draussen laeuft die Zeit: "@nacht Unterm Baum ..." kommt nur, wenn es dort gerade Nacht ist. "@durch ..." kommt nur nach einer durchgetanzten Nacht, nicht wenn dieser Raum allein gespielt wird. */ export const TAGESZEITEN = ['tag', 'daemmerung', 'nacht', 'morgengrauen', 'durch'];
export const MOMENTE = ['ankommen', 'groove', 'break', 'aufbau', 'drop', 'ausklang'];
const FOLGEN = new Set(['aufbau', 'break', 'uebergang', 'geschichte', 'soundcheck', 'einlass', 'faden']), EINZELN = new Set([...MOMENTE, 'vorlage', 'danach', 'ansage', 'outfit', 'owner']);
/** Wofuer eine Zeile unter [danach ...] gratuliert. */ export const ANLAESSE = ['drop', 'zeile', 'aufbau', 'uebergang', 'gut'];
/** Diese Zeilen gelten nur zu ihrem Anlass: nach einem guten Moment, vor der naechsten Platte, wenn die Person im Raum steht. */ const ANLASS = new Set(['danach', 'ansage', 'outfit']);

/**
 * @typedef {{name:string, von:number, bis:number, wort?:string, paar?:string, einzeilig?:boolean, begrenzt?:boolean}} Wirkung  bis ist ausschliesslich, ausgeloest wird mit Zeichen bis-1
 * @typedef {{text:string, wirkungen:Wirkung[]}} Zeile
 * @typedef {{art:'zeile'|'folge'|'vorlage'|'geschichte'|'reihe'|'soundcheck'|'einlass'|'danach'|'ansage'|'outfit', raum:string, moment:string, name?:string, nr?:number, abend?:number, zeilen:Zeile[], nurAnfang?:boolean, quelle?:string, zeit?:[number, number], wer?:string, abAbend?:number}} Einheit  abAbend: erst von diesem Abend an. moment 'owner': fest vorgegebene Saetze, sie duerfen beliebig viel schenken. wer: Koerperkennung der Person, der das Kompliment gilt.  zeit: Anteil der Zeit im Raum (0 bis 1), in dem die Einheit stimmt
 */

/** Zerlegt "{nebel:Nebel} zieht" in Text und Wirkungen. @returns {Zeile} */
export function zerlege(roh) {
  const wirkungen = []; let text = ''; let i = 0;
  const m = /\{([a-z_+]+):([^{}]+)\}/g; let t;
  while ((t = m.exec(roh))) {
    text += roh.slice(i, t.index);
    const von = text.length; text += t[2];
    for (const name of t[1].split('+')) wirkungen.push({ name, von, bis: text.length });
    i = t.index + t[0].length;
  }
  text += roh.slice(i);
  if (/[{}]/.test(text)) throw new Error('Klammer nicht geschlossen');
  return { text, wirkungen };
}

/** Der eigene Hallweg der Clap kommt zu den Wirkungen aus daten/wirkungen.json dazu. */
export const wirkliste = (wirkungen) => ({ hall_clap: { was: 'Hall nur auf die Clap der Platte' }, ...wirkungen });

/**
 * Liest eine Textdatei. Wirft nie: kaputte Zeilen landen in fehler, der Rest gilt.
 * @returns {{einheiten: Einheit[], fehler: {zeile:number, text:string, grund:string}[]}}
 */
export function liesTexte(inhalt, { raum = 'ueberall', wirkungen = null } = {}) {
  if (wirkungen) wirkungen = wirkliste(wirkungen);
  const einheiten = []; const fehler = [];
  let moment = 'groove', folge = null, nurAnfang = false, abend, anlass;
  const zeilen = inhalt.replace(/^\uFEFF/, '').split(/\r?\n/);
  zeilen.forEach((z, i) => {
    // Auf der US-Tastatur liegt an der Ö-Stelle ein Semikolon. Eine eigene
    // Lesart direkt über der Zeile wählen, bevor die Wortgrenzen entstehen.
    // Auch sie läuft durch alle Prüfungen. Ohne Variante gilt die alte Regel.
    const us = !tasteFuer('ö') && zeilen[i - 1]?.startsWith('# us ');
    let s = glaette(us ? zeilen[i - 1].slice(5) : z);
    const meckere = (grund) => fehler.push({ zeile: i + 1, text: s, grund });
    if (!s || s.startsWith('#')) return;
    const r = /^raum:\s*(\S+)$/i.exec(s);
    if (r) { const n = r[1].toLowerCase().replace('ü', 'ue'); RAEUME.includes(n) ? (raum = n) : meckere('Raum unbekannt'); folge = null; return; }
    if (/^nur:\s*anfang$/i.test(s)) { nurAnfang = true; return; }
    const n = /^abend:\s*([123])$/i.exec(s); if (n) { abend = Number(n[1]); return; } // gilt nur fuer Geschichten
    const k = /^\[([^\]]+)\]$/.exec(s);
    if (k) {
      const [kopf, ...rest] = k[1].trim().split(/\s+/); const m = kopf.toLowerCase();
      // [kurz] gehört zur Folge darüber. Sie hat nur einen Namen und kommt nur einmal in den Vorrat.
      if (m === 'kurz' && !rest.length) {
        if (folge?.art !== 'folge' || !folge.zeilen.length || folge.kurz) return meckere('Kurzfassung ohne passende Folge');
        folge.kurz = []; folge = { art: 'kurz', zeilen: folge.kurz }; return;
      }
      folge = null;
      if (m === 'danach') { anlass = (rest[0] ?? 'gut').toLowerCase().replace('ü', 'ue'); if (!ANLAESSE.includes(anlass)) { moment = 'groove'; return meckere('Anlass unbekannt'); } moment = m; return; }
      if (EINZELN.has(m) && (!FOLGEN.has(m) || !rest.length)) { moment = m; if (FOLGEN.has(m)) { folge = { art: 'folge', raum, moment, name: m, zeilen: [] }; einheiten.push(folge); } return; }
      if (!FOLGEN.has(m)) { moment = 'groove'; return meckere('Ueberschrift unbekannt'); }
      const nr = /^\d+$/.test(rest.at(-1) ?? '') ? Number(rest.pop()) : undefined;
      moment = 'groove'; folge = { art: ['aufbau', 'break', 'uebergang'].includes(m) ? 'folge' : m, raum, moment: m === 'geschichte' ? 'groove' : m, name: rest.join(' ') || m, zeilen: [] };
      if (nr !== undefined) folge.nr = nr;
      if (m === 'geschichte' && abend) folge.abend = abend;
      einheiten.push(folge); return;
    }
    const griff = !folge && /^(?:@weiter|@urteil) /.exec(s); if (griff) s = s.slice(griff[0].length);
    const dazu = !folge && moment !== 'vorlage' && !ANLASS.has(moment) && s.startsWith('+ ') && einheiten.at(-1)?.art === 'zeile';
    // "@55-80 Der Himmel wird blau." gilt nur in diesem Teil der Zeit im Raum, vor der ersten Zeile einer Folge fuer die ganze Folge
    // [faden Name]: eine kleine Geschichte ueber die Nacht, jede Zeile gehoert in einen Raum: "@rombus Er sucht noch."
    let ort; if (folge?.art === 'faden') { const o = /^@([a-z-]+)\s+/.exec(s); ort = o?.[1]; if (!RAEUME.includes(ort) || ort === 'ueberall' || folge.zeilen.some((z) => z.raum === ort)) return meckere('Faden braucht @raum am Zeilenanfang, jeden Raum einmal'); s = s.slice(o[0].length); }
    const tz = ort ? null : /^@([a-z]+)\s+/.exec(s); if (tz) { if (!TAGESZEITEN.includes(tz[1]) || dazu || folge?.zeilen.length || moment === 'vorlage' || raum === 'ueberall') return meckere('Tageszeit unbekannt oder hier nicht moeglich'); s = s.slice(tz[0].length); if (folge) folge.tageszeit = tz[1]; }
    const ab = /^@abend([2-9])\s+/.exec(s); if (ab) { if (folge || dazu || moment === 'vorlage') return meckere('@abend steht nur vor Einzelzeilen'); s = s.slice(ab[0].length); }
    const uhr = /^@(\d{1,3})-(\d{1,3})\s+/.exec(s), zeit = uhr && [uhr[1] / 100, uhr[2] / 100];
    if (uhr && (dazu || folge?.zeilen.length || moment === 'vorlage' || raum === 'ueberall' || !(zeit[0] < zeit[1] && zeit[1] <= 1))) return meckere('Zeitangabe hier nicht moeglich');
    const outfit = moment === 'outfit' && !folge, wer = outfit ? /^&(\w+)\s+/.exec(uhr ? s.slice(uhr[0].length) : s) : null; if (outfit && !wer) return meckere('Person fehlt, etwa &faecher am Zeilenanfang');
    let zeile;
    try { zeile = zerlege(dazu ? s.slice(2) : s.slice((uhr?.[0].length ?? 0) + (wer?.[0].length ?? 0))); } catch (e) { return meckere(e.message); }
    if (deUS178 && !us) zeile178(zeile);
    const luecke = (moment === 'vorlage' || moment === 'ansage') && !folge, fremd = [...(luecke ? zeile.text.replace(/<\w+>/g, '') : zeile.text)].filter((c) => !tasteFuer(c));
    if (fremd.length) return meckere('Zeichen nicht tippbar: ' + fremd.join(' '));
    if (zeile.text.length < 3 || zeile.text.length > 70) return meckere('Laenge ' + zeile.text.length);
    if (wirkungen) for (const w of zeile.wirkungen.filter((w) => !(w.name in wirkungen))) { meckere('Wirkung unbekannt: ' + w.name); zeile.wirkungen = zeile.wirkungen.filter((x) => x !== w); }
    if (ort) zeile.raum = ort;
    if (folge) { folge.zeilen.push(zeile); if (zeit) folge.zeit = zeit; } else if (dazu) einheiten.at(-1).zeilen.push(zeile); else if (ANLASS.has(moment)) einheiten.push({ art: moment, raum, moment, name: moment === 'danach' ? anlass : moment, zeilen: [zeile], ...(wer ? { wer: wer[1] } : {}), ...(zeit ? { zeit } : {}), ...(ab ? { abAbend: Number(ab[1]) } : {}), ...(tz ? { tageszeit: tz[1] } : {}) });
    else einheiten.push({ art: luecke ? 'vorlage' : 'zeile', raum, moment, ...(griff ? { name: griff[0].slice(1, -1) } : {}), zeilen: [zeile], ...(zeit ? { zeit } : {}), ...(ab ? { abAbend: Number(ab[1]) } : {}), ...(tz ? { tageszeit: tz[1] } : {}) });
  });
  if (nurAnfang) for (const e of einheiten) e.nurAnfang = true;
  // Zwei Woerter in einer Zeile oder zusammengehoerige Pluszeilen. Allein bleibt ein Griff kurz.
  const ende = { loop: 'loop_los', bass_weg: 'bass_da', dumpf: 'hoehen_da', hoehen_weg: 'hoehen_da' };
  for (const { art, zeilen } of einheiten) if (art === 'zeile') {
    const einzeln = zeilen.length === 1;
    for (const w of zeilen[0].wirkungen) {
      const ziel = einzeln && w.name === 'kick_weg' ? 'kick_da' : ende[w.name];
      if (!ziel) continue;
      const los = zeilen.at(-1).wirkungen.find((x) => x.name === ziel && (!einzeln || (!x.paar && x.von >= w.bis)));
      if (!los) continue;
      w.paar = 'fest'; los.paar = 'los';
      if (einzeln) w.einzeilig = true;
      for (const z of zeilen.slice(1, -1)) for (const x of z.wirkungen) if (x.name === w.name) x.paar = 'enger';
    }
  }
  return { einheiten: einheiten.filter((e) => e.zeilen.length), fehler };
}

/**
 * Passt eine Zeile an die offenen Zeichen an: ohne Umschalt klein, geschlossene Satzzeichen fallen weg.
 * Buchstaben, die noch fehlen, werden in fehlt gemeldet.
 * @param {Zeile} zeile @param {Set<string>} offen
 * @returns {{text:string, wirkungen:Wirkung[], fehlt:number[]}}
 */
export function fasse(zeile, offen) {
  const grossOk = offen.has(SL) && offen.has(SR);
  let text = ''; const lage = new Array(zeile.text.length + 1);
  const q = zeile.text;
  for (let i = 0; i < q.length; i++) {
    lage[i] = text.length;
    let c = q[i];
    if (!grossOk) c = c.toLowerCase();
    if (/\p{L}|\d/u.test(c) || c === ' ' || offen.has(c)) { if (!(c === ' ' && (text === '' || text.endsWith(' ')))) text += c; }
    else if (c === '-' && text && !text.endsWith(' ')) text += ' ';
  }
  lage[q.length] = text.length;
  const kurz = text.trimEnd();
  const wirkungen = zeile.wirkungen.map((w) => { let bis = Math.min(lage[w.bis], kurz.length); while (bis > 0 && kurz[bis - 1] === ' ') bis--; const von = Math.min(lage[w.von], Math.max(0, bis - 1)); return { ...w, von, bis, wort: kurz.slice(von, bis) }; }).filter((w) => w.bis > 0);
  const fehlt = [];
  for (let i = 0; i < kurz.length; i++) if (!verlangt(kurz[i]).every((s) => offen.has(s))) fehlt.push(i);
  return { text: kurz, wirkungen, fehlt };
}

export function amStueck(zeile, offen) {
  const f = fasse(zeile, offen);
  if (!f.fehlt.length) return f;
  const frei = new Set(f.fehlt);
  for (const m of f.text.matchAll(/[\p{L}\d]+/gu)) {
    const an = m.index, bis = an + m[0].length;
    let erster = an, letzter = bis - 1;
    while (erster < letzter && frei.has(erster)) erster++;
    while (letzter > erster && frei.has(letzter)) letzter--;
    for (let i = letzter - 1; i > erster; i--) {
      if (!frei.has(i)) continue;
      const grenze = an > 0 && bis < f.text.length && f.text[bis] === ' ' && !f.wirkungen.some(w => w.bis > an && w.bis <= bis) ? bis + 1 : i;
      for (let j = erster; j < grenze; j++) frei.add(j);
      break;
    }
  }
  if (frei.size !== f.fehlt.length) f.fehlt = [...frei].sort((a,b) => a-b);
  return f;
}

/** Kurze, stabile Kennung aus dem Wortlaut (FNV-1a). Umsortieren der Dateien verliert so keinen Stand. */
export function kennung(text) {
  let h = 0x811c9dc5;
  for (const c of text.toLowerCase().replace(/[^\p{L}\d]/gu, '')) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}
