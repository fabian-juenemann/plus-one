// Eigene Platten mit dem statischen Spiel bauen.
// Dieses Modul benötigt außer dem mitgelieferten Builder nur Node.js.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync,statSync,lstatSync,readdirSync} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {gzipSync,gunzipSync} from 'node:zlib'
import {parseArgs} from 'node:util'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const text=b=>new TextDecoder('utf-8',{fatal:true}).decode(b)
const neu=b=>[b.length,sha(b)]
const json=x=>Buffer.from(JSON.stringify(x,(_,v)=>Object.is(v,-0)?JSON.rawJSON('-0'):v)+'\n')
const hash=h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h)
const gruppe=['schlagzeug','bass','rest']
export const floors='barn elise-indoor elise-yard waterbridge globe trezor rombus housegarden kstreet kisskat berghall sunrise'.split(' ')
const exakt=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max
const zwischen=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
const gut=s=>typeof s==='string'&&s===s.trim()&&s.length>0&&[...s].length<=96&&!/[<>\/\\\p{C}]/u.test(s)
const mittel=a=>a.reduce((s,v)=>s+v,0)/a.length
const rms=a=>10*Math.log10(mittel(a.map(v=>10**(v/10))))
const framesPruefen=s=>Math.round(s*48000)
function metadaten(d){
 assert.equal(d?.format,'PlusOne-Eigenmusik-1')
 assert.equal(d.eigenmaterial,true,'Bestätigung des Mitwirkenden fehlt')
 assert(['stereo','stems'].includes(d.quelle))
 assert(typeof d.id==='string'&&d.id.length<=64&&/^eigen-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(d.id),'Kennung')
 assert(gut(d.titel)&&gut(d.kuenstler),'Titel oder Künstlername')
 assert(floors.includes(d.raum),'Floor')
 const {bpm,erster,takte,mix1,groove,hoehepunkt,pegelJeTakt:p,kicks:k}=d
 assert(zwischen(bpm,120,170)&&zwischen(erster,0,900)&&exakt(takte,32,638),'Zeitdaten')
 assert(Array.isArray(mix1)&&mix1.length===2&&exakt(mix1[0],1,43200000)&&zwischen(mix1[1],Number.MIN_VALUE,1.6),'MIX1')
 const volle=Math.floor(((mix1[0]+.5)/48000-erster)*bpm/240)
 const ende=Math.floor((erster+240*volle/bpm)*48000+.5)
 assert.equal(takte,ende>mix1[0]?volle-1:volle,'Taktzahl und Dauer')
 assert(exakt(groove,0,takte-16)&&exakt(hoehepunkt,8,takte-8),'Vorlauf oder Nachlauf')
 assert(framesPruefen(erster+groove*240/bpm)+framesPruefen(960/bpm)<=mix1[0],'Vorschau')
 assert.deepEqual(d.spuren,gruppe)
 for(const n of gruppe)assert(Array.isArray(p?.[n])&&p[n].length===takte&&p[n].every(v=>zwischen(v,-160,24)),n+' je Takt')
 assert(Array.isArray(k?.muster)&&k.muster.length>0&&k.muster.length<=takte&&
  k.muster.every(s=>typeof s==='string'&&/^[0-9]{16}$/.test(s)),'Kickmuster')
 assert(Array.isArray(k.takte)&&k.takte.length===takte&&k.takte.every(i=>exakt(i,0,k.muster.length-1)),'Kickpositionen')
 assert(Array.isArray(k.rein)&&k.rein.length<=3&&k.rein.every(v=>zwischen(v,0,mix1[0]/48000-.2))&&
  zwischen(k.heb??0,-9,21),'Kick im Aufbau')
 if(k.oben!=null)assert(typeof k.oben==='string'&&k.oben.length===2*takte&&/^(?:[0-9][0-9a-g])+$/.test(k.oben))
}
// Vorschläge aus den bereits berechneten Pegeln. Die Tonart bleibt offen.
export function katalogzeilePruefen(d){
 metadaten(d)
 const {id,titel,kuenstler,raum,bpm,erster,takte,groove,hoehepunkt,mix1,kicks}=d
 const p=Object.fromEntries(gruppe.map(n=>[n,d.pegelJeTakt[n].slice()]))
 const pegel=p.rest.map((_,i)=>10*Math.log10(gruppe.reduce((a,n)=>a+10**(p[n][i]/10),0)))
 const oben=Math.max(...pegel)
 const energieJeTakt=pegel.map(v=>Math.round(1000*10**((v-oben)/20))/1000)
 const dbGroove=rms(pegel.slice(groove,groove+16))
 assert(dbGroove>-60&&rms(pegel.slice(hoehepunkt,hoehepunkt+8))>-60,'Nahezu stumme Spielmarke')
 const restschleifen=[]
 for(let i=0;i+4<=takte;i+=4){
  const block=p.rest.slice(i,i+4)
  if(Math.min(...block)<-60)continue
  restschleifen.push({takt:i,laenge:4,db:rms(block),sprung:Math.abs(block[0]-block[3])})
 }
 restschleifen.sort((a,b)=>(b.db-b.sprung)-(a.db-a.sprung)||a.takt-b.takt)
 assert(restschleifen.length,'Keine zusammenhängenden vier Takte Rest für die Regie')
 const ohneBreak=restschleifen[0].db<dbGroove-12
 const schleifen=[{art:'groove',takt:groove,laenge:8,guete:1}]
 const bassstrecken=[]
 // Bassstrecken ab 16 Takten aus den Pegeln und dem Kickraster.
 const sort=p.bass.slice().sort((x,y)=>x-y),q=(sort.length-1)*.75
 const boden=sort[Math.floor(q)]+(sort[Math.ceil(q)]-sort[Math.floor(q)])*(q%1)-8
 const gut=p.bass.map((b,i)=>b>Math.max(-60,boden)&&[...kicks.muster[kicks.takte[i]]].filter(x=>+x>0).length>=3)
 for(let i=1;i<gut.length-1;i++)if(gut[i-1]&&gut[i+1])gut[i]=true
 for(let i=0;i<takte;){
  if(!gut[i]){i++;continue}
  const a=Math.ceil(i/4)*4
  while(gut[i])i++
  const l=Math.floor((i-a)/4)*4
  if(l<16)continue
  const rest=Array.from({length:l/4},(_,j)=>mittel(p.rest.slice(a+4*j,a+4*j+4)))
  bassstrecken.push({takt:a,laenge:l,wandel:mittel(rest.slice(1).map((v,j)=>Math.abs(v-rest[j])))})
 }
 bassstrecken.sort((a,b)=>b.laenge-a.laenge)
 return {id,titel,kuenstler,raeume:[raum],bpm,erster,takte,mix1,groove,einstieg:groove,ausstieg:takte,hoehepunkt,
  pegelJeTakt:p,energieJeTakt,bassstrecken,ohneBreak,schleifen,
  restschleifen:restschleifen.slice(0,5).map(({takt,laenge,db})=>({takt,laenge,db})),
  abschnitte:[],drops:[],spuren:gruppe.slice(),dateien:{mix:'ton/stuecke/'+id+'/mix.ogg',maske:'ton/stuecke/'+id+'/mix.bin'}}
}
function lesen(root,name,limit,hash,bytes){
 const pfad=resolve(root,name)
 assert.equal(realpathSync(pfad),pfad,'Kein umgeleiteter Pfad')
 const stat=statSync(pfad)
 assert(stat.isFile()&&stat.size>0&&stat.size<=limit,name+' Größe')
 if(bytes!=null)assert.equal(stat.size,bytes,name+' Länge')
 const b=readFileSync(pfad)
 if(hash!=null)assert.equal(sha(b),hash,name+' SHA-256')
 return b
}
export function tuerPruefen(d,b){
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength)
 const i=v.getUint32(0)===1413623858?2:v.getUint32(0)===1413623857?4:0
 const n=v.getUint32(4,true)
 assert(i&&n===Math.ceil(1920/Math.fround(d.bpm)*6000)+4&&b.length===552+2*Math.ceil(n/i),'Türbass Länge')
 ;[1,6000,8,d.bpm,d.groove,d.erster].forEach((x,j)=>assert.equal(v.getFloat32(8+4*j,true),Math.fround(x),'Türbass Kopf'))
 const f=v.getFloat32(32,true)
 assert(f>0&&f<8,'Türbass Faktor')
}
export function pulsPruefen(d,p){
 assert(p.id===d.id&&p.takte===d.takte&&p.hatStimme===false,'Licht und MIX1 gehören nicht zusammen')
 for(const n of ['kick','klatsche','hihat','bass','stimme'])
  assert(typeof p[n]==='string'&&p[n].length===16*d.takte&&/^[0-9a-f]+$/i.test(p[n]),'Licht '+n)
 for(let t=0;t<d.takte;t++){
  const m=[...p.kick.slice(t*16,t*16+16)].map(c=>Math.round(parseInt(c,16)*9/15)).join('')
  assert.equal(d.kicks.muster[d.kicks.takte[t]],m,'Kickkarte und Licht stimmen nicht überein')
 }
}


