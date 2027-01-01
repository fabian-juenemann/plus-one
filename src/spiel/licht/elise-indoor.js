import {eliseBogen} from "../../decke/decke.mjs"
/**
 * Lichtbuch Elise Indoor. Klein, niedrig, dunkel: ein Raumschiff im Nebel.
 * Fünf Dreiecke aus Licht hängen hintereinander unter der schwarzen Decke. Sie sind der Raum. Alles andere hängt auch an der Decke, die Seitenwände haben keine Lampen und glänzen nur mit: rechts und hinten dunkle Folie, links große, sehr dunkle Silberplatten. Von draußen kommt kein Licht, hier ist immer Nacht.
 * Hinten, gegenüber dem Pult: eine Bar mit kleinen warmen Lampen, darüber eine Bühne aus Gitterrost, auf der Leute stehen. Licht von unten durch den Rost wirft ihre Schatten an die Decke.
 * Farben: Die Dreiecke stehen in tiefem Orange. Was sich bewegt oder schlägt, ist Bernstein, denn sattes Orange zählt als Rot und darf nie blitzen. Blau kommt von den Seiten, Violett kreuzt hinten. Grün spielt mit Blau. Rot steht immer allein.
 * Der Nebel ist das Merkmal: Er wächst mit der Nacht und der Energie, schon im Groove steht der Raum voll Nebel, im Höhepunkt sieht man fast nur Strahlen, Dreiecke und die Umrisse der Leute vorn. Im Break zieht er ab, und der Raum steht wieder da: Platten, Treppe, Bar.
 * Der Groove wandert: je 32 Schläge Dreiecke, Grün mit Blau, das violette Kreuz, Rot allein. Darüber fahren die Abläufe aus zuege_elise.js.
 * Buchstabe: Die Folie auf der Seite der Hand schimmert, der vorderste Strahl dort glimmt auf. Wort: Ein Licht läuft durch die Dreiecke vom Pult in die Tiefe.
 * Fehlerfreie Zeile: Ein Dreieck mehr bleibt an, von hinten nach vorn. Aufbau und Drop nehmen sie wieder weg.
 * Der Drop rastet jedes Mal in einem andern Bild ein: Anflug, Blaue Wand, Kreuz, Grün mit Blau. Rot kommt im Drop nie.
 * Gipfel (einmal je Raum): Es ist schwarz. Auf der Eins steht nur das hinterste Dreieck im dichten Nebel, davor alle als Schatten. Alle zwei Schläge kommt das nächste näher, bis das Schiff über uns steht. Dann gehen die Strahlen auf. Am Ende fährt es in umgekehrter Folge wieder weg.
 */
import { huelle, klemm } from './licht.js'
import { Zuege, tafelfrei } from './zuege.js'
import { ZUEGE_ELISE } from './zuege_elise.js'

export const ORANGE = [1, .15, .014], BERNSTEIN = [1, .42, .08], BLAU = [.05, .24, 1], VIOLETT = [.50, .10, 1], GRUEN = [.03, 1, .30], ROT = [1, .038, .014], EIS = [.66, .84, 1], WEISS = [.95, .975, 1], WARM = [1, .58, .26], PULTLAMPE = [1, .73, .47], ARBEIT = [1, .95, .86]
const SOFORT = 1e-6 // Im Drop steht jeder Wert nach einem einzigen Rechenschritt, sonst zählt das Nachlaufen als zweiter Blitz
const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
const mische = (ziel, a, b, t) => { ziel[0] = a[0] + (b[0] - a[0]) * t; ziel[1] = a[1] + (b[1] - a[1]) * t; ziel[2] = a[2] + (b[2] - a[2]) * t; return ziel }
/** Der Nebel zieht: 0 dicht, 1 offen. Etwa alle 20 Schläge geht für gut 6 Schläge ein Loch auf, nie ganz im gleichen Abstand. */
export const lichtung = s => weich((Math.sin(2 * Math.PI * (s / 20 + .16 * Math.sin(s / 23.7) + .3)) - .15) / .7)
const ZU_UNS = -.17
const AUF_TASTE = .06 // 60 ms sanfter Anstieg je Finger, wie in antwort.js

// Der kurze blaue Reflex gehört der Folie. Beim nächsten Anschlag derselben
// Hand übernimmt er den Rest der Kurve, auch bei wiederholtem Buchstaben.
function reflex(p, t, sanft) {
  const auf = sanft ? .13 : .09, aus = sanft ? .35 : .29
  if (t < 0 || t >= aus) return 0
  return (p.rest + (p.reflex - p.rest) * weich(t / auf)) * weich((aus - t) / (aus - auf))
}

/** Zuordnung der zehn Finger (0 kleiner Finger links bis 9 kleiner Finger rechts) auf kleine Einzellampen (flaeche 0,05 bis 0,08). */
const FINGER_ZIELE = [
  g => g.rolle === 'violett' && g.seite === 'l',
  g => g.rolle === 'folie' && g.seite === 'l' && !g.tief,
  g => g.rolle === 'folie' && g.seite === 'l' && g.tief,
  g => g.rolle === 'dreieck' && g.nr === 1,
  g => g.rolle === 'dreieck' && g.nr === 0,
  g => g.rolle === 'dreieck' && g.nr === 2,
  g => g.rolle === 'dreieck' && g.nr === 3,
  g => g.rolle === 'folie' && g.seite === 'r' && g.tief,
  g => g.rolle === 'folie' && g.seite === 'r' && !g.tief,
  g => g.rolle === 'violett' && g.seite === 'r'
]

/** Am 25.12. nach dem angenommenen Blatt (innen_c4, 4groove) aufgehellt, vorher war der Groove im Spiel nur halb so hell wie dort. Der Drop bleibt mindestens 1,6-mal so hell (Test).
 * Je Moment: [Dreiecke, LED-Balken, blaue Köpfe, violette Köpfe, Gegenlicht, Neon am Pult, Podest, Bar, Boxen, Tafel] */
