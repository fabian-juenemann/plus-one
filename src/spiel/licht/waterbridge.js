import {suchstand213} from "../../einstellungen.js"
import {RECHT as recht290} from '../kern/rechte.js'
const wasserAnkunft182=new URLSearchParams(suchstand213??'').get('water182')!=='0'
/**
 * Lichtbuch Waterbridge, Mainfloor. Alles Licht kommt aus der einen langen Decke: 1275 Punkte, auf denen ein Muster ins nächste fließt. Die Wände bleiben dunkel.
 * Dieses Buch wählt die Muster und ihre Farben, gerechnet werden sie in engine/led-canopy, gezeigt in bild/leddecke.js. Der Raum darunter bekommt sein Licht aus denselben Punkten.
 * Alle acht Takte fließt auf der Phrase ein neues Muster herein. Kick, Bass, Hi-Hat und Melodie treiben es an, die Griffe am Pult verändern es.
 * Der Spieler sitzt mit darin: Jeder Anschlag setzt über seinem Finger einen Punkt, der über die Decke davonläuft. Ein Wort wird eine Welle über die ganze Breite.
 * Eine fehlerfreie Zeile öffnet einen Ring über dem Pult, und ein eigenes Muster zieht hinter ihm über die ganze Fläche.
 * Aufbau: Die Decke füllt sich von hinten nach vorn und zieht sich dann auf einen Punkt zusammen. Halt: schwarz. Drop: Der Punkt springt auf,
 * und nach einem Takt rollen Wellen in zwei Farben von hinten nach vorn, bei jedem Achtel ein Stück. Jede Stelle hellt dabei höchstens einmal je Schlag auf.
 * Draußen über der Spree wird es im letzten Drittel erst blau. Mit dem Gipfel geht die Sonne auf, und die Decke trägt sie in den Raum.
 * Regel: Sattes Rot wird auf der Decke nur langsam heller (redRise in der Engine). Kein Muster hellt eine Stelle öfter als dreimal je Sekunde auf.
 */
import { F, mische } from './farben.js'
import { huelle, klemm } from './licht.js'
import { Griff } from './ablauf.js'
import { Puls } from './puls.js'

const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }, naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
const PHRASE = 32
const HAND_WARM = [1, .62, .24], HAND_KALT = [.28, .64, 1], HAND_GOLD = [1, .70, .30]

/** Hält Handpunkte und Wortwellen aus der aktuellen Farbwelt lesbar: nie sattes Rot (redRise) und nie zu dunkles Blau, bleibt aber in der Platte. */
function handLesbar(c) {
  let r = c[0], g = c[1], b = c[2]
  const hell = .2126 * r + .7152 * g + .0722 * b
  if (hell < .36) {
    const ziel = b > r ? HAND_KALT : HAND_WARM, t = klemm((.38 - hell) / .38, 0, .65)
    r += (ziel[0] - r) * t; g += (ziel[1] - g) * t; b += (ziel[2] - b) * t
  }
  const rot = r > 1e-4 ? (r - Math.max(g, b)) / r : 0
  if (rot > .50) { g = Math.max(g, r * .52); b = Math.max(b, r * .16) }
  return [r, g, b]
}

/** Zwei ruhige Handtöne aus der aktuellen Farbwelt (links und rechts unterscheidbar, im Break kühl, ohne Weißblitz). */
function handFarbe(z, rechts, break_) {
  if (break_) return rechts ? [.42, .76, 1] : [.22, .54, 1]
  const l = handLesbar(z.farben[1]), r = handLesbar(z.farben[2])
  if (!rechts) return l
  const abstand = Math.abs(l[0] - r[0]) + Math.abs(l[1] - r[1]) + Math.abs(l[2] - r[2])
  return abstand < .28 ? mische(r, HAND_GOLD, .45) : r
}

// Auf der Ruheplatte gilt die Musterfarbe aus v2207. Den Schutz vor
// gesättigten roten Handimpulsen behalten auch die seltenen Nachträge.
function ruheFarbe(c) {
  return c[0] > 2 * Math.max(c[1], c[2]) ? handLesbar(c) : c
}

