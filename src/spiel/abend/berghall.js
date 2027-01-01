// Berghall, vom Pult aus. Der letzte wirklich ausgeführte Griff entscheidet.
// Außerhalb des einen kleinen Bogens gehören alle Regler der normalen Regie.
const LOS = { loop: 'loop_los', bass_weg: 'bass_da', kick_weg: 'kick_da',
  dumpf: 'hoehen_da', hoehen_weg: 'hoehen_da' }

function weich(t, a, b) {
  if (t <= a) return 0
  if (t >= b) return 1
  const u = (t - a) / (b - a)
  return u * u * (3 - 2 * u)
}

// Relative dB im bestehenden Szenenbus. Kein zusätzliches Signal.
// Das Nahgespräch rechts wird allein dadurch hörbarer, dass der Rest weicht.
export function abstand(name, gehalten, t) {
  if (!(t > 0 && t < 16) || !Number.isFinite(gehalten) || gehalten < 0 ||
      !(name === 'echo' || Object.hasOwn(LOS, name))) return null
  const echo = name === 'echo'
  // Das Echo steht ab +1 frei. Auf +4 ist der trockene Plattenweg zurück.
  // Beim Loop klingt dagegen der Wurf nach dem Loslassen noch bis +7 aus.
  // Auch zwei lange Zeilen dürfen unterschiedlich lang nachwirken.
  const zug = gehalten / (gehalten + 32)
  const filter = name === 'dumpf' || name === 'hoehen_weg'
  const nah = echo ? 3.75 : (name === 'loop' ? 6.5 : filter ? 2.5 : 4) + 2 * zug
  const weit = nah + (echo ? 2 : (filter ? 4 : 2) + 1.5 * zug)
  const ab = echo ? .65 : .16
  const a = weich(t, ab, echo ? 1.65 : name === 'loop' ? 3 : 1.5)
  const b = weich(t, ab, nah - .5)
  const menge = -4.8 * a * (1 - weich(t, weit, 16))
  const vorne = -3.4 * b * (1 - weich(t, nah, nah + 2.25))
  const raum = -4.6 * a * (1 - weich(t, weit - .5, 14))
  return { raum: raum || 0, menge: menge || 0, nah: vorne || 0 }
}

// Nur Szenenklang schreibt die Regler. Der nächste Bildaufruf fragt
// den aktuellen Wert ab, auch wenn ein Griff schon wieder abbrach.
export function berghall({ bus, uhr, kulisse, menge, belegt = () => false, ausgabe }) {
  let raum, offen = false, verbraucht = false, paar, szene, gespielt = false
  // Die automatische Lesepause lässt einen noch gehaltenen Filter in Ruhe.
  // Erst das Pult kann bestätigen, ob das Loslassen später wirklich wirkt.
  function ruhe() {
    szene = null
    if (gespielt) ausgabe(null, uhr.jetzt())
    gespielt = false
  }
  function ende() { paar = null; ruhe() }
  function ort(r) {
    if (!r || r === raum) return
    ende()
    raum = r
    offen = verbraucht = false
  }
  function moment(e) {
    ort(e.raum)
    offen = raum === 'berghall' && (e.nach === 'groove' || e.nach === 'rollen') &&
      !e.vier && !e.gipfel && !e.taktmodus && !e.art && e.bogen !== 'handruhe'
    if (!offen) ende()
  }
  function griff({ name, schlag, paar: art, spaet }) {
    if (!offen || belegt()) return ende()
    if (verbraucht) return ende()
    if (spaet || !Number.isFinite(schlag)) return ende()
    if (art === 'fest' && Object.hasOwn(LOS, name)) {
      paar = { name, ab: schlag }
      szene = null
      return
    }
    if (art === 'enger' && paar && name === paar.name) return
    const p = paar
    paar = szene = null
    if (art === 'los' && p && LOS[p.name] === name && schlag > p.ab) {
      szene = { name: p.name, ab: schlag, dauer: schlag - p.ab }
    } else if (name === 'echo' && !art) {
      szene = { name, ab: schlag, dauer: 0 }
    }
  }
  function tick() {
    if (!szene) return
    // Audiozeit wie am Deck. Der Ausgabeverzug kommt für beide gemeinsam.
    const s = uhr.schlagGeplant(), t = s - szene.ab
    if (t < 0) return
    if (!Number.isFinite(t) || t >= 16 || (!gespielt && t > 1) ||
        kulisse.raum !== raum || menge.raum !== raum || menge.weg ||
        kulisse.ruht || kulisse.still || s < menge.tanztBis || s < menge.ruftBis ||
        menge.gruppe || menge.bestwert || s < menge.klatschtBis ||
        s < menge.bittet?.bis || belegt()) return ende()
    if (t === 0) return
    const db = abstand(szene.name, szene.dauer, t)
    if (!db || (!gespielt && db.menge === 0)) return
    gespielt = verbraucht = true
    ausgabe(db, uhr.jetzt())
  }
  const abmelden = [bus.hoere('moment', moment), bus.hoere('raum', e => ort(e.raum)),
    bus.hoere('griff', griff), bus.hoere('griff-ende', ende),
    bus.hoere('pause', ruhe), bus.hoere('stueck-an', ende),
    bus.hoere('wirkung', e => { if (e.name === 'still') ende() })]
  return { tick, ende, loese() { ende(); for (const ab of abmelden.splice(0)) ab() } }
}
