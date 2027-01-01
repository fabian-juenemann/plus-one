/** Bus und sichtbare Zustände. Ein geplantes Wort ist noch kein hörbarer Griff.
 * Auch die leisen Zeichen folgen der Tafel, nie einem geratenen Lernstand. */
import { satz } from '../sprachen/aktiv.js'
import { befehl } from '../sprachen/befehle.js'
import { NEBELWORT } from '../licht/nebelmaschine.js'
import { DINGE } from '../licht/dinge.js'

const MUSIK = new Set(['ankommen', 'groove', 'rollen', 'ausklang'])
const PULT = new Set(['dumpf', 'hoehen_weg', 'hoehen_da', 'hihat', 'echo', 'hall', 'hall_clap', 'loop', 'loop_los', 'bass_weg', 'bass_da', 'kick_weg', 'kick_da'])
const STIMME = { hat: 'hut', klatsch: 'klatsch', holz: 'klatsch', stich: 'akkord', hoch: 'becken', ritt: 'becken' }
const ART = {
  rot: 'licht', weiss: 'licht', blau: 'licht', gold: 'licht', hell: 'licht', dunkel: 'licht', kugel: 'licht', strahl: 'licht', strahlen_weg: 'licht', halo: 'licht', laser: 'licht', blinder: 'licht', laternen_an: 'licht', laternen_aus: 'licht', strobo: 'blitz',
  nebel: 'nebel', faecher: 'bewegung', haare: 'bewegung', muetze: 'bewegung', nicken: 'bewegung', haende: 'bewegung', augen_zu: 'bewegung', blick: 'bewegung', winken: 'bewegung', zeigen: 'bewegung', huepfen: 'bewegung', laecheln: 'bewegung', trinken: 'bewegung',
  klick: 'geraeusch', holz: 'geraeusch', tropfen: 'geraeusch', ente: 'geraeusch', bahn: 'geraeusch', wind: 'geraeusch', schritte: 'geraeusch', stampfen: 'geraeusch', klappern: 'geraeusch', rille: 'geraeusch', regler: 'geraeusch', glas: 'geraeusch', stimme: 'geraeusch', summen: 'geraeusch', melodie: 'geraeusch', reden: 'geraeusch', lachen: 'geraeusch',
  still: 'still', bass: 'bass', kick: 'kick', bass_weg: 'bass_weg', bass_da: 'bass_da', kick_weg: 'kick_weg', kick_da: 'kick_da'
}
const FRUEH = satz('etwas früh'), SPAET = satz('etwas spät'), ZUSAMMEN = satz('alle zusammen'), NOCHMAL = satz('noch mal')

