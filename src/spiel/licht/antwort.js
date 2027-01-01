/**
 * Jede Taste ist ein Ereignis, auch im Raum: Ein Buchstabe, ein fertiges Wort und eine fehlerfreie Zeile bewegen je ein Ding, das zum Ort gehört.
 * Läuft nach dem Lichtbuch und vor dem Blitzschutz und gibt nur vorhandenen Lampen mehr Gewicht. Jede Lampe behält dabei die Farbe, die sie gerade hat,
 * darum stimmen auch die Farben der Mottos, und eine rote Lampe wechselt nie zwischen Rot und Weiß.
 * Der Blick bleibt auf der Tafel: Ein Buchstabe glimmt am Rand des Gesichtsfelds auf, in 60 ms und weich, er blitzt nicht.
 * Was ein Lichtbuch schon selbst beantwortet, steht hier nicht: Wort in K-Street, im Gang und im House Garden, Buchstabe und Wort im KissKat, Zeile in Rombus und in Barn.
 */
const klemm = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }

/**
 * taste: `je` eine Lampe für jeden Finger (0 kleiner Finger links bis 9 kleiner Finger rechts) oder l und r für die Hand. Glimmt in AUF Sekunden auf und klingt in `ab` Schlägen aus.
 * wort, zeile: Lampen, die in `auf` Schlägen aufgehen, `haelt` Schläge stehen und in `ab` Schlägen verklingen. `nach` verzögert.
 * plus: so viel Gewicht kommt dazu. mal: Anteil von dem, was die Lampe gerade gibt. nurAn: eine dunkle Lampe bleibt dunkel. funken: Funkenflug am Feuer.
 */
const AUF = .06
export const ANTWORT = {
  // Jeder Finger hat sein eigenes Ladenschild auf seiner Seite, die Zeigefinger die äußersten, die Daumen das Fenster. Mond und Fisch hängen über der Tafel und halten still.
  // Nach einer fehlerfreien Zeile atmen die Lichterketten
  kstreet: {
    taste: { je: ['schild_pfeil', 'schild_ente', 'schild_bad', 'schild_tee', 'fenster_links', 'fenster_rechts', 'schild_schluessel', 'schild_nudeln', 'schild_offen', 'schild_teigtaschen'], plus: .13, ab: 2 },
    zeile: [{ lampen: ['lichterketten'], mal: .55, auf: 1.5, haelt: 3, ab: 7 }]
  },
  // Notlicht links und Käfiglampe rechts haben einen Wackelkontakt. Das Licht unter der Tür antwortet nicht: vor Rombus ist es sattrot, und Rot darf nicht pulsieren
  // Nach einer fehlerfreien Zeile drückt der Bass die Fuge kurz auf
  gang: {
    taste: { l: ['notlicht'], r: ['kaefiglampe'], plus: .06, mal: .24, ab: 1.6 },
    zeile: [{ lampen: ['fuge'], plus: .30, mal: .4, auf: .7, haelt: 1.5, ab: 5 }]
  },
  // Hier ruhen die Hände, alles bleibt sehr leise: Das Teelicht spürt den Atem, ein Wort wirft ein paar Funken, die gute Zeile wärmt die Lichterkette
  hof: {
    taste: { l: ['kerze'], r: ['kerze'], mal: .32, ab: 1.6 },
    wort: [{ lampen: ['glut'], mal: .18, auf: .8, haelt: .6, ab: 5, funken: .35 }],
    zeile: [{ lampen: ['lichterkette'], mal: .20, auf: 3, haelt: 4, ab: 12 }]
  },
  // Der Boxenturm auf der Seite der Hand schiebt. Ein Wort läuft über die drei Träger davon, die gute Zeile stellt ihren Strahl (rombus.js)
  rombus: {
    taste: { l: ['boxen_links'], r: ['boxen_rechts'], plus: .10, mal: .25, ab: 1.6 },
    wort: [{ lampen: ['traeger_1'], plus: .16, auf: .3, haelt: .2, ab: 2.5 }, { lampen: ['traeger_2'], plus: .20, nach: .5, auf: .3, haelt: .2, ab: 2.5 }, { lampen: ['traeger_3'], plus: .26, nach: 1, auf: .3, haelt: .4, ab: 3.5 }]
  },
  // Die Strahlen am Rand und die Welle beim Wort macht das Lichtbuch (berghall.js). Hier kommen nur die Boxen dazu
  berghall: { taste: { l: ['boxen'], r: ['boxen'], plus: .06, mal: .25, ab: 1.6 } },
  // Buchstabe und Wort beantwortet kisskat.js. Nach der guten Zeile leuchten die Punkte links und das Türkis im Stillleben auf. Das Bild auf der Bühne und die Punkte rechts
  // machen nur mit, wenn sie schon an sind: Zwei Schichten mehr kosten 0,33 ms (gemessen 25.12.)
  kisskat: { zeile: [{ lampen: ['punkte_links', 'tuch_a'], plus: .30, auf: 1, haelt: 3, ab: 7 }, { lampen: ['bild_hinten', 'punkte_rechts'], nurAn: true, plus: .45, auf: 1, haelt: 3, ab: 7 }] },
  // Das Laub auf der Seite der Hand fängt Licht, der Fluter sofort, die Pflanzenlampen etwas träger. Nach einer fehlerfreien Zeile strahlt die Ente
  housegarden: {
    taste: { l: ['pflanzen_links', 'spots_links'], r: ['pflanzen_rechts', 'spots_rechts'], plus: .13, mal: .20, ab: 1.8 },
    zeile: [{ lampen: ['ente'], plus: .75, auf: 1.2, haelt: 4, ab: 8 }]
  },
  // Die Kette auf der Seite der Hand antwortet schon im Lichtbuch, aber zu leise. Ein Wort lässt die Lampions glimmen
  barn: {
    taste: { l: ['lichterkette_2'], r: ['lichterkette_1', 'neon_rest'], mal: .40, ab: 1.8 },
    wort: [{ lampen: ['lampions'], plus: .22, mal: .35, auf: .5, haelt: 1, ab: 5 }]
  }
}
/** Im Halt ist es still, und der Anfang eines Drops gehört dem Drop. Im Aufbau verschwinden die Antworten mit dem Licht. */
export function anteil(z, s) {
  const M = z.moment; if (M === 'halt' || M === 'einlass') return 0
  if (M === 'aufbau') return 1 - .8 * klemm(z.fortschritt)
  if (M === 'drop' || M === 'rollen') return .6 * weich((s - z.letzterDrop - 8) / 4)
  return 1
}

