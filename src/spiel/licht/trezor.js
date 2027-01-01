import {RECHT as recht304,darf as darf304} from '../kern/rechte.js'
import {RECHT as recht292,darf as darf292} from '../kern/rechte.js'
/**
 * Trezor. Mit Platte zwei getrennte Zustände, nur Weiß oder farbige Luft.
 * Beim Tausch gehen beide Seiten durch Schwarz. Ohne Charakter bleibt das frühere Buch.
 *
 * Bisheriges Lichtbuch Trezor, Raum unten. Nur Nebel und Strobo: ein fast schwarzer Keller, ein rotes Pult, eine Reihe blauer Punkte hinter der Pfeilerwand.
 * Alles andere ist weißes Licht, das kommt und gleich wieder weg ist. Es hat acht Orte, und es springt: hinter dem DJ, mitten in den Leuten, am Rohr oben links, in drei Reihen an der Decke.
 * Mit jedem Sprung werfen die Gitterstäbe ihren Schatten in eine andere Richtung in den Nebel. Dieser Schatten ist das eigentliche Bild des Raums.
 * Regeln: Weiß steht nie lange. Rot und Blau schlagen nie, sie schwellen nur. Es ist nie mehr als ein Ort zugleich an, außer auf der Eins des Drops.
 * Buchstabe: hinter dem DJ und im Gegenlicht hinter den Stäben atmet die Seite der Hand weich auf, das Pultlicht wird warm; im anhaltenden Fluss schwellen die blauen Punkte leicht an. Wort: das Rohr oben links geht kurz auf. Fehlerfreie Zeile: eine Deckenreihe mehr bleibt als Schimmer stehen, hinten zuerst. Der Aufbau nimmt alle wieder weg.
 * Das echte Strobo macht nicht dieses Buch, sondern die Dropformen (drops.js), nur bei vollem Licht. Was hier steht, gilt auch bei sanftem Licht: Zwischen zwei Aufhellungen liegt immer mindestens ein Schlag.
 */
import { huelle, klemm } from './licht.js'
import { roehre, drift, salve } from './trezorzeit.js'
import { Blitzschutz } from './blitzschutz.js'

const WEISS = [.93, .97, 1], ROT = [1, .024, .016], PULT = [1, .085, .070], BLAU = [.03, .07, 1], GLUT = [1, .62, .42], ARBEIT = [1, .93, .82]
const SOFORT = 1e-6, weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }, naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau)), rest = (x, n) => ((x % n) + n) % n

/** Weiche Handspur in Echtzeit: bei 30/min jede Taste sichtbar, bei 300/min ruhiges Plateau ohne Flimmern und unter den Wachen von blitzschutz.js. */
function handspur(z, s, bpm, dt, aktiv, halt) {
  const H = z.handSpur ??= { l: 0, r: 0, fluss: 0 }
  const d = Math.max(0, dt || 0), takt = Math.max(40, Math.min(240, bpm || 130))
  const ziel = schlag => {
    if (!aktiv || !(schlag > -50)) return 0
    const sek = (s - schlag) * 60 / takt
    return sek >= 0 ? Math.exp(-sek / .65) : 0
  }
  const zl = ziel(z.hand?.l ?? -99), zr = ziel(z.hand?.r ?? -99)
  const ab = halt ? .06 : .24
  H.l = naehert(H.l, zl, d, zl > H.l ? .065 : ab)
  H.r = naehert(H.r, zr, d, zr > H.r ? .065 : ab)
  if (H.l < 1e-5) H.l = 0
  if (H.r < 1e-5) H.r = 0
  const an = aktiv && Math.max(H.l, H.r) > .25 ? 1 : 0
  H.fluss = naehert(H.fluss, an, d, an ? 3.2 : halt ? .08 : 5.0)
  if (H.fluss < 1e-5) H.fluss = 0
  return H
}

