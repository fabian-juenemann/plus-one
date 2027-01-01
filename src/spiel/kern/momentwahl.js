import { darf, RECHT } from './rechte.js'
import { freieTakte, GERUHT } from './handruhe.js'
import { PLAN } from '../nacht.js'
import { stunde } from '../licht/tageszeit.js'
import { ENDE, partitur, vierKarte } from './vier.js'
import { vierStelle } from './vierplatte.js'

const FEUERABSTAND = 15 * 60, START = 25 * 60, FENSTER = 2 * 60 * 60

/** Derselbe Platz vor Gipfel, Tür und Feuer wie für die lange Handruhe.
 * Im letzten Raum hat der vorgezogene Gipfel seinen festen Platz. */
export function platz(regie, nacht, dann = 0) {
  const g = regie.boegen, rest = nacht.rest - dann
  if (regie.letzte || regie.naechsterRaum || rest <= 300 || (nacht.danach?.rast && rest < FEUERABSTAND)) return false
  if (!g) return true
  const hier = g.raum === regie.raum
  if (g.nur?.length && g.nur[(hier ? g.nr : 0) % g.nur.length] === 'gipfel') return false
  if (hier && (g.vergeben ?? g.oben)) return true
  if (hier && g.nr && g.letzter?.()) return false
  return rest > g.reif + 280
}

function uhrzeit(n, sekunden) {
  if (!n.hier) return n.stunde
  const anteil = Math.min(1, n.anteil + sekunden / (n.hier.minuten * 60))
  const vorgegeben = n.uhrzeit?.(anteil) ?? n.stunde
  if (vorgegeben != null) return vorgegeben
  // Die Raumwahl schreibt „rombus:30,kisskat:25:280,...“ ohne Uhrzeiten
  // in die Adresse. Für diese Strecke gilt dieselbe Nacht wie ohne Adresse.
  // Die allgemeine Lichtuhr steht in Räumen ohne Himmel sonst fest auf 0.
  const raum = n.hier.raum, allein = n.plan?.length === 1
  const zeit = !allein && PLAN.find(p => p.raum === raum)?.zeit
  if (zeit) return (zeit[0] + anteil * (zeit[1] - zeit[0])) % 24
  return stunde({ raum, anteil, allein })
}

function vierPasst(w, schlag) {
  const { regie: r, nacht: n } = w
  const ab = schlag ?? r.uhr.schlagGeplant()
  const vor = Math.max(0, r.uhr.zeitFuer(ab) - r.uhr.zeitFuer(r.uhr.schlagAmOhr()))
  const bis = vor + r.uhr.zeitFuer(ab + ENDE) - r.uhr.zeitFuer(ab)
  const h = uhrzeit(n, vor), ende = uhrzeit(n, bis)
  // Nach der Umrechnung auf 24 Stunden liegt 00:08 manchmal knapp unter der Grenze.
  return h + 1e-10 >= 8 / 60 && h < 3.5 && ende >= h && ende <= 3.5 && (!n.danach?.rast || n.rest - bis >= FEUERABSTAND)
}

/** Eine Karte prüft nur ihre eigene Gelegenheit. Die Uhr, der Abstand und
 * das Merken des tatsächlich begonnenen Moments gehören dem ganzen Stapel. */