function gepackt(x,kat=false){
 const grenze=kat?1966080:262144,b=json(x)
 assert(b.length<=grenze,'Zu viele Einträge für die bestehende Steuerdatei')
 const h=gzipSync(b,{level:9}).toString('base64')
 assert(h.length<=(kat?1966000:262144),'Zu große gzip-Hülle')
 return json({gzip:h})
}
function oeffne(b,kat=false){
 const x=JSON.parse(text(b))
 if(!kat&&!Object.hasOwn(x,'gzip'))return x
 assert.deepEqual(Object.keys(x),['gzip'],'Unbekannte Kataloghülle')
 assert(typeof x.gzip==='string'&&x.gzip.length<=(kat?1966000:262144)&&x.gzip.length%4===0)
 return JSON.parse(text(gunzipSync(Buffer.from(x.gzip,'base64'),{maxOutputLength:kat?1966080:262144})))
}
export function audioPruefen(d,bin,ogg){
 const [n,f]=d.mix1,m=Math.ceil(n/1536)+1
 assert.equal(bin.length,16+10*m)
 assert(bin.subarray(0,4).toString()==='MIX1'&&bin.readUInt32LE(4)===n&&bin.readFloatLE(8)===Math.fround(f)&&
  bin.readFloatLE(8)<=1.6&&bin.readUInt32LE(12)===m,'MIX1-Kopf')
 assert(!bin.subarray(16).some(x=>(x>>4)+(x&15)>15),'MIX1-Anteile')
 assert(ogg.length>192*1024,'Vorhörbereich zu kurz')
 let offset=0,folge=0,ende=false
 const strom=ogg.readUInt32LE(14),skip=ogg.readUInt16LE(38)
 assert(ogg[26]===1&&ogg[27]===19&&ogg.subarray(28,36).toString()==='OpusHead'&&ogg[36]===1&&ogg[37]===2&&
  skip>0&&skip<5760&&ogg.readUInt32LE(40)===48000&&ogg.readInt16LE(44)===0&&ogg[46]===0,'Opus Stereo')
 while(offset<ogg.length){
  const pos=offset
  assert(!ende&&pos+27<=ogg.length&&ogg.readUInt32BE(pos)===0x4f676753&&ogg[pos+4]===0,'Ogg-Seite')
  assert(ogg.readUInt32LE(pos+14)===strom&&ogg.readUInt32LE(pos+18)===folge++,'Ogg-Folge')
  const k=ogg[pos+26]
  offset=pos+27+k
  assert(offset<=ogg.length)
  for(let i=0;i<k;i++)offset+=ogg[pos+27+i]
  assert(offset<=ogg.length)
  if(ogg[pos+5]&4){
   assert.equal(ogg.readBigUInt64LE(pos+6),BigInt(n+skip),'Ogg-Endposition')
   ende=true
  }
 }
 assert(ende&&folge>=3,'Ogg unvollständig')
}


