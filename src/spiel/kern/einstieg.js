/** Die wenigen Verbindungen zwischen Startwahl, Speicher und laufendem Spiel. */
import { Nacht } from '../nacht.js'
import { Pultkurs } from './pultkurs.js'
import { LAYOUT, LAYOUTS } from '../layouts/aktiv.js'
import { SPRACHE } from '../sprachen/aktiv.js'
import { karte } from './karriere.js'
import { westlichtOffen } from './nachtbuch.js'
import { unsicher } from './koennen.js'
import { probe, warmeSprache } from './fingerprobe.js'
import { erledigt } from './ruf.js'
import { finde, merke, stelleFuelleHer } from './wiederkehr.js'
import { liesSicher } from './gaesteliste.js'
import { ANFANG, spielart } from './spielarten.js'
import { Spielnacht, ausspielen, begrenze } from './spielnacht.js'
import { EIGEN, gueltig, merkeStelle, setzeFort, stellePlan } from './fortsetzung.js'

import { Auftritt } from './auftrittszeit.js'
import { kurzpause } from './lernen/kurzpause.js'

function kursposition(k, layout) {
  if (k?.layout !== layout.id || k.v !== 1) return null
  if (k.bruecke !== undefined && ![1, 2].includes(k.bruecke) ||
      k.wortpos !== undefined && (!Number.isInteger(k.wortpos) || k.wortpos < 0 || k.wortpos >= 6)) return null
  const pult = new Pultkurs({ layout, stand: k })
  const stand = pult.kurs.zustand()
  // Der Grundkurs fällt bei Lesefehlern auf die erste Zeile zurück.
  if (Object.keys(stand).some(n => JSON.stringify(stand[n]) !== JSON.stringify(k[n]))) return null
  // Auch ohne gesetztes warm kann der erste Besuch am Pult mit „f j fj“
  // beginnen. Dieselbe Regel wie beim Auflegen entscheidet über den Rest.
  if ((k.wortpos ?? 0) !== pult.wortpos) return null
  if (k.fertig) return [Infinity, -pult.bruecke, pult.wortpos]
  return [k.nr, k.z, k.e, k.pos, pult.warm ? -1 : 0, pult.wortpos]
}

/** Eine unterbrochene Griffübung trägt noch die alten Fingerhinweise.
 * Nur diesen Block neu auflegen. Der übrige Einlass, der laufende Track
 * und die bereits geschriebenen Stellen der Generalprobe bleiben erhalten. */
export function uebungFuerLayout(stand, { karriere, tor, spieler, kurs }, layout = LAYOUT.id) {
  if (!karriere || stand.art !== 'auftritt' || !Object.hasOwn(LAYOUTS, layout)) return stand
  // Ein aktiver Pultkurs legt selbst die nächste passende Zeile auf. Ist
  // der neue Kurs schon beendet, darf z. B. kein altes Ö auf US stehen.
  if (!kurs && stand.kurs?.layout && stand.kurs.layout !== layout) {
    const ende = new Pultkurs({ textSprache: SPRACHE.id, layout: LAYOUTS[layout], stand: { v: 1, layout, fertig: true, amPult: true } })
    const z = stand.schreiben.zeile
    const offen = z?.grundkurs && stand.schreiben.pos < z.text.length
    const schlange = stand.regie.schlange.map(s => s.grundkurs ? ende.auflegen(s) : s)
    stand = { ...stand, regie: { ...stand.regie, schlange },
      ...(offen ? { schreiben: { zeile: ende.auflegen(z), pos: 0 }, eingabe: undefined } : {}) }
  }
  const alt = stand.uebungsLayout ?? stand.karriere?.koennen?.layout ?? stand.kurs?.layout
  if (stand.regie.moment !== 'einlass' || !alt || alt === layout) return stand
  const griff = z => z?.fingerprobe && !z.gemischt && !z.trezor && !z.bseite
  const aktuell = stand.schreiben.zeile, rest = stand.regie.schlange
  const offen = griff(aktuell) && stand.schreiben.pos < aktuell.text.length
  const block = offen ? aktuell : rest.find(griff)
  if (!block) return stand
  const sprache = tor?.menuesprache === 'en' ? 'en' : 'de'
  const lauf = karte(karriere.stand(), sprache, layout)
  const schwach = unsicher(lauf.koennen)
  const bekannt = [...'abcdefghijklmnopqrstuvwxyz '].filter((_, i) => lauf.koennen.best[i]).join('')
  const ziel = lauf.orte.find(v => !v.offen)
  const ueben = ziel?.lernziel.ueben || schwach
  const neu = probe({ layout, sprache, textSprache: SPRACHE.id, zielNr: ziel?.stufe ?? ziel?.nr,
    warm: !!block.warm, schwach, bekannt, ueben,
    folge: karriere.daten.folge, tempo: spieler?.tempo }).map(z => ({ ...z, messen: true }))
  if (!neu.length) return stand
  const schreiben = offen ? { zeile: neu.shift(), pos: 0 } : stand.schreiben
  const schlange = rest.filter(z => !griff(z))
  schlange.splice(offen ? 0 : rest.findIndex(griff), 0, ...neu)
  const fehlt = (schreiben.zeile?.text.length ?? 0) - (schreiben.pos ?? 0)
  const gesamt = (stand.regie.getippt ?? 0) + fehlt + schlange.reduce((n, z) => n + z.text.length, 0)
  return { ...stand, uebungsLayout: layout, schreiben, ...(offen ? { eingabe: undefined } : {}),
    regie: { ...stand.regie, schlange, gesamt, grau: -1, behalten: -1 } }
}

