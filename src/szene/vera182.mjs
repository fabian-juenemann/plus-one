// Nach kontur177 und nach der Kleiderwahl in zuordnen(p,i).
// Nur die Figur am Pult erhält ein eigenes Nahmodell.
const an=new URLSearchParams(globalThis.location?.search).get('vera182')!=='0'
const bereit=new WeakMap()
const glatt=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const ton=(f,i,x)=>{
  for(let k=4*i;k<4*i+3;k++)f[k]=Math.min(255,Math.round(f[k]*x))
}

function stirn(a,grund,schnitt){
  const p=a.position.array,f=a.aFarbe.array
  // Die Kontur der Stirn im Originalrig fällt nach vorn ab. Den letzten
  // Ring leicht nach innen einziehen. Er bleibt unter den Haarspitzen.
  const bogen=x=>.0018+.0056*Math.exp(-(((x+.025)/.023)**2))
  for(let j=-5;j<=5;j++){
    const spalte=(j+48)%48,x=p[3*(grund+11*48+spalte)]
    const ab=glatt((.056-Math.abs(x))/.018)*bogen(x)
    for(let r=6;r<=11;r++){
      const i=grund+48*r+spalte,t=glatt((r-5)/5)
      p[3*i+1]-=ab*t*(r===11 ? .66:1.10)
      p[3*i+2]-=ab*t
      ton(f,i,1.-t*(.078+.026*Math.cos(j*2.7)))
    }
  }

  // Unterschiedlich lang über den Ansatz streichen. Die Spitzen bleiben
  // mit der geschlossenen Kappe verbunden, keine einzelnen Haar-Karten.
  for(let j=-8;j<=8;j++){
    const start=schnitt+24*((j+76)%76),x=p[3*(start+22)]
    const frei=glatt((.057-Math.abs(x))/.018)
    const welle=.5+.5*Math.cos(j*2.24+.32)
    const fall=frei*(bogen(x)+.0015+.0038*welle)
    const zug=frei*(.0028+.0022*welle)
    for(let r=2;r<=7;r++){
      const t=glatt((r-1)/6)
      const dx=zug*t,dy=t*(zug*x/.100-.78*fall),dz=-fall*t
      for(let l=0;l<3;l++){
        const i=start+3*r+l
        p[3*i]+=dx;p[3*i+1]+=dy;p[3*i+2]+=dz
        ton(f,i,1.-.065*frei*t*t)
      }
    }
  }
}

function kette(a,start,kurz){
  const p=a.position.array,f=a.aFarbe.array
  // 24 Drahtquerschnitte, dann zwölf Glieder mit je sechs Querschnitten.
  // Nur vorn etwas mehr Deckung. Die Verlaufslinie und die Abstände der
  // Ketten bleiben gleich, auch bei der höheren Lage über dem Netz.
  for(let r=0;r<96;r++){
    const i=start+3*r
    const vorn=glatt((-p[3*i+1]-.018)/.06)
    const plus=vorn*(r<24?.12:.16)
    for(let k=0;k<3;k++){
      const j=3*i+k,c=(p[j]+p[j+3]+p[j+6])/3
      for(let u=j;u<=j+6;u+=3)p[u]+=(p[u]-c)*plus
    }
    for(let j=i;j<i+3;j++){
      f[4*j]+=Math.round(vorn*(kurz?6:1))
      f[4*j+1]+=Math.round(vorn*(kurz?10:5))
      f[4*j+2]+=Math.round(vorn*(kurz?16:12))
    }
  }
}

// Positionen am Ohr in Millimetern am unverformten Platinmodell.
// Die Creolen im KissKat belegen die unteren beiden Ohrläppchen.
const lappen=[[-84,-53,1637,3.8],[84,-53,1637,3.8]]
const rand=[[-86.5,-50.5,1646,3.35],[-89.5,-43.5,1655,3.1],[-92.5,-38.5,1664,2.85]]

