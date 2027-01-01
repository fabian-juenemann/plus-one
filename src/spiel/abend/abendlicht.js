import { gastDarf } from '../bild/tanz.js'
import { berghall } from './berghall.js'
import { handlicht, kisskatGaeste } from './kisskat.js'
import { gitter } from './trezor.js'
import { wiesenecho } from './sunrise.js'
import { dachblick } from './elise-yard.js'
import { eintritt } from './elise-indoor.js'
import { housegarden } from './housegarden.js'

// Pro Spiel gibt es nur einen Satz Hörer. Auch ein später Abbau der
// vorigen Instanz darf der neuen keine Filmrechte mehr wegnehmen.
const laeuft = new WeakMap()
const dach = q => q?.raum === 'elise-yard' && q.variante === 1 && q.art === 'fenster'

export function abendlicht({ buehne, licht, menge, kulisse, uhr, heft, bus, wahl10, wieder }) {
  laeuft.get(bus)?.ende()
  let vorbei = false, pause = false, gesperrt = false, handruhe = false, uebung = false
  let innen, gruppen, zuletzt, haupt, db = null, nachklang = -Infinity
  const hof = dachblick(buehne)
  const gaeste = kisskatGaeste({ buehne, menge, uhr, gastDarf })
  const keller = gitter({ bus, uhr, buehne, menge })
  const glas = heft ? housegarden({ buehne, licht, uhr, heft }) : null
  const wiese = heft?.tasten?.get && menge ? wiesenecho({ buehne, licht, menge, uhr, heft, wahl10, wieder }) : null
  const saal = kulisse && menge ? berghall({ bus, uhr, kulisse, menge,
    belegt: () => !!haupt || !frei(uhr.schlagAmOhr()), ausgabe: wert => { db = wert } }) : null

  function frei(s) {
    const z = licht.zustand, raum = buehne?.raum?.id
    return !vorbei && !pause && !gesperrt && !handruhe && !uebung &&
      Number.isFinite(s) && s >= nachklang && raum && licht.raum?.name === raum &&
      z?.raum === raum && !z.ruht && !z.frei && !z.getragen && !z.vier &&
      !z.schlaglicht && !z.handschluss && !z.gipfel && z.art !== 'frei' && z.art !== 'eigen' &&
      !licht.aus?.schlaglicht && !licht.schlaglicht?.nach && !licht.drops?.e &&
      !((raum === 'housegarden' || raum === 'elise-yard') && (z.gross > .01 || z.zuege?.grossAnteil > 0)) &&
      !(licht.saalZiel < .5) && !licht.belegt?.() &&
      (z.moment === 'groove' || z.moment === 'rollen' ||
        raum === 'elise-indoor' && (z.moment === 'ankommen' || z.moment === 'klein'))
  }

  function vorhang() {
    hof.bild(null)
    wiese?.bild(false)
    glas?.ende()
    gaeste.bild(null, null, true)
    keller.bild(null, null, true)
    innen?.bild(uhr.schlagAmOhr(), true)
  }

  const abmelden = [
    bus.hoere('stueck', e => {
      handruhe = e.bogen === 'handruhe'
      if (handruhe) { saal?.ende(); vorhang() }
    }),
    bus.hoere('moment', e => {
      if (e.bogen === 'handruhe' && !handruhe) { handruhe = true; saal?.ende(); vorhang() }
    }),
    bus.hoere('pause', () => { pause = true; vorhang() }),
    bus.hoere('weiter', () => { pause = false }),
    bus.hoere('zeile-neu', z => {
      uebung = !!(z?.klopfen || z?.messen || z?.probe || z?.grundkurs || z?.gemischt || z?.schlussplatte)
    })
  ]

  function ersteWand() {
    if (gruppen !== licht.gruppen) {
      gruppen = licht.gruppen
      innen = gruppen?.length ? eintritt(licht) : null
    }
    return innen
  }

  // Die Spielleitung reicht genau ein Ereignis aus Schreiben durch.
  // Auch Korrekturen bleiben sichtbar. Kein eigener Tastaturhandler.
  function taste(e) {
    if (vorbei || !e) return
    const s = uhr.schlagAmOhr()
    if (zuletzt !== buehne?.raum?.id) wechsel(null, s)
    if (!frei(s)) return
    // Eine Hilfstaste kann zwei echte Griffe trennen. Die Szenen mit
    // Fingerwechsel am Stück verwerfen dann ihren offenen ersten Griff.
    if (e.still || e.geschenkt || e.maustaste) {
      if (!haupt && zuletzt === 'sunrise') wiese?.taste(e)
      if (!haupt && zuletzt === 'housegarden') glas?.taste(e)
      return
    }
    if (haupt) {
      if (dach(haupt)) hof.taste(e)
      return
    }
    switch (licht.zustand.raum) {
      case 'elise-indoor': ersteWand()?.taste(e, s); break
      case 'trezor': keller.taste(e); break
      case 'sunrise': wiese?.taste(e); break
      case 'housegarden': glas?.taste(e); break
    }
  }

  // Der Lichtaufruf geht dem Gästebild voraus. Damit stehen bei einem
  // neuen Hauptbogen auch die Filmplätze schon im ersten Bild frei.
  function wechsel(q, s) {
    const raum = buehne?.raum?.id
    if (raum !== zuletzt) {
      if (zuletzt) { saal?.ende(); vorhang() }
      gruppen = innen = haupt = null
      nachklang = -Infinity
      zuletzt = raum
    }
    if (q && !haupt) { saal?.ende(); vorhang() }
    else if (haupt && dach(haupt) && !dach(q)) hof.bild(null)
    if (haupt && !q && Number.isFinite(s)) nachklang = s + 2
    haupt = q
  }

  function vorGlatt(L, s, q) {
    if (vorbei || L !== licht) return
    wechsel(q, s)
    const offen = !q && frei(s)
    switch (L.raum?.name) {
      case 'elise-indoor':
        if (offen) ersteWand()?.bild(s, null)
        else innen?.bild(s, true)
        break
      case 'kisskat': if (offen) handlicht(L, s, null); break
      case 'housegarden': glas?.bild(q, L.zustand, !offen); break
    }
  }

  // Nach den Hauptgästen und vor dem Zeichnen. Nur ein Pegelziel an
  // Szenenklang liefern. Der Dachblick gehört zum ersten Regenfenster.
  function bild(q, zustand, ruht = false) {
    if (vorbei) return null
    const s = zustand?.schlag ?? uhr.schlagAmOhr()
    gesperrt = !!ruht
    wechsel(q, s)
    const platz = frei(s), offen = !q && platz
    if (!offen) {
      glas?.ende()
      innen?.bild(s, true)
      if (!pause) saal?.ende()
    }
    hof.bild(platz && dach(q) ? q : null)
    wiese?.bild(offen && zuletzt === 'sunrise')
    gaeste.bild(q, zustand, !offen)
    keller.bild(zustand, q, !offen)
    if (!offen) return null
    if (zuletzt === 'berghall') { saal?.tick(); return db }
    return zuletzt === 'trezor' ? keller.db : null
  }

  function ende() {
    if (vorbei) return
    vorbei = true
    for (const ab of abmelden) ab()
    saal?.loese()
    keller.ende()
    wiese?.ende()
    glas?.ende()
    innen?.ende()
    hof.ende()
    gaeste.ende()
    laeuft.delete(bus)
  }
  const hofFrei = () => !haupt && zuletzt === 'elise-yard' && licht.zustand?.moment === 'groove' &&
    frei(uhr.schlagAmOhr())
  const regie = { taste, bild, vorGlatt, ende, hofFrei }
  laeuft.set(bus, regie)
  return regie
}