/** Je Moment: [Pult rot, Gang rot, blaue Punkte, Blitz, Schimmer aus der Menge, Tafel, Nebel] */
export const BILD = {
  einlass: [.10, 0, .10, 0, 0, .05, .5], ankommen: [.42, .45, .8, .20, 0, .30, .55], groove: [.42, .72, .9, .34, 0, .30, .62], klein: [.35, .40, .9, .25, 0, .28, .6],
  break: [.25, .15, 1.0, 0, .16, .22, .85], aufbau: [.36, .30, .5, .55, 0, .28, .8], halt: [0, 0, .12, 0, 0, .03, .9],
  drop: [.24, .30, .35, 1.0, 0, .28, .42], rollen: [.35, .45, .6, .75, 0, .28, .55], uebergang: [.42, .55, .9, .30, 0, .30, .62], gehen: [.3, .3, .6, 0, 0, .3, .5], ausklang: [.40, .30, 1.0, .10, .05, .24, .7]
}
/** Die Wege, die das Licht durch den Raum nimmt, je acht Sprünge. Zwei Nachbarn liegen immer weit auseinander, sonst springt der Schatten nicht. Meist kommt es aus der Menge und von oben: So stehen die Leute als Umriss im Dunst, und die Stäbe werfen ihren Schatten zum Pult. Nur einmal je Weg streift es von hinter dem DJ ihre Gesichter. */
export const WEGE = [
  ['menge_r', 'decke_3', 'rohr', 'menge_l', 'decke_2', 'menge_r', 'hinten_l', 'decke_3'],
  ['menge_l', 'decke_2', 'menge_r', 'rohr', 'decke_3', 'menge_l', 'hinten_r', 'decke_1'],
  ['decke_3', 'menge_l', 'decke_1', 'menge_r', 'decke_3', 'rohr', 'menge_l', 'decke_2']
]
/** So hell ist das Streiflicht von hinter dem DJ neben allen anderen Orten. */
const STREIF = .45
const blitz = (ort, flaeche, mehr) => [new RegExp(`^blitz_${ort}`), { rolle: 'blitz', ort, flaeche, ...mehr }]
const ROLLEN = [
  blitz('hinten_l', .34, { rolle: 'hinten', seite: 'l' }), blitz('hinten_r', .34, { rolle: 'hinten', seite: 'r' }), blitz('menge_l', .22, { rolle: 'menge', seite: 'l' }), blitz('menge_r', .22, { rolle: 'menge', seite: 'r' }), blitz('rohr', .24, { rolle: 'rohr', seite: 'l' }),
  ...[1, 2, 3].map(n => blitz(`decke_${n}`, .22, { rolle: 'decke', nr: n, tiefe: (n - 1) / 2 })),
  [/^rot_pult/, { rolle: 'rot', flaeche: .16, traege: true }], [/^rot_gang/, { rolle: 'gang', seite: 'l', flaeche: .10, traege: true }], [/^blau_punkte/, { rolle: 'punkte', seite: 'l', flaeche: .04, traege: true }],
  [/^arbeit/, { rolle: 'arbeit', flaeche: .45, traege: true }], [/^pultlicht/, { rolle: 'pult', flaeche: .03, haltAb: .04 }], [/^bildschirm/, { rolle: 'bildschirm', flaeche: .02 }], [/^tafel/, { rolle: 'tafel', flaeche: .02 }]
]
/** Die Eins des Drops kommt aus der Menge, von der Decke nur ein Rest. Von hinter dem DJ nichts: Von dort trifft das Licht die Leute von vorn, und alles sieht aus wie bei Tag. */
const EINS = { menge: 1, decke: .12, rohr: .10, hinten: 0 }
/** Wie viele Schläge zwischen zwei Sprüngen liegen. Nie weniger als einer: Bei 150 BPM sind das 400 ms. */
export const abstand = (M, f = 0) => M === 'drop' ? 1 : M === 'rollen' ? 2 : M === 'aufbau' ? (f < .4 ? 4 : f < .75 ? 2 : 1) : M === 'groove' ? 4 : 8

/** Der Weg im Drop: fast nur Gegenlicht aus der Menge, links und rechts im Wechsel. So springt der Schatten der Stäbe über das Pult, und alles davor bleibt Umriss. */
export const DROPWEG = ['menge_l', 'menge_r', 'menge_l', 'menge_r', 'decke_3', 'menge_l', 'menge_r', 'rohr']

const KALT = [1, 1, 1]
const farbig = r => r === 'gang' || r === 'punkte' || r === 'rot'
const fest = r => r === 'pult' || r === 'tafel' || r === 'bildschirm'

// In der Mitte keine unentschlossene Mischung. Die bisherige Seite hat
// einen kleinen Vorsprung. Nur am Phrasenende darf die andere übernehmen.
// Der Wechsel beginnt nur in dem Bild, in dem eine neue Phrase anfängt, und nie
// zwischen Aufbau und dem Ende des Rollens.
const FEST = new Set(['aufbau', 'halt', 'drop', 'rollen'])
/** Der farbige Nebel ist noch nicht angenommen: Bis dahin läuft in diesem Teil das bisherige Buch. false schaltet ihn ein. */
const FARBE_WARTET = true
function zustand(z, s, dt) {
  const K = z.keller, C = z.charakter
  const druck = .62 * C.haerte + .23 * (1 - C.weite) + .15 * (1 - C.ruhe)
  const phrase = Math.floor((s - z.seit) / 32 + .001), m = z.moment // wie die Regie: ab dem Beginn des Abschnitts gezählt
  if (K.ab == null) {
    // Lief hier schon das bisherige Buch, bleibt es bis zur nächsten Phrase.
    K.ab = phrase; K.seit = z.seit; K.nebel = K.ziel = K.alt || druck < .51; K.an = 1; K.von = s
  }
  const anders = K.nebel ? druck > .55 : druck < .47
  const grenze = phrase !== K.ab || z.seit !== K.seit; K.ab = phrase; K.seit = z.seit
  if (K.nebel !== K.ziel && FEST.has(m)) { K.ziel = K.nebel; K.schwarz = 0; if (m === 'drop') K.an = 1 }
  if (grenze && K.nebel === K.ziel && !FEST.has(m)) {
    const fremd = s - K.von >= 96 && m === 'groove'
    if (anders || fremd) K.ziel = !K.nebel
  }
  // Die Fuge zählt Sekunden. Bei sanftem Licht hat der
  // Rotrest der Wache Zeit, bevor das weiße Seitenlicht aufgehen darf.
  if (K.nebel !== K.ziel) {
    K.an = Math.max(0, K.an - dt / (K.nebel ? 1.15 : .45))
    if (K.an === 0) {
      K.schwarz += dt
      if (K.schwarz >= (z.sanft === false ? .17 : .72)) {
        K.nebel = K.ziel; K.schwarz = 0; K.von = s
      }
    }
  } else K.an = Math.min(1, K.an + dt / (K.nebel ? 1.55 : .55))
  z.trezorNebel = K.nebel
  return weich(K.an)
}

function gewicht(z, s, n) {
  const x = z.wirkung.get(n)
  return x && s >= x.schlag ? x.staerke * weich((s - x.schlag) / 1.2) * huelle(Math.max(0, s - x.schlag - 5), 8) : 0
}

