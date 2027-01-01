/** Verbindet Buch, Takt, Tafel und Speicher. */
import { liesSicher } from './kern/gaesteliste.js'
import { Bus } from './kern/bus.js'
import { Buch, kopiere } from './kern/buch/buch.js'
import { Sammler } from './kern/buch/sammler.js'
import { KOMBO, Kombo, liesSaetze, satz } from './kern/kombo.js'
import { KomboRaum, naechsteEins } from './kern/komboraum.js'
import { Zeitleiste, dateiname } from './kern/buch/zeitleiste.js'
import { TaktModus, Torwahl, darfWaehlen } from './kern/takt/modus.js'
/* Mitklopfen im Break */ const KLOPFSTELLEN = true
import { liesEinfuehrung, Uebergabe, ZumErstenMal } from './kern/einfuehrung.js'
import { Notizbuch } from './bild/notizbuch.js'
import { standName } from './layouts/aktiv.js'
import { SPRACHE, SPRACHEN, textPfad } from './sprachen/aktiv.js'
import { einfuehrungFuer } from './leseton.js'
import { Lauflicht, FLAECHE } from './bild/lauflicht.js'

/** Tageskopien aller Standdateien. @returns {Promise<string[]>} was ohne Kopie blieb */
export async function sichereStand(speicher, nacht = 'nacht') {
  const dateien = [standName('lernen'), 'einstellungen', nacht, standName('takt')]
  const l = await Promise.all(dateien.filter(n => n && !speicher.gesperrt?.has(n)).map(async n => await kopiere(speicher, n) ? null : n))
  return l.filter(Boolean)
}

