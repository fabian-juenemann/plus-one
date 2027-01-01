import {RECHT as recht304,darf as darf304} from '../kern/rechte.js'
import {RECHT as recht292,darf as darf292} from '../kern/rechte.js'
/**
 * Lichtbuch Globe, der Raum über dem Trezor. Unten Nebel und Strobo, oben Farbe und Bewegung.
 * Achtzehn Leuchtstäbe hängen kreuz und quer unter der Decke, in drei Reihen von hinten nach vorn, jede links und rechts für sich. Im Drop läuft das Licht von hinten über die Köpfe nach vorn, das gibt es in keinem anderen Raum. Sie tragen immer nur eine Farbe zugleich und wechseln sie über viele Takte. Weiße Kegel gibt es nicht mehr: Hinter der Tafel sah man sie nicht.
 * Die Theke links bleibt immer warm, das Podest rechts immer rot. Daran weiß man, wo man ist, egal welche Farbe der Abend hat.
 * Buchstabe: Stäbe auf Handseite und Fingertiefe, Hörner, Wand und Pult atmen in der eigenen Farbe auf; links wärmt die Theke mit, rechts schwillt das Podest ruhig nach. So greift die Hand auch bei vollem Licht mit Saallicht sofort. Wort: eine Gruppe Stäbe nach der anderen atmet auf. Fehlerfreie Zeile: die Lampen über der Theke werden wärmer. Der Aufbau löscht die Stäbe Gruppe für Gruppe.
 * Kein Strobo. Rot und Blau wechseln nie hart, sie gehen über mindestens vier Takte ineinander. Weiß darf auf den Schlag.
 */
import { huelle, klemm } from './licht.js'
import { darf } from '../kern/rechte.js'
import { ABEND, MARKEN } from '../kern/plattenende.js'

const WEISS = [1, .97, .92], ROT = [1, .045, .03], WARM = [1.05, .60, .25], ARBEIT = [1, .92, .80]
/** Farbwörter aus dem Text: Die Stäbe gehen weich in diese Farbe und danach von selbst zurück in den Abend. */
const WORTFARBE = { rot: [1, .05, .035], blau: [.06, .20, 1], gold: [1, .42, .08] }
/** Die Farben des Abends, je 64 Schläge. */
export const FARBEN = [[1, .05, .035], [1, .12, .34], [.06, .20, 1], [.42, .12, 1], [1, .36, .07]]
const VORN = .22, SOFORT = 1e-6, weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }, naehert = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau)), rest = (x, n) => ((x % n) + n) % n
/** Je Stäbegruppe (0..5: hinten nach vorn, gerade links, ungerade rechts) die zugehörigen Finger (0 links außen bis 9 rechts außen). */
const STAB_FINGER = [[0, 1], [8, 9], [2], [7], [3, 4], [5, 6]]

/** Weiche Handspur in Echtzeit: jede Taste trägt bei 30/min sichtbar, 300/min glätten sich ruhig unter den Wachen von blitzschutz.js. */
function handspur(z, s, bpm, dt, aktiv, halt) {
  const H = z.handSpur ??= { l: 0, r: 0, rSanft: 0, stab: new Float32Array(6) }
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
  // Das rote Podest rechts schwillt langsamer als der Rotschutz (blitzschutz.js) bremst.
  H.rSanft = naehert(H.rSanft, zr, d, zr > H.rSanft ? .15 : halt ? .06 : .48)
  if (H.l < 1e-5) H.l = 0
  if (H.r < 1e-5) H.r = 0
  if (H.rSanft < 1e-5) H.rSanft = 0
  const fg = z.finger
  for (let n = 0; n < 6; n++) {
    let letzter = -99
    if (fg) {
      const idx = STAB_FINGER[n]
      for (let j = 0; j < idx.length; j++) if (fg[idx[j]] > letzter) letzter = fg[idx[j]]
    }
    const zf = ziel(letzter)
    H.stab[n] = naehert(H.stab[n], zf, d, zf > H.stab[n] ? .065 : ab)
    if (H.stab[n] < 1e-5) H.stab[n] = 0
  }
  return H
}

