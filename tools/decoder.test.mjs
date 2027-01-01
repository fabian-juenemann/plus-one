// Node 24. Nur echte Quellmodule und synthetische Jobs, keine Medien.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const basis=join(import.meta.dirname,'..','src','spiel')
const m=await import(pathToFileURL(join(basis,'ladeplan.js')).href)
const ton=await import(pathToFileURL(join(basis,'musik','tonladen.js')).href)
assert.equal(typeof m.Ladeplan.prototype.vorgaenger3443,'function')
const wende=()=>new Promise(ja=>setImmediate(ja))
const globals=['requestAnimationFrame','cancelAnimationFrame','setTimeout','clearTimeout']
const alt=globals.map(k=>Object.getOwnPropertyDescriptor(globalThis,k))
const tests=[]
async function fall(name,fn){
 let uhr=0,nr=0,fokus=true,aktiv=0,max=0
 const wecker=new Map(),fenster=new EventTarget()
 const seite=Object.assign(new EventTarget(),{hidden:false,hasFocus:()=>fokus,defaultView:fenster})
 globalThis.requestAnimationFrame=()=>++nr // kein Bild ohne ausdrücklichen Aufruf
 globalThis.cancelAnimationFrame=()=>{}
 globalThis.setTimeout=(f,ms)=>{
  assert(ms>=1)
  wecker.set(++nr,{f,ab:uhr+ms})
  assert(wecker.size<=1,'zweiter Wecker')
  return nr
 }
 globalThis.clearTimeout=i=>wecker.delete(i)
 const p=new m.Ladeplan({seite,log:[],uhr:()=>uhr})
 p.rest=-11.08
 const jobs=new WeakMap(),offen=[],an=[],liste=[]
 const ctx={decodeAudioData(b){
  const job=jobs.get(b)
  assert(job)
  const {promise,resolve,reject}=Promise.withResolvers()
  max=Math.max(max,++aktiv)
  an.push(job.name);offen.push({job,resolve,reject})
  return promise.finally(()=>aktiv--)
 }}
 const raum=ton.raumDecoder(ctx,p,'raum')
 const gib=(name,gilt=()=>true,bytes=24)=>{
  const daten=new ArrayBuffer(bytes)
  const job={name:name??'raum/1',status:'wartet',cb:[],ton:{length:24,numberOfChannels:2}}
  jobs.set(daten,job);liste.push(job)
  const r=name==null?raum.decodeAudioData(daten,t=>job.cb.push(t===job.ton?'ok':'falsch'),e=>job.cb.push(e.name)):
   ton.entpacke(ctx,p,name,daten,gilt)
  job.fertig=r.then(t=>{job.status=t===job.ton?'ok':'falsches Ergebnis'},e=>{job.status=e.name})
  return job
 }
 async function zeit(ms){
  await wende()
  const bis=uhr+ms
  let schritte=0
  for(;;){
   const f=[...wecker.entries()].sort((a,b)=>a[1].ab-b[1].ab)[0]
   if(!f||f[1].ab>bis)break
   assert(++schritte<100,'Weckerschleife')
   wecker.delete(f[0]);uhr=f[1].ab;f[1].f();await wende()
  }
  uhr=bis
  await wende()
 }
 async function bild(){
  await wende()
  p.rest=0
  p.bild(++uhr)
  await wende()
 }
 async function fertig(job,fehler){
  assert.equal(offen.length,1)
  const q=offen.shift()
  assert.equal(q.job,job)
  if(fehler)q.reject(fehler)
  else q.resolve(job.ton)
  await wende()
  assert.equal(job.status,fehler?.name??'ok')
 }
 const sicht=an=>{seite.hidden=!an;seite.dispatchEvent(new Event('visibilitychange'))}
 const fokusAuf=an=>{fokus=an;fenster.dispatchEvent(new Event(an?'focus':'blur'))}
 try{
  await fn({p,an,gib,zeit,bild,fertig,sicht,fokusAuf,wecker})
  await wende()
  assert.equal(aktiv,0);assert(max<=1,'parallele Decodes')
  assert.equal(p.offen,0)
  assert.equal(p.deck889.size,0)
  assert.equal(wecker.size,0)
  for(const j of liste)assert(!['wartet','falsches Ergebnis'].includes(j.status),j.name)
  tests.push(name)
 }finally{
  p.dispose()
  for(const [i,k] of globals.entries()){
   if(alt[i])Object.defineProperty(globalThis,k,alt[i])
   else delete globalThis[k]
  }
 }
}
const mix='ai-chous/mix',raum='Publikum/elise-indoor/ventil'
await fall('Schuld ohne Bild, exakt ein Wecker und serielle Freigabe',async({p,an,gib,zeit,fertig})=>{
 const r=gib(raum)
 await zeit(6000)
 assert.equal(p.offen,1);assert.equal(p.deck889.size,0)
 const r2=gib('Publikum/elise-indoor/kante'),x=gib(mix)
 await zeit(2499)
 assert.deepEqual(an,[]);assert.equal(p.offen,1);assert.equal(p.deck889.size,1)
 await zeit(1);assert.deepEqual(an,[raum])
 assert.equal(p.log.filter(e=>e.vorgaenger3443&&e.name==='Mixreserve/Decoder/'+raum).length,1)
 await zeit(20000);assert.deepEqual(an,[raum])
 await fertig(r)
 await zeit(2499);assert.deepEqual(an,[raum])
 await zeit(1);assert.deepEqual(an,[raum,mix])
 await fertig(x);assert.equal(p.offen,1)
 await zeit(6000);assert.equal(an.length,2)
 p.dispose();await zeit(1);assert.equal(r2.status,'AbortError')
})
for(const art of ['sicht','fokus'])await fall('Pause '+art,async({p,gib,zeit,fertig,sicht,fokusAuf,an})=>{
 const r=gib(raum);await zeit(0)
 const x=gib(mix),schalte=art==='sicht'?sicht:fokusAuf
 await zeit(1000);schalte(false)
 await zeit(5000);assert.deepEqual(an,[])
 // Ein tatsächlich aufgerufenes Bild darf bei negativem Budget die
 // reservierte Hilfe während der Unschärfe ebenfalls nicht vorziehen.
 p.bild(6000);await zeit(0);assert.deepEqual(an,[])
 schalte(true)
 await zeit(999);assert.deepEqual(an,[])
 await zeit(501);assert.deepEqual(an,[raum]);await fertig(r)
 await zeit(2500);await fertig(x)
})
await fall('bereits laufend, Priorität und Fairness',async({p,gib,zeit,bild,fertig,an})=>{
 const r=gib();await bild()
 const a=gib('raum/2'),b=gib('raum/3'),x=gib(mix),y=gib('regular/mix')
 await zeit(6000);assert.deepEqual(an,[r.name]);assert.equal(p.offen,0)
 await fertig(r);assert.deepEqual(r.cb,['ok'])
 for(const j of [x,a,y,b]){await bild();await fertig(j)}
 assert.deepEqual(an,[r.name,mix,a.name,y.name,b.name])
})
await fall('ungültiger Mix gibt keinen Raum frei',async({p,gib,zeit,bild,fertig,an})=>{
 let gilt=true
 const r=gib(raum);await zeit(0)
 const x=gib(mix,()=>gilt);await zeit(50);gilt=false
 await zeit(5000);assert.deepEqual(an,[]);assert.equal(p.deck889.size,0)
 await bild();await fertig(r);await bild()
 assert.equal(x.status,'AbortError');assert.deepEqual(an,[raum])
})
await fall('abgebrochener Vorgänger, gültiger Mix',async({gib,zeit,fertig,an})=>{
 const r=gib(raum,()=>false);await zeit(0)
 const x=gib(mix)
 await zeit(2500);assert.equal(r.status,'AbortError');assert.deepEqual(an,[])
 await zeit(2500);await fertig(x)
})
await fall('Planabbruch vor Timer',async({p,gib,zeit,an})=>{
 const r=gib(raum);await zeit(1)
 const x=gib(mix);await zeit(1000);p.dispose();await zeit(5000)
 assert.equal(r.status,'AbortError');assert.equal(x.status,'AbortError')
 assert.deepEqual(an,[])
})
await fall('Planabbruch lässt laufenden Decoder auslaufen',async({p,gib,zeit,bild,fertig,an})=>{
 const r=gib();await bild()
 const x=gib(mix);p.dispose();await zeit(5000)
 assert.equal(r.status,'wartet');await fertig(r);assert.equal(x.status,'AbortError')
 assert.deepEqual(an,[r.name]);assert.deepEqual(r.cb,['ok'])
})
await fall('Fehler und regulärer Bildstart vor dem Wecker',async({p,gib,zeit,bild,fertig,an})=>{
 const r=gib();await zeit(1);const x=gib(mix)
 await zeit(200);await bild();await zeit(5000)
 assert.equal(an.length,1)
 await fertig(r,new DOMException('defekt','EncodingError'))
 assert.deepEqual(r.cb,['EncodingError'])
 await bild();await fertig(x);await zeit(5000)
 assert.equal(p.log.filter(e=>e.vorgaenger3443).length,0)
 assert.deepEqual(an,[r.name,mix])
})
await fall('keine fremde Freigabe',async({p,gib,zeit,an})=>{
 gib(raum);await zeit(1)
 for(const name of ['mode-two/mix','mode-two_t1300/mix','a/b/mix','x/mix?x','a/MIX'])gib(name)
 gib('leer/mix',()=>true,0)
 await zeit(6000);assert.equal(p.deck889.size,0);assert.deepEqual(an,[])
 p.dispose();await zeit(0)
})
console.log(JSON.stringify({sonde:3443,synthetisch:true,tests,anzahl:tests.length,abnahme:null}))