export class Antwort {
  constructor({ bus, uhr, direkt = () => false, fuehre = null }) {
    this.uhr = uhr; this.n = 0; this.tasten = []; this.worte = []; this.zeilen = []; this.liste = null
    bus.hoere('takt-taste', e => { if (this.liste && e.finger !== null && (e.guete === 'genau' || e.guete === 'weich')) { const i = this.liste.taste({ hand: e.finger < 5 ? 'l' : 'r', finger: e.finger, zeichen: e.zeichen }), s = uhr.schlagAmOhr(); for (const j of i ?? []) this.tasten[j] = { s, k: e.guete === 'genau' ? 1.15 : .7, von: this.#taste(this.tasten[j], s) } } })
    bus.hoere('taste', e => {
      if (!e.richtig || e.still || e.geschenkt) return
      const s = uhr.schlagAmOhr()
      // Ab der Sechs fährt dieser Anschlag den Kopf. Die Antwort
      // an der alten Lampe entfällt. Wörter und Zeilen bleiben.
      if (fuehre?.(e, s) || !e.hand || !this.liste) return
      const i = this.liste.taste(e)
      if (!i) return
      const k = .84 + .32 * (this.n++ * .618 % 1)
      for (let a = 0; a < i.length; a++) {
        const j = i[a], p = this.plaetze[j]
        p.von = this.#taste(this.tasten[j], s); p.s = s; p.k = k
        this.tasten[j] = p
      }
    })
    bus.hoere('schild', e => this.#merke(this.worte, direkt() ? e.griff ?? e.schlag : e.schlag, e.sauber ? 1 : .6))
    bus.hoere('zeile', e => { if (e.sauber) this.#merke(this.zeilen, direkt() ? uhr.schlagAmOhr() : uhr.naechster(1), 1) })
  }
  /** Wie weit eine Lampe gerade aufgeglommen ist. Kommt derselbe Finger noch einmal, steigt sie von dort weiter, statt kurz auszugehen. */
  #taste(t, s) { if (!t) return 0; const x = Math.max(0, s - t.s), aus = Math.exp(-3 * x / this.liste.T.ab); return Math.max(t.von * aus, t.k * aus * weich(x / this.uhr.bpmBei(s) * 60 / AUF)) }
  #merke(l, s, k) { l.push({ s, k }); if (l.length > 3) l.shift() }
  /** Ein neuer Raum: Lampen einmal nachschlagen. Was es im Raum nicht gibt, antwortet nicht. */
  raum(raum) {
    const A = ANTWORT[raum.name], nr = n => raum.gruppen.findIndex(g => g.name === n), alle = l => (l ?? []).map(nr).filter(i => i >= 0), T = A?.taste
    this.tasten = []; this.worte.length = this.zeilen.length = 0
    this.plaetze = raum.gruppen.map(() => ({ s: 0, k: 0, von: 0 }))
    const je = T?.je?.map(n => alle([n])), hand = T && { l: alle(T.l), r: alle(T.r) }, teile = l => (l ?? []).map(q => ({ ...q, nr: alle(q.lampen) }))
    this.liste = A ? { taste: e => je ? je[e.finger] : hand?.[e.hand], T, wort: teile(A.wort), zeile: teile(A.zeile) } : null
    if (raum.name === 'kstreet') this.liste.schluessel = nr('schild_schluessel')
  }
  #heb(roh, i, plus, mal) { // in der eigenen Farbe heller. Eine Lampe, die ganz aus ist, bleibt neutral
    const o = i * 3, m = Math.max(roh[o], roh[o + 1], roh[o + 2]); for (let c = 0; c < 3; c++) roh[o + c] = m > 1e-4 ? roh[o + c] * (1 + mal + plus / m) : plus
  }
  /** roh: die Gewichte aus dem Lichtbuch, vor Trägheit und Blitzschutz. aus: für den Funkenflug. */
  bild(z, s, roh, aus) {
    const L = this.liste; if (!L) return
    const G = anteil(z, s); if (G <= 0) return
    for (let i = 0; i < this.tasten.length; i++) {
      const t = this.tasten[i]
      if (!t) continue
      const h = this.#taste(t, s)
      if (h < .004 && s - t.s > 1) { this.tasten[i] = undefined; continue }
      let plus = L.T.plus ?? 0
      // Das kleine Schlüsselschild außen rechts verliert sich im Tageslicht.
      // Dieselbe weiche Hüllkurve, nur am dunklen Kasten etwas mehr Hub.
      // Ist die Leuchte bereits hell, bleibt der Schimmer an der Tafel gleich.
      if (i === L.schluessel && z.sanft === true && z.moment === 'aufbau' && t.s >= z.seit &&
          !z.ruht && !z.frei && !z.gross && !z.gipfel && !z.schlaglicht && !z.handschluss) {
        const o = 3 * i, an = Math.max(roh[o], roh[o+1], roh[o+2])
        plus += .12 * (1 - weich((an - .06) / .20))
      }
      this.#heb(roh, i, G * h * plus, G * h * (L.T.mal ?? 0))
    }
    for (const [liste, wann] of [[L.wort, this.worte], [L.zeile, this.zeilen]]) for (const q of liste) {
      let h = 0; for (const w of wann) { const x = s - w.s - (q.nach ?? 0); if (x > 0) h = Math.max(h, w.k * weich(x / q.auf) * Math.exp(-3 * Math.max(0, x - q.auf - q.haelt) / q.ab)) } // kommt das nächste Wort früh, bleibt es hell, statt neu anzufangen
      if (h < .004) continue
      // nurAn: Lampen, die der Raum gerade aus hat, bleiben aus. Mit einer Rampe statt einer Schwelle, sonst springt die Antwort bei einer Lampe, die gerade um die Schwelle glimmt, an und aus (KissKat, 25.12.)
      for (const i of q.nr) { const da = q.nurAn ? weich((Math.max(roh[i * 3], roh[i * 3 + 1], roh[i * 3 + 2]) - .02) / .18) : 1; if (da > 0) this.#heb(roh, i, G * h * da * (q.plus ?? 0), G * h * da * (q.mal ?? 0)) }
      if (q.funken && aus.feuer) aus.feuer.funken = klemm(aus.feuer.funken + q.funken * G * h)
    }
  }
}
