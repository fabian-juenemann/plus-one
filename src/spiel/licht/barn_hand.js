import {suchstand213} from "../../einstellungen.js"
/**
 * Warmes, tageslichttaugliches Handlicht für die Hängelampen im Raum Barn.
 * Jeder richtige Anschlag glimmt weich in der Birnenkette seiner Hand auf
 * (links: lichterkette_2, rechts: lichterkette_1), die Lampions in der Mitte
 * nehmen einen leisen warmen Hauch mit. Bei schnellem Tippen hält die Glühwendel
 * ruhig ohne zusätzliches Flackern. Im Leerlauf und in anderen Räumen ändert sich nichts.
 */

const klemm = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
const weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }

const adresse = new URLSearchParams(suchstand213 ?? '')
/** Optionaler Schalter: ?barn_hand=aus stellt das bisherige Licht in Barn wieder her. */
export const BARN_HAND = adresse.get('barn_hand') !== 'aus'

// Warme Glühlampen- und Papierfarben: kein Weißblitz, Sättigung deutlich unter der Blitzschutz-Grenze (0.6).
export const HANDFARBEN_BARN = {
  birne: [1, .80, .52],
  glut: [1, .64, .28],
  papier: [1, .60, .30]
}

// Zeitverlauf in Sekunden: schneller, weicher Anstieg, kurze Glühhaltezeit gegen Flackern bei 300/min,
// danach ruhiges Ausglimmen für langsame Anfängerhände (20 bis 60 Anschläge pro Minute),
// innerhalb von 3 Sekunden sauber auf exakt 0 zurück.
const KETTE_AUF = .075
const KETTE_HALT = .28
const KETTE_AB = .45
const LAMPION_AUF = .12
const LAMPION_HALT = .34
const LAMPION_AB = .48
const STILL_GRENZE = .005

function seiteAus(e) {
  if (e.hand === 'l' || e.hand === 'links') return 'l'
  if (e.hand === 'r' || e.hand === 'rechts') return 'r'
  if (typeof e.finger === 'number' && Number.isFinite(e.finger)) return e.finger < 5 ? 'l' : 'r'
  return null
}

function neuerKanal() {
  return { alter: 99, pegel: 0, start: 0, kraft: 1, von: 0, gold: 0 }
}

// Ein weiterer Anschlag auf dem Plateau kippt das Licht sanft von der
// Glut zur hellen Birne oder zurück. Der Glühpegel bleibt dabei stehen.
function faerbung(c) {
  return (c.von + (c.gold - c.von) * weich(c.alter / .06)) * (1 - weich((c.alter - .24) / .20))
}

function ausloesen(c, kraft, griff = false) {
  c.von = griff ? faerbung(c) : 0
  c.gold = griff && c.von < .5 ? 1 : 0
  c.start = c.pegel
  c.alter = 0
  c.kraft = klemm(kraft, 0, 1)
}

function schritt(c, dt, auf, halt, ab) {
  if (c.alter >= 90) return 0
  c.alter += dt
  const t = c.alter
  const ziel = Math.max(c.start, c.kraft)
  if (t <= auf) {
    c.pegel = c.start + (ziel - c.start) * weich(t / auf)
  } else if (t <= halt) {
    c.pegel = ziel
  } else {
    const abklang = Math.exp(-(t - halt) / ab)
    if (abklang <= STILL_GRENZE) {
      c.pegel = 0
      c.start = 0
      c.alter = 99
    } else {
      c.pegel = ziel * (abklang - STILL_GRENZE) / (1 - STILL_GRENZE)
    }
  }
  return c.pegel
}

function momentFaktor(z, s, wolke, still, wartet) {
  const M = z.moment
  if (M === 'halt' || M === 'einlass') return 0
  let f = 1
  if (M === 'aufbau') f = (1 - .70 * klemm(z.fortschritt ?? 0)) * (wartet ? 1 - .70 * klemm(z.lampenAus ?? 0) : 1)
  else if (M === 'drop' || M === 'rollen') f = .65 * weich((s - (z.letzterDrop ?? -1e9) - 8) / 4)
  else if (M === 'break') f = .85
  else if (M === 'gehen') f = .55
  else if (still) f = .45
  const gross = klemm(z.zuege?.grossAnteil ?? 0)
  return f * (1 - gross) * (1 - .35 * klemm(wolke))
}

export class BarnHand {
  constructor(gruppen) {
    this.links = []
    this.rechts = []
    this.lampions = []
    this.l = neuerKanal()
    this.r = neuerKanal()
    this.mitte = neuerKanal()
    this._farbe = [0, 0, 0]
    this.raum(gruppen)
  }

