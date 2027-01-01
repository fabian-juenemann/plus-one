import { Bildautomatik } from './aufloesung.js'

const anteil2168=(function wahl2326(suche){
 const p=new URLSearchParams(suche)
 const q=p.getAll('sonnenluft2326').concat(p.getAll('hof2168'))
 return q.length===0||(q.length===1&&q[0]==='1') ? .20 : 0
})(globalThis.location?.search)
function hoflicht2168(b,z,blitz,anteil){
 if(anteil!==.20||blitz||b.raum?.id!=='elise-yard'||
    b.raum.raum?.name!=='elise-yard'||b.dunst?.gust||!(b.dunst?.density>0)||
    z?.bodennebel!==0||!z.licht||!b.plate?.index)return
 const p=b._sonnenGruppe,P=b.plate,D=b.dunst,L=z.licht,W=D.weights
 if(!(p>=0&&P.groups?.[p]?.name==='sonne_hoch'&&P.index('sonne_hoch')===p)||
    !W||!P.weights||W===L||W===P.weights||L.length!==P.weights.length)return
 const i=b._nebelVon?.indexOf(p)
 if(!(i>=0&&D.groups?.[i]?.name==='sonne_hoch'&&3*i+2<W.length))return
 const t=P.index('himmel_tag')
 if(t<0||!(L[t*3]>.35&&L[t*3]<=1.5&&L[3*p]>.10&&L[3*p]<=1.5))return
 // Sonnenhöhe und Tagesanteil aus der Lichtregie, nicht aus dem Bild.
 // Die Rampe erreicht bei voller hoher Sonne den gewählten Höchstwert.
 const x=Math.min(1,(L[3*p]-.10)/.75,(L[t*3]-.35)/.60)
 const f=1-anteil*x*x*(3-2*x)
 const j=3*i
 W[j]*=f
 W[j+1]*=f
 W[j+2]*=f
}
const an1189=(()=>{const w=new URLSearchParams(globalThis.location?.search).getAll('aufwind1189');return w.length===1&&w[0]==='1'})()
function shader1189(s){
 const set=(a,b)=>{
  if(s.split(a).length!==2)throw Error('Aufwind 1189, Salt-Anschluss '+a)
  s=s.replace(a,()=>b)
 }
 // Die Summe ist kumulativ. Nur den weiteren Beitrag der Köpfe in
 // Schicht 2 und 3 abgreifen, vor der Kugel und nach dem festen Licht.
 const kopf='for(int i=0;i<saltMoverCount;i++){\n    vec4 way;\n    float base=saltBeam('
 const kugel='if(saltBallCount>0&&saltHazeGain.y>0.){'
 const paar='vec2(dot(s[2]-s[1],vec3(1.)),dot(s[3]-s[2],vec3(1.)))'
 set(kopf,'vec2 ebenen1189=vec2(0.);\n  if(nAufwind1189>0.)ebenen1189='+paar+';\n  '+kopf)
 set(kugel,'if(nAufwind1189>0.)ebenen1189=max(vec2(0.),'+paar+'-ebenen1189);\n  '+kugel)
 const wolke='float wolke207(vec3 p,float k){'
 set(wolke,'uniform float nAufwind1189;\n'+wolke)
 const start='float l=clamp(q-.044*(9.-v.y),0.,1.);'
 const ende='spur=k<1.5?.12:k<2.5?.68:k<3.5?1.13:.81;'
 // Kamera 1097/1147. Auf dem Weg von der rechten Stiege zur Mitte
 // rollt die fernere Schicht später hoch. Die nächste Phrase spiegelt
 // den Zug entsprechend der schon vorhandenen Seite des Ventilfensters.
 set(start,`if(nAufwind1189>0.){
   if(k<1.5||k>3.5)return 0.;
   float u1189=clamp(q/.42-(k>2.5?.09:0.),0.,1.);
   float achse1189=seite*(.218-.071*u1189)*v.y;
   float schub1189=h-(1.26+1.11*u1189);
   float quer1189=abs(x-achse1189+.32*seite*schub1189)/(.41+.29*u1189);
   kern=1.-smoothstep(.12,1.23,quer1189);
   rad=abs(schub1189)/(.29+.27*u1189);
   spur=(k<2.5?1.05:.76)*(1.-smoothstep(.490,.522,vUV.y));
  }else{
   `+start)
 set(ende,ende+'\n  }')
 const aus='float aus207=exp(-dicke207*weg207);'
 // Die Lampe wird weder neu abgetastet noch hochgeregelt. Die gleiche
 // Streuung bleibt an dunklen Stellen schwarz. Kein Weißzusatz.
 set(aus,`if(nAufwind1189>0.&&dicke207>0.){
    float strahl1189=j==2?ebenen1189.x:ebenen1189.y;
    float anteil1189=clamp(strahl1189/max(.00001,dot(teil207,vec3(1.))),0.,1.);
    dicke207*=1.22+.48*anteil1189;
   }
   `+aus)
 return s
}
const an1153=(function wahl1153(suche){
 const q=new URLSearchParams(suche),s=q.getAll('schulter1153'),k=q.getAll('kstreet878')
 return s.length===1&&s[0]==='1'&&(!k.length||k.length===1&&k[0]==='0')
})(globalThis.location?.search)
function ziel1153(p,h,schlag){
 const b=p?.bogen1153,o=h?.position
 if(!b||!o||!b.anker||b.s==null||!(p.auf>.5)||p.visible===false)return
 const dt=schlag-b.s
 if(!(dt>=0&&dt<=.21))return
 const weg=Math.hypot(b.dx,b.dy,b.dh)
 const t=b.dt>0&&weg>0?Math.min(1,dt/b.dt,.07/weg):0
 const x=b.x+t*b.dx,y=b.h+t*b.dh,z=-b.y-t*b.dy
 const d=Math.hypot(x-o.x,y-o.y,z-o.z)
 if(!(d>2.2&&d<5.4&&x*p.x>0&&Math.abs(x)<1.33&&y>.82&&y<2.12&&z< -2.04&&z> -4.7))return
 const radius=.32+Math.min(.075,weg)
 return {x,y,z,d,winkel:Math.atan2(radius,d)}
}
function paar1153(b,z,H,welle,mitte,anteil){
 if(b?.raum?.id!=='kstreet'||!z.frei218||z.moment!=='groove'||welle!==z.wellenlauf212||
    welle?.art!=='taste'||welle.raum!=='kstreet'||welle.pruefen||!(welle.kraft>0)||
    z.nah||z.ruht||z.handschluss||z.wasserruhe||z.bogen==='handruhe'||z.schlaglicht||
    z.kante||z.blitz!=null||z.blitzBand||z.pixel||z.getragen||z.vier||z.gipfel||
    !(mitte>=0&&mitte<1&&anteil>0&&anteil<=1)||z.zonen212?.length!==4)return
 const G=z.zonen212,S=z.strahler
 if(!S||H?.length<4||G[0]?.length!==2||G[1]?.length!==2||
    G[0][0]!==S[1]||G[0][1]!==S[2]||G[1][0]!==S[0]||G[1][1]!==S[3])return
 const ps=b.menschen?.status?.paar1153
 if(!ps?.[0]||!ps[1]||ps[0]===ps[1]||!(ps[0].x<0&&ps[1].x>0))return
 // Das vordere Paar muss wirklich frei und das zweite vollständig
 // aktiv sein. Die Farben werden vor dessen eigener Dimmung abgenommen.
 for(const i of [1,2]){
   const h=H[i],o=h?.position,c=h?.colour
   if(!o||!c||!(h.angle>0&&o.x*(i===1?-1:1)>.9&&Math.abs(o.z+1.62)<.03&&Math.abs(o.y-4.53)<.03)||
      c.x!==0||c.y!==0||c.z!==0||!S[i]?.farbe?.every(k=>k===0))return
 }
 const l=ziel1153(ps[0],H[1],z.schlag),r=ziel1153(ps[1],H[2],z.schlag)
 if(!l||!r||r.x-l.x<.49)return
 const sanft=z.sanft!==false
 const kraft=anteil*(1-mitte*mitte*(3-2*mitte))
 let pegel=sanft?.72:1.35
 for(let j=0;j<2;j++){
   const h=H[j?3:0],c=h?.colour
   if(!(h?.angle>0&&c&&c.x>=0&&c.y>=0&&c.z>=0&&Number.isFinite(c.x+c.y+c.z)))return
   const max=Math.max(c.x,c.y,c.z),min=Math.min(c.x,c.y,c.z)
   if(!(max>1e-5))return
   const ziel=j?r:l
   pegel=Math.min(pegel,.14*max/(ziel.d*ziel.d))
   // Entferne neutralen Sockel. Für unbunte Quellen die erste
   // Neonpaarung des K-Street-Lichtbuchs, ohne weißen Anteil.
   if(max-min>=max*.18){
     const f=1/(max-min)
     ziel.rgb=[(c.x-min)*f,(c.y-min)*f,(c.z-min)*f]
   }else ziel.rgb=j?[0,.81,1]:[1,0,.46]
 }
 // Erst nach den Prüfungen beide gemeinsam setzen. Die Lampen sind
 // nativ, durchlaufen unverändert FlashGuard, Iris, Schatten und Salt.
 for(let j=0;j<2;j++){
   const h=H[j+1],q=j?r:l,k=kraft*pegel*q.d*q.d
   h.target.set(q.x,q.y,q.z)
   h.angle=q.winkel;h.soft=sanft?.69:.56
   h.gobo=-1;h.roll=0;h.blur=0;h.schein=0
   h.colour.set(k*q.rgb[0],k*q.rgb[1],k*q.rgb[2])
 }
 return true
}
const wahl885=new URLSearchParams(globalThis.location?.search).getAll('agx885')
const tag885=wahl885.length===1&&wahl885[0]==='1'
const an878=new URLSearchParams(globalThis.location?.search).get('kstreet878')==='1'
const wahl865=new URLSearchParams(globalThis.location?.search).getAll('nachtfenster865')
const an865=((werte886)=>werte886.length===0||(werte886.length===1&&werte886[0]==='1'))(wahl865)
const an847=new URLSearchParams(globalThis.location?.search).get('kreuz847')==='1'
import {HDROutput as SaltHDR850} from "../../salt/engine/hdr.js"
async function anschluss850(b, HDR, env=globalThis) {
  const wahl=new URLSearchParams(env.location?.search).getAll('hdr850')
  if(wahl.length!==1||wahl[0]!=='1')return null

  const nein=grund=>({grund, output:null})
  const r=b.renderer, quelle=r.domElement, tafel=quelle.nextElementSibling
  let salt, timer
  try {
    if(!env.isSecureContext)return nein('unsicher')
    if(!env.matchMedia?.('(dynamic-range: high)')?.matches)return nein('display')
    if(!env.navigator?.gpu)return nein('webgpu')
    if(quelle.id!=='raum'||tafel?.id!=='tafel'||!quelle.isConnected)return nein('tafel')
    if(!r.capabilities?.isWebGL2||!r.extensions.has('EXT_color_buffer_float'))return nein('ldr')
    if(r.outputColorSpace!=='srgb'||(r.getContext().drawingBufferColorSpace??'srgb')!=='srgb')return nein('color-space')

    salt=new HDR(r)
    // Ohne bestätigte Konfiguration bleibt der normale LensPass erhalten,
    // einschließlich trimFinal, vereinigtem EASU und Deckanzeige.
    const bereit=await Promise.race([salt.ready,new Promise(resolve=>{
      timer=setTimeout(()=>resolve(null),3000)
    })])
    if(!bereit||salt.reason!=='ready'||b.stage.disposed){
      const grund=bereit===null?'zeitlimit':b.stage.disposed?'disposed':salt.reason
      salt.dispose()
      return nein(grund)
    }

    // Nur den Zusatz über dem Papierweiß abblenden. Die bestehende Salt-
    // Kurve, deren sRGB-Kodierung und der WebGPU-Decoder bleiben unverändert.
    const anker='highp vec3 extra=clamp(linear-1.,0.,65504.);'
    if(salt.glsl.split(anker).length!==2)throw Error('Salt HDR Version')
    const feld=new Float32Array(4)
    const glsl='uniform vec4 tafel850;\n'+salt.glsl.replace(anker,anker+`
      vec2 rand850=max(tafel850.xy-vUV,vUV-tafel850.zw);
      float saal850=smoothstep(.01,.04,max(rand850.x,rand850.y))
        * smoothstep(.245,.29,vUV.y);
      extra*=saal850;`)
    const probe={grund:'sanft', output:null,
      bild(z,feldRaum){
        if(z?.sanft!==false)this.grund='sanft'
        else if(z.schlaglicht||z.blitzBand||z.blitz!=null||z.pixel)this.grund='blitz'
        else if(!Array.isArray(feldRaum)||feldRaum.length!==4||!feldRaum.every(Number.isFinite)||
          feldRaum[0]>=feldRaum[2]||feldRaum[1]>=feldRaum[3])this.grund='tafelfeld'
        else {feld.set(feldRaum);this.grund=null}
      }
    }
    // Die LensPass-Schnittstelle delegiert Darstellung und Ressourcen an
    // das native Salt-Modul. Die Tafel bleibt über beiden Leinwänden.
    probe.output={
      glsl, usesSDRShader:true, uniforms:{...salt.uniforms,tafel850:{value:feld}},
      get reason(){return salt.reason},
      get active(){return salt.active},
      get transportBits(){return salt.transportBits},
      get bytes(){return salt.bytes}
    }
    // Salt 2.3.0 legt im Konstruktor anhand von output.present fest,
    // ob die Linse selbst hochskaliert. Hier erledigt Salt EASU weiterhin
    // den Schritt auf die feste Bühnengröße, WebGPU kopiert danach 1:1.
    probe.binden=lens=>{
      if(!lens.enlarges||lens.output!==probe.output)throw Error('Salt HDR EASU')
      probe.output.present=(renderer,draw,hdr,stage)=>{
        const passt=quelle.isConnected&&quelle.nextElementSibling===salt.canvas&&salt.canvas?.nextElementSibling===tafel
        return salt.present(renderer,draw,hdr&&!probe.grund&&passt,stage)
      }
    }
    b.stage.own(salt)
    return probe
  } catch {
    salt?.dispose()
    return nein('anschluss')
  } finally {clearTimeout(timer)}
}
const an840=new URLSearchParams(globalThis.location?.search).get('schwaden840')==='1'
const an866=new URLSearchParams(globalThis.location?.search).get('nebel866')!=='0'
const an853=new URLSearchParams(globalThis.location?.search).get('licht853')!=='0'
import {suchstand213} from "../../einstellungen.js"
const weich811=new URLSearchParams(suchstand213).get('druck811')==='0'
const an803=new URLSearchParams(suchstand213??'').get('nebeltakt803')!=='0',innen803={"rombus":[1,0.29],"berghall":[1,0.32],"globe":[1,0.22],"kisskat":[3,0.23],"waterbridge":[3,0.2],"housegarden":[3,0.13],"sunrise":[3,0.15]}
function bild610(b,r,breiten){
  const w=b.innen.breite,v=globalThis.visualViewport
  return breiten.includes(w)&&b.innen.hoehe===w*5/8&&
    b.stage.output.x===1920&&b.stage.output.y===1200&&
    r.domElement.width===1920&&r.domElement.height===1200&&r.getPixelRatio()===1&&
    (!v||v.scale===1)&&!globalThis.navigator?.userAgentData?.mobile
}
function glas610(b){
  const d=b.raum
  const l=d?.raum?.pult?.schirme?.filter(s=>/[01]$/.test(s.name))
  return l?.length===2&&l[0].name==='schirm0'&&l[1].name==='schirm1'&&
    JSON.stringify(l[0].ecken)==='[[176.7,911.4],[470.6,909],[448.7,980.6],[140,983.7]]'&&
    JSON.stringify(l[1].ecken)==='[[1449.4,909],[1743.3,911.4],[1780,983.7],[1471.3,980.6]]'
}
import {Mesh as Mesh574,ShaderMaterial as Material574,GLSL3 as GL574} from 'three'
import {toneFunction as toneFunction574} from "../../salt/engine/tone.js"
function deck574(p,lens,r,b){
  const wahl=new URLSearchParams(suchstand213).getAll('display574')
  const aus=new URLSearchParams(suchstand213).getAll('deckklar610')
  const innen=[640,960,1600]
  if([wahl,aus].some(q=>q.length&&(q.length!==1||q[0]!=='1'))||
     globalThis.matchMedia?.('(pointer: coarse)')?.matches||
     !bild610(b,r,innen)||!glas610(b)||!r.capabilities?.isWebGL2||
     !r.toneMapping||(lens.output&&lens.output!==b._hdr850?.output)||typeof lens.addOverlay!=='function'||!p?.mesh)return
  let eintrag,m
  function weg(e){
    eintrag?.remove()
    eintrag=null
    m?.dispose()
    m=null
    if(e)console.warn('Deckanzeige 574',e.message)
  }
  try{
    // Maß und Inhalt des Atlas stammen aus dem montierten Pult.
    const s=p.mesh.material.fragmentShader,ton=toneFunction574(lens.final)
    function teil(a,b){
      const i=s.indexOf(a),j=s.indexOf(b,i+1)
      if(i<0||j<=i||s.lastIndexOf(a)!==i)throw Error('Pultanschluss '+a)
      return s.slice(i,j)
    }
    const schrift=teil('uniform sampler2D schild;','float zufall(float x)')
    const ziffern=teil('uniform vec4 bDeck[2],','void main(){')
    const anzeige=teil('int i=a.y<.5 ? 0 : 1;','c=vec4(g*f.w+uhr,1.);')
    const U={...p.uniforms}
    if(!ton.includes('vec3 saltTone(')||!ton.includes('kinoFarbe('))return
    for(const k of ['timeExposure','grade','lensCurtain','lensFadeColor','blitzSpektrum','blitzPult','kinoAnteil','saltPunch']){
      if(!lens.final.uniforms[k])return
      U[k]=lens.final.uniforms[k]
    }
    m=new Material574({name:'Deckanzeige 574',glslVersion:GL574,depthTest:false,depthWrite:false,uniforms:U,
      vertexShader:`
in vec4 oben,unten,gewicht,art,farbe;
uniform vec2 schirm;
out vec3 q;flat out vec4 a,f;
void main(){
  if(art.x!=3.||art.y<0.||art.y>1.){gl_Position=vec4(3.,3.,0.,1.);return;}
  bool r=position.x>.5,o=position.y<.5;
  vec2 p=o?(r?oben.zw:oben.xy):(r?unten.xy:unten.zw);
  float w=o?(r?gewicht.y:gewicht.x):(r?gewicht.z:gewicht.w);
  q=vec3(position.xy,1.)*w;a=art;f=farbe;
  gl_Position=vec4(p/schirm*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`,
      fragmentShader:`
in vec3 q;flat in vec4 a,f;
layout(location=0) out highp vec4 pc_fragColor;
uniform vec2 schirm,spur;
uniform float timeExposure;
uniform vec4 grade,lensCurtain;
uniform vec3 lensFadeColor;
#ifdef TONE_MAPPING
${ton}
#endif
// Schrift und Zeit kommen aus einem doppelt feinen Blatt, Ziffern sind noch enger.
vec4 lese574(sampler2D t,vec2 p,float lod){
  vec2 h=(p.y>.8&&p.x>.34?vec2(.78,.60):vec2(.5))/vec2(textureSize(t,0));
  vec2 v=vec2(h.x,-h.y);
  return .25*(textureLod(t,p+h,lod)+textureLod(t,p-h,lod)+textureLod(t,p+v,lod)+textureLod(t,p-v,lod));
}
${(schrift+ziffern).replaceAll('textureLod(schild,','lese574(schild,')}
void main(){
#ifndef TONE_MAPPING
  discard;
#else
  vec2 uv=q.xy/q.z;
  // Der schwarze Glasrand bleibt im Raum. Der Zusatz endet innerhalb des ursprünglichen Displays.
  if(any(lessThan(min(uv,1.-uv),vec2(.010,.022))))discard;
  ${anzeige}
  vec3 c=g*f.w+uhr;
  vec2 v=gl_FragCoord.xy/schirm,ab=v-.5;
  c*=vec3(1.+grade.z*.12,1.,1.-grade.z*.12);
  c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,grade.y);
  c=max(vec3(0.),(c-.18)*grade.x+.18);
  c*=timeExposure*(1.-grade.w*smoothstep(.04,.47,dot(ab,ab)));
  c=linearToOutputTexel(vec4(saltTone(c),1.)).rgb;
  c=mix(c,lensFadeColor,lensCurtain.y);
  if(lensCurtain.x>0.)c*=clamp((min(v.y,1.-v.y)-lensCurtain.x)/lensCurtain.z+.5,0.,1.);
  pc_fragColor=vec4(c,1.);
#endif
}`})
    // Nur ein weiteres Material. Die Geometrie und alle Texturen gehören weiter dem Pult.
    const mesh=new Mesh574(p.mesh.geometry,m)
    mesh.name='Deckanzeige 574'
    mesh.frustumCulled=false
    let schirme=b.raum.raum.pult.schirme,passt=true
    eintrag=lens.addOverlay(({screen,camera})=>{
      if(schirme!==b.raum?.raum?.pult?.schirme){schirme=b.raum?.raum?.pult?.schirme;passt=glas610(b)}
      if(lens.output?.active||!passt||!b._frei610||!bild610(b,r,innen)||camera!==b.kamera||
         lens.main.width!==b.innen.breite||lens.main.height!==b.innen.hoehe||
         U.zeitfeld?.value!==0||U.lensCurtain.value.x>0||U.lensCurtain.value.y>0)return
      if(!screen||!m||!p.mesh.visible||!p.mesh.material.visible||!U.zeitfeld||!U.bDeck||
         U.schirm.value.x!==1920||U.schirm.value.y!==1200||!r.toneMapping||
         r.domElement.width!==1920||r.domElement.height!==1200||r.getScissorTest()||
         U.lensCurtain.value.y>=1||!p.geometrie.instanceCount)return
      try{r.render(mesh,camera)}catch(e){weg(e)}
    },null,{warmup:async({screen,camera})=>{
      if(screen&&m)try{await r.compileAsync(mesh,camera)}catch(e){weg(e)}
    }})
    return weg
  }catch(e){weg(e)}
}
import { OneMinusSrcAlphaFactor as blend419 } from 'three'
const sonne212=(function lichtplan212(suche=suchstand213??''){
  const wahl=new URLSearchParams(suche).getAll('sonne212')
  if(wahl.length!==1||wahl[0]!=='1')return ()=>{}
  // Je Reihe: Geräteindex, Ziel x, Tiefe, Radius am Oberkörper. Die letzten drei
  // Werte geben nur bei freien Plätzen den Ort über der Tanzfläche an (x, Höhe, Tiefe).
  const plaene={
    'elise-indoor':{ab:10,hoehe:1.43,pegel:.31,reihen:[
      [[10,-1.23,4.0,1.35,-1.52,3.84,2.38],[11,1.22,4.0,1.35,1.45,3.84,2.38]],
      [[0,-1.68,5.92,1.04],[1,1.35,5.92,1.04]],
      [[3,.57,7.61,1.16]],
      [[6,-1.37,9.85,1.27]]
    ]},
    'elise-yard':{ab:10,hoehe:1.43,pegel:.32,reihen:[
      [[10,-1.36,4.54,1.59,-1.75,4.78,2.5],[11,1.36,4.54,1.59,1.75,4.78,2.5]],
      [[0,-2.61,8.48,1.92],[1,2.11,8.48,1.92]],
      [[3,-1.51,13.07,2.04],[4,2.04,13.07,2.04]],
      [[7,-1.95,18.33,2.39],[8,1.97,18.33,2.39]]
    ]},
    barn:{ab:4,hoehe:1.43,pegel:.245,reihen:[
      [[4,-.92,4.23,1.52,-1.51,3.93,2.27],[5,.93,4.23,1.52,1.51,3.93,2.27]],
      [[6,-.93,6.53,1.13,-1.62,4.12,5.23],[7,.96,6.53,1.13,1.62,4.12,5.23]],
      [[0,-.18,8.31,1.63]],
      [[3,.05,10.13,1.69]]
    ]},
    sunrise:{ab:11,hoehe:1.68,pegel:.32,reihen:[
      [[11,.18,4.06,1.53,.15,3.76,3.10]],
      [[0,-.41,5.65,1.08],[3,1.96,5.65,1.08]],
      [[4,.43,7.23,1.03],[6,2.71,7.23,1.03]],
      [[8,.73,9.01,1.21],[9,2.37,9.01,1.21]]
    ]}
  }
  return function sonne212(b,z,H){
    const a=z.erstereihe208,f=b.pultkopf208,r=b.raum
    if(!a?.fokus||!f||f.raum!==r||a.id!==r.id||!Object.hasOwn(plaene,r.id)||
       z.nah||z.schlaglicht||z.blitz!=null||!(a.kraft>0&&f.kraft>0))return
    const plan=plaene[r.id],wiese=r.id==='barn'
    if(r.strahler.length!==plan.ab||H.length<12)return
    if(!f.kreise212||f.kreise212.quelle!==H){
      const leuchten=plan.reihen.map(reihe=>reihe.map(([i])=>H[i]))
      if(leuchten.some(reihe=>reihe.some(h=>!h?.position||!h.target||!h.colour)))return
      f.kreise212={quelle:H,leuchten}
    }
    const zonen=f.kreise212.leuchten
    const anteil=Math.min(a.kraft,f.kraft)/a.plan.staerke
    for(let i=0;i<zonen.length;i++)for(let j=0;j<zonen[i].length;j++){
      const h=zonen[i][j],platz=plan.reihen[i][j],ort=h.position
      if(platz.length===7){
        ort.set(platz[4],platz[5],-platz[6])
        h.slot=-1
      }
      const tiefe=platz[2]-.10*a.hub
      const x=platz[1]+a.bogen*(i===0?.31:.14)
      const y=plan.hoehe-(wiese?.035*tiefe:0)+.07*a.hub
      h.target.set(x,y,-tiefe)
      const d2=(x-ort.x)**2+(y-ort.y)**2+(tiefe+ort.z)**2
      h.angle=Math.atan(platz[3]/Math.sqrt(d2))
      h.soft=wiese?.80:.55
      h.schein=wiese?.009:r.id==='elise-yard'?.067:.13
      h.blur=0;h.gobo=-1;h.roll=0
      // Die erste Reihe gibt Farbtemperatur und Einblendung vor. Quadratischer
      // Lichtabfall hält den Schwerpunkt auf den Oberkörpern in gleicher Stärke.
      const farben=a.plan.farben,c=farben[(j+i)%farben.length]
      const k=anteil*plan.pegel*Math.min(d2,22)
      h.colour.set(k*c[0],k*c[1],k*c[2])
    }
    z.zonen212=zonen
  }
})()
function stelle208(b,z,H,dt){
  const a=z.erstereihe208,r=b.raum
  if(!a||r.id!==a.id||z.licht?.length!==b.plate.weights.length||z.nah||!(dt>=0&&dt<.5)){
    b.pultkopf208=null
    return
  }
  const p=a.plan,n=p.farben.length,ab=r.strahler.length
  if(ab+n>H.length){b.pultkopf208=null;return}
  // Der bestehende Bühnenlauf hat alle freien Plätze auf Schwarz gesetzt.
  // Nur echte freie Plätze nutzen, ohne die Zuordnung der Geräte im Lichtbuch zu ändern.
  let f=b.pultkopf208
  if(f?.raum!==r)f=b.pultkopf208={raum:r,kraft:0}
  f.kraft+=(a.kraft-f.kraft)*(1-Math.exp(-dt/(z.sanft===false?.42:.72)))
  const kraft=Math.min(a.kraft,f.kraft)
  for(let i=0;i<n;i++){
    const h=H[ab+i],seite=n===1||i===1?1:-1,c=p.farben[i]
    h.position.set(seite*p.seite,p.hoehe,p.z)
    const weg=a.fokus?.58:n===1?.14:.24
    h.target.set(seite*p.ziel+a.bogen*weg,p.schulter+.16*a.hub,-p.tiefe+.34*a.hub)
    h.colour.set(kraft*c[0],kraft*c[1],kraft*c[2])
    h.angle=p.winkel*(a.fokus?(n===1?.70:.665):1)
    h.soft=.5;h.schein=.045;h.slot=-1;h.gobo=-1;h.roll=0;h.blur=0
  }
}
const anRiss216=new URLSearchParams(suchstand213??'').get('riss216')==='1'
function oeffne216(d,z,feld){
 const n=d.nebel207,U=d._u.nRiss216.value,s=z.schlag,e=z.eins216
 const art=n.art
 let q=d.riss216
 if(!n.aktiv||!Number.isFinite(s)){
  d.riss216=null
  U.set(0,0,0,0)
  return
 }
 if(!q||q.raum!==n.raum||s<q.schlag-.02||s-q.schlag>8){
  q=d.riss216={raum:n.raum,eins:null,schlag:null,kick:0,vorher:0,start:null,warte:false,pause:false}
 }
 if(q.schlag===s)return
 U.set(0,0,0,0)
 const k=z.puls?.echt===true?z.puls.kick:0
 const trifft=k>=.055&&k>q.kick+.008
 const voll=q.vorher>(n.sanft?.085:.19)
 q.kick=k;q.schlag=s;q.vorher=n.dichte
 if(!Number.isFinite(e)||s<e||!(z.nebel>0&&z.riss>0&&n.dichte>.002)||d.rest||
    !feld||feld.length!==4||!(feld[2]>feld[0]&&feld[3]>feld[1])){
  q.warte=false;q.start=null
  return
 }
 if(q.eins!==e){
  q.eins=e;q.start=null
  // Nur eine bereits sichtbare Bank an der Eins. Keine nachgeholte
  // Öffnung bei späterem Eintritt oder nach einer reservierten Szene.
  q.warte=voll&&s-e<=.22&&z.moment==='drop'
 }
 if(q.warte){
  if(s-e>2||!voll)q.warte=false
  else if(trifft){
   q.warte=false
   if(q.pause){q.pause=false;return}
   q.pause=true;q.start=s
  }
 }
 if(q.start===null)return
 const dauer=art===1?3:art===2?3.8:2.45
 const t=(s-q.start)/dauer
 if(t<0||t>=1){q.start=null;return}
 const weich=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
 const kraft=weich(t/(n.sanft?.26:.18))*(1-weich((t-.53)/.47))
 const breite=.15+weich(t/.63)*(art===1?1.54:art===2?2.36:1.88)
 const drift=art===1?.37:art===2?-.23:.68
 U.set(kraft*(n.sanft?.69:.85),breite,n.links*drift,art===1?1.74:art===2?2.18:1.94)
 d._u.nFeld216.value.fromArray(feld)
}
import {RGBAFormat as rgba207,HalfFloatType as halb207} from 'three'
const wolkeGL="\nuniform vec4 nLuft207,nZug207;\nfloat wolke207(vec3 p,float k){\n float art=nLuft207.x,d=nLuft207.y,q=nLuft207.z,offen=nLuft207.w;\n float t=nZug207.x,seite=nZug207.y;\n vec3 v=vec3(p.x,-p.z,p.y);\n vec3 drift=art<1.5?vec3(.026*seite,-.018,.023):art<2.5?vec3(.017*seite,-.042,.038):vec3(-.092*seite,-.025,-.016);\n // Periodische Strömung ohne Sprung am Ende der Uhr.\n vec3 ort=v*vec3(.143,.105,.214)-t*(floor(1024.*drift+.5)/1024.);\n float n=textureLod(saltHazeNoise,ort,0.).r-.5;\n float x=v.x+.52*n,h=v.z-.62*n;\n float kern,rad,spur;\n if(art<1.5){\n  // Zwischen den Stäben, mit zweiter, tiefer liegender Zunge.\n  float mitte=seite*(1.85-2.25*q)+.19*(v.y-6.);\n  float a=abs(x-mitte)/(.79+2.55*q);\n  float b=abs(x+mitte+.84)/(.44+1.80*q);\n  kern=max(1.-smoothstep(.15,1.35,a),.78*(1.-smoothstep(.2,1.3,b)));\n  rad=abs(h-(1.14+.92*q+.11*x))/(.54+1.14*q);\n  spur=k<1.5?.24:k<2.5?1.04:k<3.5?1.:.28;\n }else if(art<2.5){\n  // Zwei Düsen hinten am Boden. Erst rollen sie quer, dann unter die Dreiecke.\n  float l=clamp(q-.044*(9.-v.y),0.,1.);\n  float a=abs(x-3.+3.6*l)/(.68+2.75*l);\n  float b=abs(x+3.6-2.34*l)/(.53+2.3*l);\n  kern=max(1.-smoothstep(.14,1.35,a),.94*(1.-smoothstep(.18,1.40,b)));\n  rad=abs(h-(.54+1.94*l+.12*x))/(.42+1.78*l);\n  spur=k<1.5?.12:k<2.5?.68:k<3.5?1.13:.81;\n }else{\n  // Kurzer Querzug aus den beiden Vordächern. Nach hinten versetzt.\n  float vorn=k<2.5?1.:-1.;\n  float l=clamp(q-(vorn<0.?.17:0.),0.,1.);\n  float a=abs(x-seite*vorn*(2.55-3.85*l));\n  kern=1.-smoothstep(.12,1.22,a/(.64+2.44*l));\n  rad=abs(h-(2.22-.39*l-.024*(v.y-7.)))/(.34+1.15*l);\n  spur=k<1.5?.14:k<2.5?1.:k<3.5?.63:0.;\n }\n float roll=(1.-smoothstep(.25,1.24,rad))*kern;\n float luft=roll*(.66+.34*q)*clamp(.87+1.96*n,.18,1.58);\n // Auf der Eins reißt ein schmaler Sichtweg von der Mitte aus auf.\n float r=1.-offen*(art<1.5?.62:art<2.5?.29:.83)*(1.-smoothstep(.21,1.9,abs(x)));\n return d*spur*luft*r;\n}\n",wegGL="\n float t207[5];\n for(int j=0;j<5;j++)t207[j]=1.;\n if(nLuft207.y>0.){\n  float T207=1.;\n  vec3 roh207=s[0],licht207=s[0];\n  for(int j=1;j<5;j++){\n   float von207=saltHazeFar[j-1],bis207=min(saltHazeFar[j],nLuft207.x<1.5?12.4:nLuft207.x<2.5?13.4:16.);\n   vec3 teil207=max(vec3(0.),s[j]-roh207);\n   roh207=s[j];\n   float weg207=max(0.,bis207-von207)*len;\n   float dicke207=weg207>0.?wolke207(saltEye+v*(.5*(von207+bis207)),float(j)):0.;\n   float aus207=exp(-dicke207*weg207);\n   // Schichtweise lokale Rückstreuung, gemeinsam begrenzte Farbkanäle.\n   // Eine dunkle oder abgeschaltete Lampe bleibt dunkel.\n   vec3 quelle207=teil207/max(.022,air*len*(saltHazeFar[j]-von207));\n   float spitze207=max(max(quelle207.r,quelle207.g),quelle207.b);\n   quelle207*=nZug207.z/(nZug207.z+spitze207);\n   licht207+=T207*(teil207*(.5+.5*aus207)+quelle207*(1.-aus207));\n   T207*=aus207;\n   s[j]=licht207;t207[j]=T207;\n  }\n }\n";
function anschluss207(text,alt,neu){
 if(text.split(alt).length!==2)throw Error('Nebel 207, Anschluss fehlt oder doppelt: '+alt)
 return text.replace(alt,()=>neu)
}
function atem207(n,raum,z,dt,ruht){
 const profil803=an803&&Object.hasOwn(innen803,raum)?innen803[raum]:null
 const art=raum==='trezor'?1:raum==='elise-indoor'?2:raum==='kstreet'?3:profil803?.[0]??0
 const m=z.moment,s=z.schlag,sanft=z.sanft!==false
 const start=n.raum!==raum||s<n.schlag-.02||s-n.schlag>8
 if(start)Object.assign(n,{raum,art,aktiv:!!art,moment:null,schlag:null,sanft,stoss:0,dichte:0,riss:0,sekunden:0,phase:0,fluss:0,alter:0,links:1,sperre:false,dick:0})
 if(!art||!Number.isFinite(s)||!m)return
 // Keine Wanduhr. Ein angehaltener Schlag bewegt auch die Luft nicht.
 if(n.schlag===s)return
 const d=Math.min(.1,Math.max(0,dt||0))
 const frisch=n.moment!==m,vorher=n.moment
 const vor866=n.schlag
 const dabei866=an866&&an803&&(raum==='elise-indoor'||raum==='trezor'||raum==='kstreet')
 if(dabei866&&(start||frisch))n.zug866=false
 n.schlag=s;n.moment=m;n.sanft=sanft
 n.alter=frisch?0:n.alter+d
 n.fluss=(n.fluss+d*(sanft?.69:1))%1024
 const a=n.alter,masch=Math.min(1,Math.max(0,z.maschine||0)),f=Math.min(1,Math.max(0,z.fortschritt||0))
 const riss=Math.min(1,Math.max(0,z.riss||0))
 n.riss+=(riss-n.riss)*(1-Math.exp(-d/(sanft?.85:.39)))
 const aufbauen=m==='aufbau'||m==='halt'
 let ziel=0
 if(m==='ankommen')ziel=masch*(art===1?.79:art===2?.90:.63)
 else if(m==='break'){
  // Im Keller kriecht es durch die Stäbe, in Elise wird die Treppe frei.
  ziel=masch>=.72?masch*.65:art===2?0:a<3.1?masch*(art===1?.9:.55):0
 }else if(m==='aufbau'){
  const x=Math.min(1,Math.max(0,(f-(art===2?.35:art===1?.53:.59))/(art===2?.52:art===1?.37:.36)))
  ziel=masch*(.13+.87*x*x*(3-2*x))
 }else if(m==='halt')ziel=a<3.4?masch:0
 else if(m==='drop'){
  // Auf der Landung bleibt die Rückwand in Elise länger zu. Der Gang zieht auf.
  const halte=art===2?(z.gipfel?2.45:1.55):art===1?.76:.36
  ziel=a<halte&&riss>0?(art===2?.96:art===1?.84:.68):masch>.38?.65*masch:0
 }else if(m==='rollen'||m==='groove'||m==='klein'){
  ziel=masch*(art===2?.97:art===1?.84:.72)
  if(an803&&raum!=='kstreet'&&m!=='klein'&&masch===0&&z.takt803>=32&&
     (z.takt803-32)%192<4)ziel=art===2?.44:.38
 }
 if(profil803&&!(z.takt803>=0&&Number.isFinite(z.takt803)))ziel=0
 if(dabei866)ziel=zug866(n,z,vor866,ruht,ziel)
 if(z.getragen||ruht||!(z.nebel>0))ziel=0
 if(ziel>0&&n.dichte===0&&n.stoss===0){
  n.sekunden=0;n.links=(Math.floor(s/64)+(z.nummer||0))%2?-1:1
 }
 if(frisch&&m==='aufbau'&&vorher==='break'&&n.dichte<.03)n.sekunden=0
 if(ziel>0||n.dichte>0)n.sekunden+=d
 // Auch ein hängendes Ventil soll den Raum wieder freigeben.
 n.dick=ziel>.72?n.dick+d:0
 if(n.dick>4.5&&m==='aufbau')n.sperre=true
 if(n.sperre&&masch<=.05)n.sperre=false
 if(n.sekunden>7&&m!=='drop'&&!aufbauen)n.sperre=true
 if((frisch&&aufbauen)||m==='drop')n.sperre=false
 if(n.sperre)ziel=0
 n.stoss=ziel
 const haben=ziel*(sanft?.43:1)
 const auf=art===1?.48:art===2?.84:.53
 const ab=art===1?.78:art===2?1.06:.60
 const t=(haben>n.dichte?auf:ab/(1+.43*n.riss))*(sanft?1.44:1)
 n.dichte+=(haben-n.dichte)*(1-Math.exp(-d/t))
 if(!ziel&&n.dichte<.002){n.dichte=0;n.sekunden=0}
 const q=Math.min(1,n.sekunden/(art===1?2.45:art===2?3.7:2.05))
 n.phase=q*q*(3-2*q)
}
function feld207(d){
 if(d.nebel207||!d._beam?.material||!d.map||d.map.target.depth!==5)throw Error('Nebel 207 benötigt das einfache Salt-Feld')
 const n=d.nebel207={raum:null,aktiv:false},klar=d.map,licht=d._beam.material
 const u=d._u,vektor=()=>({value:d.uniforms.saltHazeEnd.value.clone().set(0,0,0,0)})
 u.nLuft207=vektor();u.nZug207=vektor()
 // Das Leuchten im Raum und an den Gästen bleibt ein gemeinsamer, trilinearer Abruf.
 const ort='textureLod(saltHazeMap,vec3(uv,(w-.5)*0.200000),0.)'
 d.glsl=anschluss207(d.glsl,'return saltOnGround(vec4('+ort+'.rgb*min(w,1.),exp(',
  'vec4 t207='+ort+';return saltOnGround(vec4(t207.rgb*min(w,1.),t207.a*exp(')
 const aus=Array.from({length:5},(_,k)=>'o'+k+'=vec4(s['+k+'],1.);').join('')
 const neu=Array.from({length:5},(_,k)=>'o'+k+'=vec4(s['+k+'],t207['+k+']);').join('')
 licht.fragmentShader=anschluss207(anschluss207(licht.fragmentShader,'void main(){',wolkeGL+'\nvoid main(){'),aus,wegGL+neu)
 if(anRiss216){
  u.nRiss216=vektor();u.nFeld216=vektor()
  licht.fragmentShader=anschluss207(licht.fragmentShader,'uniform vec4 nLuft207,nZug207;',
    'uniform vec4 nLuft207,nZug207,nRiss216,nFeld216;')
  licht.fragmentShader=anschluss207(licht.fragmentShader,'return d*spur*luft*r;',
    "\n if(nRiss216.x>0.){\n  // Die Tafel und ein Rand für die trilineare Filterung bleiben unberührt.\n  vec2 abstand216=max(nFeld216.xy-vUV,vUV-nFeld216.zw);\n  float frei216=smoothstep(.013,.052,max(abstand216.x,abstand216.y));\n  // Die vordere Mitte gibt zuerst nach. Die Kante folgt der Strömung\n  // der aktuellen 3D-Probe und dem Wind des jeweiligen Raumes.\n  float tiefe216=clamp((v.y-2.)*.10,0.,1.);\n  float weg216=x-nRiss216.z*(tiefe216-.4)-.29*n;\n  float radius216=nRiss216.y-.48*tiefe216-.16*abs(h-nRiss216.w);\n  float zug216=1.-smoothstep(radius216-.28,radius216+.42,abs(weg216));\n  r*=1.-nRiss216.x*frei216*zug216;\n }\n"+'return d*spur*luft*r;')
 }
 if(an1189&&an840&&an803&&an866){
  u.nAufwind1189={value:0}
  licht.fragmentShader=shader1189(licht.fragmentShader)
 }
 let bank=null
 const opfer=()=>{d.map=klar;d.uniforms.saltHazeMap.value=klar.texture;bank?.dispose();bank=null}
 const ende=d.dispose.bind(d),bytes=d.bytes
 d.dispose=()=>{opfer();ende()}
 Object.defineProperty(d,'bytes',{get:()=>bytes+(bank?8*5*klar.width*klar.height:0)})
 d.ziehe207=(raum,z,dt,warm)=>{
  atem207(n,raum,z,dt,d.rest)
   schub409(n,z,dt,d.rest)
  if(n.aktiv&&!bank){
   bank=new klar.constructor('Salt haze 207',klar.width,klar.height)
   for(const t of [bank.texture,...bank.carrier.textures]){t.format=rgba207;t.type=halb207}
  }
  if(!n.aktiv&&bank)opfer()
  // Auch ohne Wolke exakt das bisherige gepackte Bild. Beide Varianten
  // werden in der bereits vorhandenen Aufwärmfolge abwechselnd gebunden.
  const zug840=an840&&an803&&an866&&seite840(n,raum,z,d.rest)
  const an=n.aktiv&&n.dichte>0||zug840
  d.map=an||n.aktiv&&warm?bank:klar
  d.uniforms.saltHazeMap.value=d.map.texture
  const druck=an803&&Object.hasOwn(innen803,raum)?innen803[raum][1]:n.art===1?.49:n.art===2?.44+.17*(n.plus409||0):.31
  u.nLuft207.value.set(n.art||0,an?druck*n.dichte:0,n.phase||0,n.riss||0)
  u.nZug207.value.set(n.fluss||0,n.links||1,n.sanft?.085:n.art===1?.145:.21,n.sanft?1.:2.04)
  if(u.nAufwind1189)u.nAufwind1189.value=zug840&&raum==='elise-indoor'&&n.art===2?1:0
  if(zug840){
    const q=n.fenster840
    // Kleinere Ausbreitung in wolke207. Begrenzte lokale Rückstreuung,
    // keine zusätzliche Verstärkung der Strahler vor dem Nebel.
    u.nLuft207.value.set(n.art,druck*q.druck,q.phase,n.riss||0)
    u.nZug207.value.set(n.fluss||0,q.seite,(n.sanft?.085:n.art===1?.145:.21)*(u.nAufwind1189?.value ? .94 : .58),1)
  }
 }
}
import * as T207 from 'three'
const raumFlaechen207=function raumFlaechen207(T,b,d,basis){
 const q=new URLSearchParams(suchstand213??'')
 const marke=Symbol.for('plus-one.raumflaechen207')
 b.raumprojektion?.[marke]?.()
 basis(b,d)
 if(q.get('basis213')!=='1'&&!q.has('flaechen207')&&['barn','elise-indoor','elise-yard','kisskat','housegarden'].includes(d.id))q.set('flaechen207','1')
 if(q.getAll('flaechen207').length!==1||q.get('flaechen207')!=='1'||!d.g3||!b.raumprojektion)return
 const g=d.g3,r=b.raumprojektion,p=b.plate,gl=b.renderer,c=b.kamera,netz=r.netz,fern=p.mesh
 const vorher=g.index.count/3
 const info=r.anzeige.flaechen207=g.userData.flaechen207={
  raum:d.id,vorher,nachher:vorher,projektionsdreieck:1,aktiv:false,grund:'Vorbereitung',
  aufnahmen:0,kopien:0,bytes:0,breite:0,hoehe:0,tiefenkopien:0,fehler:null}
 if(q.has('projektion')||q.get('lichtpass198')==='1'||q.has('kanal178')||
    q.has('feinlicht')&&q.get('feinlicht')!=='bedarf'){
  info.grund='anderer Projektionsweg';return
 }
 if(T.REVISION!=='187'||!gl.capabilities?.isWebGL2||!gl.extensions?.has('EXT_color_buffer_float')||
    gl.capabilities.reversedDepthBuffer||gl.capabilities.logarithmicDepthBuffer||
    !gl.properties?.get||!r.m?.isShaderMaterial||!r.f?.isShaderMaterial||
    !r.m.fragmentShader.includes('pc_fragColor=textureLod(licht,uv,0.);')||
    !r.f.fragmentShader.includes('pc_fragColor=textureLod(licht,vUV,0.);')||
    /discard|gl_FragDepth/.test(r.m.fragmentShader+r.f.fragmentShader)){
  info.grund='Renderer oder Projektionsshader';return
 }
 const frame=r.frame,ende=r.dispose,blick=r.P.value.clone(),test=new T.Matrix4(),eins=new T.Matrix4()
 const szene=new T.Scene(),index=g.index,position=g.attributes.position
 const iv=index.version,pv=position.version
 // Unveränderte Vertexshader und identische perspektivische Interpolation wie im Basisraum.
 function abbild(o,m,k){
  const quelle=new T.ShaderMaterial({
   name:'Raum 207 · Projektion '+k,glslVersion:T.GLSL3,vertexShader:m.vertexShader,
   fragmentShader:m.fragmentShader.replace('pc_fragColor=textureLod(licht,'+k+',0.);','pc_fragColor=vec4('+k+',0.,1.);'),
   uniforms:m.uniforms,side:m.side,depthTest:true,depthWrite:true,depthFunc:T.LessEqualDepth,
   blending:T.NoBlending,toneMapped:false})
  const obj=new T.Mesh(o.geometry,quelle)
  obj.renderOrder=o.renderOrder;obj.frustumCulled=false
  szene.add(obj)
  return obj
 }
 const fest=abbild(netz,r.m,'uv'),frei=abbild(fern,r.f,'vUV')
 const lesen=new T.ShaderMaterial({
  name:'Raum 207 · eine Projektionsfläche',glslVersion:T.GLSL3,vertexShader:r.f.vertexShader,
  uniforms:{licht:r.m.uniforms.licht,ort:{value:null},tiefe:{value:null},ersatz:{value:false}},
  depthFunc:T.LessEqualDepth,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
  fragmentShader:`
uniform highp sampler2D licht,ort,tiefe;
uniform bool ersatz;
layout(location=0) out highp vec4 pc_fragColor;
void main(){
 ivec2 pixel=ivec2(gl_FragCoord.xy);
 highp vec2 uv=texelFetch(ort,pixel,0).rg;
 gl_FragDepth=ersatz?texelFetch(tiefe,pixel,0).r:1.;
 pc_fragColor=textureLod(licht,uv,0.);
}`
 })
 let feld=null,haupt=null,verloren=false,erst=true,aus=false
 function weg(){
  lesen.uniforms.ort.value=lesen.uniforms.tiefe.value=null
  feld?.dispose();feld=null;haupt=null;info.bytes=0;erst=true
 }
 function normal(){
  if(fern.material===lesen)fern.material=r.f
  if(info.aktiv)netz.visible=true
  info.aktiv=false;info.nachher=vorher
 }
 function sperre(grund){
  info.fehler=grund
  console.error('Flächen 207 · '+grund)
 }
 // Kopie der Tiefenbits statt eines erneuten Quantisierens im Fragmentshader.
 // Nur READ_FRAMEBUFFER binden. DRAW_FRAMEBUFFER und die Three-Zustandsverwaltung bleiben unberührt.
 lesen.onBeforeRender=function(renderer,scene,camera,geometry,obj){
  const ctx=renderer.getContext()
  let ok=false
  try{
   if(renderer!==gl||scene!==b.szene||camera!==c||obj!==fern||geometry!==frei.geometry||
      renderer.getRenderTarget()!==haupt||!feld)throw Error('unerwarteter Zeichendurchgang')
   const quelle=renderer.properties.get(feld).__webglFramebuffer
   const ziel=renderer.properties.get(haupt).__webglFramebuffer
   if(!quelle||!ziel||quelle===ziel)throw Error('Framebuffer fehlt')
   const alt=ctx.getParameter(ctx.READ_FRAMEBUFFER_BINDING)
   try{
    ctx.bindFramebuffer(ctx.READ_FRAMEBUFFER,quelle)
    if(erst){
     if(ctx.getParameter(ctx.DRAW_FRAMEBUFFER_BINDING)!==ziel||ctx.isEnabled(ctx.SCISSOR_TEST))throw Error('Rasterziel')
     for(const punkt of [ctx.READ_FRAMEBUFFER,ctx.DRAW_FRAMEBUFFER]){
      if(ctx.checkFramebufferStatus(punkt)!==ctx.FRAMEBUFFER_COMPLETE||
         ctx.getFramebufferAttachmentParameter(punkt,ctx.DEPTH_ATTACHMENT,ctx.FRAMEBUFFER_ATTACHMENT_DEPTH_SIZE)!==24)
       throw Error('D24 fehlt')
     }
    }
    const w=feld.width,h=feld.height
    ctx.blitFramebuffer(0,0,w,h,0,0,w,h,ctx.DEPTH_BUFFER_BIT,ctx.NEAREST)
    if(erst){
     const n=ctx.getError()
     if(n!==ctx.NO_ERROR)throw Error('GL '+n)
     erst=false
    }
    ok=true;info.tiefenkopien++
   }finally{ctx.bindFramebuffer(ctx.READ_FRAMEBUFFER,alt)}
  }catch(e){if(!verloren)sperre(e.message)}
  // Bei einer fehlgeschlagenen Erstübertragung bleibt die gespeicherte Tiefe
  // für dieses eine Bild verfügbar. Ab dem nächsten Bild übernimmt das Originalnetz.
  lesen.depthTest=lesen.depthWrite=lesen.uniforms.ersatz.value=!ok
 }
 function reihenfolge(o){
  if(o!==netz&&o!==fern&&(o.isGroup&&o.renderOrder<0||o.material&&o.renderOrder<=-1000))return false
  for(const kind of o.children)if(!reihenfolge(kind))return false
  return true
 }
 function grund(l,z){
  if(verloren||info.fehler)return info.fehler||'Kontext'
  if(!z?.isWebGLRenderTarget||z.isWebGLCubeRenderTarget||z.isXRRenderTarget||z.samples!==0||
     z.depth!==1||!z.depthBuffer||z.stencilBuffer||z.scissorTest||z.textures.length!==1||
     !z.depthTexture?.isDepthTexture||z.depthTexture.type!==T.UnsignedIntType||
     z.depthTexture.format!==T.DepthFormat||z.depthTexture.compareFunction||
     z.width!==p.width||z.height!==p.height||l.view.x!==z.width||l.view.y!==z.height||
     z.viewport.x||z.viewport.y||z.viewport.z!==z.width||z.viewport.w!==z.height||
     l.prepass||l.temporal?.enabled||l.still||l._pipe||l._subrect)return 'Raster'
  if(gl.xr?.isPresenting||gl.clippingPlanes?.length||gl.getRenderTarget()!==null||!gl.autoClearDepth||
     !gl.sortObjects||b.stage.opaqueSort||b.szene.overrideMaterial||b.szene.background?.isTexture||
     !c.isPerspectiveCamera||c.view?.enabled||c.reversedDepth||c!==p.camera||c!==b.kamera||
     b.stage.camera!==c||b.stage.renderer!==gl||b.stage.scene!==b.szene)return 'Kamera'
  if(g!==r.aktuell||!r.anzeige.projektion||netz.geometry!==g||g.index!==index||position!==g.attributes.position||
     index.version!==iv||position.version!==pv||g.groups.length||g.drawRange.start!==0||g.drawRange.count<index.count||
     fern.geometry!==frei.geometry||fern.geometry.index||fern.geometry.attributes.position.count!==3||
     netz.material!==r.m||fern.material!==r.f||netz.parent!==b.szene||fern.parent!==b.szene||
     !netz.visible||!fern.visible||netz.renderOrder!==-1010||fern.renderOrder!==-1000||
     !c.layers.test(netz.layers)||!c.layers.test(fern.layers)||!reihenfolge(b.szene))return 'Raumnetz'
  for(const m of [r.m,r.f])if(m.transparent||!m.visible||m.wireframe||!m.depthWrite||!m.depthTest||
     m.depthFunc!==T.LessEqualDepth||m.stencilWrite||m.blending!==T.NoBlending)return 'Material'
  c.updateWorldMatrix(true,false);netz.updateWorldMatrix(true,false)
  if(!blick.equals(r.P.value)||!test.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).equals(blick)||
     !netz.matrixWorld.equals(eins))return 'Bewegung'
  return ''
 }
 function aufnehmen(z){
  const w=z.width,h=z.height,depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType)
  depthTexture.minFilter=depthTexture.magFilter=T.NearestFilter
  feld=new T.WebGLRenderTarget(w,h,{depthTexture,depthBuffer:true,stencilBuffer:false,
   format:T.RGFormat,type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false})
  feld.texture.name='Raum 207 · Projektionskoordinaten'
  const alt=gl.getRenderTarget(),auto=gl.autoClear,ctx=gl.getContext()
  try{
   gl.setRenderTarget(feld)
   if(ctx.checkFramebufferStatus(ctx.FRAMEBUFFER)!==ctx.FRAMEBUFFER_COMPLETE)throw Error('RG32F und Tiefe nicht verfügbar')
   gl.autoClear=false
   gl.clear(false,true,false)
   gl.render(szene,c)
   const n=ctx.getError()
   if(n!==ctx.NO_ERROR)throw Error('Aufnahme GL '+n)
  }finally{gl.autoClear=auto;gl.setRenderTarget(alt)}
  lesen.uniforms.ort.value=feld.texture;lesen.uniforms.tiefe.value=feld.depthTexture
  haupt=z;info.aufnahmen++;info.breite=w;info.hoehe=h;info.bytes=w*h*12
 }
 function reset(){normal();weg()}
 function ausfall(){verloren=true;reset()}
 function zurueck(){verloren=false;info.fehler=null;reset()}
 const canvas=gl.domElement
 canvas.addEventListener('webglcontextlost',ausfall)
 canvas.addEventListener('webglcontextrestored',zurueck)
 r.frame=function(){
  normal()
  frame.call(this)
  const l=b.stage.pass,z=l?.main
  info.grund=grund(l,z)
  if(info.grund){if(feld)weg();return}
  if(!feld||z!==haupt||z.width!==feld.width||z.height!==feld.height){
   weg()
   try{aufnehmen(z)}catch(e){weg();sperre(e.message);info.grund=info.fehler;return}
  }
  netz.visible=false
  r.draht.visible=false
  fern.material=lesen
  info.aktiv=true;info.nachher=0;info.kopien++
  if(globalThis.elise3d)globalThis.elise3d.raumDreiecke=0
 }
 r[marke]=function(){
  if(aus)return
  aus=true
  canvas.removeEventListener('webglcontextlost',ausfall)
  canvas.removeEventListener('webglcontextrestored',zurueck)
  reset();info.grund='freigegeben'
  fest.material.dispose();frei.material.dispose();lesen.dispose();szene.clear()
  this.frame=frame;this.dispose=ende
  delete this[marke]
 }
 r.dispose=function(){this[marke]();ende.call(this)}
}
import {projektor} from "../../szene/lichtpass198.mjs"
/**
 * Die Bühne: setzt das Bild des Raums zusammen.
 *   Raumfoto in Lichtschichten, bewegtes Licht -> Neonwörter -> Menschen -> Feuer -> Pultteile, Staub, Laser -> Belichtung, Glühen, Filmkurve, Korn
 * Der Nebel ist keine eigene Schicht obenauf: jede Fläche fragt nach ihrer Tiefe, wie viel Luft vor ihr leuchtet. So hat er keine Kanten.
 *
 *   const b = new Buehne({canvas}); await b.lade('kstreet')
 *   b.zeichne({schlag, licht, strahler, kugel, nebel, energie, fader, belichtung})   einmal je Anzeigebild
 *   b.bereite('rombus'); ... b.bereit('rombus') && await b.lade('rombus')                im Dunkeln wechseln, ohne Ruckeln
 */
