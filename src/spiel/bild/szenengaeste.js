// Die Plätze sind Bildanteile von links, wie in BESETZUNG. Niemand wechselt den Platz.
// Bei einem Blick braucht es eine zweite, tatsächlich vorhandene Haltung derselben Person.
// Beim Innehalten läuft ihr Tanzfilm weiter, nur ein kurzes Stück langsamer.
const blick = (ab, x, wohin = 'pult') => ({ ab, x, wohin, dauer: 4 })
const horcht = (ab, x, dauer = 2, tempo = .28, links = x) => ({ ab, x, dauer, tempo, links })
// Berghall. Erst unter dem äußeren Lichtkegel horchen, dann in der Mitte.
// Wenn der Arm oben ist, hat genau diese Person einen Schlag zum Absetzen.
const aussen = { ...horcht(13.25, .785, 2.75, .34, .215), l: 'platin', r: 'pink' }
// Sunrise, nur die Soloseite. Bei der vierten Antwort bleibt Mina im
// eigenen Tanz. Erst der Nachbar auf der gespielten Seite nimmt sich zurück.
const unterFenster = [blick(10, .79), { ...horcht(22, .67, 2.625, .34, .462), l: 'locke', r: 'gold' }]
const SZENEN = {
  kstreet: [[horcht(11, .35), blick(15, .65)], [blick(10, .33), horcht(19, .82, 2.5, .32, .585)]],
  rombus: [[horcht(13.5, .38, 1.75), blick(18, .66)], [horcht(18, .68, 2.5)]],
  kisskat: [[blick(9, .74), blick(16, .37, 'seite')], [blick(12, .31, 'seite'), blick(19, .71)]],
  housegarden: [[horcht(10, .345, 2.5), blick(14, .44, 'seite')],
    [horcht(9.25, .81, 2.25, .38, .43), horcht(19.25, .43, 2.5, .30, .81)]],
  barn: [[horcht(13, .575, 3, .4), blick(21, .22)], [blick(11, .47, 'seite'), horcht(19, .82, 2.75, .35)]],
  berghall: [[horcht(15, .215, 2.25)], [aussen, horcht(20, .487)]],
  'elise-yard': [[blick(10, .26), horcht(18, .57, 2.75, .36)], [horcht(13, .17, 2.5, .32)]],
  trezor: [[horcht(11, .785, 1.75, .28, .375)],
    [horcht(12, .785, 2.25, .28, .375), horcht(17, .375, 2.25, .36, .785)]],
  globe: [[horcht(10, .25, 2), horcht(14.5, .69, 1.75, .38)], [blick(11, .71, 'seite'), horcht(18, .422, 2.25)]],
  'elise-indoor': [[horcht(12, .59, 2.25)], [blick(9, .26), horcht(17, .735, 1.75)]],
  sunrise: [[blick(10, .35), horcht(16, .67, 2.5, .36)], [horcht(13, .462, 2), blick(19, .79, 'seite')]]
}

const ort = m => .5 + m.x / m.tiefe * (1333 / 1920)

// Keine Hand in der Luft abbremsen. Kopf und oberster Punkt sind im Film bereits vermessen.
function frei(T) {
  const c = T.f.tanz[T.tanz]
  if (!c?.hoch || !Number.isFinite(T.ort)) return false
  for (let k = 0; k <= 4; k++) {
    const b = Math.floor((T.ort + k / 4) * c.jeSchlag)
    const i = (b % c.bilder + c.bilder) % c.bilder
    if (!(c.hoch[i] - (c.kopf?.[i]?.[1] ?? c.koerper) < .16)) return false
  }
  return true
}

function filmgast(F, x, zuletzt, rolle) {
  if (!F?.sichtbar || F.blitzTanz) return null
  let gast = null, nah = .16
  for (const T of F.T) {
    if (rolle && (T.figur !== rolle || T.klein || T.wart || T.kehr !== 1 && rolle === 'pink')) continue
    if (T === zuletzt || !(T.m.auf > 0) || !T.K.flaeche.visible || T.tiefe > 5.2 || T.plan || T.folge?.an ||
      T.tanz !== 'groove' && T.tanz !== 'lang' && T.tanz !== 'drop') continue
    const bild = ort(T), abstand = Math.abs(bild - x) + .018 * (T.tiefe - 2.6)
    if (!(bild > .1 && bild < .92 && abstand < nah) || !frei(T)) continue
    let feiert = false
    for (const q of F.feiern) if (q.nr === T.nr) { feiert = true; break }
    if (!feiert) { gast = T; nah = abstand }
  }
  return gast
}

// In den ersten Reihen auch einen verdeckten Platz auslassen. Die 3D-Leute
// stehen an ihrem eigenen Ort, nicht an dem des ausgeblendeten Fotos.
function davor(M, bild, tiefe) {
  for (const m of M.leute) {
    if (!m.film && !m.oben && m.auf > 0 && m.tiefe < tiefe - .15 && Math.abs(ort(m) - bild) < .024) return true
  }
  if (M.film) for (const T of M.film.T) {
    if (T.m.auf > 0 && T.tiefe < tiefe - .15 && Math.abs(ort(T) - bild) < .03) return true
  }
  return false
}

