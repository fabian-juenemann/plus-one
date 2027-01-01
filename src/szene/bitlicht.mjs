// PBL1, Variante 5. Alle Moduskennungen 0 bis 4 bleiben lesbar.
// Kein Zugriff auf THREE, keine Abhängigkeiten, auch als Node-Probe nutzbar.
const pruefe=(ok,text)=>{if(!ok)throw Error('Bitlicht · '+text)}

// Ein Halbbyte auf die jeweils niedrigsten Bits von vier Bytes verteilen.
const tief=new Int32Array(256),hoch=new Int32Array(256)
for(let i=0;i<256;i++){
  const spreizen=x=>(x&1)|((x&2)<<7)|((x&4)<<14)|((x&8)<<21)
  tief[i]=spreizen(i)
  hoch[i]=spreizen(i>>>4)
}

function klassisch(a,w,art){
  if(art===0)return a
  const b=new Uint8Array(a.length),N=a.length/w
  for(let base=0;base<N;base+=8192){
    const hi=Math.min(base+8192,N)
    for(let i=0;i<w;i++){
      let j=base*w+i,v=base===0?0:b[j-w],r=N*i+base
      const end=N*i+hi
      if(art===1)for(;r<end;r++,j+=w)b[j]=a[r]
      else if(art===2)for(;r<end;r++,j+=w)b[j]=(v=(v+a[r])&255)
      else for(;r<end;r++,j+=w)b[j]=(v^=a[r])
    }
  }
  return b
}

function ebenen(a,p,s,breite,b,ziel,von,bis){
  const ende=p+breite*8*s
  pruefe(ende<=a.length,'Abgeschnittene Bit-Ebenen')
  for(let i=0,k=p;i<breite*8;i++,k+=s){
    const ref=a[p-breite*8+i]
    pruefe(ref<=i,'Ungültiger Ebenenverweis')
    if(ref){
      let r=p+(ref-1)*s
      for(let j=k;j<k+s;j++,r++)a[j]^=a[r]
    }
  }
  // 8 × 8 Bits je Schritt. Beim letzten Teilblock nur echte Einträge schreiben.
  // Im selben Fenster zunächst alle Zielbytes schreiben. Bei großen BC-Dateien
  // würde ein Durchgang pro Spalte den ganzen Ausgabepuffer mehrfach berühren.
  for(let base=von;base<bis;base+=1024)for(let j=0;j<breite;j++){
    const ende=Math.min(base+1024,bis)
    let t=p+j*8*s+((base-von)>>>3)
    for(let i=base;i<ende;i+=8,t++){
      const u=a[t],v=a[t+s],w=a[t+2*s],x=a[t+3*s]
      const y=a[t+4*s],z=a[t+5*s],l=a[t+6*s],r=a[t+7*s]
      const lo=tief[u]|tief[v]<<1|tief[w]<<2|tief[x]<<3|tief[y]<<4|tief[z]<<5|tief[l]<<6|tief[r]<<7
      const hi=hoch[u]|hoch[v]<<1|hoch[w]<<2|hoch[x]<<3|hoch[y]<<4|hoch[z]<<5|hoch[l]<<6|hoch[r]<<7
      if(i+7<bis){
        b[ziel[i]+j]=lo
        b[ziel[i+1]+j]=lo>>>8
        b[ziel[i+2]+j]=lo>>>16
        b[ziel[i+3]+j]=lo>>>24
        b[ziel[i+4]+j]=hi
        b[ziel[i+5]+j]=hi>>>8
        b[ziel[i+6]+j]=hi>>>16
        b[ziel[i+7]+j]=hi>>>24
      }else{
        for(let q=0;i+q<bis;q++)b[ziel[i+q]+j]=(q<4?lo:hi)>>>((q&3)*8)
      }
    }
  }
  return ende
}

function entflechten(a,n){
  const N=n/16,anzahl=new Uint32Array(32),start=new Uint32Array(32)
  pruefe(a.length>N,'Gruppen fehlen')
  for(let i=0;i<N;i++){
    const g=a[i]
    if(g>=32)throw Error('Bitlicht · Gruppennummer')
    anzahl[g]++
  }
  for(let i=1;i<32;i++)start[i]=start[i-1]+anzahl[i-1]
  const ziel=new Uint32Array(N),b=new Uint8Array(n)
  for(let i=0;i<N;i++)ziel[start[a[i]]++]=i*16
  let p=N
  for(let g=0;g<32;g++){
    const k=anzahl[g]
    if(!k)continue
    const bis=start[g],von=bis-k,art=a[p++]
    pruefe(art===0||art===1||art===8||art===12||art===16,'Ebenenzahl')
    if(art===1){
      pruefe(p+16*k<=a.length,'Bytegruppe')
      for(let base=von;base<bis;base+=1024){
        const ende=Math.min(bis,base+1024)
        for(let j=0;j<16;j++){
          let r=p+j*k+base-von
          for(let i=base;i<ende;i++)b[ziel[i]+j]=a[r++]
        }
      }
      p+=16*k
      continue
    }
    if(art)p=ebenen(a,p+art*8,(k+7)>>>3,art,b,ziel,von,bis)
    if(art===16)continue
    pruefe(p+(16-art)*k<=a.length,'Blockrest')
    for(let i=von;i<bis;i++){
      const q=ziel[i]
      for(let j=art;j<16;j++)b[q+j]=a[p++]
    }
  }
  pruefe(p===a.length,'Überzählige Daten')
  return b
}

export async function bitlicht(arr){
  if(arr.byteLength<12||arr[0]!==80||arr[1]!==66||arr[2]!==76||arr[3]!==49)return arr
  const h=new DataView(arr.buffer,arr.byteOffset,arr.byteLength)
  const art=arr[4],w=arr[5],n=h.getUint32(8,true)
  pruefe(art<=5&&(art!==5||w===16)&&[2,4,16].includes(w)&&h.getUint16(6,true)===1&&n&&n<=96000000&&n%w===0,'Dateikopf')
  if(art===4){
    pruefe(arr.length===12+n,'Rohdatenlänge')
    return arr.slice(12)
  }
  const b=new Uint8Array(art===5?n+n/16+32*241:n)
  const r=new Blob([arr.subarray(12)]).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
  let pos=0
  for(;;){
    const {value,done}=await r.read()
    if(done)break
    if(pos+value.length>b.length){
      await r.cancel()
      throw Error('Bitlicht · Daten zu lang')
    }
    b.set(value,pos)
    pos+=value.length
  }
  if(art===5)return entflechten(b.subarray(0,pos),n)
  pruefe(pos===n,'Daten unvollständig')
  return klassisch(b,w,art)
}
