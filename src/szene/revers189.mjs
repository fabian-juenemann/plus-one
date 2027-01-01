// Veras Mantel, über dem Schnitt von 187. Ersatz nur für den Import
// von vera182 im Publikum. Der Schalter bezieht sich auf diese Variante.
import {vera182 as grund} from './vera182.mjs'

const q=new URLSearchParams(globalThis.location?.search)
const an=q.get('revers189')!=='0'&&q.get('leder181')!=='0'
const bereit=new WeakMap()

// Ein durchgehender Umschlag je Seite. Innenkante und Außenkante in mm,
// jeweils mit den örtlichen Gewichten für Brust, Schlüsselbein, Arm, Hals.
// Die zweite Seite spiegelt 5/6 auf 24/25. Der oberste und der unterste
// Querschnitt sitzen im Körper der Jacke, die Kante dazwischen steht frei.
const schnitt=[
  [[68, 41,1515,152, 55, 6,42],[104, 39,1503,123, 86,20,26]],
  [[73, 56,1579,110, 63, 5,77],[ 90, 47,1575,102, 75, 8,70]],
  [[77, -1,1594, 97, 66, 6,86],[102,-14,1577, 86, 88,13,68]],
  [[78,-58,1556, 79, 91,15,70],[131,-72,1535, 68,115,41,31]],
  [[91,-94,1512, 72,109,32,42],[156,-99,1499, 60,117,68,10]],
  [[99,-108,1487,98,101,43,13],[119,-108,1487,86,109,51, 9]],
  [[96,-117,1475,125,94,32, 4],[146,-108,1468,83,103,66, 3]],
  [[82,-132,1446,172,58,25, 0],[121,-132,1426,157,49,49, 0]],
  [[66,-151,1400,217,30, 8, 0],[ 92,-154,1386,218,25,12, 0]],
  [[56,-159,1364,239,16, 0, 0],[ 67,-159,1358,237,18, 0, 0]],
  [[51,-149,1338,245,10, 0, 0],[ 56,-149,1336,244,11, 0, 0]]
]

// Querprofil vom inneren Bruch über den flachen Lederbogen zur schmalen
// gepressten Außenkante und auf der Unterseite zurück. Die Falz ist echt
// abgeschrägt, kein aufgemalter Lichtstrich. Alles trägt Ledermaterial 3.
const profil=[
  [0,0,35],[.085,3.8,53],[.24,2.4,32],[.55,4,36],[.83,2,37],
  [.915,3.5,59],[.983,2,78],[1,-1.7,40],[.80,-6,26],[.12,-6,27],[0,-3.3,25]
]
const minus=(a,b)=>a.map((v,i)=>v-b[i])
const kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const einheit=v=>{const f=1/Math.hypot(...v);return v.map(x=>x*f)}

function seite(a,ind,start,s){
  const n=profil.length,k=schnitt.length,ids=s>0?[4,5,6,43]:[4,24,25,43]
  const punkt=(r,j)=>start+r*n+(j+n)%n
  const p=[]
  for(let r=0;r<k;r++){
    const [innen,aussen]=schnitt[r]
    const breit=Math.min(1,(aussen[0]-innen[0])/27)
    for(let j=0;j<n;j++){
      const [t,h,grau]=profil[j],i=punkt(r,j)
      const [x,y,z,...w]=innen.map((v,u)=>v+t*(aussen[u]-v))
      const wende=[Math.PI,2.38,1.52,.88,.44][r]??0
      const ort=[s*x,y-h*breit*Math.cos(wende),z+h*breit*Math.sin(wende)]
      p.push(ort)
      a.position.array.set(ort.map(u=>u*.001),3*i)
      a.aMaterial.array[i]=3
      a.aFarbe.array.set([grau,grau-2,grau+1,0],4*i)
      const ord=[0,1,2,3].sort((a,b)=>w[b]-w[a])
      const g=ord.map(h=>Math.round(w[h]))
      g[0]+=255-g.reduce((a,b)=>a+b)
      a.aKnochen.array.set(ord.map(h=>ids[h]),4*i)
      a.aGewicht.array.set(g,4*i)
    }
  }

  const ort=(r,j)=>p[punkt(r,j)-start]
  const tri=(a,b,c)=>{if(s>0)ind.push(a,b,c);else ind.push(a,c,b)}
  for(let r=0;r<k;r++)for(let j=0;j<n;j++){
    const i=punkt(r,j)
    const lang=minus(ort(Math.min(k-1,r+1),j),ort(Math.max(0,r-1),j))
    const links=einheit(minus(ort(r,j),ort(r,j-1)))
    const rechts=einheit(minus(ort(r,j+1),ort(r,j)))
    const quer=links.map((v,b)=>v+rechts[b])
    const norm=einheit(kreuz(lang,quer))
    a.normal.array.set(norm.map(v=>Math.round(v*s*32767)),3*i)
    if(r+1<k){
      tri(i,punkt(r+1,j),punkt(r,j+1))
      tri(punkt(r,j+1),punkt(r+1,j),punkt(r+1,j+1))
    }
  }
}

function mantel(m){
  const n=m.meta.n,halb=profil.length*schnitt.length,attribute={},ind=[]
  for(const [name,b] of Object.entries(m.attribute)){
    const neu=new b.array.constructor((n+2*halb)*b.itemSize)
    neu.set(b.array)
    attribute[name]=new b.constructor(neu,b.itemSize,b.normalized)
  }
  seite(attribute,ind,n,1)
  seite(attribute,ind,n+halb,-1)
  // Vor die Ohrstecker stellen. Der Beinschnitt des Nahindex bleibt Präfix.
  const alt=m.nah,kurz=m.nahKurz
  const a=new alt.array.constructor(ind.length+alt.count)
  a.set(ind);a.set(alt.array,ind.length)
  const nah=new alt.constructor(a,1)
  const nahKurz=kurz&&new kurz.constructor(a.subarray(0,ind.length+kurz.count),1)
  const meta={...m.meta,n:n+2*halb,
    teile:[...m.meta.teile,['revers','leder',2*halb,ind.length/3]],
    nahStufen:m.meta.nahStufen?.map(([h,k])=>[h,k+ind.length])}
  return {...m,meta,attribute,nah,nahKurz,revers189:true}
}

export function vera182(m,p){
  const v=m.vera182?m:grund(m,p)
  if(!an||!v.vera182||p?.stoff!==-1||p.figur!=='platin'||p.id!=='platin'||
     p.stufe!==0||v.meta.id!=='platin'||v.revers189)return v
  if(!bereit.has(v))bereit.set(v,mantel(v))
  return bereit.get(v)
}
