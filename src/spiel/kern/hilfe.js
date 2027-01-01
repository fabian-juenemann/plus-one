/** Eine Pause, zwei getrennte Hände. Die Probe und die Übergabe haben
 * ihren eigenen Schreibzustand. Sie können die Nacht weder spielen noch
 * fortschreiben. Enter gibt die Hand an das vorhandene „weiter“ zurück. */
import { SPRACHE } from '../sprachen/aktiv.js'
import { befehl } from '../sprachen/befehle.js'
import { Bus } from './bus.js'
import { Schreiben } from './schreiben.js'
import { Kombo } from './kombo.js'
import { Uebergabe } from './einfuehrung.js'
import { zeichenBis } from './lernen/stufen.js'
import { Gerade, liesAntworten } from './gerade.js'
import { FARBE, griff } from '../bild/finger.js'
import { maleAntwort } from '../bild/antwort.js'

const SCHILD = {
  strahl: '╱', blitz: 'F9', taktstrich: '│  ╷  ╷  ╷',
  klopfen: '● ● ● ●', kanal: '▂ ▃ ▅ ▇', klang: '·  •  ·', rand: '▏       ▕', bestwert: 'BESTE SERIE',
  serieende: 'SERIE', naechste: 'NÄCHSTE', raten: '••• ••••', aufbau: '▁ ▂ ▃ ▅ ▇', halt: '·', eins: '▇   ▇   ▇',
  motiv: '•  · ·   •  ·', leiser: '▆ ▄ ▂', stimmen: '...', torwahl: 'nacht   takt', motto: 'passt', bassfrage: 'mehr bass',
  platz: 'mehr Raum', einlass: 'Tor', wechsel: '▇ ▅ ▃ ▂ ▃ ▅ ▇', mischen: '▇ ▅ ▃   ▃ ▅ ▇', break: '▅ ▁ ▁ ▅', klein: '▅ ▁ ▅',
  weiter: 'weiter', rein: 'wieder rein', ruhe: '...', gehen: '...', lernen: 'lernen', alles: 'alles', zugabe: '↻',
  dumpf: 'FILTER', hoehen_weg: 'HÖHEN', hoehen_da: 'HÖHEN offen', hihat: 'HI-HAT', hall: 'HALL 2,5 s', hall_clap: 'HALL CLAP',
  echo: 'ECHO 3/4', loop: 'LOOP 1', enger: 'LOOP 1/2', loop_los: 'LOOP aus', freigabe: 'LOOP aus',
  bass_weg: 'BASS aus', kick_weg: 'KICK aus', bass_da: 'BASS', kick_da: 'KICK',
  zahlen: '4  3  2  1', taktstimme: '·  ·  •  •', wirbel: '•   •  • • ••', zusammen: 'Alle zusammen.',
  taktantwort: '·  ·  ·', taktvoll: '● ● ● ●', taktluft: '○', applaus: '●   ●   ●'
}

const en = SPRACHE.id === 'en'
if (en) Object.assign(SCHILD, {
  bestwert: 'BEST STREAK', serieende: 'STREAK', naechste: 'NEXT',
  torwahl: 'night   rhythm', motto: befehl('passt'), bassfrage: befehl('mehr bass'),
  platz: 'more room', einlass: 'Gate', weiter: befehl('weiter'), rein: befehl('wieder rein'),
  lernen: befehl('lernen'), alles: befehl('alles'), hoehen_weg: 'HIGHS', hoehen_da: 'HIGHS on',
  hall: 'REVERB 2.5 s', hall_clap: 'CLAP REVERB', loop_los: 'LOOP off', freigabe: 'LOOP off',
  bass_weg: 'BASS off', kick_weg: 'KICK off', zusammen: 'All together.'
})

export function mitZeichen(e) {
  const { id, wert } = e
  let zeichen = SCHILD[id] ?? wert
  if (id === 'welle') zeichen = Number(wert).toFixed(1)
  if (id === 'lichter') zeichen = (en ? 'LIGHTS +' : 'LICHTER +') + wert
  if (id === 'serie') zeichen = (en ? 'STREAK ' : 'SERIE ') + wert
  if (id === 'paar' || id === 'offen') zeichen = SCHILD[wert]
  if (id === 'ruf') zeichen = wert === 'pfiff' ? (en ? 'Whistle' : 'Pfiff') : (en ? 'Shout' : 'Ruf')
  const k = id === 'heben' ? (wert === 0 ? 'J' : 'F') : typeof wert === 'string' && wert.length === 1 ? wert : null
  if (typeof zeichen === 'string' && zeichen.length > 14) zeichen = zeichen.slice(0, 13) + '…'
  return { ...e, griff: k ? griff(k) : null, zeichen }
}

