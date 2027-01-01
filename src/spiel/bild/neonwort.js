/**
 * Getippte Wörter zünden als Neonröhren an den Ladenfronten.
 * Ein Wort wird im Leerlauf zu Rohrlinien und in Streifen auf der Grafik zu einem kleinen Abstandsbild gerechnet.
 * Beim Zünden selbst wird nichts mehr angelegt: ein Platz bekommt nur Farbe und Uhrzeit.
 * Drei Arten, je Raum eine: neon (Glasrohr), projektion (Schablone aus Licht auf der Wand), kreide (von Hand auf Holz oder Stein geschrieben).
 */
import { BufferAttribute, CanvasTexture, CustomBlending, DataTexture, FloatType, GLSL3, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Matrix3, Mesh, NearestFilter, NoBlending, OneFactor, OneMinusSrcAlphaFactor, RGBAFormat, ShaderMaterial, Vector2, Vector3, Vector4, WebGLArrayRenderTarget } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { PLATE_LAYERS_GLSL } from "../../salt/engine/relight-plate.js"
import { buchstabenhoehe, liesSchrift, setze } from './neonschrift.js'

export const NEON_ZUGLEICH = 6, NEONARTEN = ['neon', 'projektion', 'kreide']
const weich = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q) }
/** Helligkeit t Sekunden nach dem Zünden: das Gas glimmt auf, zögert einmal kurz, dann steht es. Kein Blitz, ein einziger kleiner Rückgang. */
export const zuendkurve = t => .30 * weich(0, .10, t) - .10 * weich(.20, .28, t) + .62 * weich(.34, .62, t) + .18 * weich(.7, 2.6, t)
const FELDER = 8, MAX = 512, RAND = .26, BREIT = 640, HOCH = 320, STREIFEN = 8, ABSTAND = .055, ROHR = .0085
const SCHABLONE = 'Saira Stencil One'
const u = value => ({ value })
/** Wie groß ein Wort als Schablone in den Kasten passt, in Metern: Schriftgrad und Streckung in die Höhe. */
function schablonenmass(ctx, wort, breite, hoehe) {
  ctx.font = `200px '${SCHABLONE}'`; const m = ctx.measureText(wort), w = (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 200, h = Math.max(.72, (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 200)
  const grad = Math.min(breite * .92 / w, hoehe * .94 / h); return { grad, hoch: Math.min(1.35, hoehe / h / grad), links: m.actualBoundingBoxLeft / 200, breit: w, auf: m.actualBoundingBoxAscent / 200, hoehe: (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 200 }
}

export class NeonWort {
  /** plaetze aus laden.js, plate: RelightPlate, dunst: HazeField */
  constructor(renderer, { plate, dunst }) {
    this.renderer = renderer; this.schriften = []; this.plate = plate; this.zeit = 0; this.plaetze = []
    this.felder = Array.from({ length: FELDER }, (_, i) => ({ i, wort: '', satz: null, streifen: STREIFEN, platz: -1, beginn: -1, ende: -1, farbe: new Vector3(), hell: 0, glas: 0, zuletzt: -1e9 }))
    this.bild = new WebGLArrayRenderTarget(BREIT, HOCH, FELDER, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false })
    this._daten = new Float32Array(MAX * 3 * 4); this._linien = new DataTexture(this._daten, MAX, 3, RGBAFormat, FloatType); this._linien.minFilter = this._linien.magFilter = NearestFilter; this._linien.needsUpdate = true
    this._rechner = new FullScreenQuad(new ShaderMaterial({ name: 'Neon Linien', glslVersion: GLSL3, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false,
      uniforms: { linien: u(this._linien), zahl: u(new Vector3()), kasten: u(new Vector4()), schablone: u(null) },
      vertexShader: 'out vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
in vec2 q;out vec4 o;
uniform sampler2D linien;uniform vec3 zahl;uniform vec4 kasten;
void main(){
  vec2 p=kasten.xy+q*kasten.zw;
  float nah=1.e3,weg=0.,schein=0.;
  int n=int(zahl.x);
  for(int i=0;i<n;i++){
    vec4 s=texelFetch(linien,ivec2(i,0),0),w=texelFetch(linien,ivec2(i,1),0);
    vec2 d=s.zw-s.xy,e=p-s.xy;
    float l2=max(dot(d,d),1.e-9),t=clamp(dot(e,d)/l2,0.,1.),r2=dot(e-d*t,e-d*t);
    if(r2<nah){nah=r2;weg=w.w+mix(w.x,w.y,t);}
    vec2 m=e-.5*d;float k=dot(m,m)+${(ABSTAND * ABSTAND).toFixed(6)};
    schein+=sqrt(l2)/(k*k);
  }
  float hart=1.e3;
  for(int i=0;i<int(zahl.y);i++){vec2 h=texelFetch(linien,ivec2(i,2),0).xy-p;hart=min(hart,length(h)-.0075);}
  for(int i=0;i<int(zahl.z);i++){
    vec4 s=texelFetch(linien,ivec2(i+128,2),0);vec2 d=s.zw-s.xy,e=p-s.xy;
    hart=min(hart,length(e-d*clamp(dot(e,d)/max(dot(d,d),1.e-9),0.,1.))-.0038);
  }
  o=vec4(sqrt(nah),weg,schein*${(ABSTAND * ABSTAND * .3183).toFixed(7)},hart);
}` }))
    // Schablone: das gesetzte Wort mit weicher Kante in dasselbe Feld kopieren, r Deckung, g Weg von links
    this._leinwand = new OffscreenCanvas(BREIT, HOCH); this._stift = this._leinwand.getContext('2d', { willReadFrequently: true }); this._vorlage = new CanvasTexture(this._leinwand); this._vorlage.generateMipmaps = false; this._vorlage.minFilter = this._vorlage.magFilter = LinearFilter
    this._kopierer = new FullScreenQuad(new ShaderMaterial({ name: 'Schablone', glslVersion: GLSL3, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false, uniforms: { schablone: u(this._vorlage), kasten: this._rechner.material.uniforms.kasten, weich: u(1) },
      vertexShader: 'out vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `in vec2 q;out vec4 o;uniform sampler2D schablone;uniform vec4 kasten;uniform float weich;
void main(){float a=0.,s=0.;for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){vec2 d=vec2(x,y);float g=exp(-.28*dot(d,d));s+=g;a+=g*textureLod(schablone,q+d*weich/vec2(${BREIT}.,${HOCH}.),0.).r;}o=vec4(a/s,kasten.x+q.x*kasten.z,0.,1.);}` }))
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3])
    g.setAttribute('feld', new InstancedBufferAttribute(new Float32Array(FELDER).map((_, i) => i), 1)); g.instanceCount = FELDER
    const P = plate.uniforms, v3 = () => Array.from({ length: FELDER }, () => new Vector3()), v4 = () => Array.from({ length: FELDER }, () => new Vector4())
    this.uniforms = { bild: u(this.bild.texture), ecke: u(v4()), rechts: u(v4()), hoch: u(v4()), farbe: u(v4()), lauf: u(v4()), art: u(0),
      ...dunst.uniforms, ...Object.fromEntries(['saltColoured', 'saltGrey', 'saltTint', 'saltColouredCount', 'saltGreyCount', 'saltColouredUse', 'saltGreyUse', 'saltGreyLayer', 'saltAlbedo', 'saltNormal', 'saltNormalTurn', 'saltGuide', 'saltDepthRange', 'saltEye', 'saltRays'].map(k => [k, P[k]])), schirm: u(new Vector2(plate.width, plate.height)), saltRaysPx: u(1) }
    this.mesh = new Mesh(g, new ShaderMaterial({ name: 'Neonwort', glslVersion: GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: this.uniforms,
      vertexShader: `
in float feld;out vec2 q;out float tief;flat out int f;
uniform vec4 ecke[${FELDER}],rechts[${FELDER}],hoch[${FELDER}],farbe[${FELDER}],lauf[${FELDER}];
void main(){
  f=int(feld);
  if(farbe[f].w<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  q=mix(vec2(${-RAND}),vec2(rechts[f].w,hoch[f].w)+${RAND},position.xy);
  vec4 e=viewMatrix*vec4(ecke[f].xyz+rechts[f].xyz*q.x+hoch[f].xyz*q.y,1.);
  tief=-e.z;gl_Position=projectionMatrix*e;
}`,
      fragmentShader: `
precision highp sampler2DArray;
in vec2 q;in float tief;flat in int f;
layout(location=0) out highp vec4 pc_fragColor;
${PLATE_LAYERS_GLSL}${dunst.glsl}
uniform sampler2DArray bild;uniform int art;
uniform vec4 ecke[${FELDER}],rechts[${FELDER}],hoch[${FELDER}],farbe[${FELDER}],lauf[${FELDER}];
uniform sampler2D saltAlbedo,saltNormal,saltGuide;uniform float saltRaysPx;uniform vec2 saltDepthRange,schirm;uniform vec3 saltEye;uniform mat3 saltRays,saltNormalTurn;
vec4 lies(vec2 p){vec2 g=vec2(rechts[f].w,hoch[f].w);return textureLod(bild,vec3((p+${RAND})/(g+${2 * RAND}),float(f)),0.);}
float zuend(float weg){return smoothstep(0.,.25,lauf[f].x-weg)*lauf[f].y;}
// Der Schein folgt der Front weich über die Breite des Worts, sonst springt er zwischen zwei gleich nahen Rohrstücken.
float zuendSchein(float x){return smoothstep(-.45,.75,lauf[f].x-x/rechts[f].w*lauf[f].w)*lauf[f].y;}
float wuerfel(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float rausch(vec2 p){vec2 i=floor(p),t=p-i;t=t*t*(3.-2.*t);return mix(mix(wuerfel(i),wuerfel(i+vec2(1,0)),t.x),mix(wuerfel(i+vec2(0,1)),wuerfel(i+1.),t.x),t.y);}
void main(){
  vec2 s=gl_FragCoord.xy/schirm,uv=vec2(s.x,1.-s.y);
  vec4 g=textureLod(saltGuide,s,0.);
  float z=min(saltDepthRange.y,saltDepthRange.x/max(dot(g.rg,vec2(65280.,255.)/65535.),1.e-6));
  vec3 albedo=textureLod(saltAlbedo,uv,0.).rgb,aus=vec3(0.);
  vec3 r=rechts[f].xyz,h=hoch[f].xyz,n=cross(r,h);
  // Schein auf dem, was hinter dem Rohr liegt: die wirkliche Stelle aus der Tiefe, in die Ebene des Worts gerechnet
  vec3 p=saltEye+saltRays*vec3(s*2.-1.,1.)*z-ecke[f].xyz;
  float ab=-dot(p,n);
  if(art>0){
    // Licht oder Kreide liegt auf der wirklichen Fläche: Lage, Neigung und Körnung kommen aus dem Raumfoto
    vec2 w=vec2(dot(p,r),dot(p,h)),gr=vec2(rechts[f].w,hoch[f].w);float da=farbe[f].w,deck=0.,nah=smoothstep(.45,.25,abs(ab)),px=z*2./(saltRaysPx*schirm.y);
    vec4 b=lies(clamp(w,vec2(${-RAND}),gr+${RAND}));vec2 e=textureLod(saltNormal,uv,0.).rg*2.-1.;vec3 m=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-m.z,0.);m.xy-=t*(step(0.,m.xy)*2.-1.);m=saltNormalTurn*normalize(m);
    if(art==1)aus=(albedo+.012)*farbe[f].rgb*(b.r*nah*max(0.,dot(m,n)*.85+.15)*5.2);
    else{
      float dick=max(.0105,px*1.25),korn=rausch(w*230.)*.55+rausch(w*71.+9.)*.45,k=smoothstep(dick+px*.7,dick*.45-px*.3,b.r+(korn-.5)*dick*1.1)*smoothstep(0.,.04,lauf[f].x-b.g);
      k*=smoothstep(.16,.50,korn+dot(albedo,vec3(.4)))*nah;vec3 c=farbe[f].rgb/max(max(farbe[f].r,farbe[f].g),max(farbe[f].b,1.e-4)),licht=saltPlate(uv)/max(albedo,vec3(.04));
      aus=mix(vec3(.86),c,.30)*(licht+farbe[f].rgb*.20+.10)*k*.8;deck=k*.92;
    }
    vec4 nebel=saltHaze(s,z);pc_fragColor=vec4((aus*nebel.a+nebel.rgb*deck)*da,deck*da);return;
  }
  // Vor den Zweigen: Nimmt an einer Kante nur ein Teil eines Viererblocks den Zweig, ist die Ableitung darin undefiniert, und das Rohr leuchtete dort als gestrichelte Linie
  float px=length(vec2(length(dFdx(q)),length(dFdy(q))))*.75;
  if(ab>-.03){
    vec2 w=vec2(dot(p,r),dot(p,h));
    vec2 gr=vec2(rechts[f].w,hoch[f].w),d=max(max(-w,w-gr)-${(RAND * .55).toFixed(3)},0.);
    vec4 b=lies(clamp(w,vec2(${-RAND}),gr+${RAND}));
    vec2 e=textureLod(saltNormal,uv,0.).rg*2.-1.;vec3 m=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-m.z,0.);m.xy-=t*(step(0.,m.xy)*2.-1.);m=saltNormalTurn*normalize(m);
    float rand=smoothstep(0.,1.,1.-length(d)*${(1 / (RAND * .45)).toFixed(3)});
    aus+=albedo*farbe[f].rgb*(.42*b.b*zuendSchein(w.x)*rand*max(0.,dot(m,n)*.9+.1)/(1.+pow(max(ab,0.)*7.,2.)));
  }
  float deck=0.;
  if(tief<z+.03){
    vec4 b=lies(q);
    float an=zuend(b.g);
    // Rohr: mattes Glas, das von selbst leuchtet, in der Mitte am dicksten
    float rohr=smoothstep(${ROHR}+px*.6,${ROHR}-px*.6,b.r)*min(1.,${ROHR}*2.4/(px+.0001));
    float k=clamp(b.r/${ROHR},0.,1.),kern=sqrt(max(0.,1.-k*k));
    vec3 licht=saltPlate(uv)/max(albedo,vec3(.04));
    float hart=smoothstep(px*.6,-px*.6,b.a)*min(1.,.008/px)*.9;
    // Schatten der Halter und Kabel im Schein, dazu ein matter Glanz
    aus=mix(aus,licht*.02+farbe[f].rgb*an*.05,hart*(1.-rohr));deck=hart*(1.-rohr);
    vec3 glas=licht*(.10+.22*kern*kern)+vec3(.2)*licht*smoothstep(.45,.15,abs(k-.35));
    vec3 c=farbe[f].rgb;float hell=max(c.r,max(c.g,c.b));
    vec3 glut=mix(c,vec3(hell),.10+.34*kern*kern)*(.55+.75*kern)*lauf[f].z;
    aus=mix(aus,glas,rohr)+glut*(rohr*an);deck=max(deck,rohr);
  }
  float da=farbe[f].w;vec4 nebel=saltHaze(s,min(z,tief));
  pc_fragColor=vec4((aus*nebel.a+nebel.rgb*deck)*da,deck*da);
}` }))
    this.mesh.name = 'Neonwörter'; this.mesh.frustumCulled = false; this.mesh.renderOrder = -900; this.kern = 4.2
  }
  /** Schablonenschrift für die Art projektion. */
  async schablone(adresse) { const f = new FontFace(SCHABLONE, `url(${adresse})`); document.fonts.add(await f.load()); return this }
  async schrift(...adressen) { for (const a of adressen) this.schriften.push(liesSchrift(await (await fetch(a)).text())); return this }
  /** art: 'neon' | 'projektion' | 'kreide', gilt für den ganzen Raum. */
  raum(plaetze, art = this.art ?? 'neon', kamera = null) {
    const nr = NEONARTEN.indexOf(art); if (nr < 0) throw Error(`Schriftart ${art}: erlaubt sind ${NEONARTEN.join(', ')}`)
    this.art = art; this.uniforms.art.value = nr; if (kamera) this.uniforms.saltRaysPx.value = kamera.projectionMatrix.elements[5]
    // Nur Plätze, die man vom Pult aus gut sieht, die größten zuerst. Links und rechts wechseln sich ab.
    this.reihe = plaetze.map((p, i) => i).filter(i => plaetze[i].lesbar !== false).sort((a, b) => plaetze[b].breite * plaetze[b].hoehe - plaetze[a].breite * plaetze[a].hoehe); const l = this.reihe.filter(i => plaetze[i].seite === 'links'), r = this.reihe.filter(i => plaetze[i].seite !== 'links'); this.reihe = []; while (l.length || r.length) { if (l.length) this.reihe.push(l.shift()); if (r.length) this.reihe.push(r.shift()) }
    this.plaetze = plaetze; this._seite = ''; for (const f of this.felder) { f.platz = -1; f.hell = f.glas = 0; f.beginn = f.ende = -1; f.wort = ''; f.satz = null; f.streifen = STREIFEN } return this }

  /** Meldet ein Wort an, das bald gezündet wird. Kostet erst in leerlauf() etwas. */
  vorbereiten(wort, { platz = -1, schrift = -1 } = {}) {
    if (!this.plaetze.length || !this.schriften.length) return -1
    if (platz < 0) platz = this._freierPlatz(wort)
    const da = this.felder.find(f => f.wort === wort && f.vorgemerkt === platz && f.hell === 0 && f.beginn < 0); if (da) return da.i
    const f = this.felder.filter(f => f.glas === 0 && f.beginn < 0).sort((a, b) => a.zuletzt - b.zuletzt)[0]; if (!f) return -1
    const p = this.plaetze[platz]
    f.wort = wort; f.vorgemerkt = platz; f.zuletzt = this.zeit; f.schrift = schrift < 0 ? this._schriftFuer(wort, p) : schrift % this.schriften.length; f.satz = null; f.streifen = 0; f.auftrag = [wort, p.breite, p.hoehe]; f.dichte = p.dichte ?? 200; return f.i
  }
  /** Größe eines kleinen Buchstabens im Bild, in Bildpunkten. */
  _groesse(wort, p, i) { if (this.art === 'projektion') { const m = schablonenmass(this._stift, wort, p.breite, p.hoehe); return m.grad * m.hoch * .52 * (p.dichte ?? 200) } return buchstabenhoehe(this.schriften[i], wort, p.breite, p.hoehe, ROHR) * (p.dichte ?? 200) }
  /** Schreibschrift nur, wo man sie auf einen Blick liest: ihr e sieht wie ein c aus, ihr ß wie ein b. Auch klein oder lang wird es Blockschrift. */
  _schriftFuer(wort, p) { return this.schriften.length > 1 && (this.art === 'kreide' || /[eß]/.test(wort) || wort.length > 11 || this._groesse(wort, p, 0) < 26) ? 1 : 0 }
  /** Der freie Platz, an dem das Wort am größten steht. Die Seiten wechseln sich ab, solange das nicht viel Größe kostet. */
  _freierPlatz(wort) {
    const besetzt = new Set(this.felder.filter(f => f.platz >= 0 && f.ende < 0 || f.beginn < 0 && f.wort).map(f => f.platz >= 0 ? f.platz : f.vorgemerkt)); let best = -1, wert = 0
    for (const i of this.reihe) if (!besetzt.has(i)) { const p = this.plaetze[i], g = this._groesse(wort, p, this._schriftFuer(wort, p)) * (p.seite === this._seite ? .72 : 1); if (g > wert) { wert = g; best = i } }
    if (best >= 0) { this._seite = this.plaetze[best].seite; return best }
    // Alles voll: das älteste Wort macht Platz
    const alt = this.felder.filter(f => f.platz >= 0 && f.ende < 0).sort((a, b) => a.beginn - b.beginn)[0]; if (alt) { this.loesche(alt.i); return alt.platz } return 0
  }
  /** Ein Schritt Vorbereitung. true, solange noch etwas zu tun ist. Höchstens etwa eine halbe Millisekunde. */
  leerlauf() {
    const f = this.felder.find(f => f.streifen < STREIFEN); if (!f) return false
    if (this.art === 'projektion') return this._schablone(f)
    if (!f.satz) { f.satz = setze(this.schriften[f.schrift], ...f.auftrag, { rohr: ROHR }); if (!f.satz) { f.streifen = STREIFEN; f.wort = '' } return true }
    if (f.streifen === 0) this._fuelle(f)
    const r = this.renderer, alt = r.getRenderTarget(), h = HOCH / STREIFEN, M = this._rechner.material.uniforms, s = f.satz
    M.kasten.value.set(-RAND, -RAND, s.breite + 2 * RAND, s.hoehe + 2 * RAND); M.zahl.value.set(s.stuecke.length, Math.min(128, s.halter.length), this._kabel)
    this.bild.scissorTest = true; this.bild.scissor.set(0, f.streifen * h, BREIT, h); r.setRenderTarget(this.bild, f.i); this._rechner.render(r); r.setRenderTarget(alt); f.streifen++; return true
  }
  /** Zwei Schritte: das Wort setzen, dann mit weicher Kante in sein Feld kopieren. */
  _schablone(f) {
    const [wort, breite, hoehe] = f.auftrag, B = breite + 2 * RAND, H = hoehe + 2 * RAND
    if (!f.satz) {
      const c = this._stift, m = schablonenmass(c, wort, breite, hoehe), g = m.grad, x = RAND + (breite - m.breit * g) / 2 + m.links * g, y = RAND + (hoehe - m.hoehe * g * m.hoch) / 2 + m.auf * g * m.hoch
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, BREIT, HOCH); c.setTransform(BREIT / B, 0, 0, HOCH / H * m.hoch, x * BREIT / B, y * HOCH / H); c.font = `${g}px '${SCHABLONE}'`; c.fillStyle = '#fff'
      // Sehr kleine Schriftgrade rundet der Browser, deshalb groß setzen und klein ziehen
      c.scale(g / 200, g / 200); c.font = `200px '${SCHABLONE}'`; c.fillText(wort, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); this._vorlage.needsUpdate = true; f.satz = { weg: breite, breite, hoehe }; return true
    }
    const r = this.renderer, alt = r.getRenderTarget(), M = this._kopierer.material.uniforms; M.kasten.value.set(-RAND, -RAND, B, H); M.weich.value = Math.min(1.6, Math.max(.55, .42 * BREIT / B / f.dichte))
    this.bild.scissorTest = false; r.setRenderTarget(this.bild, f.i); this._kopierer.render(r); r.setRenderTarget(alt); f.streifen = STREIFEN; return true
  }
  /** Einmal ins Leere zeichnen, damit ein späterer Raum mit anderer Schriftart nichts nachbaut. */
  warm(r) { const alt = r.getRenderTarget(); this._kopierer.material.uniforms.kasten.value.set(0, 0, 1, 1); r.setRenderTarget(this.bild, FELDER - 1); this._kopierer.render(r); r.setRenderTarget(alt) }
  _fuelle(f) {
    const d = this._daten, s = f.satz; d.fill(0)
    s.stuecke.forEach((x, i) => { for (let k = 0; k < 4; k++) { d[4 * i + k] = x[k]; d[4 * (MAX + i) + k] = x[4 + k] } })
    s.halter.slice(0, 128).forEach((x, i) => { d[4 * (2 * MAX + i)] = x[0]; d[4 * (2 * MAX + i) + 1] = x[1] })
    // Zuleitung: von beiden Rohrenden mit etwas Durchhang nach unten aus dem Bild
    let n = 0; const leg = (a, b, hang) => { let x = a[0], y = a[1]; for (let i = 1; i <= 14; i++) { const t = i / 14, X = a[0] + (b[0] - a[0]) * t, Y = a[1] + (b[1] - a[1]) * t - hang * 4 * t * (1 - t), o = 4 * (2 * MAX + 128 + n++); d[o] = x; d[o + 1] = y; d[o + 2] = X; d[o + 3] = Y; x = X; y = Y } }
    leg(s.ende, [Math.min(s.breite + .05, s.ende[0] + .22), -.06], .05); leg([Math.min(s.breite + .05, s.ende[0] + .22), -.06], [s.anfang[0] - .03, -.075], .035); leg(s.anfang, [s.anfang[0] - .03, -.075], .012); leg([s.anfang[0] - .03, -.075], [s.anfang[0] - .04, -RAND], 0)
    this._kabel = n; this._linien.needsUpdate = true
  }
  /** Zündet ein Wort. Ist es noch nicht vorbereitet, geschieht das jetzt und es zündet, sobald es fertig ist. */
  zuende(wort, { farbe = [1, .12, .3], platz = -1, hell = 1 } = {}) {
    let f = this.felder.find(f => f.wort === wort && f.beginn < 0 && f.glas === 0 && (platz < 0 || f.vorgemerkt === platz)); if (!f) { const i = this.vorbereiten(wort, { platz }); if (i < 0) return null; f = this.felder[i] }
    f.farbe.fromArray(farbe).multiplyScalar(hell); f.beginn = this.zeit; f.ende = -1; f.platz = f.vorgemerkt; f.ab1978 = null; f.los = false
    const an = this.felder.filter(x => x.platz >= 0 && x.ende < 0 && x !== f).sort((a, b) => a.beginn - b.beginn)
    for (const x of an) if (x.platz === f.platz) this.loesche(x.i)
    const rest = an.filter(x => x.ende < 0); while (rest.length >= NEON_ZUGLEICH) this.loesche(rest.shift().i)
    return { feld: f.i, platz: f.platz }
  }
  loesche(i, dauer = 2.4) { const f = this.felder[i]; if (f.ende < 0 && f.platz >= 0) { f.ende = this.zeit; f.dauer = dauer } return this }
  loescheAlle(dauer) { for (const f of this.felder) this.loesche(f.i, dauer) }

  /** Einmal je Bild. schein[platz] wird mit dem Licht gefüllt, das jeder Platz gerade in den Raum wirft. */
  aktualisiere(zeit, schein) {
    this.zeit = zeit; schein?.forEach(s => s.set(0, 0, 0)); const U = this.uniforms; let sichtbar = false
    for (const f of this.felder) {
      const F = U.farbe.value[f.i], L = U.lauf.value[f.i]
      if (f.platz < 0) { F.w = 0; continue }
      const aus1978=f.ab1978==null?-1:(this.schlag1978-f.ab1978-2)/2
      if(aus1978>=1&&!f.los){f.platz=f.beginn=-1;f.glas=f.hell=F.w=0;f.wort="";f.zuletzt=zeit;continue}
      if (!f.los) { if (f.streifen < STREIFEN || !f.satz) { F.w = 0; f.beginn = zeit; continue } f.los = true; f.beginn = zeit; const p = this.plaetze[f.platz]; U.ecke.value[f.i].set(p.ecke.x, p.ecke.y, p.ecke.z, 0); U.rechts.value[f.i].set(p.rechts.x, p.rechts.y, p.rechts.z, p.breite); U.hoch.value[f.i].set(p.hoch.x, p.hoch.y, p.hoch.z, p.hoehe) }
      const t = zeit - f.beginn, w = f.satz.weg
      // Nach dem Zünden ein kaum merkliches Atmen
      const art = this.uniforms.art.value; let hell = art === 0 ? zuendkurve(t) * (1 + .012 * Math.sin(t * 7.3 + f.i) * Math.sin(t * 2.9)) : art === 1 ? weich(0, .28, t) : 1   // Projektion blendet auf, Kreide schreibt sich
      let glas = weich(0, .06, t)
      if (f.ende >= 0 || aus1978 >= 0) { const e = Math.max(aus1978, f.ende >= 0 ? (zeit - f.ende) / f.dauer : 0); hell *= 1 - weich(0, .55, e); glas = 1 - weich(.5, 1, e); if (e >= 1) { f.platz = -1; f.beginn = -1; f.glas = f.hell = 0; f.wort = ''; f.zuletzt = zeit; F.w = 0; continue } }
      f.hell = hell; f.glas = glas; sichtbar = true
      F.set(f.farbe.x * hell, f.farbe.y * hell, f.farbe.z * hell, glas); L.set(art === 2 ? w * 1.02 * Math.min(1, t / 1.1) : w * 1.05 * weich(0, .42, t) + .3 * weich(0, .1, t), 1, this.kern, w)
      const s = art === 0 && schein?.[f.platz]; if (s) { const k = hell * Math.min(1, t / .45) * Math.min(1.4, w / 5); s.x += f.farbe.x * k; s.y += f.farbe.y * k; s.z += f.farbe.z * k }
    }
    this.mesh.visible = sichtbar || !!this.zeigeImmer
  }
  get passes() { return [this._rechner, this._kopierer] }
  dispose() { this.bild.dispose(); this._linien.dispose(); this._rechner.material.dispose(); this._rechner.dispose(); this._vorlage.dispose(); this._kopierer.material.dispose(); this._kopierer.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose() }
}
