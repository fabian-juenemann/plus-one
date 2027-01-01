// Weltkoordinaten in Metern. Positionen liegen nach dem Laden in den
// Three-Achsen der Bühne vor. Die Geometrie enthält beide Windungen.
const KOPF=72

function pruefe(ok,grund){
  if(!ok) throw new Error('Raumnetz · '+grund)
}

export async function auspacken(THREE,buffer){
  pruefe(buffer.byteLength>KOPF,'Datei zu kurz')
  const d=new DataView(buffer)
  pruefe(d.getUint32(0,false)===0x4e455431,'Format')
  const n=d.getUint32(4,true),m=d.getUint32(8,true),laenge=d.getUint32(12,true)
  pruefe(n>0&&n<=m&&m%3===0&&m<=30000000,'Anzahl')
  pruefe(laenge>=9*n+m&&laenge<=9*n+5*m,'Länge')
  const b=[]
  for(let i=0;i<14;i++){
    b[i]=d.getFloat32(16+i*4,true)
    pruefe(Number.isFinite(b[i]),'Kamera')
  }
  pruefe(b[12]>0&&b[13]>0&&b[13]<30,'Tiefe')
  const strom=new Blob([new Uint8Array(buffer,KOPF)]).stream()
    .pipeThrough(new DecompressionStream('deflate')).getReader()
  const a=new Uint8Array(laenge)
  let pos=0
  while(true){
    const {value,done}=await strom.read()
    if(done) break
    pruefe(pos+value.length<=laenge,'Datenüberschuss')
    a.set(value,pos)
    pos+=value.length
  }
  pruefe(pos===laenge,'Abgeschnittener Datenstrom')
  const p=new Float32Array(3*n)
  const ix=n<65535 ? new Uint16Array(m) : new Uint32Array(m)
  let x=0,y=0,z=0
  for(let i=0,j=0;i<n;++i,j+=3){
    const u=a[i]|(a[i+n]<<8)|(a[i+2*n]<<16)
    const v=a[i+3*n]|(a[i+4*n]<<8)|(a[i+5*n]<<16)
    const q=a[i+6*n]|(a[i+7*n]<<8)|(a[i+8*n]<<16)
    x+=(u>>>1)^-(u&1)
    y+=(v>>>1)^-(v&1)
    z+=(q>>>1)^-(q&1)
    pruefe((x>>>0)<=262143&&(y>>>0)<=262143&&(z>>>0)<=1048575,'Koordinate')
    const s=x*(2/262143)-1,t=y*(2/262143)-1
    const dist=b[12]*Math.exp(z*(b[13]/1048575))
    p[j]=b[0]+dist*(b[9]+b[3]*s+b[6]*t)
    p[j+1]=b[1]+dist*(b[10]+b[4]*s+b[7]*t)
    p[j+2]=b[2]+dist*(b[11]+b[5]*s+b[8]*t)
  }
  pos=9*n
  let k=0
  for(let i=0;i<m;++i){
    let delta=0,shift=0,c
    do{
      pruefe(pos<a.length&&shift<=21,'Indexcodierung')
      c=a[pos++]
      delta|=(c&127)<<shift
      shift+=7
    }while(c&128)
    pruefe(delta<=k&&(delta!==0||k<n),'Index')
    ix[i]=delta===0 ? k++ : k-delta
  }
  pruefe(k===n&&pos===a.length,'Indexlänge')
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.BufferAttribute(p,3))
  g.setIndex(new THREE.BufferAttribute(ix,1))
  return g
}

export async function raumnetz(THREE,id){
  pruefe(/^[a-z0-9-]+$/.test(id),'Raumname')
  const antwort=await fetch('/spiel/raeume/'+id+'/geometrie.bin')
  pruefe(antwort.ok,id+' HTTP '+antwort.status)
  return auspacken(THREE,await antwort.arrayBuffer())
}
