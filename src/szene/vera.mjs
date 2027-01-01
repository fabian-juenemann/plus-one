// Vera beim Tanzen im KissKat. Das unberührte Grundmodell bleibt für
// andere Räume im Ladespeicher. Keine Textur, kein zweiter Tanzclip.
const ablegen=new Set(['glas0','glas1','steg','buegel0','buegel1','hueftkette','armbandl'])
const hautton=[.53520387,.34007775,.25923623] // platin/kopf.npz, hautfarbe
const silber=[228,230,234,0]
const glatt=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
const farbe=x=>Math.round(255*Math.sqrt(Math.min(1,Math.max(0,x))))

// Das Handstück teilt die Naht mit der Haut. Weglassen würde die Hand
// öffnen.
function hand(a,i){
  const [x,y,z]=a.position.array.subarray(i*3,i*3+3)
  const f=.5+.22*Math.sin(29*x-32*y+12*z)*Math.cos(21*z+17*y)+.13*Math.cos(96*x+51*z+16*y)
  const t=glatt((Math.abs(x)-.31)/.14),grund=.948+.066*f
  a.aMaterial.array[i]=0
  a.aFarbe.array.set([
    farbe(hautton[0]*grund*(1+.046*t)),farbe(hautton[1]*grund*(1-.051*t)),
    farbe(hautton[2]*grund*(1-.067*t)),0
  ],4*i)
}

function ausschnitt(a,i){
  // Die höhere Tankform.
  // Nur die vordere Partie zwischen den beiden Originalträgern einfassen.
  const v=a.position.array,x=Math.abs(v[i*3]),y=v[i*3+1],z=v[i*3+2]
  if(x>.075||y>-.028||z<1.44)return
  const hoehe=1.498395+.072*(Math.max(0,x-.015)/.088)**2
  if(z>hoehe)return
  const dunkel=glatt((hoehe-z)/.008)
  a.aMaterial.array[i]=2
  a.aFarbe.array.set([20+9*dunkel,19+9*dunkel,22+10*dunkel,0],4*i)
}

function kette(a,i,kurz){
  // Die beiden Frontbögen liegen 30 bzw. 94 mm unter dem Halsansatz.
  // Hinten und auf der Schulter bleibt der Draht am ursprünglichen Ort.
  const v=a.position.array,n=a.normal.array,k=3*i
  const spanne=kurz?.085:.123
  const t=(-v[k+1]-.012)/spanne
  if(t<=0)return
  const anteil=glatt(t),ableitung=t<1?-6*t*(1-t)/spanne:0
  const tiefe=kurz?.010:.011
  v[k+1]+=tiefe*anteil
  v[k+2]+=.031*anteil
  // Inverse Transponierte derselben Abbildung für die Glanzlichter.
  const x=n[k],y=(n[k+1]-.031*ableitung*n[k+2])/(1+tiefe*ableitung),z=n[k+2]
  const f=32767/Math.max(1,Math.hypot(x,y,z))
  n[k]=Math.round(x*f);n[k+1]=Math.round(y*f);n[k+2]=Math.round(z*f)
}

function creole(a,anfang,seite){
  // Die beiden Rahmen haben genau die benötigten 16 x 4 Punkte und sind
  // schon starr an Kopf 44 gebunden. Die Ohrpunkte stammen aus ohrpunkte()
  // am ursprünglichen Platinmodell. Maße und Neigung wie im Pixie-Kostüm.
  const ohr=seite<0?[-.08252461,-.05090747,1.63396817]:[.08305430,-.05025999,1.63369686]
  const v=a.position.array,n=a.normal.array
  const ux=seite*Math.cos(40*Math.PI/180),uy=-Math.sin(40*Math.PI/180)
  for(let j=0;j<16;j++){
    const t=j*Math.PI/8,x=Math.cos(t)*ux,y=Math.cos(t)*uy,z=Math.sin(t)
    for(let k=0;k<4;k++){
      const i=anfang+j*4+k,c=Math.cos(k*Math.PI/2),s=Math.sin(k*Math.PI/2)
      const nx=c*x-s*uy,ny=c*y+s*ux,nz=c*z
      v[3*i]=ohr[0]+seite*.001+.0055*x+.001*nx
      v[3*i+1]=ohr[1]-.002+.0055*y+.001*ny
      v[3*i+2]=ohr[2]-.0035+.0055*z+.001*nz
      n[3*i]=Math.round(32767*nx);n[3*i+1]=Math.round(32767*ny);n[3*i+2]=Math.round(32767*nz)
      a.aFarbe.array.set(silber,4*i)
      a.aMaterial.array[i]=5
    }
  }
}