export function beobachte(g, { bus, raum = 'kstreet', anzeige, takt = () => false, sanft = () => true, schild, kombo = true }) {
  let z = null, stufe = 1, an = kombo, spielt = true, finger = null, zeile = null
  let probe = false, neu = null, still = false, feld = null, lobBei = null, rufBei = null, weg = null
  const hoere = (n, f) => bus.hoere(n, f)
  hoere('moment', e => {
    const m = e.nach
    raum = e.raum ?? raum; g.wechsel(m)
    spielt = !['einlass', 'rast', 'ausklang', 'ende'].includes(m)
    still = m === 'halt' || m === 'drop' || m === 'rast' || m === 'ende' || m === 'ausklang'
    if (e.art === 'frei' || m === 'rast') g.amOhr('ruhe', e.schlag)
    else if (m === 'uebergang') g.amOhr(e.taktmodus ? 'taktmix' : e.vonHand ? 'wechsel' : 'mischen', e.schlag)
    else if (m === 'halt' || !takt() && (m === 'aufbau' || m === 'einlass' || m === 'klein' || m === 'break' || m === 'gehen')) g.amOhr(m, e.schlag)
    if (m === 'drop' && !g.tafel?.ruf && !takt()) g.amOhr('eins', e.schlag)
  })
  hoere('zeile-neu', q => {
    if (weg) { g.sah(weg); weg = null }
    g.dialog = null; z = q; probe = q.klopfen || q.probe || q.messen || q.art === 'nachtbuch'
    finger = null; zeile = null; feld = null
    if (q.klopfen) return g.sah('klopfen')
    if (q.uebergabe) return
    if (q.oder?.schlussplatte) g.sah('letzte', q.oder.text)
    else if (q.hinweis) g.sah(q.probe ? 'heim' : 'hinweis', q.hinweis)
    if (q.geschenkt?.length) g.sah('blass', q.text, q.geschenkt)
    if (q.anzeige && q.anzeige !== q.text) g.sah('akzent', q.anzeige, q.text)
  })
  hoere('grau-weg', () => { if (feld === 'grau') { g.sah('zurueckgezogen'); feld = null } })
  hoere('grundstellung', e => { if (e.an) g.sah('heim') })
  hoere('kanal', e => { if (e.nr && e.zeichen) g.sah('kanal', e.zeichen) })
  hoere('taste-fest', e => g.sah('sicher', e.zeichen))
  hoere('taste-wieder', e => g.sah('wieder', e.zeichen))
  hoere('zeichen-neu', e => { neu = e.zeichen })
  hoere('lernweg', e => { if (e.grund === 'wort') { const id = e.lernt ? 'lernen' : 'alles'; if (g.pauseAb == null) g.sah(id); else weg = id } })
  hoere('taste', e => {
    if (e.geschenkt) return
    g.hand()
    if (z?.klopfen || z?.uebergabe) return
    if (!e.richtig) return g.sah('fehler', e.soll)
    if (e.still) { if (!e.erster) g.sah('nachholen', e.soll); return }
    if (e.hand && !still && g.moment !== 'einlass') g.sah('rand', e.zeichen)
    if (!still && e.zeichen !== ' ') g.sah('klang', e.zeichen)
    if (probe || still || e.zeichen === ' ') return
    g.sah('anschlag', e.zeichen)
    if (an && stufe >= 2) g.sah('spur', e.zeichen)
    if (an && stufe === 4) g.sah('band', e.zeichen)
  })
  hoere('wort', e => {
    if (probe || still) return
    g.sah('wort', e.text)
    if (an && stufe >= 3) g.sah('funken', e.text)
    if (NEBELWORT.test(e.text)) g.sah('nebel', e.text)
  })
  hoere('zeile', e => {
    if (probe || still) return
    if (e.sauber) g.sah(an && stufe === 4 ? 'loesen' : 'sauber', e.text)
    if (raum === 'rombus' && (e.sauber || e.genauigkeit >= .92)) g.amOhr('strahl', g.uhr.naechster?.(1))
  })
  hoere('schild', e => {
    if (e.text && !still && g.moment !== 'einlass' && (raum === 'trezor' || raum === 'rombus' || raum === 'kstreet')) g.amOhr('wortlicht', e.schlag, e.text)
  })
  hoere('neonwort', wort => g.sah('schild', wort))
  hoere('pause', () => g.sah('leiser'))
  hoere('zugabe', e => g.amOhr('zugabe', e.schlag))
  hoere('stueck-an', e => { if (e.stueck?.titel) g.amOhr('platte', e.schlag, e.stueck.titel) })
  // Sobald die große Aufschrift zurückweicht, wird das Spieltempo lesbar.
  let platte = null, bereit = null
  if (schild) g.spieler = () => {
    const i = schild.vorn, vorn = schild.platten[i], hinten = schild.platten[1-i]
    if (vorn && vorn !== platte && schild.seit[i] >= 32) {
      platte = vorn
      if (vorn.spieltempo || vorn.bpm) g.sah('welle', vorn.spieltempo ?? vorn.bpm)
    }
    if (hinten !== bereit) { bereit = hinten; if (bereit && !schild._bis) g.sah('naechste', bereit.titel) }
  }
  hoere('platten-wahl', () => {
    const a = g.tafel?.paar?.w?.seiten?.[0]
    g.sah('wahl', a?.titel?.text[a.marke ?? 0])
  })
  hoere('platte-gewaehlt', e => g.sah('gewaehlt', e.stueck.titel))
  hoere('platte-von-selbst', e => { if (!schild && e.stueck) g.sah('naechste', e.stueck.titel) })
  hoere('vorhin', e => { if (!e.gewusst) g.sah('aufloesung', e.stueck.titel) })
  hoere('platte-lichter', e => {
    const p = anzeige?.()
    if (e.lichter > 0 && !p?.ohneLichter && (!p || p.jetzt?.name === 'lichter')) g.sah('lichter', e.lichter)
  })
  hoere('kombo-an', e => { an = e.an })
  hoere('kombo-stand', e => {
    stufe = e.stufe
    if (!an || !spielt || probe) return
    if (e.anteil > 0 && e.stufe < 4 && !e.rettung && !still) g.sah('rohr', e.stufe, e.anteil)
    const r = g.dinge.rettung
    if (r && e.rettung && e.von) r.detail = 1 - e.rettung / e.von
    if (e.serie?.anteil > 0) g.sah('pads', e.serie.anteil)
  })
  hoere('kombo', e => {
    stufe = e.stufe
    if (e.art !== 'ab' && an) { g.erledigt('rettung'); g.erledigt('fehler') }
    if (an && spielt && !probe && e.art !== 'tuer') g.sah(e.art === 'ab' ? 'rettung' : e.art === 'zurueck' ? 'gerettet' : 'kombo', e.art === 'ab' ? e.vonGipfel ?? e.von : e.gipfel ?? e.stufe)
  })
  hoere('serie', e => {
    if (an && spielt) g.sah(e.art === 'ende' ? 'serieende' : e.art === 'bestwert' ? 'bestwert' : 'serie', e.n)
  })
  hoere('raumstufe', e => { if (an && spielt && e.stufe < e.von) g.amOhr('nachklang', e.schlag, e.von) })
  hoere('stufenklang', e => {
    const id = STIMME[e.rolle]
    if (an && spielt && id && g.jetzt() - g.dinge[id]?.zuletzt > 8) g.amOhr(id, e.schlag, e.stufe)
  })
  hoere('griff', e => {
    if (e.spaet) return g.amOhr('offen', e.schlag, e.spaet)
    if (!PULT.has(e.name)) return
    if (e.paar === 'fest' && !e.begrenzt && !e.einzeilig) g.sah('paar', e.name)
    if (e.paar === 'enger' && e.name === 'loop') return g.sah('enger')
    if (e.name === 'loop_los') return g.amOhr(e.paar ? 'freigabe' : 'loop_los', e.bis)
    g.sah(e.name)
  })
  hoere('wirkung', e => {
    if (e.paar || !e.wort || e.name === 'strobo' && sanft()) return
    if (e.name === 'klatschen') return g.amOhr('bewegung', e.schlag, e.wort)
    if ((e.name === 'bass' || e.name === 'kick') && !MUSIK.has(g.moment)) return
    const ding = DINGE[raum]?.[e.name] && !still && g.moment !== 'aufbau' && g.moment !== 'einlass'
    const id = ART[e.name] ?? (ding ? 'ding' : null)
    if (!id) return
    if (id === 'bass_weg' || id === 'kick_weg') g.sah(id)
    else g.amOhr(id, e.schlag, e.wort)
  })
  hoere('zuruf', e => g.amOhr('ruf', e.schlag, e.art))
  hoere('motiv', e => {
    for (let r = 0; r < 4; r++) for (const n of e.noten) {
      if (e.spielt?.(2 * r + (n.pos >> 4), n.pos % 16) !== false) return g.amOhr('motiv', e.schlag + r * 8 + n.pos / 4)
    }
  })
  hoere('motiv-heim', e => g.amOhr('motiv', e.schlag))

  // Auf der Tafel selbst entscheidet sich, was neben der Zeile Platz findet.
  g.reihe = (a, b, sichtbar, i) => {
    if (a === zeile) return
    zeile = a; feld = b && sichtbar && !b.hinweis ? b.fremd ? 'grau' : 'umbruch' : null
    if (feld) g.sah(feld, b.text, a.text)
    if (!z?.klopfen && !z?.uebergabe && z?.text[i] != null) g.sah('strich', z.text[i])
  }
  g.griff = (taste, h, gross, heben) => {
    if (!taste || taste === finger) return
    finger = taste
    const k = taste.zeichen
    if (g.dinge.strich && !z?.uebergabe) g.dinge.strich.wert = k
    if (k === ' ') g.sah('luecke')
    if (!h && heben == null) return
    g.sah('fader', k)
    if (taste.seit || taste.hoch) g.sah('kontur', k)
    g.sah(gross ? 'hand' : 'balken', k)
    if (k === ' ') g.sah('daumen', k)
    else if (heben != null) g.sah('heben', heben)
    else if (taste.umschalt != null) g.sah('shift', k)
    else if (gross && (taste.hoch || taste.seit)) g.sah(taste.hoch > 1 ? 'doppel' : 'pfeil', k)
    if (neu?.includes(k)) { g.sah('neu', k); neu = null }
  }
  g.fremd = q => {
    if (g.pauseAb != null) return
    g.dialog = q.raten ? 'raten' : q.text === 'Komm gut heim.' && q.hinweis ? 'bilanz'
      : q.zeilen ? 'ende' : q.worte?.includes('mehr bass') ? 'bassfrage'
      : q.worte?.includes('mehr Raum') ? 'platz'
      : q.worte?.includes('nacht') && q.worte.includes('takt') ? 'torwahl'
      : q.worte?.includes('wie immer') ? 'motto' : !q.worte ? 'stimmen' : null
    if (g.dialog && (g.dialog !== 'stimmen' || q.pos === 0)) g.sah(g.dialog, q.text)
  }
  g.rast = o => {
    if (o?.wort) g.sah(o.wort === 'weiter' || o.wort === befehl('weiter') ? 'weiter' : 'rein', o.wort)
  }
  g.ruf = (r, antwort) => {
    if (r.schlag !== rufBei) { rufBei = r.schlag; g.sah('drop', r.bild.text) }
    if (antwort && r.schlag !== lobBei) { lobBei = r.schlag; g.sah('antwort', r.lob.text) }
  }
  taktzeichen(g, hoere)
}