const BILD = {
  einlass: [.25, 0, 0, 0, 0, .20, .14, .5, 0, .06], ankommen: [.50, .05, .20, .15, 0, .35, .18, .7, .06, .34], groove: [.30, .08, .60, .34, .06, .35, .08, .7, .10, .34], klein: [.16, .04, .28, .16, .03, .30, .05, .5, .05, .30],
  break: [.12, .03, .04, .14, .08, .22, .04, .7, 0, .20], aufbau: [.30, .10, .35, .15, .08, .20, 0, .25, 0, .30], halt: [0, 0, 0, 0, 0, .05, 0, 0, 0, .02],
  drop: [.90, .55, 1.1, .9, .50, .12, .3, .45, .35, .30], rollen: [.45, .28, .85, .6, .24, .20, .12, .3, .20, .30], uebergang: [.40, .07, .45, .25, .05, .35, .10, .7, .08, .34],
  gehen: [.15, 0, 0, 0, 0, .30, .12, .7, .03, .3], ausklang: [.35, .02, .10, .08, 0, .35, .12, .7, 0, .24]
}
/** Wie dicht der Nebel in welchem Moment sein will, und wie viele Sekunden er dorthin braucht. */
export const NEBEL = { einlass: [.08, 9], ankommen: [.16, 12], groove: [.72, 16], klein: [.62, 16], break: [.24, 9], aufbau: [.76, 9], halt: [.84, 3], drop: [.90, 4], rollen: [.86, 8], uebergang: [.66, 14], gehen: [.3, 10], ausklang: [.30, 14] }
/** Die Bilder, in denen der Drop einrastet. Faktoren je Rolle. kopf(o, r): [zur Mitte gedreht, Neigung, Stärke], r: Reihe von vorn, 4 sind die beiden violetten. */
export const DROPBILD = [
  { name: 'Anflug', dreieck: 1.6, led: .15, folie: .5, violett: .3, gegen: 1, podest: 0, kopf: (o, r) => r === 4 ? [.30, -.30, .4] : [.10, -.55 - .12 * r, .7] },
  { name: 'Blaue Wand', dreieck: .15, led: 1.5, folie: 1.6, violett: .1, gegen: .7, podest: 0, kopf: (o, r) => r === 4 ? [0, ZU_UNS, .3] : [.05, ZU_UNS - .04 * (3 - r), 1.3] },
  { name: 'Kreuz', dreieck: .25, led: .25, folie: .7, violett: 1.8, gegen: .8, podest: 0, kopf: (o, r) => r === 4 ? [.55, -.34, 1.6] : [.75, -.42, .8] },
  { name: 'Grün mit Blau', dreieck: 0, led: 1.2, folie: 1.2, violett: 0, gegen: .5, podest: 3.6, kopf: (o, r) => r === 4 ? [0, -.5, 0] : [.38, -.62, 1] }
]
export const JE = 2, STILL = 14, ZURUECK = 96, ZU = 122 // Schläge: so lange bis zum nächsten Dreieck, ab dann gehen die Strahlen auf, ab dann fährt es zurück, und dann ist es vorbei
/** Der Gipfel, o Schläge nach der Eins. nr: Dreieck von 0 (vorn über dem Pult) bis 4 (ganz hinten). Steigt von der Eins an nur noch, bis ZURUECK. */
export function gipfel(o, nr = 4) {
  if (o < 0 || o > ZU + 6) return { da: 0, dreieck: 0, gegen: 0, strahl: 0 }
  const ab = o - ZURUECK, weg = 1 - weich((ab - nr * 4 - 4) / 2)
  return { da: 1 - weich((o - ZU) / 6), dreieck: (nr === 4 ? 1 : weich((o - (4 - nr) * JE) / .4)) * weg, gegen: .45 * (1 - weich((ab - 14) / 6)), strahl: weich((o - STILL) / 2) * (1 - weich(ab / 5)) }
}
/** Welche gerechnete Lampengruppe welche Rolle spielt. flaeche: Anteil am Bildlicht, für den Blitzschutz. Genau 28 graue Gruppen, mehr als 30 zeigt die Engine nicht zugleich. */
const ROLLEN = [
  ...[1, 2, 3, 4, 5].map(n => [new RegExp(`^dreieck_${n}`), { rolle: 'dreieck', nr: n - 1, tiefe: (n - 1) / 4, flaeche: n < 3 ? .05 : .08 }]),
  ...[1, 2, 3].map(n => [new RegExp(`^led_${n}`), { rolle: 'led', nr: n - 1, tiefe: (n - 1) / 3, flaeche: .12 }]), [/^rost/, { rolle: 'rost', tiefe: 1, flaeche: .14 }],
  [/^blau_links_a/, { rolle: 'folie', seite: 'l', tief: true, flaeche: .05 }], [/^blau_links_b/, { rolle: 'folie', seite: 'l', flaeche: .05 }], [/^blau_rechts_a/, { rolle: 'folie', seite: 'r', tief: true, flaeche: .05 }], [/^blau_rechts_b/, { rolle: 'folie', seite: 'r', flaeche: .05 }],
  [/^violett_links/, { rolle: 'violett', seite: 'l', flaeche: .05 }], [/^violett_rechts/, { rolle: 'violett', seite: 'r', flaeche: .05 }],
  [/^gegen/, { rolle: 'gegen', flaeche: .24 }], [/^podest/, { rolle: 'podest', seite: 'r', flaeche: .10, traege: true }], [/^bar/, { rolle: 'bar', flaeche: .05, traege: true }], [/^boxen/, { rolle: 'box', flaeche: .06 }],
  [/^arbeit/, { rolle: 'arbeit', flaeche: .55, traege: true }],
  [/^neon/, { rolle: 'neon', flaeche: .03, traege: true }], [/^notausgang/, { rolle: 'not', flaeche: .02, traege: true }], [/^pultlicht/, { rolle: 'pult', flaeche: .03 }], [/^bildschirm/, { rolle: 'bildschirm', flaeche: .02 }], [/^tafel/, { rolle: 'tafel', flaeche: .09 }]
]

/** Sanfter Anschlag ohne Einbruch bei schnellen Wiederholungen auf demselben Finger (0..9) oder derselben Hand (10/11). */
function tasteStand(z, idx, zs, s, bpm, laenge) {
  if (zs !== z.fingerZeit[idx]) {
    z.fingerVon[idx] = z.fingerStand[idx]
    z.fingerZeit[idx] = zs
    if (idx < 10 && zs > -90) z.fingerKraft[idx] = .88 + .24 * ((++z.fingerZaehler * .6180339887) % 1)
  }
  const alt = s - zs
  if (zs <= -90 || alt < -.02 || alt > 14) return z.fingerStand[idx] = 0
  const a = alt < 0 ? 0 : alt, aus = huelle(a, laenge), auf = weich((a * 60 / bpm) / AUF_TASTE)
  return z.fingerStand[idx] = Math.max(z.fingerVon[idx] * aus, aus * auf)
}

