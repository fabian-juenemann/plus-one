/**
 * Lichtbuch Berghall. Eine Kathedrale aus Beton: hoch, kalt, streng. Man sieht immer nur einen Teil, und der hat eine harte Kante.
 * Alles, was wirkt, hängt an den Traversen. Wände und Stützen bekommen nur, was im Vorbeifallen abfällt.
 * Drei Farben: Stahlweiß bewegt sich und wird vom Spieler gemacht. Blau gehört der Bar hinter der Gitterwand und dem Stockwerk darüber, es steht. Warm scheint es aus dem Treppenhaus herauf und aus der Tür zur Sunrise. Rot gibt es nicht.
 * Buchstabe: Jeder Finger weckt sein eigenes äußeres Seitenfeld auf der Seite der Hand in kühler Tönung der laufenden Platte. Wort: eine Welle läuft unter den Traversen von hinten auf das Pult zu.
 * Fehlerfreie Zeile: Über der nächsten Traverse geht das Deckenlicht an und bleibt. Mit jeder sauberen Zeile sieht man ein Stück mehr, wie hoch die Halle ist. Aufbau und Drop nehmen es wieder weg.
 * Die Platte wählt einen Schwerpunkt für den Groove.
 * Der alte Rundgang bleibt unter ?licht=alt erhalten.
 * Der Groove wandert: 32 Schläge die Bar, dann die Seiten, dann das Gegenlicht hinter der Menge, dann das Treppenhaus. Darüber fahren die Abläufe aus zuege_berghall.js.
 * Der Drop rastet jedes Mal in einem andern Bild ein: Kathedrale (vier Reihen Lichtsäulen), Seitenschiffe, ein einziger Strich, alle Köpfe als Wand.
 * Gipfel (einmal je Raum): Es ist ganz schwarz. Auf der Eins steht hinter der Menge eine einzige Kante aus Licht, von der Traverse bis ins Erdgeschoss, davor alle als Schatten. Sonst nichts, acht Schläge lang.
 * Dann geht über einer Traverse nach der andern die Decke auf, und man sieht zum ersten Mal die ganze Höhe. Danach fallen die Lichtsäulen. Am Ende geht alles in umgekehrter Folge, die Kante zuletzt.
 */
import { huelle, klemm } from './licht.js'
import { Zuege } from './zuege.js'
import { ZUEGE_BERGHALL } from './zuege_berghall.js'
import { stahllicht } from './stahl.js'

const STAHL = [.78, .89, 1], WEISS = [.95, .975, 1], BLAU = [.09, .30, 1], WARM = [1, .56, .22], KALKLICHT = [1, .82, .56], ARBEIT = [1, .97, .92]
const SOFORT = 1e-6 // Im Drop steht jeder Wert nach einem einzigen Rechenschritt, sonst zählt das Nachlaufen als zweiter Blitz
const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
const ZU_UNS = -.17, STEIL = -1.35
// Finger auf Seitenfeld je Hand: 0/9 ganz tief (rand_4), 1/8 tief (rand_3),
// 2/7 Mitte (rand_2), 3/6 vorn (rand_1), 4/5 Daumen vorn (rand_1, weicher).
const FINGER_FELD = [3, 2, 1, 0, 0, 0, 0, 1, 2, 3]
const FINGER_KRAFT = [1, 1, 1, 1, .82, .82, 1, 1, 1, 1]
// Zielhelligkeit je Seitenfeld nach anlage.js (vorn bis hinten).
const RAND_ZIEL = [.19, .185, .18, .175]

/** Je Moment: [Bar, Seiten, Decke, Gegenlicht, Treppe, Treppenhaus, Reihen, Köpfe, Anlage, Tafel, Dunst] */
// Vor der ersten Eins bleiben Bar und Treppe unten.
// Pult, Tafel, Wörter und verdiente Decke laufen weiter.
const TUER = [.085, .006, 0, 0, .018, .065, 0, 0, .03, .34, .50]
const BILD = {
  einlass: [.10, 0, 0, 0, 0, .12, 0, 0, 0, .06, .5], ankommen: [.60, .06, .04, 0, .20, .40, 0, .25, .03, .34, .42], groove: [.55, .06, 0, .08, .10, .30, 0, .55, .04, .34, .46], klein: [.45, .03, 0, .04, .10, .30, 0, .30, .02, .30, .46],
  break: [.16, 0, .05, 0, .05, .60, 0, .12, 0, .20, .72], aufbau: [.10, .12, 0, .08, .05, .20, 0, .45, 0, .30, .66], halt: [0, 0, 0, 0, 0, 0, 0, 0, 0, .02, .80],
  drop: [.03, 1.8, .05, .25, 0, .03, 3.2, 1.6, .10, .30, .74], rollen: [.25, .30, .04, .20, .10, .20, .50, .85, .08, .30, .58], uebergang: [.55, .08, .03, .08, .20, .30, 0, .35, .04, .34, .50],
  gehen: [.35, 0, .05, 0, .25, .4, 0, 0, .05, .3, .4], ausklang: [.50, .05, .05, 0, .20, .6, 0, .15, 0, .24, .5]
}
/**
 * Die Bilder, in denen der Drop einrastet. Faktoren auf Reihen, Seiten, Decke, Gegenlicht, Linie. kopf(o, r): [zur Mitte gedreht, Neigung, Stärke].
 * folge: welche Traverse auf welchem Schlag zuschlägt (0 vorn bis 3 hinten, 9 alle, l und r nur eine Seite). Dazwischen ist es schwarz: harte schmale Kegel statt gleichmäßiger Helligkeit.
 */
