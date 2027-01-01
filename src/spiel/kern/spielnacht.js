import { Nacht } from '../nacht.js'
import { ORTE, minuten, montag, tageslauf, weg, ziel } from './spielarten.js'

const LETZTE = 'letzte platte'
const kurz = (l, n) => { if (l?.length > n) l.splice(0, l.length - n) }

/** Platten für den Abspann nur einmal zählen. Im Koffer hat jede Platte
 * weiterhin ihren letzten Einsatz. Die Zeitleiste behält ihre Summen. */
export function begrenze({ platten, bt, regie }) {
  // Für die nächste Wahl zählt der letzte Einsatz jeder Platte.
  if (platten.length > new Set(platten).size) platten.splice(0, platten.length, ...[...new Set(platten.toReversed())].reverse())
  kurz(bt?.leiste?.ablauf, 256)
  kurz(bt?.kombo?.strecken, 3000)
  kurz(bt?.sammler?.n.platten, 64)
  kurz(regie.vorhin?.gewaehlt, 6)
  kurz(regie.texte?.wartend, 64)
}

/** Der letzte Anlauf gehört zur Platte, die gerade läuft. Wo noch ein
 * Aufbau kommt, bleibt er stehen. Auch auf einer durchlaufenden Platte
 * holt erst der letzte Buchstabe den Bass zurück. */
export function ausspielen(r) {
  if (r.letzte || ['ausklang', 'ende'].includes(r.moment)) return
  r.naechsterRaum = null
  r.schliesse()
  if (r.moment === 'uebergang') {
    // Der Titel auf dem zweiten Deck zählt erst mit dem Tausch.
    // „ankommen“ nimmt das vorgehörte Deck zurück, wie nach dem Taktspiel.
    r.ablauf = [...r.ablauf.slice(0, r.stelle + 1), 'ankommen', 'aufbau.kurz', 'drop', 'rollen', 'uebergang']
    r.karte = { name: 'schluss', gipfel: true }
    r.bogen = { ...r.bogen, ankommen: { takte: 4, zeilen: 1 } }
    if (r.geplant) r.geplant.nach = 'ankommen'
    return
  }
  const i = r.stelle, noch = r.ablauf.slice(i + 1)
  const vorDerEins = r.moment === 'drop' && r.seit > r.uhr.schlagAmOhr()
  if (!vorDerEins && !noch.includes('drop')) {
    r.ablauf = [...r.ablauf.slice(0, i + 1), 'aufbau.kurz', 'drop', 'rollen', 'uebergang']
    if (r.geplant) r.geplant.nach = 'aufbau.kurz'
    r.karte = { ...r.karte, zweiter: null, fliesst: false, zugabe: false }
  }
  if (r.raum !== 'weg') r.karte = { ...r.karte, zugabe: false, gipfel: true }
}