import { Vector3 } from 'three'
import { blitzkurve } from './blitzkurve.js'
import { kinofarbe } from './kinofarbe.js'
import { birnen } from './birnen.js'
import { Stage, settled as settled1273 } from "../../salt/engine/runtime.js"
import { LensPass } from "../../salt/engine/lens.js"
import { ToneCurve } from "../../salt/engine/tone.js"
import { FilmGrain } from "../../salt/engine/film-grain.js"
import { SoftGlow } from "../../salt/engine/soft-glow.js"
import { BallSparkle, MirrorBall, MovingLights, PlateEye, PLATE_MAP, RelightPlate, MAX_MOVERS } from "../../salt/engine/relight-plate.js"
import { FlashGuard } from "../../salt/engine/flash-guard.js"
import { BeamStarts, HazeField, LaserFan, hazeDust } from "../../salt/engine/haze-field.js"
import { StageFog } from "../../salt/engine/stage-fog.js"
import { NEBELMASCHINE, Nebelwacht, nebelbild, nebelraum } from './nebel.js'
import { NeonWort } from './neonwort.js'
import { Schutz } from '../kern/schutz.js'
import { Pult } from './pult.js'
import { LedDecke } from './leddecke.js'
import { Feuer } from './feuer.js'
import { Halo } from './halo.js'
import { Pixelbild } from './pixelbild.js'
import { Bildtakt } from './bildtakt.js'
import { ladeRaum, hochladen, raeumeWeg } from './laden.js'
import { haengeJalousien, ladeJalousien, stelleJalousien } from './jalousien.js'
import { Nahbild } from './nahbild.js'

