import { tanzVersatz } from "../spiel/kern/vier.js"
import { klatschen } from "../spiel/bild/bewegung.js"

import {ruhe,eltern} from './handrig.mjs'

const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mal=(a,t)=>[a[0]*t,a[1]*t,a[2]*t]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const lang=a=>Math.sqrt(dot(a,a))
const ein=a=>mal(a,1/Math.max(1.e-10,lang(a)))

const senkrecht=(a,b)=>ein(minus(a,mal(b,dot(a,b))))
const begrenze=x=>Math.max(0,Math.min(1,x))
const weich=x=>{const t=begrenze(x);return t*t*(3-2*t)}
const Z=[0,0,1]

// Reihenfolge xyzw wie in der Skelett-Textur. Jede Drehung bezieht sich
// auf die Ruhestellung des ganzen Körpers, nicht auf den Vorgängerknochen.
const innen=(a,b)=>dot(a,b)+a[3]*b[3]
const norm=q=>{const f=1/Math.sqrt(Math.max(1.e-16,innen(q,q)));return [q[0]*f,q[1]*f,q[2]*f,q[3]*f]}
const zurueck=q=>[-q[0],-q[1],-q[2],q[3]]
function drehe(q,p){
  return plus(p,mal(kreuz(q,plus(kreuz(q,p),mal(p,q[3]))),2))
}
function product(a,b){
  const v=plus(plus(mal(a,b[3]),mal(b,a[3])),kreuz(a,b))
  return [v[0],v[1],v[2],a[3]*b[3]-dot(a,b)]
}
function achse(a,w){
  const v=mal(a,Math.sin(.5*w))
  return [v[0],v[1],v[2],Math.cos(.5*w)]
}
function richte(a,b,u,v){
  // Längsachse a nach u, anschließend die Biegeebene b nach v.
  const c=kreuz(a,u)
  const q=dot(a,u)<-.9999999 ? achse(b,Math.PI) : norm([c[0],c[1],c[2],1+dot(a,u)])
  const r=drehe(q,b)
  return product(achse(u,Math.atan2(dot(kreuz(r,v),u),dot(r,v))),q)
}
function misch(a,b,t){
  const x=1-t, y=innen(a,b)<0?-t:t
  return norm([a[0]*x+b[0]*y,a[1]*x+b[1]*y,a[2]*x+b[2]*y,a[3]*x+b[3]*y])
}
const lese=(b,j)=>[b[j],b[j+1],b[j+2],b[j+3]]
function ort(b,j,p){
  const q=lese(b,j),d=lese(b,j+4)
  return plus(drehe(q,p),mal(product(d,zurueck(q)),2))
}
function setze(b,j,q,p,ziel,eltern){
  // q und -q beschreiben dieselbe Drehung. Gleiche Hemisphäre an der
  // Gelenknaht verhindert, dass gewichtete Punkte im Shader kollabieren.
  if(innen(q,eltern)<0) q=[-q[0],-q[1],-q[2],-q[3]]
  const t=minus(ziel,drehe(q,p))
  const d=product([t[0],t[1],t[2],0],q)
  for(let i=0;i<4;i++){b[j+i]=q[i];b[j+4+i]=d[i]*.5}
  return q
}

function arm(id,s){
  const t=ruhe[id], start=s>0?6:25, punkt=i=>t.slice(3*i,3*i+3)
  const A=punkt(start),B=punkt(start+1),C=punkt(start+2)
  const fingerteile=Array.from({length:15},(_,n)=>{
    const i=start+3+n
    return {h:punkt(i),index:8*i,parent:8*eltern[i],anfang:eltern[i]===start+2}
  })
  const oben=minus(B,A), unten=minus(C,B)
  const u=lang(oben),v=lang(unten)
  const finger=ein(minus(punkt(start+6),C))
  const normal=ein(kreuz(finger,minus(punkt(start+3),punkt(start+12))))
  // Die Ruhehand ist leicht gewölbt. Die Handballen treffen zuerst.
  const laengs=ein(plus(finger,mal(normal,s*.13)))
  const quer=senkrecht(minus(punkt(start+3),punkt(start+12)),laengs)
  return {s,A,B,C,fingerteile,u,v,oben:ein(oben),unten:ein(unten),
          ebene:ein(kreuz(oben,unten)),laengs,quer,j:start*8}
}

