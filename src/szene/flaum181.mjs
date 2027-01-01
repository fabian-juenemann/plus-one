// Gleicher Aufruf wie 179. Die höhere Dichte entsteht an den vorhandenen
// Gabeln. Kein neues Attribut, kein zusätzlicher Zeichenbefehl.
import {flaum179 as basis} from './flaum179.mjs'

const fertig=new WeakSet()
const weich=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const ton=v=>Math.max(0,Math.min(255,Math.round(v)))
const punkt=(p,i)=>[p[i*3],p[i*3+1],p[i*3+2]]
const minus=(a,b)=>a.map((x,j)=>x-b[j])
const norm=v=>{const s=1/Math.hypot(...v);return v.map(x=>s*x)}

// An der vorderen Haargrenze läuft eine warme, unregelmäßige
// Übergangszone bis in den eingezogenen Saum der geschlossenen Haube.
function ansatz(p,f,grund){
  for(let j=0;j<48;j++){
    const a=2*Math.PI*j/48
    const front=weich((Math.cos(a)-.17)/.67)
    const welle=.52*Math.sin(7*a+.6)+.31*Math.sin(13*a)+.17*Math.cos(19*a+.2)
    for(let r=4;r<12;r++){
      const v=grund+r*48+j
      const t=weich((r-4)/6)
      const u=front*weich((r-7.5+welle*1.6)/3.2)
      // Die eingezogenen letzten Ringe folgen derselben Bewegung.
      p[3*v+2]+=front*t*(.0028+.0033*welle)
      const b=4*v
      const rose=(1-u)*t*(1+.33*welle)
      f[b]=ton((f[b]+22*rose)*(1-u)+169*u)
      f[b+1]=ton((f[b+1]+6*rose)*(1-u)+88*u)
      f[b+2]=ton((f[b+2]+13*rose)*(1-u)+67*u)
    }
  }
}

function spitzen(p,n,f,start,ast,pol,i){
  const ende=minus(punkt(p,start+22),pol)
  const stirn=weich((-ende[1]-.061)/.04)*weich((.1-Math.abs(ende[0]))/.04)
  const rille=Math.cos(2.4*i-.7)
  const sprung=Math.sin(1.47*i+.65)
  const warm=weich((rille+.9)/2)
  const plan=[]
  for(let r=0;r<3;r++){
    const mitte=punkt(p,start+16+3*r)
    const v=ast+4*r
    const a=punkt(p,v),b=punkt(p,v+1),c=punkt(p,v+2),d=punkt(p,v+3)
    const q=norm(minus(b,a))
    const links=a.map((x,k)=>(x+b[k])*.5)
    const rechts=c.map((x,k)=>(x+d[k])*.5)
    const zentrum=links.map((x,k)=>(x+rechts[k])*.5)
    const teilung=[.85,.74,.66][r]+.12*sprung
    const hub=[.86,.68,.57][r]+.12*rille
    for(let s=0;s<2;s++){
      const alt=s?rechts:links
      const u=mitte.map((x,k)=>x+hub*(zentrum[k]-x)+teilung*(alt[k]-zentrum[k]))
      // Leicht gegenläufiger Schwung der Spitzen. Der Versatz gehört
      // zum Kopf und bleibt bei Drehung von Pult und Publikum unabhängig.
      const schwung=(s===0?1:-1)*rille*[.0002,.0014,-.0007][r]
      plan.push({v:v+2*s,q,u:u.map((x,k)=>x+schwung*q[k])})
    }
  }
  for(let j=0;j<6;j++){
    const {v,q,u}=plan[j]
    const r=j>>1
    const links=r===0?punkt(p,start+13):plan[j-2].u
    const rechts=r===2?u:plan[j+2].u
    const [x,,z]=minus(rechts,links)
    // Den Querschnitt geringfügig um seine Längsachse legen. So bleiben
    // auch Seitenbüschel in der Frontalen breit genug. Kein Billboard.
    const a=Math.hypot(x,z)
    const vorzeichen=q[0]*z-q[2]*x<0?-1:1
    const w=vorzeichen*[.48,.68,.72][r]/Math.max(a,.0001)
    const richtung=norm([q[0]+z*w,q[1],q[2]-x*w])
    const dicke=[.0049,.0039,.0021][r]*(1.+rille*.105+(j%2?1:-1)*sprung*.085)
    const hoehe=norm([u[0]-pol[0],u[1]-pol[1]-.051,u[2]-pol[2]+.104])
    const licht=[1,.94,.79][r]+sprung*.038
    const rand=stirn*[.14,.28,.52][r]
    for(let k=0;k<2;k++){
      const b=v+k
      const alteNormale=punkt(n,b)
      const neu=norm(hoehe.map((h,l)=>.48*alteNormale[l]/32767+.52*h))
      for(let l=0;l<3;l++){
        p[3*b+l]=u[l]+(2*k-1)*richtung[l]*dicke
        n[3*b+l]=Math.round(32767*neu[l])
      }
      const farbe=[185+21*warm,47+17*warm,99+18*warm]
      for(let l=0;l<3;l++){
        const w=(.64*f[4*b+l]+.36*farbe[l])*licht
        f[4*b+l]=ton(w*(1.-rand)+[163,81,69][l]*rand)
      }
    }
  }
}

export function flaum179(m){
  if(m.meta.id!=='pink'||fertig.has(m))return
  basis(m)
  if(m.attribute.position.count===m.meta.n||
    new URLSearchParams(globalThis.location?.search).get('flaum181')==='0')return
  let grund,start=0
  for(const [name,,zahl] of m.meta.teile){
    if(name==='haargrund'&&zahl===577)grund=start
    if(name==='schnitt'&&zahl===1824)break
    start+=zahl
  }
  if(grund==null||start!==grund+577||m.attribute.position.count!==m.meta.n+912)
    throw Error('Mina 181, die Haarspitzen sind nicht vorbereitet')
  const p=m.attribute.position.array,n=m.attribute.normal.array,f=m.attribute.aFarbe.array
  const pol=punkt(p,start-1)
  ansatz(p,f,grund)
  for(let i=0;i<76;i++)spitzen(p,n,f,start+24*i,m.meta.n+i*12,pol,i)
  fertig.add(m)
}

