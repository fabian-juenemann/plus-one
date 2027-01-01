const GESTEN = new Set(['boden', 'trommel', 'sonne', 'roh', 'staffel', 'antwort',
  'sog', 'druck', 'scherenschnitt', 'schwebe', 'versatz', 'flut'])

// Eine Ankündigung kann im selben Busdurchlauf vor dem Moment kommen.
// Noch keine Audioquelle planen. Erst wenn die Platte wirklich an der
// Stelle ist, darf der Raum nachgeben. Die Tonuhr enthält schon den Versatz.
export class Nachklang {
  constructor(bus, uhr, ende) {
    this.bus = bus
    this.uhr = uhr
    this.ende = ende
    this.letzte = -Infinity
    bus.hoere('landung', e => {
      if (!bus.musikfluss || this.gesperrt || this.wartet || !e?.raum ||
          !(e.raum === 'barn' || Object.hasOwn(MATERIAL, e.raum)) ||
          !GESTEN.has(e.art) || typeof e.id !== 'string' || !e.id ||
          !Number.isInteger(e.nr) || e.nr < 1 ||
          !Number.isFinite(e.schlag) || e.schlag <= this.letzte ||
          !Number.isFinite(e.haupt) || e.haupt < 0 || e.haupt > 8 ||
          !Number.isFinite(e.kraft) || e.kraft < .55 || e.kraft > 1) return
      this.einsatz = e
      this.letzte = e.schlag
    })
    bus.hoere('moment', ({ nach, schlag, raum, art, vier, bogen, setende, drop, taktmodus }) => {
      const wechselt = raum && raum !== this.raum
      this.raum = raum ?? this.raum
      // Dieselbe Grenze wie licht/waterbridge. Der Halt ist dort namenlos.
      if (nach !== 'halt' || wechselt) this.wasserruhe = this.raum === 'waterbridge' &&
        (bogen === 'handruhe' || art === 'frei')
      this.frei = this.wasserruhe || art === 'frei' || art === 'luft' || !!vier ||
        !!setende || !!taktmodus || bogen === 'plattenende'
      this.moment = nach
      if (nach === 'drop' || nach === 'rollen' && art === 'eigen') this.eins = schlag
      else if (nach !== 'rollen') this.eins = null
      const e = this.einsatz
      if (this.frei || !['drop', 'rollen', 'groove', 'halt'].includes(nach) ||
          wechselt && e?.raum !== raum ||
          nach === 'drop' && e?.schlag !== schlag ||
          nach === 'halt' && e?.schlag !== drop) this.aus()
    })
    bus.hoere('pause', () => { this.wartet = true; this.aus() })
    bus.hoere('weiter', () => { this.wartet = false })
    bus.hoere('wirkung', e => { if (e.name === 'still') this.aus() })
    for (const name of ['tausch', 'plattenende', 'abbruch', 'abschied']) bus.hoere(name, () => this.aus())
  }
  aus() { this.einsatz = null; if (this.bus.musikfluss) this.ende?.() }
  pause(an) { this.gesperrt = an; if (an) this.aus() }

  // Keine Nachholung nach einer unterbrochenen Uhr. Nur ein kurzer
  // Spielraum für die Tickfolge. Auch natürliche Einsätze dürfen antworten.
  faellig(versatz, sekunden) {
    const e = this.einsatz
    if (!e) return null
    const t = this.uhr.zeitFuer(e.schlag + e.haupt + versatz) + sekunden
    const jetzt = this.uhr.jetzt()
    if (jetzt < t) return null
    this.einsatz = null
    if (jetzt - t > .12 || this.frei || this.raum !== e.raum ||
        this.bus.landung !== undefined && (this.bus.landung?.schlag !== e.schlag ||
          this.bus.landung?.raum !== e.raum || this.bus.landung?.id !== e.id) ||
        this.eins !== e.schlag) return null
    return e
  }
}

// Der Boden antwortet auf Schritte, dünnes Metall auf den Druck der Luft.
// Selbe Aufnahme im Nachbarraum? Den Namen auch über Raumgrenzen merken.
const MATERIAL = {
  kstreet: ['rieseln', 'schritt_beton'],
  trezor: ['gitter', 'schritt_beton'],
  rombus: ['blech', 'schritt_beton'],
  berghall: ['stahl', 'schritt_beton'],
  'elise-indoor': ['bretter', 'dielen'],
  'elise-yard': ['bretter', 'dielen'],
  housegarden: ['scheiben', 'holz'],
  globe: ['glaeser', 'holz'],
  kisskat: ['glaeser', 'faecher'],
  sunrise: ['glaeser', 'eis'],
  waterbridge: ['scheiben']
}
const TRITT = new Set(['trommel', 'antwort', 'druck', 'scherenschnitt'])
const LUFT = new Set(['sonne', 'schwebe', 'sog', 'flut'])
// Nahes Klirren und das Rasseln über dem Kopf fallen durch den
// Direktweg stärker auf. Gegenüber den trockenen Schritten zurücktreten.
const LEISER = { gitter: 2, rieseln: 3, scheiben: 2, glaeser: 2, eis: 2, faecher: 3 }
export function material(e, zuletzt) {
  const arten = MATERIAL[e.raum]
  if (!arten) return null
  const tritt = TRITT.has(e.art)
  const [bau, mensch] = arten
  // Bei einem zweiten ähnlichen Moment lieber die andere Seite des
  // Raums hören. Die Fensterfront an der Spree kann einfach ruhig bleiben.
  const wunsch = mensch && (tritt || LUFT.has(e.art) && e.kraft < .8) ? mensch : bau
  const art = zuletzt === wunsch && mensch ? arten.find(a => a !== wunsch) : wunsch
  if (e.raum === 'waterbridge' && (tritt || e.kraft < .72)) return null
  if (!art) return null
  const spaet = e.raum === 'trezor' || e.raum === 'sunrise'
  const schritt = art === mensch
  const versatz = schritt ? 1 + (e.nr % 2 ? .5 : 1) : 0
  return {
    art, versatz: spaet ? Math.max(8 - e.haupt, 0) + versatz : versatz,
    sekunden: schritt ? .13 : art === 'rieseln' ? .35 : art === 'stahl' ? .24 : .095,
    db: (schritt ? -13 : -10) - (1 - e.kraft) * 8 - (e.natuerlich ? 2 : 0) -
      (LEISER[art] ?? 0) - (e.raum === 'elise-yard' ? 2 : 0)
  }
}
