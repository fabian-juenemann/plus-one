/**
 * Wie viel die Kombo von diesem Spieler verlangt: Schwellen, Rettung, Halten, Marken der Serie, volles Tempo. Gemessen wird in spieler.js, hier wird nur gerechnet.
 * Maßstab ist das Erlebnis, nicht die Zahl der Anschläge: Jeder soll ähnlich viel Zeit auf x2, x3 und x4 verbringen und ähnlich oft eine Antwort bekommen, ob mit 20 oder mit 300 Anschlägen je Minute.
 * Nichts davon steht irgendwo zu lesen. Wer besser wird, merkt es, weil die Schwellen seinem Können nur langsam folgen.
 */
/**
 * Je Stufe: anteil der Schreibzeit auf mindestens dieser Stufe. Zwei Grenzen halten das Erlebnis gleich, weil derselbe Anteil bei schnellen Händen alle paar Sekunden ein Auf und Ab heißt und bei langsamen eine Viertelstunde Warten:
 * oft:    seltener als alle so viele Minuten neu erreicht? Dann leichter, höchstens bis zum Anteil deckel.
 * eng:    öfter als alle so viele Minuten? Dann schwerer, mindestens bis zum Anteil boden.
 * weg:    so viele Minuten fehlerfrei am Stück genügen immer.
 * x4 im Mittel alle sieben Minuten, früher anderthalbmal am Abend: Bei zwei Stunden hätte man sie nach der ersten vergessen. In einer schwachen Viertelstunde bleibt sie trotzdem aus.
 */
export const ZIEL = [{ anteil: .45, deckel: .65, boden: .18, oft: 2.5, eng: 1.2, weg: 1.5 }, { anteil: .18, deckel: .42, boden: .07, oft: 5, eng: 2.5, weg: 3.6 }, { anteil: .095, deckel: .33, boden: .035, oft: 7.5, eng: 5.8, weg: 6.5 }]
/** Unter diesen Schwellen wäre eine Stufe geschenkt */ export const MINDESTENS = [6, 12, 20]
/** Marken der Serie: im Mittel eine in so vielen Sekunden Schreibzeit, jede folgende um WEITER größer, aber nie mehr als SPANNE Minuten weg */
export const MARKE_ALLE = 80, WEITER = 1.6, SPANNE = 2.2
/** Was jemand schafft, wenn er gut drauf ist, gegen sein übliches Tempo */ const FLINK = 1.3
const NAH = 1.3, ANTEIL_RETTUNG = [.33, .22, .16], ZEIT_RETTUNG = [14, 20, 26] // Sekunden
export const klemme = (x, a, b) => Math.min(b, Math.max(a, x))

/** So viele richtige Anschläge holen eine verlorene Stufe zurück: ein Teil ihrer Schwelle, nie mehr als eine halbe Minute Arbeit. */
export const rettung = (S, tempo) => S.map((x, i) => Math.round(klemme(Math.min(x * ANTEIL_RETTUNG[i], tempo * ZEIT_RETTUNG[i] / 60), 2 + i, 60)))
/** So viele, bis eine Stufe fest ist: etwa acht Sekunden */
export const halten = (S, tempo) => Math.round(klemme(Math.min(tempo * 8 / 60, S[0] / 2), 3, 40))

/** Fehlerfreie Strecken, wie sie bei dieser Hand kommen, immer dieselben. Genug eigene geben die Form vor, sonst eine übliche: Fehler kommen in Nestern. serie: mittlere Länge */
export function strecken(serie, eigene = [], n = 9000) {
  let saat = 20261225; const los = () => (saat = saat * 16807 % 2147483647) / 2147483647, l = [], q = 1 / (1 + serie); let summe = 0
  const mittel = eigene.reduce((a, x) => a + x, 0) / Math.max(1, eigene.length), form = eigene.length >= 60 && mittel > 0
  for (let nest = 1, i = 0; summe < n * Math.max(1, serie / 12) || l.length < 300; i++) { if (i % 6 === 0) nest = [.55, 1, 1.45][Math.floor(los() * 3)]
    const x = form ? Math.floor(eigene[(Math.floor(i / 8) * 37 + i) % eigene.length] * serie / mittel + los()) : Math.floor(Math.log(1 - los()) / Math.log(1 - Math.min(.9, q / nest))); l.push(x); summe += x + 1 }
  return l
}
/**
 * Was eine Reihe fehlerfreier Strecken mit diesen Schwellen gebracht hätte. Dieselben Regeln wie in kombo.js, nur strecken- statt anschlagsweise gerechnet, der Test vergleicht beide.
 * @returns {{anteil:number[], auf:number[], n:number, je:number[]}} anteil mindestens auf x2, x3, x4, wie oft jede neu erreicht wurde, richtige Anschläge, davon je Stufe
 */
