/**
 * Lichtbuch Elise Yard. Zwei Reihen Seecontainer, eine blühende Kastanie, ein Ahorn, Dielen, darüber ein klares Dach. Hier ist die Sonne die größte Lampe.
 * Über allem steht die Tageszeit (tageszeit.js): In der langen Nacht läuft der Hof vom Nachmittag bis 22 Uhr. Wer nur ihn spielt, erlebt den ganzen Bogen bis ins Morgengrauen.
 * Über dem Dach ziehen Wolken im Wind. Auf den Drop antworten die Röhren und die Lampen.
 * Mit der Dämmerung kommen die Lampen. Zuerst die orangen Röhren in den Containern, sie sind das Zuhause dieses Hofs und stehen immer ruhig. Dann die alten Blechlampen, dann Farbe im Laub und auf den Containern.
 * Der Groove wandert nachts: je 32 Schläge Röhren, Laub, Container, Köpfe. Darüber fahren die Abläufe aus elise-yard-zuege.js.
 * Buchstabe: Jeder Finger weckt seinen Platz nach Seite und Tiefe auf Containerwänden, Laub, Dachreihen und weichen Köpfen (auch bei Tag gedämpft sichtbar, bei 300/min weich verdichtet). Wort: Ein Licht läuft durch die drei Reihen vom Pult nach hinten, die Blätter rascheln, nach zwei sauberen Zeilen am Abend antworten die beiden Bäume nacheinander. Fehlerfreie Zeile: ein Container mehr bleibt warm erleuchtet.
 * Der Drop rastet jedes Mal in einem andern Bild ein: Blätterdach, Containerwände, Strahlen, Alles golden.
 * Gipfel (einmal je Raum): Nur die beiden Bäume glühen von innen. Dann gehen die Container an, die hinteren zuerst, dann stehen die Strahlen im Dach. Am Ende geht es in umgekehrter Folge wieder aus.
 */
import { huelle, klemm } from './licht.js'
import { mische } from './farben.js'
import { Zuege } from './zuege.js'
import { eliseIndoor } from './elise-indoor.js'
import { HIMMELSROLLEN, himmel, maleHimmel, stunde, tageszeit } from './tageszeit.js'
import { ZUEGE_HOF, MAGENTA, TUERKIS, BLAU, LAUBGRUEN, GOLD, EIS } from './elise-yard-zuege.js'

