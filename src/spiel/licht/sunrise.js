import {RECHT as recht304,darf as darf304} from '../kern/rechte.js'
/**
 * Lichtbuch Sunrise. Klein, warm, voller Farbe: Eine satte Farbe liegt über allem und bleibt lange stehen. Dann wechselt sie im richtigen Moment auf einen Schlag.
 * Das Licht sitzt hinter den schwebenden Quadern und läuft als Saum an ihren Kanten entlang, die Quader selbst bleiben dunkel. Dazu wenige warme Punkte: Isolatorlampen, Flaschenregal, Pultlampe.
 * Buchstabe: Der Saum, das Fensterrohr links und die Pfeilerlampe rechts antworten im Gegenspiel auf die Hand, während die Gegenseite leicht nachgibt. Er flackert nicht. Wort: Eine Welle läuft über die Quader vom Pult zur Bar, und die Theke fängt sie auf.
 * Fehlerfreie Zeile: Die zweite Farbe nimmt sich den nächsten Quader. Aufbau und Drop geben ihn zurück.
 * Neue Platte und jeder Drop: die nächste Farbwelt. Im Drop ist sie sofort da, sonst zieht sie vom Pult nach hinten durch den Raum. Rot kommt nur so, nie im Drop.
 *
 * Die Jalousien sind zu. Ab dem Morgengrauen glühen nur dünne Ritzen, und jeder ahnt, dass draußen längst Tag ist.
 * Höhepunkt, ein einziges Mal: Im Aufbau gehen die Lampen aus, in der Stille stehen nur noch die Ritzen. Der letzte Buchstabe lässt die Jalousien hochfahren, die Sonne fällt flach durch alle Fenster auf Köpfe, Bar und Dunst.
 * Sie bleiben offen, bis der Raum zu Ende ist. Ab da ist Tageslicht der Hauptzustand: Die Lampen treten zurück, an der Decke bleibt ein Hauch Farbe, die Sonne wandert, ab und zu zieht eine Wolke vorbei.
 * Auf der Eins geht keine einzige Lampe an, es kommt nur die Sonne. Vor jedem weiteren Drop schiebt sich so eine Wolke vor, und auf der Eins kommt die Sonne wieder. Es wird nie mehr dunkel, und nichts blitzt.
 */
import { mische } from './farben.js'
import { huelle, klemm } from './licht.js'
import { Zuege } from './zuege.js'
import { ZUEGE_SUNRISE } from './zuege_sunrise.js'

const WEISS = [1, .95, .88], BIRNE = [1, .66, .36], REGAL = [.55, .36, .18], PULT = [1, .74, .46], FRUEHROT = [1, .74, .48], FRUEH = [.52, .66, 1], TAGBLAU = [.80, .92, 1.12], DRAUSSEN = [1.05, .95, .86]
/** Farbe der Sonne: flach und orange, wenn die Jalousien aufgehen, später heller. */
const SONNE = [[1, .62, .30], [1, .78, .54]]
const SOFORT = 1e-6
const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))

/** Zwei Farben je Platte, linear. ruhig: enthält sattes Rot, das darf nicht aufblitzen, also nie im Drop. */
export const WELTEN = [
  { name: 'magenta', haupt: [1, .05, .46], neben: [.28, .06, 1] }, { name: 'bernstein', haupt: [1, .42, .05], neben: [1, .05, .46] }, { name: 'tiefsee', haupt: [.05, .17, 1], neben: [.03, .80, .60] },
  { name: 'glut', haupt: [1, .045, .02], neben: [1, .42, .05], ruhig: true }, { name: 'violett', haupt: [.40, .06, 1], neben: [1, .05, .46] }, { name: 'moos', haupt: [.40, 1, .07], neben: [1, .42, .05] }
]
/** Die sieben Lichtfelder hinter den Quadern. x: von den Fenstern (-1) bis zu den Pfeilern (1), q: vom Pult (0) bis zur Bar (1). */
export const FELDER = [['decke_a', 0, 0], ['decke_b1', -1, .45], ['decke_b2', 0, .45], ['decke_b3', 1, .45], ['decke_c1', -1, 1], ['decke_c2', 0, 1], ['decke_c3', 1, 1]].map(([name, x, q], nr) => ({ name, x, q, nr }))
/** Welche Felder die zweite Farbe tragen. Nach einer fehlerfreien Zeile kommt das nächste Feld aus NIMMT dazu. */
const TEILUNG = [[], [4, 5, 6], [1, 4], [3, 6]], NIMMT = [5, 4, 6, 2]

