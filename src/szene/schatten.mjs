import {suchstand213} from "../einstellungen.js"
const schalter213=new URLSearchParams(suchstand213)
const haut213=schalter213.get('haut213')==='1'
const streifen213=schalter213.get('streifen213')==='1'&&schalter213.get('mittig210')==='1'
const front212 = new URLSearchParams(suchstand213).get('front212')==='1'
const kegelfarbeGL="\n if(nLuft207.y>0.){\n  float z207=min(.5*(a+b),nEnd207.x);\n  float w207=dot(clamp((z207-nNah207)*nStufe207,0.,1.),vec4(1.))+clamp((z207-nEnd207.y)*nEnd207.z,0.,1.);\n  float t207=textureLod(nKarte207,vec3(uv,(w207-.5)*.2),0.).a;\n  k*=t207*(1.+nZug207.w*(1.-t207));\n }\n";
function anschluss207(text,alt,neu){
 if(text.split(alt).length!==2)throw Error('Nebel 207, Anschluss fehlt oder doppelt: '+alt)
 return text.replace(alt,()=>neu)
}
function kegeldunst207(d,m){
 if(!d.nebel207)return
 const V=d.uniforms
 Object.assign(m.uniforms,{nKarte207:V.saltHazeMap,nNah207:V.saltHazeNear,nEnd207:V.saltHazeEnd,nStufe207:V.saltHazeStep,
  nLuft207:d._u.nLuft207,nZug207:d._u.nZug207})
 const marke='uniform vec2 saltHazeGain;',farbe='licht=vec4(saltMoverColour[i].rgb*min(k,3.),1.);'
 m.fragmentShader=anschluss207(anschluss207(m.fragmentShader,marke,marke+
  '\nuniform highp sampler3D nKarte207;\nuniform vec4 nNah207,nEnd207,nStufe207,nLuft207,nZug207;\n'),farbe,kegelfarbeGL+farbe)
}
 
