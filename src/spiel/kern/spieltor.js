/** Eine Instanz je Abend. Beim zweiten Einlass müssen alle Hörer,
 * die beiden Wecker und das alte Schreibfenster wirklich weg sein. */
import { LAYOUT } from '../layouts/aktiv.js'
import { SPRACHE } from '../sprachen/aktiv.js'
import { TASTEN } from './lernen/tastatur.js'
import { Schreibfenster, trenne, standPfad, liesSicher, ohneStand } from './gaesteliste.js'
import { KeinEintritt } from './eintritt.js'
import { oeffne } from '../anfang/filter.js'

export const belegung = () => LAYOUT.id + '/' + SPRACHE.id

export function spieltor(eintritt, bisher, hole) {
  const WER = eintritt ? eintritt.ohneStand ? null : eintritt.wer : bisher
  const fenster = new Schreibfenster(WER), gesperrt = new Set()
  // Ohne Stand wird heute nichts gespeichert, das steht da. Der Raumwechsel und das Ende gehen trotzdem.
  async function schicke(n, d) {
    if (gesperrt.has(n) || tor.ohneStand || tor.vorbei) return
    // Beim Laden sind nur die Tageskopie und das Zusammenführen alter
    // Buchseiten mit Rücklesen erlaubt. Kein Stand aus der neuen Regie.
    if (speicher.vorEinlass && (tor.einstieg.spiel ||
      !/-kopie-\d{4}-\d{2}-\d{2}$/.test(n) && !/^nachtbuch(?:-auftritt(?:-neben)?)?$/.test(n))) return
    return fenster.schreibe(n, d)
  }
  const speicher = {
    get vorEinlass() { return tor.verdeckt && tor.einstieg?.art === 'auftritt' },
    gesperrt, lies: n => !WER && tor.ohneStand ? Promise.resolve(null) : hole(standPfad(n, WER?.id)),
    async schreibe(n, d) {
      if (n !== 'einstellungen' || !WER) return schicke(n, d)
      const { geraet, mensch } = trenne(d)
      if (geraet.versatz && typeof geraet.versatz === 'object' && !Object.keys(geraet.versatz).length) delete geraet.versatz
      await Promise.all([...(Object.keys(geraet).length ? [schicke('geraet', geraet)] : []), schicke(n, mensch)])
    }
  }
  async function liesStand(name) {
    const { stand, sicher } = await liesSicher(speicher.lies, name)
    if (!sicher) gesperrt.add(name)
    return stand
  }
  const speichere = (n, d) => speicher.schreibe(n, d).catch(() => {})
  const leben = new AbortController(), { signal } = leben
  const fristen = new Set(), wecker = new Set()
  const ladesignal = eintritt?.ladesignal
  const abbrechen = () => { if (tor.verdeckt) tor.schliesse() }
  const hoere = (ziel, art, fn, o) => ziel?.addEventListener?.(art, fn,
    { ...(typeof o === 'boolean' ? { capture: o } : o), signal })
  const horche = (...a) => hoere(globalThis, ...a)
  function loeseVorraum() {
    tor.liesWeiter?.()
    tor.liesWeiter = null
    tor.ton?.beende()
    tor.ton = tor.katalog = tor.aenderungen = null
    tor.startplatte = tor.startpaar = null
  }
  const tor = {
    // Ohne bestätigten Gast bleiben alle Standdateien geschlossen.
    ohneStand: eintritt ? !!eintritt.ohneStand : ohneStand,
    verdeckt: !!eintritt,
    // Die Vorhörquelle gehört ab hier diesem Tor, auch vor der ersten Freigabe.
    ton: eintritt?.ton, kontext: eintritt?.ton?.ctx,
    signal, WER, fenster, speicher, speichere, liesStand, gesperrt,
    async starte(lade) {
      try {
        signal.throwIfAborted()
        const spiel = await lade(tor)
        signal.throwIfAborted()
        tor.trenne1695?.(); tor.kurs1695?.()
        delete tor.trenne1695; delete tor.kurs1695
        return window.spiel = spiel
      } catch (e) {
        delete tor.trenne1695; delete tor.kurs1695
        signal.throwIfAborted()
        // Eine gesperrte Direktadresse ist kein Absturz des gemerkten Abends.
        if (!(e instanceof KeinEintritt) && !tor.verdeckt && globalThis.zumPlakat &&
            (e?.code === 'B1304_LICHT' || tor.raumfehler1321 && tor.raumfehler1321.ursache === e)) {
          const alt = tor.einstieg?.wieder
          const meldung1321 = { art: tor.einstieg?.art, gast: tor.WER?.id,
            raum: tor.raumfehler1321?.ort ?? alt?.raum, fortsetzen: !!alt }
          tor.schliesse()
          return globalThis.zumPlakat(false, { meldung1321 }, !!tor.stumm)
        }
        if (e instanceof KeinEintritt || e?.code === 'B1304_LICHT') {
          tor.schliesse()
          if (tor.verdeckt) throw e
          if (globalThis.zumPlakat) return globalThis.zumPlakat()
          return location.replace('/raumwahl/index.html')
        }
        if (e?.code === 'B185_BPTC' || e?.code === 'B185_VERTEX') {
          tor.schliesse()
          if (tor.verdeckt) throw e
          if (globalThis.zumPlakat) return globalThis.zumPlakat(false, { grafik185: e.code }, !!tor.stumm)
          return location.replace('/raumwahl/index.html')
        }
        console.error(e)
        if (tor.verdeckt) { tor.schliesse(); throw e }
        fenster.kanal?.close()
        tor.kontext?.close?.().catch(() => {})
        const w = tor.einstieg?.wieder
        if (w && !w.art && !tor.prueft) { await speichere('nacht', null); return location.reload() }
        const en295=(tor.menuesprache??SPRACHE.id)==='en'
        document.title=en295?'Error':'Fehler'
        document.getElementById('warten')?.remove()
        const zeichen = document.getElementById('zeichen')
        zeichen.style.opacity = 1
        zeichen.textContent = (en295 ? 'The game could not start. ' : 'Das Spiel konnte nicht starten: ') + e.message
      }
    },
    kontextFuerSpiel() {
      signal.throwIfAborted()
      return tor.kontext ??= tor.ton?.ctx ?? new AudioContext({ latencyHint: 'interactive', sampleRate: 48000 })
    },
    addEventListener: horche, hoere, ziel: { addEventListener: horche },
    setInterval(fn, ms) { const i = globalThis.setInterval(fn, ms); wecker.add(i); return i },
    setTimeout(fn, ms) {
      const i = globalThis.setTimeout(() => { fristen.delete(i); if (!signal.aborted) fn() }, ms)
      fristen.add(i)
      return i
    },
    async freigabe() {
      if (!tor.verdeckt) return fenster.dran
      // Die bestehende Freigabe wartet fünf Sekunden auf ein altes Fenster.
      // Ohne Bestätigung dieses Servers wird ausschließlich lokal gespielt.
      signal.throwIfAborted()
      let timer
      const warte = Promise.withResolvers()
      const ab = () => warte.reject(signal.reason)
      signal.addEventListener('abort', ab, { once: true })
      try {
        timer = setTimeout(() => warte.reject(Error('Keine Verbindung.')), 6500)
        await Promise.race([fenster.dran, warte.promise])
        signal.throwIfAborted()
      } catch {
        signal.throwIfAborted()
        tor.ohneStand = true
        fenster.abgegeben = true
        fenster.kanal?.close()
        eintritt?.melde?.('Heute ohne Speichern.')
      } finally {
        clearTimeout(timer)
        signal.removeEventListener('abort', ab)
      }
    },
    setze(einstieg) {
      signal.throwIfAborted()
      tor.einstieg = einstieg
      if (!eintritt) return
      tor.gewarnt = eintritt.gewarnt
      tor.stumm = !!eintritt.stumm
      tor.leicht = !!eintritt.leicht
      tor.menuesprache = eintritt.menuesprache ?? SPRACHE.id
      // Nur der Menüübergang des bestätigten Gasts belegt das Kapitel.
      tor.kapitel = WER?.id && eintritt.einladung?.id !== WER.id ? null : eintritt.kapitel
      tor.geschichte = eintritt.geschichte
      if (einstieg.art === 'auftritt' && eintritt.neu) {
        einstieg.wahl.neu = true
        if (tor.geschichte?.warm || (tor.geschichte?.zweiterBarn && tor.geschichte.vorlauf) ||
            (eintritt.kapitel === 11 && tor.geschichte?.vorlauf === true)) einstieg.nurWennFrei = true
      }
      tor.lehrstand = eintritt.lehrstand
      tor.katalog = eintritt.katalog
      if ((einstieg.art === 'auftritt' || einstieg.art === 'ort') && !tor.geschichte?.bseite &&
          typeof eintritt.startplatte === 'string' && eintritt.startpaar) {
        tor.startplatte = eintritt.startplatte
        tor.startpaar = eintritt.startpaar
      }
      tor.aenderungen = eintritt.aenderungen
      if (tor.ohneStand) {
        // Die bereits angezeigte Karte desselben Gasts bleibt bei
        // verlorener Freigabe lesbar. Keine Datei laden oder schreiben.
        const k = einstieg.art === 'auftritt' && WER?.id && eintritt.einladung?.id === WER.id
          ? eintritt.einladung.karriere : null
        speicher.lies = async n => n === 'karriere' ? k : null
        speicher.schreibe = async () => {}
        fenster.abgegeben = true
      }
      einstieg.frisch = eintritt.neu && einstieg.normal
      eintritt = null
    },
    async einstellungen(laden) {
      const alt = await laden
      return tor.aenderungen ? { ...alt, ...tor.aenderungen } : alt
    },
    pult(ctx, summe, uhr, Mischer) {
      if (!tor.ton) return new Mischer(ctx, uhr)
      tor.ton.abgeben(summe)
      return tor.ton.mischer
    },
    // Anderer Titel als im Comic. Die Tür bleibt während des Ladens
    // hörbar. Erst unmittelbar vor beginne() die gemeinsame Eins setzen.
    wechsel(tuer, s, raum) {
      const uhr = tor.ton?.uhr
      if (!uhr || !s || s.id !== tor.startplatte || tor.startpaar?.raum !== raum ||
          !tuer?.laeuft || tuer.vorbei || tuer.passt(s, raum) ||
          !(tuer.takt > 0) || !Number.isFinite(tuer.takt) || !Number.isFinite(tuer.t0)) return null
      const bpm = s.spieltempo ?? s.bpm
      return () => {
        const jetzt = uhr.jetzt()
        const nr = Math.max(0, Math.ceil((jetzt + .36 - tuer.t0) / tuer.takt))
        const eins = tuer.t0 + nr * tuer.takt
        uhr.stufen = [{ schlag: 0, zeit: eins - 240 / bpm, bpm }]
        if (tuer.laeuft && !tuer.vorbei) {
          const pegel = tuer.laut.bei(jetzt)
          // zu entfernt die alten Hörer und plant das Quellenende.
          // Bis zum selben kurzen Schnitt wie am Deck den Pegel halten.
          tuer.zu(eins - jetzt)
          tuer.laut.auf(pegel, jetzt, .005, pegel)
          tuer.laut.auf(0, eins - .006, .008, pegel)
        }
        return 4
      }
    },
    async ersterBlick(bild, buehne) {
      // Erst wenn ein echtes Bild abgegeben wurde, bekommt das Deck
      // seinen Schlag. Der übliche Bildruf läuft von hier an weiter.
      const ab = buehne?.nr ?? -1
      requestAnimationFrame(bild)
      do { await new Promise(f => requestAnimationFrame(f)) }
      while (buehne && buehne.nr === ab && !signal.aborted)
    },
    einsatz(durch, uhr, beginn, mischer, regie, fortgesetzt) {
      if (!tor.verdeckt) return
      tor.zeit = fortgesetzt ? uhr.jetzt() + .35 : uhr.zeitFuer(beginn) + uhr.versatz
      if (durch) oeffne(mischer.vorn, uhr, beginn, regie.moment === 'einlass')
    },
    offen() {
      if (!tor.verdeckt || tor.vorbei || tor.einstieg?.geht) return
      const auftritt = speicher.vorEinlass
      // Das andere Fenster kann schon auf das Ende der Tageskopie warten.
      // Auch seine spätere Abfrage von stand() muss dann leer bleiben.
      if (auftritt && (fenster.gesperrt || fenster.abgegeben)) tor.ohneStand = true
      tor.verdeckt = false
      ladesignal?.removeEventListener('abort', abbrechen)
      loeseVorraum()
      if (auftritt && !fenster.gesperrt) tor.einstieg.aufgelegt()
    },
    // Beim Zurückgehen ist alles bereits bestätigt. Ein sauberer Weg
    // zur Tür ist kein Absturz derselben unterbrochenen Nacht.
    verbinde(spiel, einstieg, beende) {
      signal.throwIfAborted()
      if (!globalThis.zumPlakat) return spiel
      spiel.tor = tor
      // Die erste Zeile darf sich hinter dem Schild aufbauen. Ihre
      // Lesezeit läuft aber erst, wenn man die Tafel auch sehen kann.
      const u = spiel.bt.uebergabe
      if (tor.verdeckt && u?.offen && u.schritt?.art === 'sagt') {
        const jetzt = u.jetzt
        u.jetzt = () => Math.min(u.seit + .7, jetzt())
        tor.liesWeiter = () => {
          const dauer = u.jetzt() - u.seit
          u.jetzt = jetzt
          u.seit = jetzt() - dauer
        }
      }
      tor.beende = beende
      tor.spiel = spiel
      tor.ausgang = (adresse, meldung1321) => {
        const stumm = spiel.stumm ?? tor.stumm
        tor.schliesse()
        globalThis.zumPlakat(tor.spielerwahl === true, tor.einladung ?? (meldung1321 ? { meldung1321 } : undefined), stumm)
      }
      const zumAnfang = () => einstieg.zurueck?.()
      horche('popstate', () => {
        history.replaceState(null, '', tor.adresse)
        zumAnfang()
      })
      tor.adresse = location.pathname + location.search
      maus(hoere, spiel, einstieg, zumAnfang, signal)
      return spiel
    },
    schliesse() {
      if (signal.aborted) return
      tor.vorbei = true
      leben.abort()
      for (const id of fristen) clearTimeout(id)
      for (const id of wecker) clearInterval(id)
      const f = tor.fenster, s = tor.spiel, ctx = s?.ctx ?? tor.kontext
      try {
        loeseVorraum()
        if (f) { f.gesperrt = f.abgegeben = true; f.kanal?.close() }
        tor.beende?.()
        if (s) {
          s.halt()
          s.nacht.verlasse()
          s.koffer?.behalte?.(null)
          s.ladeplan.dispose()
          try { s.buehne?.dispose() } catch (e) { console.warn('Bühne', e.message) }
        }
      } finally {
        if (s && globalThis.spiel === s) delete globalThis.spiel
        tor.spiel = tor.kontext = null
        if (ctx && ctx.state !== 'closed') ctx.close?.()?.catch?.(() => {})
      }
    }
  }
  if (ladesignal?.aborted) abbrechen()
  else ladesignal?.addEventListener('abort', abbrechen, { once: true, signal })
  return tor
}