/** Wie die Jalousien aufgehen. bleibt: offen bis zum Ende. Mit bleibt: false schließen sie nach `takte` Takten wieder. wie: 'alle' zugleich oder 'reihe' vom Pult zur Bar. */
export const OEFFNEN = { bleibt: true, takte: 12, wie: 'alle', reihe: 2, motor: 2.6 }
export const SPAET = .82 // Den Gipfel gibt es je Raum genau einmal (boegen.js), er öffnet immer. Kam bis zu diesem Anteil der Raumzeit keiner, öffnet der nächste Drop
export const SONNENWECHSEL = 384 // Schläge nach dem Öffnen: Hinter einer Wolke rückt die Sonne ein Stück weiter
/** Wie weit Fenster nr offen ist, o Schläge nach dem Startsignal. Der Motor läuft an und bremst weich. */
export function hub(o, nr, bpm, { wie, reihe, motor } = OEFFNEN) {
  const lang = motor * bpm / 60, start = wie === 'reihe' ? nr / 5 * Math.max(0, reihe * 4 - lang) : nr * .08, x = klemm((o - start) / lang); return x - Math.sin(x * Math.PI * 2) / (Math.PI * 2) * .55
}
/** Wie viel Sonne die Wolken wegnehmen, 0 bis 1. Beim Sonnenwechsel ist sie ganz weg, sonst gäbe es doppelte Schatten. */
export function wolke(o) { const w = Math.abs(o - SONNENWECHSEL), klein = Math.sin(o * Math.PI / 104 - .9); return Math.max(1 - weich((w - 6) / 18), .42 * weich((klein - .55) / .4)) }

/** Je Moment: [Decke, Röhren, Theke, warme Punkte, Bild, feste Strahler, Gegenlicht, Pfeilerlampen, Fläche, Köpfe, Boxen, Tafel, Dunst] */
const BILD = {
  einlass: [.06, 0, .06, .5, .02, 0, 0, 0, 0, 0, 0, .06, .40], ankommen: [.34, .10, .24, .9, .05, .06, 0, .05, .03, .15, .10, .30, .36], groove: [.52, .22, .16, .8, .04, .12, .04, .03, .05, .40, .15, .30, .40], klein: [.34, .10, .20, .9, .05, .06, 0, .05, .03, .20, .10, .28, .40],
  break: [.20, .02, .10, .8, .03, .02, .03, 0, .02, .10, .05, .24, .56], aufbau: [.40, .16, .08, .5, .02, .08, .08, 0, .04, .35, .10, .30, .55], halt: [0, 0, 0, .03, 0, 0, 0, 0, 0, 0, 0, .04, .62],
  drop: [.92, .90, .36, .8, .10, 1.30, .32, .05, .16, 1.3, .50, .30, .62], rollen: [.70, .45, .26, .8, .06, .60, .12, .04, .08, .80, .35, .30, .50], uebergang: [.42, .14, .26, .9, .06, .08, .02, .05, .04, .25, .12, .30, .40],
  gehen: [.20, .05, .20, .8, .04, 0, 0, .05, .02, 0, .05, .24, .36], ausklang: [.22, .05, .22, .9, .05, 0, 0, .06, .02, .05, .05, .22, .40], ende: [.10, 0, .16, .9, .04, 0, 0, .06, 0, 0, 0, .10, .36], rast: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .3]
}
/** Die Bilder, in denen der Drop steht. Faktoren auf Röhren, Theke, Gegenlicht, Fläche. feld(F, b): Anteil je Feld auf Schlag b. kopf(k): [zur Mitte gedreht, Neigung, Stärke]. */
export const DROPBILD = [
  { name: 'Alles', rohr: 1, theke: 1, gegen: 1, voll: 1, feld: () => 1, kopf: k => [.10 + .5 * k.o, -.34, 1] },
  { name: 'Schachbrett', rohr: .5, theke: .6, gegen: .6, voll: .5, feld: (F, b) => (F.nr + b) % 2 ? .16 : 1.25, kopf: k => [0, -1.2, .9] },
  { name: 'Von der Bar', rohr: .2, theke: 2.6, gegen: 1.9, voll: .25, feld: F => .12 + 1.0 * F.q, kopf: k => [-.25, -.22, k.r === 2 ? 1.3 : .2] },
  { name: 'Fensterseite', rohr: 2.1, theke: .3, gegen: .5, voll: .5, feld: F => F.x < 0 ? 1.4 : F.x ? .22 : .5, kopf: k => [k.links ? .7 : -.7, -.30, .8] }
]
const r = (rolle, flaeche, mehr) => ({ rolle, flaeche, ...mehr })
const ROLLEN = [
  ...FELDER.map(F => [new RegExp(`^${F.name}`), r('decke', F.nr ? .055 : .04, { nr: F.nr, tiefe: F.q, seite: F.x < 0 ? 'l' : F.x ? 'r' : 'm' })]),
  [/^rohr_1/, r('rohr', .05, { seite: 'l', tiefe: 0 })], [/^rohr_2/, r('rohr', .04, { seite: 'l', tiefe: 1 })], [/^theke/, r('theke', .08)], [/^isolator/, r('birne', .02, { traege: true })], [/^regal/, r('regal', .02, { traege: true })], [/^bild(?!schirm)/, r('bild', .04, { traege: true })],
  [/^strahl_links/, r('strahl', .04, { seite: 'l' })], [/^strahl_rechts/, r('strahl', .04, { seite: 'r' })], [/^gegen/, r('gegen', .12)], [/^industrie/, r('industrie', .06, { seite: 'r', traege: true })], [/^voll/, r('voll', .40)], [/^arbeit/, r('arbeit', .45, { traege: true })], [/^boxen/, r('box', .05)],
  [/^ritzen/, r('ritzen', .05, { seite: 'l', traege: true })], ...[1, 2, 3].map(n => [new RegExp(`^himmel_${n}`), r('himmel', .16, { nr: n - 1, seite: 'l', traege: true })]), [/^sonne_a/, r('sonne', .30, { nr: 0, traege: true })], [/^sonne_b/, r('sonne', .30, { nr: 1, traege: true })], [/^aussen/, r('aussen', .12, { seite: 'l', traege: true })],
  [/^notausgang/, r('not', .02, { traege: true })], [/^pultlicht/, r('pult', .03)], [/^bildschirm/, r('bildschirm', .02)], [/^tafel/, r('tafel', .09)]
]

