import { bildort } from './sicht.js'

// Einmal pro Aufenthalt. Die Stimme rechts ist eine schon laufende Gruppe.
// Nur das Gespräch wird leiser, kein neuer Ruf und kein Eingriff in die Decks.
const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
const atem = (t, an, bis, aus) => weich(t / an) * (1 - weich((t - bis) / (aus - bis)))

// Die gemessene Handhöhe der nächsten halben Zählzeit prüfen.
// Niemand bleibt mitten in einem Jubel oder in einem Filmwechsel hängen.
function frei(T, buehne) {
  if (!T?.K?.flaeche?.visible || !(T.m?.auf > 0) || T.plan || T.folge?.an || T.wart || T.klein ||
      !(T.tanz === 'groove' || T.tanz === 'lang') || !Number.isFinite(T.ort)) return false
  const x = bildort(buehne, T)
  if (!(x > .05 && x < .95)) return false
  const c = T.f.tanz[T.tanz]
  if (!c?.hoch || !c.bilder) return false
  for (let j = 0; j <= 2; j++) {
    const n = Math.floor((T.ort + j / 4) * c.jeSchlag)
    const i = (n % c.bilder + c.bilder) % c.bilder
    if (!(c.hoch[i] < (c.kopf?.[i]?.[1] ?? c.koerper) + .16)) return false
  }
  return true
}