function beitragsdaten(root,d){
 const s=katalogzeilePruefen(d),basis='ton/stuecke/'+s.id+'/mix.'
 const pfade=[basis+'bin',basis+'ogg','licht/puls/'+s.id+'.json','musik/tuer/'+s.id+'.pcm']
 assert.deepEqual(Object.keys(d.dateien).sort(),pfade.map(n=>'spiel/'+n).sort())
 const dateien=new Map()
 for(const [i,pfad] of pfade.entries()){
  const name='spiel/'+pfad,[n,h]=d.dateien[name],limit=[300000,8388608,200000,200552][i]
  assert(exakt(n,1,limit)&&hash(h),'Länge oder SHA-256 '+pfad)
  dateien.set(pfad,lesen(root,name,limit,h,n))
 }
 const [bin,ogg,puls,tuer]=dateien.values()
 audioPruefen(d,bin,ogg)
 pulsPruefen(d,JSON.parse(text(puls)))
 tuerPruefen(d,tuer)
 assert.deepEqual(Object.keys(d.kicks).sort(),['heb','muster','rein','takte'])
 assert.deepEqual(d.kicks.rein,[])
 assert.equal(d.kicks.heb,0)
 return {s,kick:d.kicks,dateien}
}

function grundbestand(stuecke,zeilen){
 if(zeilen.length!==60)return false
 const basis=stuecke.slice(0,zeilen.length)
 const radio=basis.find(t=>t?.id==='ich-bin-dur')
 const still=basis.find(t=>t?.id==='mode-two')
 if(radio?.raeume?.length!==1||radio.raeume[0]!=='hof'||
    still?.raeume?.length!==1||still.raeume[0]!=='berghall')return false
 if(!still.dateien||Object.keys(still.dateien).length!==gruppe.length||
    !gruppe.every(g=>still.dateien[g]==='stuecke/mode-two_t1300/'+g+'.webm'))return false
 const aktiv=basis.filter(t=>t!==radio&&t!==still)
 if(aktiv.length!==58||!aktiv.every(t=>Array.isArray(t?.raeume)&&
    t.raeume.every(r=>floors.includes(r))&&new Set(t.raeume).size===t.raeume.length))return false
 const orte=aktiv.flatMap(t=>t.raeume)
 return orte.length===85&&new Set(orte).size===floors.length&&
  !basis.some(t=>t.folgt===still.id||t.folgt===radio.id)
}

