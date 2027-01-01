// Plus One B. Der Projektor steht exakt in der kalibrierten Kamera des Raums.
// Der Rasterizer zeichnet die Oberflächen in Weltkoordinaten, die Kamera bleibt am Pult.
import * as T from 'three'
import {auspacken} from './netz64.mjs'

const k = new URLSearchParams(globalThis.location?.search)
const grund = k.get('projektion') === 'vergleich'
const schutz = k.get('projektion') === 'maske'
const start = new T.Matrix4()

export {bitlicht as lichtAuspacken} from "./kachel171.mjs"

export async function geometriedaten(ordner,bytes,signal){
  const id=ordner.split('/').at(-1)
  if(grund || id==='gang' || id==='hof')return null
  const b=await bytes(ordner+'/geometrie.bin')
  signal?.throwIfAborted()
  const g=await auspacken(T,b.buffer)
  if(signal?.aborted){g.dispose();signal.throwIfAborted()}
  g.name='Plus One · '+id
  return g
}

const vertex = `
uniform highp mat4 bProjektor;
out highp vec4 bProjektion;
void main(){
  highp vec4 welt=modelMatrix*vec4(position,1.0);
  gl_Position=projectionMatrix*viewMatrix*welt;
  bProjektion=bProjektor*welt;
}`


function teile(m) {
  const u=m.uniforms
  m.uniforms={}
  let n
  try { n=m.clone() } finally { m.uniforms=u }
  n.uniforms={...u}
  return n
}

// Salt mischt die vorberechneten Schichten, bewegten Lichter, den Dunst und
// die Reflexe einmal je Lichtpixel. Die Raumgeometrie empfängt die Mischung
// über die Pultkamera. Der Tiefentest bleibt vollständig am 3D-Netz.
function lichtprogramm(m,genau,veil){
  const n=teile(m)
  n.name='Plus One · Lichtmischung'
  n.depthTest=n.depthWrite=false
  n.fragmentShader=n.fragmentShader.replace(/  float e=-min\(z,saltDepthRange.y\*\.999\);\s*gl_FragDepth=[^;]+;/,'')
  if(!genau && veil)n.fragmentShader=n.fragmentShader.replace('vec3 c=saltPlate(uv);','vec3 c=saltPlateVeiled(ivec2(clamp(uv*vec2(textureSize(saltDepth,0)),vec2(0.),vec2(textureSize(saltDepth,0)-1))));')
  if(n.fragmentShader.includes('gl_FragDepth='))throw Error('Salt-Tiefenpfad')
  return n
}
const empfang=`
uniform highp sampler2D licht;
uniform sampler2D saltGuide;
uniform vec2 bereich;
in highp vec4 bProjektion;
layout(location=0) out highp vec4 pc_fragColor;
void main(){
  highp vec2 uv=bProjektion.xy*(.5/bProjektion.w)+.5;
  ${schutz?`vec2 rg=textureLod(saltGuide,uv,0.).rg;
  float z=min(bereich.y,bereich.x/max(dot(rg,vec2(65280.,255.)/65535.),1.e-6));
  if(bProjektion.w<.96*z-.012)discard;`:''}
  pc_fragColor=textureLod(licht,uv,0.);
}`
const himmel=`
uniform highp sampler2D licht;
in vec2 vUV;
layout(location=0) out highp vec4 pc_fragColor;
void main(){
  pc_fragColor=textureLod(licht,vUV,0.);
}`
export function projektor(b,d) {
  if(grund)return
  const p=b.plate
  let r=b.raumprojektion
  if(!r){
    const far=p.mesh, P={value:start.clone()}
    const lichtfeld=new T.WebGLRenderTarget(p.width,p.height,{
      format:T.RGBFormat,type:T.UnsignedInt101111Type,depthBuffer:false,stencilBuffer:false,
      minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false
    })
    lichtfeld.texture.name='Plus One · Projektionslicht'
    const uniforms={bProjektor:P,licht:{value:lichtfeld.texture},saltGuide:p.uniforms.saltGuide,bereich:p.uniforms.saltDepthRange}
    const m=new T.ShaderMaterial({name:'Plus One · Projektives Raumlicht',uniforms,glslVersion:T.GLSL3,depthFunc:T.LessEqualDepth,vertexShader:vertex,fragmentShader:empfang,
     side:T.DoubleSide,blending:T.NoBlending,toneMapped:false})
    const f=new T.ShaderMaterial({name:'Plus One · Freie Sicht',uniforms,glslVersion:T.GLSL3,depthFunc:T.LessEqualDepth,vertexShader:p._open.vertexShader.replace('vec4(position.xy,0.,1.)','vec4(position.xy,1.,1.)'),fragmentShader:himmel,
      blending:T.NoBlending,toneMapped:false})
    const sammler=new T.Scene(), offen=lichtprogramm(p._open,p._pixels,false)
    const schirm=new T.Mesh(far.geometry,offen)
    schirm.frustumCulled=false
    sammler.add(schirm)
    const netz=new T.Mesh(far.geometry,m)
    netz.name='Plus One · 3D-Projektion'
    netz.frustumCulled=false; netz.renderOrder=-1010
    far.renderOrder=-1000
    const draht=new T.Mesh(far.geometry,new T.MeshBasicMaterial({wireframe:true,color:0x5ca7ac,transparent:true,opacity:.63,depthWrite:false,side:T.DoubleSide,toneMapped:false}))
    draht.name='Plus One · F6 Raumgeometrie'
    draht.renderOrder=-100; draht.frustumCulled=false;draht.visible=false
    b.szene.add(netz,draht)
    r=b.raumprojektion={P,m,f,offen,zu:null,netz,draht,anzeige:{},aktuell:null,
      frame(){
        const an=!!this.aktuell
        this.draht.visible=an && !!globalThis.elise3d?.netz
        if(!an)return
        const veil=!!this.zu&&p.mesh.material===p._veiled
        schirm.material=veil?this.zu:offen
        const gl=b.renderer, vorher=gl.getRenderTarget()
        try {
          if(lichtfeld.width!==p.width||lichtfeld.height!==p.height)lichtfeld.setSize(p.width,p.height)
          gl.setRenderTarget(lichtfeld)
          gl.render(sammler,b.kamera)
        } finally {gl.setRenderTarget(vorher)}
        far.material=f
        if(globalThis.elise3d)globalThis.elise3d.raumDreiecke=this.anzeige.dreiecke
      },
      dispose(){
        b.szene.remove(netz,draht);sammler.remove(schirm)
        draht.material.dispose();m.dispose();f.dispose();offen.dispose();this.zu?.dispose();lichtfeld.dispose()
        far.material=p._open
      }
    }
  }
  r.P.value.multiplyMatrices(b.kamera.projectionMatrix,b.kamera.matrixWorldInverse)
  const g=d.g3
  r.aktuell=g||null
  r.netz.visible=!!g
  r.netz.geometry=r.draht.geometry=g||p.mesh.geometry
  r.offen.defines={...p._open.defines}
  r.offen.needsUpdate=true
  if(p._veiled&&!r.zu)r.zu=lichtprogramm(p._veiled,p._pixels,true)
  p.mesh.material=g?r.f:p._open
  r.anzeige={raum:d.id,dreiecke:g?g.index.count/3:0,punkte:g?.attributes.position.count||0,projektion:!!g}
}
