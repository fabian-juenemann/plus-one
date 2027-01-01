import { RECHT } from '../kern/rechte.js'

// Nach dem Hof. Die zweite Hand holt den Reflex von der ersten Wand
// zwischen die Leute. Die Querstrebe über dem Pult bleibt stehen.
function weich(x) {
  x = Math.min(1, Math.max(0, x))
  return x * x * (3 - 2 * x)
}

function bogen(t, auf, bis, aus) {
  return weich(t / auf) * weich((aus - t) / (aus - bis))
}

const sperre = RECHT.pause | RECHT.wechsel | RECHT.messung | RECHT.leiter |
  RECHT.takt | RECHT.moment | RECHT.handruhe | RECHT.schlag

export function ersterBesuch({ raum, karriere, wieder, wahl, einfuehrung, buehne }) {
  const r = wahl?.regie
  if (raum !== 'elise-indoor' || karriere?.ort?.raum !== raum || karriere.ort.besucht !== false ||
      wieder || r?.stueckNr !== 0 || !einfuehrung) return null
  return { buehne, zeile: () => !!r.schreiben?.zeile, frei() {
    const z = r.schreiben?.zeile ?? {}
    return !einfuehrung() && !r.schreiben?.kurs?.an && !r.texte?.kurs?.an &&
      r.stueckNr === 0 && r.raum === raum && r.moment !== 'einlass' &&
      !wahl.pausiert && !(wahl.belegt?.() & sperre) && !r.ruht && !r.wartet && !r.letzte &&
      !r.naechsterRaum && !r.wahl?.offen && !r.vorhin?.offen && !r.auslauf?.plan &&
      !r.eigen && !r.einschub && !r.karte?.zweiter && !r.plattenzeit?.an && !r.eintrag?.frei &&
      !r.eintrag?.freispiel && !r.ablauf?.includes('groove.frei') && !r.ablauf?.includes('break.frei') &&
      r.karte?.name !== 'handruhe' && r.karte?.name !== 'vier' && r.karte?.name !== 'plattenende' &&
      !(z.messen || z.klopfen || z.gemischt || z.warm || z.probe || z.grundkurs ||
        z.fingerprobe || z.wahl || z.schlussplatte || z.art === 'nachtbuch' || z.art === 'soundcheck')
  } }
}

// Ein Rückschein an der Schulter. Nur unter dem alleinigen Einstiegsrecht,
// unter dem der reguläre Weg der Wand vollständig gesperrt ist.
export function saumlicht(L, besuch) {
  if (!besuch) return null
  let hand, ab, film, k, vorbei = false
  function los() {
    if (k) {
      if (film.ankunftsLicht === k) film.ankunftsLicht = null
      vorbei = true
    }
    hand = ab = film = k = null
  }
  function offen(s) {
    return besuch.frei() && frei(L, s, true) &&
      !L.zustand.kante && !L.aus?.kante
  }
  function taste(e, s) {
    if (vorbei || ab != null || !offen(s) || !besuch.zeile() ||
        e?.richtig !== true || e.erster !== true || e.still || e.geschenkt || e.repeat || e.maustaste ||
        e.code === 'Enter' || e.code === 'NumpadEnter' || !e.soll || e.zeichen !== e.soll ||
        !Number.isInteger(e.finger) || e.finger < 0 || e.finger > 9 ||
        e.hand !== (e.finger < 5 ? 'l' : 'r')) return
    if (!hand) hand = { s, seite: e.hand }
    else if (s >= hand.s) ab = s
  }
  function bild(s, zu) {
    if (!hand || vorbei) return
    if (zu || !offen(s) || s < hand.s || ab != null && (s < ab || s >= ab + 4)) return los()
    if (ab == null || s <= ab + .25) return
    const m = besuch.buehne?.menschen, f = m?.film
    if (!f?.an || !f.sichtbar || f.d?.id !== 'elise-indoor' || m.szenenBlick ||
        f.blitzTanz || f.szenenTempo || f.ankunftsLicht && f.ankunftsLicht !== k) return los()
    const links = hand.seite === 'l', t = s - ab
    const figur = f.T.find(T => T.figur === (links ? 'pink' : 'zopf'))
    if (!(figur?.m?.auf > 0) || !figur.K?.flaeche?.visible ||
        k && (f !== film || figur !== k.figur || f.ankunftsLicht !== k)) return los()
    const i = 3 * L.gruppen.findIndex(g => g.name === (links ? 'blau_links_a' : 'blau_rechts_a'))
    const rgb = L.roh, hell = Math.max(rgb[i + 1], rgb[i + 2])
    if (i < 0 || !(hell > rgb[i] && hell > .005 && hell <= 1)) return los()
    if (!k) {
      if (t > 1) return los()
      film = f
      const farbe = [0,1,2].map(c => rgb[i + c] / hell)
      film.ankunftsLicht = k = { figur, farbe, kraft: 0 }
    }
    k.kraft = (L.zustand.sanft === false ? .48 : .34) * bogen(t - .25, 1, 1.75, 3.75)
  }
  return { taste, bild, los, get an() { return !!k } }
}

