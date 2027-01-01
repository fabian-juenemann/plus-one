import { bildort } from './sicht.js'

// Nach der gemeinsamen Szene auf den Rohwerten des Lichtbuchs, vor dem
// Blitzschutz. Keine zweite Uhr und kein Eingabehandler. Jeder Schritt
// folgt dem vorhandenen Handruf, einschließlich der 145 ms bis zum Echo.
const einheit = x => Math.min(1, Math.max(0, x))
// Auch eine einzelne Taste erreicht nur einen Teil der Hüllkurve.
// Ohne Schwelle und ohne längeren Nachlauf Platz für diesen Anschlag machen.
const zug = x => x * (2 - Math.abs(x))
const tanzt = z => z && !z.vier && !z.getragen && !z.schlaglicht && !z.gipfel &&
  (z.moment === 'groove' || z.moment === 'rollen')

// Bei vollem Fächer soll sich die helle Hälfte bewegen können. Dafür
// nimmt die jeweils andere Licht zurück. Jeder Kanal behält seine Farbe.
function licht(rgb, i, zug) {
  if (!zug) return
  const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2]
  if (zug > 0) {
    const hell = Math.max(r, g, b)
    if (!(hell > 0 && hell < 1)) return
    // Rot nie aufziehen. Auch ein dunkler Fächer bleibt dunkel.
    if (r > 0) zug *= einheit((Math.max(g, b) / r - .44) / .24)
    zug = Math.min(zug, Math.min(.08, 1 - hell) / hell)
  }
  const k = 1 + zug
  rgb[i] = k * r
  rgb[i + 1] = k * g
  rgb[i + 2] = k * b
}

export function handlicht(L, s, q) {
  if (L?.raum?.name !== 'kisskat') return
  const z = L.zustand
  if (!tanzt(z) || z.gipfelAb >= 0 || !z.handruf || !(z.handKraft > 0) ||
      z.tausch || s - z.tauschAb < 16 || q && q.raum !== 'kisskat') return
  const { l, r } = z.handruf
  const kraft = einheit(z.handKraft) * (1 - einheit(z.motivda ?? 0)) * (z.sanft === false ? 1 : .78) *
    (q ? 1 - einheit(q.staerke) : 1)
  const ruf = zug(l.ruf - r.ruf) * kraft
  const echo = zug(l.echo - r.echo) * kraft * (1 - .55 * einheit(z.stufeGrad ?? 0))
  if (!(Math.max(Math.abs(ruf), Math.abs(echo)) > .002)) return
  // Eine schnelle Gegenhand kann schon da sein, während die vorherige
  // noch über den Schultern liegt. Dann schließen sich die Fächer nicht.
  const seite = zug(.55 * ruf + .45 * echo)
  for (let j = 0; j < L.gruppen.length; j++) {
    const g = L.gruppen[j]
    if (g.seite !== 'l' && g.seite !== 'r') continue
    const links = g.seite === 'l'
    let anteil
    if (g.rolle === 'faecher') {
      const hier = links ? seite : -seite
      const halb = (g.nr === 0 ? ruf - echo : echo - ruf) * (links ? 1 : -1)
      anteil = hier < 0 ? .40 * hier :
        hier * (.13 + .36 * Math.min(0, halb) + .12 * Math.max(0, halb))
    } else if (g.rolle === 'flut' && (g.wo === 'l' || g.wo === 'r')) {
      const hin = links ? echo : -echo
      anteil = (hin < 0 ? .43 : .15) * hin
    } else continue
    licht(L.roh, 3 * j, anteil)
  }
}

// Diese drei Plätze rechts der Mitte haben im ausgelieferten KissKat
// tatsächlich ein Seitenfoto und einen Blick zum Pult (bild/blicke.js).
// Die zentrale Sperrliste bleibt auch für diese kleine Auswahl bindend.
const rechts = new Set(['bogen17a', 'bogen21a', 'bogen8a'])
// Die einzelne Bookerin teilt den Raum mit den drei Blicken. Andere
// Filmaufstellungen verändern die Plätze und bleiben ausgeschlossen.
function nurVera(film) {
  const mina=film?.T?.at(-1)
  if(mina?.figur==='pink'&&mina.m?.figur==='bogen15b'&&mina.nr===7&&
     mina.tiefe===4.65&&mina.x===-.5){
    if(film.T.length===1)return film.vera!=='kisskat'
    return film.vera==='kisskat'&&film.T.length===2&&
      film.T[0].figur==='platin'&&film.T[0].m?.figur==='bogen16a'
  }
  return !film?.T?.length || film.vera === 'kisskat' && film.T.length === 1 &&
    film.T[0].figur === 'platin' && film.T[0].m?.figur === 'bogen16a'
}
const frei = p => p && !p.ruecken && !p.geste && p.art !== 'hoch'
function sichtbar(M, m, gastDarf, ort) {
  const p = M.posen[m.pose]
  if (!frei(p) || m.film || m.bildgast || m.oben || m.abgereist || !(m.auf > 0) ||
      !(m.tiefe > 0 && m.tiefe <= 5.3) || m.figur !== p.person || !rechts.has(p.person) ||
      !gastDarf?.(p.person, 'kisskat')) return false
  const x = ort(m)
  if (!(x > .51 && x < .88)) return false
  for (const o of M.leute) {
    if (!o.film && !o.oben && o.auf > 0 && o.tiefe < m.tiefe - .15 &&
        Math.abs(ort(o) - x) < .024) return false
  }
  for (const T of M.film?.T ?? []) {
    if (T.m?.auf > 0 && T.tiefe < m.tiefe - .15 && Math.abs(ort(T) - x) < .03) return false
  }
  return true
}
function pose(M, m, ziel) {
  const liste = m.je?.schaut?.[ziel]
  if (!liste || liste.includes(m.pose)) return null
  for (const i of liste) {
    const p = M.posen[i]
    if (frei(p) && p.person === M.posen[m.pose].person) return i
  }
  return null
}

