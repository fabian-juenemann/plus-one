import {RECHT as recht290} from '../kern/rechte.js'
/**
 * Lichtbuch KissKat, Gegen. Eine breite, flache Halle voller Leute. Alles Licht kommt von der Decke und steht im Dunst.
 * Der ganze Raum hat immer nur eine Farbe. Bunt sind die gemalten Punkte an der Decke, das Tuch rechts und die Augen hinten: Die füllt, wer schreibt.
 * Linke Hand: die Punkte links, dann öffnet sich der linke Fächer über den Köpfen, dann leuchten Faun und Augen weit hinten auf.
 * Rechte Hand: das bemalte Tuch neben dem Pult, Farbe für Farbe, dazu der rechte Fächer. Ist eine Seite voll, läuft der Rest in die Mitte.
 * Handruf: Jeder richtige Anschlag schickt einen ruhigen Zweischritt auf der Seite der Hand über zwei vorhandene Paare, erst durch die beiden Hälften des Deckenfächers, dazu über das seitliche Strahlerpaar im Dunst. Die Gegenseite weicht leicht zurück.
 * Hohe Stufe: Auch im sanften Licht wandert der zweite Schritt des Handrufs ohne Pegelanstieg nach innen, vom äußeren Fächer in den mittleren Deckenfächer und vom hinteren Randstrahler auf ein inneres Kopfpaar im Dunst.
 * Der Aufbau löscht alles wieder, im Halt glimmt nur das Schwarzlicht, der Drop macht alles zugleich auf, mit dem hellen Kern über der Tafel.
 * Die Mitte der Decke, ihr Fächer und der Kern gehören dem Drop: vorher schimmern sie nur.
 * Treibender Aufbau (die Kick hört nie auf): Nichts wird schwarz. Mit jedem Buchstaben geht eine Lampe weniger mit, bis nur die Punkte in der Mitte bleiben und mit der Kick pochen.
 * Tausch (neue Platte): Fällt der Bass, laufen die Farben aus. Auf der Eins rollt die neue Farbe vom Pult bis zur Bühne durch den Raum.
 * Gipfel (einmal je Raum): Aus dem Schwarzen brennen zuerst nur das Tuch und die Augen. In 32 Schlägen kommen die Punkte, ein Fächer nach dem anderen, die Birnen, dann der ganze Raum: weiß im Kern, farbig am Rand.
 * Zuletzt finden zwei Strahler die Spiegelkugel. Das bleibt so stehen.
 * Der Drop geht einmal auf und steht dann vier Schläge lang still. Erst danach bewegt sich etwas. Jede Lampe, die in dieser Zeit noch einmal steigt, wäre ein zweiter Blitz.
 * Abläufe (kisskat_ablaeufe.js): Alle acht oder sechzehn Takte verteilt eine andere Figur das Licht. Was der Spieler am Pult dreht, dreht sich im Raum mit.
 * Regel: Rot steht oder atmet, es blitzt nie.
 */
import { F, mische } from './farben.js'
import { huelle, klemm } from './licht.js'
import { Ablaeufe, Griff } from './ablauf.js'
import { LISTE } from './kisskat_ablaeufe.js'
import { rechteHand } from './rechteHand.js'
import { RECHT } from '../kern/rechte.js'

const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const rest = (x, n) => ((x % n) + n) % n
const ROT = [1, .05, .08], BLAU = [.05, .30, 1], GRUEN = [.05, .85, .30], UV = [.42, .10, 1], WEISS = [1, 1, 1], STOFF = [1, .42, .46]

/**
 * Grundhelligkeit je Moment: [Bilder, Schwarzlicht, Birnen, Fluter, Fächer, Kern, Stoffbahnen, Bühne, Strahler, Kugel, Nebel]
 * Der Dunst ist dünn: 0,53 heißt so dicht wie vorgerechnet (0,024 je Meter), der Raum fällt ins Dunkle und nur die Strahlen stehen darin. Er bleibt fast gleich, sonst änderte jeder Moment die Helligkeit des ganzen Bilds.
 */
const BILD = {
  einlass: [.4, .12, 0, 0, 0, 0, .05, 0, 0, 0, 0.48],
  ankommen: [.7, .35, .45, .32, .35, 0, .35, .25, .15, .2, 0.48], groove: [.75, .32, .46, .36, .75, .08, .45, .24, .45, .3, 0.5], klein: [.6, .40, .22, .20, .40, 0, .25, .12, .2, .15, 0.48],
  break: [.30, .35, .08, .03, .40, .40, .12, .22, .5, .9, 0.6], aufbau: [.85, .25, .12, .04, .35, 0, .08, .04, .2, .1, 0.58], halt: [0, .04, 0, 0, 0, 0, 0, 0, 0, 0, 0.55],
  drop: [1.15, .34, .42, .32, 1.35, .72, .9, .20, 1.6, 1.1, 0.50], rollen: [.70, .30, .45, .30, .80, .12, .5, .20, .75, .4, 0.5], uebergang: [.65, .40, .45, .36, .55, 0, .4, .25, .35, .3, 0.48],
  gipfel: [1.4, .36, .50, .40, 1.45, .95, 1, .26, 1, 1.5, 0.50]
}
/** So viel zeigt die Mitte der Decke höchstens. Erst der Drop macht sie ganz auf. */
/** So hell sind die gemalten Punkte an der Decke. Im Drop gehört die Decke den Fächern, und die Punkte füllten den Dunst unter der Tafel mit Milch. */
const PUNKTE = { drop: .42, rollen: .55 }, PUNKTE_GIPFEL = .40
const DECKE = { drop: 1, rollen: .55, break: .30, aufbau: .5 }, DECKE_SONST = .22
/** Rauchglas mit dem Text, vom Pult aus gesehen: Ebene y, halbe Breite, Unterkante. Kein Lichtkegel darf hindurch oder, weiter vorn, davor. AUGE_Z: Höhe der Kamera. */
const TAFEL = { y: 4, halb: 1.86, unten: 2.20 }, AUGE_Z = 2.05, EBENEN = [4, 3.6, 3.2, 2.8, 2.4, 2, 1.7, 1.4, 1.2, 1]
/** Eine Farbe je Zeit: [der ganze Raum, dieselbe heller für Fächer und Bühne] */
const STIMMUNG = [[F.neonviolett, [.58, .18, 1]], [F.neonrosa, [1, .26, .54]], [ROT, [1, .16, .20]], [GRUEN, [.14, 1, .30]], [BLAU, [.09, .42, 1]]]

/** Sattes Rot darf nur langsam wachsen und käme im Drop deshalb als zweite Stufe hinterher. Der stärkere der beiden anderen Kanäle steigt gerade so weit, dass die Farbe sofort da sein darf: Rot wird Pink oder Orange, nie blass. */
const sofort = (f, x) => { const k = f[1] > f[2] ? 1 : 2, m = f[k], soll = (k === 2 ? .56 : .44) * f[0]; if (x <= 0 || m >= soll) return f; const q = f.slice(); q[k] = m + (soll - m) * x; return q }
/** Wie satt rot eine Farbe ist, 0 bis 1. Was rot ist, wiegt sich nicht im Takt. */
const roete = f => klemm((f[0] - Math.max(f[1], f[2])) / Math.max(f[0], 1e-6) * 2 - .6)
/** Das Auge der Bühne steht nach der schwarzen Stille weit offen und braucht gut eine Sekunde, um zuzugehen. So weit öffnet es je Moment, so schnell folgt es (zu und auf, in Sekunden). */
const AUGE = { einlass: 4, ankommen: 2.3, groove: 2.05, klein: 2.2, break: 2.2, aufbau: 2.25, halt: 4, drop: 1.58, rollen: 1.6, uebergang: 1.77 }, AUGE_ZU = 1.1, AUGE_AUF = 5.5
const bild = (seite, zone, ort, flaeche, mehr) => ({ rolle: 'bild', seite, zone, ort, flaeche, ...mehr }), faecher = (seite, nr) => ({ rolle: 'faecher', seite, nr, zone: 1, ort: 3, flaeche: .06 }), flut = (wo, seite, ort, flaeche) => ({ rolle: 'flut', wo, seite, ort, flaeche })
const ROLLEN = [
  [/^punkte_links/, bild('l', 0, 1, .03, { punkte: true })], [/^bild_hinten/, bild('l', 2, 5, .02)], [/^faecher_l1/, faecher('l', 0)], [/^faecher_l2/, faecher('l', 1)],
  [/^tuch_a/, bild('r', 0, 1, .05)], [/^tuch_b/, bild('r', 1, 1, .05)], [/^tuch_c/, bild('r', 2, 1, .05)], [/^punkte_rechts/, bild('r', 1, 2, .03, { punkte: true })], [/^faecher_r1/, faecher('r', 0)], [/^faecher_r2/, faecher('r', 1)],
  [/^punkte_mitte/, bild('m', 0, 2, .03, { punkte: true })], [/^faecher_m1/, faecher('m', 0)], [/^faecher_m2/, faecher('m', 1)],
  [/^flut_links/, flut('l', 'l', 2, .14)], [/^flut_rechts/, flut('r', 'r', 2, .14)], [/^flut_hinten/, flut('h', 'm', 5, .14)], [/^flut_vorn/, flut('v', 'm', .5, .08)],
  [/^blender/, { rolle: 'kern', flaeche: .25 }], [/^segel/, { rolle: 'segel', flaeche: .10 }], [/^schwarzlicht/, { rolle: 'uv', flaeche: .08 }], [/^bar/, { rolle: 'bar', seite: 'r', flaeche: .04, traege: true }],
  [/^lauf_1/, { rolle: 'lauf', nr: 0, flaeche: .03 }], [/^lauf_2/, { rolle: 'lauf', nr: 1, flaeche: .03 }], [/^lauf_3/, { rolle: 'lauf', nr: 2, flaeche: .03 }],
  [/^buehne/, { rolle: 'buehne', flaeche: .05 }], [/^leisten/, { rolle: 'leisten', flaeche: .03, traege: true }],
  [/^pultlicht/, { rolle: 'pult', flaeche: .2 }], [/^bildschirm/, { rolle: 'bildschirm', flaeche: .05 }], [/^tafel/, { rolle: 'tafel', flaeche: .2 }]
]
/** Die Töne des Spielers: jede Stufe hat ihren eigenen Ort, tief ganz links, hoch ganz rechts, in der Mitte die Decke. */
export const ORTE = ['faecher_l1', 'bild_hinten', 'punkte_links', 'faecher_m1', 'punkte_mitte', 'faecher_m2', 'punkte_rechts', 'faecher_r1', 'tuch_a', 'tuch_b']
/** Wörter, die einen bestimmten Ort wecken */
const WECKT = { haende: 'faecher_m1', klatschen: 'faecher_m2', nicken: 'tuch_a', laecheln: 'punkte_links', blick: 'bild_hinten', melodie: 'tuch_b', voegel: 'punkte_links', glas: 'punkte_rechts', tropfen: 'tuch_c' }
/**
 * Zwei schmale Strahler über den Ecken des Pults, die einzigen Lampen, die den Leuten ins Gesicht scheinen. Alle anderen hängen hinter oder neben ihnen und zeigen nur Umrisse.
 * Links rosa Weiß wie die Birnen, rechts Bernstein wie die Bar: Weißliches Licht zeigt Haut, Lack und Federn in ihren eigenen Farben, eine Farbe macht alles gleich.
 * Sie gehen im Takt von Gast zu Gast. Orte in Metern [x am Ziel], die Stärke ist klein, damit kein Kegel vor der Tafel im Dunst steht.
 */
