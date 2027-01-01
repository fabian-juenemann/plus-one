import { bildort } from './sicht.js'

// Unter Glas. Zwei selbst gespielte Finger, ein einziger Weg durchs Licht.
// Wir lesen den letzten gezeichneten Tanz. Kein Schnitt und kein Eingriff
// in das Tempo, auch dann nicht, wenn die nächste Zeile schon anfängt.
function weich(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
}

function durch(t, von, auf, bis, aus) {
  return weich((t - von) / (auf - von)) * weich((aus - t) / (aus - bis))
}

function frei(M, F, T, ort) {
  if (!T || T.kehr !== 1 || T.f?.name !== 'pink' || T.tanz !== 'groove' ||
      T.plan || T.folge?.an || T.schub || T.wart || T.klein ||
      !(T.m?.auf > 0 && T.K?.flaeche?.visible && T.tempo > .94 && T.tempo < 1.06) ||
      !Number.isFinite(T.ort)) return false
  const c = T.f.tanz.groove
  // Die acht Schläge des ursprünglichen pink_groove. Auch ein als
  // Groove eingesprungener Drop oder eine zufällige Aufstellung fällt aus.
  if (c?.name !== 'pink' || c.tanz !== 'groove' || c.schlaege !== 8 ||
      !c.kopf?.length || c.kopf.length !== c.bilder || !(c.jeSchlag > 0) ||
      !(Math.abs(ort(T) - .345) < .028 && Math.abs(T.tiefe - 3.45) < .5)) return false
  for (const e of F.feiern) if (e.nr === T.nr || e.wort) return false
  for (const m of M.leute) {
    if (!m.film && !m.oben && m.auf > 0 && m.tiefe < T.tiefe - .12 && Math.abs(ort(m) - ort(T)) < .063) return false
  }
  for (const m of F.T) {
    if (m !== T && m.m.auf > 0 && m.tiefe < T.tiefe - .12 && Math.abs(ort(m) - ort(T)) < .063) return false
  }
  return true
}

// In der stärksten Farbe ist der Zuschlag begrenzt. Bereits gespieltes
// Licht bleibt stehen, eine dunkle Lampe kann hier nicht gezündet werden.
function dazu(r, i, wert, schwelle) {
  const hell = Math.max(r[i], r[i + 1], r[i + 2])
  if (!(wert > 0 && hell > 0)) return false
  const k = 1 + wert / Math.max(schwelle, hell)
  r[i] *= k
  r[i + 1] *= k
  r[i + 2] *= k
  return true
}

export function housegarden({ buehne, licht, uhr, heft }) {
  const ort = m => bildort(buehne, m)
  const treppe = heft?.buch?.wahl?.[3] === 1
  let vorher = -1, pos = -1, offen = null, gespielt = false
  let mina, clip, anfang, ortAlt, schlagAlt, nachklang = -Infinity

  function ende() {
    vorher = pos = -1
    offen = mina = clip = null
    // Eine Pause unterbricht einen begonnenen Durchgang endgültig.
    // Nur ein neuer Auftritt erhält eine neue Instanz.
  }

  function taste(e) {
    if (gespielt || offen != null || buehne?.raum?.id !== 'housegarden') return
    const f = e?.finger ?? heft?.tasten?.get(e?.zeichen)?.finger
    if (e?.richtig !== true || e.still || e.geschenkt || e.maustaste ||
        !Number.isInteger(f) || f < 0 || f > 9 || f === 4 || f === 5 ||
        !Number.isInteger(e.pos) || !(e.imWort >= 0 && e.imWort < e.wortLaenge) ||
        !e.zeichen || e.zeichen === ' ' || e.soll != null && e.soll !== e.zeichen) {
      vorher = pos = -1
      return
    }
    // Ein Wechsel im selben Wort reicht. Nach einer Korrektur zählt
    // die selbst getroffene Taste sofort. Zwischen den Fingern läuft keine Uhr.
    if (vorher >= 0 && f !== vorher && e.imWort > 0 && e.pos === pos + 1) {
      const s = uhr.schlagAmOhr()
      if (Number.isFinite(s)) offen = s
    }
    vorher = f
    pos = e.pos
  }

  // Im Lichtbuch direkt nach dem Raumzug, vor der gewöhnlichen Handantwort.
  // q ist der aktive 32-Schlag-Bogen oder null.
  function bild(q, zustand, ruht = false) {
    if (q) nachklang = uhr.schlagAmOhr() + 2
    if (ruht || q || buehne?.raum?.id !== 'housegarden' || licht?.raum?.name !== 'housegarden' ||
        zustand?.moment !== 'groove' || zustand.frei || zustand.schlaglicht || zustand.getragen) {
      ende()
      return false
    }
    if (offen == null) return false
    const M = buehne.menschen, F = M?.film, s = uhr.schlagAmOhr()
    if (!F?.sichtbar || F.d?.id !== 'housegarden' || F.moment !== 'groove' ||
        F.blitzTanz || F.vorEigen || F.szenenTempo || M.szenenBlick ||
        !(s >= offen && Number.isFinite(F.schlag) && s - F.schlag >= 0 && s - F.schlag < .4) ||
        zustand.vorEinsatz > s && zustand.vorEinsatz - s < 10 ||
        !mina && s - offen > 8.5) {
      ende()
      return false
    }
    if (s < nachklang) return false
    const T = F.T.find(t => t.figur === 'pink')
    if (!frei(M, F, T, ort)) {
      if (mina) ende()
      return false
    }
    const c = T.f.tanz.groove
    if (!mina) {
      const phase = (T.ort % 8 + 8) % 8
      if (phase < 2.3 || phase > 3.05) return false
      mina = T
      clip = c
      anfang = T.ort - phase
    } else if (T !== mina || c !== clip || !(s >= schlagAlt && s - schlagAlt < .4) ||
               !(T.ort >= ortAlt && T.ort - ortAlt < .45)) {
      ende()
      return false
    }
    ortAlt = T.ort
    schlagAlt = s
    const t = T.ort - anfang
    if (t >= 9.5) { ende(); return false }

    // Im Original zieht Mina den Kopf von rechts (+14 cm bei 3,5) zum
    // Glas (-19 cm bei 5,9). Erst wenn sie wirklich dort ist, liegt das
    // gelbe Licht auf der Schulter. Die linke Kette hängt weiter im Raum.
    const i = Math.round(t * c.jeSchlag) % c.bilder
    const x = c.kopf[i]?.[0]
    if (!Number.isFinite(x)) { ende(); return false }
    const glas = durch(t, 3.6, 5.5, 6, 7.6) * (.24 + .76 * weich((.045 - x) / .205))
    const kabel = treppe ? durch(t, 5.6, 7.05, 7.45, 9.5) : durch(t, 3.05, 4, 4.35, 6.05)
    if (!(glas > 0 || kabel > 0)) return false
    const r = licht.roh
    let an = false
    for (let j = 0; j < licht.gruppen.length; j++) {
      const name = licht.gruppen[j].name
      if (name === 'scheiben_gelb') an = dazu(r, 3 * j, .31 * glas, .095) || an
      else if (name === 'lichterkette_1') an = dazu(r, 3 * j, .39 * kabel, .42) || an
    }
    // Der erste Schimmer am Kabel kann dem Hauptbogen sofort weichen.
    // Bis zur Schulter darf ein späterer echter Griff neu ansetzen.
    gespielt ||= an && glas >= .75
    return an
  }
  return { taste, bild, ende }
}
