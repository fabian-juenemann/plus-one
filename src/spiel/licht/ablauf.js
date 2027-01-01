/**
 * Lichtabläufe: benannte Figuren, die ein Lichtbuch nacheinander fährt, und was der Spieler gerade am Pult dreht.
 * Ein Ablauf ändert nie, wie hell ein Moment ist, sondern verteilt das Licht: Er gibt je Lampe einen Faktor auf das Gewicht zurück, das ihr das Lichtbuch ohnehin gibt.
 * Momente, Farbwelten, die Füllung durchs Tippen und der eine Schritt im Drop bleiben dadurch, wie sie sind. Hier steht nur Rechnung, kein Raum.
 *
 * Ein Eintrag: { name, takte: 8 bis 16, bild(g, k), strahl(i, n, k) }, beides freiwillig.
 *   bild    Faktor für die Lampengruppe g, 1 heißt unverändert
 *   strahl  { an, dreh, neig, kegel } für Kopf i von n, alles freiwillig: an malt auf die Stärke, der Rest ersetzt
 *   k       { p: Fortschritt 0 bis 1, b: Schläge seit Beginn, s: Schlag, z: Zustand des Lichts }
 */
const klemm = x => x < 0 ? 0 : x > 1 ? 1 : x, weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const wuerfel = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }

export class Ablaeufe {
  /**
   * @param liste je Moment eine Liste von Einträgen, dazu freiwillig `extra` für besondere Augenblicke
   * @param phrase Raster in Schlägen, gezählt ab Beginn des Moments. blende: Schläge, in denen einer in den nächsten übergeht. zufall: Startwert, gleicher Wert gleiche Folge
   */
  constructor(liste, { phrase = 32, blende = 4, zufall = 1 } = {}) { Object.assign(this, { liste, phrase, blende, zufall }); this.neu() }
  /** Neuer Raum oder neue Nacht: alles von vorn. */
  neu() { this.wurf = wuerfel(this.zufall); this.beutel = {}; this.zuletzt = null; this.moment = null; this.ab = 0; this.a = this.b = null; this.gewuenscht = null; this.aus = { a: null, b: null, mix: 0, ka: {}, kb: {} } }
  /** Erst kommt jeder einmal dran, dann wird neu gemischt. Nie derselbe zweimal hintereinander. Eine ausgetauschte Liste gilt ab dem nächsten Wechsel. */
  #naechster(L, moment) {
    let B = this.beutel[moment]; if (!B?.length || B.von !== L) { B = this.beutel[moment] = [...L]; B.von = L; for (let i = B.length - 1; i > 0; i--) { const j = Math.floor(this.wurf() * (i + 1));[B[i], B[j]] = [B[j], B[i]] } }
    if (B.length > 1 && B.at(-1).name === this.zuletzt) B.unshift(B.pop()); else if (B.length === 1 && L.length > 1 && B[0].name === this.zuletzt) { B.pop(); return this.#naechster(L, moment) }
    // Die Reihenfolge für Aufbau und Drop bleibt gleich.
    const e = B.pop(); this.zuletzt = e.name; return this.gesetzt?.[moment] ?? e
  }
  /** Auf dem nächsten Takt sofort ein besonderer Ablauf aus liste.extra, danach geht es normal weiter. */
  extra(schlag) { if (this.liste.extra?.length) this.gewuenscht = schlag }
  #ende(e, von) { const lang = Math.ceil(Math.max(1, e.takte * 4 / this.phrase)) * this.phrase; let bis = this.ab + Math.ceil((von - this.ab) / this.phrase) * this.phrase + lang; if (bis - von >= lang + this.phrase / 2 && (von - this.ab) % this.phrase) bis -= this.phrase; return bis }
  #wechsle(e, von, ende, start = von) { this.a = this.b; this.b = { e, von, ende, start } }
  /**
   * Was gerade läuft: { a, b, mix, ka, kb }. a ist der laufende, b der kommende Ablauf, mix die Überblendung von a nach b, 0 ohne Wechsel. null heißt bei beiden: das Lichtbuch pur.
   * Dasselbe Objekt in jedem Bild, nicht aufheben. s darf in einer Schleife um einen Schlag zurückspringen.
   */
  jetzt(z, s) {
    const Q = this.aus, L = this.liste[z.moment], ab = (z.moment === 'drop' ? z.letzterDrop : z.seit) ?? 0
    if (z.moment !== this.moment || ab !== this.ab) { // Beginn eines Moments: Der alte Ablauf klingt aus, während der neue kommt. Ein Drop fängt mit dem reinen Lichtbuch an, sein erster Ablauf wartet, bis die Eins vier Schläge gestanden hat
      const drop = z.moment === 'drop', e = L?.length ? this.#naechster(L, z.moment) : null; this.moment = z.moment; this.ab = ab
      this.a = drop ? null : this.b; this.b = { e, von: ab, ende: e ? this.#ende(e, ab) : Infinity, start: ab + (drop ? 4 : 0) }
    }
    if (this.gewuenscht !== null && s > this.gewuenscht + 32) this.gewuenscht = null
    if (this.gewuenscht !== null && L?.length) { const von = this.ab + Math.ceil((this.gewuenscht - this.ab) / 4) * 4; if (s >= von && s >= this.b.start + this.blende) { this.gewuenscht = null; const E = this.liste.extra, e = E[Math.floor(this.wurf() * E.length)], jetzt = this.ab + Math.floor((s - this.ab) / 4) * 4; this.#wechsle(e, jetzt, jetzt + 32) } }
    while (s >= this.b.ende) {
      const von = this.b.ende, e = this.#naechster(L, z.moment)
      // Dasselbe Bild läuft ohne erneutes Anfahren weiter.
      if (e === this.gesetzt?.[z.moment] && e === this.b.e) this.b.ende = this.#ende(e, von)
      else this.#wechsle(e, von, this.#ende(e, von))
    }
    const { a, b } = this, mix = weich((s - b.start) / this.blende), k = (o, x) => { o.b = Math.max(0, s - x.von); o.p = klemm(o.b / (x.ende - x.von)); o.s = s; o.z = z; return o }
    if (mix >= 1) { Q.a = b.e; k(Q.ka, b); Q.b = null; Q.mix = 0; this.a = null } else { Q.a = a?.e ?? null; if (a) k(Q.ka, a); Q.b = b.e; k(Q.kb, b); Q.mix = mix }
    return Q
  }
  /** Faktor für eine Lampe, beide Abläufe schon überblendet. */
  faktor(g) { const Q = this.aus, x = Q.a?.bild?.(g, Q.ka) ?? 1; return Q.mix ? x + ((Q.b?.bild?.(g, Q.kb) ?? 1) - x) * Q.mix : x }
  /** Eine eigene Zahl eines Eintrags, etwa kugel(k) oder lauf(nr, k), überblendet. sonst gilt für jeden, der sie nicht hat. */
  wert(feld, sonst, mit) { const Q = this.aus, von = (e, k) => (e?.[feld] ? mit === undefined ? e[feld](k) : e[feld](mit, k) : undefined) ?? sonst, x = von(Q.a, Q.ka); return Q.mix ? x + (von(Q.b, Q.kb) - x) * Q.mix : x }
  /** Dasselbe für einen Kopf: ändert { staerke, dreh, neig, kegel } von b, wie das Lichtbuch ihn gesetzt hat. */
  strahl(i, n, b) {
    const Q = this.aus, m = Q.mix, x = Q.a?.strahl?.(i, n, Q.ka), y = m ? Q.b?.strahl?.(i, n, Q.kb) : null; if (!x && !y) return b
    const zwischen = (f, sonst) => { const u = x?.[f] ?? sonst; return m ? u + ((y?.[f] ?? sonst) - u) * m : u }
    b.dreh = zwischen('dreh', b.dreh); b.neig = zwischen('neig', b.neig); b.kegel = zwischen('kegel', b.kegel); b.staerke *= zwischen('an', 1); return b
  }
}

/** So viele Schläge braucht ein Griff, bis er im Licht ganz da ist, wie am Regler. Weg geht jeder in zweien. */
const AUF = { hoehen_weg: 1, dumpf: 3, hihat: 1, hoehen_da: 1, hall: 3, loop: 1 }, AB = 2, RAUS = { hoehen_da: ['dumpf', 'hoehen_weg'], hihat: ['hoehen_weg'], loop_los: ['loop'], bass_da: ['bass_weg'] }
/** Was der Spieler am Pult dreht (Ereignis griff aus der Tonregie), als Zahlen fürs Licht. Hier dreht niemand an der Musik. */
export class Griff {
  constructor(bus) {
    this.alle = []; this.aus = { name: null, an: 0, p: 0 }; bus?.hoere('griff', e => this.nimm(e))
    bus?.hoere('moment', e => {
      // Ein Drop öffnet alles. Gehaltene Griffe lässt das Pult schon vor dem Aufbau los.
      for (const g of this.alle) if (g.bis >= e.schlag && (e.nach === 'drop' || (g.bis === Infinity && !['groove', 'ankommen', 'rollen', 'ausklang'].includes(e.nach)))) { g.bis = e.schlag; g.ab = 0 }
      if (['aufbau', 'halt', 'gehen', 'rast', 'ende'].includes(e.nach)) this.#clapZu(e.schlag)
    })
    bus?.hoere('wirkung', e => { if (e.name === 'still') this.#clapZu(e.schlag) })
  }
  #clapZu(s) { const g = this.alle.find(g => g.name === 'hall_clap'); if (g) { g.bis = Math.min(s, g.bis); g.ab = 0 } }
  nimm({ name, schlag, bis }) { for (const g of this.alle) if (RAUS[name]?.includes(g.name)) g.bis = Math.min(g.bis, name === 'loop_los' ? bis ?? schlag : schlag); /* der Ton lässt den Loop erst auf der Eins los, das Licht mit ihm */ this.alle = this.alle.filter(g => g.name !== name).slice(-5); if (name !== 'loop_los') this.alle.push({ name, schlag, bis: bis ?? schlag + 8, ab: AB }) }
  #an(g, s) { return s < g.schlag ? 0 : weich((s - g.schlag) / (AUF[g.name] ?? 1)) * (s < g.bis ? 1 : g.ab ? 1 - weich((s - g.bis) / g.ab) : 0) }
  /** Wie weit ein bestimmter Griff gerade gedreht ist, 0 bis 1. */
  an(name, s) { const g = this.alle.findLast(g => g.name === name || name === 'hall' && g.name === 'hall_clap'); return g ? this.#an(g, s) : 0 }
  /** Der zuletzt gedrehte Griff, der noch wirkt: { name, an, p }. Dasselbe Objekt in jedem Bild. */
  bild(s) { const A = this.aus; A.name = null; A.an = A.p = 0; for (const g of this.alle) { const an = this.#an(g, s); if (an > .001) { A.name = g.name; A.an = an; A.p = klemm((s - g.schlag) / Math.max(1e-6, g.bis - g.schlag)) } } return A }
  /** Der Schlag, den das Licht sieht: In einem Loop läuft derselbe eine Schlag immer wieder, wie im Ton. */
  schlag(s) { const g = this.alle.find(g => g.name === 'loop'); return g && s >= g.schlag + 1 && s < g.bis ? g.schlag + (s - g.schlag) % 1 : s }
  /** Nachwürfe eines Echos, 0 bis 1: alle drei Viertelschläge einer, jeder schwächer. Sie schwellen weich und gehen nie ganz aus, bei 130 bpm liegen sie sonst zu dicht für zwei Blitze. */
  echo(s) { const g = this.alle.find(g => g.name === 'echo'); if (!g || s >= g.bis) return 0; const x = (s - g.schlag) / .75, n = Math.floor(x); if (n < 1) return 0; const v = x - n, h = .58 ** (n - 1), vor = n > 1 ? .45 * .58 ** (n - 2) : 0; return (v < .4 ? vor + (h - vor) * weich(v / .4) : h * (1 - .55 * weich((v - .4) / .6))) * (1 - weich((s - g.bis + 1.5) / 1.5)) }
}