export const KARTEN = [
  {
    name: 'vier', raum: 'rombus',
    ziehe(w, schlag) {
      if (w.regie.raum !== 'rombus' || !vierPasst(w, schlag)) return null
      const s = w.platte()
      if (!s) return null
      const t = vierStelle(s, w.puls(s.id))
      if (t === null) return null
      const uhr = w.regie.uhr, v = partitur(schlag ?? uhr.schlagGeplant(), uhr, w.abend)
      return w.bereit(v) ? vierKarte(t, w.abend, v) : null
    }
  },
  {
    name: 'handruhe',
    eigeneSchwelle: true,
    ziehe(w, schlag) {
      const k = w.hand.karte()
      if (!k || !w.nacht.danach?.rast) return k
      const uhr = w.regie.uhr, ab = schlag ?? uhr.schlagGeplant()
      const takte = k.bogen['groove.frei'].takte + k.bogen['break.frei'].takte
      const vor = uhr.zeitFuer(ab) - uhr.zeitFuer(uhr.schlagAmOhr())
      const dauer = uhr.zeitFuer(ab + freieTakte(uhr, ab, takte) * 4) - uhr.zeitFuer(ab)
      return w.nacht.rest - vor - dauer >= FEUERABSTAND ? k : null
    },
  },
  {
    name: 'plattenende', raum: 'globe', vorWechsel: true,
    pruefe: w => w.regie.auslauf?.darf(),
    ziehe: (w, schlag) => w.regie.auslauf.starte(schlag)
  }
]

const messung = z => z?.messen || z?.probe || z?.klopfen || z?.wahl || z?.art === 'nachtbuch'
/** Gemeinsame Liste in gespielten Sekunden. Der Stand der Hände nimmt sie in den nächsten Raum mit. */
export class FreiePlatten {
  constructor({ bus, nacht, war }) {
    this.nacht = nacht
    this.frei = Array.isArray(war?.frei) ? war.frei.filter(t => Number.isFinite(t) && t >= 0).sort((a, b) => a - b).slice(-2) : []
    this.schon = !!war?.plattenende
    this.feuer = Number.isFinite(war?.feuer) ? war.feuer : -Infinity
    bus?.hoere('moment', e => {
      if (e.nach === 'rast' || e.von === 'rast') this.feuer = nacht.gesamt
      if (e.nach === 'groove' && e.art === 'frei') this.buche()
    })
    bus?.hoere('plattenende', () => { this.schon = true; this.buche() })
  }
  buche() { this.frei = [...this.frei.filter(t => this.nacht.gesamt - t < FENSTER), this.nacht.gesamt].slice(-2) }
  get zahl() { return this.frei.filter(t => this.nacht.gesamt - t < FENSTER).length }
  get zumFeuer() {
    const n = this.nacht
    let davor = 0
    // Jede Tür darf schon ein halbes Stück vor dem Soll öffnen. Bei zwei Wegen zählen beide Vorläufe.
    for (let i = n.nr + 1; i < (n.plan?.length ?? 0); i++) {
      const minuten = n.plan[i - 1].minuten
      davor += Math.max(0, (i === n.nr + 1 ? n.rest : minuten * 60) - Math.min(140, minuten * 20))
      if (n.plan[i].rast) return davor
    }
    return Infinity
  }
  stand(hand) {
    if (!this.frei.length && !Number.isFinite(this.feuer) && !this.schon) return hand
    return { ...hand, frei: this.frei.slice(), plattenende: this.schon, ...(Number.isFinite(this.feuer) ? { feuer: this.feuer } : {}) }
  }
}

// Die Nachtdatei reist mit der Tür, der letzte Abend steht
// pro Gast in den Einstellungen. Beide Listen bleiben kurz.
const namen = a => Array.isArray(a) ? a.filter(x => typeof x === 'string').slice(-32) : []
const ort = (raum, name) => raum + '/' + name