function taktzeichen(g, hoere) {
  let phase = '', hinweis = '', taste = '', anlauf = null, einsatz = null, sauber = null, mit = -Infinity
  let vor = false, spur = false, folge = 0, klingt = false, linie = false
  hoere('takt-note', e => {
    if (e.guete === 'genau' || e.guete === 'weich') {
      if (!klingt) { klingt = true; g.sah('taktstimme', e.zeichen) }
      if (++folge === 4 || folge === 8 || folge === 16 || folge === 32) g.sah('taktzahl', folge)
    } else folge = 0
    g.sah(e.guete, e.zeichen)
  })
  hoere('takt-taste', () => g.hand())
  hoere('takt-schicht', e => g.amOhr('schicht', e.schlag, e.name))
  hoere('takt-abschnitt', e => {
    if (e.art === 'vor') klingt = false
    if (e.art === 'wirbel') g.amOhr('wirbel', e.schlag)
    else if (e.art === 'spiel' && e.wort) g.amOhr('taktwort', e.schlag, e.wort)
  })
  hoere('takt-antwort', e => { if (e.getippt && e.treffer >= .6 * e.von) g.amOhr('applaus', e.schlag) })
  g.taktbild = b => {
    if (!b || g.pauseAb !== null) return
    const a = b.bahn, k = b.taste?.k
    if (!linie && a.schlaege?.length) { linie = true; g.sah('taktstrich') }
    if (k && k !== taste) { g.sah(taste && b.taste?.neu ? 'wechselgriff' : 'kappe', k); taste = k }
    if (a.anlauf != null && a.anlauf !== anlauf) { anlauf = a.anlauf; g.sah('anlauf') }
    if (a.einsatz != null && a.einsatz !== einsatz) { einsatz = a.einsatz; g.sah('einsatz') }
    if (b.phase !== phase) {
      phase = b.phase; vor = phase === 'vor'
      if (phase === 'zaehlen') g.sah('zahlen', b.zaehlt)
      else if (vor) g.sah('taktvor', k)
      else if (phase === 'dran') g.sah('ring', k)
      else if (phase === 'luft' && !a.noten.length) g.sah('taktluft')
      else if (phase === 'antwort') g.sah('taktantwort')
    }
    if (vor) for (let i = a.noten.length - 1; i >= 0; i--) {
      const n = a.noten[i]
      if (n.mit && n.s > mit) { mit = n.s; g.sah('taktmit', n.k); break }
    }
    if (a.sauber != null && a.sauber !== sauber) { sauber = a.sauber; g.sah('taktvoll') }
    if (b.spuren?.length) { if (!spur) g.sah('taktspur', null, b.spuren); spur = true } else spur = false
    if (hinweis !== b.hinweis) {
      hinweis = b.hinweis
      if (hinweis === FRUEH) g.sah('frueh', hinweis)
      if (hinweis === SPAET) g.sah('spaet', hinweis)
      if (hinweis === ZUSAMMEN || hinweis === NOCHMAL) g.sah('zusammen', hinweis)
    }
  }
}
