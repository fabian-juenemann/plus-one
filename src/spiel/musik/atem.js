// Nach Kurven.halt, wenn die Spurregler schon wissen, was auf der Eins
// zurückkommt. Ein eigener Regler am Ausgang des bespielten Decks.
// Jede Zeile gibt Beginn und Ende in Schlägen VOR der Eins an, dann den
// Anteil der Rücknahme in dB. Getrennte Endpunkte für Browser, bei denen
// cancelScheduledValues auch den letzten Rampenpunkt löschen würde.
const kurz = [[1.25, 1, .2], [31/32, .5, 1], [.25, 0, 0]]
const rund = [[2, 1.5, .2], [47/32, .625, 1], [.5, .25, .6], [7/32, 0, 0]]
const weit = [[2.5, 2, .28], [63/32, 1, 1], [.875, .375, .7], [11/32, 0, 0]]
const belegt = new WeakMap()

function form({ art, raum, atem, haupt }, zeit) {
  // Eigene Sog-, Puls- und Wechselbewegungen behalten ihren Rhythmus.
  // Nur die von absatz erkannte tragende Passage darf davon abweichen.
  const passend = atem ? ['roh', 'antwort'] : ['boden', 'trommel', 'sonne']
  if (haupt !== 0 || !passend.includes(art)) return
  const leicht = ['barn', 'elise-yard', 'housegarden', 'waterbridge'].includes(raum)
  const hart = ['rombus', 'kstreet', 'trezor', 'berghall'].includes(raum)
  const offen = art === 'sonne'
  const lang = offen || leicht || (atem && !hart)
  const kurve = zeit >= 2.5 && lang && !hart ? weit
    : zeit >= 2 && (lang || (!hart && art !== 'trommel')) ? rund : kurz
  return { kurve, grenze: leicht ? 1.9 : hart ? 3.1 : 2.5 }
}

// Schätzung vor EQ und ohne Phasen aus den echten Steuerspuren. Taktpegel
// können die Stärke eines einzelnen Anschlags nicht vorhersagen.
function stand(k, uhr, s) {
  const d = k.deck, st = d.stueck, zeit = uhr.zeitFuer(s), takt = Math.floor(d.taktBei(s))
  if (!(Math.abs(k.pegel?.bei?.(zeit) - 1) < .01)) return
  let voll = 0, jetzt = 0
  for (const n of ['schlagzeug', 'bass', 'rest']) {
    if (st.puffer && !st.puffer[n]) continue
    const db = st.pegelJeTakt?.[n]?.[takt], faktor = k.spur?.[n]?.bei?.(zeit)
    if (!Number.isFinite(db) || !Number.isFinite(faktor)) return
    const p = 10 ** (db / 10)
    voll += p
    jetzt += p * faktor ** 2
  }
  if (!(jetzt > 0 && voll > 0)) return
  return { db: 10 * Math.log10(jetzt), weg: 10 * Math.log10(voll / jetzt) }
}

function tiefe(k, uhr, plan, laenge, grenze) {
  const eins = plan.schlag
  const nach = stand(k, uhr, eins)
  if (!nach || nach.db < -34) return 0
  // Die 6-dB-Grenze der Spurfahrten gilt auch mit diesem Regler.
  // Während einer Übergabe oder in einer dünnen Passage aussetzen.
  let davor
  for (let abstand = laenge; abstand >= .125; abstand -= .125) {
    const p = stand(k, uhr, eins - abstand)
    if (!p) return 0
    grenze = Math.min(grenze, 5.85 - p.weg, p.db + 34)
    if (abstand === .5) davor = p
  }
  const sprung = nach.db - davor.db
  if (sprung < -3) return 0
  const ziel = (plan.atem ? 4.35 : 3.85) * (.8 + .2 * (plan.kraft ?? 1))
  return Math.min(grenze, ziel - sprung)
}

export class Atem {
  constructor(k, uhr) {
    this.k = k
    this.uhr = uhr
    this.platte = k.deck.stueck
  }

  halt(ab, eins, plan) {
    const { k, uhr } = this, d = k.deck, lauf = d.laeufe?.at(-1)
    if (this.aus || this.eins != null || !k.atem?.auf || !d.laeuft || d.schleifen ||
        !lauf?.quellen?.length || plan.id === 'mode-two' || plan.bogen === 'handruhe' ||
        !this.platte || d.stueck !== this.platte || this.platte.id !== plan.id ||
        !plan.raum || ['weg', 'hof'].includes(plan.raum) || plan.echo || plan.natuerlich ||
        !Number.isFinite(eins - ab) || eins !== plan.schlag || eins - ab > 16.001) return false
    const zeit = eins - Math.max(ab, uhr.schlagGeplant() + .0625)
    if (!(zeit >= 1.25)) return false
    const wahl = form(plan, zeit)
    if (!wahl) return false
    const laenge = wahl.kurve[0][0]
    if (lauf.ab > eins - laenge || lauf.bis <= eins) return false
    const db = tiefe(k, uhr, plan, laenge, wahl.grenze)
    if (!(db >= .85)) return false
    belegt.set(k.atem, this)
    this.eins = eins
    for (const [von, bis, teil] of wahl.kurve) {
      k.atem.auf(10 ** (-db * teil / 20), eins - von, von - bis)
    }
    return true
  }

  // Abbruch ist sofort bekannt, auch wenn der nächste Raum erst später
  // einsetzt. Die laufende Rampe am momentanen Wert übernehmen.
  ende() {
    if (this.aus) return
    this.aus = true
    if (belegt.get(this.k.atem) !== this) return
    belegt.delete(this.k.atem)
    if (this.k.deck.stueck !== this.platte) return
    const jetzt = this.uhr.schlagGeplant()
    if (jetzt < this.eins) this.k.atem.auf(1, jetzt, Math.min(.25, this.eins - jetzt))
  }
}