// Den Abstand zur Eins gibt die Musik. Auch wenn der Moment schon
// „rollen“ heißt, bleibt die letzte Dreiergruppe bei der richtigen Familie.
function keller(z, s, setze, licht, t, dt, H) {
  const K = z.keller, C = z.charakter, M = z.moment, drop = M === 'drop', halt = M === 'halt'
  const f = M === 'aufbau' ? weich(z.fortschritt) : 0, b = s - z.letzterDrop, landung = (drop || M === 'rollen') && b >= 0 && b < 13
  const art = z.rueckkehrBei === z.letzterDrop ? z.rueckkehr : null, sanft = z.sanft !== false
  const bpm = licht.uhr.bpmBei?.(s) ?? 130, P = licht.puls.bild(s, M), aus = licht.aus
  const raum = zustand(z, s, dt); if (K.nebel && FARBE_WARTET) return raum
  const nebel = K.nebel, luft = s >= (z.tausch?.ab ?? -99) && s < (z.tausch?.schlag ?? -99) ? .22 : 1
  const tag = weich((z.nacht - .06) / .4) * (1 - weich((z.nacht - .77) / .23))
  const offen = halt || M === 'einlass' ? 0 : raum * luft * (1 - .83 * f) * (1 - .77 * klemm(gewicht(z, s, 'dunkel')))
  const wort = huelle(s - z.wort, 3.2) * weich((s - z.wort) / .45)
  const handMax = Math.max(H.l, H.r), handM = halt || M === 'einlass' ? 0 : drop ? .45 : M === 'rollen' ? .75 : M === 'aufbau' ? 1 - .55 * f : 1
  // Die Farbreise steht auch auf einer Platte, die den Bass spät zurückholt.
  // Nur die Tiefe öffnet mit dem Ton. Das Rot hat keine Verbindung zur Kick.
  const rot = klemm(drift(s, C) + .13 * (gewicht(z, s, 'rot') - gewicht(z, s, 'blau')))
  const auf = landung ? weich(b / (art === 'nah' ? 4 : 2)) : 1
  const welle = .86 + .09 * Math.cos(s * Math.PI / 16) + .05 * Math.sin(s * Math.PI / 32)
  const dunst = nebel ? offen * (.33 + .67 * auf) : 0
  z.trezorDunst = dunst
  const farbe = z.trezorFarbe
  farbe[0] = .105 + .875 * rot; farbe[1] = .046 + .014 * (1 - rot); farbe[2] = 1 - .89 * rot
  const stoff = dunst * (.73 + .20 * welle + .07 * wort)
  // Hart ist der Schatten eines einzigen Orts. Der zweite Blitz einer
  // Gruppe kommt von gegenüber. Dazwischen hat keine Lampe Nachlauf.
  const gross = .78 + .22 * tag, staerke = z.nummer === 1 ? .74 : 1
  const takt = Math.floor(s / 4), schritt = rest(s, 4), zeit = schritt * 60 / bpm
  const ecke = rest(landung && !sanft ? Math.floor(b * 4 + 1e-8) + Math.floor(b) + z.mal : takt, 2) === 0 ? 'l' : 'r'
  let weiss = 0, blitz = 0
  if (!nebel && offen > 0) {
    if (sanft) {
      // Ein einziges ruhiges Streiflicht. Es schließt vor dem Seitenwechsel.
      const kante = weich(schritt / 1.1) * (1 - weich((schritt - 2.1) / 1.65))
      weiss = .28 * kante * (drop ? 1.25 : 1)
    } else if (landung) {
      blitz = salve(b, bpm, art ?? 'boden', false) * staerke
      weiss = .76 * blitz
    } else if (M !== 'break' && M !== 'gehen' && M !== 'ausklang') {
      const an = P.kick > .04 || !P.echt
      const stoss = M === 'groove' || M === 'rollen' || drop || M === 'aufbau'
      blitz = stoss && an ? roehre(zeit, .56 + .23 * C.dichte, false) : 0
      const kante = weich((schritt - .5) / .65) * (1 - weich((schritt - 1.45) / .7))
      weiss = .58 * blitz + .105 * kante * (.7 + .3 * C.haerte)
    }
  }
  K.blitz = blitz * offen
  // Auf und zu geht es weich, zum Halt schnell, auf der Eins ist es sofort weg.
  const schwarz = halt || M === 'einlass' || (drop || M === 'rollen') && b < K.front.stand.ab, zu = schwarz ? 0 : offen
  K.steh = drop && schwarz ? 0 : naehert(K.steh, zu, dt, halt ? .06 : .35); if (K.steh < 1e-4) K.steh = 0
  K.hell = weiss * offen * gross
  K.halten = !nebel && !sanft && offen > 0 && (landung || zeit < .12)
  const ziel = BILD[M] ?? BILD.groove
  z.mischung[5] = naehert(z.mischung[5], ziel[5], dt, halt ? .08 : .35)
  for (let i = 0; i < licht.gruppen.length; i++) {
    const g = licht.gruppen[i]
    switch (g.rolle) {
      case 'menge': if (!nebel) {
        const basis = g.seite === ecke ? K.hell : 0
        const seite = g.seite === 'l' ? H.l : H.r
        const hand = offen > 0 ? .062 * seite * handM * offen * (1 - weich(basis / .25)) : 0
        setze(i, KALT, basis + hand)
      } break
      case 'gang': if (nebel) setze(i, ROT, stoff * (.14 + .66 * rot)); break
      case 'punkte': if (nebel) setze(i, BLAU, stoff * (.88 - .78 * rot + .18 * H.fluss * handM)); break
      case 'rot': if (nebel) setze(i, PULT, .092 * stoff * (.24 + .76 * rot)); break
      // Nur die Hand am Pult antwortet im Schwarz. Keine neue weiße Fläche.
      case 'pult': setze(i, nebel ? farbe : KALT, halt ? .055 : .13 + .095 * handMax * handM * luft + .02 * wort); break
      case 'bildschirm': setze(i, KALT, halt ? .3 : .5); break
      case 'tafel': setze(i, KALT, z.mischung[5]); break
    }
  }
  const HL = K.hinterlicht
  HL.mal = nebel ? .34 + .14 * welle : .14
  HL.dazu = nebel ? 0 : .048 * K.hell
  for (let i = 0; i < 3; i++) HL.kante[i] = nebel ? .022 * stoff * farbe[i] : .11 * K.hell
  z.hinterlicht = HL
  aus.kugel.an = 0
  aus.nebel = nebel ? .67 + .31 * dunst : .36 + .07 * (1 - C.haerte)
  aus.biss = nebel ? -.17 : .68; aus.belichtung = halt ? .58 : nebel ? .89 : .84
  if (!licht.front) licht.front = K.front
}