function fotogast(M, x, wohin, zuletzt, gast) {
  let nah = .21
  for (const m of M.leute) {
    if (m === zuletzt || !(m.auf > 0) || m.film || m.oben || m.abgereist || m.tiefe > 5.3) continue
    const p = M.posen[m.pose], l = m.je?.schaut?.[wohin]
    if (!p || p.ruecken || p.art === 'hoch' || p.geste || !l?.length || l.includes(m.pose)) continue
    const bild = ort(m), abstand = Math.abs(bild - x) + .026 * (m.tiefe - 2.6)
    if (!(bild >= .12 && bild <= .91 && abstand < nah) || davor(M, bild, m.tiefe)) continue
    for (const pose of l) {
      const a = M.posen[pose]
      if (!a || a.person !== p.person || a.ruecken || a.geste || a.art === 'hoch') continue
      gast.m = m; gast.je = m.je; gast.von = m.pose; gast.pose = pose; nah = abstand
      break
    }
  }
  return gast.m
}

// Im letzten Bild des Prologs trägt Mina den rechten Arm über dem Kopf.
// Genau diese Hand hebt sie in pink_drop, ungespiegelt. Das Licht kommt
// aus dem letzten gezeichneten Bild an ihrem Platz, nicht aus dem Raumplan.
const hell = ({ value: v }) => v.x * .3 + v.y * .55 + v.z * .15
function imBlick(F, T) {
  const x = ort(T), U = T.K.U
  return T.kehr === 1 && x > .18 && x < .88 && T.tiefe < 4.5 && T.m.auf > 0 && T.K.flaeche.visible &&
    hell(U.lampeV) + .5 * (hell(U.lampeL) + hell(U.lampeR) + hell(U.lampeO)) > .003 &&
    !davor(F.M, x, T.tiefe) && !davor(F.M, x - .05, T.tiefe)
}

function wiedersehen(buehne) {
  let hof, mina, clip, oben, eins, schritt, anschlag, vorher = 0, gemeldet = false, vorbei = false
  function ende() {
    if (hof?.wiedersehen === heben) hof.wiedersehen = null
    if (mina) vorbei = true
    hof = mina = clip = null
  }
  // Nur im freien Groove. Der gewöhnliche Tanzwechsel übernimmt den weichen
  // Schnitt, wenn Kopf, Schultern und Umriss auch zum Anfang des Films passen.
  function heben(T, z, ds, tanz, abstand) {
    const s = z.schlag
    if (!(ds >= 0 && ds < .4) || hof.blitzTanz || z.bisEigen > 0 || z.bisDrop > 0 ||
      z.moment !== 'groove' || T.folge?.an || T.klein || T.wart) return false
    if (mina) {
      schritt = s
      return T === mina && T.tanz === 'drop' && s - eins < 4.35
    }
    const c = T.f.tanz.drop
    if (!c?.hoch || c === T.f.tanz.groove || s - hof.ab < 2 || T.plan || T.tempo < .95 ||
      T.tanz !== tanz || !(tanz === 'groove' || tanz === 'lang') || !imBlick(hof, T)) return false
    for (const q of hof.feiern) if (q.nr === T.nr || q.wort) return false
    let schlag = Math.ceil(s - .35)
    const alt = T.ort + ds * T.tempo, a = T.f.tanz[tanz]
    if (abstand(a, alt, T.tempo, c, s - schlag, 1) >= 2) {
      schlag++
      if (abstand(a, alt, T.tempo, c, s - schlag, 1) >= 2) return false
    }
    mina = T; clip = c; eins = schlag; schritt = s
    T.plan = { tanz: 'drop', ab: s, versatz: -eins }
    if (T.hops < eins + 5) T.hops = eins + 5
    return true
  }
  function bild(q, treffer) {
    if (vorbei || !hof && !(treffer >= 12)) return false
    const F = buehne?.menschen?.film
    if (!F?.sichtbar || buehne.raum?.id !== 'elise-yard' || F.d?.id !== 'elise-yard' || hof && hof !== F) { ende(); return false }
    if (treffer > vorher) anschlag = F.schlag
    vorher = treffer
    if (q || !gemeldet && !(treffer >= 12) || !mina && F.schlag - anschlag > 8) { ende(); return false }
    if (!hof) { hof = F; hof.wiedersehen = heben }
    if (!mina) return false
    const s = hof.schlag
    if (schritt !== s || hof.moment !== 'groove' || hof.blitzTanz || !hof.T.includes(mina) ||
      mina.tanz !== 'drop' || mina.f.tanz.drop !== clip || s - eins >= 4.35 ||
      Math.abs(mina.ort - (s - eins)) > .1) { ende(); return false }
    if (gemeldet) return false
    // Die Hand ist nur kurz über dem Scheitel. Ein einzelnes helles Bild
    // oder ein übersprungener Abschnitt gilt noch nicht als Wiedersehen.
    const i = Math.round(mina.ort * clip.jeSchlag)
    if (!(mina.ort >= 1.65 && mina.ort <= 3.2 && clip.hoch[i] > (clip.kopf?.[i]?.[1] ?? clip.koerper) +
      (clip.kopf ? .16 : .03) && imBlick(hof, mina))) { oben = null; return false }
    oben ??= s
    if (s - oben < .25) return false
    gemeldet = true
    return true
  }
  return { bild, ende }
}

