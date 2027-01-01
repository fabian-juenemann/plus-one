// Erste Versuche im eigenen Takt. Ein Wortanfang nach einem Leerzeichen enthält Lesezeit.
import { tasteFuer } from './tastatur.js';

const FENSTER = 12, TAKTE = 41, SUCHE = [1.5, 1.8];
const zeit = (x) => Number.isFinite(x) && x > 0 && x <= 6000;
const mitte = (l) => (l[(l.length - 1) >> 1] + l[l.length >> 1]) / 2;

// i innen, a Anfang, Großbuchstaben mit Suche, x daneben.
function stand(folge) {
  let anfang = 0, fehlt = 0, sucht = 0, zuletzt = 0, rein = 0;
  for (let i = 0; i < folge.length; i++) {
    const c = folge[i];
    if (c === 'x') fehlt++;
    if (c === 'a') anfang++;
    if (c === 'A' || c === 'I') { sucht++; if (i >= folge.length - 8) zuletzt++; }
    rein = c === 'i' || c === 'a' ? rein + 1 : 0;
  }
  const genug = folge.length === FENSTER && fehlt <= 2 || anfang >= 8 && !fehlt;
  const sitzt = genug && sucht <= 1 && rein >= 4;
  return { folge, sucht: zuletzt >= 3, wert: sitzt ? 1 : zuletzt >= 3 || folge.length - fehlt < 4 ? 0 : .5 };
}

export class Gelegenheiten {
  constructor(roh) {
    this.tasten = new Map();
    this.zeiten = [0, 1].map((i) => Array.isArray(roh?.[i]) ? roh[i].slice(-TAKTE).filter(zeit) : []);
    this.geordnet = this.zeiten.map((l) => l.slice().sort((a, b) => a - b));
    for (const [k, f] of Object.entries(roh?.[2] ?? {})) {
      if (tasteFuer(k) && typeof f === 'string' && /^[iaIAx]{1,12}$/.test(f)) this.tasten.set(k, stand(f));
    }
  }
  von(k) { return this.tasten.get(k); }
  nimm({ soll, ist, vor, richtig, ms, unterbrochen }) {
    if (unterbrochen || (richtig && !zeit(ms))) return;
    if (!richtig && ist && tasteFuer(soll)?.klein === ist && soll !== ist) return;
    const k = soll.toLowerCase(), anfang = vor === ' ' || vor === null;
    let c = 'x';
    if (richtig) {
      const l = this.geordnet[+anfang], sucht = l.length >= 4 && ms > SUCHE[+anfang] * mitte(l);
      c = anfang ? (sucht ? 'A' : 'a') : (sucht ? 'I' : 'i');
      if (/^\p{L}$/u.test(k)) {
        const zeitreihe = this.zeiten[+anfang], x = Math.max(1, Math.round(ms));
        // Der Median ist beim nächsten Anschlag schon da.
        if (zeitreihe.length === TAKTE) l.splice(l.indexOf(zeitreihe.shift()), 1);
        let i = l.length; while (i && l[i - 1] > x) i--;
        l.splice(i, 0, x); zeitreihe.push(x);
      }
    }
    const f = (this.von(k)?.folge ?? '') + c;
    this.tasten.set(k, stand(f.slice(-FENSTER)));
  }
  alsJSON() { return [...this.zeiten.map((l) => l.slice()), Object.fromEntries([...this.tasten].map(([k, t]) => [k, t.folge]))]; }
}
