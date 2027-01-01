/**
 * Die vorderen Geräte für den Bau ohne Bilderbogen.
 * Vier sichtbare Köpfe, ein Netz, ein Zeichenaufruf.
 * Am Pult und hinter dem Auge liegt das Gerät außerhalb
 * des Bilds. Wo das Bild den Turm zeigt, hat er einen Fuß.
 */
import {
  BoxGeometry, CylinderGeometry, Float32BufferAttribute, GLSL3,
  InstancedBufferGeometry, Mesh, NoBlending, ShaderMaterial,
  Vector3, Vector4
} from 'three'

function geraet() {
  const pos = [], norm = [], art = [], index = []
  function teil(g, gruppe, hell, x, y, z) {
    const start = pos.length / 3
    g.translate(x, y, z)
    pos.push(...g.attributes.position.array)
    norm.push(...g.attributes.normal.array)
    for (let i = 0; i < g.attributes.position.count; i++) art.push(gruppe, hell)
    for (const i of g.index.array) index.push(i + start)
    g.dispose()
  }
  const kasten = (a, l, x, y, z, b, h, t) => teil(new BoxGeometry(b, h, t), a, l, x, y, z)
  const rohr = (a, l, x, y, z, r, h, r2 = r, n = 20) => {
    const g = new CylinderGeometry(r2, r, h, n)
    if (a === 3 || a === 4) g.rotateX(Math.PI / 2)
    if (a === 2) g.rotateZ(Math.PI / 2)
    teil(g, a, l, x, y, z)
  }

  // Sockel und Stahlrohr bis zur Drehplatte
  rohr(0, .56, 0, .5, 0, .056, 1, .049, 12)
  rohr(0, 1.1, 0, .965, 0, .068, .038, .068, 12)
  rohr(0, .86, 0, .06, 0, .078, .055, .074, 12)
  kasten(1, .54, 0, -.338, 0, .42, .084, .264)
  kasten(1, .89, 0, -.287, 0, .386, .023, .235)
  rohr(1, .46, 0, -.25, 0, .155, .065)
  for (const s of [-1, 1]) {
    // Bügel, Gelenklager, Schraubenkopf
    kasten(1, .88, s * .169, -.108, 0, .054, .324, .114)
    kasten(1, .43, s * .169, -.171, 0, .063, .183, .133)
    rohr(2, 1, s * .173, 0, 0, .067, .055)
    rohr(2, .4, s * .204, 0, 0, .049, .012)
    rohr(2, 1.7, s * .213, 0, 0, .012, .008, .012, 6)
  }
  // Motor, Kühlrippen, Fassung, Glas
  rohr(3, .64, 0, 0, -.071, .125, .198, .141)
  rohr(3, 1.08, 0, 0, -.181, .088, .023, .126)
  for (let j = 0; j < 5; j++) rohr(3, .32, 0, 0, -.137 + j * .024, .138, .011)
  rohr(3, .83, 0, 0, .094, .145, .142, .124, 24)
  rohr(3, 1.22, 0, 0, .167, .126, .024, .129, 24)
  rohr(3, .28, 0, 0, .181, .123, .011, .12, 24)
  rohr(4, .72, 0, 0, .189, .102, .006, .101, 28)
  const g = new InstancedBufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new Float32BufferAttribute(norm, 3))
  g.setAttribute('teil', new Float32BufferAttribute(art, 2))
  g.setIndex(index)
  g.instanceCount = 4
  return g
}

const ECKE = `
in vec2 teil;
uniform vec3 ort[4],ziel[4],linse[4];
out vec3 achse,weg,schein;
out vec2 stoff;
out vec3 lokal;
out vec4 luft;
void main(){
  int i=gl_InstanceID;
  vec3 o=ort[i],d=normalize(ziel[i]-o);
  vec3 rechts=normalize(vec3(d.z,0.,-d.x));
  vec3 hoch=teil.x>=3. ? cross(d,rechts) : vec3(0.,1.,0.);
  mat3 basis=mat3(rechts,hoch,cross(rechts,hoch));
  vec3 p=o+basis*position;
  if(teil.x<.5)p.y=position.y*max(.015,o.y-.375);
  achse=basis*normal;
  weg=cameraPosition-p;
  schein=linse[i];
  stoff=teil;
  lokal=position;
  vec4 v=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*v;
  luft=saltHaze(clamp(gl_Position.xy/gl_Position.w*.5+.5,0.,1.),-v.z);
}`