/** Je Moment: [Stäbe, Theke, Podest, Hörner, Schallwand, Tafel, Nebel] */
export const BILD = {
  einlass: [.05, .4, .1, 0, 0, .06, .3], ankommen: [.35, 1, .45, .25, .10, .5, .35], groove: [.55, .9, .5, .35, .16, .45, .42], klein: [.35, 1, .45, .25, .10, .45, .40],
  break: [.30, .8, .25, .06, .04, .35, .62], aufbau: [.45, .5, .3, .15, .06, .45, .58], halt: [0, .12, 0, 0, 0, .04, .65],
  drop: [.5, .4, .5, .10, .08, .4, .45], rollen: [.6, .7, .6, .5, .25, .42, .55], uebergang: [.45, .9, .5, .3, .12, .45, .42], gehen: [.2, .9, .3, .1, 0, .3, .35], ausklang: [.15, 1.1, .35, .12, .05, .35, .45]
}
const ROLLEN = [
  ...[1, 2, 3, 4, 5, 6].map(n => [new RegExp(`^staebe_${n}`), { rolle: 'staebe', nr: n - 1, flaeche: .09 }]),
  [/^theke_warm/, { rolle: 'theke', seite: 'l', flaeche: .08, traege: true }], [/^theke_rot/, { rolle: 'thekenwand', seite: 'l', flaeche: .06, traege: true }], [/^podest_rot/, { rolle: 'podest', seite: 'r', flaeche: .07, traege: true }],
  [/^boxen/, { rolle: 'hoerner', flaeche: .10 }], [/^wand/, { rolle: 'wand', flaeche: .12, traege: true }], [/^arbeit/, { rolle: 'arbeit', flaeche: .45, traege: true }], [/^pultlicht/, { rolle: 'pult', flaeche: .03 }], [/^bildschirm/, { rolle: 'bildschirm', flaeche: .02 }], [/^tafel/, { rolle: 'tafel', flaeche: .06 }]
]
const zug = (n, x) => weich(1 - Math.abs(rest(x - Math.floor(n / 2) + 1.5, 3) - 1.5))
/** Die Abläufe der Stäbe: Gewicht der Gruppe n (0 bis 5) am Schlag s. In der Summe bleiben sie fast gleich hell, darum flackert der Raum nicht. */
export const ABLAUF = {
  wandern: (n, s) => .35 + 1.1 * weich(1 - Math.abs(rest(s / 4 - n + 3, 6) - 3) / 1.6),
  haelften: (n, s) => .35 + .85 * (.5 + .5 * Math.sin(s * Math.PI / 8 + (n % 2) * Math.PI)),
  drei: (n, s) => .35 + .85 * weich(.5 + .5 * Math.sin(s * Math.PI / 12 + (n % 3) * Math.PI * 2 / 3)),
  steht: () => .8,
  glimmen: n => n < 2 ? 1 : .06, // im Break bleibt nur die hinterste Reihe an
  lauf: (n, s) => .03 + 2.05 * zug(n, s / 2), // eine Reihe nach der anderen, von hinten nach vorn, sechs Schläge für einen Durchgang
  sturm: (n, s) => .008 + 2.1 * zug(n, s * .75) // dasselbe im Drop, ein Takt je Durchgang
}
const REIHE = ['wandern', 'lauf', 'steht', 'haelften', 'drei']

