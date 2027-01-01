/**
 * Lichtbuch Rombus. Eine leere Halle, drei Farben: Blau gehört der linken Hand, Rot der rechten, Weiß muss man sich verdienen.
 * Regel: Jeder Finger weckt eine feste Tiefe in der Seitenarchitektur im Farbpaar der laufenden Platte. Jede gute Zeile stellt einen Strahl in die Halle, und der bleibt stehen. Eine fehlerfreie Zeile macht ihn für eine Weile weiß.
 * Im Groove bleibt ein Teil der Halle im Vordergrund.
 * Im alten Licht gilt der Rundgang.
 * Im Groove wandert das Licht unter dem Dach: 32 Schläge blau, dann hinten kalt, dann nur das Gegenlicht hinter der Menge, dann warm. Die Seitenwände bleiben dunkel. So bleibt die Halle immer lesbar und nie ganz zu sehen.
 * Schwarz ist sie nur im Aufbau und in der Stille. Erst der Drop zeigt für ein paar Takte alles auf einmal.
 * Ein verdienter Strahl bleibt davon unabhängig.
 * Darüber fahren die Abläufe aus zuege_rombus.js, alle acht Takte ein anderer, mit Kick, Bass, Hi-Hat und Stimme der Platte. Ein verdienter Strahl macht da nicht mit, er steht.
 * Der Drop rastet jedes Mal in einem anderen Bild ein und bleibt darin stehen: lange Bahn, Krone, Gitter, Tor, Keil.
 * Gipfel (einmal je Raum): Die Strahlen richten sich auf. Paar für Paar, alle zwei Schläge, von der Stirnwand zum Pult, stehen am Ende zwölf Säulen aus Licht, dann geht dahinter die Halle auf.
 * Neue Platte: Mit dem letzten Buchstaben wird es dunkel, auf der Eins läuft ein kalter Streifen einmal von der Stirnwand zum Pult, und die Strahlen stehen anders.
 * Treibender Aufbau (die Kick hört nicht auf): Der Groove läuft weiter und wird enger und kälter, erst geht das Rot, dann die Halle. Die vorderen Strahlen legen sich flach, bis über der Tafel eine einzige harte Linie von Wand zu Wand steht, die auf jede Kick zuckt.
 * Vor dem Drop sammelt sich alles zu einem Punkt und geht aus. Der Drop ist eine einzige Bewegung: Die Halle geht von vorn nach hinten auf.
 */
import { partitur, AUS, EINS } from '../kern/vier.js'
const SAAL = [.84, .89, 1]
import { mische } from './farben.js'
import { huelle, klemm } from './licht.js'
import { Zuege } from './zuege.js'
import { ZUEGE_ROMBUS } from './zuege_rombus.js'
import { torlicht } from './torlicht.js'

export const BLAU = [.07, .24, 1], ROT = [1, .045, .03], WEISS = [.92, .96, 1], HOF = [1, .70, .40]
const EIS = [.42, .64, 1], WARM = [1, .74, .46]
const FAHL = [.55, .80, .84], GLUEH = [1, .68, .42] // Quecksilberdampf links, altes Glühlicht rechts: so sieht die Halle aus, bevor der erste Drop ihr Farbe gibt
const KANTE = (6.63 - 2.05) / 12.6 // Höhe der vorderen Lampen über dem Auge, geteilt durch ihre Entfernung
const SOFORT = 1e-6 // Im Drop steht jeder Wert nach einem einzigen Rechenschritt. Was 30 bis 50 ms nachläuft, zählt bei langsamen Bildern als zweiter Blitz
const HEISS = [1, .42, .36] // so beginnt die rechte Seite im Drop. Das satte Rot kommt danach über Takte. Knapp unter der Grenze des Blitzschutzes, sonst bremst er und rechts wird es erst im zweiten Bild hell
const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))

/** Wohin sich der treibende Aufbau zusammenzieht: fast nichts mehr außer den Strahlen. Spalten wie bei BILD. */
const ENGE = [0, .03, 0, 0, .05, 0, 1, 0, .34, .52]
/** Je Moment: [Hoflicht, Leisten, Säulen, Binder, Gegenlicht, Senkrechter, Strahler, Boxen, Tafel, Dunst] */
const BILD = {
  einlass: [0, 0, 0, 0, 0, 0, 0, 0, .06, .5], ankommen: [.34, .05, 0, 0, 0, 0, .9, .12, .34, .38], groove: [.05, .15, .06, 0, .06, 0, 1.05, .12, .34, .42], klein: [.02, .04, .14, 0, 0, 0, .7, .05, .30, .42],
  break: [.03, 0, 0, 0, 0, 1, .22, 0, .20, .75], aufbau: [0, .12, 0, .06, .06, .35, .85, 0, .30, .70], halt: [0, 0, 0, 0, 0, 0, 0, 0, .02, .85],
  drop: [0, 1, .85, .9, 1, 0, 1.25, .9, .30, .60], rollen: [0, .36, .26, .40, .40, 0, 1.1, .3, .30, .58], uebergang: [.25, .10, .05, 0, 0, 0, .7, .12, .34, .50],
  gehen: [.2, 0, 0, 0, 0, 0, .2, .1, .3, .4], ausklang: [0, .30, 0, 0, 0, 0, .5, 0, .24, .5]
}
/** Der Säulengang des Gipfels. Alle zwölf Lampen wechseln im Dunkeln an Orte über dem Bildrand: sechs hinter die vordere Traverse, die sechs hinteren neben die Tafel, je drei.
 * Über dem Rand, weil der Dunst in Kacheln von 5 Bildpunkten gerechnet wird: Wo ein Strahl schmaler ist, sieht man Absätze. Von hinten nach vorn, [x, Tiefe, Höhe, Kegel] für die linke Seite.
 * Alle näher als 8 m: dort endet eine Dunstscheibe. Dahinter bekämen die Lautsprecher (12,7 m) nur einen Teil der Säule und stünden als Rechteck darin.
 * Knapp über dem Bildrand: so sind die Säulen an der Decke gleißend und laufen zu den Köpfen hin aus. */