// Hinter der Trägheit, vor beiden Wachen. Auch ein Wunsch vom Prüfstand
// darf kein zweites Gesicht hineinmalen. Am Pult und an der Tafel ändert
// sich hier nichts. Die Wache bleibt die letzte Instanz.
function fassung(z, s, e, P) {
  const K = z.keller
  if (!K || z.trezorDunst == null) return false
  for (let i = 0; i < P.L.length; i++) {
    const r = P.L[i].g.rolle
    if (fest(r)) continue
    if (K.an === 0 || (K.nebel ? !farbig(r) : r !== 'menge')) {
      const o = 3 * i
      P.w[o] = P.w[o + 1] = P.w[o + 2] = 0
    }
  }
  if (P.voll && K.halten) {
    P.aus.blendeHalten = true
    if (K.blitz > 0) K.gezaehlt = true
    else if (K.gezaehlt) { K.gezaehlt = false; K.nummer++ }
    P.aus.blitz = K.nummer
  } else K.gezaehlt = false
  return true
}

// Die Fassung 17:15 kennt den Keller noch nicht. Sobald sie selbst eine
// Front mitbringt, bleibt diese hier aus. Nur die Sonde Richtung Pult
// anheben. Die undurchsichtigen Stäbe und die Luft bleiben schwarz.
/** Zwischen den Blitzen steht vorn ein schwaches, hartes Licht von einer Seite, im Groove und ab Schlag `ab` nach der Eins: Dort spielt man Minuten. Davor bleibt es schwarz. */
export const STAND = { seite: 1.5, ab: 16, tief: 4.2, weg: 1.2, farbe: [.85, .96, 1.1] }
function vorne() {
  let plaetze = new WeakMap(), seit, zeit, boden = 0, groove, summe = 0, zahl = 0, voll, farbe
  const w = new Float32Array(3)
  let steh = 0
  return {
    stand: { ...STAND },
    bild(licht, s, t) {
      const z = licht.zustand, u = licht.uhr
      zeit = t; voll = licht.voll; groove = z.moment === 'groove'
      if (groove && seit !== z.seit) { seit = z.seit; plaetze = new WeakMap(); summe = zahl = 0 }
      const a = u.zeitFuer ? u.zeitFuer(s) - u.zeitFuer(z.letzterDrop) : (s - z.letzterDrop) * 60 / (u.bpmBei?.(s) ?? 130)
      boden = z.moment === 'drop' || z.moment === 'rollen' ? .6 * (weich((a - 2) / 2) + weich((a - 4) / 4)) : 0
      farbe = z.trezorNebel ? z.trezorFarbe : KALT; steh = z.trezorNebel ? 0 : z.keller.steh
    },
    beleuchte(m, L, blende) {
      if (steh > 0 && blende > 1e-6) {
        // Das Hellere gilt: Im Blitz bleibt alles, wie es ist.
        const S = this.stand, k = S.seite * steh * (1 - weich((m.tiefe - S.tief) / S.weg)) / blende
        for (let c = 0; c < 3; c++) L[4 + c] = Math.max(L[4 + c], k * S.farbe[c])
      }
      if (!(m.tiefe <= 4.6 && blende > 1e-6)) return
      const h = (.2126 * L[16] + .7152 * L[17] + .0722 * L[18]) * blende
      let p = plaetze.get(m)
      if (!p) {
        p = { summe: 0, zahl: 0, wach: new Blitzschutz([{ flaeche: 1, seite: 'm' }]), zeit }
        plaetze.set(m, p)
      }
      if (groove) { p.summe += h; p.zahl++; summe += h; zahl++; return }
      if (!boden) return
      const soll = boden * (p.zahl ? p.summe / p.zahl : summe / Math.max(1, zahl))
      const r = farbe[0], g = Math.max(.41 * r, farbe[1]), b = Math.max(.24 * r, farbe[2])
      const k = soll / (.2126 * r + .7152 * g + .0722 * b)
      w[0] = r * k; w[1] = g * k; w[2] = b * k
      if (voll) p.wach.sieh(w, zeit); else p.wach.pruefe(w, zeit, zeit - p.zeit)
      p.zeit = zeit
      const darf = .2126 * w[0] + .7152 * w[1] + .0722 * w[2]
      if (darf > h) for (let i = 0; i < 3; i++) L[16 + i] += (1 - h / darf) * w[i] / blende
    }
  }
}