// Nur die beiden vorderen Stabbündel. Nachladen verlängert den Schimmer.
// Die Handspur für den Groove beginnt weiterhin erst nach dem Einlass.
function ersteReihe(L) {
  let rueck292=false
  L.bus.hoere('zeile-neu',z=>{
    rueck292=L.raum?.name==='globe' && L.zustand.moment==='einlass' && rueckkehr292(z)
  })
  L.bus.hoere('moment',e=>{if(e.nach!=='einlass')rueck292=false})
  const links = {}, rechts = {}
  function leer() {
    links.rest = rechts.rest = links.an = rechts.an = 0
  }
  function frei(bild304=false) {
    const z = L.zustand
    return L.raum?.name === 'globe' && z.moment === 'einlass' && !z.ruht && !z.frei &&
      !z.schlaglicht && !L.beginn && darf('handstrahl', (L.belegt?.() ?? 0) & ~(rueck292||bild304&&L.saum304.an?recht292.messung:0))
  }
  L.bus.hoere('pause', leer)
  L.bus.hoere('taste', e => {
    if (L.raum?.name !== 'globe' || L.zustand.moment !== 'einlass' || !e.richtig || e.still ||
        e.repeat || e.geschenkt || e.maustaste || e.code === 'Enter' || e.code === 'NumpadEnter' ||
        !Number.isInteger(e.finger) || e.finger < 0 || e.finger > 9 ||
        e.hand !== (e.finger < 5 ? 'l' : 'r') || !frei()) return
    if(rueck292&&e.eigen213!==true)return
    const seite = e.hand === 'l' ? links : rechts
    seite.rest = .58
  })
  function nachlauf(q, dt) {
    const ziel = weich(q.rest / .5)
    q.rest = Math.max(0, q.rest - dt)
    q.an = naehert(q.an, ziel, dt, ziel > q.an ? .075 : .16)
    if (q.an < .0001) q.an = 0
  }
  function bild(dt) {
    if (!(links.rest || rechts.rest || links.an || rechts.an)) return
    if (!frei(true)) return leer()
    nachlauf(links, dt)
    nachlauf(rechts, dt)
    return griff
  }
  const griff = { links, rechts, leer, bild }
  return griff
}

