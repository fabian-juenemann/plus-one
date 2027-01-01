import {RECHT as recht304,darf as darf304} from '../kern/rechte.js'
/**
 * Lichtbuch Barn. Der letzte Raum. Der Lichtmensch ist die Sonne, die Lampen sind müde.
 * Blaue Stunde, Rosa, ein roter Rand am Zaun. Einmal zieht sich der Dunst zu,
 * dann bricht die Sonne durch. Die Anlage spielt weiter. Das Gold bleibt.
 * Es steht nie mehr als eine Sonne am Himmel: Wechselt sie die Höhe, zieht vorher eine Wolke davor.
 *
 * Bei Einzelwahl dieses Raums läuft der ganze Tag ab: Nachmittag, Dämmerung, Nacht, und ab halb vier beginnt der Morgen wie immer.
 * Die Uhr kommt aus tageszeit.js, `neu` sagt, wie weit der Tag davor noch gilt. In der langen Nacht ist neu immer 0, und alles bleibt, wie es war.
 */
import { mische } from './farben.js'
import { huelle, klemm } from './licht.js'
import { himmel, stunde, tagesstand, tageszeit } from './tageszeit.js'
import { dropform, leereForm } from './drop_barn.js'
import { Zuege } from './zuege.js'
import { ZUEGE_BARN } from './zuege_barn.js'
import { BARN_HAND, BarnHand } from './barn_hand.js'
import { darf, RECHT } from '../kern/rechte.js'

// Auf der Wiese gehören diese beiden Ketten der Hand, solange die Regie sie frei lässt.
function griffFrei(z, licht) {
  const m = z.moment
  return z.ersterBarn && !z.ruht && !z.frei &&
    (m === 'einlass' || m === 'ankommen' || m === 'groove' || m === 'klein' || m === 'break') &&
    darf('handstrahl', licht.belegt?.() ?? 0)
}

const BLAU = [.50, .62, 1], ROSA = [1, .86, .92], GOLD = [1, .90, .82], BIRNE = [1, .80, .52], PAPIER = [1, .60, .30], EIS = [.62, .80, 1], KREIDE = [1, .90, .74], WEISS = [1, .95, .88]
/** Farbe der Sonne je Höhe: am Zaun orangerot (weniger satt als die Grenze im Blitzschutz, sonst hält er sie im Drop zurück), im Durchbruch Orange, danach helles Gold. */
export const SONNE = [null, [1, .42, .16], [1, .50, .21], [1, .57, .27]]
const KRAFT = [0, 1, 1, 1] // 1 heißt volle Sonne
/** Farbton des Himmels. Jeder Plattenwechsel des Spielers schiebt ihn einen Schritt weiter: wie fotografiert, Aprikose, Flieder. */
const TON = [[1, 1, 1], [1.06, .90, .76], [.95, .90, 1.10]]
export const AB = .42, SPAET = .62 // ab AB darf der Gipfel die Sonne bringen, jeder andere Drop erst ab SPAET: Vielleicht kommt der Gipfel noch, und sie bricht nur einmal durch
const AB_ALLEIN = .15 // im langen Tag liegt der Gipfel früher im Morgengrauen
/** Der gerechnete Nachthimmel ist eine Stadtnacht mit braunen Wolken. Gegen das Schwarz der Gasse wirkt er zu hell, darum kommt er dunkler und blauer ins Bild. */
const NACHT = [.30, .42, .74]
const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))

