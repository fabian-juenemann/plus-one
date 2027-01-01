/** Vier Takte in Rombus. Alle Abstände ab der ersten Eins in Schlägen.
 * Der Ton plant voraus, Bild und Tafel fragen dieselbe Partitur am Ohr ab. */
export const AUS = 32, EINS = 48, ENDE = 80
/** Weg, den der Körper dem Schlag hinterherbleibt. Die Arme gehen weiter
 * mit der Musik. Der Versatz wächst in 16 Schlägen von null auf acht. */
export const tanzVersatz = (v, s) => .5 * Math.min(EINS - AUS, Math.max(0, s - v.ab - AUS))
// Bildorte bei ungeradem und geradem Abend, dann Neigung der Hand in ms.
// Die dritte hört als Letzte auf. Die andere Seite hat andere freie Lücken
// zwischen den Köpfen. Mit Bühne setzt besetze() die wirklichen Plätze ein.
const SITZE = [[.28, -.45, -17], [-.61, .28, 13], [-.455, .43, 30], [.79, -.61, -30], [.46, -.80, 21]]
export const SATZ = { raum: -1, fruehMs: 34, licht: .61, wash: .76, saum: .26 }

/** Ein Griff nach der Platte, kein Zuruf an die Menge. Je ein Satz vor und nach den Händen. */
export const ANSAGE = ['Leg die Hände ruhig ab.', 'Das Pult ist wieder deins.']
export function aufbau(tempo, kern) {
  const zeile = text => {
    const z = { text, wirkungen: [] }
    return kern?.fasse?.(z) ?? z
  }
  const z = zeile(tempo < 95 ? 'Zieh den Regler langsam hoch.' : tempo < 175 ? 'Schieb den Regler weiter nach oben.' : 'Schieb den Regler bis ganz nach oben')
  // Auf der ersten Stufe ist von „zieh“ erst das e offen.
  // Mit den Buchstaben der Grundreihe kommt die Hand schon auf 25 eigene.
  const selbst = [...z.text].filter((c, i) => /\p{L}/u.test(c) && !z.geschenkt?.includes(i)).length
  return selbst >= 24 ? z : zeile('Stell den linken Fader ganz ans Ende')
}

export function vierKarte(stelle, saat = 1, vorbereitet = null) {
  return {
    name: 'vier', stelle, fliesst: true, aufbauzeile: aufbau,
    ablauf: ['ankommen', 'groove.vier', 'aufbau.treibend', 'drop', 'rollen', 'uebergang'],
    bogen: {
      'groove.vier': {
        takte: ENDE / 4, zeilen: 0,
        freispiel: (schlag, uhr) => ({ vier: vorbereitet?.ab === schlag ? vorbereitet : partitur(schlag, uhr, saat), stelle })
      },
      rollen: { takte: 24, zeilen: 2 }
    }
  }
}

/** Jede Person hat eine Seite, eine Tonhöhe und eine eigene Neigung zum Vor- oder Nachschlagen.
 * Die dritte bleibt etwas hinten. Der letzte einzelne Schlag fällt erst in die laufende Platte. */
export function partitur(ab, uhr, saat = 1) {
  let seed = saat | 0
  const zufall = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296
  const kontakt = (s, ms) => s + ms * uhr.bpmBei(s) / 60000
  const haende = SITZE.map(([ungerade, gerade, eigen]) => ({
    pan: saat % 2 ? ungerade : gerade, rate: .94 + .12 * zufall(), tiefe: .07 + .22 * zufall(), schlaege: [], eigen
  }))
  const schlaege = []
  function klatsch(i, n, ms) {
    const h = haende[i], s = kontakt(ab + n, ms)
    h.schlaege.push(s)
    const pegel = n > EINS ? 3.2 : n === 47 ? -8 : (n < AUS ? -2.6 : -7.5) - .55 * i - 4.2 * zufall()
    schlaege.push({ i, s, n, pegel, rate: h.rate + .024 * (zufall() - .5) })
  }
  for (let n = 25; n < 47; n += 2) {
    const zahl = n < 29 || n === 45 ? 3 : n < 31 ? 4 : haende.length
    for (let i = 0; i < zahl; i++) {
      if (n > 32 && i >= 3 && zufall() < .20) continue
      if (n > 33 && n < 45 && i === 1 && zufall() < .15) continue
      const e = haende[i].eigen
      klatsch(i, n, Math.sign(e) * Math.max(10, Math.min(35, Math.abs(e) + (zufall() - .5) * 16)))
    }
  }
  klatsch(0, 47, -SATZ.fruehMs)
  klatsch(2, 49, 88 + 42 * zufall())
  const seite = zufall() < .5 ? 1 : -1
  // Schuh und Stimme jeweils zwischen zwei Händen. Beim nächsten Mal
  // kommen sie von der anderen Seite oder einen halben Takt später.
  const schritt = (zufall() < .5 ? 34 : 36) + .08 + zufall() * .24
  const stimme = (zufall() < .5 ? 40 : 42) - .22 + zufall() * .4
  const lacht = zufall() < .38
  return { ab, haende, schlaege, satz: SATZ, seite, schritt, stimme, lacht }
}

/** Tafel auf Ohrzeit. Auch beim Fortsetzen bleibt ein übergangener Satz weg. */
export class VierTafel {
  constructor({ bus, uhr, tafel }) {
    this.uhr = uhr
    this.tafel = tafel
    bus.hoere('moment', e => {
      if (e.vier) { this.ab = e.schlag; this.an = true; this.phase = null }
      else if (this.an && e.schlag < this.ab + ENDE) this.#ende()
    })
  }
  #ende() { this.an = false; this.tafel.rast(null) }
  pause(an) { this.pausiert = an; this.phase = null }
  tick() {
    if (!this.an || this.pausiert) return
    const s = this.uhr.schlagAmOhr() - this.ab
    if (s < 0) return
    if (s >= ENDE) return this.#ende()
    const phase = s < 18 ? 0 : s >= 52 && s < 68 ? 1 : -1
    if (phase === this.phase) return
    this.phase = phase
    this.tafel.rast(null)
    this.tafel.rast({})
    if (phase >= 0) {
      const von = this.uhr.zeitFuer(this.ab + (phase ? 52 : 0))
      const bis = this.uhr.zeitFuer(this.ab + (phase ? 68 : 18))
      const alter = () => this.uhr.zeitFuer(this.uhr.schlagAmOhr()) - von
      this.tafel.rast({ zeile: ANSAGE[phase], seite: 'm', dauer: bis - von - .55, alter })
    }
  }
}