/** Beim Verlassen zählt der Stand nach der letzten Taste. Der Schreiber
 * bleibt bis zur Bestätigung dran. Ein Fehler lässt die Pause offen. */
export async function zumAnfang({ fenster, speicher, stand, geh, melde, sprache = SPRACHE.id }) {
  if (fenster.gesperrt) return false
  try {
    await Promise.allSettled([...fenster.laufend])
    if (fenster.gesperrt) return false
    await Promise.all(stand().map(([n, d]) => speicher.schreibe(n, d)))
    if (fenster.gesperrt) return false
    geh(ANFANG)
    return true
  } catch {
    melde(sprache === 'en' ? 'Could not save. Type that again.' : 'Das Speichern ging nicht. Tipp es noch einmal.')
    return false
  }
}

export class Einstieg {
  constructor(q, speicher) {
    this.wahl = spielart(q)
    this.q = q
    this.plan = this.wahl.plan
    this.art = this.wahl.art
    this.normal = this.art === 'nacht'
    this.eigen = EIGEN.includes(this.art)
    this.takt = this.art === 'takt'
    this.speicher = speicher
    this.folge = 0
    if (this.takt) q.delete('takt') // Die Bühne liest hier sonst ihre Bildrate.
  }
  ziel(raum) {
    if (this.art === 'marathon') return '/?marathon=weiter'
    return '/?' + this.art + '=' + raum + (this.art === 'ort' ? ':' + this.plan[0].minuten : '')
  }
  // Den Stand der normalen Nacht liest das Spiel selbst: Ein Lesefehler sperrt dort auch das Schreiben.
  async lies(liesNacht = n => this.speicher.lies(n).catch(() => null), laufbahn) {
    const { speicher, art, wahl } = this
    if (this.normal) return liesNacht('nacht')
    if (this.takt) return null
    const { stand, sicher } = await liesSicher(async name => {
      const o = await speicher.lies(name)
      if (o !== null && !gueltig(o, art)) throw new Error('Unvollständiger Stand')
      return o
    }, art)
    if (!sicher) throw new Error('Der Abend ist nicht lesbar. Die Kopie bleibt liegen.')
    // Seit der Menüauskunft kann das bisherige Fenster sein Set
    // abgegeben haben. Erst danach kennt der neue Auftritt den Stand.
    const lauf = art === 'auftritt' ? ((await laufbahn) ?? stand?.karriere)?.ruf?.lauf : null
    const offen = stand && !erledigt(stand, lauf)
    if (this.nurWennFrei && offen) throw Error('Ein Auftritt wartet bereits.')
    this.beginn = Math.max(Date.now(), (stand?.beginn ?? 0) + 1, (lauf?.beginn ?? 0) + 1)
    if (!offen || wahl.neu || this.sprung != null || stand.adresse !== wahl.adresse) return null
    this.beginn = stand.beginn
    this.folge = stand.folge
    stellePlan(wahl, stand)
    return stand
  }
  finde(stand, adresse) {
    if (this.frisch) stand = null
    this.wieder = this.normal ? finde(stand, { plan: this.plan, adresse }) : stand
    if (!this.normal) {
      // Das laufende Buch der normalen Nacht bleibt unangetastet.
      const speicher = this.speicher, { lies, schreibe } = speicher
      if (this.eigen) speicher.buchSeit = this.wieder?.buchSeit ?? null
      speicher.lies = n => lies(this.datei(n))
      speicher.schreibe = async (n, d) => {
        if (n === 'nacht' && (!this.eigen || !d || speicher.vorEinlass)) return
        await schreibe(this.datei(n), d)
        if (n === 'nacht' && this.wahl.neu) {
          this.wahl.neu = false
          if (this.art === 'marathon') {
            this.q.set('marathon', 'weiter')
            globalThis.history?.replaceState(null, '', '?' + this.q)
          }
        }
      }
    }
    return this.wieder
  }
  /** Die Hand kann in einem anderen Modus weitergeübt haben. Ein
   * wiederholter Kurs liegt nur beim Auftritt und ersetzt keinen Abschluss. */
  kursstand(id, bisher) {
    const k = this.wieder?.kurs, layout = LAYOUTS[id]
    if (this.art !== 'auftritt' || !k || !layout) return bisher
    const neu = kursposition(k, layout)
    if (!neu) return bisher
    if (this.wieder.auffrischen === true && bisher?.fertig) return k
    const alt = kursposition(bisher, layout)
    if (!alt) return k
    for (let i = 0; i < neu.length; i++) {
      if (neu[i] !== alt[i]) return neu[i] > alt[i] ? k : bisher
    }
    // Bei gleicher Stelle kann nur eine der beiden Dateien den letzten
    // Fehlgriff enthalten. Der frühere Teil beider Zähler ist derselbe.
    if (!k.fertig && k.ez === bisher.ez && k.p.some((n, i) => n > bisher.p[i])) {
      return { ...bisher, p: k.p.map((n, i) => Math.max(n, bisher.p[i])) }
    }
    return bisher
  }
  datei(n) {
    if (this.normal) return n
    if (n === 'nachtbuch-heute') return 'nachtbuch-' + this.art
    if (n === 'nachtbuch-neben') return `nachtbuch-${this.art}-neben`
    if (n.startsWith('zeitleiste-')) return this.art + '-' + n
    return n === 'nacht' ? this.art : n
  }
  zusammen1563(o, nacht) {
    const lauf = o?.karriere?.ruf?.lauf
    return this.art === 'auftritt' && o?.art === this.art && o.fertig === false &&
      !nacht?.ausspielstand && lauf?.beendet === false && lauf.raum === o.raum &&
      lauf.beginn === o.beginn && o.beginn === this.beginn
  }
  stand() {
    // Ein zweites Fenster holt diese Liste direkt, ohne speicher.schreibe.
    if (this.speicher.vorEinlass || this.spiel.tor?.vorbei || this.spiel.tor?.ohneStand) return []
    const { lernenSicher, standName, kern, regie, bt, spieler, wo, kurs, auffrischen } = this.spiel
    const takt = standName('takt'), stelle1563 = wo()
    // Was heute nicht lesbar war, wird auf keinem Weg überschrieben.
    return [
      ...(this.spiel.karriere && !this.zusammen1563(stelle1563, this.spiel.nacht) ? [['karriere', this.spiel.karriere.stand()]] : []),
      ...(kurs && !auffrischen ? [[standName('grundkurs'), kurs.stand()]] : []),
      ...(lernenSicher ? [[standName('lernen'), kern.zustand(Date.now(), !!regie.schreiben.zeile)]] : []),
      [takt, bt.takt.koennen.alsJSON()], [standName('tempo'), spieler.alsJSON()], ['nacht', stelle1563], ...bt.stand()
    ].filter(([n]) => !this.speicher.gesperrt?.has(n) && (n !== takt || bt.taktSicher !== false))
  }
  /** Für sendBeacon und die Übergabe ohne Umweg über den normalen Speicher. */
  dateien(liste) {
    if (this.normal) return liste
    return liste.filter(([n, d]) => n !== 'nacht' || this.eigen && d).map(([n, d]) => [this.datei(n), d])
  }
  beimSchliessen(letztes) {
    // Der Browser teilt das letzte kleine Sendefenster unter allen Dateien.
    // Zuerst der Moment mit der offenen Zeile, zuletzt die lange Zeitleiste.
    const daten = this.dateien(this.stand())
    if (!this.normal) daten.sort(([n], [m]) => Number(m === this.art) - Number(n === this.art))
    for (const [n, d] of daten) {
      if (this.normal && /^(takt|tempo)(-|$)/.test(n)) continue
      const t = JSON.stringify(d)
      if (!n.includes('zeitleiste-') || t.length < 6e4) letztes(n, t)
    }
  }
  nacht(spieler, o) {
    // Einzelne freie Nächte folgen der Setuhr. Kurze Prüfpläne bleiben beim alten Takt.
    if ((this.normal || this.art === 'ort') && o.plan.length === 1 &&
        Number.isFinite(o.plan[0].minuten) && o.plan[0].minuten > 5)
      return new Auftritt({ ...o, spieler, wahl: this.wahl })
    if (!this.eigen) return new Nacht(o)
    const Art = this.art === 'auftritt' ? Auftritt : Spielnacht
    const nacht = new Art({ ...o, spieler, wahl: this.wahl })
    nacht.nr = this.sprung ?? 0
    return nacht
  }
  merke(o) {
    if (this.speicher.vorEinlass) return null
    if (this.normal) {
      if (o.nacht?.ausspielstand) return { ...o.nacht.ausspielstand, zeit: Date.now() }
      const stand = merke(o)
      // auslass197. Das freie Einzelset mit ?plan hat keinen gespeicherten Regiemoment.
      const f = this.spiel?.fuelle
      if (stand && o.nacht?.freiesSet && f?.stand &&
          (o.abend?.drops === 0 || o.regie.moment === 'ausklang' || f.auslass197))
        stand.fuelle = f.stand()
      return stand
    }
    if (!this.eigen || this.speicher.gesperrt?.has(this.art)) return null
    const daten = { ...this.spiel, ...o, wahl: this.wahl, beginn: this.beginn, folge: ++this.folge, layout: LAYOUT.id }
    const aus = daten.nacht?.ausspielstand
    if (aus) return { ...aus, zeit: Date.now(), folge: daten.folge }
    // Bei einem Lesefehler auch keine leere Kopie im Auftritt ablegen.
    if (this.speicher.gesperrt?.has('karriere')) delete daten.karriere
    if (daten.kurs && this.speicher.gesperrt?.has(daten.standName('grundkurs'))) delete daten.kurs
    return merkeStelle(daten)
  }
  /** Erst das sichtbare Set übernimmt die Antwort. Beide Kopien entstehen
   * anschließend aus demselben aktuellen Stand, auch nach einer frühen Taste. */
  aufgelegt() {
    const { tor, heft, karriere, sichere, einstellungen } = this.spiel
    const wahl = tor.geschichte?.entscheidung
    if (wahl?.nr === 3 && wahl.antwort === 0) {
      if (heft && !this.wieder && tor.kapitel === 3 && tor.geschichte.plus === 1 &&
          karriere.ort.raum === 'barn' && !karriere.plus && karriere.hilfMina()) heft.waehle(3, 0)
    } else if (heft && wahl && wahl.nr === karriere.ort.nr) heft.waehle(wahl.nr, wahl.antwort)
    // Nur ein tatsächlich geöffneter Erstbesuch darf die noch fehlende
    // Entscheidung mitnehmen. Auch nach einem Fensterwechsel neu prüfen.
    const antwort = tor.geschichte?.westlicht
    if (heft && (antwort === 0 || antwort === 1) && !this.wieder &&
        tor.kapitel === 9 && karriere.ort.raum === 'kisskat' && !karriere.ort.besucht &&
        westlichtOffen(karriere.daten)) heft.waehle(7, antwort)
    sichere()
    tor.speichere('einstellungen', einstellungen)
  }
  async bereite(koffer, raum, wunsch) {
    if (!this.eigen || !this.wieder) return koffer.bereite(raum, wunsch)
    const { regie: r, ton } = this.wieder
    const ort = r.moment === 'rast' ? 'hof' : r.raum === 'weg' && ['aufbau', 'halt'].includes(r.moment) ? r.ziel : raum
    this.tonraum = koffer.raum = ort
    koffer.zuletzt = ton.id
    const s = await koffer.bereite(ort, { fortsetzen: ton.id })
    if (s?.id !== ton.id) throw new Error('Die laufende Platte fehlt.')
    return s
  }
  /** Die Tür muss bereit sein, ehe wieder eine Taste die Eins rufen darf. */
  async vorDemTor() {
    if (!this.eigen || !this.wieder) return
    const { nacht, koffer, fuelle } = this.spiel, { regie: r, ton } = this.wieder
    nacht.weiter(this.wieder)
    // Beim Fortsetzen mitten im Groove werden die vorderen Plätze schon im ersten Bild vergeben.
    if (this.art === 'auftritt' && fuelle && r.raum === this.wieder.raum && !['gehen', 'rast', 'ende'].includes(r.moment))
      stelleFuelleHer(this.wieder, fuelle)
    if (r.raum === 'weg' || r.naechsterRaum) {
      await nacht.bereiteTuer()
      if (!nacht.geladen?.da) throw new Error('Der nächste Raum fehlt.')
    }
    this.laufend = koffer.ansDeck(this.tonraum)
    const w = this.wieder.wahl
    const danach = ton.daneben ?? (w?.raum === this.tonraum && w.id !== ton.id ? w.id : null)
    if (danach) {
      const b = await koffer.bereite(this.tonraum, { fortsetzen: danach })
      if (b?.id !== danach) throw new Error('Die nächste Platte fehlt.')
    }
    if (r.raum === 'weg') {
      const bild = this.wieder.bild ?? (r.moment === 'rast' ? 'hof' : r.moment === 'halt' || !nacht.gang() ? r.ziel : 'gang')
      await nacht.zieheUm(bild)
      const ton = r.moment === 'halt' ? r.ziel : r.moment === 'rast' ? 'hof' : 'gang'
      nacht.raumklang(this.wieder.wartend?.some(w => w.klang) ? bild : ton, .1)
    }
  }
  beginne(schlag, hinterDerTuer) {
    const spiel = this.spiel, { regie, tonregie, koffer, bus, nacht } = spiel
    if (!this.eigen || !this.wieder) { tonregie.beginne(schlag); hinterDerTuer?.(); regie.starte(schlag); return }
    const stand = uebungFuerLayout(this.wieder, spiel)
    const ton = setzeFort(naechsteGriffe(stand, spiel.karriere), { ...spiel, wahl: this.wahl })
    // Pult, Licht und Finger brauchen den Titel. Die Platte ist bereits gezählt.
    bus.sende('stueck-an', { stueck: this.laufend, schlag: nacht.uhr.schlagGeplant(), raum: this.tonraum, wieder: true })
    tonregie.fortsetzen(this.laufend, ton, regie)
    if (!ton.daneben && !ton.amOhr && !regie.letzte) koffer.packe(this.tonraum, {
      bpm: this.laufend.spieltempo ?? this.laufend.bpm, tonart: this.laufend.tonart,
      danach: nacht.danach?.raum, mitBreak: !nacht.gipfel.includes(this.tonraum),
      // Auch nach einer Pause mit neuem Laden darf die Streicherplatte
      // beim Auftritt in Barn die beiden Außentempi verbinden.
      schluss: koffer.barnset && this.tonraum === 'barn'
    })
    nacht.entscheide()
    this.laufend = null
  }
  pausenworte(tafel) {
    if (this.takt) delete tafel.worte.nacht
    if ((this.art === 'endlos' || this.art === 'auftritt') && this.spiel?.regie.letzte) delete tafel.worte['letzte platte']
    if (this.eigen && this.spiel && !this.spiel.fenster.gesperrt) this.spiel.sichere()
  }
  async einlass(warne, amTor) {
    if (this.takt) {
      this.spiel.fuelle.schonVoll(this.plan[0].raum)
      warne(() => this.spiel.bt.takt.beginne())
      return true
    }
    if (!this.eigen || !this.wieder) return false
    if (this.wieder.regie.raum !== 'weg') { this.spiel.mottos.uebernimm(this.wieder.raum); await amTor() }
    warne(() => {})
    return true
  }
  verbinde(spiel) {
    this.spiel = spiel
    kurzpause.weiter(this, spiel)
    const { bus, bt, regie, pause, tasten, pausentafel, heim, fenster, eingabe, bereit, ruht, sichere, zeige } = spiel
    if (this.art === 'auftritt' || spiel.nacht?.freiesSet) spiel.nacht?.verbinde?.(spiel, this.beginn)
    let rueckgabe
    const stand = () => {
      const daten = this.stand()
      rueckgabe = kurzpause.vorbereiten(this, spiel, daten)
      // Wieder geöffnet und ordentlich abgegeben. Das zählt nicht als
      // Absturz. Erst der bestätigte letzte Schreibvorgang löscht die Marke.
      const nacht = this.normal && daten.find(([n]) => n === 'nacht')?.[1]
      if (nacht) nacht.stuerze = []
      return [...daten, ['einstellungen', spiel.einstellungen]]
    }
    const zurueck = async (geh = spiel.tor?.ausgang ?? (a => location.replace(a))) => {
      // Vor der Übergabe gehört der Rückweg noch dem Vorraum. Auch
      // pause() würde schon einen Zwischenstand des neuen Sets schreiben.
      if (this.speicher.vorEinlass) {
        if (!this.geht) { this.geht = true; geh(ANFANG) }
        return true
      }
      if (this.geht || fenster.gesperrt) return
      this.geht = true
      await pause(true)
      const vorher = eingabe.umleitung
      eingabe.umleitung = () => {}
      const da = await zumAnfang({ sprache: spiel.tor?.menuesprache, fenster, speicher: this.speicher, stand, geh, melde: t => zeige(t, 5000) })
      if (da) kurzpause.merken(rueckgabe)
      else { eingabe.umleitung = vorher; this.geht = false }
      rueckgabe = null
      return da
    }
    this.zurueck = zurueck
    const alt = tasten.Escape
    tasten.Escape = () => {
      if (!bereit() || this.geht) return
      if (bt.notizbuch.offen) return alt()
      if (ruht() && pausentafel.zurueck?.()) return
      if (this.takt || ruht() || heim.offen) return zurueck()
      return alt()
    }
    const heimweg = () => { zurueck() }
    pausentafel.worte['zum anfang'] = heim.worte['zum anfang'] = heimweg
    if (!this.normal) delete heim.worte.bleiben
    if (this.art === 'endlos' || this.art === 'auftritt') {
      delete pausentafel.worte.schluss
      pausentafel.worte['letzte platte'] = () => {
        if (bt.takt.art === 'modus') bt.takt.ende()
        ausspielen(regie)
        pause(false)
      }
      for (const n of ['zeile', 'stueck-an']) bus.hoere(n, () => begrenze(spiel))
    }
    if (this.eigen) {
      // Bei „halt“ legt die Regie die Eins erst unmittelbar nach dem Ereignis fest.
      bus.hoere('moment', () => queueMicrotask(() => { if (!this.geht && !fenster.gesperrt) sichere() }))
    }
    return this.vorDemTor()
  }
}

