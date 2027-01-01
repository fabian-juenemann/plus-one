/**
 * Fließende Haltungswechsel für die Foto-Puppen. Es ist immer nur ein Foto zu sehen. Vor dem Schnitt dreht das alte Foto seine Arme schon in die Richtung der neuen Haltung, nach dem Schnitt beginnt das neue genau dort und läuft in seine eigene.
 *   Vor dem Schnitt: ein Anlauf, der am Schnitt am schnellsten ist (m.vorlauf 0 bis 1, m.naechste das kommende Foto, m.naechsterBlick 1 oder -1).
 *   Am Schnitt: Der Abstand zwischen dem, was eben zu sehen war, und dem neuen Foto wird gemessen, samt Geschwindigkeit, und klingt als Restfehler ab (Trägheitsübergang nach D. Bollo, GDC 2018: Polynom fünften Grades, am Ende sind Weg, Tempo und Beschleunigung null).
 * Der Fehler wird am fertigen Winkel gemessen, nicht aus einer Tabelle. Darum fängt er auch, was Tanz, Gesten und Seitenwechsel dazutun.
 * Zeigt ein Arm zur Kamera, ist er im Bild kürzer. Darum laufen auch die Längen von Oberarm und Unterarm aufeinander zu, als drehte sich der Arm nach vorn (strecke).
 * Der Kopf bleibt am Schnitt ebenfalls, wo er war: Der Körper lehnt sich über dem Becken kurz hinüber. Die Füße stehen dabei still.
 */
import { DREHGRENZEN } from './drehgrenzen.js'
/** 'neu': fließende Wechsel. 'alt': harter Schnitt mit Nachgleiten wie vor dem 25.12. In der Adresse geht beides auch von Hand: ?fluss=alt oder ?fluss=neu */
export const WECHSEL = 'neu'
const TAU = Math.PI * 2, klemm = (x, l) => x < -l ? -l : x > l ? l : x, kurz = w => w - TAU * Math.round(w / TAU)
/**
 * Wie weit sich Schulter und Ellbogen eines Fotos drehen lassen, in Bogenmaß. Ein erhobener Arm ist frei und trägt viel. Ein hängender liegt vor Hemd oder Hose und zieht mit dem Oberarm den Stoff mit: Ab gut 25 Grad wurden daraus Zacken (Probetafel, 25.12.).
 * Den Weg zwischen zwei Haltungen teilen sich beide Fotos im Verhältnis dieser Grenzen.
 */
