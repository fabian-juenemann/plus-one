import { bildort } from './sicht.js'

// Vor dem Raumbild. Der Arm kommt aus zopf_drop, die kurze Ruhe
// aus Minas laufendem Tanz. Keine neue Pose und keine Feier am Spielbus.
const hof = 'elise-yard'
const frei = moment => moment === 'groove' || moment === 'rollen'
const hell = v => v ? .3 * v.x + .55 * v.y + .15 * v.z : 0

function sichtbar(F, T, position) {
  if (!T?.K?.flaeche?.visible || !(T.m?.auf > 0) || T.folge?.an || T.klein || T.wart ||
      !(T.tiefe > 0 && T.tiefe < 5) || !F.T.includes(T)) return false
  const u = T.K.U
  if (!u || !(hell(u.lampeV?.value) + .5 * (hell(u.lampeL?.value) +
    hell(u.lampeR?.value) + hell(u.lampeO?.value)) > .003)) return false
  const x = position(T)
  if (!(x > .18 && x < .88)) return false
  for (const m of F.M.leute) {
    if (!m.film && !m.oben && m.auf > 0 && m.tiefe < T.tiefe - .15 &&
      Math.abs(position(m) - x) < .032) return false
  }
  for (const m of F.T) {
    if (m.m.auf > 0 && m.tiefe < T.tiefe - .15 && Math.abs(position(m) - x) < .037) return false
  }
  for (const f of F.feiern) if (f.wort || f.nr === T.nr) return false
  return true
}

function hoehe(c, ort) {
  const b = Math.round(ort * c.jeSchlag)
  const i = (b % c.bilder + c.bilder) % c.bilder
  return c.hoch?.[i] - c.kopf?.[i]?.[1]
}

function haendeUnten(T) {
  const c = T.f.tanz[T.tanz]
  if (!c || !Number.isFinite(T.ort)) return false
  for (let k = 0; k <= 6; k++) if (!(hoehe(c, T.ort + k / 6) < .16)) return false
  return true
}

