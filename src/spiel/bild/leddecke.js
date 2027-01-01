/**
 * Die LED-Decke eines Raums (Waterbridge): 1275 Lichtpunkte, jeder mit eigener Farbe, gerechnet auf der Grafikkarte (engine/led-canopy).
 * Sie tut zwei Dinge zugleich. Man sieht die Punkte selbst, und ihr Licht färbt den vorgerechneten Raum: Die mittlere Farbe von 70 Feldern wird auf die Lichtschichten des Raums verteilt.
 * Welches Muster läuft, steht im Lichtbuch (licht/waterbridge.js) und kommt als zustand.decke:
 *   { nr, name, ueber, art, wert }  das Muster. Eine neue nr lässt es über so viele Schläge hereinfließen, art ist der Weg (sweep, return, melt, centre, fade)
 *   farben [4 mal rgb], an (0 bis 1, das Ganze), nach (Nachleuchten in Sekunden), schlag, kick, bass, hat, tune, tone, build, drop (Sekunden seither)
 *   tief, zonen (0 bis 1)  Schwarz zwischen den Punkten und dunkle Bereiche, durch die das Muster läuft
 *   zwischen (0 bis 1)     wie viel Licht im Bild zwischen den Punkten stehen bleibt, 1 = alles. Das Licht im Raum ändert es nicht
 *   tipps [{ x, art: point | wave | ring, kraft, farbe, tempo }]  was die Finger gerade gesetzt haben. Wird hier geleert.
 * Ein Raum mit Decke hat in raum.json "decke": "decke.json": { spalten, reihen, knick, teilung, felder: { spalten, reihen }, ecke, sicht, bild, raum, gruppen: [Schicht], h: [[Anteil je Feld] je Schicht] }.
 */
import { LedCanopy, LedSkin } from "../../salt/engine/led-canopy.js"
import { bandpunkt } from './bandpunkt.js'

/** Licht je Schicht aus den Feldfarben: H mal Farbe. Schreibt in w (drei Zahlen je Lichtgruppe). */
export function verteile(H, felder, orte, staerke, w) {
  for (let k = 0; k < H.length; k++) { const o = orte[k], h = H[k]; if (o < 0) continue; let r = 0, g = 0, b = 0; for (let f = 0; f < h.length; f++) { const x = h[f]; if (x) { r += x * felder[3 * f]; g += x * felder[3 * f + 1]; b += x * felder[3 * f + 2] } } w[3 * o] = r * staerke; w[3 * o + 1] = g * staerke; w[3 * o + 2] = b * staerke }
  return w
}
const KEINE = Object.freeze([])

export class LedDecke {
  /** @param decke der Eintrag decke aus raum.json. Braucht noch keine Platte: Beim Vorbereiten im Hintergrund anlegen, dann bereite() rufen. */
  constructor({ renderer, decke }) {
    const q = this.q = decke; this.renderer = renderer; this.H = q.h.map(r => Float32Array.from(r)); this.nr = null; this.orte = []; this.haut = this.mesh = null; this.steht = false
    this.led = new LedCanopy({ columns: q.spalten, rows: q.reihen, fold: q.knick, pitch: q.teilung, fields: { columns: q.felder.spalten, rows: q.felder.reihen }, focus: q.mitte ?? [0, 2.8] })
  }
  // Ohne Dunst: Mit ihm zeichnete die Haut auf einer Tesla T4 nichts, ohne jede Fehlermeldung. Der Dunst nähme den Punkten nur wenig Licht
  #haut() { const [x, y, z] = this.q.ecke; this.haut = new LedSkin({ canopy: this.led, corner: [x, z, -y], across: [1, 0, 0], along: [0, 0, -1] }); this.mesh = this.haut.mesh; if (this.tafelRaster173) (function begrenzeRaster(material, feld) {
  if (!Array.isArray(feld) || feld.length !== 4 ||
      !feld.every(v => Number.isFinite(v) && v >= 0 && v <= 1) ||
      feld[2] <= feld[0] || feld[3] <= feld[1]) return
  const ausgabe = 'pc_fragColor=vec4(c,0.);'
  const f = material.fragmentShader
  if (f.split(ausgabe).length !== 2 ||
      !f.includes('vec2 s=gl_FragCoord.xy/ledScreen;') ||
      !f.includes('vec3 c=saltLeds(vAt,blur)*(seen*ledGain);')) return
  // Feld aus laden.js in Bildanteilen mit Ursprung links unten.
  // Nur nach der Berechnung von dFdx und dFdy verzweigen.
  const [x0,y0,x1,y1] = feld.map(x => x.toFixed(9))
  material.fragmentShader = f.replace(ausgabe, `
  vec2 glasAbstand = min(s-vec2(${x0},${y0}),vec2(${x1},${y1})-s);
  float glasRand = min(glasAbstand.x*30.,glasAbstand.y*40.);
  if(glasRand>.25){
    float spitze = max(0.,max(c.r,max(c.g,c.b))-.004);
    c *= 1.-smoothstep(.25,1.25,glasRand)*(.68*spitze/(spitze+.030));
  }
  ${ausgabe}`)
})(this.mesh.material, this.tafelRaster173) }
  /** Alle Muster und die Haut übersetzen, solange der Raum noch nicht zu sehen ist. */
  async bereite(namen) { await this.led.prepare(this.renderer, namen); if (!this.haut) this.#haut(); await this.haut.prepare(this.renderer); return this }
  /** Beim Umziehen, wenn die Platte schon den neuen Raum trägt: hängt die Punkte in die Szene. */
  haenge({ szene, plate }) {
    if (!this.haut) this.#haut(); this.nr = null; this.orte = this.q.gruppen.map(n => plate.index(n)); this.haut.use(plate, this.q.sicht); this.steht = true; szene.add(this.mesh); return this
  }

  /** Ein Bild: Muster rechnen, Raumlicht in w schreiben. Vor dem Blitzschutz der Bühne rufen. */
  zeichne(D, dt, w) {
    const L = this.led, q = this.q; if (!this.steht) return; if (!D) { for (const o of this.orte) if (o >= 0) w.fill(0, 3 * o, 3 * o + 3); this.mesh.visible = false; return }
    if (D.nr !== this.nr) { L.play(D.name, { over: this.nr === null ? 0 : D.ueber ?? 8, way: D.art ?? 'sweep', amount: D.wert ?? 1 }); this.nr = D.nr } else if (D.wert != null) L.dial(D.name, D.wert)
    if (D.farben) L.colours(D.farben)
    for (const t of D.tipps ?? KEINE) this.tipp(t)
    if (D.tipps) D.tipps.length = 0
    L.level = D.an ?? 1; L.fall = D.nach ?? .16; L.contrast = D.tief ?? 0; L.zones = D.zonen ?? 0
    L.update(this.renderer, { delta: dt, beat: D.schlag, kick: D.kick, bass: D.bass, hat: D.hat, tune: D.tune, tone: D.tone, build: D.build, drop: D.drop }); L.readFields(this.renderer)
    verteile(this.H, L.fields, this.orte, q.raum, w); this.mesh.visible = true; this.haut.update({ gain: q.bild, between: D.zwischen ?? 1 })
  }
  tipp(t) { bandpunkt(this.led, t) }
  dispose() { this.mesh?.removeFromParent(); this.haut?.dispose(); this.led.dispose() }
}