// Er verwendet dieselbe Pose und dieselben Weltachsen wie die Kamerasicht.
import * as T from 'three'
const u=value=>({value})
const RASTER=256, X=4, Y=3
function wechsel(s,a,b){
 if(s.split(a).length!==2)throw Error('Lichtanschluss fehlt: '+a.slice(0,45))
 return s.replace(a,b)
}
// Projektive Tiefe von sechs Zentimetern bis ins Unendliche. Ein Rand zwischen den einzelnen Lichtkarten
// verhindert, dass die weiche Filterung in die Nachbarlampe gerät.
const sicht=`
uniform highp sampler2DShadow eliseTiefe;
uniform float eliseSchatten;
float eliseFrei(int i,vec3 q,float vorne){
 if(q.z<=.06||eliseSchatten<.5)return 1.;
 vec2 f=q.xy/q.z;
 if(dot(f,f)>1.)return 1.;
 vec2 uv=(vec2(i%4,i/4)+.5+.484375*f)/vec2(4.,3.);
 return texture(eliseTiefe,vec3(uv,1.-.06/max(.06,q.z-vorne)));
}
`
function mitSchatten(s){
 if(s.includes(sicht))return s
 const a='vec3 saltMover(int i,'
 const b='*facing*inversesqrt(d2)/(d2+saltMoverPos[i].w)'
 s=wechsel(s,a,sicht+a)
 s=wechsel(s,b,'*eliseFrei(i,q,.028+.0025*q.z)*facing*inversesqrt(d2)/(d2+saltMoverPos[i].w)')
 return s.replace('nahSicht(i,punkt)*saltScreen(', ''+(haut213?'eliseFrei(i,vec3(punkt.xy*.99999,punkt.z),.028+.0025*punkt.z)':'eliseFrei(i,punkt,.028+.0025*punkt.z)')+'*nahSicht(i,punkt)*saltScreen(')
}
function atlasVS(koerper){
 const ende=koerper.indexOf(' vNormal=normalize(')
 if(ende<0 || !koerper.slice(0,ende).includes('void main() {'))throw Error('Vertex für Schatten fehlt')
 return koerper.slice(0,ende)
 .replace('void main() {',`uniform vec4 saltMoverPos[12];
uniform mat3 saltMoverAim[12];
flat out vec2 lichtMitte;flat out float anteil;
void main() {`)+`
 int i=int(aBlick.w+.5);anteil=clamp(4.*fract(aBlick.w),0.,1.);
 vec3 ab=saltMoverAim[i]*(vWelt-saltMoverPos[i].xyz);
 lichtMitte=vec2(i%4,i/4)+.5;
 vec2 p=(lichtMitte*ab.z+.484375*ab.xy)/vec2(4.,3.);
 gl_Position=vec4(2.*p-vec2(ab.z),ab.z-.12,ab.z);
}`
}
const atlasFS=`
flat in vec2 lichtMitte;flat in float anteil;
layout(location=0) out vec4 maske;
void main(){
 vec2 d=(gl_FragCoord.xy/256.-lichtMitte);
 if(dot(d,d)>.244)discard;
 if(anteil<1. && anteil<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
 maske=vec4(0.);
}
`
function bauAtlas(haken,personen,modelle,skelett,vertexShader,status){
 const {renderer:r,lichter:{uniforms:L}}=haken
 const w=X*RASTER,h=Y*RASTER
 const z=new T.DepthTexture(w,h,T.UnsignedIntType)
 z.minFilter=z.magFilter=T.LinearFilter
 z.compareFunction=T.LessEqualCompare
 const karte=new T.WebGLRenderTarget(w,h,{depthTexture:z,format:T.RedFormat,type:T.UnsignedByteType,
  minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,depthBuffer:true,stencilBuffer:false})
 karte.texture.name='B166 · Schatten der Tänzer'
 const uniforms={eliseTiefe:u(z),eliseSchatten:u(0)}
 const szene=new T.Scene(), kamera=new T.Camera()
 const material=new T.ShaderMaterial({name:'B166 · Umrisse',glslVersion:T.GLSL3,vertexShader:atlasVS(vertexShader),
  fragmentShader:atlasFS,uniforms:{...L,uSkelett:u(skelett)},toneMapped:false,side:T.DoubleSide,
  colorWrite:false,depthTest:true,depthWrite:true,blending:T.NoBlending})
 const wand207=new URLSearchParams(suchstand213).get('wand207')==='1'?bauWand207(haken,L,szene,status):null
 const gruppen=[]
 const dyn=n=>new T.InstancedBufferAttribute(new Float32Array(4*n),4).setUsage(T.DynamicDrawUsage)
 const an1814=wahl1814(globalThis.location?.search),an1630=an1814===null&&wahl1630(globalThis.location?.search)
 function leere(ende=false){
  uniforms.eliseSchatten.value=0
  for(const g of gruppen){
   g.mesh.removeFromParent()
   // Nur der Schattenindex und die Instanzdaten gehören diesem Durchgang.
   // Das Hauptnetz behält seine Puffer beim Wechsel der Besetzung.
   if(!ende)for(const name of ['position','aKnochen','aGewicht'])g.geo.deleteAttribute(name)
   g.geo.dispose()
  }
  gruppen.length=0
 }
 function besetzung(){
  wand207?.raum()
  leere()
  for(const [id,m]of modelle)for(const kurz of [false,true]){
   const gaeste=personen.filter(p=>p.id===id&&!!p.leise===kurz)
   if(!gaeste.length)continue
   const geo=new T.InstancedBufferGeometry()
   const attribute=(kurz?m.klein:m).attribute
   for(const name of ['position','aKnochen','aGewicht'])geo.setAttribute(name,attribute[name])
   geo.setIndex(m.indizes[8])
   const puffer1630=an1630?new T.InstancedInterleavedBuffer(new Float32Array(8*gaeste.length*12),8).setUsage(T.DynamicDrawUsage):null
   const platz=puffer1630?new T.InterleavedBufferAttribute(puffer1630,4,0):dyn(gaeste.length*12)
   const blick=puffer1630?new T.InterleavedBufferAttribute(puffer1630,4,4):dyn(gaeste.length*12)
   geo.setAttribute('aPlatz',platz);geo.setAttribute('aBlick',blick)
   geo.instanceCount=0
   const mesh=new T.Mesh(geo,material)
   mesh.frustumCulled=false;mesh.visible=false;szene.add(mesh)
   gruppen.push({gaeste,geo,platz,blick,mesh,puffer1630,bereich1630:puffer1630?{start:0,count:0}:null})
  }
 }
 const weite=new Float32Array(12),rand=new Float32Array(12)
 let initial=false
 function zeichne(){
  const n=L.saltMoverCount.value
  status.lampen=n;status.paare=0;status.dreiecke=0;status.aufrufe=0
  uniforms.eliseSchatten.value=0
  const mitWand207=wand207?.bild(n)
  if(n===0&&initial)return
  for(let i=0;i<n;i++){
   const m=L.saltMoverAim.value[i].elements
   weite[i]=1/Math.hypot(m[0],m[3],m[6])
   rand[i]=Math.hypot(1,weite[i])
  }
  for(const g of gruppen){
   let anzahl=0
   for(const p of g.gaeste){
    const deckung=Math.min(1,p.alpha??1)
    if(p.visible===false||!(deckung>0))continue
    const c=Math.cos(p.dreh),s=-Math.sin(p.dreh),z=p.z+1.12*p.grosse
    // Kapsel um Beine, Rumpf und Arme. Kein Schattendurchgang für eine
    // Figur außerhalb des Kegels. Auch nach oben gestreckte Hände behalten.
    for(let i=0;i<n;i++){
     const a=L.saltMoverPos.value[i],m=L.saltMoverAim.value[i].elements
     const x=p.x-a.x,y=z-a.y,w=-p.y-a.z
     const t=m[2]*x+m[5]*y+m[8]*w
     if(t<-1.5)continue
     const rad=Math.max(0,t)*weite[i]+1.35*p.grosse*rand[i]
     if(x*x+y*y+w*w>t*t+rad*rad)continue
     g.platz.setXYZW(anzahl,p.x,p.z,-p.y,p.nummer-1)
     g.blick.setXYZW(anzahl++,c,s,p.grosse,i+.25*deckung)
    }
   }
   g.mesh.visible=anzahl>0
   g.geo.instanceCount=anzahl
   if(anzahl>0){
    if(g.puffer1630)lade1630(g,anzahl)
    else if(an1814){lade1814(g.platz,anzahl);lade1814(g.blick,anzahl)}
    else g.platz.needsUpdate=g.blick.needsUpdate=true
    status.paare+=anzahl;status.aufrufe++
    status.dreiecke+=anzahl*g.geo.index.count/3
   }
  }
  if(!status.paare&&!mitWand207&&initial)return
  const alt=r.getRenderTarget(),auto=r.autoClear
  try{
   r.setRenderTarget(karte);r.autoClear=false;r.clear(false,true,false)
   if(status.paare||mitWand207)r.render(szene,kamera)
   uniforms.eliseSchatten.value=(status.paare||mitWand207)?1:0
   initial=true
  }finally{r.autoClear=auto;r.setRenderTarget(alt)}
 }
 return {uniforms,besetzung,zeichne,dispose(){
  wand207?.dispose();leere(true);material.dispose();karte.dispose()
 }}
}