  raum(gruppen) {
    this.links.length = 0
    this.rechts.length = 0
    this.lampions.length = 0
    if (Array.isArray(gruppen)) {
      for (let i = 0; i < gruppen.length; i++) {
        const g = gruppen[i]
        if (!g) continue
        if (g.rolle === 'kette' && g.seite === 'l') this.links.push(i)
        else if (g.rolle === 'kette' && g.seite === 'r') this.rechts.push(i)
        else if (g.rolle === 'lampion') this.lampions.push(i)
      }
    }
    this.leer()
  }

  leer() {
    this.l.alter = this.r.alter = this.mitte.alter = 99
    this.l.pegel = this.r.pegel = this.mitte.pegel = 0
    this.l.start = this.r.start = this.mitte.start = 0
    this.l.kraft = this.r.kraft = this.mitte.kraft = 1
    this.l.von = this.l.gold = this.r.von = this.r.gold = 0
  }

  taste(e, griff = false) {
    if (!e || !e.richtig || e.still || e.geschenkt) return
    const seite = seiteAus(e)
    if (!seite) return
    ausloesen(seite === 'l' ? this.l : this.r, 1, griff)
    ausloesen(this.mitte, 1)
  }

  taktTaste(e) {
    if (!e || e.finger == null || (e.guete !== 'genau' && e.guete !== 'weich')) return
    const kraft = e.guete === 'genau' ? 1 : .70
    ausloesen(e.finger < 5 ? this.l : this.r, kraft)
    ausloesen(this.mitte, kraft)
  }

  bild(z, s, dt, roh, setze, tagHell, wolke = 0, still = false, wartet = false, griff = 0) {
    if (!griff) this.l.von = this.l.gold = this.r.von = this.r.gold = 0
    const schrittDt = Number.isFinite(dt) && dt > 0 ? Math.min(.25, dt) : 0
    const pl = schritt(this.l, schrittDt, KETTE_AUF, KETTE_HALT, KETTE_AB)
    const pr = schritt(this.r, schrittDt, KETTE_AUF, KETTE_HALT, KETTE_AB)
    const pm = schritt(this.mitte, schrittDt, LAMPION_AUF, LAMPION_HALT, LAMPION_AB)
    if (!(pl > 0 || pr > 0 || pm > 0)) return
    const faktor = momentFaktor(z, s, wolke, still, wartet) * (z.sanft === false ? 1.05 : .95)
    if (!(faktor > 0)) return
    const tag = klemm(tagHell)
    const ketteHub = .55 + .65 * tag
    const ketteDeckel = 1.85 + .35 * tag
    const farbe = griff * (z.sanft === false ? 1 : .84)
    if (pl > 0) this.#hebeKette(roh, setze, this.links, pl, ketteHub, ketteDeckel, faktor, farbe * faerbung(this.l))
    if (pr > 0) this.#hebeKette(roh, setze, this.rechts, pr, ketteHub, ketteDeckel, faktor, farbe * faerbung(this.r))
    if (pm > 0) this.#hebeLampions(roh, setze, pm, .14 + .22 * tag, 1.10 + .25 * tag, faktor)
  }

  #hebeKette(roh, setze, liste, pegel, grundHub, deckel, faktor, gold) {
    if (!liste.length) return
    const f = this._farbe, t = weich(pegel), { birne, glut } = HANDFARBEN_BARN
    f[0] = glut[0] + (birne[0] - glut[0]) * t
    f[1] = glut[1] + (birne[1] - glut[1]) * t
    f[2] = glut[2] + (birne[2] - glut[2]) * t
    // Aus der warmen Birne wird Glut. Der Grünanteil gleicht den Wechsel
    // für dieselbe Helligkeit wie in blitzschutz.js aus.
    const anteil = t * gold
    f[0] += .16 * anteil
    f[1] -= (.2126 * .16 - .0722 * .18) / .7152 * anteil
    f[2] -= .18 * anteil
    for (let k = 0; k < liste.length; k++) {
      const i = liste[k], o = i * 3
      const ist = Math.max(roh[o], roh[o + 1], roh[o + 2])
      const hub = Math.min(grundHub, Math.max(.45, deckel - ist) * .85)
      setze(i, f, hub * pegel * faktor)
    }
  }

  #hebeLampions(roh, setze, pegel, grundHub, deckel, faktor) {
    if (!this.lampions.length) return
    const farbe = HANDFARBEN_BARN.papier
    for (let k = 0; k < this.lampions.length; k++) {
      const i = this.lampions[k], o = i * 3
      const ist = Math.max(roh[o], roh[o + 1], roh[o + 2])
      const hub = Math.min(grundHub, Math.max(.12, deckel - ist) * .75)
      setze(i, farbe, hub * pegel * faktor)
    }
  }
}
