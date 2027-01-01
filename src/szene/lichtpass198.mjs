// Nur der feste Pultblick. Projektionskoordinate und Rasterpixel stimmen
// überein. Das vollständige Raumnetz schreibt weiterhin die Szenentiefe.
import * as T from 'three'
import {projektor as bisher} from './feinlicht170.mjs'
export {geometriedaten,lichtAuspacken} from './feinlicht170.mjs'

const q=new URLSearchParams(globalThis.location?.search)
const aktiv=q.get('lichtpass198')==='1'&&!q.has('projektion')&&
  (!q.has('feinlicht')||q.get('feinlicht')==='bedarf')
const kennt=Symbol('Lichtpass 198')

// Three r187 sortiert zuerst nach groupOrder, dann nach renderOrder.
// Auch ein spät hinzugefügtes Objekt darf nicht unter dem Licht verschwinden.
function reihenfolge(o,netz,fern){
  if(o!==netz&&o!==fern&&((o.isGroup&&o.renderOrder<0)||(o.material&&o.renderOrder<=-1000)))return false
  const a=o.children
  for(let i=0;i<a.length;i++)if(!reihenfolge(a[i],netz,fern))return false
  return true
}

function raster(t,w,h){
  const v=t?.viewport,d=t?.depthTexture,f=t?.texture
  return t?.isWebGLRenderTarget&&!t.isWebGLCubeRenderTarget&&!t.isXRRenderTarget&&
    t.width===w&&t.height===h&&t.depth===1&&t.samples===0&&t.depthBuffer&&!t.stencilBuffer&&
    t.textures.length===1&&f.type===T.UnsignedInt101111Type&&f.format===T.RGBFormat&&
    f.colorSpace===T.NoColorSpace&&!f.generateMipmaps&&
    !t.scissorTest&&v.x===0&&v.y===0&&v.z===w&&v.w===h&&
    d?.isDepthTexture&&d.type===T.UnsignedIntType&&d.format===T.DepthFormat&&!d.compareFunction
}

function dreieck(g){
  const p=g?.attributes?.position,a=p?.array
  return !g?.index&&p?.itemSize===3&&p.count===3&&g.drawRange.start===0&&g.drawRange.count>=3&&
    a[0]===-1&&a[1]===-1&&a[2]===0&&a[3]===3&&a[4]===-1&&a[5]===0&&a[6]===-1&&a[7]===3&&a[8]===0
}

function geeignet(m){
  return m?.isShaderMaterial&&m.glslVersion===T.GLSL3&&m.visible&&!m.transparent&&m.colorWrite&&
    !m.depthTest&&!m.depthWrite&&!m.stencilWrite&&!m.wireframe&&m.blending===T.NoBlending&&
    m.vertexShader.includes('vUV=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.)')&&
    !/gl_FragDepth|\bdiscard\b/.test(m.fragmentShader)&&m.fragmentShader.includes('c*=saltPlateGain;')
}

function grund(b,r,k,quelle){
  const p=b.plate,fern=p.mesh,n=r.netz,s=b.szene,c=b.kamera,gl=b.renderer,l=b.stage.pass
  if(!r.aktuell||!r.anzeige.projektion||r.aktuell!==n.geometry||!n.geometry.index?.count)return 'ohne Netz'
  if(T.REVISION!=='187'||!gl.isWebGLRenderer||!gl.capabilities.isWebGL2||gl.xr?.isPresenting||
     gl.capabilities.reversedDepthBuffer||gl.capabilities.logarithmicDepthBuffer||
     gl.getRenderTarget()!==null||!gl.autoClearDepth||!gl.autoClearColor||gl.clippingPlanes?.length||
     !gl.sortObjects||b.stage.opaqueSort||s.overrideMaterial||s.background?.isTexture)return 'Renderer'
  if(!l?.packed||l._pipe||l.prepass||l.temporal?.enabled||l.still||l._subrect||
     !raster(l.main,p.width,p.height)||l.view.x!==p.width||l.view.y!==p.height)return 'Raster'
  if(!c.isPerspectiveCamera||c.view?.enabled||c.reversedDepth||c!==p.camera||b.stage.camera!==c||
     b.stage.scene!==s||b.stage.renderer!==gl)return 'Kamera'
  c.updateWorldMatrix(true,false)
  if(!k.vergleich.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).equals(r.P.value))return 'Projektion'
  if(!fern.visible||!n.visible||fern.parent!==s||n.parent!==s||fern.frustumCulled||n.frustumCulled||
     fern.layers.mask!==1||n.layers.mask!==1||!c.layers.test(n.layers)||
     n.renderOrder!==-1010||fern.renderOrder!==-1000||!reihenfolge(s,n,fern))return 'Reihenfolge'
  if(n.material!==r.m&&n.material!==k.tiefe||!r.m.depthWrite||!r.m.depthTest||
     r.m.depthFunc!==T.LessEqualDepth||r.m.side!==T.DoubleSide||r.m.transparent||r.m.wireframe||
     r.m.vertexShader!==k.tiefe.vertexShader||r.m.fragmentShader.includes('discard')||
     !dreieck(fern.geometry)||!geeignet(quelle))return 'Material'
  return ''
}

function einrichten(b,r){
  const frame=r.frame,dispose=r.dispose,p=b.plate
  const tiefe=new T.ShaderMaterial({
    name:'Plus One · Raumtiefe 198',glslVersion:T.GLSL3,
    vertexShader:r.m.vertexShader,uniforms:{bProjektor:r.P},
    fragmentShader:'layout(location=0) out highp vec4 pc_fragColor; void main(){pc_fragColor=vec4(0.);}',
    side:T.DoubleSide,depthTest:true,depthWrite:true,depthFunc:T.LessEqualDepth,
    colorWrite:false,blending:T.NoBlending,toneMapped:false
  })
  const k=r[kennt]={tiefe,vergleich:new T.Matrix4()}
  r.frame=function(){
    // _veiling wählt in plate.render() für jedes Bild neu, vor dieser Funktion.
    const m=p.mesh.material
    const quelle=m===p._open?r.offen:m===p._veiled&&p._veiled?r.zu:null
    const a=this.anzeige.lichtpass198
    a.grund=grund(b,this,k,quelle)
    a.aktiv=!a.grund
    if(!a.aktiv){
      if(this.netz.material===tiefe)this.netz.material=this.m
      return frame.call(this)
    }
    // -1010 schreibt nur Tiefe. -1000 schreibt nur Farbe. Die Schichten
    // reichen durch Gitterlücken bis zur Fernebene, ohne deren Tiefe zu ändern.
    this.netz.material=tiefe
    p.mesh.material=quelle
    this.draht.visible=!!globalThis.elise3d?.netz
    if(globalThis.elise3d)globalThis.elise3d.raumDreiecke=this.anzeige.dreiecke
    a.bilder++
    a.jalousie=quelle===this.zu
  }
  r.dispose=function(){
    this.netz.material=this.m
    tiefe.dispose()
    dispose.call(this)
  }
}

export function projektor(b,d){
  const alt=b.raumprojektion
  if(alt?.[kennt])alt.netz.material=alt.m
  bisher(b,d)
  const r=b.raumprojektion
  if(!aktiv||!r)return
  if(!r[kennt])einrichten(b,r)
  r.anzeige.lichtpass198={aktiv:false,grund:'vor dem ersten Bild',bilder:0,jalousie:false}
}
