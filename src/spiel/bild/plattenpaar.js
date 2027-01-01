/**
 * Zwei Platten auf der Leuchttafel: links und rechts je ein Titel, darunter der Künstler und ein Wort dafür, wie sich die Platte anfühlt, darunter Genre und Tempo, dazwischen ein leises „oder“.
 * Das Wort leuchtet in der Farbe der Marke, es kommt aus texte/worte/plattenwahl.txt. Genre und Tempo kommen aus dem Katalog. Was dort fehlt, bleibt leer, geraten wird nichts.
 * Um den Buchstaben zur Wahl steht eine Taste. Mit dem ersten Griff leuchtet der gewählte Titel auf und rutscht in die Mitte, der andere tritt zurück.
 * Was darunter steht, geht erst weg, dann kommt die nächste Zeile, damit nie zwei Texte übereinander liegen. Ohne Antwort ebenso. Die Logik steht in kern/plattenwahl.js.
 */
const RAND = 40, TITEL = 54, ODER = 27, ANGABE = 32, KLEINSTE = 24, SPALTE = .262, ZEILEN = [100, 160, 204], /* Grundlinien: Titel, Künstler und Gefühl, Genre und Tempo */ ABSTAND = 26, KOMMT = 260, RUTSCHT = 300, WEG = 120, LUFT = 30
const weich = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }

/** Was unter dem Titel steht. Das Tempo ist das, was man hört: Manche Platten laufen im Set schneller als auf der Datei. @returns {[string, string]} */
export function angaben(s) {
  const t = Math.round(s.spieltempo ?? s.bpm); return [String(s.kuenstler ?? '').trim(), [String(s.genre ?? '').trim(), t > 0 ? `${t} BPM` : ''].filter(Boolean).join(' · ')]
}

