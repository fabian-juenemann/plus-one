/**
 * Lichtbuch House Garden. Ein Wohnzimmer gegen vier Uhr früh, hinter den bunten Scheiben wird es Tag.
 * Drei Zeiten laufen mit dem Raum: Nacht (Laternen im Garten, die Lampen im Zimmer tragen alles), Blau (die Scheiben leuchten von außen),
 * Gold (die erste Sonne wirft Farbflecken, das Zimmer macht seine Lampen aus).
 * Nachts sind die Gläser dunkel, dann kommt alles Licht von oben: Leuchter, Lichterketten, Balken, Kegel. Mit der Dämmerung werden sie hell und tragen Farbe ins Zimmer. Wände bleiben nachts dunkel.
 * Regel: Hier blitzt nichts. Der Drop ist Farbe, eine nach der anderen, wie Wasser: nachts von der Decke, ab der Dämmerung durch die Scheiben.
 * Die Farbwelt wechselt, wenn die neue Platte kommt (das löst der Spieler mit dem letzten Buchstaben aus), nicht schon im Übergang. Dann läuft eine kleine Welle durch die Scheiben.
 * Die Fransenlampe ist die erste Lampe, die an ist, und die letzte, die ausgeht.
 * Hand: Ergänzend zu antwort.js weckt jeder Finger weich seine eigene kleine Lampe (links Ente, Lichterkette und nicht-rote Scheiben; Mitte Kronleuchter und hintere Pflanzen; rechts Pailletten, Röhren, Lichterkette, Fransenlampe und Stehlampen). Im Break und Aufbau behält der Fluter seinen Farbton.
 */
import { F, mische } from './farben.js'
import { huelle, klemm } from './licht.js'
import { Zuege } from './zuege.js'
import { ZUEGE_HOUSEGARDEN } from './zuege_housegarden.js'

