// Einmal nach loufrisur177(m) die beiden Haarteile vormerken. Erst auf
// der eigenen Nahkopie von Lou arbeiten, vor der ersten Geometriebindung.
import {lou181 as basis} from './lou181.mjs'

const q=new URLSearchParams(globalThis.location?.search)
const an=q.get('loulocke197')==='1'&&q.get('lou177')!=='0'&&
         q.get('lou181')!=='0'&&q.get('material')!=='0'
const bereit=new WeakMap()

const weich=(a,b,x)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

// Millimeter am ungedrehten Kopf. Nur die äußeren Haarringe und die
// darüberliegenden Spiralen erhalten Volumen. Y bleibt überall konstant.
function kontur(x,y,z){
  const u=Math.abs(x)
  const frei=weich(-143,-85,y)
  const seite=weich(81,132,u)*frei
  // Die geschlossene Unterlage am Ohr weiter nach außen ziehen als die
  // feinsten Spitzen. So schließen sich die großen Fenster zwischen Locken.
  const plus=seite*(22-8*weich(130,178,u))*(1-.46*weich(1590,1680,z))
  const fall=seite*weich(96,137,u)*weich(1410,1500,z)*(1-weich(1515,1610,z))*10
  // Flacher Bogen von der Schläfe bis über die Krone. Die zurückgezogene
  // Abschlusskante am Haaransatz endet unterhalb des ersten Übergangs.
  const oben=weich(1596,1662,z)*(1-.24*weich(1662,1718,z))
  const hub=oben*(18-6*weich(63,142,u))*weich(-152,-89,y)
  return [x+Math.sign(x)*plus,z+hub-fall]
}

// Die glatten Normalen erhalten die inverse transponierte Ableitung der
// örtlichen Verformung. Keine Mittelung über die Grenze zweier Spiralen.
function versetze(p,n,i){
  const x=1000*p[i],y=1000*p[i+1],z=1000*p[i+2]
  const [X,Z]=kontur(x,y,z)
  if(X===x&&Z===z)return 0
  const h=.01
  const [a,b]=kontur(x+h,y,z),[c,d]=kontur(x,y+h,z),[e,f]=kontur(x,y,z+h)
  const xx=(a-X)/h,zx=(b-Z)/h,xy=(c-X)/h,zy=(d-Z)/h,xz=(e-X)/h,zz=(f-Z)/h
  const det=xx*zz-zx*xz
  const u=(zz*n[i]-zx*n[i+2])/det,w=(xx*n[i+2]-xz*n[i])/det
  const v=n[i+1]-xy*u-zy*w
  const skala=32767/Math.hypot(u,v,w)
  if(!(det>0&&Number.isFinite(skala)))throw Error('Lou 197, ungültige Normale')
  p[i]=X*.001
  p[i+2]=Z*.001
  n[i]=Math.round(u*skala)
  n[i+1]=Math.round(v*skala)
  n[i+2]=Math.round(w*skala)
  return 1
}

export function loulocke197(m){
  if(!an||m.meta.id!=='gold'||bereit.has(m))return
  let ab=0,grund,locken
  for(const [name,art,n] of m.meta.teile){
    if(art==='haar'&&name==='haargrund'&&n===577)grund=ab
    if(art==='haar'&&name==='spiralen'&&n===85*24)locken=ab
    ab+=n
  }
  if(grund==null||locken!==grund+577||ab!==m.meta.n)
    throw Error('Lou 197, unbekanntes Haarnetz')
  bereit.set(m,{grund,ende:locken+85*24})
}

// loustoff194 exportiert die unveränderte Auswahl aus lou181.mjs. Sie
// kopiert Position und Normale nur für die echte Rolle auf Detailstufe 0.
export function lou181(m,p){
  const nah=basis(m,p)
  if(!an||nah===m||!nah.lou181||nah.meta.loulocke197)return nah
  const teile=bereit.get(m)
  if(!teile)throw Error('Lou 197, loulocke197(m) direkt nach loufrisur177(m) einhängen')
  const {grund,ende}=teile
  const ort=nah.attribute.position.array,n=nah.attribute.normal.array
  if(p.stufe!==0||p.figur!=='gold'||m.meta.id!=='gold'||
    !(ort instanceof Float32Array)||!(n instanceof Int16Array)||
    ort.length!==3*m.meta.n||n.length!==ort.length||
    ort.buffer===m.attribute.position.array.buffer||n.buffer===m.attribute.normal.array.buffer)
    throw Error('Lou 197, getrennte Nahkopie fehlt')
  let punkte=0
  for(let i=3*grund;i<3*ende;i+=3)punkte+=versetze(ort,n,i)
  // meta wird vom Stammmodell geerbt. Marker auf eine eigene Kopie legen.
  nah.meta={...nah.meta,loulocke197:{stufe:0,grund,ende,punkte,spiralen:85}}
  return nah
}
