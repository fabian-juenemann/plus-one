/** Das Licht einer Lampe auf den ersten Reihen. Nur ihr Anteil auf den Leuten,
 * sonst würden mit den Gesichtern auch der Dunst und die Wände aufgehen. */
import { Blitzschutz } from './blitzschutz.js'
import { EIS, WEISS, WARM } from './drops.js'

// Lichtbuch, Strahlen und Blitze, Farbe. Fehlt die Lampe, bleibt die über dem Pult.
const LAMPEN = {
  rombus: ['gegen', 'blinder', 'binder'], berghall: ['gegen', 'voll', 'reihe'], kstreet: ['dropvorn', 'dropvorn', 'laternen'],
  globe: ['pult', 'hoerner', 'hoerner'], 'elise-indoor': ['gegen'], waterbridge: ['pult'], sunrise: ['pult'], barn: ['laterne']
}
/** Diese Räume bekommen das Licht erst, wenn sie im Bild gesehen sind (Waterbridge ist auch noch nicht gemessen). Name heraus, und es gilt auch dort. */
export const WARTET = new Set(['elise-indoor', 'sunrise', 'waterbridge', 'barn'])
const STRAHL = new Set(['Halos', 'Einer, zwei, alle', 'Das Tor', 'Kreuzfeuer', 'Ruck', 'Schwarz auf die Eins', 'Eingefroren'])
/** So viel vom Licht im Groove haben die ersten Reihen im zweiten Drop, von der Eins an. */
const ZWEITER = 4.5
/** Räume, in denen die ersten Reihen im ersten Drop schon von der Eins an so hell sind wie im Groove.
 * Das Licht kommt von den Lampen, die gerade brennen: links ihre Farbe von links oben, rechts ihre Farbe von rechts. Sind sie aus, bleibt es schwarz.
 * ab: Sekunden nach der Eins, bis dahin gehört der Drop der Form. Berghall lebt vom Schwarz auf der Eins, darum erst ab 2.
 * ganz: Ab diesem Anteil der Helligkeit im Groove ist es voll da. Im Berghall brennen in den Formen nur wenige Lampen.
 * mal: Vielfaches vom Groove, seite und oben: Anteil daran aus diesen Richtungen. Name heraus, und es gilt wieder die Regel mit zwei Sekunden Form. */
export const SOFORT = { rombus: { ab: 0, ganz: .5, mal: 1.1, seite: .9, oben: .4 }, berghall: { ab: 2, ganz: .12, mal: 1.1, seite: .9, oben: .4 } }
const STILL = new Set(['pult', 'tafel', 'bildschirm', 'arbeit', 'not', 'nacht', 'hof', 'keller', 'boden', 'bar', 'fassade', 'nischen', 'oben', 'unten', 'treppe'])
const weich = x => x * x * (3 - 2 * x)
const hell = (r, g, b) => .2126 * r + .7152 * g + .0722 * b

/** Der Blitz in „Eingefroren“ (Rombus, nur volles Licht): Er trifft die ersten Reihen
 * hart von einer Seite, bei jedem Blitz von der anderen, die abgewandte Seite bleibt
 * schwarz: Licht von vorn macht aus den Leuten ausgeschnittene Bilder bei Tag. Dahinter bleiben Umrisse vor dem hellen Nebel. Die Filmkurve und
 * die Decke im Shader (crowdTop) halten Haut unter 225 von 255. L: sechs Richtungen zu
 * je vier Werten, 0 rechts, 4 links, 8 oben, 12 unten, 16 zum Pult, 20 nach hinten. */
export const HART = { seite: 6, vorn: 0, schatten: 0, hinten: .5, ab: 3.6, weg: 1.2, farbe: [.8, .95, 1.2] }
export function hart(L, tiefe, blende, nr, H) {
  const x = Math.min(1, Math.max(0, (tiefe - H.ab) / H.weg)), nah = 1 - x * x * (3 - 2 * x), an = nr % 2 ? 0 : 4, k = nah / blende
  for (let c = 0; c < 3; c++) {
    for (const r of [0, 4, 12, 16]) L[r + c] *= H.hinten + (H.schatten - H.hinten) * nah
    L[an + c] += H.seite * k * H.farbe[c]; L[16 + c] += H.vorn * k * H.farbe[c]
  }
}

