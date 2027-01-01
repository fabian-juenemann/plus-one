/**
 * Die Decke merkt sich, was die Hände gespielt haben. Ist eine Zeile fertig, läuft ihre Folge aus links und rechts in der nächsten Phrase als dunkle Lücken durch die Stäbe unter dem Dach, vom Pult nach hinten.
 * Was die linke Hand tippte, sieht man links, die andere Seite bleibt fast ruhig. Je Schlag eine Lücke, um so breiter, je mehr Anschläge darin lagen. Wo niemand tippte, bleibt es hell. So behält die Decke auch den Rhythmus.
 * Je Schlag höchstens ein Anstieg an jedem Stab: Damit bleibt sie auch bei 170 Schlägen je Minute über dem Abstand des Blitzschutzes, der danach trotzdem jeden Anstieg prüft (blitzschutz.js).
 */
export const PHRASE = 16
const BREIT = [0, .40, .55, .70], JE_REIHE = 1 / 3, MINDESTENS = 6 // Breite der Lücke nach Zahl der Anschläge, Schläge von Reihe zu Reihe, so viele Anschläge braucht es für ein Bild
const klemm = x => x < 0 ? 0 : x > 1 ? 1 : x, weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }

/** @param {{s:number, l:boolean}[]} tasten Schlag und Hand @returns {{l:number, r:number}[]|null} je Schlag die Breite der Lücke links und rechts */
export function lesart(tasten) {
  if (tasten.length < MINDESTENS) return null; const ab = Math.floor(tasten[0].s), je = []
  for (const q of tasten) { const j = Math.floor(q.s - ab), x = je[j] ??= { l: 0, r: 0, erste: q.l }; x[q.l ? 'l' : 'r']++ }
  const takte = Array.from({ length: Math.min(je.length, PHRASE) }, (_, j) => { const x = je[Math.max(0, je.length - PHRASE) + j]; if (!x) return { l: 0, r: 0 }; const links = x.l === x.r ? x.erste : x.l > x.r; return links ? { l: BREIT[Math.min(3, x.l)], r: 0 } : { l: 0, r: BREIT[Math.min(3, x.r)] } })
  const n = takte.length <= 4 ? 4 : takte.length <= 8 ? 8 : PHRASE; while (takte.length < n) takte.push({ l: 0, r: 0 }); return takte
}
export class Handschrift {
  constructor(bus, uhr) {
    this.leer(); bus?.hoere?.('zeile-neu', () => { this.tasten = [] })
    bus?.hoere?.('taste', e => { if (e.richtig && !e.still && !e.geschenkt && e.zeichen !== ' ' && (e.hand === 'l' || e.hand === 'r')) this.tasten.push({ s: uhr.schlagAmOhr(), l: e.hand === 'l' }) })
    bus?.hoere?.('zeile', () => { const takte = lesart(this.tasten), s = uhr.schlagAmOhr(); this.tasten = []; if (takte) this.naechste = { ab: Math.max(Math.ceil((s + .5) / PHRASE) * PHRASE, this.frei), takte } })
  }
  leer() { this.tasten = []; this.naechste = null; this.jetzt = null; this.frei = -1e9 }
  /** Wie weit die Handschrift gerade zu sehen ist, 0 bis 1. darf: Im Break, im Aufbau und im Drop gehört die Decke anderen, dann verfällt sie. */
  bild(s, darf) {
    if (this.naechste && s >= this.naechste.ab) { if (darf && s < this.naechste.ab + 1) { this.jetzt = this.naechste; this.frei = this.jetzt.ab + 2 * PHRASE } this.naechste = null } // danach eine Phrase Pause, sonst ist es keine Antwort mehr, sondern Tapete
    const J = this.jetzt; if (!J) return 0; if (!darf || s >= J.ab + PHRASE + 1 || s < J.ab) { this.jetzt = null; return 0 } return weich((s - J.ab) / .5) * (1 - weich(s - J.ab - PHRASE))
  }
  /** Wie hell ein Stab dabei steht, 0 bis 1. S: { reihe, x } mit x unter 0 links. */
  hell(S, s) {
    const J = this.jetzt, x = s - J.ab - 1 - S.reihe * JE_REIHE, ruhe = .94 + .06 * Math.cos((s - J.ab) * Math.PI / 8); if (Math.abs(S.x) < .1) return .55 * ruhe; if (x < 0) return ruhe // im ersten Schlag kommt erst das Licht, sonst stiege es zweimal kurz hintereinander
    const j = Math.floor(x), breit = J.takte[j % J.takte.length][S.x < 0 ? 'l' : 'r']; return breit && x - j > 1 - breit ? .05 : ruhe // die Lücke endet auf dem Schlag, dort kommt das Licht zurück
  }
}