/** Je Moment: [Himmel, Lichterketten, Lampions, Laterne, Neonrest, Strahler, Tafel, Dunst, Sonne] */
const BILD = {
  einlass: [.30, .5, .3, .8, .3, 0, .06, .45, 0], ankommen: [1, 1, .8, 1, .7, 0, .20, .45, 1], groove: [1, 1, .8, 1, .7, .35, .20, .50, .85], klein: [.80, .8, .5, 1, .5, .15, .18, .55, .55],
  break: [.62, .55, .25, 1, .3, 0, .15, .70, .30], aufbau: [.62, .5, .2, .8, .3, .20, .20, .85, .5], halt: [.07, 0, 0, .15, 0, 0, .02, .95, 0],
  drop: [1.15, 1.2, 1, 1, 1, .60, .22, .80, 1], rollen: [1.05, 1, .9, 1, .8, .45, .20, .65, .92], uebergang: [1, .9, .7, 1, .6, .15, .20, .50, .80],
  gehen: [.8, .5, .3, .6, .3, 0, .15, .45, .7], ausklang: [1, .5, .25, .7, 0, 0, .16, .50, 1], ende: [1, .3, .1, .5, 0, 0, .08, .50, 1]
}
// Nach Minas Blick: Papierlampen über dem nassen Weg, warmes Pultlicht
// von vorn. Die kalte Seite bleibt beim Himmel. Die Ketten warten auf F und J.
const WIESE = [.73, .78, 1.48, 1, .24, 0, .08, .27, 0]
const GLUEHFADEN = [1, .79, .55]
// Die kleine Lampe steht links am Pult. Ihr Streiflicht ist wärmer
// als die Füllung aus dem Himmel. Die Vorlagen enthalten schon viel Rot.
// Deshalb auch Grün und Blau in den Schatten zurückgeben.
const TISCH = [1, .88, .73], LUFT = [.66, .82, 1]
function vonLinks(m, L, decke, filmTiefe) {
  const schlitz = false
  const film = Number.isFinite(filmTiefe)
  const d = film ? filmTiefe : m.tiefe
  const x = m.x
  if (!(decke > 0) || !Number.isFinite(decke) || !Number.isFinite(x) ||
      !(d > 0 && d < 6.35) || (!film && !m.wiese)) return
  const zug = .59 * this.papier + .41 * this.nah
  const linksAmPult = x < 0
  const griff = linksAmPult ? this.griffL : this.griffR
  if (!(zug > 0 || griff > 0)) return

  // Das Pult ist eine breite, leicht nach rechts gewandte Lichtquelle.
  // Am hinteren Ende der Wiese verliert sie sich im Gegenlicht.
  const weg = (1 - weich((d - 4.65) / 1.7)) / (1 + .095 * (d - 3.05) ** 2)
  const achse = x - (schlitz ? .22 : .08)
  const feld = 1 / (1 + (schlitz ? .54 : .24) * achse * achse)
  const links = weich((x + 1.65) / 1.85)
  const vorn = .2126 * L[16] + .7152 * L[17] + .0722 * L[18]
  const seite = .2126 * L[4] + .7152 * L[5] + .0722 * L[6]
  // Die Decke misst das hellste Feld des Raums vor der Filmkurve.
  // Am hellen Tischrand ist schon Licht. Je mehr dort eintrifft,
  // desto kleiner der Beitrag des Papiers. Keine harte Mindesthelligkeit.
  const rest = decke / (decke + 3.2 * vorn + .52 * seite + 1e-7)
  const licht = zug * weg * (.29 + .71 * feld) * rest * decke / (1 + .22 * decke)
  // 3D hat fünf Richtungen, Eigenverschattung und Faktor .7 im Film.
  // Das aufgenommene Bild bringt seine eigene Hautfarbe und Füllung mit.
  const anteil = film ? 1 : m.bildgast ? .22 : .30
  const q = licht * anteil
  const offen = q * (schlitz ? .51 : .83)
  const warm = q * (schlitz ? .82 : .37) * (.44 + .56 * links + this.f)
  const kuehl = q * (.065 + .21 * (1 - links))
  const oben = q * (schlitz ? .245 : .12)
  // Die Kette über der Tafel reicht bis an beide Wände. Erst der
  // Widerschein am Schirm hat eine Seite, auch ohne brennende Pultlampe.
  const a = Math.abs(x), k = linksAmPult ? 4 : 0
  const rand = griff > 0
    ? griff * anteil * weg * (.29 + .71 * feld) * rest * decke / (1 + .22 * decke)
      * weich(a / .32) / (1 + .66 * (a - .72) ** 2 + 2.2 * Math.max(0, L[k]) / decke)
    : 0
  // Zum vorhandenen Streiflicht nur den fehlenden Teil beitragen.
  const linksWarm = linksAmPult && rand > 0
    ? Math.max(warm, q * (schlitz ? .82 : .37) * (.44 + .56 * links) + .72 * rand) : warm
  const rechtsWarm = Math.max(q * .42 * this.j, linksAmPult ? 0 : .62 * rand)
  for (let c = 0; c < 3; c++) {
    const farbe = TISCH[c], luft = LUFT[c]
    L[16 + c] += offen * (film ? .85 * farbe + .15 * luft : .60 * farbe + .40 * luft)
    L[4 + c] += linksWarm * farbe
    L[c] += kuehl * luft + rechtsWarm * farbe
    if (rand > 0) L[16 + c] += (linksAmPult ? .46 : .36) * rand * (.80 * farbe + .20 * luft)
    L[8 + c] += oben * luft
  }
}

function folgeGriff(ist, pegel, kraft, dt) {
  const ziel = pegel * kraft
  return ziel > 0 ? naehert(ist, ziel, dt, ziel > ist ? .055 : .13) : 0
}

function ersteReihe(z, s, dt, frueh, wolke) {
  const hof = z.hof, L = hof.licht
  // Die erste saubere Zeile öffnet bereits Minas langen Film. Nur
  // diese Drehung begleiten. Keine Wiederholung bei jeder Folgezeile.
  if (hof.drehung == null && z.gruss >= hof.ab) hof.drehung = z.gruss
  const seit = hof.drehung == null ? 0 : s - hof.drehung
  const drehung = weich((seit + .2) / 2.85) * (1 - weich((seit - 2.65) / 5.3))
  const weg = 1 - weich(seit / 70)
  const ankunft = 1 / (1 + Math.max(0, s - hof.ab) / 12)
  const ruhe = z.moment === 'einlass' ? .69 + .21 * ankunft : .54
  const darf = z.moment !== 'halt' && z.moment !== 'drop' && z.moment !== 'aufbau'
  const ziel = darf ? (ruhe * weg + .47 * drehung + .16 * weich((s - hof.ab) / 3) * weg)
    * (1 - wolke) : 0
  hof.nahe = naehert(hof.nahe ?? ziel, ziel, dt, ziel > (hof.nahe ?? 0) ? .34 : 1.5)
  L.nah = frueh * hof.nahe * (1 - z.lampenAus)
  const papier = darf ? 1 - wolke : 0
  hof.papier = naehert(hof.papier ?? papier, papier, dt, papier > (hof.papier ?? 0) ? .45 : 1.5)
  L.papier = frueh * hof.papier * (1 - z.lampenAus)
  // Das warme Licht im Gesicht folgt der Birne mit etwas Abstand.
  // Aus den beiden echten Hüllkurven, auch bei vielen schnellen Griffen.
  L.f = naehert(L.f, .22 * (z.barnHand?.l?.pegel ?? 0), dt, .19)
  L.j = naehert(L.j, .22 * (z.barnHand?.r?.pegel ?? 0), dt, .19)
  L.mal = 1 + .32 * frueh + .39 * L.nah
  L.reihen[0] = 1 - .22 * frueh
  L.reihen[1] = 1 - .10 * frueh
  L.reihen[2] = 1 + .12 * L.nah
}
function auftritt(z, s) {
  if (!z.hof) {
    z.hof = {
      ab: s,
      licht: { mal: 1, reihen: [1, 1, 1], nah: 0, f: 0, j: 0, griffL: 0, griffR: 0, einlass: 0, vonLinks },
      // Schon beim Einlass gilt für die Hängelampen die Handantwort
      // aus „ankommen“. Nur deren Hüllkurve, kein vorgezogener Takt.
      hand: { moment: 'ankommen' }
    }
    z.mischung = (z.moment === 'einlass' ? WIESE : BILD[z.moment] ?? BILD.ankommen).slice()
    z.tag ??= z.nacht
  }
}
function alterStand(z, s) {
  // Das Spiel merkt sich den erfolgten Durchbruch bereits im Raumstand.
  // Nach dem Laden steht die Sonne still, ohne zweiten Lichtstoß.
  if (z.gipfelWar === 'barn' && z.durch == null) {
    z.durch = s - 400
    z.goldAb = s - 40
    z.stufe = 3
    z.lampenAus = 1
    z.sonne = 1
  }
}
const r = (rolle, flaeche, mehr) => ({ rolle, flaeche, ...mehr })
const ROLLEN = [
  [/^himmel_blau/, r('blau', .40, { traege: true })], [/^himmel_rosa/, r('rosa', .40, { traege: true })], [/^himmel_gold/, r('gold', .40, { traege: true })],
  ...[1, 2, 3].map(n => [new RegExp(`^sonne_${n}`), r('sonne', [.084, .70, .59][n - 1], { tiefe: n / 3 })]),
  [/^lampions/, r('lampion', .03, { traege: true })], [/^lichterkette_1/, r('kette', .02, { seite: 'r', traege: true })], [/^lichterkette_2/, r('kette', .02, { seite: 'l', traege: true })],
  ...['tag', 'abend', 'nacht'].map(teil => [new RegExp(`^himmel_${teil}`), r('himmel', .40, { teil, traege: true })]), ...['hoch', 'tief'].map(teil => [new RegExp(`^sonne_${teil}`), r('tagsonne', .50, { teil })]),
  [/^laterne/, r('laterne', .01, { traege: true })], [/^neon_rest/, r('neonrest', .02, { seite: 'r' })], [/^pultlicht/, r('pult', .03)], [/^bildschirm/, r('bildschirm', .02)], [/^tafel/, r('tafel', .05)]
]
/** Strahler: [zur Mitte gedreht, Neigung] im Bogenmaß. Sie stehen fast still, wie Lampen, die man am Morgen vergessen hat. */
const HALTUNG = [[.10, -.62], [-.12, -.42], [.26, -.52]]