/** Vier Farben je Platte, linear. Die Muster wandern in dieser Reihenfolge hindurch. Satt, weil ein heller Punkt auf dem Schirm von selbst ins Weiß zieht. */
export const FARBWELTEN = [
  { name: 'kupfer', nach: .62, f: [[1, .10, .006], [1, .32, .02], [1, .02, .006], [.45, .003, .012]] },
  { name: 'spree', nach: .30, f: [[.004, .035, 1], [.004, .22, 1], [.01, .75, .62], [.06, .015, .85]] },
  { name: 'duett', nach: .55, f: [[1, .02, .008], [1, .14, .01], [.008, .10, 1], [.16, .01, .95]] },
  { name: 'nacht', nach: .70, f: [[1, .008, .22], [1, .07, .01], [1, .30, .02], [.10, .015, 1]] },
  { name: 'moos', nach: .35, f: [[.01, .62, .20], [.004, .22, 1], [.55, .80, .04], [.01, .70, .62]] },
  { name: 'glut', nach: .60, f: [[1, .012, .004], [1, .07, .004], [1, .30, .015], [.55, .004, .05]] }
]
/** Die Gegenfarbe je Farbwelt, für Drop und Rollen: Die ersten zwei Farben bleiben, die zwei anderen kommen von der Gegenseite. Vorher war der Drop bei Kupfer eine einzige orange Fläche. */
export const GEGEN = { kupfer: [[.004, .20, 1], [.05, .02, .90]], spree: [[1, .24, .01], [1, .04, .22]], duett: [[.008, .10, 1], [.16, .01, .95]], nacht: [[.004, .22, 1], [.10, .015, 1]], moos: [[1, .30, .01], [1, .09, .006]], glut: [[.01, .55, .75], [.004, .16, .95]] }
const imDrop = w => [w.f[0], w.f[1], ...GEGEN[w.name]]
const EIS = [[.12, .45, 1], [.01, .14, 1], [.65, .85, 1], [.03, .03, .8]], SONNE = [[1, .30, .10], [1, .52, .20], [1, .16, .10], [.50, .30, .75]]

/** Welche Muster in welchem Moment laufen dürfen. Ein Name kommt erst wieder, wenn die Liste durch ist. */
export const MUSTER = {
  einlass: ['ember', 'stars'], ankommen: ['breath', 'silk', 'drift', 'fireflies', 'tide'],
  groove: ['swell', 'homeward', 'sway', 'crossing', 'plasma', 'comets', 'chevron', 'serpent', 'water', 'moire', 'slant', 'lava', 'checker', 'orbit', 'rain', 'tincture'],
  klein: ['pulse', 'snow', 'silk', 'single', 'breath'], break: ['stars', 'aurora', 'fireflies', 'single', 'tide'],
  drop: ['rings', 'surf', 'comets', 'cascade', 'crossing', 'blocks', 'meter', 'zipper', 'orbit', 'sparkle'], rollen: ['plasma', 'surf', 'swell', 'serpent', 'cascade', 'wheel', 'moire', 'lava', 'homeward', 'scan', 'chevron', 'checker'],
  uebergang: ['bloom', 'drift', 'silk', 'aurora'], gehen: ['ember'], ausklang: ['breath', 'drift'], ende: ['ember'], rast: ['dark'], treibend: ['shutter', 'scan', 'zipper', 'meter']
}
/** Was nach dem Aufschlag als Erstes kommt, reihum: Wellen von hinten nach vorn, im Achtel aufblendende Reihen, zwei Wellen durcheinander. */
export const WELLEN = ['surf', 'cascade', 'crossing']
/** Das Geschenk für eine fehlerfreie Zeile. */
export const GESCHENKE = ['bloom', 'sonar', 'wheel', 'sparkle', 'burst']
/** Wörter, die ein Muster rufen. Es bleibt vier Takte, dann geht die Phrase weiter. */
export const WECKT = {
  regen: 'rain', wind: 'sway', voegel: 'comets', daemmerung: 'aurora', kugel: 'sparkle', bahn: 'zipper', schritte: 'checker', feuer: 'lava', strahl: 'sonar', melodie: 'silk', kick_weg: 'fireflies', bass_weg: 'stars',
  nebel: 'tincture', sonne: 'dawn', weiss: 'snow', neon: 'serpent', schwarzlicht: 'moire', bild: 'plasma', stimme: 'single', hall: 'water', loop: 'orbit', haende: 'homeward', huepfen: 'pulse', faecher: 'chevron', popcorn: 'blocks', tor: 'scan', tuer: 'tide', laternen_an: 'fireflies', strahlen_weg: 'ember', kleid: 'bloom'
}
/**
 * Kleine Wörter tupfen nur kurz auf die Decke, das Muster läuft weiter: [Schläge später, Art, Ort quer -1 bis 1, Kraft, Farbe, Tempo]. Farbe: 0 bis 3 aus der Welt der Platte oder [r, g, b].
 * Wellen und Ringe eines Wortes liegen mindestens einen Schlag auseinander, damit nichts schneller als zweimal je Sekunde aufgeht.
 */