const VORN = { einlass: .4, ankommen: 1.1, groove: 1.8, klein: 1.1, break: .10, aufbau: .8, halt: 0, drop: 1.3, rollen: 2.3, uebergang: 1.3 }, VORN_STAERKE = .03
const VORN_FARBE = [[1, .80, .74], [1, .74, .46]], VORN_ZIEL = [[-1.55, -.55, -1.10, -.10], [.35, 1.15, .75, 1.35]], VORN_TIEFE = 3.25, VORN_HOEHE = 1.42
/** Treibender Aufbau: bei welchem Fortschritt sich eine Lampe zurückzieht. Was hier fehlt, bleibt bis zuletzt: die Punkte in der Mitte, Pult, Schirme und Tafel. */
const GEHT = { blender: .02, bar: .06, tuch_c: .08, bild_hinten: .13, flut_hinten: .17, tuch_b: .21, faecher_l2: .25, faecher_r2: .29, segel: .33, faecher_l1: .36, faecher_r1: .40, punkte_links: .43, tuch_a: .46, flut_links: .48, flut_rechts: .52, punkte_rechts: .54, lauf_3: .57, lauf_2: .60, lauf_1: .63, leisten: .66, schwarzlicht: .70, buehne: .74, flut_vorn: .76, faecher_m2: .78, faecher_m1: .82 }
/** Wer die Lichttechnik lobt, bekommt eine Extrarunde. */
const LOB = /licht(technik|mensch|crew|regie|pult|show|frau|mann|leute)/i
/** Diese Lampen gehören dem Lesen und dem Pult, kein Ablauf und kein Griff ändert sie. */
const FEST = new Set(['pult', 'bildschirm', 'tafel'])
/**
 * Was ein Griff am Pult mit einer Lampe macht. Filter zu: Der Raum sinkt von der Decke her ins Schwarzlicht. Höhen weg: alles Glitzernde und die Strahlen erlöschen. Hi-Hat: Die Birnen glitzern.
 * Höhen da: Decke und Fächer gehen auf. Hall: Vorn wird es dunkler, hinten heller, der Raum wird weit. Echo: Fächer und Bilder werfen den Schlag nach.
 */
const dreht = (g, q) => {
  const r = g.rolle, glitzert = r === 'lauf' || r === 'leisten', strahlt = r === 'faecher', oben = g.punkte
  const zu = r === 'uv' ? 1 + .9 * q.zu : 1 - q.zu * (oben ? .85 : r === 'bild' ? .35 : glitzert || strahlt ? .8 : r === 'kern' ? 1 : .55), matt = glitzert ? 1 - .85 * q.matt : strahlt ? 1 - .7 * q.matt : 1, hell = glitzert ? 1 + .7 * q.hell : 1, auf = oben ? 1 + 1.6 * q.auf : strahlt ? 1 + .7 * q.auf : 1
  return zu * matt * hell * auf * (g.wo === 'h' || r === 'buehne' ? 1 + .5 * q.hall : 1 - (r === 'bild' || g.wo === 'v' ? .35 : .15) * q.hall) * (1 + (r === 'bild' ? .6 * q.echo : strahlt ? .8 * q.echo * (g.nr ? 1 : .5) : 0))
}
/** Der Ablauf führt einen Strahler, so weit er gerade darf (frei 0 bis 1). */
const fuehre = (A, i, n, b, frei) => { if (frei <= 0) return; const { staerke, dreh, neig, kegel } = b; A.strahl(i, n, b); if (frei < 1) { b.staerke = staerke + (b.staerke - staerke) * frei; b.dreh = dreh + (b.dreh - dreh) * frei; b.neig = neig + (b.neig - neig) * frei; b.kegel = kegel + (b.kegel - kegel) * frei } }
/** Ein Strahl von hinten zum Pult: so weit gesenkt, dass sein Kegel unter der Tafel durchgeht und auch weiter vorn nie vor dem Text steht. Seitlich vorbei darf er waagerecht über die Köpfe. */
export function unterDerTafel(q, dreh, neig, kegel) {
  const t = Math.tan(dreh), breit = Math.tan(kegel * Math.PI / 180); let vorher = 0
  for (const y of EBENEN) {
    const weg = q[1] - y; if (weg <= 0) continue
    const lang = weg / Math.cos(dreh), rand = lang * breit, x = q[0] + weg * t, k = y / TAFEL.y, quert = vorher && Math.sign(x) !== vorher; vorher = Math.sign(x)
    if (Math.abs(x) - rand < TAFEL.halb * k || quert) neig = Math.min(neig, -Math.atan((q[2] - AUGE_Z - (TAFEL.unten - AUGE_Z) * k + rand * 1.08) / lang))
  }
  return neig
}
const JE_ANSCHLAG = .05 // zwanzig Anschläge füllen eine Zone
const RUF_PAUSE = .145 // Sekunden zwischen Ruf (Paar 1) und Antwort (Paar 2)

/**
 * Wählt je Seite ein Strahlerpaar [nah, fern] aus den vorhandenen hinteren Köpfen.
 * Bevorzugt gut sichtbare äußere Köpfe im Blickfeld und ordnet sie vom Pult in die Tiefe.
 */
export function waehleHandkoepfe(strahler = [], koepfe = []) {
  const von = koepfe.length
  if (von < 2) return { l: von ? [koepfe[0]] : [], r: von ? [koepfe[0]] : [] }
  if (von < 4) return { l: [koepfe[0]], r: [koepfe[von - 1]] }
  const halb = Math.floor(von / 2), links = koepfe.slice(0, halb), rechts = koepfe.slice(von - halb)
  const mitOrt = koepfe.every(i => strahler[i]?.ort?.length >= 3 && Number.isFinite(strahler[i].ort[0] + strahler[i].ort[1]))
  if (!mitOrt) return { l: [links[0], links[1]], r: [rechts[rechts.length - 1], rechts[rechts.length - 2]] }
  const paar = (liste, zeichen) => {
    const winkel = i => Math.abs(strahler[i].ort[0]) / Math.max(1, strahler[i].ort[1])
    let wahl = liste.filter(i => strahler[i].ort[0] * zeichen > .4 && winkel(i) <= .85)
    if (wahl.length < 2) wahl = liste.filter(i => strahler[i].ort[0] * zeichen > 0)
    if (wahl.length < 2) wahl = liste
    return wahl.slice().sort((a, b) => winkel(b) - winkel(a)).slice(0, 2).sort((a, b) => strahler[a].ort[1] - strahler[b].ort[1])
  }
  return { l: paar(links, -1), r: paar(rechts, 1) }
}
/**
 * Wählt je Seite einen inneren Kopf aus den übrigen hinteren Strahlern für die räumliche Geste bei hoher Stufe.
 * Bevorzugt tiefe Köpfe nahe der Raummitte, ohne Überschneidung mit den äußeren Handköpfen.
 */
