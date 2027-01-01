/**
 * Die kleine Anzeige in der Mitte des Pults: was der Spieler gerade an der Platte dreht, solange es wirkt.
 * Ist sonst nichts dran, steht dort die Kombo (kern/kombo.js): die Stufe, der Weg zur nächsten, nach einem Fehler der Weg zurück, dazu kurz eine Marke der Serie (kern/serie.js).
 * Hört auf 'griff' (musik/griffe.js) und auf die beiden Wörter, die an den Spuren drehen (Bass und Kick). Rein, ohne DOM. Gezeichnet wird im Pult.
 */
const lauf = (s, von, bis) => Math.max(0, Math.min(1, (s - von) / Math.max(1e-6, bis - von)))
const komma = (x, n) => x.toFixed(n).replace('.', ',')
/** Tiefen und Zeiten wie in musik/griffe.js, der Test vergleicht sie. Je Griff: Wort, Wert als Text, Stellung des Reglers 0 bis 1 und welcher der beiden großen Regler sich dreht. s zählt Schläge seit Beginn, n ist die Dauer. */
const BILD = {
  dumpf: (s, n, bpm, paar) => { const zu = paar ? paar === 'fest' ? Math.log(1100 / 18000) / Math.log(380 / 18000) : 1 : lauf(s, 0, 3) * (1 - lauf(s, n - 4, n)), hz = 18000 * (380 / 18000) ** zu; return ['FILTER', hz >= 1000 ? `${komma(hz / 1000, hz < 9950 ? 1 : 0)} kHz` : `${Math.round(hz / 20) * 20} Hz`, 1 - zu, 0] },
  hoehen_weg: (s, n, bpm, paar) => { const k = paar ? paar === 'fest' ? 12 / 22 : 1 : lauf(s, 0, 2) * (1 - lauf(s, n - 2, n)); return ['HÖHEN', `${k < .02 ? '0' : '-' + Math.round(22 * k)} dB`, .5 - .5 * k, 0] },
  hihat: (s, n) => { const k = lauf(s, 0, .5) * (1 - lauf(s, n - 2, n)); return ['HI-HAT', `+${Math.round(5 * k)} dB`, .5 + .4 * k, 0] },
  hoehen_da: s => ['HÖHEN', 'offen', .5 + .5 * lauf(s, 0, .5), 0],
  echo: (s, n, bpm) => ['ECHO 3/4', `${Math.round(45000 / bpm)} ms`, 1 - lauf(s, 1, n), 1],
  hall: (s, n) => ['HALL', '2,5 s', lauf(s, 0, 3) * (1 - lauf(s, 8, n)), 1],
  hall_clap: (s, n) => ['HALL', 'CLAP', lauf(s, 0, .1) * (1 - lauf(s, n - .5, n)), 1],
  loop: (s, n, bpm, paar) => paar === 'enger' ? ['LOOP 1/2', '1/2 Schlag', 2 * s % 1, 1] : ['LOOP 1', '1 Schlag', s - Math.floor(s), 1],
  lichter: (s, n) => ['LICHTER', `+${n}`, 0, 0], bass_weg: (s, n) => ['BASS', 'aus', 0, 0], kick_weg: (s, n) => ['KICK', 'aus', 0, 0]
}
const ENDE = { bass_da: 'bass_weg', kick_da: 'kick_weg', still: 'hall_clap' }, SPUR = 16