const FLAECHE = `
in vec3 achse,weg,schein;
in vec2 stoff;
in vec3 lokal;
in vec4 luft;
uniform vec3 raum;
uniform vec4 frei;
uniform vec2 bild;
layout(location=0) out highp vec4 pc_fragColor;
void main(){
  vec2 uv=gl_FragCoord.xy/bild;
  if(all(greaterThan(uv,frei.xy)) && all(lessThan(uv,frei.zw)))discard;
  vec3 n=normalize(achse),v=normalize(weg);
  vec3 oben=normalize(vec3(.32,.85,-.37));
  float rand=pow(1.-clamp(dot(n,v),0.,1.),3.);
  float spiegel=pow(max(0.,dot(n,normalize(v+oben))),32.);
  float hell=.09+.56*max(0.,dot(n,oben))+.58*rand+2.*spiegel;
  vec3 c=raum*(stoff.y*hell);
  float vorn=smoothstep(.02,.18,lokal.z);
  vec3 metall=schein/(1.+1.5*schein.b);
  c+=(raum+metall*.21)*(.05+.22*rand+.42*spiegel)*stoff.y;
  if(stoff.x>2.5 && stoff.x<3.5){
    float lippe=smoothstep(.146,.166,lokal.z);
    c+=metall*vorn*(.015+.25*rand+.37*spiegel+.48*lippe)*stoff.y;
  }
  if(stoff.x>3.5){
    vec2 p=lokal.xy/.102;
    float r=length(p),blick=max(0.,dot(v,n));
    float glas=1.-smoothstep(.79,1.,r);
    float ring=1.-smoothstep(.018,.075,abs(r-.76));
    float schliff=.68+.23*cos(24.*r);
    float reflex=1.-smoothstep(.03,.24,length(p-vec2(-.28,.32)));
    c+=schein*(.035+glas*schliff/(1.+8.*r*r)+.27*ring+.54*reflex)*blick*blick;
    c+=vec3(.022,.042,.068)*(.25+.55*ring+reflex)*blick;
  }
  pc_fragColor=vec4(c*luft.a+luft.rgb,1.);
}`

export class Standkoepfe {
  constructor(haken) {
    const vier = () => ({ value: Array.from({ length: 4 }, () => new Vector3()) })
    const U = this.U = {
      ...haken.uniforms, ort: vier(), ziel: vier(), linse: vier(),
      frei: { value: new Vector4() }, bild: { value: haken.optik?.view ?? [haken.breite, haken.hoehe] },
      raum: { value: new Vector3() }
    }
    const g = geraet()
    for (const z of U.ziel.value) z.set(0, 0, -1)
    const m = new ShaderMaterial({
      name: 'Köpfe am Rand', uniforms: U, glslVersion: GLSL3,
      vertexShader: haken.glsl.nebel + ECKE, fragmentShader: FLAECHE,
      depthTest: true, depthWrite: true, transparent: true,
      blending: NoBlending, toneMapped: false
    })
    this.mesh = new Mesh(g, m)
    this.mesh.visible = false
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -870
    this.mesh.onBeforeRender = () => {
      for (let i = 0; i < 4; i++) {
        const c = U.linse.value[i]
        const h = this.an && haken.nahbild?.lampen[i + 2]
        if (h) c.copy(h.colour).multiplyScalar(1 / 140)
        else c.set(0, 0, 0)
      }
    }
    this.szene = haken.szene
    this.szene.add(this.mesh)
  }

  setze(S, orte, umgebung, dt, feld, mass, nah, aktiv) {
    this.mesh.visible = !!nah
    if (!nah) return
    this.an = !!aktiv
    const U = this.U
    U.raum.value.fromArray(umgebung).multiplyScalar(.52).addScalar(.015)
    U.frei.value.fromArray(feld ?? [-2, -2, -1, -1])
    for (let i = 0; i < 4; i++) {
      const k = nah[i + 2]
      U.ort.value[i].fromArray(k.ort)
      U.ziel.value[i].fromArray(k.ziel)
    }
  }

  neu() { this.an = false }

  weg() {
    this.szene.remove(this.mesh)
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