function beuge(b,offset,arm,schulter,ziel,seite,vor,offen,anteil){
  const {s,A,B,C,fingerteile,u,v,oben,unten,ebene,laengs,quer}=arm
  const j=offset+arm.j
  const weg=minus(ziel,schulter),d=lang(weg),ach=ein(weg)
  const entlang=(u*u-v*v+d*d)/(2*d)
  const weit=Math.sqrt(Math.max(0,u*u-entlang*entlang))
  const aussen=senkrecht(plus(mal(seite,s),mal(vor,.18)),ach)
  const ellbogen=plus(schulter,plus(mal(ach,entlang),mal(aussen,weit)))
  const oberarm=ein(minus(ellbogen,schulter)),unterarm=ein(minus(ziel,ellbogen))
  const knick=ein(kreuz(oberarm,unterarm))
  const hoch=ein(plus(Z,mal(seite,s*offen*.18)))
  const qHand=richte(laengs,quer,hoch,mal(vor,-1))
  const handAlt=lese(b,j+16)
  const q1=setze(b,j,misch(lese(b,j),richte(oben,ebene,oberarm,knick),anteil),A,schulter,lese(b,j-8))
  const ellen=plus(schulter,drehe(q1,minus(B,A)))
  // Die Umwendbewegung der Hand gehört zum Unterarm. Zwei Drittel der
  // Drehung um dessen Längsachse schon vor dem Handgelenk aufnehmen.
  const qUnten=richte(unten,ebene,unterarm,knick)
  const rest=product(qHand,zurueck(qUnten))
  const drall=Math.atan2(dot(rest,unterarm)*(rest[3]<0?-1:1),Math.abs(rest[3]))*4/3
  const unter=product(achse(unterarm,drall),qUnten)
  const q2=setze(b,j+8,misch(lese(b,j+8),unter,anteil),B,ellen,q1)
  const hand=plus(ellen,drehe(q2,minus(C,B)))
  const q=setze(b,j+16,misch(handAlt,qHand,anteil),C,hand,q2)
  // Jeder Finger dreht sich aus der lokalen Tanzhaltung in die
  // Streckung. Das Daumengrundgelenk öffnet seitlich. Die Gelenke
  // werden in ihrer Reihenfolge vom Handgelenk zur Spitze gesetzt.
  const daumen=product(zurueck(q),product(achse(hoch,-s*.5),q))
  let vorher,jetzt
  for(let n=0;n<fingerteile.length;n++){
    const {index,parent,h,anfang}=fingerteile[n]
    if(anfang){vorher=handAlt;jetzt=q}
    const alt=lese(b,offset+index)
    const lokal=product(zurueck(vorher),alt)
    const ziel=n===12?daumen:gerade
    const neu=product(jetzt,misch(lokal,ziel,anteil))
    const wurzel=ort(b,offset+parent,h)
    jetzt=setze(b,offset+index,neu,h,wurzel,jetzt)
    vorher=alt
  }
}
const gerade=[0,0,0,1]

function spiele(h,b,beat,takt){
  const L=h.stimme.schlaege
  const k=weich((beat-L[0]+1.65)/.95)*weich((L.at(-1)+1.05-beat)/.63)
  if(!k)return
  let d=Infinity
  for(const s of L)if(Math.abs(beat-s)<Math.abs(d))d=beat-s
  h.uhr.takt=takt
  const kontakt=klatschen(d,h.uhr,h.kontakt)
  const offen=kontakt.zusammen?0:begrenze(kontakt.abstand/.398)
  pose(h,b,(h.p.nummer-1)*53*8,offen,k)
}

function pose(h,b,offset,offen,k){
  const a=ort(b,offset+h.links.j,h.links.A),c=ort(b,offset+h.rechts.j,h.rechts.A)
  const mitte=mal(plus(a,c),.5)
  const seite=ein([a[0]-c[0],a[1]-c[1],0]),vor=kreuz(seite,Z)
  const reich=h.links.u+h.links.v
  const abstand=h.ballen+offen*h.oeffnung
  const hoch=plus(mitte,mal(vor,reich*.35))
  const links=plus(hoch,mal(seite,abstand)),rechts=minus(hoch,mal(seite,abstand))
  // Eine gemeinsame Höhe, selbst bei schrägen Schultern. Eine kleine
  // Reserve hält den Ellbogen auch am höchsten Punkt beweglich.
  const grenze=(a,p)=>a[2]+Math.sqrt(Math.max(0,(reich*.983)**2-(a[0]-p[0])**2-(a[1]-p[1])**2))
  links[2]=rechts[2]=Math.min(mitte[2]+reich*(h.hoehe-.097*offen),grenze(a,links),grenze(c,rechts))
  beuge(b,offset,h.links,a,links,seite,vor,offen,k)
  beuge(b,offset,h.rechts,c,rechts,seite,vor,offen,k)
}