export const BREITE = 1920, HOEHE = 1200
const NULL3 = [0, 0, 0]
/** Die Filmkurve (tone.js, agx) für Grau: Licht im Raum mal Blende wird zu Helligkeit auf dem Schirm. */
const schirm = l => { const x = Math.min(1, Math.max(0, (Math.log2(Math.max(l, 1e-10)) + 12.47393) / 16.5)), q = x * x; return Math.min(1, Math.max(0, (((15.5 * x - 40.14) * x + 31.96) * q - 6.868 * x + .4298) * q + .1191 * x - .00232) ** 2.464) }

export class Buehne {
  freigabe1273(signal) {
    return settled1273(this.renderer, {signal, timeout: 120000})
  }
  /**
   * takt 60 oder 30: bei 30 zeichnet zeichne() nur jedes zweite Anzeigebild und gibt sonst false zurück.
   * innen: Punkte in der Breite, mit denen gerechnet wird. Weniger als 1920 zieht das fertige Bild scharf auf die volle Größe hoch (Engine, EASU). 'auto' regelt vor den Lichtdurchgängen nach. Die Tafel ist ein eigenes Bild und bleibt voll.
   * menschen: async (haken) => {mesh oder meshes, zeichne(zustand, zeit, dt), raum(raum)}. haken enthält Lichtbausteine, Uniforms und Kamera.
   */
  constructor({ canvas, takt = 60, ordner = '/spiel/raeume/', schriften = '/spiel/bild/schrift/', menschen = null, deko = null, glut = .10, korn = .032, laser = 2, innen = BREITE } = {}) {
    this.ordner = ordner; this._takt = new Bildtakt(takt); this._schriften = schriften; this._menschen = menschen; this._deko = deko; this._alt = 0; this.zeit = 0; this.nebelwacht = new Nebelwacht(); /** steigt mit jedem wirklich gezeichneten Bild um eins, danach taktet das Strobo */ this.nr = 0; this.raeume = new Map()
    this.stage = new Stage({ canvas, adaptive: false, fps: 0, maxPixels: BREITE * HOEHE, width: BREITE, height: HOEHE, autoResize: false })
    if (innen === 'auto') {
      this.automatik = new Bildautomatik()
      innen = this.automatik.breite
    }
    if (this.automatik || innen < BREITE) {
      this.stage.scaling = 'internal'
      this.stage.budget.scale = innen / BREITE
      this.stage.resize(BREITE, HOEHE, false)
    }
    this.innen = { breite: this.stage.dimensions.x || BREITE, hoehe: this.stage.dimensions.y || HOEHE }
    const { renderer, camera, scene } = this.stage; this.renderer = renderer; this.kamera = camera; this.szene = scene
    this.lichter = new MovingLights(); this.wacht = new FlashGuard({ columns: PLATE_MAP[0], rows: PLATE_MAP[1] }); this.auge = new PlateEye({ key: .029, strength: .3, min: .3, max: 4 }); this._laser = laser; this._einst = { glut, korn }; this.weissanteil = .1; this.kugelkraft = 2.2; this.kugelstrahlen = .4; this.tafelruhe = .5; this.neonarten = { rombus: 'projektion', housegarden: 'kreide', barn: 'kreide' }; this.streuanteil = { sonne: .7, lampen: .36 } // Feste Lampen leuchten im Dunst schwächer als gerechnet, sonst verschwinden die Strahlen und das Dunkel
    /** Vorlage für zustand.strahler: je Strahler Farbe (Licht), Ziel in Metern, halber Öffnungswinkel, Weichheit, Gobo -1 bis 4, Drehung. */
    this.strahler = Array.from({ length: MAX_MOVERS }, () => ({ farbe: [0, 0, 0], ziel: [0, 0, -8], winkel: .1, weich: .3, gobo: -1, drehung: 0, unschaerfe: 0 }))
    /** Spiegelkugel: Winkel, Farben der zwei Verfolger (um 30 ist kräftig) und woher sie leuchten, von der Kugel aus in Metern. Punkte sind auf der Seite hell, von der ein Verfolger kommt. */
    this.kugel = { winkel: 0, farben: [[0, 0, 0], [0, 0, 0]], von: [[1.1, .7, -2.4], [-1.8, .9, 1.6]] }
  }