export class BuchUndTakt {
  /**
   * @param {{speicher:{lies, schreibe}, bus, uhr, kern, regie, schreiben, klang, eingabe, tafel, eltern:HTMLElement, tonzeit:(t:number)=>number, raum:string, lernstand:any, klopfen:()=>object|null, darf:()=>boolean, einstellungen:object, anzeige?:()=>object|null, vorn?:()=>boolean}} o
   */
  constructor({ speicher, bus, uhr, kern, spieler = null, regie, schreiben, klang, eingabe, tafel, eltern, tonzeit, raum, lernstand, klopfen, darf, einstellungen, anzeige = () => null, vorn = () => document.hasFocus() && !document.hidden, holeText = p => fetch(p).then(r => r.ok ? r.text() : '') }) {
    Object.assign(this, { speicher, bus, uhr, kern, spieler, regie, schreiben, klang, eingabe, tafel, eltern, tonzeit, raum, lernstand, klopfen, darf, einstellungen, anzeige, vorn, holeText }); this.takte = 0; this.buch = new Buch(speicher); this.darfWaehlen = darfWaehlen(lernstand); /** @type {Uebergabe|null} */ this.uebergabe = null
  }
  /** Erst nach dem Laden mitzählen. */
  async lade(blatt, menuesprache = SPRACHE.id) {
    const { bus, kern, uhr, buch } = this, still = () => {}, offen = await buch.oeffne(this.lernstand, blatt), { stand, sicher } = await liesSicher(this.speicher.lies, standName('takt'))
    this.taktSicher = sicher
    const fehlt = []
    // Beim nächsten Ausfall die fehlenden Seiten mitnehmen.
    const nimm = async n => {
      if (await buch.nimm(n).catch(still)) return
      const seite = buch.naechte.find(x => x.von === n?.von)
      if (seite) fehlt.push(seite)
    }
    for (const n of buch.nachholen) if (!buch.hat(n)) await nimm(n)
    for (const h of [buch.frueher, buch.rest]) if (h && !buch.hat(h)) await nimm(new Sammler({ bus: new Bus(), roh: h, wann: () => h.bis, weg: () => h.weg ?? null, mass: buch.massstab(h.weg ?? null) }).schliesse())
    const vorher = new Map([...kern.modell.tasten].map(([k, v]) => [k, v.n])); this.sammler = new Sammler({ bus, mass: this.buch.massstab(kern.weg), weg: () => kern.weg, bekannt: k => vorher.get(k) ?? 0, raum: this.raum, roh: offen })
    if (fehlt.length) this.sammler.n.nachholen = fehlt
    else delete this.sammler.n.nachholen
    // Erst nach dem Zusammenführen und Zurücklesen das Nebenblatt freigeben.
    if (buch.zusammen && !fehlt.length && !buch.lesefehler) {
      const seite = this.sammler.alsJSON()
      try {
        await this.speicher.schreibe(buch.datei, seite)
        if (JSON.stringify(await this.speicher.lies(buch.datei)) === JSON.stringify(seite)) await this.speicher.schreibe('nachtbuch-neben', null)
      } catch {} // Beim nächsten Start noch einmal, von kennzeichnet jede Nacht eindeutig.
    }
    // Die Kombo richtet sich nach dem Spieler (kern/spieler.js, kombomass.js). Nach einem Neuladen geht sie weiter
    this.kombo = new Kombo({ bus, uhr, regie: this.regie, spieler: this.spieler, naechte: this.buch.naechte, eins: () => naechsteEins(uhr), roh: offen?.kombo }); this.komboraum = new KomboRaum({ bus, uhr, regie: this.regie, soll: this.kombo.stufe, gipfel: this.kombo.gipfel })
    const saetze = this.saetze = liesSaetze(await this.holeText(textPfad('texte/worte/kombo.txt')).catch(() => ''))
    const seit = this.sammler.n.von, leiste = await liesSicher(this.speicher.lies, dateiname(seit))
    this.leisteSicher = leiste.sicher && (!leiste.stand || leiste.stand.von === seit)
    this.leiste = new Zeitleiste({ bus, raum: this.raum, vorn: this.vorn, takt: () => !!this.takt?.an, von: seit, roh: offen && this.leisteSicher ? leiste.stand : null })
    const c = document.createElement('canvas'); c.id = 'lauflicht'; c.style.cssText = `position:absolute;left:${FLAECHE.x}px;top:${FLAECHE.y}px;pointer-events:none;opacity:0;transition:opacity .22s`; this.eltern.append(c); this.lauf = new Lauflicht({ canvas: c, farben: () => this.tafel.farben })
    this.takt = new TaktModus({ bus, uhr, regie: this.regie, schreiben: this.schreiben, klang: this.klang, kern, stand, eingabe: this.eingabe, tonzeit: this.tonzeit, klopfstellen: KLOPFSTELLEN, darf: () => this.darf() && !this.klopfen() /* unbekannte Kopfhörer: Das Licht käme zur falschen Zeit */, speichere: (n, d) => { if (sicher || n !== standName('takt')) this.speicher.schreibe(n, d).catch(still) }, zeige: an => { c.style.opacity = an ? 1 : 0; if (an) this.lauf.auf(); this.tafel.canvas.style.visibility = an ? 'hidden' : '' } })
    bus.hoere('takt-taste', e => { if (e.guete === null) this.lauf.druecke(performance.now()) }); bus.hoere('takt-note', e => this.lauf.zuende(e.schlag, performance.now(), e.guete))
    this.notizbuch = new Notizbuch({ eltern: this.eltern, ansicht: nacht => { const a = this.buch.blick(this.heute()).ansicht({ nacht, modell: kern.modell, offen: kern.offeneZeichen() }); if (a?.kombo) a.kombo = !KOMBO || this.einstellungen.ohneKombo ? null : { ...a.kombo, satz: satz(saetze, a.kombo.fall, a.nr) }; return a } })
    bus.hoere('serie', e => { if (e.art === 'bestwert' && saetze.bestwert?.length) this.bestwerte = (this.bestwerte ?? -1) + 1 })
    bus.hoere('zeile', () => this.sichere()); for (const n of ['takt-schicht', 'takt-runde']) bus.hoere(n, () => this.sichere()); this.stelleAnzeige(); if (offen?.kombo) bus.sende('kombo-stand', this.kombo.stand) // die Stufe von vorhin steht schon vor der ersten Taste da
    const pfad = 'texte/worte/einfuehrung.txt'
    const texte = await einfuehrungFuer(p => this.holeText(p), liesEinfuehrung, textPfad(pfad),
      textPfad(pfad, SPRACHEN[menuesprache] ?? SPRACHE))
    const jetzt = () => uhr.jetzt(), kurz = texte.uebergaben['übergabe kurz']
    this.anfang = kurz
    new ZumErstenMal({ bus, texte: texte.einmal, schon: kern.einmal, zeige: t => hinweis754(this.tafel,t), jetzt })
    if (kurz?.length && !kern.einmal.has('übergabe')) this.uebergabe = new Uebergabe({ raum: this.raum, schritte: kurz, bus, jetzt, zeige: z => this.tafel.zeige(z), setze: z => this.schreiben.setze(z), tasten: f => { this.eingabe.umleitung = f }, zeichen: () => kern.offeneZeichen(), fertig: () => { kern.einmal.add('übergabe'); this.danach() } })
    return this
  }
  /** Wahl oder Übergabe am Tor. */
  get waehlt() { return this.darfWaehlen || !!this.uebergabe }
  /** Auch beim Sprung durch die Tür und beim Verlassen mitten in einem
   * Wort gilt die letzte Taste. Das Format bleibt das des Sammlers. */
  standHeute() {
    this.sammler.n.dabei = this.leiste.bilanz()
    if (KOMBO) this.sammler.n.kombo = this.kombo.alsJSON()
    return this.sammler.alsJSON()
  }
  /** Die offene Seite zur Ansicht. */
  heute() {
    const s = this.sammler
    return new Sammler({ bus: new Bus(), roh: this.standHeute(), mass: s.mass, weg: s.weg, wann: () => s.n.bis }).schliesse()
  }
  stand() { return [...(this.buch.datei ? [[this.buch.datei, this.standHeute()]] : []), ...(this.leisteSicher ? [[this.leiste.name, this.leiste.alsJSON()]] : [])] }
  sichere() { for (const [n, d] of this.stand()) this.speicher.schreibe(n, d).catch(() => {}) }
  pause(an) { this.regie.wahl?.pause?.(an); this.leiste.pause(an); if (an) this.sichere() }
  /** Wer bleibt, schreibt auf derselben Seite weiter. */
  async schliesse() {
    const n = this.heute()
    await this.buch.nimm(n).catch(e => console.warn('Nachtbuch nicht gespeichert', e.message))
    if (this.buch.datei && this.buch.lesefehler && this.buch.naechte.at(-1)?.von === n.von) {
      this.sammler.n.nachtrag = n.anschlaege + n.takt.noten
      await this.speicher.schreibe(this.buch.datei, this.sammler.alsJSON()).catch(e => console.warn('Nacht nicht gespeichert', e.message))
    }
  }

