/**
 * Aufgenommener Tanz für die Foto-Puppen: echte Bewegungen, auf Schläge umgerechnet.
 *   const B = new Bewegung(await (await fetch('/menschen/bewegung.bin')).arrayBuffer()), W = new Float32Array(WERTE)
 *   B.werte(m, schlag, { mischung: [ruhig, groove, wild, arme], energie, takt, gleich }, W)
 * Eine reine Funktion: kein Gedächtnis, der Schlag darf stehen, springen und rückwärts laufen. Jeder Mensch hat seinen eigenen Tänzer, eigene Größe, eigenen Versatz und wechselt auf Taktgrenzen.
 */
export const WERTE = 24
/** Wo was in W steht. Winkel im Bogenmaß wie in gelenk() von tanz.js (nicken, wenden, neigen) gegen den Elternknochen, Wege in Metern (hoch höchstens etwa 0: Das Stehen ist oben). Immer nur die Abweichung von der Ruhe, so passt es zu jeder Haltung. */
export const PLATZ = { becken: 0, beckenDreh: 3, bauch: 6, brust: 9, kopf: 12, oberarmL: 15, unterarmL: 16, oberarmR: 17, unterarmR: 18 }
export const STUFEN = ['ruhig', 'groove', 'wild', 'arme']
const N = 19, EIGENE = 5, NEUES = [.3, .25, .3, .5], BLENDE = 4, HANDTEMPO = [.10, .15, .19, .20], MISCHUNG = [0, 1, 0, 0], SAUM = .2, A = new Float64Array(5)
/** Seitenverkehrt: Was nach links ging, geht nach rechts, und die Arme tauschen. */
const TAUSCH = Uint8Array.from({ length: N }, (_, i) => i < 15 ? i : i < 17 ? i + 2 : i - 2), ZEICHEN = Float32Array.from({ length: N }, (_, i) => i === 0 || i >= 15 || (i > 3 && i % 3 !== 0) ? -1 : 1)
/** Zufall aus zwei Zahlen, 0 bis 1, immer derselbe. */
const wurf = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15 | 0, 0xc2b2ae35); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296 }
const weich = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), rest = (a, b) => ((a % b) + b) % b

/** Wert aus einer gemessenen Verteilung, gegeben durch ihre Stellen bei 5, 25, 50, 75 und 95 von 100. u: 0 bis 1. */
const verteilt = (u, q) => { const x = Math.min(3.999, Math.max(0, u < .25 ? (u - .05) / .2 : u < .75 ? 1 + (u - .25) / .25 : 3 + (u - .75) / .2)), i = Math.floor(x); return q[i] + (q[i + 1] - q[i]) * (x - i) }

/**
 * Wie jemand nach dem Drop springt. Gemessen an sechs echten Drops mit 53 Leuten: Fast alle sind auf der Eins da, aber niemand springt genau wie der andere.
 * s: Schlag, seit: Schläge seit der Eins. Zurück kommt versatz in Schlägen (plus heißt später, einsetzen als flug(s - versatz)) und hoehe 0 bis 1 für den laufenden Sprung, 0 heißt Pause.
 * Gewechselt wird die Höhe nur bei der Landung, der Versatz gleitet. So springt nichts im Bild.
 */
