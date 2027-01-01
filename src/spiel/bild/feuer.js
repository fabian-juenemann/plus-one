/**
 * Offenes Feuer: Flammen, Hitzeflimmern, etwas Rauch und Funken an einer Stelle des Raumfotos.
 * Die Flammen sind eine gerechnete Strömung als Bildfolge. Zwischen zwei Bildern wird entlang der Bewegung geschoben, nicht
 * überblendet, und zwei verschieden schnelle Folgen liegen ineinander: so wiederholt sich nichts sichtbar. Das Flimmern verschiebt den fertigen Bildausschnitt dahinter.
 * Ohne "feuer" in raum.json oder bei Kraft 0 wird nichts gezeichnet und nichts kopiert.
 *   zustand.feuer = 0..1 oder { kraft: 0..1, lagen: [unten breit, oben links, oben rechts], funken: 0..1 }
 */
import { BufferAttribute, AdditiveBlending, DataArrayTexture, DataTexture, FramebufferTexture, GLSL3, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, BufferGeometry, LinearFilter, Mesh, NoBlending, OrthographicCamera, RGBAFormat, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three'
const u = value => ({ value }), FUNKEN = 40, SEITE = .78, UNTEN = -.05, OBEN = 2.75   // Ausschnitt in Metern der Rechnung

export class Feuer {
  constructor({ plate, dunst }) {
    const P = plate.uniforms, eins = new DataArrayTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, 1); eins.needsUpdate = true; this._leer = eins; this._kopie = new DataTexture(new Uint8Array(4), 1, 1); this._kopie.needsUpdate = true
    this.breite = plate.width; this.hoehe = plate.height; this.da = false; this.zeit = 0; this.kraft = 0; this._ecke = new Vector2(); this.leuchten = this.hell = 2.6
    const teile = { saltGuide: P.saltGuide, saltDepthRange: P.saltDepthRange, schirm: u(new Vector2(plate.width, plate.height)), ...dunst.uniforms }
    this.uniforms = { ...teile, flamme: u(eins), fluss: u(eins), kopie: u(this._kopie), kasten: u(new Vector4(0, 0, 1, 1)), ort: u(new Vector3()), mass: u(new Vector2(1, 1)), rechts: u(new Vector3(1, 0, 0)), folge: u(new Vector4(1, 1, 1, 1)), schub: u(new Vector2()), nr: u(new Vector2()), kraft: u(0), lagen: u(new Vector3()), zeit: u(0), licht: u(1) }
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)).setIndex([0, 1, 2, 2, 1, 3])
    this.mesh = new Mesh(g, new ShaderMaterial({ name: 'Feuer', glslVersion: GLSL3, depthTest: false, depthWrite: false, blending: NoBlending, uniforms: this.uniforms,
      vertexShader: `
uniform vec3 ort,rechts;uniform vec2 mass;out vec2 m;out float tief;
void main(){m=vec2(position.x*${SEITE},mix(${UNTEN},${OBEN},position.y));vec4 e=viewMatrix*vec4(ort+rechts*m.x*mass.x+vec3(0.,m.y*mass.y,0.),1.);tief=-e.z;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `
precision highp float;precision highp sampler2DArray;
in vec2 m;in float tief;layout(location=0) out highp vec4 pc_fragColor;
uniform sampler2DArray flamme,fluss;uniform sampler2D kopie,saltGuide;uniform vec4 kasten,folge;uniform vec2 schub,nr,schirm,saltDepthRange;uniform vec3 lagen;uniform float kraft,zeit,licht;
${dunst.glsl}
float wuerfel(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float rausch(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(wuerfel(i),wuerfel(i+vec2(1,0)),f.x),mix(wuerfel(i+vec2(0,1)),wuerfel(i+1.),f.x),f.y);}
// Ein Bild der Folge zu einer Zeit zwischen zwei gerechneten Bildern: beide entlang der Bewegung aufeinander zu schieben
vec3 hole(vec2 q,float n){
  float f=floor(n),t=n-f,a=mod(f,folge.x),b=mod(f+1.,folge.x);
  vec2 v=(mix(textureLod(fluss,vec3(q,a),0.).rg,textureLod(fluss,vec3(q,b),0.).rg,t)*2.-1.)*schub;
  return mix(textureLod(flamme,vec3(q-v*t,a),0.).rgb,textureLod(flamme,vec3(q+v*(1.-t),b),0.).rgb,t);
}
void main(){
  vec2 s=gl_FragCoord.xy/schirm;vec4 g=textureLod(saltGuide,s,0.);
  float z=min(saltDepthRange.y,saltDepthRange.x/max(dot(g.rg,vec2(65280.,255.)/65535.),1.e-6)),frei=smoothstep(-.10,.02,z-tief);
  float hoch=mix(.36,1.,kraft),breit=mix(.74,1.,kraft),da=smoothstep(0.,.22,kraft),y=m.y/hoch,x=m.x/breit;
  // Hitze: über der Glut steigen feine Schlieren auf und verschieben das Bild dahinter um gut zwei Bildpunkte. Mehr sieht im Stand nach krummem Holz aus
  float saeule=exp(-pow(m.x/(.30+.16*max(m.y,0.)),2.))*smoothstep(-.02,.25,m.y)*smoothstep(${OBEN},1.1,m.y)*(.25+.75*kraft);
  vec2 w=m*vec2(17.,10.)-vec2(0.,zeit*13.6),d=vec2(rausch(w),rausch(w+vec2(37.2,11.7)))-.5;w=m*vec2(38.,22.)-vec2(0.,zeit*23.8);d+=.45*(vec2(rausch(w),rausch(w+vec2(5.1,71.3)))-.5);
  vec2 rand=smoothstep(vec2(0.),vec2(.12),vec2(${SEITE}-abs(m.x),${OBEN}-m.y));
  vec3 hinten=textureLod(kopie,(gl_FragCoord.xy-kasten.xy+d*vec2(3.,2.1)*saeule*frei*rand.x*rand.y)/kasten.zw,0.).rgb;
  if(frei<=0.){pc_fragColor=vec4(hinten,1.);return;}
  // Ein langsames Wiegen, oben mehr als unten, dann zwei Folgen ineinander, die zweite gespiegelt, kleiner und langsamer
  float neig=(sin(zeit*.61)+.6*sin(zeit*1.37+1.))*.035*max(y,0.)*max(y,0.);
  vec2 q=vec2((x-neig)/folge.y+.5,1.-(y-(${UNTEN}))/folge.z),q2=vec2(.5-(x+.035-neig)/(folge.y*.88),1.-(y-(${UNTEN}))/(folge.z*.80));
  vec3 L=vec3(0.);
  if(q.y>0.&&q.y<1.)L=hole(q,nr.x)*smoothstep(0.,.10,q.y)*smoothstep(0.,.05,.5-abs(q.x-.5));
  if(q2.y>0.&&q2.y<1.)L+=hole(q2,nr.y)*.75*smoothstep(0.,.10,q2.y)*smoothstep(0.,.05,.5-abs(q2.x-.5));
  float o=smoothstep(.12,.62,m.y),lage=mix(lagen.x,mix(lagen.y,lagen.z,smoothstep(-.22,.22,m.x)),o);
  L*=da;float deck=.85*(1.-exp(-9.*L.r));L*=mix(vec3(1.1,.62,.05),vec3(1.,.95,.30),smoothstep(.02,.16,L.r));   // unten dicht, oben durchsichtig. Dünne Ränder orange, dichter Kern gelb, satter als gerechnet: sonst zieht die Filmkurve die Flamme ins Lachsfarbene
  // Rauch: dünne Schwaden über den Flammen, von unten angeleuchtet
  float zug=.10*sin(m.y*1.7-zeit*.8)+.05*sin(m.y*4.1-zeit*1.9);vec2 r=vec2((m.x-zug)*3.2,m.y*1.9-zeit*1.15);
  float schwade=rausch(r)*.55+rausch(r*2.3+7.)*.30+rausch(r*4.9+3.)*.15,rauch=smoothstep(.36,.80,schwade)*exp(-pow((m.x-zug)/(.16+.17*max(m.y,0.)),2.))*smoothstep(.45,1.25,y)*smoothstep(${OBEN},1.6,m.y)*(.10+.14*kraft)*rand.x;
  vec3 glimm=vec3(1.,.42,.13)*(.35*exp(-1.3*max(m.y,0.))*dot(lagen,vec3(.333))*kraft)+hinten*.35;
  vec4 nebel=saltHaze(s,min(z,tief));
  vec3 c=hinten*(1.-rauch*frei)+glimm*rauch*frei;
  c=c*(1.-deck*frei)+(L*lage*licht*nebel.a+nebel.rgb*deck)*frei;
  pc_fragColor=vec4(c,1.);
}` }))
    this.mesh.name = 'Feuer'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 30; this.mesh.visible = false
    this.mesh.onBeforeRender = r => {
      const t = this._ausschnitt, z = r.getRenderTarget()?.texture; if (!t) return
      if (z && (t.type !== z.type || t.format !== z.format || t.internalFormat !== z.internalFormat)) { t.type = z.type; t.format = z.format; t.internalFormat = z.internalFormat; t.dispose(); t.needsUpdate = true }   // die Kopie braucht genau das Format des Szenenbilds
      r.copyFramebufferToTexture(t, this._ecke)
    }
    // Funken: jeder fliegt seine eigene Bahn, gerechnet aus der Uhr. Die Belichtung zieht ihn zum Strich.
    const f = new InstancedBufferGeometry(); f.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)); f.setIndex([0, 1, 2, 2, 1, 3]); let k = 7; const zufall = () => { k = Math.imul(k ^ k >>> 15, 2246822519) + 3266489917 | 0; return (k >>> 0) / 4294967296 }
    f.setAttribute('art', new InstancedBufferAttribute(new Float32Array(FUNKEN * 4).map(zufall), 4)); f.instanceCount = FUNKEN
    this.uFunken = { ...teile, ort: this.uniforms.ort, mass: this.uniforms.mass, zeit: this.uniforms.zeit, menge: u(0), licht: u(1) }
    this.funken = new Mesh(f, new ShaderMaterial({ name: 'Funken', glslVersion: GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, uniforms: this.uFunken,
      vertexShader: `
in vec4 art;out vec2 q;out vec3 c;flat out float lang;
uniform vec3 ort;uniform vec2 mass,schirm,saltDepthRange;uniform float zeit,menge,licht;uniform sampler2D saltGuide;
${dunst.glsl}
vec4 wurf(vec2 p){vec4 a=fract(p.xyxy*vec4(.1031,.1030,.0973,.1099));a+=dot(a,a.wzxy+33.33);return fract((a.xxyz+a.yzzw)*a.zywx);}
vec3 bahn(vec4 r,float t){
  float h=.06+(.9+1.9*r.z*r.z)*(1.-exp(-1.05*t))/1.05+.10*t;vec2 a=vec2(r.x*6.283,r.y*6.283);
  vec2 s=vec2(sin(t*(3.+2.*r.y)+a.x)-sin(a.x)+.5*sin(t*7.3+a.y),cos(t*(2.6+2.4*r.x)+a.y)-cos(a.y)+.5*sin(t*6.1+a.x))*.055*(1.+t);
  return vec3((r.x-.5)*.46*(1.-.35*min(h,1.))+s.x+.10*t*sin(zeit*.4),h,(r.y-.5)*.40+s.y);
}
void main(){
  float T=.9+1.5*art.x,p=zeit/T+art.y,k=floor(p),t=(p-k)*T;vec4 r=wurf(vec2(art.z*911.+mod(k,977.),art.w*733.));gl_Position=vec4(2.,2.,2.,1.);
  if(r.w>menge)return;
  vec4 a=projectionMatrix*viewMatrix*vec4(ort+bahn(r,t)*mass.xyx,1.),b=projectionMatrix*viewMatrix*vec4(ort+bahn(r,t+.018)*mass.xyx,1.);
  vec2 A=a.xy/a.w,v=(b.xy/b.w-A)*schirm*.5;float l=length(v);vec2 e=l>.01?v/l:vec2(0.,1.);
  vec2 s=A*.5+.5;vec4 g=textureLod(saltGuide,s,0.);float z=min(saltDepthRange.y,saltDepthRange.x/max(dot(g.rg,vec2(65280.,255.)/65535.),1.e-6));if(z<a.w-.05)return;
  float px=(.0022+.0030*art.w)*projectionMatrix[1][1]*schirm.y*.5/a.w,w=max(px,.8),alter=t/T;lang=l/w;
  q=vec2(position.x,position.y*(1.+lang*.5));vec2 o=e*position.y*(w+l*.5)+vec2(e.y,-e.x)*position.x*w;
  vec4 n=saltHaze(s,a.w);float hell=min(1.,px/w)*smoothstep(0.,.06,alter)*pow(1.-alter,1.3)*(.75+.25*sin(t*31.+art.x*9.));
  c=mix(vec3(1.,.50,.17),vec3(1.,.17,.025),alter)*(hell*licht/(1.+.35*lang))*n.a;
  gl_Position=vec4(A+o*2./schirm,0.,1.);
}`,
      fragmentShader: `in vec2 q;in vec3 c;flat in float lang;layout(location=0) out highp vec4 pc_fragColor;void main(){float y=max(0.,abs(q.y)-lang*.5),d=1.-min(1.,q.x*q.x+y*y);pc_fragColor=vec4(c*d*d,1.);}` }))
    this.funken.name = 'Funken'; this.funken.frustumCulled = false; this.funken.renderOrder = 31; this.funken.visible = false
  }
  get meshes() { return [this.mesh, this.funken] }

  /** d kommt aus laden.js. Hat der Raum kein Feuer, bleibt alles aus. */
  raum(d, kamera) {
    const q = d.feuer, U = this.uniforms; this._ausschnitt?.dispose(); this._ausschnitt = null; this.da = !!q; this.mesh.visible = this.funken.visible = false
    this.hell = q?.leuchten ?? this.leuchten   // raum.json darf die Helligkeit der Flammen je Raum setzen, die Funken bleiben gleich
    if (!q) { U.flamme.value = U.fluss.value = this._leer; U.kopie.value = this._kopie; return this }
    const F = q.folge, m = U.mass.value.set(q.breite / F.oeffnung, q.hoehe / 1.15); U.flamme.value = d.texturen.flamme; U.fluss.value = d.texturen.fluss; U.ort.value.copy(q.ort); U.folge.value.set(F.bilder, F.meter[0], F.meter[1], 1); U.schub.value.set(F.bewegung / F.meter[0], -F.bewegung / F.meter[1]); this._takt = F.takt
    U.rechts.value.set(1, 0, 0).applyQuaternion(kamera.quaternion).setY(0).normalize()
    // Der Bildausschnitt, den die Hitze verschiebt
    const v = new Vector3(), x = [], y = []; for (const i of [-1, 1]) for (const j of [UNTEN, OBEN]) { v.copy(q.ort).addScaledVector(U.rechts.value, i * SEITE * m.x); v.y += j * m.y; v.project(kamera); x.push((v.x * .5 + .5) * this.breite); y.push((v.y * .5 + .5) * this.hoehe) }
    const x0 = Math.max(0, Math.floor(Math.min(...x)) - 2), y0 = Math.max(0, Math.floor(Math.min(...y)) - 2), b = Math.min(this.breite, Math.ceil(Math.max(...x)) + 2) - x0, h = Math.min(this.hoehe, Math.ceil(Math.max(...y)) + 2) - y0
    const t = this._ausschnitt = new FramebufferTexture(b, h); t.type = HalfFloatType; t.format = RGBAFormat; t.minFilter = t.magFilter = LinearFilter; t.generateMipmaps = false; this._ecke.set(x0, y0); U.kopie.value = t; U.kasten.value.set(x0, y0, b, h); return this
  }
  /** Einmal je Bild. */
  aktualisiere(z, zeit) {
    if (!this.da) return
    const o = typeof z === 'number' ? { kraft: z } : z ?? {}, k = this.kraft = Math.min(1, Math.max(0, o.kraft ?? 0)), f = Math.min(1, Math.max(0, o.funken ?? k * .35)), U = this.uniforms, l = o.lagen
    this.mesh.visible = k > .004; this.funken.visible = f > .004; if (!this.mesh.visible && !this.funken.visible) return
    const t = zeit % 5400; U.zeit.value = t; U.nr.value.set(t * this._takt, t * this._takt * .87 + 41.3); U.kraft.value = k; U.licht.value = this.hell; if (l) U.lagen.value.fromArray(l); else U.lagen.value.setScalar(k ** .5)
    this.uFunken.menge.value = f; this.uFunken.licht.value = 11
  }
  /** Beide Programme einmal in ein winziges Ziel zeichnen, damit ein späterer Raum mit Feuer nichts nachbaut. */
  warm(renderer) {
    const s = new Scene(), a = this.mesh, b = this.funken, el = a.parent, z = this._ziel ??= new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false }), alt = renderer.getRenderTarget(), an = [a.visible, b.visible], v = a.onBeforeRender
    s.add(a, b); a.visible = b.visible = true; a.onBeforeRender = () => {}; try { renderer.setRenderTarget(z); renderer.render(s, this._kamera ??= new OrthographicCamera()) } finally { renderer.setRenderTarget(alt); a.onBeforeRender = v;[a.visible, b.visible] = an; el?.add(a, b); z.dispose() }
  }
  dispose() { this._ausschnitt?.dispose(); this._leer.dispose(); this._kopie.dispose(); for (const m of this.meshes) { m.geometry.dispose(); m.material.dispose() } }
}