export const eliseIndoor = {
  rollen: ROLLEN,
  beginne(z, licht) {
    z.mischung = (BILD[z.moment] ?? BILD.ankommen).slice(); z.mal = 0; z.gipfelAb = -1; z.wandern = 0; z.blende = undefined; z.gross = 0; z.letzteNote = -1e9; z.worte = []; z.dreiecke = [0, 0, 0, 0, 0]; z.sauber = 0; z.zeileSchlag = -99; z.strahlwache = undefined; z.rotAn = 0; z.voll = (NEBEL[z.moment] ?? NEBEL.ankommen)[0]
    z.fingerZeit = new Float64Array(12).fill(-99); z.fingerVon = new Float32Array(12); z.fingerStand = new Float32Array(12); z.fingerKraft = new Float32Array(10).fill(1); z.fingerZaehler = 0; z.handFarbe = [0, 0, 0]
    const G = licht.gruppen
    // Zwei Hände teilen dieselbe Pultlampe. Von dort läuft ihr Reflex zur ersten
    // und zweiten Kopfreihe und in die blaue Folie derselben Raumhälfte.
    z.pultLampe = G.findIndex(g => g.rolle === 'pult')
    z.pultGriff = ['l', 'r'].map(seite => ({
      seite, mitte: G.findIndex(g => g.rolle === 'folie' && g.tief && g.seite === seite),
      ab: -99, von: 0, wert: 0, lage: 0, tiefe: 0, ziel: 0, rest: 0, reflex: 0
    }))
    z.handGruppen = {
      finger: FINGER_ZIELE.map(fn => G.flatMap((g, i) => fn(g) ? [i] : [])),
      dreiecke: G.flatMap((g, i) => g.rolle === 'dreieck' ? [i] : []),
      leds: G.flatMap((g, i) => g.rolle === 'led' ? [i] : []),
      rost: G.flatMap((g, i) => g.rolle === 'rost' ? [i] : []),
      folieL: G.flatMap((g, i) => g.rolle === 'folie' && g.seite === 'l' ? [i] : []),
      folieR: G.flatMap((g, i) => g.rolle === 'folie' && g.seite === 'r' ? [i] : []),
      podest: G.findIndex(g => g.rolle === 'podest'),
      bar: G.flatMap((g, i) => g.rolle === 'bar' ? [i] : [])
    }
    z.koepfe = (licht.raum.strahler ?? []).map((o, i) => { const [x, y, h = 4] = o.ort ?? [0, 8], hinten = h < 3; // die violetten hängen tief, unter der Gitterbühne
      return { nr: i, links: x < (hinten ? -.6 : -.5), o: hinten ? .1 : 1, r: hinten ? 4 : klemm(Math.round((y - 6) / 1.5), 0, 3), dreh: 0, neig: -.9, an: 0, note: null, farbe: (hinten ? VIOLETT : BLAU).slice() } })
    z.leiter = z.koepfe.slice().sort((a, b) => (licht.raum.strahler[a.nr].ort?.[0] ?? 0) - (licht.raum.strahler[b.nr].ort?.[0] ?? 0) || a.r - b.r).map(k => k.nr) // alle Köpfe von links nach rechts: die Tonleiter
    z.zuege = new Zuege(licht, ZUEGE_ELISE)
    if (!licht.eliseHoert) {
      licht.eliseHoert = true
      licht.bus.hoere('taste', e => {
        if (licht.buch !== this || licht.raum.name !== 'elise-indoor' || e.richtig !== true ||
            e.still || e.geschenkt || e.repeat || e.maustaste || e.code === 'Enter' || e.code === 'NumpadEnter' ||
            e.soll != null && e.zeichen !== e.soll || !Number.isInteger(e.finger) || e.finger < 0 || e.finger > 9) return
        const z = licht.zustand, links = e.finger < 5
        if (e.hand !== (links ? 'l' : 'r') || z.ruht || z.frei || z.getragen || z.handschluss ||
            z.moment === 'halt' || z.moment === 'gehen' || z.moment === 'drop' || z.moment === 'rollen') return
        const p = z.pultGriff[links ? 0 : 1]
        const s = licht.uhr.schlagAmOhr()
        const alter = (s - p.ab) * 60 / (licht.uhr.bpmBei?.(s) ?? 130)
        p.von = alter < .72 ? p.wert : 0
        p.rest = reflex(p, alter, z.sanft !== false)
        p.reflex = z.moment === 'aufbau' && !e.wortEnde && !e.wortgriff
          ? weich(((e.pos ?? e.imWort ?? 0) - 3) / 5) : 0
        p.ab = s
        p.ziel = (links ? e.finger : 9 - e.finger) / 4
        p.lage = p.von ? p.tiefe : p.ziel
      })
      licht.bus.hoere('zeile', e => {
        if (licht.buch === this && e.sauber) {
          licht.zustand.sauber = Math.min(5, licht.zustand.sauber + 1)
          licht.zustand.zeileSchlag = licht.uhr?.schlagAmOhr?.() ?? 0
        }
      })
    }
  },
  moment(z, e) {
    if (e.nach === 'halt' || e.nach === 'gehen' || e.nach === 'drop' || e.nach === 'rollen') {
      for (const p of z.pultGriff) { p.ab = -99; p.wert = p.von = 0 }
    }
    if (e.nach === 'drop') { z.mal++; z.gipfelAb = e.gipfel ? e.schlag : -1 } else if (e.nach !== 'rollen') z.gipfelAb = -1
    if (e.nach === 'aufbau' || e.nach === 'drop') z.sauber = 0
    if (e.nach === 'halt' || e.nach === 'gehen') { z.zeileSchlag = -99; z.worte.length = 0 }
  },
  schild(z, e) {
    z.worte.push({ schlag: e.schlag, sauber: e.sauber !== false, seite: z.hand.l > z.hand.r ? 'l' : 'r' })
    if (z.worte.length > 4) z.worte.shift()
  },
  /** Das Motiv des Spielers: Jeder Ton hat seinen eigenen Strahl, tief ganz links, hoch ganz rechts. */
  motiv(z, n, licht) {
    const L = z.leiter, eng = .38 * (licht.uhr.bpmBei?.(n.schlag) ?? 126) / 60; if (!L.length) return
    const da = i => L[i] != null && !(z.koepfe[L[i]].note && n.schlag - z.koepfe[L[i]].note.schlag < eng), i = Math.min(L.length - 1, Math.round(klemm(n.stufe / 9) * (L.length - 1))), j = [i, i + 1, i - 1].find(da); z.letzteNote = n.schlag; if (j != null) z.koepfe[L[j]].note = n
  },

  bild(z, s, setze, licht, t, dt) {
    const M = z.moment, f = z.fortschritt, drop = M === 'drop', flut = drop || M === 'rollen', ziel = BILD[M] ?? BILD.groove, m = z.mischung, tempo = drop ? SOFORT : M === 'halt' ? .05 : M === 'break' ? 1.4 : M === 'ausklang' ? 2.5 : .9
    for (let i = 0; i < m.length; i++) m[i] = naehert(m[i], ziel[i], dt, tempo)
    const [dre, led, str, vio, geg, neo, pod, gang, box, taf] = m, seit = Math.max(0, s - z.letzterDrop), n = z.nacht, ruhe = M === 'halt' ? 0 : 1
    const w = name => { const x = z.wirkung.get(name); return x && s >= x.schlag ? { alt: s - x.schlag, k: x.staerke } : null }, haelt = (x, lang) => x && M !== 'halt' ? x.k * Math.min(1, x.alt / .5) * huelle(Math.max(0, x.alt - lang), 8) : 0
    const T = z.tausch ?? { ab: -99, schlag: -99 }, luft = s >= T.ab && s < T.schlag ? 1 - .7 * weich((s - T.ab) / 1.5) : 1, neu = s - T.schlag, streif = q => { const x = neu - q * 4; return neu < 0 || neu > 24 || x < -1 ? 0 : x < 0 ? weich(1 + x) : huelle(x, 4) } // Neue Platte: Ein Streifen läuft vom Pult in die Tiefe
    const o = z.gipfelAb >= 0 ? Math.max(0, s - z.gipfelAb) : -1, G = gipfel(o); z.gross = G.da; const lampen = 1 - G.da // im Gipfel gehört das Bild den Dreiecken, alles andere ist aus
    const dimm = (flut ? 1 : 1 - .85 * haelt(w('dunkel'), 5)) * luft * lampen, hellW = haelt(w('hell'), 6) + haelt(w('weiss'), 6), blauW = haelt(w('blau'), 8), ende = M === 'ausklang' ? klemm((s - z.seit) / 48) : 0
    const D = DROPBILD[Math.max(0, z.mal - 1) % DROPBILD.length], stoss = q => o < 0 && flut && seit < 24 ? huelle(Math.max(0, seit - q * 2), 10) : 0, form = name => drop ? D[name] : 1
    // Vier Bilder, je 32 Schläge, weich ineinander, nach der Uhr und nicht nach dem Moment: Dreiecke, Grün mit Blau, Kreuz, Rot allein
    z.wandern = naehert(z.wandern, { groove: 1, uebergang: .8, klein: .6, ankommen: .3 }[M] ?? 0, dt, drop ? SOFORT : M === 'halt' ? .05 : 1.4)
    const uhr4 = (s / 32 % 4 + 4) % 4, bei = k => { const x = Math.abs((uhr4 - k + 6) % 4 - 2); return z.wandern * weich((.68 - x) / .36) }, W0 = bei(.5), W1 = bei(1.5), W2 = bei(2.5)
    const rotZiel = M === 'halt' || flut || M === 'aufbau' ? 0 : Math.max(M === 'ankommen' ? 0 : bei(3.5), haelt(w('rot'), 12)); z.rotAn = naehert(z.rotAn, rotZiel, dt, drop ? SOFORT : M === 'halt' ? .05 : 1.1); const R = z.rotAn, ohne = 1 - .94 * R // Rot steht allein: Blau, Grün und die Dreiecke gehen dafür aus
    for (let i = 0; i < 5; i++) z.dreiecke[i] = naehert(z.dreiecke[i], 4 - i < z.sauber && !flut && M !== 'halt' ? 1 : 0, dt, drop ? SOFORT : M === 'halt' ? .08 : 1.6) // verdient: je fehlerfreier Zeile ein Dreieck mehr, das hinterste zuerst
    // Der Nebel wächst mit der Nacht. Er kommt langsam und geht langsam, auf der Eins des Drops ist er schon da
    const x = w('nebel'), [dicht, lang] = NEBEL[M] ?? NEBEL.groove; z.voll = naehert(z.voll, klemm(dicht * (.70 + .30 * n) + (o >= 0 ? .1 : 0) + (x ? .30 * x.k * huelle(Math.max(0, x.alt - 8), 40) : 0)), dt, x && x.alt < 8 ? 5 : lang)
    // Im Höhepunkt zieht er: Bar und Treppe tauchen auf und verschwinden wieder. Die ersten acht Schläge des Drops bleibt er zu, im Gipfel gehört er den Dreiecken
    z.offen = naehert(z.offen ?? 0, o >= 0 || !flut ? 0 : lichtung(s) * (drop ? weich((seit - 8) / 6) : 1), dt, drop && seit < 1 ? SOFORT : 1.1); const O = z.offen
    // Ziel in linearen Grundfarben. Leise Bögen im Groove folgen 64
    // Schlägen. Keine zusätzliche Pulsation pro Ton oder Tastenanschlag.
    const ph409=((s%64)+64)%64
    const zug409=weich(Math.min(1,ph409/6))*weich(Math.max(0,Math.min(1,(40-ph409)/8)))
    const ruhig409=M==='einlass'||M==='break'||M==='klein'||M==='ankommen'
    const ziel409=o>=0||z.gross||z.schlaglicht||z.handschluss||z.getragen?1:
      ruhig409?.70:M==='groove'?1-.30*zug409:1
    const tief409=z.tief409=drop||M==='uebergang'?1:naehert(z.tief409??ziel409,ziel409,dt,1.15)

    for (let i = 0; i < licht.gruppen.length; i++) {
      const g = licht.gruppen[i], q = g.tiefe ?? 0; let a
      switch (g.rolle) {
        case 'dreieck': { // Farbwechsel folgt der Phrase, Anschläge folgen dem Spieler.
          const bogen=z.eliseBogen?.zeit===s?z.eliseBogen:eliseBogen(z,s,dt,o)
          const an = M === 'aufbau' ? 1 - weich((f * 1.25 - (1 - q)) / .25) : 1 // im Aufbau geht eins nach dem andern aus, das hinterste zuerst
          if (drop) setze(i,bogen.basis[g.nr],dre * D.dreieck * (.40 + .60 * stoss(q)) * dimm)
          else setze(i,bogen.basis[g.nr],(dre * an * tief409 + .85 * W0 + .20 * W2 * q + .60 * z.dreiecke[g.nr] * (1 - W0) * (M === 'aufbau' ? an : 1)) * ohne * dimm)
          setze(i,bogen.kraft[g.nr],(.55 * streif(q) + hellW * .35) * dimm + 1.15 * gipfel(o, g.nr).dreieck); break
        }
        case 'led': // vorn grün, dahinter blau. In Rot nur ein Rest, der nach hinten heller wird
          a = led * tief409 * form('led') * (drop ? .4 + .6 * stoss(q) : 1) + .50 * W1; if (M === 'aufbau') a *= 1 - weich((f - .55) / .4)
          setze(i, g.nr === 0 ? GRUEN : BLAU, (a + blauW * .4) * ohne * dimm); setze(i, ROT, R * (.35 + .55 * q) * dimm); setze(i, EIS, (.35 * streif(q) + hellW * .30) * dimm + .35 * G.strahl * (o >= 0 ? 1 : 0)); break
        case 'rost': // von unten durch den Gitterrost: die Leute oben stehen als Schatten davor
          a = .45 * str * tief409 + .45 * W1 + .35 * W2 + (drop ? .85 * led * D.led + .5 * stoss(1) * led : M === 'rollen' ? .8 * led : 0) + (M === 'break' ? .30 : 0); if (M === 'aufbau') a *= 1 - .8 * weich(f)
          setze(i, M === 'break' ? VIOLETT : BLAU, (a + blauW * .4) * ohne * dimm); setze(i, ROT, .70 * R * dimm); setze(i, EIS, (.35 * streif(1) + hellW * .25) * dimm + .55 * G.strahl); break
        case 'folie': // was die blauen Köpfe auf der Folie hinterlassen. a: Sie zeigen auf die Leute, b: Sie zeigen nach außen
          a = str * tief409 * form('folie') * (g.tief ? .7 : .3) * (drop ? .45 + .55 * stoss(.5) : 1) + (g.tief ? .75 * W1 + .60 * W2 : .45 * W1); if (M === 'aufbau') a *= 1 - .6 * weich(f)
          setze(i, BLAU, (a + blauW * .45) * ohne * dimm + .5 * G.strahl); break
        case 'violett': a = vio * tief409 * form('violett') * (drop ? .4 + .6 * stoss(1) : 1) + .85 * W2; if (M === 'aufbau') a *= 1 - weich(f * 1.3); setze(i, VIOLETT, a * ohne * dimm + .5 * G.strahl); break
        case 'gegen': a = geg * tief409 * form('gegen') * (drop ? .45 + .55 * stoss(1) : 1) + .12 * W2; if (M === 'aufbau') a = .06 + .34 * weich((f - .5) / .5); setze(i, M === 'break' ? VIOLETT : EIS, a * ohne * dimm); if (drop && o < 0) setze(i, WEISS, 1.1 * (z.mal <= 3 ? 1 : .7) * huelle(seit, 7)); setze(i, BERNSTEIN, gipfel(o).gegen); break
        case 'podest': setze(i, GRUEN, ((drop ? pod * D.podest * (.5 + .5 * stoss(0)) : 0) + .70 * W1) * ohne * dimm); setze(i, ROT, .80 * R * dimm); setze(i, WARM, .34 * O * dimm); setze(i, WARM, (drop ? 0 : pod*tief409) * (M === 'aufbau' ? 1 - weich(f * 1.5) : 1) * ohne * dimm); break
        case 'bar': setze(i, WARM, (gang * (w('bar') ? 1 : tief409) + .15 * W0) * (M === 'aufbau' ? 1 - .6 * weich(f) : 1) * (1 - .35 * R) * luft * lampen * (1 + .9 * haelt(w('bar'), 4)) * (1 + 1.1 * O)); break // die kleinen Lampen über dem Tresen gehen nie ganz aus, nur im Halt und im Gipfel. Wort „Bar“: vier Schläge lang fast doppelt so hell
        case 'neon': setze(i, WEISS, (neo*tief409 + 1.5 * R) * (M === 'aufbau' ? 1 - .5 * weich(f) : 1) * luft * (1 - .8 * G.da)); break // hinter dem Pult, färbt nur, was vor uns liegt. Rot, steht immer, aber nur noch halb so stark: Der Mischer war im Groove ganz orange, jetzt trägt die Pultlampe
        case 'box': a = box * (.6 + .4 * huelle(s - Math.floor(s), .9) * z.druck) + .10 * R; setze(i, R > .5 ? ROT : BLAU, a * dimm); break
        case 'arbeit': setze(i, ARBEIT, M === 'einlass' ? .10*tief409 : M === 'ankommen' ? .30*tief409 * huelle(Math.max(0, s - z.seit - 8), 40) * (n < .1 ? 1 : 0) : 0); break
        case 'not': setze(i, WEISS, drop ? .5 : .75); break
        case 'pult': setze(i, PULTLAMPE, (1.75 + .5 * n) * (drop ? .75 : 1) * (1 - .35 * R) * (M === 'halt' ? .3 : M === 'einlass' ? .5 : 1) * (1 - .6 * G.da * (1 - G.strahl))); break
        case 'bildschirm': setze(i, WEISS, .5); break
        case 'tafel': a = M === 'einlass' ? .05 + .12 * f : taf + (M === 'aufbau' ? .22 * f : 0) + .08 * huelle(Math.min(s - z.hand.l, s - z.hand.r), .6) * ruhe; setze(i, WEISS, a); break
      }
    }
    const aus = licht.aus; aus.nebel = z.voll * (1 - .42 * O); aus.kugel.an = 0
    const blende = M === 'aufbau' ? 1 - .30 * f : M === 'break' ? 1.02 : M === 'halt' ? .22 : drop ? 1.25 : M === 'rollen' ? 1.12 : M === 'ausklang' ? 1.05 - .4 * ende : .94 + .06 * z.wandern
    z.blende = naehert(z.blende ?? blende, blende, dt, drop ? SOFORT : M === 'halt' ? .12 : .9); aus.belichtung = z.blende
    const biss = drop ? .8 : { rollen: .5, break: -.25, aufbau: 0, halt: 0 }[M] ?? .1; z.biss = naehert(z.biss ?? 0, biss, dt, drop ? SOFORT : 1.6); aus.biss = z.biss
    this.strahler(z, s, str, vio, aus, w, dimm * ohne, dt, seit, D, o, G, W1, W2)
    z.zuege.male(z, s, dt, dimm * ohne)
    this.handantwort(z, s, setze, licht, aus, dimm, R, o, ende, seit)
    if(M==='einlass')kranz345(z,s,licht,dimm*ohne)
    this.strahlruhe(z, aus.strahler, dt, drop && seit < 1 || s - z.letzteNote < 5)
    if (flut) kabine(z, s, licht)
  },
  /**
   * Unmittelbare Antwort auf Finger, Wörter und fehlerfreie Zeilen nach zuege.male() und vor strahlruhe() / Blitzschutz.
   * Jeder Finger weckt eine eigene kleine Lampe; in der roten Phase wechselt die Hand in ruhiges Bernstein statt wegzubrechen.
   * Bei schnellem Tippen dämpfen dichte und wortDichte Finger- und Wortantwort, sodass der Groove im Dauerspiel ruhig bleibt.
   */
  handantwort(z, s, setze, licht, aus, dimm, R, o, ende, seit) {
    const M = z.moment, f = z.fortschritt, flut = M === 'drop' || M === 'rollen', hg = z.handGruppen
    const bpm = Math.max(60, licht.uhr?.bpmBei?.(s) ?? 130)
    let summe = 0
    for (let i = 0; i < 10; i++) summe += tasteStand(z, i, z.finger[i], s, bpm, 2)
    const handL = tasteStand(z, 10, z.hand.l, s, bpm, 2)
    const handR = tasteStand(z, 11, z.hand.r, s, bpm, 2)
    if (M === 'halt' || M === 'gehen' || o >= 0 || dimm <= .001 || !hg) return

    const gross = z.zuege?.grossAnteil ?? 0, raumFrei = 1 - .7 * gross
    const modus = z.sanft === false ? 1.15 : 1
    const last = 1 + 1.15 * Math.max(0, summe - .85)
    const dichte = 1 / last
    const momentAnteil =
      M === 'einlass' ? .35
      : M === 'aufbau' ? (z.handlicht ? .40 * (1 - .75 * weich(f)) : .90 * (1 - .50 * weich(f)))
      : M === 'drop' ? .55 * weich((seit - 8) / 4)
      : M === 'rollen' ? .55
      : M === 'ausklang' ? .50 * (1 - ende)
      : 1
    const handAnteil = momentAnteil * dimm * raumFrei * modus
    const strahlFuehrt = !!licht.anlage?.handstrahl?.fuehrt?.(z, s, licht.anlage.gipfel, licht.drops?.e?.name)
    const c = z.handFarbe

    // 1. Einzelner Finger: zehn räumlich getrennte kleine Lampen plus sanfter Seitenhauch auf der Folie
    if (!strahlFuehrt && handAnteil > .002) {
      const faktor = dichte * handAnteil
      for (let i = 0; i < 10; i++) {
        const st = z.fingerStand[i]
        if (st <= .004) continue
        const k = st * z.fingerKraft[i] * faktor
        for (const gi of hg.finger[i]) {
          const r = licht.gruppen[gi].rolle
          if (r === 'dreieck') setze(gi, mische(c, BERNSTEIN, WARM, .35 * R), .30 * (1 - .25 * R) * k)
          else if (r === 'violett') setze(gi, mische(c, VIOLETT, BERNSTEIN, R), .44 * (1 - .45 * R) * k)
          else setze(gi, mische(c, BLAU, BERNSTEIN, R), .44 * (1 - .45 * R) * k)
        }
      }
      if (handL > .004) {
        const k = .14 * (1 - .5 * R) * handL * faktor, fL = mische(c, BLAU, BERNSTEIN, R)
        for (const gi of hg.folieL) setze(gi, fL, k)
      }
      if (handR > .004) {
        const k = .14 * (1 - .5 * R) * handR * faktor, fR = mische(c, BLAU, BERNSTEIN, R)
        for (const gi of hg.folieR) setze(gi, fR, k)
      }
      // Vorderste Köpfe (r === 0): sanfter Dunststrahl auf der Seite der Hand, geschützt durch strahlruhe()
      const motiv = flut && s - z.letzteNote < 5
      const kopfAnteil = momentAnteil * dimm * (1 - gross) * (1 - .85 * R) * modus
      if (!motiv && M !== 'einlass' && kopfAnteil > .004 && (handL > .004 || handR > .004)) {
        for (const k of z.koepfe) {
          if (k.r !== 0) continue
          const h = k.links ? handL : handR
          if (h > .004) aus.strahler[k.nr].staerke += .34 * h * dichte * kopfAnteil
        }
      }
      // Im Aufbau hält das Handlicht die schon verdienten Lampen. Bei langen
      // Zeilen zeichnet die Seite der Hand zusätzlich den einzelnen Griff.
      // Beide Seiten teilen sich einen Hub vor Lampenträgheit und Blitzschutz.
      if (M === 'aufbau' && !z.handschluss && !z.frei && !z.ruht && !z.getragen && !z.vier &&
          !z.schlaglicht && !licht.schlaglicht?.nach && !licht.anlage?.lampe?.da &&
          !licht.drops?.e?.strobo && !licht.inszenierung?.hauptbild && gross < 1) {
        const [links, rechts] = z.pultGriff, sanft = z.sanft !== false
        const l = reflex(links, (s - links.ab) * 60 / bpm, sanft)
        const r = reflex(rechts, (s - rechts.ab) * 60 / bpm, sanft)
        const hub = (sanft ? .24 : .64) * dimm * (1 - gross) * (1 - R) / Math.max(1, l + r)
        if (l > 0) for (const i of hg.folieL) setze(i, BLAU, l * hub * (i === links.mitte ? .72 : .28))
        if (r > 0) {
          // Nur links spiegeln die Silberplatten die Linsen. Rechts nimmt die
          // Treppe am Podest den Rand auf. Sie zählt doppelt so viel Fläche.
          const treppe = hg.podest >= 0 ? .20 : 0
          for (const i of hg.folieR) setze(i, BLAU, r * hub * (1 - 2 * treppe) * (i === rechts.mitte ? .72 : .28))
          if (treppe) setze(hg.podest, BLAU, r * hub * treppe)
        }
      }
      // Der zweite Anschlag übernimmt den laufenden Bogen, auch bei F F F.
      // Schnelle Wechsel teilen die Kraft, statt zwei Spitzen zu addieren.
      if ((z.pultGriff[0].ab !== -99 || z.pultGriff[1].ab !== -99) && !flut &&
          !z.frei && !z.ruht && !z.getragen && !z.handschluss && !(M === 'aufbau' && z.handlicht)) {
        const [links, rechts] = z.pultGriff
        for (const p of z.pultGriff) {
          const t = (s - p.ab) * 60 / bpm
          if (p.ab === -99) continue
          if (t < 0 || t >= .72) { p.ab = -99; p.wert = 0; continue }
          const auf = weich(t / .105)
          p.wert = (p.von + (1 - p.von) * auf) * weich((.72 - t) / .60)
          p.tiefe = p.lage + (p.ziel - p.lage) * auf
        }
        const kraft = handAnteil / Math.max(1, links.wert + rechts.wert, .85 + .25 * (summe - 1))
        for (const p of z.pultGriff) {
          if (!p.wert) continue
          const t = (s - p.ab) * 60 / bpm, k = p.wert * kraft
          const nach = k * (p.von + (1 - p.von) * weich((t - .045) / .13))
          const seite = p.seite === 'l'
          if (z.pultLampe >= 0) setze(z.pultLampe, seite ? WARM : mische(c, EIS, WARM, R), .48 * k)
          if (p.mitte >= 0) setze(p.mitte, mische(c, BLAU, BERNSTEIN, R), (.20 + .18 * p.tiefe) * nach * (1 - .55 * R))
          if (M === 'einlass' || R >= 1 || gross >= 1) continue
          for (const kopf of z.koepfe) {
            if (kopf.links !== seite || kopf.r > 1) continue
            const hub = kopf.r === 0 ? (.38 - .16 * p.tiefe) * k : (.24 + .22 * p.tiefe) * nach
            aus.strahler[kopf.nr].staerke += hub * (1 - gross) * (1 - R) ** 2
          }
        }
      }
    }

    // 2. Fertiges Wort: ruhige Bernstein-Welle durch die Dreiecke bis zum Rost, von der Handseite aus
    if (z.worte.length) {
      let wortLast = 0
      for (const w of z.worte) {
        const ws = typeof w === 'number' ? w : w.schlag
        const wk = typeof w === 'number' ? 1 : (w.sauber ? 1 : .62)
        const a = s - ws
        if (a > 0 && a < 14) wortLast += wk * weich(a / .45) * huelle(Math.max(0, a - .45), 7)
      }
      const wortDichte = 1 / (last + .9 * Math.max(0, wortLast - 1))
      const wortAnteil = (
        M === 'einlass' ? .35
        : M === 'aufbau' ? (z.handlicht ? .35 * (1 - .7 * weich(f)) : .85 * (1 - .45 * weich(f)))
        : M === 'drop' ? .45 * weich((seit - 8) / 4)
        : M === 'rollen' ? .45
        : M === 'ausklang' ? .5 * (1 - ende)
        : 1
      ) * dimm * raumFrei * modus * wortDichte
      if (wortAnteil > .002) {
        const welle = q => {
          let h = 0
          for (const w of z.worte) {
            const ws = typeof w === 'number' ? w : w.schlag
            const wk = typeof w === 'number' ? 1 : (w.sauber ? 1 : .62)
            const a = s - ws - 1.8 * q
            if (a > 0) h = Math.max(h, wk * weich(a / .45) * huelle(Math.max(0, a - .45), 2.6))
          }
          return h
        }
        for (const gi of hg.dreiecke) {
          const h = welle(licht.gruppen[gi].tiefe ?? 0)
          if (h > .004) setze(gi, BERNSTEIN, .30 * (1 - .25 * R) * h * wortAnteil)
        }
        const hRost = welle(1)
        if (hRost > .004) {
          const fRost = mische(c, BLAU, BERNSTEIN, R)
          for (const gi of hg.rost) setze(gi, fRost, .22 * (1 - .35 * R) * hRost * wortAnteil)
        }
        let hL = 0, hR = 0
        for (const w of z.worte) {
          if (typeof w === 'number') continue
          const a = s - w.schlag
          if (a <= 0) continue
          const v = (w.sauber ? 1 : .62) * weich(a / .45) * huelle(Math.max(0, a - .45), 2.6)
          if (w.seite === 'l') hL = Math.max(hL, v); else hR = Math.max(hR, v)
        }
        if (hL > .004) { const fW = mische(c, BLAU, BERNSTEIN, R); for (const gi of hg.folieL) setze(gi, fW, .14 * (1 - .45 * R) * hL * wortAnteil) }
        if (hR > .004) { const fW = mische(c, BLAU, BERNSTEIN, R); for (const gi of hg.folieR) setze(gi, fW, .14 * (1 - .45 * R) * hR * wortAnteil) }
      }
    }

    // 3. Fehlerfreie Zeile: ruhiges Durchatmen über LED-Balken, Rost und Bar in jeder Stimmungsphase
    const altZ = s - z.zeileSchlag
    if (z.zeileSchlag > -90 && altZ >= -.02 && altZ < 16) {
      const zeileAnteil = (
        M === 'einlass' ? 0
        : M === 'aufbau' ? (z.handlicht ? .35 : .70) * (1 - .6 * weich(f))
        : M === 'drop' ? .45 * weich((seit - 8) / 4)
        : M === 'rollen' ? .50
        : M === 'ausklang' ? .50 * (1 - ende)
        : 1
      ) * dimm * raumFrei * modus
      const az = altZ < 0 ? 0 : altZ
      const zH = weich(az / 1.5) * huelle(Math.max(0, az - 4.5), 7) * zeileAnteil
      if (zH > .004) {
        for (const gi of hg.leds) {
          const g = licht.gruppen[gi]
          setze(gi, mische(c, g.nr === 0 ? GRUEN : BLAU, BERNSTEIN, R), (g.nr === 0 ? .18 : .22) * zH)
        }
        const fRost = mische(c, M === 'break' ? VIOLETT : BLAU, BERNSTEIN, R)
        for (const gi of hg.rost) setze(gi, fRost, .24 * zH)
        for (const gi of hg.bar) setze(gi, WARM, .18 * zH)
        if (R > .05) for (const gi of hg.dreiecke) setze(gi, BERNSTEIN, .16 * R * zH)
      }
    }
  },
  /**
   * Alle Köpfe zusammen werden höchstens alle 380 ms heller. Schwenken sie über die Tafel, gehen sie kurz aus, und zusammen mit der Kick wären das zwei Aufhellungen dicht hintereinander.
   * Was zu früh kommt, wartet und kommt dann weich. frei: auf der Eins des Drops und solange das Motiv klingt, gilt das Licht, wie es ist.
   */
  strahlruhe(z, B, dt, frei) {
    if (!B.length) return
    const HUB = .04, W = z.strahlwache ??= { t: 0, ab: -9, tief: 0, hoch: 0, aus: 0, oben: false }; let S = 0; for (const b of B) S += b.staerke; S /= B.length; W.t += dt
    if (frei) { Object.assign(W, { ab: W.t, tief: S, hoch: S, aus: S, oben: true }); return }
    let a = Math.min(S, W.aus + 6 * dt)
    if (!W.oben && a > W.tief + HUB) { if (W.t - W.ab >= .38) { W.oben = true; W.ab = W.t; W.hoch = a } else a = W.tief + HUB }
    if (W.oben) { W.hoch = Math.max(W.hoch, a); if (a < W.hoch - HUB) { W.oben = false; W.tief = a } } else W.tief = Math.min(W.tief, a)
    W.aus = a; if (S > 1e-6 && a < S) for (const b of B) b.staerke *= a / S
  },
  /** Farbe für Wörter, die im Raum aufleuchten. */
  neonfarbe(z) { return z.moment === 'drop' ? BERNSTEIN : z.rotAn > .5 ? ROT : BLAU },

  strahler(z, s, blau, violett, aus, w, dimm, dt, seit, D, o, G, W1, W2) {
    const M = z.moment, drop = M === 'drop', flut = drop || M === 'rollen', motiv = flut && s - z.letzteNote < 5, weg = w('strahlen_weg'), dazu = w('strahl'), f = z.fortschritt
    for (const k of z.koepfe) {
      const b = aus.strahler[k.nr], sg = k.links ? 1 : -1, hinten = k.r === 4; let d = hinten ? .30 + .25 * W2 : .34, h = hinten ? -.34 : -.62 - .10 * k.r, a = hinten ? violett + .8 * W2 : (blau + .35 * W1 + .25 * W2) * (.75 + .1 * k.r), tau = 1.6
      if (drop) { const [d0, h0, k0] = D.kopf(k.o, k.r), p = weich(seit / 1.6); d = .2 + (d0 - .2) * p; h = -.95 + (h0 + .95) * p; a = k0 * blau; tau = .06 }
      if (M === 'aufbau') { const p = weich(f); d *= 1 - p; h = h * (1 - p) - 1.35 * p; a *= 1 - .6 * p; tau = .8 }
      if (dazu && k.r === 3 && !flut) a += .7 * haeltAn(dazu, 8)
      if (motiv) { d = 0; h = hinten ? -.30 : -.40; a = drop ? .9 * huelle(seit, 3) : .08 }
      if (M === 'halt' || M === 'einlass' || M === 'gehen') a = 0; if (o >= 0) { d = hinten ? .25 : -.28; h = hinten ? ZU_UNS : -.30 - .10 * k.r; a = .9 * G.strahl }
      if (weg) a *= 1 - Math.min(1, weg.alt / 2) * huelle(Math.max(0, weg.alt - 12), 12); if (o < 0) a *= dimm
      k.dreh = naehert(k.dreh, d * sg, dt, tau); k.neig = naehert(k.neig, h + .015 * Math.sin(s * Math.PI / 48 + k.nr), dt, tau); k.an = naehert(k.an, a, dt, a > k.an ? (drop ? SOFORT : .16) : M === 'halt' ? .06 : .5); if (k.an < .001 && a === 0) k.an = 0
      const v = k.note && flut ? s - k.note.schlag : -1, ton = v >= 0 ? 1.1 * k.note.kraft * Math.min(1, v / .1) * huelle(Math.max(0, v - .12), 1.1) : 0
      b.dreh = k.dreh; b.neig = k.neig; b.kegel = hinten ? 5 : M === 'break' ? 2.6 : 3.2; b.ort = undefined; b.weich = hinten ? .95 : .55; b.schein = 1; b.farbe = k.farbe; b.staerke = k.an + ton * (o >= 0 ? .4 + .6 * G.strahl : 1)
    }
  }
}

