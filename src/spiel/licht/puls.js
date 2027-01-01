/**
 * Was die Musik gerade spielt, als Zahlen fürs Licht: Kick, Klatsche, Hi-Hat, Bass und Stimme, je 0 bis 1.
 * Kein Mithören am Ausgang: Zu jedem Stück liegt eine Partitur bereit (licht/puls/<stück>.json). Gelesen wird die Stelle, die gerade am Ohr ist,
 * auch in Schleifen und nach Sprüngen. Was am Pult zu ist, fehlt auch hier: eine stumme Spur, ein Hochpass unter der Kick, ein Deck, das steht.
 * Ohne Partitur spielt ein einfacher Vierertakt, dann ist echt = false.
 */
import { WEITER } from '../ladeplan.js'
const klemm = x => x < 0 ? 0 : x > 1 ? 1 : x, ab = (alter, lang) => alter < 0 ? 0 : Math.exp(-3 * alter / lang)
const ZEILEN = ['kick', 'klatsche', 'hihat', 'bass', 'stimme'], OHNE_KICK = new Set(['break', 'halt', 'einlass', 'gehen', 'rast', 'ende'])
/** Feste Tabelle für Hex-Zeichen ohne Einzelzeichen-Strings oder parseInt. */
const HEX = new Uint8Array(128)
for (let i = 0; i < 10; i++) HEX[48 + i] = i
for (let i = 0; i < 6; i++) HEX[65 + i] = HEX[97 + i] = 10 + i
/** Zwei Anschläge, die dichter liegen als 380 ms, wären zwei Blitze. Der zweite glimmt nur. */
const ENG = .38
const holen = id => fetch(`licht/puls/${id}.json`).then(r => r.ok ? r.json() : null)

export class Puls {
  /** @param {{uhr, kanal?:(schlag:number) => any, lade?:(id:string) => Promise<any>}} o kanal: der Kanal am Pult, der auf diesem Schlag vorn läuft */
  constructor({ uhr, kanal = () => null, lade = holen }) { Object.assign(this, { uhr, kanal, lade }); this.da = new Map(); this.aus = { kick: 0, klatsche: 0, hihat: 0, bass: 0, stimme: 0, echt: false }; this.mal = 0 } // mal: wie oft gerechnet, daran sieht licht.js, ob das Lichtbuch es in diesem Bild schon getan hat
  /** Für die neue Platte schon vor dem ersten Schlag. Auch die
   * Umsetzung der Hex-Zeilen entsteht stückweise. */
  async voraus(id, plan) {
    if (!id || this.da.has(id)) return
    const p = await plan.schritt('Puls/' + id, () => this.lade(id))
    if (!p || this.da.has(id)) return
    const daten = { stimmspur: p.hatStimme ? 'stimme' : 'rest' }
    for (const n of ZEILEN) {
      const q = p[n] ?? '', a = daten[n] = new Uint8Array(q.length)
      let i = 0, bytes = 0
      await plan.schritt('Partitur/' + id + '/' + n, () => {
        const bis = Math.min(i + 512, a.length)
        bytes = bis - i
        for (; i < bis; i++) a[i] = HEX[q.charCodeAt(i)]
        if (i < a.length) return WEITER
      }, { bytes: () => bytes })
    }
    this.da.set(id, daten)
  }
  /** Lädt die Partitur im Hintergrund. Fehlt sie, bleibt es beim Vierertakt. */
  hole(id, vorlauf626) {
    if (id && !this.da.has(id)) {
      this.da.set(id, null)
      const fehl626 = () => {
        if (vorlauf626 && !vorlauf626.aborted && this.da.get(id) === null) this.da.delete(id)
      }
      let abruf626
      try { abruf626 = this.lade(id) } catch { fehl626(); return null }
      Promise.resolve(abruf626).then(p => {
        if (!p || typeof p.kick !== 'string' || !p.kick.length) return fehl626()
        const daten = {}
        for (let z = 0; z < ZEILEN.length; z++) {
          const n = ZEILEN[z], q = p[n] ?? '', len = q.length, a = daten[n] = new Uint8Array(len)
          for (let i = 0; i < len; i++) a[i] = HEX[q.charCodeAt(i)]
        }
        daten.stimmspur = p.hatStimme ? 'stimme' : 'rest'
        this.da.set(id, daten)
      }).catch(fehl626)
    }
    return this.da.get(id) ?? null
  }

