/**
 * Letzte Stufe vor dem Bild. Kein Lichtwert kommt daran vorbei.
 * Bei vollem Licht (z.sanft === false, vom Spieler am Warnschild gewählt) greift nichts davon ein, dann liest er nur mit: sieh(). So kennt er den letzten Blitz, wenn der Spieler auf sanft stellt.
 * Regeln aus AUFTRAG.md 6.6 für das sanfte Licht: Blitzbeginne mindestens 350 ms auseinander (wir halten 370), höchstens drei je Sekunde, sattes Rot blitzt nie.
 * Geprüft wird jede Lampengruppe für sich, jede Raumseite und das ganze Bild.
 */
const ABSTAND = 0.37
const hell = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b

export class Waechter {
  /** schwelle: ab welchem Sprung es als Blitz zählt, bezogen auf .25 + Tal. hoechstens: Obergrenze dafür. Fürs ganze Bild zählen immer zehn Prozent, auch wenn es schon hell ist. bis: So weit über dem Tal zählt der Beginn noch mit, damit auf ein langsames Aufhellen kein schnelles zu dicht folgt. Dann beenden auch erst Dellen ab .04 das Aufhellen. */
  constructor(schwelle, hoechstens = Infinity, bis = 0) { this.schwelle = schwelle; this.hoechstens = hoechstens; this.bis = bis; this.stand = 0; this.tal = 0; this.letzter = -9; this.steigt = false; this.hoch = 0 }
  /** Liefert die Helligkeit, die jetzt erlaubt ist. */
  pruefe(ziel, t, dt) {
    const alt = this.stand
    if (ziel <= alt) { // dunkler werden darf immer, das Tal merken
      this.stand = ziel; if (this.steigt && ziel < (this.bis ? this.hoch - .04 : alt - 1e-4)) { this.steigt = false; this.tal = ziel } else this.tal = Math.min(this.tal, ziel); return ziel
    }
    if (!this.steigt) {
      const sprung = ziel - this.tal
      if (sprung > Math.min(this.hoechstens, this.schwelle * (0.25 + this.tal)) && ziel - alt > 0) { // das wäre ein sichtbarer neuer Blitz
        if (t - this.letzter < ABSTAND) { this.stand = alt; return alt } // zu früh: stehen bleiben
        this.letzter = t; this.steigt = true
      }
    } else if (ziel - this.tal < this.bis) this.letzter = t
    this.stand = ziel; if (this.steigt) this.hoch = Math.max(this.hoch, ziel); else { this.hoch = 0; this.tal = Math.min(this.tal, alt) } return ziel
  }
  /** Was pruefe jetzt erlauben würde, ohne sich etwas zu merken. */
  darf(ziel, t) { return ziel > this.stand && !this.steigt && t - this.letzter < ABSTAND && ziel - this.tal > Math.min(this.hoechstens, this.schwelle * (.25 + this.tal)) ? this.stand : ziel }
  /** Nur mitlesen, nichts bremsen. */
  sieh(ziel, t) {
    const alt = this.stand; if (ziel <= alt) { if (this.steigt && ziel < alt - 1e-4) { this.steigt = false; this.tal = ziel } else this.tal = Math.min(this.tal, ziel) } else if (!this.steigt && ziel - this.tal > Math.min(this.hoechstens, this.schwelle * (.25 + this.tal))) { this.letzter = t; this.steigt = true } else if (!this.steigt) this.tal = Math.min(this.tal, alt)
    this.stand = ziel
  }
}

export class Blitzschutz {
  /** @param {{flaeche:number, seite:'l'|'r'|'m'}[]} gruppen flaeche = Anteil am Bildlicht bei Wert 1 */
  constructor(gruppen) {
    this.gruppen = gruppen; this.einzeln = gruppen.map(() => new Waechter(0.3)); this.vorher = new Float32Array(gruppen.length * 3); this.spitze = new Float32Array(gruppen.length)
    this.links = new Waechter(0.2, .095); this.rechts = new Waechter(0.2, .095); this.ganz = new Waechter(0.2, .095)
  }
  /** Volles Licht: merkt sich nur, was gezeigt wird. */
  sieh(werte, t) {
    let l = 0, r = 0, g = 0; for (let i = 0; i < this.gruppen.length; i++) { const o = i * 3, h = hell(werte[o], werte[o + 1], werte[o + 2]), a = h * this.gruppen[i].flaeche; this.einzeln[i].sieh(h, t); this.spitze[i] = Math.max(werte[o], this.vorher[o]); g += a; if (this.gruppen[i].seite !== 'r') l += a; if (this.gruppen[i].seite !== 'l') r += a }
    this.links.sieh(l, t); this.rechts.sieh(r, t); this.ganz.sieh(g, t); this.vorher.set(werte)
  }
  /** Verändert werte (rgb je Gruppe, linear) an Ort und Stelle. */
  pruefe(werte, t, dt) {
    const n = this.gruppen.length; let l = 0, r = 0, g = 0
    for (let i = 0; i < n; i++) {
      const o = i * 3; let R = werte[o], G = werte[o + 1], B = werte[o + 2]
      // Sattes Rot wächst und geht nur langsam (gut eine halbe Sekunde für den vollen Weg). Auch ins Dunkle, darum zählt die Farbe von eben mit.
      const v = this.vorher, alt = v[o], altSatt = alt > 1e-4 ? (alt - Math.max(v[o + 1], v[o + 2])) / alt : 0
      const satt = R > 1e-4 ? (R - Math.max(G, B)) / R : 0
      if (altSatt > 0.6) { const rest = Math.max(0, 1 - Math.max(.05, this.spitze[i]) * dt * 1.8 / alt); R = Math.max(R, alt * rest); G = Math.max(G, v[o + 1] * rest); B = Math.max(B, v[o + 2] * rest) }
      if (satt > 0.6 && R > alt) { const f = Math.min(1, (alt + Math.max(.05, R) * dt * 1.8) / R); R *= f; G *= f; B *= f }
      this.spitze[i] = R >= alt ? R : this.spitze[i]
      const h = hell(R, G, B), e = this.einzeln[i].pruefe(h, t, dt), f = h > 1e-6 ? e / h : 1
      werte[o] = R * f; werte[o + 1] = G * f; werte[o + 2] = B * f
      const a = e * this.gruppen[i].flaeche; g += a; if (this.gruppen[i].seite !== 'r') l += a; if (this.gruppen[i].seite !== 'l') r += a
    }
    // Immer alle fragen, auch bei völliger Dunkelheit: sonst merken sie sich das Tal nicht
    const teil = (w, x) => { const e = w.pruefe(x, t, dt); return x > 1e-6 ? e / x : 1 }
    const s = Math.min(teil(this.links, l), teil(this.rechts, r), teil(this.ganz, g))
    if (s < 1) for (let i = 0; i < n * 3; i++) werte[i] *= s
    this.vorher.set(werte)
    return s
  }
}
