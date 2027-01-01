// Laedt den Textvorrat. lies ist die einzige Verbindung nach draussen, im Browser etwa (p) => fetch('spiel/' + p).then((r) => r.text()).
import { liesTexte, sichtbar178 } from './texte.js';
import { glaette } from './tastatur.js';

/** Räume, die gerade gebaut werden: Fehlt ihre Datei noch, ist das kein Fehler. */ export const IM_BAU = ['berghall', 'waterbridge', 'elise-yard', 'elise-indoor', 'sunrise', 'trezor', 'globe'];
export const TEXTDATEIEN = ['kstreet', 'rombus', 'kisskat', 'housegarden', 'barn', 'weg', 'ueberall', 'anfang', 'platten', 'soundcheck', 'einlass', 'vorlagen', 'eigene', ...IM_BAU];

/** Geraete, die nicht jeder Raum hat. Sagt eine Zeile fuer ueberall eins davon an, kommt sie nur in Raeumen, die es laut daten/wirkungen.json (sichtbar) wirklich zeigen. Steht ein Geraet dort nicht mehr, bleiben alle Zeilen damit weg, auch die des Raums selbst. */
export const GERAETE = ['laser', 'blinder', 'strobo', 'halo', 'nebel', 'strahl', 'strahlen_weg'], NEUE = GERAETE.slice(0, 4);
export function nurWoEsDasGibt(e, sichtbar) {
  if (e.moment === 'owner' || (e.raum !== 'ueberall' && !sichtbar[e.raum])) return e;
  const braucht = [...new Set(e.zeilen.concat(e.kurz ?? []).flatMap((z) => z.wirkungen.map((w) => w.name)))].filter((n) => (e.raum === 'ueberall' ? GERAETE : NEUE).includes(n));
  if (braucht.length) e.nurIn = Object.keys(sichtbar).filter((r) => r !== 'nur_licht' && Array.isArray(sichtbar[r]) && braucht.every((n) => sichtbar[r].includes(n)));
  return e;
}

/**
 * @param {(pfad:string) => Promise<string>} lies Pfade relativ zu spiel/
 * @returns {Promise<{einheiten: import('./texte.js').Einheit[], klangwoerter: string[], fehler: {datei:string, zeile:number, text:string, grund:string}[]}>}
 */
export async function ladeVorrat(lies) {
  const { wirkungen, sichtbar = {} } = JSON.parse(await lies('daten/wirkungen.json'));
  const einheiten = [], fehler = [];
  for (const d of TEXTDATEIEN) {
    let inhalt; try { inhalt = await lies(`texte/${d}.txt`); } catch (e) { if (!IM_BAU.includes(d)) fehler.push({ datei: d, zeile: 0, text: '', grund: 'nicht lesbar' }); continue; }
    const r = liesTexte(inhalt, { wirkungen });
    if (d === 'eigene') for (const e of r.einheiten)
      Object.defineProperty(e.zeilen, 'ortstimme741', { value: false });
    for (const e of r.einheiten) nurWoEsDasGibt(e, sichtbar);
    einheiten.push(...r.einheiten); fehler.push(...r.fehler.map((f) => ({ datei: d, ...f })));
  }
  const klangwoerter = [...new Set((await lies('texte/klangwoerter.txt')).split(/\r?\n/).filter((z) => !z.startsWith('#')).flatMap((z) => sichtbar178(glaette(z)).split(' ')).filter(Boolean))];
  return { einheiten, klangwoerter, fehler };
}