// Die markierte F/J-Zeile schließt einmalig zwei Kontakte. Anschließend
// führen die beiden nächsten Griffe das Licht vom Gitter bis zum Beton.
// Eine Pause hält den geschlossenen Kontakt. Kein Neustart je Übungszeile.
function stromAn(licht, buch) {
  einlass292(licht,buch)
  const jetzt = () => licht.buch === buch && licht.zustand.moment === 'einlass' ? licht.zustand.keller : null
  licht.bus.hoere('zeile-neu', zeile => {
    const k = jetzt()
    if (!k) return
    if (k.kontakt) {
      // Allein die gerade offene Schreibzeile kann noch Handarbeit verlangen.
      // Geschenkte Endzeichen und Geräteklopfen zählen nicht.
      const q = k.kontakt
      q.rest = false
      q.bis = zeile?.klopfen ? 0 : zeile?.text?.length ?? 0
      while (q.bis && zeile.geschenkt?.includes(q.bis - 1)) q.bis--
      return
    }
    if (!zeile?.trezor) return
    const ort = seite => licht.gruppen.findIndex(g => g.rolle === 'menge' && g.seite === seite)
    const links = ort('l'), rechts = ort('r')
    if (links < 0 || rechts < 0) return
    const rohr = licht.gruppen.findIndex(g => g.rolle === 'rohr')
    const decke = licht.gruppen.findIndex(g => g.rolle === 'decke' && g.nr === 1)
    k.kontakt = { rohr, decke, nr: 0, zeit: 0, l: 0, r: 0, links, rechts, werte: licht.aus.werte, vonLinks: streifkante }
  })
  licht.bus.hoere('zeile', () => {
    const q = jetzt()?.kontakt
    if (q) { q.rest = false; q.bis = 0 }
  })
  licht.bus.hoere('taste', e => {
    const q = jetzt()?.kontakt
    if (!q || q.nr >= 4 || !e.richtig || e.still || e.geschenkt) return
    if (q.nr < 2 && (e.zeichen !== 'fj'[q.nr] || e.hand !== 'lr'[q.nr])) return
    if (e.hand !== 'l' && e.hand !== 'r') return
    q.letzte = e.hand; q.zeit = 0; q.nr++
    if (q.nr === 4) q.rest = Number.isInteger(e.neu) && e.neu < q.bis
  })
}

function kontaktlicht(z, dt, setze, nurMenge) {
  if(z.moment==='einlass'&&!z.keller.kontakt&&z.keller.gitter292)
    return kante292(z.keller.gitter292,z,dt,setze,nurMenge)
  const q = z.keller.kontakt
  if (!q?.nr || z.moment !== 'einlass' || q.aus) return
  const d = klemm(dt || 0, 0, .08)
  q.zeit += d
  const offen = q.nr < 4 ? 1 : 1 - weich((q.zeit - .65) / 2.2)
  const zug = .46 * (1 - weich((q.zeit - .18) / .86))
  const l = offen * (.54 + (q.letzte === 'l' ? zug : 0))
  const r = q.nr < 2 ? 0 : offen * (.54 + (q.letzte === 'r' ? zug : 0))
  // Das normale Deckenlicht übernimmt nach einer sauberen Zeile.
  // Andernfalls bleiben zwei schwache Kanten bis zum Zeilenende stehen.
  if (!nurMenge && z.sauber > 0) q.rest = false
  const rest = q.rest ? .12 : 0
  q.rohrlicht = naehert(q.rohrlicht ?? 0, l, d, l > (q.rohrlicht ?? 0) ? .088 : .38)
  q.l = naehert(q.l, Math.max(l, rest), d, l > q.l ? .088 : .38)
  q.r = naehert(q.r, Math.max(r, rest), d, r > q.r ? .088 : .38)
  if (offen === 0 && Math.max(q.l, q.r) < .001) { q.aus = true; return }
  const pegel = .011 * (nurMenge ? weich(z.keller.an) : 1)
  setze(q.links, WEISS, pegel * q.l)
  setze(q.rechts, WEISS, pegel * q.r)
  if (!nurMenge) {
    // Die rein weiße Platte erlaubt nur die beiden Lampen in der Menge.
    // Im alten Lichtbuch bleibt das Rohr links der Weg in die Tiefe.
    q.beton = naehert(q.beton ?? 0, q.nr >= 3 ? offen : 0, d, .24)
    if (q.rohr >= 0) setze(q.rohr, WEISS, .0035 * q.rohrlicht)
    if (q.decke >= 0) setze(q.decke, WEISS, .006 * q.beton)
  }
}

// Streuung am vorderen Gitter. Nur die beiden schmalen Wege vom Pult
// nach links und rechts. Die finalen Lampenwerte nach der Wache begrenzen
// jeden Farbkanal. Kein Saum, wenn die zugehörige Lampe aus ist.
function streifkante(m, L) {
  if (!(m.tiefe < 5) || !Number.isFinite(m.x)) return
  const links = m.x < 0, o = 3 * (links ? this.links : this.rechts)
  const ort = 1 - weich((Math.abs(m.x - (links ? -.62 : 1.14)) - .08) / .52)
  const a = ort * (1 - weich((m.tiefe - 4.15) / .85))
  if (!(a > 0)) return
  const seite = links ? 4 : 0
  for (let c = 0; c < 3; c++) {
    const h = a * Math.min(this.werte[o + c], .011 * (links ? this.l : this.r))
    L[seite + c] = Math.max(L[seite + c], 12 * h)
    L[20 + c] = Math.max(L[20 + c], 4 * h)
  }
}

