/**
 * Was der Raum im Drop ruft. In den Texten steht es in {jetzt:…}, dann gilt genau das, auch mit einem Komma darin. Ohne Marke oder wenn sie zu lang ist: das Ende der letzten Zeile, so viele Wörter, bis es allein trägt.
 * „Mach alles an“ wird „alles an“, „Und Licht“ bleibt „Licht“.
 * @param {string} text @param {number} [hoechstens] Zeichen, sonst bleibt nur das letzte Wort @param {{name:string, von:number, bis:number}[]} [wirkungen] der Zeile
 */
export function rufwort(text, hoechstens = 16, wirkungen = []) {
  const m = wirkungen.find(x => x.name === 'jetzt'), marke = m ? text.slice(m.von, m.bis).replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, '') : ''; if (marke && marke.length <= hoechstens) return marke
  const w = text.trim().split(/\s+/).map(x => x.replace(/[^\p{L}\d-]/gu, '')).filter(Boolean); if (!w.length) return ''
  let n = 1; const zahl = () => w.slice(-n).join('').length, haupt = /^\p{Lu}\p{L}{2,}$/u.test(w.at(-1)) && w.length > 1
  while (!haupt && n < w.length && zahl() < 5) n++
  const ruf = w.slice(-n).join(' '); return ruf.length <= hoechstens ? ruf : w.at(-1)
}