const WARM = [1, .38, .06], GELB = [1, .62, .02], KALT = [.30, .60, 1]
export const TUPFT = {
  tropfen: [[0, 'ring', 0, .6, 2, 2.4]], glas: [[0, 'point', .55, .8, KALT, 1.6], [.25, 'point', .75, .6, KALT, 1.9], [.5, 'point', .65, .4, KALT, 2.2]], klick: [[0, 'point', 0, .9, KALT, 5]],
  klappern: [[0, 'point', -.6, .7, 1, 3], [.25, 'point', .2, .6, 1, 3.4], [.5, 'point', -.2, .5, 1, 3], [.75, 'point', .6, .5, 1, 3.6]], holz: [[0, 'point', -.8, .8, WARM, 1.2], [.5, 'point', -.7, .5, WARM, 1.2]], quietschen: [[0, 'point', .9, .8, 0, .9]],
  klatschen: [[0, 'wave', 0, .5, 1, 4], [1, 'wave', 0, .5, 1, 4], [2, 'wave', 0, .5, 1, 4], [3, 'wave', 0, .5, 1, 4]], nicken: [[0, 'wave', 0, .35, 0, 1.6], [2, 'wave', 0, .30, 0, 1.6]], echo: [[0, 'ring', 0, .7, 1, 3], [1.5, 'ring', 0, .45, 1, 3], [3, 'ring', 0, .28, 1, 3]],
  kick_da: [[0, 'wave', 0, .9, 1, 5]], bass_da: [[0, 'wave', 0, .9, 0, 1.8]], hoehen_da: [0, 1, 2, 3, 4, 5].map(i => [i * .25, 'point', (i * 7 % 11) / 5.5 - 1, .8, KALT, 3.5]), hihat: [0, 1, 2, 3].map(i => [i * .5, 'point', i % 2 ? .4 : -.4, .7, KALT, 4]), loop_los: [[0, 'ring', 0, .9, 2, 5]],
  ente: [[0, 'point', -.3, 1, GELB, 1.1], [.5, 'point', -.1, .8, GELB, 1.1], [1, 'point', -.3, .8, GELB, 1.1]], blick: [[0, 'point', -.12, .8, WARM, 1.4], [0, 'point', .12, .8, WARM, 1.4]], laecheln: [[0, 'ring', 0, .5, WARM, 1.4]], rollladen: [[0, 'wave', 0, .6, 3, 1.1], [2, 'wave', 0, .6, 1, 1.1]], laternen_aus: [[0, 'wave', 0, .4, 0, .9]],
  decke: [[0, 'wave', 0, 1, 1, 2]], boden: [[0, 'wave', 0, .7, 2, 1.2]], bass: [[0, 'wave', 0, .9, 0, 1.5], [4, 'wave', 0, .7, 0, 1.5]], kick: [0, 1, 2, 3].map(i => [i, 'ring', 0, .7, 0, 5]), stampfen: [0, 1, 2, 3].map(i => [i, 'wave', 0, .5, 0, 5]),
  saeule: [[0, 'point', -1, 1, WARM, .9], [0, 'point', 1, 1, WARM, .9]], wand: [[0, 'point', -1, 1, 1, .8], [.5, 'point', -.85, .8, 1, .8]], schild: [[0, 'ring', 0, .5, 3, 2]], regler: [[0, 'point', .3, .9, 2, 1.2]],
  pfiffe: [[0, 'point', .5, .9, KALT, 7]], rufe: [[0, 'ring', 0, .5, WARM, 3.5]], lachen: [[0, 'ring', 0, .4, WARM, 2]], winken: [[0, 'point', -.7, .8, WARM, 2], [.5, 'point', -.5, .8, WARM, 2], [1, 'point', -.7, .8, WARM, 2]], zeigen: [[0, 'point', 0, 1, WARM, 2]]
}
const WEGE = ['sweep', 'melt', 'return', 'centre']