function stecker(a,ind,ab,[x,y,z,r],kopf){
  // Achtkantige Fassung, gewölbte Vorderseite mit stetiger Normale.
  // Die Basis ruht im Ohr. Dieselbe Metallkennung wie an der Halskette.
  const nx=Math.sign(x)*.6,ny=-.8
  function punkt(i,u,v,w,l,h,t,silber){
    a.position.array.set([.001*(x+.8*u+nx*w),.001*(y+nx*u+ny*w),.001*(z+v)],3*i)
    a.normal.array.set([.8*l+nx*t,nx*l+ny*t,h].map(q=>Math.round(q*32767)),3*i)
    a.aKnochen.array[4*i]=kopf
    a.aGewicht.array[4*i]=255
    a.aMaterial.array[i]=5
    a.aFarbe.array.set([silber-15,silber-9,silber,0],4*i)
  }
  for(let j=0;j<8;j++){
    const c=Math.cos(j*Math.PI/4),s=Math.sin(j*Math.PI/4)
    const i=ab+j,k=ab+(j+1)%8
    punkt(i,r*c,r*s,-.62*r,.96*c,.96*s,.28,175)
    punkt(i+8,r*.91*c,r*.91*s,.35*r,.60*c,.60*s,.80,242)
    ind.push(i,k,k+8,i,k+8,i+8,i+8,k+8,ab+16,k,i,ab+17)
  }
  punkt(ab+16,0,0,.79*r,0,0,1,255)
  punkt(ab+17,0,0,-1.45*r,0,0,-1,125)
}

function modell(m){
  const netz=m.meta.id==='platinNetz',punkte=netz?rand:[...lappen,...rand]
  const teile={}
  let n=0
  for(const [name,,zahl] of m.meta.teile){
    teile[name]=[n,zahl]
    n+=zahl
  }
  if(m.meta.kopf!==44||n!==m.meta.n||teile.haargrund?.[1]!==577||
     teile.schnitt?.[1]!==1824||teile.kette0?.[1]!==288||teile.kette1?.[1]!==288)
    throw Error('Vera 182, unbekannte Anordnung des Platinmodells')
  const attribute={},zusatz=18*punkte.length
  for(const [name,b] of Object.entries(m.attribute)){
    const neu=new b.array.constructor((n+zusatz)*b.itemSize)
    neu.set(b.array)
    attribute[name]=new b.constructor(neu,b.itemSize,b.normalized)
  }
  stirn(attribute,teile.haargrund[0],teile.schnitt[0])
  kette(attribute,teile.kette0[0],true)
  kette(attribute,teile.kette1[0],false)
  const ind=[]
  punkte.forEach((ort,i)=>stecker(attribute,ind,n+18*i,ort,m.meta.kopf))

  // Das Pult blendet am Ende des Nahindex unterschiedlich viele Beine
  // aus. Voranstellen erhält sämtliche Stufen als Präfix desselben Puffers.
  const alt=m.nah,kurz=m.nahKurz
  const roh=new alt.array.constructor(ind.length+alt.count)
  roh.set(ind);roh.set(alt.array,ind.length)
  const nah=new alt.constructor(roh,1)
  if(kurz&&(kurz.array.buffer!==alt.array.buffer||kurz.array.byteOffset!==alt.array.byteOffset))
    throw Error('Vera 182, kurzer Nahindex ist kein Präfix')
  const nahKurz=kurz&&new kurz.constructor(roh.subarray(0,ind.length+kurz.count),1)
  const meta={...m.meta,n:n+zusatz,nahGefiltert:true,
    teile:[...m.meta.teile,['ohrstecker','metall',zusatz,ind.length/3]],
    nahStufen:m.meta.nahStufen?.map(([h,k])=>[h,k+ind.length])}
  return {...m,meta,attribute,nah,nahKurz,vera182:true}
}

export function vera182(m,p){
  if(!an||p?.id!=='platin'||p.figur!=='platin'||p.stufe!==0||!m.nah||
      (m.meta.id!=='platin'&&m.meta.id!=='platinNetz'))return m
  if(!bereit.has(m))bereit.set(m,modell(m))
  return bereit.get(m)
}