function handmass(m,links,rechts,hoehe){
  // Einmal die Hände der echten Figur schließen und die äußeren Punkte
  // einschließlich Handschuhen und gewichteter Handwurzel ausmessen.
  const v=m.attribute?.position?.array,k=m.attribute?.aKnochen?.array
  const w=m.attribute?.aGewicht?.array
  if(!v||!k||!w)return .022
  const b=new Float32Array(53*8), dq=new Float64Array(8)
  for(let i=3;i<b.length;i+=8)b[i]=1
  const probe=.023
  pose({links,rechts,hoehe,ballen:probe,oeffnung:0},b,0,0,1)
  let linksX=Infinity,rechtsX=-Infinity
  for(let i=0;i<k.length;i+=4){
    const j=k[i]
    if(j<8||(j>23&&j<27)||j>42)continue
    dq.fill(0)
    for(let n=i;n<i+4&&w[n];n++){
      const index=k[n]*8
      const bezug=j*8
      const zeichen=b[bezug]*b[index]+b[bezug+1]*b[index+1]+b[bezug+2]*b[index+2]+b[bezug+3]*b[index+3]<0?-1:1
      for(let t=0;t<8;t++)dq[t]+=zeichen*w[n]*b[index+t]
    }
    const l=1/Math.sqrt(innen(dq,dq))
    for(let t=0;t<8;t++)dq[t]*=l
    const a=i/4*3,x=v[a],y=v[a+1],z=v[a+2]
    const ty=dq[2]*x-dq[0]*z+dq[3]*y,tz=dq[0]*y-dq[1]*x+dq[3]*z
    const X=x+2*(dq[1]*tz-dq[2]*ty+dq[3]*dq[4]-dq[7]*dq[0]+dq[1]*dq[6]-dq[2]*dq[5])
    if(j<24)linksX=Math.min(linksX,X)
    else rechtsX=Math.max(rechtsX,X)
  }
  return Number.isFinite(linksX-rechtsX)?probe-(linksX-rechtsX)*.5:probe
}

function besetze(v,personen,modelle){
  const frei=[]
  for(const p of personen){
    const tiefe=p.tiefe??p.y
    if(p.leise!==false||!(tiefe>0&&tiefe<=10)||!ruhe[p.id]||!modelle.has(p.id))continue
    if(!((p.auf??p.alpha??p.visible)>0)||p.visible===false)continue
    const pan=p.x/tiefe*1333/960
    if(Math.abs(pan)<=.91)frei.push({p,tiefe,pan})
  }
  const reihe=[]
  for(const stimme of v.haende){
    let best=null,preis=Infinity
    for(const a of frei){
      if(reihe.some(b=>b.p===a.p))continue
      let kosten=.08*a.tiefe+.45*Math.max(0,a.tiefe-5)+1.65*Math.abs(a.pan-stimme.pan)
      for(const b of reihe)if(Math.abs(a.pan-b.pan)<.14)kosten+=2
      if(kosten<preis){best=a;preis=kosten}
    }
    if(!best)break
    const {p}=best
    const links=arm(p.id,1),rechts=arm(p.id,-1)
    const saat=p.samen??p.nummer
    const hoehe=.735+.065*(saat*.618%1)
    reihe.push({...best,stimme,links,rechts,ballen:handmass(modelle.get(p.id),links,rechts,hoehe),
      oeffnung:.184+.054*(saat*.374%1),hoehe,
      uhr:{takt:.46,jeder:32,auf:0},kontakt:{}})
  }
  if(reihe.length<4)return null
  for(const {stimme,p,pan,tiefe} of reihe){
    stimme.pan=pan
    stimme.tiefe=Math.min(.65,Math.max(0,(tiefe-2.6)/10))
    stimme.wer=p.samen??p.nummer
  }
  if(reihe.length<v.haende.length)v.schlaege=v.schlaege.filter(e=>e.i<reihe.length)
  return reihe
}

// Der Ton erhält vorab genau die Plätze, die später im Bild spielen.
// Kein eigener Timer. Bei Pause und Wiederaufnahme gilt die Ohrzeit.
export function klatsch(raum,personen,modelle){
  const rombus=raum.id==='rombus',plan=new WeakMap()
  let stueck=null,reihe=null,vorher=0,versatz=0,schlag=null,takt=.46
  function klatschplaetze(v){
    if(!rombus||!v?.haende)return false
    if(plan.has(v))return true
    const sitze=besetze(v,personen,modelle)
    if(!sitze)return false
    plan.set(v,sitze)
    return true
  }
  function tanzbeat(z,beat){
    if(!rombus)return beat
    const vier=z?.vier??null
    if(vier!==stueck){
      vorher+=versatz
      versatz=0
      stueck=vier
      reihe=vier&&klatschplaetze(vier)?plan.get(vier):null
    }
    if(vier)versatz=tanzVersatz(vier,beat)
    return beat-vorher-versatz
  }
  function update(z,beat,buffer,dt){
    if(!rombus)return
    if(schlag!==null&&dt>0&&beat>schlag){
      const t=dt/(beat-schlag)
      if(t>.25&&t<1)takt+=.05*(t-takt)
    }
    schlag=beat
    if(stueck!==(z?.vier??null))tanzbeat(z,beat)
    if(reihe)for(const h of reihe)spiele(h,buffer,beat,takt)
  }
  return {klatschplaetze,tanzbeat,update}
}