function frei(L, s, einstieg = false) {
  const z = L.zustand
  if (L.raum?.name !== 'elise-indoor' || (z.raum && z.raum !== 'elise-indoor') || !Number.isFinite(s) ||
      !(z.moment === 'ankommen' || z.moment === 'groove' || z.moment === 'klein') ||
      z.ruht || z.frei || z.vier || z.getragen || z.handschluss || z.art === 'eigen' ||
      z.gipfel || z.gross > 0 || z.zuege?.grossAnteil > 0 || z.rotAn > .12 ||
      z.schlaglicht || L.aus?.schlaglicht || L.schlaglicht?.nach || L.drops?.e ||
      L.saalZiel < .5 || (einstieg ? L.belegt?.() !== RECHT.einstieg : L.belegt?.())) return false
  if (z.tausch && s >= z.tausch.ab && s < z.tausch.schlag + 8) return false
  return !(s - L.wortblitz?.schlag < 4 || s - z.wirkung?.get('dunkel')?.schlag < 13)
}

// Im neu gesetzten Rohbild nur vorhandenes kühles Licht verformen.
// Gleicher Faktor für alle Kanäle. Keine zusätzliche Quelle im Schwarz.
function licht(rgb, i, anteil, verlauf) {
  if (!verlauf || i < 0) return
  const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2], hell = Math.max(g, b)
  if (!(hell > r && hell > 0)) return
  const platz = Math.max(0, Math.min(.08, 1 - hell)) / hell
  const k = 1 + verlauf * Math.min(anteil, platz)
  rgb[i] = r * k
  rgb[i + 1] = g * k
  rgb[i + 2] = b * k
}

// Einmal je Besuch erzeugen. Das bestehende taste-Ereignis durchreichen.
// s ist derselbe Schlag am Ohr wie für den normalen Fingeranschlag.
export function eintritt(L) {
  const index = name => 3 * L.gruppen.findIndex(g => g.name === name)
  const wand = { l: index('blau_links_b'), r: index('blau_rechts_b') }
  const leute = { l: index('blau_links_a'), r: index('blau_rechts_a') }
  const vorn = index('led_1'), mitte = index('led_2'), hinten = index('led_3')
  let erst, dann, vorbei = false
  function ende() { vorbei = true }
  function taste(e, s) {
    if (vorbei || dann || !e.richtig || e.still || e.geschenkt ||
        (e.hand !== 'l' && e.hand !== 'r') || !frei(L, s)) return
    if (!erst) erst = { s, hand: e.hand }
    else if (s >= erst.s) dann = { s, hand: e.hand }
  }
  function bild(s, szene) {
    if (vorbei || !erst) return
    if (szene || !frei(L, s) || s < erst.s || (dann && s >= dann.s + 6)) return ende()
    const rgb = L.roh, kraft = L.zustand.sanft === false ? 1 : .72
    const a = bogen(s - erst.s, .24, .65, 2.75)
    const t = dann ? s - dann.s : -1
    const b = bogen(t, .24, .65, 2.75)
    // Auch zwei schnelle Anschläge an derselben Wand ergeben einen Glanz.
    licht(rgb, wand[erst.hand], .54, kraft * (dann?.hand === erst.hand ? Math.max(a, b) : a))
    if (t < 0) return
    if (dann.hand !== erst.hand) licht(rgb, wand[dann.hand], .54, kraft * b)
    // Die hinteren Balken treten zurück. Den ersten Handgriff sieht man
    // für einen Augenblick wieder, jetzt auf Schulterhöhe neben dem Pult.
    licht(rgb, hinten, -.64, kraft * bogen(t, 1, 2.75, 6))
    licht(rgb, mitte, -.44, kraft * bogen(t - .25, 1.15, 2.5, 5.25))
    licht(rgb, vorn, .42, kraft * bogen(t - .5, .8, 2, 4))
    licht(rgb, leute[erst.hand], .32, kraft * bogen(t - .75, .6, 1.65, 3.75))
  }
  return { taste, bild, ende }
}