export const globe = {
  rollen: ROLLEN,
  griffVorn: .16,
  gesicht: 1.2, // So viel Mal das Licht aus dem Groove bekommen die Leute im Drop mindestens (vermittler.js). In „Ohne Dunkel“ standen sie sechs Sekunden lang schwarz im Blau
  drops: { formen: ['Eine Farbe', 'Ohne Dunkel'] /* Formen, die das Schwarz mit Strahlern oder Bodenlicht füllen, gehen hier nicht: Beides gibt es im Globe nicht */, lage: { hinten: ['wand'], decke: ['staebe'], wand: ['podest', 'thekenwand'], vorn: ['hoerner'], boden: [] }, eine: FARBEN[0] },
  beginne(z, licht) {
    if(licht?.bus)(licht.saum304??=hoere304(licht)).leer()
    z.schluss = null; z.mischung = (BILD[z.moment] ?? BILD.ankommen).slice(); z.ton = FARBEN[z.plattenRuhe ? 2 : 0].slice(); z.wort = -99; z.gut = -99; z.mal = 0; z.blende = undefined; z.biss = 0; z.puls3 = 0; z.platte = z.tausch?.schlag; z.versatz = 0; z.handSpur = { l: 0, r: 0, rSanft: 0, stab: new Float32Array(6) }
    if (licht?.bus) (z.globeEinlass ??= ersteReihe(licht)).leer()
  },
  moment(z, e) {
    if (e.nach !== 'einlass') z.globeEinlass?.leer()
    if (e.nach === 'drop') z.mal++
    // Eine einzige Uhr. Auch der erste helle Fleck am Pult wartet auf die Eins am Ohr.
    const m = MARKEN[e.platte]
    z.schluss = e.nach === 'groove' && e.art === 'auslauf' ? { ende: e.ende ?? e.schlag + 32, lang: m ? (m.bis - m.erster) * m.bpm / 60 - m.takt * 4 : 72, ohne: m?.ohne }
      : e.nach === 'groove' && e.art === 'raumton' ? { ende: e.schlag, still: true }
      : e.nach === 'groove' && e.art === 'nadel' ? { eins: e.schlag } : null
    if (z.schluss) z.schluss.haende = e.haende ?? ABEND.haende
  },
  schild(z, e) { z.wort = e.schlag; if (e.sauber) z.gut = e.schlag },

  bild(z, s, setze, licht, t, dt) {
    licht.saum304?.bild(dt)
    const M = z.moment, f = M === 'aufbau' ? klemm(z.fortschritt) : 0, drop = M === 'drop', halt = M === 'halt', m = z.mischung, ziel = BILD[M] ?? BILD.groove
    for (let i = 0; i < m.length; i++) m[i] = naehert(m[i], ziel[i], dt, drop && (i === 0 || i === 3) ? SOFORT : drop ? .8 : halt ? .05 : 1.1)
    const [stb, the, pod, hoe, wan, taf, dun] = m, w = n => { const x = z.wirkung.get(n); return x && s >= x.schlag && !halt ? x.staerke * Math.min(1, (s - x.schlag) / .8) * huelle(Math.max(0, s - x.schlag - 6), 8) : 0 }, luft = s >= (z.tausch?.ab ?? -99) && s < (z.tausch?.schlag ?? -99) ? .3 : 1, dunkel = (1 - .75 * w('dunkel')) * luft
    if (z.tausch && s >= z.tausch.schlag && z.tausch.schlag !== z.platte) { z.platte = z.tausch.schlag; z.versatz++ } // Neue Platte, neue Farbe
    const genannt = Object.keys(WORTFARBE).reduce((a, n) => w(n) > (a ? w(a) : .08) ? n : a, null), F = WORTFARBE[genannt] ?? FARBEN[z.plattenRuhe ? 2 + z.versatz % 2 : Math.floor(rest(s / 64 + z.versatz, FARBEN.length))], hellwort = w('hell') + w('weiss'); for (let c = 0; c < 3; c++) z.ton[c] = naehert(z.ton[c], F[c], dt, genannt ? .7 : 2.4) // gut sieben Sekunden für einen ganzen Wechsel
    const seit = s - z.letzterDrop, stoss = drop && seit >= 0 ? huelle(seit, 6) : 0, weg = drop ? 'sturm' : M === 'rollen' ? 'lauf' : M === 'break' ? 'glimmen' : REIHE[rest(Math.floor(s / 32) + z.mal, REIHE.length)], ruhe = halt || M === 'einlass' ? 0 : 1, eins = Math.max(drop && seit >= 0 ? huelle(seit, 1.2) : 0, drop ? 0 : .7 * klemm(w('weiss'))), hell = k => k > .02 ? z.ton.map((x, c) => x + (WEISS[c] - x) * k) : z.ton, farbe = hell(eins) // auf der Eins sind alle Stäbe weiß, danach ist es im Drop nur noch die Reihe, die gerade läuft. Wären alle weiß, sähe man das Lauflicht nicht
    const q = z.schluss, neu = q?.eins == null ? -1 : s - q.eins
    let bar = !q ? 0 : q.eins != null ? 1 - weich((neu - 4) / 26) : q.still ? 1 : weich(1 - (q.ende - s) / q.lang)
    // Wann die Trommeln tatsächlich aufhören, ist von Platte zu Platte verschieden.
    if (q?.ohne) bar += (1 - bar) * .27 * weich((s - q.ende + q.ohne + 5) / 10)
    const pult = neu >= 0 ? weich(neu / .67) * (1 - weich((neu - 1.4) / 5)) : 0
    const bpm = licht.uhr?.bpmBei?.(s) ?? 130
    const H = handspur(z, s, bpm, dt, !halt && M !== 'einlass', halt)
    const griff = M === 'einlass' ? z.globeEinlass?.bild(dt) : null
    const handMax = Math.max(H.l, H.r), handM = halt || M === 'einlass' ? 0 : drop ? .25 : M === 'aufbau' ? 1 - .65 * f : 1
    // Der Raum verliert seine Farbe zuerst an der Decke. Die Lampe am Pult hat einen eigenen Stromkreis.
    for (let i = 0; i < licht.gruppen.length; i++) {
      const g = licht.gruppen[i]; let a
      switch (g.rolle) {
        case 'staebe': {
          a = stb * (M==='groove'&&weg==='steht'?paar483(g.nr,s):ABLAUF[weg](g.nr, s)) * (M === 'aufbau' ? 1 - weich(f * 6.6 - g.nr) : 1)
          a += .16 * weich(((s - z.wort) * 2 - g.nr) / 1.2 + 1) * huelle(Math.max(0, (s - z.wort) * 2 - g.nr), 4) * ruhe * (M === 'aufbau' ? 1 - f : 1)
          a += .45 * (drop ? eins : 0) + .22 * hellwort * ruhe * (M === 'aufbau' ? 1 - f : 1)
          const links = g.nr % 2 === 0, eigen = links ? H.l : H.r, gegen = links ? H.r : H.l
          const platz = drop ? 1 - weich(a / .85) : 1 - .45 * weich((a - .45) / .55)
          const hub = (.075 * eigen + .075 * (H.stab[g.nr] ?? 0)) * handM * platz
          const nachgeben = drop ? 1 : 1 - .07 * Math.max(0, gegen - eigen) * handM
          a = a * nachgeben + hub
          // Nur die vordere Gruppe der getippten Seite. Die gedämpfte
          // Fingerbewegung liefert den Anstieg, ein kurzer Nachlauf lässt
          // die Stäbe wieder in ihre bisherige Farbe und Helligkeit fallen.
          if (M === 'aufbau' && z.handlicht && licht.gegriffen && g.nr >= 4 &&
              !z.ruht && !z.frei && !z.schlaglicht && !z.handschluss && !z.gipfel && !z.gross) {
            const ab = z.finger[links ? 3 : 6]
            if (ab >= z.seit && ab <= s) {
              const sek = (s - ab) * 60 / bpm
              const rest = 1 - weich((sek - .11) / .30)
              a += licht.buch.griffVorn * H.stab[g.nr] * rest * platz * (1 - f)
            }
          }
          if (griff && (g.nr === 4 || g.nr === 5)) {
            a += (z.sanft === false ? .085 : .060) * (links ? griff.links : griff.rechts).an
          }
          setze(i, drop ? hell(Math.max(eins, .3 * zug(g.nr, s * .75) ** 2)) : farbe, (a * dunkel + .5 * w('strahl') * stb) * (1 - .999 * bar))
          break
        }
        case 'theke': setze(i, WARM, (the + .32 * bar + .14 * H.l * handM * (1 - .7 * bar) + .30 * weich((s - z.gut) / 1.5) * huelle(Math.max(0, s - z.gut - 3), 9) * ruhe) * (M === 'aufbau' ? 1 - .5 * f : 1)); break
        case 'thekenwand': setze(i, ROT, the * .8 * (1 - .82 * bar) * (M === 'aufbau' ? 1 - .6 * f : 1) * luft); break
        case 'podest': setze(i, ROT, (pod * (.9 + .1 * Math.sin(s * Math.PI / 24)) + .11 * H.rSanft * handM) * (1 - .88 * bar) * (M === 'aufbau' ? 1 - .7 * f : 1) * luft); break
        case 'hoerner': setze(i, farbe, (hoe + .15 * handMax * handM) * (1 - .93 * bar) * (M === 'aufbau' ? 1 - .8 * f : 1) * dunkel); break
        case 'wand': setze(i, z.ton, (wan + .10 * handMax * handM) * (1 - .88 * bar) * (M === 'aufbau' ? 1 - f : 1) * dunkel); break
        case 'arbeit': setze(i, ARBEIT, M === 'ankommen' && z.nacht < .1 ? .20 * huelle(Math.max(0, s - z.seit - 6), 32) : 0); break
        case 'pult': setze(i, WARM, halt ? .25 : 1 - .77 * bar + .90 * pult + .13 * handMax * handM * (1 - .7 * bar)); break
        case 'bildschirm': setze(i, WEISS, halt ? .4 : .6 - .39 * bar); break
        case 'tafel': setze(i, WEISS, taf); break
      }
    }
    // Wie hell die Leute je Tiefe sind: hinten (9 m), Mitte, vorn (bis 4,6 m). Im Drop läuft es mit der Reihe über ihnen, sonst liegt nur die vorderste Reihe dunkler, damit sie nicht wie ausgeschnitten vor der Menge steht. Blau braucht den Abzug nicht.
    // vorn: das Gewicht der ersten Reihe für die Regel `gesicht` (vermittler.js), im Drop das Mittel des Laufs. saal: hinter den ersten Reihen im Drop die Hälfte mehr, sonst wirkt der Raum neben den hellen Gesichtern leer. Im Blau reicht es ohne, danach geht es in acht Schlägen zurück.
    const blau = klemm(z.ton[2] - z.ton[0]), reihen = drop ? [0, 2, 4].map(n => (.5 + (n < 4 ? 1.5 : .9) * zug(n, s * .75)) * (1 - eins) + eins) : [1, .8, VORN + (1 - VORN) * blau], vorn = drop ? reihen.reduce((x, y) => x + y, 0) / 3 : reihen[2], saal = 1 + .5 * (1 - blau) * (drop ? 1 - eins : M === 'rollen' ? 1 - weich((s - z.seit) / 8) : 0); reihen[0] *= saal; reihen[1] *= saal
    z.hinterlicht = { reihen, vorn, mal: drop ? .3 : .4, dazu: 0, kante: z.ton.map(x => x * ((drop ? .28 : .10) + .14 * stoss)) } // Röhren und Theke hängen nah, ohne den Abzug steht die erste Reihe wie im Scheinwerfer. Die Kante hat die Farbe der Stäbe. Gegenlicht über die Köpfe: Die Leute werden im Drop Umriss
    if (q) {
      // Bewegungen der Gäste bekommen denselben Stand wie die Lampen, auch nach einer Pause.
      const h = z.hinterlicht
      h.haende = q.haende; h.sekunden = q.eins == null ? licht.uhr.zeitFuer(s) - licht.uhr.zeitFuer(q.ende) : ABEND.pause
      h.auslauf = bar; h.einsatz = neu; h.rest = q.still ? 0 : q.eins != null ? -neu : q.ende - s
      h.reihen[2] = h.vorn = vorn + (.46 - vorn) * bar
      for (let c = 0; c < 3; c++) h.kante[c] += (.10 * WARM[c] - h.kante[c]) * bar
    }
    const aus = licht.aus; aus.nebel = klemm(dun + .25 * w('nebel')); aus.kugel.an = 0
    const blende = halt ? .5 : drop ? 1.1 : M === 'rollen' ? 1.05 : 1; z.blende = naehert(z.blende ?? blende, blende, dt, drop ? SOFORT : halt ? .1 : .9); aus.belichtung = z.blende
    z.biss = naehert(z.biss ?? 0, drop ? .8 : { rollen: .45, break: -.3, halt: 0 }[M] ?? .1, dt, drop ? SOFORT : 1.4); aus.biss = z.biss
  },
  gegenlicht: z => z.hinterlicht ?? null,
  neonfarbe(z) { return z.ton }
}

function rueckkehr292(z){
  return z?.barnRueckkehr===true && z.messen===true && z.moment==='einlass' &&
    z.art==='zeile' && !!z.text && !z.klopfen && !z.probe && !z.grundkurs &&
    !z.gemischt && !z.trezor && !z.wahl && !z.oder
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

function paar483(nr,s){
 const paar=Math.floor(nr/2)
 const t=(s%32+32)%32
 // Die erste Reihe trägt acht Schläge, dann geht das Licht über die Mitte
 // nach hinten. Die Rückfahrt über die Mitte schließt die Schleife.
 const i=Math.floor(t/8),x=Math.max(0,Math.min(1,(t-i*8-6)/2))
 const von=Math.abs(i-2),nach=Math.abs(i-1)
 const sanft=x*x*(3-2*x)
 return .15+.65*((paar===von?1-sanft:0)+(paar===nach?sanft:0))
}
