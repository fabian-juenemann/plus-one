import {lichtAuspacken as licht187} from "../../szene/lichtpass198.mjs"
const motiv187={"mottos/duckside/deko_mond.bc7":8780800,"mottos/highnachten/deko_bein_l.bc7":4139520,"mottos/highnachten/deko_bein_r.bc7":3136000,"mottos/highnachten/deko_stern.bc7":358400}
async function deko187(roh,n,auspacken){
  if(!n||roh.byteLength===n)return roh
  const p=new Uint8Array(roh)
  if(p.length<13||p.length>=n||p[0]!==80||p[1]!==66||p[2]!==76||p[3]!==49||
     p[4]>3||p[5]!==16||p[6]!==1||p[7]!==0||new DataView(roh).getUint32(8,true)!==n)
    throw Error('Dekoration 187, unerwartetes Paket')
  const b=await auspacken(p)
  if(!(b instanceof Uint8Array)||b.byteLength!==n)throw Error('Dekoration 187, fehlerhafte Länge')
  return b.byteOffset===0&&b.buffer.byteLength===n?b.buffer:b.slice().buffer
}
/**
 * Die Deko eines Mottos: hängt im Raumfoto an ihrem Platz, wird von denselben Lampen beleuchtet wie der Raum und bewegt sich mit dem Tippen.
 * Gerechnet ist sie einmal auf der Lichtbühne: Farbe, Licht aus sechs Richtungen, eigene Lämpchen, Tiefe, Folie, je Pose ein Bild.
 * Hier wird daraus Licht des Raums: sechs Richtungen mal Lampengruppen, dazu Strahler, Spiegelkugel und Dunst. Was näher steht (Kette, Hut, Geländer), verdeckt sie über die Tiefe des Fotos.
 *   new Buehne({ deko: haken => deko(haken, { lies: () => mottos.z }) });  await buehne.schmuecke(motto)   null nimmt sie ab. Ohne Deko wird nichts gezeichnet.
 */
import { AlwaysDepth, BufferAttribute, BufferGeometry, CompressedArrayTexture, CustomBlending, DataTexture, GLSL3, LinearFilter, Mesh, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, RedFormat, RGBA_BPTC_Format, ShaderMaterial, SRGBColorSpace, UnsignedByteType, Vector2, Vector3, Vector4 } from 'three'
import { Mondfahrt, Strampeln } from './deko-tanz.js'
const u = value => ({ value }), FELDER = ['farbe', 'seiten', 'tiefen', 'glut'], NAMEN = ['farbe', 'seiten', 'tiefen', 'gluehen'], TEILE = 6      // die Lämpchen heißen im Programm gluehen
const hole = async (p, art = 'json') => { const a = await fetch(p); if (!a.ok) throw Error(`${p}: ${a.status}`); return a[art]() }

const ECKEN = `
uniform vec4 kasten;uniform vec3 lage;uniform vec2 angel;
out vec2 at;
// Alles hängt in einer Ebene quer zur Blickrichtung: eine Drehung um den Haken ist eine Drehung im Bild. lage: Kosinus, Sinus, Breite
void main(){at=position.xy;vec2 p=mix(kasten.xy,kasten.zw,at)-angel;p.x*=lage.z;p=vec2(p.x*lage.x-p.y*lage.y,p.x*lage.y+p.y*lage.x)+angel;gl_Position=vec4(p.x/1920.*2.-1.,1.-p.y/1200.*2.,0.,1.);}`
const METER = `
uniform sampler2D saltGuide;uniform vec2 saltDepthRange,schirm;uniform mat4 saltProjection;
float meter(vec2 uv){return min(saltDepthRange.y,saltDepthRange.x/max(dot(textureLod(saltGuide,uv,0.).rg,vec2(65280.,255.)/65535.),1.e-6));}
float tiefenwert(float m){float e=-min(m,saltDepthRange.y*.999);return .5-.5*(saltProjection[2][2]*e+saltProjection[3][2])/e;}`