export const barn = {
  rollen: ROLLEN,
  /** Optionales warmes Handlicht in den Hängelampen (abschaltbar über ?barn_hand=aus oder barn.handlicht = false). */
  handlicht: BARN_HAND,
  /** So viel stärker brennen die Ketten in der Nacht des langen Tages: Sonst käme auf den Leuten vorn nur die Pultlampe an. */
  kettenkraft: 1.8,
  /** Keine Dropform: Sie malt auf jede große Fläche, auch auf eine, die gerade aus ist. Dann stehen zwei Sonnen am Himmel, 19 Schichten sind zugleich an, die Engine zeigt 16,
   *  und Pult und Bildschirme gehen aus (gesehen 25.12., 22:47). Den Drop malt hier das Lichtbuch allein, siehe drop_barn.js. Aus demselben Grund malt auch das Wort „Strobo“ nicht auf Himmel und Sonnen. */
  drops: { formen: [], lage: { grund: ['blau', 'rosa', 'gold', 'sonne', 'himmel', 'tagsonne'] } },
  beginne(z, licht) {
    licht.hof328??=rueckkehr328(licht)
    licht.hof328.leer()
    if(licht?.bus)(licht.saum304??=hoere304(licht)).leer()
    if(!licht.hoert291){
      licht.hoert291=true
      licht.bus.hoere('zeile-neu', e=>{
        licht.paar291=!!e?.text && !e.grundkurs && !e.probe && !e.fingerprobe &&
          !e.klopfen && !e.wahl && !e.daumenfolge && !/^[fj ]+a?$/i.test(e.text)
      })
    }
    // Bei einem neuen Bild desselben Orts bleibt auch der laufende Aufgang erhalten.
    const stand = licht.barnHoert ? tagesstand('barn', z) : {}
    z.hof = null
    Object.assign(z, { mischung: (BILD[z.moment] ?? BILD.ankommen).slice(), durch: null, glanz: null, stufe: 0, sonne: 0, tag: undefined, goldAb: null, blende: undefined, gruss: -1e9, atem: [], haltung: 0, lampenAus: 0, ton: 0, tonIst: [1, 1, 1], biss: 0, uhr: himmel(), tagAb: licht.gruppen?.some(g => g.rolle === 'himmel') ?? false, neu: 0, form: 0, formNr: 0, faktor: leereForm(), barnHand: new BarnHand(licht.gruppen), ...stand })
    z.koepfe = (licht.raum.strahler ?? []).map((o, i) => ({ links: (o.ort?.[0] ?? (i % 2 ? 1 : -1)) < 0, r: i >> 1, an: 0, dreh: 0, neig: -.9, note: null }))
    z.leiter = z.koepfe.map((k, i) => i).sort((a, b) => (z.koepfe[a].links ? -1 : 1) * (2 - z.koepfe[a].r) - (z.koepfe[b].links ? -1 : 1) * (2 - z.koepfe[b].r)) // Strahler von links nach rechts: die Tonleiter
    if (!licht.barnHoert) {
      licht.barnHoert = true
      licht.bus.hoere('zeile', e => { if (licht.buch === this && e.sauber) licht.zustand.gruss = licht.uhr.naechster(1) })
      licht.bus.hoere('taste', e => {
        const z = licht.zustand
        if (licht.buch === this && this.handlicht && z.moment !== 'halt' && (z.moment !== 'einlass' || z.ersterBarn)) z.barnHand?.taste(e, griffFrei(z, licht))
      })
      licht.bus.hoere('takt-taste', e => { if (licht.buch === this && this.handlicht && licht.zustand.moment !== 'halt' && licht.zustand.moment !== 'einlass') licht.zustand.barnHand?.taktTaste(e) })
    } // Eine fehlerfreie Zeile: Der Raum atmet einmal warm auf
    z.zuege = new Zuege(licht, ZUEGE_BARN)
  },
  /** Wie weit das Set in Barn ist, 0 bis 1. Setzt nebenbei neu: 1 heißt Tag, Abend oder Nacht davor, 0 heißt Morgengrauen. */
  anteil(z) {
    if (z.ersterBarn || !z.tagAb || !(z.allein || z.stunde != null)) { z.neu = 0; return z.nacht }
    const u = tageszeit(z.stunde ?? stunde({ raum: 'barn', anteil: z.nacht, allein: true }), z.uhr).stunde, h = u < 12 ? u + 24 : u; z.neu = 1 - weich(h - 27.4); return klemm((h - 28) / 1.6)
  },
  ab: z => !z.ersterBarn && z.allein && z.tagAb ? AB_ALLEIN : AB,
  tageszeit(z) {
    if (z.ersterBarn) return z.stufe === 3 ? 'tag' : 'morgengrauen'
    return tageszeit(z.stunde ?? stunde({ raum: 'barn', anteil: z.nacht, allein: z.allein }), z.uhr).name
  },
  gegenlicht: z => z.ersterBarn ? z.hof?.licht : null,
  moment(z, e) {
    const n = this.anteil(z); if (e.nach === 'drop') z.form = z.formNr++ % 2 // jeder zweite Drop kommt ohne Dunkel davor
    if (e.nach === 'halt') z.barnHand?.leer()
    if (e.nach === 'drop') {
      if (z.ersterBarn) alterStand(z, e.schlag)
      if (z.durch == null && z.neu < .5 && n >= (e.gipfel ? this.ab(z) : SPAET)) {
        z.durch = z.glanz = z.goldAb = e.schlag
      }
      z.haltung = 0
    }
    if (e.nach === 'ausklang' && z.durch == null) { z.durch = e.schlag - 400; z.goldAb = e.schlag } // Kam kein Drop mehr, geht sie still auf
    if (z.ersterBarn && z.durch != null) z.gipfelWar = 'barn'
    if (e.nach === 'groove' || e.nach === 'rollen') z.haltung = (z.haltung + 1) % HALTUNG.length
  },
  /** Der Spieler wechselt die Platte: Bis zur Eins schiebt sich eine Wolke vor, dann zieht sie weich ab, und der Himmel hat einen neuen Ton. */
  tausch(z) { z.ton = (z.ton + 1) % TON.length; z.haltung = (z.haltung + 1) % HALTUNG.length },
  /** Das Motiv des Spielers: Jeder Ton ist ein Strahl im Dunst, tief links, hoch rechts, und die Birnen glimmen mit. Weich, kein Blitz. */
  motiv(z, n) {
    const L = z.leiter; z.atem.push(n); if (z.atem.length > 6) z.atem.shift(); if (!L.length) return
    const i = Math.round(klemm(n.stufe / 9) * (L.length - 1)), j = [i, i + 1, i - 1].find(q => L[q] != null && !(z.koepfe[L[q]].note && n.schlag - z.koepfe[L[q]].note.schlag < .9)); if (j != null) z.koepfe[L[j]].note = n
  },
  /** Welche Sonne stehen soll: 0 keine, 1 roter Rand am Zaun, 2 Durchbruch, 3 hoch und golden. */
  hoehe(z, s) {
    if (z.durch == null) return z.neu < .1 && this.anteil(z) > .24 ? 1 : 0
    return s - z.durch < 160 && z.moment !== 'ausklang' && z.moment !== 'ende' ? Math.max(2, z.stufe) : 3
  },

  bild(z, s, setze, licht, t, dt) {
    licht.saum304?.bild(dt)
    if (z.ersterBarn) { auftritt(z, s); alterStand(z, s) }
    const m = z.mischung, M = z.moment, still = M === 'ausklang' || M === 'ende', SOFORT = 1e-6 // Im Drop steht jeder Wert im ersten Bild, ein Nachlauf wäre bei langsamen Bildern ein zweiter Blitz
    // Treibender Aufbau: Der Groove läuft weiter, und das Licht zieht sich mit dem Text zusammen. Der Plattenwechsel tut dasselbe halb so weit
    // Die Glühlampen brauchen Nachlauf. Der halbe Weg ist vor dem letzten
    // Viertel erreicht, während die Bewegungen der einzelnen Leuchten weiterlaufen.
    const treibt = M === 'aufbau' && z.art === 'treibend', legt = M === 'uebergang', eng = treibt ? z.fortschritt ** 2 : legt ? .5 * weich(z.fortschritt / .70) : 1
    // Der Drop führt die Anlage. Die Sonne gehört der Uhr.
    const vor = M === 'aufbau' || M === 'halt', seit = s - z.letzterDrop, da = z.durch != null, n = this.anteil(z), neu = z.neu, U = z.uhr, wartet = !da && neu < .5 && n >= (z.gipfel ? this.ab(z) : SPAET), sonnig = neu * klemm(U.sonne.hoch + U.sonne.tief), blass = (vor ? z.formNr % 2 : z.form) === 1 && neu > .5
    const F = dropform(z.faktor, M, seit, z.fortschritt, sonnig, neu * U.lampen * (1 - sonnig) + (1 - neu) * (da || wartet ? 0 : .5), blass), MM = vor && blass ? 'groove' : M // „blass“: Himmel, Sonne und Lampen bleiben im Aufbau stehen, statt auszugehen
    const ziel = MM !== M ? BILD.groove : treibt || legt ? BILD[legt ? 'uebergang' : 'groove'].map((g, i) => g + (BILD.aufbau[i] - g) * eng) : BILD[M] ?? BILD.groove, tempo = M === 'drop' ? SOFORT : M === 'halt' ? .22 : M === 'break' ? 2 : still ? 4 : 1.6
    const amTor = z.ersterBarn && M === 'einlass'
    if(licht.aus)licht.aus.hof328=licht.hof328?.bild(z,s)??null
    const bild = amTor ? (da ? BILD.ankommen : WIESE) : ziel
    for (let i = 0; i < m.length; i++) m[i] = naehert(m[i], bild[i], dt, tempo)
    const [him, ket, lam, lat, neo, str, taf, dun] = m, f = treibt ? eng : z.fortschritt, alt = z.glanz != null ? s - z.glanz : 1e3, kalt = M === 'aufbau' && wartet ? weich(f * 1.15) : M === 'halt' && wartet ? 1 : 0
    const w = name => { const x = z.wirkung.get(name); return x && s >= x.schlag ? { alt: s - x.schlag, k: x.staerke } : null }, haelt = (x, lang) => x && M !== 'halt' ? x.k * weich(x.alt / 1.5) * huelle(Math.max(0, x.alt - lang), 8) : 0
    const T = z.tausch ?? { ab: -99, schlag: -99 }, vorher = s >= T.ab && s < T.schlag + 2.5 && T.schlag > T.ab ? .34 * weich((s - T.ab) / 1.5) * (1 - weich((s - T.schlag) / 2.5)) : 0
    if (s >= T.schlag) for (let i = 0; i < 3; i++) z.tonIst[i] = naehert(z.tonIst[i], 1 + (TON[z.ton][i] - 1) * (da ? .55 : 1), dt, 1.1)
    const wolke = still ? 0 : Math.max(vorher, .45 * haelt(w('dunkel'), 5)), warm = (haelt(w('weiss'), 6) * .5 + haelt(w('hell'), 6) * .5 + haelt(w('rot'), 8) * .4) * (still ? .08 : 1), kuehl = still ? 0 : Math.max(haelt(w('blau'), 8), 1.6 * kalt), gruss = s >= z.gruss ? (still ? .10 : 1) * weich((s - z.gruss) / 1.5) * huelle(Math.max(0, s - z.gruss - 3), 8) : 0
    z.tag = naehert(z.tag ?? n, n, dt, 3)
    // Der Himmel: Blau weicht dem Rosa, Gold kommt erst mit der Sonne
    const rosig = weich((z.tag - .06) / .30), gold = da ? .45 + .55 * weich((s - z.goldAb) / (still ? 24 : 40)) : .22 * weich((z.tag - .34) / .3), zu = 1 - .62 * kalt // einmal Dunst vor dem Durchbruch
    // Ein schmaler Rest Rosa liegt schon beim Einlass im Himmelsblau.
    // Die Wiese und ihre Spiegelung bekommen exakt dieselbe Mischung.
    const frueh = z.ersterBarn && !da ? 1 - weich((n - .06) / .21) : 0
    if (z.ersterBarn) ersteReihe(z, s, dt, frueh, wolke)
    // Auch beim zweiten Aufbau bleibt es dieselbe Tageszeit. Nur die
    // kurze Wolke beim wirklichen Plattenwechsel wirft einen Schatten.
    const tagHim = neu * (1 - .6 * wolke) * (1 + .10 * gruss)
    z.tagsonne = .85 * neu * (1 - .5 * wolke)
    const lampe = 1 - neu * (1 - (.12 + .88 * U.lampen)) // bei Tag glimmen die Birnen nur nach
    const nachts = 1 + (this.kettenkraft - 1) * neu * U.himmel.nacht * U.lampen // in der langen Nacht genau 1
    const bricht = alt < 32 && M === 'drop' && z.glanz === z.letzterDrop
    const basis = z.ersterBarn && !da && (amTor || M === 'ankommen') ? him : bricht ? 1.15 : 1
    const licht0 = basis * zu * (1 - wolke) * (1 + .10 * gruss) * (1 - neu)
    const glut = z.glanz != null && !still ? huelle(Math.max(0, alt), 40) : 0 // im Durchbruch glüht der Himmel um die Sonne, danach beruhigt er sich
    const vomBlau = 1 - .82 * rosig, blauAnteil = (da ? vomBlau * (1 - gold) * .6 : vomBlau) + .25 * kuehl, rosaAnteil = rosig * (da ? .75 - .62 * gold : 1 - .3 * gold) * (1 - .7 * kalt)
    // Beim Höhersteigen wandert das Licht einmal kurz in den goldenen
    // Himmel. Eine zweite Schattenrichtung darf nie gleichzeitig stehen.
    const soll = this.hoehe(z, s), frisch = bricht && seit < 1
    if (frisch && z.stufe !== soll) { z.stufe = soll; z.sonne = 0 }
    let will = z.stufe === soll && soll ? KRAFT[soll] * (1 - .5 * wolke) : 0
    if (z.stufe === 1) will *= .85 * weich((n - .24) / .16) * (1 - kalt)
    if (z.stufe === 3 && still) will = KRAFT[3] * (1 + .03 * gruss)
    const tau = frisch ? SOFORT : will > z.sonne ? (bricht ? .32 : still ? 4.5 : 2.6) : z.stufe !== soll ? (still ? 1.5 : .9) : 1.2
    z.sonne = naehert(z.sonne, will, dt, tau)
    if (z.stufe !== soll && z.sonne < .01) { z.stufe = soll; z.sonne = 0 }
    const streu = soll === 3 && z.glanz != null ? .74 * Math.max(0, 1 - .5 * wolke - z.sonne) : 0
    // Lampen: tagsüber sieht man sie kaum noch, vor dem letzten Drop macht sie jemand aus
    const macht = M === 'aufbau' && wartet ? weich((f - .25) / .5) : da ? 1 : 0; z.lampenAus = naehert(z.lampenAus, macht, dt, M === 'drop' ? SOFORT : 1.2)
    const an = 1 - (da ? .72 : 1) * z.lampenAus; let glimm = 0; for (const q of z.atem) if (s >= q.schlag) glimm += .30 * q.kraft * Math.min(1, (s - q.schlag) / .35) * huelle(Math.max(0, s - q.schlag - .35), 2.2)

    for (let i = 0; i < licht.gruppen.length; i++) {
      const g = licht.gruppen[i], hand = s - (g.seite === 'l' ? z.hand.l : z.hand.r)
      switch (g.rolle) {
        case 'blau': setze(i, BLAU, licht0 * blauAnteil * (1 - .19 * frueh)); break
        case 'rosa': setze(i, ROSA.map((x, j) => x * z.tonIst[j]), licht0 * (rosaAnteil + .22 * frueh * (1 - rosig)) * .95); break
        case 'gold': setze(i, GOLD.map((x, j) => x * z.tonIst[j]), licht0 * gold * (.62 + .55 * glut + streu) * (1 + .12 * warm)); break
        case 'sonne': {
          const k = Math.round(g.tiefe * 3)
          if (k === z.stufe) setze(i, SONNE[k], z.sonne * (1 + .05 * Math.min(1, glimm)) * (1 + .08 * warm))
          // Die Wolke erledigt das Ausblenden im Buch. Die alte Richtung darf
          // nach dem Höhenwechsel keinen zweiten Schatten werfen.
          else licht.ruhe?.fill(0, i * 3, i * 3 + 3)
          break
        }
        case 'himmel': if (neu) { const T = U.ton[g.teil], q = g.teil === 'nacht' ? NACHT : z.tonIst; setze(i, T.map((x, j) => x * (g.teil === 'tag' ? 1 + (q[j] - 1) * .5 : q[j])), tagHim * U.himmel[g.teil === 'nacht' ? 'nacht' : g.teil]) } else setze(i, WEISS, 0); break
        case 'tagsonne': setze(i, U.ton['sonne_' + g.teil], neu ? z.tagsonne * U.sonne[g.teil] * (1 + .10 * Math.min(1, glimm)) * (1 + .10 * warm) : 0); break
        case 'kette': setze(i, BIRNE, (ket * lampe * (still ? 1 : amTor ? .80 : .80 + .20 * huelle(hand, 3)) + glimm + .35 * warm) * nachts * (g.seite === 'l' ? F.links : F.rechts) * an * (z.wirkung.has('bass_weg') && M !== 'drop' && M !== 'rollen' ? 1 - .6 * haelt(w('bass_weg'), 8) : 1));
          if(M==='einlass'&&!amTor&&!still&&licht.aus?.hof328&&!z.ruht&&
             !licht.aus.blendeHalten&&!licht.aus.blitzBand&&licht.aus.blitz==null&&
             !licht.aus.pixel&&!licht.aus.laser&&!licht.aus.schlaglicht&&
             (g.seite==='l'||g.seite==='r')){
            const hub=licht.aus.hof328[g.seite],r=licht.roh,p=i*3
            if(hub>0&&hub<=1&&r){
              const y=.2126*r[p]+.7152*r[p+1]+.0722*r[p+2]
              if(y>0&&y<.0704){
                const k=Math.min(1+.69*hub,.0704/y)
                r[p]*=k;r[p+1]*=k;r[p+2]*=k
              }
            }
          }
          break
        case 'lampion': setze(i, PAPIER, (lam * (.45 + .13 * frueh) * lampe + .15 * warm + .25 * glimm) * F.lampion * an); break
        case 'laterne': setze(i, WEISS, lat * lampe * (.92 + .05 * Math.sin(s * .83) + .03 * Math.sin(s * 2.1)) * (1 - .55 * z.lampenAus)); break
        case 'neonrest': setze(i, mische([.95, .34, .30], [1, .62, .38], rosig), neo * lampe * (.88 + .12 * Math.sin(s * Math.PI / 16)) * an); break
        case 'pult':
          setze(i, WEISS, (MM === 'halt' ? .5 : 2) * (1 - .75 * weich((z.tag - .1) / .5)) * (.2 + .8 * lampe) + .15)
          if (frueh) setze(i, GLUEHFADEN, 1.15 * frueh * him)
          break
        case 'bildschirm': setze(i, WEISS, .8); break
        case 'tafel': setze(i, mische(EIS, KREIDE, rosig), taf * (1 - .35 * gold) + (M === 'aufbau' ? .08 * f : 0) + (M === 'halt' || still ? 0 : .03 * huelle(Math.min(s - z.hand.l, s - z.hand.r), .8))); break
      }
    }
    const aus = licht.aus, x = w('nebel'); aus.nebel = klemm(dun * (da ? .42 : 1) * (1 - neu * (1 - Math.min(1, 2 * U.dunst))) + (M === 'aufbau' ? .10 * f : 0) + (x ? .25 * x.k * Math.min(1, x.alt / 6) * huelle(Math.max(0, x.alt - 8), 40) : 0), 0, .98); aus.kugel.an = 0
    // Dunst im Gegenlicht leuchtet viel stärker als bei Nacht: Mit voller Dichte wurden Laub und Gesichter milchig und die Tafel grau (gesehen 25.12. 10:28)
    // Der erste Durchbruch darf das Auge kurz blenden. Spätere Drops
    // verändern weder Tageslicht noch die Grundbelichtung der Kamera.
    const morgens = bricht ? 1.15 + .40 * huelle(Math.max(0, alt), 14) : da ? 1.12 : .84 + .12 * rosig
    const blende = morgens + (U.belichtung - morgens) * neu
    z.blende = naehert(z.blende ?? blende, blende, dt, frisch ? SOFORT : still ? 3 : 1.4)
    aus.belichtung = z.blende
    z.biss = naehert(z.biss, bricht ? .4 : still ? -.4 : 0, dt, frisch ? SOFORT : still ? 4 : 1.6)
    aus.biss = z.biss
    this.strahler(z, s, str, aus, w, rosig, dt); const fertig = F.fuehrt ? (z.fertig ??= new Float32Array(licht.roh.length)) : null; fertig?.set(licht.roh); z.zuege.male(z, s, dt, 1 - wolke); if (fertig) for (let i = 0; i < fertig.length; i++) licht.roh[i] += (fertig[i] - licht.roh[i]) * F.fuehrt // Die Abläufe aus zuege_barn.js fahren über das fertige Bild, ruhig und halb so schnell
    if (this.handlicht) {
      const tagAlt = klemm(rosig * .55 + gold * .50 + z.sonne * .45)
      const tagHell = neu ? tagAlt + (klemm(U.himmel.tag + .55 * U.himmel.abend + .55 * sonnig) - tagAlt) * neu : tagAlt
      if (amTor) z.hof.hand.sanft = z.sanft
      const griff = griffFrei(z, licht) && !wartet
        ? (1 - klemm(wolke)) * (1 - klemm(z.zuege?.grossAnteil ?? 0)) : 0
      const h291=z.barnHand, roh291=licht.roh
      const anteil304=licht.paar291?1:licht.saum304?.paar
      const paar291=amTor&&anteil304&&h291?.links.length===1&&h291.rechts.length===1
      const l291=paar291?3*h291.links[0]:0, r291=paar291?3*h291.rechts[0]:0
      if(paar291){
        const vorher=h291.vor291??=new Float32Array(6)
        for(let c=0;c<3;c++){
          vorher[c]=roh291[l291+c]
          vorher[c+3]=roh291[r291+c]
        }
      }
      z.barnHand?.bild(amTor ? z.hof.hand : z, s, dt, licht.roh, setze, Math.max(tagHell, .34 * frueh), wolke, still, wartet, griff)
      if(paar291){
        const vorher=h291.vor291
        for(let c=0;c<3;c++){
          const hub=((roh291[l291+c]-vorher[c])+(roh291[r291+c]-vorher[c+3]))*.5
          const l=vorher[c]+hub, r=vorher[c+3]+hub
          roh291[l291+c]=l+(1-anteil304)*(roh291[l291+c]-l)
          roh291[r291+c]=r+(1-anteil304)*(roh291[r291+c]-r)
        }
      }
    }
    if (z.ersterBarn) {
      // Beim Einlass darf auch der helle Tisch zurückstrahlen. Beim
      // Ankommen geht der Griff weich in die bestehende Lichtform am frühen Tag über.
      const L = z.hof.licht
      if (amTor) L.einlass = 1
      else L.einlass = M === 'ankommen' && L.einlass > .005 ? naehert(L.einlass, 0, dt, .42) : 0
      const fenster = M === 'ankommen' || M === 'groove' ? Math.max(L.einlass, frueh) : L.einlass
      const kraft = this.handlicht ? fenster * (z.sanft === false ? .90 : .70)
        * (1 - klemm(z.zuege?.grossAnteil ?? 0)) * (1 - wolke) : 0
      L.griffL = folgeGriff(L.griffL, z.barnHand.l.pegel, kraft, dt)
      L.griffR = folgeGriff(L.griffR, z.barnHand.r.pegel, kraft, dt)
      // Gleicher Griff wie vorn, aber der warme Reflex am Balken ist
      // kürzer. Ein gesperrter Anschlag kann ihn später nicht nachholen.
      const { l, r } = z.barnHand
      L.fadenL = (l.von || l.gold) && kraft ? L.griffL * (1 - weich((l.alter - .24) / .32)) : 0
      L.fadenR = (r.von || r.gold) && kraft ? L.griffR * (1 - weich((r.alter - .24) / .32)) : 0
    }
  },
  /** Farbe für Wörter im Raum: am Anfang müdes warmes Neon, bei Tag wie Kreide. */
  neonfarbe(z) { const n = this.anteil(z); return z.durch != null || n > .5 ? KREIDE : mische([1, .52, .36], KREIDE, Math.max(weich(n * 2), z.neu * (1 - (z.uhr?.lampen ?? 0)))) },

  strahler(z, s, staerke, aus, w, rosig, dt) {
    const hell = z.durch != null ? .55 : 1 - .5 * z.neu * (1 - z.uhr.lampen), strahl = w('strahl'), extra = strahl ? .4 * strahl.k * weich(strahl.alt) * huelle(Math.max(0, strahl.alt - 4), 10) : 0, [d0, h0] = HALTUNG[z.haltung], voll = z.moment === 'drop' || z.moment === 'rollen'
    for (let i = 0; i < z.koepfe.length; i++) {
      const k = z.koepfe[i], b = aus.strahler[i], sg = k.links ? 1 : -1, d = (d0 * (k.r ? -.6 : 1) + .05 * Math.sin(s * Math.PI / 48 + i)) * sg, h = h0 + .10 * k.r + .03 * Math.sin(s * Math.PI / 64 + i * 2)
      k.dreh = naehert(k.dreh, d, dt, 2.5); k.neig = naehert(k.neig, h, dt, 2.5); const soll = z.moment === 'halt' || z.moment === 'ausklang' || z.moment === 'ende' ? 0 : (staerke * (voll ? .45 : 1) + (k.r ? 0 : extra)) * hell; k.an = naehert(k.an, soll, dt, z.moment === 'drop' && s - z.letzterDrop < 1 ? 1e-6 : soll > k.an ? .5 : .7)
      const v = k.note && voll ? s - k.note.schlag : -1, ton = v >= 0 ? .75 * k.note.kraft * Math.min(1, v / .3) * huelle(Math.max(0, v - .4), 2) * hell : 0
      b.dreh = k.dreh; b.neig = k.neig; b.kegel = 3.4; b.staerke = k.an + ton; b.farbe = mische(EIS, WEISS, rosig)
    }
  }
}

