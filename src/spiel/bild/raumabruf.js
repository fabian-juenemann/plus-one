// Der Anlauf besitzt nur die ersten Raumdateien. Ein späterer
// Raumwechsel im laufenden Spiel hat kein Eintrittssignal.
export async function raumabruf(laden, binaer = fetch, signal = globalThis.eintritt?.ladesignal, traum1459 = false) {
  async function hole(pfad, art, abruf) {
    signal?.throwIfAborted()
    const antwort = await abruf(pfad, signal ? { signal } : undefined)
    signal?.throwIfAborted()
    if (!antwort.ok) throw Error(pfad + ': ' + antwort.status)
    const daten = await antwort[art]()
    signal?.throwIfAborted()
    return daten
  }
  const json = pfad => hole(pfad, 'json', fetch)
  const bytes = async pfad => new Uint8Array(await hole(pfad, 'arrayBuffer', binaer))
  if (!signal) { laden316.verwerfe1308?.();return laden(json, bytes) }
  signal.throwIfAborted()
  // Auch eine bereits laufende Bitmap-Dekodierung ohne Abort-API darf
  // die alte Bühne nicht bis zu ihrer Antwort festhalten.
  const halt = Promise.withResolvers()
  const ab = () => halt.reject(signal.reason)
  signal.addEventListener('abort', ab, { once: true })
  try {
    if(traum1459)return await Promise.race([laden(json,bytes,signal),halt.promise])
    const lokal=binaer===fetch && globalThis.location?.hostname==="127.0.0.1" && !(globalThis.navigator?.deviceMemory<4) && new URL(location.href).searchParams.get("puffer316")!=="0"
    if(!lokal)laden316.verwerfe1308?.()
    return await Promise.race([lokal ? laden316(laden,json,bytes,signal) : laden(json,bytes,signal),halt.promise])
  }
  finally { signal.removeEventListener('abort', ab) }
}

const raum318=Symbol.for('plus-one.raum316.v1')
const laden316=globalThis[raum318]??=(function puffer316(){
 const pult494=new Map()
 let paket=null, veraltet=false, zug=0, raum='', fertig=false, n=0
 const daten=new Map(), limit=42*1024*1024
 const lokal={cache:'no-store',mode:'same-origin',credentials:'omit',redirect:'error'}
 function leer(){
   daten.clear()
   fertig=false
   raum=''
   n=0
 }
 function neu(){
   leer()
   pult494.clear()
   veraltet=true
   throw Error('Spielversion geändert. Bitte neu laden. / Version changed. Please reload.')
 }
 async function stand(signal){
   signal.throwIfAborted()
   if(veraltet)neu()
   const r=await fetch('/dist/spiel.js',{...lokal,method:'HEAD',signal:AbortSignal.any([signal,AbortSignal.timeout(6000)])})
   signal.throwIfAborted()
   const id=r.headers.get('x-plus-one-b')
   if(r.status===200&&!r.redirected&&!paket&&id===null&&!veraltet)return false
   if(veraltet||r.status!==200||r.redirected||!/^[a-f0-9]{64}$/.test(id??'')||paket&&id!==paket)neu()
   paket=id
   return true
 }
 const grau1308=anschub1308(stand,lokal,()=>!fertig&&!veraltet&&!daten.size)
 const eintritt=async function eintritt(laden,json,bytes,signal){
   const vor1308=grau1308.uebernehmen(signal)
   const nr=++zug
   if(!fertig)leer()
   let gueltig=true, aktiv=true, ziel=''
   const stopp=()=>{
     aktiv=false
     if(nr===zug&&!fertig)leer()
   }
   signal.addEventListener('abort',stopp,{once:true})
   try {
     if(!(await (vor1308?vor1308.kopf:stand(signal))))return await laden(json,bytes,signal)
     const lesen=async pfad=>{
       signal.throwIfAborted()
       if(!aktiv||nr!==zug||!gueltig||typeof pfad!=='string')return bytes(pfad)
       const m=/^\/?raeume\/(barn|elise-indoor|elise-yard|waterbridge|globe|trezor|rombus|housegarden|kstreet|kisskat|berghall|sunrise)\/((?:grau|rgb|nebel)\.bc6h|(?:albedo|ton|sicht)\.bc7|(?:normale|tiefe)\.rg8|geometrie\.bin)$/.exec(pfad)
       if(!m||m[0]!==pfad||new URL(pfad,document.baseURI).href!==location.origin+'/raeume/'+m[1]+'/'+m[2])return bytes(pfad)
       if(ziel&&ziel!==m[1]){
         gueltig=false
         leer()
         return bytes(pfad)
       }
       ziel=m[1]
       if(vor1308&&ziel!==vor1308.id)vor1308.stopp()
       if(raum!==ziel){leer();raum=ziel}
       const name=m[2],treffer=daten.get(name)
       if(treffer)return treffer.slice()
       let a
       if(vor1308&&ziel===vor1308.id&&name==='grau.bc6h'){
         a=await vor1308.nimm()
         signal.throwIfAborted()
       }else{
       const r=await fetch(pfad,{...lokal,signal})
       signal.throwIfAborted()
       if(r.status!==200||r.redirected||r.headers.has('content-range'))throw Error(pfad+': '+r.status)
       a=new Uint8Array(await r.arrayBuffer())
       signal.throwIfAborted()
       if(!a.length||r.headers.has('content-length')&&r.headers.get('content-length')!==String(a.length))throw Error(pfad)
       }
       if(aktiv&&gueltig&&nr===zug&&!daten.has(name)){
         if(n+a.length>limit){gueltig=false;leer()}
         else {daten.set(name,a.slice());n+=a.length}
       }
       return a
     }
     const bilder=bilder494(pult494,signal,lokal,()=>aktiv&&nr===zug&&!veraltet)
     const resultat=await laden(json,lesen,signal,bilder.bild)
     signal.throwIfAborted()
     if(!await stand(signal))neu()
     if(aktiv&&nr===zug&&gueltig)bilder.uebernehmen()
     if(nr===zug)fertig=gueltig&&ziel===raum&&daten.size===9
     return resultat
   } finally {
     signal.removeEventListener('abort',stopp)
     stopp()
     grau1308.ende(vor1308)
   }
 }
 return Object.assign(eintritt,{vorabruf1308:grau1308.starte,verwerfe1308:grau1308.verwerfe})
})()