export function waehleStufenkoepfe(strahler = [], koepfe = [], handkoepfe = { l: [], r: [] }) {
  const belegt = new Set([...(handkoepfe.l ?? []), ...(handkoepfe.r ?? [])])
  const frei = koepfe.filter(i => !belegt.has(i))
  if (frei.length < 2) return { l: -1, r: -1 }
  const mitOrt = frei.every(i => strahler[i]?.ort?.length >= 3 && Number.isFinite(strahler[i].ort[0] + strahler[i].ort[1]))
  if (!mitOrt) {
    const mitte = Math.floor(frei.length / 2)
    return { l: frei[mitte - 1], r: frei[mitte] }
  }
  const halb = Math.floor(frei.length / 2)
  const wahl = (liste, ersatz) => {
    const quelle = liste.length ? liste : ersatz
    return quelle.slice().sort((a, b) => strahler[b].ort[1] - strahler[a].ort[1] || Math.abs(strahler[a].ort[0]) - Math.abs(strahler[b].ort[0]))[0]
  }
  const l = wahl(frei.filter(i => strahler[i].ort[0] < 0), frei.slice(0, halb))
  const r = wahl(frei.filter(i => i !== l && strahler[i].ort[0] > 0), frei.filter(i => i !== l))
  return { l: l ?? -1, r: r ?? -1 }
}
// Beim Ausblenden des großen Handrufs bleibt nur sein äußerer Rand übrig.
// Dieselbe Hand lädt ihn vom aktuellen Stand aus nach, ohne sich zu addieren.
const randSperren = RECHT.wechsel | RECHT.pause | RECHT.messung | RECHT.takt |
  RECHT.handruhe | RECHT.moment | RECHT.schlag | RECHT.leiter
function randFrei(z, licht) {
  return z.moment === 'aufbau' && z.fortschritt > .50 && licht.mitPlan && !licht.beginn &&
    !z.ruht && !z.handschluss && !z.frei && !z.getragen && !z.vier && !z.schlaglicht &&
    !z.gipfel && z.gipfelAb < 0 && !z.tausch && !z.randRuhe && z.art !== 'treibend' &&
    z.art !== 'frei' && z.art !== 'eigen' && z.art !== 'vier' &&
    !(licht.belegt?.() & randSperren)
}
function randHand() { return { alter: 1, an: 0 } }
function randAus(z) {
  if (!z.rand) return
  z.rand.l.alter = z.rand.r.alter = 1
  z.rand.l.an = z.rand.r.an = 0
}
function randFolgt(h, dt, sanft) {
  if (h.alter >= 1 && !h.an) return
  h.alter += dt
  const ziel = 1 - weich((h.alter - .07) / .205)
  const tau = ziel > h.an ? (sanft ? .085 : .061) : (sanft ? .15 : .115)
  h.an += (ziel - h.an) * (1 - Math.exp(-dt / tau))
  if (h.alter >= 1) h.an = 0
}
const neuerHandruf = () => ({ ruf: 0, echo: 0, ziel1: 0, ziel2: 0, schieb: 0, warte: 0, dichte: 0, finger: 2 })
const leereHandruf = z => {
  if (!z.handruf) return
  for (const s of ['l', 'r']) {
    const h = z.handruf[s]
    h.ruf = h.echo = h.ziel1 = h.ziel2 = h.schieb = h.warte = 0
  }
  z.handKraft = 0
  z.stufeGrad = 0
}
/**
 * Zweistufiger Verlauf je Hand in Echtzeit (Sekunden): Bei langsamem Tippen klarer Ruf-und-Antwort-Zug,
 * bei schnellem Tippen gleitet die Hülle weich zusammen, ohne zu flackern. Sattes Rot atmet stets langsam.
 */
function aktualisiereHandruf(h, traf, dt, aktiv, loesche, sanft, rotTon) {
  if (traf >= 0 && aktiv) {
    h.finger = h.ruf < .05 && h.echo < .05 ? traf : h.finger + (traf - h.finger) * .65
    h.dichte = klemm(h.dichte + .35)
    h.ziel1 = 1
    if (h.warte <= 0) h.warte = RUF_PAUSE
    h.schieb = 1
  }
  if (loesche) {
    h.ruf = h.echo = h.ziel1 = h.ziel2 = h.schieb = h.warte = 0
    h.dichte *= Math.exp(-dt / .4)
    return
  }
  if (h.schieb > 0) {
    h.warte -= dt
    if (h.warte <= 0) { h.ziel2 = Math.max(h.ziel2, h.schieb); h.schieb = 0; h.warte = 0 }
  }
  const d2 = h.dichte * h.dichte
  const tauAuf = (sanft ? .060 : .042) + .24 * rotTon
  const tauAb = .12 + .30 * d2
  h.ruf += (h.ziel1 - h.ruf) * (1 - Math.exp(-dt / (h.ziel1 > h.ruf ? tauAuf : tauAb)))
  h.echo += (h.ziel2 - h.echo) * (1 - Math.exp(-dt / (h.ziel2 > h.echo ? tauAuf * 1.25 : tauAb * 1.25)))
  h.ziel1 *= Math.exp(-dt / (.20 + .35 * d2))
  h.ziel2 *= Math.exp(-dt / (.26 + .36 * d2))
  h.dichte *= Math.exp(-dt / .65)
}

