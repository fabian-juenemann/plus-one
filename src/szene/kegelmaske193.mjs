 
// Salt relight-plate.js, saltMover. Die übrigen Lichtwege und der
// bewegte Schattenatlas werden unverändert mit allen Köpfen berechnet.
const anzahl=64, alle=4095
const R=1.125, testR=R+.03
const spreizung=R*R
const waechter='if(q.z<=0.||dot(q.xy,q.xy)>=q.z*q.z)return vec3(0.);'
const projektion='vec3 away=p-saltMoverPos[i].xyz,q=saltMoverAim[i]*away;'
const beginn='    for(int i=0;i<saltMoverCount;i++){\n#ifdef NAHLICHT'
const vKopf='flat out float vArt, vBoden;'
const vOrt=' vBoden=aPlatz.y;'
const fKopf='flat in float vArt, vBoden;'

function nur(s,a){const i=s.indexOf(a);return i>=0&&s.lastIndexOf(a)===i}
function einmal(s,a,b){
  if(!nur(s,a))throw Error('Kegel 193 · fehlender oder doppelter Anschluss '+a)
  return s.replace(a,()=>b)
}

// Nur das Publikum-Modul im Speicher erweitern. Der Schatten-Vertex ist
// zu diesem Zeitpunkt bereits gebaut und erhält keinen neuen Eingang.
export function kegelmaske193(q){
  if(q.includes('gast193'))throw Error('Kegel 193 doppelt')
  const shader=' const deckend=shader.fragmentShader'
  const pass='  schatten(){if(!s.aus)schatten.zeichne()},'
  const wechsel='  beleuchtung.raum(d)'
  q=einmal(q,shader,' const gast193=kegel193(shader,beleuchtung.uniforms,status)\n'+shader)
  q=einmal(q,wechsel,wechsel+'\n  gast193?.leeren()')
  q=einmal(q,pass,'  schatten(){if(!s.aus){schatten.zeichne();gast193?.bild(personen)}},')
  return "import {kegel193} from './kegelmaske193.mjs'\n"+q
}

const amPlatz=`
uniform highp vec4 gastGrenze193[64];
flat out highp vec4 vGebiet193;
`
const beleuchten=`
    // Der Prüfpunkt ist der tatsächlich beleuchtete Weltpunkt, nach Rig,
    // Instanztransformation, Materialänderungen und Rasterinterpolation.
    // Außerhalb der Kugel benutzt er die vollständige Salt-Schleife.
    vec3 ab193=p-vGebiet193.xyz;
    int offen193=dot(ab193,ab193)<=${spreizung} ? int(vGebiet193.w) : 4095;
    for(int i=0;i<saltMoverCount && offen193!=0;i++){
      int drin193=offen193 & 1;
      offen193=offen193 >> 1;
      if(drin193==0)continue;
#ifdef NAHLICHT`

// Normschranke der ersten zwei Matrixzeilen aus dem größeren der
// beiden Zeilensummenbeträge von A*A^T. Gilt auch bei schiefen Achsen.
// Die Eingaben entsprechen dem Float32-Upload von WebGL.
function richtung(k,m,p){
  if(m?.length!==9||!p)return false
  for(let j=0;j<9;j++){
    if(!Number.isFinite(m[j])||Math.abs(m[j])>512)return false
    k[j]=Math.fround(m[j])
  }
  if(!(Math.abs(p.x)<=256&&Math.abs(p.y)<=256&&Math.abs(p.z)<=256))return false
  k[9]=Math.fround(p.x); k[10]=Math.fround(p.y); k[11]=Math.fround(p.z)
  const xx=k[0]*k[0]+k[3]*k[3]+k[6]*k[6]
  const xy=k[0]*k[1]+k[3]*k[4]+k[6]*k[7]
  const yy=k[1]*k[1]+k[4]*k[4]+k[7]*k[7]
  const zz=k[2]*k[2]+k[5]*k[5]+k[8]*k[8]
  if(!(xx>=.01&&yy>=.01&&zz>.5&&zz<2))return false
  k[12]=testR*Math.sqrt(zz)
  k[13]=testR*Math.sqrt(Math.max(xx,yy)+Math.abs(xy))
  return true
}

