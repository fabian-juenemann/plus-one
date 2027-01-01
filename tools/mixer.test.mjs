import assert from 'node:assert/strict'
const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){}})
const node=()=>({connect(b){return b},detune:param(),gain:param(),frequency:param(),Q:param()})
const ctx={sampleRate:48000,createGain:node,createBiquadFilter:node}
const uhr={jetzt:()=>0,zeitFuer:v=>v/2}
for(const dir of ['web','src/spiel']){
 const p='../'+dir+'/musik/'
 const {Kanal}=await import(p+'mischer.js')
 const {ABGLEICH}=await import(p+'abgleich.js')
 const k=new Kanal(ctx,uhr,node())
 const check=(id,hz,q,g,typ='peaking')=>{
   k.deck.stueck={id,puffer:{rest:{}}}
   k.offen(0)
   k.offen(2)
   const f=k.restFilter
   assert.deepEqual([f.type,f.frequency.value,f.Q.value,f.gain.value],[typ,hz,q,g])
 }
 check('regular',1050,.65,0)
 for(const [id,a] of ABGLEICH) {
   check('todo-sigue',2050,1.45,-5.5)
   if(id==='todo-sigue')continue
   check(id,a[2]?4800:1050,.65,a[2]||a[1],a[2]?'highshelf':'peaking')
 }
 check('todo-sigue',2050,1.45,-5.5)
 check('ai-chous',1050,.65,0)
 console.log(dir,ABGLEICH.size,'presets OK')
}