const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
const rest = (x, n) => ((x % n) + n) % n
const TAU = 6.2832, HELL = [1, 1, 1], LAUB = [.40, 1, .42], MOOS = [.22, .85, .62], ROSE = [1, .50, .40], KREIDE = [1, .93, .80]
const SEITEN = ['l', 'r'], ENTE_TON = [1, .89, .73], MOOS_HAND = mische(LAUB, MOOS, .75), ROEHRE_HAND = mische(F.neonorange, F.gold, .45)
/** Verbindet bis zu drei Finger mit Obergrenze 1, damit schnelles Tippen ruhig bleibt. */
const bund = (a, b, c = 0) => {
  const m = a > b ? (a > c ? a : c) : (b > c ? b : c)
  return Math.min(1, m + .22 * (a + b + c - m))
}
/** Verfolgt zehn Finger mit weichem Schwellen (kein Sprung nach unten bei schnellen Wiederholungen). */
function handStand(z, s, dt, voll) {
  const dts = dt > 0 ? dt : 0, fin = z.finger
  const tauAuf = voll ? .042 : .065, tauAb = voll ? .12 : .18, ab = voll ? 2.0 : 2.3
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
// Beim Einlass bleibt die Mitte dunkel. Der erste Griff erreicht links
// die Ente vor dem Glas, rechts das Regal unter der Fransenlampe.
// Auf beiden Seiten folgt das Laub etwas später durch die Lampenträgheit.
function anklopfen(z, s, dt, licht, lampe, kraft) {
  const rein = z.moment === 'einlass', weiter = z.moment === 'ankommen' &&
    z.vorher === 'einlass' && s - z.seit < 2
  const frei = (rein || weiter) && !z.ruht && !z.frei && !z.gipfel && !z.vier &&
    !z.getragen && !z.schlaglicht && !licht.beginn && !(s >= z.tausch?.ab && s < z.tausch.schlag)
  const voll = licht.voll ?? z.sanft === false
  const paar289 = rein && licht.paar289?.bild(s)
  const rest305 = paar289?.rest305
  function folge305(p, griff) {
    const da = rein && griff > -90 && griff >= z.seit && griff <= s && griff !== p.gesperrt
    const ziel = da ? 1 - weich((s - griff - .16) / 1.65) : 0
    const tau = ziel > p.wert ? (voll ? .052 : .078) : (voll ? .105 : .14)
    p.wert = naehert(p.wert, ziel, Math.max(0, dt), tau)
    if (p.wert < .0001 && !ziel) p.wert = 0
  }
  for (const seite of SEITEN) {
    const p = z.klopfen[seite], griff = z.hand[seite]
    if (!frei) {
      p.gesperrt = griff
      p.wert = 0
      continue
    }
    if (rest305 && paar289[seite] != null) {
      const alt = rest305[seite] ??= { wert: p.wert, gesperrt: p.gesperrt }
      folge305(alt, paar289[seite])
    }
    folge305(p, griff)
  }
  const l = z.klopfen.l.wert, r = z.klopfen.r.wert
  const l305 = rest305 ? Math.min(l, rest305.l?.wert ?? 0) : l
  const r305 = rest305 ? Math.min(r, rest305.r?.wert ?? 0) : r
  if (!(l || r)) return
  const k = kraft * (voll ? 1 : .72) * (weiter ? 1 - weich((s - z.seit) / 2) : 1)
  for (let i = 0; i < licht.gruppen.length; i++) {
    switch (licht.gruppen[i].name) {
      case 'ente': lampe(i, ENTE_TON, .17 * k * l); break
      case 'pflanzen_links':
        lampe(i, F.gluehbirne, rest305 ? .12 * k * (l - .5 * l305) : (paar289?.l != null ? .06 : .12) * k * l)
        if (paar289?.r != null) lampe(i, WARM, .115 * k * r305)
        break
      case 'bar': lampe(i, F.gluehbirne, .12 * k * r); break
      // Ab Ankommen übernimmt antwort.js dieselben Blätter. Der letzte
      // Griff klingt in der Lampe weiter, das Regal bleibt noch etwas warm.
      case 'pflanzen_rechts':
        if (paar289?.l != null) lampe(i, F.gluehbirne, .06 * k * l305)
        if (rein) lampe(i, WARM, rest305 ? .23 * k * (r - .5 * r305) : (paar289?.r != null ? .115 : .23) * k * r)
        break
    }
  }
}

/** Die Farbe steckt im gerechneten Glas. Rot bekommt trotzdem eine rote Lampe, damit der Blitzschutz es als sattes Rot erkennt und bremst. */
const GLAS = [[1, .28, .22], [1, .92, .78], [.92, 1, .86], [.84, .94, 1]]

/** Farbe der Welle für Strahler und Gegenlicht, damit alles zusammen durch das Zimmer zieht: Rot, Gold, Grün, Blau. */
const WELLE = [[1, .30, .20], [1, .66, .28], [.42, 1, .42], [.32, .58, 1]]

/** Dieselben Farben satt, für Wände und Balken: Dort soll man sehen, welche Scheibe gerade dran ist. Die milden Töne oben mischen sich auf dem Ockerputz zu Creme, das sieht aus wie Putzlicht. Ocker schluckt Blau, darum ist es fast rein und so stark. Gold braucht mindestens .43 Grün je Rot, sonst hält der Blitzschutz es für sattes Rot und bremst den Drop im ersten Bild. */
const WANDTON = [[1.45, .12, .10], [1.05, .48, .04], [.04, .88, .10], [.02, .20, 2.90]]

/** Lampenlicht auf den Gesichtern, wenn ringsum die Farben ziehen. */
const WARM = [1, .84, .68], GLUT = [1, .62, .34]

/** Wer im Drop wann dran ist: erst Gold, dann Grün, Blau, zuletzt Rot, das nur schwellen darf. */
const FOLGE = [3, 0, 1, 2]

/** Im Drop bringen die vier Gläser damit fast gleich viel Licht ins Zimmer (gemessen an w1). Gold kommt zuerst und ist das hellste, danach wird es nicht mehr heller, nur anders. */
const GLEICH = [1, 1.1, 1.3, 1.35]

/** Grundhelligkeit je Moment: [Kronleuchter, Fransenlampe, kleine Lampen, Scheiben, Pflanzen, Pailletten, Wand, Theke, Fluter, Strahler, Kugel, Nebel, Draußen, Gegenlicht] */
const BILD = {
  einlass: [0, .55, .10, .05, .05, 0, 0, .25, 0, 0, 0, .35, .5, .10],
  ankommen: [.85, 1, .95, .40, .50, .30, .40, .85, .14, .08, .15, .30, 1, .55], groove: [.55, .85, .75, .48, .52, .35, .32, .75, .20, .24, .26, .38, 1, .55], klein: [.16, .90, .38, .34, .42, .14, .12, .65, .04, .10, .14, .42, .95, .30],
  break: [.03, .75, .05, .13, .12, .02, 0, .22, 0, .26, .50, .44, 1.30, .42], aufbau: [0, .30, .02, .05, .03, 0, 0, .05, 0, .10, .04, .72, .45, .16], halt: [0, .015, 0, 0, 0, 0, 0, 0, 0, 0, 0, .78, .03, 0],
  drop: [.16, .38, .40, 0.60, .14, .70, 4.5, .14, .50, .40, .95, .47, 1.15, .90], rollen: [.34, .68, .52, .55, .34, .66, 2.5, .46, .36, .38, .52, .42, 1.10, .70], uebergang: [.60, .90, .80, .62, .55, .38, .35, .80, .20, .20, .25, .40, 1, .55],
  gehen: [.20, .80, .30, .25, .25, .05, .10, .35, 0, 0, .05, .30, .9, .25], ausklang: [.08, .95, .28, .24, .28, .05, .08, .30, 0, 0, .10, .26, 1.1, .25], ende: [0, .70, .04, .06, .08, 0, 0, .05, 0, 0, 0, .22, 1, .08]
}
const r = (rolle, flaeche, mehr) => ({ rolle, flaeche, ...mehr })
/** flaeche: wie viel Licht die Gruppe bei Stärke 1 ins Bild bringt, gemessen an der gerechneten Fassung w1 (mittlere Helligkeit, bei 1 gekappt, mal 8). Damit wiegt der Blitzschutz richtig. */
const ROLLEN = [
  [/^fenster_nacht/, r('laterne', .25, { seite: 'l', traege: true })], [/^fenster_blau/, r('blau', .12, { traege: true })], [/^fenster_gold/, r('gold', .50, { traege: true })], [/^fenster_farbe/, r('farbe', .60, { traege: true })],
  ...['rot', 'gelb', 'gruen', 'blau'].map((f, nr) => [new RegExp(`^scheiben_${f}`), r('scheibe', [.07, .13, .10, .10][nr], { nr, seite: 'l' })]),
  [/^kronleuchter/, r('kronleuchter', .02, { traege: true })], [/^fransenlampe/, r('fransen', .04, { seite: 'r', traege: true })], [/^lichterkette_1/, r('kette', .15, { nr: 0, seite: 'l', traege: true })], [/^lichterkette_2/, r('kette', .14, { nr: 1, seite: 'r', traege: true })], [/^stehlampen/, r('stehlampe', .02, { seite: 'r', traege: true })],
  [/^popcorn/, r('popcorn', .01, { seite: 'r' })], [/^bar/, r('bar', .06, { seite: 'r' })], [/^aquarium/, r('aquarium', .01, { seite: 'r' })],
  [/^pflanzen_links/, r('pflanzen', .08, { nr: 0, seite: 'l', traege: true })], [/^pflanzen_hinten/, r('pflanzen', .05, { nr: 1, traege: true })], [/^pflanzen_rechts/, r('pflanzen', .08, { nr: 2, seite: 'r', traege: true })],
  [/^pailletten/, r('pailletten', .03, { seite: 'r' })], [/^ente/, r('ente', .06, { seite: 'l' })], [/^roehren/, r('roehren', .06, { seite: 'r' })], [/^wand/, r('wand', .15, { traege: true })], [/^balken/, r('balken', .12, { traege: true })],
  [/^spots_links/, r('fluter', .07, { seite: 'l' })], [/^spots_rechts/, r('fluter', .06, { seite: 'r' })], [/^gegenlicht/, r('gegen', .03, { traege: true })], [/^pultlicht/, r('pult', .10)], [/^bildschirm/, r('bildschirm', .01)], [/^tafel/, r('tafel', .02)]
]
/** Zwei Farben je Bild, wie zwei Scheiben nebeneinander. */
const PAARE = [[F.gold, F.neonrosa], [F.neontuerkis, F.neongruen], [F.neonorange, F.gold], [F.neonblau, F.neontuerkis], [F.neonrosa, F.neonviolett]]
/** Die Töne des Spielers: tief links bei der Ente und den Scheiben, hoch rechts bei der Fransenlampe. */
const LEITER = ['ente', 'scheiben_gelb', 'scheiben_gruen', 'scheiben_blau', 'kronleuchter', 'pailletten', 'roehren', 'fransenlampe']

/** Treibender Aufbau: Die Kick läuft weiter, und im Zimmer geht eine Lampe nach der anderen aus. Zahl = Fortschritt, bei dem sie geht (bei mehreren kommt je Nummer etwas dazu). */
const GEHT = { roehren: .06, balken: .12, wand: .17, bar: .22, popcorn: .28, aquarium: .32, fluter: .35, pailletten: .39, ente: .43, stehlampe: .47, pflanzen: .50, kette: .54, scheibe: .56, laterne: .70, gegen: .76, fransen: .84 }

/** Wo der Morgen steht. n = Anteil der Zeit in diesem Raum. */
export function tageszeit(n) {
  const gold = weich((n - .70) / .28)
  return { nacht: 1 - weich((n - .34) / .34), glas: weich((n - .08) / .50), blau: weich((n - .08) / .50) * (1 - .62 * gold), gold, farbe: weich((n - .74) / .20), innen: 1 - .42 * weich((n - .30) / .42) - .36 * gold }
}

export const housegarden = {
  rollen: ROLLEN,
  beginne(z, licht) {
    z.mischung = (BILD[z.moment] ?? BILD.ankommen).slice(); z.farbfolge = 0; z.tag = z.nacht; z.blende = undefined; z.biss = undefined; z.welle = -1e9; z.platte = -1e9; z.luft = 0; z.motivSchlag = -99
    z.glut = [-99, -99, -99, -99]; z.kraft = [0, 0, 0, 0]; z.hand2 = { l: 0, r: 0 }; z.scheibe = GLAS.map(() => 0)
    z.handAlt = new Float64Array(10).fill(-99); z.handWert = new Float32Array(10); z.handSeiteAlt = { l: -99, r: -99 }; z.handSeiteHit = { l: -99, r: -99 }; z.handSeiteWert = { l: 0, r: 0 }; z.handDichte = 0; z.handWort = { l: -99, r: -99 }
    z.klopfen = { l: { gesperrt: -99, wert: 0 }, r: { gesperrt: -99, wert: 0 } }
    z.note = licht.gruppen.map(() => ({ schlag: -99, kraft: 0 })); z.leiter = LEITER.map(n => licht.gruppen.findIndex(g => g.name === n)).filter(i => i >= 0)
    const st = licht.raum.strahler ?? []; z.koepfe = st.map(o => ({ x: o.ort?.[0] ?? 0, zur: o.richtung ?? ((o.ort?.[1] ?? 0) < 9 ? -1 : 1) }))
    z.zuege = new Zuege(licht, ZUEGE_HOUSEGARDEN); z.hatFarbe = licht.gruppen.some(g => g.rolle === 'farbe') // Räume bis w2 haben diese Lampe noch nicht
  },
  moment(z, e) {
    const neuePlatte = (e.von ?? z.vorher) === 'uebergang'; if ((!z.plattenRuhe && e.nach === 'drop') || neuePlatte) z.farbfolge++
    if (neuePlatte) z.platte = e.schlag
    if (e.nach === 'drop') z.welle = e.schlag
  },
  /** Jedes Wort macht eine Scheibe an. Linke Hand Rot und Gelb, rechte Hand Grün und Blau. */
  schild(z, e) {
    const s = z.hand.l > z.hand.r ? 'l' : 'r', k = (s === 'l' ? 0 : 2) + z.hand2[s]++ % 2; z.glut[k] = e.schlag; z.kraft[k] = e.sauber ? 1 : .55
    z.handWort[s] = e.schlag
  },
  /** Jede Note hat ihre Lampe. Dieselbe Lampe nie schneller als im Schlag. */
  motiv(z, n) {
    z.motivSchlag = n.schlag; const L = z.leiter; if (!L.length) return
    const i = Math.round(klemm(n.stufe / 9) * (L.length - 1)), j = [i, i + 1, i - 1].find(q => L[q] != null && n.schlag - z.note[L[q]].schlag >= .95); if (j != null) z.note[L[j]] = { schlag: n.schlag, kraft: n.kraft ?? 1 }
  },

  bild(z, s, lampe, licht, t, dt) {
    const M = z.moment, treibend = M === 'aufbau' && z.art === 'treibend', ziel = treibend ? BILD.groove : BILD[M] ?? BILD.groove, m = z.mischung, jetzt = M === 'drop', tempo = M === 'halt' ? .10 : M === 'break' ? 2.2 : M === 'ausklang' || M === 'ende' ? 4 : M === 'rollen' ? 2.5 : 1.3
    // Der Drop geht in einem einzigen Rechenschritt auf: Läuft etwas nach und kommt das nächste Bild spät, zählt das Auge einen zweiten Blitz. Danach wandert nur noch die Farbe.
    const folge = (alt, neu, tau) => jetzt ? neu : naehert(alt, neu, dt, tau)
    for (let i = 0; i < m.length; i++) m[i] = folge(m[i], ziel[i], tempo)
    const [kro, fra, lam, sch, pfl, pai, wan, the, flu, str, kug, neb, , geg] = m, f = z.fortschritt, schlag = rest(s, 1), seit = s - z.welle, lebt = M === 'drop' || M === 'rollen', ruhig = z.ruht ? .6 : 1
    z.tag = naehert(z.tag, z.nacht, dt, 2); const T = tageszeit(z.tag), glas = T.glas, nachts = 1 - glas; z.scheibenTag = glas // das lesen auch die Abläufe in zuege_housegarden.js
    const w = name => { const x = z.wirkung.get(name); return x && s >= x.schlag ? { alt: s - x.schlag, k: x.staerke } : null }
    /** Kommt in anderthalb Schlägen, bleibt eine Weile, geht langsam. */
    const an = (name, bleibt = 6, geht = 10) => { const x = w(name); return x && (M !== 'halt' || ['fenster', 'wind', 'regen', 'daemmerung'].includes(name)) ? x.k * weich(x.alt / 1.5) * huelle(Math.max(0, x.alt - bleibt), geht) : 0 }
    const aus = Math.max(an('dunkel', 4, 6), .8 * an('augen_zu', 3, 5), .5 * an('still', 6, 6)), dimm = lebt ? 1 : 1 - .82 * aus, weniger = 1 - .45 * Math.max(an('bass_weg', 6, 5), an('kick_weg', 6, 5), .7 * an('dumpf', 6, 6))
    const heller = 1 + .30 * an('hell') + .15 * an('laecheln') + .12 * an('klatschen', 2, 3), fenster = an('fenster', 8, 14), wind = an('wind', 8, 10), regen = an('regen', 12, 16), daemmert = an('daemmerung', 16, 24)
    // Der Bass fällt (z.tausch kommt aus licht.js): Bis zur neuen Platte holt das Zimmer Luft
    z.luft = naehert(z.luft ?? 0, s >= z.tausch?.ab && s < z.tausch.schlag - .1 ? 1 : 0, dt, .35); const atmet = 1 - .62 * z.luft
    // Die Scheiben behalten ihren Einfall. Erst dahinter nimmt der Raum Farbe an.
    z.bunt = folge(z.bunt ?? 0, lebt ? 1 : 0, 1.6)
    // Am Tag gehen die Lampen zurück, im Drop kommen sie wieder: Dann kippt das Zimmer vom Tageslicht in die Farben der Scheiben
    const drin = T.innen + (1 - T.innen) * .8 * z.bunt, innen = drin * dimm * ruhig * atmet
    // Solange die Tonfolge des Spielers klingt, treten die Lampen der Leiter zurück, sonst sieht man die Note nicht
    const spielt = lebt ? huelle(Math.max(0, s - z.motivSchlag - 5), 4) : 0
    const mitNote = (i, a) => { const n = z.note[i], alt = s - n.schlag; return a * (1 - .62 * spielt) + (alt >= 0 ? 1.15 * n.kraft * weich(alt / .22) * huelle(Math.max(0, alt - .3), 1.7) : 0) }

    // Nachts bleibt am Ende der Kronleuchter stehen. Am Tag bleibt das Fenster.
    const tag = T.nacht < .5, stoss = 1 + .20 * f * huelle(schlag, .9), zieht = g => {
      if (g.rolle === 'kronleuchter' && !tag) return (1 + 2.4 * f) * stoss
      const ab = g.rolle === 'kronleuchter' ? .80 : GEHT[g.rolle]; return ab == null ? 1 : 1 - weich((f - ab - .07 * (g.nr ?? 0)) / .07)
    }
    const setze = treibend ? (i, c, a) => lampe(i, c, a * zieht(licht.gruppen[i])) : lampe

    // Vier Wellen im Viertelabstand: Ihre Summe ist immer 1,5, das Zimmer bleibt gleich hell, nur die Farbe wandert. Rot darf erst später kommen, bis dahin hält Gold seinen Anteil.
    const welle = k => (.5 + .5 * Math.cos(TAU * (seit / 16 - FOLGE[k] / 4 - .06))) ** 2
    const rotDa = weich((seit - 1) / 5), teil = [welle(0) * rotDa, welle(1) + welle(0) * (1 - rotDa), welle(2), welle(3)], zug = [0, 1, 2].map(c => WELLE.reduce((m, w, k) => m + w[c] * teil[k], 0) / 1.5)
    // Die Lampen hinter den Scheiben treffen vor allem die Leute, die davor stehen. Die Farbe gehört zuerst in den Raum, also ziehen Wand und Balken satt mit. Die Fluter zielen auf die Tanzfläche und bleiben warm: Auf Gesichtern liegt immer Lampenlicht, Farbe kommt nur von der Seite
    const dran = teil.reduce((m, x) => m + x * x, 0) || 1, wandton = [0, 1, 2].map(c => WANDTON.reduce((m, w, k) => m + w[c] * teil[k] * teil[k], 0) / dran), mitZug = c => mische(c, wandton, .95 * z.bunt)
    // Je kühler die Wand, desto wärmer und kräftiger das Licht auf den Gesichtern: Blau allein macht Haut grau. Grün bleibt ohne Ausgleich, sonst wird die Haut satter als die Wand. Am Morgen wärmt schon die Sonne
    const kuehl = z.bunt * klemm(teil[3]) ** 1.5 * (1 - .7 * T.gold), gesicht = mische(WARM, GLUT, kuehl)
    for (let i = 0; i < licht.gruppen.length; i++) {
      const g = licht.gruppen[i]; let a
      switch (g.rolle) {
        case 'laterne': lampe(i, HELL, T.nacht * (.09 + .43 * glas) * (1 + .5 * fenster * T.nacht) * (1 + .06 * wind * Math.sin(s * .9))); break
        case 'blau': lampe(i, mische(HELL, [.82, .92, 1], regen), (T.blau + .30 * daemmert * (1 - T.blau)) * (1 - .35 * regen) * (1 + .35 * fenster)); break
        case 'gold': lampe(i, HELL, T.gold * (1 - (z.hatFarbe ? .55 : 0) * T.farbe) * (1 - .55 * regen) * (1 + .05 * wind * Math.sin(s * .7) * Math.sin(s * .23))); break
        // Die Sonne ist gestiegen und fällt durch die bunten Gläser auf Pult, Boden und Schultern: Gold geht zurück, Farbe kommt. Mehr als drei Viertel macht die Tafel grau
        case 'farbe': lampe(i, HELL, .72 * T.farbe * (1 - .70 * regen) * (1 + .20 * fenster) * (1 + .05 * wind * Math.sin(s * .7) * Math.sin(s * .23))); break
        case 'scheibe': {
          // Vier Farben, jede atmet für sich. Im Drop herrscht immer eine, die nächste läuft schon herein: alle vier zugleich wären Weiß.
          const k = g.nr, atem = .62 + .38 * Math.cos(TAU * (s / 48 - k / 4)), alt = s - z.glut[k], wort = z.kraft[k] * weich(alt / .6) * huelle(Math.max(0, alt - 1), 14) * (alt >= 0 ? 1 : 0)
          const treibt = lebt ? .08 + .92 * teil[k] * (1 + .12 * huelle(Math.max(0, seit), 6)) : atem, reihum = fenster * (.5 + .5 * Math.cos(TAU * (s / 8 - k / 4)))
          const neu = s - z.platte - k * .75, gruss = lebt || M === 'halt' ? 0 : .70 * weich(neu / 1.6) * huelle(Math.max(0, neu - 3), 12) // die neue Platte: eine Scheibe nach der anderen
          a = sch * treibt * (.10 + .90 * glas) + (.35 + .65 * glas) * (gruss + (lebt ? .35 : .75) * wort * (M === 'aufbau' ? 1 - f : 1) * (M === 'halt' ? 0 : 1) + .7 * reihum + (k ? -.5 * an('rot') * sch * glas : .9 * an('rot', 8, 10))) // nachts glimmt das Glas nur, wenn der Spieler es weckt
          a = klemm(a * (1 - .78 * (1 - .9 * z.bunt) * weich((z.tag - .40) / .45)) * dimm * ruhig * atmet * heller, 0, lebt ? (k ? 5 : 1.9) : 1.4 + .3 * T.nacht) // am Tag braucht die Scheibe keine Lampe mehr. Rot höchstens 1,9: darüber holt es nach dem Blitzschutz zu schnell auf
          if (!k) a = z.scheibe[0] + klemm(a - z.scheibe[0], -2.6 * dt, 2.6 * dt) // Rot schwillt nur, in beide Richtungen
          z.scheibe[k] = a; setze(i, GLAS[k], mitNote(i, a * (k === 3 ? 1 - .2 * z.bunt * (1 - T.gold) : 1) * (1 + (GLEICH[k] - 1) * z.bunt))); break
        }
        case 'kronleuchter': a = kro * innen * heller * (1 + .035 * Math.sin(s * 1.1 + 1) + .05 * wind * Math.sin(s * 2.3)); setze(i, F.gluehbirne, .22 * mitNote(i, a)); break // Die Birnen selbst sind so hell, dass sonst nur ein Lichtfleck bleibt und kein Leuchter
        case 'fransen': a = fra * (.55 + .45 * T.innen) * (1 - .45 * aus) * heller * (1 + .025 * Math.sin(s * .5)); setze(i, F.gluehbirne, mitNote(i, a) * (M === 'halt' ? .5 : 1)); break
        case 'kette': { let wort = 0; for (const k of g.nr ? [2, 3] : [0, 1]) { const alt = s - z.glut[k]; if (alt >= 0) wort = Math.max(wort, z.kraft[k] * weich(alt / .6) * huelle(Math.max(0, alt - 1), 10)) } // nachts antwortet statt der Scheibe die Kette auf der Seite der Hand
          setze(i, F.gluehbirne, (lam * (1 + .25 * nachts) + (M === 'aufbau' || M === 'halt' ? 0 : .40) * wort * nachts) * innen * heller * weniger * (1 + .16 * huelle(rest(s + g.nr, 2), 1.4) * (M === 'groove' || lebt ? .4 + .6 * z.druck : 0))); break }
        case 'stehlampe': setze(i, F.gluehbirne, Math.max(lam, .35 * fra) * innen * heller); break
        case 'popcorn': { const p = an('popcorn', 6, 8), hopp = p ? .22 * p * huelle(rest(s, 1), .7) : 0; setze(i, mische(F.gluehbirne, F.weiss, .25), .10 * the * dimm * (.55 + .45 * T.innen) * (1 + .7 * p + hopp)); break }
        case 'bar': setze(i, F.gluehbirne, the * innen * (1 + .6 * an('glas') + .3 * an('klick', 1, 2))); break
        case 'aquarium': setze(i, [.45, .92, 1], Math.max(.15, the) * dimm * (M === 'halt' ? .1 : 1) * (.8 + .12 * Math.sin(s * .31) + .5 * an('tropfen'))); break
        case 'pflanzen': a = pfl * innen * heller * (.75 + .25 * Math.sin(TAU * (s / 32 + g.nr / 3))) * (1 + .25 * wind * Math.sin(s * 1.3 + g.nr * 2) + .4 * an('voegel')); setze(i, mische(LAUB, g.nr === 1 ? MOOS : this.neonfarbe(z, g.nr / 2), lebt ? .55 : g.nr === 1 ? .8 : .12), a); break
        case 'pailletten': a = pai * innen * weniger * (lebt ? .70 + 1.10 * huelle(schlag, .55) : .82 + .18 * Math.sin(TAU * s / 8)) + .5 * an('glas'); // im Drop funkelt der Vorhang auf jedem Schlag
          setze(i, mische(F.weiss, this.neonfarbe(z, .1), .3), mitNote(i, a)); break
        case 'ente': a = (.22 * klemm(pfl * 2) + .30 * pai) * innen + .95 * Math.max(an('ente', 8, 10), .6 * an('quietschen', 2, 4), .5 * an('huepfen', 3, 4)); setze(i, F.weiss, mitNote(i, a)); break
        case 'roehren': a = (.25 * lam + .75 * pai) * innen * weniger; setze(i, mische(F.neonorange, F.gold, .45), mitNote(i, a)); break
        case 'wand': {
          // Auf dem Ocker mischen sich das zurückkehrende Blau und das jetzt
          // durchgehende Sonnenlicht zu Grau. Der Putz bleibt bei Tag warm,
          // während die blaue Scheibe und der Balken ihre Farbe weitertragen.
          const ton = mitZug(mische(ROSE, F.gluehbirne, .5))
          const sonnenwand = mische(ton, WANDTON[1], T.gold * z.bunt * klemm(teil[3] * 2))
          setze(i, sonnenwand, wan * (.30 + .70 * glas) * innen * heller * weniger)
          break
        }
        case 'balken': setze(i, mitZug(mische(this.neonfarbe(z, .9), ROSE, .35)), .8 * Math.min(wan, 1) * (1 + nachts * (.8 + z.bunt)) * innen * weniger); break
        case 'fluter': { const h = s - (g.seite === 'l' ? z.hand.l : z.hand.r); setze(i, mische(mische(this.neonfarbe(z, g.seite === 'l' ? .2 : .8), F.weiss, .22), gesicht, .9 * z.bunt), (1 + 1.8 * kuehl) * flu * innen * weniger * (1 - .2 * (1 - z.bunt) * (1 - huelle(h, 1.5)))); break }
        // Von hinten durch den Dunst: davor stehen die Menschen als Umriss. Nachts warm, im Drop in der Farbe des Bildes, am Tag übernimmt das Fenster
        case 'gegen': setze(i, mische(F.gluehbirne, lebt ? zug : this.neonfarbe(z, .5), lebt ? .45 : .15), geg * (.30 + .70 * T.innen) * dimm * ruhig * atmet * weniger * (.9 + .1 * Math.sin(TAU * s / 24))); break
        case 'pult': setze(i, F.weiss, (M === 'halt' ? .10 : M === 'einlass' ? .24 : .60) * (1 - .3 * aus) * (1 - .35 * T.gold)); break
        case 'bildschirm': setze(i, F.kalt, .5); break
        case 'tafel': a = M === 'halt' ? .02 : M === 'einlass' ? .05 + .12 * f : .30 + .20 * f + .08 * huelle(Math.min(s - z.hand.l, s - z.hand.r), .8); setze(i, M === 'aufbau' ? mische(F.gluehbirne, F.weiss, f) : F.gluehbirne, a); break
      }
    }
    const A = licht.aus; A.nebel = klemm(neb + .12 * T.blau * (1 - neb) + .10 * an('summen'))
    A.belichtung = 1 + .12 * T.gold
    A.biss = .05
    A.kugel.an = kug * (.35 + .65 * drin) * weniger + .8 * an('kugel', 16, 16); A.kugel.drehung = s * .008; A.kugel.farbe = mische(F.weiss, this.neonfarbe(z, .5), M === 'break' ? .1 : .45)
    this.strahler(z, s, str * (treibend ? 1 - weich(f / .6) : 1) * weniger * (1 - .5 * T.gold * (1 - z.bunt)) * dimm * ruhig, A, lebt, zug)
    z.drin = innen; z.kegelton = lebt ? mische(zug, WARM, .45) : this.neonfarbe(z, .5); z.zuege.male(z, s, dt, dimm) // Die Abläufe aus zuege_housegarden.js fahren über das fertige Bild

    // Handantwort nach den Abläufen, vor antwort.js, Trägheit und Blitzschutz.
    // Ergänzt pflanzen_links/rechts und spots_links/rechts aus antwort.js um zehn räumlich getrennte Zimmerlampen; scheiben_rot, Wand, Balken und Fenster bleiben unberührt.
    const voll = licht.voll ?? (z.sanft === false)
    const aktiv = handStand(z, s, dt, voll)
    const grossDimm = 1 - .85 * (z.zuege?.grossAnteil ?? 0)
    anklopfen(z, s, dt, licht, lampe, dimm * atmet * grossDimm)
    if (aktiv) {
      const handMoment = M === 'halt' || M === 'einlass' || M === 'gehen' || M === 'ende' ? 0
        : M === 'drop' ? .55 * weich((seit - 4) / 4)
        : M === 'rollen' || M === 'break' ? .70
        : M === 'aufbau' ? (treibend ? .65 : .55 - .15 * weich(f))
        : M === 'ausklang' ? .45 : 1
      const handKraft = handMoment * dimm * ruhig * atmet * grossDimm * (1 - .38 * z.handDichte)
      if (handKraft > 1e-4) {
        const hw = z.handWert, sw = z.handSeiteWert
        const hl = bund(hw[0], hw[1], bund(hw[2], hw[3], bund(hw[4], sw.l)))
        const hr = bund(hw[5], hw[6], bund(hw[7], hw[8], bund(hw[9], sw.r)))
        const innenHand = .45 + .55 * T.innen, glasHand = .30 + .70 * glas, freiLeiter = 1 - .75 * spielt
        const kIn = handKraft * innenHand, kGl = handKraft * glasHand * freiLeiter, kInL = kIn * freiLeiter
        const pEnte = bund(hw[0], .30 * sw.l)
        const pKetL = bund(hw[1], hw[3], .60 * sw.l), pKetR = bund(hw[8], .40 * hw[9], .60 * sw.r)
        const pGelb = bund(hw[2], .28 * hw[6]), pGruen = bund(hw[1], hw[3], .40 * sw.l), pBlau = bund(hw[0], .35 * hw[2])
        const pKro = bund(hw[4], hw[5])
        const pPai = bund(hw[6], .35 * hw[7], .40 * sw.r), pRoe = bund(hw[7], .35 * hw[6], .35 * sw.r)
        const pFra = bund(hw[9], .35 * hw[8], .40 * sw.r), pSteh = bund(hw[9], .45 * hw[8]), pBar = bund(.45 * hw[8], .30 * hw[7])
        const paiTon = mische(F.weiss, this.neonfarbe(z, .1), .3)
        for (let i = 0; i < licht.gruppen.length; i++) {
          const g = licht.gruppen[i]
          switch (g.rolle) {
            case 'ente': if (pEnte > 1e-4) setze(i, ENTE_TON, (voll ? .20 : .11) * pEnte * kInL); break
            case 'kette': { const p = g.nr === 0 ? pKetL : pKetR; if (p > 1e-4) setze(i, F.gluehbirne, (voll ? .24 : .14) * p * kIn); break }
            case 'scheibe': {
              if (g.nr === 0) break // scheiben_rot bleibt unberührt (sattes Rot)
              const p = g.nr === 1 ? pGelb : g.nr === 2 ? pGruen : pBlau
              if (p > 1e-4) setze(i, GLAS[g.nr], (voll ? .20 : .10) * p * kGl); break
            }
            case 'kronleuchter': if (pKro > 1e-4) setze(i, F.gluehbirne, (voll ? .085 : .048) * pKro * kInL); break
            case 'pflanzen': if (g.nr === 1 && pKro > 1e-4) setze(i, MOOS_HAND, (voll ? .18 : .10) * pKro * kIn); break
            case 'pailletten': if (pPai > 1e-4) setze(i, paiTon, (voll ? .28 : .15) * pPai * kInL); break
            case 'roehren': if (pRoe > 1e-4) setze(i, ROEHRE_HAND, (voll ? .24 : .13) * pRoe * kInL); break
            case 'fransen': if (pFra > 1e-4) setze(i, F.gluehbirne, (voll ? .24 : .14) * pFra * kInL); break
            case 'stehlampe': if (pSteh > 1e-4) setze(i, F.gluehbirne, (voll ? .20 : .12) * pSteh * kIn); break
            case 'bar': if (pBar > 1e-4) setze(i, F.gluehbirne, (voll ? .14 : .08) * pBar * kIn); break
            case 'fluter': {
              // Nach zuege.male kann spots in Break oder Aufbau auf 0 stehen; ein winziger farbiger Grundton verhindert neutrales Weiß in antwort.js.
              const p = g.seite === 'l' ? hl : hr
              if (p > 1e-4 && (M === 'break' || M === 'aufbau')) {
                const r = licht.roh, o = i * 3
                if (!r || Math.max(r[o], r[o + 1], r[o + 2]) < .002) {
                  lampe(i, mische(mische(this.neonfarbe(z, g.seite === 'l' ? .2 : .8), F.weiss, .22), gesicht, .9 * z.bunt), .004)
                }
              }
              break
            }
          }
        }
        if (!spielt && A.strahler.length) {
          const kStr = (voll ? .16 : .10) * handKraft * (treibend ? 1 - weich(f / .6) : 1)
          for (let i = 0; i < A.strahler.length; i++) {
            const x = z.koepfe?.[i]?.x ?? (i % 2 ? 1 : -1), p = x < 0 ? hl : hr
            if (p > 1e-4) A.strahler[i].staerke += kStr * p
          }
        }
      }
    }
    // Antwort bei Tagesanbruch auf fertige Wörter, wenn drinnen und die Scheiben dem Morgenlicht weichen.
    const fruehSpur = weich((z.tag - .45) / .35) * (M === 'halt' || M === 'einlass' || M === 'gehen' || M === 'ende' || lebt ? 0 : 1) * dimm * ruhig * atmet * grossDimm
    if (fruehSpur > 1e-4) {
      const wl = z.handWort.l > -90 && s >= z.handWort.l ? huelle(s - z.handWort.l, 8) : 0
      const wr = z.handWort.r > -90 && s >= z.handWort.r ? huelle(s - z.handWort.r, 8) : 0
      if (wl > 1e-4 || wr > 1e-4) {
        const paiTon = mische(F.weiss, this.neonfarbe(z, .1), .3)
        for (let i = 0; i < licht.gruppen.length; i++) {
          const g = licht.gruppen[i]
          if (wl > 1e-4 && g.rolle === 'ente') setze(i, ENTE_TON, .14 * wl * fruehSpur)
          else if (wl > 1e-4 && g.rolle === 'kronleuchter') setze(i, F.gluehbirne, .04 * wl * fruehSpur)
          else if (wr > 1e-4 && g.rolle === 'pailletten') setze(i, paiTon, .18 * wr * fruehSpur)
          else if (wr > 1e-4 && g.rolle === 'fransen') setze(i, F.gluehbirne, .12 * wr * fruehSpur)
        }
      }
    }
  },
  /** Leuchtkreide auf den Schiefertafeln: die Farben der Scheiben, mit Weiß verrieben. */
  neonfarbe(z, tiefe) { const p = PAARE[(z.farbfolge ?? 0) % PAARE.length]; return mische(mische(p[0], p[1], tiefe), KREIDE, .30) },
  /** Wenige weiche Kegel, die langsam durchs Zimmer wandern. Im Break nur einer, der die Kugel und den Dunst sucht. */
  strahler(z, s, staerke, A, lebt, zug) {
    const n = A.strahler.length
    for (let i = 0; i < n; i++) {
      const b = A.strahler[i], k = z.koepfe?.[i] ?? { x: i % 2 ? 1 : -1, zur: -1 }, p = i / Math.max(1, n) * TAU, mitte = Math.atan2(-k.x, 4.2), langsam = z.moment === 'break' || (z.moment === 'aufbau' && z.art !== 'treibend')
      b.dreh = mitte + (langsam ? .22 : .34) * Math.sin(s * TAU / (langsam ? 96 : 32) + p); b.neig = (k.zur < 0 ? -1.02 : -1.22) + (langsam ? .05 : .08) * Math.sin(s * TAU / 64 + p * 2) // so steil, dass kein Kegel die Tafel (5 m, 2,3 bis 3,1 m hoch) trifft: Das Licht fällt auf die Leute
      const welle = .55 + .45 * Math.cos(TAU * (s / 16 - i / n)); b.staerke = staerke * (langsam ? (i === z.farbfolge % n ? 1.5 : 0) : lebt ? .55 + .45 * welle : welle)
      b.farbe = langsam ? F.weiss : lebt ? mische(zug, WARM, .45) : this.neonfarbe(z, i / Math.max(1, n - 1)); b.kegel = langsam ? 9 : 13; if (z.moment === 'halt') b.staerke = 0
    }
  }
}
