// Rombus, erster freier Satz. Ein Gast auf der gespielten Seite nimmt
// einen Schritt zurück. Das Einrasten übernimmt tanze() im laufenden Film.
import { frei, sichtbar } from './crew.js'

const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x)
const ruhig = m => m === 'ankommen' || m === 'groove'
const ort = T => .5 + T.x / T.tiefe * (1333 / 1920)

function platz(L, s, hand) {
  const z = L.zustand
  if (!z || L.raum?.name !== 'rombus' || z.raum !== 'rombus' || !ruhig(z.moment) ||
      z.ruht || z.wasserruhe || z.bogen === 'handruhe' || z.handlauf || z.handschluss ||
      z.getragen || z.vier || z.frei || z.art === 'vier' || z.art === 'frei' || z.art === 'eigen' ||
      z.gipfel || z.gipfelBald || z.gipfelAb >= 0 || z.schluss || z.weissMal > 0 ||
      z.gross > .01 || z.zuege?.grossAnteil > 0 || z.schlaglicht || L.aus?.schlaglicht ||
      L.inszenierung?.hauptbild || L.schlaglicht?.nach || L.beginn || L.drops?.e ||
      !(L.saal >= .9 && L.saalZiel >= .98) || s - z.letzterDrop < 8 ||
      s >= z.tausch?.ab && s < z.tausch?.schlag || s - z.wirkung?.get('dunkel')?.schlag < 13 ||
      !L.roh || !L.gruppen) return -1
  const name = hand === 'l' ? 'saeulen_links' : 'saeulen_rechts'
  for (let j = 0; j < L.gruppen.length; ++j) {
    const g = L.gruppen[j]
    if (g.name === name && g.seite === hand && g.rolle === 'saeule') return j*3
  }
  return -1
}

function person(F, hand) {
  if (F?.d?.id !== 'rombus' || !ruhig(F.moment) || !F.sichtbar || F.szenenTempo) return
  const ziel = hand === 'l' ? .35 : .65
  let gast, abstand = .17
  for (const T of F.T) {
    const x = ort(T), d = Math.abs(x-ziel), c = T.f.tanz[T.tanz]
    if (d >= abstand || (hand === 'l' ? x > .46 : x < .54) ||
        !c?.hoch || !Number.isFinite(T.ort) || T.tempo < .9 || T.schub ||
        !frei(F,T,c) || !sichtbar(F.M,T)) continue
    gast = T
    abstand = d
  }
  return gast
}

// Jede Lampe behält ihr Gewicht nach AUGE aus filmleute.js. Die
// Kopfbewegung, der Abstand und die Oberflächen des Films bleiben echt.
export function torfarbe(U, hand, k) {
  if (!(k > 0 && k <= .9) || hand !== 'l' && hand !== 'r') return
  const links = hand === 'l'
  const r = links ? .21 : 1.65, g = links ? 1.2 : .88, b = links ? 1.66 : .14
  const y = .3*r + .55*g + .15*b
  for (const name of ['lampeL','lampeR','lampeO','lampeV','lampeH']) {
    const v = U[name].value
    const a = name === 'lampeV' ? k*.82 : name === (links ? 'lampeR' : 'lampeL') ? k*.4 : k
    const w = (.3*v.x + .55*v.y + .15*v.z) / y
    v.x += a*(w*r-v.x)
    v.y += a*(w*g-v.y)
    v.z += a*(w*b-v.z)
  }
}