export function frontlicht(name, gruppen, wartet = WARTET) {
  const lampen = LAMPEN[name]; if (!lampen || wartet.has(name)) return null
  const finde = rolle => gruppen.findIndex(g => g.rolle === rolle), pult = finde('pult')
  let blitz = null, groove, seit, anfang, platz, mittel, zahl, eins, gruppe, voll, zeit, boden = 0, gedeckt = ZWEITER
  const farbe = [1, 1, 1], jetzt = SOFORT[name], links = new Float32Array(3), rechts = new Float32Array(3); let schein = 0, normal = 0, bilder = 0, stufe = 0, flanke = 0
  /** Die Farben links und rechts. Die Seitenlampen zählen dafür mehr als die Deckenmitte, sonst wären beide Seiten gleich. Zurück kommt, wie hell der Saal ist. */
  const seiten = w => {
    let an = 0; links.fill(0); rechts.fill(0)
    for (let i = 0; i < gruppen.length; i++) {
      const g = gruppen[i]; if (STILL.has(g.rolle)) continue
      const f = g.flaeche ?? .1, l = g.seite === 'l' ? 6 : g.seite === 'r' ? 0 : .5, re = g.seite === 'r' ? 6 : g.seite === 'l' ? 0 : .5
      an += f * hell(w[3 * i] ?? 0, w[3 * i + 1] ?? 0, w[3 * i + 2] ?? 0)
      for (let c = 0; c < 3; c++) { links[c] += (w[3 * i + c] ?? 0) * f * l; rechts[c] += (w[3 * i + c] ?? 0) * f * re }
    }
    return an
  }
  /** Die Farbe F, auf Helligkeit a gebracht. Kein sattes Rot auf Haut. Brennt dort nichts, gilt die Farbe der Form. */
  const lege = (w, F, a) => {
    if (!(hell(F[0], F[1], F[2]) > 1e-5)) F = farbe
    const g = Math.max(F[1], .41 * F[0]), b = Math.max(F[2], .24 * F[0]), k = a / hell(F[0], g, b); w[0] = F[0] * k; w[1] = g * k; w[2] = b * k
  }
  /** Nur was die Lampen nicht schon selbst auf die Leute werfen. */
  const dazu = (L, r, w, a, blende) => { const soll = a * hell(w[0], w[1], w[2]), da = hell(L[r], L[r + 1], L[r + 2]) * blende; if (soll > da) for (let c = 0; c < 3; c++) L[r + c] += (1 - da / soll) * a * w[c] / blende }
  return {
    hart: { ...HART },
    bild(licht, s, t, dt) {
      const { zustand: z, uhr, drops, aus } = licht
      zeit = t; voll = licht.voll; groove = z.moment === 'groove'; if (jetzt) schein = seiten(aus?.werte ?? [])
      blitz = voll && name === 'rombus' && z.moment === 'drop' && aus.blendeHalten && aus.blitz != null && aus.gegenlicht?.dazu > 0 && drops.e?.name === 'Eingefroren' ? aus.blitz : null
      // Wie im Messlauf ab Schlag 14. Bei kürzerem Groove zählt, was da war.
      if (groove && (!platz || seit !== z.seit || anfang !== (s - z.seit < 14))) {
        platz = new WeakMap(); mittel = zahl = 0; seit = z.seit; anfang = s - seit < 14; normal = bilder = 0
      }
      if (groove && jetzt) normal += (schein - normal) / ++bilder
      // Geht es aus dem Drop gleich in den Break oder den nächsten Aufbau, geht dieses Licht in gut einer Sekunde aus, nicht auf einen Schlag.
      if (z.moment !== 'drop' && z.moment !== 'rollen') { boden = groove || z.moment === 'halt' ? 0 : Math.max(0, boden - dt); gedeckt = ZWEITER; stufe = flanke = 0; return }
      // Sekunden am Ohr, auch über einen Tempowechsel. Die Eins gehört zum Drop,
      // nicht zum Ende der Form und auch nicht zum Beginn des Rollens.
      const b = s - z.letzterDrop, a = uhr.zeitFuer ? uhr.zeitFuer(s) - uhr.zeitFuer(z.letzterDrop) : b * 60 / (uhr.bpmBei?.(s) ?? 130)
      // Der zweite, größere Drop einer Platte beginnt ohne Dunkel: Die ersten Reihen sind von der Eins an heller als davor.
      boden = z.nummer === 2 ? ZWEITER : a <= 2 ? 0 : a < 4 ? .6 * weich((a - 2) / 2) : a < 8 ? .6 + .6 * weich((a - 4) / 4) : 1.2
      const form = drops.e?.name, P = drops.P
      // In einer Salve mit gehaltener Blende bleibt die Halle zwischen zwei Blitzen
      // schwarz, die ersten Reihen nach zwei Sekunden nicht mehr ganz: .6 und nicht
      // mehr, die Form lebt vom Schwarz dazwischen. Danach steigt
      // es in einer halben Sekunde weiter. Rot gegen Blau zählt auch im Dauerlicht mit.
      gedeckt = voll && aus.blendeHalten && aus.blitz != null ? .6 : Math.min(ZWEITER, gedeckt + dt * 1.2)
      boden = Math.min(boden, gedeckt); stufe = flanke = 0
      if (jetzt && z.nummer !== 2 && form !== 'Eingefroren') { // der harte Blitz hat sein eigenes Licht
        // Folgt den Lampen: ab der halben Helligkeit im Groove ganz da, im Schwarz einer Form ganz weg. Mit dem Rollen gehen die Seiten in zwei Sekunden wieder aus.
        const an = (normal > 0 ? weich(Math.min(1, schein / normal / jetzt.ganz)) : 0) * (jetzt.ab ? weich(Math.min(1, Math.max(0, (a - jetzt.ab) / .4))) : 1)
        flanke = z.moment === 'drop' ? 1 : Math.max(0, 1 - (uhr.zeitFuer ? uhr.zeitFuer(s) - uhr.zeitFuer(z.seit) : (s - z.seit) * 60 / (uhr.bpmBei?.(s) ?? 130)) / 2)
        stufe = Math.max(boden, jetzt.mal * an * (z.moment === 'drop' ? 1 : flanke)); flanke *= an
      }
      if (eins !== z.letzterDrop) {
        const i = finde(lampen[!form ? 0 : STRAHL.has(form) ? 1 : 2] ?? lampen[0])
        gruppe = i < 0 ? pult : i; eins = z.letzterDrop
      }
      // Die Farbe der stärksten gemalten Lampe, im Lichtbuch die der gewählten.
      // Im Schwarz bleibt ein kalter Rest. Ein Blitz färbt ihn nicht schlagartig um.
      const w = aus.werte; let l = form ? -1 : gruppe, hoch = 0
      if (form) for (const k of P.L) if (k.art !== 'fest') {
        const o = 3 * k.i, h = Math.max(w[o], w[o + 1], w[o + 2])
        if (h > hoch) { hoch = h; l = k.i }
      }
      const o = 3 * l, f = l >= 0 ? Math.max(w[o], w[o + 1], w[o + 2]) : 0, rest = form ? form === 'Eingefroren' ? WEISS : EIS : WARM
      const zug = boden ? 1 - Math.exp(-dt / .4) : 1
      for (let c = 0; c < 3; c++) farbe[c] += ((f > .001 ? w[o + c] / f : rest[c]) - farbe[c]) * zug
    },
    /** Nach deckeln und zahm, Richtung 16 zum Pult. Je Platz das wirkliche
     * Licht mal Blende merken. */
    beleuchte(m, L, blende) {
      if (blitz !== null) { if (blende > 1e-6) hart(L, m.tiefe, blende, blitz, this.hart); return }
      if (!platz || !(m.tiefe < 5.4 && blende > 1e-6)) return
      let p = platz.get(m)
      const h = hell(L[16], L[17], L[18]) * blende
      if (groove) {
        if (!p) { p = { n: 0, mittel: 0 }; platz.set(m, p) }
        p.mittel += (h - p.mittel) / ++p.n; mittel += (h - mittel) / ++zahl
        return
      }
      if (!boden && !stufe) return
      // Wer erst im Drop nach vorn kommt, bekommt das Mittel der ersten Reihen.
      if (!p) { p = { mittel }; platz.set(m, p) }
      if (!(p.mittel > 0)) return
      if (stufe > 0) {
        const w = p.w ??= new Float32Array(3), ziel = stufe * p.mittel * (1 - weich(Math.min(1, Math.max(0, (m.tiefe - 4.6) / .8)))), schutz = p.schutz ??= new Blitzschutz([{ flaeche: 1, seite: 'm' }])
        for (let c = 0; c < 3; c++) w[c] = links[c] + rechts[c]
        lege(w, [w[0], w[1], w[2]], ziel); if (voll) schutz.sieh(w, zeit); else schutz.pruefe(w, zeit, zeit - (p.zeit ?? zeit)); p.zeit = zeit
        const darf = hell(w[0], w[1], w[2]); dazu(L, 16, w, 1, blende)
        if (flanke > 0) { lege(w, links, darf); dazu(L, 4, w, jetzt.seite * flanke, blende); dazu(L, 8, w, jetzt.oben * flanke, blende); lege(w, rechts, darf); dazu(L, 0, w, jetzt.seite * flanke, blende) }
        return
      }
      // Die Sonde nennt für jede Gruppe sechs Richtungen zu je drei Farben.
      // Fehlt die Messung, fällt die Farbe der Lampe unverändert auf den Platz.
      const K = m.licht?.K, o = 18 * gruppe + 12, f = gruppe >= 0 && K ? Math.max(K[o], K[o + 1], K[o + 2]) : 0
      const w = p.w ??= new Float32Array(3)
      for (let c = 0; c < 3; c++) w[c] = farbe[c] * (f > 0 ? .5 + .5 * K[o + c] / f : 1)
      w[1] = Math.max(w[1], .41 * w[0]); w[2] = Math.max(w[2], .24 * w[0]) // kein sattes Rot, auch beim Wechsel auf sanft
      const ziel = boden * p.mittel * (1 - weich(Math.min(1, Math.max(0, (m.tiefe - 4.6) / .8))))
      const mal = ziel / hell(w[0], w[1], w[2]); for (let c = 0; c < 3; c++) w[c] *= mal
      // Die Hülle prüfen, nicht die Differenz: An einer hellen Kick fehlt
      // nichts, im nächsten Bild darf die Lampe deshalb nicht nachblitzen.
      const schutz = p.schutz ??= new Blitzschutz([{ flaeche: 1, seite: 'm' }])
      if (voll) schutz.sieh(w, zeit); else schutz.pruefe(w, zeit, zeit - (p.zeit ?? zeit))
      p.zeit = zeit
      const darf = hell(w[0], w[1], w[2]); if (darf <= h) return
      const fehlt = (1 - h / darf) / blende
      for (let c = 0; c < 3; c++) L[16 + c] += fehlt * w[c]
    }
  }
}
