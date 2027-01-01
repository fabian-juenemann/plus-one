import { tasteFuer } from './tastatur.js'

const MAX = 64
const familie = wort => wort.slice(0, 4)
const erlaubt = z => !z.messen && !z.klopfen && !z.takt && !z.probe && !z.platte && !z.uebergabe && z.art !== 'soundcheck' && z.art !== 'nachtbuch'
export const gewoehnlich = z => erlaubt(z) && z.moment === 'groove' && (!z.art || z.art === 'zeile') &&
  !z.anlass && !z.wieder && !z.pult && !z.ruhewort && !z.tuer && !z.fortsetzung && !z.danach

export function wortpaare(text) {
  const l = []
  for (const [wort] of text.toLowerCase().matchAll(/\p{L}{2,}/gu)) {
    for (let j = 1; j < wort.length; j++) l.push({ paar: wort.slice(j-1,j+1), wort })
  }
  return l
}

function ganz(z, wort) {
  for (const m of z.text.toLowerCase().matchAll(/\p{L}+/gu)) {
    if (m[0] === wort && !z.geschenkt?.some(i => i >= m.index && i < m.index + wort.length)) return true
  }
  return false
}

export function einseitigePaare(zeilen) {
  const anteile = new Map()
  for (const z of zeilen) for (const {paar,wort} of z.kontexte ?? []) {
    let a = anteile.get(paar)
    if (!a) anteile.set(paar,a={n:0,max:0,w:new Map()})
    const n = (a.w.get(wort) ?? 0) + 1
    a.n++; a.w.set(wort,n); a.max = Math.max(a.max,n)
  }
  const kandidaten = []
  for (const [paar,a] of anteile) {
    if (a.max < 4 || a.w.size < 2 || a.max * 2 < a.n) continue
    const weg = paar[0] !== paar[1] && tasteFuer(paar[0])?.finger === tasteFuer(paar[1])?.finger
    kandidaten.push({paar,wert:a.max/a.n + Number(weg)})
  }
  return new Set(kandidaten.sort((a,b) => b.wert-a.wert).slice(0,24).map(x => x.paar))
}

export class Wortwechsel {
  constructor(roh, schutz = new Set()) {
    this.schutz = schutz
    this.paare = new Map()
    this.nr = Number.isSafeInteger(roh?.n) && roh.n >= 0 ? roh.n : 0
    this.letzte = Number.isInteger(roh?.l) && roh.l <= this.nr ? roh.l : -5
    this.gespielt = new Set(Array.isArray(roh?.g) ? roh.g.slice(-MAX).filter(w => typeof w === 'string' && w.length <= 4) : [])
    if (!Array.isArray(roh?.p)) return
    for (const row of roh.p.slice(-MAX)) {
      if (!Array.isArray(row)) continue
      const [ab, folge, fest, an] = row
      const wort = w => typeof w === 'string' && w.length <= 70 && w.includes(ab) && /^\p{L}+$/u.test(w)
      if (typeof ab !== 'string' || !/^\p{L}{2}$/u.test(ab) || !Array.isArray(folge) || !folge.length || folge.length > 4 || !folge.every(wort)) continue
      const gilt = wort(fest) && folge.length === 4 && folge.every(w => w === fest)
      this.paare.set(ab, { folge: folge.slice(), fest: wort(fest) ? fest : null, an: gilt && Number.isInteger(an) && an <= this.nr ? an : null })
    }
  }
  alsJSON() {
    return { n:this.nr, l:this.letzte, g:[...this.gespielt], p:Array.from(this.paare, ([ab,p]) => [ab,p.folge.slice(),p.fest,p.an]) }
  }
  sicher(paar, wort) { return this.paare.get(paar)?.fest === wort }
  platte() { this.gespielt.clear() }
  beginne(z) {
    if (!gewoehnlich(z)) return
    this.nr++
    if (z.einsatzHand !== 'wortwechsel' || !z.vonWort || !z.nachWort) return
    this.letzte = this.nr
    this.gespielt.add(familie(z.vonWort))
    this.gespielt.add(familie(z.nachWort))
  }
  #nimm(ab, wort) {
    let p = this.paare.get(ab)
    if (p) this.paare.delete(ab)
    else {
      if (this.paare.size >= MAX) {
        let weg
        for (const [k,v] of this.paare) {
          if (this.schutz.has(k)) continue
          weg ??= k
          if (v.an == null || this.nr - v.an > 8) { weg = k; break }
        }
        this.paare.delete(weg ?? this.paare.keys().next().value)
      }
      p = { folge: [], fest: null, an: null }
    }
    this.paare.set(ab,p)
    p.folge.push(wort)
    if (p.folge.length > 4) p.folge.shift()
    if (p.folge.length < 4 || !p.folge.every(w => w === wort)) { p.an = null; return }
    p.fest = wort
    if (p.an == null || this.nr - p.an > 8) p.an = this.nr
  }
  fertig(z, protokoll) {
    if (!erlaubt(z) || !protokoll.length) return
    const stellen = []
    for (const p of protokoll) if (p.ok) stellen[p.i] = p
    for (const m of z.text.toLowerCase().matchAll(/\p{L}{2,}/gu)) {
      const w = m[0], i = m.index
      if (!stellen[i]) continue
      let rein = true
      for (let j = 1; j < w.length; j++) {
        const ms = stellen[i+j]?.ms
        if (!(ms > 0 && ms <= 6000)) { rein = false; break }
      }
      if (!rein) continue
      for (let j = 1; j < w.length; j++) this.#nimm(w.slice(j-1,j+1),w)
    }
  }
  waehle(spitze, ausgabe) {
    const nr = this.nr + 1
    if (nr - this.letzte < 5) return null
    let best = null, wert = -1
    for (const t of spitze) {
      let z
      for (const {paar,wort} of t.u.kontexte ?? []) {
        const p = this.paare.get(paar)
        if (p?.an == null || nr - p.an < 3 || nr - p.an > 8 || p.fest === wort ||
            this.gespielt.has(familie(p.fest)) || this.gespielt.has(familie(wort))) continue
        const senkrecht = paar[0] !== paar[1] && tasteFuer(paar[0])?.finger === tasteFuer(paar[1])?.finger
        const rang = nr - p.an + (senkrecht ? 6 : 0)
        if (rang <= wert || !ganz(z ??= ausgabe(t.u),wort)) continue
        best = { wahl:t, vonWort:p.fest, nachWort:wort, paar, letzteChance:nr - p.an === 8 }; wert = rang
      }
    }
    return best
  }
}