  /** Lädt einen Raum im Hintergrund. Hochgeladen wird in zeichne(), eine Schicht je Bild. */
  vormerken187(id, signal) {
    signal.throwIfAborted()
    const r = this.bereite(id, true)
    r.offen187 = (r.offen187 || 0) + 1
    let fertig = false
    const ab = () => ende(false)
    const ende = behalten => {
      if (fertig) return
      fertig = true
      signal.removeEventListener('abort', ab)
      if (behalten) r.fest187 = true
      if (--r.offen187 || r.fest187 || this.raeume.get(id) !== r ||
          this._hier === id || (r.daten && this.raum === r.daten)) return
      this.raeume.delete(id)
      // Bei laufendem Aufbau räumt dessen finally die späte Lieferung auf.
      if (r.daten) this._frei187(r, r.daten)
    }
    signal.addEventListener('abort', ab, { once: true })
    return { raum: r, ende }
  }
  _frei187(r, d) {
    if (r.frei187) return
    r.frei187 = true
    try { if (r.decke !== this.decke) r.decke?.dispose() }
    finally { raeumeWeg(d) }
  }
  bereite(id, vorlauf187 = false) {
    let r = this.raeume.get(id)
    if (!r) { r = { id, daten: null, oben: false, fehler: null }; this.raeume.set(id, r); r.laeuft = ladeRaum(this.ordner + id, this.traum1459).then(async d => {
        try {
          if (this.raeume.get(id) !== r) return
          this.traum1459?.throwIfAborted()
          await this._leddecke(r, d)
          if (this.raeume.get(id) !== r) return
          this.traum1459?.throwIfAborted()
          await ladeJalousien(d, this.ordner + id + '/')
          if (this.raeume.get(id) !== r) return
          this.traum1459?.throwIfAborted()
          r.daten = d
          this.menschen?.bereite?.(d)
        } catch (e) {
          if (this.raeume.get(id) === r) this.raeume.delete(id)
          throw e
        } finally {
          if (this.raeume.get(id) !== r) this._frei187(r, d)
        }
      }, e => {
        r.fehler = e
        if (this.raeume.get(id) === r) this.raeume.delete(id)
      }) } else if (r.daten) this.menschen?.naechster?.(r.daten)
    if (!vorlauf187) r.fest187 = true
    return r
  }
  bereit(id) { return !!this.raeume.get(id)?.oben }
  /** Eine LED-Decke übersetzt ihre Muster schon jetzt, im Hintergrund. Klappt das nicht, bleibt der Raum ohne sie spielbar. */
  async _leddecke(r, d) {
    if (!d.raum.decke?.h) return
    const q = new LedDecke({ renderer: this.renderer, decke: d.raum.decke }); if (d.id === 'waterbridge' && d.raum.decke.sicht === 'led_sicht' && new URLSearchParams(suchstand213).get('lesefeld') !== '0') q.tafelRaster173 = d.tafelfeld; try { await q.bereite(undefined, this.dunst); r.decke = q } catch (e) { console.warn('LED-Decke fehlt', e.message); q.dispose() }
  }

  /** Schaltet auf einen Raum um. Ist er mit bereite() schon da, geschieht das zwischen zwei Bildern. */
  pruefe1304(daten) {
    this.signal1304?.throwIfAborted()
    if (this.stage.lost || this.stage.disposed || this.verlust1304)
      throw Object.assign(Error('Graphics context lost'), { code: 'B1304_LICHT' })
    if (daten?._messfehler1304) throw daten._messfehler1304
  }
  async lade(id) {
    this.pruefe1304()
    const r = this.bereite(id); await r.laeuft; if (r.fehler) throw r.fehler
    while (!r.oben) { this.pruefe1304(r.daten); r.oben = hochladen(this.renderer, r.daten); if (!r.oben && (this.plate || r.daten._stelle >= r.daten._liste.length)) await new Promise(f => setTimeout(f, 4)) }
    this.pruefe1304(r.daten); await this.menschen?.tausche?.(r.daten); this.pruefe1304(r.daten)     // meist längst im Gang geschehen
    const d = r.daten, k = d.kamera, c = this.kamera, erst = !this.plate
    c.fov = k.fov; c.aspect = BREITE / HOEHE; c.near = Math.max(.05, k.nah * .98); c.far = k.fern; c.position.copy(k.ort); c.lookAt(k.blick); c.updateProjectionMatrix(); c.updateMatrixWorld(true)
    this.gruppen = d.gruppen.map(g => g.name); this.raum = d
    if (erst) {
      this.dunst = NEBELMASCHINE ? new StageFog({ camera: c, moving: this.lichter, ...d.dunst, room: nebelraum(id) }) : new HazeField({ camera: c, moving: this.lichter, ...d.dunst })
      if(!NEBELMASCHINE&&new URLSearchParams(suchstand213??'').get('nebel207')==='1')feld207(this.dunst);
      this.plate = new RelightPlate({ width: this.innen.breite, height: this.innen.hoehe, dynamicScale: .4, camera: c, moving: this.lichter, haze: this.dunst, ...d.plate })
      this.neon = new NeonWort(this.renderer, { plate: this.plate, dunst: this.dunst }); await this.neon.schrift(this._schriften + 'EMSAllure.svg', this._schriften + 'EMSDelight.svg'); await this.neon.schablone(this._schriften + 'SairaStencilOne-Regular.ttf')
      this.pult = new Pult({ plate: this.plate, dunst: this.dunst }); this.funkeln = new BallSparkle(this.plate); schliff419(this.funkeln,blend419); this.spiegel = new MirrorBall(this.plate); this.feuer = new Feuer({ plate: this.plate, dunst: this.dunst })
      this.laser = Array.from({ length: this._laser }, () => new LaserFan(this.dunst, { lines: 24 })); this.staub = hazeDust(this.dunst)
      /** Der schmale Anfang jedes Strahls in voller Größe, sonst hat er Treppenstufen. anfaenge.on = false: wie früher. */
      this.anfaenge = this.dunst instanceof HazeField ? new BeamStarts(this.dunst) : null; if (this.anfaenge) this.szene.add(this.anfaenge.mesh)
      this.nahbild = this.anfaenge ? new Nahbild(this) : null
      this.szene.add(this.plate.mesh, this.funkeln.mesh, this.spiegel.mesh, this.neon.mesh, this.pult.mesh, this.staub, ...this.laser.map(l => l.mesh), ...this.feuer.meshes)
    } else { this.dunst.setHaze(d.dunst); this.dunst.setRoom?.(nebelraum(id)); this.plate.setPlate(d.plate) }
    // A native first frame can become smaller later. Keep normalized UVs for the whole room.
    if (this.automatik && this.plate._pixels) {
      this.plate._pixels = false
      delete this.plate._open.defines.SALT_PIXELS
      this.plate._open.needsUpdate = true
    }
    this.birnen?.ende()
    this.birnen = id === 'barn' ? birnen(this.plate) : null
    {const echt=this.plate._pixels;if(d.texturen.rollo)this.plate._pixels=true;try{haengeJalousien(d, this.plate, this.renderer)}finally{this.plate._pixels=echt}}raumFlaechen207(T207,this,d,projektor)
    if (this.decke !== r.decke) { this.decke?.dispose(); this.decke = r.decke; this.decke?.haenge({ szene: this.szene, plate: this.plate, dunst: this.dunst }) }
    this.spiegel.setSurround(d.kugel?.rundum ?? null) // gibt es die Rundumsicht, dreht sich die ganze Kugel. Sonst funkelt nur die im Foto
    this.schein = d.neonplaetze.map(() => new Vector3()); this.neon.raum(d.neonplaetze, d.raum.neonart ?? this.neonarten[id] ?? 'neon', c); this.pult.raum(d); this.feuer.raum(d, c)
    // Neonplätze: eigene, vorgerechnete Lichtgruppe platz_1.. oder ersatzweise ein gerechnetes Flächenlicht
    this._platzGruppe = d.neonplaetze.map((p, i) => this.plate.index(p.gruppe ?? `platz_${i + 1}`)); this._nebelVon = d.dunstVon ?? []
    this.plate.panels.forEach((p, i) => {
      const q = d.neonplaetze[i]; p.colour.set(0, 0, 0); if (!q) return
      p.right.copy(q.rechts); p.normal.crossVectors(q.rechts, q.hoch).normalize(); p.width = q.breite * .8; p.height = q.hoehe * .5
      p.position.copy(q.ecke).addScaledVector(q.rechts, q.breite / 2).addScaledVector(q.hoch, q.hoehe / 2).addScaledVector(p.normal, .06)
    })
    this.lichter.heads.forEach((h, i) => { const s = d.strahler[i]; h.colour.set(0, 0, 0); h.slot = s?.sicht ?? -1; if (s) h.position.copy(s.ort) })
    this.lichter.screen = d.schirm ?? null; const b = this.lichter.ball; b.lamps.forEach(l => l.colour.set(0, 0, 0)); if (d.kugel) { b.position.copy(d.kugel.ort); b.radius = d.kugel.radius; b.slot = d.kugel.sicht; b.rows = d.kugel.reihen ?? 44; b.leak = .6 }
    // Am Morgen steigt die Sonne über drei Stände, es leuchtet immer nur einer: Je Bild gilt der hellste
    this._sonnen = [d.raum.sonne?.gruppe ?? 'sonne', ...(d.raum.sonne?.mehr ?? [])].map(n => ({ platte: this.plate.index(n), dunst: Math.max(0, d.dunst.groups.findIndex(g => g.name === n)) })); this._sonnenGruppe = this._sonnen[0].platte; this.fenster865=an865?fensterPlan865(d,this.plate,this._sonnenGruppe):null; this.staub.material.uniforms.dustGroup.value = this._sonnen[0].dunst
    // Vor der Tafel nur halb so viel Dunst, damit die Schrift ihren schwarzen Grund behält, und kein Staub
    const feld = d.tafelfeld ?? [-2, -2, -1, -1]; this.plate.calm.set(...feld); this.plate.calmBy = this.tafelruhe; if (this.dunst.window) { this.dunst.window.set(...feld); this.dunst.windowTo = 99; this.dunst.below = id === 'gang' ? 0 : .19; Object.assign(this.dunst, nebelbild(id)) } // hinter der Tafel sieht man nichts, also darf der ganze Ausschnitt klar bleiben
    this._klar(); const bn = d.raum.bodennebel; this.dunst.setGround?.(bn ? { density: bn.dichte, height: bn.hoehe, floor: bn.boden ?? 0, colour: bn.farbe, sun: bn.sonne, bearing: bn.rechts } : null)
    this.staub.material.uniforms.dustClear.value.set(feld[0] - .01, feld[1] - .015, feld[2] + .01, feld[3] + .015)
    // Lichtringe und Pixelbild lassen die Tafel frei. Pixelbild behält Textur und Programm und verschiebt nur seinen Ausschnitt.
    const kasten = d.tafelfeld ? { x: feld[0] * BREITE, y: (1 - feld[3]) * HOEHE, breite: (feld[2] - feld[0]) * BREITE, hoehe: (feld[3] - feld[1]) * HOEHE } : undefined, wo = JSON.stringify(kasten && Object.values(kasten).map(Math.round))
    if (!this.halo || kasten && wo !== this._ringeUm) {
      this.halo?.weg(); this.halo = new Halo({ szene: this.szene, tafel: kasten, ...this.innen })
      if (this.pixelbild) this.pixelbild.setzeTafel(kasten); else this.pixelbild = new Pixelbild({ renderer: this.renderer, tafel: kasten })
      this._ringeUm = wo
    }
    this.auge.reset(); this.wacht.reset(); this._vorher2 = null
    if (erst) await this._waerme(d); else { this.menschen?.raum?.(d); this._farbe?.(id) }
    // Der verlassene Raum geht, was schon für später geladen ist, bleibt. Der Gang kommt mehrmals in der Nacht und bleibt auch.
    const alt = this._hier; this._hier = id; if (alt && alt !== id && alt !== 'gang') { const x = this.raeume.get(alt); if (x?.oben) { raeumeWeg(x.daten); this.raeume.delete(alt) } }
    this.pruefe1304(d); this.stage.announceCut(6); this.automatik?.neuerRaum(); return d
  }

  /**
   * Kein Dunst zwischen Auge und Pultkante (1,24 m), danach wird er über 1,25 m weich dichter. Sonst liegt ein weißer Schleier über dem ganzen Bild.
   * dunst_ab in raum.json: Der Raum beginnt seinen Dunst selbst erst dort (hinter einem Gitter oder der Tafel), mit harter Kante und schon so gerechnet.
   * klareluft = false: wie früher. Im KissKat sind die gerechneten Schichten vorn schon dünner, dort gilt es nur für Strahlen und Kugel.
   */
  set klareluft(an) { this._klareluft = !!an; this._klar() }
  get klareluft() { return this._klareluft ?? true }
  _klar() { const D = this.dunst; if (!D || !this.raum) return; const ab = this.raum.raum.dunst_ab; D.begin = this.klareluft ? ab ?? 1.25 : 0; D.rise = ab ? 0 : 1.25; D.beginBaked = !ab && this.raum.id !== 'kisskat' }

  /** Alles übersetzen und einige Bilder im Verborgenen zeichnen, damit später nichts mehr stockt. */
  async _waerme(d) {
    const beginn879 = versuch879 ? performance.now() : 0
    const s = this.stage, { glut, korn } = this._einst
    const anfrage1502=globalThis.location?.search?.includes('hdr850')
    if(anfrage1502)this.start1502=wahl1502(this,globalThis)
    this._hdr850=anfrage1502&&(this.start1502==='bisher'||this.start1502==='versuch')?await anschluss850(this,SaltHDR850):null
    const lens = s.pass = s.own(new LensPass(this.renderer, { output:this._hdr850?.output, bloom: glut, threshold: 1.05, vignette: .22, exposure: 1 })); this._hdr850?.binden?.(lens); lens.trimFinal = true; lens.grain.enabled = korn > 0; lens.grain.amount = korn
    s.own(new FilmGrain(lens)); this.kurve = s.own(new ToneCurve(lens, { mode: 'agx', keep: .5, live: true })); s.own(new SoftGlow({ lean: true }).attach(lens))
    this._spektrum = blitzkurve(lens, this.renderer.domElement)
    this._farbe = kinofarbe(lens); this._farbe(d.id)     // je Raum, 0 heißt wie zuvor
    s.resize(BREITE, HOEHE, false)
    this._weg574=deck574(this.pult,lens,this.renderer,this)
    if (this._menschen) { this.menschen = await this._menschen(this.haken); for (const m of [this.menschen.mesh ?? this.menschen.meshes].flat().filter(Boolean)) this.szene.add(m); await this.menschen.tausche?.(d); this.menschen.raum?.(d) }
    if (this._deko) { this.deko = this._deko(this.haken); this.szene.add(...this.deko.meshes) }
    s.use(() => this._vorstufen()); await Promise.all([s.warmup(), lens.warmup(s)]); this._probelauf()
    this.lens = lens
    const l = new Float32Array(this.gruppen.length * 3).fill(.5), an = [1, 1, 1], z = { schlag: 0, licht: l, nebel: .4, energie: .5, fader: new Float32Array(10), strahler: this.strahler.map((q, i) => i ? q : { ...q, farbe: an, gobo: 0 }), kugel: { ...this.kugel, farben: [an, an] }, laser: [{ farbe: an, ort: [0, 3, -8], ziel: [0, 1, 0], winkel: .5 }] }
    if (d.neonplaetze.length) this.neon.zuende('Nebel')
    const anzahl882 = this.rahmen882 = wahl882(this, d, versuch879, globalThis);
    const aktiv881 = wahl881(globalThis);
    if (aktiv881) this.aufbau881 = { voll: 0, verdeckt: 0 };
    const runden = Math.max(3, Math.ceil(this.gruppen.length / 12));
    const lauf879 = versuch879 ? this.vorlicht879 = { wahl: anzahl882, gruppen: this.gruppen.length, runden, start: beginn879, vor: performance.now(), zeitVor: this.zeit, zeichnungen: [], programme: [] } : null;
    for (let i = 0; i < 8 * runden; i++) { this.pruefe1304(d); const g = (i >> 3) * 12; l.fill(0).fill(.5, 3 * g, 3 * (g + 12)) // je 12 Lichtgruppen: Die Platte trägt 16 farbige zugleich, die Neonplätze kommen dazu
      this._zustand(z, this.zeit += 1 / 30, 1 / 30);
      if (anzahl882 !== 4 || this.nr !== 0 || this._vorab !== true || (i & 7) < 2 || (i & 7) >= 6) {
        if (!aktiv881) s.draw(1 / 30, 0);
        else if (bild881(s, i, true, globalThis.document)) this.aufbau881.verdeckt++;
        else this.aufbau881.voll++;
        if (lauf879) { lauf879.zeichnungen.push(i); lauf879.programme.push(this.renderer.info.programs.length) }
      } await new Promise(f => setTimeout(f, 8)) }
    if (lauf879) lauf879.nach = performance.now()
    await this.menschen?.vollzaehlig?.()     // die 3D-Leute vorn, mit eigener Frist (menschen3d.js)
    this.neon.raum(d.neonplaetze); this.auge.reset(); this.nebelwacht.raum(); this.dunst.rest = this.nebelwacht.ruht; this.dunst.clear?.(); s.markWarm()
    if (lauf879) Object.assign(lauf879, { ende: performance.now(), zeitNach: this.zeit, warm: this.renderer.info.programs.length })
  }

  /** Hängt die Deko eines Mottos in den Raum, null nimmt sie ab. Im Dunkeln rufen, nach lade(). Neonwörter meiden die Plätze dahinter. */
  async schmuecke(motto) { if (!this.deko || !motto && !this.deko.haengt) return; await this.deko.haenge(motto, this.raum); this.neon.raum(this.deko.plaetze(this.raum.neonplaetze)) }

  /** Vorstufen, die dieser Raum vielleicht nicht braucht, ein nächster aber schon: einmal in ein kleines Ziel zeichnen. */
  _probelauf() {
    const r = this.renderer, alt = r.getRenderTarget()
    try { this.dunst.warm(r); this.feuer.warm(r); this.neon.warm(r); this.pixelbild.zeichne({ an: 1, korn: 16 }); for (const q of this.spiegel.passes) { r.setRenderTarget(this.spiegel.view); q.render(r) } } finally { r.setRenderTarget(alt) }
  }

  /** Was Menschen und andere Dinge im Raum brauchen, um im selben Licht und Dunst zu stehen. */
  get haken() {
    return { decke:()=>this.decke, optik:this.stage.pass, anfaenge:this.anfaenge, raum:this.raum, renderer:this.renderer, kamera: this.kamera, szene: this.szene, plate: this.plate, dunst: this.dunst, lichter: this.lichter, ...this.innen,
      nahbild: this.nahbild, glsl: { licht: this.nahbild?.licht ?? this.lichter.glsl, nebel: this.dunst.glsl },
      uniforms: { ...this.lichter.uniforms, ...this.dunst.uniforms, ...this.nahbild?.U } }
  }

  get takt() { return this._takt.takt }
  set takt(t) { this._takt.takt = t }

  _bildgroesse(breite) {
    if (breite === this.innen.breite || this.stage.lost) return
    this.stage.budget.scale = breite / BREITE
    this.stage.resize(BREITE, HOEHE, false)
    const { x, y } = this.stage.dimensions
    this.innen.breite = this.plate.width = this.feuer.breite = x
    this.innen.hoehe = this.plate.height = this.feuer.hoehe = y
    this.halo?.bild.set(x, y)
    this.neon.uniforms.schirm.value.set(x, y)
    this.feuer.uniforms.schirm.value.set(x, y)
    if (this.feuer.da) this.feuer.raum(this.raum, this.kamera)
    this.decke?.haut?.update({ width: x, height: y })
  }