export const DROPBILD = [
  { name: 'Kathedrale', folge: [9, 0, 1, 2, 9, 3, 2, 1], reihe: 1.5, rand: 1.7, decke: 1, gegen: 0, linie: 0, kopf: () => [0, STEIL, 1] },
  { name: 'Seitenschiffe', folge: [9, 'r', 'l', 'r', 9, 'l', 'r', 'l'], reihe: .3, rand: 2.4, decke: 1, gegen: 0, linie: 0, kopf: () => [0, STEIL, .8] },
  { name: 'Ein Strich', reihe: 0, rand: 0, decke: 0, gegen: 1.6, linie: 1.3, kopf: () => [0, STEIL, 0] },
  { name: 'Wand', folge: [9, 3, 9, 3, 9, 3, 9, 3], reihe: .8, rand: .8, decke: 0, gegen: .3, linie: 0, kopf: (o, r) => [0, r === 0 ? -.42 : ZU_UNS, 1.25] }
]
export const STILL = 8, ZURUECK = 96, ZU = 132 // Schläge nach dem Gipfel-Drop: so lange steht die Kante allein, ab dann geht alles rückwärts, und dann ist es vorbei
/** Wie hell eine Lampe im Drop gerade ist, seit Schläge nach der Eins. Jeder Schlag ein Treffer, danach schwarz. Ab dem 16. Schlag wird es ruhiger und bleibt etwas stehen. */
export function treffer(D, seit, nr, seite) {
  if (!D.folge) return 1
  const b = Math.floor(seit), wer = D.folge[b % 8], an = wer === 9 || wer === nr || wer === seite, lang = b === 0 ? 1.9 : .95, h = an ? huelle(seit - b, lang) : 0
  return h + (.42 - h) * weich((seit - 16) / 8)
}
/** Der Gipfel, o Schläge nach der Eins. q: Tiefe von 0 (vorderste Traverse) bis 1. Steigt von der Eins an nur noch, bis ZURUECK. */
export function gipfel(o, q = 0) {
  if (o < 0 || o > ZU + 6) return { da: 0, kante: 0, decke: 0, reihe: 0 }
  const ab = o - ZURUECK, zu = d => 1 - weich((ab - d) / 5)
  return { da: 1 - weich((o - ZU) / 6), kante: 1 - weich((o - ZU + 8) / 6), decke: weich((o - STILL - q * 9) / 3) * zu(12 + (1 - q) * 10), reihe: weich((o - 24 - (1 - q) * 4) / 1.5) * zu((1 - q) * 6) }
}
const wache = () => ({ t: 0, ab: -9, tief: 0, hoch: 0, aus: 0, oben: false })
/** Hält einen Wert so, dass er höchstens alle 380 ms heller wird. Was zu früh kommt, wartet. W: Gedächtnis, frei: Der Wert gilt, wie er ist. */
export function bremse(W, S, dt, frei) {
  const HUB = .04; W.t += dt; if (frei) { Object.assign(W, { ab: W.t, tief: S, hoch: S, aus: S, oben: true }); return S }
  let a = Math.min(S, W.aus + 6 * dt)
  if (!W.oben && a > W.tief + HUB) { if (W.t - W.ab >= .38) { W.oben = true; W.ab = W.t; W.hoch = a } else a = W.tief + HUB }
  if (W.oben) { W.hoch = Math.max(W.hoch, a); if (a < W.hoch - HUB) { W.oben = false; W.tief = a } } else W.tief = Math.min(W.tief, a)
  return W.aus = a
}
/** Welche gerechnete Lampengruppe welche Rolle spielt. flaeche: Anteil am Bildlicht, für den Blitzschutz. Höchstens 30 graue Gruppen, mehr zeigt die Engine nicht zugleich. */
const ROLLEN = [
  ...[1, 2, 3, 4].flatMap(n => [[new RegExp(`^reihe_${n}`), { rolle: 'reihe', tiefe: (n - 1) / 3, flaeche: .12 }], [new RegExp(`^decke_${n}`), { rolle: 'decke', nr: n - 1, tiefe: (n - 1) / 3, flaeche: .10 }],
    [new RegExp(`^rand_links_${n}`), { rolle: 'rand', seite: 'l', tiefe: (n - 1) / 3, flaeche: .03 }], [new RegExp(`^rand_rechts_${n}`), { rolle: 'rand', seite: 'r', tiefe: (n - 1) / 3, flaeche: .03 }]]),
  [/^kante/, { rolle: 'kante', flaeche: .40 }], [/^gegen_hoch/, { rolle: 'gegen', flaeche: .24 }], [/^linie/, { rolle: 'linie', flaeche: .12 }], [/^vollweiss/, { rolle: 'voll', flaeche: .60 }], [/^arbeit/, { rolle: 'arbeit', flaeche: .55, traege: true }],
  [/^bar/, { rolle: 'bar', seite: 'l', flaeche: .10, traege: true }], [/^fassade/, { rolle: 'fassade', seite: 'l', flaeche: .08, traege: true }], [/^nischen/, { rolle: 'nischen', seite: 'l', flaeche: .05, traege: true }],
  [/^oben/, { rolle: 'oben', seite: 'r', flaeche: .03, traege: true }], [/^unten/, { rolle: 'unten', seite: 'r', flaeche: .12, traege: true }], [/^treppe/, { rolle: 'treppe', seite: 'r', flaeche: .06 }],
  [/^boxen/, { rolle: 'box', flaeche: .16 }],
  [/^notausgang/, { rolle: 'not', flaeche: .03, traege: true }], [/^pultlicht/, { rolle: 'pult', flaeche: .03 }], [/^bildschirm/, { rolle: 'bildschirm', flaeche: .02 }], [/^tafel/, { rolle: 'tafel', flaeche: .09 }]
]