export const sunrise = {
  rollen: ROLLEN,
  beginne(z, licht) {
    if(licht?.bus)(licht.saum304??=hoere304(licht)).leer()
    if(!licht.hoert291){
      licht.hoert291=true
      licht.bus.hoere('zeile-neu', e=>{
        licht.paar291=!!e?.text && !e.grundkurs && !e.probe && !e.fingerprobe &&
          !e.klopfen && !e.wahl && !e.daumenfolge && !/^[fj ]+a?$/i.test(e.text)
      })
    }
    Object.assign(z, {
      mischung: (BILD[z.moment] ?? BILD.ankommen).slice(), mal: 0, welt: 0, teilung: 0, sauber: 0, worte: [],
      glimm: [0, 0], impuls: [0, 0], impulsZiel: [0, 0], handWar: [z.hand.l, z.hand.r], fingerWar: Float32Array.from(z.finger),
      handZeit: [-9, -9], fingerOrt: [.35, .35], handDichte: 0, waage: 0, handUhr: 0,
      letzteNote: -1e9, offen: new Float32Array(8), auf: null, tag: 0, wolke: 0, biss: 0, blende: undefined,
      gipfelBald: false, ritz: undefined, saum: undefined, hinterlicht: null
    })
    z.felder = FELDER.map(F => ({ F, farbe: WELTEN[0].haupt.slice(), soll: WELTEN[0].haupt, ab: -1, note: null })); this.faerbe(z, 0, true)
    z.koepfe = (licht.raum.strahler ?? []).map((o, i) => { const [x, y] = o.ort ?? [0, 8]; return { nr: i, x, links: x < .3, o: klemm(Math.abs(x) / 4), r: y < 5.6 ? 0 : y < 9 ? 1 : 2, dreh: 0, neig: -1.1, an: 0, farbe: WELTEN[0].haupt.slice() } })
    if (!licht.panoramaHoert) { licht.panoramaHoert = true; licht.bus.hoere('zeile', e => { const y = licht.zustand; if (licht.buch === this && e.sauber && !y.auf && y.sauber < NIMMT.length) { y.sauber++; this.faerbe(y, licht.uhr.schlagAmOhr()) } }) }
    z.zuege = new Zuege(licht, ZUEGE_SUNRISE)
  },
  /** Verteilt die zwei Farben der Welt auf die Felder. sofort: im Drop, sonst zieht die Farbe vom Pult zur Bar. */
  faerbe(z, s, sofort = false) {
    const W = WELTEN[z.welt], neben = new Set([...TEILUNG[z.teilung], ...NIMMT.slice(0, z.sauber)])
    for (const f of z.felder) { const c = neben.has(f.F.nr) ? W.neben : W.haupt; if (sofort) { f.farbe = c.slice(); f.soll = c; f.ab = -1 } else if (f.soll !== c) { f.soll = c; f.ab = s + f.F.q * 6 } }
  },
  naechsteWelt(z, drop) { do z.welt = (z.welt + 1) % WELTEN.length; while (drop && WELTEN[z.welt].ruhig) },
  /** Gehen die Jalousien mit diesem Drop auf? */
  jetztAuf: (z, gipfel) => !z.auf && (gipfel || z.nacht >= SPAET),
  moment(z, e, licht) {
    if (!z.felder) return
    const M = e.nach; if (M === 'aufbau') z.gipfelBald = !!e.gipfel
    if (M === 'halt' && this.jetztAuf(z, z.gipfelBald)) licht.bus.sende('jalousien', { schlag: e.drop, auf: true, wie: OEFFNEN.wie, takte: OEFFNEN.reihe }) // Der Klang braucht das Signal vorher, damit der Motor auf der Eins anläuft
    if (M === 'drop') { z.mal++; z.sauber = 0; if (this.jetztAuf(z, e.gipfel)) this.oeffne(z, e.schlag, licht); if (!z.plattenRuhe || WELTEN[z.welt].ruhig) this.naechsteWelt(z, true); z.teilung = 0; this.faerbe(z, e.schlag, true) }
    else if (M === 'aufbau') { z.sauber = 0; this.faerbe(z, e.schlag) }
    else if (M === 'rollen' || M === 'klein' || M === 'break') { z.teilung = (z.teilung + 1) % TEILUNG.length; this.faerbe(z, e.schlag) }
    if ((M === 'ausklang' || M === 'ende') && !z.auf) { this.oeffne(z, e.schlag, licht); licht.bus.sende('jalousien', { schlag: e.schlag, auf: true, wie: OEFFNEN.wie, takte: OEFFNEN.reihe }) } // Kam kein Gipfel mehr, gehen sie zum Schluss von selbst auf
  },
  /** gipfelWar trägt den Namen des Raums, in dem die Jalousien offen stehen. Wer nach einem Neustart zurückkommt, bekommt ihn vom Spiel wieder und steht sofort im Tageslicht (siehe bild). */
  oeffne(z, schlag, licht) { if (OEFFNEN.bleibt) z.gipfelWar = licht.raum.name; z.auf = { ab: schlag, zu: OEFFNEN.bleibt ? Infinity : schlag + OEFFNEN.takte * 4, gemeldet: false, bpm: licht.uhr.bpmBei?.(schlag) ?? 124 } },
  tausch(z, e) { if (!z.felder) return; this.naechsteWelt(z, z.plattenRuhe); z.teilung = (z.teilung + 1) % TEILUNG.length; this.faerbe(z, e.schlag) },
  schild(z, e) {
    z.worte.push({ s: e.schlag, k: e.sauber === false ? .65 : 1, seite: z.hand.r > z.hand.l ? 1 : -1 })
    if (z.worte.length > 3) z.worte.shift()
  },
  /** Das Motiv des Spielers im Drop: Jeder Ton ist ein Quader, tief an den Fenstern, hoch an den Pfeilern. */
  motiv(z, n, licht) {
    if (!z.felder) return; const L = [1, 4, 2, 5, 3, 6], eng = .38 * (licht.uhr.bpmBei?.(n.schlag) ?? 124) / 60, i = Math.round(klemm(n.stufe / 9) * 5), frei = j => L[j] != null && !(z.felder[L[j]].note && n.schlag - z.felder[L[j]].note.schlag < eng), j = [i, i + 1, i - 1].find(frei)
    z.letzteNote = n.schlag; if (j != null) z.felder[L[j]].note = n
  },
  /** nacht: Ritzen dunkel. morgengrauen: helle Ritzen. tag: ab dem Öffnen. So fragen die Texte. */
  tageszeit: z => z.auf ? 'tag' : z.nacht > .40 ? 'morgengrauen' : 'nacht',

  bild(z, s, setze, licht, t, dt) {
    licht.saum304?.bild(dt)
    const M = z.moment, f = z.fortschritt, drop = M === 'drop', flut = drop || M === 'rollen', m = z.mischung, ziel = BILD[M] ?? BILD.groove, tempo = drop ? SOFORT : M === 'halt' ? .06 : M === 'break' ? 1.6 : M === 'ausklang' ? 2.5 : 1; for (let i = 0; i < m.length; i++) m[i] = naehert(m[i], ziel[i], dt, tempo)
    const [dec, roh, the, war, bil, str, geg, ind, vol, kop, box, taf, dun] = m, seit = Math.max(0, s - z.letzterDrop), schlag = s - Math.floor(s), kick = huelle(schlag, 1.1)
    const dtS = dt > 0 && dt < 1 ? dt : 0, sanft = z.sanft !== false
    const w = name => { const x = z.wirkung.get(name); return x && s >= x.schlag ? { alt: s - x.schlag, k: x.staerke } : null }, an = (name, bleibt = 6, geht = 8, auf = 1) => { const x = w(name); return x && (M !== 'halt' || name === 'fenster' || name === 'sonne') ? x.k * weich(x.alt / auf) * huelle(Math.max(0, x.alt - bleibt), geht) : 0 }
    const T = z.tausch ?? { ab: -99, schlag: -99 }, luft = s >= T.ab && s < T.schlag ? 1 - .6 * weich((s - T.ab) / 1.5) : 1, streif = q => { const x = s - T.schlag - q * 4; return x < 0 || x > 16 ? 0 : weich(x / .4) * huelle(Math.max(0, x - .4), 4) }

    // Jalousien: wie weit jedes Fenster offen ist, und daraus der Tag
    if (!z.auf && z.gipfelWar && z.gipfelWar === licht.raum.name) this.oeffne(z, s - 64, licht) // schon einmal aufgegangen: Sie stehen einfach offen, ohne Fahrt und ohne Motor
    let offen = 0; const A = z.auf; if (A) { const zu = s >= A.zu; if (zu && !A.gemeldet) { A.gemeldet = true; licht.bus.sende('jalousien', { schlag: A.zu, auf: false, wie: OEFFNEN.wie, takte: OEFFNEN.reihe }) } for (let k = 0; k < 6; k++) { z.offen[k] = zu ? 1 - hub(s - A.zu, k, A.bpm) : hub(s - A.ab, k, A.bpm); offen += z.offen[k] / 6 } }
    const tag = z.tag = offen, o = A ? s - A.ab : -1, lampen = A && s < A.zu ? .05 : 1 - .95 * weich(tag * 1.6), gipfel = z.gipfelBald && (M === 'aufbau' || M === 'halt') && this.jetztAuf(z, true)
    z.wolke = o >= 0 ? wolke(o) : 0
    const dimm = (flut ? 1 : 1 - .85 * an('dunkel', 5) - .5 * an('augen_zu', 3) * (1 - an('dunkel', 5))) * luft, hell = an('hell') + .7 * an('weiss')

    // Farbe je Feld. Wörter ziehen sie für ein paar Schläge zu sich herüber, Rot kommt dabei langsam
    const ruf = [['rot', WELTEN[3].haupt], ['blau', WELTEN[2].haupt], ['gold', WELTEN[1].haupt], ['gruen', WELTEN[5].haupt]].map(([n, c]) => [an(n, 12, 14, 3), c]).reduce((a, b) => b[0] > a[0] ? b : a)
    for (const g of z.felder) if (g.ab >= 0 && s >= g.ab) for (let c = 0; c < 3; c++) g.farbe[c] = naehert(g.farbe[c], g.soll[c], dt, 1.1)
    const farbe = g => ruf[0] > .01 && !drop ? mische(g.farbe, ruf[1], .9 * klemm(ruf[0])) : g.farbe, haupt = farbe(z.felder[1]), neben = z.felder.find(g => g.soll === WELTEN[z.welt].neben)?.farbe ?? WELTEN[z.welt].neben
    z.haupt = haupt; z.neben = neben

    // Hand: sofortiger lokaler Akzent plus ruhiger Dauerpegel. Im sanften Licht bleiben auf derselben Seite mindestens 390 ms zwischen zwei Impulsen (> 370 ms Blitzschutz).
    z.handUhr += dtS
    z.handDichte *= Math.exp(-dtS / .55)
    const sperrzeit = sanft ? .39 : .19
    let frischL = false, frischR = false, ortL = -1, ortR = -1
    for (let k = 0; k < 10; k++) {
      if (z.finger[k] !== z.fingerWar[k]) {
        z.fingerWar[k] = z.finger[k]
        if (k < 5) { frischL = true; const ab = 4 - k; ortL = ab <= 1 ? 1 : ab === 2 ? .5 : 0 }
        else { frischR = true; const ab = k - 5; ortR = ab <= 1 ? 1 : ab === 2 ? .5 : 0 }
      }
    }
    if (z.hand.l !== z.handWar[0]) { z.handWar[0] = z.hand.l; frischL = true; if (ortL < 0) ortL = .35 }
    if (z.hand.r !== z.handWar[1]) { z.handWar[1] = z.hand.r; frischR = true; if (ortR < 0) ortR = .35 }
    const stillHand = M === 'halt' || M === 'rast'
    for (let i = 0; i < 2; i++) {
      const frisch = i === 0 ? frischL : frischR, ort = i === 0 ? ortL : ortR
      if (stillHand) {
        z.glimm[i] = naehert(z.glimm[i], 0, dtS, .06)
        z.impulsZiel[i] = 0
        z.impuls[i] = naehert(z.impuls[i], 0, dtS, .05)
      } else {
        z.glimm[i] *= Math.exp(-dtS / 1.15)
        z.impulsZiel[i] *= Math.exp(-dtS / (sanft ? .40 : .32))
        if (frisch) {
          z.handDichte = Math.min(6, z.handDichte + 1)
          z.glimm[i] = Math.min(1, z.glimm[i] + .28 * (1 - .45 * z.glimm[i]))
          z.fingerOrt[i] = ort
          if (z.handUhr - z.handZeit[i] >= sperrzeit) {
            z.handZeit[i] = z.handUhr
            const dichte = 1 / (1 + (sanft ? .28 : .22) * Math.max(0, z.handDichte - 1))
            z.impulsZiel[i] = Math.min(1, Math.max(z.impulsZiel[i], (sanft ? .86 : 1) * dichte))
          }
        }
        const tauImp = z.impulsZiel[i] > z.impuls[i] ? (sanft ? .045 : .025) : (sanft ? .26 : .20)
        z.impuls[i] = naehert(z.impuls[i], z.impulsZiel[i], dtS, tauImp)
      }
    }

    const D = DROPBILD[Math.max(0, z.mal - 1) % DROPBILD.length], form = n => drop ? D[n] : 1, atem = .92 + .08 * Math.sin(s * Math.PI / 32), zug = M === 'aufbau' ? 1 - weich((f - .15) / .8) * (gipfel ? 1 : .75) : 1 // Im Aufbau zieht sich das Licht zurück, vor dem Öffnen ganz
    const ruhe = stillHand ? 0 : gipfel ? zug : flut ? .45 : 1
    const momentHand = stillHand ? 0
      : drop ? .35 * weich((seit - 4) / 4)
      : M === 'rollen' ? .68
      : M === 'break' ? .60
      : M === 'einlass' ? .35
      : M === 'aufbau' ? (gipfel ? zug : z.handlicht ? .35 : 1)
      : 1
    const handL = (.72 * z.impuls[0] + .42 * z.glimm[0]) * momentHand
    const handR = (.72 * z.impuls[1] + .42 * z.glimm[1]) * momentHand
    const waageZiel = klemm((z.impuls[1] - z.impuls[0]) + .45 * (z.glimm[1] - z.glimm[0]), -1, 1) * momentHand
    z.waage = naehert(z.waage, waageZiel, dtS, stillHand ? .05 : sanft ? .09 : .055)
    const innenL = z.fingerOrt[0], innenR = z.fingerOrt[1]
    const mitteHand = .14 * (handL * (.4 + .6 * innenL) + handR * (.4 + .6 * innenR))
    const hauptSatt = haupt[0] > 1e-4 && (haupt[0] - Math.max(haupt[1], haupt[2])) / haupt[0] > .6
    const strahlLinksFarbe = hauptSatt && handL > .01 ? mische(haupt, neben, .45 * klemm(handL)) : haupt
    const welle = (q, x = 0) => {
      let h = 0
      for (const e of z.worte) {
        const ws = typeof e === 'number' ? e : e.s, wk = typeof e === 'number' ? 1 : e.k, seite = typeof e === 'number' ? 0 : e.seite
        const a = s - ws - q * 2
        if (a > 0) h = Math.max(h, wk * (1 + .22 * seite * x) * weich(a / .5) * huelle(Math.max(0, a - .5), 2.6))
      }
      return h * ruhe
    }

    for (let i = 0; i < licht.gruppen.length; i++) {
      const g = licht.gruppen[i]; let a
      switch (g.rolle) {
        case 'decke': {
          const F = z.felder[g.nr], x = F.F; a = dec * atem * (x.nr ? 1 : .30); if (drop) a *= D.feld(x, Math.floor(s)) * (.60 + .40 * kick); else if (M === 'rollen') a *= .78 + .22 * kick
          a *= zug
          if (x.x && x.q < 1) {
            const gegenzug = x.x < 0 ? Math.max(0, z.waage) : Math.max(0, -z.waage)
            const anteil304=licht.paar291?1:licht.saum304?.paar
            if (M==='einlass' && anteil304 && !A) {
              const beide=handL*(1.05-.22*innenL)+handR*(1.05-.22*innenR)
              const paar=a+(.13*beide-.09*a*Math.abs(z.waage))
              const hand=a*(1-.18*gegenzug)+.26*(x.x<0?handL*(1.05-.22*innenL):handR*(1.05-.22*innenR))
              a=paar+(1-anteil304)*(hand-paar)
            } else a = a * (1 - .18 * gegenzug) + .26 * (x.x < 0 ? handL * (1.05 - .22 * innenL) : handR * (1.05 - .22 * innenR))
          } else if (!x.nr) {
            a += mitteHand
          }
          a += .17 * welle(x.q, x.x) + .30 * streif(x.q) + .20 * an('decke', 1, 4) + .12 * hell
          const v = F.note && flut ? s - F.note.schlag : -1; if (v >= 0) a += .9 * F.note.kraft * weich(v / .12) * huelle(Math.max(0, v - .12), 1.3)
          setze(i, farbe(F), a * dimm * lampen + tag * (.045 + .035 * welle(x.q, x.x) + (drop ? .10 * huelle(seit, 24) : 0))); break } // Am Tag bleibt ein Hauch Farbe an der Decke
        case 'rohr': a = roh * form('rohr') * (drop ? .55 + .45 * kick : 1) * zug + .22 * handL * (g.tiefe ? .45 : 1) + .12 * streif(g.tiefe); setze(i, g.tiefe ? neben : haupt, a * dimm * lampen); break
        case 'theke': a = the * form('theke') * (drop ? .7 + .3 * kick : 1) * (M === 'aufbau' ? zug : 1) + .17 * welle(1.25, 0) + .30 * an('bar', 5, 8) + .12 * an('trinken', 3, 5) + .3 * streif(1); setze(i, WEISS, a * dimm * lampen + .03 * tag); break
        case 'birne': setze(i, BIRNE, .5 * war * (M === 'aufbau' && gipfel ? zug : 1) * (A && s < A.zu ? .38 * weich(o / 12) : 1 - .62 * tag) * (.96 + .04 * Math.sin(s * .7)) + .15 * an('summen', 4, 8)); break // eine Blende dunkler als das Regal, sonst werden die Birnen zu Klecksen
        case 'regal': setze(i, REGAL, war * (M === 'aufbau' && gipfel ? zug : 1) * (A && s < A.zu ? .38 * weich(o / 12) : 1 - .62 * tag) + .4 * an('glas', 2, 5) + .3 * an('trinken', 3, 6)); break
        case 'bild': setze(i, drop ? mische(WEISS, haupt, .3) : WEISS, (bil + .35 * an('wand', 4, 8) + .35 * an('bild', 6, 8)) * dimm * lampen); break
        case 'strahl': {
          const handStrahl = g.seite === 'l' ? .24 * handL * (1.05 - .25 * innenL) : .24 * handR * (1.05 - .25 * innenR)
          setze(i, g.seite === 'l' ? strahlLinksFarbe : neben, (str * zug + handStrahl + .3 * an('strahl', 8, 8)) * dimm * lampen); break }
        case 'gegen': a = geg * form('gegen') * (drop ? .55 + .45 * kick : 1); if (M === 'aufbau') a *= gipfel ? zug : .4 + weich(f); setze(i, drop ? mische(WEISS, haupt, .25) : haupt, a * dimm * lampen); break
        case 'industrie': setze(i, BIRNE, (ind * zug + .16 * handR + .35 * an('saeule', 4, 8)) * dimm * lampen); break
        case 'voll': a = vol * form('voll') * (drop ? .6 + .4 * kick : 1) * zug + .10 * hell + .12 * an('boden', 1, 4); setze(i, haupt, a * dimm * lampen); break
        case 'arbeit': setze(i, WEISS, 0); break
        case 'box': setze(i, haupt, box * (.5 + .5 * kick * z.druck) * dimm * lampen * zug); break
        case 'ritzen': { // Erst dunkel, dann blau, dann gold. Im letzten Aufbau und in der Stille davor sind sie das einzige Licht im Raum
          const vor = gipfel ? M === 'halt' ? 1 : weich(f) : 0, da = Math.max(vor, weich((z.nacht - .275) / .35)), warm = Math.max(vor, weich((z.nacht - .42) / .25)), soll = da * (1 + .6 * an('fenster', 6, 10, 2) + .5 * an('sonne', 8, 12, 3) + .8 * vor); z.ritz = naehert(z.ritz ?? soll, soll, dt, 1.2); setze(i, mische(FRUEH, FRUEHROT, Math.max(warm, .8 * an('sonne', 8, 12, 3))), z.ritz * (1 - tag)); break }
        case 'himmel': a = [.31, .41, .51][g.nr] * (z.offen[g.nr * 2] + z.offen[g.nr * 2 + 1]) / 2; setze(i, TAGBLAU, a * (1 - .30 * z.wolke) * (1 + .18 * an('fenster', 6, 10, 2))); break
        case 'sonne': { const da = g.nr ? o >= SONNENWECHSEL : o >= 0 && o < SONNENWECHSEL; setze(i, mische(SONNE[g.nr], SONNE[1], g.nr ? 0 : .5 * weich(o / SONNENWECHSEL)), da ? tag * (1 - z.wolke) * (1 + .25 * an('sonne', 8, 12, 3)) : 0); break }
        case 'aussen': setze(i, DRAUSSEN, .75 * tag * (1 - .18 * z.wolke)); break
        case 'not': setze(i, WEISS, .7); break
        case 'pult': setze(i, PULT, (M === 'halt' ? .25 : M === 'einlass' ? .3 : 1) * (1 - .6 * tag) * (gipfel ? .25 + .75 * zug : 1)); break
        case 'bildschirm': setze(i, WEISS, M === 'halt' ? .35 : .7); break
        case 'tafel': setze(i, WEISS, M === 'einlass' ? .05 + .12 * f : taf + (M === 'aufbau' ? .10 * f : 0) + .04 * Math.max(z.glimm[0], z.glimm[1]) * ruhe); break
      }
    }
    const aus = licht.aus, frisch = o >= 0 ? huelle(o, 20) * tag : 0; aus.rollo = z.offen; aus.nebel = klemm(dun + .25 * an('nebel', 10, 30, 6) + .12 * tag); aus.kugel.an = 0
    // Wer lange im Dunkeln stand, sieht erst nur Licht: Beim Öffnen ist es kurz zu hell, dann gewöhnt sich das Auge
    const blende = drop && !A ? 1.08 : M === 'halt' && !tag ? .75 : 1; z.blende = naehert(z.blende ?? blende, blende, dt, drop ? SOFORT : M === 'halt' ? .12 : 1); aus.belichtung = (tag > 0 ? 1 : z.blende) + .30 * frisch
    const biss = A && s < A.zu ? -.15 : drop ? .7 : { rollen: .4, break: -.25, aufbau: 0, halt: 0 }[M] ?? .1; z.biss = naehert(z.biss, biss, dt, drop && !A ? SOFORT : 1.6); aus.biss = tag > 0 ? -.15 : z.biss
    // Lichtkante der Leute. Nachts kommt sie von der Decke und den warmen Lampen über der Bar. Im Drop ist die Decke siebenmal so hell, damit wurde weißes Haar zum Lampenschirm: Da gibt es nur auf der Eins einen kurzen Rand, danach fast keinen
    z.saum = naehert(z.saum ?? 1, drop ? 0 : 1, dt, drop ? SOFORT : 2); const satt = 1.2 * dec * (gipfel ? zug : 1) * dimm, warm = 1.35 * war * (gipfel ? zug : 1)
    z.hinterlicht = { mal: 1, dazu: drop && !A ? .12 * D.gegen * (.4 + .6 * kick) + .8 * huelle(seit, 1) : 0, kante: haupt.map((x, c) => (x * satt + BIRNE[c] * warm) * z.saum * lampen) }
    this.strahler(z, s, aus, kop * dimm * (lampen - .05) / .95, zug, dt, seit, D, an('strahl', 8, 8)); z.zuege.male(z, s, dt, dimm * lampen)
  },
  gegenlicht: z => z.hinterlicht ?? null,
  /** Wörter auf den Stirnseiten zweier Quader, in der Farbe des Raums, etwas heller. */
  neonfarbe(z, tiefe) { return z.auf ? mische(z.haupt ?? WEISS, WEISS, .45) : mische(mische(z.haupt ?? WEISS, z.neben ?? WEISS, tiefe), WEISS, .30) },

  /** Köpfe unter der Decke, paarweise, alle zu uns gerichtet. Sie bewegen sich langsam und hängen am Tag still und aus. */
  strahler(z, s, aus, staerke, zug, dt, seit, D, extra) {
    const M = z.moment, drop = M === 'drop'
    for (const k of z.koepfe) {
      const b = aus.strahler[k.nr], sg = k.links ? 1 : -1; let d = .12 * Math.sin(s * Math.PI / 32 + k.nr * 1.7), h = -.95 + .20 * Math.sin(s * Math.PI / 48 + k.nr), a = k.r === 0 ? .5 : .7, tau = 1.4
      if (drop) { const [d0, h0, a0] = D.kopf(k); d = d0 * sg; h = h0; a = a0 * (.55 + .45 * huelle(s - Math.floor(s), 1.2)); tau = .10 } else if (M === 'rollen') { d = .30 * sg * Math.cos(s * Math.PI / 16); h = -.45; a = .8 }
      if (M === 'break') { h = -1.35; a = k.r === 2 ? .8 : 0 } if (M === 'aufbau') { h = -.95 - .45 * weich(z.fortschritt); a *= zug } if (M === 'halt' || M === 'einlass' || M === 'gehen') a = 0
      a = (a + .5 * extra) * staerke; k.dreh = naehert(k.dreh, d, dt, tau); k.neig = naehert(k.neig, h, dt, tau); k.an = naehert(k.an, a, dt, a > k.an ? drop ? SOFORT : .2 : M === 'halt' || drop ? .07 : .5); if (k.an < .001 && a === 0) k.an = 0
      const c = drop ? mische(WEISS, z.haupt, .35) : k.r === 1 ? z.neben : z.haupt; for (let i = 0; i < 3; i++) k.farbe[i] = naehert(k.farbe[i], c[i], dt, drop ? SOFORT : .8)
      b.dreh = k.dreh; b.neig = k.neig; b.kegel = drop ? 3 : M === 'break' ? 2.6 : 4; b.ort = undefined; b.weich = .4; b.schein = 1; b.farbe = k.farbe; b.staerke = k.an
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
