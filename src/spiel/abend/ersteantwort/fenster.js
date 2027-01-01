// Einmal beim Eintritt. Aufruf direkt nach dem kleinen Licht in vorGlatt.
// Keine eigene Uhr und kein Empfänger am Bus. Der nächste Frame beginnt
// wieder mit dem unveränderten Lichtbuch.
const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
const atem = (t, an, hoch, los) => weich((t - an) / (hoch - an)) * weich((8 - t) / (8 - los))

function licht(L, name, anteil, zugabe, grenze) {
  for (let i = 0; i < L.gruppen.length; i++) {
    if (L.gruppen[i].name !== name) continue
    const j = 3 * i, r = L.roh
    const wert = Math.max(r[j], r[j + 1], r[j + 2])
    if (!(wert > .001)) continue
    // Kein Aufhellen einer dunklen Quelle. Die vorhandene Farbe bleibt.
    const delta = zugabe > 0 ? Math.min(zugabe, Math.max(0, grenze - wert), 4 * wert) :
      Math.max(zugabe, -.28 * wert)
    if (!delta) continue
    const faktor = 1 + anteil * delta / wert
    r[j] *= faktor
    r[j + 1] *= faktor
    r[j + 2] *= faktor
  }
}

export function antwort(L, s, q) {
  const z = L?.zustand
  if (!q || !z || !L.roh || !L.gruppen || !Number.isFinite(s) || !(q.seit > 0 && q.seit < 8) ||
      !(q.staerke > 0 && q.staerke <= 1) || !(q.treffer >= 6) ||
      (q.hand !== 'l' && q.hand !== 'r') || L.raum?.name !== q.raum || z.raum !== q.raum) return
  if ((z.moment !== 'einlass' && !(z.moment === 'ankommen' && z.vorher === 'einlass')) ||
      z.wasserruhe || z.bogen === 'handruhe' || z.ruht || z.art || z.frei || z.getragen ||
      z.vier || z.handschluss || z.handlauf || z.schlaglicht || z.gipfel || z.gipfelBald ||
      z.gross > .01 || z.zuege?.grossAnteil > 0 || L.beginn || L.inszenierung?.hauptbild ||
      L.saal < .9 || L.saalZiel < .9 || L.aus?.schlaglicht || L.schlaglicht?.nach || L.drops?.e) return
  for (const wort of ['dunkel', 'still', 'augen_zu', 'wand', 'bild', 'summen']) {
    const ab = z.wirkung?.get?.(wort)?.schlag
    if (s >= ab && s - ab < 16) return
  }
  const t = q.seit, a = q.staerke
  if (q.raum === 'waterbridge') {
    // Entweder erster Fingerreflex oder diese Alternative. Dieselben Spots
    // über den Menschen nehmen den Griff auf. Fenster und Bar bleiben ruhig.
    if (Number.isFinite(z.ausgabe?.ufer) || z.himmel?.sonne > 0 || (z.gipfelAb != null && z.gipfelAb >= 0) ||
        Math.max(z.tag ?? 0, z.nacht ?? 0) >= .45) return
    const oben = atem(t, .05, 2.85, 3.7)
    licht(L, 'spots', a * oben, z.sanft === false ? .093 : .078, .46)
  } else if (q.raum === 'sunrise') {
    // Auf vier löst sich das Wandbild hinter der letzten Schulter.
    // Die Isolatorbirnen treten einmal zurück. Kein Griff in die Jalousien.
    if (z.auf || z.gipfelWar || z.tag !== 0 || z.nacht >= .275 || !(z.offen?.length >= 6)) return
    for (let i = 0; i < 6; i++) if (z.offen[i] !== 0) return
    const links = q.hand === 'l'
    const birnen = atem(t, links ? 0 : 1.2, links ? 2.6 : 4.25, 4.7)
    const bild = atem(t, links ? .8 : 0, links ? 4 : 2.9, 4.45)
    licht(L, 'isolator', a * birnen, -.085, 0)
    licht(L, 'bild', a * bild, z.sanft === false ? .145 : .122, .202)
  }
}
