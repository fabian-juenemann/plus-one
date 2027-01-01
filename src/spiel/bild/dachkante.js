/**
 * Elise Yard, Blick vom Pult. Im Raummodell endet
 * das Glas bei 37,60 m, direkt über dem Bretterzaun. Die Dielen reichen bis
 * in den Garten, die Tanzfläche nur bis 24 m. Durch den schmalen Spalt unter
 * der Tafel sieht man über den Zaun. Alles davor bleibt trocken.
 */
import { BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3 } from 'three'

const TROCKEN = { bild() {}, ende() {} }
const nahe = (a, b) => Number.isFinite(a) && Math.abs(a - b) < .001
const weich = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)

function bekannt(d) {
  const r = d?.raum, g = r?.glas, t = r?.tanzflaeche, k = r?.kamera
  return d?.id === 'elise-yard' && r?.name === 'elise-yard' && d.plate?.depth?.isTexture &&
    g?.art === 'dach' && nahe(g.halb, 8.925) && nahe(g.y?.[1], 37.6) &&
    nahe(g.oben, 8.9) && nahe(g.unten, 5.71) && nahe(t?.y?.[1], 24) && nahe(t.boden, 0) &&
    nahe(k?.position?.[0], 0) && nahe(k.position[1], 0) && nahe(k.position[2], 2.05) &&
    nahe(k.blick?.[0], 0) && nahe(k.blick[2], 2.05) && k.blick[1] > 0 &&
    nahe(k.brennweite_mm, 25) && nahe(k.sensor_breite_mm, 36)
}

// Ein Streifen je Tropfen, etwa 1/38 s Belichtungszeit. Nur x und Höhe
// verändern sich im Shader. Die Tiefe jeder Bahn liegt fest hinter dem Glas.
function bahnen(kante) {
  const n = 768, g = new InstancedBufferGeometry()
  const a = new Float32Array(4 * n)
  // Eigene feste Streuung. Kein Griff in die Zufallsfolge des Spiels.
  let kern = 4027
  const los = () => (kern = kern * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < a.length; i += 4) {
    a[i] = los()
    a[i + 1] = kante + .35 + 2.9 * los()
    a[i + 2] = los()
    a[i + 3] = 4.7 + 4.1 * los()
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1,-1,0, 1,-1,0, -1,1,0, 1,1,0]), 3))
  g.setIndex([0, 1, 2, 2, 1, 3])
  g.setAttribute('bahn', new InstancedBufferAttribute(a, 4))
  g.instanceCount = n
  return g
}

const fall = `
in vec4 bahn;
uniform float sek, schauer, wind, front;
out vec2 spur;
out float glanz;
void main(){
  float v = bahn.w;
  float weg = bahn.z + sek * (v / 2.24);
  float phase = fract(weg);
  // Die nächste Bö bringt versetzte Bahnen. Querwind weht parallel zum Giebel.
  float ort = fract(bahn.x + floor(weg) * (.317 + .213 * bahn.z));
  float quer = wind * (.73 + bahn.x * .44);
  float x = 14.6 * (ort - .5) + (phase - .5) * 2.24 * quer / v;
  float h = 3.86 - phase * 2.24;
  float seite = 1. - smoothstep(6.1, 7.3, abs(x));
  float mitte = 1. - smoothstep(.7, 6., abs(x - front));
  float nass = schauer * (.62 + .38 * mitte);
  float da = smoothstep(bahn.z * .85, bahn.z * .85 + .15, nass);
  glanz = da * seite * smoothstep(0., .1, phase) * (1. - smoothstep(.86, 1., phase));
  glanz *= (.38 + .62 * bahn.x) * (.6 + .4 * mitte);
  // Senkrecht zur Bahn etwa ein Bildpunkt weicher Saum für die Unterpixelbreite.
  spur = position.xy;
  vec3 p = vec3(x + spur.x * .029 - spur.y * quer / 76., h + spur.y * v / 76., -bahn.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`

