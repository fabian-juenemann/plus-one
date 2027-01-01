// Optionaler Messarm. In der Baukopie nur den Alias projektor-b hierher legen.
// Ohne Abfrageparameter laufen alle drei Exporte der vorhandenen Projektion.
import * as T from 'three'
import {projektor as basis} from './projektion.mjs'
export {geometriedaten,lichtAuspacken} from './projektion.mjs'

const q=new URLSearchParams(globalThis.location?.search)
const wahl=q.get('feinlicht')
const aktiv=wahl==='bedarf'||wahl==='direkt'
const direkt=wahl==='direkt'&&!q.has('projektion')
const zustand=Symbol('Feinlicht 170')

// RelightPlate._collect füllt angefangene Vierer- und Zweiergruppen
// mit Gewichten null auf. Die erste Abfrage pro Gruppe steht bereits
// hinter der Schranke. Die anderen bekommen dieselbe bildweite Prüfung.
function begrenze(m){
 const alt=m.fragmentShader
 let rgb=0, grau=0
 const neu=alt.replace(/([cg])\+=salt(Coloured|Grey)Use\[(\d+)\][^;]+;/g,(zeile,ziel,art,nummer)=>{
  const farbe=art==='Coloured'
  if(farbe!==(ziel==='c')||nummer%(farbe?4:2)===0)return zeile
  if(farbe)rgb++;else grau++
  return 'if(salt'+art+'Count>'+nummer+'){'+zeile+'}'
 })
 if(!rgb||!grau)return false
 m.fragmentShader=neu
 m.needsUpdate=true
 return true
}

const raumVS=`
void main(){
 highp vec4 welt=modelMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*viewMatrix*welt;
}`

// Das Dreieck trifft exakt denselben Projektionspixel wie der Lichtpass.
// Deshalb ist keine perspektivische Interpolation des Projektors nötig.
// Auch die Lücken im Raumnetz verwenden die volle Lichtmischung, am Fernplan.
function paar(r,quelle,p){
 const text=quelle.fragmentShader
 const uv='in vec2 vUV;'
 const at='vec2 at=vUV;'
 if(!text.includes(uv)||!text.includes(at)||text.includes('gl_FragDepth'))return null
 const fragmentShader=text
  .replace(uv,'uniform highp vec2 feinPixel;')
  .replace(at,'highp vec2 vUV=gl_FragCoord.xy*feinPixel;\n  '+at)
 const uniforms={...quelle.uniforms,feinPixel:{value:new T.Vector2(1/p.width,1/p.height)}}
 const bau=(name,vertexShader,side)=>new T.ShaderMaterial({
  name:'Plus One · Feinlicht '+name,uniforms,glslVersion:T.GLSL3,
  vertexShader,fragmentShader,defines:{...quelle.defines},side,
  depthTest:true,depthWrite:true,depthFunc:T.LessEqualDepth,
  blending:T.NoBlending,toneMapped:false
 })
 return {netz:bau('Raumnetz',raumVS,T.DoubleSide),fern:bau('freie Sicht',r.f.vertexShader,r.f.side)}
}

function passt(b,r){
 const ziel=b.stage?.pass?.main, p=b.plate, cam=b.kamera
 if(!r.aktuell || !ziel || ziel.width!==p.width || ziel.height!==p.height ||
    ziel.texture.type!==T.UnsignedInt101111Type || ziel.samples>0 ||
    cam.view?.enabled || b.renderer.xr?.isPresenting)return false
 const v=ziel.viewport
 if(v&&(v.x!==0||v.y!==0||v.z!==p.width||v.w!==p.height))return false
 return r[zustand].vergleich.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).equals(r.P.value)
}

function steuern(b,r){
 const p=b.plate
 const vorher=r.frame, aufraeumen=r.dispose
 const s=r[zustand]={vergleich:new T.Matrix4(),quellen:new Map()}
 r.frame=function(){
  // _veiling() setzt das Material auch bei ganz offenen Jalousien
  // vor jedem Bild zurück. Erst hier steht die aktuelle Wahl fest.
  const quelle=r.zu&&p.mesh.material===p._veiled?r.zu:r.offen
  const kandidat=s.quellen.get(quelle)
  if(!kandidat||!passt(b,r)){
   r.netz.material=r.m
   r.anzeige.feinlicht=r.aktuell?'bedarf':'aus'
   return vorher.call(this)
  }
  r.draht.visible=!!globalThis.elise3d?.netz
  kandidat.netz.uniforms.feinPixel.value.set(1/p.width,1/p.height)
  r.netz.material=kandidat.netz
  p.mesh.material=kandidat.fern
  r.anzeige.feinlicht='direkt'
  if(globalThis.elise3d)globalThis.elise3d.raumDreiecke=r.anzeige.dreiecke
 }
 r.dispose=function(){
  r.netz.material=r.m
  for(const k of s.quellen.values()){
   k?.netz.dispose()
   k?.fern.dispose()
  }
  s.quellen.clear()
  return aufraeumen.call(this)
 }
 return s
}

export function projektor(b,d){
 basis(b,d)
 const r=b.raumprojektion
 if(!aktiv||!r)return
 const s=r[zustand]??steuern(b,r)
 for(const m of [r.offen,r.zu]){
  if(!m)continue
  if(!s.quellen.has(m)){
   const ok=begrenze(m)
   s.quellen.set(m,direkt&&ok?paar(r,m,b.plate):null)
  }
  const k=s.quellen.get(m)
  if(!k)continue
  // Die Schalter gelten pro Raum und auch bei Wechseln über den Gang.
  for(const mat of [k.netz,k.fern]){
   mat.defines={...m.defines}
   mat.needsUpdate=true
  }
 }
 if(r.aktuell){
  const k=s.quellen.get(r.offen)
  if(k&&passt(b,r)){
   r.netz.material=k.netz
   b.plate.mesh.material=k.fern
  }
 }
}