// Vier blaue Deckenpaare. Die niedrigen violetten Köpfe unter dem Rost
// behalten die Noten. Keine Änderung an Lichtleistung oder Motorzustand.
function kabine(z, s, L) {
  const eins = z.moment === 'drop', t = s - z.seit
  if ((!eins && !(z.moment === 'rollen' && z.art === 'eigen')) || t < 0 || t >= 7 ||
      z.raum !== 'elise-indoor' || z.gipfel || z.gipfelAb >= 0 || z.frei || z.vier ||
      z.getragen || z.schlaglicht || z.ruht || L.saalZiel < .5 || L.inszenierung?.hauptbild ||
      z.zuege.grossAnteil > 0 || L.anlage?.lampe?.da || L.schlaglicht?.nach) return
  const satt = z.sanft ? .76 : 1
  for (const k of z.koepfe) {
    const b = L.aus.strahler[k.nr], ort = L.raum.strahler[k.nr].ort
    if (k.r > 3 || b.ort || !ort || !(b.staerke > 0)) continue
    const rang = z.dropweg?.nr === 2 || !eins ? 3 - k.r : k.r
    const u = t - .38 * rang
    if (!eins) {
      // Auf der eigenen Plattenphrase nur eine wandernde Verengung.
      // Weder Richtung noch Dropnummer übernehmen, kein zweiter Anriss.
      const zug = weich(u / 1.65) * (1 - weich((u - 1.65) / 3))
      b.kegel -= Math.min(Math.max(0, b.kegel - 2.6), .56 * satt) * zug
      continue
    }
    // Die Ausgangsachsen treffen sich über der Mittelachse der Dreiecke
    // zwei Meter vor dem Pult. Auf der Eins schon offen, dann seitwärts
    // auseinander. Die vorhandene Plattenrichtung kehrt die Folge um.
    const auf = weich(u / 1.65), an = 1 - weich((u - 2.4) / 3.4)
    if (!an) continue
    const achse = Math.atan2(-.46 - ort[0], ort[1] - 2)
    b.dreh += (achse * (1 - .78 * auf) - b.dreh) * an
    b.neig += (-.125 + .025 * k.r - b.neig) * an
    b.kegel += (3.2 + satt * (1.05 - .65 * auf) - b.kegel) * an
    b.weich += (.40 - b.weich) * an
    // Erneute Achsenprüfung nach der Bewegung wie in Zuege.male beim Drop.
    tafelfrei(b, ort, z.zuege.B.tafel, true)
  }
}
const haeltAn = (x, lang) => x.k * Math.min(1, x.alt / .5) * huelle(Math.max(0, x.alt - lang), 8)