  /** Einmal je Anzeigebild. Gibt false zurück, wenn bei 30 Bildern dieses ausgelassen wurde. */
  zeichne(zustand, jetzt = performance.now()) {
    if (!this.lens || !this._takt.dran(jetzt)) return false
    const beginn = this.automatik ? performance.now() : 0
    const roh = this._alt ? Math.max(0, jetzt - this._alt) : 1000 / this.takt; this._alt = jetzt; const dt = Math.min(.1, roh / 1000); this.zeit += dt; this.nr++   // die Uhr darf auch einmal zurückspringen
    let laden = zustand.moment === 'uebergang'
    for (const r of this.raeume.values()) if (r.daten && !r.oben && !r.daten._messfehler1304) { laden = true; r.oben = hochladen(this.renderer, r.daten); break }
    if (this.dunst?.gust) {
      let offen = zustand.moment === 'uebergang'
      if (!offen) for (const r of this.raeume.values()) if (!r.oben) { offen = true; break }
      this.dunst.rest = this.nebelwacht.bild(roh, this.takt, offen) // kommt der Rechner nicht mit, ruht die Nebelmaschine. Beim Laden und unterwegs zählt nichts
    }
    if (this.automatik) this._bildgroesse(this.automatik.bild(jetzt, roh, this._takt.ruhe, laden))
    this._zustand(zustand, this.zeit, dt)
    // Auch im Dunkeln zeichnet der normale Gang das Pult.
    this.stage.draw(dt, roh)
    if (zustand.pixel && zustand.sanft === false) this.schutz.lauf('Pixelbild', () => this.pixelbild.zeichne(zustand.pixel)) // nur bei vollem Licht
    if (this.automatik) this.automatik.cpu = performance.now() - beginn
    return true
  }

  /** Keine Lampe strahlt nur in einem Kanal: ein Zehntel ihrer Stärke kommt in allen an. Sonst sehen Holz und Metall wie Plastik aus. */
  _licht(w, l) {
    for (let i = 0; i < w.length; i += 3) {
      const r = l?.[i] ?? 0, g = l?.[i + 1] ?? 0, b = l?.[i + 2] ?? 0, h = Math.max(r, g, b) * this.weissanteil, k = 1 - this.weissanteil; w[i] = r * k + h; w[i + 1] = g * k + h; w[i + 2] = b * k + h
    }
  }

  _zustand(z, zeit, dt) {
    const P = this.plate, w = P.weights, l = z.licht
    this._hdr850?.bild?.(z,this.raum?.tafelfeld)
    const blitz = z.sanft === false ? z.schlaglicht : null
    if (blitz) { // kein Weißanteil in der farbigen Röhre
      if (l.length === w.length) w.set(l)
      else w.fill(0) // die nächste Bühne ist schon geladen
    }
    else this._licht(w, l)
    this._spektrum?.(blitz)
    if(this.fenster865)fensterLicht865(w,this.fenster865)
    P.calmBy = blitz ? 1 : this.tafelruhe
    stelleJalousien(z.rollo, P)
    const T = this.schutz ??= new Schutz(); T.neuerRaum(this.raum?.id); T.lauf('Neon', () => this.neon.aktualisiere(zeit, this.schein))
    if (blitz) this.neon.mesh.visible = false
    for (let i = 0; i < this.schein.length; i++) {
      const s = this.schein[i], g = this._platzGruppe[i], p = P.panels[i]
      if (blitz) { if (p) p.colour.set(0, 0, 0); continue }
      if (g >= 0) { w[3 * g] = s.x; w[3 * g + 1] = s.y; w[3 * g + 2] = s.z } else if (p) p.colour.copy(s).multiplyScalar(.62)
    }
    if (this.decke) T.lauf('Decke', () => this.decke.zeichne(z.decke, dt, w))
    const nah = z.nah && z.nah.name === this.raum.id ? z.traverse ?? z.nah : null
    this.nahbild?.beginne(nah, z.sanft !== false, this.raum.tafelfeld)
    if (nah && nah.restlicht < 1) {
      // Die Projektionen behalten ihre eigene Farbe.
      const f = nah.restlicht
      for (const c of this.neon.uniforms.farbe.value) {
        c.set(f * c.x, f * c.y, f * c.z, c.w)
      }
      for (let i = 0; i < this.schein.length; i++) {
        const g = this._platzGruppe[i]
        if (g >= 0) for (let c = 0; c < 3; c++) w[3 * g + c] *= f
        else P.panels[i]?.colour.multiplyScalar(f)
      }
    }
    const streu424=werte424(this,z,w,dt)
    const H = this.lichter.heads
    const S = nah && this.nahbild ? this.nahbild.verteile(H, this.raum.strahler) : z.strahler ?? this.strahler
    for (let i = 0; i < H.length; i++) {
      const h = H[i], s = S[i]; if (!s || (!nah && i >= this.raum.strahler.length)) { h.colour.set(0, 0, 0); continue }
      const hinten = nah && i < this.nahbild?.hinten
      const r = this.raum.strahler[hinten ? this.nahbild.orte[i] : i]; if (s.ort) { h.position.fromArray(s.ort); h.slot = -1 } else { h.position.copy(r.ort); h.slot = r.sicht ?? -1 }
      h.colour.fromArray(s.farbe); h.target.fromArray(s.ziel); h.angle = s.winkel; h.soft = s.weich; h.schein = s.schein ?? 1; h.gobo = s.gobo; h.roll = s.drehung; h.blur = s.unschaerfe ?? 0
      if (hinten) h.colour.multiplyScalar(nah.restlicht)
    }
    if(z.erstereihe208||this.pultkopf208)stelle208(this,z,H,dt)
    const bisher212=z.zonen212
    sonne212(this,z,H)
    if(z.elise287)kopfpaar287(this,z,H)
    if(z.lampion321)streifpaar330(this,z,H)
    if(z.zonen212!==bisher212)zonenlicht212(z)
    const alt811=Math.max(-1, Math.min(1,z.biss??0))
    const zug811=weich811?0:(
      (tag885&&(this.raum.id==='barn'||this.raum.id==='elise-yard')&&this.raum.raum?.name===this.raum.id)||
      this.raum.name==='barn'||this.raum.name==='elise-yard' ? .09 : .18)
    this.kurve.punch=alt811+zug811*(1-Math.abs(alt811))
    const k = z.kugel ?? this.kugel, b = this.lichter.ball; b.angle = k.winkel ?? 0
    for (let i = 0; i < b.lamps.length; i++) { const q = b.lamps[i]; q.colour.fromArray(this.raum.kugel ? k.farben[i] ?? NULL3 : NULL3).multiplyScalar(this.kugelkraft); q.from.fromArray(k.von?.[i] ?? this.raum.kugel?.von?.[i] ?? this.kugel.von[i]).add(b.position) }
    if(!blitz)z.harmonie208?.strahl(H,b.lamps)
    z.paar232=0
    if(zuge218)spiel218(this,z,w,H,nah&&this.nahbild?this.nahbild.hinten:H.length,dt)
    if(an847)kreuz847Bild(this.raum,H)
    this._dicht = z.nebel ?? .35; const blende = blitz ? 1 : this.festeBelichtung || this.auge.update(P.mean, z.blendeHalten ? 0 : dt) * (z.belichtung ?? 1), hell = this._schuetze(w, blende, zeit, z.sanft !== false)
    this.birnen?.bild(z, w)
    const D = this.dunst, W = D.weights; D.density = z.nebel ?? .35; if(!D.gust) {this._nebelpuls=(this._nebelpuls||0)*Math.exp(-dt*2.7)+(1-Math.exp(-dt*2.7))*Math.min(.11,Math.max(0,(z.maschine||0)*.10+(z.riss||0)*.04));D.density+=this._nebelpuls} D.mist = z.bodennebel ?? 0
    if (D.gust) { D.press = z.maschine ?? 0; D.sweep = .05 * (z.riss ?? 0); if (z.riss > .5 && !(this._riss > .5)) D.gust(.6); this._riss = z.riss ?? 0; const hart = z.moment === 'drop' || z.moment === 'rollen'; D.beams += ((D.rest ? 1 : 3) - D.beams) * Math.min(1, dt); D.pale += ((hart ? .4 : .08) - D.pale) * (z.moment === 'drop' ? 1 : Math.min(1, dt * .5)) } // im Drop darf eine Nebelwand nicht ausbrennen, im dunklen Aufbau soll sie leuchten
    // Nebelmaschine: Knopf, Luftstoß im Drop, Abzug
    if (this._sonnen.length > 1) { let q = this._sonnen[0]; for (const x of this._sonnen) if (x.platte >= 0 && (q.platte < 0 || w[3 * x.platte] > w[3 * q.platte])) q = x; this._sonnenGruppe = q.platte; this.staub.material.uniforms.dustGroup.value = q.dunst }
    for (let i = 0; i < this._nebelVon.length; i++) { const g = this._nebelVon[i]; if (g < 0) continue; const m = g === this._sonnenGruppe ? this.streuanteil.sonne*(this.raum.id==='rombus'?4/7:1) : this.streuanteil.lampen*streu424; for (let c = 0; c < 3; c++) W[3 * i + c] = w[3 * g + c] * m }
    for (let i = 0; i < this.laser.length; i++) { const f = this.laser[i], q = z.laser?.[i]; if (!q) f.colour.set(0, 0, 0); else { f.colour.fromArray(q.farbe); f.position.fromArray(q.ort); f.direction.fromArray(q.ziel).sub(f.position); f.across.set(1, 0, 0); if (q.quer) f.across.fromArray(q.quer); f.spread = q.winkel } f.update(this.innen.hoehe) }
    const g = this._sonnenGruppe; this.staub.visible = g >= 0 && !!this.raum.dunst.layers && w[3 * g] > 1e-3
    if (this.staub.visible) { const s = 9 * Math.min(1, D.density * 3), U = this.staub.material.uniforms; U.dustLight.value.set(w[3 * g] * s, w[3 * g + 1] * s, w[3 * g + 2] * s); U.dustTime.value = zeit % 7200 }
    // W kommt bereits aus den gedimmten Gruppen. Zwischen zwei harten Blitzen bleibt auch der Dunst dunkel.
    if (blitz && !blitz.an) W.fill(0)
    if(anteil2168)hoflicht2168(this,z,blitz,anteil2168)
    
    D.ziehe207?.(this.raum.id,z,dt,!z.moment&&!this.nr&&Math.round(zeit*30)%2===0);
    if(D.nebel207?.einsatz409&&!D.rest&&this.raum.id==='elise-indoor'&&D.map?.texture){
      D.nebel207.einsatz409=false
      this.ventil408?.(D.nebel207.links)
    }
    if(anRiss216&&D.nebel207)oeffne216(D,z,this.raum.tafelfeld)
    T.lauf('Pult', () => this.pult.aktualisiere(z, zeit, dt)); T.lauf('Feuer', () => this.feuer.aktualisiere(z.feuer, zeit)); T.lauf('Lichtringe', () => this.halo?.setze(z.halo)); T.lauf('Leute', () => this.menschen?.zeichne?.(z, zeit, dt, hell)); T.lauf('Deko', () => this.deko?.zeichne(z, zeit, dt))
    if(!nah) this._frueh()
    if (nah) {
      // Erst die aktuelle Haltung, dann ihr Schatten.
      this.nahbild?.stelle(nah, H)
      this._frueh()
    }
    this.helligkeit = P.mean; if (this.lens) this.lens.exposure = hell
  }

  /**
   * Wie hell jedes der 24 x 15 Felder auf dem Schirm wird: aus den gemessenen Karten der Lichtgruppen, dazu grob gerechnet die Strahler mit ihren Strahlen im Dunst und die Kugel, mal Blende.
   * Nicht dabei: Laser, Feuer, Neonrohre selbst und das Leuchten im Dunst um feste Lampen.
   */
  _felder(w, blende, ziel) {
    const g = this.plate.groups, L = this._linear ??= new Float32Array(this.wacht.count); L.fill(0)
    for (let i = 0; i < g.length; i++) {
      const m = g[i].map, r = w[3 * i] * .2126, s = w[3 * i + 1] * .7152, b = w[3 * i + 2] * .0722; if (!m || r + s + b < 1e-4) continue
      for (let k = 0; k < L.length; k++) L[k] += r * m[3 * k] + s * m[3 * k + 1] + b * m[3 * k + 2]
    }
    const D = this.dunst, punkte = this.raum?.felder; if (punkte) this.lichter.glance(punkte, this.kamera.position, L, { air: (D.thickest ?? .045) * (this._dicht ?? .35), forward: D.forward })
    this.nahbild?.felder(this.lichter.heads, L, (D.thickest ?? .045) * (this._dicht ?? .35))
    for (let k = 0; k < L.length; k++) ziel[k] = schirm(L[k] * blende); return ziel
  }
  /**
   * Letzte Stufe vor dem Bild: Blitzbeginne liegen im ganzen Bild mindestens 370 ms auseinander, egal aus welcher Lampe sie kommen.
   * Käme einer zu früh, bleibt alles, was gerade heller wird, einen Moment stehen. Dunkler werden darf es immer. Gibt die erlaubte Blende zurück.
   * Nur mit sanft = false (volles Licht, am Warnschild gewählt) greift sie nicht ein. Mitgeschrieben wird trotzdem jedes Bild, damit der Wechsel zurück auf sanft sofort gilt.
   */
  _schuetze(w, blende, zeit, sanft = true) {
    const W = this.wacht, F = this._feld ??= new Float32Array(W.count), H = this.lichter.heads, K = this.lichter.ball.lamps, farben = this._bewegt ??= [...H.map(h => h.colour), ...K.map(l => l.colour)]
    let v = this._vorher2; this._felder(w, blende, F)
    if (sanft && v && !W.check(F, zeit)) {
      for (let i = 0; i < w.length; i++) if (w[i] > v.w[i]) w[i] = v.w[i]
      for (let i = 0; i < farben.length; i++) { const c = farben[i], h = c.x + c.y + c.z; if (h > v.f[i]) c.multiplyScalar(v.f[i] / h) }
      blende = Math.min(blende, v.blende); this._felder(w, blende, F); W.held++
      // Ein Strahl, der nur hinüberschwenkt, wird dabei nicht heller. Kommt er zu früh ins Bild, werden die bewegten Lampen so weit dunkler, bis es reicht.
      for (let n = 0; n < 4 && !W.check(F, zeit); n++) { for (const c of farben) c.multiplyScalar(n < 3 ? .5 : 0); this._felder(w, blende, F) }
    }
    W.commit(F, zeit); v ??= this._vorher2 = { w: new Float32Array(w.length), f: new Float32Array(farben.length), blende: 0 }
    v.w.set(w); farben.forEach((c, i) => { v.f[i] = c.x + c.y + c.z }); v.blende = blende; return blende
  }
  /** Die Karte rechnet Strahlen, Dunst und bewegtes Licht schon, während der Prozessor noch Pult und Leute bewegt. Hier stehen alle Lampen fest. Das Bild ist dasselbe, es ist nur früher fertig. frueh = false: alles erst beim Zeichnen. */
  _frueh() { if (this.frueh === false || !this.lens) return; this._vorher(); this._vorab = true; this.renderer.getContext().flush() }
  _vorstufen() { if (this._vorab) this._vorab = false; else this._vorher() }
  /** Vorstufen in kleiner Auflösung, vor dem Hauptbild. */
  _vorher() { this.lichter.render(this.renderer); this.menschen?.schatten?.(); this.funkeln.uniforms.saltSparkle.value = this.spiegel.uniforms.saltSparkle.value = 1 / this.kugelkraft; this.dunst.rays = this.kugelstrahlen / this.kugelkraft; this.funkeln.mesh.material.uniforms.schliff419.value=this.raum?.kugel&&!this.spiegel.surround?1:0; this.funkeln.mesh.material.uniforms.kstreet548.value=this.raum?.id==="kstreet"?this.funkeln.mesh.material.uniforms.schliff419.value:0; this.funkeln.update(); if (this.spiegel.surround) { this.funkeln.mesh.visible = false; this.spiegel.render(this.renderer) } this.plate.render(this.renderer); this.anfaenge?.update(); this.dunst.render(this.renderer, this.zeit); this.raumprojektion?.frame(); this.neon.leerlauf() }

  hdr850() {
    const p=this._hdr850, o=p?.output, l=this.lens
    return {angefordert:!!p, grund:!p?'aus':p.grund??o?.reason,
      salt:o?.reason??null, erweitertGesendet:o?.active===true,
      intern:l?.hdr===true, gepackt:l?.packed===true,
      transportBits:o?.active?o.transportBits:null, zusatzBytes:o?.bytes??0,
      ausgabe:[this.stage.output.x,this.stage.output.y], anzeigeGeprueft:false}
  }
  bericht() {
    const r = this.stage.report(), mib = x => +((x ?? 0) / 2 ** 20).toFixed(1)
    return { raum: this.raum?.id, takt: this.takt, nebelmaschine: !this.dunst?.gust ? 'aus' : this.dunst.rest ? 'ruht' : 'an', bild: r.frame, prozessor: r.cpu, aufrufe: r.draws, dreiecke: r.triangles, texturen: r.textures, programme: r.programs, spaeteProgramme: this.stage.latePrograms, fehler: r.frameErrors.count,
      belichtung: +(this.lens?.exposure ?? 0).toFixed(3), helligkeit: +(this.helligkeit ?? 0).toFixed(5), speicherMiB: { ziele: mib(this.lens?.bytes), licht: mib(this.plate?.bytes), nebel: mib(this.dunst?.bytes) }, ruckler: r.spikeCount }
  }
  dispose() {
    // Auch die Rohtexturen der Tänze gehören zu diesem WebGL-Kontext.
    try { this.menschen?.dispose?.() } catch (e) { console.warn('Leute', e.message) }
    this.menschen = null
    this.raumprojektion?.dispose(); this._weg574?.(); this.halo?.weg(); this.pixelbild?.weg(); for (const x of [this.anfaenge, this.decke, this.funkeln, this.spiegel, this.deko, this.feuer, this.neon, this.pult, this.plate, this.dunst, this.lichter, ...(this.laser ?? [])]) x?.dispose()
    this.staub?.geometry.dispose(); this.staub?.material.dispose(); for (const r of this.raeume.values()) if (r.daten) this._frei187(r, r.daten); this.raeume.clear(); this.stage.dispose()
  }
}

function zonenlicht212(z){
 const g=z.zonen212,folge=z.wellenlauf212
 if(!folge||!g||g.length<4||g.length>8)return
 const {richtung,lauf,raum,pruefen,breite,kraft}=folge
 const mitte=(richtung===1?lauf:1-lauf)*(g.length-1)
 const sanft=z.sanft!==false
 const k=sanft?.64:1.10
 const dunkel=sanft?.22:.40
 const werte=pruefen?[]:null
 for(let i=0;i<g.length;i++){
   // Ein weicher heller Kamm. Die Nachbarreihe greift in den Auslauf,
   // ohne dass alle Reihen gleichzeitig heller werden. Farbe bleibt gleich.
   const x=Math.min(1,Math.abs(i-mitte)/breite)
   const w=.5+.5*Math.cos(Math.PI*x)
   const faktor=1+kraft*((k+dunkel)*w-dunkel)
   if(pruefen)werte.push(faktor)
   if(faktor===1)continue
   const gruppe=g[i]
   if(!gruppe)continue
   const teil338=faktor>1&&folge.art==='hoehen'&&richtung===-1&&g.length===4&&
     (raum==='globe'||raum==='waterbridge'||raum==='trezor')&&breite>0&&
     gruppe.length===2&&gruppe[0]?.quellen?.length&&gruppe[1]?.quellen?.length&&
     gruppe[0].farbe&&gruppe[1].farbe
   const seite338=teil338?Math.max(0,Math.min(1,.5+(i-mitte)/breite)):0
   for(let j=0;j<gruppe.length;j++){
     const a=gruppe[j]
     if(a?.farbe){
       const h=teil338?faktor-.25*(faktor-1)*(j?1-seite338:seite338):faktor
       a.farbe[0]*=h;a.farbe[1]*=h;a.farbe[2]*=h
     }
     else a?.colour?.multiplyScalar(faktor)
   }
 }
 if(pruefen)globalThis.wellenwert212={richtung,lauf,raum,gewichte:werte}
}