// Nur der Nachhall aus dem letzten gezeichneten Einlassbild braucht Zeit.
// Die erste neue Taste jeder Seite wirkt sofort, auch direkt auf dem Schlag.
function trezorAnkunft(z, dt) {
  const k = z.keller
  if (z.moment === 'einlass') {
    if (k.kontakt?.nr && !k.kontakt.aus) { k.ankunft = null; return null }
    const a = k.ankunft ??= {}
    a.links = z.hand?.l
    a.rechts = z.hand?.r
    a.zeit = 0
    return null
  }
  const a = k.ankunft
  if (!a) return null
  if (z.moment !== 'ankommen' || z.vorher !== 'einlass') {
    k.ankunft = null
    return null
  }
  a.zeit += Math.max(0, dt || 0)
  if (a.zeit >= .18) { k.ankunft = null; return null }
  const pegel = 1 - (1 - a.zeit / .18) ** 2
  a.l = z.hand?.l === a.links ? pegel : 1
  a.r = z.hand?.r === a.rechts ? pegel : 1
  return a
}

export const trezor = {
  rollen: ROLLEN,
  drops: {
    fassung,
    formen: ['Der Nebel blitzt', 'Eingefroren', 'Links, rechts', 'Die schwarze Wand', 'Schwarz auf die Eins', 'Eine Farbe'],
    lage: { hinten: ['hinten'], vorn: ['menge', 'rohr'], decke: ['decke'], boden: ['rot'] },
    blitz: { kraft: .5, dunst: .55, umriss: [.15, .12] }, // weißer Nebel, aber die Leute davor bleiben als Umriss stehen
    blitzorte: [['blitz_menge_l'], ['blitz_menge_r']], eine: ROT // nur aus der Menge heraus: Der Nebel wird weiß, die Leute und die Stäbe bleiben schwarz davor. Von der Decke oder von hinter dem DJ sieht ein Blitz aus wie der eines Fotoapparats
  },
  beginne(z, licht) {
    if(licht?.bus)(licht.saum304??=hoere304(licht)).leer()
    z.mischung = (BILD[z.moment] ?? BILD.ankommen).slice(); z.sauber = 0; z.schimmer = [0, 0, 0]; z.sprung = null; z.wort = -99; z.mal = 0; z.blende = undefined; z.biss = 0; z.hell = undefined
    z.handSpur = { l: 0, r: 0, fluss: 0 }
    z.trezorDunst = null; z.trezorFarbe = [0, 0, 0]; z.trezorNebel = false
    z.keller = { ab: null, an: 1, steh: 0, schwarz: 0, nummer: 0, gezaehlt: false, front: vorne(), hinterlicht: { mal: 0, dazu: 0, kante: [0, 0, 0] } }
    if (!licht.trezorHoert) { licht.trezorHoert = true; stromAn(licht, this); licht.bus.hoere('zeile', e => { if (licht.buch === this && e.sauber) licht.zustand.sauber = Math.min(3, licht.zustand.sauber + 1) }) }
  },
  moment(z, e) {
    if(e.nach!=='einlass'&&z.keller)z.keller.gitter292=null
    if (e.nach !== 'einlass' && z.keller?.kontakt) { z.keller.kontakt.rest = false; z.keller.kontakt.aus = true }
    if (e.nach === 'drop') z.mal++
    if (e.nach === 'aufbau' || e.nach === 'drop') z.sauber = 0
    if (e.nach === 'halt' || e.nach === 'break') z.sprung = null
  },
  schild(z, e) { z.wort = e.schlag },

  bild(z, s, setze, licht, t, dt) {
    licht.saum304?.bild(dt)
    const bpm = licht.uhr?.bpmBei?.(s) ?? 130
    const H = handspur(z, s, bpm, dt, z.moment !== 'halt' && z.moment !== 'einlass', z.moment === 'halt')
    const ankunft = trezorAnkunft(z, dt)
    if (z.charakter) {
      const an = keller(z, s, setze, licht, t, dt, H)
      if (an === undefined) {
        if (!z.keller.nebel) kontaktlicht(z, dt, setze, true)
        return
      }
      if (an < 1) { const voll = setze; setze = (i, farbe, a) => voll(i, farbe, fest(licht.gruppen[i].rolle) ? a : a * an) }
    } else { z.keller.alt = true; z.keller.ab = null } // kommt das volle Licht zurück, bleibt es bis zur nächsten Phrase bei diesem Buch
    if (licht.front === z.keller.front) licht.front = null
    z.trezorDunst = null
    const M = z.moment, f = M === 'aufbau' ? klemm(z.fortschritt) : 0, drop = M === 'drop', halt = M === 'halt', m = z.mischung, ziel = BILD[M] ?? BILD.groove, tau = drop ? SOFORT : halt ? .05 : M === 'break' ? 1.2 : 1.0, seit = Math.max(0, s - z.letzterDrop)
    for (let i = 0; i < m.length; i++) m[i] = naehert(m[i], ziel[i], dt, drop && i < 3 ? 1.6 : tau) // Rot und Blau schwellen auch auf der Eins nur
    const [rot, gang, blau, bl, men, taf, dun] = m, w = n => { const x = z.wirkung.get(n); return x && s >= x.schlag && !halt ? x.staerke * Math.min(1, (s - x.schlag) / .6) * huelle(Math.max(0, s - x.schlag - 5), 8) : 0 }, dunkel = 1 - .8 * w('dunkel'), T = z.tausch ?? { ab: -99, schlag: -99 }, luft = s >= T.ab && s < T.schlag ? .25 : 1
    // Der Sprung: auf dem Raster des Moments an einen neuen Ort. Er wird festgehalten, damit ein Wechsel des Moments nie einen zweiten Blitz dicht dahinter zündet
    // Rundungsfehler der Uhr am Schlagrand abfangen, auch beim Alter der Welle.
    const n = abstand(M, f), k = Math.floor((s + 1e-9) / n), auf = k * n
    const ruhig = drop && z.dropweg?.eins != null && !z.schlaglicht
    const zug = ruhig ? weich((seit - 4) / 12) : 0
    const vorn = ruhig ? z.dropweg.nr === 0 ? .36 : z.dropweg.nr === 1 ? .57 - .35 * zug : .22 + .35 * zug : 0
    if (ruhig) z.sprung = null
    else if (ziel[3] > 0 && s - auf < .25 && (!z.sprung || auf - z.sprung.s >= .98)) z.sprung = { s: auf, ort: drop && auf - z.letzterDrop < .02 ? 'alle' : (drop ? DROPWEG : WEGE[rest(z.mal + Math.floor(k / 8), WEGE.length)])[rest(k, 8)], lang: drop ? .8 : M === 'rollen' ? 1.1 : M === 'aufbau' ? 1.0 : 1.8 }
    const S = z.sprung, alter = S && s + 1e-9 >= S.s ? Math.max(0, s - S.s) : -1
    const welle = S && !halt && (S.s === auf || alter < 4) ? bl * huelle(alter, S.ort === 'alle' ? 4 : S.lang) : 0
    for (let i = 0; i < 3; i++) z.schimmer[i] = naehert(z.schimmer[i], !drop && M !== 'rollen' && !halt && i < z.sauber ? 1 : 0, dt, drop ? SOFORT : halt ? .06 : 1.8)
    const ruhe = halt || M === 'einlass' ? 0 : drop ? .4 : 1, weg = M === 'aufbau' ? 1 - weich(f * 1.1) : 1, wort = .20 * weich((s - z.wort) / .4) * huelle(Math.max(0, s - z.wort - .4), 2.4) * ruhe * (drop || M === 'rollen' ? 0 : 1), hell = w('hell') + w('weiss')
    const handM = halt || M === 'einlass' ? 0 : drop ? .45 : M === 'aufbau' ? 1 - .55 * f : 1, handMax = Math.max(H.l, H.r)

    for (let i = 0; i < licht.gruppen.length; i++) {
      const g = licht.gruppen[i]; let a
      switch (g.rolle) {
        case 'hinten': case 'menge': case 'rohr': case 'decke': {
          a = !S ? 0 : S.ort === 'alle' ? welle * EINS[g.rolle] : S.ort === g.ort ? welle * (g.rolle === 'hinten' ? STREIF : 1) : 0
          // Ein langsamer Schatten der Stäbe statt des Sprungs im Einer-Raster.
          if (ruhig) {
            const nah = g.seite === z.dropweg.hand
            if (g.rolle === 'menge') a = vorn * (nah ? 1 - .24 * zug : .63 + .24 * zug)
            else if (g.rolle === 'decke') a = .022 + (.60 - vorn) * .14 * (1 - .16 * (g.nr - 1))
            else a = g.rolle === 'rohr' ? .036 : 0
          }
          const seite = g.seite === 'l' ? H.l : H.r, gegen = g.seite === 'l' ? H.r : H.l, spur = seite * (1 - .48 * gegen) * (ankunft?.[g.seite] ?? 1)
          if (g.rolle === 'hinten' && !drop) a += .030 * spur * handM * (1 - weich(a / .15))
          if (g.rolle === 'menge') {
            a += men * (g.seite === 'l' ? .5 + .5 * Math.sin(s * Math.PI / 16) : .5 - .5 * Math.sin(s * Math.PI / 16)) // im Break wandert ein schwacher Schein durch die Leute, die Stäbe ziehen langsam ihre Schatten nach
            const einzel278=spur*(1-weich(a/.25))
            let paar278=einzel278
            if (M==='ankommen'&&men===0) {
              const vorne=S&&(S.ort==='menge_l'||S.ort==='menge_r'||S.ort==='alle')
              const frei=vorne?weich(welle/.004):0
              if(frei<1){
                const links=H.l*(1-.48*H.r)*(ankunft?.l??1)
                const rechts=H.r*(1-.48*H.l)*(ankunft?.r??1)
                const rest278=1-weich(welle/.25)
                const l=vorne&&S.ort!=='menge_r'?rest278:1
                const r=vorne&&S.ort!=='menge_l'?rest278:1
                const mitte=.5*(links*l+rechts*r)
                paar278=mitte+(einzel278-mitte)*frei
              }
            }
            a += .056 * paar278 * handM // zwischen den Sprüngen atmet das Gegenlicht hinter den Stäben mit der Handseite
          }
          if (g.rolle === 'rohr') a += wort
          if (g.rolle === 'decke') a += .06 * z.schimmer[3 - g.nr] * weg + .10 * hell
          setze(i, WEISS, a * dunkel * luft); break
        }
        case 'rot': setze(i, PULT, // ein wenig Weiß im Rot, sonst sehen Metall, Gummi und Lack am Pult gleich aus
          (rot * (.92 + .08 * Math.sin(s * Math.PI / 16)) + .15 * w('rot')) * luft); break
        case 'gang': setze(i, ROT, gang * (.85 + .15 * Math.sin(s * Math.PI / 24 + 1)) * weg * dunkel * luft); break
        case 'punkte': setze(i, BLAU, (blau + .3 * w('blau') + .20 * H.fluss * handM * dunkel * luft) * (M === 'aufbau' ? 1 - .7 * f : 1)); break
        case 'arbeit': setze(i, ARBEIT, M === 'ankommen' && z.nacht < .1 ? .22 * huelle(Math.max(0, s - z.seit - 6), 32) : 0); break
        case 'pult': setze(i, GLUT, halt ? .08 : M === 'einlass' ? .11 : .32 + .13 * handMax * handM * dunkel * luft); break
        case 'bildschirm': setze(i, WEISS, halt ? .3 : .5); break
        case 'tafel': setze(i, WEISS, taf); break
      }
    }
    kontaktlicht(z, dt, setze, false)
    // Im Drop bekommen Haut und Stoff von vorn fast nichts: dunkle Körper vor weißem Nebel, dazu eine schmale Kante von hinten, die mit dem Blitz kommt und geht
    z.hell = naehert(z.hell ?? 1, drop ? .17 : M === 'rollen' ? .35 : .75, dt, drop ? SOFORT : 1); z.hinterlicht = { mal: z.hell, dazu: ruhig ? .10 * vorn : drop ? .10 * welle : 0 }
    const aus = licht.aus; aus.nebel = klemm(dun + .25 * w('nebel')); aus.kugel.an = 0
    const blende = halt ? .6 : drop ? 1.1 : M === 'rollen' ? 1.15 : M === 'break' ? 1.05 : 1; z.blende = naehert(z.blende ?? blende, blende, dt, drop ? SOFORT : halt ? .1 : .9); aus.belichtung = z.blende
    z.biss = naehert(z.biss ?? 0, drop ? 1 : { rollen: .6, break: -.2, halt: 0 }[M] ?? .2, dt, drop ? SOFORT : 1.4); aus.biss = z.biss
  },
  gegenlicht(z) {
    const q = z.keller?.kontakt ?? z.keller?.gitter292, h = z.hinterlicht
    if (z.moment !== 'einlass' || !q?.nr || q.aus || !h) return h ?? null
    q.mal = h.mal; q.dazu = h.dazu; q.kante = h.kante
    return q
  },
  neonfarbe() { return WEISS }
}