export const OBEN = [1.5, 1.25], UNTEN = [.42, 1.15]
/** Wie lange der Rest abklingt, in Sekunden: Der Unterarm kommt etwas später an als der Oberarm. */
const DAUER = [.62, .74, .62, .74]
/** Auf diesen Fotos hängen Haare oder Kopfpunkte mit mehr als 2 von 100 am Netz des Arms. Dreht der Arm weit, zieht er das Haar zum Kegel. Darum trägt hier das andere Foto den Weg. */
export const HAARIG = new Set('bogen0a bogen0hd bogen2a bogen2c bogen3hd bogen5ha bogen5hb bogen5hc bogen5hd muetze_5 zwei_a_3'.split(' '))
const WENIG = [.16, .5], FREI = [9, 9]     // FREI: Für dieses Foto gilt nur die gerechnete Grenze
const NICHT = [180, 180, 180, 180, 180, 180, 180, 180], GRAD = Math.PI / 180
/** So weit darf sich Arm-Winkel j (0 linker Oberarm, 1 linker Unterarm, 2 und 3 rechts, in den Achsen des Fotos) auf diesem Foto drehen, nach unten und nach oben. Gerechnet am Netz: Weiter gedreht zöge der Arm Haut oder Stoff zu einem Zacken in die Länge (gesehen am 25.12.2026). */
export const dreht = (p, j, hin) => (DREHGRENZEN[p.name] ?? NICHT)[j * 2 + (hin > 0 ? 1 : 0)] * GRAD
/** Bis 70 Prozent der Grenze unverändert, darüber weich gebremst, nie darüber hinaus. */
export const haelt = (p, j, w) => { const g = dreht(p, j, w), a = Math.abs(w), k = .7 * g; return a <= k ? w : Math.sign(w) * (k + (g - k) * Math.tanh((a - k) / Math.max(1e-6, g - k))) }
/** Wie weit ein Arm im Bild kürzer oder länger werden darf, als Logarithmus: Verkürzen trägt das Foto gut, langgezogen verschmiert der Ärmel. */
const KURZ = -.5, LANG = .3, laenge = (x, p, s) => { const T = DREHGRENZEN[p.name], k = T ? Math.max(KURZ, -T[8 + s * 2] / 100) : KURZ, l = T ? Math.min(LANG, T[9 + s * 2] / 100) : LANG; return x < k ? k : x > l ? l : x }
/** Dasselbe für fertige Längen, 0 heißt unverändert. s: 0 linker, 1 rechter Arm des Fotos. */
export const dehnbar = (p, s, x) => x ? Math.exp(laenge(Math.log(Math.max(.05, 1 + x)), p, s)) - 1 : 0
const LEHNEN = .09, LEHNT = .5, KNIE = .022
/** Restfehler zur Zeit t: beginnt bei x mit Geschwindigkeit v, ist nach d Sekunden null. */
export function klingt(x, v, d, t) {
  if (t >= d || !x) return 0; if (x * v > 0) v = 0; if (v) d = Math.min(d, -5 * x / v); if (t >= d) return 0      // Nie über das Ziel hinaus
  const d2 = d * d, d3 = d2 * d, a = (-8 * v * d - 20 * x) / d2, A = -(a * d2 + 6 * v * d + 12 * x) / (2 * d3 * d2), B = (3 * a * d2 + 16 * v * d + 30 * x) / (2 * d2 * d2), C = -(3 * a * d2 + 12 * v * d + 20 * x) / (2 * d3)
  return ((((A * t + B) * t + C) * t + a / 2) * t + v) * t + x
}
/** Ruhige Winkel eines Fotos auf dem Bildschirm, je Seite Oberarm (Richtung) und Ellbogen (gegen den Oberarm), dahinter ebenso die Längen und die Grenzen. Platz 0 und 1: der Arm auf der rechten Bildseite, 2 und 3: der linke. So bleibt nach dem Spiegeln jeder Arm auf seiner Seite. */
const FOTO = new WeakMap()
function winkel(p, q) {
  const F = FOTO.get(p) ?? FOTO.set(p, {}).get(p); if (F[q]) return F[q]; const G = p.gelenke, aus = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], lang = (a, b) => Math.log(Math.max(.04, Math.hypot(G[b][0] - G[a][0], G[b][1] - G[a][1])))
  for (const seite of [0, 1]) { const s = (seite ? -q : q) > 0 ? 'l' : 'r', w = (a, b) => Math.atan2(G[b][1] - G[a][1], (G[b][0] - G[a][0]) * q), o = w('schulter_' + s, 'ellbogen_' + s), u = w('ellbogen_' + s, 'hand_' + s); aus[seite * 2] = seite && o < 0 ? o + TAU : o; aus[seite * 2 + 1] = kurz(u - o); aus[seite * 2 + 4] = lang('schulter_' + s, 'ellbogen_' + s); aus[seite * 2 + 5] = lang('ellbogen_' + s, 'hand_' + s); const g = HAARIG.has(p.name) ? WENIG : DREHGRENZEN[p.name] ? FREI : G['hand_' + s][1] > G['schulter_' + s][1] ? OBEN : UNTEN; aus[seite * 2 + 8] = g[0]; aus[seite * 2 + 9] = g[1] }     // Arme heben sich nach außen, nie quer durch den Körper: Rechts im Bild läuft der Winkel über 0, links über 180 Grad
  return F[q] = aus
}
/** Wie viel Platz der Arm am Bildplatz i in Richtung hin (im Bild) hat: die Grenze des Fotos, höchstens die alte für hängende und haarige Arme. */
const arm = (q, i) => i >> 1 === (q > 0 ? 0 : 1) ? 0 : 1, platz = (p, q, i, hin, A) => Math.min(A[8 + i], dreht(p, arm(q, i) * 2 + (i & 1), q * hin)), eng = (x, p, q, i, A) => klemm(x, platz(p, q, i, x, A))
/** Höhe einer Hand über dem Boden. */
const handhoehe = (p, s, m) => (p.groesse - p.gelenke.scheitel[1] + p.gelenke['hand_' + s][1]) * m.gross + (m.hoeher ?? 0)
/** So weit springt beim Wechsel von Foto p (q: 1 oder -1, seitenverkehrt) nach n die Hand, die es schlechter trifft, in cm: Was die Grenzen beider Fotos zusammen nicht schaffen, bleibt als Sprung übrig. m, ab: Hände, die bei diesem Menschen vorher und nachher tiefer als ab Meter über dem Boden sind, zählen nicht. */
export function handweg(p, q, n, r, m = null, ab = 0) {
  const A = winkel(p, q), Z = winkel(n, r); let weit = 0; for (const o of [0, 2]) { if (m && handhoehe(p, arm(q, o) ? 'r' : 'l', m) < ab && handhoehe(n, arm(r, o) ? 'r' : 'l', m) < ab) continue; const rest = i => { const D = Z[i] - A[i], w = i & 1 ? kurz(D) : D; return Math.sign(w) * Math.max(0, Math.abs(w) - platz(p, q, i, w, A) - platz(n, r, i, -w, Z)) }, ro = rest(o), ru = rest(o + 1), lo = Math.exp(Z[o + 4]), lu = Math.exp(Z[o + 5]); weit = Math.max(weit, 100 * Math.hypot(ro * lo, (ro + ru) * lu)) } return weit
}
/** Bis hierhin fällt ein Handsprung beim Wechsel nicht auf, in cm. Und so weit darf er höchstens sein, wenn jemand die Arme hochwirft oder es gar keinen besseren Weg gibt. */
export const HANDWEG = 12, WURFWEG = 30, NOTWEG = 20
/** Dasselbe für die Welle der Arme im Drop, nach Abstand in Metern: Im Bild springt die Hand so überall höchstens gleich weit, vorn 30 cm, ab sieben Metern 56. */
export const wellenweg = tiefe => Math.max(WURFWEG, Math.min(56, 8 * tiefe))
/**
 * Auf welches Foto jemand jetzt wirklich wechselt, wenn er soll haben will: { ziel, seite }. Kommen die Arme nicht ohne Sprung dorthin, nimmt er ein anderes Foto mit demselben Blick, oder er geht über ein ruhiges Foto dazwischen, oder er lässt es sein. Weniger Gesten sind besser als ein Arm, der springt oder sich zieht.
 * Gerechnet wird nur, wenn sich Wunsch oder Foto ändern. hart: Blitz oder Gipfel, da sieht niemand den Weg. lange: Dieser Mensch steht schon zu lange auf demselben Foto, dann darf es ein weiterer Weg sein.
 */