const zuge218=new URLSearchParams(suchstand213).get("zug218")==="1"
function pfad218(b){
 const id=b.raum.id,P=b.plate
 const buch={
   barn:[.91,.54,'lampions|lichterkette_2|laterne|lichterkette_1'],
   'elise-indoor':[.50,.095,'dreieck_1a dreieck_1b dreieck_1c blau_links_a blau_rechts_a|dreieck_2a dreieck_2b dreieck_2c led_1|dreieck_3 blau_links_b blau_rechts_b|dreieck_4 led_2 violett_links violett_rechts|dreieck_5 led_3'],
   'elise-yard':[.83,.42,'roehren_links roehren_rechts|reihe_1 wand_links_1 wand_rechts_1|reihe_2 wand_links_2 wand_rechts_2|reihe_3 gegen'],
   waterbridge:[.76,.29,'led_b20 led_b13 led_b09 led_b15 led_b17|led_b05 led_b11 led_b04 led_b01 led_b22 led_b00 led_b03 led_b07 led_b19 led_b14 led_b06 led_b21|led_b08 led_b12|led_b18 led_b02 led_b23 led_b10 led_b16'],
   globe:[.62,.14,'staebe_5 staebe_6|staebe_3 staebe_4|staebe_1 staebe_2'],
   trezor:[.69,.22,'blitz_decke_1|blitz_rohr|blitz_decke_2|blitz_decke_3'],
   rombus:[.34,.058,'boxen_links boxen_rechts streif_boden|traeger_1|leisten_links_1 leisten_rechts_1 traeger_2|leisten_links_2 leisten_rechts_2 traeger_3'],
   housegarden:[.73,.26,'spots_links spots_rechts|pflanzen_links pflanzen_rechts|lichterkette_2|lichterkette_1 gegenlicht'],
   kstreet:[.65,.18,'neon_oben_1 laternen_vorn|neon_oben_2|neon_oben_3|neon_oben_4 laternen_hinten'],
   kisskat:[.55,.105,'flut_vorn lauf_1|tuch_a flut_links flut_rechts|tuch_b lauf_2|tuch_c lauf_3 flut_hinten'],
   berghall:[.405,.066,'reihe_1 decke_1 rand_links_1 rand_rechts_1|reihe_2 decke_2 rand_links_2 rand_rechts_2|reihe_3 decke_3 rand_links_3 rand_rechts_3|reihe_4 decke_4 rand_links_4 rand_rechts_4'],
   sunrise:[.78,.34,'rohr_1 rohr_2|decke_b1 decke_c1|decke_b2 decke_c2|decke_b3 decke_c3 gegen']
 }
 if(!Object.hasOwn(buch,id))return {P,id}
 const [ruhe,senke,pfad]=buch[id],reihe=pfad.split('|').map(s=>s.split(' '))
 const lampen=[]
 for(let i=0;i<P.groups.length;i++){
   const name=P.groups[i].name
   if(!name||/^(?:notausgang|tafel|pultlicht|bildschirm|fenster|himmel|sonne|aussen|ritzen|strahl_|rollo|fassade|platz_|vollweiss|blender|blinder)/.test(name))continue
   const j=reihe.findIndex(r=>r.includes(name))
   if(j===-1&&/^blitz/.test(name))continue
   const seite=name.includes('links')?-1:name.includes('rechts')?1:0
   lampen.push({i:3*i,j,x:j/(reihe.length-1),seite,name})
 }
 return {P,id,ruhe,senke,lampen,n:reihe.length,grad:0}
}
function spiel218(b,z,w,H,hinten,dt){
 const id=b.raum.id,P=b.plate
 if(!b.pfad218||b.pfad218.id!==id||b.pfad218.P!==P)b.pfad218=pfad218(b)
 const p=b.pfad218,a=z.wellenlauf212
 if(!p.lampen||!z.frei218||z.schlaglicht||z.blitz!=null||z.blitzBand||z.kante&&!(id==='elise-yard'&&z.kante.hofTag223)||z.pixel||z.nah?.noten){
    p.grad=0;fokus218(z,H,id,null,hinten);return
 }
 const art=a?.art, q=Number.isFinite(z.bahn226)?z.bahn226/3:a?.richtung===-1?1-a.lauf:a?.lauf??0
 const kraft=a?.kraft||0
 const ziel=art==='drop'?.58:1
 p.grad+= (ziel-p.grad)*(1-Math.exp(-Math.max(0,dt)*3.1))
 if(a?.pruefen)p.grad=1
 const sanft=z.sanft!==false
 const geste=Math.min(1,kraft*(art==='taste'?1.01:1.24))
 const puls=z.puls?.echt?Math.max(0,Math.min(1,z.puls.kick||0)):0
 const akt=1+(p.ruhe-1)*p.grad
 const leise=akt+(p.senke-akt)*geste
 // Keine aktivierte Lampe erhält eine fremde Signalfarbe. Die aktuelle
 // Musik bestimmt den Puls. Ein Echo läuft um drei Viertelschläge nach.
 function glocke(d){
   d=Math.min(1,Math.abs(d))
   return 1-d*d*(3-2*d)
 }
 for(const l of p.lampen){
   const {i,j,seite}=l
   const hell=Math.max(w[i],w[i+1],w[i+2])
   if(!(hell>0))continue
   let f=j<0&&['elise-yard','barn','sunrise'].includes(id)?leise*(1-.18*geste):leise
   // Gegenlicht streut konstruktionsbedingt bis zur ersten Reihe.
   // Im Saal gehören die fernen Lampen ausschließlich der Rückwand.
   if((id==='rombus'||id==='berghall')&&l.name.startsWith('gegen'))f=leise*(1-.59*geste)
   if(j>=0){
     const x=(l.x-(id==='globe'?(art==='taste'&&q>0&&q<2/3?1.125*q*q:Math.max(0,(3*q-1)/2)):q))*(p.n-1)
     const breit=art==='aufbau'?.92:art==='tausch'?1.32:1.09
     // Der zweite Impuls folgt der tatsächlichen Echoverzögerung.
     const echo=(p.n-1)*(a?.echoNach225??.75)/(a?.dauer||4)
     const folge=art==='echo'?.54*glocke((x+echo)/.68):0
     const ort=x
     const laterne236=id==='kstreet'&&art==='taste'&&(l.name==='laternen_vorn'||l.name==='laternen_hinten')
     const band=laterne236?glocke(l.name==='laternen_vorn'?q:1-q):Math.min(1,glocke(ort/breit)+folge)
     // Eine nahe aktive Lichtleiste wird bis an den Träger durchgereicht.
     // Alle Paare holen die Farbe aus der laufenden Lichtregie.
     if((id==='rombus'||id==='berghall')&&band>0){
       const leiste=l.name.startsWith('leisten_')||l.name.startsWith('rand_')
       const traeger=l.name.startsWith('traeger_')||l.name.startsWith('decke_')
       if(leiste||traeger){
         const ziel=leiste?.195:id==='rombus'?.1225:.245
         const dosierung=band*geste*(art==='taste'?.57:.92)
         f+=dosierung*Math.max(0,ziel-hell)/(hell+.008)
       }
     }
     const leistung=(laterne236?2.08:art==='taste'?1.33:art==='aufbau'?1.85:2.52)*(sanft?1:1.18)
     f+=geste*band*leistung*(.98+.055*puls)*(id==='rombus'&&l.name==='traeger_3'?.54:id==='kisskat'?(l.name==='flut_rechts'?.56:l.name==='flut_links'?.72:1):1)
     if(art==='hoehen'&&a.richtung===-1&&a.raum===id&&f>leise&&
        (id==='globe'||id==='waterbridge')&&z.zonen212?.length===4){
       const paar=z.zonen212[id==='globe'?j+1:j]
       if(paar?.length===2&&paar[0]?.quellen?.length&&paar[1]?.quellen?.length){
         const links=paar[0].quellen.includes(i),rechts=paar[1].quellen.includes(i)
         if(links!==rechts){
           const anteil=Math.max(0,Math.min(1,.5+x/breit))
           f-=.25*(f-leise)*(links?anteil:1-anteil)
         }
       }
     }
   }
   if(id==='kisskat'&&l.name==='bild_hinten')f*=1-.48*geste
   if(id==='trezor'&&z.moment==='ankommen'&&
      (l.name==='rot_pult'||l.name==='rot_gang'||l.name==='blau_punkte'))f+=Math.max(0,akt-f)*.76*geste
   if(id==='trezor'&&z.moment==='ankommen'&&l.name==='arbeit'&&geste>0)
     f+=Math.max(0,akt-f)*geste*glocke(q*3/1.09)
   if(id==='trezor'&&l.name==='blau_punkte'&&art==='taste'&&
      (z.moment==='ankommen'||z.moment==='groove'))f=akt
   if(id==='trezor'&&l.name.startsWith('blitz'))f=Math.min(f,1)
   else if(f>1)f=1+Math.min(f-1,(sanft?.52:.70)/hell)
   if(id==='rombus'&&l.name==='streif_boden')f=Math.min(.59,f)
   w[i]*=f;w[i+1]*=f;w[i+2]*=f
 }
 // Ruhigere Zwischenphasen. Die Automatik im Raum behält ihr Motiv.
 const fuellung=1-p.grad*(1-p.ruhe)*.80
 for(let i=0;i<hinten;i++)H[i].colour.multiplyScalar(fuellung+(1-fuellung)*geste)
 for(const h of b.lichter.ball.lamps)h.colour.multiplyScalar(1-.48*geste)
 fokus218(z,H,id,a??z.auslauf227,hinten,b)
 if(a&&geste>0&&['elise-indoor','elise-yard','berghall','kisskat'].includes(id)){
   // Schmale, real auf die Gäste zielende Kegel im kurzen Club.
   // Das zusätzliche Licht ist proportional zum vorhandenen Kegel.
   for(let j=0;j<hinten;j++){
     const h=H[j],c=h.colour,spitze=Math.max(c.x,c.y,c.z)
     if(!(spitze>0))continue
     if(id==='elise-indoor'&&spitze<5.2)c.multiplyScalar(1+geste*Math.min(.94,5.2/spitze-1))
     const t=-h.target.z
     if(id==='elise-yard'&&z.kante?.hofTag223&&spitze<6.4)
       c.multiplyScalar(1+geste*Math.min(1.38,6.4/spitze-1))
     if(id==='berghall'&&t>13&&q>.66){
       const end=glocke((1-q)*3)
       const g=1+.085*geste*end
       h.angle*=g
       h.schein*=1+.28*geste*end
     }
     if(id==='kisskat'&&t>4.1&&t<8.5&&spitze<7.5)
       c.multiplyScalar(1+geste*Math.min(.66,7.5/spitze-1))
   }
 }
 if(id==='elise-indoor'){elise229(z,H,hinten,geste);kabine235(z,H,hinten)}
 if(a?.pruefen&&globalThis.wellenwert212)globalThis.wellenwert212.anzahl=p.lampen.length
}
function fokus218(z,L,raum,welle,hinten=L.length,b1153){
  if(!welle){fokus218.speicher?.delete(L);return}
  const id=typeof raum==='string'?raum:raum?.id??raum?.name
  const g=z.zonen212,{lauf,richtung,kraft,art}=welle
  if(g?.length!==4||!Number.isFinite(lauf)||(!(kraft>0)&&!(z.pan214>0&&Number.isFinite(z.bahn226)))||!Number.isFinite(kraft)||
     (richtung!==1&&richtung!==-1)||welle.raum&&welle.raum!==id||
     z.nah?.noten||z.schlaglicht||z.blitz!=null||z.blitzBand||z.pixel||z.kante&&!(id==='elise-yard'&&z.kante.hofTag223)||
     z.vier||z.getragen||z.gipfel||z.moment==='halt'||z.moment==='rast')return
  // Meter vom Pult, halbe Paarbreite und ggf. seitliche Mitte der Gäste.
  // Die letzte Reihe liegt in den kleinen Räumen vor dem letzten Gerät.
  const plan=fokus218.plan??={
    rombus:[[3.55,.48],[5.83,1.80],[10.38,2.45],[17.04,1.50]],
    berghall:[[3.90,1.65],[5.64,1.77],[8.95,1.85],[16.19,1.65]],
    housegarden:[[3.51,.77],[4.53,1.49],[5.88,1.27],[6.79,.17]],
    kstreet:[[3.74,.56],[5.65,1.02],[8.46,1.42],[10.68,1.21]],
    kisskat:[[3.64,1.01],[4.74,1.48,.19],[6.55,1.30],[10.52,1.56]],
    barn:[[4.11,1.01],[6.24,.98],[8.31,1.02],[10.04,.58]],
    'elise-indoor':[[3.82,1.34],[6.21,1.64,-.20],[7.62,1.36],[9.78,1.44]],
    'elise-yard':[[4.39,1.34,-.16],[8.45,3.10],[13.31,1.42],[18.24,1.70,-.83]],
    sunrise:[[4.15,.16,-.09],[5.67,1.49,.62],[7.36,1.18,1.26],[8.81,.90,1.36]]
  }
  if(!Object.hasOwn(plan,id))return
  const reihen=plan[id],speicher=fokus218.speicher??=new WeakMap()
  let a=speicher.get(L)
  if(!a||a.id!==id){
    a={id,links:new Int8Array(4),rechts:new Int8Array(4),zone:new Int8Array(L.length),
       zeit:-Infinity,mitte:0,breite:new Float64Array(4),versatz:0}
    speicher.set(L,a)
  }
  const {links,rechts,zone}=a
  links.fill(-1);rechts.fill(-1);zone.fill(-1)
  const n=Math.min(hinten,L.length)
  // Sonne212 kennt die fertigen Geräte. Club212 und Front212 kennen die
  // Quellen. Nahbild zieht vor dem Zeichnen die offenen Saalköpfe zusammen.
  let index=0,belegt=0
  for(let i=0;i<n;i++){
    const h=L[i]
    let q=z.strahler?.[i]
    if(z.nah&&hinten<L.length){
      q=null
      while(index<z.strahler?.length){
        const k=z.strahler[index++],c=k.farbe
        if(c[0]+c[1]+c[2]>1e-5){q=k;break}
      }
    }
    if(!(h.colour.x+h.colour.y+h.colour.z>1e-5&&h.angle>0))continue
    for(let j=0;j<4;j++){
      if(!g[j]?.includes(h)&&!(q&&g[j]?.includes(q)))continue
      zone[i]=j;belegt++
      const x=h.position.x
      if(links[j]<0||x<L[links[j]].position.x)links[j]=i
      if(rechts[j]<0||x>L[rechts[j]].position.x)rechts[j]=i
      break
    }
  }
  if(!belegt)return
  const eng=t=>Math.max(0,Math.min(1,t))
  const glatt=t=>(t=eng(t),t*t*(3-2*t))
  const s=Number.isFinite(z.schlag)?z.schlag:0,dt=s-a.zeit
  const jetzt=welle.pruefen||dt<0||dt>.45||!Number.isFinite(z.schlag)
  const ziel=3*eng(richtung===1?lauf:1-lauf)
  // Kein harter Sprung über mehrere Reihen beim Wechsel des Spielgriffs.
  const mitte=z.bahn226??(jetzt?ziel:a.mitte+Math.max(-3.8*dt,Math.min(3.8*dt,ziel-a.mitte)))
  const zug=jetzt?1:1-Math.exp(-dt/.16)
  a.zeit=s;a.mitte=mitte
  const gefuehrt=Number.isFinite(z.bahn226)&&z.pan214>0
  const anteil=gefuehrt?1:glatt(kraft/.48),still=1-anteil
  const takt=z.puls?.echt?eng(z.puls.kick||0):.5+.5*Math.cos(s*2*Math.PI)
  const puls=1-(art==='taste'?.03:.09)*(1-takt)
  a.versatz+=((art==='echo'?.14:art==='tausch'?.075:0)-a.versatz)*zug
  for(let j=0;j<4;j++){
    const k=glatt(.5+.70*richtung*(mitte-j))
    const b=art==='hoehen'?1.06-1.60*k:art==='aufbau'?1-.67*eng(lauf):
      art==='drop'?.36+.85*k:art==='tausch'?.82+.29*k:1
    a.breite[j]+=(b-a.breite[j])*zug
  }
  const start=Math.min(2,Math.floor(mitte)),weg=mitte-start
  const versatz=a.versatz*Math.sin(Math.PI*mitte)
  const licht1153=an1153&&id==='kstreet'&&paar1153(b1153,z,L,welle,mitte,anteil)
  let nah=0
  for(let i=0;i<L.length;i++){
    if(licht1153&&(i===1||i===2))continue
    const h=L[i],c=h.colour,j=zone[i]
    if(i>=n){
      // Die Nahkarte verwendet weiterhin die exakte Achse aus dem Buch.
      // Nur die beiden Pultfüller und Seitenzüge dimmen. Kreuz und
      // Handzeichen bleiben vollständig im Besitz des Nahlichts.
      const K=z.traverse?.koepfe
      if(!K)continue
      while(nah<K.length&&!(K[nah].kraft>0))nah++
      const k=K[nah++]
      if(k?.seite210)
        c.multiplyScalar(still+anteil*.12*glatt(1-mitte))
      else if(k?.watt>0&&k.ton)
        c.multiplyScalar(still+anteil*(.14+.79*glatt(1-mitte)))
      continue
    }
    if(!(c.x+c.y+c.z>1e-5))continue
    if(j<0||i!==links[j]&&i!==rechts[j]){
      if(!(z.pan214<1))c.multiplyScalar(still)
      continue
    }
    const [tiefe,halb,m=0]=reihen[j],o=h.position
    // Ein freier Platz im großen Saal folgt der zugehörigen Schulter.
    // Ein einzelner Mittenspot der kleineren Räume sitzt auf der Achse.
    const einzeln=links[j]===rechts[j]
    const seite=links[j]===rechts[j]?(einzeln?0:Math.sign(o.x-m)):i===links[j]?-1:1
    const w=glatt(weg+seite*versatz)
    const licht=j===start?1-w:j===start+1?w:0
    const gewinn=1+((z.sanft===false?.54:.36)+j*.12)*eng(kraft/.82)
    let x=m+seite*halb*a.breite[j],t=tiefe+seite*versatz*1.35
    const y=1.48-(id==='barn'||id==='kstreet'?.035*t:0)+(id==='sunrise'?.20:0)
    const d=Math.hypot(x-o.x,y-o.y,t+o.z)
    // Besonders im House Garden wechselt ein Fernstrahl in den Nahbereich.
    // Den Spitzenwert dort proportional zur kürzeren Strecke begrenzen.
    const limit=(z.sanft===false?8:3.75)*d*d/Math.max(c.x,c.y,c.z)
    if(an878&&id==='kstreet'&&j===1&&kegel878(z,h,welle,links,mitte,seite,x,t,anteil,licht,gewinn,puls,limit))continue
    const plafond224=(id==='berghall'||id==='rombus')&&j===3&&!einzeln?(id==='rombus'&&art==='taste'?.70:.62):1
    c.multiplyScalar(still+anteil*licht*plafond224*Math.min(gewinn*puls,limit))
    const winkel=Math.min(h.angle,Math.max(.050,Math.min(.18,(id==='rombus'&&j===0?.74:id==='berghall'?(j===0?.60:j===1?.60:j===2?.86:.92):.52+.08*j)/Math.max(1,d))))
    h.angle+=anteil*(winkel-h.angle)
    h.soft+=anteil*(.49-h.soft)
    if(j===0&&z.paar831&&gefuehrt&&art==='taste'&&!einzeln&&
       !z.ruht&&!z.handschluss&&!z.wasserruhe&&z.bogen!=='handruhe'&&
       (id==='rombus'||id==='berghall'&&z.paar831!==2)){
      // Feste Zielpaare in Metern aus der Sitzprobe 935. Rombus
      // öffnet sich bis zum Rand und kehrt über die innere Lücke
      // zurück. Berghall bleibt jede zweite Fahrt auf der Grundachse.
      const r=id==='rombus',p=z.paar831
      const x831=seite*(r?(p===1?1.82:p===2?2.91:.84):(p===1?.60:1.40))
      const t831=r?(p===1?3.71:p===2?4.78:4.41):(p===1?3.34:5.13)
      const d831=(x831-o.x)**2+(y-o.y)**2+(t831+o.z)**2
      if(d831<d*d)c.multiplyScalar(d831/(d*d))
      x=x831;t=t831
      if(an2222&&frei2222(id,z,mitte)){
        // Nur spiegelgleiche bestehende Aufhängungen. Gleiche Farbe,
        // Blende und Leistung wie bei 831. Kein zusätzlicher Kopf.
        x=seite*1.60;t=4.48
        const d2222=(x-o.x)**2+(y-o.y)**2+(t+o.z)**2
        if(d2222<d831)c.multiplyScalar(d2222/d831)
      }
    }
    h.target.x+=anteil*(x-h.target.x)
    h.target.y+=anteil*(y-h.target.y)
    h.target.z+=anteil*(-t-h.target.z)
  }
  if(an853&&gefuehrt&&(id==='rombus'||id==='berghall')&&
     (art==='taste'||art==='aufbau')&&!z.ruht&&!z.handschluss&&!z.wasserruhe&&z.bogen!=='handruhe')
    linien853(L,links,rechts,id,mitte)
  if(arm2330&&id==='kstreet'&&art==='taste'&&welle===z.wellenlauf212)leihlicht2330(z,L,links,rechts,mitte,anteil,arm2330)
  if(an2057&&id==='kstreet'&&art==='taste'&&welle===z.wellenlauf212)achse2057(z,L,links[3],rechts[3],mitte)
  if(an1326&&gefuehrt&&art==='taste'&&id==='berghall')fahrt1326(L,links,rechts,mitte,z)
}

