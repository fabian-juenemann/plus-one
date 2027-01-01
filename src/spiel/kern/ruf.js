import { setminuten } from './setzeit.js'

export const PHRASE = 12
export const neuerRuf = bis => ({ v: 1, bis, gut: false })
const anfang = n => Number.isSafeInteger(n) && n > 0
// Die Laufbahn und der Auftritt sind zwei Dateien. Nach einem Abbruch
// kann nur die Laufbahn den letzten Beifall gesehen haben.
export function erledigt(o, lauf) {
  return !!o && (o.fertig || !!lauf && (lauf.beginn > o.beginn ||
    lauf.beginn === o.beginn && (lauf.beendet || lauf.raum !== o.raum)))
}
const buchstabe = s => typeof s === 'string' && /^[a-zäöüß]$/.test(s)
const phrase = () => ({ n: 0, erster: '', wechsel: false })
const fertig = p => p.n === PHRASE && p.wechsel
const korrekt = p => p && Number.isInteger(p.n) && p.n >= 0 && p.n <= PHRASE &&
  (p.n === 0 ? p.erster === '' : buchstabe(p.erster)) &&
  typeof p.wechsel === 'boolean' && (!p.wechsel || p.n >= 2)

export function istRuf(r, route) {
  if (r?.v !== 1 || !Number.isInteger(r.bis) || r.bis < 0 || r.bis >= route.length ||
      typeof r.gut !== 'boolean' || r.gut && r.bis === route.length - 1) return false
  const l = r.lauf
  // Der Aufschub betrifft nur den ersten Eintritt ins Waterbridge.
  // Ab der dritten Stufe bleibt die gemeinsame Geschichte erhalten.
  if (r.plus !== undefined && (![1, 2, 3].includes(r.plus) || !l || r.bis < 3 ||
      r.plus < 3 && (r.bis !== 3 || r.gut || l.raum === 'waterbridge'))) return false
  if (r.barn !== undefined && (!anfang(r.barn) || !l || !anfang(l.beginn) ||
      l.beginn < r.barn || l.beginn === r.barn &&
      (!l.beendet || l.raum !== 'barn' || r.gut || r.bis !== 0))) return false
  return l === undefined || !!l && anfang(l.beginn) && typeof l.beendet === 'boolean' &&
    (l.ueben === undefined || l.ueben === true) && route.some(v => v.raum === l.raum && v.nr <= r.bis) &&
    Array.isArray(l.drittel) && l.drittel.length === 3 && Array.from(l.drittel).every(korrekt)
}

export function kopiereRuf({ bis, gut, lauf, barn, plus }) {
  const r = { ...neuerRuf(bis), gut }
  if (barn !== undefined) r.barn = barn
  if (plus !== undefined) r.plus = plus
  if (lauf) r.lauf = { raum: lauf.raum, beginn: lauf.beginn, beendet: lauf.beendet,
    ...(lauf.ueben ? { ueben: true } : {}),
    drittel: lauf.drittel.map(({ n, erster, wechsel }) => ({ n, erster, wechsel })) }
  return r
}

export function rufVeraltet(neu, alt) {
  if (!alt) return false
  if (!neu || neu.bis < alt.bis || neu.bis === alt.bis && alt.gut && !neu.gut) return true
  if (alt.barn !== undefined && neu.barn !== alt.barn) return true
  if ((neu.plus ?? 0) < (alt.plus ?? 0)) return true
  const a = alt.lauf, n = neu.lauf
  if (!a) return false
  if (!n || n.beginn < a.beginn) return true
  if (n.beginn !== a.beginn) return false
  return n.raum !== a.raum || a.ueben && !n.ueben || a.beendet && !n.beendet ||
    a.drittel.some((p, i) => n.drittel[i].n < p.n || p.wechsel && !n.drittel[i].wechsel ||
      p.n > 0 && n.drittel[i].erster !== p.erster)
}

// Der noch vorhandene Schlussbeleg muss zum gezählten Set passen.
// Bei älteren Abenden bleibt die bereits bestätigte Anfangsnummer.
export function belegt(ruf, raum, beginn) {
  const lauf = ruf?.lauf
  // Auf jeder Route liegt die erste Wiese vor allen Clubbuchungen.
  // Ältere Spielstände ohne ihre Nummer behalten die bisherigen Belege.
  return !!lauf && anfang(beginn) && beginn > (ruf.barn ?? 0) && (beginn < lauf.beginn ||
    beginn === lauf.beginn && lauf.beendet && !lauf.ueben && lauf.raum === raum &&
    lauf.drittel.filter(fertig).length >= 2)
}

// Nur der lokale Zähler des laufenden Sets. Pausen, anderer Raum,
// aufgehobener Nachtstand und die gemeinsame Abendzeit zählen nicht.
export function beginneRuf(r, raum, { nacht, wieder, beginn = wieder?.beginn, art = 'auftritt', bseite }) {
  if (art !== 'auftritt' || bseite || nacht?.bseite || wieder?.bseite) return null
  if (!anfang(beginn) || !nacht || wieder && (wieder.art !== 'auftritt' ||
      wieder.raum !== raum || wieder.beginn !== beginn)) return null
  const alt = r.lauf
  if (alt && beginn <= alt.beginn) {
    if (!wieder || beginn !== alt.beginn || raum !== alt.raum || alt.beendet) return null
  } else r.lauf = { beginn, raum, beendet: false, drittel: [phrase(), phrase(), phrase()] }
  return { lauf: r.lauf, nacht, ziel: setminuten(raum) * 60 }
}

export function griffe(set, e, regie) {
  if (!set || set.lauf.beendet || !e.richtig || e.erster === false || e.still || e.geschenkt || e.maustaste || e.repeat ||
      e.code === 'Enter' || e.code === 'NumpadEnter' || regie?.moment === 'einlass' ||
      regie?.moment === 'ende' || regie?.schreiben?.zeile?.klopfen || regie?.schreiben?.zeile?.bseite) return
  const t = set.nacht.imRaum, z = e.soll.toLowerCase()
  if (!Number.isFinite(t) || t < 0 || !buchstabe(z) || !(set.ziel > 0)) return
  const p = set.lauf.drittel[Math.min(2, Math.floor(3 * t / set.ziel))]
  if (fertig(p)) return
  p.erster ||= z
  if (z !== p.erster) p.wechsel = true
  p.n = Math.min(PHRASE, p.n + 1)
}

export function schliesseRuf(set, beleg) {
  const l = set?.lauf
  if (!l || l.beendet || set.nacht.bseite || l.raum !== beleg?.raum || l.beginn !== beleg.beginn ||
      beleg.letzte !== true || beleg.applaus !== true || typeof beleg.regulaer !== 'boolean' ||
      !Number.isFinite(beleg.gespielt) || beleg.gespielt < 0 ||
      !Number.isFinite(set.ziel) || set.ziel <= 0 || beleg.ziel !== set.ziel) return null
  l.beendet = true
  return { regulaer: beleg.regulaer && beleg.gespielt >= set.ziel,
    phrasen: l.drittel.filter(fertig).length }
}
