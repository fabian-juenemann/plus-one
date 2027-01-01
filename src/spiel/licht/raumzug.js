/**
 * Die letzte Hand gibt die Blickrichtung vor. Nur vorhandenes Grundlicht
 * zurücknehmen. Kein zusätzlicher Impuls, kein Eingriff in Farbkanalverhältnisse.
 * Der Aufruf liegt vor Antwort, Dingen, Trägheit, Dropformen und Blitzschutz.
 */
const licht = (kraft, rand, links, rechts, tiefe) => ({ kraft, rand, links, rechts, tiefe })

// Rand weicht im Aufbau. Beim Drop bleibt die gespielte Seite offen.
// Wo es keine seitlichen Flächen gibt, führt allein die Tiefe.
// Keine Handflächen im Aufbau dimmen. Nie Pult, Text, Sonne oder Röhren steuern.
const ORTE = {
  kisskat: licht(.41, 'segel bar flut_hinten', 'flut_links faecher_l2', 'flut_rechts faecher_r2', 'lauf_2 lauf_3'),
  kstreet: licht(.19, 'laternen_vorn lampions', '', '', 'drop_vorn'),
  rombus: licht(.37, 'saeulen_links saeulen_rechts', 'boxen_links', 'boxen_rechts', 'traeger_1 traeger_2'),
  berghall: licht(.40, 'bar fassade nischen treppe', '', '', 'decke_1 decke_2'),
  waterbridge: licht(.22, 'bar', '', '', ''),
  housegarden: licht(.25, 'wand balken', 'pflanzen_links', 'pflanzen_rechts', 'pflanzen_hinten'),
  barn: licht(.24, 'neon_rest', 'lichterkette_2', 'lichterkette_1', 'lampions'),
  'elise-yard': licht(.18, 'reihe_2 reihe_3', 'wand_links_1 wand_links_2', 'wand_rechts_1 wand_rechts_2', 'reihe_1'),
  'elise-indoor': licht(.32, 'led_2 led_3', 'violett_links', 'violett_rechts', 'dreieck_4 dreieck_5'),
  globe: licht(.26, 'theke_rot', 'staebe_1 staebe_3', 'staebe_2 staebe_4', 'wand'),
  sunrise: licht(.31, 'industrie isolator', 'decke_b1 decke_c1', 'decke_b3 decke_c3', 'decke_c2'),
  trezor: licht(.17, 'rot_gang', '', '', '')
}

function weich(x) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  return x * x * (3 - 2 * x)
}

function dimme(roh, liste, um) {
  if (um <= 0) return
  const k = 1 - um
  for (let j = 0; j < liste.length; j++) {
    const i = liste[j]
    roh[i] *= k
    roh[i + 1] *= k
    roh[i + 2] *= k
  }
}

function frei(L, z, s) {
  const a = L.anlage
  if (z.getragen || z.frei || z.vier || z.handschluss || z.ruht ||
      z.raum === 'weg' || L.saalZiel < .5 || z.art === 'eigen' ||
      z.gipfel || (z.gipfelAb != null && z.gipfelAb >= 0) ||
      z.gross > 0 || z.zuege?.grossAnteil > 0 || a?.partitur?.tuer ||
      a?.lampe?.da || z.schlaglicht || L.schlaglicht?.nach ||
      L.aus?.schlaglicht || L.belegt?.()) return false
  const form = L.drops?.e
  if (form && (z.moment !== 'aufbau' || form.vorher || form.strobo)) return false
  const blitz = L.wortblitz?.schlag
  if (blitz >= s - 8 && blitz <= s + 4) return false
  const dunkel = z.wirkung?.get('dunkel')?.schlag
  if (dunkel <= s && s - dunkel < 12) return false
  switch (L.raum.name) {
    case 'elise-yard': return z.lampen >= .45
    case 'sunrise': return !z.auf && !z.gipfelBald && z.nacht < .82
    case 'barn': return z.durch == null && z.neu < .5 && z.nacht < .62
    case 'trezor': return z.trezorDunst == null
    default: return true
  }
}