function teile229(H,i,j,halb,anteil){
 const a=H[i],b=H[j],c=a.colour,d=b.colour,t=a.target
 if(!(anteil>0&&c.x+c.y+c.z>1e-5)||!(a.angle>0)||d.x+d.y+d.z>1e-5)return
 const seite=i===3?1:-1
 const mitte=i===3?.36:0
 const dx=t.x+(mitte+seite*halb)*anteil
 const spiegel=dx-2*seite*halb
 const z1=i===3?-7.44:-9.74,z2=i===3?-7.44:-9.74
 const tief=t.z+(z2-t.z)*anteil
 t.z+=(z1-t.z)*anteil
 // Die Geometrie bleibt an der Decke. Beide Kegel treffen dieselbe
 // Schulterebene. Das Spiegelgerät arbeitet nur während des Lichtzugs.
 t.x=dx
 const weg=Math.hypot(dx-a.position.x,t.y-a.position.y,t.z-a.position.z)
 const d2=Math.hypot(spiegel-b.position.x,t.y-b.position.y,tief-b.position.z)
 b.target.set(spiegel,t.y,tief)
 b.angle=Math.min(.18,Math.max(.05,a.angle*weg/Math.max(1,d2)))
 b.soft=a.soft;b.blur=a.blur;b.schein=a.schein;b.gobo=a.gobo;b.roll=a.roll
 // Das zusätzliche Gerät erhält exakt die Hälfte des bereits dosierten
 // Pegels. Die bestehende Restfarbe wird beim Auslaufen zurückgegeben.
 const k=.5*anteil
 const x=(c.x-d.x)*k,y=(c.y-d.y)*k,z=(c.z-d.z)*k
 d.x+=x;d.y+=y;d.z+=z;c.x-=x;c.y-=y;c.z-=z;return true
}
function elise229(z,H,hinten,anteil){
 const ein=z.erstereihe208,g=z.zonen212
 if(!(anteil>0)||hinten!==12||ein?.id!=='elise-indoor'||!ein.fokus||!z.frei218||
    z.nah||z.schlaglicht||z.blitz!=null||z.blitzBand||z.kante||z.pixel||z.vier||
    z.getragen||z.gipfel||z.moment==='halt'||z.moment==='rast'||!z.wellenlauf212||
    g?.[2]?.[0]!==H[3]||g?.[3]?.[0]!==H[6]||!ein.paar229)return
 const x=Math.max(0,Math.min(1,(z.wellenlauf212.kraft-.48)/.135)),k=x*x*(3-2*x)
 const kraft=1-ein.griff229
 if(teile229(H,3,2,.98,k*kraft*kraft*(3-2*kraft)))z.paar232|=4
 if(teile229(H,6,7,1.70,k))z.paar232|=8
}

function kabine235(z,H,hinten){
 const a=z.wellenlauf212,e=z.erstereihe208,g=z.zonen212
 if(!e?.paar229||e.id!=='elise-indoor'||!e.fokus||!z.frei218||
     !a||a.raum!=='elise-indoor'||hinten!==12||z.nah||z.schlaglicht||z.blitz!=null||z.blitzBand||
     z.pixel||z.kante||z.vier||z.getragen||z.gipfel||z.moment==='halt'||z.moment==='rast'||
     g?.[2]?.[0]!==H[3]||g?.[3]?.[0]!==H[6]||!(a.kraft>.32))return
 const t=Math.min(1,(a.kraft-.32)/.34),hub=t*t*(3-2*t)*(z.sanft===false?1:.86)
 for(let i=0;i<12;i++){
   if(i===4||i===5||i===8||i===9||i===2&&!(z.paar232&4)||i===7&&!(z.paar232&8))continue
   const h=H[i],c=h.colour,peak=Math.max(c.x,c.y,c.z)
   if(!(peak>0)||!(h.angle>0))continue
   const p=h.position,b=h.target,dist=(p.x-b.x)**2+(p.y-b.y)**2+(p.z-b.z)**2
   const f=i>=10?.21:i<=1?.30:i<=3?.51:.43
   const budget=Math.min(dist*f,i>=10?1.8:4.7,10/peak)
   const k=hub*(i===2||i===3?1-e.griff229:1)
   if(!(budget>1))continue
   c.multiplyScalar(1+k*(budget-1))
   h.schein*=1+k*.58
 }
}

function kopfpaar287(b,z,H){
 const e=z.elise287
 if(!e||z.moment!=='einlass'||z.nah||z.schlaglicht||z.blitz!=null||z.blitzBand||
    z.pixel||z.vier||z.getragen||z.gipfel||z.ruht||z.wellenlauf212||z.erstereihe208?.kraft>0)return
 const id=b.raum.id,hof=id==='elise-yard'
 if(e.raum!==id||(!hof&&id!=='elise-indoor')||H.length<12||b.raum.strahler.length!==10||
    z.kante&&!(hof&&z.kante.hofTag223))return
 const t=z.schlag-e.ab
 if(!(t>=0&&t<1.46))return
 const sanft=z.sanft!==false
 // Die vorherige Hüllkurve trägt bis in den nächsten Anschlag hinein.
 const a=Math.min(1,t/(sanft?.245:.155)),r=Math.max(0,(t-.28)/1.18)
 const hub=a*(2-a)*(1-r*r*(3-2*r))
 const alt=z.schlag-e.vor
 const u=Math.min(1,Math.max(0,alt/(sanft?.245:.155)))
 const v=Math.max(0,Math.min(1,(alt-.28)/1.18))
 const spur=u*(2-u)*(1-v*v*(3-2*v))
 const carry308=e.start308
 const ziel308=Math.min(1.19,Math.max(hub,spur)+.19*hub*spur)
 const betont=carry308&&a<1?carry308.hell+(ziel308-carry308.hell)*a*(2-a):ziel308
 if(!(betont>0))return
 const innen307=hof?0:weg307(z.schlag,e)
 const lauf308=(carry308?.seite??0)*(1-a)*(1-a)
 for(let j=0;j<2;j++){
   const h=H[10+j],seite=2*j-1
   const x=(hof?-.16:0)+seite*(1.34-.40*innen307),d=hof?4.39:3.82-.43*innen307
   const p=h.position
   p.set(seite*(hof?1.75:1.50),hof?4.78:3.84,hof?-2.5:-2.38)
   h.slot=-1
   const y=1.48,abstand=(x-p.x)**2+(y-p.y)**2+(d+p.z)**2
   h.target.set(x,y,-d)
   h.angle=Math.atan((hof?1.08:.94)/Math.sqrt(abstand))
   h.soft=.61;h.schein=hof?.066:.136;h.blur=0;h.roll=0;h.gobo=-1
   const folgt=e.hand===(j?'r':'l')
   const k=betont*(1+lauf308*seite+(folgt?1:-1)*.056*hub)*(sanft?1:1.10)*(hof?.435:.65-.084*innen307)*abstand
   if(hof)h.colour.set(k,k*.85,k*.71)
   else h.colour.set(k*.72,k*.59,k)
 }
}

function weg307(s,e){
 if(!e||!Number.isFinite(s)||!Number.isFinite(e.ab))return 0
 const t=s-e.ab
 if(!(t>=0&&t<1.46))return 0
 const folge=e.ab-e.vor
 if(!(folge>=0&&folge<1.46))return 0
 const von=e.von307||0
 const an=Math.min(1,t/.58),ab=Math.min(1,Math.max(0,(t-.67)/.79))
 return (von+(1-von)*an*an*(3-2*an))*(1-ab*ab*(3-2*ab))
}

function streifpaar330(b,z,H) {
 if(!z?.lampion321||z.moment!=='einlass'||z.nah||z.schlaglicht||z.blitz!=null||z.blitzBand||z.blitzTanz||
    z.blendeHalten||z.pixel||z.kante||z.laser||z.vier||z.getragen||z.gipfel||z.ruht||
    z.wellenlauf212||z.erstereihe208?.kraft>0||z.handschluss||!z.licht)return
 const d=b.raum
 if(d?.id!=='kstreet'||d.strahler?.length!==10||!(H?.length>=12))return
 const laternen=d.raum?.laternen
 if(!(laternen?.length>=8)||!d.gruppen)return
 const l=laternen[7],r=laternen[6]
 if(l.gruppe!=='laternen_vorn'||r.gruppe!==l.gruppe||!(l.ort?.[0]<0&&r.ort?.[0]>0))return
 for(let j=0;j<2;j++){
   const h=H[10+j],c=h?.colour
   if(!h?.position||!h.target||c?.x!==0||c.y!==0||c.z!==0)return
   const o=(j?r:l).ort
   if(!(o[2]>2&&o[2]<2.21&&o[1]>4&&o[1]<10&&Math.abs(o[0])<4))return
 }
 const k=3*d.gruppen.findIndex(g=>g.name==='laternen_vorn')
 if(k<0)return
 const w=z.licht, rot=w[k],gruen=w[k+1],blau=w[k+2]
 const spitze=Math.max(rot,gruen,blau)
 if(!(spitze>0&&Number.isFinite(spitze)&&Math.min(rot,gruen,blau)>=0))return
 const a=Math.min(1,(.2126*rot+.7152*gruen+.0722*blau)/.012)
 const k330=(z.sanft===false?.68:.55)*a*a*(3-2*a)/spitze
 const fuehrt=z.fuehrt330==='l'?-1:z.fuehrt330==='r'?1:0
 const hand359=Number.isFinite(z.seite359)?Math.max(-1,Math.min(1,z.seite359)):fuehrt
 for(let j=0;j<2;j++){
   const h=H[10+j],seite=j*2-1,o=(j?r:l).ort
   const x=j?.84:-.92,y=j?1.42:1.55,tiefe=j?3.77:3.13
   const d2=(o[0]-x)**2+(o[2]-y)**2+(o[1]-tiefe)**2
   h.position.set(o[0],o[2],-o[1])
   h.target.set(x,y,-tiefe)
   h.angle=Math.atan(1.05/Math.sqrt(d2))
   h.soft=.64;h.slot=-1;h.schein=0;h.gobo=-1;h.blur=0;h.roll=0
   const gain=k330*d2*(fuehrt?.785+.325*seite*hand359:1)
   h.colour.set(gain*rot,gain*gruen,gain*blau)
 }
}

function schub409(n,z,dt,ruht){
 n.einsatz409=false
 if(n.art!==2)return
 const s=z.schlag
 if(n.beat409===s)return
 const neu=n.beat409==null||s<n.beat409-.02||s-n.beat409>8
 const m=z.moment
 if(neu)Object.assign(n,{typ409:null,folge409:0,bereit409:false,zeit409:10,plus409:0,seit409:-Infinity})
 n.beat409=s
 if(n.typ409!==m){
   n.typ409=m
   if(m==='aufbau')n.bereit409=(n.folge409++%2)===0
 }
 const an=m==='aufbau'||m==='groove'||m==='klein'||m==='rollen'
 if(ruht||!an||z.getragen||z.vier||z.gipfel||n.sperre||!(z.nebel>0)){
   n.zeit409=10;n.plus409=0;return
 }
 const passend=m==='aufbau'?n.bereit409&&z.fortschritt>=.67:
   (m==='groove'||m==='rollen')&&s-n.seit409>112&&z.maschine>.23
 if(passend&&n.stoss>.22&&n.dichte>.008&&s-n.seit409>48){
   n.einsatz409=true;n.zeit409=0;n.seit409=s;n.bereit409=false
 }
 n.zeit409+=Math.min(.1,Math.max(0,dt||0))
 const a=n.zeit409
 const v=Math.max(0,Math.min(1,a/.72,(3.45-a)/1.35))
 n.plus409=v*v*(3-2*v)
}

function schliff419(funkeln,faktor){
 const mat=funkeln.mesh.material
 const a='pc_fragColor=vec4(c*(f.w*w.x*w.y*saltSparkle),0.);'
 if(!mat.fragmentShader.includes(a))throw Error('Kugellicht 419')
 mat.uniforms.schliff419={value:0};mat.uniforms.kstreet548={value:0}
 mat.blendDst=faktor
 mat.fragmentShader='uniform highp float schliff419, kstreet548;\n'+mat.fragmentShader.replace(a,a+`
   if(schliff419>0.){
     // Gemeinsame Verschattung der Fugen, diffuse Reflexe und einzelne
     // farbige Felder. Oberflächenbewegung kommt direkt von saltFacet.
     vec3 lampe419=vec3(0.);
     for(int i=0;i<saltBallCount;i++)lampe419+=saltBallColour[i]*saltSparkle;
     float hell419=max(lampe419.r,max(lampe419.g,lampe419.b));
     float an419=smoothstep(.002,.15,hell419)*schliff419;
     vec3 ton419=lampe419/max(.02,hell419);
     float kachel419=w.x*w.y;
     float flanke419=max(0.,dot(m,vec3(-.69,.2,.695)));
     float dach419=max(0.,dot(m,vec3(.62,.67,-.407)));
     float zur419=flanke419*flanke419*flanke419+.76*dach419*dach419;
     float spiegel419=(.009+.078*zur419)*kachel419*f.w;
     float deck419=.68*an419;
     if(kstreet548>0.){
       deck419=.82*an419;
       spiegel419*=clamp(.19+.90*f.w,.64,1.27);
     }
     pc_fragColor.rgb+=deck419*spiegel419*mix(vec3(.78,.84,1.),ton419,.60);
     pc_fragColor.a=deck419;
   }
 `)
}

const grund424={"barn":[0.83,0.77,"laterne lampions lichterkette_1 lichterkette_2"],"elise-indoor":[0.83,0.71,"arbeit boxen rost"],"elise-yard":[0.83,0.77,"laub_kastanie laub_ahorn laternen"],"waterbridge":[0.86,0.79,"bar led_sicht"],"globe":[0.69,0.67,"theke_warm theke_rot wand arbeit boxen"],"trezor":[0.76,0.7,"rot_gang blau_punkte arbeit"],"rombus":[0.65,0.58,"arbeitslicht keller saeulen_links saeulen_rechts streif_boden boxen_links boxen_rechts"],"housegarden":[0.72,0.69,"wand stehlampen popcorn fransenlampe kronleuchter pflanzen_links pflanzen_rechts pflanzen_hinten bar"],"kstreet":[0.72,0.64,"laternen_hinten laternen_vorn lampions lichterketten"],"kisskat":[0.54,0.53,"schwarzlicht tuch_a tuch_b tuch_c bild_hinten bar segel buehne flut_hinten"],"berghall":[0.63,0.63,"treppe unten oben arbeit bar fassade nischen boxen"],"sunrise":[0.78,0.74,"theke isolator regal boxen bild industrie arbeit"]}
function werte424(r,z,w,dt){
 const id=r.raum.id,regie=grund424[id]
 if(!regie||!z.moment||!Number.isFinite(z.schlag)||z.blitz!=null||z.blitzBand)return 1
 let q=r.saalluft424
 if(q?.ort!==r.raum){
  const maske=regie[2].split(' ').map(g=>3*r.gruppen.indexOf(g)).filter(i=>i>=0)
  q=r.saalluft424={ort:r.raum,maske,offen:0,seit:-1e8,ab:-1e8,beat:-1e8}
 }
 const s=z.schlag
 if(s<q.beat-.03){q.seit=q.ab=-1e8;q.offen=0;q.vorher=null}
 const m=z.moment
 if(m==='drop'&&q.vorher!=='drop'&&z.gipfel&&s-q.seit>=144&&!z.getragen){
    q.ab=q.seit=s
 }
 const seit=s-q.ab
 // Die Musik darf am herausgehobenen Höhepunkt die Tiefe kurz zeigen.
 // Nur die vom Lichtbuch bereits gesetzten Quellen kehren auf Normalpegel zurück.
 const u=Math.max(0,Math.min(1,seit/1.35,(7-seit)/2.7))
 const ziel=z.getragen||z.wasserruhe||z.bogen==='handruhe'?1:
    (m==='drop'||m==='rollen')?u*u*(3-2*u):0
 const dt424=q.beat===s?0:Math.min(.1,Math.max(0,dt||0))
 q.beat=s;q.vorher=m
 q.offen+=(ziel-q.offen)*(1-Math.exp(-dt424/.23))
 if(z.getragen||z.wasserruhe||z.bogen==='handruhe')return 1
 let f=regie[0]+(1-regie[0])*q.offen
 if(an853&&(id==='rombus'||id==='berghall')){
   const still853=m==='groove'||m==='klein'
   const alt853=q.senke853??0
   const frei853=!z.schlaglicht&&!z.pixel&&!z.gipfel&&!z.vier&&
     (still853||m==='aufbau'||m==='break'||m==='uebergang')
   q.senke853=frei853?alt853+((still853?1:0)-alt853)*(1-Math.exp(-dt424/.72)):0
   f*=1-q.senke853*(id==='rombus'?.18:.15)
 }
 for(const i of q.maske){
   const spitze=Math.max(w[i],w[i+1],w[i+2])
   const hand=Math.min(1,Math.max(0,(spitze-.62)*1.62))
   const faktor=f+(1-f)*hand
   w[i]*=faktor;w[i+1]*=faktor;w[i+2]*=faktor
 }
 return regie[1]+(1-regie[1])*q.offen
}

function linien853(L,links,rechts,id,mitte){
 const t=mitte/3,stahl=id==='berghall'
 // Rombus von Kornblau nach Violett, Berghall von Stahlblau nach Eis.
 const r=stahl?.26-.08*t:.36+.43*t
 const g=stahl?.53+.27*t:.64-.24*t
 for(let j=0;j<4;j++){
   const l=links[j],h=rechts[j]
   if(l<0||h<0||l===h)continue
   const a=L[l].colour,b=L[h].colour
   // Gemeinsamer Pegel unter beiden Kanalschranken. Kein Nachzünden
   // stillgelegter Geräte, auch wenn ein Paar gerade die Reihe wechselt.
   const blau=Math.min(a.z,b.z,a.x/r,b.x/r,a.y/g,b.y/g)
   if(!(blau>0))continue
   a.x=b.x=Math.min(a.x,b.x,r*blau)
   a.y=b.y=Math.min(a.y,b.y,g*blau)
   a.z=b.z=blau
 }
}

function zug866(n,z,vor,ruht,ziel){
 const t=z.takt803,m=z.moment
 const seit=Number.isFinite(t)&&t>=32?(t-32)%64:Infinity
 const lang=n.art===2?3:n.art===1?2.5:2
 if(ziel>0||z.maschine!==0||ruht||!(z.nebel>0)||n.sperre||
    (m!=='groove'&&m!=='rollen')||seit>=lang||
    z.pixel||z.blitz!=null||z.blitzBand||z.blendeHalten||z.schlaglicht||
    z.getragen||z.vier||z.gipfel||z.wasserruhe||z.bogen==='handruhe'){
   n.zug866=false
   return ziel
 }
 // Nur beim Überqueren der Phrasengrenze. Eine Sperre mitten im Zug
 // schließt ihn für den Rest der Phrase. Keine nachgeholten Einsätze.
 if(seit<.5&&Number.isFinite(vor)&&z.schlag-vor>seit+1e-6)
   n.zug866=n.dichte===0&&n.stoss===0
 return n.zug866?(n.art===2?.21:n.art===1?.19:.17):0
}

function seite840(n,raum,z,ruht){
 const t=z.takt803,m=z.moment
 if(!n.aktiv||raum!=='trezor'&&raum!=='elise-indoor'&&raum!=='kstreet')return false
 if(!Number.isFinite(t)||t<0||!(m==='groove'||m==='rollen')||
    ruht||n.sperre||n.stoss!==0||n.dichte!==0||z.maschine!==0||
    !(z.nebel>0)||z.blitz!=null||z.blitzBand||z.blendeHalten||z.pixel||
    z.schlaglicht||z.getragen||z.vier||z.gipfel||z.wasserruhe||
    z.bogen==='handruhe'||z.gegenlicht?.mal===0){
   n.fenster840=null
   return false
 }
 let q=n.fenster840
 if(!q||q.raum!==raum||q.m!==m||t<q.t||t-q.t>.5){
   n.fenster840={raum,m,t,klar:t,ab:null}
   return false
 }
 // Erster Versuch nach vier Takten. Später nur zwischen den leichteren
 // Zwischenstößen und der Maschine. Drei klare Schläge vor dem Einsatz.
 const ab=t<52?16:52+64*Math.floor((t-52)/64)
 if(q.t<ab&&t>=ab&&ab-q.klar>=3)q.ab=ab
 q.t=t
 if(q.ab===null)return false
 const dauer=n.art===1?5:n.art===2?6:4
 const u=(t-q.ab)/dauer
 if(u>=1){q.ab=null;return false}
 const weich=x=>x*x*(3-2*x)
 const h=weich(Math.min(1,u/.28,(1-u)/.60))
 q.druck=h*(n.sanft?.43:1)*(n.art===1?.15:n.art===2?.14:.12)
 q.phase=weich(u)*(n.art===1?.34:n.art===2?.42:.31)
 q.seite=ab===16||Math.floor((ab-52)/64)%2===1?1:-1
 return q.druck>0
}

