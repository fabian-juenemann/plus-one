import { BILDER, Bild } from './abendbild.js'

// Die Laufzeit der gespielten Nacht öffnet ein Fenster.
// Den Takt liefert ausschließlich das vordere Deck.
const RAEUME = new Set(['rombus', 'berghall'])
const frei = new Set(['groove', 'rollen'])
const rufe = ['strobo', 'dunkel', 'strahlen_weg']
const wortRufe = [
  ['blinder', 6],
  ['laser', 14],
  ['strahl', 8]
]
const AB = 19 * 60
const BASIS = 16
const ENDE = 36

function passtRaum(f, raum) {
  if (!RAEUME.has(raum)) return false
  if (f.raum && f.raum !== raum) return false
  if (f.raeume && !f.raeume.includes(raum)) return false
  return true
}

function marken(p, noten) {
  const m = new Map()
  const takte = Number.isFinite(p.takte) ? p.takte : Infinity
  function setze(t, wert, quelle) {
    if (!Number.isInteger(t) || t < 0 || t + 6 > takte) return
    if (!Number.isFinite(wert)) return
    if ((m.get(t)?.wert ?? -1) < wert) m.set(t, { t, wert, quelle })
  }
  for (const d of p.drops ?? []) setze(d.takt, 2 + (d.staerke ?? 0), 'drop')
  for (const a of p.abschnitte ?? []) {
    if (a.art === 'groove' || a.art === 'hoehepunkt')
      setze(a.von, 1 + (a.energie ?? 0), 'Abschnitt')
  }
  for (const b of p.bassstrecken ?? []) setze(b.takt, 1, 'Bass')
  // Im langen Loop bleibt die erste kräftige Kick
  // einer Phrase des Abschnitts ein Plattenzeichen.
  if (noten?.kick) for (const a of p.abschnitte ?? []) {
    if (a.art === 'break' || a.art === 'outro') continue
    if (!Number.isFinite(a.von) || !Number.isFinite(a.bis)) continue
    const bis = Math.min(a.bis, takte)
    for (let t = a.von; t < bis; t += 8) {
      const k = noten.kick[t * 16]
      if (k >= 7) setze(t, k / 16, 'Kick')
    }
  }
  return [...m.values()].sort((a, b) => a.t - b.t)
}

function hatAktivenRuf(A, s) {
  if (!A.auftritte) return false
  for (const a of A.auftritte) {
    if (a.geht) continue
    if (a.T?.figur || a.T?.allein || a.bis !== undefined && s < a.bis) return true
  }
  return false
}

function gesperrt(A, L, s, form) {
  const z = L.zustand
  const blitz = L.wortblitz
  // Die letzten Strahlen des Handspiels laufen nach dem Ende der Serie aus.
  // Auch im Fluss unterhalb von Stufe sechs darf die Hand ihre Köpfe behalten.
  const h = A.handstrahl
  if (h?.an && !h.pult && !h.probe && h.k && (h.hand > .014 || h.fluss > .04 ||
      h.k.fluss || s >= h.solo && s < h.bis || s >= h.ab && s < h.eins && h.ernte > 0)) return true
  if (!z || form || !frei.has(z.moment) || z.art === 'eigen' || z.ruht ||
      z.frei || z.getragen || z.vier || z.handschluss ||
      z.raum === 'weg' || z.schlaglicht || L.aus?.schlaglicht ||
      L.schlaglicht?.nach ||
      (blitz && blitz.schlag >= s - 8 && blitz.schlag <= s + 4) ||
      L.aus?.blitz != null || L.aus?.pixel || L.saallicht ||
      z.gipfel || z.gipfelAb >= 0 || z.gross > 0 ||
      z.zuege?.grossAnteil > 0 || z.nochEiner ||
      A.wunsch || A.lampe || (A.strahlen ?? 1) < .99 ||
      A.partitur?.vorEins || A.partitur?.gang || A.partitur?.tuer ||
      A.handstrahl?.fuehrt?.(z, s, A.gipfel, L.drops?.e?.name) ||
      hatAktivenRuf(A, s) ||
      (L.belegt?.() ?? 0) !== 0 ||
      s - (z.letzterDrop ?? -1e9) < 16 || L.saalZiel < .5) return true
  for (const n of rufe) {
    const t = z.wirkung?.get(n)?.schlag
    const lang = n === 'strobo' ? 8 : n === 'strahlen_weg' ? 24 : 16
    if (t <= s && s - t < lang) return true
  }
  for (const [n, lang] of wortRufe) {
    const w = z.wirkung?.get(n)
    if (w && !w.einsatz && w.schlag <= s && s - w.schlag < lang) return true
  }
  return false
}