export class Griffanzeige {
  constructor({ bus }) {
    this.jetzt = null; this.bau = false; /** Der Spieler will keine Kombo sehen. */ this.ohneKombo = false; this.stand = null; this.vorn = false; this.marke = null; /** @type {import('./serienzeichen.js').Serienzeichen|null} Die Pads der Player zeigen den Weg zur nächsten Marke. */ this.zeichen = null
    bus.hoere('serie', e => { this.marke = this.ohneKombo || !this.vorn || e.art === 'ende' ? null : { wort: e.art === 'bestwert' ? 'BESTE SERIE' : 'SERIE', wert: e.art === 'bestwert' ? '' : `${e.n}`, lang: e.art === 'bestwert' ? 16 : 8, ab: null, eins: e.schlag } }); bus.hoere('kombo', () => { this.marke = null })
    bus.hoere('kombo-stand', e => { this.stand = e }); bus.hoere('moment', e => { this.vorn = !['einlass', 'rast', 'ausklang', 'ende'].includes(e.nach); if (!this.vorn) this.marke = null })
    // Was die letzte Platte gebracht hat, zwölf Schläge lang, wenn nichts anderes dran ist. Mit dem Wort „lichter“ in der Pause geht es weg
    bus.hoere('platte-lichter', e => { if (e.lichter > 0 && !this.jetzt && !this.ohneLichter) this.jetzt = { name: 'lichter', schlag: null, bis: null, zahl: e.lichter, bpm: 0 } })
    // „loslassen“ wirkt erst auf der nächsten Eins, so lange läuft der Loop noch. Wann das ist, sagt nur bis aus 'griff'. Dasselbe Wort kommt vorher als 'wirkung', dort zählt es nicht
    bus.hoere('griff-ende', e => this.#endet(e.name, e.schlag))
    bus.hoere('griff', e => { if (e.spaet) this.jetzt = { ...e }; else if (e.name === 'loop_los') this.#endet('loop', e.bis); else if (ENDE[e.name]) this.#endet(ENDE[e.name], e.schlag); else if (BILD[e.name]) this.jetzt = { ...e } })
    // Bass und Kick drehen an den Spuren der Platte, dafür gibt es kein eigenes Ereignis. Im Aufbau bleiben sie bis zum Drop weg
    bus.hoere('wirkung', e => { if (e.paar) return; if (ENDE[e.name]) this.#endet(ENDE[e.name], e.schlag); else if (e.name === 'bass_weg' || e.name === 'kick_weg') this.jetzt = { name: e.name, schlag: e.schlag, bis: this.bau ? Infinity : e.schlag + SPUR, bpm: 0 } })
    bus.hoere('moment', e => { this.bau = e.nach === 'aufbau' || e.nach === 'halt'; if (this.bau) this.#endet('hall_clap', e.schlag); if (['drop', 'halt', 'gehen', 'rast', 'ende', 'einlass'].includes(e.nach) || (this.jetzt?.paar && ['aufbau', 'break', 'klein', 'uebergang'].includes(e.nach))) this.jetzt = null })
  }
  #endet(name, schlag) { if (this.jetzt?.name === name) this.jetzt.bis = Math.min(this.jetzt.bis, schlag) }
  /** Auf x1 erst ab der halben Strecke zu x2 und ohne Zahl: Nach einem Fehler steht dort nichts, was fehlt. regler null: Kein Knopf am Pult dreht sich mit. */
  #kombo(schlag) {
    const k = this.stand, M = this.marke
    if (!k || this.ohneKombo || !this.vorn) return null
    // Hat die Tafel ihre eigene Röhre, bleiben die Namen der Griffe allein am Pult.
    if (this.zeichen && k.gipfel != null) return null
    if (M) { if (schlag < M.ab + M.lang) return { wort: M.wort, wert: M.wert, stellung: 1, regler: null }; this.marke = null } if (k.rettung) return { wort: 'ZURÜCK', wert: `x${k.ziel}`, stellung: 1 - k.rettung / k.von, regler: null }
    return k.stufe > 1 || k.anteil >= .5 ? { wort: 'KOMBO', wert: k.stufe > 1 ? `x${k.gipfel ?? k.stufe}` : '', stellung: k.anteil, regler: null } : null
  }
  /** Pads folgen dem Schlag am Ohr. */
  set ohneKombo(aus) { this.aus = aus; if (aus) this.marke = null }
  get ohneKombo() { return this.aus }
  lampe(name, schlag) { return this.ohneKombo ? null : this.zeichen?.lampe(name, schlag) ?? null }
  /** @param {number} schlag am Ohr @returns {{wort:string, wert:string, stellung:number, regler:0|1|null}|null} */
  bild(schlag) { if (this.marke) this.marke.ab ??= Math.min(schlag, this.marke.eins ?? schlag) // läuft auch, während ein Griff vorgeht: Nach dem Griff kommt keine alte Marke mehr
   
    const g = this.jetzt
    if (!g || schlag < g.schlag && (g.name === 'bass_weg' || g.name === 'kick_weg')) return this.#kombo(schlag)
    if (g.name === 'lichter') { g.schlag ??= schlag; if (schlag >= g.schlag + 12) { this.jetzt = null; return this.#kombo(schlag) } return { wort: 'LICHTER', wert: `+${g.zahl}`, stellung: .5, regler: 0 } } if (schlag >= g.bis) { this.jetzt = null; return this.#kombo(schlag) }
    if (g.spaet) return schlag < g.schlag ? this.#kombo(schlag) : { wort: BILD[g.spaet](0, 1, g.bpm)[0], wert: g.spaet === 'loop' ? 'aus' : 'offen', stellung: 1, regler: null }
    const [wort, wert, stellung, regler] = BILD[g.name](Math.max(0, schlag - g.schlag), g.bis - g.schlag, g.bpm, g.paar); return { wort, wert, stellung, regler }
  }
}