/** Grundhelligkeit je Moment: [Decke, Bar, Spots, Pult, Nebel, Belichtung, Biss]. Viel Nebel unter viel Deckenlicht legt einen Schleier über das ganze Bild, darum ist er im Break und im Aufbau klein */
const BILD = {
  einlass: [.30, .5, .10, .5, .20, .95, 0], ankommen: [.62, 1, .55, 1, .16, 1, 0], groove: [.85, .9, .40, 1, .22, 1, .10], klein: [.50, 1, .45, 1, .22, .98, 0], break: [.55, .7, .10, .8, .15, 1, -.25],
  aufbau: [.90, .5, .05, .7, .18, 1, 0], halt: [0, .10, 0, .10, .30, .5, 0], drop: [1.25, .45, .15, .9, .24, 1.10, .5], rollen: [1.05, .7, .25, 1, .26, 1.04, .3], uebergang: [.65, .9, .5, 1, .24, 1, 0],
  gehen: [.25, .5, .2, .5, .22, .9, 0], ausklang: [.40, 1, .5, .9, .22, 1, 0], ende: [.12, .8, .3, .6, .20, .9, 0], rast: [0, 0, 0, 0, .2, .9, 0]
}
const r = (rolle, flaeche, mehr) => ({ rolle, flaeche, ...mehr })
/** Wie viel dunkle Fläche das Muster durchläuft (0 bis 1). Nur der Anfang eines Drops füllt die ganze Decke. */
const ZONEN = { ankommen: .8, groove: .9, klein: .9, break: .6, rollen: .7, uebergang: .8, ausklang: .8 }
const ROLLEN = [
  [/^led_/, r('decke', .05)], [/^aussen_nacht/, r('nacht', .04, { seite: 'r', traege: true })], [/^aussen_blau/, r('blau', .10, { seite: 'r', traege: true })], [/^aussen_morgen/, r('morgen', .16, { seite: 'r', traege: true })],
  [/^fenster/, r('fenster', .30, { seite: 'r', traege: true })], [/^sonne/, r('sonne', .30, { seite: 'r', traege: true })], [/^bar/, r('bar', .05, { traege: true })], [/^spots/, r('spots', .06, { traege: true, haltAb: .10 })],
  [/^notausgang/, r('notausgang', .01)], [/^pultlicht/, r('pult', .12)], [/^bildschirm/, r('bildschirm', .02)], [/^tafel/, r('tafel', .08)], [/^platz_/, r('platz', .05)]
]

/** Wie weit es draußen ist: n = Anteil der Zeit in diesem Raum, seit = Schläge seit dem Gipfel (oder nichts). Die Sonne wartet auf den Gipfel, kommt aber am Ende auch ohne ihn. */
export function himmel(n, seit = -1) {
  const blau = weich((n - .50) / .28), auf = Math.max(.22 * weich((n - .80) / .10), weich((n - .93) / .07), seit >= 0 ? weich(seit / 48) : 0)
  return { nacht: 1 - weich((n - .56) / .24), blau: blau * (1 - .8 * auf), sonne: auf }
}

