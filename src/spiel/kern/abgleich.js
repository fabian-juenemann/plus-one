/**
 * Findet heraus, wie lange der Ton bis zum Ohr braucht. Funkkopfhörer verraten das dem Rechner nicht.
 * Wer im Takt gegen das Tor klopft, tut es auf das, was er hört. Der Abstand zum geplanten Schlag ist also die Verzögerung,
 * bis auf den kleinen Vorsprung, mit dem Menschen mitklopfen (im Mittel etwa 30 ms zu früh).
 */
export const VORSPRUNG = .03

/**
 * @param {number[]} klopfer Zeiten der Anschläge in Sekunden der Tonuhr
 * @param {(zeit:number)=>number} phase Lage dieser Zeit im geplanten Schlag, 0 bis 1
 * @param {number} schlagdauer in Sekunden
 * @returns {{versatz:number, streuung:number, sicher:boolean}} Sekunden. Eindeutig nur innerhalb eines Schlags.
 */
export function gleicheAb(klopfer, phase, schlagdauer) {
  let x = 0, y = 0; const p = klopfer.map(phase); for (const a of p) { x += Math.cos(a * 2 * Math.PI); y += Math.sin(a * 2 * Math.PI) }
  const n = p.length || 1, r = Math.hypot(x, y) / n, mitte = (Math.atan2(y, x) / (2 * Math.PI) + 1) % 1
  // Kreisstreuung: 0,035 Schläge sind bei 130 BPM rund 16 ms
  const streuung = Math.sqrt(Math.max(0, -2 * Math.log(Math.max(r, 1e-6)))) / (2 * Math.PI) * schlagdauer
  let versatz = mitte * schlagdauer + VORSPRUNG; if (versatz > schlagdauer * .97) versatz -= schlagdauer // wer genau draufklopft, liegt nicht einen ganzen Schlag zurück
  return { versatz: Math.max(0, versatz), streuung, sicher: p.length >= 5 && streuung < .06 }
}
/**
 * Die ersten beiden Schläge sucht man den Takt noch, und wer einmal danebenhaut, soll nicht alles verderben: höchstens zwei Ausreißer fallen weg.
 * Nur wenn der Rest schon erkennbar im Takt liegt, sonst findet man in jedem planlosen Klopfen acht passende Schläge (50 von 300, jetzt unter 2 Prozent).
 */
export function bereinige(klopfer, phase, schlagdauer) {
  let l = klopfer.slice(klopfer.length >= 10 ? 2 : 0); const streu = x => gleicheAb(x, phase, schlagdauer).streuung
  if (streu(l) > .065) return l
  for (let k = 0; k < 2 && l.length > 8 && streu(l) > .035; k++) l = l.map((_, i) => l.filter((_, j) => j !== i)).reduce((a, b) => streu(b) < streu(a) ? b : a)
  return l
}
export class Abgleich {
  /** Hört die Anschläge einer Klopfzeile ab, einer je Bass. jetzt(tStempel) rechnet einen Ereignisstempel in Tonzeit um. */
  constructor({ bus, uhr, tonzeit, fertig }) {
    this.klopfer = []; this.an = false
    bus.hoere('zeile-neu', z => { this.an = !!z?.klopfen; if (this.an) this.klopfer = [] })
    bus.hoere('taste', e => { if (this.an && e.richtig && !e.still) this.klopfer.push(tonzeit(e.t)) })
    bus.hoere('zeile', () => { if (!this.an) return; this.an = false; const s = 60 / uhr.bpmBei(uhr.schlagGeplant()); const phase = z => { const q = uhr.schlagFuer(z); return q - Math.floor(q) }, l = bereinige(this.klopfer, phase, s); fertig({ ...gleicheAb(l, phase, s), zahl: this.klopfer.length }) })
  }
}
