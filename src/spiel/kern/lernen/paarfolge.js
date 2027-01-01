// Abstand in geschriebenen Zeilen. Eine geliehene Vorschau löst keinen Termin ein.
const buchstabe = (c) => /^\p{L}$/u.test(c);
const reif = (p, vorher) => p.alter + vorher >= (p.woerter.length === 1 ? 3 : 15);

export function anderesWort(text, p, geschenkt = []) {
  for (const m of text.toLowerCase().matchAll(/\p{L}+/gu)) {
    if (p.woerter.includes(m[0])) continue;
    for (let i = m[0].indexOf(p.paar); i >= 0; i = m[0].indexOf(p.paar, i + 1)) {
      if (!geschenkt.includes(m.index + i) && !geschenkt.includes(m.index + i + 1)) return true;
    }
  }
  return false;
}

export class Paarfolge {
  constructor(roh) {
    this.offen = (Array.isArray(roh) ? roh : []).slice(-8).filter((p) => p && typeof p.paar === 'string' && /^\p{L}{2}$/u.test(p.paar) &&
      Number.isInteger(p.alter) && p.alter >= 0 && p.alter < 48 && Array.isArray(p.woerter) && [1, 2].includes(p.woerter.length) &&
      p.woerter.every((w) => typeof w === 'string' && w.length <= 70 && w.includes(p.paar))).map((p) => ({ ...p, woerter: p.woerter.slice() }));
  }
  spaeter(vor) {
    const vorher = vor && !vor.messen && !vor.probe ? 1 : 0;
    return this.offen.filter((p) => !reif(p, vorher) || (vorher && reif(p, 0) && anderesWort(vor.text, p, vor.geschenkt)));
  }
  jetzt(vor) {
    // Bleibt ein seltenes Paar länger offen, dürfen die kurzen Sätze trotzdem kommen.
    const p = this.faellig(vor);
    return p && p.alter <= (p.woerter.length === 1 ? 3 : 15);
  }
  faellig(vor) {
    const spaeter = this.spaeter(vor);
    const l = this.offen.filter((p) => !spaeter.includes(p));
    // Fehlt ein seltenes Paar im Raum, blockiert es nicht die übrigen.
    return l.length ? l[l[0].alter % l.length] : null;
  }
  zeile(text, protokoll) {
    if (!protokoll.length) return;
    const neu = [];
    for (let i = 1; i < protokoll.length; i++) {
      const a = protokoll[i - 1], b = protokoll[i];
      if (!a.ok || b.nurUmschalt || a.i + 1 !== b.i || !buchstabe(text[a.i]) || !buchstabe(text[b.i])) continue;
      const paar = (a.soll + b.soll).toLowerCase(), p = this.offen.find((x) => x.paar === paar);
      if (b.ok && (!p || !reif(p, 0) || b.ms === null)) continue;
      let von = a.i, bis = b.i + 1;
      while (von && buchstabe(text[von - 1])) von--;
      while (bis < text.length && buchstabe(text[bis])) bis++;
      const wort = text.slice(von, bis).toLowerCase();
      if (!b.ok) {
        if (p) p.alter = 48;
        if (!neu.some((x) => x.paar === paar)) neu.push({ paar, alter: 0, woerter: [wort] });
      } else if (!p.woerter.includes(wort)) {
        if (p.woerter.length === 2) p.alter = 48;
        else p.woerter.push(wort);
      }
    }
    this.offen = this.offen.filter((p) => ++p.alter < 48).concat(neu).slice(-8);
  }
  alsJSON() { return this.offen.map((p) => ({ ...p, woerter: p.woerter.slice() })); }
}