export const kisskat = {
  rollen: ROLLEN,
  grosseNoten: true, // jede Note zündet eine große Fläche: dicht folgende klingen im Licht nur an
  beginne(z, licht) {
    einlass290(licht)
    z.ablauf = new Ablaeufe(LISTE, { zufall: licht.startwert ?? Math.floor(Date.now() / 864e5) }); licht.griff ??= new Griff(licht.bus); z.zuege = { A: z.ablauf }; if (!licht.lobHoert) { licht.lobHoert = true; licht.bus.hoere('schild', e => { if (LOB.test(e.text ?? '')) licht.zustand.zuege?.A.extra(e.schlag) }) } // derselbe Zuhörer wie in zuege.js, nur einmal am Bus
    z.fak = licht.gruppen.map(() => 1) // jede Nacht eine andere Reihenfolge
    z.tausch = null; z.tauschAb = -99; z.tonAlt = STIMMUNG[0].map(f => f.slice())
    if (!licht.hoertTausch) { licht.hoertTausch = true; 
     licht.bus.hoere('tausch', e => { if (!licht.bus.musikfluss&&licht.buch===kisskat) licht.zustand.tausch=e })
     licht.bus.hoere('stueck-an', e=>{
       if(licht.bus.musikfluss&&licht.buch===kisskat){
         const t=e.tausch280
         licht.zustand.tausch=t&&t.id&&e.stueck?.id===t.id&&e.schlag===t.schlag?t:null
       }
     })
    }
    z.mischung = (BILD[z.moment] ?? BILD.ankommen).slice(); z.farbfolge = 0; z.gipfelAb = -1; z.alt = Float32Array.from(z.finger)
    z.farbe = { l: [.12, 0, 0], r: [.12, 0, 0], m: [0, 0] } // wie voll jede Zone ist, 0 bis 1
    z.gezeigt = licht.gruppen.map(() => 0); z.ton = STIMMUNG[0].map(f => f.slice())
    z.orte = ORTE.map(n => licht.gruppen.findIndex(g => g.name === n)); z.note = licht.gruppen.map(() => ({ schlag: -99, kraft: 0 })); z.letzteNote = -99; z.motivda = 0
    const st = licht.raum.strahler ?? [], k = licht.raum.kugel?.ort; z.koepfe = st.map((_, i) => i).filter(i => !st[i].vorn).sort((a, b) => (st[a].ort?.[0] ?? a) - (st[b].ort?.[0] ?? b)); z.strahlnote = st.map(() => -99)
    z.handkoepfe = waehleHandkoepfe(st, z.koepfe)
    z.stufenkoepfe = waehleStufenkoepfe(st, z.koepfe, z.handkoepfe)
    z.handruf = { l: neuerHandruf(), r: neuerHandruf() }
    z.altHand = { l: z.hand.l, r: z.hand.r }
    z.einlassfarbe = { l: 0, r: 0 }
    z.rand = { l: randHand(), r: randHand() }
    z.randRuhe = false
    if (!licht.randHoert) {
      licht.randHoert = true
      licht.bus.hoere('pause', () => { if (licht.raum.name === 'kisskat') randAus(licht.zustand) })
      licht.bus.hoere('stueck', e => {
        if (licht.raum.name === 'kisskat') licht.zustand.randRuhe = e.bogen === 'handruhe'
      })
      licht.bus.hoere('taste', e => {
        const z = licht.zustand
        if (licht.raum.name !== 'kisskat' || !e.richtig || e.still || e.repeat || e.geschenkt ||
            e.maustaste || e.hand !== 'l' && e.hand !== 'r' || !randFrei(z, licht)) return
        z.rand[e.hand].alter = 0
      })
    }
    licht.kisskatRechts ??= rechteHand(licht)
    licht.kisskatRechts.neu()
    z.handKraft = 0
    z.stufeGrad = 0
    // Wer am Ende des Gipfels die Kugel trifft: zwei Köpfe hinter ihr, deren Strahl auch dahinter an der Tafel vorbeigeht
    z.kugelkoepfe = new Set(k ? z.koepfe.filter(i => { const q = st[i].ort; if (!q || q[1] <= k[1] + .3) return false; const t = (k[0] - q[0]) / (q[1] - k[1]); return EBENEN.every(y => Math.abs(q[0] + (q[1] - y) * t) - .2 > TAFEL.halb * y / TAFEL.y) }).sort((a, b) => st[a].ort[1] - st[b].ort[1]).slice(0, 2) : [])
  },
  moment(z, e) {
    randAus(z)
    if (e.bogen) z.randRuhe = e.bogen === 'handruhe'
    if (!z.plattenRuhe && (e.nach === 'drop' || e.nach === 'rollen')) z.farbfolge++
    if (e.nach === 'drop') { for (const s of ['l', 'r', 'm']) z.farbe[s].fill(1); z.gipfelAb = e.gipfel ? e.schlag : -1; leereHandruf(z) }
    if (e.nach === 'uebergang' || e.nach === 'gehen') z.gipfelAb = -1
    if (e.nach === 'aufbau') z.vorAufbau = { l: z.farbe.l.slice(), r: z.farbe.r.slice(), m: z.farbe.m.slice() }
    if (e.nach === 'halt') { for (const s of ['l', 'r', 'm']) z.farbe[s].fill(0); leereHandruf(z) }
    if (e.nach === 'einlass') leereHandruf(z)
  },
  /** Farbe in die erste Zone, die noch nicht voll ist. Ist eine Seite voll, läuft der Rest in die Mitte. */
  giesse(z, seite, menge) {
    for (const s of [seite, 'm']) { const f = z.farbe[s]; for (let i = 0; i < f.length; i++) if (f[i] < 1) { f[i] = Math.min(1, f[i] + menge * (s === 'm' ? .6 : 1)); return } }
  },
  /** Ein ganzes Wort ist ein voller Pinsel. */
  schild(z, e) { const s = z.hand.l > z.hand.r ? 'l' : 'r'; if (z.moment === 'aufbau' || z.moment === 'halt') return; this.giesse(z, s, e.sauber ? .12 : .05); z.schwung = { seite: s, schlag: e.schlag, k: e.sauber ? 1 : .5 } },
  /** Eine Note aus der Figur des Spielers: genau ein Ort glüht auf, und der Strahler, der darüber hängt. */
  motiv(z, n) {
    const x = klemm(n.stufe, 0, ORTE.length - 1), i = z.orte[Math.round(x)]; z.letzteNote = n.schlag; if (i >= 0) z.note[i] = { schlag: n.schlag, kraft: n.kraft }
    const k = z.koepfe[Math.round(x / (ORTE.length - 1) * (z.koepfe.length - 1))]; if (k != null && n.schlag - z.strahlnote[k] >= 1) z.strahlnote[k] = n.schlag // derselbe Kopf nie schneller als im Schlag
  },
  wirkung(z, e, licht) {
    const i = licht.gruppen.findIndex(g => g.name === WECKT[e.name]); if (i >= 0 && z.moment !== 'halt') z.note[i] = { schlag: e.schlag, kraft: .7 * e.staerke }
    if ((e.name === 'bild' || e.name === 'feuer' || e.name === 'faecher') && z.moment !== 'halt' && z.moment !== 'aufbau') { this.giesse(z, 'l', .5 * e.staerke); this.giesse(z, 'r', .5 * e.staerke) }
  },

  bild(z, s, lampe, licht, t, dt) {
    const treibt = z.moment === 'aufbau' && z.art === 'treibend', dunkelt = z.moment === 'aufbau' && !treibt, zieht = name => name in GEHT ? 1 - weich((z.fortschritt - GEHT[name]) / .16) : 1
    // Der laufende Ablauf und der Griff am Pult, als ein Faktor je Lampe. Im Gipfel, auf der Eins und solange die Figur des Spielers klingt, gilt das Lichtbuch allein.
    const G = licht.griff, L = G.schlag(s), griff = { zu: G.an('dumpf', s), matt: G.an('hoehen_weg', s), hell: Math.max(G.an('hihat', s), .7 * G.an('hoehen_da', s)), auf: G.an('hoehen_da', s), hall: G.an('hall', s), echo: G.echo(s) }, A = z.ablauf; A.jetzt(z, L)
    const frei = z.gipfelAb >= 0 || z.moment === 'halt' || z.moment === 'einlass' ? 0 : 1 - z.motivda, traege = z.moment === 'drop' && s - z.letzterDrop < 4 ? 1 : 1 - Math.exp(-dt / .12)
    for (let i = 0; i < z.fak.length; i++) { const g = licht.gruppen[i], soll = FEST.has(g.rolle) ? 1 : (1 + (A.faktor(g) - 1) * frei) * dreht(g, griff); z.fak[i] += (soll - z.fak[i]) * traege }
    const setze = (i, farbe, a) => lampe(i, farbe, a * z.fak[i] * (treibt ? zieht(licht.gruppen[i].name) : 1))
    const direkt = (i, farbe, a) => lampe(i, farbe, a * (treibt ? zieht(licht.gruppen[i].name) : 1))
    const oben = z.gipfelAb >= 0 ? Math.max(0, s - z.gipfelAb) : -1, stufe = (ab, lang) => oben < 0 ? 0 : weich((oben - ab) / lang) // Gipfel: steigt nur, fällt nie
    const ziel = oben >= 0 ? BILD.gipfel : treibt ? BILD.groove : BILD[z.moment] ?? BILD.groove, m = z.mischung, f = z.fortschritt, n = z.nacht
    // Der Drop ist ein einziger Schritt. Schon 10 ms Nachlauf reichen für zwei Blitze: Das Licht rechnet 60-mal je Sekunde, das Raumbild kommt seltener. Zeigt es den halben Anstieg und braucht das nächste Bild lange, zählt der Rest neu.
    const folgt = tau => z.moment === 'drop' ? 1 : 1 - Math.exp(-dt / tau)
    for (let i = 0; i < m.length; i++) m[i] += (ziel[i] - m[i]) * folgt(z.moment === 'halt' ? .05 : z.moment === 'break' ? 1.4 : .8)
    const [mal, uv, lauf, flut, fan, kern, segel, buehne, str, kug, neb] = m, hitze = .75 + .25 * n
    const schlag = rest(s, 1), seitDrop = z.moment === 'drop' ? Math.max(0, s - z.letzterDrop) : s - z.letzterDrop, ruhig = z.ruht ? .5 : 1, lebt = z.moment === 'drop' || z.moment === 'rollen'
    const ruhe = lebt ? weich((seitDrop - 4) / 2) : 1 // nach dem einen Schlag steht alles still, ab Schlag 4 darf es sich bewegen
    const w = name => { const x = z.wirkung.get(name); return x && s >= x.schlag ? { alt: s - x.schlag, k: x.staerke } : null }
    const an = (name, laenge, fest = 4) => { const x = w(name); return x ? x.k * weich(x.alt / 1.5) * huelle(Math.max(0, x.alt - fest), laenge) : 0 }

    // Anschläge zählen. Finger 0 bis 4 gehören zur linken Hand.
    let trafL = -1, trafR = -1
    for (let i = 0; i < 10; i++) if (z.finger[i] !== z.alt[i]) { z.alt[i] = z.finger[i]; if (i < 5) trafL = i; else trafR = i - 5; if (z.moment !== 'aufbau' && z.moment !== 'halt' && z.moment !== 'einlass') this.giesse(z, i < 5 ? 'l' : 'r', JE_ANSCHLAG) }
    if (trafL < 0 && z.hand.l !== z.altHand.l) trafL = z.handruf.l.finger
    if (trafR < 0 && z.hand.r !== z.altHand.r) trafR = z.handruf.r.finger
    z.altHand.l = z.hand.l; z.altHand.r = z.hand.r
    // Der Aufbau wischt von der letzten Zone zur ersten
    if (dunkelt && z.vorAufbau) for (const q of ['l', 'r', 'm']) { const v = z.vorAufbau[q], a = v.length; for (let i = 0; i < a; i++) z.farbe[q][i] = v[i] * (1 - weich(klemm(f * 1.12) * (a + .6) - (a - 1 - i))) }
    if (z.moment === 'uebergang') for (const q of ['l', 'r', 'm']) for (let i = 0; i < z.farbe[q].length; i++) z.farbe[q][i] += ((i ? .08 : .35) - z.farbe[q][i]) * (1 - Math.exp(-dt / 6))

    // Tausch: vom fallenden Bass bis zur Eins laufen die Farben aus, dann trägt eine Welle die neue Farbe nach hinten, zwei Schläge Anstieg je Ort
    if(z.tausch?.id&&s>=z.tausch.schlag&&!licht.bus.hoerbar225?.(s,z.tausch.id))z.tausch=null
    if (z.tausch && s >= z.tausch.ab) for (const q of ['l', 'r', 'm']) for (let i = 0; i < z.farbe[q].length; i++) z.farbe[q][i] += (.05 - z.farbe[q][i]) * (1 - Math.exp(-dt / .5))
    if (z.tausch && s >= z.tausch.schlag) { z.tauschAb = z.tausch.schlag; z.tausch = null; z.tonAlt = z.ton.map(f => f.slice()); z.farbfolge++; if (z.plattenRuhe && z.farbfolge % STIMMUNG.length === 2) z.farbfolge++; z.ton = STIMMUNG[z.farbfolge % STIMMUNG.length].map(f => f.slice()) }
    const seitTausch = s - z.tauschAb, rollt = seitTausch >= 0 && seitTausch < 16, welle = ort => weich((seitTausch - ort) / 2), schwall = ort => rollt ? welle(ort) * huelle(Math.max(0, seitTausch - ort - 2), 6) : 0
    const sturz = z.tausch ? weich((s - z.tausch.ab) / 1.5) : 0, luft = ort => rollt ? .22 + .78 * welle(ort) : 1 - .78 * sturz // mit dem Bass fällt auch das Licht, die Welle holt es zurück
    if (rollt) for (const [q, ab] of [['l', 1], ['r', 1], ['m', 3]]) for (let i = 0; i < z.farbe[q].length; i++) z.farbe[q][i] = Math.max(z.farbe[q][i], (.8 - .2 * i) * welle(ab + i * .8))

    // Die Farbe des Raums zieht langsam um. Ein Wort kann ihn ganz in Rot oder Blau tauchen.
    const rot = an('rot', 20, 12), blau = an('blau', 20, 12), schwarz = an('schwarzlicht', 14, 10), imDropUV = z.moment === 'drop' ? schwarz : 0, nurUV = schwarz - imDropUV /* Im Drop färbt das Wort nur. Vorher ging zwei Sekunden nach der Eins fast alles aus (Raumbild 26.12.). */, gold = an('gold', 12), paar = STIMMUNG[z.farbfolge % STIMMUNG.length], zieh = folgt(1.2)
    for (let k = 0; k < 2; k++) z.ton[k] = mische(z.ton[k], mische(mische(mische(paar[k], STIMMUNG[2][k], rot), STIMMUNG[4][k], blau), STIMMUNG[0][k], imDropUV), zieh)
    const vergoldet = stufe(8, 18), raumlicht = (ab, lang = 11) => oben < 0 ? 1 : .06 + .94 * stufe(ab, lang), still = 1 - .85 * stufe(4, 20)
    const stoss = seitDrop >= 0 && seitDrop < 24 ? (seitDrop < 8 ? huelle(Math.max(0, seitDrop - 2), 2.6) : .35 * huelle(rest(seitDrop, 8), 2.6)) * still : 0, hart = Math.max(z.moment === 'drop' ? 1 - weich((seitDrop - 1) / 4) : 0, klemm(4 * stoss)) // solange ein Stoß steht, trägt ihn kein sattes Rot
    // Haut in tiefem Rot ist sattes Rot und zählt mit, sobald sich die Menge bewegt: im ganzen Drop Pink, das Blutrot kommt erst im Rollen
    z.pink = (z.pink ?? 0) + ((z.moment === 'drop' ? 1 : 0) - (z.pink ?? 0)) * folgt(1.5)
    const pink = Math.max(hart, z.pink), ton1 = sofort(mische(z.ton[0], F.gold, .22 * vergoldet), pink), ton2 = sofort(mische(z.ton[1], F.kerze, .15 * vergoldet), pink), dunkel = an('dunkel', 6), auge = an('augen_zu', 6, 3), dimm = lebt && (seitDrop < 16 || oben >= 0) ? 1 : (1 - .85 * dunkel) * (1 - .6 * auge), ohneUV = 1 - .92 * nurUV
    const feuer = an('feuer', 10)
    const decke = treibt ? DECKE_SONST + .9 * weich((f - .25) / .6) : DECKE[z.moment] ?? DECKE_SONST; z.decke = (z.decke ?? decke) + (decke - (z.decke ?? decke)) * folgt(1.5)
    const punkt = oben >= 0 ? PUNKTE_GIPFEL : PUNKTE[z.moment] ?? 1; z.punkt = (z.punkt ?? punkt) + (punkt - (z.punkt ?? punkt)) * folgt(1.5)
    const T = (ort, k) => rollt ? mische(z.tonAlt[k], k ? ton2 : ton1, welle(ort)) : k ? ton2 : ton1 // Farbe an einem Ort, solange die Welle noch läuft
    const rotJetzt = roete(ton1), wiege = 1 - rotJetzt // sattes Rot wiegt sich nicht

    // Solange die Figur spielt, treten Bilder und Fächer einen Schritt zurück, damit jede Note ihren Ort hat
    const figur = s - z.letzteNote < 3 && s >= z.letzteNote ? 1 : 0; z.motivda += (figur - z.motivda) * (1 - Math.exp(-dt / .25))

    // Handruf fortschreiben: ruhiger im sanften Licht und bei sattem Rot, stumm im Halt, Einlass, Gipfel und den ersten vier Drop-Schlägen
    const schrittDt = klemm(dt, 0, .1), sanft = z.sanft !== false, sanftFaktor = sanft ? .78 : 1, spaet = weich((n - .5) / .45)
    const sperreHand = oben >= 0 || z.moment === 'halt' || z.moment === 'einlass' || (z.moment === 'drop' && seitDrop < 4)
    const zielKraft = sperreHand ? 0
      : z.moment === 'drop' ? .45 * ruhe
      : treibt ? .70
      : dunkelt ? .75 * (1 - weich((f - .15) / .55))
      : z.moment === 'break' ? .65
      : z.moment === 'rollen' ? .85
      : z.moment === 'groove' ? 1
      : .90
    const handFrei = zielKraft * (1 - z.motivda)
    if (sperreHand) z.handKraft = 0
    else z.handKraft += (handFrei - z.handKraft) * (1 - Math.exp(-schrittDt / (handFrei < z.handKraft ? .10 : .22)))
    const handKraft = z.handKraft, rotTon = roete(ton2)
    aktualisiereHandruf(z.handruf.l, trafL, schrittDt, handFrei > .01, sperreHand, sanft, rotTon)
    aktualisiereHandruf(z.handruf.r, trafR, schrittDt, handFrei > .01, sperreHand, sanft, rotTon)
    const hL = z.handruf.l, hR = z.handruf.r
    const aktivL = Math.max(hL.ruf, hL.echo), aktivR = Math.max(hR.ruf, hR.echo), beide = aktivL * aktivR
    const handStaerke = handKraft * sanftFaktor * (1 - .35 * beide)
    const rand = dunkelt && !rollt && randFrei(z, licht)
    if (rand) {
      randFolgt(z.rand.l, schrittDt, sanft)
      randFolgt(z.rand.r, schrittDt, sanft)
    } else randAus(z)
    const randKraft = rand ? weich((f - .50) / .20) * (sanft ? .060 : .090) *
      (1 - rotTon) * (1 - z.motivda) * (1 - .85 * griff.zu) : 0
    // Die beiden ersten Fächer teilen den Einlassakzent. Der reguläre Handruf wartet.
    const malt = z.moment === 'einlass' && oben < 0 && !z.gipfel && !z.ruht && !z.frei &&
      !z.vier && !z.getragen && !z.schlaglicht && !z.tausch && !rollt && !licht.beginn
    if (!malt || !licht.falt290.frei()) licht.falt290.leere()

    // Hohe Stufe: verlagert den zweiten Schritt des Handrufs ohne Pegelanstieg nach innen
    const anlage = licht.anlage, komboAn = anlage?.komboAn !== false
    const komboStufe = komboAn ? klemm(anlage?.stufe ?? 1, 1, 4) : 1
    const komboGipfel = komboAn ? Math.max(komboStufe, anlage?.gipfel ?? komboStufe) : 1
    const stufeErlaubt = !sperreHand && (z.moment === 'groove' || z.moment === 'rollen' || z.moment === 'klein' || z.moment === 'uebergang' || z.moment === 'ankommen')
    const stufeZiel = stufeErlaubt ? klemm((komboStufe - 1) / 3 * .85 + klemm((komboGipfel - 4) / 2) * .15, 0, 1) * (1 - z.motivda) : 0
    if (sperreHand) z.stufeGrad = 0
    else z.stufeGrad += (stufeZiel - z.stufeGrad) * (1 - Math.exp(-schrittDt / (stufeZiel > z.stufeGrad ? .55 : .70)))
    const stufeGrad = z.stufeGrad, bruecke = .55 * stufeGrad

    for (let i = 0; i < licht.gruppen.length; i++) {
      const g = licht.gruppen[i]; let a
      switch (g.rolle) {
        case 'bild': case 'faecher': {
          const strahlt = g.rolle === 'faecher', mitte = treibt && g.seite === 'm' && !strahlt, hand = g.seite === 'l' ? z.hand.l : g.seite === 'r' ? z.hand.r : Math.max(z.hand.l, z.hand.r), frisch = huelle(s - hand, 1.6)
          // Gipfel: zuerst Tuch und Augen, dann die Punkte, dann ein Fächer nach dem anderen
          const voll = mitte ? Math.max(z.farbe.m[0], weich(f / .5)) : oben < 0 ? z.farbe[g.seite][g.zone] ?? 0 : strahlt ? stufe(g.seite === 'l' ? 8 : g.seite === 'r' ? 12 : 17, 6) : g.punkte ? stufe(g.seite === 'm' ? 7 : 3, 6) : g.zone === 0 || g.name === 'bild_hinten' ? 1 : .35 + .65 * stufe(g.zone, 6)
          // Beim Tippen glüht die Zone, die gerade gefüllt wird. Im Drop wandert ein Atem durch alle Zonen.
          const nass = voll > 0 && voll < 1 ? .30 * frisch : .10 * frisch, wort = z.schwung && z.schwung.seite === g.seite ? .35 * z.schwung.k * huelle(s - z.schwung.schlag, 4) : 0, eigen = 1 - z.motivda
          let handZusatz = 0
          if (strahlt) { // Zwei Hälften im Wechsel: Der Fächer scheint sich zu drehen, das Licht im Raum bleibt gleich
            const takt = lebt ? 1 : z.moment === 'break' ? 8 : 2, hub = z.moment === 'break' ? .9 : .7, wechsel = 1 + hub * Math.cos(Math.PI * (L / takt + g.nr)) * ruhe * eigen * still
            a = fan * hitze * (g.seite === 'm' && oben < 0 ? z.decke : 1) * ((oben < 0 && !dunkelt ? .16 : 0) + (oben < 0 && !dunkelt ? .84 : 1) * weich(voll)) * (wechsel + .4 * stoss + (g.seite === 'm' ? 0 : nass + wort))
            if (g.seite === 'l' || g.seite === 'r') {
              const H = g.seite === 'l' ? hL : hR, G = g.seite === 'l' ? hR : hL
              const zug = g.nr === 0 ? H.ruf : H.echo, paarAndere = g.nr === 0 ? H.echo : H.ruf, gegen = Math.max(G.ruf, G.echo)
              const weicht = 1 - (1 - .5 * rotTon) * handKraft * (.24 * Math.max(0, gegen - zug) + .16 * Math.max(0, paarAndere - zug))
              a *= weicht
              handZusatz = (.46 - .16 * weich(voll)) * handStaerke * zug * (g.nr === 1 ? 1 - bruecke : 1)
            } else if (bruecke > 1e-4) {
              const seite = g.nr === 0 ? 'l' : 'r', H = g.nr === 0 ? hL : hR
              const vollSeite = z.farbe[seite][1] ?? 0
              handZusatz = (.46 - .16 * weich(vollSeite)) * handStaerke * H.echo * bruecke
            }
          } else {
            const atem = lebt ? .80 + .20 * (1 - still) + .30 * still * ruhe * eigen * Math.sin(s * Math.PI / 4 - g.zone * 1.6 + (g.seite === 'r' ? 1.6 : 0)) + .5 * stoss : z.moment === 'break' ? .7 + .3 * Math.sin(s * Math.PI / 16 - g.zone) : mitte ? 1 + .5 * f + (.10 + .28 * f) * huelle(schlag, 1.1) : 1 + .05 * Math.sin(s * .4 + g.zone * 2)
            a = mal * (g.punkte ? z.punkt : 1) * (g.seite === 'm' && oben < 0 ? z.decke : 1) * (weich(voll) * atem + (voll > .02 ? nass + wort * voll : 0)) * (1 + (g.zone === 2 ? .8 * feuer : 0) + .25 * schwarz)
            if (g.name === 'punkte_links' || g.name === 'tuch_a') handZusatz = (.30 - .10 * weich(voll)) * handStaerke * (g.seite === 'l' ? hL.ruf : hR.ruf)
            else if (spaet > .01 && voll > .15 && (g.name === 'bild_hinten' || g.name === 'punkte_rechts') && z.schwung && z.schwung.seite === g.seite && z.schwung.k >= .9) {
              handZusatz = .24 * spaet * handKraft * sanftFaktor * huelle(s - z.schwung.schlag, 5)
            }
          }
          a = a * (1 - .5 * z.motivda) + 1.25 * z.note[i].kraft * huelle(s - z.note[i].schlag, 1.5); const q = z.gezeigt[i] += (a - z.gezeigt[i]) * (mitte || (z.moment === 'drop' && seitDrop >= 1) ? 1 - Math.exp(-dt / .02) : folgt(.12))
          const farbe = strahlt ? mische(T(g.ort, 1), F.weiss, g.seite === 'm' ? .05 + .80 * vergoldet : .05) : WEISS
          const huelleOrt = dimm * (strahlt ? ohneUV : 1) * luft(g.ort)
          setze(i, farbe, q * huelleOrt * (1 + .8 * schwall(g.ort)))
          if (malt && (g.name === 'faecher_l1' || g.name === 'faecher_r1')) {
            // Dieselbe Hand lädt den Schimmer vom aktuellen Stand aus nach.
            // Bei dichtem Text entsteht ein ruhiges Licht, kein neuer Blitz.
            const stand = z.einlassfarbe[g.seite], paar = licht.falt290
            const ziel = Math.max(.56 * huelle(s - paar[g.seite], 1.6),
              .44 * huelle(s - paar[g.seite === 'l' ? 'r' : 'l'], 1.6))
            const tau = ziel > stand ? (sanft ? .085 : .048) : (sanft ? .21 : .145)
            const neu = z.einlassfarbe[g.seite] = stand + (ziel - stand) * (1 - Math.exp(-schrittDt / tau))
            const platz = klemm(1 - q / .32)
            const k = (sanft ? .115 : .20) * neu * platz * (1 - rotTon) * (1 - z.motivda)
            if (k > 1e-4) direkt(i, farbe, k * huelleOrt * Math.min(1, dreht(g, griff)))
          }
          if (handZusatz > 1e-4) direkt(i, farbe, handZusatz * huelleOrt * klemm(dreht(g, griff), strahlt ? .25 : .35, 1.35))
          if (randKraft > 0 && (g.seite === 'l' || g.seite === 'r')) {
            const gewicht = strahlt && g.nr === 0 ? 1 : g.name === 'punkte_links' || g.name === 'tuch_a' ? .65 : 0
            const k = gewicht * randKraft * z.rand[g.seite].an
            if (k > .0001) direkt(i, farbe, k * huelleOrt * Math.min(1, dreht(g, griff)))
          }
          break
        }
        case 'uv': setze(i, WEISS, uv * (1 + .8 * schwarz + (z.moment === 'drop' ? .15 * ruhe * huelle(rest(s, 2), 1.5) : lebt ? .3 * huelle(schlag, 1) : 0)) * (1 - .4 * rot) * luft(2)); break
        case 'bar': setze(i, WEISS, (z.moment === 'halt' ? .03 : dunkelt ? .45 - .38 * f : z.moment === 'break' ? .35 : z.moment === 'einlass' ? .15 : lebt ? .55 : .7) * luft(6) * dimm * ohneUV); break // weit hinten klein und hell, wie in echt
        case 'lauf': { // Birnen: ein Schritt je Schlag, im Drop je halbem Schlag, dann aber flach und erst ab Schlag 4
          const schritt = rest(L * (lebt ? 2 : 1) - g.nr, 3), je = schritt < 1 ? 1 : schritt < 2 ? .35 : .12, hell = oben < 0 ? A.wert('lauf', je, g.nr) : je, birne = gold ? mische(F.gluehbirne, F.gold, gold) : F.gluehbirne
          a = lauf * hitze * (lebt ? .62 + .40 * (1 + (hell - 1) * ruhe) : .30 + .85 * hell) * (1 + gold) + .5 * stoss * lauf; const steht = stufe(6 + 7 * g.nr, 5); a = a * raumlicht(6) + (1.25 * lauf - a * raumlicht(6)) * steht // im Gipfel bleibt Kette um Kette stehen
          if (dunkelt) a = .55 * weich((f - .3) / .6) * (.25 + .9 * hell)
          setze(i, birne, a * luft(5) * dimm * ohneUV * ruhig); break
        }
        case 'flut': { // Der ganze Raum in einer Farbe. Der Schwerpunkt wandert langsam von links über hinten nach rechts, die vorderen Reihen stehen immer im gleichen, schwachen Licht.
          const lang = lebt ? 16 : 32, p = Math.cos(Math.PI * (s - (lebt ? z.letzterDrop : 0)) / lang), wander = g.wo === 'l' ? 1 + .45 * p * ruhe * still : g.wo === 'r' ? 1 - .45 * p * ruhe * still : g.wo === 'h' ? 1 + .25 * (1 - 2 * p * p) * ruhe * still : .8
          const zwei = g.wo === 'v' ? 1 : 1 - .40 * wiege * still * ruhe * (lebt || z.moment === 'groove' ? 1 - huelle(rest(s, 2), 2.4) : .4)
          a = (flut * hitze * wander * zwei * ruhig + .5 * stoss * flut) * raumlicht(15)
          if (dunkelt) a = g.wo === 'l' || g.wo === 'r' ? .35 * weich((f - .5) / .5) * huelle(rest(s + (g.wo === 'l' ? 0 : 1), 2), 1.6) : flut * (1 - f)
          setze(i, stoss > .02 && !rot ? mische(ton1, F.weiss, .14 + .08 * stoss) : mische(T(g.ort, 0), F.weiss, .14 * wiege), a * luft(g.ort) * (1 + schwall(g.ort)) * dimm * ohneUV); break
        }
        case 'kern': { // Der helle Kern im Dunst über der Tafel: im Drop voll, dann nur noch mit dem Stoß alle acht Schläge, im Break atmet er langsam
          const atmet = z.moment === 'break' ? .55 + .45 * Math.sin((s - z.seit) * Math.PI / 16 - 1.57) : z.moment === 'drop' ? .30 + .70 * Math.max(1 - ruhe, stoss) : 1
          a = kern * hitze * atmet * (dunkelt ? 0 : 1) * (oben < 0 ? 1 : .10 + .90 * stufe(16, 10)); setze(i, mische(F.weiss, ton2, .70 - .55 * vergoldet), a * luft(2) * (1 + .5 * schwall(2)) * dimm * ohneUV); break
        }
        case 'segel': setze(i, mische(STOFF, T(3, 0), .30 * wiege), luft(3) * (1 + 1.2 * schwall(3)) * segel * hitze * (oben < 0 ? 1 : .15 + 1.05 * stufe(18, 9)) * (dunkelt ? 1 - .8 * f : 1) * (.90 + .10 * Math.sin(s * Math.PI / 8) * ruhe) * dimm * (1 - .6 * nurUV)); break // die roten Bahnen bleiben immer zu sehen und stehen still
        case 'buehne': a = buehne * hitze * (lebt ? 1 - .3 * wiege * still * ruhe * (1 - huelle(rest(s, 4), 4)) : 1) * (oben < 0 ? 1 : .35 + .85 * stufe(14, 8)) + .8 * stoss * buehne; setze(i, z.moment === 'break' ? UV : mische(T(6, 1), F.weiss, .10), a * (dunkelt ? 1 - f : 1) * luft(6) * (1 + 1.5 * schwall(6)) * dimm * ohneUV); break
        case 'leisten': setze(i, T(6, 1), (.10 + .5 * lauf) * (z.moment === 'halt' ? .05 : 1) * dimm * ohneUV * raumlicht(10)); break
        case 'pult': setze(i, F.weiss, .26 * (z.moment === 'halt' ? .3 : z.moment === 'einlass' ? .3 : 1)); break
        case 'bildschirm': setze(i, F.kalt, .5); break
        case 'tafel': a = z.moment === 'halt' ? .01 : z.moment === 'einlass' ? .03 + .08 * f : .12 + .14 * f + .05 * huelle(Math.min(s - z.hand.l, s - z.hand.r), .6); setze(i, z.moment === 'aufbau' ? mische([1, .62, .55], F.weiss, f) : [1, .62, .55], a); break
      }
    }
    const aus = licht.aus, dampf = w('nebel')
    aus.nebel = klemm(neb * .75 + .3 * griff.hall + (dampf ? .5 * dampf.k * Math.min(1, dampf.alt / 6) * huelle(Math.max(0, dampf.alt - 8), 40) : 0), 0, 1.8)
    const offen = Math.log2(AUGE[z.moment] ?? 2); z.auge = (z.auge ?? offen) + (offen - (z.auge ?? offen)) * (1 - Math.exp(-dt / (offen < (z.auge ?? offen) ? AUGE_ZU : AUGE_AUF)))
    const imDrop = (1.4 + .5 * weich((seitDrop - 2) / 4)) / 1.15 / 2 ** z.auge // was am Ende auf dem Schirm zählt, ist Auge mal Blende
    const blende = treibt ? .93 + .12 * f : z.moment === 'aufbau' ? .95 - .45 * f : z.moment === 'break' ? .88 : z.moment === 'halt' ? .3 : oben >= 0 ? 1.15 + .30 * stufe(4, 28) : z.moment === 'drop' ? imDrop : z.moment === 'rollen' ? .92 : .93
    z.blende = (z.blende ?? blende) + (blende - (z.blende ?? blende)) * folgt(z.moment === 'halt' ? .12 : .9); aus.belichtung = z.blende * 1.15
    const biss = oben >= 0 ? .55 + .25 * stufe(6, 20) : treibt ? .1 + .35 * f : { drop: .65, rollen: .45, break: .30, aufbau: .1, halt: 0, uebergang: .3 }[z.moment] ?? .22; z.biss = (z.biss ?? 0) + (biss - (z.biss ?? 0)) * folgt(1.6); aus.biss = z.biss // harter Abzug im Drop: tiefe Schatten, volle Farben
    aus.kugel.an = klemm((1 + (A.wert('kugel', 1) - 1) * frei) * (1 - .85 * griff.matt) * (1 - .6 * griff.zu) * (1 + .5 * Math.max(griff.hell, griff.hall)) * ((treibt ? 1 - weich(f / .6) : 1) * (kug * hitze * (oben < 0 ? 1 : .10 + .60 * stufe(21, 8))) + .7 * an('kugel', 32)) * (1 - .8 * nurUV)); aus.kugel.drehung = s * .010; aus.kugel.farbe = z.moment === 'break' ? F.weiss : mische(F.weiss, ton1, .45 + .3 * vergoldet)
    const vorn = oben >= 0 ? 1 + 1.6 * stufe(2, 20) : treibt ? VORN.groove * (1 - weich(f / .8)) : (VORN[z.moment] ?? 1) * (dunkelt ? 1 - f : 1); z.vorn = (z.vorn ?? vorn) + (vorn - (z.vorn ?? vorn)) * folgt(z.moment === 'halt' ? .05 : .9); z.vornSoll = z.vorn * VORN_STAERKE * ohneUV * dimm
    const handFaktor = ohneUV * dimm * (treibt ? 1 - weich(f / .6) : 1)
    this.strahler(z, s, str * handFaktor, aus, stoss, licht.raum.strahler ?? [], oben, ton2, licht.raum.kugel?.ort, ruhe, klemm(s - z.letzterDrop, 0, 4), frei, 1 - .5 * griff.zu, handFaktor)
    z.kraftRechts = handFaktor * (1 - rotTon) * (1 - z.motivda) * (1 - .85 * griff.zu)
  },
  nachSzene(z, s, licht, dt) {
    licht.kisskatRechts.bild(z, s, klemm(dt, 0, .1), z.kraftRechts)
  },
  /** Wörter leuchten in einer Farbe, die im Raum gerade nicht vorkommt, sonst gehen sie unter. */
  neonfarbe(z, tiefe) { const p = [[F.neongruen, F.neongelb], [F.neontuerkis, F.neongelb], [F.neontuerkis, F.neongelb], [F.neonrosa, F.neonorange], [F.neonrosa, F.neongelb]][z.farbfolge % 5]; return mische(p[0], p[1], tiefe) },
  /**
   * Zehn schmale Strahlen, die von hinten über die Köpfe zum Pult laufen. So wirft der Dunst sie nach vorn, das ist im Club das stärkste Bild.
   * Drei Figuren zu je 32 Schlägen: Fächer (öffnet und schließt), Schere (die Seiten kreuzen sich), Welle (ein Kopf nach dem anderen senkt sich).
   */
  strahler(z, s, staerke, aus, stoss, orte = [], oben = -1, ton = F.gold, kugel = null, ruhe = 1, steht = 0, frei = 1, offen = 1, handFaktor = 1) {
    const b0 = s - steht // Uhr der Bewegung: hält nach dem Drop vier Schläge an und läuft dann im Takt weiter
    const n = aus.strahler.length, langsam = z.moment === 'break' || (z.moment === 'aufbau' && z.art !== 'treibend'), figur = Math.floor(b0 / 32) % 3, von = z.koepfe.length
    const hk = z.handkoepfe, sk = z.stufenkoepfe, hL = z.handruf?.l, hR = z.handruf?.r
    const handKraft = z.handKraft ?? 0, sanftFaktor = z.sanft === false ? 1 : .78, spaet = weich((z.nacht - .5) / .45)
    const stufeGrad = z.stufeGrad ?? 0, quer = .58 * stufeGrad
    const aktivL = hL ? Math.max(hL.ruf, hL.echo) : 0, aktivR = hR ? Math.max(hR.ruf, hR.echo) : 0
    const beide = aktivL * aktivR, gesamtAktiv = Math.max(aktivL, aktivR)
    const strahlAn = oben < 0 && handKraft > .005 && z.moment !== 'halt' && gesamtAktiv > .005 && hk
    for (let i = 0; i < n; i++) {
      if (orte[i]?.vorn) { // steht drei Schläge auf einem Gast und geht im vierten zum nächsten, nach dem Drop erst ab Schlag 4. Die rechte Seite geht zwei Schläge später
        const b = aus.strahler[i], r = orte[i].vorn > 0 ? 1 : 0, Z = VORN_ZIEL[r], q = orte[i].ort, uhr = b0 / 4 + r * .5, k = Math.floor(uhr), x = Z[rest(k, 4)] + (Z[rest(k + 1, 4)] - Z[rest(k, 4)]) * weich((uhr - k) * 4 - 3), dx = x - q[0], dy = VORN_TIEFE - q[1]
        b.ort = q; b.dreh = Math.atan2(dx, dy); b.neig = Math.atan((VORN_HOEHE - q[2]) / Math.hypot(dx, dy)); b.staerke = z.vornSoll; b.farbe = VORN_FARBE[r]; b.kegel = 13; b.weich = .9; b.schein = 10; fuehre(z.ablauf, i, n, b, frei); b.staerke *= offen; continue
      }
      const b = aus.strahler[i], j = Math.max(0, z.koepfe.indexOf(i)), u = von > 1 ? j / (von - 1) * 2 - 1 : 0, ph = j * .7, q = orte[i]?.ort // u: Platz von links (-1) nach rechts (1)
      b.farbe = mische(ton, F.weiss, .22 + .15 * stoss)
      if (oben >= 0) { // Gipfel: Kopf um Kopf kommt dazu, von der Mitte nach außen, alle heben sich zusammen wie ein Vorhang und bleiben offen
        const hebt = weich(oben / 30); b.dreh = u * (.35 + .65 * hebt); b.neig = -.55 + .47 * hebt; b.staerke = staerke * .9 * weich((oben - Math.abs(u) * 16) / 5); b.kegel = 4
      } else if (langsam) { // im Break nur zwei schmale Strahlen, die sich über den Köpfen kreuzen
        const dran = j === 2 || j === von - 3; b.dreh = -Math.sign(u) * (.45 + .30 * Math.sin(s * Math.PI / 32)); b.neig = -.14 + .06 * Math.sin(s * .05); b.staerke = dran ? staerke : 0; b.farbe = mische(UV, F.weiss, .45); b.kegel = 4
      } else {
        const gang = Math.sin(b0 * Math.PI / 16 + (figur === 2 ? ph : 0)); b.kegel = 3.6
        b.dreh = figur === 0 ? u * (.55 + .40 * gang) : figur === 1 ? (j % 2 ? 1 : -1) * .75 * gang + .15 * u : u * .7 + .12 * gang
        b.neig = figur === 2 ? -.20 - .16 * gang : -.10 - .05 * Math.sin(b0 * Math.PI / 32 + ph)
        b.staerke = staerke * (1 - .30 * ruhe * (1 - huelle(rest(s + (j % 2), 2), 1.8))) * (.75 + .25 * z.nacht) + .8 * stoss * staerke
      }
      if (oben < 0) fuehre(z.ablauf, i, n, b, frei)
      if (strahlAn) {
        const posL = hk.l.indexOf(i), posR = posL < 0 ? hk.r.indexOf(i) : -1
        const stufeL = posL < 0 && posR < 0 && sk?.l === i
        const stufeR = posL < 0 && posR < 0 && !stufeL && sk?.r === i
        if (posL >= 0 || posR >= 0) {
          const links = posL >= 0, pos = links ? posL : posR, H = links ? hL : hR, G = links ? hR : hL
          const zug = pos === 0 ? H.ruf : H.echo, gegen = Math.max(G.ruf, G.echo), zeichen = links ? -1 : 1
          const hatPartner = (links ? sk?.l : sk?.r) >= 0
          const anteil = pos === 1 && hatPartner ? 1 - quer : 1
          const kraft = handKraft * zug * (1 - .30 * beide) * sanftFaktor
          if (gegen > zug) b.staerke *= 1 - .35 * handKraft * (gegen - zug)
          if (kraft > .005) {
            const lenk = b.staerke < .01 ? 1 : klemm(kraft * 1.15), sp = (H.finger - 2) / 2
            const zielDreh = pos === 0
              ? zeichen * (.28 + .16 * (1 - zug) + .10 * spaet - .10 * stufeGrad) + .12 * sp
              : zeichen * (.48 - .24 * zug + .12 * spaet) + .10 * sp
            const zielNeig = pos === 0 ? -.14 - .08 * zug : -.10 - .12 * zug
            b.dreh += (zielDreh - b.dreh) * lenk
            b.neig += (zielNeig - b.neig) * lenk
            b.kegel += (3.1 - b.kegel) * lenk
            b.staerke += (.85 + .25 * spaet) * kraft * anteil * handFaktor
            if (langsam) b.farbe = mische(b.farbe, mische(ton, F.weiss, .22), .75 * lenk)
          }
        } else if ((stufeL || stufeR) && quer > .005) {
          const H = stufeL ? hL : hR, zeichen = stufeL ? -1 : 1, zug = H.echo
          const kraft = handKraft * zug * (1 - .30 * beide) * sanftFaktor * quer
          b.staerke *= 1 - .18 * handKraft * gesamtAktiv
          if (kraft > .005) {
            const lenk = b.staerke < .01 ? 1 : klemm(kraft * 1.45), sp = (H.finger - 2) / 2
            const zielDreh = -zeichen * (.10 + .12 * zug) + .08 * sp
            const zielNeig = -.14 - .10 * zug
            b.dreh += (zielDreh - b.dreh) * lenk
            b.neig += (zielNeig - b.neig) * lenk
            b.kegel += (3.3 - b.kegel) * lenk
            b.staerke += (.85 + .25 * spaet) * kraft * handFaktor
            if (langsam) b.farbe = mische(b.farbe, mische(ton, F.weiss, .22), .75 * lenk)
          }
        } else {
          b.staerke *= 1 - (.18 + .10 * stufeGrad) * handKraft * gesamtAktiv
        }
      }
      b.kegel *= offen
      if (q && oben >= 0 && kugel && z.kugelkoepfe.has(i)) { // zuletzt zur Spiegelkugel, sie hängt links neben der Tafel
        const x = kugel[0] - q[0], y = q[1] - kugel[1], her = weich((oben - 14) / 10); b.neig += (Math.atan((kugel[2] - q[2]) / Math.hypot(x, y)) - b.neig) * her; b.dreh += (Math.atan(x / y) - b.dreh) * her; b.kegel = 4 - 1.2 * her; b.staerke = staerke * (.6 + 2.6 * her) * weich(oben / 4)
      }
      if (q) b.neig = unterDerTafel(q, b.dreh, b.neig, b.kegel)
      if (z.motivda > .02) { const note = huelle(s - z.strahlnote[i], 1.4); b.staerke = b.staerke * (1 - .6 * z.motivda) + 1.3 * note; b.farbe = mische(b.farbe, F.weiss, .6 * note) }
      if (z.moment === 'halt') b.staerke = 0
    }
  }
}