// Derselbe Tiefenpuffer wie beim Raum. Der Strahl endet für jedes Pixel an der
// nächsten sichtbaren Oberfläche. Die Lichtkarte sperrt die Luft HINTER einer
// Person auch auf benachbarten Kamerastrahlen. Die Räumeinstellungen bleiben aktiv.
const strahlVS=`
uniform vec4 saltMoverPos[12];
uniform mat3 saltMoverAim[12];
flat out int lampe;
void main(){
 int i=gl_InstanceID;lampe=i;
 mat3 M=saltMoverAim[i];
 vec3 x=vec3(M[0].x,M[1].x,M[2].x);
 vec3 y=vec3(M[0].y,M[1].y,M[2].y);
 vec3 z=vec3(M[0].z,M[1].z,M[2].z);
 vec3 rand=(-position.x*x+position.z*y)*(1.021/dot(x,x));
 vec3 p=saltMoverPos[i].xyz+30.*((.5-position.y)*z+rand);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const strahlFS=`
precision highp sampler3D;
precision highp sampler2DArray;
uniform highp sampler2D saltSoftDepth;
uniform vec4 schutz212;
uniform vec2 saltSoftClip;
uniform vec2 saltSoftPixel;
uniform vec3 saltEye;
uniform mat3 saltRays;
uniform vec4 saltMoverPos[12],saltMoverColour[12],saltMoverShape[12];
uniform mat3 saltMoverAim[12];
uniform sampler2DArray saltGobos;
uniform float saltHazeBegin,saltScreenAt;
uniform vec4 saltScreenBox;
uniform highp sampler3D saltHazeNoise;
uniform vec3 saltHazeDrift;
uniform vec4 saltHazeAir;
uniform vec2 saltHazeGain;
flat in int lampe;
layout(location=0) out highp vec4 licht;
`+sicht+`
float tafel(vec3 o,vec3 p){
 float t=(saltScreenAt-o.z)/(p.z-o.z);
 if(!(t>0.&&t<1.))return 1.;
 vec2 xy=mix(o.xy,p.xy,t);
 vec2 d=max(saltScreenBox.xy-xy,xy-saltScreenBox.zw);
 return smoothstep(-.02,.02,max(d.x,d.y));
}
void main(){
 int i=lampe;
 vec2 uv=gl_FragCoord.xy*saltSoftPixel;
 if(saltMoverPos[i].z> -7.){
   vec2 rand=min(uv-schutz212.xy,schutz212.zw-uv);
   if(rand.x>-.016&&rand.y>-.022)discard;
 }
 float z=texelFetch(saltSoftDepth,ivec2(gl_FragCoord.xy),0).r;
 float ende=(saltSoftClip.x*saltSoftClip.y)/(saltSoftClip.y+(saltSoftClip.x-saltSoftClip.y)*z);
 if(ende<=saltHazeBegin)discard;
 vec3 v=saltRays*vec3(uv*2.-1.,1.);
 vec3 ort=saltMoverPos[i].xyz,o=saltEye-ort;
 mat3 aim=saltMoverAim[i];
 vec3 q=aim*o,w=aim*v;
 // Schnitt der Sichtlinie mit dem positiven Teil des Lichtkegels.
 float A=dot(w.xy,w.xy)-w.z*w.z,B=dot(q.xy,w.xy)-q.z*w.z,C=dot(q.xy,q.xy)-q.z*q.z,D=B*B-A*C;
 if(D<=0.)discard;
 D=sqrt(D);
 float a,b;
 if(abs(A)<1.e-6){
  if(abs(B)<1.e-6)discard;
  a=B<0.?-.5*C/B:0.;b=B<0.?ende:-.5*C/B;
 }else if(A>0.){a=(-B-D)/A;b=(-B+D)/A;if(q.z+w.z*.5*(a+b)<=0.)discard;}
 else if(w.z>0.){a=(-B-D)/A;b=ende;}
 else{a=0.;b=(-B+D)/A;}
 a=max(a,saltHazeBegin);b=min(b,ende);
 if(b<=a||q.z+.5*(a+b)*w.z<.0)discard;
 vec4 iris=saltMoverShape[i];
 float staerke=0.;
 for(int j=0;j<4;j++){
  float t=mix(a,b,(float(j)+.5)*.25);
  vec3 e=q+w*t;
  vec2 g=e.xy/max(e.z,1.e-4);
  float k=smoothstep(0.,iris.x,1.-length(g));
  if(iris.z>=0.)k*=textureLod(saltGobos,vec3(g*.5+.5,iris.z),iris.w+1.5).r;
  staerke+=k*tafel(ort,saltEye+v*t)*eliseFrei(i,e,.0);
 }
 if(staerke<.001)discard;
 float len=length(v),ts=-dot(o,v)/dot(v,v),h=max(.045,length(o+v*ts)),m=clamp(ts,a,b);
 float weg=max(0.,atan(len*(b-ts)/h)-atan(len*(a-ts)/h))/h;
 vec3 p=saltEye+v*(.5*(a+b));
 vec3 l=normalize(o+v*m);
 float g=saltHazeAir.y,d=1.+g*g+2.*g*dot(l,v)/len;
 float phase=saltHazeAir.w/(d*sqrt(d));
 vec3 wolke=p*vec3(.115,.17,.115)+saltHazeDrift;
 float grob=textureLod(saltHazeNoise,wolke,0.).r;
 float fein=textureLod(saltHazeNoise,wolke.zxy*2.7+saltHazeDrift*1.6,0.).r;
 float nebel=max(0.,1.+(grob+.45*fein-.725)*saltHazeAir.z);
 float k=.25*staerke*weg*phase*saltHazeAir.x*nebel*exp(-saltHazeAir.x*len*m)*saltHazeGain.x;
 licht=vec4(saltMoverColour[i].rgb*min(k,3.),1.);
}
`
// Die schmalen Lichtstreifen von Nahbild sind ein eigener Teil der
// Inszenierung. Laufweg, Tafelschutz und Sanft-Stufe bleiben dort. Der
// gleiche Lampenatlas deckt die Streifen ab, einschließlich gehobener Hände.
function streifen(haken,U){
 const m=haken.anfaenge.mesh?.material, n=haken.nahbild?.U
 if(!m || !n)return null
 const {vertexShader:v,fragmentShader:f,uniforms:u}=m
 const e='if(nahAn>.5 && gl_InstanceID>=nahAb){'
 const d='float deckung=nahFrei(q,a)*nahFrei(q,b)*saltScreen(o,nahP);'
 if(!v.includes(e)||!f.includes(d))return null
 m.uniforms={...u,...U}
 m.vertexShader=v.replace(e,'if(gl_InstanceID<nahAb){gl_Position=vec4(2.,2.,2.,1.);return;}\n  '+e)
 m.fragmentShader=f.replace('in vec3 nahP;',sicht+'in vec3 nahP;')
  .replace(d,'float deckung=eliseFrei(lamp,q,0.)*nahFrei(q,a)*nahFrei(q,b)*saltScreen(o,nahP);'+(streifen213?' if(o.y<2.9 && abs(o.x)>5. && o.z< -6.)deckung*=mix(.025,.75,smoothstep(1.36,2.40,nahP.y));':''))
 m.needsUpdate=true
 return {
  zahl(alle){return n.nahAn.value>.5 ? Math.max(0,alle-n.nahAb.value) : 0},
  dispose(){m.uniforms=u;m.vertexShader=v;m.fragmentShader=f;m.needsUpdate=true}
 }
}
function paar193(vertexShader,fragmentShader,an){
 if(an){
  vertexShader=vertexShader
   .replace('flat out int lampe;',`flat out int lampe;
