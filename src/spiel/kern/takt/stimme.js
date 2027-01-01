/**
 * Wie eine Figur klingt. Der Ton wird im Voraus auf den Schlag gelegt, deshalb kommt er mit jedem Kopfhörer pünktlich, auch über Funk.
 * Beim ersten Durchlauf hört man nur einen sehr leisen Klick. Das Instrument kommt mit dem ersten Treffer dazu, mit jedem weiteren wird es voller.
 * Eine verfehlte Note hört man nicht: Was da ist, bleibt.
 */
/** Was sich im Lauf einer Runde aufschichtet. rolle: Klangrolle im Fingerklangsatz des Raums */
export const STIMMEN = [{ id: 'hut', rolle: 'hut', name: 'Hi-Hat' }, { id: 'trommel', rolle: 'holz', name: 'Percussion' }, { id: 'stab', rolle: 'akkord', name: 'Stab' }]
export const KLICK = .1
const klemme = (x, a, b) => Math.min(b, Math.max(a, x))

export class Stimme {
  constructor(s = STIMMEN[0]) { this.s = s; this.griff = 0; this.da = false }
  /** @param {'genau'|'weich'|'griff'|'verpasst'} guete */
  melde(guete) {
    if (guete === 'genau' || guete === 'weich') { this.da = true; this.griff = klemme(Math.max(this.griff, .45) + (guete === 'genau' ? .2 : .08), 0, guete === 'genau' ? 1 : Math.max(.8, this.griff)) }
  }
  /** Wie die nächste Note klingt. staerke 0 bis 1, hell 0 bis 1, klick: nur der leise Taktzeiger */
  ton() { return this.da && this.griff > .12 ? { klick: false, staerke: .35 + .65 * this.griff, hell: .25 + .7 * this.griff } : { klick: true, staerke: KLICK, hell: .3 } }
}

/** Was gesessen hat, läuft als Schleife weiter: nur die Anschläge, die wirklich kamen, im selben Raster. */
export class Schicht {
  /** @param {{b:number, finger?:number}[]} noten getroffene Noten ab Figurbeginn @param {number} ab Schlag, ab dem sie läuft */
  constructor({ s, noten, laenge, ab, tasten = [] }) { this.s = s; this.schlaege = [...new Set(noten.map(n => n.b))].sort((a, b) => a - b); this.finger = new Map(noten.map(n => [n.b.toFixed(3), n.finger])); this.laenge = laenge; this.ab = ab; this.bis = Infinity; this.geplant = ab - 1e-6; this.tasten = tasten }
  /** Welcher Finger diesen Schlag getippt hat. */
  note(schlag) { const b = ((schlag - this.ab) % this.laenge + this.laenge) % this.laenge, f = this.finger.get(b.toFixed(3)); return f === undefined ? null : { finger: f } }
  /** Schläge bis zu diesem, die noch niemand geplant hat. */
  faellig(bis) {
    const l = [], ende = Math.min(bis, this.bis - 1e-6); if (!this.schlaege.length || ende <= this.geplant) return l
    for (let r = Math.max(0, Math.floor((this.geplant - this.ab) / this.laenge)); ; r++) { const n = this.ab + r * this.laenge; if (n > ende) break; for (const b of this.schlaege) if (n + b > this.geplant && n + b <= ende) l.push(n + b) }
    this.geplant = ende; return l
  }
}