const GANG = [[-3.83, 7.6, 6.5, 2.8], [-3.99, 7.0, 6.3, 3.2], [-4.33, 6.4, 6.1, 3.9]]
export const GIPFEL = 132 // Schläge vom Drop bis zum letzten Verlöschen
/** Säule mit Rang p (0 ganz hinten, 5 ganz vorn), o Schläge nach dem Drop: wie hell, wie weit geneigt, wie viel Farbe. */
export function saeule(p, o) {
  const an = weich((o - p * 2) / .7), aus = 1 - weich((o - 98 - (5 - p) * 5) / 4)          // hinten beginnt es, vorn hört es auf
  const neigt = weich((o - 32 - p * 1.5) / 14) * (1 - weich((o - 82) / 12)), wiegt = Math.sin((o - 32) * Math.PI / 16 - p * .7)
  return { an: an * aus, neig: neigt * (.085 + .055 * wiegt), farbe: weich((o - 60 - p * 4) / 14) }
}
export const SEITE = 4.5 // Dunst streut quer zum Strahl viel weniger als dem Pult entgegen, senkrechte Säulen brauchen darum mehr Licht (am Standbild eingestellt)
const l3 = (rolle, tiefe, seite, mehr) => ({ rolle, tiefe, seite, ...mehr })
/** Welche gerechnete Lampengruppe welche Rolle spielt. flaeche: Anteil am Bildlicht, für den Blitzschutz. */
const ROLLEN = [
  [/^himmel_nacht/, { rolle: 'nacht', flaeche: .05, traege: true }], [/^fenster_hoch/, { rolle: 'hof', flaeche: .27, traege: true }], [/^arbeitslicht/, { rolle: 'arbeit', flaeche: .60, traege: true }],
  [/^notausgang/, { rolle: 'not', flaeche: .04, traege: true }], [/^keller/, { rolle: 'keller', flaeche: .02, traege: true }],
  ...[1, 2, 3].flatMap(n => [[new RegExp(`^leisten_links_${n}`), l3('leiste', (n - 1) / 2, 'l', { flaeche: .23 - .04 * n })], [new RegExp(`^leisten_rechts_${n}`), l3('leiste', (n - 1) / 2, 'r', { flaeche: .23 - .04 * n })]]),
  [/^saeulen_links/, { rolle: 'saeule', seite: 'l', flaeche: .15 }], [/^saeulen_rechts/, { rolle: 'saeule', seite: 'r', flaeche: .15 }],
  ...[1, 2, 3].map(n => [new RegExp(`^traeger_${n}`), { rolle: 'binder', tiefe: (n - 1) / 2, flaeche: .28 }]),
  [/^gegenlicht/, { rolle: 'gegen', flaeche: .40 }], [/^streif_boden/, { rolle: 'boden', flaeche: .19 }], [/^blinder/, { rolle: 'blinder', flaeche: .33, traege: true }], [/^spot_mitte/, { rolle: 'senkrecht', flaeche: .05 }],
  [/^boxen_links/, { rolle: 'box', seite: 'l', flaeche: .07 }], [/^boxen_rechts/, { rolle: 'box', seite: 'r', flaeche: .07 }],
  [/^pultlicht/, { rolle: 'pult', flaeche: .03 }], [/^bildschirm/, { rolle: 'bildschirm', flaeche: .02 }], [/^tafel/, { rolle: 'tafel', flaeche: .09 }]
]
/**
 * Haltungen der zwölf Köpfe. o: 0 innen bis 1 außen, r: 0 vordere Traverse (leuchtet in die Tiefe), 1 hintere (kommt dem Pult entgegen).
 * Ergebnis [zur Mitte hin gedreht, Neigung] in Bogenmaß. Nie lauter Senkrechte nebeneinander: Die Strahlen kreuzen sich oder liegen flach.
 */
const HALTUNG = [
  (o, r) => r ? [.10 + .42 * o, -.20 - .10 * (1 - o)] : [.30 + .50 * o, -.34 - .10 * o],  // Kreuz
  (o, r) => r ? [-.34 - .30 * o, -.16] : [-.12 - .20 * o, -.44 + .12 * o],                // Fächer nach außen
  (o, r) => r ? [1.18 - .22 * o, -.30 - .16 * o] : [1.02 - .12 * o, -.52],                // quer durch die Halle
  (o, r) => r ? [.04, -.12 - .05 * o] : [.05 + .10 * o, -.22 - .16 * o]                   // lange Bahn, alle parallel
]

/** Die Bilder, in denen der Drop einrastet, der Reihe nach. Winkel wie bei HALTUNG. ort: wo der Stoß beginnt (0) und wo er endet (1), je Lampe aus Tiefe q und Abstand x von der Mitte. */
export const DROPBILD = [
  { name: 'Lange Bahn', stellung: HALTUNG[3], ort: q => q },
  { name: 'Krone', stellung: (o, r) => r ? [-.24 - .40 * o, -.15] : [-.22 - .52 * o, -.28], ort: (q, x) => x },
  { name: 'Gitter', stellung: (o, r) => r ? [.52 + .22 * o, -.22] : [.72 + .22 * o, -.34], ort: q => 1 - q },
  { name: 'Tor', stellung: (o, r) => o > .7 ? [.03, r ? -.10 : -.16] : [.06, -1.15], ort: (q, x) => 1 - x },
  { name: 'Keil', stellung: (o, r) => r ? [.06 + .34 * o, -.12] : [.10 + .46 * o, -.20], ort: q => Math.abs(2 * q - 1) }
]
/** Clubs haben an den Seitenwänden kaum Licht, die Effekte kommen von der Decke. Leisten und Säulenlampen sind darum nur noch Streulicht, Dachträger, Gegenlicht und Strahler tragen das Bild. 1 wäre die alte Fassung. */
const WAND = { leiste: .14, saeule: .18, box: .6 }
const ABSEITS = { leiste: 1, saeule: .6, box: .75 }
// Finger auf Seitenstation je Hand: 0/9 vordere Leiste (leise nahe der Tafel),
// 1/8 tiefe Leiste, 2/7 mittlere Leiste, 3/6 Säule, 4/5 Boxenturm.
const FINGER_ORT = [0, 2, 1, 3, 4, 4, 3, 1, 2, 0]
// Zielhelligkeit je Station nach anlage.js (leiste_1..3, saeule, box).
const HAND_ZIEL = [.08, .14, .16, .15, .07]