// Der Wortblock am Einlass wurde schon vor dem Speichern zusammengestellt.
// Nur bekannte, noch ausstehende Fingerübungen neu formulieren. Die offene
// Zeile samt Anschlägen und jede Szene bleiben im alten Stand erhalten.
export function naechsteGriffe(stand, karriere, sprache = SPRACHE.id) {
  if (!karriere || stand.art !== 'auftritt' || stand.regie.moment !== 'einlass') return stand
  stand = warmWeiter(stand, karriere, sprache)
  const griff = z => z?.fingerprobe && !z.gemischt && !z.warm && !z.trezor && !z.bseite &&
    !z.fortsetzung && !z.danach && !z.oder && !z.stueck &&
    !z.wirkungen?.length && !z.geschenkt?.length && typeof z.ziel === 'string' && z.ziel.length === 1
  const rest = stand.regie.schlange
  const ueben = [...new Set(rest.filter(griff).map(z => z.ziel))].join('')
  if (!ueben) return stand
  const bekannt = [...'abcdefghijklmnopqrstuvwxyz '].filter((_, i) => karriere.daten.koennen.best[i]).join('')
  const block = lang => probe({ layout: LAYOUT, sprache: lang, textSprache: lang,
    ueben, bekannt, zielNr: karriere.ziel?.stufe ?? karriere.ziel?.nr })
  const alt = block(sprache === 'en' ? 'de' : 'en'), neu = block(sprache)
  let delta = 0, ersetzt = false
  const schlange = rest.map(z => {
    if (!griff(z)) return z
    const i = alt.findIndex(a => a.ziel === z.ziel && a.hinweis === z.hinweis)
    const n = neu[i]
    if (!n || n.ziel !== z.ziel) return z
    ersetzt = true
    delta += n.text.length - z.text.length
    return { ...z, text: n.text, anzeige: n.anzeige, hinweis: n.hinweis }
  })
  const gesamt = stand.regie.gesamt
  return ersetzt ? { ...stand, regie: { ...stand.regie, schlange, ...(Number.isFinite(gesamt) ? { gesamt: gesamt + delta } : {}) } } : stand
}