function ausserhalb(k,x,y,z){
  const a=x-k[9],b=y-k[10],c=z-k[11]
  const v=k[2]*a+k[5]*b+k[8]*c+k[12]
  // Größtes z im Prüfgebiet. Die Grenzebene selbst bleibt immer an.
  if(v<0)return true
  const u=k[0]*a+k[3]*b+k[6]*c,w=k[1]*a+k[4]*b+k[7]*c
  const d=v+k[13]
  // |q.xy| >= |qMitte.xy| - R*||A||. Nur wenn sogar diese
  // Untergrenze das größtmögliche q.z übersteigt, fällt der Kopf weg.
  return u*u+w*w>d*d
}

export function kegel193(shader,U,status,suche=globalThis.location?.search){
  if(new URLSearchParams(suche).get('kegel193')!=='1')return null
  const info=status.kegel193={aktiv:false,grund:'Shader',bilder:0,koepfe:0,paare:0,ausserhalb:0}
  const v=shader.vertexShader,f=shader.fragmentShader
  if(!nur(v,vKopf)||!nur(v,vOrt)||!nur(f,fKopf)||!nur(f,beginn)||
    !f.includes(projektion)||!f.includes(waechter)||!f.includes('vec3 lux=saltMover(i,p,n);')||
    !f.includes('uniform mat3 saltMoverAim[12];')||'gastGrenze193' in U)return null
  const daten=new Float32Array(4*anzahl)
  const achsen=Array.from({length:12},()=>new Float64Array(14))
  const gueltig=new Uint8Array(12)
  const auf=' vGebiet193=gastGrenze193[clamp(int(aPlatz.w+.5),0,63)];'
  const vs=einmal(einmal(v,vKopf,vKopf+amPlatz),vOrt,vOrt+'\n'+auf)
  const fs=einmal(einmal(f,fKopf,fKopf+'\nflat in highp vec4 vGebiet193;'),beginn,beleuchten)
  U.gastGrenze193={value:daten}
  shader.vertexShader=vs
  shader.fragmentShader=fs
  info.aktiv=true
  function leeren(grund='Wechsel'){
    for(let i=3;i<daten.length;i+=4)daten[i]=alle
    info.grund=grund;info.koepfe=0;info.paare=0;info.ausserhalb=0
  }
  function bild(personen){
    info.bilder++
    const n=U.saltMoverCount?.value,M=U.saltMoverAim?.value,P=U.saltMoverPos?.value
    if(!Number.isInteger(n)||n<0||n>12||!M||!P||!personen||personen.length>anzahl)
      return leeren('Eingaben')
    if(!n)return leeren('Kein Kopf')
    let offen=0
    for(let i=0;i<n;i++){
      gueltig[i]=+richtung(achsen[i],M[i]?.elements,P[i])
      if(!gueltig[i])offen++
    }
    const voll=(1<<n)-1
    let paare=0,aus=0
    for(let j=0;j<anzahl;j++){
      const p=personen[j],k=4*j
      daten[k+3]=alle
      if(!p||p.visible===false||p.auf===0)continue
      if(!(Math.abs(p.x)<=128&&Math.abs(p.y)<=128&&Math.abs(p.z)<=128&&p.grosse>0&&p.grosse<4))continue
      daten[k]=p.x;daten[k+1]=p.z+1.04*p.grosse;daten[k+2]=-p.y
      let rest=voll
      for(let i=0;i<n;i++){
        if(gueltig[i]&&ausserhalb(achsen[i],daten[k],daten[k+1],daten[k+2])){
          rest&=~(1<<i)
          aus++
        }
      }
      daten[k+3]=rest
      paare+=n
    }
    info.grund=offen?'Ungültige Köpfe vollständig':'bereit'
    info.koepfe=n;info.paare=paare;info.ausserhalb=aus
  }
  leeren()
  return {bild,leeren}
}

