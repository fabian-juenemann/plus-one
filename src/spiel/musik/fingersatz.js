// Fingersatz: übersetzt einen richtigen Anschlag in einen Klang. Rein, ohne AudioContext, wiederholbar.
//
//   const f = erzeugeFingersatz(satz, { saat: 7 })          satz = Inhalt von raeume/<id>/klangsatz.json
//   const k = f.taste({ zeichen, finger, hand, richtig, seltenheit, posImWort, wortLaenge, schlag,
//                       tonart, skala, moment, druck, zeile })
//   k = { klang, start, dauer, umstimmung, rate, pegel, pan, echo, offen, schub, rolle, instrument, ton }
//
// klang ist der Index in satz.klaenge, umstimmung in Halbtönen, rate = 2^(umstimmung/12), pegel in dB auf
// die Datei anzuwenden, pan -1..1, echo 0..1 Anteil ins Echo, schub Sekunden hinter dem Rasterpunkt.
// Falsche Taste: null. Das kurze Abdumpfen macht der Mischer.
//
// Idee: häufige Buchstaben sind Schlagwerk, mittlere kurze Töne, seltene und schwere die Schätze.
// Jeder Buchstabe behält seine Familie (t klickt, s rasselt, a ist ein offenes Fell). Was wechselt, sind
// Variante, Höhe, Stärke, Seite und Echo. Ein Wort ist eine Figur, die auf Grundton oder Quinte endet.

export const SKALEN = {
  moll: [0, 2, 3, 5, 7, 8, 10], dorisch: [0, 2, 3, 5, 7, 9, 10], phrygisch: [0, 1, 3, 5, 7, 8, 10],
  harmonisch: [0, 2, 3, 5, 7, 8, 11], dur: [0, 2, 4, 5, 7, 9, 11], mixolydisch: [0, 2, 4, 5, 7, 9, 10], lydisch: [0, 2, 4, 6, 7, 9, 11],
}
const NAMEN = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, h: 11, b: 11 }

