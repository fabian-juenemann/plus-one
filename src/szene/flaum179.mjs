// Nach minafrisur177(m), vor modelle.set(id,m). Nur beim Laden von pink.
// Die hochauflösende Stufe teilt jede Spitze ab dem fünften Querschnitt.
// Sie verwendet dieselben Dreiecke, dieselben Kopfgewichte und dieselbe
// Animation. Das geschlossene Haar darunter bleibt an seinem Ort.
const fertig=new WeakSet()
const weich=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const byte=x=>Math.min(255,Math.max(0,Math.round(x)))
const norm=v=>{const s=1/Math.hypot(...v);return v.map(x=>s*x)}
const punkt=(a,i)=>[a[i*3],a[i*3+1],a[i*3+2]]
const minus=(a,b)=>a.map((x,j)=>x-b[j])

function grundton(f,grund){
  // Mehr Rosé zwischen den Strähnen. Am Stirnrand wird das Pink wärmer.
  for(let r=0;r<12;r++)for(let j=0;j<48;j++){
    const a=2*Math.PI*j/48
    const front=weich((Math.cos(a)-.36)/.64)
    const haut=front*weich((r-7)/4)
    const rose=weich((r-1)/6)*(.9+.12*Math.sin(a*7+.25*r))
    const b=4*(grund+48*r+j)
    f[b]=byte(f[b]+rose*43+haut*6)
    f[b+1]=byte(f[b+1]+rose*11+haut*23)
    f[b+2]=byte(f[b+2]+rose*25-haut*8)
  }
}

function verteilen(m,start,zahl){
  // Je Seite zwei Randpunkte in den letzten drei Querschnitten.
  // Nur die Laufzeitattribute wachsen. meta.daten beschreibt weiterhin
  // die unveränderte Quelldatei mit den Frame- und Indexbereichen.
  const alt=m.meta.n,neu=alt+zahl*12
  for(const a of Object.values(m.attribute)){
    const src=a.array,k=a.itemSize
    if(a.count!==alt||src.length!==alt*k)throw Error('Mina 179, Attributgröße stimmt nicht')
    const dst=new src.constructor(neu*k)
    dst.set(src)
    for(let i=0;i<zahl;i++)for(let r=0;r<3;r++)for(let j=0;j<4;j++){
      const von=(start+i*24+15+r*3+[0,1,1,2][j])*k
      const nach=(alt+i*12+r*4+j)*k
      for(let z=0;z<k;z++)dst[nach+z]=src[von+z]
    }
    a.array=dst
    a.count=neu
    m.bytes+=dst.byteLength-src.byteLength
  }
  return alt
}

function spalten(idx,start,alt){
  // Nur die rechte Hälfte jedes Bandes benutzt den zweiten Innenrand.
  // iNahKurz und die Unterteilungen des Nahbereichs teilen diesen Puffer.
  let anzahl=0
  for(let h=0;h<idx.length;h+=3){
    const lokal=idx[h]-start
    if(lokal<0||lokal>=1824||lokal%24<12)continue
    const i=Math.floor(lokal/24),anfang=start+24*i
    const rechts=(
      (idx[h]-anfang)%3===2||(idx[h+1]-anfang)%3===2||(idx[h+2]-anfang)%3===2)
    for(let z=h;z<h+3;z++){
      const v=idx[z]-anfang
      if(v<15)continue
      idx[z]=alt+i*12+4*(Math.floor(v/3)-5)+v%3+(rechts?1:0)
      anzahl++
    }
  }
  if(anzahl!==76*30)throw Error('Mina 179, unerwartete Teilung der Nahspitzen')
}

