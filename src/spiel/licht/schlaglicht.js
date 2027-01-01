import { charakter } from './charakter.js'
import { Blitzfolge, Blitzhand, partitur } from './blitzfolge.js'
import { Blitzlampen } from './blitzlampen.js'

const RAEUME = new Set(['trezor', 'rombus', 'berghall', 'kstreet', 'globe'])
const kraft = (p, t) => p?.drops?.find(d => Math.abs(d.takt - t) < 2)?.staerke ?? 0

// Die Regie setzt die kleinere Stelle zuerst. Bei Gleichstand
// darf die zweite Stelle im normalen Licht bleiben.
function groesser(p, erste) {
  if (!erste || erste.platte !== p?.id || !Number.isFinite(erste.stelle)) return false
  const t = [p.hoehepunkt, p.hoehepunkt2].find(x => x != null && x !== erste.stelle)
  const a = kraft(p, erste.stelle), b = kraft(p, t)
  return a > 0 && b >= .60 && b - a >= .18 - 1e-8
}

/**
 * Ein Platz für den Gipfel. Davor höchstens ein zweiter
 * für eine wirklich größere Eins oder eine lange Serie.
 * Der Abstand zählt Drops, auch die ohne gewählte Form.
 */
export class Schlaglicht {
  constructor(bus, licht) {
    this.abstand = Infinity
    this.kombo = true
    bus.hoere('kombo-an', e => { this.kombo = e.an; this.serie = false })
    bus.hoere('kombo-stand', e => {
      // Etwa eine Minute der eigenen Hand, höchstens 100 Zeichen.
      this.serie = this.kombo && e.serie?.n >= Math.max(30, Math.min(100, e.tempo || 100))
      // Das Licht hört die Taste vor der Kombo. Erst diese Meldung kennt die Schwelle.
      if (this.anlauf && this.serie && !this.anlauf.serie && this.griff) {
        // Auch die Hand nach dem hundertsten Anschlag kann vor der hörbaren Eins kommen.
        this.anlauf.serie = new Blitzhand(true)
        this.anlauf.serie.taste(this.griff)
      }
      if (this.bereit && this.serie && licht?.voll && licht.zustand.moment === 'aufbau') this.#serie(licht.zustand)
      this.griff = null
    })
    bus.hoere('fortschritt', f => (this.anlauf?.hand ?? this.hand)?.fortschritt(f))
    bus.hoere('taste', e => {
      if (this.bereit || this.anlauf) this.griff = e
      const hand = this.anlauf?.hand ?? this.hand
      hand?.taste(e)
      this.anlauf?.serie?.taste(e)
    })
    // Der letzte Buchstabe ist sofort da. Der Bass folgt erst
    // auf dem geplanten Schlag, die Eins noch später.
    bus.hoere('moment', e => {
      // Wie bei den nahen Köpfen darf das erste Wort schon
      // vor dem angekündigten Beginn am Ohr eintreffen.
      if (e.nach === 'aufbau' || e.nach === 'groove' && e.art === 'eigen') this.zusage = licht?.voll ? e : null
      if (e.nach === 'aufbau') this.anlauf = this.lampen && licht?.voll && licht.zaehler &&
        !licht.drops.wunsch ? { e, hand: new Blitzhand(false) } : null
      if (licht && (e.nach === 'drop' || e.nach === 'rollen' && e.art === 'eigen')) {
        this.#voraus(licht, e)
      }
      if (licht && (e.nach === 'groove' || e.nach === 'aufbau')) this.vorbereiten(licht, e.schlag)
    })
  }

  raum(raum) {
    this.lampen = RAEUME.has(raum.name) ? new Blitzlampen(raum) : null
    if (raum.name === this.name) return
    this.name = raum.name
    this.abstand = Infinity
    this.anlauf = null
    this.anzahl = this.drops = 0
    this.serie = this.gipfel = this.lauf = false
    this.erste = this.farbe = this.platte = null
    this.#ende()
  }

  // Auch eine angekündigte, noch nicht gehörte Eins verfällt.
  unterbrich() { this.anlauf = this.zusage = null; this.lauf = false; this.#ende() }

  #ende() {
    this.griff = this.folge = this.hand = this.eins = this.grund = null
    this.vorEinsatz = this.haltBis = this.plan = this.start = null
    this.bereit = false
  }

