/** Eine Nacht im Gedächtnis. Nur Zahlen je Plattenkennung,
 * keine Tonpuffer und keine Änderung am gespeicherten Stand. */
export class Gehoertes {
  constructor() {
    this.platten = new Map()
    this.zuletzt = new WeakMap()
    this.grenzen = new WeakMap()
  }

  /** Am Ohr, auch auf dem zweiten Deck. Ein vorgemerkter
   * Sprung oder ein stummer Kanal zählt nichts. */
  hoere(mischer, uhr) {
    const s = uhr.schlagAmOhr(), schlag = Math.floor(s)
    if (!Number.isFinite(s) || this.schlag === schlag) return
    this.schlag = schlag
    const zeit = uhr.zeitFuer(s)
    for (const k of mischer.kanaele ?? [mischer.vorn]) {
      const d = k.deck, p = d.stueck
      if (!p?.id || !Number.isInteger(p.takte) || p.takte <= 0) continue
      const lauf = d.laeufe?.findLast(l => l.ab <= s && s < l.bis)
      if (d.laeufe ? !lauf : !d.laeuft) continue
      if (k.pegel.bei?.(zeit) < .01) continue
      const spuren = p.puffer && Object.keys(p.puffer)
      if ((spuren?.length ? spuren : ['schlagzeug','bass','rest']).every(n => (k.spur[n]?.bei?.(zeit) ?? 0) < .01)) continue
      const t = Math.floor(d.taktBei(s) + 1e-6)
      if (!(t >= 0 && t < p.takte)) continue
      const alt = this.zuletzt.get(d)
      if (alt?.id === p.id && alt.takt === t && alt.ab === lauf?.ab) continue
      this.zuletzt.set(d, { id: p.id, takt: t, ab: lauf?.ab })
      let l = this.platten.get(p.id)
      if (!l) this.platten.set(p.id, l = new Uint16Array(p.takte))
      if (l[t] < 65535) l[t]++
    }
  }

  /** Dieselbe Grenze wie die lineare Suche in der Tonregie.
   * Eine Rückwärtsrechnung für alle Stellen einer Platte. */
  boden(s, spuren) {
    const n = s.pegelJeTakt.bass.length, l = new Float64Array(n)
    let bis = Infinity
    for (let i = n - 1; i >= 0; i--) {
      if (i + 1 < n && spuren.some(([a, voll]) => a[i] < voll && a[i + 1] < voll)) bis = Math.floor(i / 4) * 4
      l[i] = bis
    }
    this.grenzen.set(s, l)
    return l
  }

  /** Erst keine zweite ganze Phrase, dann der Anteil schon
   * gespielter Takte und deren Häufigkeit. Bei Gleichstand
   * bleibt die bisherige Wertung der Regie maßgeblich. */
  wert(s, t, n) {
    const l = this.platten.get(s.id)
    if (!l) return 0
    let mal = 0, bekannt = 0, folge = 0, lang = 0
    for (let i = t; i < t + n; i++) {
      if (!l[i]) { folge = 0; continue }
      bekannt++
      mal += Math.min(l[i], 32)
      lang = Math.max(lang, ++folge)
    }
    return (lang >= 16 ? 2 : 0) + (bekannt + mal / 1024) / n
  }

  /** Auch eine freie Stelle muss auf der Phrase liegen.
   * Nicht in einen Gesang oder einen versprochenen Drop
   * springen. Kein Stimmrest mitten im längeren Abschnitt. */
  frei(s, t, n, gesungen) {
    if (t < 0 || t % 4 || t + n > Math.min(s.takte - 8, s.ausstieg ?? Infinity) || gesungen(s, t, n)) return false
    const trifft = h => h != null && t < h + 16 && t + n > h
    return !trifft(s.hoehepunkt) && !trifft(s.hoehepunkt2) &&
      !s.drops?.some(d => d.staerke >= .5 && trifft(d.takt))
  }
}
