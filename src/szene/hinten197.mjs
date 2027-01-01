// Nur beim Raumwechsel. Weder der Rig in g.daten noch das Schattenmodell
// dürfen die Kamerakopie bekommen. Die Indizes aller Ecken bleiben geordnet.
const basis = ['position','normal','aKnochen','aGewicht','aFarbe','aFotoUV','aMaterial']
const bereit = new WeakMap()

// Größenmodell für getrennte, auf 64 Byte ausgerichtete Attributpuffer.
// Jede erstmals berührte Zeile pro Instanz zählt einmal, auch beim Straddeln.
function zeilen(karte,breite){
  let ende=-1,n=0
  for(let i=0;i<karte.length;i++)if(karte[i]){
    const a=Math.floor(i*breite/64),b=Math.floor(((i+1)*breite-1)/64)
    n+=b-Math.max(ende,a-1)
    ende=b
  }
  return n
}

function kopie(x,y,breite,n,ordnung){
  if(breite===1){
    for(let i=0;i<n;i++)y[i]=x[ordnung[i]]
  }else if(breite===4&&!(x.byteOffset%4)){
    const a=new Uint32Array(x.buffer,x.byteOffset,x.byteLength/4),b=new Uint32Array(y.buffer)
    for(let i=0;i<n;i++)b[i]=a[ordnung[i]]
  }else{
    for(let i=0;i<n;i++){
      const von=ordnung[i]*breite
      for(let j=0;j<breite;j++)y[i*breite+j]=x[von+j]
    }
  }
}

function packe(T,geo,pruefen){
  const ix=geo.index, alt=ix?.array, anzahl=geo.attributes.position?.count
  if(!anzahl||!alt?.length||ix.itemSize!==1||ix.normalized||
     !(alt instanceof Uint16Array||alt instanceof Uint32Array)||
     geo.drawRange.start!==0||geo.drawRange.count!==alt.length||alt.length%3)return
  const quellen=Object.entries(geo.attributes)
  if(quellen.length!==basis.length||quellen.some(([name,a])=>!basis.includes(name)||
    !a.isBufferAttribute||a.isInstancedBufferAttribute||a.count!==anzahl||
    a.array.length!==a.itemSize*anzahl))return

  // Erstes Auftreten entscheidet über die Adresse. Kein Schweißen von Nähten,
  // kein Umsortieren der Dreiecke und kein Verändern der Eckreihenfolge.
  const karte=new Uint32Array(anzahl), reihenfolge=new Uint32Array(Math.min(anzahl,alt.length))
  const neu=new alt.constructor(alt.length)
  let n=0
  for(let j=0;j<alt.length;j++){
    const i=alt[j]
    if(i>=anzahl)throw Error('Hintere Gäste, ungültiger Index')
    if(!karte[i]){reihenfolge[n]=i;karte[i]=++n}
    neu[j]=karte[i]-1
  }
  if(n>=anzahl||n>=65536&&neu instanceof Uint16Array)return
  const aus=[],bericht={punkte:n,dreiecke:alt.length/3,bytes:neu.byteLength}
  if(pruefen){
    bericht.vorher=bericht.nachher=0
    for(let i=0;i<alt.length;i++)if(reihenfolge[neu[i]]!==alt[i])throw Error('Indexfolge verändert')
  }
  for(const [name,a] of quellen){
    const src=a.array,k=a.itemSize, dst=new src.constructor(n*k)
    const breite=k*src.BYTES_PER_ELEMENT
    // Die Float-Bitmuster bleiben erhalten.
    const x=new Uint8Array(src.buffer,src.byteOffset,src.byteLength)
    const y=new Uint8Array(dst.buffer,dst.byteOffset,dst.byteLength)
    kopie(x,y,breite,n,reihenfolge)
    const b=new T.BufferAttribute(dst,k,a.normalized)
    b.gpuType=a.gpuType
    aus.push([name,b])
    bericht.bytes+=dst.byteLength
    if(pruefen){
      bericht.vorher+=64*zeilen(karte,breite)
      bericht.nachher+=64*Math.ceil(dst.byteLength/64)
      for(let i=0;i<n;i++)for(let j=0;j<breite;j++){
        if(x[reihenfolge[i]*breite+j]!==y[i*breite+j])throw Error('Attribut verändert '+name)
      }
    }
  }
  const ziel=new T.BufferAttribute(neu,1)
  ziel.gpuType=ix.gpuType
  geo.setIndex(ziel)
  for(const [name,a] of aus)geo.setAttribute(name,a)
  return bericht
}

// Installation in einer getrennten Testmontage vor belegung(), dort sind
// sämtliche Mitglieder bekannt und die Instanzdaten noch nicht gebunden.
export function hinten197(T,aktiv,personen,status,suche=globalThis.location?.search){
  const modus=new URLSearchParams(suche).get('hinten197')
  if(modus!=='1'&&modus!=='pruefen')return
  const beginn=performance.now(),pruefen=modus==='pruefen'
  const summe={modus,gruppen:0,gaeste:0,punkte:0,dreiecke:0,bytes:0,neu:0,uebersprungen:0}
  if(pruefen)summe.vorher=summe.nachher=0
  for(const g of aktiv){
    if(!(g.stufe>=3&&g.stufe<=7))continue
    const geo=g.mesh.geometry,zahl=g.liste.length
    if(g.liste.some(i=>{
      const p=personen[i]
      return !(p?.reihe>2)||p.figur||p.rolle||p.rolle3d||p.stufe!==g.stufe
    })){summe.uebersprungen+=zahl;continue}
    let b=bereit.get(geo)
    if(!b){
      b=packe(T,geo,pruefen)
      if(!b){summe.uebersprungen+=zahl;continue}
      bereit.set(geo,b)
      summe.neu+=b.bytes
    }
    summe.gruppen++
    summe.gaeste+=zahl
    summe.bytes+=b.bytes
    summe.punkte+=b.punkte*zahl
    summe.dreiecke+=b.dreiecke*zahl
    if(pruefen){summe.vorher+=b.vorher*zahl;summe.nachher+=b.nachher*zahl}
  }
  summe.ms=performance.now()-beginn
  status.hinten197=summe
  if(pruefen)console.info('HINTEN197',summe)
}