function hoere304(L){
  let zeile,letzte,abgeschlossen=false,alter=0,misst=false
  const rest={an:false,paar:0,leer,bild}
  function leer(){
    zeile=letzte=null
    abgeschlossen=rest.an=misst=false
    alter=rest.paar=0
  }
  function frei(messung){
    const z=L.zustand
    return z.moment==='einlass' && !z.ruht && !z.frei && !z.schlaglicht && !L.beginn &&
      darf304('handstrahl',(L.belegt?.()??0)&~(messung?recht304.messung:0))
  }
  // Eine noch offene Zeile bleibt nach der Pause offen.
  L.bus.hoere('pause',()=>{const offen=zeile;leer();zeile=offen})
  L.bus.hoere('moment',e=>{if(e.nach!=='einlass')leer()})
  L.bus.hoere('zeile-neu',z=>{
    const nach=abgeschlossen && z?.probe===true && !!z.text && !z.klopfen &&
      !z.grundkurs && !z.fingerprobe && !z.trezor && !z.gemischt && !z.wahl && !z.oder && frei(z.messen)
    const paar=nach && L.paar291
    const zeit=alter
    leer()
    if(nach){
      rest.an=true
      misst=z.messen===true
      rest.paar=paar?1:0
      alter=zeit
    }
    if(z?.barnRueckkehr===true && z.messen===true && z.moment==='einlass' &&
       z.art==='zeile' && z.text && !z.klopfen && !z.probe && !z.grundkurs &&
       !z.fingerprobe && !z.gemischt && !z.trezor && !z.wahl && !z.oder &&
       L.zustand.moment==='einlass')zeile=z
  })
  L.bus.hoere('taste',e=>{
    if(!e.richtig || e.still || e.geschenkt || e.repeat)return
    if(rest.an){leer();return}
    if(!zeile || e.eigen213!==true || e.maustaste || e.code==='Enter' ||
       e.code==='NumpadEnter' || !Number.isInteger(e.finger) || e.finger<0 || e.finger>9 ||
       e.hand!==(e.finger<5?'l':'r') || e.neu!==zeile.text.length || e.neu!==e.pos+1 ||
       zeile.text[e.pos]!==e.zeichen || zeile.geschenkt?.includes(e.pos) || !frei(zeile.messen))return
    letzte=zeile
    alter=0
  })
  L.bus.hoere('zeile',e=>{
    abgeschlossen=!!letzte && e.zeile===letzte
    zeile=letzte=null
  })
  function bild(dt){
    if(!abgeschlossen&&!rest.an)return
    alter+=Math.max(0,dt||0)
    if(alter>=1.8 || !frei(abgeschlossen||misst)){leer();return}
    // Die Tagesräume teilen nur den vorhandenen Handanteil bis zur
    // nächsten eigenen Taste. Nach der Glühhaltezeit ruhig zurückblenden.
    if(rest.paar){
      const x=Math.min(1,Math.max(0,(alter-.28)/.84))
      rest.paar=1-x*x*(3-2*x)
    }
  }
  return rest
}