/** @param haken siehe Buehne.haken @param {{ordner?:string, lies:()=>object}} o lies: Schnittstelle des Mottos (kern/motto.js, z) */
export function deko(haken, { ordner = location.pathname.startsWith('/spiel/') ? '/spiel/mottos/' : '/mottos/', lies = () => null } = {}) {
  const P = haken.plate.uniforms, W = haken.plate.weights, leer = new CompressedArrayTexture([{ data: new Uint8Array(16), width: 4, height: 4 }], 4, 4, 1, RGBA_BPTC_Format), grau = new DataTexture(new Uint8Array(1), 1, 1, RedFormat); leer.needsUpdate = grau.needsUpdate = true
  const teilen = { ...haken.uniforms, saltGuide: P.saltGuide, saltDepthRange: P.saltDepthRange, saltProjection: P.saltProjection, saltEye: P.saltEye, saltRays: P.saltRays, schirm: u(haken.optik?.view ?? new Vector2(haken.breite, haken.hoehe)), angel: u(new Vector2()), lage: u(new Vector3(1, 0, 1)),
    licht: u(Array.from({ length: 6 }, () => new Vector3())), haengt: u(new Vector4(5, 1, 6, 0)), glut: u(new Vector4()), glimmen: u(1) }      // haengt: Tiefe, Spanne, Obergrenze der Glut; glut: rgb der Lämpchen, w Lauf der Welle
  const form = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), 3)).setIndex([0, 1, 2, 2, 1, 3])
  const stoff = (name, uniforms, fragmentShader, mehr) => new ShaderMaterial({ name, glslVersion: GLSL3, transparent: true, side: 2, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms, vertexShader: ECKEN, fragmentShader, ...mehr })
  // Schatten und Widerschein auf dem, was dicht dahinter hängt
  const hinten = { ...teilen, kasten: u(new Vector4()), fleck: u(grau), saltAlbedo: P.saltAlbedo }
  const schatten = new Mesh(form, stoff('Deko Schatten', hinten, `
in vec2 at;layout(location=0) out highp vec4 pc_fragColor;
uniform sampler2D fleck,saltAlbedo;uniform vec4 haengt,glut;
${METER}
void main(){
  vec2 s=gl_FragCoord.xy/schirm;float d=meter(s)-haengt.x;if(d<.12)discard;
  float a=textureLod(fleck,at,0.).r*exp(-max(0.,d-.3)*1.5);if(a<.01)discard;
  pc_fragColor=vec4(textureLod(saltAlbedo,vec2(s.x,1.-s.y),0.).rgb*glut.rgb*vec3(.9,.34,.20)*a*.22,a*.42);
}`, { depthTest: false, depthWrite: false }))
  const teile = Array.from({ length: TEILE }, (_, i) => {
    const U = { ...teilen, kasten: u(new Vector4()), nr: u(0), rest: u(0), vorn: u(0), ...Object.fromEntries(NAMEN.map(f => [f, u(leer)])) }
    // Der Tiefentest geschieht weich im Programm, in den Tiefenpuffer kommt trotzdem, wo die Deko steht
    const m = new Mesh(form, stoff('Deko', U, `
precision highp float;precision highp sampler2DArray;
in vec2 at;layout(location=0) out highp vec4 pc_fragColor;
${haken.glsl.licht}${haken.glsl.nebel}${METER}
uniform sampler2DArray farbe,seiten,tiefen,gluehen;uniform float nr,rest,vorn,glimmen;uniform vec4 kasten,haengt,glut;uniform vec3 licht[6],lage;uniform vec3 saltEye;uniform mat3 saltRays;
vec4 wurf(vec2 p){vec4 a=fract(p.xyxy*vec4(.1031,.1030,.0973,.1099));a+=dot(a,a.wzxy+33.33);return fract((a.xxyz+a.yzzw)*a.zywx);}
void main(){
  vec2 q=at;vec4 T=textureLod(tiefen,vec3(q,nr),0.);
  // Ein Körper am Seil zwischen zwei gerechneten Drehwinkeln: jeder Punkt wandert so weit, wie er vor der Achse liegt
  if(rest!=0.){float s=rest*1333.33/haengt.x/(kasten.z-kasten.x);q.x+=(T.y-.5)*haengt.y*s;T=textureLod(tiefen,vec3(q,nr),0.);q.x=at.x+(T.y-.5)*haengt.y*s;}
  vec4 F=textureLod(farbe,vec3(q,nr),0.);if(F.a<.012)discard;
  vec2 uv=gl_FragCoord.xy/schirm;float t=haengt.x+(T.y-.5)*haengt.y,wand=meter(uv),a=F.a*smoothstep(-.03,.03,wand-t);
  if(vorn>0.)a*=smoothstep(-.065,-.095,t-haengt.x);      // zweiter Durchgang: nur, was vor den anderen Teilen steht
  if(a<.012)discard;
  vec4 S=textureLod(seiten,vec3(q,nr),0.);S*=S;float v=T.x*T.x,h=max(0.,1.-dot(S,vec4(1.))-v);
  vec3 n=normalize(vec3(S.x-S.y,S.z-S.w,v-h)+vec3(1.e-4)),p=saltEye+saltRays*vec3(uv*2.-1.,1.)*t;
  vec3 ruhig=S.x*licht[0]+S.y*licht[1]+S.z*licht[2]+S.w*licht[3]+v*licht[4]+h*licht[5],bewegt=saltMovers(p,n)*.9+saltBall(p,n);
  vec3 c=F.rgb*ruhig,b=F.rgb*bewegt;
  if(T.z>.05){
    // Folie und Spiegel: jedes Blättchen wirft einem irgendeine Lampe zu, aber nur in einem schmalen Winkel. Dreht sich das Ding, wandert das Glitzern
    vec2 g=q*vec2(textureSize(farbe,0).xy)*.42,k=floor(g);vec4 r=wurf(k+nr*17.);vec3 d=normalize(r.yzw*2.-1.);d.z=abs(d.z);d*=d;
    float w=abs(fract(r.x+glimmen*(4.+5.*r.y)*(r.z>.5?1.:-1.))*2.-1.);w*=w;w*=w;w*=w;w*=w;w*=w;w*=w;
    w*=smoothstep(.62,.12,length(g-k-.3-.4*r.zw))*(.25+1.6*r.w*r.w);
    vec3 L=(r.y>.5?licht[0]:licht[1])*d.x+(r.z>.5?licht[2]:licht[3])*d.y+licht[4]*d.z+max(licht[5],max(licht[0],licht[1]))*.6+bewegt*1.5;
    b+=(F.rgb*.8+.16*max(F.r,max(F.g,F.b)))*L*w*46.*T.z;
  }
  vec3 G=pow(textureLod(gluehen,vec3(q,nr),0.).rgb,vec3(2.2))*haengt.z*glut.rgb;c+=G;
  // Bei jedem sauberen Wort läuft einmal Licht von unten nach oben durch die Lämpchen
  float x=length((at-vec2(.5,.8))*vec2(1.,1.2))*1.1-glut.w;b+=G*1.1*exp(-x*x*22.);
  // Was sich bewegt, ist nie gesättigtes Rot (WCAG: Rotanteil unter .8)
  b.gb=max(b.gb,vec2(b.r*.13));c+=b;
  vec4 H=saltHaze(uv,t);c=c*H.a+H.rgb;pc_fragColor=vec4(c*a,a);gl_FragDepth=tiefenwert(a>.5?t:wand);
}`, { depthTest: true, depthWrite: true, depthFunc: AlwaysDepth }))
    m.name = 'Deko ' + i; m.renderOrder = -850 + i; m.frustumCulled = false; return m
  })
  schatten.name = 'Deko Schatten'; schatten.renderOrder = -860; schatten.frustumCulled = false
  const meshes = [schatten, ...teile], geladen = new Map(); let da = null, warm = 30

  const textur = (roh, f, n, farbe) => { const t = new CompressedArrayTexture([{ data: roh.subarray(f.ab, f.ab + f.laenge), width: f.breite, height: f.hoehe }], f.breite, f.hoehe, n, RGBA_BPTC_Format, UnsignedByteType); t.minFilter = t.magFilter = LinearFilter; t.generateMipmaps = false; t.colorSpace = farbe ? SRGBColorSpace : NoColorSpace; t.needsUpdate = true; return t }
  /** Holt die Dateien eines Mottos im Voraus. */
  const bereite = motto => {
    if (!motto?.deko) return Promise.resolve(null)
    if (!geladen.has(motto.id)) geladen.set(motto.id, (async () => {
      const O = ordner + motto.id + '/', D = await hole(O + 'deko.json'), roh = await Promise.all(D.teile.map(t => hole(O + t.datei, 'arrayBuffer').then(p=>deko187(p,motiv187['mottos/'+motto.id+'/'+t.datei],licht187))))
      D.teile.forEach((t, i) => { const b = new Uint8Array(roh[i]); t.texturen = FELDER.map(f => textur(b, t.felder[f], t.bilder, f === 'farbe')) }); const s = D.schatten; s.textur = new DataTexture(new Uint8Array(s.werte), 32, 32, RedFormat); s.textur.minFilter = s.textur.magFilter = LinearFilter; s.textur.needsUpdate = true
      return D
    })().catch(e => { geladen.delete(motto.id); throw e }))
    return geladen.get(motto.id)
  }
  const ab = () => { if (!da) return; for (const t of da.D.teile) for (const x of t.texturen) x.dispose(); da.D.schatten.textur.dispose(); geladen.delete(da.motto.id); teile.forEach(m => { for (const f of NAMEN) m.material.uniforms[f].value = leer }); hinten.fleck.value = grau; da = null; for (const m of meshes) m.visible = false }

  /** Hängt die Deko in den Raum d (aus laden.js) oder nimmt sie ab. Im Dunkeln rufen: die Texturen gehen dabei auf die Grafik, eine je Bild. */
  const haenge = async (motto, d) => {
    if (da && da.motto.id === motto?.id && da.raum === d?.id) return; ab(); const D = motto && await bereite(motto); if (!D?.licht[d.id]) return
    for (const t of D.teile) for (const x of t.texturen) { haken.renderer.initTexture(x); await new Promise(f => setTimeout(f, 8)) }
    const L = D.licht[d.id], K = haken.plate.groups.map(g => L[g.name] ?? null); da = { motto, D, raum: d.id, K, ketten: haken.plate.groups.findIndex(g => g.name === 'lichterketten'), tanz: motto.deko.art === 'mond' ? new Mondfahrt(motto.deko) : new Strampeln(), an: 0 }
    teilen.angel.value.fromArray(D.angel); teilen.haengt.value.set(D.mitte[1], D.spanne, D.glut, 0); hinten.kasten.value.fromArray(D.schatten.kasten); hinten.fleck.value = D.schatten.textur
    folge(D).forEach(([j, vorn], i) => { const t = D.teile[j], U = teile[i].material.uniforms; U.vorn.value = vorn; U.kasten.value.fromArray(t.kasten); NAMEN.forEach((f, k) => { U[f].value = t.texturen[k] }) })
  }
  /** Neonplätze, vor denen die Deko hängt, bleiben dunkel oder werden schmaler: ein verdecktes Wort kann man nicht lesen. */
  const plaetze = liste => { const v = da?.motto.deko.verdeckt; if (!v) return liste
    return liste.map(p => { const k = v[p.name]; if (k === undefined) return p; if (k >= 1) return { ...p, lesbar: false }; return { ...p, ecke: k > 0 ? p.ecke.clone().addScaledVector(p.rechts, p.breite * k) : p.ecke, breite: p.breite * (1 - Math.abs(k)) } }) } // positiv: links weg, negativ: rechts weg

  // Ein Bein kommt hinter dem Lametta heraus und tritt nach vorn: erst alles, dann noch einmal, was vor dem Stern steht
  const folge = D => D.teile.length < 2 ? [[0, 0]] : [...D.teile.map((_, i) => [i, 0]), ...D.teile.slice(0, -1).map((_, i) => [i, 1])]
  const naechste = (posen, q) => { let i = 0; while (i < posen.length - 1 && posen[i + 1] <= q) i++; return i < posen.length - 1 && q - posen[i] > posen[i + 1] - q ? i + 1 : i }
  const zeichne = (z, zeit, dt) => {
    if (!da) { if (warm-- === 0) for (const m of meshes) m.visible = false; return } // beim Aufwärmen einmal mitzeichnen, damit später nichts übersetzt wird
    const T = da.tanz, M = lies(), s = z.schlag ?? 0; if (M) T.tick(M, s, dt, zeit)
    for (let r = 0; r < 6; r++) { let a = 0, b = 0, c = 0; for (let g = 0; g < da.K.length; g++) { const k = da.K[g]; if (k) { a += W[3 * g] * k[3 * r]; b += W[3 * g + 1] * k[3 * r + 1]; c += W[3 * g + 2] * k[3 * r + 2] } } teilen.licht.value[r].set(a, b, c) }
    // Die Lämpchen hängen am selben Stecker wie die Lichterketten des Raums: gehen die aus, bleibt nur ein Glimmen
    const k = da.ketten * 3, an = da.ketten < 0 ? .5 : Math.min(1.2, .05 + 1.1 * Math.max(W[k], W[k + 1], W[k + 2])); da.an += (an - da.an) * (1 - Math.exp(-dt / (an < da.an ? .08 : .3))); const f = da.motto.deko.lampen ?? [1, .8, .55], h = da.an * (da.motto.deko.helligkeit ?? .4); teilen.glut.value.set(f[0] * h, f[1] * h, f[2] * h, Math.min(3, (s - T.welle) * .9 - .3))
    teilen.lage.value.set(Math.cos(T.neig), Math.sin(T.neig), 1); teilen.glimmen.value = T.dreh
    const F = da.folge ??= folge(da.D); F.forEach(([j], i) => {
      const t = da.D.teile[j], U = teile[i].material.uniforms; U.rest.value = 0
      if (t.name === 'mond') { const n = t.bilder - t.tanz; if (T.tanzt) U.nr.value = Math.min(t.bilder - 1, n + (Math.floor(T.phase * 8) % 8 + (T.auf ? 8 : 0)) % (t.tanz || 1)); else { const w = da.winkel ??= t.posen.slice(0, n).map(p => p[0]), j = naechste(w, T.w); U.nr.value = j; U.rest.value = (T.w - w[j]) * Math.PI / 180 } }
      else U.nr.value = t.name === 'bein_l' ? naechste(t.posen, T.bein.l.q) : t.name === 'bein_r' ? naechste(t.posen, T.bein.r.q) : 0
    })
    teile.forEach((m, i) => { m.visible = i < F.length }); schatten.visible = true
  }
  return { meshes, bereite, haenge, plaetze, zeichne, get haengt() { return da }, dispose() { ab(); form.dispose(); for (const m of meshes) m.material.dispose(); leer.dispose(); grau.dispose() } }
}
