import {suchstand213} from "../../einstellungen.js"
/** Bildzeit im KissKat. Die Adresse wird einmal gelesen.
 * Ohne Messauftrag bleiben die acht Teile eingeschaltet.
 * Die drei Abkürzungen lassen sich einzeln zurücknehmen.
 */
export const TEILE = ['neon', 'roehren', 'schein', 'glanz', 'pult', 'leute', 'dunst', 'kugel']

export function zeitwahl(suche = suchstand213 ?? '') {
  const q = new URLSearchParams(suche)
  const namen = new Set(q.getAll('ohne').flatMap(s => s.split(',').map(n => n.trim())))
  const aus = TEILE.filter(n => namen.has(n))
  return {
    ohne: aus.length ? Object.fromEntries(aus.map(n => [n, true])) : null,
    raumvor: q.get('raumvor') !== '0',
    rohrlicht: q.get('rohrlicht') !== '0',
    linienweg: (q.get('linienweg') ?? q.get('rohrlicht')) !== '0',
    tafelcache: q.get('tafelcache') !== '0'
  }
}

/** Momentaufnahme der letzten Zeichnung, nur auf Abruf.
 * Keine Zeitmessung, keine Liste der bisherigen Bilder.
 * Die Platte liest Farbe in Vierern, Grau in Paaren
 * und bei Grau genau einmal den Farbton.
 */
export function kisskatlast(b) {
  const u = b.plate.uniforms, m = b.lichter.uniforms
  const farbe = u.saltColouredCount.value, grau = u.saltGreyCount.value
  const aus = b.ohne, n = b.neon
  return {
    moment: b.moment, ohne: Object.keys(aus ?? {}),
    raumvor: b.zeitwahl.raumvor, fotoZuerst: !!b.raumVorBild,
    rohrlicht: n.uniforms.rohrlicht.value,
    linienweg: n.passes[0].material.uniforms.linienweg.value,
    tafelcache: b.zeitwahl.tafelcache,
    schilder: aus?.roehren || aus?.neon ? 0 : n.felder.filter(f => f.platz >= 0 && f.glas > 0).length,
    rohrstuecke: n.rohrstuecke ?? 0,
    farbe, grau, lesungen: Math.ceil(farbe / 4) * 4 + Math.ceil(grau / 2) * 2 + (grau ? 1 : 0),
    strahler: m.saltMoverCount.value, verfolger: m.saltBallCount.value,
    dunstgruppen: aus?.dunst ? 0 : b.dunst._u?.saltScatterCount?.value ?? null
  }
}

/** Nur im Messlauf. Der Zustand der Leute, Finger und
 * Schilder läuft weiter. Auch ein Zeichnungsfehler darf
 * kein Netz für den nächsten Raum verschwinden lassen.
 */
export function messbild(b, dt, roh) {
  const aus = b.ohne, weg = []
  const zurueck = aus.dunst ? ohneDunst(b.dunst) : null
  const verdecke = m => { if (m?.visible) { weg.push(m); m.visible = false } }
  try {
    if (aus.roehren || aus.neon) verdecke(b.neon.mesh)
    if (aus.pult) verdecke(b.pult.mesh)
    if (aus.leute) {
      verdecke(b.menschen?.mesh)
      for (const m of b.menschen?.meshes ?? []) verdecke(m)
    }
    if (aus.kugel) { verdecke(b.spiegel.mesh); verdecke(b.funkeln.mesh) }
    if (aus.dunst) { verdecke(b.anfaenge?.mesh); verdecke(b.staub) }
    b.stage.draw(dt, roh)
  } finally { zurueck?.(); for (const m of weg) m.visible = true }
}

/** Das Volumen des Standarddunsts bleibt unbenutzt.
 * Die letzte Tiefe null ergibt in saltHaze genau
 * vec4(0,0,0,1). Nur für diese eine Zeichnung.
 */
export function ohneDunst(d) {
  const u = d.uniforms, luft = d.air, ende = u.saltHazeEnd.value
  const boden = u.saltGround.value, dichte = luft.saltHazeAir.value
  const x = ende.x, w = ende.w, g = boden.x, k = dichte.x, an = luft.fogOn?.value
  ende.x = ende.w = boden.x = dichte.x = 0
  if (luft.fogOn) luft.fogOn.value = 0
  return () => {
    ende.x = x; ende.w = w; boden.x = g; dichte.x = k
    if (luft.fogOn) luft.fogOn.value = an
  }
}