function rueckkehr328(licht){
 const status={l:-Infinity,r:-Infinity,aus:{l:0,r:0},zeile:null,ende:false}
 const halt=()=>{status.l=status.r=-Infinity;status.ende=false}
 const leer=()=>{halt();status.zeile=null}
 const sperre=RECHT.wechsel|RECHT.pause|RECHT.takt|RECHT.handruhe|RECHT.moment|RECHT.schlag|RECHT.leiter|RECHT.aufbau|RECHT.handstrahl
 const bereit=z=>licht.raum?.name==='barn'&&z.moment==='einlass'&&!z.ersterBarn&&!z.ruht&&
   !z.vier&&!z.getragen&&!z.schlaglicht&&!z.handschluss&&!z.frei&&!z.gipfel&&!licht.beginn&&!licht.fort&&!licht.drops?.e&&!((licht.belegt?.()??0)&sperre)
 licht.bus.hoere('pause',halt)
 licht.bus.hoere('zeile-neu',w=>{
   if(status.ende&&w&&(w.probe||w.art==='soundcheck')&&
      !w.klopfen&&!w.grundkurs&&!w.fingerprobe&&!w.wahl&&!w.oder&&!w.gemischt&&(!w.moment||w.moment==='einlass')){
     status.ende=false
     status.zeile=null
     return
   }
   leer()
   if(w?.barnRueckkehr===true&&w.messen===true&&w.art==='zeile'&&w.moment==='einlass'&&!w.grundkurs&&
      !w.klopfen&&!w.fingerprobe&&!w.wahl&&!w.gemischt&&!w.oder&&!w.probe&&licht.raum?.name==='barn')status.zeile=w
 })
 licht.bus.hoere('taste',e=>{
   const w=status.zeile,z=licht.zustand
   if(!w||!bereit(z)||!e?.richtig||e.eigen213!==true||e.still||e.geschenkt||e.repeat||
      e.maustaste||e.code==='Enter'||e.code==='NumpadEnter'||!Number.isInteger(e.finger)||
      e.finger<0||e.finger>9||e.hand!==(e.finger<5?'l':'r')||e.zeichen!==w.text[e.pos]||
      e.soll!==e.zeichen||e.neu!==e.pos+1||w.geschenkt?.includes(e.pos))return
   const ab=z.hand[e.hand]
   if(!Number.isFinite(ab)||ab<z.seit)return
   status[e.hand]=ab
   status.ende=e.neu===w.text.length
 })
 function impuls(t){
   if(!(t>=0&&t<1.68))return 0
   const a=Math.min(1,t/.31),b=Math.max(0,(t-.36)/1.32)
   return a*(2-a)*(1-b*b*(3-2*b))
 }
 return {leer,bild(z,s){
   if(!(status.l>-Infinity||status.r>-Infinity))return null
   if(!bereit(z)||s>=z.tausch?.ab&&s<z.tausch.schlag){halt();return null}
   const a=status.aus
   a.l=impuls(s-status.l)
   a.r=impuls(s-status.r)
   if(s-Math.max(status.l,status.r)>=1.68)status.l=status.r=-Infinity
   return a.l||a.r?a:null
 }}
}
