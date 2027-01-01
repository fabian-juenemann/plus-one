/**
 * Pixelbild: Das fertige Bild wird zur Pixelgrafik mit sechs Tönen von Schwarz über Blau und Rot bis Weiß, dazwischen gerastert. Man erkennt den Raum und die Leute, aber alles sieht aus wie in einer anderen Welt. Es liest das gezeichnete Bild von der Leinwand, darum kostet es nur etwas, solange es zu sehen ist.
 * Tafel und Pult bleiben scharf. Nur bei vollem Licht (drops.js setzt es sonst nie).
 *   const p = new Pixelbild({ renderer, tafel }); p.zeichne({ an, korn, tausch, riss, lauf, weiss })   nach dem Hauptbild
 *   korn: Breite eines Bildpunkts. tausch: 0 dunkel ist Blau, hell ist Rot, 1 umgekehrt. riss: so weit verrutschen Zeilen. weiss: nur noch Schwarz und Weiß
 */
import { BufferAttribute, BufferGeometry, FramebufferTexture, GLSL3, LinearFilter, Mesh, OrthographicCamera, Scene, ShaderMaterial, Vector2, Vector4 } from 'three'

const STANDARD_TAFEL = { x: 360, y: 330, breite: 1200, hoehe: 200 }
const TAFEL_RAND = 30
const PULT_GRENZE = 896

/**
 * Zerlegt den aktiven Bereich (y <= 896 ohne Tafelkasten) in bis zu vier
 * nicht überlappende Pixel-Rechtecke [x0, y0, x1, y1] (von oben gezählt).
 * Jeder Punkt außerhalb dieser Rechtecke erfüllt exakt die Bedingung frei.
 */
export function pixelFelder(breite, hoehe, kasten) {
  const yMax = Math.max(0, Math.min(hoehe, PULT_GRENZE))
  if (breite <= 0 || yMax <= 0) return []
  const hx0 = Math.max(0, Math.min(breite, Math.floor(kasten.x - .5) + 1))
  const hx1 = Math.max(hx0, Math.min(breite, Math.ceil(kasten.z - .5)))
  const hy0 = Math.max(0, Math.min(yMax, Math.floor(kasten.y - .5) + 1))
  const hy1 = Math.max(hy0, Math.min(yMax, Math.ceil(kasten.w - .5)))
  if (!(hx0 < hx1 && hy0 < hy1)) return [[0, 0, breite, yMax]]
  const felder = []
  if (hy0 > 0) felder.push([0, 0, breite, hy0])
  if (hy1 < yMax) felder.push([0, hy1, breite, yMax])
  if (hx0 > 0) felder.push([0, hy0, hx0, hy1])
  if (hx1 < breite) felder.push([hx1, hy0, breite, hy1])
  return felder
}

