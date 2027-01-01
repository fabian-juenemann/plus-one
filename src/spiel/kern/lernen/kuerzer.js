// Wer langsam schreibt, soll nicht eine Minute an einer Zeile sitzen. Der Satz bleibt ganz stehen, ein zusammenhaengendes Stueck davon schreibt die Hand, den Rest spielt die Nacht.
// Rein, ohne Zufall. Ab rund 60 Anschlaegen je Minute aendert sich bei den heutigen Zeilen des Lernwegs nichts.
/** So lange darf eine Zeile dauern, in Sekunden */ export const SEKUNDEN = 22;
const SPIEL = 1.25, WENIG = 5;
export const ganzBis = (tempo) => Math.max(WENIG, tempo / 60 * SEKUNDEN) * SPIEL;

/**
 * @template {{text:string, geschenkt?:number[], wirkungen?:{bis:number}[]}} Z
 * @param {Z} zeile @param {number} tempo Anschlaege je Minute
 * @param {(zeichen:string)=>number} [schwaeche] 0 bis 1. Behalten wird lieber das Stueck, in dem die schwachen Tasten stehen
 * @returns {Z} dieselbe Zeile, wenn sie passt
 */
export function kuerzer(zeile, tempo, schwaeche = () => 0, paar) {
  if (!(tempo > 0) || !zeile.text || zeile.text.length <= ganzBis(tempo)) return zeile;
  const text = zeile.text, frei = new Set(zeile.geschenkt ?? []), ziel = Math.max(WENIG, (tempo / 60) * SEKUNDEN), eigen = (a, b) => { let n = 0; for (let i = a; i < b; i++) if (!frei.has(i)) n++; return n; };
  if (eigen(0, text.length) <= ziel * SPIEL) return zeile;
  const worte = [...text.matchAll(/\S+/g)].map((m) => [m.index, m.index + m[0].length]); if (worte.length < 2) return zeile;
  const wertTaste = [], wertPaar = [];
  for (let i = 0; i < text.length; i++) {
    wertTaste[i] = frei.has(i) || text[i] === ' ' ? 0 : schwaeche(text[i]);
    wertPaar[i] = paar && i && !frei.has(i - 1) && !frei.has(i) && /^\p{L}{2}$/u.test(text.slice(i - 1, i + 1)) ? paar(text.slice(i - 1, i + 1).toLowerCase()) : 0;
  }
  let wahl = null, best = -Infinity;
  for (let a = 0; a < worte.length; a++) for (let b = a; b < worte.length; b++) {
    const von = worte[a][0], bis = worte[b][1], n = eigen(von, bis); if (!n || (a === 0 && b === worte.length - 1)) continue;
    let s = 0, griff = 0;
    for (let i = von; i < bis; i++) { s += wertTaste[i]; if (i > von) griff = Math.max(griff, wertPaar[i]); }
    const x = n / ziel, wert = (x > SPIEL ? -4 * (x - SPIEL) : 0) + Math.min(1, x) + s / n + (x <= SPIEL ? .9 * griff : 0) + ((zeile.wirkungen ?? []).some((w) => w.bis > von && w.bis <= bis) ? 0.4 : 0); // was etwas ausloest, macht die Hand am liebsten selbst
    if (wert > best + 1e-9) { best = wert; wahl = [von, bis]; }
  }
  if (!wahl) return zeile;
  return { ...zeile, geschenkt: [...text].map((_, i) => i).filter((i) => frei.has(i) || i < wahl[0] || i >= wahl[1]) };
}