function kreuz847Bild(r,H){
 const id=r?.id
 if(id!=='rombus'&&id!=='berghall'&&id!=='barn')return
 const k=r.kamera,o=k?.ort,b=k?.blick
 if(!o||!b||!(k.fov>0&&r.breite>0&&r.hoehe>0))return
 const dx=b.x-o.x,dy=b.y-o.y,dz=b.z-o.z,l=Math.hypot(dx,dz),d=Math.hypot(l,dy)
 if(!(l>0))return
 const f=.5/Math.tan(k.fov*Math.PI/360)
 function punkt(p){
   const x=p.x-o.x,y=p.y-o.y,z=p.z-o.z
   const vor=(dx*x+dz*z)/l,tiefe=(l*vor+dy*y)/d
   if(!(tiefe>(k.nah??.05)))return
   return [f*r.hoehe/r.breite*(dx*z-dz*x)/(l*tiefe),f*(l*y-dy*vor)/(d*tiefe)]
 }
 function weich(x,a,b){
   const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
   return t*t*(3-2*t)
 }
 const spuren=[]
 for(const h of H){
   const c=h.colour,pegel=Math.max(c.x,c.y,c.z)
   if(!(pegel>1&&h.angle>0&&h.angle<.0873))continue
   const weiss=Math.min(c.x,c.y,c.z)/pegel
   if(!(weiss>.55))continue
   const a=punkt(h.position),b=punkt(h.target)
   if(!a||!b)continue
   const u=b[0]-a[0],v=b[1]-a[1],weg=Math.hypot(u,v)
   if(!(weg>.005))continue
   const kraft=weich(weiss,.55,.72)*weich(h.angle,.0873,.0611)*weich(pegel,1,4)*weich(weg,.005,.08)
   spuren.push({c,x:a[0],y:a[1],u,v,weg,kraft,mix:0})
 }
 // Vor und hinter der Kreuzung sanft ein- und ausblenden. Bei drei
 // Strahlen gilt die stärkste Überlappung. Kein mehrfaches Abdunkeln.
 for(let i=1;i<spuren.length;i++)for(let j=0;j<i;j++){
   const a=spuren[i],b=spuren[j],D=a.u*b.v-a.v*b.u
   const sinus=Math.abs(D)/(a.weg*b.weg)
   if(sinus<=.16)continue
   const x=b.x-a.x,y=b.y-a.y,t=(x*b.v-y*b.u)/D,q=(x*a.v-y*a.u)/D
   const rand=Math.min(t,1-t,q,1-q)
   if(rand<=-.2)continue
   const w=Math.min(a.kraft,b.kraft)*weich(sinus,.16,.35)*weich(rand,-.2,0)*
     weich(Math.abs(a.x+t*a.u),.3,.18)*weich(Math.abs(a.y+t*a.v),.38,.26)
   a.mix=Math.max(a.mix,w)
   b.mix=Math.max(b.mix,w)
 }
 for(const s of spuren){
   const c=s.c,m=s.mix
   if(!(m>0))continue
   if(id==='barn'){
     // Die Birne des Lichtbuchs, ohne Eingriff in Sonne oder Himmel.
     const rot=.86*c.x
     c.x+=m*(rot-c.x)
     c.y+=m*Math.min(0,.80*rot-c.y)
     c.z+=m*Math.min(0,.52*rot-c.z)
   }else{
     // Mittlere Töne der Linien 853. Keine Komponente wird angehoben.
     const blau=.80*c.z
     c.x+=m*Math.min(0,(id==='rombus'?.575:.22)*blau-c.x)
     c.y+=m*Math.min(0,(id==='rombus'?.52:.665)*blau-c.y)
     c.z+=m*(blau-c.z)
   }
 }
}

function fensterPlan865(d,p,sonne){
 if(d?.id!=='rombus'||d.raum?.sonne?.gruppe!=='fenster_hoch')return null
 const glas=p.index('fenster_hoch'),himmel=p.index('himmel_nacht')
 if(glas!==sonne||!Number.isInteger(glas)||!Number.isInteger(himmel)||
    glas<0||himmel<0||glas===himmel||3*Math.max(glas,himmel)+2>=p.weights.length)return null
 return {glas:3*glas,himmel:3*himmel}
}
function fensterLicht865(w,p){
 const g=p.glas,h=p.himmel
 w[g]=w[g+1]=w[g+2]=0
 w[h]*=.08
 w[h+1]*=.08
 w[h+2]*=.08
}

function kegel878(z,h,welle,links,mitte,seite,x,t,anteil,licht,gewinn,puls,limit){
 if(links[0]>=0||links[1]<0||!(mitte>=0&&mitte<1)||!seite||z.moment!=='groove'||
    welle.art!=='taste'||welle.raum!=='kstreet'||welle.pruefen||!z.frei218||
    z.nah||z.ruht||z.handschluss||z.wasserruhe||z.bogen==='handruhe'||
    z.schlaglicht||z.kante||z.blitz!=null||z.blitzBand||z.pixel||z.getragen||z.vier||z.gipfel)return false
 const c=h.colour,o=h.position,maximum=Math.max(c.x,c.y,c.z)
 if(!(maximum>1e-5&&h.angle>0&&anteil>0&&licht>=0&&licht<1))return false
 // Die vorhandene Kurve gibt der ersten Station 1-licht Gewicht.
 // In der zweiten Station liegen beide Verfahren wieder deckungsgleich.
 const v=1-licht
 x+=(seite*.56-x)*v
 t+=(3.74-t)*v
 const y=1.48-.035*t,d=Math.hypot(x-o.x,y-o.y,t+o.z)
 const deckel=(z.sanft===false?8:3.75)*d*d/maximum
 const basis=1-anteil+anteil*licht*Math.min(gewinn*puls,limit,deckel)
 const zug=anteil*v*Math.min(gewinn*puls,deckel)
 // Auch bei hellem Grundton nur eine farbige Öffnung. Bereits bunte
 // Köpfe behalten ihren Farbton. Helle neutrale Geräte werden bernsteinfarben.
 const bunt=Math.min(c.x,c.y,c.z)/maximum<=.55
 c.y=c.y*basis+zug*(bunt?c.y:Math.min(c.y,.62*c.x))
 c.z=c.z*basis+zug*(bunt?c.z:Math.min(c.z,.30*c.x))
 c.x*=basis+zug
 const winkel=Math.min(h.angle,Math.max(.05,Math.min(.18,(.60-.08*v)/Math.max(1,d))))
 h.angle+=anteil*(winkel-h.angle)
 h.soft+=anteil*(.49-h.soft)
 h.target.x+=anteil*(x-h.target.x)
 h.target.y+=anteil*(y-h.target.y)
 h.target.z+=anteil*(-t-h.target.z)
 return true
}

function wahl879(dokument) {
  try {
    const werte = new URL(dokument).searchParams.getAll('vorlicht879')
    if (werte.length === 1 && (werte[0] === '4' || werte[0] === '8')) return Number(werte[0])
  } catch {}
  return 0
}
const versuch879 = wahl879(globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.name ?? globalThis.location?.href)

function wahl882(b,d,versuch879,welt){
  try{
    const start=welt.performance?.getEntriesByType?.('navigation')?.[0]?.name??welt.location?.href
    const q=new URL(start).searchParams
    // Der Vergleich der Fensterausgabe braucht auf beiden Seiten acht Vollbilder.
    if(q.has('aufbau881')||((q.has('hdr850')||b._hdr850)&&!sdr1502(b,d,q,welt))||!b.lens||b.lens.output||
       b.stage?.pass!==b.lens||b.stage.lost||b.stage.disposed||b.frueh===false||
       b.nr!==0||b.raum!==d)return 8
    if(q.has('vorlicht879'))return versuch879===4?4:8
    if(b.vorhang1273===2&&d?.id==='trezor')return 4
    return d?.id==='rombus'&&b.gruppen?.length===29?4:8
  }catch{return 8}
}

function wahl881(welt){
  try{
    const start=welt.performance?.getEntriesByType?.('navigation')?.[0]?.name??welt.location?.href
    const werte=new URL(start).searchParams.getAll('aufbau881')
    return werte.length===1&&werte[0]==='1'
  }catch{return false}
}
function deckend881(dokument){
  const fenster=dokument?.defaultView
  if(!fenster||dokument.hidden)return false
  const menue=dokument.getElementById('einlass')
  const e=menue??dokument.getElementById('warten')
  if(!e||!e.isConnected||e.hidden||e.parentElement!==dokument.body)return false
  if(menue&&!menue.querySelector('.plakat-aufbau:not([hidden])'))return false
  const s=fenster.getComputedStyle(e)
  if(s.position!=='fixed'||Number(s.zIndex)<2||!Number.isFinite(Number(s.zIndex))||
    s.display==='none'||s.visibility!=='visible'||s.opacity!=='1'||s.clipPath!=='none'||
    s.filter!=='none'||s.maskImage!=='none'||s.mixBlendMode!=='normal'||s.transform!=='none'||
    !/^rgb\(\d+, \d+, \d+\)$/.test(s.backgroundColor))return false
  const r=e.getBoundingClientRect()
  return r.left<=0&&r.top<=0&&r.right>=fenster.innerWidth&&r.bottom>=fenster.innerHeight
}
function bild881(stage,i,aktiv,dokument){
  const r=stage.renderer,l=stage.pass
  if(!aktiv||(i&7)===0||(i&7)===7||!r?.isWebGLRenderer||stage.lost||stage.disposed||
     !l?.main?.scissor?.clone||l.output||r.getRenderTarget()!==null||r.getScissorTest()||
     !deckend881(dokument)){
    stage.draw(1/30,0)
    return false
  }
  const vorher=r.getScissor(l.main.scissor.clone())
  try{
    r.setScissor(0,0,48,30)
    r.setScissorTest(true)
    stage.draw(1/30,0)
  }finally{
    try{r.setScissorTest(false)}finally{r.setScissor(vorher)}
  }
  return true
}

function fahrt1326(L,links,rechts,mitte,z){
  if(!(mitte>=0&&mitte<1)||(z.paar831!==0&&z.paar831!==2)||
     z.moment!=='groove'||!z.frei218||z.ruht||z.handschluss||
     z.wasserruhe||z.bogen==='handruhe'||z.blendeHalten)return
  // An beiden Enden ohne Geschwindigkeit ankommen. Bei halber
  // Leistung liegen die zwei Paarachsen noch 32 cm auseinander.
  const k=mitte*mitte*(3-2*mitte)
  const tiefe=4.08+(5.64-4.08)*k
  const halb=.64*k*(1-k)
  for(let j=0;j<2;j++){
    const a=links[j],b=rechts[j]
    if(a<0||b<0||a===b)continue
    const l=L[a],r=L[b]
    if(!(l.position.x<0&&r.position.x>0&&l.target.x<0&&r.target.x>0&&
        l.colour.z>0&&r.colour.z>0))continue
    const t=-tiefe+(j===0?halb:-halb)
    // Die erste Aufhängung sitzt vor ihrem Ziel, die zweite dahinter.
    // Auf keinem kürzeren Weg zusätzliche Intensität entstehen lassen.
    if(Math.abs(t-l.position.z)<Math.abs(l.target.z-l.position.z)||
       Math.abs(t-r.position.z)<Math.abs(r.target.z-r.position.z))continue
    l.target.z=r.target.z=t
  }
}
const an1326=(a=>a.length===1&&a[0]==='1')(new URLSearchParams(globalThis.location?.search).getAll('reihe1326'))

export {vorabruf1308} from './raumabruf.js'

function aktiv1502(q){
 return !q.has('hdrstart1502')||q.getAll('hdrstart1502').length===1&&q.get('hdrstart1502')==='1'
}
function wahl1502(b,welt){
 try{
  const aktuell=new URLSearchParams(welt.location.search)
  const start=welt.performance?.getEntriesByType?.('navigation')?.[0]?.name
  const vorher=start?new URL(start).searchParams:aktuell
  if(!aktiv1502(aktuell)||!aktiv1502(vorher))return 'bisher'
  const h=aktuell.getAll('hdr850')
  if(h.length!==1)return 'bisher'
  if(h[0]==='0')return 'aus'
  if(h[0]==='1')return b.voll1502===true?'versuch':'sanft'
  return 'bisher'
 }catch{return 'bisher'}
}
function sdr1502(b,d,q,welt){
 // Nur ein endgültig ungebundener Ausgang darf auf die reguläre SDR-Folge.
 const p=b._hdr850
 if((p!==null&&p?.output!==null)||b.lens?.output||b.stage?.lost!==false||b.stage.disposed!==false||
    b.verlust1304||b.signal1304?.aborted||d?._messfehler1304)return false
 if(d?.id!=='rombus'||b.gruppen?.length!==29||d._gemessen!==29||d.gruppen?.length!==29||
    !d.gruppen.every(g=>g?.map?.length===1080&&g.mean?.length===3))return false
 const h=q.getAll('hdr850')
 if(h.length>1||h.length===1&&!['0','1'].includes(h[0]))return false
 const jetzt=new URLSearchParams(welt.location.search)
 if(jetzt.has('aufbau881')||jetzt.has('vorlicht879')&&jetzt.get('vorlicht879')!=='4')return false
 if(h.length&&jetzt.has('hdr850')&&jetzt.get('hdr850')!==h[0])return false
 if(b.start1502==='versuch')return p?.output===null&&typeof p.grund==='string'&&p.grund.length>0
 if(p!==null)return false
 if(b.start1502==='aus'||b.start1502==='sanft')return true
 // Nach Esc und Weiter fehlt der Schlüssel ggf. in der laufenden Adresse.
 return !b.start1502&&!jetzt.has('hdr850')&&aktiv1502(jetzt)&&aktiv1502(q)&&h.length===1
}

function achse2057(z,L,links,rechts,m){
 const w=z.wellenlauf212
 if(z.sanft!==true||z.moment!=='groove'||!z.frei218||
    z.nah||z.ruht||z.bogen==='handruhe'||z.handschluss||z.wasserruhe||z.blendeHalten||
    z.schlaglicht||z.blitz!=null||z.blitzBand||z.kante||z.pixel||z.getragen||z.vier||z.gipfel||
    w?.art!=='taste'||w.raum!=='kstreet'||w.pruefen||![-1,1].includes(w.richtung)||
    !(w.kraft>0&&w.kraft<=1&&m>2&&m<=3)||links!==8||rechts!==9)return false
 const a=L[8],b=L[9]
 if(!a||!b||a===b)return false
 // Die vorhandene Glättung steuert Hin- und Rückfahrt. Wenn der Griff
 // ausläuft, setzt auch das Paar ohne einen neuen Takt weich zurück.
 const glatt=k=>k*k*(3-2*k)
 const dx=.30*glatt(m-2)*glatt(Math.min(1,w.kraft/.60))
 let faktor=1
 for(let seite=-1;seite<=1;seite+=2){
   const h=seite===-1?a:b,o=h.position,p=h.target,c=h.colour
   if(!o||!p||!c||h.gobo!==2||!(h.angle>.08&&h.angle<.19)||
      !(Math.abs(p.x-seite*1.21)<.01&&Math.abs(p.z+10.68)<.01&&Math.abs(p.y-1.1062)<.01&&
        Math.abs(o.x-seite*1.18)<.01&&Math.abs(o.y-4.296)<.01&&Math.abs(o.z+14.395)<.01&&
        Math.min(c.x,c.y,c.z)>=0&&Math.max(c.x,c.y,c.z)>1e-5))return false
   // Bei der kurzen Passage unter der Aufhängung nie mehr Spitzenlicht
   // am neuen Ziel zulassen. Das schwächere Verhältnis gilt für beide.
   const u=p.x-o.x,d=(p.y-o.y)**2+(p.z-o.z)**2
   faktor=Math.min(faktor,((u-seite*dx)**2+d)/(u*u+d))
 }
 if(!(faktor>0&&faktor<=1))return false
 a.target.x+=dx;b.target.x-=dx
 if(faktor<1){a.colour.multiplyScalar(faktor);b.colour.multiplyScalar(faktor)}
 return true
}
const an2057=(function wahl2057(suche){
 const q=new URLSearchParams(suche),f=q.getAll('wander2057')
 return f.length===1&&f[0]==='1'&&['kstreet878','kontur1183'].every(k=>{
   const a=q.getAll(k)
   return !a.length||a.length===1&&a[0]==='0'
 })
})(globalThis.location?.search)

function wahl2222(suche){
 const a=new URLSearchParams(suche).getAll('innen2222')
 return a.length===1&&a[0]==='1'
}
function frei2222(id,z,mitte){
 return id==='berghall'&&z.paar831===1&&z.moment==='groove'&&z.frei218===true&&
  z.wellenlauf212?.art==='taste'&&z.wellenlauf212.raum===id&&
  !z.wellenlauf212.pruefen&&z.wellenlauf212.kraft>0&&
  Number.isFinite(mitte)&&mitte>=0&&mitte<1&&z.pan214>0&&
  !z.ruht&&!z.handschluss&&!z.wasserruhe&&z.bogen!=='handruhe'&&
  !z.blendeHalten&&!z.schlaglicht&&z.blitz==null&&!z.blitzBand&&
  !z.pixel&&!z.kante&&!z.vier&&!z.gipfel&&!z.getragen&&!z.auslauf227
}
const an2222=wahl2222(globalThis.location?.search)

function leihlicht2330(z,L,links,rechts,mitte,teil,arm){
 const w=z.wellenlauf212,S=z.strahler,G=z.zonen212
 if(z.sanft!==true||z.moment!=='groove'||!z.frei218||z.nah||z.ruht||z.bogen==='handruhe'||
    z.handschluss||z.wasserruhe||z.blendeHalten||z.schlaglicht||z.blitz!=null||z.blitzBand||
    z.kante||z.pixel||z.getragen||z.vier||z.gipfel||w?.art!=='taste'||w.raum!=='kstreet'||
    w.pruefen||![-1,1].includes(w.richtung)||!(w.kraft>0&&w.kraft<=1&&teil>0&&teil<=1)||
    !(mitte>1.3&&mitte<=3)||!S||G?.length!==4||!G[0]||G[0].length!==2||
    G[0][0]!==S[1]||G[0][1]!==S[2]||links[0]>=0||rechts[0]>=0)return false
 const zone=mitte<2.5?3:4,j=zone-1,a=2*zone
 if(arm!==34&&arm!==zone||links[j]!==a||rechts[j]!==a+1)return false
 const glatt=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x))
 const phase=zone===3?glatt((mitte-1.3)/.6)*glatt((2.5-mitte)/.32):glatt((mitte-2.5)/.4)
 if(!(phase>0))return false
 // Erst wenn beide Geräte wirklich frei sind. Keine Reservierung für
 // spätere Bilder. Der Beitrag läuft beim Wechsel durch null.
 let k=.30*phase*teil
 for(let i=0;i<2;i++){
  const h=L[i+1],quelle=L[a+i],o=h?.position,c=h?.colour,t=quelle?.colour
  if(!o||!c?.set||!t?.multiplyScalar||!h.target?.set||!quelle.target||quelle.gobo!==2||h===quelle||h===L[2-i]||quelle===L[a+1-i]||
     !(h.angle>0&&quelle.angle>0&&o.x*(i?1:-1)>.9&&Math.abs(o.z+1.62)<.03&&Math.abs(o.y-4.53)<.03)||
     !(G[j]?.includes(S[a+i])||G[j]?.includes(quelle))||!S[i+1]?.farbe?.every(x=>x===0)||c.x!==0||c.y!==0||c.z!==0||
     !(Math.min(t.x,t.y,t.z)>=0&&Math.max(t.x,t.y,t.z)>1e-5&&Number.isFinite(t.x+t.y+t.z))||
     !(Math.abs(quelle.target.z+(zone===3?8.46:10.68))<.04&&
       Math.abs(quelle.position?.x-(i?1:-1)*(zone===3?2.293:1.18))<.02&&
       Math.abs(quelle.position?.z+(zone===3?11.821:14.395))<.02))return false
  const p=ziele2330[j-2][i]
  const d2=(p[0]-o.x)**2+(p[1]-o.y)**2+(p[2]-o.z)**2
  k=Math.min(k,.48*d2/Math.max(t.x,t.y,t.z))
 }
 if(!(k>0))return false
 for(let i=0;i<2;i++){
  const h=L[i+1],t=L[a+i].colour,p=ziele2330[j-2][i],o=h.position
  const d=Math.hypot(p[0]-o.x,p[1]-o.y,p[2]-o.z)
  const min=Math.min(t.x,t.y,t.z),neutral=min>.82*Math.max(t.x,t.y,t.z)
  h.target.set(p[0],p[1],p[2])
  h.angle=Math.atan2(.43,d);h.soft=.64
  h.gobo=-1;h.roll=0;h.blur=0;h.schein=0
  // Bei neutralen Quellen dieselbe Neonpaarung wie 1153. Nie mehr
  // Farbanteil einsetzen als in diesem Kanal hinten abgezogen wurde.
  if(neutral)h.colour.set(k*t.x*(i?0:1),k*t.y*(i?.81:0),k*t.z*(i?1:.46))
  else h.colour.set(k*(t.x-min),k*(t.y-min),k*(t.z-min))
  t.multiplyScalar(1-k)
 }
 return true
}
const ziele2330=[[[-0.87819,1.25118,-7.96639],[0.49147,1.24801,-8.05675]],[[-0.52857,1.18724,-9.79306],[0.4489,1.16503,-10.42781]]]
const arm2330=(function wahl2330(suche){
 const q=new URLSearchParams(suche),arm=q.getAll('welle2330')
 if(arm.length!==1||!['3','4','34'].includes(arm[0]))return 0
 for(const k of ['schulter1153','wander2057','kontur1183','kstreet878']){
  const a=q.getAll(k)
  if(k==='schulter1153'?(a.length!==1||a[0]!=='1'):a.length>1||a.length===1&&a[0]!=='0')return 0
 }
 return Number(arm[0])
})(globalThis.location?.search)