export function fuehrt(m, P, soll, blick, hart = false, lange = false, welle = false) {
  const W = m.weg ??= { von: -1, q: 0, soll: -1, blick: 0, ziel: 0, seite: 1 }; if (hart) { W.von = -1; W.ziel = soll; W.seite = blick; return W }
  if (W.von === m.pose && W.q === m.blick && W.soll === soll && W.blick === blick && W.lange === lange) return W
  W.von = m.pose; W.q = m.blick; W.soll = soll; W.blick = blick; W.lange = lange; W.ziel = soll; W.seite = blick; if (soll === m.pose || P[soll].art === 'zaehlt' || P[soll].person !== P[m.pose].person) return W
  const ab = 2.05 - 330 * m.tiefe / 1333 - (m.fall ?? 0) * m.tiefe     // darunter verdeckt das Pult die Hände
  const von = e => e === m.pose ? 0 : handweg(P[m.pose], m.blick, P[e], blick, m, ab), direkt = von(soll); if (direkt <= HANDWEG) return W
  const S = m.je.schaut, ruhig = [...new Set([...S.pult, ...S.zu, ...S.seite])], beste = (L, f) => L.reduce((a, e) => { const w = f(e); return w < a[0] ? [w, e] : a }, [Infinity, m.pose]), gleich = Object.values(S).find(L => L.includes(soll))
  if (gleich) { const [w, e] = beste(gleich, von); if (w <= HANDWEG) { W.ziel = e; return W } }
  const [w, e] = beste(ruhig.filter(e => e !== m.pose && e !== soll), e => Math.max(von(e), handweg(P[e], blick, P[soll], blick, m, ab))); if (w <= HANDWEG) { W.ziel = e; return W }
  if (welle && P[soll].art === 'hoch') { const grenze = wellenweg(m.tiefe); if (direkt <= grenze) return W; if (w <= grenze) { W.ziel = e; return W } }
  if (direkt <= (P[soll].art === 'hoch' || gleich && lange ? WURFWEG : gleich ? NOTWEG : 0)) return W
  W.ziel = ruhig.includes(m.pose) ? m.pose : beste(ruhig, von)[1]; return W     // Wer noch in einer Geste steckt oder die Arme oben hat, muss wieder heraus, auf dem kürzesten Weg
}
const ZIEL = new Float64Array(4), WEG = new Float64Array(4)
/** Vorlauf: langsam los, am Schnitt am schnellsten. Der Ellbogen folgt der Schulter. */
const anlauf = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (1.5 - .5 * x) }