function passt(katalog,zeilen){
 const s=katalog?.stuecke, extra=katalog?.eigene2616??[]
 if(!Array.isArray(s)||!Array.isArray(extra)||!Array.isArray(zeilen)||!zeilen.length||
    s.length!==zeilen.length+extra.length||!grundbestand(s,zeilen))return false
 const ids=new Set(),raeume=new Set()
 for(const [i,t] of s.entries()){
  if(typeof t?.id!=='string'||!t.id||ids.has(t.id)||!Array.isArray(t.raeume)||!t.raeume.length||
     !t.dateien||!Object.keys(t.dateien).length)return false
  ids.add(t.id)
  if(i<zeilen.length){
   const z=zeilen[i]
   if(t.id!==z?.id||t.id.startsWith('eigen-')||
      t.raeume.length!==z.raeume?.length||t.raeume.some((r,j)=>r!==z.raeume[j]))return false
   if(t.id!=='mode-two'&&t.id!=='ich-bin-dur')for(const r of t.raeume)raeume.add(r)
  }else if(t.id!==extra[i-zeilen.length]||!/^eigen-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(t.id)||
    t.id.length>64||new Set(t.raeume).size!==t.raeume.length||!t.raeume.every(r=>raeume.has(r))||
    !(t.bpm>=120&&t.bpm<=170)||!Number.isInteger(t.takte)||t.takte<32||
    !Number.isInteger(t.groove)||t.groove<0||t.groove+16>t.takte||
    !Number.isInteger(t.hoehepunkt)||t.hoehepunkt<8||t.hoehepunkt+8>t.takte||
    !Array.isArray(t.mix1)||!Number.isInteger(t.mix1[0])||!(t.mix1[0]>0&&t.mix1[0]<=43200000)||
    !(t.mix1[1]>0&&t.mix1[1]<=1.6)||!Number.isFinite(t.erster)||t.erster<0||
    Math.round(48000*(t.erster+t.takte*240/t.bpm))>t.mix1[0]||
    typeof t.titel!=='string'||!t.titel||typeof t.kuenstler!=='string'||!t.kuenstler||
    t.schluss||t.folgt||!['schlagzeug','bass','rest'].every(p=>t.pegelJeTakt?.[p]?.length===t.takte))return false
 }
 return s.every(t=>!t.folgt||(t.folgt!==t.id&&ids.has(t.folgt)))
}