uniform vec3 saltEye;
flat out highp vec4 kern193;`)
   .replace('mat3 M=saltMoverAim[i];',`mat3 M=saltMoverAim[i];
 highp vec3 q193=M*(saltEye-saltMoverPos[i].xyz);
 kern193=vec4(q193,dot(q193.xy,q193.xy)-q193.z*q193.z);`)
  fragmentShader=fragmentShader
   .replace('flat in int lampe;','flat in int lampe;\nflat in highp vec4 kern193;')
   .replace('vec3 q=aim*o,w=aim*v;', 'vec3 q=kern193.xyz,w=aim*v;')
   .replace('C=dot(q.xy,q.xy)-q.z*q.z,D=B*B-A*C;', 'C=kern193.w,D=B*B-A*C;')
 }
 return {vertexShader,fragmentShader}
}
function kegel(haken,U){
 const {dunst:d,anfaenge:a,optik,szene}=haken
 // Die Umgebung kommt weiterhin aus allen fünf Tiefenschichten der Bühne.
 // Die bewegten Kegel werden genau einmal und mit echter Bildtiefe gezeichnet.
 // Ohne weiche Kameratiefe oder beim Volumen der Nebelmaschine bleibt
 // der native Salt-Pass unberührt. Es werden nie zwei Kegelsätze addiert.
 if(!d?._beam?.material||!a||!optik?.softUniforms)return {update(){},dispose(){}}
 const alt=a.on,nah=streifen(haken,U)
 a.on=false
 const feld=d._beam.material,vorher=feld.uniforms
 feld.uniforms={...feld.uniforms,saltMoverCount:u(0)}
 const quelle=new T.ConeGeometry(1,1,18,1,false)
 const geo=new T.InstancedBufferGeometry()
 geo.setIndex(quelle.index);geo.setAttribute('position',quelle.attributes.position)
 geo.instanceCount=0
 const leer212=new Float32Array([-2,-2,-2,-2])
 const feld212={get value(){
   return front212&&haken.nahbild?.nah?.an212?haken.nahbild.U.nahTafel.value:leer212
 }}
 const mat=new T.ShaderMaterial({name:'B166 · Tiefengeprüfte Strahlen',glslVersion:T.GLSL3,
  ...paar193(strahlVS,strahlFS,new URLSearchParams(suchstand213).get('strahl193')==='1'),uniforms:{...d._u,...U,...optik.softUniforms,schutz212:feld212},
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.BackSide,toneMapped:false})
 const mesh=new T.Mesh(geo,mat)
 kegeldunst207(d,mat);mesh.name='B166 · Strahlen im Raum';mesh.frustumCulled=false;mesh.layers.set(30)
 szene.add(mesh)
 return {
  update(n){
   const hinten=nah?.zahl(n)??0
   a.on=hinten>0
   geo.instanceCount=n-hinten
   mesh.visible=geo.instanceCount>0
  },
  dispose(){
   mesh.removeFromParent();geo.dispose();quelle.dispose();mat.dispose()
   feld.uniforms=vorher;nah?.dispose();a.on=alt
  }
 }
}
export function schattenBauen(haken,personen,modelle,skelett,vertexShader){
 const status={lampen:0,paare:0,dreiecke:0,aufrufe:0}
 const atlas=bauAtlas(haken,personen,modelle,skelett,vertexShader,status)
 const wand=haken.plate._lit.material
 const shader=wand.fragmentShader,vorher=wand.uniforms
 wand.fragmentShader=mitSchatten(shader)
 wand.uniforms={...vorher,...atlas.uniforms}
 wand.needsUpdate=true
 const strahlen=kegel(haken,atlas.uniforms)
 return {haken:{...haken,glsl:{...haken.glsl,licht:mitSchatten(haken.glsl.licht)},uniforms:{...haken.uniforms,...atlas.uniforms}},
  status,besetzung:atlas.besetzung,
  zeichne(){atlas.zeichne();strahlen.update(status.lampen)},
  dispose(){strahlen.dispose();atlas.dispose();wand.uniforms=vorher;wand.fragmentShader=shader;wand.needsUpdate=true}}
}
function tuch207(original=false){
 const a=original?170:21,b=original?70:3,m=(a+1)*(b+1)
 const p=new Float32Array(3*m*(original?1:2)),ix=new Uint16Array(original?6*a*b:12*(a*b+a+b))
 const rand=original?0:.006
 let h=0,l=0
 function naht(i,j){
  ix[l++]=i;ix[l++]=j;ix[l++]=i+m
  ix[l++]=j;ix[l++]=j+m;ix[l++]=i+m
 }
 for(let j=0;j<=b;j++){
  const v=j/b,k=.55+.45*(1-v)
  for(let i=0;i<=a;i++){
   const u=i/a,w=u*(1-.10*(1-v))+.10*(1-v)+(i===0?-rand:i===a?rand:0)
   const f=.085*Math.sin(u*27+1.3*Math.sin(v*3+u*4))*k+
    .022*Math.sin(u*51+v*4)*k+.02*Math.sin(v*5+u*3)
   const z=.55+2.81*v+(original?-.06*Math.abs(Math.sin(u*9.4))*v**14:j===0?-rand:j===b?rand:0)
   // Die Stützpunkte verstärken die geglätteten Falten leicht. Beide Hälften
   // begrenzen das Original beidseits der Falte, auch für streifende Strahlen.
   const g=original?f:1.14*f-.045
   p[h++]=1.72+.84*w-.5547*g
   p[h++]=z
   p[h++]=-3.42+.56*w+.832*g
   if(!original){
    p[h+3*m-3]=1.72+.84*w-.5547*(g+.09)
    p[h+3*m-2]=z
    p[h+3*m-1]=-3.42+.56*w+.832*(g+.09)
   }
   if(!i||!j)continue
   const e=(j-1)*(a+1)+i-1
   if(original){
    ix[l++]=e;ix[l++]=e+1;ix[l++]=e+a+2
    ix[l++]=e;ix[l++]=e+a+2;ix[l++]=e+a+1
   }else{
    // Diese Diagonale folgt den Falten deutlich besser.
    ix[l++]=e;ix[l++]=e+a+1;ix[l++]=e+1
    ix[l++]=e+1;ix[l++]=e+a+1;ix[l++]=e+a+2
    ix[l++]=e+m;ix[l++]=e+m+1;ix[l++]=e+m+a+1
    ix[l++]=e+m+1;ix[l++]=e+m+a+2;ix[l++]=e+m+a+1
    if(i===1)naht(e+a+1,e)
    if(i===a)naht(e+1,e+a+2)
    if(j===1)naht(e,e+1)
    if(j===b)naht(e+a+2,e+a+1)
   }
  }
 }
 return {position:p,index:ix}
}
function trifft207(box,o,m){
 const x=box.x-o.x,y=box.y-o.y,z=box.z-o.z
 const r=box.rx,s=box.ry,t=box.rz
 if(m[2]*x+m[5]*y+m[8]*z+Math.abs(m[2])*r+Math.abs(m[5])*s+Math.abs(m[8])*t<.059)return false
 for(let i=0;i<2;++i)for(let f=-1;f<=1;f+=2){
  const a=1.03*m[2]+f*m[i],b=1.03*m[5]+f*m[i+3],c=1.03*m[8]+f*m[i+6]
  if(a*x+b*y+c*z+Math.abs(a)*r+Math.abs(b)*s+Math.abs(c)*t<-.001)return false
 }
 return true
}
function bauWand207(haken,L,szene,status){
 const info=status.wand207={aktiv:false,koepfe:0,dreiecke:0}
 let mesh,geo,mat,koepfe,box
 function baue(){
  const {position,index}=tuch207()
  geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(position,3))
  geo.setIndex(new T.BufferAttribute(index,1))
  koepfe=new T.InstancedBufferAttribute(new Float32Array(12),1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('aLampe207',koepfe)
  geo.instanceCount=0
  geo.computeBoundingBox()
  const {min:a,max:b}=geo.boundingBox
  box={x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,z:(a.z+b.z)*.5,
   rx:(b.x-a.x)*.5,ry:(b.y-a.y)*.5,rz:(b.z-a.z)*.5}
  mat=new T.ShaderMaterial({name:'B166 · Tuchschatten 207',glslVersion:T.GLSL3,
   vertexShader:`