export const rombus = {
  rollen: ROLLEN,
  drops: { zuerst: true }, // der erste Drop gehört der Anlage (anlage.js, erste): Muster von beiden Traversen auf die Köpfe
  saeulen: { hoch: 9.2, vorn: 90, seite: 40, kegelVorn: 3.2, dunst: 2.2, rand: .04, satt: .4, weich: .65, schein: .15 }, // Kraft und Breite der Gipfelsäulen, Dichte des Dunstes, kalter Rand hinter der Menge. Am Standbild eingestellt
  // Stützen neben der Tanzfläche, soweit man sie sieht, also nicht hinter der Tafel: Innenseite bei x, Anfang und Ende in der Tiefe, Höhen von bis. hell: so viel Licht darf ein schmaler Strahl dort höchstens auftreffen lassen (vermittler.js, stuetzenblende)
  stuetzen: { x: 6.29, breit: .62, hell: .6, reihen: [[9.61, 10.39, [[.9, 8.5]]], [15.61, 16.39, [[1.2, 2.7], [5.4, 8.5]]], [21.61, 22.39, [[1.4, 2.9], [6.9, 8.5]]]] },
  linie: { staerke: 90, kegel: 1.1 }, // die eine harte Linie am Ende des treibenden Aufbaus. Quer zum Blick streut Dunst wenig, und ein so schmaler Strahl hat wenig Weg darin, darum die Kraft
  beginne(z, licht) {
    z.mischung = (BILD[z.moment] ?? BILD.ankommen).slice(); z.haltung = 0; z.weissMal = 0; z.verdient = 0; z.gipfelAb = -1; z.wandern = 0; z.fahl = 1; z.blende = undefined; z.anschlag = { l: 0, r: 0 }
    z.handSpur = new Float32Array(10); z.handZiel = new Float32Array(10); z.handRechts = [0, 0, 0]
    licht.rombusTor ??= torlicht(licht, FAHL, GLUEH)
    licht.rombusTor.neu()
    const orte = licht.raum.strahler ?? [], n = orte.length, halb = Math.ceil(n / 2)
    z.koepfe = orte.map((o, i) => { // erste Hälfte vorn, zweite hinten, jede Reihe von links nach rechts
      const k = i % halb, mitte = (halb - 1) / 2, links = k < halb / 2
      return { nr: i, ruhe: o.ort, x: k - mitte, note: null, links, r: i < halb ? 0 : 1, o: halb > 2 ? klemm((Math.abs(k - mitte) - .5) / (mitte - .5)) : 0, an: 0, steht: -1e9, bis: -1e9, weiss: -1e9, farbe: (links ? BLAU : ROT).slice(), gemischt: [0, 0, 0], dreh: 0, neig: -1.2 }
    })
    const reihe = links => z.koepfe.map((k, i) => i).filter(i => z.koepfe[i].links === links).sort((a, b) => (z.koepfe[a].o - z.koepfe[b].o) || (z.koepfe[b].r - z.koepfe[a].r))
    z.folge = { l: reihe(true), r: reihe(false) }; z.naechster = { l: 0, r: 0 }; z.letzteNote = -1e9
    z.leiter = z.koepfe.slice().sort((a, b) => a.x - b.x || a.r - b.r).map(k => k.nr) // alle Köpfe von links nach rechts, das ist die Tonleiter
    z.zuege = new Zuege(licht, ZUEGE_ROMBUS)
    if (!licht.rombusHoert) { // Zeile auf den nächsten Schlag.
      licht.rombusHoert = true
      licht.bus.hoere('taste', licht.rombusTor.taste)
      licht.bus.hoere('pause', licht.rombusTor.still)
      licht.bus.hoere('taste', e => { if (licht.buch === this && e.richtig && !e.still && e.hand) licht.zustand.anschlag[e.hand]++ })
      licht.bus.hoere('zeile', e => { if (licht.buch === this) this.zeile(licht.zustand, licht, e) })
    }
  },
  /** Mehrheit der Griffe. Fehlerfrei heißt weiß. */
  zeile(z, licht, e) {
    const a = z.anschlag; if (!a.l && !a.r) return
    const h = a.l === a.r ? (z.letzteSeite === 'l' ? 'r' : 'l') : a.l > a.r ? 'l' : 'r'; a.l = a.r = 0
    if (!e.sauber && (e.genauigkeit ?? 0) < .92) return
    const s = licht.uhr.naechster(1), f = z.folge[h]; z.letzteSeite = h; if (!f.length) return
    const k = z.koepfe[f[z.naechster[h]++ % f.length]]; k.steht = s; k.bis = s + 96; if (e.sauber) { k.weiss = s; z.verdient = Math.min(1, z.verdient + .25) }
  },
  moment(z, e, licht) {
    licht?.rombusTor?.neu()
    // Im Spiel teilen sich Ton und Licht dasselbe Objekt. Beim Anspielen
    // der Spielart ohne Tonregie entsteht der Plan aus demselben Schlag.
    z.vier = e.vier ?? (e.art === 'vier' ? partitur(e.schlag, licht.uhr) : null)
    z.vierAufbau = e.nach === 'aufbau' && e.bogen === 'vier'
    if (e.nach === 'drop') { z.haltung = 0; z.weissMal++ } else if (e.nach === 'rollen' || e.nach === 'groove') z.haltung = (z.haltung + 1) % 4
    if (e.nach === 'break') z.verdient = 0
    if (e.nach === 'drop') z.gipfelAb = e.gipfel ? e.schlag : -1; else if (e.nach !== 'rollen') z.gipfelAb = -1
  },
  /** Das Motiv des Spielers: Jeder Ton hat seinen eigenen Strahl, tief ganz links, hoch ganz rechts. Er schlägt weiß an und verklingt, alles andere hält still. */
  motiv(z, n, licht) {
    const L = z.leiter, eng = .38 * (licht.uhr.bpmBei?.(n.schlag) ?? 134) / 60; if (!L.length) return
    const da = i => L[i] != null && !(z.koepfe[L[i]].note && n.schlag - z.koepfe[L[i]].note.schlag < eng), i = Math.min(L.length - 1, Math.round(klemm(n.stufe / 9) * (L.length - 1)))
    const j = [i, i + 1, i - 1].find(da); z.letzteNote = n.schlag; if (j != null) z.koepfe[L[j]].note = n   // derselbe Strahl nie zweimal in 380 ms, dann antwortet der Nachbar
  },
  wirkung(z, e) { if (e.name === 'strahl') { const f = z.folge[z.hand.l > z.hand.r ? 'l' : 'r']; if (f.length) { const k = z.koepfe[f[f.length - 1]]; k.steht = e.schlag; k.bis = Math.max(k.bis, e.schlag + 32) } } },

  /** Eine einzige feste Rückwand. Die Lampen am Pult,
   * der Ausgang und der Himmel behalten ihr Licht. Die Köpfe stehen. */
  getragen(z, setze, licht) {
    const a = licht.aus
    for (let i = 0; i < licht.gruppen.length; i++) {
      switch (licht.gruppen[i].rolle) {
        case 'gegen': setze(i, SAAL, z.vier.satz.licht); break
        case 'pult': setze(i, WARM, 1.15); break
        case 'nacht': setze(i, WEISS, .21); break
        case 'not': setze(i, WEISS, .58); break
        case 'bildschirm': setze(i, WEISS, .4); break
        case 'tafel': setze(i, WEISS, .08); break
      }
    }
    // Die inneren beiden Köpfe der hinteren Traverse bilden zusammen
    // eine weiche Fläche. Sie treffen die Schultern von hinten.
    for (let i = 0; i < a.strahler.length; i++) {
      const b = a.strahler[i], k = z.koepfe[i]
      b.staerke = 0
      if (!k.r || Math.abs(k.x) > .51) continue
      const [x, y, h] = k.ruhe
      b.ort = null
      b.vor = 1
      b.dreh = Math.atan2(-.34 * x, y - 4)
      b.neig = Math.atan2(1.45 - h, y - 4)
      b.farbe = SAAL
      b.weich = 1
      b.kegel = 15
      b.schein = .7
      b.staerke = z.vier.satz.wash
    }
    a.kugel.an = 0
    a.nebel = .49
    a.belichtung = 1.12
    a.biss = 0
    a.laser = a.staebe = a.halo = a.pixel = a.blitz = null
    a.kante = z.saumVier ??= { farbe: SAAL, kraft: z.vier.satz.saum }
    a.blendeHalten = false
  },
  /** Die festen Seitenleisten nehmen die Hände schon vor der ersten
   * Klatsche ins Licht und behalten sie, bis die letzte wieder unten ist. */
  haende(z, s, setze, licht) {
    const x = s - z.vier.ab
    const k = x < AUS ? .55 * weich((x - 20) / 5) : 1 - weich((x - EINS - 2) / 5)
    if (!(k > 0)) return
    for (let i = 0; i < licht.gruppen.length; i++) {
      const g = licht.gruppen[i]
      if (g.rolle === 'leiste') setze(i, g.seite === 'l' ? BLAU : HEISS, .28 * k)
      if (g.rolle === 'saeule') setze(i, g.seite === 'l' ? EIS : GLUEH, .24 * k)
      if (g.rolle === 'binder' && x >= EINS) setze(i, EIS, .28 * k)
    }
  },
  bild(z, s, setze, licht, t, dt) {
    const treibt = z.moment === 'aufbau' && z.art === 'treibend', eng = treibt ? weich(z.fortschritt) : 0, zieht = z.moment === 'aufbau' && !treibt
    const ziel = treibt ? BILD.groove.map((g, i) => g + (ENGE[i] - g) * eng) : BILD[z.moment] ?? BILD.groove, m = z.mischung, tempo = z.moment === 'drop' ? SOFORT : z.moment === 'halt' ? .05 : z.moment === 'break' ? 1.4 : z.moment === 'ausklang' ? 2.5 : .9
    for (let i = 0; i < m.length; i++) m[i] = naehert(m[i], ziel[i], dt, tempo)
    const [, lei, sae, bin, geg, sen, str, box, taf, dun] = m, f = z.fortschritt, seit = z.moment === 'drop' ? Math.max(0, s - z.letzterDrop) : s - z.letzterDrop, vier = ((s % 4) + 4) % 4, n = z.nacht
    const w = name => { const x = z.wirkung.get(name); return x && s >= x.schlag ? { alt: s - x.schlag, k: x.staerke } : null }, haelt = (x, lang) => x && z.moment !== 'halt' ? x.k * Math.min(1, x.alt / .5) * huelle(Math.max(0, x.alt - lang), 8) : 0
    // Gipfel: Die Halle bleibt schwarz, es gibt nur die Säulen und einen kalten Rand hinter der Menge. Erst wenn die Säulen verlöschen, kommt die Halle zurück
    const oben = z.gipfelAb >= 0 ? Math.max(0, s - z.gipfelAb) : -1, halle = oben < 0 ? 1 : weich((oben - 104) / 26)
    const flut = z.moment === 'drop' || z.moment === 'rollen', frei = !flut, T = z.tausch ?? { ab: -99, schlag: -99 }, luft = s >= T.ab && s < T.schlag ? 1 - .7 * weich((s - T.ab) / 1.5) : 1, neu = s - T.schlag, streif = q => { const x = neu - (1 - q) * 4; return neu < 0 || neu > 24 || x < -1 ? 0 : x < 0 ? weich(1 + x) : huelle(x, 4) }
    const dimm = (frei ? 1 - .85 * haelt(w('dunkel'), 5) : 1) * luft * halle, blau = haelt(w('blau'), 8), rot = z.rotWort = naehert(z.rotWort ?? 0, haelt(w('rot'), 8), dt, 1.2), rotDach = z.rotDach = naehert(z.rotDach ?? 0, z.moment === 'aufbau' ? 0 : haelt(w('rot'), 8), dt, z.moment === 'halt' ? .1 : 2), weiss = haelt(w('weiss'), 6), hellW = haelt(w('hell'), 6), hoch = haelt(w('blick'), 6)
    const ende = z.moment === 'ausklang' ? klemm((s - z.seit) / 48) : 0, einmal = z.weissMal <= 3 ? 1 : .55
    // Die eine Geste: Die ganze Halle steht auf einen Schlag da, danach zieht der Stoß vom Pult zur Stirnwand ab. Nichts steigt ein zweites Mal
    const bildNun = DROPBILD[Math.max(0, z.weissMal - 1) % DROPBILD.length], stoss = (q, x = 0) => oben < 0 && seit >= 0 && seit < 24 ? huelle(Math.max(0, seit - bildNun.ort(q, x) * 2), 10) : 0, glut = seit >= 0 && seit < 20 ? 1 - weich((seit - 3) / 15) : 0, rotNun = glut ? mische(ROT, HEISS, glut) : ROT

    // Vor dem ersten Drop hat die Halle keine Farbe. Blau und Rot sind dann nur die Strahlen, die man sich ertippt. Der Drop flutet die Halle damit, danach kehrt das fahle Licht im Groove von Mal zu Mal schwächer zurück
    const fahlZiel = flut ? 0 : z.weissMal ? .8 * (1 - weich(n * 1.1)) : 1; z.fahl = naehert(z.fahl, fahlZiel, dt, z.moment === 'drop' ? SOFORT : 5)
    const blauNun = mische(BLAU, FAHL, z.fahl * (1 - Math.min(1, blau * 1.5))), warmNun = z.fahl > .001 ? mische(rotNun, GLUEH, z.fahl * (1 - Math.min(1, rot * 1.5))) : rotNun
    // Der Rundgang nach der Uhr gehört zum alten Licht.
    // Vier ruhige Bilder, je 32 Schläge, weich ineinander. Sie laufen nach der Uhr, nicht nach dem Moment, darum springt nichts, wenn ein Moment endet.
    z.wandern = naehert(z.wandern, { groove: 1, uebergang: .8, klein: .5, ankommen: .4 }[z.moment] ?? (treibt ? (1 - eng) ** 2 : 0), dt, z.moment === 'drop' ? SOFORT : z.moment === 'halt' ? .05 : 1.4)
    const P = licht.anlage?.partitur
    const lage = P?.leise ? P.platte.ort : null
    const uhr4 = (s / 32 % 4 + 4) % 4, bei = k => {
      if (lage !== null) return z.wandern * (lage === k - .5 ? .68 : .10)
      const x = Math.abs((uhr4 - k + 6) % 4 - 2)
      return z.wandern * weich((.68 - x) / .36)
    }, W0 = bei(.5), W1 = bei(1.5), W2 = bei(2.5), W3 = bei(3.5)

    // Fingerantwort je Seite und Tiefe: weicher Anstieg, kein Einbruch bei schnellem Tippen,
    // im Farbpaar der Platte durch anlage.toene. Im vollen Aufbau führt weiter handlicht.js.
    // Im treibenden Aufbau zieht sich die Antwort mit der Halle zusammen, rechts zuerst.
    const spur = z.handSpur ??= new Float32Array(10), hz = z.handZiel ??= new Float32Array(10), hr = z.handRechts ??= [0, 0, 0]
    const handMoment = z.moment === 'halt' || z.moment === 'einlass' || z.moment === 'gehen' || z.moment === 'ausklang' ? 0
      : z.moment === 'aufbau' ? (z.handlicht ? 0 : treibt ? (1 - eng) ** 2 : 1 - .15 * f)
      : z.moment === 'break' ? .55
      : z.moment === 'klein' ? .85
      : flut ? (seit >= 8 ? .65 * weich((seit - 8) / 4) : 0)
      : 1
    const schritt = Math.min(Math.max(dt, 0), .1)
    hz.fill(0)
    if (handMoment <= 0) {
      if (z.moment === 'halt' || z.moment === 'einlass') spur.fill(0)
    } else if (z.finger) {
      let neuL = -99, neuR = -99
      for (let fi = 0; fi < 10; fi++) {
        const fs = z.finger[fi]
        if (fi < 5) { if (fs > neuL) neuL = fs } else { if (fs > neuR) neuR = fs }
        const alt = s - fs
        if (alt >= 0 && alt < 12) {
          const idx = (fi < 5 ? 0 : 5) + FINGER_ORT[fi], v = huelle(alt, 2.4)
          if (v > hz[idx]) hz[idx] = v
        }
      }
      // Rückfall, falls ein Griff nur über z.hand ohne Fingerindex kommt.
      if (z.hand.l > neuL + 1e-4) { const alt = s - z.hand.l; if (alt >= 0 && alt < 12) hz[1] = Math.max(hz[1], huelle(alt, 2.4)) }
      if (z.hand.r > neuR + 1e-4) { const alt = s - z.hand.r; if (alt >= 0 && alt < 12) hz[6] = Math.max(hz[6], huelle(alt, 2.4)) }
    }
    for (let j = 0; j < 10; j++) {
      const zielJ = hz[j]
      spur[j] = schritt > 0 ? naehert(spur[j], zielJ, schritt, zielJ > spur[j] ? .055 : .16) : zielJ
      if (spur[j] < 1e-4 && zielJ === 0) spur[j] = 0
    }
    const sumL = spur[0] + spur[1] + spur[2] + spur[3], sumR = spur[5] + spur[6] + spur[7] + spur[8]
    const druckL = sumL > 1 ? 1 / (1 + .55 * (sumL - 1)) : 1, druckR = sumR > 1 ? 1 / (1 + .55 * (sumR - 1)) : 1
    const abendRuhe = 1 - (licht.anlage?.abend?.bild?.weg ?? 0)
    const anlAktiv = !!(licht.anlage?.an && licht.anlage.B)
    const wandMal = anlAktiv ? Math.max(.35, licht.anlage.grund ?? 1) * .8 : 1, boxMal = anlAktiv ? .8 : 1
    const handKraft = handMoment * (licht.voll ? 1 : .85) * abendRuhe * dimm
    // Mit aktiver Anlage gleicht links den fahlen Pegel vor dem ersten Drop aus; im treibenden Aufbau geht rechts zuerst aus.
    const handLinks = zieht && anlAktiv ? 1 / Math.max(blauNun[0], blauNun[1], blauNun[2], .5) : 1
    const handRechts = treibt ? 1 - weich((f - .2) / .5) : 1
    // Auch ohne Anlage bleibt rechts die Sättigung unter der Rotgrenze des Blitzschutzes.
    for (let c = 0; c < 3; c++) hr[c] = warmNun[c] + (GLUEH[c] - warmNun[c]) * .65
    const frischL = handKraft > .02 && s - z.hand.l >= 0 && s - z.hand.l < 4
    const frischR = handKraft * handRechts > .02 && s - z.hand.r >= 0 && s - z.hand.r < 4
    const frischHand = frischL || frischR

    for (let i = 0; i < licht.gruppen.length; i++) {
      const g = licht.gruppen[i], q = g.tiefe ?? 0, links = g.seite === 'l', farbe = links ? blauNun : warmNun, hand = s - (links ? z.hand.l : z.hand.r); let a
      switch (g.rolle) {
        case 'nacht': setze(i, WEISS, .50); break
        case 'hof': setze(i, HOF, .065 * (1 - .75 * weich(n * 2)) + (z.moment === 'einlass' ? licht.rombusTor.fenster(.30 * weich(f), dt) : 0)); break
        case 'arbeit': setze(i, WEISS, z.moment === 'ankommen' ? .16 * huelle(Math.max(0, s - z.seit - 8), 40) * (n < .1 ? 1 : 0) : 0); break // Der letzte Techniker macht das Licht aus
        case 'not': setze(i, WEISS, z.moment === 'drop' ? .5 : .75); break
        case 'keller': setze(i, WEISS, z.moment === 'halt' || z.moment === 'drop' ? 0 : z.moment === 'break' ? .11 : .28 * (1 - .6 * n)); break
        case 'leiste': {
          // Blau atmet mit der linken Hand. Rot hat keine Eile, es steht und schwillt nur über den Takt.
          a = lei * (links ? .55 + .45 * huelle(hand, 2.2) * (.4 + .6 * z.druck) : .72 + .12 * Math.sin(s * Math.PI / 8 + q * 2))
          if (z.moment === 'groove' || z.moment === 'uebergang' || treibt) a *= .35 + .65 * q                       // hinten beginnt es
          if (zieht) a = .55 * weich((f - .15) / .7) * weich((q - f * .9 + .35) / .4)          // zieht sich in die Tiefe zurück
          if (z.moment === 'aufbau' && !links) a *= 1 - weich((f - (treibt ? .2 : .55)) / (treibt ? .5 : .3))                                   // Rot verlischt langsam, darum geht es zuerst
          if (z.moment === 'drop' || z.moment === 'rollen') a = a + .55 * stoss(q, ABSEITS.leiste) * (links ? 1 : .6)
          a += (links ? .44 * W0 : .38 * W3) * (.55 + .45 * q)
          a += (links ? blau : z.moment === 'aufbau' ? 0 : rot) * .45; if (links ? rot > .1 : blau > .1) a *= 1 - .8 * Math.max(links ? rot : blau, 0)
          if (z.moment === 'ausklang') a = links ? .20 * (q > .7 ? 1 : 1 - weich(ende * 1.6 - q * .4)) : .30 * (1 - weich(ende * 2.2))
          setze(i, links && eng ? mische(blauNun, EIS, eng * .7) : farbe, a * dimm * WAND.leiste)
          const ort = klemm(Math.round(q * 2), 0, 2)
          const hSpur = spur[(links ? 0 : 5) + ort] * (links ? druckL : druckR)
          const hWert = handKraft * (links ? handLinks : handRechts) * hSpur * HAND_ZIEL[ort] / wandMal
          if (hWert > 1e-5) setze(i, links ? blauNun : hr, hWert)
          break
        }
        case 'saeule': {
          a = sae * (links ? .6 + .4 * huelle(hand, 3) : .8); if (z.moment === 'klein') a *= (Math.floor(s / 16) % 2 === 0) === links ? 1 : .08; a += .38 * (links ? W0 : W3) + .05 * z.wandern
          setze(i, farbe, (a + (links ? blau : z.moment === 'aufbau' ? 0 : rot) * .4) * dimm * WAND.saeule)
          const hSpur = spur[links ? 3 : 8] * (links ? druckL : druckR)
          const hWert = handKraft * (links ? handLinks : handRechts) * hSpur * HAND_ZIEL[3] / wandMal
          if (hWert > 1e-5) setze(i, links ? blauNun : hr, hWert)
          break
        }
        case 'binder': {
          const welle = huelle(((s - q * 1.5) % 4 + 4) % 4, 3.2), kalt = mische(mische(blauNun, EIS, .35), warmNun, .5 * W3) // im vierten Bild wird das Dach warm statt der rechten Wand
          a = bin * (z.moment === 'rollen' ? .25 + .75 * welle * (.4 + .6 * z.druck) * (1 - Math.min(1, 2 * rotDach)) : 1); if (zieht) a = .28 * weich((f - .4) / .5) * weich((q + .2 - (1 - f)) / .3)
          a += W1 * (.14 + .42 * q) + (W0 + W3) * (.10 + .30 * q) + (.04 + .05 * q) * z.wandern
          if (seit >= 0 && seit < 24) setze(i, WEISS, 1.1 * einmal * stoss(q)); 
          if (z.moment === 'ausklang') { setze(i, mische(BLAU, EIS, .15), .34 * (q > .7 ? 1 : 1 - weich(ende * 1.6 - q * .4))); break } // Das Blau unter dem Dach bleibt als Letztes stehen
          const binderWert = (a + (blau + rotDach) * .28 + hoch * .5 + hellW * .3 + .8 * streif(q)) * dimm
          if (binderWert < .003 && frischHand && (z.moment === 'break' || z.moment === 'aufbau')) setze(i, licht.anlage?.palette?.[0] ?? kalt, .003)
          else setze(i, rotDach > .001 || blau ? mische(mische(kalt, BLAU, .7 * blau), ROT, .75 * rotDach) : kalt, binderWert)
          break
        }
        case 'gegen': a = geg; if (zieht) a = .30 * weich((f - .5) / .5); if (z.moment === 'rollen') a *= .8 + .2 * huelle(vier, 4); if (oben >= 0) { setze(i, EIS, a * halle + this.saeulen.rand * (1 + 2 * huelle(oben, 7)) * (1 - halle)); break }
          setze(i, z.moment === 'drop' ? mische(EIS, WEISS, stoss(1) * einmal) : EIS, (a * (z.moment === 'drop' ? .45 + .75 * stoss(1) * einmal : 1) + hellW * .25 + .14 * z.wandern + .56 * W2) * dimm); break
        case 'boden': a = z.moment === 'rollen' ? .48 : z.moment === 'groove' || treibt ? .17 * (1 - .8 * eng) : z.moment === 'klein' ? .08 : z.moment === 'drop' ? .5 : 0; { const x = w('tropfen'); if (x) a += .3 * x.k * huelle(x.alt, 4) } setze(i, mische(blauNun, EIS, streif(.5)), (a + .3 * streif(.5) + .18 * W1 + .28 * W2 + .06 * z.wandern) * dimm); break
        case 'blinder': a = oben >= 0 ? 0 : seit >= 0 && seit < 24 ? .6 * einmal * huelle(seit, 9) : 0; setze(i, [1, .86, .68], a + weiss * .16 * halle + (zieht ? .035 * weich((f - .6) / .4) : 0)); break
        case 'senkrecht': a = sen * halle; if (zieht) a = .35 + .9 * f; if (z.moment === 'halt') a = 0; setze(i, mische(EIS, WEISS, z.moment === 'break' || z.moment === 'aufbau' ? z.verdient : 0), a + weiss * .7 * halle + haelt(w('strahl'), 12) * .35 * (frei ? 1 : 0)); break
        case 'box': {
          a = box * (.75 + .25 * huelle(s - Math.floor(s), .9) * z.druck) * (w('bass_weg') && frei ? 1 - .9 * haelt(w('bass_weg'), 8) : 1)
          const basis = a * dimm * WAND.box
          setze(i, z.moment === 'ankommen' || z.moment === 'uebergang' ? WARM : links ? blauNun : mische(warmNun, WARM, .15), basis)
          const hSpur = spur[links ? 4 : 9]
          const hWert = handKraft * (links ? handLinks : handRechts) * hSpur * HAND_ZIEL[4] / boxMal
          const samen = basis < .002 && (links ? frischL : frischR) ? .002 - basis : 0
          if (hWert > 1e-5 || samen > 0) setze(i, links ? blauNun : hr, hWert + samen)
          break
        }
        case 'pult': setze(i, WARM, (1.3 + .5 * n) * (z.moment === 'halt' ? .3 : z.moment === 'einlass' ? .25 : 1)); break
        case 'bildschirm': setze(i, WEISS, .5); break
        case 'tafel': a = z.moment === 'einlass' ? .05 + .12 * f : taf + (zieht ? .22 * f : 0) + .08 * huelle(Math.min(s - z.hand.l, s - z.hand.r), .6) * (z.moment === 'halt' ? 0 : 1); setze(i, WEISS, a); break
      }
    }
    const aus = licht.aus, x = w('nebel'); aus.nebel = this.saeulen.dunst * (1 - halle) + klemm(dun * halle + (x ? .4 * x.k * Math.min(1, x.alt / 6) * huelle(Math.max(0, x.alt - 8), 40) : 0))
    aus.belichtung = 1.12; aus.kugel.an = 0
    aus.biss = .1
    this.strahler(z, s, str, aus, w, dimm, dt, ende, neu, treibt ? eng : -1)
    z.kalt = mische(blauNun, EIS, .35); z.hallL = blauNun; z.hallR = mische(HEISS, GLUEH, z.fahl); z.zuege.male(z, s, dt, dimm)
  },
  /** Farbe für Wörter, die im Raum stehen. Eis, weil ein blaues Wort auf der roten Seite die Regel bräche, im Drop Weiß. */
  neonfarbe(z) { return z.moment === 'drop' ? WEISS : EIS },

  strahler(z, s, staerke, aus, w, dimm, dt, ende, neu, eng) {
    const linie = eng < 0 ? 0 : weich((eng - .25) / .6), zuck = .45 + .55 * huelle(s - Math.floor(s), .45)
    const seit = z.moment === 'drop' ? Math.max(0, s - z.letzterDrop) : s - z.letzterDrop, voll = z.moment === 'drop' || z.moment === 'rollen', weg = w('strahlen_weg'), ruhig = Math.sin(s * Math.PI / 64), motiv = voll && s - z.letzteNote < 5
    const oben = z.gipfelAb >= 0 ? Math.max(0, s - z.gipfelAb) : -1, gang = oben >= 0 && oben < GIPFEL
    const nr = motiv ? 3 : (z.haltung + (z.moment === 'rollen' ? Math.max(0, Math.floor((s - z.seit) / 32)) : 0)) % 4   // beim Motiv stehen alle parallel, damit man die Leiter lesen kann
    for (let i = 0; i < z.koepfe.length; i++) {
      const k = z.koepfe[i], b = aus.strahler[i], sg = k.links ? 1 : -1, alt = s - k.steht; let [d, h] = HALTUNG[nr](k.o, k.r), a = 0, tau = 1.6
      if (alt >= 0 && s < k.bis + 16) a = klemm((k.bis + 16 - s) / 16)                                              // verdient und noch nicht verblasst
      if (z.moment === 'rollen') a = Math.max(a, .55); if (z.moment === 'drop') a = 1
      if (neu >= (1 - k.r) * 2 && neu < 32 && !voll) a = Math.max(a, .8 * huelle(neu - (1 - k.r) * 2, 12))          // die neue Platte zeigt kurz alle zwölf
      if (z.moment === 'break') { a *= .4; h -= .25 }
      if (eng >= 0) { // alle Strahlen der vorderen Traverse legen sich in die eine Ebene, die durch das Auge geht: Von vorn ist das eine Linie
        const e = k.o < .2 ? -2.1 : k.o < .7 ? -1.95 : 1.75, flach = Math.atan(KANTE * Math.cos(e)) // außen über die ganze Breite, innen nach außen und auf uns zu: zusammen eine Linie von Wand zu Wand
        a = Math.max(a * (1 - linie), !k.r ? this.linie.staerke * linie * (1 + (zuck - 1) * linie) : 0); d = d * (1 - linie) + (k.r ? d : e) * linie; h = h * (1 - linie) + (k.r ? h : flach) * linie; tau = .9
      } else if (z.moment === 'aufbau') { const p = weich((z.fortschritt - .1) / .8); a = Math.max(a * (1 - p), .55 * p); d = d * (1 - p) + (k.r ? .02 : .25 + .3 * k.o) * p; h = h * (1 - p) - (k.r ? 1.25 : 1.1) * p; tau = .8 } // alle suchen einen Punkt am Boden
      if (z.moment === 'drop') { const p = weich((seit - k.r * .8) / 1.6), [d0, h0] = DROPBILD[Math.max(0, z.weissMal - 1) % DROPBILD.length].stellung(k.o, k.r); d = (k.r ? .02 : .4) * (1 - p) + d0 * p; h = -1.15 * (1 - p) + h0 * p; tau = .06 } // alle zwölf stehen sofort und reißen dann einmal auf
      if (motiv) a = (k.links ? .16 : 0) + (z.moment === 'drop' ? .9 * huelle(seit, 3) : 0)   // nach der großen Geste machen die Strahlen Platz. Rechts steht das Rot nur an der Wand, Strahlen blitzen nie rot
      // Gipfel: Paar für Paar von hinten nach vorn, dann Stille, dann neigen sie sich zur Mitte, dann trennen sich Blau und Rot
      const p = k.r ? 3 + Math.round(k.o * 2) : Math.round(k.o * 2), G = gang ? saeule(p, oben) : null, S = this.saeulen; if (G) { a = G.an * (k.r ? S.seite : S.vorn) * (1 - S.satt * G.farbe); d = Math.PI / 2; h = -Math.PI / 2 + G.neig * (k.r ? 1 : .3); tau = k.an < .01 ? SOFORT : .25 }
      const ort = !G ? null : k.r ? k.gang ??= [GANG[p - 3][0] * sg, GANG[p - 3][1], GANG[p - 3][2]] : k.gang ??= [k.ruhe[0], 13.1, S.hoch]
      if (ort !== k.ort) { a = 0; if (k.dunkel) k.ort = ort }                                                         // umgehängt wird nur, was schon im vorigen Bild ganz dunkel war
      if (z.moment === 'halt' || z.moment === 'einlass') a = 0
      if (z.moment === 'ausklang') a = k.links && k.r === 1 && k.o < .2 ? 1 : a * (1 - weich(ende * 1.8))
      d += .05 * ruhig * (1 + k.o) * (G ? 0 : 1 - linie); h += .02 * Math.sin(s * Math.PI / 48 + i) * (G ? 0 : 1 - linie)
      let zeit = dt; if (!k.links && eng < 0 && !G && z.moment !== 'drop') { const weit = Math.abs(d * sg - k.dreh) + Math.abs(h - k.neig); a *= 1 - weich((weit - .08) / .10); if (weit > .16 && k.an > .04) zeit = 0 } // Erst dunkel, dann fahren, dann wieder hell. Rot fährt nur dunkel um. Ein roter Strahl, der über die Halle wischt, zählt als Rotblitz
      k.dreh = naehert(k.dreh, d * sg, zeit, tau); k.neig = naehert(k.neig, h, zeit, tau)
      const neig = linie && !k.r ? k.neig + (Math.atan(KANTE * Math.cos(k.dreh)) - k.neig) * linie : k.neig                            // auch unterwegs bleibt jeder Strahl in der Ebene, sonst wird aus der Linie ein Bündel
      if (weg) a *= 1 - Math.min(1, weg.alt / 2) * huelle(Math.max(0, weg.alt - 12), 12); a *= voll ? 1 : dimm
      const steht = alt >= 0 && s < k.bis + 16, rein = k.links ? BLAU : !steht && !G && z.moment !== 'drop' ? HEISS : ROT, hell = motiv && !k.links ? 1 : z.moment === 'drop' ? .75 * huelle(seit, 14) : huelle(Math.max(0, s - k.weiss - 14), 6) * (s >= k.weiss ? 1 : 0), soll = eng >= 0 ? mische(rein, WEISS, Math.max(weich((eng - .03) / .2) * .9, huelle(Math.max(0, s - k.weiss - 14), 6) * (s >= k.weiss ? 1 : 0))) : mische(rein, WEISS, G ? 1 - G.farbe : hell)
      for (let c = 0; c < 3; c++) k.farbe[c] = naehert(k.farbe[c], soll[c], dt, z.moment === 'drop' || k.dunkel ? SOFORT : k.links || steht ? .5 : .2)
      const rauf = G ? .02 : z.moment === 'drop' ? SOFORT : k.links ? .16 : 1.1, runter = z.moment === 'halt' ? .06 : k.links ? .5 : .25; k.an = naehert(k.an, a * staerke, dt, a * staerke > k.an ? rauf + (.03 - rauf) * linie : G ? .05 : k.an > 2 * SEITE && !linie ? .05 : runter + (.09 - runter) * linie); if (k.an < .001 && a === 0) k.an = 0
      b.dreh = k.dreh; b.neig = neig; b.kegel = k.kegel = naehert(k.kegel ?? 3.2, z.moment === 'break' ? 2.2 : G ? (k.r ? GANG[p - 3][3] : S.kegelVorn) : 3.2 + (this.linie.kegel - 3.2) * linie, dt, k.dunkel ? SOFORT : .4); b.ort = k.ort; b.weich = S.weich + (.3 - S.weich) * linie; b.schein = k.ort ? S.schein : 1
      const v = k.note && voll ? s - k.note.schlag : -1, ton = v >= 0 ? 1.1 * k.note.kraft * Math.min(1, v / .1) * huelle(Math.max(0, v - .12), 1.1) : 0, summe = k.an + ton
      const war = k.dunkel; k.dunkel = k.an === 0 && ton < .002; if (ort !== k.ort || (war && k.ort !== k.vorort)) { b.staerke = 0; b.farbe = k.farbe; k.vorort = k.ort; k.dunkel = k.an === 0; continue }
      if (G) { b.farbe = k.farbe; b.staerke = k.an * (1 + (k.links || G.farbe < .05 ? .22 * klemm(ton) : 0)); continue }   // Eine Säule klingt, indem sie heller wird. Rot springt dabei nicht
      b.staerke = summe; if (ton > .002) { const q = ton / summe; for (let c = 0; c < 3; c++) k.gemischt[c] = k.farbe[c] + (WEISS[c] - k.farbe[c]) * q; b.farbe = k.gemischt } else b.farbe = k.farbe
    }
  }
}