function dach345(z,g,s){
 const e=z.elise287,r=e?.rahmen345
 if(z.moment!=='einlass'||e?.raum!=='elise-indoor'||!r||!(g.nr>=0&&g.nr<5))return 0
 const t=s-r.ab
 if(!(t>=0&&t<1.7))return 0
 const x=Math.min(1,t/.28),u=Math.max(0,(t-.28)/1.42)
 const a=x*x*(3-2*x),d=1-u*u*(3-2*u)
 const nr=r.nr<=4?r.nr:8-r.nr
 return ((r.vor[g.nr]||0)*(1-a)+(g.nr===nr?a:0))*d
}
function kranz345(z,s,licht,dimm){
 if(z.moment!=='einlass'||z.raum!=='elise-indoor'||!Number.isFinite(s)||
    z.vier||z.frei||z.gross||z.gipfel||z.getragen||z.schlaglicht||z.handschluss||
    licht.aus?.blendeHalten||licht.aus?.blitzBand||licht.aus?.blitz!=null||
    z.bogen==='handruhe'||z.wasserruhe||licht.drops?.e||licht.fort||
    !(dimm>=0&&dimm<=1))return
 const decke=z.handGruppen?.dreiecke,farb=z.eliseBogen?.basis,r=licht.roh
 if(!decke?.length||farb?.length!==5||!r||!licht.gruppen)return
 for(let j=0;j<decke.length;j++){
   const i=decke[j],g=licht.gruppen[i]
   if(g?.rolle!=='dreieck'||!(g.nr>=0&&g.nr<5)||!farb[g.nr]||i*3+2>=r.length)return
 }
 for(let j=0;j<decke.length;j++){
   const i=decke[j],g=licht.gruppen[i],k=i*3,c=farb[g.nr]
   const a=z.ruht?0:dach345(z,g,s)
   // Das Gold beginnt im Grün- und Blauanteil der warmen Mischfarbe.
   // Das Rot zieht weich nach, alle Kanten im gleichen Verhältnis.
   const x=Math.max(0,(a-.6)/.4)
   const grund=.0525+.0225*Math.min(1,a*2.6),rot=grund*c[0]
   r[k]=dimm*(rot+(.13-rot)*x*x*(3-2*x))
   r[k+1]=dimm*(grund*c[1]*(1-a)+.13*.44*a)
   r[k+2]=dimm*(grund*c[2]*(1-a)+.13*.115*a)
 }
}