function warmWeiter(stand, karriere, sprache) {
  const r = stand.regie, s = stand.schreiben, hand = karriere.daten?.koennen
  if (!hand?.best || !hand.lauf || hand.layout !== LAYOUT.id ||
      !(s?.zeile?.warm || r.schlange.some(z => z?.warm))) return stand
  const bekannt = [...'abcdefghijklmnopqrstuvwxyz '].filter((_, i) => hand.best[i] > 0).join('')
  if (!/[a-z]/.test(bekannt)) return stand
  const wechsel = warmeSprache({ layout: LAYOUT, lang: sprache, bekannt, schwach: unsicher(hand) })
  // Keine Korrektur und keinen angefangenen Griff verlieren. Nur der Tipp
  // darf in diesem Fall wechseln. Eine bereits fertige Zeile bleibt gleich.
  const begonnen = s.pos !== 0 || s.fehlerHier || s.fehler || s.reihe?.length || stand.eingabe?.protokoll?.length
  const z = s.zeile && s.pos < s.zeile.text.length ? wechsel(s.zeile, begonnen) : s.zeile
  const schlange = r.schlange.map(q => wechsel(q, false))
  if (z === s.zeile && schlange.every((q, i) => q === r.schlange[i])) return stand
  const delta = schlange.reduce((n, q, i) => n + q.text.length - r.schlange[i].text.length,
    (z?.text.length ?? 0) - (s.zeile?.text.length ?? 0))
  const schreiben = z === s.zeile ? s : { ...s, zeile: z }
  // setzeFort lässt Schreiben die Wortgrenzen der noch leeren Zeile bilden.
  if (z?.text !== s.zeile?.text) delete schreiben.woerter
  return { ...stand, schreiben, regie: { ...r, schlange,
    ...(Number.isFinite(r.gesamt) ? { gesamt: r.gesamt + delta } : {}) } }
}