/** Vor dem Raumbild aufrufen. q.seit zählt Schläge, q.zeit Sekunden.
 * treffer nur im offenen Karrierespiel bis zum Wiedersehen. Einmal true nach der sichtbaren Geste. */
export function szenengaeste(buehne) {
  const mina = wiedersehen(buehne)
  let M, F, plan, einsatz, film, zuletzt, anfang, ab, seit = -1
  const gast = { m: null, je: null, von: null, pose: null }
  function tempo(T, normal, moment, dauer) {
    if (T !== film || normal < .8 || !(T.m.auf > 0) || T.folge?.an ||
      !(moment === 'groove' || moment === 'rollen' || moment === 'drop' && dauer >= 8)) return normal
    if (T.f.tanz[T.tanz] !== anfang || !frei(T)) { film = null; return normal }
    return einsatz.tempo
  }
  function loslassen() {
    if (F?.szenenTempo === tempo) F.szenenTempo = null
    if (M?.szenenBlick === gast) M.szenenBlick = null
    film = gast.m = gast.je = anfang = null
  }
  function endeSzene() {
    if (!plan) return
    loslassen()
    M = F = plan = einsatz = zuletzt = null; seit = -1
  }
  function szene(q) {
    if (!q || !(q.staerke > 0) || buehne?.raum?.id !== q.raum || !buehne?.menschen?.leute) return endeSzene()
    const solo = q.raum === 'sunrise' && q.variante === 1 && buehne.menschen.film?.fensterplatz
    const jetzt = solo ? unterFenster : SZENEN[q.raum]?.[q.variante === 2 ? 1 : 0]
    if (!jetzt || !(q.seit >= 0 && q.seit < 32)) return endeSzene()
    if (plan !== jetzt || q.seit < seit || M !== buehne.menschen || F !== M?.film) {
      endeSzene(); plan = jetzt; M = buehne.menschen; F = M.film
    }
    seit = q.seit
    let dran = null
    for (let i = 0; i < plan.length; i++) {
      const e = plan[i]
      if (seit >= e.ab && seit < e.ab + e.dauer) { dran = e; break }
    }
    if (dran === einsatz) {
      if (dran && (q.staerke < .4 || q.zeit - ab > (film ? 1.4 : 2.4))) loslassen()
      return
    }
    loslassen(); einsatz = dran
    // Nach einer Pause keine abgebrochene Geste nachholen. Fehlende Gäste bleiben weg.
    if (!dran || dran.ab + dran.dauer - seit < 1 || q.staerke < .6) return
    ab = q.zeit
    const x = q.hand === 'l' ? dran.links ?? dran.x : dran.x
    const rolle = dran[q.hand]
    if (rolle && seit - dran.ab > 1) return
    if (dran.tempo && !F?.szenenTempo) film = filmgast(F, x, zuletzt, rolle)
    if (rolle && !film) {
      // Nur vor der ersten Bewegung warten. Nie einen fremden Film
      // übernehmen und keine andere Person für diese Rolle einsetzen.
      if (seit - dran.ab < 1 && F?.sichtbar && !F.blitzTanz && !F.szenenTempo && !M.szenenBlick) einsatz = null
      return
    }
    if (film) {
      if (solo && rolle === film.figur && (rolle === 'locke' || rolle === 'gold') &&
          fenster1383())
        tempo.nr1302 = film.nr
      else if (tempo.nr1302) delete tempo.nr1302
      zuletzt = film; anfang = film.f.tanz[film.tanz]; F.szenenTempo = tempo
    } else if (!M.szenenBlick && fotogast(M, x, dran.wohin ?? 'pult', zuletzt, gast)) {
      zuletzt = gast.m; M.szenenBlick = gast
    }
  }
  return {
    bild(q, treffer = 0) { szene(q); return mina.bild(q, treffer) },
    ende() { endeSzene(); mina.ende() }
  }
}

function fenster1383(){
 const direkt=new URLSearchParams(globalThis.location?.search).getAll('nachbar1302')
 if(direkt.length&&(direkt.length!==1||direkt[0]!=='1'))return false
 try{
  const modus=globalThis.sessionStorage?.getItem('plusone:nachbar1383')
  return modus==null||modus==='1'
 }catch{
  // Der Pilot läuft auch in einem Browser ohne Sitzungsspeicher.
  return true
 }
}
