// Seidels lose Decksträhnen. Unterlage, Kopfbindung und Minas Wirbel
// bleiben im bestehenden Aufbau. Alle Koordinaten in mm relativ zum Pol.
import {haargrund as wirbel} from './wirbel172.mjs'

const fertig=new WeakSet()

// Kurze Bahnen 3, 6, ..., 75. Jede Zeile enthält die freie Spitze
// sowie den seitlichen Schwung und die Höhe des letzten Griffs.
// Die langen Bahnen liegen im Netz zwischen diesen kurzen Strähnen.
const spitzen=[
  [ 15,-51, -4, -6,  3], [ 37,-55, -9,  8,  2], [ 22,-21,  6, -5,  3],
  [ 49,-29, -7,  8,  3], [ 38,-14,  2, -7,  4], [ 61, -4,-13,  6,  1],
  [ 34,  8,  5,  5,  3], [ 65, 24,-15, -9, -1], [ 49, 40, -8,  8,  3],
  [ 67, 82,-43, -9,-10], [ 35, 91,-24,  8, -5], [ 23,101,-30, -5, -4],
  [ -7, 78,-10,  8,  0], [-32, 99,-31,  7, -4], [-53, 78,-24, -8, -5],
  [-71, 66,-37,  5, -7], [-61, 32,-14, -8, -2], [-46, 15, -5,  7,  2],
  [-29,  7,  5, -5,  4], [-54,-12, -8,  7,  1], [-41,-22,  0, -6,  2],
  [-58,-39,-15, -7,  1], [-35,-48, -7,  8,  0], [-21,-38,  2, -4,  3],
  [ -8,-23,  7,  4,  4]
]

// Ausläufer über Stirn und Schläfen. Versatz quer zur Stirn und
// Zielhöhe auseinanderziehen, die bestehenden Ansätze beibehalten.
const stirn={
  0:[-6,-81],1:[-1,-71],2:[1,-83],4:[2,-75],5:[3,-72],
  7:[0,-82],8:[4,-87],10:[-1,-94],11:[7,-103],
  65:[-5,-102],67:[-2,-90],68:[4,-81],70:[-4,-73],71:[2,-85],
  73:[-2,-79],74:[4,-73]
}

const kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const einheit=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)}
const quer=[-1,-.16,1], relief=[-.28,.42,-.24], knick=[-.72,.1,.56]
const fein=[.42,.74,.96,1,.91,.72,.36,.045]
const franse=[1,1,1,1,.98,.90,.70,.84]

function strähne(p,n,pol,start,i,spitze){
  const ende=stirn[i]
  const weg=[],breiten=[]
  if(spitze){
    const [x,y,z,schwung,hub]=spitze
    // Der Wirbel sitzt etwas seitlich. Eine niedrige gemeinsame Basis
    // trennt sich erst im letzten Drittel in schmale, freie Spitzen.
    const a=[x*.12-4,y*.12-4,-7]
    const b=[x*.40-5,y*.36-3,3]
    const inv=schwung/Math.hypot(x,y)
    const c=[x*.73-y*inv,y*.71+x*inv,hub]
    for(let j=0;j<8;j++){
      const t=j/7,u=1-t
      weg.push(a.map((v,k)=>v*u*u*u+3*b[k]*t*u*u+3*c[k]*t*t*u+spitze[k]*t*t*t))
      breiten.push(fein[j]*(3.2+(i*7%11)*.14))
    }
  }else{
    const [dx,z]=ende
    const dz=z-1000*(p[3*(start+22)+2]-p[3*pol+2])
    for(let j=0;j<8;j++){
      const k=3*(start+3*j),t=j/7
      const punkt=[0,1,2].map(c=>1000*(p[k+3+c]-p[3*pol+c]))
      punkt[0]+=dx*t*t*(2*t-1)
      punkt[1]-=2*t*t
      punkt[2]+=dz*t*t*t
      weg.push(punkt)
      breiten.push(franse[j]*500*Math.hypot(p[k+6]-p[k],p[k+7]-p[k+1],p[k+8]-p[k+2]))
    }
  }
  for(let j=0;j<8;j++){
    const a=weg[Math.max(0,j-1)],b=weg[Math.min(7,j+1)]
    const entlang=einheit(b.map((v,k)=>v-a[k]))
    const [x,y,z]=weg[j]
    const seite=einheit(kreuz([x,y,z+106],entlang)),hoch=kreuz(entlang,seite)
    for(let k=0;k<3;k++){
      const v=3*(start+3*j+k),f=32767/Math.hypot(1,knick[k])
      for(let c=0;c<3;c++){
        p[v+c]=p[3*pol+c]+.001*(weg[j][c]+breiten[j]*(quer[k]*seite[c]+relief[k]*hoch[c]))
        n[v+c]=Math.round(f*(hoch[c]+knick[k]*seite[c]))
      }
    }
  }
}

export function haargrund(m){
  const ergebnis=wirbel(m)
  if(m.meta.id!=='blaumann'||fertig.has(m))return ergebnis
  let pol,start=0
  for(const [name,,zahl] of m.meta.teile){
    if(name==='haargrund'&&zahl===577)pol=start+576
    if(name==='schnitt'&&zahl===76*24)break
    start+=zahl
  }
  if(pol==null||start!==pol+1||start+76*24>m.meta.n)throw Error('Seidels Haarnetz stimmt nicht')
  const p=m.attribute.position.array,n=m.attribute.normal.array
  for(let i=0;i<76;i++){
    const spitze=i>0&&i%3===0?spitzen[i/3-1]:null
    if(spitze||stirn[i])strähne(p,n,pol,start+i*24,i,spitze)
  }
  fertig.add(m)
  return ergebnis
}