const tropfen = `
in vec2 spur;
in float glanz;
uniform vec3 gegenlicht;
uniform float kraft;
layout(location=0) out highp vec4 pc_fragColor;
void main(){
  float k = (1. - smoothstep(.06, 1., abs(spur.x))) * (1. - smoothstep(.45, 1., abs(spur.y)));
  // Die Wasserkante fängt den Himmel, im Kern spiegelt sich der dunkle Garten.
  float rand = smoothstep(-.4,.48,spur.x + .26 * spur.y);
  pc_fragColor = vec4(gegenlicht * (.14 + .86 * rand), k * glanz * kraft);
}`

export function dachkante(buehne) {
  const d = buehne?.raum, szene = buehne?.szene
  if (!bekannt(d) || !szene?.isScene || !buehne.plate?.weights || !buehne.gruppen) return TROCKEN
  const namen = ['himmel_tag', 'himmel_abend', 'himmel_frueh', 'himmel_nacht', 'sonne_hoch', 'sonne_tief', 'sonne_frueh', 'gegen']
  const index = namen.map(n => buehne.gruppen.indexOf(n) * 3)
  if (index.some(i => i < 0 || i + 2 >= buehne.plate.weights.length)) return TROCKEN
  const u = { sek: { value: 0 }, schauer: { value: 0 }, wind: { value: 0 }, front: { value: 0 },
    kraft: { value: 0 }, gegenlicht: { value: new Vector3() } }
  const stoff = new ShaderMaterial({ name: 'Elise Regen am Gartenzaun', glslVersion: GLSL3, uniforms: u,
    transparent: true, depthTest: true, depthWrite: false, vertexShader: fall, fragmentShader: tropfen })
  const regen = new Mesh(bahnen(d.raum.glas.y[1]), stoff)
  regen.name = 'Elise hinter der Dachkante'
  // Nach der Tiefenplatte (-1000), vor Neon, Dekoration und Menschen.
  regen.renderOrder = -950
  regen.frustumCulled = false
  regen.visible = false
  szene.add(regen)
  // Nur dieses Material übersetzen, solange der Raum aufgebaut wird.
  buehne.renderer?.compile?.(regen, buehne.kamera, szene)
  let vorbei = false
  function bild(q) {
    if (vorbei || !q || buehne.raum !== d || q.raum !== d.id || !(q.seit > 0 && q.seit < 32) ||
        !(q.staerke > 0) || !Number.isFinite(q.zeit) || q.zeit < 0) {
      regen.visible = false
      return
    }
    const w = buehne.plate.weights, licht = u.gegenlicht.value
    licht.set(0, 0, 0)
    for (let i = 0; i < index.length; i++) {
      const o = index[i], anteil = i < 3 ? .8 : i === 3 ? .12 : i === 7 ? .3 : .94
      licht.x += w[o] * anteil
      licht.y += w[o + 1] * anteil
      licht.z += w[o + 2] * anteil
    }
    licht.clampScalar(0, 2.1)
    // Ein Windstoß schiebt den dichten Teil nach rechts. Beim Drop gleich
    // auf den ersten Takten, im freien Fenster erst zur Mitte. Kein Beatpuls.
    const s = q.seit, a = s - (q.art === 'eins' ? 0 : 12)
    const boe = weich((a + 3) / 6) * (1 - weich((a - 5) / 8))
    const rand = weich(s / 2) * weich((32 - s) / 3)
    u.sek.value = q.zeit
    u.front.value = -6.5 + 13 * weich((a + 2) / 12)
    u.wind.value = .42 + 1.68 * boe
    u.schauer.value = .21 + .79 * boe
    u.kraft.value = Math.min(1, q.staerke) * rand * (.31 + .19 * boe) * weich(Math.max(licht.x, licht.y, licht.z) / .12)
    regen.visible = u.kraft.value > .001
  }
  function ende() {
    if (vorbei) return
    vorbei = true
    regen.visible = false
    szene.remove(regen)
    regen.geometry.dispose()
    stoff.dispose()
  }
  return { bild, ende }
}