const ANSCHLAG = new Set(['strich', 'fehler', 'hand', 'pfeil', 'balken', 'kontur', 'anschlag', 'wort', 'daumen', 'luecke', 'shift', 'heben', 'doppel', 'blass', 'akzent'])
/** Für die Stufen dieselbe Zählung wie am ersten Abend. Für die
 * anderen Zeichen reicht eine Zeile, die man direkt abschreibt. */
export function versuch(e) {
  const id = e.id, retten = id === 'rettung' || id === 'gerettet'
  const stufe = id === 'kombo' || id === 'rohr' || retten
  if (!stufe && !ANSCHLAG.has(id)) return null
  const ziel = retten && e.wert >= 2 && e.wert <= 4 ? e.wert : 2
  const text = en ? (
    retten ? [null, null, 'quiet', 'keyboard', 'record crate'][ziel] : stufe ? 'keep this going'
      : id === 'daumen' || id === 'luecke' ? 'go go' : id === 'shift' || id === 'heben' ? 'Day'
      : id === 'akzent' ? 'cafe' : id === 'doppel' ? '12' : id === 'pfeil' || id === 'kontur' ? 'red' : 'day'
  ) : retten ? [null, null, 'leise', 'tastatur', 'plattenkiste'][ziel] : stufe ? 'alle sind dabei'
    : id === 'daumen' || id === 'luecke' ? 'da da' : id === 'shift' || id === 'heben' ? 'Das'
    : id === 'akzent' ? 'cafe' : id === 'doppel' ? '12' : id === 'pfeil' || id === 'kontur' ? 'rot' : 'das'
  const zeile = { text, geschenkt: id === 'blass' ? [1] : [] }
  const p = { text: id === 'akzent' ? 'café' : text, pos: 0, geschenkt: zeile.geschenkt, ergebnis: null }
  let schreiben, kombo
  function zeichne() {
    p.pos = schreiben.pos
    if (kombo) {
      const k = kombo.stand
      p.ergebnis = { id: k.rettung ? 'rettung' : k.stufe > 1 ? 'kombo' : 'rohr', wert: k.ziel,
        anteil: k.rettung ? 1 - k.rettung / k.von : k.anteil }
    } else {
      const k = schreiben.erwartet, g = griff(k)
      const was = schreiben.fehlerHier ? 'fehler' : id === 'anschlag' && p.pos ? 'anschlag'
        : schreiben.fertig ? null : k === ' ' ? 'daumen' : id === 'balken' ? id
        : id === 'heben' && p.pos === 1 ? 'heben' : g.umschalt != null ? 'shift'
        : g.hoch > 1 ? 'doppel' : g.hoch || g.seit ? 'pfeil' : 'hand'
      p.ergebnis = was && mitZeichen({ id: was, wert: was === 'heben' ? griff(text[0]).umschalt : was === 'anschlag' ? text[p.pos - 1] : k })
    }
  }
  function bereit() {
    const bus = new Bus()
    schreiben = new Schreiben(bus); schreiben.setze(zeile)
    if (stufe) kombo = new Kombo({ bus })
    if (retten) {
      for (let i = 0; i < kombo.schwellen[ziel - 2]; i++) kombo.richtig(i)
      kombo.fehler(100)
    }
    zeichne()
  }
  bereit()
  p.tippe = z => {
    if (schreiben.fertig) bereit()
    // Die Stufenprobe übt nur die richtige Folge. Ein fremder Griff
    // verstärkt die Marke, er setzt das begonnene Wort nicht zurück.
    if (stufe && z !== schreiben.erwartet) { p.daneben = true; return }
    p.daneben = false
    schreiben.tippe(z, performance.now()); schenke(schreiben); zeichne()
  }
  return p
}

function schenke(s) {
  while (!s.fertig && s.zeile.geschenkt.includes(s.pos)) s.tippe(s.erwartet, performance.now(), { geschenkt: true })
}