export class Lichtabend {
  constructor(bus, uhr) {
    this.leer()
    bus?.hoere?.('taste', e => {
      if (!this.bild || e.geschenkt || e.still || e.richtig === false) return
      const s = uhr?.schlagAmOhr?.()
      if (Number.isFinite(s)) this.bild.griff(e, s)
    })
  }
  leer() {
    this.bild = this.deck = this.platte = this.noten = this.marken = null
    this.vor = null
  }
  // Ein Abend pro Mensch. Die Wiederkehr und die Tür
  // führen gestellt mit. Das Profil überlebt den Schluss.
  binde(abend, platten, { nacht, profil, von, sichere, belegt } = {}) {
    this.leer()
    Object.assign(this, { abend, platten, nacht, profil, sichere, belegt })
    const g = abend.gestellt ??= {}, alt = profil?.lichtabend
    if (!g.licht) {
      g.licht = von != null && alt?.von === von
        ? {
            ...alt,
            heute: { ...(alt.heute ?? {}) },
            gestern: { ...(alt.gestern ?? {}) }
          }
        : {
            von,
            heute: {},
            gestern: { ...(alt?.gestern ?? {}), ...(alt?.heute ?? {}) }
          }
    } else {
      g.licht.heute ??= {}
      g.licht.gestern ??= {}
      if (von != null && alt?.von === von) {
        g.licht.von ??= von
        g.licht.heute = { ...(alt.heute ?? {}), ...g.licht.heute }
        g.licht.gestern = { ...(alt.gestern ?? {}), ...g.licht.gestern }
      }
    }
    if (profil) profil.lichtabend = g.licht
  }
  plane(A, L, s, form) {
    if (!this.abend) return
    if (!Number.isFinite(s)) {
      this.bild = null
      return
    }
    const ds = s - (this.vor ?? s)
    this.vor = s
    const g = this.abend.gestellt?.licht
    const raum = A.raumname ?? L.raum?.name
    const sek = this.nacht?.gesamt ?? this.abend.gestellt?.lichtSekunden
    const d = L.puls?.aus?.deck, p = d?.stueck
    const nr = this.platten?.length ?? 0
    if (!g || !RAEUME.has(raum) || !Number.isFinite(sek) || sek < AB ||
        !p?.id || !d.laeuft || !d.taktBei || L.puls?.aus?.echt === false) {
      this.bild = null
      return
    }
    if (!this.bild) {
      if (g.nr === nr || g.platte === p.id) return
      if (!BILDER.some(f => f.ab <= sek && passtRaum(f, raum) && !g.heute[f.name])) return
    }
    if (gesperrt(A, L, s, form) || this.belegt?.()) {
      this.bild = null
      return
    }
    const takt = d.taktBei(s), noten = L.puls?.da?.get(p.id)
    if (this.deck !== d || this.platte !== p || this.nr !== nr) {
      const lief = !!this.bild
      this.bild = null
      this.deck = d
      this.platte = p
      this.nr = nr
      this.marken = null
      if (lief) return
    }
    if (!Number.isFinite(takt) || ds < 0 || ds > 1) {
      this.bild = null
      return
    }
    if (!this.bild) {
      const z = L.zustand
      if (g.nr === nr || g.platte === p.id || s - (z.letzteNote ?? -99) < 5) return
      const teil = BILDER.find(f => f.ab <= sek && passtRaum(f, raum) && !g.heute[f.name])
      if (!teil) return
      if (!this.marken || this.noten !== noten) {
        this.noten = noten
        this.marken = marken(p, noten)
      }
      const m = this.marken.find(a => {
        const bis = (a.t - takt) * 4
        return bis >= BASIS && bis <= 18 && (a.wert >= 1 || sek >= teil.ab + 35)
      })
      if (!m) return
      const gestern = g.gestern?.[teil.name]
      const seite = gestern ? -gestern.seite : 1
      this.bild = new Bild(teil, raum, m, s, takt, seite)
    }
    const b = this.bild, ab = s - b.eins
    // Ein Sprung im Stück kann die Eins verschieben.
    // Eine abgebrochene Vorbereitung bleibt ungezählt.
    if (ab >= ENDE || !b.an && Math.abs(4 * (takt - b.marke.t) - ab) > .05) {
      this.bild = null
      return
    }
    if (!b.an && ab >= -1e-6) {
      b.an = true
      b.start = s
      g.nr = nr
      g.platte = p.id
    }
    if (b.an && !b.gesehen && s - b.start >= BASIS) {
      b.gesehen = true
      g.heute[b.teil.name] = { platte: p.id, takt: b.marke.t, raum, seite: b.seite }
      this.sichere?.()
    }
    b.schlag(ab, A, L)
  }
}
