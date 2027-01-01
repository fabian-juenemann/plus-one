// Nach allen Änderungen der Modellteile, vor dem ersten Upload.
// Schätzwert je Instanz bei leerem FIFO. Die reale GPU darf anders arbeiten.
const modus=new URLSearchParams(globalThis.location?.search).get('fernsparen192')
const aktiv=['bericht','hinten','schatten','beide'].includes(modus)
const werte=new WeakMap()
let millisekunden=0

function aufwand(ix,marke,k){
  marke.fill(0)
  let t=k
  for(let i=0;i<ix.length;i++){
    const v=ix[i]
    if(t-marke[v]>=k)marke[v]=++t
  }
  return t-k
}

// Je 64 aufeinanderfolgende Dreiecke als getrennten Block zählen.
// Schützt gegen eine Verschlechterung bei blockweiser Verarbeitung.
function bloecke(ix,marke){
  marke.fill(0)
  let n=0
  for(let i=0;i<ix.length;i++){
    const v=ix[i],gruppe=1+Math.floor(i/192)
    if(marke[v]!==gruppe){marke[v]=gruppe;n++}
  }
  return n
}

// Durchlauf nach dem Tipsify-Prinzip. Geschlossene Dreiecke bleiben
// als geordnete Tripel erhalten. Verändert wird nur ihre Abfolge.
function folge(ix,n,marke){
  const offen=new Uint32Array(n)
  for(let i=0;i<ix.length;i++)offen[ix[i]]++
  const start=new Uint32Array(n+1)
  for(let i=0;i<n;i++)start[i+1]=start[i]+offen[i]
  const frei=start.slice(0,n)
  const nachbarn=new Uint32Array(ix.length)
  for(let i=0;i<ix.length;i++)nachbarn[frei[ix[i]]++]=Math.floor(i/3)
  const neu=new ix.constructor(ix.length)
  const getan=new Uint8Array(ix.length/3)
  const rueck=new ix.constructor(ix.length)
  const k=24
  marke.fill(0)
  let t=k,stapel=0,aus=0,weiter=0,v=ix[0]
  // Bei einer Sackgasse auf den zuletzt ausgegebenen noch offenen
  // Punkt zurück. Jeder Eintrag wird höchstens einmal abgearbeitet.
  while(aus<ix.length){
    const vorher=aus
    for(let i=start[v];i<start[v+1];i++){
      const d=nachbarn[i]
      if(getan[d])continue
      getan[d]=1
      for(let j=3*d;j<3*d+3;j++){
        const w=ix[j]
        neu[aus++]=w
        rueck[stapel++]=w
        offen[w]--
        if(t-marke[w]>=k)marke[w]=++t
      }
    }
    if(vorher===aus)throw Error('Fern 192, keine Fortsetzung')
    if(aus===ix.length)break
    let best=-1
    v=-1
    for(let j=vorher;j<aus;j++){
      const w=neu[j],alter=t-marke[w]
      if(offen[w]&&alter+2*offen[w]<=k&&alter>best){best=alter;v=w}
    }
    while(v<0&&stapel>0){
      const w=rueck[--stapel]
      if(offen[w])v=w
    }
    if(v<0){
      while(weiter<n&&!offen[weiter])weiter++
      if(weiter===n)throw Error('Fern 192, Index unvollständig')
      v=weiter
    }
  }
  return neu
}

export function fernsparen192(m){
  if(!aktiv)return
  const anfang=performance.now(),n=m.attribute.position.count,marke=new Uint32Array(n)
  for(let stufe=3;stufe<=8;stufe++){
    const index=m.indizes[stufe]
    if(werte.has(index))continue
    const ix=index.array
    if(index.count!==ix.length||ix.length%3||ix.some(v=>v>=n))
      throw Error('Fern 192, Indexbereich '+m.meta.id+' '+stufe)
    const alt=aufwand(ix,marke,24)
    const neu=folge(ix,n,marke)
    const probe=aufwand(neu,marke,24)
    const geeignet=probe<alt&&probe<=.90*alt&&
      aufwand(neu,marke,16)<=aufwand(ix,marke,16)&&
      aufwand(neu,marke,32)<=aufwand(ix,marke,32)&&
      bloecke(neu,marke)<=bloecke(ix,marke)
    const nutzen=geeignet&&(modus==='beide'||modus===(stufe===8?'schatten':'hinten'))
    // Die Quelldaten können sich Speicher mit anderen Stufen teilen.
    if(nutzen)index.array=neu
    werte.set(index,{alt,moeglich:geeignet?probe:alt,wahl:nutzen?probe:alt})
  }
  millisekunden+=performance.now()-anfang
}

// Einmal je Raumbesetzung. Der Schattenwert beruht auf einer kompletten
// Besetzung pro Lampe, die realen Lampenkegel schneiden davon Teile weg.
export function fernbericht192(status,personen,modelle){
  if(!aktiv)return
  const summen=Array.from({length:6},(_,i)=>({
    stufe:i+3,gaeste:0,dreiecke:0,alt:0,moeglich:0,wahl:0,ohneDaten:0
  }))
  function add(m,stufe){
    const a=summen[stufe-3],index=m.indizes[stufe],w=werte.get(index)
    a.gaeste++;a.dreiecke+=index.count/3
    if(!w){a.ohneDaten++;return}
    a.alt+=w.alt;a.moeglich+=w.moeglich;a.wahl+=w.wahl
  }
  for(const p of personen){
    const m=modelle.get(p.id)
    if(p.stufe>=3&&p.stufe<=7)add(m,p.stufe)
    add(m,8)
  }
  status.fern192={raum:status.raum,modus,millisekunden,summen}
  console.info('FERN192 '+JSON.stringify(status.fern192))
}
