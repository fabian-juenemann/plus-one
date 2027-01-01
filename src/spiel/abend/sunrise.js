import { bildort } from './sicht.js'

// Ganz links auf der Wiese. Ein Handwechsel bleibt für diesen Auftritt im Ohr.
// Die bestehende Regie behält alle Rechte, auch mitten in der Antwort.
const raum = 'sunrise'
const ruhig = moment => moment === 'groove' || moment === 'rollen'

function freiImSaal(z, m, film, s, wieder) {
  // Auf der Rückkehr erkennen sich zwei Gäste schon im Dunkeln.
  // Nur im ruhigen Groove, nach zwei Takten und bei sechs geschlossenen Fenstern.
  const nacht = wieder && z.auf === null && z.tag === 0 && !z.gipfel && !z.gipfelBald &&
    !z.gipfelWar && z.moment === 'groove' && s >= z.seit + 8 &&
    z.offen?.length >= 6 && z.offen.every((v, i) => i >= 6 || v === 0)
  return z.raum === raum && m.raum === raum && film?.d?.id === raum && film.sichtbar &&
    ruhig(z.moment) && ruhig(m.moment) && !z.ruht && !z.frei && !z.schlaglicht && !z.handschluss &&
    (nacht || s >= z.auf?.ab + 52 && s < z.auf.zu && z.tag >= .99) &&
    !film.blitzTanz && !film.szenenTempo && !film.M?.szenenBlick &&
    !m.weg && !m.vier && !m.gruppe && m.klang && !m.klang.stumm &&
    ![m.bittet?.bis, m.tanztBis, m.barBis, m.ruftBis, m.klatschtBis].some(bis => s < bis)
}

function antwort(film, gast, buehne) {
  if (!gast || !film.T.includes(gast) || !(gast.m?.auf > 0) || !gast.K?.flaeche?.visible ||
    gast.plan || gast.folge?.an || gast.klein || gast.wart || gast.tiefe > 5.2 ||
    film.feiern.some(q => q.nr === gast.nr)) return
  const x = bildort(buehne, gast)
  if (!(x > .05 && x < .95 && (x - .5) * gast.x > 0)) return
  const t = gast.f.tanz, jetzt = t[gast.tanz]
  if (t.arme && t.arme !== jetzt && t.arme !== t.groove) return 'haende'
  if (t.drop && t.drop !== jetzt && t.drop !== t.groove) return 'mit'
}

// Alle vier Geräusche stammen aus der Kulisse. Derselbe Abstand wandert
// vom Pult eine Taktlänge später zwischen zwei Plätze auf der Tanzfläche.
function folge(film, griff, solo, ab, buehne) {
  const links = film.T.find(g => g.figur === 'locke' && g.x < 0)
  const rechts = film.T.find(g => g.figur === 'gold' && g.x > 0)
  if (!antwort(film, links, buehne) || !antwort(film, rechts, buehne)) return
  const paar = griff.links ? [links, rechts] : [rechts, links]
  const nah = solo ? [] : paar.map((g, i) => ({
    ab: ab + i * griff.abstand, pan: Math.sign(g.x) * .13, staerke: i ? .17 : .21, variante: i
  }))
  const hinten = paar.map((gast, i) => ({
    ab: ab + 4.045 + i * griff.abstand, gast, staerke: i ? .17 : .15, variante: i + 2
  }))
  return { film, rufe: [...nah, ...hinten], bis: hinten[1].ab + 4.5 }
}