export const ORANGE = [1, .30, .03], LAMPE = [1, .77, .49], WEISS = [.95, .975, 1], PULT = [1, .81, .55], OBEN = [.80, .92, 1.06], DURCHBRUCH = [1.16, .93, .64]
const NACHT = [.30, .42, .74] // Der gerechnete Nachthimmel ist bräunlich und zu hell gegen das Schwarz. Gleicher Ton wie in Barn, noch nicht im Bild gesehen
const FRUEH = [.47, .72, 1.3], FRUEHSONNE = [2.2, 1.0, .46] // Morgengrauen: kalter Himmel, orange Sonne zwischen den Containern
const KUEHL = [.60, .80, 1.10], ABENDKUEHL = [.78, .86, 1.02] // Himmel und Schatten zur goldenen Stunde. Nur die Sonne ist golden, sonst sieht das Bild aus wie durch einen Farbfilter
const SOFORT = 1e-6 // Im Drop steht jeder Wert nach einem einzigen Rechenschritt, sonst zählt das Nachlaufen als zweiter Blitz
const BREIT = [1.25, .95, 1.5, .8, 1.1, 1.75, .9, 1.35, 1.6, 1.05], RAND = [.85, .7, .95, .75, .9, .95, .7, .85, .95, .8] // Je Strahler eigene Größe und weicher Rand: Mit lauter gleichen, scharf begrenzten Flecken sah der Boden nach Projektor aus
const SEITEN = ['l', 'r']
// Auf dem gerippten Blech bleibt bei Tag von Magenta und Blau wenig
// übrig. Dieselben beiden Farben bekommen einen helleren Reflex.
const BLECH_WARM = [.96, .29, .56], BLECH_KALT = [.14, .47, 1]
const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
const zahl = n => { const x = Math.sin(n * 91.7 + 4.3) * 43758.5453; return x - Math.floor(x) }
/** Glattes Rauschen von 0 bis 1, ein neuer Wert je Einheit. */
const wogt = (t, saat) => { const i = Math.floor(t), f = t - i, w = f * f * (3 - 2 * f); return zahl(i + saat * 57) * (1 - w) + zahl(i + 1 + saat * 57) * w }
/** Verbindet bis zu drei Finger auf einer Lampe mit Obergrenze 1, damit schnelles Tippen nicht übersteuert. */
const bund = (a, b, c = 0) => {
  const m = a > b ? (a > c ? a : c) : (b > c ? b : c)
  return Math.min(1, m + .22 * (a + b + c - m))
}
/** Verfolgt zehn Finger ohne Tal bei schnellen Wiederholungen und verdichtet ab hohem Tempo weich. */
function handStand(z, s, dt, voll) {
  const dts = dt > 0 ? dt : 0, fin = z.finger
  const tauAuf = voll ? .035 : .055, tauAb = voll ? .10 : .15, ab = voll ? 1.8 : 2.1
  z.handDichte = naehert(z.handDichte, 0, dts, .75)
  let treffer = 0, aktiv = false
  if (fin) {
    for (let f = 0; f < 10; f++) {
      const hit = fin[f]
      if (hit > z.handAlt[f]) { z.handAlt[f] = hit; treffer++ }
      else if (hit < z.handAlt[f]) z.handAlt[f] = hit
      const sp = hit > -90 && s >= hit ? huelle(s - hit, ab) : 0
      const alt = z.handWert[f]
      let w = naehert(alt, sp, dts, sp > alt ? tauAuf : tauAb)
      if (w < 1e-4 && sp === 0) w = 0
      z.handWert[f] = w
      if (w > 0) aktiv = true
    }
  }
  for (let idx = 0; idx < 2; idx++) {
    const k = SEITEN[idx], hit = z.hand?.[k] ?? -99, von = idx * 5
    if (hit > z.handSeiteAlt[k]) {
      z.handSeiteAlt[k] = hit
      let hatFinger = false
      if (fin) for (let f = von; f < von + 5; f++) if (Math.abs(fin[f] - hit) < 1e-6) { hatFinger = true; break }
      if (!hatFinger) { z.handSeiteHit[k] = hit; treffer++ }
    } else if (hit < z.handSeiteAlt[k]) {
      z.handSeiteAlt[k] = hit
      z.handSeiteHit[k] = -99
    }
    const h = z.handSeiteHit[k], sp = h > -90 && s >= h ? huelle(s - h, ab) : 0
    const alt = z.handSeiteWert[k]
    let w = naehert(alt, sp, dts, sp > alt ? tauAuf : tauAb)
    if (w < 1e-4 && sp === 0) w = 0
    z.handSeiteWert[k] = w
    if (w > 0) aktiv = true
  }
  if (treffer) z.handDichte = Math.min(1, z.handDichte + .16 * Math.min(2, treffer))
  return aktiv
}