const angaben='angaben.json'
const katalog='musik/katalog.json',kicks='musik/kicks.json',info='quellen/quellen.js'
const werte=s=>Object.keys(s).sort()
function zeile(s,n,feld){
 assert(typeof s==='string'&&s.trim()===s&&s.length&&[...s].length<=n&&
   !/[<>\p{C}]/u.test(s)&&!/(?:file:|(?:^|\s)[a-z]:[\\/]|\\\\|(?:^|\s)\/(?:Users|home|content)\/)/i.test(s),
   feld+' muss einzeilig sein und darf keine Dateipfade enthalten.')
 return s
}
export function beschreibung({lizenz,quelle,hinweis,raum},standard){
 const d={lizenz:zeile(lizenz,180,'Lizenz'),raeume:raum??[standard]}
 assert(Array.isArray(d.raeume)&&d.raeume.length&&new Set(d.raeume).size===d.raeume.length&&
  d.raeume.every(r=>floors.includes(r)),'Unbekannter oder doppelter Floor. Möglich sind '+floors.join(', ')+'.')
 if(hinweis!==undefined)d.hinweis=zeile(hinweis,600,'Hinweis')
 if(quelle!==undefined){
  const u=new URL(zeile(quelle,500,'Quelle'))
  assert(/^https:\/\/[^/?#\\\s]/.test(quelle)&&!/[?\\\s]/.test(quelle)&&u.protocol==='https:'&&
   !u.username&&!u.password&&!u.search&&!u.port&&!u.hostname.startsWith('[')&&
   !/^(?:\d+\.){3}\d+$/.test(u.hostname)&&u.hostname.includes('.')&&
   !/(?:^|\.)(?:localhost|local|internal|lan)$/.test(u.hostname),
   'Als Quelle eine öffentliche HTTPS-Adresse ohne Nutzerangaben oder Abfrage verwenden.')
  d.quelle=u.href
 }
 return d
}
function eintrag(d,a){
 const de=d.quelle==='stereo'?'Mischpultanteile aus dem Stereosignal geschätzt.':'Mischpultanteile aus drei getrennten Spuren bestimmt.'
 const en=d.quelle==='stereo'?'Mixer proportions estimated from the stereo signal.':'Mixer proportions based on three separate stems.'
 return {typ:'musik',titel:d.titel,autor:d.kuenstler,lizenz:a.lizenz,quelle:a.quelle,hinweis:a.hinweis,
  aenderungen:{de:'Für das Spiel als Ogg Opus aufbereitet. '+de+' Dazu Türvorschau und Lichtsteuerung.',
   en:'Prepared as Ogg Opus for the game. '+en+' Includes a door preview and lighting data.'}}
}

export function beitrag(ordner,werteNeu){
 assert(typeof ordner==='string'&&ordner&&!/^[\\/]{2}|:\/\//.test(ordner)&&lstatSync(ordner).isDirectory(),
  'Den lokalen Ordner der vorbereiteten Platte angeben.')
 const root=realpathSync(ordner)
 const namen=['platte.json','daten2617.json'].filter(n=>existsSync(join(root,n)))
 assert.equal(namen.length,1,'Eine vorbereitete Platte mit platte.json wird benötigt.')
 const d=JSON.parse(text(lesen(root,namen[0],1000000)))
 if(namen[0]==='daten2617.json'){
  assert.equal(d.format,'PlusOne-Eigenmusik-2617-1')
  d.format='PlusOne-Eigenmusik-1'
 }
 assert.deepEqual(werte(d),'bpm dateien eigenmaterial eingangspegel erster format groove hoehepunkt id kicks kuenstler maskenverfahren mix1 pegelJeTakt quelle raum spuren takte titel'.split(' ').sort(),
  'Unerwartete Felder in den Plattendaten.')
 assert.equal(d.maskenverfahren,d.quelle==='stereo'?'naeherung':'anteile')
 assert(zwischen(d.eingangspegel,Number.MIN_VALUE,1))
 const a=werteNeu??JSON.parse(text(lesen(root,angaben,8192)))
 const rechte=beschreibung({...a,raum:werteNeu?a.raum:a.raeume},d.raum)
 assert.deepEqual(werte(d.pegelJeTakt),[...gruppe].sort())
 const {s,kick,dateien}=beitragsdaten(root,d)
 s.raeume=rechte.raeume
 s.lizenz=rechte.lizenz
 if(!werteNeu)assert(Number.isSafeInteger(a.nr)&&a.nr>0,'Reihenfolge der Platte fehlt.')
 return {s,kick,dateien,d,info:eintrag(d,rechte),rechte,nr:werteNeu?null:a.nr}
}

function grundliste(root){
 const listen=['web/anfang/platte.js','src/spiel/spiel.js'].map(n=>{
  const s=text(lesen(root,n,5000000))
  const treffer=[...s.matchAll(/^const bestand2629 = (\[.*\])$/gm)]
  assert.equal(treffer.length,1,n+' enthält keine eindeutige Startliste.')
  return JSON.parse(treffer[0][1])
 })
 assert.deepEqual(listen[0],listen[1],'Menü und Spiel brauchen dieselbe Startliste.')
 return listen[0]
}
function frei(root,name){
 return !readdirSync(root).some(n=>n.toLowerCase()===name.toLowerCase())
}
function archiv(root){
 const p=join(root,'platten')
 if(!existsSync(p)){
  assert(frei(root,'platten'),'Der Projektordner muss platten heißen.')
  return []
 }
 assert(lstatSync(p).isDirectory()&&realpathSync(p)===p,'Unzulässiger Plattenordner.')
 const liste=[]
 for(const e of readdirSync(p,{withFileTypes:true})){
  if(e.name.startsWith('.'))continue
  assert(e.isDirectory()&&/^eigen-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(e.name),'Fremder Eintrag im Plattenordner '+e.name)
  const b=beitrag(join(p,e.name))
  assert.equal(e.name,b.s.id,'Kennung und Ordnername passen nicht zusammen.')
  liste.push(b)
 }
 assert.equal(new Set(liste.map(b=>b.nr)).size,liste.length,'Doppelte Reihenfolge im Plattenordner.')
 return liste.sort((a,b)=>a.nr-b.nr)
}

export function einmischen(root,bestand,output,frisch=null){
 const gesperrt=/(?:^|\/)mode-two(?:_t1300)?(?:\/|\.|$)/i
 assert(!Object.keys(bestand).some(n=>gesperrt.test(n))&&![...output.keys()].some(n=>gesperrt.test(n)),
  'Eine Datei des inaktiven Registereintrags ist im Projekt enthalten.')
 const liste=archiv(root)
 const ersatz=new Map(),original={...bestand},programme=new Map(output)
 if(frisch){
  frisch.nr=(liste.at(-1)?.nr??0)+1
  assert(Number.isSafeInteger(frisch.nr))
  liste.push(frisch)
 }
 const grund=grundliste(root)
 const lade=n=>{
  const b=lesen(join(root,'media'),n,2000000)
  assert.deepEqual(neu(b),bestand[n],n+' wurde während des Baus geändert.')
  return b
 }
 const k=oeffne(lade(katalog),true),m=oeffne(lade(kicks))
 assert(passt(k,grund)&&!k.eigene2616?.length,'Der Grundkatalog passt nicht zum Menü oder enthält bereits zusätzliche Titel.')
 const ids=new Set(grund.map(t=>t.id))
 assert.deepEqual(werte(m),[...ids].sort(),'Die Kickkarte passt nicht zum Grundkatalog.')
 if(!liste.length)return {original,programme,ersatz}
 k.eigene2616=[]
 function set(n,b){ersatz.set(n,b);original[n]=neu(b)}
 for(const {s,kick,dateien} of liste){
  assert(!ids.has(s.id),'Die Kennung '+s.id+' ist schon vergeben.')
  ids.add(s.id)
  if(s.raeume.includes('kisskat')){
   const platz=Math.max(0,...k.stuecke.map(t=>t.platz?.kisskat??0))+1
   assert(Number.isSafeInteger(platz))
   s.platz={kisskat:platz}
  }
  for(const [name,b] of dateien){
   assert(!Object.hasOwn(original,name),'Die Datei ist schon belegt. '+name)
   set(name,b)
  }
  k.stuecke.push(s)
  k.eigene2616.push(s.id)
  m[s.id]=kick
 }
 assert(passt(k,grund),'Der ergänzte Katalog passt nicht zum Spiel.')
 set(katalog,gepackt(k,true))
 set(kicks,gepackt(m))
 assert.deepEqual(oeffne(ersatz.get(katalog),true),k)
 assert.deepEqual(oeffne(ersatz.get(kicks)),m)
 const q=text(programme.get(info))
 const marker='  const eigenePlatten = []'
 assert.equal(q.split(marker).length,2,'Die Anzeige der Musiknachweise fehlt.')
 const eintraege=JSON.stringify(liste.map(b=>b.info)).replaceAll('<','\\u003c')
 programme.set(info,Buffer.from(q.replace(marker,()=> '  const eigenePlatten = '+eintraege)))
 return {original,programme,ersatz}
}

function sichern(root,b){
 const ort=join(root,'platten',b.s.id)
 const basis=dirname(ort)
 if(!existsSync(basis))mkdirSync(basis)
 assert(lstatSync(basis).isDirectory()&&realpathSync(basis)===basis)
 mkdirSync(ort)
 const schreibe=(n,buffer)=>{
  const ziel=join(ort,n)
  mkdirSync(dirname(ziel),{recursive:true})
  assert.equal(dirname(ziel),realpathSync(dirname(ziel)))
  writeFileSync(ziel,buffer,{flag:'wx'})
 }
 for(const [n,bytes] of b.dateien)schreibe('spiel/'+n,bytes)
 schreibe('platte.json',json(b.d))
 schreibe(angaben,Buffer.from(JSON.stringify({...b.rechte,nr:b.nr},null,2)+'\n'))
}

export function optionen(args){
 const {values,positionals}=parseArgs({args,allowPositionals:true,strict:true,options:{
  ausgabe:{type:'string'},lizenz:{type:'string'},quelle:{type:'string'},hinweis:{type:'string'},
  raum:{type:'string',multiple:true},hilfe:{type:'boolean',short:'h'}
 }})
 if(values.hilfe)return null
 assert.equal(positionals.length,1,'Genau einen vorbereiteten Plattenordner angeben.')
 assert(typeof values.ausgabe==='string'&&/^[\w-]+$/.test(values.ausgabe)&&
  !/^(?:src|web|media|platten|werkzeuge|node_modules|con|aux|prn|nul|com\d|lpt\d)$/i.test(values.ausgabe),
  'Nach --ausgabe einen freien Ordnernamen aus Buchstaben, Ziffern, Minus oder Unterstrich angeben.')
 return {ordner:positionals[0],...values}
}

async function start(){
 const op=optionen(process.argv.slice(2))
 if(!op){
  console.log('node werkzeuge/einlegen.mjs BEITRAG --ausgabe NAME --lizenz TEXT [--raum FLOOR] [--quelle HTTPS] [--hinweis TEXT]')
  console.log('Für mehrere Floors --raum wiederholen. Ohne diese Angabe gilt der vorbereitete Floor.')
  console.log(floors.join(', '))
  return
 }
 const root=realpathSync(dirname(import.meta.dirname))
 const ziel=join(root,op.ausgabe)
 assert(frei(root,op.ausgabe),'Bitte einen neuen Ausgabeordner wählen.')
 const b=beitrag(op.ordner,op)
 const archivpfad=join(root,'platten')
 if(existsSync(archivpfad)){
  assert(lstatSync(archivpfad).isDirectory()&&realpathSync(archivpfad)===archivpfad)
  assert(frei(archivpfad,b.s.id),'Die Kennung '+b.s.id+' ist schon vergeben.')
 }
 const {bauen,schreibe}=await import('../build.mjs')
 const require=createRequire(import.meta.url)
 assert.equal(JSON.parse(readFileSync(join(root,'node_modules/three/package.json'))).version,'0.187.0')
 const {output}=await bauen(root,require('esbuild'))
 const ergebnis=schreibe(root,ziel,output,b)
 sichern(root,b)
 console.log('Hinzugefügt „'+b.s.titel+'“ von '+b.s.kuenstler+' für '+b.s.raeume.join(', ')+'.')
 console.log('Projektdateien unter platten/'+b.s.id+'. Die Website liegt in '+op.ausgabe+'/.')
 console.log(ergebnis.programm+' Programmdateien und '+ergebnis.medien+' Medien.')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 start().catch(e=>{
  console.error('Einlegen fehlgeschlagen. '+e.message.split('\n')[0])
  process.exitCode=1
 })
}