export function dachblick(buehne) {
  const position = m => bildort(buehne, m)
  const da = (F, T) => sichtbar(F, T, position)
  let F, arm, mina, clip, seit, zeit, oben, ruhe, ruheZeit, eins, naechsteSuche
  let letzter = -Infinity, handFilm, getan = false, vorbei = false

  function taste(e) {
    if (vorbei || getan || !e?.richtig || e.still || e.geschenkt || e.zeichen === ' ') return
    const f = buehne?.menschen?.film
    if (buehne?.raum?.id === hof && f?.d?.id === hof && Number.isFinite(f.schlag)) {
      letzter = f.schlag
      handFilm = f
    }
  }

  function freiGeben() {
    if (F && F.dachHand === heben) F.dachHand = null
    if (F && F.szenenTempo === lauschen) F.szenenTempo = null
    F = arm = mina = clip = oben = ruhe = eins = null
  }

  // Aufruf im vorhandenen _wechsle direkt nach der Sprungprüfung.
  // Nur im gewohnten Tanz wechseln. Bei einem Wort oder einer Feier
  // wird diese Funktion im Aufrufer vollständig übersprungen.
  function heben(T, s, ds, tanz, tempo, moment, abstand) {
    if (!F || T !== arm || !(ds >= 0 && ds < .4) || F.blitzTanz || !frei(moment) ||
        T.plan || !da(F, T) || T.f.tanz.drop !== clip) return false
    if (eins != null) {
      // Bis die Hand wieder unten ist. Die Rückkehr sucht danach
      // Filmleute selbst an einem passenden Schnitt.
      return T.tanz === 'drop' && s - eins < 1.85
    }
    if (s < naechsteSuche || handFilm !== F || s < letzter || s - letzter > 10 ||
        T.tanz !== tanz || !freiTanz(tanz) || T.tempo < .95 || tempo < .95 ||
        !haendeUnten(T) || !da(F, mina) || !haendeUnten(mina)) return false
    naechsteSuche = s + .1
    const c = T.f.tanz[tanz], alt = T.ort + ds * T.tempo
    if (!c.kopf || !c.umriss || !clip.umriss || T.schub) return false
    // Der Arm hebt sich über die Schleifengrenze. Vorher echte Bilder
    // des Anlaufs zeigen. Kopf, Schultern, Geschwindigkeit und Silhouette
    // müssen zu diesen Bildern passen, sonst bleibt der Groove.
    let preis = 2, ziel = null
    for (let j = 0; j < 9; j++) {
      const ankunft = 19.5 + j / 8, vor = ankunft - seit
      if (vor < .8 || vor > 4.5) continue
      const d = abstand(c, alt, T.tempo, clip, clip.schlaege - vor, 1) + .16 * Math.abs(ankunft - 20)
      if (d < preis) { preis = d; ziel = s + vor }
    }
    if (ziel == null) return false
    eins = ziel
    getan = true
    T.plan = { tanz: 'drop', ab: s, versatz: clip.schlaege - eins }
    return true
  }

  function lauschen(T, normal, moment) {
    if (T !== mina || ruhe == null || normal < .8 || !frei(moment) || F.blitzTanz ||
        T.plan || !freiTanz(T.tanz) || !haendeUnten(T)) return normal
    // tanze() glättet die Geschwindigkeit und rastet wieder im Takt ein.
    return .10
  }

  // true reserviert den Platz der allgemeinen Szenengäste, auch wenn
  // kein Schnitt passt. Der Regen behält dann die ganze Aufmerksamkeit.
  function bild(q) {
    const f = buehne?.menschen?.film
    const passt = !vorbei && q?.raum === hof && q.variante === 1 && q.art === 'fenster' &&
      buehne?.raum?.id === hof && f?.d?.id === hof && q.seit >= 0 && q.seit < 32
    if (!passt) {
      freiGeben()
      handFilm = null
      return false
    }
    if (F && (F !== f || q.seit < seit || q.seit - seit > .5 || q.zeit < zeit ||
        q.zeit - zeit > .35 || F.dachHand !== heben || F.szenenTempo !== lauschen)) freiGeben()
    seit = q.seit
    zeit = q.zeit
    if (!(seit >= 15.75 && seit < 24 && q.staerke >= .55 && Number.isFinite(zeit)) ||
        !f.sichtbar || f.blitzTanz || !frei(f.moment) || f.wiedersehen || f.gipfelKommt ||
        f.M?.szenenBlick) {
      freiGeben()
      return true
    }
    if (!F) {
      if (getan || seit > 19.65 || f.szenenTempo || f.dachHand || handFilm !== f ||
          !(f.schlag >= letzter && f.schlag - letzter <= 10)) return true
      const a = f.T.find(t => t.figur === 'zopf'), m = f.T.find(t => t.figur === 'pink')
      const c = a?.f?.tanz.drop
      if (!c || c === a.f.tanz.groove || !(hoehe(c, .33) > .16) || m?.kehr !== 1 ||
          !da(f, a) || !da(f, m)) return true
      F = f; arm = a; mina = m; clip = c
      naechsteSuche = f.schlag
      F.dachHand = heben
      F.szenenTempo = lauschen
    }
    if (eins == null) {
      if (seit > 19.7) freiGeben()
      return true
    }
    if (!da(F, mina) || mina.plan || !freiTanz(mina.tanz) || !haendeUnten(mina)) {
      freiGeben()
      return true
    }
    if (ruhe != null) {
      if (F.schlag - ruhe >= 3 || zeit - ruheZeit >= 1.65) freiGeben()
      return true
    }
    const ab = F.schlag - eins
    if (!da(F, arm) || arm.tanz !== 'drop' || arm.f.tanz.drop !== clip || ab > 1.1 ||
        Math.abs(arm.ort - clip.schlaege - ab) > .12) {
      freiGeben()
      return true
    }
    // Erst auf den tatsächlich gezeigten Arm reagieren. Ein übersprungenes
    // Bild oder eine andere Hand im Dunkeln löst nichts aus.
    if (!(ab >= -.15 && hoehe(clip, arm.ort) > .16)) oben = null
    else {
      oben ??= F.schlag
      if (F.schlag - oben >= .15) { ruhe = F.schlag; ruheZeit = zeit }
    }
    return true
  }

  function ende() {
    freiGeben()
    handFilm = null
    vorbei = true
  }
  return { taste, bild, ende }
}

function freiTanz(tanz) {
  return tanz === 'groove' || tanz === 'lang'
}