/**
 * Einmal je Bild und Person, bevor die Knochen gerechnet werden. Ändert BW an Ort und Stelle (Aufbau wie in bewegung.js, in den Achsen des Fotos).
 * p: das Foto, das gleich zu sehen ist. q: 1 oder -1, seitenverkehrt. grund: was je Arm noch dazukommt, wie in tanz() [Schulter L, Ellbogen L, Schulter R, Ellbogen R]. zeit: Sekunden. fest: Eine Hand liegt am Kopf an, dann bleiben die Arme, wie sie sind.
 */
export function gleite(m, p, q, BW, grund, zeit, fest = false) {
  const F = m.fluss ??= { p: null, q: 1, zeit: 0, ab: -9, ist: new Float64Array(4), tempo: new Float64Array(4), rest: new Float64Array(4), stoss: new Float64Array(4), vor: new Float64Array(4), hin: new Float64Array(4), laenge: new Float64Array(4), langRest: new Float64Array(4), langVor: new Float64Array(4), lehnt: 0, neig: 0, lehnAb: -9, knie: -9 }
  const dt = zeit - F.zeit, frisch = !F.p || dt < 0 || dt > .25, A = winkel(p, q), schnitt = !frisch && (p !== F.p || q !== F.q), geste = schnitt && p.geste && p.geste === F.p.geste
  if (frisch) { F.lehnt = F.neig = 0; F.knie = -9 } else if (schnitt && !geste) { const kopf = (o, r) => o.gelenke.scheitel[0] * r * m.gross; F.lehnt = klemm(F.neig + (kopf(p, q) - kopf(F.p, F.q)) / (p.gelenke.scheitel[1] * m.gross), LEHNEN); F.lehnAb = F.knie = zeit }
  F.neig = klingt(F.lehnt, 0, LEHNT, zeit - F.lehnAb); BW[5] += q * F.neig; const rumpf = q * (BW[5] + BW[8] + BW[11])
  for (let i = 0; i < 4; i++) { const k = i >> 1 === (q > 0 ? 0 : 1) ? 0 : 2, j = k + (i & 1); ZIEL[i] = A[i] + q * haelt(p, j, BW[15 + j] + grund[j]) + (i & 1 ? 0 : rumpf) }     // i: Platz im Bild, j: Arm des Fotos
  if (frisch || geste) { F.rest.fill(0); F.stoss.fill(0); F.vor.fill(0); F.hin.fill(0); F.langRest.fill(0); F.langVor.fill(0) }
  else if (schnitt) {
    for (let i = 0; i < 4; i++) { const war = F.ist[i] + F.tempo[i] * dt, x = war - ZIEL[i]; F.rest[i] = eng(i & 1 ? kurz(x) : x, p, q, i, A); F.stoss[i] = klemm(F.tempo[i], 14); F.vor[i] = F.hin[i] = 0; F.langRest[i] = laenge(F.laenge[i] - A[4 + i], p, arm(q, i)); F.langVor[i] = 0 }
    F.ab = zeit
  }
  // Vorlauf in Richtung des nächsten Fotos. Überlegt es sich jemand anders, gleitet das Ziel mit, und ohne nächstes Foto klingt der Vorlauf ab
  const n = m.vorlauf > 0 && m.naechste && (m.naechste !== p || m.naechsterBlick !== q) ? m.naechste : null, zug = frisch ? 1 : 1 - Math.exp(-dt / .05)
  if (n && !fest) { const Z = winkel(n, m.naechsterBlick); for (let i = 0; i < 4; i++) { const D = Z[i] - A[i], w = i & 1 ? kurz(D) : D, hier = platz(p, q, i, w, A), dort = platz(n, m.naechsterBlick, i, -w, Z), teil = klemm(w * hier / (hier + dort + 1e-6), hier); if (!F.hin[i]) F.hin[i] = teil; F.hin[i] += (teil - F.hin[i]) * zug; const x = anlauf(i & 1 ? (m.vorlauf - .12) / .88 : m.vorlauf); F.vor[i] = F.hin[i] * x; F.langVor[i] = laenge((Z[4 + i] - A[4 + i]) * .5, p, arm(q, i)) * x } }
  else if (F.vor.some(Boolean)) { for (let i = 0; i < 4; i++) { F.rest[i] = F.vor[i] + klingt(F.rest[i], F.stoss[i], DAUER[i], zeit - F.ab); F.stoss[i] = 0; F.vor[i] = F.hin[i] = 0; F.langRest[i] = F.langVor[i]; F.langVor[i] = 0 } F.ab = zeit }
  for (let i = 0; i < 4; i++) {
    const j = (i >> 1 === (q > 0 ? 0 : 1) ? 0 : 2) + (i & 1), eigen = BW[15 + j] + grund[j], weg = fest ? 0 : eng(F.vor[i] + klingt(F.rest[i], F.stoss[i], DAUER[i], zeit - F.ab), p, q, i, A); WEG[i] = weg     // Tanz, Geste und Wechsel zusammen hält tanz() in den Grenzen des Fotos (haelt). ist: was davon zu sehen ist
    const ist = ZIEL[i] + q * (haelt(p, j, eigen + q * weg) - haelt(p, j, eigen)), weiter = i & 1 ? kurz(ist - F.ist[i]) : ist - F.ist[i]
    F.tempo[i] = frisch || schnitt || dt <= 0 ? frisch ? 0 : F.tempo[i] : weiter / dt; F.ist[i] = ist; const k = i >> 1 === (q > 0 ? 0 : 1) ? 0 : 2; BW[15 + k + (i & 1)] += q * WEG[i]; const l = fest ? 0 : laenge(F.langVor[i] + klingt(F.langRest[i], 0, DAUER[i], zeit - F.ab), p, arm(q, i)); F.laenge[i] = A[4 + i] + l; BW[19 + k + (i & 1)] = Math.exp(l) - 1
  }
  // Mit dem Schnitt verlagert sich das Gewicht: Die Knie geben kurz nach
  const vor = n ? anlauf(m.vorlauf) : 0, nach = (zeit - F.knie) / .45, tief = Math.max(vor, nach >= 0 && nach < 1 ? .5 + .5 * Math.cos(Math.PI * nach) : 0); F.tief = frisch ? tief : (F.tief ?? 0) + klemm(tief - (F.tief ?? 0), dt * 6); BW[1] -= KNIE * F.tief
  F.p = p; F.q = q; F.zeit = zeit
}
/** Arm im Bild verkürzen oder strecken, nachdem die Knochen stehen. O, U: 3x4-Matrizen von Oberarm und Unterarm. a, b, c: Schulter, Ellbogen, Hand in Ruhe. o, u: wie viel länger, 0 heißt gar nicht. Der Unterarm hängt weiter am Ellbogen, wird aber nicht mit verzerrt. */
export function strecke(O, U, a, b, c, o, u) {
  if (!o && !u) return; const zieh = (M, p, q, f) => { let x = q[0] - p[0], y = q[1] - p[1]; const l = Math.hypot(x, y) || 1; x /= l; y /= l; const s = x * p[0] + y * p[1]; for (let r = 0; r < 12; r += 4) { const w = f * (M[r] * x + M[r + 1] * y); M[r] += w * x; M[r + 1] += w * y; M[r + 3] -= w * s } }, ort = r => O[r] * b[0] + O[r + 1] * b[1] + O[r + 2] * b[2] + O[r + 3]
  const x = ort(0), y = ort(4), z = ort(8); zieh(O, a, b, o); U[3] += ort(0) - x; U[7] += ort(4) - y; U[11] += ort(8) - z; zieh(U, b, c, u)
}