function zuschnitt(meta,a){
  const aus=new Uint8Array(meta.n)
  let start=0
  for(const [name,,anzahl] of meta.teile){
    const ende=start+anzahl
    if(ablegen.has(name))aus.fill(1,start,ende)
    if(name==='rand0'||name==='rand1'){
      if(anzahl!==64)throw Error('Unerwartetes Profil der Platinfassung')
      creole(a,start,name==='rand0'?-1:1)
    }else if(name==='handschuhe'){
      for(let i=start;i<ende;i++)hand(a,i)
    }else if(name==='kette0'||name==='kette1'){
      for(let i=start;i<ende;i++)kette(a,i,name==='kette0')
    }else if(name==='haut'){
      for(let i=start;i<ende;i++)ausschnitt(a,i)
    }
    start=ende
  }
  if(start!==meta.n)throw Error('Unvollständige Teilbereiche im Platinmodell')
  return aus
}

// Jedes Dreieck liegt komplett in einem Teil. Dieselbe Auswahl für alle
// Stufen, einschließlich des kurzen Ausschnitts oberhalb des Pults.
function filter(index,aus){
  const roh=index.array
  let n=0
  for(let i=0;i<roh.length;i+=3)if(!aus[roh[i]])n+=3
  if(n===roh.length)return index
  const neu=new roh.constructor(n)
  for(let i=0,j=0;i<roh.length;i+=3){
    if(aus[roh[i]])continue
    neu[j++]=roh[i];neu[j++]=roh[i+1];neu[j++]=roh[i+2]
  }
  return new index.constructor(neu,1)
}

// Die verdeckten Partien hinter dem Pult liegen am Ende des Nahindex.
// Seine Präfixlängen nach dem Ablegen der Accessoires neu bestimmen.
function stufenBis(index,aus,stufen){
  const werte=new Map()
  let k=0,n=0
  for(const ende of stufen.sort((a,b)=>a-b)){
    if(!Number.isInteger(ende)||ende<=0||ende%3||ende>index.count)
      throw Error('Ungültiger Nahindex für Vera')
    for(;k<ende;k+=3)if(!aus[index.array[k]])n+=3
    werte.set(ende,n)
  }
  return werte
}

export function platinNetz(m){
  if(m?.meta?.id!=='platin'||m.meta.version!==1)throw Error('KissKat braucht Veras Grundmodell')
  const attribute={...m.attribute}
  for(const key of ['position','normal','aMaterial','aFarbe']){
    const alt=m.attribute[key]
    attribute[key]=new alt.constructor(alt.array.slice(),alt.itemSize,alt.normalized)
  }
  const aus=zuschnitt(m.meta,attribute)
  const indizes=m.indizes.map(i=>filter(i,aus))
  const stufen=indizes.map(i=>i.count/3)
  // meta.daten bezeichnet weiterhin den unveränderten Quellpuffer.
  const meta={...m.meta,id:'platinNetz',dreiecke:stufen[0],stufen}
  // Kein Übernehmen einer ggf. zwischengespeicherten Fernfassung.
  const vera={meta,attribute,indizes,textur:m.textur,clips:m.clips,bytes:m.bytes}
  if(m.nah){
    vera.nah=filter(m.nah,aus)
    const kurz=m.nahKurz?.array,lang=m.nah.array
    const praefix=kurz&&lang.buffer===kurz.buffer&&lang.byteOffset===kurz.byteOffset
    const grenzen=meta.nahStufen?.map(([,n])=>n)??[]
    if(praefix)grenzen.push(kurz.length)
    const bis=stufenBis(m.nah,aus,grenzen)
    if(meta.nahStufen?.length){
      meta.nahStufen=meta.nahStufen.map(([h,n])=>[h,bis.get(n)])
      meta.nahGefiltert=true
    }
    if(praefix)vera.nahKurz=new m.nahKurz.constructor(vera.nah.array.subarray(0,bis.get(kurz.length)),1)
  }
  if(m.nahKurz&&!vera.nahKurz)vera.nahKurz=filter(m.nahKurz,aus)
  return vera
}