export class Hilfe {
  constructor({ bt, uebersicht, weiter, texte, sanft, schild, sichere, verberge, zeit = () => performance.now() / 1000 }) {
    Object.assign(this, { bt, uebersicht, weiter, zeit, verberge })
    const { bus, uhr, kern, regie, schreiben, tafel, einstellungen } = bt
    this.tafel = tafel
    const zeiten = einstellungen.hilfezeiten = Array.isArray(einstellungen.hilfezeiten) ? einstellungen.hilfezeiten.filter(Number.isFinite).slice(-6) : []
    this.gerade = bt.gerade = tafel.gerade = new Gerade({
      bus, uhr, tafel, raum: bt.raum, saetze: liesAntworten(texte), schon: kern.einmal, zeiten, sichere, sanft, schild, kombo: !einstellungen.ohneKombo, anzeige: bt.anzeige, takt: () => !!bt.takt?.an,
      frei: () => {
        const a = tafel.reihen[tafel.reihe], b = tafel.reihen[tafel.reihe + 1]
        return a && (!b || b.fremd && !b.hinweis) && !tafel.leise && !tafel.vorher && !tafel.ruhe && !tafel.paar?.w && !tafel.ruf &&
          !bt.wartet && !bt.takt?.an && !bt.notizbuch?.offen && bt.darf() && bt.vorn() && !regie.geplant && !schreiben.fertig &&
          !schreiben.zeile?.uebergabe && !schreiben.zeile?.probe && !schreiben.zeile?.klopfen && !schreiben.zeile?.messen
      },
      zeige: text => { tafel.rat = text; tafel.schmutzig = true }
    })
  }
  pause(an) {
    if (an && this.gerade.pauseAb == null) {
      // Bei einer langen Denkpause trägt die noch sichtbare Aufgabe.
      const t = this.tafel
      this.ersatz = this.bt.takt?.an ? 'ring' : t.paar?.offen ? 'wahl'
        : t.ruhe ? (['weiter', befehl('weiter')].includes(t.ruhe.wort?.text) ? 'weiter' : t.ruhe.wort ? 'rein' : 'ruhe')
        : t.vorher && this.gerade.dialog ? this.gerade.dialog
        : t.klopfen ? 'klopfen' : t.ruf && t.schlag() >= t.ruf.schlag ? 'drop'
        : t.moment === 'halt' ? 'halt' : t.moment === 'drop' ? 'eins' : t.text?.[t.pos] === ' ' ? 'luecke' : 'strich'
    }
    this.gerade.pause(an)
    if (!an) {
      this.tafel.antwort = this.runde = this.seite = this.tasten = this.schreiben = null
      this.tafel.schmutzig = true
    }
  }
  get offen() { return !!this.seite }
  auf() {
    const liste = this.gerade.frage(this.ersatz).map(mitZeichen)
    this.seite = { liste, probe: versuch(liste[0]), finger: false, anfang: null }
    this.uebersicht.zeige(false); this.verberge?.()
    this.tafel.antwort = this; this.geaendert = true
    this.rest = 'ilfe'; this.bild()
  }
  tippe(z, code) {
    if (code === 'Enter' || code === 'NumpadEnter') return this.weiter()
    const k = z.toLowerCase(), s = this.seite
    if (en && this.rest === 'ilfe' && k === 'e') this.rest = 'elp'
    if (en && this.rest === 'on vorn' && k === 'i') this.rest = 'iew intro'
    if (this.rest && k === this.rest[0]) { this.rest = this.rest.slice(1); return }
    this.rest = ''
    if (this.runde) {
      if (this.tasten) this.tasten(z)
      else { this.schreiben.tippe(z, performance.now()); schenke(this.schreiben); if (s.anfang?.geschenkt) s.anfang.pos = this.schreiben.pos }
    } else if (k === 'f') {
      this.rest = en ? 'ingers' : 'inger'; this.uebersicht.zeige(s.finger = !s.finger)
    } else if (k === 'v') {
      this.rest = 'on vorn'; this.uebersicht.zeige(s.finger = false); this.#vonVorn()
    } else s.probe?.tippe(z)
    this.geaendert = true; this.bild()
  }
  #vonVorn() {
    if (!this.bt.anfang?.length) return
    const bus = new Bus(), s = this.schreiben = new Schreiben(bus)
    this.runde = new Uebergabe({
      bus, schritte: this.bt.anfang, jetzt: this.zeit, zeichen: () => zeichenBis(0),
      tasten: fn => { this.tasten = fn },
      zeige: z => { this.seite.anfang = z; this.geaendert = true },
      setze: z => { s.setze(z); schenke(s); this.seite.anfang = { ...z, pos: s.pos }; this.geaendert = true },
      fertig: () => { this.runde = this.schreiben = null; this.geaendert = true }
    })
    this.runde.beginne()
  }
  bild() {
    this.runde?.tick()
    if (!this.geaendert) return false
    this.geaendert = false
    maleAntwort(this.tafel.c, this.tafel.farben, FARBE, this.seite)
    return true
  }
}
