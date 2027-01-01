/**
 * Lichtringe über der Menge: dünne weiße Reifen, die waagerecht im Raum hängen, mit einem Schein im Dunst und einem feinen Vorhang aus Licht darunter.
 * Reine Zugabe zum Bild, keine Lampe: Was der Ring beleuchtet, malen die Lampen des Raums (drops.js). Hinter der Tafel wird nichts gezeichnet, dort muss die Schrift stehen.
 *   const h = new Halo({ szene, tafel: raum.tafel }); h.setze([{ y, r, h, hell, farbe, schleier }]); h.weg()
 * Maße in Metern, y ist die Tiefe vor dem Pult, h die Höhe über dem Boden.
 * Dazu Leuchtstäbe: liste.staebe = [{ a: [x, Tiefe, Höhe], b, hell, farbe }], höchstens 24, alle in einem Zug gezeichnet. Dunkle kosten nichts.
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'
const N = 128, HOECHSTENS = 5, STAEBE = 24
const streifen = () => { // ein Band rund um den Kreis: x = Winkel 0 bis 1, y = Seite -1 bis 1
  const g = new BufferGeometry(), p = new Float32Array((N + 1) * 6), i = []; for (let k = 0; k <= N; k++) { p.set([k / N, -1, 0, k / N, 1, 0], k * 6); if (k < N) i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 2, k * 2 + 1, k * 2 + 3) }
  g.setAttribute('position', new BufferAttribute(p, 3)); g.setIndex(i); return g
}
const KOPF = `uniform vec4 ringTafel;uniform vec2 ringBild;bool verdeckt(){vec2 p=gl_FragCoord.xy/ringBild;p.y=1.-p.y;return p.x>ringTafel.x&&p.x<ringTafel.z&&p.y>ringTafel.y&&p.y<ringTafel.w;}`
export class Halo {
  constructor({ szene, tafel, breite = 1920, hoehe = 1200 }) {
    this.szene = szene; this.ringe = []; const g = this.g = streifen(), t = tafel ?? { x: 360, y: 330, breite: 1200, hoehe: 200 }, rand = 26
    this.kasten = new Vector4((t.x - rand) / 1920, (t.y - rand) / 1200, (t.x + t.breite + rand) / 1920, (t.y + t.hoehe + rand) / 1200); this.bild = new Vector2(breite, hoehe)
    for (let i = 0; i < HOECHSTENS; i++) {
      const u = { ort: { value: new Vector3() }, r: { value: 1 }, farbe: { value: new Vector3() }, schleier: { value: .5 }, ringTafel: { value: this.kasten }, ringBild: { value: this.bild } }, basis = { glslVersion: GLSL3, transparent: true, depthWrite: false, depthTest: true, blending: AdditiveBlending, side: DoubleSide, uniforms: u }
      const reif = new Mesh(g, new ShaderMaterial({ ...basis, name: 'Lichtring', vertexShader: `
uniform vec3 ort;uniform float r;out float seite;out float weit;out float quer;
void main(){float a=position.x*6.2831853;vec3 p=ort+r*vec3(cos(a),0.,sin(a)),t=vec3(-sin(a),0.,cos(a)),w=normalize(p-cameraPosition),q=cross(t,w);quer=min(1.,length(q)*2.2+.18);q=normalize(q+vec3(0.,1e-4,0.));
 vec4 e=viewMatrix*vec4(p,1.);weit=max(.3,-e.z);seite=position.y;p+=q*position.y*.42;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(-e.z<.4)gl_Position=vec4(0.,0.,-2.,1.);}`, fragmentShader: `
in float seite;in float weit;in float quer;uniform vec3 farbe;uniform float schleier;layout(location=0) out highp vec4 pc_fragColor;${KOPF}
void main(){if(verdeckt())discard;float d=abs(seite)*.42,kern=max(.016,.0011*weit),x=d/kern;float l=exp(-x*x)*(.016/kern)*9.+schleier*.20*exp(-d*11.)*(1.-abs(seite));pc_fragColor=vec4(farbe*l*quer,1.);}` })) // quer: Links und rechts schaut man den Reifen entlang, dort würde er sonst grell und die Linse macht einen Stern daraus
      const vorhang = new Mesh(g, new ShaderMaterial({ ...basis, name: 'Lichtring Vorhang', vertexShader: `
uniform vec3 ort;uniform float r;out float tief;out float duenn;
void main(){float a=position.x*6.2831853;vec3 n=vec3(cos(a),0.,sin(a));float t=position.y*.5+.5;tief=t;vec3 p=ort+n*r*(1.+.10*t)-vec3(0.,t*2.6,0.);float c=abs(dot(n,normalize(p-cameraPosition)));duenn=smoothstep(0.,.35,c)/(c+.30);vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;if(-e.z<.4)gl_Position=vec4(0.,0.,-2.,1.);}`, fragmentShader: `
in float tief;in float duenn;uniform vec3 farbe;uniform float schleier;layout(location=0) out highp vec4 pc_fragColor;${KOPF}
void main(){if(verdeckt())discard;pc_fragColor=vec4(farbe*schleier*.045*duenn*exp(-tief*3.2)*(1.-tief),1.);}` }))
      for (const m of [reif, vorhang]) { m.frustumCulled = false; m.renderOrder = 46; m.visible = false; szene.add(m) } this.ringe.push({ u, reif, vorhang })
    }
    this.stab = this.#bauStaebe() // gleich jetzt, damit das Aufwärmen der Bühne ihn mit übersetzt und nicht erst der erste Groove
  }
  setze(liste) { this.#staebe(liste?.staebe); this.ringe.forEach((x, i) => { const q = liste?.[i], an = !!q && q.hell > 1e-4; x.reif.visible = x.vorhang.visible = an; if (!an) return; x.u.ort.value.set(q.x ?? 0, q.h, -q.y); x.u.r.value = q.r; x.u.farbe.value.fromArray(q.farbe).multiplyScalar(q.hell); x.u.schleier.value = q.schleier ?? .5 }) }
  #staebe(l) {
    if (!l && !this.stab) return; const s = this.stab ??= this.#bauStaebe(), U = s.material.uniforms; let n = 0
    if (l) for (const q of l) { if (!(q.hell > .002) || n >= STAEBE) continue; U.stabA.value[n].set(q.a[0], q.a[2], -q.a[1]); U.stabB.value[n].set(q.b[0], q.b[2], -q.b[1]); U.stabF.value[n++].fromArray(q.farbe).multiplyScalar(q.hell) }
    s.geometry.instanceCount = n; s.visible = n > 0
  }
  #bauStaebe() {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('nr', new InstancedBufferAttribute(new Float32Array(STAEBE).map((_, i) => i), 1)); g.instanceCount = 0
    const v = () => Array.from({ length: STAEBE }, () => new Vector3()), m = new Mesh(g, new ShaderMaterial({ name: 'Leuchtstab', glslVersion: GLSL3, transparent: true, depthWrite: false, depthTest: true, blending: AdditiveBlending, side: DoubleSide,
      uniforms: { stabA: { value: v() }, stabB: { value: v() }, stabF: { value: v() }, ringTafel: { value: this.kasten }, ringBild: { value: this.bild } }, vertexShader: `
in float nr;uniform vec3 stabA[${STAEBE}],stabB[${STAEBE}],stabF[${STAEBE}];out vec2 ort;out float weit;out float lang;out vec3 farbe;
void main(){int i=int(nr+.5);vec3 a=stabA[i],b=stabB[i],d=b-a;lang=length(d);d/=lang;float l=mix(-.6,lang+.6,position.x);vec3 p=a+d*l,w=normalize(p-cameraPosition),q=normalize(cross(d,w)+vec3(0.,1e-4,0.));
 ort=vec2(l,position.y*.6);farbe=stabF[i];p+=q*ort.y;vec4 e=viewMatrix*vec4(p,1.);weit=max(.3,-e.z);gl_Position=projectionMatrix*e;if(-e.z<.4)gl_Position=vec4(0.,0.,-2.,1.);}`, fragmentShader: `
in vec2 ort;in float weit;in float lang;in vec3 farbe;layout(location=0) out highp vec4 pc_fragColor;${KOPF}
void main(){if(verdeckt())discard;float d=length(vec2(max(0.,max(-ort.x,ort.x-lang)),ort.y)),kern=max(.022,.0010*weit),x=d/kern,rand=1.-smoothstep(.30,.60,d);pc_fragColor=vec4(farbe*(exp(-x*x)*(.022/kern)*7.+.22*exp(-d*9.)*rand),1.);}` }))
    m.frustumCulled = false; m.renderOrder = 46; m.visible = false; this.szene.add(m); return m
  }
  weg() { if (this.stab) { this.szene.remove(this.stab); this.stab.geometry.dispose(); this.stab.material.dispose(); this.stab = null } for (const x of this.ringe) for (const m of [x.reif, x.vorhang]) { this.szene.remove(m); m.material.dispose() } this.g.dispose() }
}