export function gitter({ bus, uhr, buehne, menge, besuch = 0 }) {
  const db = { raum: 0, menge: 0, nah: 0 }
  let hier = false, offen = false, phase = 'suche', film, hoerer
  let zeile, nr = 0, damals = -1, echt, buchstabe, falsch, zuletzt, abstand
  let ab, t, gesehen, zuletztDa, bestaetigt, ruheBis = -Infinity, vorher, einsatz, nachhall
  let abgebaut = false

  function gast(F, name) {
    const T = F.T.find(t => t.figur === name)
    if (frei(T, buehne) && !F.feiern?.some(e => e.nr === T.nr)) return T
  }

  function los() {
    if (film?.szenenTempo === tempo) film.szenenTempo = null
    film = null
    db.nah = db.menge = 0
  }

  function raus() {
    los()
    if (hier) besuch++
    phase = 'suche'
    hier = offen = false
    vorher = hoerer = zeile = null
    ruheBis = -Infinity
  }

  // Auf der nächsten Runde hört zuerst die andere Person rechts zu.
  // Nur das Tempo als Ziel liefern. Filmleute.tanze glättet es und behält
  // die laufende Filmposition. Keine Pose und keine Uhr wird versetzt.
  function tempo(T, normal, moment) {
    if (normal < .8 || !(moment === 'groove' || moment === 'rollen') || !frei(T, buehne)) return normal
    if (phase === 'nah') {
      if (T !== hoerer || t > 1.95) return normal
      if (zuletztDa == null || t - zuletztDa > .35) gesehen = t
      zuletztDa = t
      if (t - gesehen >= .28) bestaetigt = true
      return .32
    }
    if (phase !== 'echo') return normal
    // Bei langsamem Anschlag löst eine Person die vorige ab.
    // Bei schnellen Anschlägen überlappen sich die Gesten. Pink tanzt durch.
    let start
    if (T === hoerer) start = .12
    else if (T.figur === 'glanz' || T.figur === 'muetze') start = .12 + einsatz
    else if (T.figur === 'locke') start = .12 + 2 * einsatz
    else return normal
    return t >= start && t < start + .93 ? .36 : normal
  }

  function taste(e) {
    if (!hier || !offen || !zeile || e.geschenkt) return
    if (!e.richtig || !e.erster) falsch = true
    if (!e.richtig || !e.erster || e.still || !e.zeichen?.trim()) return
    echt = buchstabe = true
    const jetzt = uhr.schlagAmOhr()
    if (jetzt > zuletzt) abstand = jetzt - zuletzt
    zuletzt = jetzt
  }

  const abmelden = [
    bus.hoere('zeile-neu', z => {
      nr++
      zeile = z && !z.klopfen && !z.messen && !z.probe && !z.grundkurs &&
        !z.gemischt && !z.schlussplatte && !z.warm ? z : null
      echt = buchstabe = falsch = false
      zuletzt = undefined
      abstand = .8
    }),
    bus.hoere('wort', e => {
      if (offen && phase === 'suche' && zeile && buchstabe && e.sauber && !e.wirkung?.length) {
        phase = 'wort'
        damals = nr
      }
      buchstabe = false
    }),
    bus.hoere('zeile', e => {
      if (hier && zeile && e.zeile === zeile && nr > damals && echt && !falsch && e.sauber === true &&
          (phase === 'wartet' || phase === 'nah' && bestaetigt)) {
        // Auch sehr kurze Zeilen dürfen vor dem Ende der ersten Geste ankommen.
        // Der Abstand bestimmt nur den Verzug, nie die Zulassung.
        einsatz = .44 + .8 * abstand / (1 + abstand)
        phase = offen ? 'antwort' : 'vorbei'
      }
      zeile = null
    })
  ]

  // Einmal pro Bild vor szenenklang.bild.
  // q ist der laufende 32-Schlag-Bogen oder null. sperre umfasst auch Pause.
  function bild(z, q, sperre = false) {
    if (abgebaut) return
    if (buehne?.raum?.id !== 'trezor') {
      if (hier) raus()
      return
    }
    hier = true
    if (phase === 'vorbei' && !film) return
    const F = buehne.menschen?.film
    const s = z?.schlag
    if (q && Number.isFinite(s)) ruheBis = s + 2
    offen = !sperre && !q && Number.isFinite(s) && s >= ruheBis &&
      (vorher == null || s >= vorher && s - vorher < .5) &&
      (z.moment === 'groove' || z.moment === 'rollen') && z.art !== 'frei' &&
      !z.vier && !z.gipfel && !z.schlaglicht && !z.blitzTanz && !z.getragen &&
      !(z.bisEigen > 0 && z.bisEigen < 7) && !(z.bisDrop > 0 && z.bisDrop < 7) &&
      F?.d?.id === 'trezor' && F.sichtbar && F.T && !(F.alsDrop > s) && !F.blitzTanz && !buehne.menschen.szenenBlick &&
      (!F.szenenTempo || F.szenenTempo === tempo) && (!film || film === F) &&
      (!menge || menge.raum === 'trezor' && !menge.weg && !menge.frei && menge.moment !== 'halt')
    vorher = s
    if (!offen) {
      echt = buchstabe = false
      if (phase === 'wort' || phase === 'nah') phase = phase === 'nah' && bestaetigt ? 'wartet' : 'suche'
      if (phase === 'antwort' || phase === 'echo') phase = 'vorbei'
      los()
      return
    }
    if (phase === 'wort') {
      hoerer = gast(F, besuch % 2 ? 'glanz' : 'muetze') ?? gast(F, besuch % 2 ? 'muetze' : 'glanz')
      if (!hoerer) { phase = 'suche'; return }
      phase = 'nah'
      gesehen = zuletztDa = undefined
      bestaetigt = false
      ab = s
      film = F
      F.szenenTempo = tempo
    }
    if (phase === 'antwort') {
      if (!F.T.includes(hoerer) || !frei(hoerer, buehne)) { los(); phase = 'vorbei'; return }
      nachhall = film ? s - ab : 3
      phase = 'echo'
      ab = s
      film = F
      F.szenenTempo = tempo
    }
    if (!film) return
    if (!F.T.includes(hoerer) || !frei(hoerer, buehne) ||
        F.feiern?.some(e => e.nr === hoerer.nr)) { los(); phase = 'vorbei'; return }
    t = s - ab
    if (phase === 'nah') {
      if (t >= 3) {
        phase = bestaetigt ? 'wartet' : 'suche'
        los()
      } else if (gesehen != null) db.menge = -4.3 * atem(t, .7, 1.55, 3)
    } else if (phase === 'echo') {
      // Erst setzt das nahe Gespräch aus, dann das breite. Der Anschlag
      // selbst bleibt an seinem Ort. Nach sechs Schlägen ist beides vorbei.
      db.nah = -5 * atem(t - .12, .53, 1.2, 3.25)
      db.menge = -Math.max(4.3 * atem(nachhall + t, .7, 1.55, 3), 3.9 * atem(t - einsatz, .65, 1.85, 4.65))
      if (t >= 6) { los(); phase = 'vorbei' }
    }
  }

  function ende() {
    if (abgebaut) return
    abgebaut = true
    raus()
    for (const ab of abmelden) ab()
  }
  return { taste, bild, ende, get phase() { return phase }, get db() { return db.menge || db.nah ? db : null } }
}