export class Raumzug {
  constructor() {
    this.sekunden = 0
    this.gezeigt = new Set()
  }

  raum({ name, gruppen }) {
    this.ort = Object.hasOwn(ORTE, name) ? ORTE[name] : null
    this.neu()
    if (!this.ort) return
    const index = new Map(gruppen.map((g, i) => [g.name, i * 3]))
    for (const k of ['rand', 'links', 'rechts', 'tiefe']) {
      this[k] = this.ort[k].split(' ').filter(n => n && index.has(n)).map(n => index.get(n))
    }
  }

  neu() {
    this.hand = null
    this.stand = this.zug = 0
    this.eins = null
    this.spaet = false
  }

  // handgriff ist bereits vom Spiel auf echte Anschläge begrenzt.
  // Vor dem hörbaren Aufbau gehören Griffe zum angekündigten Abschnitt.
  griff(e, anfang, f) {
    if (!this.ort || (e.hand !== 'l' && e.hand !== 'r') || !Number.isFinite(f)) return
    if (anfang) {
      anfang.handRegie = e.hand
      anfang.standRegie = Math.max(anfang.standRegie ?? 0, Math.min(1, f))
    } else {
      this.hand = e.hand
      this.stand = Math.max(this.stand, Math.min(1, f))
    }
  }

  moment(e, anfang) {
    if (e.nach === 'aufbau') {
      this.neu()
      this.hand = anfang?.handRegie ?? null
      this.stand = anfang?.standRegie ?? 0
    } else if (e.nach === 'drop') {
      if (!this.hand || e.gipfel || this.eins != null) return this.neu()
      this.eins = e.schlag
      this.spaet = this.sekunden >= 1200 && !this.gezeigt.has(this.ort)
    } else if (e.nach !== 'halt' && !(e.nach === 'rollen' && this.eins != null)) {
      this.neu()
    }
  }

  bild(L, s, dt) {
    if (!this.ort) return
    const z = L.zustand, m = z.moment
    if (!z.ruht && !z.frei && L.saalZiel > .5 && dt > 0 &&
        (m === 'groove' || m === 'rollen' || m === 'break' || m === 'aufbau' || m === 'drop')) {
      this.sekunden += Math.min(dt, .1)
    }
    if (!this.hand || m === 'halt') return
    const seit = this.eins == null ? -1 : s - this.eins
    if (seit >= 32) return this.neu()
    if (!frei(L, z, s)) {
      // Keine zweite Öffnung beim Ende einer fremden Szene.
      if (this.eins != null) this.neu()
      return
    }
    const kraft = this.ort.kraft * (L.voll ? 1 : .76)
    if (m === 'aufbau') {
      // Nur der Stand aus dem letzten Handgriff zählt. Die Glättung läuft
      // bis genau zu diesem Ziel. Ein späterer Uhrwert zieht es nie weiter.
      this.zug += (weich(this.stand) - this.zug) * (1 - Math.exp(-Math.max(0, dt) / .32))
      dimme(L.roh, this.rand, kraft * this.zug)
      return
    }
    if (this.eins == null || (m !== 'drop' && m !== 'rollen')) return
    // Der Moment kann bis zu 0,01 Schläge vor dem Soll abgeholt werden.
    // Auf der Eins bereits vollständig stehen. Keine zweite Stufe bis +4.
    const b = Math.max(0, seit)
    const rueck = this.spaet ? 16 : 8
    if (b >= rueck + 12) return this.neu()
    const seite = this.hand === 'l' ? this.rechts : this.links
    dimme(L.roh, seite, kraft * (1 - weich((b - 4) / (this.spaet ? 12 : 6))))
    dimme(L.roh, this.rand, .75 * kraft * (1 - weich((b - rueck) / 12)))
    dimme(L.roh, this.tiefe, kraft * (1 - weich((b - rueck) / 8)))
    if (this.spaet && b >= 8) this.gezeigt.add(this.ort)
  }
}