export function wiesenecho({ uhr, licht, menge, buehne, heft, wahl10, wieder = false }) {
  const solo = wahl10 === 1
  let offen = false, vorbei = false, vor, griff, frisch, plan

  function taste(e) {
    if (!offen || vorbei || plan) return
    const z = e.zeichen ?? e.soll
    if (e.richtig !== true || e.still || e.geschenkt || e.maustaste || (e.soll != null && e.soll !== z)) {
      vor = frisch = null
      return
    }
    if (z === ' ') {
      if (vor) vor.leer = true
      return
    }
    const hand = heft.tasten.get(z)?.hand
    if (hand !== 'links' && hand !== 'rechts') { vor = frisch = null; return }
    const s = uhr.schlagGeplant()
    if (!griff && vor?.leer && vor.hand !== hand && s >= vor.ab) {
      // Eine sehr lange Suche wird zur Synkope. Auch dann bleibt Platz für beide Gesten.
      griff = { links: vor.hand === 'links', abstand: Math.max(.625, Math.min(1.625, s - vor.ab)) }
    }
    vor = griff ? null : { hand, ab: s }
    if (griff) frisch = s
  }

  function aufraeumen(abbruch) {
    if (!plan) return
    const { film, rufe } = plan
    plan = null
    for (const r of rufe) {
      // Vor dem ersten Sample sofort trennen. Im laufenden Schnippen darf
      // der kurze Ausklang durch. Klang.#ton trennt seinen Ausgang bei onended.
      if (abbruch && r.ton) {
        const s = uhr.schlagGeplant()
        r.ton.ende(s, .012)
        if (s <= r.ab || uhr.zeitFuer(s) - uhr.zeitFuer(r.ab) >= .28) r.ziel.disconnect()
      } else r.ziel?.disconnect()
      if (r.geste) {
        const i = film.feiern.indexOf(r.geste)
        if (i >= 0) film.feiern.splice(i, 1)
      }
    }
  }

  function schnippe(r) {
    const g = r.gast
    r.ziel = menge.ctx.createStereoPanner()
    r.ziel.pan.value = g ? Math.max(-.72, Math.min(.72, 1.4 * g.x / g.tiefe)) : r.pan
    r.ziel.connect(menge.raus)
    r.ton = menge.klang.spiele('schnippen', r.ab, {
      satz: 'kulisse', variante: r.variante, staerke: r.staerke, ziel: r.ziel
    })
    return !!r.ton
  }

  // Nach licht.bild, vor der Bühne. Nur ein explizites Ja erlaubt die Szene.
  function bild(frei) {
    if (vorbei && !plan) return
    const z = licht.zustand
    offen = frei === true && z.raum === raum && !z.ruht && !z.frei
    if (!offen) { vor = frisch = null; aufraeumen(true); return }
    if (!griff || (!plan && frisch == null)) return
    const s = uhr.schlagGeplant(), ohr = uhr.schlagAmOhr(), film = buehne?.menschen?.film
    if (!plan && !(s >= frisch && s - frisch <= 1)) { frisch = null; return }
    if (!freiImSaal(z, menge, film, ohr, wieder) || (plan && (film !== plan.film ||
        plan.rufe.some(r => r.gast && !film.T.includes(r.gast))))) {
      frisch = null
      aufraeumen(true)
      return
    }
    if (!plan) {
      frisch = null
      if (!menge.ctx?.createStereoPanner || !(menge.klang.saetze?.get('kulisse')?.satz?.wirkungen?.schnippen?.length >= 4)) return
      plan = folge(film, griff, solo, uhr.naechster(4, .1), buehne)
      if (!plan) return
    }
    if (ohr >= plan.bis) { aufraeumen(false); return }
    for (const r of plan.rufe) {
      if (!r.ton) {
        const rest = uhr.zeitFuer(r.ab) - uhr.zeitFuer(s)
        if (rest > .075) break
        if (rest < -.055 || (r.gast && !antwort(film, r.gast, buehne))) { aufraeumen(true); return }
        if (!schnippe(r)) { aufraeumen(true); return }
        vorbei = true
      }
      if (r.gast && !r.geste && ohr >= r.ab) {
        const wort = antwort(film, r.gast, buehne)
        if (!wort || ohr - r.ab > .4) { aufraeumen(true); return }
        // Der Film sucht selbst den nächsten körperlich möglichen Übergang.
        r.geste = { nr: r.gast.nr, ab: r.ab, bis: r.ab + 4.25, wort, getan: true }
        film.feiern.push(r.geste)
      }
    }
  }

  function ende() {
    vorbei = true
    offen = false
    vor = frisch = griff = null
    aufraeumen(true)
  }

  return { taste, bild, ende }
}