export class Pixelbild {
  constructor({ renderer, tafel, breite = 1920, hoehe = 1200 }) {
    this.renderer = renderer; this.breite = breite; this.hoehe = hoehe
    this.bild = new FramebufferTexture(breite, hoehe); this.bild.minFilter = this.bild.magFilter = LinearFilter
    this.u = { bild: { value: this.bild }, masse: { value: new Vector2(breite, hoehe) }, kasten: { value: new Vector4() }, an: { value: 0 }, korn: { value: 16 }, lauf: { value: 0 }, weiss: { value: 0 }, tausch: { value: 0 }, riss: { value: 0 } }
    // Bis zu vier Rechtecke (24 Ecken) in einem festen Puffer, der beim Raumwechsel ohne neues Programm aktualisiert wird.
    const pos = new Float32Array(4 * 6 * 3)
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(pos, 3))
    this._pos = pos
    this.netz = new Mesh(geo, new ShaderMaterial({ name: 'Pixelbild', glslVersion: GLSL3, depthTest: false, depthWrite: false, toneMapped: false, uniforms: this.u, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
uniform sampler2D bild;uniform vec2 masse;uniform vec4 kasten;uniform float an,korn,lauf,weiss,tausch,riss;layout(location=0) out highp vec4 pc_fragColor;
const int BAYER[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
float bayer(vec2 z){ivec2 p=ivec2(mod(z,4.));return (float(BAYER[p.y*4+p.x])+.5)/16.;}
float wuerfel(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 ton(int i){ // sechs Töne von dunkel nach hell
 vec3 kalt=vec3(.05,.17,1.),glut=vec3(1.,.04,.08);bool um=tausch>.5;vec3 a=um?glut:kalt,b=um?kalt:glut;
 return i<=0?vec3(.004,.002,.012):i==1?a*.16:i==2?a*.62:i==3?b*.70:i==4?mix(b,vec3(1.),.22):vec3(1.,.93,.97);}
void main(){
 vec2 px=vec2(gl_FragCoord.x,masse.y-gl_FragCoord.y);
 if(an<=0.||px.y>896.||(px.x>kasten.x&&px.x<kasten.z&&px.y>kasten.y&&px.y<kasten.w))discard;
 vec2 zelle=floor(px/korn);
 // Stage zeichnet deckend, autoClear bleibt aus. Bei Anteil 0 steht der Originalpunkt bereits im Puffer.
 if(an<1.&&wuerfel(zelle)>an)discard;
 float schub=0.;
 if(riss!=0.){float reihe=floor(zelle.y/5.),z1=wuerfel(vec2(reihe,lauf));if(z1>.62)schub=floor((wuerfel(vec2(lauf,reihe+7.))-.5)*14.*riss+.5);}
 vec2 m=(zelle+.5)*korn;m.x=clamp(m.x+schub*korn,0.,masse.x-1.);if(m.y>890.)m.y=890.;if(m.x>kasten.x&&m.x<kasten.z&&m.y>kasten.y&&m.y<kasten.w)m=(zelle+.5)*korn; // nie die Tafel in das Bild ziehen
 vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 q=m+(vec2(float(i&1),float(i>>1))-.5)*korn*.5;c+=texture(bild,vec2(q.x,masse.y-q.y)/masse).rgb;}c*=.25;
 float h=clamp(pow(max(c.r,max(c.g,c.b))*.5+dot(c,vec3(.2126,.7152,.0722))*.5,.70)*1.45,0.,1.),r=bayer(zelle);vec3 z=ton(int(floor(h*5.2+r*.98)));z=mix(z,vec3(step(.06+.72*r,h)),weiss);
 pc_fragColor=vec4(z,1.);}` }))
    this.netz.frustumCulled = false; this.szene = new Scene(); this.szene.add(this.netz); this.kamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.setzeTafel(tafel)
  }

  /** Verschiebt das ausgesparte Tafelfeld ohne neues Programm und ohne neue Textur. */
  setzeTafel(tafel) {
    const t = tafel ?? STANDARD_TAFEL, r = TAFEL_RAND
    const k = this.u.kasten.value.set(t.x - r, t.y - r, t.x + t.breite + r, t.y + t.hoehe + r)
    // Die vier Grenzen sollen sich wie die WebGL-Uniform auf 32 Bit runden.
    const felder = pixelFelder(this.breite, this.hoehe, { x: Math.fround(k.x), y: Math.fround(k.y), z: Math.fround(k.z), w: Math.fround(k.w) })
    const p = this._pos, w = this.breite, h = this.hoehe
    let o = 0
    for (let i = 0; i < felder.length; i++) {
      const [x0, y0, x1, y1] = felder[i]
      const l = x0 / w * 2 - 1, re = x1 / w * 2 - 1
      const ob = 1 - y0 / h * 2, un = 1 - y1 / h * 2
      // Zwei Dreiecke gegen den Uhrzeigersinn (Vorderseite).
      p[o++] = l; p[o++] = un; p[o++] = 0
      p[o++] = re; p[o++] = un; p[o++] = 0
      p[o++] = re; p[o++] = ob; p[o++] = 0
      p[o++] = l; p[o++] = un; p[o++] = 0
      p[o++] = re; p[o++] = ob; p[o++] = 0
      p[o++] = l; p[o++] = ob; p[o++] = 0
    }
    const geo = this.netz.geometry
    geo.attributes.position.needsUpdate = true
    geo.setDrawRange(0, felder.length * 6)
  }

  zeichne(o) {
    if (!o || o.an <= 0) return false
    const R = this.renderer, u = this.u; u.an.value = o.an; u.korn.value = o.korn; u.lauf.value = o.lauf ?? 0; u.weiss.value = o.weiss ?? 0; u.tausch.value = o.tausch ?? 0; u.riss.value = o.riss ?? 0
    if (this.netz.geometry.drawRange.count === 0) return true
    const alt = R.getRenderTarget(), auto = R.autoClear; R.setRenderTarget(null); R.copyFramebufferToTexture(this.bild); R.autoClear = false; R.render(this.szene, this.kamera); R.autoClear = auto; R.setRenderTarget(alt); return true
  }
  weg() { this.bild.dispose(); this.netz.geometry.dispose(); this.netz.material.dispose() }
}