  /** danach bekommt die Tasten zurück. */
  schlageAuf(danach) { const vor = this.eingabe.umleitung; this.eingabe.umleitung = (z, code) => this.notizbuch.tippe(z, code); this.leiste.buch(true); this.notizbuch.auf(() => { this.leiste.buch(false); this.eingabe.umleitung = vor; danach?.() }) }

  /** Die Wahl am Tor. nacht: so geht es weiter wie immer. */
  amTor(nacht) {
    const { regie, eingabe, kern } = this, frei = () => { eingabe.umleitung = null }; regie.wartet = true; this.danach = () => { regie.wartet = false; frei(); nacht() }
    const hinein = () => { if (this.uebergabe && !kern.einmal.has('übergabe')) this.uebergabe.beginne(); else this.danach() }; if (!this.darfWaehlen) return hinein()
    this.wahl = new Torwahl({ zeige: z => this.tafel.zeige(z), hatBuch: () => this.buch.naechte.length > 0 || !!this.heute().anschlaege, nacht: hinein, takt: () => { frei(); this.insTakt() }, buch: zurueck => this.schlageAuf(() => { eingabe.umleitung = z => this.wahl.tippe(z); zurueck() }) })
    eingabe.umleitung = z => this.wahl.tippe(z); this.wahl.auf()
  }
  /** In den Takt. Mit unbekannten Kopfhörern erst klopfen, sonst käme das Lauflicht zur falschen Zeit. z: „ohren“ mitten im Takt, dann ruht er so lange. */
  insTakt(z = this.klopfen()) {
    this.abmelden?.()
    if (!z) return this.takt.beginne()
    this.takt.ende(); this.regie.wartet = true; this.schreiben.setze(z)
    const ab = this.abmelden = this.bus.hoere('zeile', () => {
      if (this.abmelden !== ab) return
      this.abmelden = null; queueMicrotask(ab) // erst nach den übrigen Hörern aus der Liste nehmen
      this.schreiben.setze(null); this.takt.beginne()
    })
  }
  /** Die Hörprobe braucht Tafel und Tasten: So lange ruht der Takt-Modus, die Platte läuft im Groove weiter. wecke() holt ihn zurück. Ein Mitklopfen im Break ist damit vorbei. */
  ruhe() { this.ruht ||= this.takt.art === 'modus'; this.takt.ende() }
  wecke() { if (this.ruht) { this.ruht = false; this.takt.beginne() } }
  /** Die Wörter der Pause: das, was gerade nicht läuft, dazu das Buch. Das Schlusswort bleibt hinten. */
  worte(worte, { weiter, auf, tafel = null }) {
    const { schluss } = worte; for (const w of ['takt', 'nacht', 'buch', 'lichter', 'kombo', 'schluss']) delete worte[w]
    delete worte.mehr
    if (this.takt.art === 'modus') worte.nacht = () => { weiter(); this.takt.ende() }; else if (this.regie.moment !== 'einlass' && this.regie.moment !== 'ende' /* der Abschied läuft weiter und nähme dem Takt die Tasten */ && this.regie.raum !== 'weg' && !this.regie.wartet /* sonst steht noch eine Frage offen, etwa die nach dem Bass, und die Nacht käme nicht zurück */) worte.takt = () => { weiter(); this.insTakt() }
    worte.buch = () => { this.schlageAuf(auf) }; worte.lichter = () => { const E = this.einstellungen; E.ohneLichter = !E.ohneLichter; this.stelleAnzeige(); this.speicher.schreibe('einstellungen', E).catch(() => {}); if (SPRACHE.id === 'en') return E.ohneLichter ? 'Lights now show only in the book.' : 'Lights show on the deck after each record.'; return E.ohneLichter ? 'Am Pult stehen keine Lichter mehr. Im Buch schon.' : 'Nach jeder Platte stehen ihre Lichter kurz am Pult.' }; if (KOMBO) worte.kombo = () => { const E = this.einstellungen; E.ohneKombo = !E.ohneKombo; this.stelleAnzeige(); this.speicher.schreibe('einstellungen', E).catch(() => {}); return satz(this.saetze, E.ohneKombo ? 'aus' : 'an', 0) }; if (tafel) { tafel.selten = ['ohren', 'lichter', 'kombo', 'lauter', 'leiser'].filter(w => w in worte); worte.mehr = () => { tafel.mehr = true } } if (schluss) worte.schluss = schluss; return worte
  }
  stelleAnzeige() { const a = this.anzeige(); if (a) { a.ohneLichter = !!this.einstellungen.ohneLichter; a.ohneKombo = !KOMBO || !!this.einstellungen.ohneKombo } const an = KOMBO && !this.einstellungen.ohneKombo; if (this.kombo) this.kombo.an = an; if (this.tafel.serie) { this.tafel.serie.an = an; if (a) a.zeichen = this.tafel.serie } this.komboraum?.schalte(KOMBO && !this.einstellungen.ohneKombo) }
  /** Gleich steht die Pausentafel da: Das Buch geht zu, und die Tafel ist wieder zu sehen. Vor jeder Pause rufen, auch wenn dann doch keine kommt. */
  vorPause() { this.notizbuch.zu(); if (this.takt.an) this.takt.zeige(false) }
  get wartet() { return !!(this.wahl?.offen || this.uebergabe?.offen) }
  nachPause() { if (this.uebergabe?.offen) { this.uebergabe.nochmal(); return true } if (this.wartet) { this.eingabe.umleitung = z => this.wahl.tippe(z); this.wahl.nochmal(); return true } return this.takt.nachPause() }
  tick() { this.komboraum.tick(); this.uebergabe?.tick(); this.takt.tick(); this.gerade?.tick(); if (++this.takte % 40 === 0) this.leiste.tick() } // rund einmal in der Sekunde
  bild(jetzt) { if (!this.takt.an) return; const bild = this.takt.runde.bild(); this.gerade?.taktbild(bild); this.lauf.zeichne(bild, { jetzt }) }
}

function hinweis754(tafel,t){
 const vorher=tafel.leise
 tafel.fluester?.(t)
 const jetzt=tafel.leise
 if(jetzt&&jetzt!==vorher&&Object.isExtensible(jetzt))jetzt.hinweis754=true
}