/** Je Moment: [Röhren, Blechlampen, Laub, Containerwände, Reihen, Gegenlicht, Tafel] */
const BILD = {
  einlass: [.6, .9, .10, 0, 0, 0, .06], ankommen: [1, .75, .25, .12, .05, 0, .34], groove: [.95, .32, .28, .20, .08, .05, .34], klein: [.8, .26, .20, .14, .05, .03, .30],
  break: [.40, .12, .42, .05, .02, .10, .20], aufbau: [.40, .08, .18, .14, .10, .08, .30], halt: [.08, 0, 0, 0, 0, 0, .02],
  drop: [1.5, .2, 1.1, 1.0, 1.1, .8, .30], rollen: [1.2, .2, .65, .55, .55, .35, .30], uebergang: [1, .5, .30, .15, .08, .05, .34],
  gehen: [.8, .9, .10, .05, 0, 0, .3], ausklang: [.9, .85, .22, .08, 0, 0, .24]
}
/** Die Bilder, in denen der Drop einrastet. Faktoren je Rolle. kopf(x, r): [Drehung, Neigung, Stärke], x von -1 (links) bis 1, r: Reihe von vorn. */
export const DROPBILD = [
  { name: 'Blätterdach', laub: 1.6, wand: .3, reihe: .5, gegen: .8, farbe: GOLD, kopf: (x, r) => [.15 * x, -.60, .5] },
  { name: 'Containerwände', laub: .4, wand: 1.6, reihe: .3, gegen: .6, farbe: TUERKIS, kopf: (x, r) => [.55 * x, -.50, .6] },
  { name: 'Strahlen', laub: .5, wand: .3, reihe: 1.4, gegen: 1.1, farbe: BLAU, kopf: (x, r) => [.32 * x, -.24 - .10 * (2 - r), 1.4] },
  { name: 'Alles golden', laub: 1.0, wand: 1.0, reihe: 1, gegen: .7, farbe: GOLD, kopf: (x, r) => [-.35 * x, -.42, 1] }
]
export const JE = 8, STILL = 26, ZURUECK = 96, ZU = 118 // Schläge: Abstand der Container, ab dann die Strahlen, ab dann zurück, dann vorbei
/** Der Gipfel, o Schläge nach der Eins. nr: 1 hintere Container, 0 vordere. */
export function gipfel(o, nr = 1) {
  if (o < 0 || o > ZU + 8) return { da: 0, baum: 0, wand: 0, strahl: 0 }
  const ab = o - ZURUECK; return { da: 1 - weich((o - ZU) / 8), baum: 1 - weich((ab - 16) / 6), wand: weich((o - JE * (2 - nr)) / 2) * (1 - weich((ab - 4 - 4 * nr) / 3)), strahl: weich((o - STILL) / 2) * (1 - weich(ab / 5)) }
}
const ROLLEN = [
  ...HIMMELSROLLEN, [/^roehren_links/, { rolle: 'roehre', seite: 'l', flaeche: .12, traege: true }], [/^roehren_rechts/, { rolle: 'roehre', seite: 'r', flaeche: .12, traege: true }], [/^laternen/, { rolle: 'laterne', flaeche: .18, traege: true }],
  [/^laub_kastanie/, { rolle: 'laub', nr: 0, seite: 'l', flaeche: .12 }], [/^laub_ahorn/, { rolle: 'laub', nr: 1, flaeche: .10 }], ...[1, 2, 3].map(n => [new RegExp(`^reihe_${n}`), { rolle: 'reihe', nr: n - 1, tiefe: (n - 1) / 2, flaeche: .05 }]), [/^gegen/, { rolle: 'gegen', flaeche: .14 }],
  ...[['links', 'l'], ['rechts', 'r']].flatMap(([n, seite]) => [1, 2].map(k => [new RegExp(`^wand_${n}_${k}`), { rolle: 'wand', seite, nr: k - 1, flaeche: .08 }])),
  [/^pultlicht/, { rolle: 'pult', flaeche: .03 }], [/^bildschirm/, { rolle: 'bildschirm', flaeche: .02 }], [/^tafel/, { rolle: 'tafel', flaeche: .09 }]
]
const KETTE = { l: [0, 2], r: [1, 3] } // in dieser Reihenfolge bleiben die Container nach fehlerfreien Zeilen hell

