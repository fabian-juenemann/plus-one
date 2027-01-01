/**
 * Große Lichtmomente: ein paar Bilder je Raum, die jeder nur einmal in der Nacht zu sehen bekommt. Ein klares Bild, das lange steht, und dann eine große Änderung genau auf der Phrase.
 * Dunkle Bereiche rund um die Lichteffekte erhöhen den Kontrast.
 * Anders als ein Ablauf (ablauf.js) verteilt ein großer Moment nicht das Licht des Lichtbuchs, er setzt es: Vier Schläge vorher geht der Raum weich aus, auf der Phrase steht das Bild, am Ende kommt der Raum in einem Zug zurück.
 *
 * Ein Eintrag: { name, wann, von, bis, takte, sofort, bleibt, licht(g, L, k), strahl(K, k), kugel(k), kugelfarbe, nebel(k), blende(k) }
 *   wann     Momente, in denen er beginnen darf. bleibt: Momente, in denen er weiterläuft
 *   von, bis Anteil der Raumzeit (z.nacht), in dem er dran ist. So verteilen sie sich über den Abend, und nach einem Neustart mitten in der Nacht kommt keiner doppelt
 *   sofort   beginnt mit dem Moment selbst (Break, Drop), sonst auf der nächsten Phrase, frühestens der zweiten
 *   licht    je Lampe: Zahl = Anteil vom Licht des Lichtbuchs, [Anteil, dazu, Farbe] gibt Licht dazu, { um: Farbe } färbt um und lässt die Helligkeit stehen. Tafel und Bildschirme fasst nichts an
 *   strahl   je Kopf { staerke, dreh, neig, kegel, farbe } oder null für dunkel, { um: Farbe } färbt nur um, { frei: true } lässt den Kopf in Ruhe
 *   k        { b: Schläge seit Beginn, p: 0 bis 1, auf: 0 bis 1 auf der Phrase, z, s, m: Musik }
 */
const klemm = x => x < 0 ? 0 : x > 1 ? 1 : x, weich = x => { x = klemm(x); return x * x * (3 - 2 * x) }
const hell = c => c[0] * .2126 + c[1] * .7152 + c[2] * .0722
const VOR = 4, AUF = .3, ZU = 2 // Schläge: so lange geht der Raum vorher aus, so schnell steht das Bild, so lange klingt es aus, wenn der Moment vorzeitig endet