// Kleiner CPU-Test. Weder WebGL noch Dateien oder echte Spielstände nötig.
export function pruefe193(){
  const muss=(ok,m)=>{if(!ok)throw Error('Kegel 193 · '+m)}
  const shader=()=>({vertexShader:vKopf+'\n'+vOrt,
    fragmentShader:[fKopf,'uniform mat3 saltMoverAim[12];',projektion,waechter,beginn,
      '      if(nahAn>.5 && i>=nahAb)break;','#endif','      vec3 lux=saltMover(i,p,n);'].join('\n')})
  const url='?kegel193=1',aus=shader(),s=shader(),a={}
  muss(!kegel193(aus,{},a,'')&&!a.kegel193&&JSON.stringify(aus)===JSON.stringify(s),'Standard')
  muss(!kegel193({...s,fragmentShader:s.fragmentShader.replace(waechter,'')},{},{},url),'Unbekannte Kegelform')
  const k=[1,0,0,0,1,0,0,0,1],p={x:0,y:0,z:0}
  const U={saltMoverCount:{value:12},saltMoverPos:{value:Array(12).fill(p)},
    saltMoverAim:{value:Array.from({length:12},()=>({elements:k}))}}
  const status={},m=kegel193(s,U,status,url)
  const d=U.gastGrenze193.value
  muss(m&&s.fragmentShader.includes('i>=nahAb')&&s.fragmentShader.includes('dot(ab193,ab193)<=1.265625'),'Fragment')
  const person=(x,z)=>({x,y:-z,z:-1.04,grosse:1})
  const gast=[person(0,2),person(8,3),person(0,-2),person(3+2*testR,3)]
  m.bild(gast)
  muss(d[3]===alle&&d[7]===0&&d[11]===0&&d[15]===alle,'Kegel, Rückseite und Grenzlage')
  // Körpermitte aus dem Kegel, Hand im Kegel. Der Test am fertigen
  // Fragment muss alle Bits zurückgeben, auch bei einer extremen Pose.
  const amPunkt=(j,x,y,z)=>{
    const i=4*j
    return (x-d[i])**2+(y-d[i+1])**2+(z-d[i+2])**2<=spreizung?d[i+3]:alle
  }
  muss(amPunkt(1,8,0,3)===0&&amPunkt(1,1,0,3)===alle,'Hand außerhalb')
  U.saltMoverAim.value[11]={elements:[NaN,...k.slice(1)]}
  m.bild(gast)
  muss(d[7]===2048,'Zweifelhafter Kopf')
  U.saltMoverCount.value=13;m.bild(gast)
  muss(d[7]===alle,'Zu viele Köpfe')
  U.saltMoverCount.value=1
  let innen=0,verworfen=0
  for(const mat of [k,[0,0,1,0,8,0,8,0,0],[4,.3,0,-.7,3,0,0,.2,1]]){
    U.saltMoverAim.value[0]={elements:mat}
    for(const x of [-3,-1,0,1,3])for(const z of [-3,0,1,3]){
      m.bild([person(x,z)])
      if(d[3]===0)verworfen++
      for(let i=-6;i<=6;i++)for(let j=-4;j<=4;j++)for(let h=-4;h<=4;h++){
        const X=x+i*.31,Y=j*.32,Z=z+h*.33
        const a=mat[0]*X+mat[3]*Y+mat[6]*Z,b=mat[1]*X+mat[4]*Y+mat[7]*Z
        const t=mat[2]*X+mat[5]*Y+mat[8]*Z
        if(t>0&&a*a+b*b<t*t){
          muss(amPunkt(0,X,Y,Z)&1,'Möglicher Treffer ausgeschlossen')
          innen++
        }
      }
    }
  }
  m.leeren()
  muss(d[3]===alle&&innen&&verworfen,'Raumwechsel')
  return {innen,verworfen,ok:true}
}