export function sprung(m, s, seit = 99, aus = { versatz: 0, hoehe: 0 }) {
  const a = Math.round(m.samen), n = Math.floor(s), wackel = k => verteilt(wurf(a, 21000 + k), [-.11, -.045, 0, .045, .11]), eigen = verteilt(wurf(a, 81), [-.2, -.09, .01, .07, .2])
  const v = (eigen + wackel(n) + (wackel(n + 1) - wackel(n)) * weich(s - n)) * (.6 + .4 * weich(seit / 16)), eng = .13 + .2 * weich((seit - 1) / 4); aus.versatz = Math.max(-eng, Math.min(eng, v))
  const k = Math.floor(s - aus.versatz), los = seit - (s - k)      // k: der Schlag, auf dem dieser Sprung begann, los: wie viele Schläge nach der Eins das war
  const spaet = wurf(a, 82) < .12 ? 1 + Math.floor(wurf(a, 83) * 4) : 0, dabei = wurf(a, 84) < .81, anteil = verteilt(wurf(a, 85), [0, .06, .09, .2, .38])
  // Pausen: in je acht Schlägen höchstens eine, meist einen oder zwei Schläge lang. Auf der Eins macht niemand Pause
  const block = Math.floor(k / 8), lang = [1, 1, 1, 2, 2, 5][Math.floor(wurf(a, 23000 + block) * 6)], ab = Math.floor(wurf(a, 25000 + block) * (9 - lang)), x = k - block * 8, pause = los > 1.5 && wurf(a, 27000 + block) < anteil * 8 / 2 && x >= ab && x < ab + lang
  aus.hoehe = los < spaet - .5 || pause ? 0 : Math.min(1, verteilt(wurf(a, 86), [.44, .51, .7, .83, 1]) * verteilt(wurf(a, 29000 + k), [.45, .7, 1, 1.15, 1.35]) * (dabei ? 1 : .3)); return aus
}

/**
 * Wie jemand ausweicht, an dem sich einer vorbeischiebt. abstand: Meter von ihm zum Weg des Gehenden, seite: 1 oder -1, dorthin geht er. sekunden: Zeit seit dem Vorbeigehen, davor negativ.
 * Zurück kommt { versatz in Metern, dreh in Grad, neig im Bogenmaß wie in gelenk() }, alles schon mit Vorzeichen. In stehenden Mengen gemessen (Nicolas und andere 2019, doi 10.1038/s41598-018-36711-7): fast nur zur Seite, direkt am Weg gut 20 cm,
 * eine Körperhälfte weiter nur noch halb so viel, dahinter rücken alle zurück. Drehung und Neigung aus 100STYLE, CrowdAvoidance_ID. Begrenzt auf 12 cm und 20 Grad, mehr trägt ein Foto nicht.
 */
export function weicht(abstand, seite, sekunden, aus = { versatz: 0, dreh: 0, neig: 0 }) {
  const mass = 2 ** (-Math.max(0, Math.abs(abstand) - .22) / .25), auf = (t, an, ab, dauer) => weich((t - an) / 1.2) * (1 - weich((t - ab) / dauer)), h = auf(sekunden, -1.3, .35, 1.9), k = auf(sekunden, -1.5, .2, 1.7)     // Kopf und Schultern gehen vor, das Becken folgt
  aus.versatz = seite * Math.min(.12, .21 * mass) * h; aus.dreh = seite * Math.min(20, 80 * mass) * k; aus.neig = -seite * Math.min(.09, .1 * mass) * k; return aus
}

/** Abstand der Handgelenke beim Klatschen in Metern, über dem Aufprall, je Zehntelsekunde davor und danach. Median aus elf Folgen von fünf Leuten (CMU, Hühnertanz): Zu geht es in gut einer Zehntelsekunde, auf dreimal so langsam. */
const VOR = [0, .26, .43, .47, .49, .49], NACH = [0, .07, .17, .32, .40, .42], tafel = (T, t) => { const x = Math.min(4.999, Math.max(0, t * 10)), i = Math.floor(x); return T[i] + (T[i + 1] - T[i]) * weich(x - i) }
/**
 * Klatschen im Takt. auf: auf welchem Schlag (1 und jeder 2 heißt Zwei und Vier). abstand in Metern (0: Aufprall), seit und bis: Sekunden seit dem letzten und bis zum nächsten Aufprall,
 * zusammen: ob das Foto mit geschlossenen Händen dran ist. Jeder hat seinen eigenen kleinen Versatz (versatz in Sekunden, siehe Bewegung.versatz), sonst klatschen alle in einem Bild.
 */