// Einmal rechts zu den anderen schauen, später einmal zum Pult.
// Menschen.zeichne behält das letzte Wort über Vorlauf, Ruf und Gesten.
export function kisskatGaeste({ buehne, menge, uhr, gastDarf }) {
  const ort = m => bildort(buehne, m)
  const blick = { m: null, je: null, pose: null, von: null }
  let M, leute, start, ab, bis, gast, je, person, seit, zeile, antwort, fertig
  function freiGeben() {
    if (M?.szenenBlick === blick) M.szenenBlick = null
    blick.m = blick.je = null
  }
  function ende() {
    freiGeben()
    M = leute = gast = je = person = start = zeile = null
    ab = antwort = Infinity
    fertig = false
  }
  function sehen(m, nach, bisWann) {
    blick.m = m
    blick.je = m.je
    blick.von = m.pose
    blick.pose = nach
    bis = bisWann
    M.szenenBlick = blick
  }
  function raunen(s) {
    let wer, ziel, nah = Infinity
    for (const m of leute) {
      if (!sichtbar(M, m, gastDarf, ort)) continue
      const i = pose(M, m, 'seite')
      if (i == null || !m.je.schaut.pult?.length) continue
      const d = Math.abs(ort(m) - .68) + .035 * m.tiefe
      if (d < nah) { wer = m; ziel = i; nah = d }
    }
    if (wer) sehen(wer, ziel, s + 3.5)
  }
  function bild(q, z, ruht = false) {
    const neu = buehne?.menschen
    if (buehne?.raum?.id !== 'kisskat' || neu?.gast !== 'kisskat' || !neu.leute ||
        !neu.posen || !nurVera(neu.film) || menge?.raum !== 'kisskat' || menge.weg) {
      if (M) ende()
      return
    }
    const t = menge.lief?.get('gruppe_klein_nah'), s = z?.schlag
    if (neu !== M || leute !== neu.leute) {
      ende()
      M = neu; leute = M.leute; start = t; zeile = z?.sauber
    }
    const sauber = z?.sauber !== zeile
    zeile = z?.sauber
    if (start !== t) {
      start = t
      ab = Number.isFinite(t) ? uhr.schlagFuer(t) : Infinity
    }
    if (q || ruht || !Number.isFinite(s) || !tanzt(z) || menge.vier ||
        M.szenenBlick && M.szenenBlick !== blick) {
      freiGeben()
      ab = antwort = Infinity
      return
    }
    if (blick.m) {
      const m = blick.m
      if (M.szenenBlick !== blick || s >= bis || m.je !== blick.je || !leute.includes(m) ||
          !sichtbar(M, m, gastDarf, ort) || m.pose !== blick.von && m.pose !== blick.pose ||
          M.posen[blick.pose]?.person !== M.posen[m.pose].person) freiGeben()
      else if (m.pose === blick.pose && !gast && !fertig) {
        // Erst der tatsächlich gezeigte Blick begründet die Erinnerung.
        gast = m; je = m.je; person = M.posen[m.pose].person; seit = s
      }
    }
    if (s >= ab) {
      if (s - ab < .5 && !fertig && !gast && !blick.m) raunen(s)
      ab = Infinity
    }
    if (!gast || blick.m) return
    if (sauber && Number.isFinite(zeile) && zeile - seit >= 16 && s >= zeile && s - zeile < .5 &&
        !Number.isFinite(antwort)) antwort = zeile + 3.5
    if (s < antwort) return
    if (s - antwort < .5 && leute.includes(gast) && gast.je === je &&
        sichtbar(M, gast, gastDarf, ort) && M.posen[gast.pose].person === person) {
      const i = pose(M, gast, 'pult')
      if (i != null) sehen(gast, i, s + 4)
    }
    gast = je = person = null
    fertig = true
    antwort = Infinity
  }
  return { bild, ende }
}