/** Ein Besuch ist erst mit dem gehörten Drop vollständig. */
export class Spielnacht extends Nacht {
  constructor({ wahl, spieler, los = Math.random, ...o }) {
    super(o)
    this.art = wahl.art
    this.endlos = this.art === 'endlos'
    this.spieler = spieler
    this.los = los
    this.angekommen = spieler.tempo
    this.besucht = [this.hier.raum]
    this.gipfel = []
    this.angebotAb = 150
    if (this.art === 'marathon') this.abschied = montag
    const r = this.regie
    if (this.endlos) {
      r.boegen.letzter = () => false
      r.boegen.einzelzeit = () => 0
      r.angebot = z => this.#angebot(z)
    }
    this.bus.hoere('raum', e => {
      if (!this.endlos) return
      this.plan.shift()
      this.nr = 0
      if (this.besucht.length === ORTE.length) { this.besucht = []; this.gipfel = [] }
      this.besucht.push(e.raum)
      this.angekommen = spieler.tempo
    })
    this.bus.hoere('gipfel-am-ohr', e => {
      if (!this.gipfel.includes(e.raum)) this.gipfel.push(e.raum)
      this.entscheide()
    })
    this.bus.hoere('moment', e => {
      // Die Bilder folgen dem Ohr. Ein Befehl für den nächsten Schlag kann
      // beim Schließen des Fensters noch unterwegs sein.
      this.angekuendigt = e
      if (e.nach === 'ende' && this.abschied) this.imRaum = this.hier.minuten * 60
      this.entscheide()
    })
    this.bus.hoere('zeile', e => {
      if (this.endlos && e.zeile?.schlussplatte) ausspielen(r)
      this.entscheide()
    })
  }
  #angebot(z) {
    const r = this.regie
    if (this.gesamt < this.angebotAb || r.moment !== 'groove' || r.geplant || r.eigen || r.letzte || r.naechsterRaum || r.eintrag?.frei || r.karte?.gipfel) return
    if (!z || z.hinweis || z.geschenkt?.includes(0) || z.messen || z.platte || z.fragt || z.fortsetzung || z.text[0]?.toLowerCase() === 'l') return
    this.angebotAb = this.gesamt + 420
    z.hinweis = 'Oder „' + LETZTE + '“'
    z.oder = { text: LETZTE, wirkungen: [], geschenkt: [], schlussplatte: true }
  }
  /** Kein neuer Taktgeber. Hier bleibt allein die vorhandene Uhr mit den
   * schon geplanten Lichtwechseln. Die Entscheidung fällt zwischen Zeilen. */
  tick(dt) { this.laufe(dt); this._wecke() }
  get lang() { return this.endlos ? Infinity : this.dauer ??= super.lang }
  uhrzeit(anteil) {
    return this.endlos ? tageslauf(this.gesamt) : super.uhrzeit(anteil)
  }
  stelle(z, o) {
    if (!this.endlos) return super.stelle(z, o)
    z.allein = false
    z.nacht = o?.anteil ?? (this.regie.raum === 'weg' && this.regie.moment === 'halt' ? 0 : this.anteil)
    z.stunde = this.uhrzeit()
  }
  entscheide() {
    const r = this.regie
    if (r.letzte || r.raum === 'weg' || r.naechsterRaum || this.art === 'takt') return
    const hier = this.hier
    if (this.endlos && !this.danach && !(r.boegen.raum === hier.raum && r.boegen.vergeben) && !this.gipfel.includes(hier.raum)) {
      const soll = minuten(this.spieler, this.angekommen)
      hier.minuten += Math.sign(soll - hier.minuten)
    }
    if (this.rest < 330 && !this.geladen && !(this.nochmalAb > this.gesamt)) {
      if (this.endlos && !this.danach) {
        const raum = ziel(hier.raum, this.besucht.length === ORTE.length ? [] : this.besucht, this.los, tageslauf(this.gesamt + Math.max(0, this.rest)))
        this.plan.push({ raum, minuten: 30, ...weg(hier.raum, raum) })
      }

    }
    if (!this.gipfel.includes(hier.raum) || this.endlos && this.imRaum < 1200) return
    if (this.rest >= Math.min(140, hier.minuten * 20)) return
    if (!this.danach) { if (!this.endlos) r.schliesse() }
    else if (this.geladen?.da) r.wechsle(this.danach.raum, this.danach.rast)
    else if (!this.geladen && !(this.nochmalAb > this.gesamt)) this.bereiteTuer(false)
  }
  /** Eine fehlgeschlagene Ladung streicht keinen Ort vom Wochenende. */
  bereiteTuer(sofort = true) {
    if (!this.geladen) this._beginne(this.danach, sofort)
    return this.geladen.laeuft
  }
  _bereit() { this.entscheide() }
  _fehlt(g, e) {
    console.warn('Die Tür bleibt noch zu.', g.raum, e.message)
    this.verlasse()
    this.nochmalAb = this.gesamt + 20
  }
}