function bueschel(p,n,f,start,ast,pol,i){
  const ende=minus(punkt(p,start+22),pol)
  const stirn=weich((-ende[1]-.065)/.04)*weich((.097-Math.abs(ende[0]))/.038)
  const oben=weich((ende[2]+.062)/.078)
  const seite=weich((Math.abs(ende[0])-.042)/.075)
  const schlag=Math.sin(i*2.39+.34),wirbel=Math.cos(i*1.41+.6)
  const kurz=schlag<0?-1:1
  const rosa=.5+.5*Math.sin(i*3.68+.72)
  const last=minus(punkt(p,start+22),punkt(p,start+13))
  const lang=Math.hypot(...last)
  const feder=Math.min(.012,.19*lang)
  // Die Biegung wird in der Ruhepose des Kopfes festgelegt.
  for(let r=2;r<8;r++){
    const l=start+3*r,mitte=punkt(p,l+1)
    const q=norm(minus(punkt(p,l+2),punkt(p,l)))
    const aussen=norm([mitte[0]-pol[0],mitte[1]-pol[1],mitte[2]-pol[2]+.124])
    const grat=punkt(n,l+1)
    const t=Math.max(0,(r-4)/3)
    const farbe=[0,1,2].map(j=>(f[l*4+j]+f[l*4+4+j]*1.3+f[l*4+8+j])/3.3)
    const streu=(.22+.12*oben)*weich((r-1)/3)
    for(let k=0;k<3;k++){
      const v=l+k,b=v*4
      // Die mittlere Helligkeit des Büschels bleibt bestimmend.
      // Raumlicht modelliert die Form, kein gemalter Glanzstreifen.
      const kante=.19+.06*wirbel
      const warm=stirn*t
      const ziel=[196+rosa*28,49+rosa*21+warm*11,106+rosa*22-warm*16]
      for(let j=0;j<3;j++){
        const a=farbe[j]+(f[b+j]-farbe[j])*kante
        f[b+j]=byte(a*(1-streu)+ziel[j]*streu)
      }
      const normal=norm(grat.map((x,j)=>.24*n[v*3+j]+.24*x+.52*aussen[j]*32767))
      for(let j=0;j<3;j++)n[v*3+j]=Math.round(normal[j]*32767)
    }
    if(!t)continue
    for(const s of [-1,1]){
      const langseite=s!==kurz
      const drall=schlag*s
      const h=weich(t),schwung=Math.sin(Math.PI*t)
      const breite=(langseite?1:.76)*[0,0,0,0,0,.00285,.00190,.00027][r]
      const biegen=feder*(schlag*.54*t+wirbel*.31*schwung)
      const gabel=s*(.0034+feder*(.48+.26*wirbel)*t)
      const heben=feder*h*(.34+.84*oben+.95*seite+drall*.41)
      const lauf=(langseite ? .012:-.15-.12*rosa)*h
      const warm=stirn*t
      for(let j=0;j<2;j++){
        const v=ast+(r-5)*4+(s>0?2:0)+j
        const basis=l+(s>0?1:0)+j
        const quer=biegen+gabel+(2*j-1)*breite
        const faktor=(langseite?1.01:.88+.08*rosa)*(1-.13*warm)
        for(let z=0;z<3;z++){
          p[3*v+z]=mitte[z]+q[z]*quer+aussen[z]*heben+last[z]*lauf
          f[4*v+z]=byte(f[4*basis+z]*faktor+warm*[5,11,4][z])
        }
        // Sanfte Richtungsänderung zwischen den auslaufenden Fasern.
        const richtung=norm(q.map((x,z)=>n[basis*3+z]/32767+x*s*.082))
        for(let z=0;z<3;z++)n[3*v+z]=Math.round(32767*richtung[z])
      }
    }
  }
}

export function flaum179(m){
  if(m.meta.id!=='pink'||fertig.has(m))return
  if(new URLSearchParams(globalThis.location?.search).get('flaum179')==='0')return
  const meta=m.meta
  let grund,start=0
  for(const [name,,zahl] of meta.teile){
    if(name==='haargrund'&&zahl===577)grund=start
    if(name==='schnitt'&&zahl===1824)break
    start+=zahl
  }
  if(grund==null||start!==grund+577||start+1824>meta.n||meta.indexBytes!==2||
     meta.n+912>65535||!meta.daten.iNah)
    throw Error('Mina 179, unbekannter Haaraufbau')
  const {position,normal,aFarbe}=m.attribute
  const nah=m.nah?.array??new Uint16Array(position.array.buffer,...meta.daten.iNah)
  const alt=verteilen(m,start,76)
  const p=position.array,n=normal.array,f=aFarbe.array,pol=punkt(p,start-1)
  grundton(f,grund)
  for(let i=0;i<76;i++)bueschel(p,n,f,start+i*24,alt+i*12,pol,i)
  spalten(nah,start,alt)
  spalten(m.indizes[0].array,start,alt)
  fertig.add(m)
}