export const eliseYard = {
  rollen: ROLLEN,
  // Das warme Grundlicht trägt die Röhre, bis sie wieder orange glüht.
  // Die lineare Helligkeit bleibt gleich. Der Blitzschutz prüft danach
  // jeden Farbwechsel ausgehend vom tatsächlich gezeigten Bild.
  rohrlicht(w, i, seit) {
    const hell = (.2126 * w[i] + .7152 * w[i + 1] + .0722 * w[i + 2]) / (.2126 * PULT[0] + .7152 * PULT[1] + .0722 * PULT[2])
    const warm = 1 - weich(seit / 4)
    for (let c = 0; c < 3; c++) w[i + c] += warm * (hell * PULT[c] - w[i + c])
  },
  beginne(z, licht) {
    z.mischung = (BILD[z.moment] ?? BILD.ankommen).slice(); z.mal = 0; z.gipfelAb = -1; z.gross = 0; z.wandern = 0; z.blende = undefined; z.letzteNote = -1e9; z.worte = []; z.sauber = 0; z.warm = [0, 0, 0, 0]; z.strahlwache = undefined; z.wolke = .1; z.wind = .3; z.uhrzeit = undefined; z.rohr = undefined; z.himmel = himmel(); z.lampen = 0
    z.handAlt = new Float64Array(10).fill(-99); z.handWert = new Float32Array(10); z.handSeiteAlt = { l: -99, r: -99 }; z.handSeiteHit = { l: -99, r: -99 }; z.handSeiteWert = { l: 0, r: 0 }; z.handDichte = 0
    const S = licht.raum.strahler ?? [], weit = Math.max(1, ...S.map(o => Math.abs(o.ort?.[0] ?? 0))); z.koepfe = S.map((o, i) => { const [x, y] = o.ort ?? [0, 12]; return { nr: i, x: x / weit, links: x < 0, r: y < 12 ? 0 : y < 18 ? 1 : 2, dreh: 0, neig: -.9, an: 0, note: null, breit: BREIT[i % 10], rand: RAND[i % 10], farbe: GOLD.slice() } })
    z.leiter = z.koepfe.slice().sort((a, b) => a.x - b.x || a.r - b.r).map(k => k.nr); z.zuege = new Zuege(licht, ZUEGE_HOF)
    if (!licht.hofHoert) { licht.hofHoert = true; licht.bus.hoere('zeile', e => { if (licht.buch === this && e.sauber) licht.zustand.sauber = Math.min(4, licht.zustand.sauber + 1) }) }
  },
  moment(z, e) { if (e.nach === 'drop') { z.mal++; z.gipfelAb = e.gipfel ? e.schlag : -1 } else if (e.nach !== 'rollen') z.gipfelAb = -1; if (e.nach === 'aufbau' || e.nach === 'drop') z.sauber = 0 },
  schild(z, e) { z.worte.push(e.schlag); if (z.worte.length > 3) z.worte.shift() },
  motiv: eliseIndoor.motiv, strahlruhe: eliseIndoor.strahlruhe,

  bild(z, s, setze, licht, t, dt) {
    const M = z.moment, f = z.fortschritt, drop = M === 'drop', flut = drop || M === 'rollen', m = z.mischung, ziel = BILD[M] ?? BILD.groove, tempo = drop ? SOFORT : M === 'halt' ? .05 : M === 'break' ? 1.4 : M === 'ausklang' ? 2.5 : .9
    for (let i = 0; i < m.length; i++) m[i] = naehert(m[i], ziel[i], dt, tempo)
    const [roe, lat, lau, wan, rei, geg, taf] = m, seit = Math.max(0, s - z.letzterDrop), ruhe = M === 'halt' ? 0 : 1
    const w = name => { const x = z.wirkung.get(name); return x && s >= x.schlag ? { alt: s - x.schlag, k: x.staerke } : null }, haelt = (x, lang) => x && M !== 'halt' ? x.k * Math.min(1, x.alt / .5) * huelle(Math.max(0, x.alt - lang), 8) : 0

    // Uhr und Wetter. Die Uhr läuft weich, auch wenn der Fortschritt der Nacht in Stufen kommt
    const zeit = z.stunde ?? stunde({ raum: 'elise-yard', anteil: z.nacht, allein: z.allein }), alt = z.uhrzeit ?? zeit, schritt = ((zeit - alt + 36) % 24) - 12; z.uhrzeit = ((alt + (Math.abs(schritt) > 6 ? schritt : schritt * (1 - Math.exp(-dt / 6)))) % 24 + 24) % 24
    const T = tageszeit(z.uhrzeit, z.himmel), L = z.lampen = T.lampen
    const wolke = .12 + .30 * weich((wogt(t / 21, 3) - .55) / .3)
    z.wolke = naehert(z.wolke, wolke, dt, 2.6)
    let boe = 0; for (const x of z.worte) boe = Math.max(boe, huelle(Math.max(0, s - x), 3))
    z.wind = naehert(z.wind, .38 * (.7 + .6 * wogt(t / 3.1, 9)) + .15 * boe * ruhe, dt, 1.1)
    const tief = T.sonne.tief, rueber = .5 * tief * T.himmel.abend; T.himmel.tag += rueber; T.himmel.abend -= rueber // der Taghimmel hat Wolken und Verlauf
    for (let c = 0; c < 3; c++) { T.ton.nacht[c] = NACHT[c]; T.ton.frueh[c] = FRUEH[c]; T.ton.sonne_frueh[c] = FRUEHSONNE[c]; T.ton.tag[c] += (KUEHL[c] - T.ton.tag[c]) * .85 * tief; T.ton.abend[c] += (ABENDKUEHL[c] - T.ton.abend[c]) * tief }
    maleHimmel(T, licht, setze, 1, .9 * z.wolke)
    const hellTag = T.himmel.tag + .6 * (T.himmel.abend + T.himmel.frueh)

    const X = z.tausch ?? { ab: -99, schlag: -99 }, luft = s >= X.ab && s < X.schlag ? 1 - .5 * weich((s - X.ab) / 1.5) : 1, neu = s - X.schlag, streif = q => { const x = neu - q * 4; return neu < 0 || neu > 24 || x < -1 ? 0 : x < 0 ? weich(1 + x) : huelle(x, 4) }
    const o = z.gipfelAb >= 0 ? Math.max(0, s - z.gipfelAb) : -1, G = gipfel(o); z.gross = G.da; const frei = 1 - G.da, dimm = (flut ? 1 : 1 - .8 * haelt(w('dunkel'), 5)) * luft * frei
    const farbig = (.06 + .94 * L), hellW = haelt(w('hell'), 6) + haelt(w('weiss'), 6), gold = haelt(w('gold'), 8), blauW = haelt(w('blau'), 8), D = DROPBILD[Math.max(0, z.mal - 1) % DROPBILD.length], stoss = q => o < 0 && flut && seit < 24 ? huelle(Math.max(0, seit - q * 2), 10) : 0
    z.wandern = naehert(z.wandern, { groove: 1, uebergang: .7, klein: .6, ankommen: .3 }[M] ?? 0, dt, drop ? SOFORT : M === 'halt' ? .05 : 1.4)
    const uhr4 = (s / 32 % 4 + 4) % 4, bei = k => { const x = Math.abs((uhr4 - k + 6) % 4 - 2); return z.wandern * weich((.68 - x) / .36) }, W0 = bei(.5), W1 = bei(1.5), W2 = bei(2.5), W3 = bei(3.5)
    for (let i = 0; i < 4; i++) z.warm[i] = naehert(z.warm[i], i < z.sauber && !flut && M !== 'halt' ? 1 : 0, dt, drop ? SOFORT : M === 'halt' ? .08 : 1.6)
    const wort = q => { let h = 0; for (const x of z.worte) { const a = s - x - 2 * q; if (a > 0) h = Math.max(h, weich(a / .4) * huelle(Math.max(0, a - .4), 2.2)) } return h }
    const an = M === 'aufbau' ? 1 - .9 * weich(f * 1.2) : 1, gruen = T.himmel.frueh > .5 ? 0 : W1, blatt = mische(GOLD, LAUBGRUEN, gruen), ahorn = mische(mische(GOLD, TUERKIS, gruen), BLAU, W2) // Grün gibt es nur, wenn das Laub dran ist, sonst bleiben die Bäume warm. Mehr als zwei Farben zugleich sahen bunt aus

    const rohr = (roe + .35 * W0) * (.45 + .55 * L) * (M === 'aufbau' ? 1 - .7 * weich(f) : 1) * luft * (1 - .7 * G.da * (1 - G.strahl)); z.rohr ??= rohr; z.rohr += Math.min(1.7 * dt, naehert(z.rohr, rohr, dt, rohr > z.rohr ? .35 : M === 'halt' ? .08 : .5) - z.rohr) // Die Röhren brennen auch bei Tag, man sieht sie nur weniger. Ihr Orange zählt als sattes Rot, darum kommen sie auch im Drop langsam
    for (let i = 0; i < licht.gruppen.length; i++) {
      const g = licht.gruppen[i], q = g.tiefe ?? 0; let a
      switch (g.rolle) {
        case 'roehre': setze(i, ORANGE, z.rohr); break
        case 'laterne': setze(i, LAMPE, (lat + .25 * W0) * weich((L - .25) / .4) * (M === 'aufbau' ? 1 - weich(f * 1.4) : 1) * dimm); break // jemand schaltet sie ein, wenn es dämmert
        case 'laub': // die Kastanie grün oder golden, der Ahorn türkis. Im Break atmen beide allein
          a = lau * (drop ? D.laub * (.45 + .55 * stoss(g.nr * .5)) : 1) + .80 * W1 + .12 * W2; setze(i, drop ? D.farbe : M === 'break' ? (g.nr ? BLAU : MAGENTA) : g.nr ? ahorn : blatt, (a + .5 * gold) * an * farbig * dimm)
          setze(i, GOLD, .95 * gipfel(o).baum * (o >= 0 ? 1 : 0)); break
        case 'wand': { // links Magenta, rechts Blau, hinten vertauscht: So sieht man die Tiefe des Hofs
          const kalt = (g.seite === 'l') === (g.nr === 1), nr = KETTE[g.seite][g.nr]; a = wan * (drop ? D.wand * (.45 + .55 * stoss(g.nr)) : 1) + .75 * W2 + .15 * W1
          setze(i, drop && D.farbe === GOLD ? (kalt ? BLAU : GOLD) : kalt ? BLAU : MAGENTA, (a + blauW * .3 * kalt) * an * farbig * dimm); setze(i, LAMPE, .45 * z.warm[nr] * an * farbig * dimm); setze(i, g.nr ? TUERKIS : MAGENTA, .85 * gipfel(o, g.nr).wand * (o >= 0 ? 1 : 0)); break
        }
        case 'reihe': a = rei * (drop ? D.reihe * (.4 + .6 * stoss(q)) : 1) + .60 * W3; setze(i, drop ? D.farbe : GOLD, a * an * farbig * dimm); setze(i, EIS, (.45 * streif(q) + .30 * wort(q) * (flut ? .4 : ruhe) + hellW * .4) * (.2 + .8 * farbig) * luft * frei + .5 * G.strahl); break
        case 'gegen': a = geg * (drop ? D.gegen * (.45 + .55 * stoss(1)) : 1) + .10 * W3; if (M === 'aufbau') a = .05 + .28 * weich((f - .5) / .5); setze(i, M === 'break' ? BLAU : EIS, a * farbig * dimm); setze(i, GOLD, .35 * G.baum * (o >= 0 ? 1 : 0)); if (drop && o < 0) setze(i, WEISS, .9 * (z.mal <= 3 ? 1 : .7) * huelle(seit, 7) * (.35 + .65 * L)); break
        case 'pult': setze(i, PULT, .35 + .75 * L); setze(i, OBEN, 1.35 * hellTag * (1 - .35 * z.wolke)); break
        case 'bildschirm': setze(i, WEISS, .8 - .3 * L); break
        case 'tafel': a = M === 'einlass' ? .05 + .12 * f : taf + (M === 'aufbau' ? .15 * f : 0) + .08 * huelle(Math.min(s - z.hand.l, s - z.hand.r), .6) * ruhe; setze(i, WEISS, a); break
      }
    }
    const aus = licht.aus, x = w('nebel')
    z.dunst = naehert(z.dunst ?? T.dunst, klemm(T.dunst * (1 - .8 * T.sonne.hoch) + (x ? .25 * x.k * huelle(Math.max(0, x.alt - 8), 32) : 0)), dt, 6)
    aus.nebel = z.dunst
    aus.kante = hellTag > .01 ? { hofTag223:true, farbe: OBEN, kraft: .42 * hellTag * (1 - .4 * z.wolke) } : null
    aus.bodennebel = T.himmel.frueh; aus.wind = z.wind; aus.kugel.an = 0 // wind: 0 still, 1 frische Brise, die Blätter bewegen sich danach (Laubkarte wind.png)
    aus.belichtung = .96 * T.belichtung * (1 + .48 * T.himmel.tag + .3 * (T.himmel.abend + T.himmel.frueh))
    aus.biss = .05
    this.strahler(z, s, rei, aus, w, dimm * farbig, dt, seit, D, o, G, W3); z.zuege.male(z, s, dt, dimm * (.2 + .8 * L))

    // Handantwort nach den Abläufen, vor Trägheit, Strahlruhe und Blitzschutz.
    // Jeder Finger setzt einen ruhigen, farbtreuen Akzent nach Seite und Tiefe; Röhren (sattes Rot) und Tafel bleiben unberührt.
    const voll = licht.voll ?? (z.sanft === false)
    const aktiv = handStand(z, s, dt, voll)
    const grossDimm = 1 - .85 * (z.zuege?.grossAnteil ?? 0)
    if (aktiv) {
      // Beim Einlass folgen nur die Containerwände der Hand.
      const handMoment = M === 'halt' || M === 'gehen' ? 0
        : M === 'einlass' ? .78
        : drop ? .65 * weich((seit - 4) / 4)
        : M === 'rollen' || M === 'break' ? .75
        : M === 'aufbau' ? .55 + .30 * weich(f)
        : M === 'ausklang' ? .45 : 1
      const handKraft = handMoment * dimm * grossDimm * (1 - .38 * z.handDichte)
      if (handKraft > 1e-4) {
        const hw = z.handWert, sw = z.handSeiteWert
        const tagWand = .50 + .50 * L, tagReihe = .60 + .40 * L, tagKopf = .45 + .55 * L
        // Im Einlass schweigen die Bäume. D/K öffnen die hintere Wand einen Spalt,
        // A/Ö tragen die Farbe nach hinten und lassen vorne einen Reflex stehen.
        const einlass = M === 'einlass', mitte = einlass ? .92 : .35
        const wl1 = bund(bund(hw[1], hw[3], mitte * hw[2]), sw.l, einlass ? .78 * hw[0] : 0)
        const wr1 = bund(bund(hw[6], hw[8], mitte * hw[7]), sw.r, einlass ? .78 * hw[9] : 0)
        const wl2 = einlass ? bund(hw[0], .38 * hw[2]) : hw[0]
        const wr2 = einlass ? bund(hw[9], .38 * hw[7]) : hw[9]
        const lk = bund(hw[2], .48 * hw[3], .35 * hw[4]), la = bund(hw[7], .48 * hw[6], .35 * hw[5])
        const r1 = bund(hw[4], hw[5], .25 * bund(sw.l, sw.r)), r2 = bund(.65 * hw[1], .65 * hw[8]), r3 = bund(.65 * hw[0], .65 * hw[9])
        const wGain = (voll ? .50 : .34) * handKraft * tagWand
        const lGain = (voll ? .26 : .17) * handKraft * tagWand
        const rGain = (voll ? .22 : .14) * handKraft * tagReihe
        // Nur beim Schreiben im Tageslicht. Der Daumen liegt beim Pult,
        // der kleine Finger weiter hinten. Die zweite Wand derselben Seite
        // fängt den Reflex auf. Schnelle Griffe teilen sich einen Höchstwert.
        const blech = M === 'aufbau' && !z.handschluss && !z.ruht && !z.frei &&
          !z.vier && !z.getragen && !z.schlaglicht && !z.gipfel && !z.gross && !(z.zuege?.grossAnteil > 0)
          ? weich(hellTag) * (1 - L) * (voll ? .54 : .45) * handKraft : 0
        for (let i = 0; i < licht.gruppen.length; i++) {
          const g = licht.gruppen[i]
          if (M === 'einlass' && g.rolle !== 'wand') continue
          if (g.rolle === 'wand') {
            const p = g.seite === 'l' ? (g.nr === 0 ? wl1 : wl2) : (g.nr === 0 ? wr1 : wr2)
            const kalt = (g.seite === 'l') === (g.nr === 1)
            if (blech > 0) {
              const links = g.seite === 'l'
              const nah = links ? bund(hw[3], hw[4], hw[2]) : bund(hw[5], hw[6], hw[7])
              const fern = links ? bund(hw[0], hw[1]) : bund(hw[8], hw[9])
              const glanz = g.nr === 0 ? Math.max(nah, .68 * fern) : Math.max(fern, .64 * nah)
              if (glanz > 0) setze(i, kalt ? BLECH_KALT : BLECH_WARM, blech * glanz)
            }
            if (p > 1e-4) {
              // Das Blau am rechten Container verliert sich im Tageslicht.
              const rechts = einlass && g.seite === 'r' && g.nr === 0
              const gain = rechts ? wGain * (1 + .36 * (1 - L)) : wGain
              setze(i, drop && D.farbe === GOLD ? (kalt ? BLAU : GOLD) : kalt ? BLAU : MAGENTA, gain * p)
            }
          } else if (g.rolle === 'laub') {
            const p = g.nr === 0 ? lk : la
            if (p > 1e-4) setze(i, drop ? D.farbe : M === 'break' ? (g.nr ? BLAU : MAGENTA) : g.nr ? ahorn : blatt, lGain * p)
          } else if (g.rolle === 'reihe') {
            const p = g.nr === 0 ? r1 : g.nr === 1 ? r2 : r3
            if (p > 1e-4) setze(i, drop ? D.farbe : GOLD, rGain * p)
          }
        }
        if (M !== 'einlass' && !(flut && s - z.letzteNote < 5)) {
          const kGain = (voll ? .36 : .22) * handKraft * tagKopf
          const k0l = bund(hw[3], hw[4], sw.l), k1l = bund(hw[1], hw[2]), k2l = hw[0]
          const k0r = bund(hw[5], hw[6], sw.r), k1r = bund(hw[7], hw[8]), k2r = hw[9]
          for (const k of z.koepfe) {
            const p = k.links ? (k.r === 0 ? k0l : k.r === 1 ? k1l : k2l) : (k.r === 0 ? k0r : k.r === 1 ? k1r : k2r)
            const b = aus.strahler[k.nr]
            if (p > 1e-4 && b) b.staerke += kGain * p
          }
        }
      }
    }
    // Späte Abend-Vertiefung: nach zwei sauberen Zeilen im Dunkeln antworten Kastanie und Ahorn nacheinander auf jedes fertige Wort.
    if (z.sauber >= 2 && L > .55 && !flut && ruhe && M !== 'einlass' && M !== 'gehen' && z.worte.length) {
      const k = .20 * dimm * grossDimm * weich((L - .55) / .25)
      if (k > 1e-4) for (let i = 0; i < licht.gruppen.length; i++) {
        const g = licht.gruppen[i]
        if (g.rolle !== 'laub') continue
        let wl = 0
        for (let j = 0; j < z.worte.length; j++) {
          const a = s - z.worte[j] - (.8 + g.nr * .7)
          if (a > 0) wl = Math.max(wl, weich(a / .6) * huelle(Math.max(0, a - .6), 4.5))
        }
        if (wl > 1e-4) setze(i, GOLD, k * wl)
      }
    }
    if (z.handDichte > 1e-4 && ruhe) aus.wind += .06 * Math.min(1, z.handDichte * 1.4)
    this.strahlruhe(z, aus.strahler, dt, drop && seit < 1 || s - z.letzteNote < 5)
  },
  neonfarbe(z) { return z.moment === 'drop' ? GOLD : z.lampen > .5 ? TUERKIS : EIS },

  strahler(z, s, kraft, aus, w, dimm, dt, seit, D, o, G, W3) {
    const M = z.moment, drop = M === 'drop', flut = drop || M === 'rollen', motiv = flut && s - z.letzteNote < 5, weg = w('strahlen_weg'), dazu = w('strahl'), f = z.fortschritt
    for (const k of z.koepfe) {
      const b = aus.strahler[k.nr]; let d = -.28 * k.x, h = -.60 - .10 * k.r, a = (kraft + .45 * W3) * (.8 + .1 * k.r), tau = 1.6, ton = GOLD
      if (drop) { const [d0, h0, k0] = D.kopf(k.x, k.r), p = weich(seit / 1.6); d = d0 * p; h = -.95 + (h0 + .95) * p; a = k0 * kraft; tau = .06; ton = D.farbe }
      if (M === 'aufbau') { const p = weich(f); d *= 1 - p; h = h * (1 - p) - 1.35 * p; a *= 1 - .6 * p; tau = .8 }
      if (dazu && k.r === 1 && !flut) a += .7 * dazu.k * Math.min(1, dazu.alt / .5) * huelle(Math.max(0, dazu.alt - 8), 8)
      if (motiv) { d = 0; h = -.42; a = drop ? .9 * huelle(seit, 3) : .08 }
      if (M === 'halt' || M === 'einlass' || M === 'gehen') a = 0; if (o >= 0) { d = .40 * k.x; h = -.28 - .08 * k.r; a = .9 * G.strahl; ton = EIS }
      if (weg) a *= 1 - Math.min(1, weg.alt / 2) * huelle(Math.max(0, weg.alt - 12), 12); if (o < 0) a *= dimm
      k.dreh = naehert(k.dreh, d, dt, tau); k.neig = naehert(k.neig, h + .015 * Math.sin(s * Math.PI / 48 + k.nr), dt, tau); k.an = naehert(k.an, a, dt, a > k.an ? (drop ? SOFORT : .16) : M === 'halt' ? .06 : .5); if (k.an < .001 && a === 0) k.an = 0
      for (let c = 0; c < 3; c++) k.farbe[c] = naehert(k.farbe[c], ton[c], dt, drop ? SOFORT : 1.2)
      const v = k.note && flut ? s - k.note.schlag : -1, note = v >= 0 ? 1.1 * k.note.kraft * Math.min(1, v / .1) * huelle(Math.max(0, v - .12), 1.1) : 0
      b.dreh = k.dreh; b.neig = k.neig; b.kegel = (M === 'break' ? 2.6 : 3.4) * k.breit; b.ort = undefined; b.weich = k.rand; b.schein = 1; b.farbe = k.farbe; b.staerke = k.an + note * (.35 + .65 * z.lampen) * (o >= 0 ? .4 + .6 * G.strahl : 1)
    }
  }
}