function rueckkehr292(z){
  return z?.barnRueckkehr===true && z.messen===true && z.moment==='einlass' &&
    z.art==='zeile' && !!z.text && !z.klopfen && !z.probe && !z.grundkurs &&
    !z.gemischt && !z.trezor && !z.wahl && !z.oder
}
function einlass292(licht,buch){
  const keller=()=>licht.buch===buch && licht.raum.name==='trezor' &&
    licht.zustand.moment==='einlass' ? licht.zustand.keller : null
  function frei(q){
    if(q.rest304&&!licht.saum304.an)return false
    const z=licht.zustand
    const recht=licht.belegt?.()??0
    return !z.ruht && !z.frei && !z.schlaglicht && !licht.beginn &&
      darf292('handstrahl',q.rueck?recht&~recht292.messung:recht)
  }
  licht.bus.hoere('zeile-neu',zeile=>{
    const k=keller()
    if(!k)return
    const rueck=rueckkehr292(zeile)
    if(k.kontakt || !zeile?.text || zeile.trezor || zeile.klopfen || zeile.probe ||
       zeile.gemischt || zeile.wahl || zeile.oder || (zeile.messen&&!rueck)){
      const q=k.gitter292
      if(licht.saum304.an && q?.rueck && q.nr && !q.zeile){
        q.rest304=true
        return
      }
      k.gitter292=null
      return
    }
    if(!k.gitter292){
      const ort=seite=>licht.gruppen.findIndex(g=>g.rolle==='menge'&&g.seite===seite)
      const links=ort('l'),rechts=ort('r')
      if(links<0||rechts<0)return
      k.gitter292={gast297:true,links,rechts,werte:licht.aus.werte,vonLinks:streifkante,
        frei,nr:0,l:0,r:0,zeit:0}
    }
    k.gitter292.rest304=false
    k.gitter292.zeile=zeile
    k.gitter292.rueck=rueck
  })
  licht.bus.hoere('zeile',()=>{
    const q=keller()?.gitter292
    if(q)q.zeile=null
  })
  licht.bus.hoere('pause',()=>{
    const q=keller()?.gitter292
    if(q)q.nr=q.l=q.r=0
  })
  licht.bus.hoere('taste',e=>{
    const q=keller()?.gitter292
    if(!q?.zeile || !e.richtig || e.eigen213!==true || e.still || e.repeat || e.geschenkt ||
       e.code==='Enter' || e.code==='NumpadEnter' || !Number.isInteger(e.finger) ||
       e.finger<0 || e.finger>9 || e.hand!==(e.finger<5?'l':'r') ||
       e.neu!==e.pos+1 || q.zeile.text[e.pos]!==e.zeichen || !frei(q))return
    q.nr=1
    q.zeit=0
  })
}
function kante292(q,z,dt,setze,nurMenge){
  if(!q.nr)return
  if(!q.frei(q)){q.nr=q.l=q.r=0;return}
  const d=klemm(dt||0,0,.08)
  q.zeit+=d
  const ziel=.5*(1-weich((q.zeit-.05)/.40))
  q.l=q.r=naehert(q.l,ziel,d,ziel>q.l?.08:.16)
  if(!ziel&&q.l<.0001){q.nr=q.l=q.r=0;return}
  const pegel=.011*q.l*(nurMenge?weich(z.keller.an):1)
  setze(q.links,WEISS,pegel)
  setze(q.rechts,WEISS,pegel)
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