function einlass290(licht){
  if(licht.falt290){licht.falt290.zeile=null;licht.falt290.leere();return}
  const z=licht.zustand
  const sperren=recht290.wechsel|recht290.pause|recht290.takt|recht290.handruhe|
    recht290.moment|recht290.schlag|recht290.leiter
  const a=licht.falt290={leere,frei,finger:0,l:-Infinity,r:-Infinity}
  function leere(){
    a.ende306=false
    a.finger=0
    a.l=a.r=-Infinity
    if(z.einlassfarbe)z.einlassfarbe.l=z.einlassfarbe.r=0
  }
  function frei(){
    const id=licht.raum.name
    return z.moment==='einlass'&&z.raum===id&&
      (id==='waterbridge'?!z.wasserruhe:id==='kisskat'&&!z.randRuhe&&!z.tausch)&&
      !z.ruht&&!z.frei&&!z.gipfel&&!z.getragen&&!z.vier&&!z.schlaglicht&&!licht.beginn&&
      !(licht.belegt?.()&sperren)
  }
  licht.bus.hoere('zeile-neu',q=>{
    const alt=a.zeile
    a.zeile=q?.text && !q.klopfen && !q.grundkurs && !q.probe && !q.fingerprobe &&
      !q.gemischt && !q.wahl && !q.oder && !q.trezor && !q.daumenfolge &&
      (!q.moment||q.moment==='einlass')&&(!q.messen||q.barnRueckkehr===true)?q:null
    const probe=q?.probe===true||q?.art==='soundcheck'
    if(probe)a.zeile=null
    const ausklang=a.ende306 && probe && q.text && !q.klopfen && !q.grundkurs &&
      !q.fingerprobe && !q.gemischt && !q.wahl && !q.oder && !q.trezor && !q.daumenfolge &&
      (!q.moment||q.moment==='einlass') && frei()
    a.ende306=false
    if(!ausklang&&(!a.zeile||!alt))leere()
  })
  licht.bus.hoere('pause',leere)
  licht.bus.hoere('moment',leere)
  licht.bus.hoere('taste',e=>{
    if(z.moment!=='einlass')return
    if(!frei()){leere();return}
    if(!a.zeile||a.zeile.text[e.pos]!==e.zeichen||
        ((licht.belegt?.()&recht290.messung)&&!a.zeile.barnRueckkehr)){
      return
    }
    if(!e?.eigen213||!e.richtig||e.still||e.geschenkt||e.repeat||e.maustaste||
       !Number.isInteger(e.finger)||e.finger<0||e.finger>9||
       e.hand!==(e.finger<5?'l':'r')||e.zeichen!==e.soll||e.neu!==e.pos+1)return
    const s=z.hand[e.hand]
    if(!Number.isFinite(s)||s<z.seit||z.finger[e.finger]!==Math.fround(s))return
    a.finger|=1<<e.finger
    a[e.hand]=s
    a.ende306=a.zeile.barnRueckkehr===true && a.zeile.messen===true &&
      a.zeile.moment==='einlass' && a.zeile.art==='zeile' && e.neu===a.zeile.text.length
  })
}