export function aufhorchen({ bisher, buehne, licht, uhr, einfuehrung }) {
  // bisher existiert nur beim ersten echten Besuch auf Platte null.
  if (!bisher) return null
  let n = 0, griff, ab, letzter, gast, film, clip, eingeloest = false, vorbei = false
  let gruppe, gastImLicht, mischung = 0
  function tor(T,U) {
    if (T !== gastImLicht || !(mischung > 0) || !T.K.flaeche.visible ||
        !ruhig(gruppe.moment) || gruppe.blitzTanz || gruppe.vorEigen ||
        gruppe.M.szenenBlick || T.m.bildgast || gruppe.feiern.some(e=>e.nr===T.nr)) return
    torfarbe(U, griff.hand, mischung)
  }
  function los() {
    if (film && film.szenenTempo === tempo) film.szenenTempo = null
    film = gast = clip = null
  }
  function pause() {
    if (ab != null) vorbei = true
    los()
    if (gruppe?.torlicht === tor) delete gruppe.torlicht
    gruppe = gastImLicht = null
    mischung = 0
    griff = ab = letzter = null
    n = 0
    return null
  }
  function tempo(T, normal, moment) {
    if (T !== gast) return normal
    if (normal !== 1 || !ruhig(moment) || !frei(film,T,clip)) {
      los()
      return normal
    }
    return .28
  }
  function taste(e) {
    if (vorbei || ab != null || !bisher.frei() || einfuehrung() ||
        !ruhig(licht.zustand?.moment) || !e || e.richtig !== true || e.erster !== true ||
        e.still || e.geschenkt || e.repeat || e.maustaste || e.code === 'Enter' ||
        e.code === 'NumpadEnter' || e.soll !== e.zeichen || !/^\p{L}$/u.test(e.soll ?? '') ||
        !Number.isInteger(e.finger) || e.finger < 0 || e.finger > 9 ||
        e.finger === 4 || e.finger === 5 || e.hand !== (e.finger < 5 ? 'l' : 'r')) return
    if (++n >= 2 && !griff) griff = { hand: e.hand, s: uhr.schlagAmOhr() }
  }
  function bild(L,s,darf) {
    if (vorbei) return null
    if (!darf || !bisher.frei() || !Number.isFinite(s) || L !== licht ||
        buehne.raum?.id !== 'rombus' || einfuehrung()) return pause()
    if (!griff) return null
    const hand = griff.hand
    if (ab == null && !(s >= griff.s - .25 && s <= griff.s + 1)) {
      griff = null
      return null
    }
    const i = platz(L,s,hand), w = L.roh
    if (i < 0) return pause()
    const m = Math.max(w[i],w[i+1],w[i+2]), motiv = 1 - (L.zustand.motivda ?? 0)
    if (ab == null) {
      // Noch kein Recht an der Einladung, solange der Platz leer ist.
      if (!(m >= 0 && m < .4 && motiv > 0)) { griff = null; return null }
      const F = buehne.menschen?.film
      if (!F || F.torlicht || F.M !== buehne.menschen || !(gast = person(F,hand))) return null
      gruppe = film = F
      gastImLicht = gast
      F.torlicht = tor
      clip = gast.f.tanz[gast.tanz]
      ab = s
    }
    const t = s-ab
    if (t < 0 || t >= 4 || letzter != null && (s < letzter || s-letzter >= .5)) return pause()
    if (gruppe !== buehne.menschen?.film || gruppe.torlicht !== tor ||
        !gruppe.T.includes(gastImLicht)) return pause()
    letzter = s
    if (film) {
      if (film !== buehne.menschen?.film || !film.T.includes(gast) || !ruhig(film.moment) ||
          film.szenenTempo && film.szenenTempo !== tempo || !frei(film,gast,clip) ||
          !sichtbar(film.M,gast) || t >= 2.12) los()
      else if (t >= .72 && !eingeloest) {
        film.szenenTempo = tempo
        eingeloest = true
      }
    }
    // GT36-Farben und Obergrenze. Nur die zeitliche Hüllkurve ist kürzer.
    const a = weich(t/1.25) * weich((4-t)/2)
    const p = m >= 0 && m < .4 && motiv > 0 && motiv <= 1
      ? a * motiv * (L.zustand.sanft === false ? .12 : .09) * (1-m/.4) : 0
    // Das Pult gibt den Farbton kurz nach der Säule an den Gast ab.
    mischung = weich((t-.18)/.95) * weich((3.75-t)/1.8) *
      (L.zustand.sanft === false ? .9 : .73) * weich(p/.035)
    const links = hand === 'l'
    w[i] += p * (links ? .55 : 1)
    w[i+1] += p * (links ? .80 : .68)
    w[i+2] += p * (links ? .84 : .42)
    return { raum: 'rombus', hand, treffer: n, seit: t, dauer: 4, staerke: a }
  }
  return { taste, bild, pause, get an() { return ab != null } }
}
