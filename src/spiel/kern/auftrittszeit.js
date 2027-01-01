import { Spielnacht } from './spielnacht.js'
import { setminuten, setzeit } from './setzeit.js'
import { BOEGEN } from './boegen.js'
import { HOECHSTENS } from './plattenwahl.js'

// Eine Uhr für Nachtbuch, Himmel und Bilanz. Die gespeicherten Werte
// imRaum und gesamt gehören zum Auftritt, auch nach einem F5.
export class Auftritt extends Spielnacht {
  get freiesSet() { return this.art === 'nacht' || this.art === 'ort' }
  get lang() { return this.freiesSet ? this.hier.minuten * 60 : this.bseite ? super.lang : 60 * setminuten(this.hier.raum) }
  get anteil() { return this.bseite ? super.anteil : Math.min(1, this.imRaum / this.lang) }
  get rest() { return this.bseite ? super.rest : this.lang - this.imRaum }
  get setzeit() { return this.bseite || this.freiesSet ? null : setzeit(this) }

  verbinde(spiel, beginn) {
    if (!this.freiesSet && !spiel.heft) { this.bseite = true; return }
    const { bus, regie: r, uhr } = this
    const { karriere, sichere, wo } = spiel
    let eins, vorher, hand = false
    if (this.freiesSet) {
      // Bei „Bleiben“ startet die Tonuhr wieder mit der nächsten Eins.
      this.bleibe = minuten => {
        super.bleibe(minuten)
        this.ausklang = this.abschluss = this.ausspielstand = null
        r.setziel = false
        eins = vorher = aufgabe = position = seit = undefined
        hand = false
      }
    }
    if (r.boegen) r.boegen.einzelzeit = () => this.lang
    bus.hoere('stueck-an', e => { eins ??= e.schlag })
    // Erst wenn der vorherige Wechsel entschieden ist. Eine bereits
    // gehörte Phrase, eine freie Szene und eine gesetzte Wahl bleiben stehen.
    bus.hoere('stueck', ({ schlag }) => {
      if (r.moment !== 'uebergang' || r.stelle !== 1 || r.letzte && !r.setziel ||
          this.rest > 260 || !Object.hasOwn(BOEGEN, r.karte?.name)) return
      const w = r.wahl
      // Ein vollständig abgelaufenes Ladefenster ohne Decktausch darf
      // keinen weiteren ganzen Bogen für denselben Wunsch bestellen.
      if (w?.wunsch && w.seit != null && schlag - w.seit > 4 * HOECHSTENS &&
          spiel.tonregie && !spiel.tonregie.uebergang && !spiel.tonregie.uebernahme &&
          w.koffer.laeuft.has(r.raum)) w.wunsch = null
      const proTakt = 240 / uhr.bpmBei(schlag)
      const platz = this.rest / proTakt
      // Der neue Titel bekommt Raum. Ein bereits angekündigter Gipfel
      // behält seinen Aufbau und den Drop, die Handschrift des Titels bleibt.
      const drop = r.karte.gipfel || (!r.karte.fliesst && (r.boegen?.knapp || platz >= 68))
      const davor = drop ? 24 : 0
      const takte = Math.max(8, Math.min(64, Math.ceil((platz - 40 - davor) / 8) * 8))
      r.ablauf = ['ankommen', 'groove', ...(drop ? ['aufbau.kurz', 'drop', 'rollen'] : []), 'uebergang']
      r.karte = { ...r.karte, ablauf:r.ablauf, zweiter:null, zugabe:false, fliesst:!drop }
      r.bogen = { ...r.bogen, groove:{ takte, zeilen:Math.max(1, Math.floor(takte / 12)) },
        'aufbau.kurz':{ zeichen:26 }, drop:{ takte:8 }, rollen:{ takte:8, zeilen:1 } }
      r.setziel = true
      r.schliesse()
    })
    bus.hoere('taste', e => {
      if (e.richtig && !e.still && !e.maustaste && !e.geschenkt && !e.repeat &&
          !r.schreiben?.zeile?.klopfen && !r.wartet) hand = true
    })
    bus.hoere('moment', e => {
      if (!e.schlussSet || !r.setziel) return
      // Bei einem frühen, passenden Plattenende lieber eine ganze Phrase
      // länger schreiben als eine neue Platte für wenige Sekunden aufzulegen.
      const takte = Math.ceil((this.rest * uhr.bpmBei(e.schlag) / 240 - 16) / 8) * 8
      if (takte > r.eintrag.takte) r.eintrag = { ...r.eintrag, takte }
      else if (this.rest < r.eintrag.takte * 240 / uhr.bpmBei(e.schlag)) {
        // Nach einem langen Rollen bleiben die vollen Abschiedstakte.
        // Zwei neue Zeilen gehören der Hand, eine mitgebrachte zählt extra.
        // Alle weiteren bestellt die Regie nur, wenn sie noch hineinpassen.
        const pflicht = r.schreiben?.zeile ? 3 : 2
        if (r.eintrag.zeilen > pflicht) r.eintrag = { ...r.eintrag, zeilen: pflicht }
      }
    })
    // Die letzte Zeile bleibt Aufgabe der Regie. Erreicht eine schnelle
    // Hand sie zu früh, hängt sich eine ganze Phrase an den Ausklang.
    r.vorSetende = schlag => {
      // Auch ein altes ?ort= mit bereits angesagter letzter Platte hat ein Zeitziel.
      if (this.freiesSet) r.setziel = true
      if (r.setziel && this.rest > uhr.zeitFuer(schlag + 56) - uhr.zeitFuer(uhr.schlagAmOhr())) return null
      // Bis die letzte Hand verklungen ist, führt eine Unterbrechung zum
      // Beginn des echten Plattenendes zurück. Noch kein fertiger Spielstand.
      this.ausspielstand = wo()
      return this.ausklang = { letzter: schlag + 64, applaus: schlag + 65, fertig: schlag + 89 }
    }
    let aufgabe, position, seit
    this.messe = aktiv => {
      const ohr = uhr.schlagAmOhr()
      if (!aktiv || this.abschluss || eins == null || ohr < eins || (!hand && !this.imRaum && !this.ausklang)) {
        vorher = undefined
        return
      }
      const aus = this.ausklang
      const jetzt = uhr.zeitFuer(aus ? Math.min(ohr, aus.letzter) : ohr)
      // Wie bei der Fünf-Sekunden-Ruhe der Regie, aber auch ein lang
      // wiederholter Fehlgriff bewegt die offene Stelle nicht. Freie
      // Hände, der bereits begonnene Abschied und die Tonuhr bleiben frei.
      const s = r.schreiben
      const zeile = !r.letzte && !aus && !r.freieHand && !r.eintrag?.frei &&
        !s?.fertig && s?.zeile
      if (!zeile || zeile !== aufgabe || s.pos !== position) {
        aufgabe = zeile
        position = s?.pos
        seit = jetzt
      } else if (jetzt - seit > 5) {
        vorher = undefined
        return
      }
      const dt = vorher == null ? 0 : Math.max(0, jetzt - vorher)
      vorher = jetzt
      this.tick(dt)
      this.entscheide()
      if (!aus || ohr < aus.fertig) return
      const letzte = aus.gespielt === true, applaus = aus.geklatscht === true
      const regulaer = !!r.setziel && letzte && applaus && this.imRaum >= this.lang
      const beleg = { raum: this.hier.raum, beginn, gespielt: this.imRaum, ziel: this.lang, letzte, applaus, regulaer }
      this.abschluss = beleg
      this.ausspielstand = null
      if (!this.freiesSet) spiel.heft.ende()
      if (spiel.abend?.bilanzAmOhr && spiel.bt?.sammler?.n)
        spiel.bt.sammler.n.bilanz = spiel.abend.satz = spiel.abend.bilanzAmOhr()
      if (!this.freiesSet) {
        const ergebnis = karriere.abschluss(beleg)
        this.abschluss = { ...beleg, ergebnis }
      }
      sichere()
      bus.sende('setende', this.abschluss)
    }
  }

  entscheide() {
    const r = this.regie
    if (!this.messe || r.letzte || !r.moment || r.wartet || r.raum === 'weg' || r.naechsterRaum ||
        ['einlass', 'ausklang', 'ende', 'uebergang'].includes(r.moment)) return
    // 24 Takte Text, etwa 16 Takte echtes Ende. Einen bereits begonnenen
    // Drop und eine vom Spieler bestellte Platte lässt die Regie stehen.
    const bpm = this.uhr.bpmBei(this.uhr.schlagAmOhr())
    const vorWechsel = r.ablauf?.[r.stelle+1] === 'uebergang' && !r.wahl?.wunsch
    if (this.rest > (vorWechsel ? 64 : 40) * 240 / bpm + 5) return
    r.setziel = true
    r.schliesse()
  }
}
