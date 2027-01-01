/**
 * Die bewegten Köpfe als Geräte: Man sieht das Gehäuse schwenken und kippen, und die Linse blendet, wenn sie zum Pult zeigt.
 * Ein Bilderbogen (licht/kopf/kopf.png) hält 24 Schwenk- mal 7 Neigewinkel. Kanäle: R Licht von hinten oben, G Linse, B Licht von vorn unten, A Umriss.
 * Alle Köpfe sind ein einziger Zug. Sie stehen im Dunst des Raums und lassen die Tafel frei. Ohne den Bogen stehen vorn die gebauten Geräte.
 *   const k = await kopfbild(buehne.haken); k.setze(strahler, orte, umgebung, dt, tafel); k.weg()
 * Schalter: KOEPFE = false.
 */
import { CustomBlending, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, LinearFilter, Mesh, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, TextureLoader, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three'
import { compileForTarget } from "../../salt/engine/context.js"
import { Standkoepfe } from './standkoepfe.js'
export const KOEPFE = true
const ALT = 12, N = ALT + 6 + 2, u = value => ({ value }), TEMPO = 7 // so schnell schwenkt ein Kopf höchstens, Bogenmaß je Sekunde
const rund = x => x - 2 * Math.PI * Math.round(x / (2 * Math.PI))

/** Schwenk und Neigung für eine Richtung in Blenderachsen (x rechts, y in die Tiefe, z oben), gesehen vom Pult. null1: 1, wenn die Linse bei Schwenk 0 beim Kippen vom Pult weg wandert, sonst -1. */
export function stellung(dx, dy, dh, ort, null1) {
  const l = Math.hypot(dx, dy, dh) || 1, a = Math.atan2(ort[0], ort[1]), c = Math.cos(a), s = Math.sin(a), x = dx * c - dy * s, y = dy * c + dx * s // in das Bild dieses Kopfs gedreht
  return { schwenk: null1 > 0 ? Math.atan2(-x, y) : Math.atan2(x, -y), neig: Math.acos(Math.max(-1, Math.min(1, -dh / l))), zu: -(dx * ort[0] + dy * ort[1] + dh * (ort[2] - 2.05)) / l / Math.hypot(ort[0], ort[1], ort[2] - 2.05) }
}

export async function kopfbild(haken, ordner = 'licht/kopf/') {
  if (!KOEPFE) return null
  let k
  try {
    const a = await fetch(ordner + 'kopf.json')
    if (a.ok) {
      const D = await a.json(), t = await new TextureLoader().loadAsync(ordner + 'kopf.png')
      t.colorSpace = NoColorSpace; t.minFilter = t.magFilter = LinearFilter; t.generateMipmaps = false; t.flipY = false; t.premultiplyAlpha = false; t.needsUpdate = true
      k = new Kopfbild(haken, D, t)
    }
  } catch (e) { console.warn('Kopfbilder fehlen', e.message) }
  k ??= new Standkoepfe(haken)
  const ziel = new WebGLRenderTarget(1, 1)
  try { await compileForTarget(haken.renderer, k.mesh, haken.kamera, haken.szene, ziel) } catch (e) { console.warn('Köpfe nicht vorab übersetzt', e.message) } finally { ziel.dispose() }
  return k
}
class Kopfbild {
  constructor(haken, D, t) {
    this.D = D; this.lage = Array.from({ length: N }, () => ({ s: 0, n: 0, neu: true })); const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('nr', new InstancedBufferAttribute(new Float32Array(N).map((_, i) => i), 1)); g.instanceCount = 0
    this.U = { ...haken.uniforms, bogen: u(t), ort: u(Array.from({ length: N }, () => new Vector3())), stand: u(Array.from({ length: N }, () => new Vector2())), linse: u(Array.from({ length: N }, () => new Vector3())), hinten: u(new Vector3()), vorn: u(new Vector3()), frei: u(new Vector4(-1, -1, -1, -1)), schirm: u(haken.optik?.view ?? new Vector2(haken.breite, haken.hoehe)), mass: u(1) }
    this.mesh = new Mesh(g, new ShaderMaterial({ name: 'Bewegte Köpfe', glslVersion: GLSL3, transparent: true, depthWrite: false, depthTest: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: this.U, vertexShader: `
in float nr;uniform vec3 ort[${N}],linse[${N}];uniform vec2 stand[${N}];uniform float mass;out vec2 at;flat out vec2 st;flat out vec3 glanz;out float meter;
flat out vec3 glas;
void main(){int i=int(nr+.5);vec3 p=ort[i],w=normalize(p-cameraPosition),r=normalize(cross(w,vec3(0.,1.,0.))),o=cross(r,w);at=position.xy*.5+.5;st=stand[i];glanz=linse[i];
 glas=vec3(0.);
 if(st.x<0.){
   p.y=at.y*(p.y-.36*mass);
   p+=r*position.x*.081;
 }else{
   if(st.y<0.){
     at.y=1.-at.y;st.y=-1.-st.y;
     // Projektion des Glases im Bogen mit 16 Grad Blick.
     float pan=st.x*${(2 * Math.PI / D.schwenk).toFixed(7)};
     float kipp=st.y*${(D.schritt * Math.PI / 180).toFixed(7)};
     float quer=sin(kipp)*${D.nullrichtung > 0 ? '1.' : '(-1.)'};
     glas=vec3(.19*vec2(-sin(pan)*quer,-.96126*cos(kipp)-.27564*cos(pan)*quer),1.);
   }
   p+=(r*position.x+o*position.y)*(mass*${(D.meter / 2).toFixed(4)})-w*.45*mass;
 }
 vec4 e=viewMatrix*vec4(p,1.);meter=-e.z;gl_Position=projectionMatrix*e;}`, fragmentShader: `
precision highp float;in vec2 at;flat in vec2 st;flat in vec3 glanz;in float meter;layout(location=0) out highp vec4 pc_fragColor;
flat in vec3 glas;
${haken.glsl.nebel}
uniform sampler2D bogen;uniform vec3 hinten,vorn;uniform vec4 frei;uniform vec2 schirm;
const vec2 F=vec2(${D.schwenk}.,${D.neig}.);
vec4 hol(vec2 f){f.x=mod(f.x,F.x);vec2 q=clamp(vec2(at.x,1.-at.y),${(1 / D.px).toFixed(5)},${(1 - 1 / D.px).toFixed(5)});vec4 c=textureLod(bogen,(f+q)/F,0.);return vec4(c.rgb*c.rgb*c.a,c.a);}
void main(){vec2 uv=gl_FragCoord.xy/schirm;if(uv.x>frei.x&&uv.x<frei.z&&uv.y>frei.y&&uv.y<frei.w)discard;
 if(st.x<0.){
   float k=abs(at.x-.5);
   float rand=smoothstep(.35,.39,k)*(1.-smoothstep(.42,.45,k));
   float ring=step(.94,fract(6.*at.y));
   vec4 luft=saltHaze(uv,meter);
   pc_fragColor=vec4((vorn*.18+hinten*(.13*rand+.07*ring))*luft.a+luft.rgb,1.);
   return;
 }
 vec2 a=floor(st),b=st-a;float o=min(a.y+1.,F.y-1.);vec4 c=mix(mix(hol(a),hol(a+vec2(1.,0.)),b.x),mix(hol(vec2(a.x,o)),hol(vec2(a.x+1.,o)),b.x),b.y);if(c.a<.01)discard;
 vec3 l=c.r*hinten+c.b*vorn+c.g*glanz;
 if(glas.z>.5){
   vec2 p=((at-.5)*${D.meter.toFixed(5)}-glas.xy)/.102;
   float r=length(p);
   float ring=1.-smoothstep(.015,.095,abs(r-.76));
   float reflex=1.-smoothstep(.03,.24,length(p+vec2(.28,.32)));
   float schliff=(.84+.24*cos(24.*r))/(1.+6.*r*r);
   vec3 rand=(c.r*.32+c.b*.15)*(glanz+vec3(.035,.044,.058));
   l=c.r*hinten+c.b*vorn+rand+c.g*glanz*(.10+schliff+.36*ring+.52*reflex);
 }
 vec4 H=saltHaze(uv,meter);pc_fragColor=vec4(l*H.a+H.rgb*c.a,c.a);}` }))
    this.mesh.name = 'Bewegte Köpfe'; this.mesh.frustumCulled = false; this.mesh.renderOrder = -870; this.mesh.visible = false; (this.szene = haken.szene).add(this.mesh)
    // Die Linsen vorn übernehmen erst die geprüfte Farbe.
    this.mesh.onBeforeRender = () => {
      if (!this.vorne) return
      for (let j = 0; j < 6; j++) {
        const h = haken.nahbild?.lampen[j]
        if (h) this.U.linse.value[this.ab + j].copy(h.colour).multiplyScalar(this.lage[this.ab + j].faktor)
      }
    }
  }
  /** @param S zustand.strahler @param orte strahler aus raum.json @param umgebung Licht im Raum als Farbe @param feld Tafel als [x0, y0, x1, y1], Bildanteile von unten links */
  setze(S, orte, umgebung, dt, feld, mass = 1, nah, aktiv) {
    const U = this.U; U.mass.value = mass; const D = this.D, n = Math.min(ALT, orte.length); this.mesh.visible = n > 0 || !!nah; this.mesh.geometry.instanceCount = n + (nah ? 8 : 0); if (feld) U.frei.value.set(...feld)
    this.vorne = !!aktiv
    this.ab = n
    for (let i = 0; i < n; i++) {
      const o = orte[i].ort, h = S[i], L = this.lage[i], q = stellung(h.ziel[0] - o[0], -(h.ziel[2] + o[1]), h.ziel[1] - o[2], o, D.nullrichtung), w = Math.min(TEMPO * dt, 9)
      if (L.neu) { L.s = q.schwenk; L.n = q.neig; L.neu = false } else { const ds = rund(q.schwenk - L.s); L.s += Math.max(-w, Math.min(w, ds)); L.n += Math.max(-w, Math.min(w, q.neig - L.n)) }
      U.ort.value[i].set(o[0], o[2], -o[1]); U.stand.value[i].set(((L.s / (2 * Math.PI) * D.schwenk) % D.schwenk + D.schwenk) % D.schwenk, Math.max(0, Math.min(D.neig - 1.001, L.n * 180 / Math.PI / D.schritt)))
      const hell = Math.max(...h.farbe), k = h.ort || aktiv ? 0 : hell > 1 ? Math.min(1, hell / 500) * (.45 + 1.6 * Math.max(0, q.zu) ** 2 + 9 * Math.max(0, q.zu) ** 8) / hell : 0; U.linse.value[i].fromArray(h.farbe).multiplyScalar(k)
    }
    // Der stehende Bügel ist der hängende von unten.
    // Die Traverse hinter der Kamera liegt außer Sicht.
    if (nah) for (let j = 0; j < 6; j++) {
      const i = n + j, k = nah[j], o = k.ort, p = k.ziel
      const q = stellung(p[0] - o[0], o[2] - p[2], p[1] - o[1], [o[0], -o[2], o[1]], D.nullrichtung)
      const pan = q.schwenk / (2 * Math.PI) * D.schwenk
      const tilt = Math.min(D.neig - 1.001, (Math.PI - q.neig) * 180 / Math.PI / D.schritt)
      U.ort.value[i].fromArray(o)
      U.stand.value[i].set((pan + D.schwenk) % D.schwenk, -1 - tilt)
      U.linse.value[i].set(0, 0, 0)
      this.lage[i].faktor = (.3 + .85 * Math.max(0, q.zu) ** 2) / 280
      if (j === 2 || j === 3) {
        U.ort.value[i + 4].fromArray(o)
        U.stand.value[i + 4].set(-1, 0)
      }
    }
    U.hinten.value.fromArray(umgebung).multiplyScalar(1.6).addScalar(.010); U.vorn.value.fromArray(umgebung).multiplyScalar(.5).addScalar(.004)
  }
  neu() { for (const L of this.lage) L.neu = true }
  weg() { this.szene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.U.bogen.value.dispose() }
}