export class Gross {
  /** @param abstand mindestens so viele Schläge zwischen zwei großen Momenten */
  constructor(liste = [], { abstand = 260 } = {}) { Object.assign(this, { liste, abstand }); this.war = new Set(); this.e = null; this.letzter = -1e9; this.moment = null; this.ab = 0; this.aus = { e: null, an: 0, zeigt: false, k: {} } }
  #suche(z, s, neu) {
    if (s - this.letzter < this.abstand) return
    for (const e of this.liste) {
      if (this.war.has(e.name) || !e.wann.includes(z.moment) || z.nacht < e.von || z.nacht > e.bis || e.geht?.(z) === false) continue
      let von = this.ab; if (!e.sofort) { von = this.ab + Math.max(1, Math.ceil((s + VOR - .5 - this.ab) / 32)) * 32; if (von - s > VOR) continue } else if (!neu || s - this.ab > 2) continue
      this.e = e; this.von = von; this.ende = von + e.takte * 4; this.abbruch = null; this.war.add(e.name); return
    }
  }
  /** Was gerade gilt: { e, an, zeigt, k } oder null. an: wie weit der große Moment das Lichtbuch ersetzt. zeigt: das Bild steht, vorher ist nur Dunkel. */
  bild(z, s, m) {
    const ab = (z.moment === 'drop' ? z.letzterDrop : z.seit) ?? 0, neu = z.moment !== this.moment || ab !== this.ab; this.moment = z.moment; this.ab = ab
    if (this.e && neu && this.abbruch === null && !(this.e.bleibt ?? this.e.wann).includes(z.moment)) { if (z.moment === 'drop' || z.moment === 'halt') this.#fertig(s); else this.abbruch = s } // Ein Drop oder die Stille davor geht immer vor
    if (!this.e) this.#suche(z, s, neu)
    const A = this.aus, e = A.e = this.e; if (!e) { A.an = 0; return null }
    const b = s - this.von, k = A.k; k.b = Math.max(0, b); k.p = klemm(b / (e.takte * 4)); k.auf = e.sofort && z.moment === 'drop' ? 1 : weich(b / AUF); k.z = z; k.s = s; k.m = m; A.zeigt = b >= 0
    A.an = b < 0 ? weich((b + VOR) / VOR) : e.sofort ? z.moment === 'drop' ? 1 : weich(b / 2) : 1
    if (this.abbruch !== null) A.an *= 1 - weich((s - this.abbruch) / ZU); else if (s > this.ende) A.an *= 1 - weich((s - this.ende) / AUF)
    if (A.an <= 0 && (s > this.ende || this.abbruch !== null)) { this.#fertig(s); A.e = null; return null }
    return A
  }
  #fertig(s) { this.e = null; this.letzter = s }

  /** Setzt die Lampen. roh: Gewichte je Lichtgruppe, L(i): Angaben des Raums zur Lampe oder undefined, ton(L): ihre Farbe. */
  lampen(gruppen, roh, L, ton) {
    const { e, an, zeigt, k } = this.aus; if (!e || !an) return
    for (let i = 0; i < gruppen.length; i++) {
      const g = gruppen[i], o = i * 3; if (g.rolle === 'tafel' || g.rolle === 'bildschirm') continue
      const l = L(i); let r = e.licht?.(g, l, k) ?? 0
      if (!zeigt) { if (r.um) continue; r = Math.min(1, typeof r === 'number' ? r : r[0]) } // vor der Phrase wird es nur dunkel, neu dazu kommt noch nichts
      if (r.um) { const h = hell([roh[o], roh[o + 1], roh[o + 2]]), q = h / Math.max(.05, hell(r.um)); for (let c = 0; c < 3; c++) roh[o + c] += (r.um[c] * q * (r.mal ?? 1) - roh[o + c]) * an; continue }
      // Ein Rest von .004 bleibt: So kennt die Lampe ihre Farbe, wenn jetzt eine Taste oder ein Wort auf sie zeigt (antwort.js, dinge.js)
      const [f, p, t] = typeof r === 'number' ? [r, 0] : r, farbe = p > 0 ? t ?? ton(l, i) : null
      for (let c = 0; c < 3; c++) { const soll = roh[o + c] * Math.max(f, .004) + (farbe ? farbe[c] * p * k.auf : 0); roh[o + c] += (soll - roh[o + c]) * an }
    }
  }
  /** Setzt einen Kopf: im Dunkeln fährt er, auf der Phrase steht er da. Gibt true zurück, wenn der Kopf ganz dem großen Moment gehört. */
  kopf(K, b) {
    const { e, an, zeigt, k } = this.aus; if (!e || !an || e.koepfe === 'frei') return false
    const r = zeigt ? e.strahl?.(K, k) : null; if (r?.um || r?.frei) return false; if (!r) { b.staerke *= 1 - an; return an >= 1 }
    b.dreh = r.dreh ?? 0; b.neig = r.neig ?? -1.2; b.kegel = r.kegel ?? 4; b.farbe = r.farbe ?? b.farbe; b.staerke = (r.staerke ?? 1) * k.auf * an; b.schein = 1 / Math.max(1, r.staerke ?? 1); return true
  }
  /** Farbe, in die ein Kopf umgefärbt wird, oder undefined. */
  farbe(K) { const { e, an, zeigt, k } = this.aus; return e && an && zeigt ? e.strahl?.(K, k)?.um : undefined }
  /** Kugel, Dunst und Blende. */
  raum(aus) {
    const { e, an, zeigt, k } = this.aus; if (!e || !an) return
    if (e.kugel) { aus.kugel.an += ((zeigt ? e.kugel(k) * k.auf : 0) - aus.kugel.an) * an; if (e.kugelfarbe && zeigt) aus.kugel.farbe = e.kugelfarbe }
    if (e.nebel) aus.nebel += (e.nebel(k) - aus.nebel) * an
    if (e.blende) aus.belichtung += (e.blende(k) - aus.belichtung) * an
  }
}