  /** @param s Schlag, der gerade am Ohr ist @param moment für den Vierertakt ohne Partitur */
  bild(s, moment) {
    this.mal++; const A = this.aus, k = this.kanal?.(s), d = k?.deck, P = d?.stueck ? this.hole(d.stueck.id) : null; A.deck = d ?? null // deck: das Deck, das vorn läuft, für die Leute (hoeren.js)
    if (!P?.kick.length) { // ein Vierertakt, der weiß, wann keine Kick da ist
      const x = s - Math.floor(s), leer = OHNE_KICK.has(moment); A.echt = false; A.kick = leer ? 0 : ab(x, .9); A.klatsche = leer ? 0 : ab(((s - 1) % 2 + 2) % 2, .9) * .8; A.hihat = leer ? 0 : ab(((s - .5) % 1 + 1) % 1, .35) * .7; A.bass = leer ? 0 : .6; A.stimme = .5 + .4 * Math.sin(s * Math.PI / 16); return A
    }
    A.echt = true; if (!d.laeuft) { A.kick = A.klatsche = A.hihat = A.bass = A.stimme = 0; return A }
    const ort = d.taktBei(s) * 16, i = Math.floor(ort + 1e-4), rest = ort - i, eng = ENG * this.uhr.bpmBei(s) / 60 * 4, t = this.uhr.zeitFuer(s)
    A.kick = this.#schlaege(P.kick, i, rest, 3.6, eng); A.klatsche = this.#schlaege(P.klatsche, i, rest, 3.6, eng); A.hihat = this.#schlaege(P.hihat, i, rest, 1.4, eng)
    A.bass = this.#fluss(P.bass, ort, 2); A.stimme = this.#fluss(P.stimme, ort, 4)
    // Nach dem Kanalpegel liegt der gemeinsame Atem des Decks. Auch
    // bei Funkversatz gilt sein Stand am Ohr, nicht das Ziel der Rampe.
    const pegel = klemm(k.pegel?.bei(t) ?? 1) * klemm(k.atem?.bei?.(t) ?? 1), sz = (k.spur?.schlagzeug?.bei(t) ?? 1) * pegel, hp = k.hochpass?.ziel ?? 10, boden = 1 - klemm((hp - 45) / 120), tief = klemm(1 + (k.tief?.bei(t) ?? 0) / 24)
    A.kick *= sz * boden * tief; A.klatsche *= sz; A.hihat *= sz; A.bass *= (k.spur?.bass?.bei(t) ?? 1) * pegel * boden * tief; A.stimme *= (k.spur?.[P.stimmspur ?? 'rest']?.bei(t) ?? 1) * pegel; return A
  }
  /** Der stärkste noch klingende Anschlag. Von der Eins des vorigen Takts an gezählt, damit ein Schlag immer gleich beurteilt wird. */
  #schlaege(v, i, rest, lang, eng) {
    let best = 0, voll = -99
    const von = Math.max(0, (Math.floor(i / 16) - 1) * 16), bis = i < v.length ? i : v.length - 1
    for (let j = von; j <= bis; j++) {
      const raw = v[j]
      if (!(raw >= 3)) continue
      const nah = j - voll < eng
      if (!nah) voll = j
      const h = (raw / 15) * (nah ? .35 : 1) * ab(i - j + rest, lang)
      if (h > best) best = h
    }
    return best
  }
  /** Etwas Dauerndes, über n Sechzehntel weich gemittelt. */
  #fluss(v, ort, n) { let sum = 0, g = 0; const m = Math.floor(ort); for (let j = m - n; j <= m + n; j++) { const w = Math.max(0, 1 - Math.abs(j + .5 - ort) / (n + .5)); if (j >= 0 && j < v.length) sum += w * v[j]; g += w } return g ? sum / g / 15 : 0 }
}