/** Die Maus schreibt über dieselbe Eingabe wie die Tastatur. Solange
 * jemand tippt, bleibt das Pult frei. Nur eine Mausbewegung holt die Zeile. */
function maus(hoere, spiel, einstieg, heim, signal) {
  const { tasten, ruht } = einstieg.spiel
  const feld = document.createElement('section')
  feld.id = 'maus'
  feld.style.cssText = 'position:fixed;bottom:0;left:0;right:0;text-align:center;z-index:4;cursor:auto;font:600 max(26px,2.4vh) Arial,sans-serif'
  feld.hidden = true
  document.body.append(feld)
  let reihen = false, gross = false, an = false, timer
  const schreibe = (key, code, shiftKey = false) => {
    an = true
    try {
      for (const art of ['keydown', 'keyup']) {
        const e = new KeyboardEvent(art, { code, key, shiftKey, bubbles: true, cancelable: true })
        dispatchEvent(Object.assign(e, { maustaste: true }))
      }
    }
    finally { an = false }
  }
  function knopf(t, fn, eltern = feld) {
    const b = document.createElement('button')
    b.style.cssText = 'background:#10100f;color:#faf7ed;font:inherit;min-height:44px;min-width:50px;border:1px solid #625f55;padding:4px 12px;cursor:pointer'
    b.type = 'button'; b.textContent = t
    b.onclick = () => { fn(); if (feld.isConnected) male() }
    eltern.append(b)
  }
  function male() {
    const en = (spiel.tor.menuesprache ?? SPRACHE.id) === 'en'
    feld.setAttribute('aria-label', en ? 'Controls' : 'Bedienung')
    feld.replaceChildren()
    const buch = spiel.bt.notizbuch.offen
    const pause = ruht(), ende = einstieg.spiel.heim.offen
    if (reihen) {
      if (einstieg.spiel.karriere && !pause && !ende && !buch) {
        const hinweis = document.createElement('div')
        hinweis.style.cssText = 'background:#10100f;font-size:.75em;padding:.35em'
        hinweis.textContent = en
          ? 'Use your keyboard to earn invitations and complete the dress rehearsal.'
          : 'Für Einladungen und die Generalprobe auf der Tastatur tippen.'
        feld.append(hinweis)
      }
      for (let i = 0; i < 4; i++) {
        const l = document.createElement('div')
        feld.append(l)
        for (const k of TASTEN.filter(k => k.y === i)) {
          const t = gross ? k.gross : k.klein
          knopf(t, () => { schreibe(t, k.code, gross); gross = false }, l)
        }
      }
      knopf(en ? 'Shift' : 'Umschalt', () => { gross = !gross })
      knopf(en ? 'Space' : 'Leer', () => schreibe(' ', 'Space'))
      knopf(en ? 'Enter' : 'Eingabe', () => schreibe('Enter', 'Enter'))
    }
    if (!ende && !buch && !einstieg.takt) knopf(pause ? (en ? 'Resume' : 'Weiter') : 'Pause', () => spiel.pause(!pause))
    if (buch) knopf(en ? 'Close book' : 'Buch zu', () => tasten.Escape())
    else if (pause || ende || einstieg.takt) knopf(en ? 'Back to menu' : 'Zum Anfang', heim)
    knopf(en ? (reihen ? 'Hide keys' : 'Keys') : (reihen ? 'Tasten zu' : 'Tasten'), () => { reihen = !reihen })
    knopf(en ? 'Soft light' : 'Sanft', () => tasten.F9())
  }
  // Direktadressen können ebenfalls erstmals die große Frage zeigen.
  if (spiel.lichtwahl.offen) {
    const schild = document.getElementById('warnschild')
    if (schild) {
      schild.style.cursor = 'auto'
      hoere(schild, 'click', e => {
        const wort = e.target.closest?.('[data-licht]')?.dataset.licht
        if (wort && spiel.lichtwahl.offen) for (const z of wort) spiel.lichtwahl.tippe(z)
      })
    }
  }
  const weg = () => { feld.hidden = true; document.body.style.cursor = ''; reihen = false }
  signal.addEventListener('abort', () => { clearTimeout(timer); weg(); feld.remove?.() }, { once: true })
  hoere(window, 'keydown', () => { if (!an) weg() }, true)
  hoere(window, 'pointermove', () => {
    if (spiel.lichtwahl.offen) return
    if (feld.hidden) { document.body.style.cursor = 'auto'; feld.hidden = false; male() }
    clearTimeout(timer)
    timer = setTimeout(() => { if (!reihen && !feld.matches(':hover')) weg() }, 2400)
  })
}