export class Plattenpaar {
  /** @param {import('./tafel.js').Tafel} tafel */
  constructor(tafel) { this.tafel = tafel; tafel.paar = this; this.w = null; this.blatt = null }
  /** Es wartet auf eine Hand. Dann ist am Pult keine Taste dran. */
  get offen() { return !!this.w && this.w.ende === null }
  /** Kürzen immer auf beiden Seiten. Griff und Gefühl bleiben. */
  vorschau({ paar, oder }, g) {
    const T = this.tafel, platz = T.lage.w - 72, seiten = paar.map((z, i) => {
      const [wer, was] = angaben(z.stueck), taste = '[' + z.text[z.marke ?? 0].toLowerCase() + ']'
      const tempo = was.split(' · ').at(-1)
      return [[taste, z.anzeige, wer, z.wort, was], [taste, z.anzeige, z.wort, tempo], [taste, z.anzeige, z.wort, i ? tempo : tempo.replace(/ BPM$/, '')], [taste, z.wort, was], [taste, z.wort, tempo], [taste, z.wort]]
    })
    T.c.font = '560 ' + g + 'px Tafel'
    for (let i = 0; i < seiten[0].length; i++) {
      const text = seiten.map(s => s[i].filter(Boolean).join(' ')).join('  ' + oder + '  ')
      if (text.length > 60 && i < seiten[0].length - 1) continue
      const k = Math.min(g, Math.floor(g * platz / T.c.measureText(text).width))
      if (k >= 28 || i === seiten[0].length - 1) return T.zeichneReihe(text, k)
    }
  }
  /** @param {{zeilen:{anzeige:string, marke?:number, wort?:string, stueck:{kuenstler?:string, genre?:string, bpm?:number, spieltempo?:number}}[], nr?:number}|null} z nr: diese ist gewählt. null: keine Antwort */
  zeige(z) {
    const jetzt = performance.now(); if (this.w && (!z || z.nr != null)) { this.w.nr = z?.nr ?? null; this.w.ende = jetzt; this.tafel.schmutzig = true; return } if (!z) return
    const T = this.tafel, L = T.lage, breit = r => r ? r.w - 2 * RAND : 0, oder = z.oder ? T.zeichneReihe(z.oder, ODER) : null, platz = L.w * (1 - 2 * SPALTE) - breit(oder) - 2 * LUFT
    let titel = z.zeilen.map(x => T.zeichneReihe(x.anzeige, TITEL)); const lang = Math.max(...titel.map(breit)); if (lang > platz) titel = z.zeilen.map(x => T.zeichneReihe(x.anzeige, Math.floor(TITEL * platz / lang))) // beide gleich groß
    const spalte = 2 * (L.w * (.5 - SPALTE) - LUFT / 2), passt = (text, spalte) => { // eine lange Zeile wird kleiner und erst dann gekürzt, nie ragt sie zur anderen Platte hinüber
      if (!text) return null; let r = T.zeichneReihe(text, ANGABE); if (breit(r) > spalte) r = T.zeichneReihe(text, Math.max(KLEINSTE, Math.floor(ANGABE * spalte / breit(r)))); while (breit(r) > spalte && text.length > 2) r = T.zeichneReihe((text = text.replace(/.…?$/u, '').trimEnd()) + '…', KLEINSTE); return r
    }
    const seiten = z.zeilen.map((x, i) => {
      const mitte = RAND + L.w * (i ? 1 - SPALTE : SPALTE), links = r => Math.round(mitte - breit(r) / 2 - RAND)
      const [wer, was] = angaben(x.stueck), hoch = (r, k) => ZEILEN[k] - RAND - r.groesse, gefuehl = x.wort ? passt(x.wort, spalte) : null, name = passt(wer, spalte - (gefuehl ? breit(gefuehl) + ABSTAND : 0)), genre = passt(was, spalte), unter = []
      const ab = Math.round(mitte - (breit(name) + breit(gefuehl) + (name && gefuehl ? ABSTAND : 0)) / 2 - RAND); if (name) unter.push({ bild: name.aus, x: ab, y: hoch(name, 1) })
      if (gefuehl) unter.push({ bild: this.#faerbe(gefuehl), x: ab + (name ? breit(name) + ABSTAND : 0), y: hoch(gefuehl, 1) }); if (genre) unter.push({ bild: genre.aus, x: links(genre), y: hoch(genre, 2) })
      return { titel: titel[i], taste: this.#taste(titel[i], x.marke ?? 0), marke: x.marke, mitte, x: links(titel[i]), unter }
    })
    this.w = { seiten, oder, von: jetzt, nr: null, ende: null }; T.schmutzig = true
  }
  /** Eine Reihe in der Farbe der Marke. */
  #faerbe(r) { const b = new OffscreenCanvas(r.aus.width, r.aus.height), c = b.getContext('2d'); c.drawImage(r.aus, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = this.tafel.farben.marke; c.fillRect(0, 0, b.width, b.height); return b }
  #hoehe(s) { return ZEILEN[0] - RAND - s.titel.groesse }
  /** Links und rechts weicht die Schrift dem Rand der Taste aus, auch mitten im Titel. */
  #taste(r, i) {
    const c = r.aus.getContext('2d'), x = RAND + r.x[i], bis = RAND + r.x[i + 1], y = RAND + r.groesse
    c.clearRect(0, 0, r.aus.width, r.aus.height)
    c.fillText(r.text.slice(0, i), RAND - 10, y); c.fillText(r.text[i], x, y); c.fillText(r.text.slice(i + 1), bis + 10, y)
    return { x: x - 5, w: bis - x + 10 }
  }
  #seite(s, k, marke, titelK = k) {
    const T = this.tafel, c = T.c, y = this.#hoehe(s), t = s.taste
    c.globalAlpha = titelK; c.drawImage(s.titel.aus, s.x, y); c.globalAlpha = k; for (const u of s.unter) c.drawImage(u.bild, u.x, u.y)
    if (marke) {
      c.globalAlpha = k * .9; c.strokeStyle = T.farben.marke; c.lineWidth = 2
      c.beginPath(); c.roundRect(s.x + t.x, y + RAND, t.w, s.titel.groesse * 1.25, 7); c.stroke()
    }
    c.globalAlpha = 1
  }
  #oder(k) { const o = this.w.oder, T = this.tafel; if (!o) return; T.c.globalAlpha = k * .8; T.c.drawImage(o.spaeter, Math.round(T.lage.w / 2 + RAND - (o.w - 2 * RAND) / 2 - RAND), ZEILEN[0] - RAND - ODER); T.c.globalAlpha = 1 }
  /** Solange beide zur Wahl stehen, gehört die Tafel ihnen. */
  male(jetzt) {
    const w = this.w; if (!w || w.ende !== null) return false; const T = this.tafel, da = jetzt - w.von; if (da > KOMMT + 60 && !T.schmutzig && !w.lief) return true
    w.lief = da < KOMMT; T.schmutzig = false; T.c.clearRect(0, 0, T.canvas.width, T.canvas.height); const k = weich(da / KOMMT); w.sichtbar = k; for (const s of w.seiten) this.#seite(s, k, true); this.#oder(k); return true
  }
  /** Danach, über dem fertigen Bild der laufenden Zeile: Der gewählte Titel kommt von seinem Platz in die Mitte. Alles andere verschwindet zuerst, dann erscheint, was unter dem Titel steht. */
  schiebe(jetzt) {
    const w = this.w; if (!w || w.ende === null) return; const T = this.tafel, c = T.c, C = T.canvas, seit = jetzt - w.ende, s = w.seiten[w.nr]
    if (seit >= RUTSCHT || T.neu !== false && s?.marke != null && (seit >= WEG || T.pos > 0) && T.dran?.()) { this.w = null; T.schmutzig = true; return }
    const B = this.blatt ??= new OffscreenCanvas(C.width, C.height), b = B.getContext('2d'); B.width = C.width; B.height = C.height; b.drawImage(C, 0, 0); c.clearRect(0, 0, C.width, C.height)
    const g = weich(seit / RUTSCHT), rest = weich(1 - seit / WEG), neu = weich((seit - WEG) / (RUTSCHT - WEG)), oben = T.oben ?? 0, h = s ? Math.min(C.height, Math.round(oben + RAND + (T.reihen?.[T.reihe]?.groesse ?? TITEL) * 1.3)) : 0
    if (s?.marke != null) { // Nach einem Griff bleibt der Titel kurz an seinem Platz.
      const x = T.neu === false ? Math.round(s.x + (RAND + T.lage.w / 2 - s.mitte) * g) : s.x
      const y = T.neu === false ? Math.round(this.#hoehe(s) * (1 - g) + oben * g) : this.#hoehe(s)
      c.drawImage(s.titel.schein, x, y); c.drawImage(s.titel.an, x, y)
    } else if (s) {
      // Der ganze Titel leuchtet kurz auf. Der Strich unter der nächsten Taste bleibt frei.
      const x = Math.round((s.mitte - RAND - T.lage.w / 2) * (1 - g)), y = Math.round((this.#hoehe(s) - oben) * (1 - g))
      c.drawImage(B, 0, 0, C.width, h, x, y, C.width, h)
      if (rest) {
        const r = T.reihen?.[T.reihe] ?? s.titel, links = x + Math.round((C.width - r.w) / 2)
        c.globalAlpha = rest; c.drawImage(r.schein, links, y + oben); c.drawImage(r.an, links, y + oben); c.globalAlpha = 1
      }
    }
    if (h < C.height) { c.globalAlpha = neu; c.drawImage(B, 0, h, C.width, C.height - h, 0, h, C.width, C.height - h); c.globalAlpha = 1 }
    const alt = T.neu === false ? rest : rest * (w.sichtbar ?? 0) // Nur ausblenden, was schon zu sehen war
    if (alt) { w.seiten.forEach((x, i) => this.#seite(x, alt * .8, false, i === w.nr ? 0 : alt * .8)); this.#oder(alt) }
    T.schmutzig = true
  }
}