in float aLampe207;
uniform vec4 saltMoverPos[12];
uniform mat3 saltMoverAim[12];
flat out vec2 lichtMitte;
flat out float anteil;
void main(){
 int i=int(aLampe207+.5);
 anteil=1.;
 vec3 ab=saltMoverAim[i]*(position-saltMoverPos[i].xyz);
 lichtMitte=vec2(i%4,i/4)+.5;
 vec2 p=(lichtMitte*ab.z+.484375*ab.xy)/vec2(4.,3.);
 gl_Position=vec4(2.*p-vec2(ab.z),ab.z-.12,ab.z);
}`,
   fragmentShader:atlasFS,uniforms:{saltMoverPos:L.saltMoverPos,saltMoverAim:L.saltMoverAim},
   toneMapped:false,side:T.FrontSide,colorWrite:false,depthTest:true,depthWrite:true,blending:T.NoBlending})
  mesh=new T.Mesh(geo,mat)
  mesh.name='B166 · KissKat Tuchschatten 207'
  mesh.frustumCulled=false;mesh.visible=false
  szene.add(mesh)
 }
 function raum(){
  const d=haken.raum
  info.aktiv=d?.id==='kisskat'&&d.raum?.bilder?.some(b=>b.name==='tuch'&&
   b.ecken?.[0]?.[0]===1.72&&b.ecken[0][1]===3.42&&b.ecken[0][2]===3.36&&
   b.ecken[2]?.[0]===2.56&&b.ecken[2][1]===2.86&&b.ecken[2][2]===.55)===true
  if(info.aktiv&&!mesh)baue()
  if(mesh){mesh.visible=false;geo.instanceCount=0}
  info.koepfe=info.dreiecke=0
 }
 function bild(n){
  if(!info.aktiv)return false
  let k=0
  for(let i=0;i<n;++i){
   if(trifft207(box,L.saltMoverPos.value[i],L.saltMoverAim.value[i].elements))
    koepfe.setX(k++,i)
  }
  info.koepfe=geo.instanceCount=k
  info.dreiecke=k*geo.index.count/3
  mesh.visible=k>0
  if(k>0){
   koepfe.needsUpdate=true
   status.aufrufe++
   status.dreiecke+=info.dreiecke
  }
  return mesh.visible
 }
 function dispose(){
  mesh?.removeFromParent();geo?.dispose();mat?.dispose()
  info.aktiv=false;info.koepfe=info.dreiecke=0
 }
 return {raum,bild,dispose}
}

function wahl1630(suche){
 const a=new URLSearchParams(suche).getAll('kosten1630')
 return a.length===1&&a[0]==='1'
}
function lade1630(g,n){
 const p=g.puffer1630,b=g.bereich1630
 // Three liest erst bei der ersten Verwendung den ganzen Speicher.
 // Pro Folgeversion sind nur 8 Float32-Werte je belegtem Paar lesbar.
 // Derselbe Bereich darf bis zur nächsten Übertragung erneut gesetzt werden.
 b.count=8*n
 p.clearUpdateRanges()
 p.updateRanges.push(b)
 p.needsUpdate=true
}

function wahl1814(suche){
 const p=new URLSearchParams(suche)
 if(!p.has('kosten1814'))return null
 const v=p.getAll('kosten1814')
 return !p.has('kosten1630')&&v.length===1&&v[0]==='1'
}
function lade1814(a,n){
 // Three liest bei der Erstanlage den ganzen Puffer. Ein etwaiger
 // Restbereich oder eine noch nicht gesendete ältere Belegung entfällt.
 if(a.updateRanges.length)a.clearUpdateRanges()
 a.addUpdateRange(0,4*n)
 a.needsUpdate=true
}