  // Die Regie kündigt den Abschnitt vor der Eins an. Die
  // Partitur nur dort lesen, außerhalb der Bildschleife.
  vorbereiten(licht, schlag) {
    if (!this.lampen || !licht.voll || !licht.zaehler || licht.drops.wunsch) return
    const p = licht.puls.kanal?.(schlag)?.deck?.stueck
    if (!p?.id) return
    const noten = licht.puls.da.get(p.id) ?? licht.puls.hole?.(p.id)
    if (this.platte?.id !== p.id || this.noten !== noten) {
      this.platte = p
      this.noten = noten
      this.klang = charakter(p, noten)
    }
  }

  // Am Ohr nur die Kennung bestätigen. Ein Plattentausch
  // darf keine alte Zusage auf das neue Deck übertragen.
  #lese(licht, schlag) {
    const p = licht.puls.kanal?.(schlag)?.deck?.stueck
    if (!p?.id || p.id !== this.platte?.id) return null
    // Ohne Partitur setzt charakter den Notenanteil auf .5.
    // Sein Gewicht ist .04. Bis zu .02 davon können fehlen.
    const sicher = this.klang.haerte - (this.noten?.kick?.length ? 0 : .02)
    // Auch eine etwas weichere Platte kann einen harten
    // Einsatz haben. Das gilt in allen fünf Räumen.
    // Beim Start direkt im Aufbau lädt die Zeile noch.
    // Die gemessene Spitze der Platte darf reservieren.
    // Vor der Dunkelheit muss die Partitur wirklich da sein.
    const stark = this.klang.haerte >= .52 && this.klang.ruhe <= .70 &&
      p.drops?.some(d => d.staerke >= .70)
    return stark || sicher >= .58 && this.klang.ruhe <= .68 ? p : null
  }

  #voraus(licht, e) {
    if (!this.hand || !licht.voll) return
    const d = licht.puls.kanal?.(e.schlag)?.deck, p = d?.stueck
    if (!p || p.id !== this.id) return
    const start = d.taktBei?.(e.schlag) ?? e.stelle
    const noten = licht.puls.da.get(p.id)
    if (!noten || !Number.isFinite(start)) return
    this.plan = { start, noten, folge: partitur(p, noten, start, this.grund === 'serie') }
  }

  #beginn(grund, hand) {
    this.lampen.rest.fill(0)
    this.farbe = this.name !== 'berghall' && grund !== 'serie'
    this.grund = grund
    this.hand = hand ?? new Blitzhand(grund === 'serie')
    this.bereit = false
    if (grund === 'gipfel') this.gipfel = true
    this.anzahl++
  }

  // Die ursprüngliche Nachricht kennt auch den zweiten Drop
  // im Trezor und Berghall. Ihre Lichtbücher bleiben wie zuvor.
  moment(e, licht) {
    if (!this.lampen) {
      if (e.nach === 'drop') this.abstand++
      return
    }
    const m = e.nach, eigen = e.art === 'eigen'
    const frueh = this.anlauf?.e === e ? this.anlauf.hand : null, griff = frueh && this.anlauf.serie
    if (frueh) this.anlauf = null
    const vor = m === 'groove' && eigen && e.bis > 0
    const drop = m === 'drop' || m === 'rollen' && eigen
    if (m === 'halt') {
      this.haltBis = e.drop
      this.hand?.aus()
      return
    }
    if (m === 'rollen' && !eigen) return
    if (!drop) this.#ende()
    if (m === 'uebergang' || m === 'gehen' || m === 'rast' || m === 'ankommen') {
      this.erste = null
    }
    if (!drop && (m !== 'aufbau' && !vor || this.zusage !== e)) return

    const voll = licht.voll && licht.zaehler && !licht.drops.wunsch
    const p = voll && !e.neuerRaum && e.raum !== 'weg' ? this.#lese(licht, e.schlag) : null
    if (drop) {
      this.drops++
      // Nur eine vorbereitete Eins darf die Halle abschalten.
      if (!p || p.id !== this.id || this.grund === 'zweiter' &&
          (e.nummer !== 2 || e.platte !== p.id || kraft(p, e.stelle) <= kraft(p, this.erste?.stelle))) this.#ende()
      if (this.hand) {
        const d = licht.puls.kanal(e.schlag).deck
        const jetzt = Math.max(e.schlag, licht.uhr?.schlagAmOhr?.() ?? e.schlag)
        const start = d.taktBei ? d.taktBei(jetzt) - (jetzt - e.schlag) / 4 : e.stelle
        const noten = licht.puls.da.get(p.id)
        // Die Platte kann zwischen Ankündigung und Ohr springen.
        // Dann gilt die neue Zeile, ohne Tonarbeit im Bild.
        const plan = this.plan && Math.abs(this.plan.start - start) < .00001 && this.plan.noten === noten
          ? this.plan.folge : partitur(p, noten, start, this.grund === 'serie', false)
        this.start = start
        this.folge = new Blitzfolge(plan)
        this.eins = e.schlag
        this.ersteLinks = this.hand?.links !== false
        this.hand = null
        this.abstand = 0
      } else {
        this.abstand++
      }
      this.bereit = false
      this.erste = e.nummer === 1 ? { platte: e.platte, stelle: e.stelle } : null
      return
    }

    this.id = p?.id
    this.lauf = !!p && m === 'aufbau'
    if (e.gipfel && this.gipfel) return
    if (!p || !this.abstand || this.anzahl >= 2) return
    if (e.gipfel) {
      if (!this.anzahl || this.abstand >= 2) this.#beginn('gipfel', frueh)
      return
    }
    if (this.anzahl || this.gipfel || !this.drops || e.bogen === 'taeuschung' && e.art !== 'kurz') return
    if (!licht.dropregie && groesser(p, this.erste)) {
      this.#beginn('zweiter', frueh)
      if (vor) this.vorEinsatz = e.schlag + e.bis * 4
    } else if (!vor && !this.erste && !e.taktmodus) {
      if (griff) { this.#beginn('serie', griff); griff.fortschritt(licht.zustand.fortschritt) }
      else this.bereit = true
    }
  }

  #serie(z) {
    this.#beginn('serie')
    this.hand.fortschritt(z.fortschritt)
    if (this.griff) this.hand.taste(this.griff)
    this.griff = null
  }

  vorher(licht, s) {
    const z = licht.zustand
    if (!this.lampen || !licht.voll || !licht.zaehler || licht.drops.wunsch) {
      this.anlauf = null
      if (this.hand || this.folge || this.bereit) this.#ende()
      z.kleinesStrobo = undefined
      z.handlauf = false
      z.schlaglicht = false
      return
    }
    if (this.bereit && this.serie && z.moment === 'aufbau') this.#serie(z)
    if (this.eins != null && s >= this.eins + this.folge.lang) this.#ende()
    // Keine zusätzlichen Salven aus den alten Dropformen.
    z.kleinesStrobo = false
    z.handlauf = this.lauf && z.moment === 'aufbau'
    z.schlaglicht = !!this.folge || !!this.hand &&
      (this.vorEinsatz == null || s >= this.vorEinsatz - 8)
    if (!z.schlaglicht && this.hand) this.hand.offen.length = 0
  }

  bild(licht, s, nr) {
    const z = licht.zustand, aus = licht.aus
    if (!z.schlaglicht || !licht.voll || nr == null) return
    const kanal = licht.puls.kanal(s), d = kanal?.deck
    if (!d || d.stueck?.id !== this.id) { this.#ende(); z.schlaglicht = false; return }
    if (this.hand) {
      const bis = this.vorEinsatz ?? this.haltBis
      if (Number.isFinite(bis) && s >= bis - 1 && s < bis &&
          licht.puls.da.get(this.id)?.kick?.length) {
        this.hand.aus()
        this.lampen.setze(aus, false, false, 0, 0)
      } else if (z.moment === 'halt') {
        // Der Halt kann fünf Schläge dauern. Bis zum letzten
        // bleibt der Schein des Aufbaus im Raum.
        this.lampen.halte(aus)
      } else {
        this.lampen.merke(aus)
        if (this.hand.an(nr)) this.lampen.dazu(aus, this.farbe,
          .30 + .55 * this.hand.fort, this.hand.seite)
      }
      return
    }
    const b = s - this.eins
    if (b < 0 || !this.folge) return
    const ort = d.taktBei?.(s)
    if (d.laeuft === false || !Number.isFinite(ort) ||
        Math.abs(ort - this.start - b / 4) > .005 ||
        licht.puls.aus?.echt === false) { this.#ende(); z.schlaglicht = false; return }
    const je = (licht.uhr?.bpmBei?.(s) ?? 135) / 1800
    const wert = this.folge.bild(b, nr, je, kanal, licht.uhr?.zeitFuer?.(s))
    if (wert === 0) {
      const ruf = this.folge.letzte
      if (this.farbe && ruf?.antwort && ruf.seite === 0) {
        this.lampen.zwischen(aus, b - ruf.bis, this.folge.plan.at(-1).von - b,
          licht.puls.aus?.bass ?? 0)
      }
      return
    }
    const n = this.folge.note, links = (n.seite === 0) === this.ersteLinks
    this.lampen.setze(aus, wert === 1, this.farbe && n.antwort,
      this.folge.gezeigt, n.kraft, links)
  }
}