function bilder494(depot,signal,lokal,aktuell){
  const neu=new Map()
  async function bild(u,optionen,normal){
    signal.throwIfAborted()
    async function ohneDepot(){
      const b=await normal()
      if(signal.aborted){b.close();signal.throwIfAborted()}
      return b
    }
    const m=typeof u==='string'&&/^\/?(raeume\/gemeinsam\/pult\/kappen(?:_normale)?\.png)$/.exec(u)
    if(!m||m[0]!==u||typeof createImageBitmap!=='function')return ohneDepot()
    const url=location.origin+'/'+m[1]
    if(new URL(u,document.baseURI).href!==url)return ohneDepot()
    const alt=depot.get(url)
    let quelle=alt
    if(!quelle){
      const r=await fetch(url,{...lokal,signal})
      signal.throwIfAborted()
      if(r.status!==200||r.redirected||r.url!==url||r.headers.has('content-range'))throw Error(u+': '+r.status)
      quelle=await r.blob()
      signal.throwIfAborted()
      if(!quelle.size||r.headers.has('content-length')&&r.headers.get('content-length')!==String(quelle.size))throw Error(u)
    }
    let b
    try{b=await createImageBitmap(quelle,optionen)}
    catch(e){
      signal.throwIfAborted()
      if(!alt)throw e
      if(aktuell()&&depot.get(url)===alt)depot.delete(url)
      return ohneDepot()
    }
    if(signal.aborted){b.close();signal.throwIfAborted()}
    if(!alt&&quelle.type==='image/png'&&quelle.size<=256*1024&&b.width===2080&&b.height===192)
      neu.set(url,quelle)
    return b
  }
  function uebernehmen(){
    for(const [url,quelle] of neu)depot.set(url,quelle)
  }
  return {bild,uebernehmen}
}

function bereit1308(q,id,ordner,signal,tor){
 const an=q.getAll('vorabruf1308')
 return an.length===1&&an[0]==='1'&&['trezor','elise-indoor','rombus'].includes(id)&&
   ordner==='/raeume/'&&q.get('bild')!=='0'&&q.get('puffer316')!=='0'&&
   globalThis.location?.hostname==='127.0.0.1'&&!(globalThis.navigator?.deviceMemory<4)&&
   signal instanceof AbortSignal&&!signal.aborted&&tor instanceof AbortSignal&&!tor.aborted
}
function anschub1308(stand,lokal,frei){
 let offen=null,aktiv=0
 const gesehen=new WeakSet()
 function starte(id,signal,tor){
   if(offen||aktiv||!frei()||gesehen.has(signal)||globalThis.eintritt?.ladesignal!==signal||
      !bereit1308(new URLSearchParams(location.search),id,'/raeume/',signal,tor))return
   const pfad='/raeume/'+id+'/grau.bc6h',url=location.origin+pfad
   if(new URL(pfad,document.baseURI).href!==url)return
   const controller=new AbortController(),halt=AbortSignal.any([signal,tor,controller.signal])
   let daten
   const p=offen={id,signal,kopf:stand(halt),stopp:()=>controller.abort(),async nimm(){
     halt.throwIfAborted()
     if(!daten)throw Error('Graustapel schon übergeben')
     const d=daten
     daten=null
     const a=await d
     halt.throwIfAborted()
     return a
   }}
   halt.addEventListener('abort',()=>{
     if(offen===p)offen=null
     daten=null
   },{once:true})
   daten=p.kopf.then(async ok=>{
     if(!ok)return null
     halt.throwIfAborted()
     const r=await fetch(pfad,{...lokal,signal:halt,priority:'low'})
     halt.throwIfAborted()
     const bytes=id==='trezor'?8049090:id==='rombus'?13533609:14240520
     if(r.status!==200||r.redirected||r.url!==url||r.headers.has('content-range')||
        r.headers.get('content-length')!==String(bytes)){
       r.body?.cancel().catch(()=>{})
       throw Error('Graustapel '+pfad+' nicht vollständig')
     }
     const a=new Uint8Array(await r.arrayBuffer())
     halt.throwIfAborted()
     if(a.length!==bytes)throw Error('Graustapel '+pfad+' falsche Länge')
     return a
   })
   // Bis zum Eintritt darf der Fehler nicht unbehandelt eintreffen.
   // nimm() liest genau dasselbe Ergebnis einschließlich des Fehlers.
   daten.catch(()=>{})
 }
 function uebernehmen(signal){
   aktiv++
   gesehen.add(signal)
   const p=offen
   offen=null
   if(p?.signal===signal)return p
   p?.stopp()
   return null
 }
 return {starte,uebernehmen,verwerfe(){offen?.stopp()},ende(p){p?.stopp();aktiv--}}
}
export const vorabruf1308=laden316.vorabruf1308