export function klatschen(s, { takt = .46, jeder = 2, auf = 1, versatz = 0 } = {}, aus = { abstand: 0, seit: 0, bis: 0, zusammen: false }) {
  const x = rest(s - versatz / takt - auf, jeder) * takt, bis = jeder * takt - x, a = tafel(VOR, bis), b = tafel(NACH, x), k = .06, h = Math.max(0, k - Math.abs(a - b)) / k
  aus.seit = x; aus.bis = bis; aus.abstand = Math.max(0, Math.min(a, b) - h * h * k * .25); aus.zusammen = bis < .02 || x < .07; return aus
}

/** Wie weit jemand an der Stelle ich hinter der Grenze zwischen zwei Stufen steht, 0 bis 1. Am Rand wird der Übergang schmal, damit eine Stufe mit Gewicht 0 wirklich niemanden mehr hat. */
const hinter = (ich, g, summe) => { const breit = Math.min(SAUM, 2 * g, 2 * (summe - g)); return breit < 1e-9 ? +(g < summe / 2) : weich((ich - g) / breit + .5) }

export class Bewegung {
  constructor(puffer) {
    const v = new DataView(puffer); if (v.getUint32(0, true) !== 0x31574542) throw Error('bewegung.bin: falsches Format')
    const n = v.getUint32(4, true), k = JSON.parse(new TextDecoder().decode(new Uint8Array(puffer, 8, n))); if (k.kanaele !== N) throw Error(`bewegung.bin: ${k.kanaele} Kanäle statt ${N}`)
    this.je = k.jeSchlag; this.mass = Float32Array.from(k.grenze, g => g / 127); this.stuecke = k.stuecke; this.gesten = k.gesten ?? []; this.werteRoh = new Int8Array(puffer, 8 + n)
    this.stufen = STUFEN.map((_, i) => this.stuecke.filter(s => s.stufe === i)); this.stufen.forEach((l, i) => { if (!l.length) throw Error(`bewegung.bin: keine Bewegung für ${STUFEN[i]}`) }); this.puffer = new Float32Array(N)
    this.frische = this.stufen.map(l => l.filter(s => s.neu)); this.stufen = this.stufen.map(l => l.some(s => !s.neu) ? l.filter(s => !s.neu) : l)     // Stücke mit neu sind deutlich verschieden von allen anderen (vielfalt.mjs). Sie kommen öfter dran, als ihre Zahl es ergäbe, im ruhigen Teil seltener, weil sie größer ausfallen
    this.gangHz = k.gangHz ?? 16; this.gaenge = k.gaenge ?? []; this.gangarme = k.gangarme ?? []; this.musterListe = k.muster ?? []; this.einmalListe = k.einmal ?? []; this.drehungen = k.drehungen ?? []
    for (const q of this.gaenge) { const d = this.werteRoh, C = N + 3; q.weg = new Float32Array(q.n); q.schritte = new Float32Array(q.n); const y = Array.from({ length: q.n }, (_, i) => d[q.ab + i * C + 1]).sort((a, b) => a - b); q.oben = y[Math.floor(q.n * .97)] * this.mass[1]; for (let i = 1; i < q.n; i++) { const o = q.ab + i * C; q.weg[i] = q.weg[i - 1] + (d[o + N] + d[o - C + N]) / 160 / this.gangHz; q.schritte[i] = q.schritte[i - 1] + (d[o + N + 2] - d[o - C + N + 2] + 256) % 256 / 256 } }
    // Wer wippt, geht in die Knie und wird nicht größer: Der höchste Punkt eines Stücks ist das aufrechte Stehen, von dort geht es nach unten
    for (const q of [...this.stuecke, ...this.gesten, ...this.musterListe]) { const n = q.schlaege * this.je, y = Array.from({ length: n }, (_, i) => this.werteRoh[q.ab + i * N + 1]).sort((a, b) => a - b); q.oben = y[Math.floor(n * .97)] * this.mass[1] }
    for (const q of this.stuecke) q.arm = this._ruhigeHand(q, q.stufe)
  }
  /**
   * Wie weit die Armwinkel eines Stücks verkleinert werden, damit die Hand im Mittel nicht schneller ist als HANDTEMPO (m/s bei 128 Schlägen, Arm .28 und .25 m, ohne den Weg des Körpers).
   * Aufgenommen wurde mit viel Platz. Im vollen Club bleiben die Hände klein, das Gewicht wandert weiter.
   */
  _ruhigeHand(q, stufe) {
    const d = this.werteRoh, M = this.mass, l = q.schlaege * this.je; let schnell = 0
    for (const c of [15, 17]) { let weg = 0; for (let i = 0; i < l; i++) { const a = q.ab + i * N, b = q.ab + (i + 1) % l * N, o = (d[b + c] - d[a + c]) * M[c], u = o + (d[b + c + 1] - d[a + c + 1]) * M[c + 1]; weg += Math.hypot(.28 * o, .25 * u) } schnell = Math.max(schnell, weg / l * this.je / .469) }
    return Math.min(1, HANDTEMPO[stufe] / Math.max(schnell, 1e-6))
  }
  /** Zählt k-mal das Stück q an der Stelle t (in Schlägen) zu aus ab o. Stücke laufen am Ende weich in ihren Anfang. */
  _dazu(q, t, k, spiegel, aus, o, arm = 1) {
    const d = this.werteRoh, M = this.mass, l = q.schlaege * this.je, x = rest(t, q.schlaege) * this.je, i = Math.floor(x), f = x - i, a = q.ab, p1 = a + i % l * N, p0 = a + (i + l - 1) % l * N, p2 = a + (i + 1) % l * N, p3 = a + (i + 2) % l * N
    const f2 = f * f, f3 = f2 * f, w0 = (-f3 + 2 * f2 - f) * .5 * k, w1 = (3 * f3 - 5 * f2 + 2) * .5 * k, w2 = (-3 * f3 + 4 * f2 + f) * .5 * k, w3 = (f3 - f2) * .5 * k; aus[o + 1] -= q.oben * k
    if (spiegel) for (let c = 0; c < N; c++) { const e = TAUSCH[c]; aus[o + c] += (d[p0 + e] * w0 + d[p1 + e] * w1 + d[p2 + e] * w2 + d[p3 + e] * w3) * M[e] * ZEICHEN[c] * (c < 15 ? 1 : arm) }
    else for (let c = 0; c < N; c++) aus[o + c] += (d[p0 + c] * w0 + d[p1 + c] * w1 + d[p2 + c] * w2 + d[p3 + c] * w3) * M[c] * (c < 15 ? 1 : arm)
  }
  /** Siehe sprung() und weicht() oben, hier nur zum bequemen Aufruf. */
  sprung(m, s, seit, aus) { return sprung(m, s, seit, aus) }
  weicht(abstand, seite, sekunden, aus) { return weicht(abstand, seite, sekunden, aus) }
  klatschen(m, s, { takt = .46, ...rest } = {}, aus) { return klatschen(s, { takt, versatz: this.versatz(m, s), ...rest }, aus) }
  /**
   * Jemand schiebt sich durch die Menge, im Dreiviertelprofil nach rechts durchs Bild. Aufgenommen, in Sekunden und nicht im Takt: So geht ein echter Mensch durch Leute.
   * arme: 'frei', 'getraenk' (rechter Arm oben), 'getraenk_l', 'schuetzt' (Hand vor der Brust), 'tastet'. nachLinks: seitenverkehrt, dann ist auch der erhobene Arm der andere.
   * Zurück kommt immer dasselbe Objekt: weg in Metern seit dem Anfang (ungleichmäßig, mit Stehen und Stocken), tempo in m/s, phase 0 bis 1 über einen Doppelschritt (0: der linke Fuß setzt auf, .5: der rechte, nachLinks umgekehrt),
   * schulter in Grad gegen den Weg (plus: Brust zur Kamera), W wie bei werte(), in den Achsen des Bildes, dauer des Gangs in Sekunden. Danach beginnt der Gang von vorn, weg wächst weiter.
   */
  gang(saat, sekunden, { arme = 'frei', nachLinks = false } = {}, W = null) {
    const G = this.gaenge, g = this.g ??= { weg: 0, tempo: 0, phase: 0, schulter: 0, dauer: 0, art: '', W: new Float32Array(WERTE) }; if (!G.length) return null
    const q = G[Math.floor(wurf(saat, 70) * G.length)], d = this.werteRoh, M = this.mass, C = N + 3, x = Math.max(0, sekunden) * this.gangHz, runde = Math.floor(x / (q.n - 1)), y = x - runde * (q.n - 1), i = Math.floor(y), f = y - i, p1 = q.ab + i * C, p2 = p1 + C, p0 = i ? p1 - C : p1, p3 = i < q.n - 2 ? p2 + C : p2, f2 = f * f, f3 = f2 * f, w0 = (-f3 + 2 * f2 - f) * .5, w1 = (3 * f3 - 5 * f2 + 2) * .5, w2 = (-3 * f3 + 4 * f2 + f) * .5, w3 = (f3 - f2) * .5
    const an = c => d[p0 + c] * w0 + d[p1 + c] * w1 + d[p2 + c] * w2 + d[p3 + c] * w3, aus = W ?? g.W, v1 = d[p1 + N] / 80, v2 = d[p2 + N] / 80, schritt = (d[p2 + N + 2] - d[p1 + N + 2] + 256) % 256; aus.fill(0)
    // Am Ende geht es in den Anfang über, damit auch ein langer Weg nicht springt. Beide Enden liegen auf einem Aufsetzen des linken Fußes
    const naht = weich((y - (q.n - 1 - this.gangHz / 2)) / (this.gangHz / 2)), start = weich(y / (this.gangHz / 2)) * +(runde > 0) + +(runde === 0)
    for (let c = 0; c < N; c++) aus[c] = an(c) * M[c] * (1 - naht) * start; aus[1] -= q.oben
    g.tempo = v1 + (v2 - v1) * f; g.weg = runde * q.weg[q.n - 1] + q.weg[i] + (v1 * f + (v2 - v1) * f2 / 2) / this.gangHz; g.schulter = an(N + 1) * (1 - naht) * start; g.dauer = (q.n - 1) / this.gangHz; g.art = q.art; const lauf = q.schritte[i] + schritt / 256 * f; g.phase = lauf - Math.floor(lauf)
    const A = arme === 'frei' ? null : this.gangarme.find(a => a.name === arme)
    if (A) { const z = rest(lauf + runde * Math.round(q.schritte[q.n - 1]) + A.schritte * wurf(saat, 71), A.schritte) * 16, j = Math.floor(z), h = z - j; for (let c = 0; c < 4; c++) aus[15 + c] = .3 * aus[15 + c] + (d[A.ab + j % A.n * 4 + c] * (1 - h) + d[A.ab + (j + 1) % A.n * 4 + c] * h) * M[15 + c] }
    if (nachLinks) { for (let c = 0; c < 15; c++) aus[c] *= ZEICHEN[c]; for (let c = 15; c < 17; c++) { const t = aus[c]; aus[c] = -aus[c + 2]; aus[c + 2] = -t } }
    if (W) g.W = W; return g
  }
  /** Der eigene kleine Versatz in Sekunden, minus 40 bis plus 60 ms: Niemand ist genau auf dem Schlag, und jeder treibt langsam ein wenig. */
  versatz(m, s) { const a = Math.round(m.samen); return -.028 + .076 * wurf(a, 11) + .012 * Math.sin(s * .11 + wurf(a, 12) * 6.283) }
  /**
   * Schreibt 19 Werte nach W ab o. m: Mensch (benutzt wird nur samen). s: Schlag.
   * mischung: Gewichte von ruhig, groove, wild, arme mit Summe 1. energie 0 bis 1: wie groß. takt: Sekunden je Schlag. gleich 0 bis 1: 1 heißt alle ohne eigenen Versatz.
   */
  werte(m, s, { mischung = MISCHUNG, energie = .5, takt = .46, gleich = 0 } = {}, W, o = 0) {
    for (let c = 0; c < N; c++) W[o + c] = 0
    const a = Math.round(m.samen), t = s - this.versatz(m, s) / takt * (1 - gleich), kraft = Math.min(1, Math.max(0, energie)), gross0 = wurf(a, 13), eigen = gross0 > .92 ? .95 : .8 + .15 * gross0, gross = eigen * (.45 + .55 * kraft) * (1 + .1 * Math.sin(t * .19 + gross0 * 40))
    // Jeder tanzt ein Stück einer einzigen Stufe. Die Gewichte sagen, wie viele Leute welche Stufe tanzen, nicht wie stark jeder alles zugleich tut: Verrührt sähen alle gleich aus.
    // Ändern sich die Gewichte, wandert die Grenze zwischen zwei Stufen über die Leute hinweg, und jeder blendet weich um, wenn sie ihn erreicht.
    const summe = mischung[0] + mischung[1] + mischung[2] + mischung[3], ich = (.03 + .94 * wurf(a, 14)) * summe; let bis = 0; A[0] = 0
    for (let g = 0; g < 4; g++) {
      const von = bis; bis += mischung[g]; if (!(mischung[g] > 0)) { A[g + 1] = 0; continue }
      const anteil = A[g + 1] = Math.max(0, hinter(ich, von, summe) - hinter(ich, bis, summe)), k = anteil * summe * gross; if (!(k > 0)) continue
      // Ein Block dauert 8 bis 16 Takte: Im Club bleibt man lange bei einer Bewegung, sie wird nur langsam größer und kleiner. Gewechselt wird auf dem Taktanfang, über vier Schläge.
      const L = this.stufen[g], lang = 8 * (4 + Math.floor(wurf(a, 20 + g) * 5)), u = t + 4 * Math.floor(wurf(a, 30 + g) * lang / 4), b = Math.floor(u / lang), x = u - b * lang, neu = weich(x / BLENDE)
      this._block(L, a, g, b, x, k * neu, W, o); if (neu < 1) this._block(L, a, g, b - 1, x + lang, k * (1 - neu), W, o)
    }
    // Auch wer nur leise wippt, hält die Hände nicht still: Bei echten Leuten stehen sie selbst im ruhigsten Drittel nur in 7 von 100 Augenblicken
    const arm = eigen * (.8 + .2 * kraft) / gross; for (let c = 15; c < N; c++) W[o + c] *= arm
    this._geste(a, t, gross, Math.min(1, (A[1] * .8 + A[2]) * summe), W, o)
    return W
  }
  _block(L, a, g, b, x, k, W, o) {
    if (k <= 0) return; const n = L.length, eigene = Math.min(EIGENE, n), frisch = this.frische[g], q = frisch.length && wurf(a, 7000 + b * 7 + g) < NEUES[g] ? frisch[Math.floor(wurf(a, 8000 + b * 7 + g) * frisch.length)] : L[(Math.floor(wurf(a, 40 + g) * n) + rest(b * 2 + Math.floor(wurf(a, 50 + g) * eigene), eigene)) % n]     // Zwei Schritte weiter in fünf eigenen Stücken: nie zweimal dasselbe nacheinander. Stücke desselben Tänzers liegen nebeneinander
    this._dazu(q, 2 * Math.floor(wurf(a, 1000 + b * 7 + g) * q.schlaege / 2) + x, k, wurf(a, 5000 + b * 7 + g) < .5, W, o, q.arm)
  }
  /**
   * Eine Armbewegung zu einem Gestenfoto, auf Schlägen und ohne Ende: 'faust', 'winken', 'trommeln', 'druecken', 'zeigen', 'knie', 'versunken', 'haende_hoch'. Ganzer Körper von derselben Person, nur Abweichungen: Die Hand muss auf dem Foto schon dort sein.
   * seite: 'r' oder 'l', welcher Arm der Person. Verschiedene saat, verschiedene Aufnahme und Stelle. Zwei Leute mit derselben saat bewegen sich gleich (Paare). Gibt null zurück, wenn es keine Aufnahme gibt.
   */
  muster(name, saat, s, W, { seite = 'r', staerke = 1 } = {}, o = 0) {
    const L = this.musterListe.filter(q => q.name === name); if (!L.length) return null; const q = L[Math.floor(wurf(saat, 90) * L.length)]; for (let c = 0; c < N; c++) W[o + c] = 0
    this._dazu(q, s + 4 * Math.floor(wurf(saat, 91) * q.schlaege / 4), staerke, q.arm !== 'b' && q.arm !== seite, W, o); return W
  }
  /** Eine Bewegung, die nur einmal kommt, in Sekunden: 'trinken', 'haare'. Beginnt und endet in Ruhe. Gibt die Dauer zurück, null ohne Aufnahme. */
  einmal(name, saat, sekunden, W, { seite = 'r' } = {}, o = 0) {
    const L = this.einmalListe.filter(q => q.name === name); if (!L.length) return null; const q = L[Math.floor(wurf(saat, 92) * L.length)], dauer = q.schlaege * this.je * q.je, x = sekunden / q.je, h = weich(x * q.je / .3) * weich((dauer - sekunden) / .3); for (let c = 0; c < N; c++) W[o + c] = 0
    if (h > 0) this._dazu(q, Math.min(x / this.je, q.schlaege - 2.001 / this.je), h, q.arm !== seite, W, o); return dauer
  }
  /** Ganze Drehung um sich selbst: Grad nach sekunden, wie echte Tänzer sie drehen (langsam an, schnell durch die Mitte, weich aus). Dreht nach links der Person, für rechts das Vorzeichen tauschen. */
  drehung(saat, sekunden, aus = { grad: 0, dauer: 0 }) {
    const L = this.drehungen; if (!L.length) return null; const q = L[Math.floor(wurf(saat, 93) * L.length)], x = Math.max(0, Math.min(q.grad.length - 1.001, sekunden * 10)), i = Math.floor(x); aus.dauer = (q.grad.length - 1) / 10; aus.grad = q.grad[i] + (q.grad[i + 1] - q.grad[i]) * (x - i); return aus
  }
  /** Ab und zu tut jemand etwas Eigenes: umsehen, winken, sich verbeugen vor Lachen. Dabei tanzt das Becken weiter. */
  _geste(a, t, k, anteil, W, o) {
    if (!(anteil > 0) || !this.gesten.length) return; const lang = 8 * (16 + Math.floor(wurf(a, 60) * 9)), u = t + lang * wurf(a, 61), b = Math.floor(u / lang); if (wurf(a, 9000 + b) > .35) return
    const q = this.gesten[Math.floor(wurf(a, 12000 + b) * this.gesten.length)], x = u - b * lang; if (x >= q.schlaege) return
    this._eine(q, x, k, wurf(a, 15000 + b) < .5, W, o, anteil)
  }
  /** anteil: wie weit die Geste den Tanz verdrängt. Er blendet mit, sonst fiele der Tanz beim Wechsel der Stufe in einem Bild zurück. */
  _eine(q, x, k, spiegel, W, o, anteil = 1) {
    const h = weich(x) * weich(q.schlaege - x) * anteil, P = this.puffer; if (h <= 0) return; P.fill(0); this._dazu(q, Math.min(x, q.schlaege - .001), k, spiegel, P, 0)
    for (let c = 0; c < N; c++) W[o + c] = c < 3 ? W[o + c] : W[o + c] * (1 - .75 * h) + P[c] * h
  }
  /** Eine bestimmte Geste über den Tanz legen, x Schläge nach ihrem Beginn. Danach ist sie von selbst vorbei. */
  geste(name, x, W, { staerke = 1, spiegel = false } = {}, o = 0) { const q = this.gesten.find(g => g.name === name); if (q && x >= 0 && x < q.schlaege) this._eine(q, x, staerke, spiegel, W, o); return W }
}