export const berghall = {
  rollen: ROLLEN,
  drops: { eigen: .5, zuerst: true }, // der erste und dann jeder zweite Drop gehören ganz den Bildern hier unten, die übrigen den gemeinsamen Formen (drops.js), auch der Weißen Salve
  beginne(z, licht) {
    z.mischung = (BILD[z.moment] ?? BILD.ankommen).slice(); z.mal = 0; z.gipfelAb = -1; z.wandern = 0; z.blende = undefined; z.gross = 0; z.letzteNote = -1e9; z.worte = []; z.himmelteil = [0, 0, 0, 0]; z.sauber = 0; z.strahlwache = undefined; z.randwache = []
    z.einlassRand = new Float32Array(4)
    licht.stahlTor ??= stahllicht(licht)
    licht.stahlTor.neu()
    // Zwei reale Seitenfelder, mit den endgültigen Werten der Szene.
    // Links und rechts liegen die äußeren Plätze bei x / Tiefe = ±0,41.
    const feld = ['l', 'r'].map(seite =>
      licht.gruppen.findIndex(g => g.rolle === 'rand' && g.seite === seite && g.tiefe === 0))
    z.streiflichtEinlass = (m, L, w, decke, steht) => {
      if (z.moment !== 'einlass' || !(decke > 0) || !Number.isFinite(decke)) return
      const t = steht ?? m.tiefe
      if (!(t > 0 && t < 5.85)) return
      const seite = m.x > 0 ? 1 : 0, i = feld[seite], griff = z.einlassRand[seite * 2]
      if (i < 0 || !(griff > 0)) return
      const o = 3 * i, spitze = Math.max(w[o], w[o + 1], w[o + 2])
      if (!(spitze > 1e-5) || !Number.isFinite(spitze)) return
      const x = Math.abs(m.x) / t
      const ort = weich((x - .16) / .20) * (1 - weich((x - .47) / .21)) * (1 - weich((t - 4.5) / 1.35))
      if (!(ort > 0)) return
      // Auf der schon warmen Treppenseite etwas mehr vom Rand. Kein
      // Direktlicht auf Gesichter. Bei heller Schulter bleibt es aus.
      const rest = 1 - weich((Math.max(L[20], L[21], L[22]) / decke - .48) / .58)
      const k = ort * rest * decke * Math.min(.18 * griff / spitze, seite ? 3.25 : 2.8)
      for (let c = 0; c < 3; c++) {
        const v = k * Math.max(0, w[o + c])
        L[20 + c] += v
        L[8 + c] += .48 * v
        L[(seite ? 0 : 4) + c] += .45 * v
      }
    }
    z.handSpur = new Float32Array(8); z.handZiel = new Float32Array(8); z.handFarbe = [STAHL.slice(), STAHL.slice()]
    z.koepfe = (licht.raum.strahler ?? []).map((o, i) => { const [x, y] = o.ort ?? [0, 8]; return { nr: i, links: x < 0, o: klemm((Math.abs(x) - 1.9) / 3.7), r: y < 14.5 ? 0 : Math.abs(x) > 3 && Math.abs(x) < 4.4 && y < 18.5 ? 1 : 2, dreh: 0, neig: STEIL, an: 0, note: null, farbe: STAHL.slice() } })
    z.leiter = z.koepfe.slice().sort((a, b) => (licht.raum.strahler[a.nr].ort?.[0] ?? 0) - (licht.raum.strahler[b.nr].ort?.[0] ?? 0) || a.r - b.r).map(k => k.nr) // alle Köpfe von links nach rechts: die Tonleiter
    Object.assign(z, { stahl: STAHL, warm: WARM, barton: BLAU, kalklicht: KALKLICHT }); z.zuege = new Zuege(licht, ZUEGE_BERGHALL)
    if (!licht.berghallHoert) { licht.berghallHoert = true; licht.bus.hoere('zeile', e => { if (licht.buch === this && e.sauber) licht.zustand.sauber = Math.min(4, licht.zustand.sauber + 1) }) }
  },
  moment(z, e, licht) {
    if (e.nach === 'einlass' || e.von === 'einlass') z.einlassRand.fill(0)
    if (e.nach !== 'einlass') licht?.stahlTor?.ende()
    if (e.nach === 'drop') {
      if (licht.anlage?.partitur) licht.anlage.partitur.vomGang = !!e.neuerRaum
      // Im Aufbau ist schon entschieden, wem die Eins gehört. Der Gipfel hat sein eigenes Bild.
      if (!e.gipfel && (!licht.zaehler || licht.drops.frei)) z.mal++
      z.gipfelAb = e.gipfel ? e.schlag : -1
    } else if (e.nach !== 'rollen') z.gipfelAb = -1
    if (e.nach === 'aufbau' || e.nach === 'drop') z.sauber = 0
  },
  schild(z, e) { z.worte.push(e.schlag); if (z.worte.length > 3) z.worte.shift() },
  /** Das Motiv des Spielers: Jeder Ton hat seinen eigenen Strahl, tief ganz links, hoch ganz rechts. */
  motiv(z, n, licht) {
    const L = z.leiter, eng = .38 * (licht.uhr.bpmBei?.(n.schlag) ?? 134) / 60; if (!L.length) return
    const da = i => L[i] != null && !(z.koepfe[L[i]].note && n.schlag - z.koepfe[L[i]].note.schlag < eng), i = Math.min(L.length - 1, Math.round(klemm(n.stufe / 9) * (L.length - 1))), j = [i, i + 1, i - 1].find(da); z.letzteNote = n.schlag; if (j != null) z.koepfe[L[j]].note = n
  },

  bild(z, s, setze, licht, t, dt) {
    const P = licht.anlage?.partitur
    const tuer = P?.tuer
    if (tuer && !P.tuerOffen) {
      P.tuerOffen = true
      // Nach einem erneuten Laden mitten im Ankommen
      // enthält das Buch schon die helle Mischung.
      if (z.mischung[0] > .15) z.mischung = TUER.slice()
    }
    const M = z.moment, f = z.fortschritt, drop = M === 'drop', flut = drop || M === 'rollen', ziel = tuer ? TUER : BILD[M] ?? BILD.groove, m = z.mischung, tempo = drop ? SOFORT : M === 'halt' ? .05 : M === 'break' ? 1.4 : M === 'ausklang' ? 2.5 : .9
    for (let i = 0; i < m.length; i++) m[i] = naehert(m[i], ziel[i], dt, tempo)
    const [bar, sei, dec, geg, tre, haus, rei, str, box, taf, dun] = m, seit = Math.max(0, s - z.letzterDrop), n = z.nacht
    const w = name => { const x = z.wirkung.get(name); return x && s >= x.schlag ? { alt: s - x.schlag, k: x.staerke } : null }, haelt = (x, lang) => x && M !== 'halt' ? x.k * Math.min(1, x.alt / .5) * huelle(Math.max(0, x.alt - lang), 8) : 0
    const T = z.tausch ?? { ab: -99, schlag: -99 }, luft = s >= T.ab && s < T.schlag ? 1 - .7 * weich((s - T.ab) / 1.5) : 1, neu = s - T.schlag, streif = q => { const x = neu - q * 4; return neu < 0 || neu > 24 || x < -1 ? 0 : x < 0 ? weich(1 + x) : huelle(x, 4) } // Neue Platte: Ein Streifen läuft vom Pult in die Tiefe
    const o = z.gipfelAb >= 0 ? Math.max(0, s - z.gipfelAb) : -1, G = gipfel(o); z.gross = G.da; const lampen = 1 - G.da // im Gipfel gehört das Bild der Kante, alles andere ist aus
    const dimm = (flut ? 1 : 1 - .85 * haelt(w('dunkel'), 5)) * luft * lampen, hellW = haelt(w('hell'), 6) + haelt(w('weiss'), 6), blauW = haelt(w('blau'), 8), hoch = haelt(w('blick'), 6), ende = M === 'ausklang' ? klemm((s - z.seit) / 48) : 0
    const D = DROPBILD[Math.max(0, z.mal - 1) % DROPBILD.length], stoss = q => o < 0 && flut && seit < 24 ? huelle(Math.max(0, seit - q * 2), 10) : 0, form = name => drop ? D[name] : 1
    // Mit Platte bleibt ein Bereich der Halle vorn.
    // Vier ruhige Bilder, je 32 Schläge, weich ineinander, nach der Uhr und nicht nach dem Moment
    z.wandern = naehert(z.wandern, { groove: 1, uebergang: .8, klein: .5, ankommen: .5 }[M] ?? 0, dt, drop ? SOFORT : M === 'halt' ? .05 : 1.4)
    const lage = P?.leise ? P.platte.ort : null
    const uhr4 = (s / 32 % 4 + 4) % 4, bei = k => {
      if (tuer) return 0
      if (lage !== null) return z.wandern * (lage === k - .5 ? .68 : .10)
      const x = Math.abs((uhr4 - k + 6) % 4 - 2)
      return z.wandern * weich((.68 - x) / .36)
    }, W0 = bei(.5), W1 = bei(1.5), W2 = bei(2.5), W3 = bei(3.5)
    for (let i = 0; i < 4; i++) z.himmelteil[i] = naehert(z.himmelteil[i], i < z.sauber && !flut && M !== 'halt' ? 1 : 0, dt, drop ? SOFORT : M === 'halt' ? .08 : 1.6) // verdient: je fehlerfreier Zeile ein Stück Decke mehr
    const wort = q => { let h = 0; for (const x of z.worte) { const a = s - x - q; if (a > 0) h = Math.max(h, weich(a / .4) * huelle(Math.max(0, a - .6), 2.4)) } return h }, ruhe = M === 'halt' ? 0 : 1

    // Fingerantwort je Seite und Seitenfeld: ohne Übersprechen zwischen den Feldern,
    // damit randruhe andere Finger nicht blockiert. Bar und Treppe bleiben still.
    const spur = z.handSpur ??= new Float32Array(8), hz = z.handZiel ??= new Float32Array(8)
    const hf = z.handFarbe ??= [STAHL.slice(), STAHL.slice()]
    const handMoment = M === 'halt' || M === 'einlass' || M === 'gehen' || M === 'ausklang' ? 0
      : M === 'aufbau' ? (z.handlicht ? 0 : .78 * (1 - .35 * f))
      : M === 'break' ? .55
      : M === 'klein' ? .85
      : flut ? (seit >= 8 ? .55 * weich((seit - 8) / 4) : 0)
      : tuer ? .80 : 1
    const schritt = Math.min(Math.max(dt, 0), .1)
    hz.fill(0)
    if (handMoment <= 0) {
      if (M === 'halt' || M === 'einlass') spur.fill(0)
    } else if (z.finger) {
      let neuL = -99, neuR = -99
      for (let fi = 0; fi < 10; fi++) {
        const fs = z.finger[fi]
        if (fi < 5) { if (fs > neuL) neuL = fs } else { if (fs > neuR) neuR = fs }
        const alt = s - fs
        if (alt >= 0 && alt < 12) {
          const idx = (fi < 5 ? 0 : 4) + FINGER_FELD[fi], v = huelle(alt, 2.2) * FINGER_KRAFT[fi]
          if (v > hz[idx]) hz[idx] = v
        }
      }
      if (z.hand.l > neuL + 1e-4) { const alt = s - z.hand.l; if (alt >= 0 && alt < 12) hz[1] = Math.max(hz[1], huelle(alt, 2.2)) }
      if (z.hand.r > neuR + 1e-4) { const alt = s - z.hand.r; if (alt >= 0 && alt < 12) hz[5] = Math.max(hz[5], huelle(alt, 2.2)) }
    }
    for (let j = 0; j < 8; j++) {
      const zielJ = hz[j]
      spur[j] = schritt > 0 ? naehert(spur[j], zielJ, schritt, zielJ > spur[j] ? .055 : .16) : zielJ
      if (spur[j] < 1e-4 && zielJ === 0) spur[j] = 0
    }
    const sumL = spur[0] + spur[1] + spur[2] + spur[3], sumR = spur[4] + spur[5] + spur[6] + spur[7]
    const druckL = sumL > 1 ? 1 / (1 + .55 * (sumL - 1)) : 1, druckR = sumR > 1 ? 1 / (1 + .55 * (sumR - 1)) : 1
    const abendRuhe = 1 - (licht.anlage?.abend?.bild?.weg ?? 0)
    const anlAktiv = !!(licht.anlage?.an && licht.anlage.B)
    const grund = licht.anlage?.grund ?? 1, wach = licht.anlage?.wach ?? 0
    const randMal = anlAktiv ? Math.max(.35, grund + (1 - grund) * wach) : 1
    const handKraft = handMoment * (licht.voll ? 1 : .85) * abendRuhe * dimm
    const pal = licht.anlage?.palette
    for (let seite = 0; seite < 2; seite++) {
      const dst = hf[seite], ton = pal?.[seite]
      for (let c = 0; c < 3; c++) dst[c] = ton ? STAHL[c] + (ton[c] - STAHL[c]) * .35 : STAHL[c]
    }
    const frischBox = handKraft > 0 && ((s - z.hand.l >= 0 && s - z.hand.l < 4) || (s - z.hand.r >= 0 && s - z.hand.r < 4))

    for (let i = 0; i < licht.gruppen.length; i++) {
      const g = licht.gruppen[i], q = g.tiefe ?? 0; let a
      switch (g.rolle) {
        case 'kante': setze(i, WEISS, 6 * G.kante * (.98 + .02 * huelle(s - Math.floor(s), .9))); break
        case 'reihe': a = rei * form('reihe'); if (drop) a *= treffer(D, seit, Math.round(q * 3)); setze(i, WEISS, (a + .5 * streif(q) + hellW * .3 + .16 * wort(1.2 * (1 - q)) * (flut ? 0 : ruhe)) * dimm + .85 * gipfel(o, q).reihe); break
        case 'rand': {
          a = sei * form('rand') * (drop ? treffer(D, seit, Math.round(q * 3), g.seite) : 1) + .45 * W1 * (.6 + .4 * q)
          if (M === 'aufbau') a *= 1 - weich((f - .45) / .5)
          setze(i, STAHL, (a + .4 * streif(q) + .20 * wort(1.2 * (1 - q)) * (flut ? 0 : ruhe)) * dimm + .85 * gipfel(o, q).reihe)
          break
        }
        case 'decke': a = dec * form('decke') * (drop ? .4 + .6 * stoss(1) : 1) + .22 * z.himmelteil[g.nr] + hoch * .5 + .05 * W2; setze(i, STAHL, a * (M === 'aufbau' ? 1 - weich(f * 1.5) : 1) * dimm + .75 * gipfel(o, q).decke); break
        case 'gegen': a = geg * form('gegen') * (drop ? .45 + .55 * stoss(1) : 1) + .50 * W2; if (M === 'aufbau') a = .08 + .35 * weich((f - .5) / .5); setze(i, STAHL, a * dimm); break
        case 'linie': a = drop ? D.linie : M === 'break' ? .10 : 0; if (M === 'aufbau') a = .5 * weich((f - .6) / .35); setze(i, WEISS, (a + haelt(w('strahl'), 12) * .5) * dimm); break
        case 'voll': a = o >= 0 || !drop ? 0 : .10 * huelle(seit, 1); // die Gruppe hellt alles gleich auf, darum nur ein Hauch auf der Eins
          setze(i, WEISS, a + hellW * .14 * dimm); break
        case 'bar': setze(i, BLAU, (bar + .55 * W0 + blauW * .5) * (.9 + .1 * Math.sin(s * Math.PI / 32)) * (1 - (M === 'aufbau' ? .9 * weich(f * 1.4) : 0)) * luft * lampen); break
        case 'fassade': setze(i, KALKLICHT, (.55 * bar + .35 * W0) * (1 - (M === 'aufbau' ? .9 * weich(f * 1.4) : 0)) * luft * lampen); break
        case 'nischen': setze(i, BLAU, (.8 * bar + .25 * W0 + .30 * W2 + blauW * .5) * (M === 'aufbau' ? 1 - weich(f) : 1) * luft * lampen); break
        case 'oben': setze(i, WARM, ((M === 'halt' || drop ? 0 : M === 'break' ? .40 : tuer ? .045 : .25) + .25 * W3) * lampen * luft); break
        case 'unten': setze(i, WARM, (haus + .45 * W3) * (M === 'aufbau' ? 1 - weich(f * 1.3) : 1) * dimm); break
        case 'treppe': setze(i, STAHL, (tre + .14 * W3) * dimm * (M === 'aufbau' ? 1 - weich(f * 1.5) : 1)); break
        case 'arbeit': setze(i, ARBEIT, M === 'ankommen' && !tuer ? .30 * huelle(Math.max(0, s - z.seit - 8), 40) * (n < .1 ? 1 : 0) : 0); break
        case 'box': {
          a = box * (.7 + .3 * huelle(s - Math.floor(s), .9) * z.druck)
          const basis = a * dimm
          setze(i, STAHL, basis < .002 && frischBox ? .002 : basis)
          break
        }
        case 'not': setze(i, WEISS, drop ? .5 : .75); break
        case 'pult': setze(i, WARM, (1.3 + .5 * n) * (M === 'halt' ? .3 : M === 'einlass' ? .25 : tuer ? .46 : 1) * (1 - .7 * G.da * (1 - gipfel(o).decke))); break
        case 'bildschirm': setze(i, WEISS, .5); break
        case 'tafel': a = M === 'einlass' ? .05 + .12 * f : taf * (1 - .9 * G.da * (1 - gipfel(o).decke)) + (M === 'aufbau' ? .22 * f : 0) + .08 * huelle(Math.min(s - z.hand.l, s - z.hand.r), .6) * ruhe; setze(i, WEISS, a); break
      }
    }
    const dunst = tuer ? .46 + .22 * P.licht : dun
    const aus = licht.aus, x = w('nebel'); aus.nebel = klemm(dunst + .16 * G.da + (x ? .4 * x.k * Math.min(1, x.alt / 6) * huelle(Math.max(0, x.alt - 8), 40) : 0)); aus.kugel.an = 0
    const da = drop ? treffer(D, seit, 0) * .8 + treffer(D, seit, 3) * .35 : 0; z.hinterlicht = { mal: 1 - G.da * (1 - .04 - .2 * gipfel(o).reihe), dazu: o < 0 ? (D.folge ? .30 * Math.min(1, da) : .10) * (drop ? 1 : 0) : 0 }
    const blende = o >= 0 ? 1 : M === 'aufbau' ? 1 - .35 * f : M === 'break' ? 1 : M === 'halt' ? .22 : drop ? 1.2 : M === 'rollen' ? 1.15 : M === 'ausklang' ? 1.05 - .4 * ende : .88 + .08 * z.wandern
    z.blende = naehert(z.blende ?? blende, blende, dt, drop ? SOFORT : M === 'halt' ? .12 : .9); aus.belichtung = z.blende
    const biss = drop ? 1 : { rollen: .6, break: -.25, aufbau: 0, halt: 0 }[M] ?? .15; z.biss = naehert(z.biss ?? 0, biss, dt, drop ? SOFORT : 1.6); aus.biss = z.biss
    this.strahler(z, s, str, aus, w, dimm, dt, seit, D, o); z.zuege.male(z, s, dt, dimm)
    // Fingerantwort nach zuege.male, damit Abläufe der Halle die Seitenfelder nicht wegdimmen,
    // aber vor randruhe, damit jedes Randlicht unter der 3-Hz-Grenze bleibt.
    if (handKraft > 0) {
      for (let i = 0; i < licht.gruppen.length; i++) {
        const g = licht.gruppen[i]
        if (g.rolle !== 'rand') continue
        const links = g.seite === 'l', feld = klemm(Math.round((g.tiefe ?? 0) * 3), 0, 3)
        const hSpur = spur[(links ? 0 : 4) + feld] * (links ? druckL : druckR)
        const hWert = handKraft * hSpur * RAND_ZIEL[feld] / randMal
        if (hWert > 1e-5) setze(i, hf[links ? 0 : 1], hWert)
      }
    }
    // Beim Einlass fällt Licht in Plattenfarbe von der ersten Traverse.
    // Die zweite nimmt den Reflex langsamer auf. Keine Köpfe oder Boxen.
    if (M === 'einlass') {
      z.hinterlicht.streiflichtEinlass = z.streiflichtEinlass
      const pegel = z.einlassRand, mal = (licht.voll ? 1 : .72) * abendRuhe * dimm
      const filter = P?.platte && P.farben && licht.anlage.lampen
      const felder = filter || licht.gruppen
      for (let k = 0; k < felder.length; k++) {
        const i = filter ? filter[k].i : k, g = licht.gruppen[i]
        if (g.rolle !== 'rand' || !(g.tiefe <= 1 / 3)) continue
        const seite = g.seite === 'l' ? 0 : 1, nah = g.tiefe === 0
        const j = 2 * seite + (nah ? 0 : 1)
        const griff = z.hand[g.seite], alt = s - griff
        // Etwas länger halten als ein Griff bei 300/min. Neuer Griff
        // hebt den Pegel aus dem aktuellen Stand und addiert nichts.
        const ziel = griff >= z.seit && alt >= 0 && alt < .54 ? 1 : 0
        const tau = ziel ? (nah ? .055 : .19) : (nah ? .115 : .20)
        const v = naehert(pegel[j], ziel, schritt, tau)
        pegel[j] = v < .001 && !ziel ? 0 : v
        const hub = pegel[j] * (nah ? .086 : .028) * mal
        if (!(hub > 0)) continue
        const o = 3 * i, r = licht.roh
        const rest = 1 - weich(Math.max(r[o], r[o + 1], r[o + 2]) / .16)
        // Plattenbild.toene erhält die Leuchtdichte. Stahl vor einem
        // blauen Filter würde dessen Spitzenkanal überhöhen.
        const spurton = tuer && P.platte.warm >= 0 ? (seite ? P.platte.warm : 1 - P.platte.warm) : seite
        const ton = filter ? P.farben(filter[k])[spurton] : hf[seite]
        setze(i, ton, hub * rest / Math.max(1, ton[0], ton[1], ton[2]))
      }
    }
    this.randruhe(z, licht, dt, drop && seit < 1); this.strahlruhe(z, aus.strahler, dt, drop && seit < 1 || s - z.letzteNote < 5)
  },
  /**
   * Alle Köpfe zusammen werden höchstens alle 380 ms heller. Schwenken sie über die Tafel, gehen sie kurz aus, und zusammen mit der Kick wären das zwei Aufhellungen dicht hintereinander.
   * Was zu früh kommt, wartet und kommt dann weich. frei: auf der Eins des Drops und solange das Motiv klingt, gilt das Licht, wie es ist.
   */
  strahlruhe(z, B, dt, frei) {
    if (!B.length) return
    let S = 0; for (const b of B) S += b.staerke; S /= B.length; const a = bremse(z.strahlwache ??= wache(), S, dt, frei); if (S > 1e-6 && a < S) for (const b of B) b.staerke *= a / S
  },
  /** Jedes Randlicht für sich: Hand, Wort, Ablauf und Kick zusammen kamen sonst auf fast vier Aufhellungen je Sekunde. */
  randruhe(z, licht, dt, frei) {
    const R = licht.roh; for (let i = 0; i < licht.gruppen.length; i++) {
      if (licht.gruppen[i].rolle !== 'rand') continue
      const o = i * 3, S = R[o] * .2126 + R[o + 1] * .7152 + R[o + 2] * .0722, a = bremse(z.randwache[i] ??= wache(), S, dt, frei); if (S > 1e-6 && a < S) for (let c = 0; c < 3; c++) R[o + c] *= a / S
    }
  },
  /** Licht von hinten oben auf die Menge: mal wirkt auf das, was der Raum hergibt, dazu kommt obendrauf. Im Gipfel sind alle Schatten vor der Kante. Im Drop trifft jeder Schlag die Schultern. */
  gegenlicht: z => z.hinterlicht ?? null,
  /** Farbe für Wörter auf den Schallplatten. */
  neonfarbe(z) { return z.moment === 'drop' ? WEISS : STAHL },

  strahler(z, s, staerke, aus, w, dimm, dt, seit, D, o) {
    const M = z.moment, drop = M === 'drop', flut = drop || M === 'rollen', motiv = flut && s - z.letzteNote < 5, weg = w('strahlen_weg'), f = z.fortschritt, frei = 1 - z.gross * (1 - .6 * gipfel(o).reihe)
    for (const k of z.koepfe) {
      const b = aus.strahler[k.nr], sg = k.links ? 1 : -1; let d = 0, h = k.r === 0 ? STEIL : k.r === 1 ? -.55 : ZU_UNS - .05, a = k.r === 0 ? .6 : k.r === 2 ? .35 : .15, tau = 1.6
      if (drop) { const [d0, h0, k0] = D.kopf(k.o, k.r), p = weich(seit / 1.6); d = d0 * p; h = STEIL + (h0 - STEIL) * p; a = k0 * treffer(D, seit, k.r === 0 ? 0 : 3); tau = .06 } else if (M === 'rollen') a = .7
      if (M === 'aufbau') { const p = weich(f); h = h * (1 - p) + STEIL * p; a *= 1 - .6 * p; tau = .8 }
      if (motiv) { d = 0; h = k.r === 0 ? -.45 : ZU_UNS; a = drop ? .9 * huelle(seit, 3) : .08 }
      if (M === 'halt' || M === 'einlass' || M === 'gehen') a = 0; if (o >= 0) { d = 0; h = STEIL }
      if (weg) a *= 1 - Math.min(1, weg.alt / 2) * huelle(Math.max(0, weg.alt - 12), 12); a *= flut ? frei : dimm
      k.dreh = naehert(k.dreh, d * sg, dt, tau); k.neig = naehert(k.neig, h + .015 * Math.sin(s * Math.PI / 48 + k.nr), dt, tau); k.an = naehert(k.an, a * staerke, dt, a * staerke > k.an ? (drop ? SOFORT : .16) : M === 'halt' || drop ? .06 : .5); if (k.an < .001 && a === 0) k.an = 0
      const v = k.note && flut ? s - k.note.schlag : -1, ton = v >= 0 ? 1.1 * k.note.kraft * Math.min(1, v / .1) * huelle(Math.max(0, v - .12), 1.1) : 0
      b.dreh = k.dreh; b.neig = k.neig; b.kegel = drop ? 2.2 : M === 'break' ? 2.4 : 3; b.ort = undefined; b.weich = .45; b.schein = 1; b.farbe = k.farbe; b.staerke = k.an + ton * frei
    }
  }
}