export function spiele(l, S, R) {
  const je = [0, 0, 0, 0], auf = [0, 0, 0], fuer = r => 1 + (r >= S[0]) + (r >= S[1]) + (r >= S[2]), unten = s => s > 1 ? S[s - 2] : 0; let stufe = 1, reihe = 0, rest = 0, von = 0, oStufe = 0, oReihe = 0
  for (let i = 0; i < l.length; i++) {
    if (i) { if (stufe > 1) { oStufe = stufe; oReihe = reihe; rest = von = R[stufe - 2]; reihe = unten(--stufe) } else { reihe = 0; rest = 0 } }
    let n = l[i]; if (!n) continue
    if (rest) {
      if (n < rest) { je[stufe - 1] += n; reihe += n; rest -= n; continue }
      je[stufe - 1] += rest - 1; reihe = Math.max(reihe + rest, oReihe + von); n -= rest; rest = 0; stufe = Math.max(oStufe, fuer(reihe)); if (stufe > oStufe) auf[stufe - 2]++; je[stufe - 1]++
    }
    while (n) { const b = S[stufe - 1], bis = b ? b - reihe : Infinity; if (n < bis) { je[stufe - 1] += n; reihe += n; break } je[stufe - 1] += bis - 1; reihe = b; stufe = fuer(b); je[stufe - 1]++; n -= bis; auf[stufe - 2]++ }
  }
  const n = je[0] + je[1] + je[2] + je[3], g = Math.max(1, n); return { anteil: [(n - je[0]) / g, (je[2] + je[3]) / g, je[3] / g], auf, n, je }
}
/** Die nächste Marke nach m. Zwei liegen immer mindestens acht Sekunden auseinander, sonst wird es ein Zahlenregen. */
export const weiter = (m, tempo) => Math.ceil(m + klemme(m * (WEITER - 1), Math.max(3, tempo * 8 / 60), Math.max(6, tempo * SPANNE)))
/** Die erste Marke: die kleinste, bei der er im Mittel höchstens alle MARKE_ALLE Sekunden eine erreicht. */
export function ersteMarke(l, tempo) {
  const minuten = l.reduce((a, x) => a + x + 1, 0) / tempo, zahl = a => { let z = 0; const M = [a]; for (const x of l) for (let i = 0; ; i++) { M[i] ??= weiter(M[i - 1], tempo); if (x < M[i]) break; z++ } return z }
  let a = 4, b = 600; while (a < b) { const m = (a + b) >> 1; if (zahl(m) / minuten > 60 / MARKE_ALLE) a = m + 1; else b = m } return a
}
/** @param {{tempo:number, serie:number}} spieler @param {number[]} [eigene] seine Strecken von zuletzt */
export function mass({ tempo, serie }, eigene = []) {
  const l = strecken(serie, eigene), S = [], minuten = l.reduce((a, x) => a + x + 1, 0) / tempo
  // die kleinste Schwelle, bei der er nicht zu oft oben ist, eine Stufe nach der anderen. Zweimal, weil die obere Stufe beim Fehler auf die untere zurückfällt und sie damit häufiger macht
  for (let j = 0; j < 3; j++) S[j] = Math.max(MINDESTENS[j], Math.round(serie * [1.6, 4.5, 8][j]))
  const zuOft = (e, i) => { const Z = ZIEL[i], a = e.anteil[i], je = e.auf[i] / minuten; return a > Z.anteil && (a > Z.deckel || je > 1 / Z.oft) || a > Z.boden && je > 1 / Z.eng }
  for (let runde = 0; runde < 2; runde++) for (let i = 0; i < 3; i++) {
    const danach = S.slice(), stelle = m => { S[i] = m; for (let j = i + 1; j < 3; j++) S[j] = Math.max(danach[j], Math.ceil(S[j - 1] * NAH)) }; let a = Math.max(MINDESTENS[i], i ? Math.ceil(S[i - 1] * NAH) : 0), b = Math.max(a, Math.round(ZIEL[i].weg * tempo))
    while (a < b) { const m = (a + b) >> 1; stelle(m); if (zuOft(spiele(l, S, rettung(S, tempo)), i)) a = m + 1; else b = m } stelle(a)
  }
  return { schwellen: S, rettung: rettung(S, tempo), halten: halten(S, tempo), marke: ersteMarke(l, tempo) }
}
/** Volles Tempo ist sein schnelles, sauber heißt nicht viel schlechter als sonst. */
export const eigenesTempo = ({ tempo, genau }) => ({ volles: Math.round(tempo * FLINK), sauber: Math.round(klemme(genau - .02, .8, .92) * 1000) / 1000 })

/**
 * Nach der ersten Messung gibt es echte Zeiten einschließlich der
 * langen Strecken über vier. Die alte Modellrechnung kennt diese nicht.
 * Die typische fehlerfreie Strecke ergibt die Länge der Schritte. Bei
 * geometrischen Fehlern dauert das Warten auf n Richtige in etwa
 * r * (exp(n/r)-1) Anschläge. Der Logarithmus kehrt das Maß um.
 * Die Korrektur beruht nur auf dieser Hand, mit zweieinhalb
 * gedachten Ankünften als Starthilfe in den ersten Minuten.
 */
export function handmass(spieler, strecken, zeit, vier) {
  const t = spieler.tempo
  let sum = 0, n = 0
  for (let i = strecken.length - 2; i >= 0 && n < 128; i--, n++) sum += strecken[i]
  const w = Math.min(.72, n / 50), r = klemme((1 - w) * spieler.serie + w * sum / Math.max(1, n), 2, 400)
  const basis = r * Math.log1p(t / r)
  const a = Math.round(Math.max(6, Math.min(.76 * t, basis * .98)))
  const b = Math.round(Math.max(12, 1.41 * a, Math.min(1.75 * t, basis * 2.03)))
  // Nur am Rand eines Laufs. Ein Ausreißer kann die Hürde nicht verschieben.
  const rate = (vier + 2.5) / (zeit / 420000 + 2.5)
  const korrektur = klemme(rate ** 1.14, .59, 2.3)
  const strecke = basis * (1.59 + .99 * Math.min(1, r / 85) + .55 * Math.min(1, r / t))
  const c = Math.round(Math.max(20, b + 5, (b + Math.min(3.1 * t, strecke)) * korrektur))
  return { schwellen: [a, b, c], marke: Math.max(6, Math.round(1.3 * basis)) }
}