export class Momentwahl {
  constructor({ bus, hand, regie, nacht, platte, puls, bereit = () => true,
    messseite = () => null, belegt = () => 0, abend = 1, war, gestern,
    sichere, merke, karten = KARTEN }) {
    // Beide älteren Fassungen speicherten in hand. Ein nackter
    // Tippzähler darf weder eine freie Platte erfinden noch verlieren.
    const alt = war?.momente ?? war
    if (Number.isSafeInteger(alt?.abend) && alt.abend > 0) abend = alt.abend
    Object.assign(this, { hand, regie, nacht, platte, puls, bereit, messseite, abend, belegt })
    this.karten = karten
    this.gesehen = new Set(namen(alt?.gesehen))
    if (war?.plattenende) this.gesehen.add('plattenende')
    if (Array.isArray(war?.frei) && war.frei.some(Number.isFinite) &&
        war.frei.filter(Number.isFinite).length > Number(!!war.plattenende)) this.gesehen.add('handruhe')
    this.gestern = new Set(namen(alt?.gestern ?? gestern))
    this.heute = new Set(namen(alt?.heute))
    for (const k of karten) if (k.raum && this.gesehen.has(k.name)) this.heute.add(ort(k.raum, k.name))
    this.buch = new FreiePlatten({ nacht, war: {
      frei: alt?.zeiten ?? war?.frei, feuer: alt?.feuer ?? war?.feuer,
      plattenende: this.gesehen.has('plattenende')
    } })
    this.feuerAb = Number.isFinite(alt?.feuerAb) ? alt.feuerAb : 0
    this.besuch = alt?.besuch ?? (this.gesehen.has('vier') && regie.raum === 'rombus' ||
      this.gesehen.has('plattenende') && regie.raum === 'globe' ? regie.raum : null)
    this.dazwischen = alt?.dazwischen ?? true
    let angekommen = false
    // Das zweite Deck steht schon mit der Zusage des Tonpults.
    // Die drei folgenden Spielarten verbrauchen keinen weiteren Platz.
    bus.hoere('plattenende', p => buche({ nach: 'groove', bogen: 'plattenende', schlag: p.ab, freiBis: p.text }))
    const buche = e => {
      const { gesamt } = this.nacht
      this.buch.nacht = this.nacht
      if (!angekommen && e.nach === 'ankommen') {
        angekommen = true
        merke?.([...this.heute]) // auch ein Abend ohne Karte zählt
      }
      if (e.nach === 'rast' || e.von === 'rast') { this.buch.feuer = gesamt; sichere?.() }
      if (e.neuerRaum || e.nach === 'gehen') this.besuch = null
      const k = this.karten.find(k => k.name === e.bogen)
      if (!k && e.nach === 'drop' && !e.neuerRaum && regie.raum !== 'weg') this.dazwischen = true
      if (!k || this.gesehen.has(k.name) || e.nach !== (k.beginn ?? 'groove')) return
      this.gesehen.add(k.name)
      this.heute.add(ort(regie.raum, k.name))
      this.besuch = regie.raum
      this.dazwischen = false
      this.buch.buche()
      if (k.name === 'plattenende') this.buch.schon = true
      if (Number.isFinite(e.freiBis) || Number.isFinite(e.sekunden)) {
        const uhr = regie.uhr
        const ende = Number.isFinite(e.freiBis) ? uhr.zeitFuer(e.freiBis) : uhr.zeitFuer(e.schlag) + e.sekunden
        this.feuerAb = gesamt + FEUERABSTAND + ende - uhr.zeitFuer(uhr.schlagAmOhr())
      }
      // Erst eine wirklich angetretene Karte verbraucht Tippzeit.
      // Kein zweites groove.frei, die Handruhe meldet sich selbst.
      if (e.art !== 'frei') { hand.sekunden = 0; hand.letzte = hand.wandLetzte = null }
      merke?.([...this.heute])
      sichere?.()
    }
    bus.hoere('moment', buche)
  }
  // Die Leiter ist eine Änderung des laufenden Anschlags.
  // Sie verbraucht keinen Platz im Stapel der freien Platten.
  leiter() {
    const r = this.regie
    return !this.pausiert && !r.wartet && !r.wahl?.offen && !r.vorhin?.offen &&
      !r.eintrag?.frei && !(r.freieHand && r.textAb > r.uhr.schlagAmOhr()) && !r.auslauf?.plan &&
      !messung(r.schreiben?.zeile) && darf('leiter', this.belegt())
  }
  zugabe() {
    const r = this.regie
    return this.leiter() && !r.eigen && !r.letzte && !r.naechsterRaum &&
      !r.karte?.zweiter && !this.karten.some(k => k.name === r.karte?.name)
  }
  // Erst wenn die geduckte Platte UND ihre Rückkehr Platz
  // finden, gilt die Acht. Ein bestellter Tausch bleibt fest.
  wort(schlag, solo) {
    if (!this.leiter()) return false
    const r = this.regie
    if (r.eigen || r.einschub || r.grau?.wahl || r.letzte || r.naechsterRaum) return false
    if (r.geplant?.schlag < schlag + (solo ? 40 : 4)) return false
    if (!solo) return true
    if (r.karte?.zweiter && r.dropNr === 1) return false
    // Der laufende Groove bleibt beschreibbar. Keine Ruhekarte,
    // kein Zurückhalten einer Zeile und kein Eingriff in den Aufbau.
    return r.moment === 'groove' || r.moment === 'rollen'
  }
  /** Eine ausdrückliche Pause ist auch bei weniger als fünf Sekunden keine
   * Tippzeit. Die nächste Taste nimmt den Faden erst wieder auf. */
  pause(an) {
    const h = this.hand
    if (!an && this.pausiert) {
      if (h.stand()?.still >= GERUHT) h.sekunden = 0
      h.letzte = h.wandLetzte = null
    }
    this.pausiert = an
  }
  stand() {
    return { abend: this.abend, gesehen: [...this.gesehen], zeiten: this.buch.frei.slice(),
      feuer: Number.isFinite(this.buch.feuer) ? this.buch.feuer : null, feuerAb: this.feuerAb,
      gestern: [...this.gestern], heute: [...this.heute], besuch: this.besuch, dazwischen: this.dazwischen }
  }
  // Eingangsseite einer Platte und ihr echter Schluss sind
  // zwei Gelegenheiten desselben Stapels. Vor der letzten
  // Zeile wird nur geprüft. Erst danach wird das Deck belegt.
  vorWechsel() { return !!this.#wahl(null, true, true) }
  ende(schlag) { return this.#wahl(schlag, true, false) }
  karte(schlag) { return this.#wahl(schlag, false, false) }
  #wahl(schlag, ende, probe) {
    const { hand, regie: r, nacht: n, buch } = this
    if (!this.dazwischen || this.besuch === r.raum || buch.zahl >= 2 || r.letzte ||
        r.naechsterRaum || r.wartet || r.raum === 'weg' || !probe && !r.schreiben.fertig) return null
    const v = hand.stand()
    if (!v || v.still >= GERUHT || !ende && !hand.darf()) return null
    if (r.wahl?.offen || r.vorhin?.offen || r.einschub || r.grau?.wahl) return null
    if (n.gesamt - buch.feuer < FEUERABSTAND || n.danach?.rast && n.rest < FEUERABSTAND) return null
    const misst = this.messseite() || r.schlange.some(messung) || r.texte?.buch?.offen ||
      r.texte?.wartend?.some(messung) || r.texte?.kern?.check || messung(r.schreiben.zeile)
    let belegt = this.belegt() | (this.pausiert ? RECHT.pause : 0) | (misst ? RECHT.messung : 0)
    // Ein fälliger langer Bogen hat Vorrang. Kein Reservieren
    // für später, eine unpassende Karte lässt den Platz frei.
    for (const eigene of [true, false]) for (const k of this.karten) {
      if (!!k.eigeneSchwelle !== eigene || k.raum && k.raum !== r.raum ||
          this.gesehen.has(k.name) || this.gestern.has(ort(r.raum, k.name))) continue
      if (!darf(eigene ? 'handruhe' : 'moment', belegt)) continue
      if (eigene && ende) {
        if (k.ziehe(this, schlag)) belegt |= RECHT.handruhe
        continue
      }
      if (!!k.vorWechsel !== ende || !eigene && hand.sekunden < START) continue
      if (k.pruefe && !k.pruefe(this, schlag)) continue
      if (probe) return k
      const karte = k.ziehe(this, schlag)
      if (karte) return karte
    }
    return null
  }
}