export const waterbridge = {
  rollen: ROLLEN,
  beginne(z, licht) {
    einlass290(licht)
    licht.griff ??= new Griff(licht.bus); licht.puls ??= new Puls({ uhr: licht.uhr })
    if (!licht.waterbridgeHoert) { licht.waterbridgeHoert = true; licht.bus.hoere('zeile', e => { if (licht.buch === this && e.sauber) licht.zustand.saubere = licht.uhr.schlagAmOhr() }) }
    z.mischung = (BILD[z.moment] ?? BILD.ankommen).slice(); z.tag = z.nacht; z.gipfelAb = z.raum === 'waterbridge' ? z.gipfelAb ?? null : null; z.welt ??= 0; z.farben = FARBWELTEN[z.welt].f.map(c => [...c]); z.saubere = null; z.geschenk = 0; z.wegNr = 0; z.welle ??= 0; z.phrase = null
    z.wasserruhe = z.raum === 'waterbridge' && (z.art === 'frei' || !!z.wasserruhe)
    z.fingerWar = Float32Array.from(z.finger); z.handUhr = 0; z.handSpur = 0; z.tippDichte = 0; z.fingerZeit = new Float64Array(10).fill(-9); z.seiteZeit = [-9, -9]
    z.tonhoehe = .5; z.toene = -99; z.gang = {}; z.gleich = []; z.zonen = .9; z.zwischen = 1; z.ausgabe = { nr: 0, name: 'dark', ueber: 0, art: 'fade', wert: undefined, farben: z.farben, an: 0, tief: 1, zonen: .9, zwischen: 1, nach: .16, schlag: 0, kick: 0, bass: 0, hat: 0, tune: 0, tone: .5, build: 0, drop: 99, tipps: [] }
    licht.aus.decke = z.ausgabe; this.nimm(z, this.naechstes(z, z.moment), 0, 'fade')
  },
  /** Das nächste Muster aus der Liste des Moments. */
  naechstes(z, moment) { const L = MUSTER[moment] ?? MUSTER.groove, i = z.gang[moment] ?? (z.welt * 3) % L.length; z.gang[moment] = (i + 1) % L.length; return L[i] === z.ausgabe.name && L.length > 1 ? this.naechstes(z, moment) : L[i] },
  nimm(z, name, ueber, art) { const D = z.ausgabe; if (D.name === name && D.nr) return; D.nr++; D.name = name; D.ueber = ueber; D.art = art; D.wert = undefined },
  moment(z, e) {
    if (!z.ausgabe) return; const M = e.nach, treibt = M === 'aufbau' && z.art === 'treibend'; z.phrase = e.schlag + PHRASE; z.geschenkBis = null
    // Die Regie meldet den Bogen am Ohr. Nur der eingeschobene Halt trägt
    // keinen Namen. Die Sperrzeiten der Finger laufen über die Grenze weiter.
    if (M !== 'halt') {
      const ruhe = e.bogen === 'handruhe' || (e.art === 'frei' && (M === 'groove' || M === 'break'))
      if (ruhe !== z.wasserruhe) z.handSpur = z.tippDichte = 0
      z.wasserruhe = ruhe
    }
    if (M === 'uebergang' || (e.von ?? z.vorher) === 'uebergang') { if (M !== 'uebergang') z.welt = (z.welt + 1) % FARBWELTEN.length }
    if (M === 'drop') {
      if (e.gipfel) z.gipfelAb ??= e.schlag
      const d = z.dropweg
      if (d) this.nimm(z, ['swell', 'surf', 'crossing'][d.nr], 2, 'return')
      else this.nimm(z, 'burst', 0, 'fade')
      z.phrase = e.schlag + 4
    }
    else if (M === 'halt') this.nimm(z, z.dropweg ? 'breath' : 'dark', z.dropweg ? 2 : .5, 'fade')
    else if (M === 'aufbau') this.nimm(z, treibt ? this.naechstes(z, 'treibend') : 'fill', treibt ? 8 : 4, treibt ? 'sweep' : 'return')
    else this.nimm(z, this.naechstes(z, M), M === 'break' ? 6 : 8, M === 'break' ? 'fade' : WEGE[z.wegNr++ % 4])
  },
  /** Ein fertiges Wort: eine Welle über die ganze Breite, in einer lesbaren Farbe der Platte. */
  schild(z, e) {
    if (z.moment === 'halt' || !z.ausgabe) return
    if (z.wasserruhe) {
      const c = z.farben[z.hand.l > z.hand.r ? 1 : 2]
      z.ausgabe.tipps.push({ x: 0, art: 'wave', kraft: e.sauber ? .55 : .32, farbe: ruheFarbe(c), tempo: 3.4 })
      return
    }
    const rechts = z.hand.r > z.hand.l, sanft = z.sanft !== false
    const c = handFarbe(z, rechts, z.moment === 'break')
    const kraft = (e.sauber ? (sanft ? .56 : .64) : .34) * (1 - .35 * (z.himmel?.sonne ?? 0))
    z.ausgabe.tipps.push({ x: 0, art: 'wave', kraft, farbe: c, tempo: 3.1 })
  },
  /** Ein wirkendes Wort ruft sein Muster oder tupft auf die Decke. Im Aufbau, im Halt und auf dem ersten Stück des Drops gehört die Decke dem Bogen. */
  wirkung(z, e) {
    if (!z.ausgabe || ['aufbau', 'halt', 'einlass'].includes(z.moment) || (z.moment === 'drop' && e.schlag - z.letzterDrop < 16)) return
    for (const [spaeter, art, x, kraft, farbe, tempo] of TUPFT[e.name] ?? []) z.gleich.push({ ab: e.schlag + spaeter, tipp: { x, art, kraft: kraft * (.6 + .4 * (e.staerke ?? 1)), farbe, tempo } })
    if (WECKT[e.name]) { this.nimm(z, WECKT[e.name], 5, 'melt'); z.phrase = Math.ceil((e.schlag + 16) / 4) * 4 }
  },
  /** Die Tonfolge des Spielers im Drop: tief links, hoch rechts. */
  motiv(z, n) { if (!z.ausgabe) return; z.tonhoehe = klemm(n.stufe / 9); z.toene = n.schlag; z.ausgabe.tipps.push({ x: z.tonhoehe * 2 - 1, art: 'point', kraft: .9 * (n.kraft ?? 1), farbe: F.weiss, tempo: 3 }) },

  bild(z, s, lampe, licht, t, dt) {
    const M = z.moment, D = z.ausgabe, G = licht.griff, gs = G.schlag(s), m = licht.puls.bild(gs, M), treibt = M === 'aufbau' && z.art === 'treibend', f = z.fortschritt, jetzt = M === 'drop', still = M === 'halt'
    const dtS = dt > 0 && dt < 1 ? dt : 0, sanft = z.sanft !== false
    const ziel = treibt ? BILD.groove : BILD[M] ?? BILD.groove, B = z.mischung, tau = still ? .08 : M === 'break' ? 1.6 : 1; for (let i = 0; i < B.length; i++) B[i] = jetzt ? ziel[i] : naehert(B[i], ziel[i], dt, tau)
    const [dec, bar, spo, pul, neb] = B
    z.tag = naehert(z.tag, z.nacht, dt, 2); const H = himmel(z.tag, z.gipfelAb == null ? -1 : s - z.gipfelAb); z.himmel = H
    const w = name => { const x = z.wirkung.get(name); return x && s >= x.schlag ? { alt: s - x.schlag, k: x.staerke } : null }
    const an = (name, bleibt = 6, geht = 10) => { const x = w(name); return x && (!still || name === 'fenster' || name === 'himmel') ? x.k * weich(x.alt / 1.5) * huelle(Math.max(0, x.alt - bleibt), geht) : 0 }
    const dunkel = Math.max(an('dunkel', 4, 6), .8 * an('augen_zu', 3, 5), .5 * an('still', 6, 6)), dimm = jetzt || M === 'rollen' ? 1 : 1 - .8 * dunkel, heller = 1 + .25 * an('hell') + .15 * an('laecheln')

    // Musterwahl: auf der Phrase. Nach einer fehlerfreien Zeile zieht acht Schläge später ein Geschenk über die Fläche, höchstens eins je Phrase
    if (M === 'aufbau' && !treibt && f > .72 && D.name === 'fill') this.nimm(z, 'gather', 3, 'melt')
    if (z.saubere != null && !['aufbau', 'halt', 'einlass'].includes(M) && !(jetzt && s - z.letzterDrop < 16)) {
      D.tipps.push({ x: 0, art: 'ring', kraft: .8, farbe: z.farben[1], tempo: 3 }); if (z.geschenkBis == null) { this.nimm(z, GESCHENKE[z.geschenk++ % (GESCHENKE.length - 1)], 5, 'centre'); z.geschenkBis = s + 16; z.phrase = Math.ceil((s + 16) / 4) * 4 }
    }
    z.saubere = null
    if (z.phrase == null) z.phrase = Math.ceil(s / PHRASE) * PHRASE
    if (s >= z.phrase && !still && !(M === 'aufbau' && !treibt)) { z.phrase = s + PHRASE - (s % 4); z.geschenkBis = null; if (jetzt && s - z.letzterDrop < 8) { this.nimm(z, z.dropweg ? WELLEN[(z.dropweg.nr + 1) % WELLEN.length] : WELLEN[z.welle++ % WELLEN.length], 2, 'return'); z.phrase = z.letzterDrop + 20 } else if (H.sonne > .5 && (z.sonnenmuster = !z.sonnenmuster)) this.nimm(z, 'dawn', 12, 'return'); else this.nimm(z, this.naechstes(z, treibt ? 'treibend' : M === 'drop' && s - z.letzterDrop > 24 ? 'rollen' : M), jetzt ? 4 : 8, WEGE[z.wegNr++ % 4]) }
    if (D.name === 'dawn') D.wert = Math.max(.25 + .75 * H.sonne, .55 * an('sonne', 12, 6))
    // Schwarz zwischen den Punkten. Im Drop ist die ganze Decke da, danach ziehen die dunklen Flächen langsam wieder herein, am Morgen weichen sie der Sonne
    const seit = jetzt ? s - z.letzterDrop : 99, voll = seit < 4, bunt = jetzt || M === 'rollen'; z.zonen = seit < 12 ? 0 : naehert(z.zonen, (ZONEN[M] ?? .8) * (jetzt ? .6 : 1) * (1 - .6 * H.sonne) * (1 - .6 * an('hell')), dt, 2.5); D.zonen = z.zonen; D.tief = voll ? .5 : 1
    // Rot füllt den Platz zwischen den Punkten, bis die Decke wie eine einzige Fläche aussieht. Dort bleibt nur ein Drittel davon stehen (Vergleich in fünf Bildern, 25.12.). Der volle Drop und die Sonne behalten alles
    const rot = (bunt ? FARBWELTEN[z.welt].f : z.farben).reduce((a, c) => a + c[0] / (c[0] + c[1] + c[2]), 0) / 4; z.zwischen = voll ? 1 : naehert(z.zwischen, 1 - .7 * weich((rot - .55) / .25) * (1 - H.sonne), dt, 2); D.zwischen = z.zwischen

    // Farben: Im Break kühl, am Morgen warm, sonst die Welt der Platte. Sie ziehen langsam hinüber, im Drop sind sie sofort da
    const welt = M === 'break' || an('blau') > .3 ? EIS : an('rot') > .3 ? FARBWELTEN[5].f : an('gold') > .3 ? FARBWELTEN[0].f : bunt ? imDrop(FARBWELTEN[z.welt]) : FARBWELTEN[z.welt].f, warm = weich(H.sonne * 1.4) * .85, zieh = jetzt && s - z.letzterDrop < 1 ? 1 : 1 - Math.exp(-dt / 1.6)
    const band208=licht.harmonie208?.spree(welt)??welt
    for (let k = 0; k < 4; k++) for (let c = 0; c < 3; c++) z.farben[k][c] += (band208[k][c] + (SONNE[k][c] - band208[k][c]) * warm - z.farben[k][c]) * zieh

    // Was die Wörter auf die Decke tupfen, jedes zu seinem Schlag. Die Stille und der Aufbau nehmen es weg
    if (z.gleich.length) z.gleich = z.gleich.filter(g => { if (still || M === 'aufbau') return false; if (s < g.ab) return true; const t = g.tipp; D.tipps.push({ ...t, farbe: Array.isArray(t.farbe) ? t.farbe : z.farben[t.farbe] }); return false })

    // Die Finger: ein lesbarer Punkt je Spalte, bei hohem Tempo weich gedämpft und im sanften Licht je Spalte gegen Doppelblitze geschützt. Im Halt gehört die Stille niemandem.
    z.handUhr += dtS
    z.tippDichte *= Math.exp(-dtS / .55)
    z.handSpur = still ? naehert(z.handSpur, 0, dtS, .08) : z.handSpur * Math.exp(-dtS / 1.15)
    const ruhiger = M === 'break' || M === 'einlass'
    for (let i = 0; i < 10; i++) if (z.finger[i] !== z.fingerWar[i]) {
      z.fingerWar[i] = z.finger[i]
      if (!still) {
        const rechts = i >= 5 ? 1 : 0, seitFinger = z.handUhr - z.fingerZeit[i], seitSeite = z.handUhr - z.seiteZeit[rechts]
        if (!z.wasserruhe) z.handSpur = Math.min(1, z.handSpur + .36 * (1 - .45 * z.handSpur))
        z.tippDichte = Math.min(6, z.tippDichte + 1)
        const sperre = sanft ? seitFinger < .39 : seitFinger < .17
        if (!sperre) {
          z.fingerZeit[i] = z.handUhr
          z.seiteZeit[rechts] = z.handUhr
          const dichte = 1 / (1 + .16 * Math.max(0, z.tippDichte - 1))
          const seitDampf = sanft && seitSeite < .39 ? .72 : 1
          if (z.wasserruhe) {
            const kraft = (ruhiger ? .95 : .7) * dichte * seitDampf
            D.tipps.push({ x: (i - 4.5) / 4.5, art: 'point', kraft, farbe: M === 'break' ? [.30, .60, 1] : ruheFarbe(z.farben[2]), tempo: 2.2 })
            continue
          }
          const sonneDampf = 1 - .40 * H.sonne
          const basis = ruhiger ? (sanft ? .92 : 1) : M === 'aufbau' ? (sanft ? .86 : .96) : (sanft ? .84 : .95)
          const kraft = klemm(basis * dichte * seitDampf * sonneDampf, .38, 1)
          const tempo = (ruhiger ? 1.55 : 1.68) + .14 * Math.min(4, z.tippDichte)
          // Am Pult beginnen 1,25 m Decke hinter der Kamera. Der Finger
          // antwortet auf der sichtbaren Seite. Die Ruheplatte oben behält
          // ihren alten Weg, ebenso die Fenster der eigenen Inszenierungen.
          const sichtbar = !z.ruht && !z.frei && !z.gipfel && !z.getragen && !z.vier &&
            ((wasserAnkunft182 && M === 'ankommen' && !z.wasserruhe || M === 'einlass' && (licht.falt290.finger & (1 << i)) && licht.falt290.frei()) || (M === 'aufbau' || M === 'groove' || M === 'break' || M === 'rollen'))
          D.tipps.push({ x: (i - 4.5) / 4.5, art: 'point', kraft, farbe: handFarbe(z, !!rechts, M === 'break'), tempo,
            ...(sichtbar ? { amBand: true } : {}) })
        }
      }
    }

    licht.falt290.finger=0
    // Griffe: Filter zu macht die Decke dunkler, ohne Höhen glitzert nichts, im Hall schweben die Punkte nach, ein Echo schickt Ringe hinterher
    const zu = G.an('dumpf', s), ohne = G.an('hoehen_weg', s), hall = G.an('hall', s), echo = G.echo(s), wurf = echo > .3; if (wurf && !z.echoWar) D.tipps.push({ x: 0, art: 'ring', kraft: .5 * echo, farbe: z.farben[0], tempo: 4 }); z.echoWar = wurf
    D.schlag = gs; D.kick = m.kick; D.bass = m.bass * (1 - .5 * zu); D.hat = m.hihat * (1 - .95 * ohne) * (1 + .4 * G.an('hihat', s)); D.tune = m.stimme * (1 - .4 * zu); D.tone = s - z.toene < 4 ? z.tonhoehe : .5 + .35 * Math.sin(s * .39) * Math.sin(s * .147)
    D.build = M === 'aufbau' ? D.name === 'gather' ? weich((f - .72) / .28) : D.name === 'fill' ? klemm(f / .74) : f : 0; D.drop = M === 'drop' || M === 'rollen' ? (s - z.letzterDrop) * 60 / (licht.uhr.bpmBei?.(s) ?? 124) : 99
    // Beim Schreiben tritt der Deckenuntergrund minimal zurück und lässt eine kleine Nachspur, damit die Fingerpunkte ohne Mehrhelligkeit lesbar stehen.
    D.nach = (M === 'break' ? .35 : .16) + .07 * z.handSpur * (1 - .5 * H.sonne) + .5 * hall; const luft = s >= z.tausch.ab && s < z.tausch.schlag - .1 ? .45 : 1; z.luft = naehert(z.luft ?? 1, luft, dt, .35)
    const tasche = still || voll || M === 'aufbau' ? 1 : 1 - .08 * z.handSpur * (1 - H.sonne)
    D.an = (still && z.dropweg ? Math.max(.28, dec) : jetzt && z.dropweg?.nr === 0 ? dec * (.74 + .26 * weich((seit - 4) / 8)) : dec) * dimm * heller * tasche * (z.ruht ? .6 : 1) * (1 - .45 * zu) * z.luft * (1 - .25 * H.sonne) * licht.saal

    const handSpot = still || M === 'einlass' || M === 'rast' ? 0 : (sanft ? .07 : .10) * z.handSpur
    for (let i = 0; i < licht.gruppen.length; i++) switch (licht.gruppen[i].rolle) {
      case 'nacht': lampe(i, F.weiss, H.nacht); break
      case 'blau': lampe(i, [1, 1, 1], klemm(.55 * H.blau + .22 * an('himmel', 6, 10) * H.nacht)); break
      case 'morgen': lampe(i, [1, 1, 1], H.sonne); break
      case 'fenster': { const n = H.nacht + .15; lampe(i, [.010 * n + .10 * H.blau + .55 * H.sonne, .016 * n + .17 * H.blau + .30 * H.sonne, .030 * n + .34 * H.blau + .20 * H.sonne], 1 + .5 * an('fenster', 8, 14) + 1.5 * an('himmel', 6, 10)); break }
      case 'sonne': lampe(i, [1, .62, .36], 1.1 * H.sonne); break
      case 'bar': lampe(i, F.gluehbirne, .36 * bar * dimm * (1 + .5 * an('glas') + .8 * an('bar', 6, 8) + .4 * an('trinken'))); break
      case 'spots': lampe(i, F.gluehbirne, still ? 0 : (.55 * spo + handSpot) * dimm * (1 - .6 * H.sonne)); break
      case 'notausgang': lampe(i, [1, 1, 1], .8); break
      case 'pult': lampe(i, [1, .77, .5], 6 * pul * (1 + .4 * an('rille', 2, 6))); break
      case 'bildschirm': lampe(i, [1, 1, 1], still ? .4 : 1); break
      case 'tafel': lampe(i, [.9, .95, 1], still ? .1 : M === 'einlass' ? .35 : .9 + (z.wasserruhe ? .1 : .06) * huelle(Math.min(s - z.hand.l, s - z.hand.r), .8)); break
    }
    const A = licht.aus; A.decke = D; A.nebel = klemm(neb + .10 * hall + .10 * an('summen') + .25 * an('nebel', 12, 12)); A.belichtung = BILD.groove[5]; A.biss = BILD.groove[6]; A.kugel.an = 0
  },
  /** Leuchtschrift der Wörter: zwei Farben aus der Welt der Platte, ohne den tiefsten Rotton. */
  neonfarbe(z, tiefe) { const w = z.farben ?? FARBWELTEN[0].f; return mische(mische(w[1], w[2], tiefe), F.weiss, .15) }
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
