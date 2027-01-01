// Isolierter Exportadapter f?r 2590b und Folgestufen.
// Ein eigener ES-Modulpfad nur f?r vollst?ndige 200-Antworten.
import assert from 'node:assert/strict'
const pfad=/^(?:ton\/stuecke\/[\w-]{1,120}\/(?:mix\.(?:bin|ogg)|original\.bin)|(?:raeume|mottos)\/(?:[\w-]+\/){1,4}(?:klangsatz\.(?:json|webm)|himmel\.wav))$/
function liste2619(medien){
 const m={}
 for(const [k,v] of Object.entries(medien))if(pfad.test(k)){
  assert(Array.isArray(v)&&v.length===2&&Number.isSafeInteger(v[0])&&v[0]>0&&v[0]<=8*1024*1024&&/^[a-f0-9]{64}$/.test(v[1]),'2619 '+k)
  m[k]=[...v]
 }
 assert(Object.keys(m).length>0)
 return m
}

// Die Funktion wird im ausgelieferten Zusatz ohne Node-Import verwendet.
// Sie stellt nie eine neue Dateianfrage und liest h?chstens die gebundene Gr??e.
export async function pruefe2619(pins,basis,antwort,ziel,signal,gesamt,offset,vorher,original){
 let leser,ok=false
 const stop=()=>{try{void leser?.cancel().catch(()=>{})}catch{}}
 try{
  signal.throwIfAborted()
  const url=original?.url??antwort.url
  const pfad=typeof url==='string'&&url.startsWith(basis)?url.slice(basis.length):''
  if(!Object.hasOwn(pins,pfad)||ziel!==url||antwort.status!==200||antwort.redirected||original?.redirected||
   antwort.headers.has('content-range')||!antwort.body)throw Error('2619 Quelle')
  const [n,sha]=pins[pfad]
  const kodierung=antwort.headers.get('content-encoding')?.toLowerCase()??'identity'
  const groesse=antwort.headers.get('content-length')
  if(!['identity','br','gzip'].includes(kodierung)||groesse!==null&&
   (!/^[1-9]\d{0,7}$/.test(groesse)||+groesse>8*1024*1024||kodierung==='identity'&&+groesse!==n)||
   !Number.isSafeInteger(n)||n<1||n>8*1024*1024||gesamt!=null&&gesamt!==n||
   !Number.isSafeInteger(offset)||offset<0||offset>=n||
   offset&&(!(vorher instanceof Uint8Array)||vorher.length!==n||gesamt!==n))throw Error('2619 Gr??e')
  leser=antwort.body.getReader()
  signal.addEventListener('abort',stop,{once:true})
  const alles=new Uint8Array(n)
  let pos=0
  for(;;){
   const {done,value}=await leser.read()
   signal.throwIfAborted()
   if(done)break
   if(!value?.length||value.length>n-pos)throw Error('2619 ?berl?nge')
   alles.set(value,pos)
   pos+=value.length
  }
  if(pos!==n)throw Error('2619 unvollst?ndig')
  const h=new Uint8Array(await crypto.subtle.digest('SHA-256',alles))
  signal.throwIfAborted()
  if(Array.from(h,x=>x.toString(16).padStart(2,'0')).join('')!==sha)throw Error('2619 Inhalt')
  for(let i=0;i<offset;i++)if(vorher[i]!==alles[i])throw Error('2619 Wechsel')
  ok=true
  return alles
 }finally{
  signal.removeEventListener('abort',stop)
  if(!ok){
   if(leser)stop()
   else try{void antwort.body?.cancel().catch(()=>{})}catch{}
  }
  leser?.releaseLock()
 }
}

export function hilfe2619(medien){
 const pins=liste2619(medien)
 return 'const pins='+JSON.stringify(pins)+',basis=new URL("./",import.meta.url).href;\n'+
  pruefe2619.toString()+'\nexport const voll2619=(...a)=>pruefe2619(pins,basis,...a);\n'
}

function eins(s,a,b){
 assert.equal(s.split(a).length,2,'2619 Anschluss '+a.slice(0,55))
 return s.replace(a,()=>b)
}