/** 'F#m', 'Bb', 9 oder 9.2 (Bruchteile sind Verstimmung in Halbtönen) zu einer Zahl 0 bis unter 12. */
export function tonartZahl(t) {
  if (typeof t === 'number' && Number.isFinite(t)) return ((t % 12) + 12) % 12
  const m = /^([a-hA-H])([#b♯♭]?)/.exec(t ?? 'A')
  if (!m) return 9
  return (NAMEN[m[1].toLowerCase()] + (m[2] === '#' || m[2] === '♯' ? 1 : m[2] ? -1 : 0) + 12) % 12
}

/** Rolle je Zeichen. Zahlen in zweig wählen die Hälfte der Familie (kurz 0, lang 1), hub die Grundhöhe. */
const RHYTHMUS = {
  e: ['hut', -1, 0], n: ['hand', 0, 0], i: ['holz', 0, 2], s: ['korn', -1, 0],
  r: ['holz', 0, -2.5], a: ['hand', 1, 0], t: ['holz', 1, 0],
}
const SCHATZ = {
  ä: 'glanz', ö: 'hauch', ü: 'glanz', ß: 'hauch', q: 'glanz', y: 'glanz', x: 'akkord', p: 'akkord', j: 'hauch',
  '.': 'glanz', '!': 'akkord', '?': 'glanz', ',': 'hauch', ';': 'hauch', ':': 'akkord', '-': 'hauch', '"': 'hauch',
}
// Betonung je Sechzehntel im Takt: Achtel dazwischen tragen, die Kick bekommt Platz
const BETONUNG = [-1.5, -5, 0, -4, -1, -5, 1, -3.5, -1.5, -5, 0, -4, -1, -4.5, 1.2, -2.5]

// Das verborgene Schlagwerk: welche Trommelfamilie auf welchem Sechzehntel sitzt. Wie beim Riff öffnet die Taste nur
// den Schritt, auf dem sie landet. Dieselbe Stelle im Takt klingt eine Zeile lang verwandt, so entsteht aus Tippen Groove.
const MUSTER = [
  'hand korn hut korn holz korn hut hand korn hand hut korn holz korn hut hand',
  'korn hand hut korn holz korn hut korn hand korn hut hand holz hand hut korn',
  'hand korn hut hand korn holz hut korn hand korn holz korn hand korn hut holz',
].map((m) => m.split(' '))

// Das verborgene Riff: ein Takt aus 16 Schritten in Leiterstufen (0 Grundton, 1 Terz, 2 Quarte, 3 Quinte, 4 Septime).
// Die Taste öffnet nur den Schritt, auf dem sie landet. So klingt auch unregelmäßiges Tippen wie eine Folge mit Lücken
// und nicht wie eine zufällige Melodie. Eine Zeile bleibt bei einem Riff, vier Zeilen bilden A A B A.
const RIFFS = [
  [0, 0, 3, 0, 0, 3, 0, 1, 0, 0, 3, 0, 1, 0, 4, 3], [0, 0, 0, 3, 0, 0, 1, 0, 0, 0, 0, 3, 0, 4, 0, 1],
  [3, 0, 0, 3, 0, 0, 3, 0, 4, 0, 0, 3, 0, 1, 0, 0], [0, 0, 1, 0, 3, 0, 0, 1, 0, 0, 1, 0, 4, 0, 3, 0],
  [0, 3, 0, 0, 4, 0, 3, 0, 0, 3, 0, 0, 1, 0, 0, 3], [0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 1, 0, 3, 4],
]
// Nur im Break, wenn die Kick weg ist, singen die Hände: Figuren über die Stelle im Wort
const FIGUREN = [
  [0, 2, 1, 2, 0, 3, 2, 1], [0, 0, 3, 0, 2, 0, 1, 0], [2, 1, 0, 1, 3, 2, 0, 1], [0, 3, 0, 2, 0, 1, 3, 0],
  [0, 1, 0, 3, 2, 0, 1, 2], [3, 0, 2, 0, 1, 0, 2, 1],
]
// Die Schätze einer Zeile singen zusammen eine langsame Melodie (Stufen der Leiter)
const SCHATZWEGE = [[0, 2, 1, 3, 2, 4], [3, 2, 0, 1, 3, 0], [1, 0, 3, 4, 2, 3], [4, 3, 1, 0, 2, 0]]

const MOMENTE = {
  //          Rhythmus Ton  Schatz Körper Echo  Offen
  ankommen:  [-4,      -1,   0,    -3,    .12, -.10],
  groove:    [0,        0,   0,     0,    0,    0],
  break:     [-5,       1.5, 1.5,  -4,    .28, -.05],
  aufbau:    [-1,      .5,   .5,   -2,    .14,  .10],
  halt:      null,
  drop:      [1,       -1.5, 0,     1,    -.05, .15],
  rollen:    [-1.5,    -2.5, -1,   -1,    0,   -.05],
  uebergang: [-1,      -4,  -4,    -1,    .06, -.05],
}

const klemme = (x, a, b) => Math.min(b, Math.max(a, x))
const rest = (a, b) => ((a % b) + b) % b

export function zufall(saat) {
  let a = (saat >>> 0) || 1
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}


// Der Druckpunkt liegt immer auf dem Raster. Wie die Hand dort ankommt, steckt
// im Material. Eine frühe Hand streicht länger, eine späte greift kürzer zu.
// Einmal je Kontext gerechnet, danach nur noch Ausschnitte und Abspieltempo.
const MITTE = [1640, 1310, 1100, 850, 580, 640, 940, 1190, 1450, 1810]
const begrenze = x => Math.max(0, Math.min(1, x))

export function macheDruckpunkte(ctx) {
  const hz = ctx.sampleRate, n = Math.round(hz * .26), w = zufall(413)
  return MITTE.map((mitte, finger) => [0, 1, 2].map(nr => {
    const p = ctx.createBuffer(1, n, hz), d = p.getChannelData(0)
    // Zwei breite Bänder, keine feste Tonhöhe. Der Anschlag ist kürzer als
    // das Reiben dahinter. Die Daumen lassen etwas mehr Stoff stehen.
    const reibe = (f, breite, an, ab, anteil) => {
      const r = Math.exp(-Math.PI * breite / hz), c = 2 * r * Math.cos(2 * Math.PI * f / hz)
      let y = 0, z = 0, tief = 0, boden = 0
      const a = 1 - Math.exp(-Math.PI * 2 * 360 / hz)
      for (let i = 0; i < n; i++) {
        const t = i / hz, x = w() - .5 + c * y - r * r * z
        z = y; y = x; tief += a * (x - tief); boden += a * (x - tief - boden)
        d[i] += (x - tief - boden) * anteil * Math.min(1, t / an) * Math.exp(-ab * t)
      }
    }
    const daumen = finger === 4 || finger === 5
    reibe(mitte * (.98 + nr * .02), mitte * .76, .0014 + .0005 * nr, 88 - nr * 9, 1)
    reibe(mitte * .72, mitte * .64, .011, daumen ? 19 : 23, .42 + nr * .035)
    let e = 0, m = 0
    for (const x of d) { e += x * x; m = Math.max(m, Math.abs(x)) }
    const g = Math.min(.95 / m, .24 * Math.sqrt(.08 * hz / e))
    for (let i = 0; i < n; i++) d[i] *= g * Math.min(1, (n - 1 - i) / (.016 * hz))
    return p
  }))
}

/** Nur der Anfang des trockenen Schlags hebt sich. Der Fortschritt kommt aus
 * der tatsächlichen Schreibhand. Ein bereits angekündigter Tausch hat Vorrang. */
export function anstieg(moment, f, schlag, tausch) {
  if (moment === 'halt' || moment === 'drop') return 0
  if (Number.isFinite(tausch) && schlag >= tausch && schlag < tausch + .5) return 2.7 * (1 - 2 * (schlag - tausch))
  if (moment === 'aufbau') return 2.7 * begrenze(f || 0) ** 1.5
  if (moment !== 'uebergang') return 0
  if (Number.isFinite(tausch) && schlag >= tausch + .5) return 0
  const rest = Number.isFinite(tausch) ? begrenze((schlag - tausch + 8) / 8) : 0
  return 2.7 * Math.max(rest, begrenze(((f || 0) - .78) / .22))
}

/** Acht Anschläge in Leistung, ohne die Hüllkurve des neuen zu beeinflussen.
 * pegel ist der normierte Nutzpegel im Satz, nicht die Korrektur der Datei. */
export class Hand {
  constructor() {
    this.letzte = []; this.reihe = new Uint32Array(10)
    this.zuletzt = -Infinity; this.abstand = .54
  }
  druck(e, jetzt, schlag, satzpegel, duenn) {
    const finger = Number.isInteger(e.finger) && e.finger >= 0 && e.finger < 10 ? e.finger : e.hand === 'l' || e.hand === 'links' ? 3 : 6
    const abstand = jetzt - this.zuletzt
    const kraft = abstand > 0 && abstand < 3 ? begrenze(.5 + .52 * (abstand / this.abstand - 1)) : .5
    if (abstand > .06 && abstand < 3) this.abstand += .18 * (abstand - this.abstand)
    this.zuletzt = jetzt
    const nr = this.reihe[finger]++, lage = schlag * 4 - Math.round(schlag * 4)
    const rate = 1 + .14 * lage + .095 * (kraft - .5) + .019 * Math.sin(2.4 * nr + finger)
    const vor = this.letzte
    const mittel = vor.length ? 10 * Math.log10(vor.reduce((s, x) => s + x, 0) / vor.length) : satzpegel
    const schwund = duenn ? Math.min(0, mittel + 2 - satzpegel) : 0
    vor.push(10 ** ((satzpegel + schwund) / 10)); if (vor.length > 8) vor.shift()
    return { finger, nr: nr % 3, rate, kraft, schwund }
  }
}

export function erzeugeFingersatz(satz, { saat = 1 } = {}) {
  const K = satz.klaenge
  const mischung = satz.mischung ?? {}
  const rollen = {}
  K.forEach((k, i) => { (rollen[k.rolle] ??= []).push(i) })
  // Hälften nach Länge: kurz und lang
  const haelften = {}
  for (const r of ['hut', 'korn', 'holz', 'hand', 'koerper']) {
    const l = [...(rollen[r] ?? [])].sort((a, b) => K[a].dauer - K[b].dauer)
    const m = Math.ceil(l.length / 2)
    haelften[r] = { [-1]: l, 0: l.slice(0, m), 1: l.slice(m) }
  }
  let w, tasche, letzte, letzterTon, vorletzterTon, letzterSchlag, wort, zeile, wortInZeile, schatzNr, akkordNr, gespielt

  function zurueck() {
    w = zufall(saat); tasche = new Map(); letzte = []; letzterTon = vorletzterTon = null; letzterSchlag = -1
    wort = 0; zeile = 0; wortInZeile = 0; schatzNr = 0; akkordNr = 0; gespielt = 0
  }
  zurueck()

  function neueZeile(nr) {
    zeile = nr ?? zeile + 1
    wortInZeile = 0; schatzNr = 0
  }

  const merke = (klang, um) => { letzte.push(klang + ':' + um.toFixed(1)); if (letzte.length > 12) letzte.shift() }
  // erlaubt ist eine Kombination, die nicht unter den letzten zwei liegt und in zwölf Anschlägen höchstens einmal vorkam
  const frisch = (klang, um) => {
    const s = klang + ':' + um.toFixed(1)
    let n = 0
    for (let i = 0; i < letzte.length; i++) if (letzte[i] === s) { n++; if (i >= letzte.length - 2) return false }
    return n < 2
  }

  // Schlagwerk: aus einem gemischten Stapel ziehen, damit alle Varianten drankommen, die zur Öffnung passen
  function ziehe(name, liste, offen) {
    let t = tasche.get(name)
    if (!t || !t.length) {
      t = liste.map((i) => [i, w()]).sort((a, b) => a[1] - b[1]).map((x) => x[0])
      tasche.set(name, t)
    }
    // unter den nächsten drei Karten die passendste nehmen
    let best = 0, wert = 9
    for (let i = 0; i < Math.min(3, t.length); i++) {
      const d = Math.abs(K[t[i]].offen - offen) + (letzte.some((s) => s.startsWith(t[i] + ':')) ? .6 : 0)
      if (d < wert) { wert = d; best = i }
    }
    return t.splice(best, 1)[0]
  }

  // Gestimmtes: Stufe mit der kleinsten Umstimmung, Variante nach Öffnung, nie zweimal dieselbe
  function stimme(rolle, ton, offen, art) {
    let kand = rollen[rolle]
    if (art) { const g = kand.filter((i) => (K[i].art ?? art) === art); if (g.length) kand = g }
    let best = -1, wert = 1e9
    for (const i of kand) {
      const um = ton - K[i].grund
      if (Math.abs(um) > 3.001) continue
      const v = Math.max(0, Math.abs(um) - 2.6) * .8 + Math.abs(um) * .02 + Math.abs(K[i].offen - offen) + (frisch(i, um) ? 0 : 5) + w() * .12
      if (v < wert) { wert = v; best = i }
    }
    if (best >= 0) return [best, ton - K[best].grund]
    // außerhalb des Umfangs: um Oktaven zurückholen
    const u = Math.min(...kand.map((i) => K[i].grund)), o = Math.max(...kand.map((i) => K[i].grund))
    if (ton < u) return stimme(rolle, ton + 12, offen, art)
    if (ton > o) return stimme(rolle, ton - 12, offen, art)
    return null
  }

  const skalaToene = (skala) => Array.isArray(skala) ? skala : SKALEN[skala] ?? SKALEN.moll

  function leiterToene(grund, skala, eng, von, bis) {
    const s = skalaToene(skala)
    const dur = s.includes(4) && !s.includes(3)
    let l = (dur ? [0, 2, 4, 7, 9] : [0, 3, 5, 7, 10]).filter((x) => s.includes(x))
    if (eng) l = l.filter((x) => x === 0 || x === 7 || x === (dur ? 4 : 3))
    const aus = []
    for (let m = Math.floor(von) - 12; m <= bis + 12; m++) {
      const st = rest(m, 12)
      if (l.includes(st)) { const t = m + grund; if (t >= von && t <= bis) aus.push([t, st]) }
    }
    return { toene: aus, dur }
  }
  const naechster = (l, ziel, nur) => {
    let b = 0, d = 1e9
    l.forEach(([t, s], i) => { if (nur && !nur.includes(s)) return; const x = Math.abs(t - ziel); if (x < d) { d = x; b = i } })
    return b
  }

  function einordnen(e) {
    const z = e.zeichen
    if (z === ' ' || z === '\n') return ['koerper']
    const k = z.toLocaleLowerCase('de')
    const gross = k !== z
    if (SCHATZ[k]) return [SCHATZ[k], k, gross]
    if (gross) return ['akkord', k, true]
    if (RHYTHMUS[k]) return ['rhythmus', k]
    if (/\p{L}|\d/u.test(k)) return ['ton', k]
    return [(e.seltenheit ?? 1) > .5 ? 'hauch' : 'ton', k]
  }

  function taste(e) {
    if (e.richtig === false) return null
    const momentName = e.moment ?? 'groove'
    const M = MOMENTE[momentName] === undefined ? MOMENTE.groove : MOMENTE[momentName]
    if (e.zeile !== undefined && e.zeile !== zeile) neueZeile(e.zeile)
    if (!M) return null
    const druck = klemme(e.druck ?? .5, 0, 1)
    const schlag = e.schlag ?? 0
    const sechz = Math.round(rest(schlag, 4) * 4) % 16
    const aufSchlag = sechz % 4 === 0
    const hand = e.hand ?? ((e.finger ?? 3) < 5 ? 'l' : 'r')
    const finger = e.finger ?? (hand === 'l' ? 3 : 6)
    const pos = e.posImWort ?? 0
    const laenge = Math.max(1, e.wortLaenge ?? 1)
    const ende = pos === laenge - 1 && e.zeichen !== ' '
    if (pos === 0 && e.zeichen !== ' ') { wort++; wortInZeile++ }
    const grund = tonartZahl(e.tonart)
    const form = [0, 0, 1, 0][rest(zeile, 4)]
    const block = Math.floor(zeile / 4)
    const nr = block * 2 + form * 3 + (satz.figur ?? 0)
    const figur = FIGUREN[rest(nr, FIGUREN.length)], riff = RIFFS[rest(nr, RIFFS.length)]
    let [rolle, zeichen, gross] = einordnen(e)

    let offen = klemme(.08 + .78 * druck + M[5] + (sechz % 4 === 2 ? .08 : 0) + (w() - .5) * .16, 0, 1)
    let klang, um = 0, ton = null, art, echo, gewinn, familie
    const singt = momentName === 'break' || momentName === 'ankommen'

    if (rolle === 'rhythmus') {
      const [eigen, , hub] = RHYTHMUS[zeichen]
      const fam = MUSTER[rest(block + form * 2, MUSTER.length)][sechz]
      // Der Buchstabe behält seine Farbe: sitzt er auf seiner eigenen Familie, klingt er länger und offener
      const zweig = fam === 'hut' || fam === 'korn' ? -1 : fam === eigen ? 1 : 0
      // Im Break singen die Hände: betonte Selbstlaute werden zu leisen Tönen
      if (singt && (zeichen === 'a' || zeichen === 'i' || (zeichen === 'e' && pos % 2 === 0))) { rolle = 'ton'; familie = 'ton' } else {
        familie = 'rhythmus'
        // Ohne Bass und Kick klingt ein naher Schlag nach Plastik: dann kommt er vom anderen Ende des Raums
        const weit = rollen.fern && (momentName === 'break' || (momentName === 'aufbau' && druck < .7))
        rolle = weit ? 'fern' : fam
        const l = weit ? rollen.fern : haelften[fam][zweig]?.length ? haelften[fam][zweig] : rollen[fam]
        if (fam === 'hut' && sechz % 4 === 2) offen = klemme(offen + .25, 0, 1)
        if (fam === 'hut' && sechz % 4 !== 2) offen *= .6
        // Stammklang dieser Stelle für diese Zeile, jeder zweite Takt nimmt den Nachbarn
        const stamm = Math.imul(nr * 16 + sechz + 1, 2654435761) >>> 9
        for (let v = 0; v < 8; v++) {
          klang = l[(stamm + (Math.floor(schlag / 4) & 1) + v) % l.length]
          if (K[klang].grund !== undefined) {
            // Fell und Körper in der Tonart: Grundton oder Quinte, was näher liegt
            um = [0, 7, 5].map((s, i) => { let d = rest(grund + s - K[klang].grund, 12); if (d > 6) d -= 12; return [d, Math.abs(d) + i * .4] }).sort((a, b) => a[1] - b[1])[0][0]
            um = klemme(um, -3, 3)
          } else um = hub * .4 + (hand === 'r' ? .5 : -.5) + (w() - .5) * 1.2
          if (frisch(klang, um)) break
        }
        gewinn = (mischung[rolle] ?? -8) + BETONUNG[sechz] * (weit ? .5 : 1) + M[0] + (ende ? 1 : 0)
        echo = (weit ? .2 : .04) + (zeichen === 't' && ende ? .25 : 0) + (sechz === 14 ? .12 : 0)
      }
    }

    if (rolle === 'koerper') {
      familie = 'koerper'
      for (let v = 0; v < 8; v++) {
        klang = ziehe('koerper', rollen.koerper, offen)
        um = [0, 7].map((s) => { let d = rest(grund + s - (K[klang].grund ?? grund), 12); if (d > 6) d -= 12; return d }).sort((a, b) => Math.abs(a) - Math.abs(b))[0]
        um = klemme(um, -3, 3)
        if (frisch(klang, um)) break
      }
      gewinn = (mischung.koerper ?? -6) + (sechz === 4 || sechz === 12 ? 1.5 : aufSchlag ? -2 : 0) + M[3]
      echo = .03 + (e.moment === 'break' ? .1 : 0)
    }

    if (rolle === 'ton') {
      familie = 'ton'
      const { toene, dur } = leiterToene(grund, e.skala, druck < .3 || momentName === 'uebergang', 46, 80.4)
      const fg = hand === 'l' ? 3 - finger : finger - 6            // 0 Zeigefinger bis 3 kleiner Finger
      const unten = 46 + rest(grund - 46, 12) + (hand === 'l' ? 0 : satz.hub ?? 12) + (satz.lage ?? 0)
      let i
      if (momentName === 'break') i = klemme(naechster(toene, unten) + figur[rest(pos + (wortInZeile - 1) * 3, 8)] + (fg > 1 ? 1 : 0), 0, toene.length - 1)
      else {
        // Riffstufe des Rasterpunkts; Ringfinger nimmt statt des Grundtons die Quinte, der kleine Finger die Oktave
        let stufe = riff[sechz]
        if (fg === 2 && stufe === 0) stufe = 3
        if (druck < .6 && stufe !== 3) stufe = 0        // unter Tage nur Grundton und Quinte, die Farbe kommt mit dem Druck
        const l = [0, dur ? 4 : 3, 5, 7, dur ? 9 : 10]
        i = naechster(toene, unten + l[stufe] + (fg === 3 && hand === 'r' ? 12 : 0))
      }
      if (ende) i = naechster(toene, letzterTon ?? toene[i][0], [0, 7])
      // Stimmführung: große Sprünge nur mit der anderen Hand
      if (letzterTon !== null && !ende) while (i > 0 && toene[i][0] - letzterTon > 12) i--
      ton = toene[i][0]
      rolle = hand === 'l' ? (rest(wort, 4) === 3 ? 'ton2' : 'ton1') : (rest(wort, 4) === 1 ? 'ton1' : 'ton2')
      ;[klang, um] = stimme(rolle, ton, offen)
      vorletzterTon = letzterTon; letzterTon = ton
      gewinn = (mischung[rolle] ?? -5) + BETONUNG[sechz] * .55 + M[1] - Math.max(0, ton - 70) * .15
      echo = .22 + (ende ? .26 : 0) + (pos === 0 ? .08 : 0) + (1 - druck) * .08
    }

    if (rolle === 'akkord') {
      familie = 'schatz'
      const { dur } = leiterToene(grund, e.skala, false, 46, 80)
      let st = momentName === 'uebergang' ? 0 : [0, 0, 5, 0, 7, 0, 5, 7][rest(akkordNr++ + form * 2, 8)]
      if (!skalaToene(e.skala).includes(st)) st = 0
      const g = rest(grund + st, 12)
      ton = 44 + rest(g - 44, 12)
      ;[klang, um] = stimme('akkord', ton, zeichen === '!' ? 1 : offen, dur ? 'offen' : 'moll')
      gewinn = (mischung.akkord ?? -4) + BETONUNG[sechz] * .35 + M[2] + (gross ? 0 : 1)
      echo = .34 + (1 - druck) * .12
    }

    if (rolle === 'glanz' || rolle === 'hauch') {
      familie = 'schatz'
      const oben = rolle === 'glanz'
      const vox = Math.min(...rollen[rolle].map((i) => K[i].grund)), hoch = Math.max(...rollen[rolle].map((i) => K[i].grund))
      const { toene } = leiterToene(grund, e.skala, !oben, vox - 2.4, hoch + 2.4)
      const weg = SCHATZWEGE[rest(block + form, SCHATZWEGE.length)]
      const basis = naechster(toene, vox + (oben ? (zeichen === 'ü' || zeichen === 'y' ? 9 : 4) : 3), [0])
      let i = klemme(basis + weg[rest(schatzNr++, weg.length)], 0, toene.length - 1)
      if (zeichen === '.' || zeichen === '!') i = naechster(toene, toene[i][0], [0])
      if (zeichen === '?') i = naechster(toene, toene[i][0] + 3, [5, 10, 2, 9])
      if (aufSchlag && zeichen !== '?') i = naechster(toene, toene[i][0], [0, 7, 3, 4])
      ton = toene[i][0]
      ;[klang, um] = stimme(rolle, ton, klemme(offen + .1, 0, 1))
      if (oben) { vorletzterTon = letzterTon; letzterTon = ton }
      gewinn = (mischung[rolle] ?? -3) + BETONUNG[sechz] * .2 + M[2] + (zeichen === ',' ? -3 : 0)
      echo = (oben ? .42 : .36) + (zeichen === '.' ? .2 : 0)
    }

    // Zwei Tasten auf demselben Rasterpunkt: die zweite tritt zurück
    const doppelt = Math.abs(schlag - letzterSchlag) < .01
    letzterSchlag = schlag
    if (doppelt) gewinn -= 3.5
    gewinn += (w() - .5) * 1.6 + (druck - .5) * 2

    const abstand = hand === 'l' ? (4 - finger) / 4 : (finger - 5) / 4   // 0 Zeigefinger innen bis 1 kleiner Finger
    const seite = familie === 'koerper' ? (w() - .5) * .1
      : (hand === 'l' ? -1 : 1) * (.10 + .42 * abstand) * (familie === 'schatz' ? .75 : 1) + (w() - .5) * .08
    merke(klang, um)
    gespielt++
    const k = K[klang]
    return {
      klang, start: k.start, dauer: k.dauer, umstimmung: Math.round(um * 1000) / 1000, rate: 2 ** (um / 12),
      pegel: Math.round((k.pegel + gewinn) * 100) / 100, pan: Math.round(klemme(seite, -.6, .6) * 1000) / 1000,
      echo: Math.round(klemme(echo + M[4], 0, .85) * 1000) / 1000, offen: Math.round(offen * 100) / 100,
      schub: rolle === 'korn' ? .004 : rolle === 'hand' ? .002 + w() * .003 : w() * .002,
      rolle, familie, instrument: k.instrument, ton, wortende: ende,
    }
  }

  return { taste, neueZeile, zurueck, get gespielt() { return gespielt } }
}

/**
 * Klang zu einem Wirkwort oder einem Namen der Dramaturgie (sog, einschlag, beckenRueck, anzug, aufbau ...).
 * satz darf eine Liste sein: zuerst der Raum, dann der gemeinsame Satz. nr zählt die Aufrufe, damit sich Varianten
 * abwechseln. treffer ist die Sekunde im Klang, die auf dem Schlag liegen soll. Gestimmtes landet auf Grundton,
 * Quinte oder Quarte, höchstens drei Halbtöne umgestimmt.
 */
export function wirkungsklang(satz, name, { nr = 0, tonart } = {}) {
  for (const s of Array.isArray(satz) ? satz : [satz]) {
    const l = s?.wirkungen?.[name]
    if (!l?.length) continue
    const i = l[rest(nr, l.length)], k = s.klaenge[i]
    let um = 0
    if (k.grund !== undefined && tonart !== undefined) {
      const g = tonartZahl(tonart)
      um = [0, 7, 5].map((x) => { let d = rest(g + x - k.grund, 12); if (d > 6) d -= 12; return d }).sort((a, b) => Math.abs(a) - Math.abs(b))[0]
      um = klemme(um, -3, 3)
    }
    const rate = 2 ** (um / 12)
    return { satz: s, klang: i, start: k.start, dauer: k.dauer, umstimmung: um, rate, pegel: k.pegel + (k.gewinn ?? 0), schleife: !!k.schleife, treffer: (k.treffer ?? 0) / rate }
  }
  return null
}