// Das erste Response-Objekt verliert URL und redirected beim Transfer.
// Die urspr?ngliche Quelle wird dabei nur bei 200 zus?tzlich notiert.
function treffer(s,rx){
 const t=[...s.matchAll(rx)]
 assert.equal(t.length,1,'2619 Mehrdeutiges Modul '+rx.source.slice(0,39))
 return t[0]
}
function dienst(s,b){
 const erste=b&&treffer(s,/async function ([\w$]+)\(([\w$]+)\)\{let ([\w$]+)=\2\.pos,([\w$]+)=\3\+([\w$]+)-1,([\w$]+)=\2\.anfang\?/g)
 const nach=b&&treffer(s,/([\w$]+)\.anfang=\{status:([\w$]+)\.status,headers:\[\.\.\.\2\.headers\],body:\2\.body\}/g)
 const feld=b&&treffer(s,/async function [\w$]+\(([\w$]+),([\w$]+)\)\{if\(\1\.pos\+\2\.length>\1\.gesamt\)/g)
 const [d,start,r,ziel,arg,res]=b?[erste[2],erste[3],erste[6],'ziel2619',nach[1],nach[2]]:['d','start','a','ziel2619','frage','a']
 const alt=b?nach[0]:
 'frage.anfang = { status: a.status, headers: [...a.headers], body: a.body }'
 s=eins(s,alt,alt.slice(0,-1)+',basis2619:document.baseURI,...('+res+'.status===200?{url:'+res+'.url,redirected:'+res+'.redirected,soll2619:globalThis.__plus2590.quelle('+arg+'.url)}:{})}')
 s=eins(s,b?erste[0]:
 'async function bereich(d) {\n    const start = d.pos, end = start + stueck - 1',
 b?erste[0].replace('){let ', ',ziel2619){let original2619='+d+'.anfang,'):
 'async function bereich(d,ziel2619) {\n    const original2619=d.anfang,start = d.pos, end = start + stueck - 1')
 const fort=b&&feld[1]+'.leser.releaseLock(),await '+erste[1]+'('+feld[1]+')'
 s=eins(s,b?fort:'d.leser.releaseLock(); await bereich(d)',
  b?fort.slice(0,-1)+','+feld[2]+')':'d.leser.releaseLock(); await bereich(d,ziel)')
 const kopf=b?'if('+d+'.anfang=null,!'+r+'.ok)':'d.anfang = null'
 s=eins(s,kopf,'if(original2619?.basis2619)'+d+'.basis2619=original2619.basis2619;'+kopf)
 const a=b?'if('+r+'.status===206){':'if (a.status === 206) {'
 const code='if('+r+'.status===200){'+
  'const basis2619='+d+'.basis2619??globalThis.__plus2590.basis,'+
  'adresse2619=original2619?.soll2619??(globalThis.__plus2590?.quelle('+d+'.url)??'+d+'.url);'+
  'let fertig2619;try{const modul2619=await import(new URL("./teil2619.js",basis2619).href);'+
  'fertig2619=await modul2619.voll2619('+r+',adresse2619,'+d+'.halt.signal,'+d+'.gesamt??'+d+'.erwartet,'+start+','+ziel+',original2619)'+
  '}catch(fehler2619){try{void '+r+'.body?.cancel().catch(()=>{})}catch{}throw fehler2619}'+
  d+'.gesamt='+d+'.bis=fertig2619.length;'+
  'if('+start+'){'+d+'.leser=new ReadableStream({start(c){c.enqueue(fertig2619.subarray('+start+'));c.close()}}).getReader()}'+
  'else{'+d+'.rest=fertig2619;'+d+'.leser={releaseLock(){}}}return}'+
  'if('+r+'.status!==206)throw Error("2619 Status");'
 return eins(s,a,code+a)
}

// Beim ersten 200 beginnen wir die Fenstersuche genau einmal aus dem
// verifizierten Original. Alte Teilst?cke werden dabei nicht vermischt.
function vorschau(s,b){
 const fn=b&&treffer(s,/async function ([\w$]+)\(([\w$]+),([\w$]+),([\w$]+),([\w$]+),([\w$]+),([\w$]+)\)\{let ([\w$]+);async function ([\w$]+)\(([\w$]+),([\w$]+)\)\{\7\.throwIfAborted\(\);let ([\w$]+)=await \3\("ogg",\{Range:"bytes="\+\10\+"-"\+\(\11-1\)\}\);/g)
 const original=b&&fn[0].split(fn[7]+'.throwIfAborted();')
 const basis=b&&treffer(s,/([\w$]+)=\(([\w$]+),([\w$]+)\)=>[\w$]+\.auskunft\.hole\(([\w$]+)\+\2,\{signal:([\w$]+),headers:\3,mode:"same-origin"/g)
 const escape=x=>x.replaceAll('$','\\$')
 const call=b&&treffer(s,new RegExp('await '+escape(fn[1])+'\\([\\w$]+,'+escape(basis[1])+',[\\w$]+,[\\w$]+,[\\w$]+,'+escape(basis[5])+'\\)','g'))
 const vor=b&&treffer(s,/let ([\w$]+)=await ([\w$]+)\(0,256\);/g)
 const fenster=b&&treffer(s,/([\w$]+)=await ([\w$]+)\(([\w$]+),\3\+[\w$]+\);if\(!\1\)return null;/g)
 if(b)assert(original.length===2&&fn[9]===vor[2]&&fn[9]===fenster[2])
 const mod='new URL("./teil2619.js",document.baseURI).href'
 const [r,signal,bytes,start,end]=b?[fn[12],fn[7],fn[8],fn[10],fn[11]]:['r','signal','bytes','a','b']
 s=eins(s,b?call[0]:'const mix = await oggFenster(ctx, hole, ab, n, gesamt, signal)',
  b?call[0].slice(0,-1)+','+basis[4]+'+"ogg")':'const mix = await oggFenster(ctx, hole, ab, n, gesamt, signal,basis+"ogg")')
 s=eins(s,b?original[0]:
  'async function oggFenster(ctx, hole, ab, n, gesamt, signal) {\n  let bytes\n',
  b?original[0].replace('){let ', ',url2619,alle2619){let ').replace(';async function ','=alle2619?.length;async function '):
  'async function oggFenster(ctx, hole, ab, n, gesamt, signal,url2619,alle2619) {\n  let bytes=alle2619?.length\n')
 const ruf=b?original[1]:"const r = await hole('ogg', { Range: 'bytes=' + a + '-' + (b-1) })"
 const code='if(alle2619){if('+start+'<0||'+end+'>alle2619.length||'+end+'<='+start+')throw Error("2619 Fenster");return alle2619.slice('+start+','+end+')}'+
  ruf+';if('+r+'.status===200){try{const modul2619=await import('+mod+');'+
  'return {komplett2619:await modul2619.voll2619('+r+',globalThis.__plus2590.quelle(url2619),'+signal+','+bytes+',0)}'+
  '}catch(fehler2619){try{void '+r+'.body?.cancel().catch(()=>{})}catch{}throw fehler2619}}'
 s=eins(s,ruf,code)
 const rekursiv=b?fn[1]+'('+fn.slice(2,8).join(',')+',url2619,':'oggFenster(ctx,hole,ab,n,gesamt,signal,url2619,'
 for(const [a,varname] of b?[[vor[0],vor[1]],[fenster[0].split(';')[0],fenster[1]]]:
   [['const kopf = await bereich(0, 256)','kopf'],['const x = await bereich(a, a + umfang)','x']]){
  s=eins(s,a,a+';if('+varname+'?.komplett2619)return '+rekursiv+varname+'.komplett2619);')
 }
 return s
}

export function anpassen2619(k,s,medien){
 if(!['anfang/vorraum.js','anfang/plattenprobe.js','dist/spiel.js','ladestrom.js'].includes(k))return s
 assert(!s.includes('teil2619.js'))
 liste2619(medien)
 return k.startsWith('anfang/')?vorschau(s,k.endsWith('/vorraum.js')):dienst(s,k.startsWith('dist/'))
}
