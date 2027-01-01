const raumStartwerte = {__proto__:null,"barn":{"folge":849177863,"platz":1989,"wahl":111,"blick":6,"gesicht":127},"elise-indoor":{"folge":-606387195,"platz":3238,"wahl":108,"blick":10,"gesicht":131},"elise-yard":{"folge":616127154,"platz":2612,"wahl":108,"blick":8,"gesicht":125},"waterbridge":{"folge":-1589197253,"platz":2914,"wahl":97,"blick":9,"gesicht":146},"globe":{"folge":674538717,"platz":1986,"wahl":108,"blick":6,"gesicht":121},"trezor":{"folge":1051977046,"platz":1992,"wahl":114,"blick":6,"gesicht":134},"rombus":{"folge":309090172,"platz":1676,"wahl":111,"blick":5,"gesicht":129},"housegarden":{"folge":-1858863407,"platz":3861,"wahl":105,"blick":12,"gesicht":155},"kstreet":{"folge":1055010607,"platz":1995,"wahl":117,"blick":6,"gesicht":134},"kisskat":{"folge":786441743,"platz":1983,"wahl":105,"blick":6,"gesicht":125},"berghall":{"folge":2035040925,"platz":2605,"wahl":101,"blick":8,"gesicht":122},"sunrise":{"folge":-469644521,"platz":3540,"wahl":97,"blick":11,"gesicht":145}};
const an2351=(function wahl2351(suche){
 const p=new URLSearchParams(suche),v=p.getAll('rand2351')
 return v.length===1&&v[0]==='1'&&!p.getAll('innen2222').includes('1')
})(globalThis.location?.search)
function stoff2351(shader){
 function an(k,a,b){
   const s=shader[k]
   if(s.split(a).length!==2)throw Error('Rand 2351, Shaderanschluss '+a)
   shader[k]=s.replace(a,()=>b)
 }
 const v='vertexShader',f='fragmentShader'
 const flag=' vBoden=aPlatz.y;'
 const stoff='  direkt=weichBegrenzt(direkt,1.08);'
 if(!shader[v].includes('uniform vec4 uTop806;')||!shader[f].includes('vec3 saum=hi*.56')||
    shader[f].includes('rand2351'))throw Error('Rand 2351, Material')
 an(v,'flat out float vArt, vBoden;','flat out float top2351;\nflat out float vArt, vBoden;')
 an(v,flag,flag+`
 // Der Vertexbereich von 806 trennt Oberteil und Hemd von
 // Haut, freien Armen, Handschuhen, Haar, Schmuck und Hose.
 float nr2351=float(gl_VertexID);
 top2351=0.;
 if(nr2351>=uTop806.x && nr2351<uTop806.z &&
    (aMaterial==2. || aMaterial==3.) &&
    (aPlatz.x<0. ? (-aPlatz.z>3.1 && -aPlatz.z<3.9) : (-aPlatz.z>4.1 && -aPlatz.z<4.8)) &&
    abs(aPlatz.x/aPlatz.z)>.375 && abs(aPlatz.x/aPlatz.z)<.49){
   top2351=position.z*uTop806.w;
 }`)
 an(f,'flat in float vArt, vBoden;','flat in float top2351;\nuniform vec2 rand2351;\nflat in float vArt, vBoden;')
 an(f,stoff,`
  if(rand2351.x>0. && top2351>.70 && (art==2 || art==3) && hoch>1.0 && hoch<1.73){
    // Gespiegelter Zug bei gleicher Bildgeschwindigkeit. Nur hohe
    // Stoffbereiche mit einer seitlich oder nach oben offenen Normale.
    float quer2351=abs(p.x)/max(.01,-p.z);
    float mitte2351=.433+.074*rand2351.y;
    float zug2351=1.-smoothstep(.018,.087,abs(quer2351-mitte2351));
    float form2351=smoothstep(.70,.89,top2351)*smoothstep(1.,1.16,hoch)
                 *(1.-smoothstep(1.59,1.73,hoch));
    float seite2351=smoothstep(.10,.71,max(max(n.y,0.),abs(n.x)*.82));
    // Kein erfundener Strahler. Nur bereits am Stoff gemessenes
    // gerichtetes Licht. Die schwächste verfügbare Farbe begrenzt alle.
    vec3 licht2351=max(vec3(0.),saum*.65+weich*.35);
    vec3 stahl2351=vec3(.26,.53,1.);
    vec3 frei2351=licht2351/stahl2351;
    float eingang2351=min(frei2351.r,min(frei2351.g,frei2351.b));
    float dunkel2351=1.-smoothstep(.045,.15,spitze(strahl)+spitze(direkt));
    float streu2351=min(.012,.28*eingang2351);
    strahl+=stahl2351*(streu2351*rand2351.x*form2351*zug2351*seite2351*dunkel2351);
  }
`+stoff)
}
function duo2258(F,r,v){
 const duo=F?.duo207
 if(F?.d?.id!=='elise-yard'||!Array.isArray(r)||r.length!==72||!Array.isArray(duo)||duo.length!==2||
    !v||r[5]!==v||duo[0]!==v||duo[1]!==r[7])return false
 function passt(g,nr,id,typ,reihe,stufe,x,y,oben,innen,hose,i,boden,hoch,links){
  const k=g?.tanz207
  return k?.nr===i&&k.boden===boden&&k.hoch===hoch&&k.links===links&&k.limit===.97&&
    g.nummer===nr&&g.id===id&&g.typ807===typ&&g.reihe===reihe&&g.stufe===stufe&&
    g.x===x&&g.y===y&&g.look806?.length===3&&
    g.look806[0]===oben&&g.look806[1]===innen&&g.look806[2]===hose&&
    !g.figur&&!g.rolle&&!g.rolle3d&&!g.zusatz207
 }
 return passt(v,6,'tuerkis',115,1,0,-.7427451905999867,3.7405045361319997,
   11028020,-14129249,6450024,0,91/15,68/15,false)&&
  passt(duo[1],8,'gelb',102,2,2,1.9611568920999973,4.699849829038008,
   3487551,2967369,4339517,1,44/15,44/15,true)
}
function paar2202(v,p,globe,F,r){
 function stimmt(g,nr,typ,reihe,stufe,x,y,oben,innen,hose){
  return g?.id==='tuerkis'&&g.nummer===nr&&g.typ807===typ&&
   g.reihe===reihe&&g.stufe===stufe&&Number.isFinite(g.x)&&Number.isFinite(g.y)&&
   Math.abs(g.x-x)<=.00501&&Math.abs(g.y-y)<=.00501&&
   g.look806?.length===3&&g.look806[0]===oben&&g.look806[1]===innen&&g.look806[2]===hose&&
   !g.rolle&&!g.rolle3d&&!g.figur&&(!globe&&g===v?duo2258(F,r,v):!g.tanz207)&&!g.duo&&!g.paar&&!g.freund&&
   g.beginn883==null&&!g.zusatz207&&g.haar877==null
 }
 return globe?
  stimmt(v,11,111,1,0,.55,4.08,3158579,4533298,4671570)&&
  stimmt(p,54,79,5,5,.92,7.46,7553876,7948075,4536116):
  stimmt(v,6,115,1,0,-.74,3.74,11028020,-14129249,6450024)&&
  stimmt(p,48,67,5,5,-.21,10.94,-14255189,-15783854,4339517)
}
function wahl2011(suche){
 const q=new URLSearchParams(suche)
 const v=q.getAll('besuch2011')
 return (v.length===0||v.length===1&&v[0]==='1')&&['farben877','gaeste867','verteilung805','garderobe806','material'].every(k=>{
  const werte=q.getAll(k)
  return werte.length===0||werte.length===1&&werte[0]==='1'
 })
}
function gast2011(d,optionen,r,status,plan,F){
 if(!Array.isArray(r)||status?.verteilung805!==true)return false
 const globe=plan==='globe_8x34h'
 if(!globe&&plan!=='elise-yard_nf96oo'||optionen?.crewPlatz||d?.id!==(globe?'globe':'elise-yard')||
    !status.verteilung805||status.farben877!==0||r.length!==(globe?64:72))return false
 const k=d.raum?.kamera
 if(k?.brennweite_mm!==25||k.sensor_breite_mm!==36||k.position?.[0]!==0||k.position[1]!==0||
    k.position[2]!==2.05||k.blick?.[0]!==0||k.blick[1]!==10||k.blick[2]!==2.05||
    k.aufloesung?.[0]!==1920||k.aufloesung[1]!==1200)return false
 const v=r[globe?10:5],p=r[globe?53:47]
 if(!paar2202(v,p,globe,F,r))return false
 if(v?.id!=='tuerkis'||v.reihe!==1||v.nummer!==(globe?11:6)||v.typ807!==(globe?111:115)||
    v.haar877!=null||v.look806?.[0]!==(globe?3158579:11028020)||
    p?.id!=='tuerkis'||p.nummer!==(globe?54:48)||p.typ807!==(globe?79:67)||
    p.reihe!==5||p.stufe!==5||p.look806?.[0]!==(globe?7553876:-14255189)||p.haar877!=null||
    p.rolle||p.rolle3d||p.figur||p.tanz207||p.duo||p.paar||p.freund||p.beginn883!=null||p.zusatz207||
    !Number.isFinite(p.x+p.y)||Math.abs(p.x-(globe?.92:-.21))>.00501||
    Math.abs(p.y-(globe?7.46:10.94))>.00501)return false
 p.haar877=p.typ807+14/16
 return true
}
const plan2011=wahl2011(globalThis.location?.search)?new WeakMap():null
const an1153=(function wahl1153(suche){
 const q=new URLSearchParams(suche),s=q.getAll('schulter1153'),k=q.getAll('kstreet878')
 return s.length===1&&s[0]==='1'&&(!k.length||k.length===1&&k[0]==='0')
})(globalThis.location?.search)
function plaetze1153(ps){
 const paar=[null,null],weg=[Infinity,Infinity]
 for(const p of ps){
   const x=Math.abs(p.x)
   if(!(x>.18&&x<1.04&&p.y>2.42&&p.y<4.13))continue
   const j=Number(p.x>0),d=(x-.55)**2+.15*(p.y-3.18)**2
   if(d<weg[j]){weg[j]=d;paar[j]=p}
 }
 return paar
}
function anker1153(m,cache){
 if(cache.has(m))return cache.get(m)
 const a=m.attribute,x=a?.position?.array,k=a?.aKnochen?.array
 const w=a?.aGewicht?.array,art=a?.aMaterial?.array
 let l,r
 if(x&&k&&w&&art)for(let i=0;i<art.length;i++){
   if(art[i]===1||w[4*i]<120)continue
   const nr=k[4*i],j=i*3
   if(nr!==6&&nr!==25)continue
   const alt=nr===6?l:r
   if(alt&&Math.abs(alt[1])<=Math.abs(x[j]))continue
   const ort=[nr,x[j],x[j+1],x[j+2]]
   if(nr===6)l=ort
   else r=ort
 }
 const ergebnis=l&&r?[l,r]:null
 cache.set(m,ergebnis)
 return ergebnis
}
function messen1153(p,buffer,drei,s,fuss){
 const b=p?.bogen1153
 if(!b)return
 if(!(p.auf>.5&&p.visible!==false&&b.anker&&Number.isFinite(s))){b.s=null;return}
 const o=(p.nummer-1)*drei
 fuss(buffer,o,p,b.anker[0],b.l,b.cos,b.sin)
 fuss(buffer,o,p,b.anker[1],b.r,b.cos,b.sin)
 const a=b.l,c=b.r
 // Vom Schultergürtel leicht zur äußeren Kontur. Weltachsen von fuss
 // sind x, positive Tiefe und Höhe. Erst das Leuchtziel verwendet -Tiefe.
 const t=((a[0]<c[0])===(p.x<0))?.68:.32
 const x=a[0]*t+c[0]*(1-t),y=a[1]*t+c[1]*(1-t),h=a[2]*t+c[2]*(1-t)+.025
 if(!Number.isFinite(x+y+h)||!(Math.abs(x-p.x)<.61&&Math.abs(y-p.y)<.62&&h>.84&&h<2.07)){
   b.s=null;return
 }
 const dt=s-b.s,alt=b.s!=null&&dt>0&&dt<=.21
 b.dx=alt?x-b.x:0;b.dy=alt?y-b.y:0;b.dh=alt?h-b.h:0
 b.x=x;b.y=y;b.h=h;b.s=s;b.dt=alt?dt:0
}
let ankerSpeicher1153
const option883=new URLSearchParams(globalThis.location?.search)
const an883=['reihe833','farben877','haltung883'].every(k=>!option883.has(k)||option883.getAll(k).join(',')==='1')
const platz883=new WeakMap(),plaene883={"berghall_12kab39":[[66,"flecht",103,5],[83,"muetze",36,4]]}
function start883(ps,farben){
 if(!an883||ps.length!==88||farben!==4)return 0
 const plan=platz883.get(ps[0])
 if(!plan)return 0
 for(const [nr,id,typ] of plan){
  const p=ps[nr-1]
  if(!p||p.id!==id||p.typ807!==typ||p.nummer!==nr||nr<=9||!(p.reihe>2)||
     p.rolle||p.rolle3d||p.figur||p.tanz207||p.beginn883!=null||
     !Number.isFinite(p.phase)||!(p.tempo>0))return 0
 }
 for(const [nr,,,schritt] of plan){
  const p=ps[nr-1]
  p.beginn883=p.phase+schritt
 }
 return plan.length
}
const option877=new URLSearchParams(globalThis.location?.search)
const aktiv877=((werte886)=>werte886.length===0||(werte886.length===1&&werte886[0]==='1'))(option877.getAll('farben877'))&&option877.get('gaeste867')!=='0'
const vormerkung877=new WeakMap(),plaene877={"rombus_t6dvqh":[[54,"flecht",9],[56,"zopf",9],[33,"gelb",15],[60,"kette",9]],"rombus_1mw4gd1":[[33,"flecht",9],[32,"tuerkis",9],[29,"muetze",14],[22,"flecht",15]],"rombus_136lzfd":[[70,"gelb",15],[56,"tuerkis",9],[55,"kette",9],[30,"muetze",14]],"rombus_1r9kzdp":[[13,"zopf",9],[75,"kette",9],[72,"gelb",15],[29,"kette",15]],"kisskat_1hq9ld9":[[61,"tinte",9],[28,"tinte",15],[27,"tuerkis",9],[54,"tinte",14]],"kisskat_1vo6v77":[[36,"tuerkis",9],[23,"tuerkis",15],[48,"zopf",9],[54,"tinte",9]],"kisskat_7o1zap":[[13,"tinte",9],[51,"zopf",9],[18,"zopf",15],[55,"tinte",15]],"kisskat_ck24fq":[[19,"tuerkis",9],[27,"tinte",9],[30,"tuerkis",15],[31,"zopf",9]],"berghall_12kab39":[[86,"tuerkis",9],[21,"kette",9],[34,"flecht",9],[32,"gelb",9]],"berghall_cwsz1u":[[66,"gelb",9],[58,"kette",9],[63,"flecht",9],[19,"gelb",15]]}
function verteile877(ps){
 const plan=vormerkung877.get(ps[0])
 if(!plan)return 0
 for(const [nr,id,ton] of plan){
  const p=ps[nr-1]
  if(!p||p.id!==id||p.nummer!==nr||nr<=9||p.reihe<=2||p.rolle||p.rolle3d||
   p.tanz207||p.figur||!(p.typ807>0)||!Number.isInteger(p.typ807)||p.typ807>127||
   ![9,14,15].includes(ton))return 0
 }
 for(const [nr,,ton] of plan){
  const p=ps[nr-1]
  p.haar877=p.typ807+ton/16
 }
 return plan.length
}
const aktiv833=((werte886)=>werte886.length===0||(werte886.length===1&&werte886[0]==='1'))(new URLSearchParams(globalThis.location?.search).getAll('reihe833'))
const stand833=new WeakMap(),einlass833=new WeakMap(),plaene833={"rombus_t6dvqh":[0.65,[[69,77,"muetze",22,101],[16,80,"gelb",95,127],[35,56,"zopf",19,77],[25,66,"tuerkis",119,124]]],"rombus_1mw4gd1":[0.65,[[29,48,"muetze",59,64],[34,79,"muetze",80,96],[25,82,"gelb",127,90],[27,47,"tuerkis",119,13]]],"rombus_136lzfd":[0.65,[[36,70,"gelb",116,79],[19,28,"gelb",42,127],[39,85,"gelb",111,100],[43,65,"muetze",59,117]]],"rombus_1r9kzdp":[0.65,[[40,67,"gelb",74,42],[44,68,"zopf",24,77],[38,84,"gelb",37,26],[30,56,"gelb",16,90]]],"berghall_12kab39":[0.65,[[10,80,"gelb",19,125],[34,58,"flecht",82,45],[26,83,"muetze",36,4],[52,75,"gelb",40,56]]],"berghall_cwsz1u":[0.65,[[66,78,"gelb",9,40],[37,75,"gelb",14,3],[63,77,"flecht",50,34],[44,59,"tuerkis",64,11]]]}
function verteile833(personen){
 const erste=personen[64],plan=stand833.get(erste)
 if(!plan)return 0
 const [anstieg,paare]=plan
 // Erst alle Partner prüfen. Die ersten beiden Reihen enthalten auch das Duo.
 for(const [a,b,id,x,y] of paare){
   const p=personen[a-1],q=personen[b-1]
   if(!p||!q||p.typ807!==x||q.typ807!==y||p.id!==id||q.id!==id||
      [p,q].some(g=>g.nummer<=9||g.reihe<=2||g.figur||g.rolle||g.rolle3d||g.tanz207))return 0
 }
 for(const [a,b] of paare){
   const p=personen[a-1],q=personen[b-1],t=p.typ807
   p.typ807=q.typ807;q.typ807=t
 }
 einlass833.set(erste,anstieg)
 return paare.length
}
import {suchstand213} from "../einstellungen.js"
function kennung805(d,p){
 const namen='blaumann flecht gelb glanz gold grosser kette locke muetze pink platin tinte tuerkis zopf'.split(' ')
 let k=1
 for(const q of p){
  const n=namen.indexOf(q.id)
  if(n<0||!Number.isFinite(q.x+q.y+q.z+q.grosse))return ''
  for(const z of [n,Number(!!q.figur)+2*Number(!!q.rolle),q.reihe,Math.round(q.x*1000),Math.round(q.y*1000),Math.round(q.z*1000),Math.round(q.grosse*1000)])k=(Math.imul(k,31)+z)|0
 }
 return d.id+'_'+(k>>>0).toString(36)
}
function verteile805(d,personen,suche=suchstand213){
 if(!personen.length||new URLSearchParams(suche).get('verteilung805')==='0')return false
 const modelle={f:'flecht',g:'gelb',k:'kette',m:'muetze',t:'tinte',u:'tuerkis',z:'zopf'}
 const plaene={
  'barn_1v5nwkm':'........gkkugguk..uz..zfuzgg..u..kkuf.utgtf.ztztfzgtkfgkfktfggtk',
  'barn_m1m305':'..........utzgtggggzutzugmuz..u.f.ktugtzggu...fk.f.kzzg..kgf.g..', // zweiterBarn
  'barn_psxowh':'..................uuf.kff..k..gkttkftku..utguu.....ut.f..u.ggkgt', // eigeneBoxen
  'elise-indoor_1mf08f3':'....u.mtu.mg..uf.mutgtftgkuf.gkffutmumtkutu.mu.gtmtkkkkff.umfmkg',
  'elise-yard_nf96oo':'......u..f..uktkf.gg.kuuugufg.uttgfggtfgttgfukgugtuftffgkgktgf.t.f.ukt.t',
  'elise-yard_12v92ns':'......g..t..t.uggkt.uu.g.gff..ggtuutuuu..kuggfftfkututkf.fkgtggk..k.k.g', // karo
  'waterbridge_dc29bf':'.....ftm...kf..k.tm..fmg.z.zg.tzfk.fzkfmggt..mmkgtzmkgg.mkgftz.z',
  'waterbridge_1dd2bbt':'.....z..m...mg.k...tz....mm.k.mfzfgt...fg.gk...mttgz...zgmkzm.kf', // fenster
  'globe_8x34h':'......ff..utfkguf.fu.ktg.tfug.u....utut..guk.g.ttguffugtu..kg.tk',
  'globe_uq0f5k':'......g.....ftu...gu.kfgu..uufu....ffgfttuggu.uk.uk.g..f.u.gktfu', // mina
  'trezor_93kqi4':'........uu..kf.gg...zzktzku.u.zt.fz.ukt.fzuggufuk.gfufg...tggz..',
  'rombus_t6dvqh':'....z.z.g.kmukugkfmmkfumumu.k.gfgmzumuzfgfg.mzfmkzggzfzzkfgkfmg.zufgmfzmuuugmuuggkzkggm.',
  'rombus_1mw4gd1':'......ggf.mkguggmzkgzfuuggufm.fu.m.zzf.mkfggkmumgm.ggzfgmug.uzkzkzz.ukuzzkzzukm.kggzfuuu', // mina
  'rombus_136lzfd':'......gug..fz.mfm.g.muuu.k.gfmf.zmkgffgk..m..guu..mkzuku...f.zzgmzfgggz.m.g.fzum...ug.uu', // vorTreppe
  'rombus_1r9kzdp':'...k..fmf.zgzkkgfzgkm.mmkkzgkgz.u.zuzgz.gfuzgmmm.muk.kf.uuggmmfzuugzffkgufkufguzfkmgfgff', // mina + vorTreppe
  'housegarden_7ddx4k':'......fk.g..uftfff.ktfggktufk.kuttu.k.ftkfug.u.g.u.tutuutfgkgkf.',
  'kstreet_n39698':'......g..u....fuugft.ggfuu..u.ttg.uf.gf.ftu.uftfguu.fgt.tuguftfu',
  'kstreet_1ay1dla':'......f........uuggtffguu..fu.guggfu..tg.uugftu.fgtfu.tf..uugfgu', // karo
  'kisskat_1hq9ld9':'.........u..mm.uzuttztumu.ut.z.mzttuuztumzmtmzmzumumu.zzm.utttuu',
  'kisskat_1vo6v77':'.........u...z.uzuzmmtuzutumtzzmztmu..tu.zzut.tzumuumtmtmzzmz.uu', // mina
  'kisskat_7o1zap':'.........m..ttutzzum.utmttuz.utzzmmzmm..tumutuuuumztumtztzmzumtt', // kisskat
  'kisskat_ck24fq':'.........m..z.tmt.uumzz.zztu.u.muum.tuz.ztm.zuzutmuzmzuumtmttt.m', // mina + kisskat
  'berghall_12kab39':'.......m.gm.kufugfkkkmmummkgk.gggfufmmfuukf..mfuuguggmgk.f..kugukfugufugum.gk..g.gmfuuuf',
  'berghall_cwsz1u':'......f..g.kumfgkmg.ggfmgumkkmuf.ffk.k.fufuuggmmmgmmgumkukufgkfkk.uugmm.ggg.fg.gufuufu.m', // vorTreppe
  'sunrise_1jey9k4':'......g.uz.ttm...muzffzfgzufm.ggm.tuum.tu.ztuug.tftufztu..m.m.tg',
  'sunrise_30zlpu':'......kmkug.tgtu.mfzgztz.muzk.fukz.gmkzg..ztmmtugtffgzuuftzmumtk', // fensterplatz
 }
 const key833=kennung805(d,personen),plan=plaene[key833]
 if(plan2011&&personen[0]){plan2011.delete(personen[0]);if(plan2011&&aktiv877&&(key833==='globe_8x34h'||key833==='elise-yard_nf96oo'))plan2011.set(personen[0],key833)}
 if(an2010&&key833==='elise-indoor_1mf08f3'&&personen.length===64)personen[46].platz2010=true
 if(an2466&&an2010&&key833==='elise-indoor_1mf08f3'&&personen.length===64)personen[17].platz2466=true
 if(frei916&&Object.hasOwn(plaene916,key833)){
  const liste916=plaene916[key833]
  for(let i=0;i<liste916.length;i++)if(personen[i])gast916.set(personen[i],liste916[i])
 }
 if(an883&&Object.hasOwn(plaene883,key833))platz883.set(personen[0],plaene883[key833])
 if(aktiv877&&Object.hasOwn(plaene877,key833))vormerkung877.set(personen[0],plaene877[key833])
 if(!plan||plan.length!==personen.length)return false
 const besetzt=new Set(personen.filter(p=>p.figur||p.rolle).map(p=>p.id))
 const einmal=new Set(['pink','glanz','platin','gold','locke','blaumann','grosser',...besetzt])
 const erhalten=new Set()
 for(const [i,p]of personen.entries()){
  if(plan[i]==='.'){
   if(einmal.has(p.id)&&erhalten.has(p.id))return false
   erhalten.add(p.id)
  }else if(p.figur||p.rolle||!modelle[plan[i]]||besetzt.has(modelle[plan[i]]))return false
 }
 if(personen.some(p=>einmal.has(p.id)&&!erhalten.has(p.id)))return false
 for(let i=0;i<plan.length;i++)if(plan[i]!=='.')personen[i].id=modelle[plan[i]]
 if(aktiv833&&personen.length===88&&personen[64]?.dicht796&&Object.hasOwn(plaene833,key833))
   stand833.set(personen[64],plaene833[key833])
 return true
}
import {auswahl210} from './gastkosten210.mjs'
function sicht674(d,personen,status,suche=suchstand213){
 const wahl=new URLSearchParams(suche).get('sicht674')??'rechts'
 if(d.id!=='kisskat'||personen.length!==64||!['links','rechts'].includes(wahl))return
 const cam=d.raum?.kamera,a=personen[8],b=personen[2]
 if(a.id!=='tuerkis'||b.id!=='glanz'||a.figur||a.rolle3d||b.figur||b.rolle3d||
    Math.hypot(a.x+1.970674,a.y-4.104872)>.001||Math.hypot(b.x+1.42,b.y-3.1)>.001||
    cam?.brennweite_mm!==25||cam.sensor_breite_mm!==36||cam.position?.[2]!==2.05)return
 const c=personen[19]
 if(c.id!=='flecht'||c.figur||c.rolle3d||Math.hypot(c.x+3.675679,c.y-5.932479)>.001)return
 const plan=wahl==='rechts'?[[8,a.x+.17,a.y-.08],[2,b.x+.205,b.y],[19,c.x-.46,c.y]]:[[19,c.x-.46,c.y]]
 const aus=plan.map(([i,x,y])=>({i,x,y,vorher:[personen[i].x,personen[i].y]}))
 let nah=Infinity
 for(const q of aus)for(const [i,p]of personen.entries()){
  if(i===q.i)continue
  const ziel=aus.find(h=>h.i===i)??p
  nah=Math.min(nah,Math.hypot(ziel.x-q.x,ziel.y-q.y))
 }
 if(!(nah>=.83))return
 for(const {i,x,y}of aus)Object.assign(personen[i],{x,y})
 status.sicht674={wahl,nah,aus}
}
function standort209(d,personen,status,suche=suchstand213){
 const aktiv=new URLSearchParams(suche).get('fuelle209')==='1'
 const info=status.fuelle209={aktiv,raum:d.id,versetzt:0,plaetze:[]}
 if(!aktiv||d.id!=='kstreet'||personen.length!==64)return
 const k=d.raum?.kamera
 if(k?.position?.[0]!==0||k.position[1]!==0||k.position[2]!==2.05||
    k.blick?.[0]!==0||k.blick[1]!==10||k.blick[2]!==2.05||
    k.brennweite_mm!==25||k.sensor_breite_mm!==36||
    k.aufloesung?.[0]!==1920||k.aufloesung[1]!==1200)return
 // tanzfinal, optional mit Karo. H(y)=-.035*y, Bohlen bis y=16.4.
 const a=personen[6],b=personen[33]
 if(a.id!=='blaumann'||a.reihe!==8||b.reihe!==7||!['flecht','blaumann'].includes(b.id)||
    Math.hypot(a.x+1.234681,a.y-10.970137)>.001||
    Math.hypot(b.x+1.898227,b.y-9.776146)>.001||
    personen.some(p=>!(Math.abs(p.z+.035*p.y)<.00001)))return
 const ziel=[[a,-.04,13.80,7],[b,-1.30,15.63,34]]
 const rest=personen.filter(p=>p!==a&&p!==b)
 for(const [p,x,y] of ziel){
  if(p.figur||p.rolle||p.oben||p.zusatz207||p.versetzt207)return
  for(const q of rest){
   const gleich=p.id===q.id
   if(Math.hypot(x-q.x,y-q.y)<(gleich?2.10:1.35))return
   if(gleich&&Math.hypot(1333*(x/y-q.x/q.y),640*(1/y-1/q.y))<33)return
  }
  rest.push({id:p.id,x,y})
 }
 for(const [p,x,y,nummer] of ziel){
  info.plaetze.push({nummer,id:p.id,vorher:[p.x,p.y,p.z],nachher:[x,y,-.035*y]})
  Object.assign(p,{x,y,z:-.035*y,versetzt209:true})
 }
 info.versetzt=ziel.length
}
function schnitt210(a,b){
  const u=(a.x-.24*a.grosse)/a.y,v=(a.x+.24*a.grosse)/a.y
  const w=Math.min(.72,v,(b.x+.24*b.grosse)/b.y)-Math.max(-.72,u,(b.x-.24*b.grosse)/b.y)
  if(w<=0)return 0
  const oben=Math.min(.45,(a.z+1.65*a.grosse-2.05)/a.y,(b.z+1.65*b.grosse-2.05)/b.y)
  const unten=Math.max(-.45,(a.z+.65*a.grosse-2.05)/a.y,(b.z+.65*b.grosse-2.05)/b.y)
  return Math.max(0,oben-unten)*w*(1920*25/36)**2
}
function plan210(aktiv,p,k,info){
  info.aktiv=false;info.gruppen=info.slots=info.vorher=info.nachher=0
  // Ein Mesh kann aus dem vorherigen Club wiederverwendet werden.
  for(let i=0;i<aktiv.length;i++){
    const g=aktiv[i]
    g.mesh.renderOrder=g.ordnung210=g.stufe
    g.slots210=false
  }
  if(!aktiv.length||aktiv.length>128||k?.position?.[0]!==0||k.position[1]!==0||k.position[2]!==2.05||
    k.blick?.[0]!==0||!(k.blick[1]>0)||k.blick[2]!==2.05||k.brennweite_mm!==25||k.sensor_breite_mm!==36||
    k.aufloesung?.[0]!==1920||k.aufloesung[1]!==1200)return
  for(let i=0;i<aktiv.length;i++){
    const g=aktiv[i]
    if(!g.liste.length||!g.mesh.geometry.isInstancedBufferGeometry||!Number.isInteger(g.stufe)||g.stufe<0||
       g.stufe>7||!Number.isInteger(g.ganz.id)||g.ganz.id!==g.weich.id+1)return
    for(let n=0;n<2;n++){
      const m=n?g.weich:g.ganz
      if(m.transparent||!m.depthTest||!m.depthWrite||m.depthFunc!==3||m.polygonOffset||
        /\bgl_FragDepth\b/.test(m.fragmentShader)||/\bgl_InstanceID\b/.test(m.vertexShader))return
    }
    let nah=Infinity
    for(let j=0;j<g.liste.length;j++){
      const a=p[g.liste[j]]
      if(!a||!Number.isFinite(a.x+a.y+a.z+a.grosse)||a.y<=0||a.grosse<=0)return
      if(a.y<nah)nah=a.y
    }
    g.nah210=nah
  }
  // Rang innerhalb derselben Detailstufe. Vorher entschied bei gleicher Stufe die Material-ID.
  // Nur übernehmen, wenn die Reihenfolge der Gruppen im Überlappungsmaß insgesamt gewinnt.
  for(let stufe=0;stufe<8;stufe++){
    let vor=0,nach=0
    for(let i=0;i<aktiv.length;i++){
      const g=aktiv[i]
      if(g.stufe!==stufe)continue
      let rang=0
      for(let j=0;j<aktiv.length;j++){
        const h=aktiv[j]
        if(i===j||h.stufe!==stufe)continue
        const alt=h.ganz.id<g.ganz.id
        const neu=h.nah210<g.nah210||h.nah210===g.nah210&&alt
        if(neu)rang++
        if(i<j)continue
        for(let l=0;l<g.liste.length;l++)for(let m=0;m<h.liste.length;m++){
          const a=p[g.liste[l]],b=p[h.liste[m]]
          if(a.y===b.y)continue
          const flaeche=schnitt210(a,b)
          if(alt!==(b.y<a.y))vor+=flaeche
          if(neu!==(b.y<a.y))nach+=flaeche
        }
      }
      g.rang210=rang
      // Nur die Zielslots ändern. g.liste und die gesamte Regie bleiben in Originalreihenfolge.
      let gewinn=0
      for(let j=0;j<g.liste.length;j++){
        const a=p[g.liste[j]]
        let slot=0
        for(let l=0;l<g.liste.length;l++){
          const b=p[g.liste[l]]
          if(b.y<a.y||a.y===b.y&&l<j)slot++
          if(l<j&&b.y>a.y)gewinn+=schnitt210(a,b)
        }
        a.slot210=slot
      }
      if(gewinn>0){
        g.slots210=true
        info.slots+=g.liste.length
        info.vorher+=gewinn
      }
    }
    if(nach<vor){
      for(let i=0;i<aktiv.length;i++){
        const g=aktiv[i]
        if(g.stufe===stufe){g.ordnung210=stufe+(1+g.rang210)/256;info.gruppen++}
      }
    }
    info.vorher+=vor;info.nachher+=Math.min(vor,nach)
  }
  info.aktiv=true
}
function voll210(g,personen){
  for(let i=0;i<g.liste.length;i++)if(personen[g.liste[i]].auf!==1)return false
  return true
}
function tisch210(g,modus){
 const p=g.attributes.position.array,ix=g.index.array
 const start=modus===1?1060:960,schritt=10,zeilen=(1200-start)/schritt
 const maske=new Uint8Array(1920*zeilen),rand=new Map(),rest=[]
 function wurzel(t){
  while(t.oben){if(t.oben.oben)t.oben=t.oben.oben;t=t.oben}
  return t
 }
 function kante(t,a,b){
  const k=a.i*10000000+b.i,j=b.i*10000000+a.i
  const alt=rand.get(j)
  if(alt){
   rand.delete(j)
   const u=wurzel(alt.t),v=wurzel(t)
   if(u!==v)v.oben=u
  }else if(rand.has(k))rest.push({t,a,b})
  else rand.set(k,{t,a,b})
 }
 if(p.length>30000000||ix.length%3)return []
 for(let i=ix.length-3;i>=0;i-=3){
  const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,za=-p[a+2],zb=-p[b+2],zc=-p[c+2]
  if(!(za>=.8&&za<=1.65&&zb>=.8&&zb<=1.65&&zc>=.8&&zc<=1.65))continue
  const ay=600+4000/3*(2.05-p[a+1])/za,by=600+4000/3*(2.05-p[b+1])/zb,cy=600+4000/3*(2.05-p[c+1])/zc
  if(Math.max(ay,by,cy)<start-1||Math.min(ay,by,cy)>1201)continue
  const ax=960+4000/3*p[a]/za,bx=960+4000/3*p[b]/zb,cx=960+4000/3*p[c]/zc
  const s=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
  if(!(Math.abs(s)>1250&&Math.min(ax,bx,cx,ay,by,cy)>-100&&Math.max(ax,bx,cx,ay,by,cy)<2050))continue
  const t={},A={i:a/3,x:ax,y:ay},B={i:b/3,x:bx,y:by},C={i:c/3,x:cx,y:cy}
  if(s>0){kante(t,A,B);kante(t,B,C);kante(t,C,A)}
  else{kante(t,C,B);kante(t,B,A);kante(t,A,C)}
 }
 const teile=new Map()
 for(const {a,b,t}of [...rand.values(),...rest]){
  const id=wurzel(t)
  let reihen=teile.get(id)
  if(!reihen)teile.set(id,reihen=[])
  const lo=Math.max(0,Math.floor((Math.min(a.y,b.y)-start-1)/schritt))
  const hi=Math.min(zeilen,Math.ceil((Math.max(a.y,b.y)-start+1)/schritt))
  const x=y=>a.x+(b.x-a.x)*Math.max(0,Math.min(1,(y-a.y)/(b.y-a.y)))
  for(let r=lo;r<hi;r++){
   const y=start+r*schritt,m=y+.5*schritt
   const x0=a.y===b.y?a.x:x(y-1),x1=a.y===b.y?b.x:x(y+schritt+1)
   const liste=reihen[r]??=[]
   liste.push([Math.min(x0,x1)-1,1,0],[Math.max(x0,x1)+1,-1,(a.y>m)-(b.y>m)])
  }
 }
 for(const reihen of teile.values()){
  for(let r=0;r<zeilen;r++){
   const l=reihen[r]
   if(!l)continue
   l.sort((a,b)=>a[0]-b[0])
   let windung=0,randnah=0
   for(let j=0;j<l.length;j++){
    const [x,n,w]=l[j]
    randnah+=n;windung+=w
    if(randnah||windung<=0||j===l.length-1)continue
    const a=Math.max(0,Math.ceil(x)),b=Math.min(1920,Math.floor(l[j+1][0]))
    if(b>a)maske.fill(1,1920*r+a,1920*r+b)
   }
   if(randnah||windung)return []
  }
 }
 const felder=[]
 for(let i=0;i<1920;i++){
  for(let j=1;j<zeilen;j++)maske[i]&=maske[1920*j+i]
 }
 for(let a=0;a<1920;){
  if(!maske[a]){a++;continue}
  let b=a+1
  while(b<1920&&maske[b])b++
  if(b-a>=80)felder.push([a,b,start])
  a=b
 }
 return felder
}
function pruefer210(modus,rig){
 let marken=new Uint32Array(0),teile=new Uint8Array(0),lauf=0
 return function grenze(geo,felder,bilanz){
  const n=geo.drawRange.count
  const {position:p,aKnochen:k,aGewicht:w,aPlatz:platz,aBlick:blick}=geo.attributes
  if(!felder.length||felder.length>7||geo.drawRange.start!==0||geo.groups.length||
     !Number.isInteger(n)||n%3||n>geo.index?.count||!geo.instanceCount||
     !(p?.array instanceof Float32Array)||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||
     !(k?.array instanceof Uint8Array)||k.itemSize!==4||k.normalized||k.isInterleavedBufferAttribute||
     !(w?.array instanceof Uint8Array)||w.itemSize!==4||!w.normalized||w.isInterleavedBufferAttribute||
     k.count!==p.count||w.count!==p.count||!platz||!blick)return n
  if(marken.length<p.count){marken=new Uint32Array(p.count);teile=new Uint8Array(p.count)}
  const P=p.array,K=k.array,W=w.array,index=geo.index.array
  const min=Math.max(3,n-(modus===1?1024:4096)*3)
  let rest=min
  for(let i=0;i<geo.instanceCount;i++){
   const basis=platz.getW(i)*424,X=platz.getX(i),Y=platz.getY(i),Z=-platz.getZ(i)
   const cos=blick.getX(i),sin=-blick.getY(i),skala=blick.getZ(i)
   if(!Number.isInteger(basis/424)||basis<0||basis+424>rig.length||
      !(Math.abs(cos*cos+sin*sin-1)<.001&&skala>.5&&skala<1.6&&Z>1.65&&Z<8))return n
   if(++lauf>=0xffffffff){marken.fill(0);lauf=1}
   function feld(j){
    if(marken[j]===lauf)return teile[j]
    bilanz.punkte++
    const a=4*j,b=3*j,px=P[b],py=P[b+1],pz=P[b+2]
    if(!(pz>-.2&&pz<.96&&Math.abs(px)<.8&&Math.abs(py)<.8))return 0
    const anker=basis+8*K[a]
    let x=0,y=0,z=0,r=0,dx=0,dy=0,dz=0,dr=0,sum=0
    for(let l=a;l<a+4;l++){
     if(!W[l])break
     if(!(K[l]>=45&&K[l]<53))return 0
     const o=basis+8*K[l]
     const ux=rig[o],uy=rig[o+1],uz=rig[o+2],ur=rig[o+3]
     if(!(Math.abs(ux*ux+uy*uy+uz*uz+ur*ur-1)<.05&&
          Math.max(Math.abs(rig[o+4]),Math.abs(rig[o+5]),Math.abs(rig[o+6]),Math.abs(rig[o+7]))<2))return 0
     const dot=ux*rig[anker]+uy*rig[anker+1]+uz*rig[anker+2]+ur*rig[anker+3]
     if(Math.abs(dot)<.001)return 0
     sum+=W[l]
     const f=(dot<0?-1:1)*W[l]/255
     x+=f*ux;y+=f*uy;z+=f*uz;r+=f*ur
     dx+=f*rig[o+4];dy+=f*rig[o+5];dz+=f*rig[o+6];dr+=f*rig[o+7]
    }
    const l2=x*x+y*y+z*z+r*r
    if(sum!==255||!(l2>.25))return 0
    // rollen(q,p) plus die Translation des dualen Quaternions.
    const tx=y*pz-z*py+r*px+dx,ty=z*px-x*pz+r*py+dy,tz=x*py-y*px+r*pz+dz
    const f=2/l2
    const u=skala*(px+f*(y*tz-z*ty+r*dx-dr*x))
    const v=skala*(py+f*(z*tx-x*tz+r*dy-dr*y))
    const h=Y+skala*(pz+f*(x*ty-y*tx+r*dz-dr*z)),t=Z+sin*u+cos*v
    if(!(t>1.7))return 0
    const sx=960+(4000/3)*(X+cos*u-sin*v)/t,sy=600+(4000/3)*(2.05-h)/t
    if(!(sy>felder[0][2]+4))return 0
    // Ein gemeinsames Feld für alle drei Ecken ist konvex, auch bei
    // perspektivischer Projektion. Die Unterkante ist der Bildrand.
    let maske=0
    for(let m=0;m<felder.length;m++){
     const [lo,hi]=felder[m]
     if(sx>lo+4&&sx<hi-4){maske|=2<<m;break}
    }
    marken[j]=lauf;teile[j]=maske
    return maske
   }
   let e=n
   for(;e>rest;e-=3){
    const j=feld(index[e-3])
    if(!j||!(j&feld(index[e-2])&feld(index[e-1])))break
   }
   rest=e
   if(rest===n)break
  }
  return rest
 }
}
function anfang210(T,h,status,rig,suche=suchstand213){
 const q=new URLSearchParams(suche),w=q.getAll('verdeckt210')
 if(w.length!==1||!['1','2'].includes(w[0]))return null
 const modus=+w[0],pruefe=pruefer210(modus,rig)
 const info=status.verdeckt210={modus,felder:[],grund:'Start'}
 const platte=h.plate.mesh,alt=platte.onAfterRender,eigen=Object.hasOwn(platte,'onAfterRender')
 const ident=new T.Matrix4(),sicht=new T.Matrix4().makeTranslation(0,-2.05,0)
 let daten=null,frame=-1,ziel=null,aus=false
 function bild(){
  frame=-1;ziel=null
  info.vorher=info.nachher=info.gespart=info.punkte=info.zuege=info.gekuerzt=0
  info.grund='kein Hauptbild'
 }
 function raum(d){
  bild()
  daten=null;info.raum=d.id;info.felder=[]
 }
 function kamera(c){
  if(c!==h.kamera||!c.isPerspectiveCamera||c.view?.enabled||c.reversedDepth||
    !c.matrixWorldInverse.equals(sicht)||!(c.near>=.04&&c.near<.75&&c.far>10&&c.far<1000))return false
  const p=c.projectionMatrix.elements
  return Math.abs(p[0]-25/18)<.000001&&Math.abs(p[5]-20/9)<.000001&&
   !p[1]&&!p[2]&&!p[3]&&!p[4]&&!p[6]&&!p[7]&&!p[8]&&!p[9]&&p[11]===-1&&!p[12]&&!p[13]&&!p[15]&&
   Math.abs(p[10]+(c.far+c.near)/(c.far-c.near))<1e-6&&Math.abs(p[14]+2*c.near*c.far/(c.far-c.near))<1e-6
 }
 function grund(r,s,c,mat,z){
  if(T.REVISION!=='187'||!r.capabilities?.isWebGL2||r.capabilities.reversedDepthBuffer||
    r.capabilities.logarithmicDepthBuffer||r.xr?.isPresenting||r.clippingPlanes?.length||
    !r.sortObjects||s.overrideMaterial||s!==h.szene||r!==h.renderer||!kamera(c))return 'Kamera'
  if(status.netz||globalThis.elise3d?.netz)return 'F6'
  if(!z?.isWebGLRenderTarget||z.samples||!z.depthBuffer||!z.depthTexture?.isDepthTexture||
    z.depthTexture.type!==T.UnsignedIntType||z.width<1280||z.width*5!==z.height*8||
    z.viewport.x||z.viewport.y||z.viewport.z!==z.width||z.viewport.w!==z.height||
    z.scissorTest||z.width!==h.plate.width||z.height!==h.plate.height)return 'Raster'
  const g=h.raum.g3
  if(!g||q.has('projektion')||q.has('kanal178')||q.get('lichtpass198')==='1'||
    q.has('feinlicht')&&q.get('feinlicht')!=='bedarf')return 'Projektionsweg'
  const o=s.children.find(x=>x.geometry===g&&x.renderOrder===-1010)
  if(!o||o.parent!==s||o.frustumCulled||!c.layers.test(o.layers)||!o.matrixWorld.equals(ident)||
    platte.renderOrder!==-1000||platte.material!==mat||g.drawRange.start||g.drawRange.count<g.index?.count||
    g.groups.length||!g.index||g.attributes.position?.itemSize!==3||g.attributes.position.normalized||
    !(g.attributes.position.array instanceof Float32Array)||g.attributes.position.isInterleavedBufferAttribute)return 'Raum'
  const m=o.material,f=g.userData.flaechen207
  if(m.side!==T.DoubleSide||!m.depthWrite||!m.depthTest||m.depthFunc!==T.LessEqualDepth||
    m.stencilWrite||m.polygonOffset||m.wireframe||!m.visible||m.transparent||
    !m.vertexShader?.includes('gl_Position=projectionMatrix*viewMatrix*welt;')||
    /discard|gl_FragDepth/.test(m.fragmentShader))return 'Raumshader'
  if(!o.visible&&!(f?.aktiv&&f.tiefenkopien>0&&!f.fehler&&f.breite===z.width&&f.hoehe===z.height&&
    mat.uniforms?.tiefe?.value?.isDepthTexture))return 'Projektionsnetz'
  const i=g.index,p=g.attributes.position
  if(!daten||daten.g!==g||daten.i!==i||daten.p!==p||daten.iv!==i.version||daten.pv!==p.version){
   const felder=tisch210(g,modus)
   daten={g,i,p,iv:i.version,pv:p.version,felder}
   info.felder=felder.map(v=>v.slice())
  }
  return daten.felder.length?'':'keine geschlossene Fläche'
 }
 // Die Platte liegt in derselben Szene nach dem Netzdurchgang bzw. nach der
 // D24-Kopie. Ein abweichendes Renderziel bekommt nie den verkürzten Bereich.
 function nachPlatte(r,s,c,geo,mat){
  alt.apply(this,arguments)
  if(aus||s!==h.szene||c!==h.kamera)return
  bild()
  const z=r.getRenderTarget()
  info.grund=grund(r,s,c,mat,z)
  info.vorher=info.nachher=status.dreiecke
  if(info.grund)return
  frame=r.info.render.frame;ziel=z
 }
 platte.onAfterRender=nachPlatte
 function gruppe(g){
  if(g.stufe!==0)return
  const mesh=g.mesh,vorher=mesh.onBeforeRender,danach=mesh.onAfterRender
  let original=null
  function reset(){
   if(original){original.geo.drawRange.count=original.n;original=null}
  }
  mesh.onBeforeRender=function(r,s,c,geo,m){
   reset()
   vorher.apply(this,arguments)
   if(aus||!ziel||r!==h.renderer||s!==h.szene||c!==h.kamera||r.info.render.frame!==frame||
      r.getRenderTarget()!==ziel||status.netz||m.wireframe||!m.depthTest||m.depthFunc!==T.LessEqualDepth||
      m.polygonOffset||m.uniforms?.uSkelett?.value?.image?.data!==rig||m.defines?.FERN||
      m!==g.ganz&&m!==g.weich||geo!==mesh.geometry||!kamera(c)||/gl_FragDepth/.test(m.fragmentShader))return
   info.zuege++
   const n=geo.drawRange.count,k=pruefe(geo,daten.felder,info)
   if(k===n)return
   original={geo,n}
   geo.drawRange.count=k
   info.gekuerzt++
   info.gespart+=(n-k)/3*geo.instanceCount
   info.nachher=info.vorher-info.gespart
  }
  mesh.onAfterRender=function(){
   reset()
   danach.apply(this,arguments)
  }
 }
 function ende(){
  aus=true;daten=null;ziel=null;info.felder=[];info.grund='freigegeben'
  if(platte.onAfterRender===nachPlatte){
   if(eigen)platte.onAfterRender=alt
   else delete platte.onAfterRender
  }
 }
 return {gruppe,raum,bild,ende}
}
import {schmuck212,shader212} from './silber212.mjs'
import {kleid207,schnitt207,shader207} from './stoff207.mjs'
import {start207,takt207} from './koenner207.mjs'
function vorbereiten204(m,aktiv,suche=suchstand213){
 const w=new URLSearchParams(suche)
 const art=w.get('auslauf204')
 const s=m.status,p=m.personen
 if(!['1','spur','probe'].includes(art)||s.raum!=='globe'||p.length!==64)return
 const g=aktiv.find(a=>a.id==='flecht'&&a.stufe===6&&a.liste.length===2&&a.liste[0]===57&&a.liste[1]===63)
 const daten=s.auslauf204={art,passend:false,vorlauf:[],abgang:null}
 if(!g||w.get('ausklang197')==='halten'||p[63].figur||p[63].rolle||p[63].reihe<3||
    !g.weich.fragmentShader?.includes('discard')||g.weich.fragmentShader===g.ganz.fragmentShader)return
 daten.passend=true
 const mesh=g.mesh,zeichne=m.zeichne,fertig=m.vollzaehlig
 const danach=mesh.onAfterRender,eigen=Object.hasOwn(mesh,'onAfterRender')
 const ohne=()=>{if(eigen)mesh.onAfterRender=danach;else delete mesh.onAfterRender}
 let start=true,runde=0,alt=null,vorher=null,programm=null,quelle=null,letzter=-1
 // Das Material ist beim Einrichten bereits weich. Der erste reguläre Probelauf
 // zeichnet deckend. Im zweiten ändert sich nur die Deckung von Platz 64.
 m.zeichne=function(z,t,dt,hell){
  if(start&&s.raum==='globe'&&z?.moment===undefined&&z?.fuelle===undefined&&
     z?.schlag===0&&dt===1/30&&z.licht&&z.fader){
   runde++
   if(runde===2&&art!=='spur')return zeichne.call(this,{...z,fuelle:1-.006/60},t,dt,hell)
  }
  return zeichne.apply(this,arguments)
 }
 mesh.onAfterRender=function(r,szene,kamera,geo,mat){
  danach?.apply(this,arguments)
  if(s.raum!=='globe'||p[63]?.id!=='flecht'){ohne();return}
  if(mat!==g.ganz&&mat!==g.weich||geo!==mesh.geometry)return
  const alpha=p[63].auf
  const ab=!start&&alt===1&&alpha>0&&alpha<1&&mat===g.weich
  if(start&&runde>0&&runde<=3&&runde!==letzter||ab){
   letzter=runde
   const weich=r.properties?.get(g.weich)?.currentProgram
   const jetzt=r.properties?.get(mat)?.currentProgram
   if(start&&runde===1){programm=weich;quelle=weich?.program}
   const eintrag={bild:s.bilderImRaum,schlag:s.schlag,szene:s.szene,alpha,
    weich:mat===g.weich,instanzen:geo.instanceCount,programme:r.info?.programs?.length,
    weichId:weich?.id??null,aktivId:jetzt?.id??null,gleicherWrapper:programm?weich===programm:null,
    gleichesWebGL:quelle&&weich?.program?quelle===weich.program:null}
   if(start)daten.vorlauf.push({...eintrag,runde})
   else{
    daten.abgang={...eintrag,ms:performance.now(),vorherGanz:vorher===g.ganz}
    ohne()
   }
  }
  alt=alpha;vorher=mat
 }
 m.vollzaehlig=function(){
  start=false
  m.zeichne=zeichne;m.vollzaehlig=fertig
  if(art==='1')ohne()
  const [a,b,c]=daten.vorlauf
  daten.geprobt=!!(a&&b&&c&&a.runde===1&&b.runde===2&&c.runde===3&&
    !a.weich&&a.alpha===1&&!c.weich&&c.alpha===1&&a.instanzen===2&&b.instanzen===2&&c.instanzen===2&&
    (art==='spur'?!b.weich&&b.alpha===1:b.weich&&Math.abs(b.alpha-.9936)<1e-8))
  return fertig.apply(this,arguments)
 }
}
function probe197(status,aktiv,personen,wahl){
 if(wahl!=='spur'&&wahl!=='halten')return null
 delete status.ausklang197
 if(status.raum!=='globe'||personen.length!==64)return null
 const g=aktiv.find(x=>x.id==='flecht'&&x.stufe===6&&x.liste.length===2&&
   x.liste[0]===57&&x.liste[1]===63)
 const info=status.ausklang197={wahl,passend:!!g,beimAbgang:null,wechsel:0}
 if(!g)return null
 let alpha=0
 return {gruppe:g,material(z,einrichten,einlass){
  const neu=personen[63].auf
  const m=einrichten||einlass||wahl==='halten'?g.weich:g.ganz
  if(m!==g.mesh.material)info.wechsel++
  if(!einrichten&&alpha===1&&neu>0&&neu<1&&z.moment==='rollen'){
   info.beimAbgang={ms:performance.now(),schlag:z.schlag,fuelle:z.fuelle,alpha:neu,
    vorherWeich:g.mesh.material===g.weich,jetztWeich:m===g.weich,
    bildVorher:status.bilderImRaum,wechsel:info.wechsel}
  }
  alpha=neu
  return m
 }}
}
import {hinten197} from './hinten197.mjs'
import {fernsparen192,fernbericht192} from './fernsparen192.mjs'
import {kegel193} from './kegelmaske193.mjs'
import {minastraehne197} from './minastraehne197.mjs'
import {loulocke197,lou181} from './loulocke197.mjs'
import {tinte198} from './tinte198.mjs'
import {lougold199} from './lougold199.mjs'
import {formlicht191} from './portraet194.mjs'
import {leder179,mantel179} from './kragen187.mjs'
import {hof177} from './einblende177.mjs'
import {minaschmuck191,minaschmuckShader191} from './minaschmuck194.mjs'
import {minasaum191,minastoff191} from './minasaum197.mjs'
import {vera182} from './revers189.mjs'
import {lou181Shader} from './loustoff194.mjs'
import {transportfigur} from './transportfigur.mjs'
import {haarkamm189} from './haarkamm189.mjs'
import {spitzen187} from './spitzen187.mjs'
import {minaton185} from './minaton185.mjs'
import {haargrund} from './haarlicht174.mjs'
import {flaum179} from './flaum181.mjs'
import {minafrisur177} from './minafrisur177.mjs'
import {loufrisur177} from './loufrisur177.mjs'
import {seidel182} from './seidel182.mjs'
import {kontur177} from './kontur177.mjs'
import {naht174} from './naht174.mjs'
import * as T from 'three'
import {ruhe,eltern} from './handrig.mjs'
import {schattenBauen} from './schatten.mjs'
import {material} from './nahportraet197.mjs'
import {licht} from './saum172.mjs'
import {platinNetz} from './vera.mjs'
import {klatsch} from './klatschhand.mjs'
import {tanzflaeche} from './hoehe179.mjs'

// Die Koordinaten der Körper sind in Metern im ursprünglichen Rig gespeichert.
// Erst nach der Verformung wechselt die Achse von Blender zur Salt-Kamera.
const quelle210=`
in vec4 aKnochen, aGewicht, aFarbe;
in vec2 aFotoUV;
in float aMaterial;
in vec4 aPlatz, aBlick, aTon;
in vec4 aLook806;
uniform vec4 uTop806;
uniform vec2 uHose806;
vec3 farbe806(float f){
 int rgb=int(abs(f));
 vec3 c=vec3(rgb>>16,(rgb>>8)&255,rgb&255)*(1./255.);
 return c*c;
}

uniform highp sampler2D uSkelett;
out vec3 vWelt, vNormal, vFarbe;
out vec2 vUV;
out float vFoto;
out float vAlpha;
flat out float vArt, vBoden;

vec3 rollen(vec4 q,vec3 p){
 return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);
}
vec3 achsen(vec3 p) {
 vec2 r=vec2(dot(p.xy,aBlick.xy),dot(p.xy,vec2(-aBlick.y,aBlick.x)));
 return vec3(r.x,p.z,-r.y);
}
void main() {
 // Gewichte sind absteigend und auf 255 normiert. Das erste Gelenk
 // trägt immer. Nur vorhandene weitere Gelenke benötigen Texturzugriffe.
 ivec4 bein=ivec4(aKnochen+.5)*2;
 int wer=int(aPlatz.w+.5);
 vec4 q=texelFetch(uSkelett,ivec2(bein.x,wer),0);
 vec4 d=texelFetch(uSkelett,ivec2(bein.x+1,wer),0);
 if(aGewicht.y>0.){
  // Beide Hälften eines DQ gemeinsam zum stärksten Gewicht orientieren.
  // Eine gedrehte Hand kann vom Vorzeichen des Rumpfs abweichen.
  vec4 bezug=q;
  q*=aGewicht.x;d*=aGewicht.x;
  vec4 r=texelFetch(uSkelett,ivec2(bein.y,wer),0);
  float f=dot(bezug,r)<0.?-aGewicht.y:aGewicht.y;
  q+=f*r;d+=f*texelFetch(uSkelett,ivec2(bein.y+1,wer),0);
  if(aGewicht.z>0.){
   r=texelFetch(uSkelett,ivec2(bein.z,wer),0);
   f=dot(bezug,r)<0.?-aGewicht.z:aGewicht.z;
   q+=f*r;d+=f*texelFetch(uSkelett,ivec2(bein.z+1,wer),0);
   if(aGewicht.w>0.){
    r=texelFetch(uSkelett,ivec2(bein.w,wer),0);
    f=dot(bezug,r)<0.?-aGewicht.w:aGewicht.w;
    q+=f*r;d+=f*texelFetch(uSkelett,ivec2(bein.w+1,wer),0);
   }
  }
 }
 float inv=inversesqrt(max(1.e-10,dot(q,q)));
 q*=inv;d*=inv;
 vec3 ort=rollen(q,position)+2.*(q.w*d.xyz-d.w*q.xyz+cross(q.xyz,d.xyz));
 vWelt=achsen(ort*aBlick.z)+aPlatz.xyz;
 vAlpha=aBlick.w;
 vNormal=normalize(achsen(rollen(q,normal)));
 vArt=aMaterial;
 vFoto=aFarbe.a;
 vFarbe=aFarbe.rgb*aFarbe.rgb*aTon.rgb;
 // Bei wiederverwendeten Körpern bleiben Gesicht und Haut unverändert.
 // Haar und Stoff erhalten je einen eigenen Farbton pro Person.
 if(aTon.w>.001){
  float unikat=aTon.w;
  vec3 stoff=mix(vec3(.026,.075,.096),vec3(.39,.17,.086),fract(unikat*3.71));
  if(unikat<.33)stoff=vec3(.026,.023,.032);
  else if(unikat<.48)stoff=vec3(.16,.18,.115);
  else if(unikat<.66)stoff=vec3(.07,.012,.021);
  else if(unikat>.84)stoff=vec3(.34,.26,.23);
  float grau=dot(vFarbe,vec3(.22,.69,.09));
  if(aLook806.x==0.&&aMaterial==2.&&position.z>.83) vFarbe=mix(stoff*(.68+min(1.35,2.1*grau)),vFarbe,.045+.13*unikat);
  if(aMaterial==4.) {
   float haar=fract(unikat*7.33);
   vec3 tint=haar<.39?vec3(.014,.008,.006):haar<.64?vec3(.066,.029,.016):haar<.81?vec3(.22,.11,.029):vec3(.15,.077,.055);
   vFarbe=mix(tint*(.72+min(.9,grau)),vFarbe,.08);
  }
  if(aMaterial==5.||aMaterial==8.)vFarbe=mix(vFarbe,vFarbe.bgr,unikat);
 }

 if(aLook806.x!=0. && (aMaterial==2. || aMaterial==3.)){
  float id806=float(gl_VertexID);
  bool top806=id806>=uTop806.x && id806<uTop806.z;
  bool hose806=id806>=uHose806.x && id806<uHose806.y;
  if(top806 || hose806){
   float farbwert806=aLook806.z;
   if(top806){
    // Offene Hemden zeigen ein kontrastierendes Unterhemd. Bei der
    // Schulterpasse folgt die Kante dem ruhenden Körper, auch im Tanz.
    bool innen806=uTop806.y<uTop806.z && id806<uTop806.y;
    float z806=(position.z+(aLook806.z<0. ? .76*position.x : 0.))*uTop806.w;
    bool passe806=aLook806.y<0. && z806>(aLook806.z<0. ? .86 : .925);
    farbwert806=innen806||passe806 ? aLook806.y : aLook806.x;
    if(!innen806 && aLook806.x<0.)vArt=3.;
   }
   float schatten806=dot(aFarbe.rgb*aFarbe.rgb,vec3(.22,.69,.09));
   vFarbe=farbe806(farbwert806)*(.78+min(.58,schatten806*1.35))*aTon.rgb;
  }
 }
 vUV=aFotoUV;
 vBoden=aPlatz.y;
 gl_Position=projectionMatrix*viewMatrix*vec4(vWelt,1.);
}`

const drei=53*8

// In der Ferne bleibt die Körpermitte beweglich. Die 30 Fingergelenke,
// die Zehen und der Ursprung brauchen dort keine eigenen Kanäle.
const knochen=[1,2,3,4,5,6,7,8,24,25,26,27,43,44,45,46,47,49,50,51]
const gruppeK=Uint8Array.from({length:53},(_,i)=>Math.max(0,knochen.findLastIndex(k=>k<=i)))
const wenig=knochen.length*8
const farben=['#ffd16a','#ff9b61','#ff707f','#b4faad','#61e8cf','#42c8ee','#699dfa','#a68cff']
const sparsam=true
const stufeFuer=p=>p.figur||p.reihe<=1?0:Math.max(0,Math.min(7,p.reihe-1+Number(p.reihe>=3||p.rand)))
function klein(m){
 if(m.klein)return m.klein
 const d=m.attribute, k=d.aKnochen.array,w=d.aGewicht.array
 const ids=new Uint8Array(k.length), anteil=new Uint8Array(w.length)
 for(let i=0;i<k.length;i+=4){
  let n=i
  for(let j=i;j<i+4&&w[j];j++){
   const k1=gruppeK[k[j]]
   let l=i
   while(l<n&&ids[l]!==k1)++l
   if(l===n)ids[n++]=k1
   anteil[l]+=w[j]
  }
  for(let j=i+1;j<n;j++){
   let l=j
   while(l>i&&anteil[l]>anteil[l-1]){
    let t=anteil[l];anteil[l]=anteil[l-1];anteil[l-1]=t
    t=ids[l];ids[l]=ids[l-1];ids[l-1]=t;--l
   }
  }
  if(anteil[i]+anteil[i+1]+anteil[i+2]+anteil[i+3]!==255)throw Error('Gewichte für '+m.meta.id+' sind unvollständig')
 }
 const clips={}
 for(const name of ['groove','drop']){
  const clip=m.clips[name],kurz=new Float32Array(clip.length/drei*wenig)
  for(let a=0,b=0;a<clip.length;a+=drei)for(const id of knochen){
   const z=a+id*8
   for(let j=0;j<8;j++)kurz[b++]=clip[z+j]
  }
  clips[name]=kurz
 }
 const meta={...m.meta,mitte:gruppeK[m.meta.mitte],kopf:gruppeK[m.meta.kopf],fuesse:m.meta.fuesse.map(([i,...r])=>[gruppeK[i],...r])}
 return m.klein={profile:m.profile,attribute:{...d,aKnochen:new T.BufferAttribute(ids,4),aGewicht:new T.BufferAttribute(anteil,4,true)},clips,meta}
}

const halb=new Float32Array(65536)
for(let i=0;i<65536;i++)halb[i]=T.DataUtils.fromHalfFloat(i)
const leseClip=(buffer,[anfang,n])=>{
 const roh=new Uint16Array(buffer,anfang,n), data=new Float32Array(n)
 for(let i=0;i<n;i++)data[i]=halb[roh[i]]
 return data
}
const limit=(n,min=0,max=1)=>Math.min(max,Math.max(min,n))
const weich=x=>{x=limit(x);return x*x*(3-2*x)}
const mod=(n,len)=>((n%len)+len)%len
const anzahl=64
const sitze2946={"rombus_t6dvqh":[[3.55,7.5,"zopf"],[-3.73,13.98,"muetze"],[-4.45,19.34,"zopf"],[-4.45,25.34,"kette"],[4.43,13.9,"tuerkis"],[4.43,25.82,"muetze"],[0.35,26.38,"kette"],[4.43,18.86,"kette"],[-1.33,25.74,"tuerkis"],[-1.41,9.9,"kette"],[2.03,26.38,"flecht"],[-4.21,22.3,"tuerkis"],[-0.69,11.18,"muetze"],[2.67,22.62,"flecht"],[4.35,17.42,"tuerkis"],[-4.45,20.78,"kette"],[4.35,20.54,"gelb"],[2.83,11.34,"flecht"],[2.51,17.66,"kette"],[-2.61,15.02,"flecht"],[4.27,23.34,"gelb"],[0.27,14.94,"muetze"],[-1.57,14.62,"tuerkis"],[-4.49,8.38,"gelb"]],"rombus_1mw4gd1":[[3.39,5.1,"muetze"],[3.63,7.82,"tuerkis"],[-4.45,19.5,"kette"],[-4.45,8.38,"gelb"],[1.39,11.5,"muetze"],[4.27,26.06,"flecht"],[4.43,18.86,"tuerkis"],[-1.33,25.74,"kette"],[2.03,26.38,"tuerkis"],[-0.69,9.9,"zopf"],[0.35,26.38,"muetze"],[2.67,22.62,"tuerkis"],[4.43,13.98,"muetze"],[4.19,23.34,"zopf"],[-4.37,23.1,"muetze"],[4.35,20.54,"kette"],[4.27,17.26,"zopf"],[2.19,10.62,"zopf"],[-4.45,20.86,"zopf"],[2.51,17.66,"gelb"],[-1.25,10.86,"muetze"],[-2.29,14.94,"flecht"],[0.27,15.18,"kette"]],"rombus_136lzfd":[[3.55,7.5,"kette"],[4.43,13.9,"gelb"],[4.35,26.38,"muetze"],[-4.45,8.38,"muetze"],[1.63,13.02,"tuerkis"],[-4.45,19.66,"kette"],[-1.65,8.54,"tuerkis"],[-1.33,26.38,"flecht"],[2.03,26.38,"kette"],[-0.85,10.94,"muetze"],[4.43,18.86,"muetze"],[0.35,26.38,"muetze"],[1.87,10.54,"muetze"],[3.71,20.86,"kette"],[2.75,23.34,"kette"],[4.27,17.18,"zopf"],[-4.37,23.1,"muetze"],[2.51,17.66,"kette"],[-4.45,18.62,"zopf"],[-2.29,15.1,"flecht"],[-4.45,20.78,"muetze"],[0.27,15.18,"gelb"]],"rombus_1r9kzdp":[[3.55,7.5,"kette"],[4.43,13.9,"muetze"],[-4.45,19.5,"muetze"],[-4.45,8.38,"zopf"],[-1.81,11.5,"tuerkis"],[4.27,26.06,"gelb"],[1.95,25.66,"zopf"],[4.43,18.86,"muetze"],[-1.33,26.38,"muetze"],[-0.69,11.18,"kette"],[0.35,26.38,"tuerkis"],[2.59,21.9,"zopf"],[-3.73,13.98,"zopf"],[4.35,20.54,"flecht"],[4.19,23.42,"kette"],[4.27,17.18,"tuerkis"],[-4.37,23.1,"gelb"],[0.67,13.98,"muetze"],[-4.45,20.86,"tuerkis"],[-2.53,15.02,"muetze"],[1.87,10.54,"kette"],[2.51,17.66,"muetze"],[0.27,15.02,"gelb"]],"berghall_12kab39":[[-4.35,6.58,"muetze"],[-4.75,10.42,"muetze"],[-4.03,16.34,"tuerkis"],[3.41,8.34,"muetze"],[-0.91,9.86,"kette"],[-3.55,17.38,"muetze"],[1.33,17.06,"kette"],[2.69,18.82,"flecht"],[3.01,17.7,"gelb"],[-0.99,18.02,"tuerkis"]],"berghall_cwsz1u":[[2.53,7.22,"gelb"],[1.97,11.7,"tuerkis"],[4.61,14.58,"tuerkis"],[4.61,15.94,"kette"],[-2.59,12.74,"tuerkis"],[-3.95,15.94,"kette"],[2.69,18.82,"muetze"],[-2.51,14.1,"kette"],[3.01,17.7,"kette"],[-0.99,18.02,"muetze"],[1.33,17.06,"muetze"],[-4.5,6.78,"gelb"]]}
// Je alter Aufstellung die volle Platzanzahl vor dem Anbau und neue Bodenpunkte.
// Die Auswahl bleibt an die ursprünglichen Planobjekte und das feste Pult gebunden.
const sitze3442={
 rombus_t6dvqh:[112,[[1.96,7,"flecht"],[-1.95,7.88,"gelb"],[-0.71,9.2,"zopf"],[-2.59,12.63,"zopf"]]],
 rombus_1mw4gd1:[111,[[1.96,7,"flecht"],[-1.95,7.88,"muetze"],[2.15,12.19,"kette"],[2.93,7.24,"muetze"]]],
 rombus_136lzfd:[110,[[1.5,6.35,"flecht"],[-2,9.46,"kette"],[-0.76,8.92,"gelb"],[4.1,8.22,"zopf"]]],
 rombus_1r9kzdp:[111,[[1.5,6.35,"flecht"],[-1.95,7.88,"gelb"],[-0.66,9.03,"tuerkis"],[0.72,11.55,"zopf"]]],
 berghall_12kab39:[98,[[1.62,7.19,"flecht"],[-2.66,11.04,"muetze"],[2.72,8.94,"gelb"],[-1.27,8.41,"gelb"],[0.01,7.26,"flecht"],[1.48,11.29,"muetze"]]],
 berghall_cwsz1u:[100,[[1.61,7.19,"tuerkis"],[-2.66,11.04,"flecht"],[2.89,9.07,"gelb"],[-1.93,10.4,"tuerkis"],[0.71,7.3,"gelb"],[1.92,10.1,"muetze"]]]
}
const mehr3442=new Map(Object.entries(sitze3442).map(([k,v])=>[sitze2946[k],v]))
function frei3442(plan,personen,ort,stufe796){
 const n=ort==='rombus'?4:ort==='berghall'?6:0
 if(!n||personen.length!==plan[0]||plan[1].length!==n)return false
 const alle=personen.slice()
 for(const [x,y,id] of plan[1]){
  const stufe=stufe796(y)
  if(y<6.3||Math.abs(x)>(ort==='rombus'?4.1:4.4)||Math.abs(x/y)>=.62||
     !personen.some(p=>p.id===id&&p.stufe===stufe))return false
  for(const p of alle){
   const gleich=p.id===id
   if((p.figur||p.rolle||p.rolle3d)&&(gleich||y<=p.y))return false
   // Im Mittelblock gelten die engeren Schrittweiten des regulären Tanzbodens.
   const frei=Math.hypot(p.x-x,p.y-y),ab=Math.hypot(1333*(x/y-p.x/p.y),620*(1/y-1/p.y))
   if(!(frei>=(gleich?1.5:ort==='rombus'?.875:.90)&&ab>=(gleich?24:15)))return false
  }
  alle.push({x,y,id})
 }
 return true
}
function haar2946(p,typ=p.typ807){
 const v=p.haar877==null?typ*.334179%1:p.haar877%1
 return p.id==='muetze'?Math.floor(4*v):v<.23?0:v<.44?1:v<.64?2:v<.80?3:v<.93?4:5
}
function staffel2946(p,liste){
 // Vorhandene Stoffe und Haarvarianten. Am stärksten zählen die ähnlich
 // großen Köpfe in direkter Nachbarschaft aus Pultsicht.
 const tops=new Set(),nahe=[],belegt=new Set(),stoff=new Map()
 const oben=q=>Math.abs(q.look806[0])
 const tempo=q=>q.tempo*(q.leise&&!q.vorn2946&&q.nummer%3!==1?.5:1)
 for(const q of liste){
  if(q===p||!(q.typ807>0))continue
  const dx=1333*(p.x/p.y-q.x/q.y),dy=620*(1/p.y-1/q.y)
  const w=1/(1+(dx*dx+dy*dy)/12100)+.24/(1+(p.y-q.y)**2+(p.x-q.x)**2)
  if(oben(q))tops.add(oben(q))
  if(q.id===p.id){
   belegt.add(q.typ807)
   nahe.push({haar:haar2946(q),top:oben(q),w,phase:q.beginn883??q.phase,tempo:tempo(q)})
  }
  stoff.set(oben(q),(stoff.get(oben(q))||0)+w)
 }
 if(!p.typ807||!oben(p)||!tops.size||!nahe.length)return
 let gut=Infinity,typNeu=p.typ807
 for(let j=0;j<127;j++){
  const typ=1+(p.typ807-1+37*j)%127
  if(belegt.has(typ))continue
  const haar=haar2946(p,typ)
  let wert=0
  for(const a of nahe)if(haar===a.haar)wert+=a.w
  if(wert<gut){typNeu=typ;gut=wert}
 }
 p.typ807=typNeu
 const haar=haar2946(p)
 gut=Infinity
 for(const ton of tops){
  let wert=stoff.get(ton)*.4
  for(const a of nahe)if(a.top===ton)wert+=a.w*3+(haar===a.haar?100:0)
  if(wert<gut){p.look806[0]=Math.sign(p.look806[0])*ton;gut=wert}
 }
 // Nicht auf die gleiche Anfangsfigur fallen. Auch die zeitliche Drift
 // in den ersten acht Takten prüfen, ohne die Taktrate nachzuführen.
 let best=p.phase
 gut=Infinity
 for(let j=0;j<16;j++){
  const phase=(p.phase+j*.5)%8
  let wert=0
  for(const a of nahe){
   const delta=tempo(p)-a.tempo
   for(let k=0;k<=32;k+=8){
    const t=Math.abs(phase-a.phase+k*delta)%8
    wert+=a.w*(1+Number(a.haar===haar)+Number(a.top===oben(p)))/(1+Math.min(t,8-t)**2*6)
   }
  }
  if(wert<gut){gut=wert;best=phase}
 }
 p.phase=best
}
function plaetze2946(sitze,personen,zusatz,info,stufe796,rand,kleiden,neu3442=false){
 for(const [x,y,id] of sitze){
  const nr=personen.length+1,r=(nr*.618033989)%1,t=(nr*.41421356)%1
  const dreh=Math.atan2(-x,y)+(nr%2?1:-1)*(1.36+1.23*r)
  const p={id,x,y,z:0,reihe:stufe796(y),rand:rand(x,y),figur:null,oben:false,zusatz207:true,dicht796:true,
   reihe2946:true,vorn2946:y<(info.raum==='rombus'?11.14:8.7),
   grosse:.944+.076*r,tempo:.928+.13*t,phase:(nr*3.621)%8,dreh,basis207:dreh,drop:0,
   ton:[.90+.19*r,.91+.16*t,1.06-.18*r],alpha:1,visible:true}
  if(neu3442)p.mehr3442=true
  personen.push(p);zusatz.push(p)
  kleiden(p,nr-1)
  staffel2946(p,personen)
 }
 info.gesamt=personen.length
 info.zusatz=zusatz.length
 if(neu3442)return
 // Zusatzgäste an der Seite vorne schon beim Einlass zeigen.
 // Die erste Nummer bleibt am Ort, an ihr hängt die Einlasskurve.
 const folge=zusatz.splice(24).sort((a,b)=>a.y-b.y)
 const vorn=folge.filter(p=>p.y<14)
 zusatz.splice(9,0,...vorn)
 zusatz.push(...folge.slice(vorn.length))
}
function besucher207(suche=suchstand213){
 const aktiv=new URLSearchParams(suche).get('fuelle207')==='1'
 // Meter entlang der Bodenachsen aus raum.json. Die ersten 64 Nummern bleiben fest.
 const dichte796=aktiv&&new URLSearchParams(suche).get('dichte796')!=='0'
 const extra796=dichte796?{"berghall":[[-0.58,5.94],[0.68,5.4],[2.5,7.48],[-3.56,5.81],[3.7,6.04],[-1.88,11.57],[-4.22,7.78],[-0.68,8.8],[3.34,8.14],[-4.16,9.53],[2.32,9.77],[4.36,13.13],[-2.96,15.65],[-2.36,17.45],[1.48,13.01],[1.96,11.69],[0.4,17.57],[-4.4,18.65],[-0.44,18.89],[4.12,17.21],[-1.04,9.89],[4.36,15.05],[0.76,14.93],[3.76,18.65],[-2,13.61],[-3.8,16.97],[-3.08,18.53],[0.64,16.25],[-1.52,12.65],[0.16,12.41],[3.04,17.81]],"rombus":[[-0.69,6.45],[1.12,5.3],[1.9,4.61],[2.38,6.41],[3.4,6.46],[-1.58,8.74],[-3.98,6.52],[3.58,7.54],[2.5,9.53],[-3.62,17.93],[-1.1,9.89],[-1.94,11.69],[-4.1,16.37],[1.78,11.81],[-2.54,13.73],[2.62,19.97],[1.06,14.21],[0.1,16.61],[-0.74,11.21],[1.9,10.61],[4.06,15.53],[-1.34,20.93],[2.86,11.45],[3.7,24.53],[1.54,13.01],[0.58,23.45],[0.82,19.61],[-2.3,22.25],[-0.74,23.09],[-3.86,22.13],[-2.66,12.53],[-3.74,13.97],[3.22,18.05],[-2.3,14.93]]}:{}
 const stufe796=y=>y<5.8?3:y<7.2?4:y<9?5:y<10?6:7
 const plaene={
  rombus:[[3.46,6.5],[-1.58,8.66],[2.02,11.36],[-4.1,16.94],[-3.02,14.06],
   [1.12,14.42],[2.74,20],[.22,17.48],[-.68,20.54],[-1.4,22.34],[.94,22.88],[-2.48,23.24]],
  berghall:[[-1.88,11.54],[-4.4,9.56],[-3.14,16.58],[1.36,12.8],[4.24,13.34],
   [.46,16.76],[-4.4,18.56],[4.06,16.94],[-.44,17.84]],
  'elise-yard':[[-1.82,9.35],[-1.7,7.79],[2.02,7.55],[-2.54,10.55],[3.82,12.95],[.46,12.47],
   [3.46,15.35],[-.02,13.79],[-1.22,19.07],[-2.18,22.19],[1.9,23.03],[3.82,23.03]]
 }
 // Nur unbesprochene Plätze an der Kastanie und am Ahorn im Hof.
 // [Index, alter x/y-Prüfpunkt, neues x/y]. Auch alte Plätze vorab validieren.
 const baum=crew=>[[21,.588,18.792,1.18,19.91],[30,.943,17.718,-.6,18.12],
  [32,-4.047,8.476,...(crew?[-2.04,9.24]:[-1.7,7.79])],[36,1.598,16.901,2.50,20.27],[39,1.953,16.109,3.82,19.67]]
 const rand=(x,y)=>Math.abs(1333*x/y)>=461
 const rolle=p=>p.figur||p.rolle
 const dist=(x,y,p)=>Math.hypot(x-p.x,y-p.y)
 const grenze=(x,y)=>Math.hypot(x-1.7,y-17.6)>2.33&&Math.hypot(x+4.15,y-8.5)>1.45
 const frei=(x,y,personen,ort)=>Math.abs(x/y)<.62&&
  (ort!=='elise-yard'||grenze(x,y))&&personen.every(p=>dist(x,y,p)>=1.35)
 function weiche(personen){
  const hof=baum(personen[32].id==='gelb')
  if(hof.some(([i,x,y])=>rolle(personen[i])||personen[i].reihe<3||
      dist(x,y,personen[i])>.002))return false
  const rest=personen.filter((_,i)=>!hof.some(a=>a[0]===i))
  for(const [,,,x,y] of hof){
   if(!frei(x,y,rest,'elise-yard'))return false
   rest.push({x,y})
  }
  for(const [i,,,x,y] of hof)Object.assign(personen[i],{x,y,rand:rand(x,y),versetzt207:true})
  return true
 }
 // Bevorzugt vorhandene Instanzgruppen. Der Abstand gleicher Figuren
 // zählt auf dem Boden und in der Projektion des Pults.
 function typ(x,y,stufe,personen,kandidaten,grund){
  let auswahl=null,best=-Infinity
  for(const id of kandidaten){
   let boden=Infinity,bild=Infinity,gleich=false
   for(const p of personen)if(p.id===id){
    boden=Math.min(boden,dist(x,y,p))
    bild=Math.min(bild,Math.hypot(1333*(x/y-p.x/p.y),640*(1/y-1/p.y)))
    if(grund(p)===stufe)gleich=true
   }
   if(boden<2.1||bild<33)continue
   const wieder=y<8&&personen.some(q=>q.id===id&&q.dicht796&&q.y<8)
   const wert=(gleich?12:0)-(wieder?16:0)+Math.min(boden,5)+Math.min(bild,220)/55
   if(wert>best){best=wert;auswahl=id}
  }
  return auswahl
 }
 let bereit=false
 function stufe(p,alt){
  if(!bereit||rolle(p))return alt
  if(p.zusatz207)return p.dicht796?stufe796(p.y):p.y<10?6:7
  return p.reihe===1&&p.rand?1:alt
 }
 function fuelle(basis,d,personen,status,grund){
  bereit=false
  const ort=d.id,dicht=Object.hasOwn(extra796,ort),plan=dicht?extra796[ort]:plaene[ort],k=d.raum?.kamera
  const info=status.fuelle207={aktiv,raum:ort,gesamt:personen.length,zusatz:0,versetzt:0,
   get plaetze(){
    return personen.map(p=>({id:p.id,nummer:p.nummer,figur:p.figur,rolle:p.rolle??null,
     zusatz207:!!p.zusatz207,versetzt207:!!p.versetzt207,x:p.x,y:p.y,z:p.z,stufe:p.stufe,
     reihe:p.reihe,grosse:p.grosse,alpha:p.alpha,visible:p.visible,oben:p.oben}))
   }}
  if(!aktiv||!basis||!Array.isArray(plan)||personen.length!==64||personen.some(p=>p.z!==0)||
    k?.position?.[0]!==0||k.position[1]!==0||k.position[2]!==2.05||k.blick?.[0]!==0||
    k.blick[1]!==10||k.blick[2]!==2.05||k.brennweite_mm!==25||k.sensor_breite_mm!==36)return basis
  if(dicht&&(d.raum.tanzflaeche?.boden!==0||personen.some(p=>p.oben||!Number.isFinite(p.x+p.y))))return basis
  if(ort==='elise-yard'){
   if(!weiche(personen))return basis
   info.versetzt=5
  }
  bereit=true
  const kandidaten=(dicht?[...['flecht','gelb','kette','tinte','zopf'],'blaumann','locke']:['flecht','gelb','kette','tinte','zopf']).filter(id=>
    personen.some(p=>p.id===id&&!rolle(p))&&!personen.some(p=>p.id===id&&rolle(p)))
  const zusatz=[]
  const seitlich=ort==='berghall'?4.4:ort==='rombus'?4.1:3.92
  for(const [u,v] of plan){
   if(personen.length>=88)break
   // Innerhalb jeder bekannten Lücke wenige Alternativen beim Crew-Wechsel.
   let x,y,id
   for(const dx of dicht?[0]:[0,.16,-.16,.33,-.33,.5,-.5]){
    x=u+dx;y=v
    if(Math.abs(x)>seitlich||(dicht?(
      Math.abs(x/y)>=.62||personen.some(p=>dist(x,y,p)<1.02||rolle(p)&&y<=p.y)):!frei(x,y,personen,ort)))continue
    if(personen.some(p=>Math.hypot(1333*(x/y-p.x/p.y),620*(1/y-1/p.y))<15))continue
    id=typ(x,y,dicht?stufe796(y):y<10?6:7,personen,kandidaten,grund)
    if(id)break
   }
   if(!id)continue
   const nr=personen.length+1,r=(nr*.618033989)%1,t=(nr*.41421356)%1,
    dreh=Math.atan2(-x,y)+(nr%2?1:-1)*(1.36+1.23*r)
   const p={id,x,y,z:0,reihe:dicht?stufe796(y):y<10?6:y<14?7:8,rand:rand(x,y),figur:null,oben:false,zusatz207:true,
    grosse:.944+.076*r,tempo:.928+.13*t,phase:(nr*3.621)%8,dreh,basis207:dreh,drop:0,
    ton:[.90+.19*r,.91+.16*t,1.06-.18*r],alpha:1,visible:true}
   if(dicht)p.dicht796=true
   personen.push(p);zusatz.push(p)
  }
  info.gesamt=personen.length
  info.zusatz=zusatz.length
  if(!zusatz.length)return basis
  // Einlass läuft in ganzen Plätzen, höchstens eine Teildeckung.
  // Nur im Zusatzfeld, unabhängig von den 64 Regie- und Dialogplätzen.
  let anwesend=null,alt3442=0,n3442=0,da3442=0
  return {personen,mehr2946(sitze,kleiden){
   plaetze2946(sitze,personen,zusatz,info,stufe796,rand,kleiden)
   const plan=mehr3442.get(sitze)
   if(plan&&frei3442(plan,personen,ort,stufe796)){
    alt3442=zusatz.length
    plaetze2946(plan[1],personen,zusatz,info,stufe796,rand,kleiden,true)
    info.mehr3442=n3442=zusatz.length-alt3442
   }
  },update(z,zeit,dt,hell){
   basis.update(z,zeit,dt,hell)
   const schritt=Math.max(0,Math.min(dt||0,.12))
   if(z.moment!=='gehen'){
    const t833=Math.max(0,Math.min(1,zusatz.length>24?((z.fuelle??1)-.25)/.65:((z.fuelle??1)-.5)*2.5))
    const k833=aktiv833&&dicht?einlass833.get(zusatz[0])||0:0
    const ziel=Math.round((t833+k833*t833*(1-t833))*(alt3442||zusatz.length))
    // Eigener Einlass für den Mittelblock. Die alte Reihenfolge bleibt unverändert.
    if(n3442)da3442=n3442*Math.max(0,Math.min(1,((z.fuelle??1)-.35)*4))
    if(anwesend===null||!schritt||Math.abs(ziel-anwesend)>1)anwesend=ziel
    else anwesend+=Math.sign(ziel-anwesend)*Math.min(schritt*4,Math.abs(ziel-anwesend))
   }
   const drop=z.moment==='drop'||z.moment==='rollen'&&z.zweiter
   const n=z.tanz260
   const anlauf=drop&&n?.nachsatz252&&n.raum===ort&&n.schlag===z.leuteSeit&&n.haupt===8&&z.schlag<n.schlag+8
   const ziel=z.getragen||z.moment==='ende'||z.moment==='halt'?0:drop&&!anlauf?.34:.105
   const k=1-Math.exp(-schritt*4)
   for(let i=0;i<zusatz.length;i++){
    const p=zusatz[i],a=Math.max(0,Math.min(1,(p.mehr3442?alt3442+da3442:(anwesend??zusatz.length))-i))
    p.alpha=a*a*(3-2*a);p.visible=a>0
    if(!p.visible||!schritt)continue
    p.drop+=(ziel*(.76+.03*p.phase)-p.drop)*k
    p.dreh+=(p.basis207+.115*Math.sin(zeit*p.tempo+p.phase)-p.dreh)*k
   }
  }}
 }
 return {aktiv,fuelle,stufe,dichte796}
}
const namen='blaumann flecht gelb glanz gold grosser kette locke muetze pink platin tinte tuerkis zopf'.split(' ')
const puppe={locke:'bogen3a',glanz:'bogen0a',pink:'bogen15b',gelb:'bogen14a'}
const lampe=['lampeR','lampeL','lampeO','lampeV','lampeH']

async function holen(url,signal,typ='json'){
 const r=await fetch(url,{signal})
 if(!r.ok)throw Error('Datei fehlt '+url+' ('+r.status+')')
 return r[typ]()
}

// Eine Spielrunde besitzt ihren Ladevorgang. Ein abgebrochener Vorlauf darf
// keinen noch decodierenden Bitmap-Speicher in die nächste Runde mitnehmen.
const saetze=new WeakMap(), ohneSignal={}
function freigeben(s){
 if(s.aus)return
 s.aus=true
 if(saetze.get(s.key)===s)saetze.delete(s.key)
 s.signal?.removeEventListener('abort',s.stopp)
 s.stop.abort()
 for(const m of s.modelle.values()){m.textur.dispose();m.textur.image.close()}
 s.modelle.clear()
}
const vorrat170=location.hostname==="127.0.0.1"&&location.protocol==="http:"?(function proSeite266(plan,abruf,fabrik){
  const symbol=Symbol.for('plus-one.daten266.v1')
  if(!Object.hasOwn(globalThis,symbol)){
    const leser=new Map()
    const oeffnen=(liste,neu)=>{
      if(!leser.has(liste))leser.set(liste,neu())
      return leser.get(liste)
    }
    Object.defineProperty(globalThis,symbol,{value:oeffnen})
  }
  return globalThis[symbol](JSON.stringify(plan.liste),()=>{
    const quelle=fabrik(plan,abruf),offen=new Map()
    async function hole(url,signal,typ='json'){
      signal.throwIfAborted()
      // Cache und Fehlerbehandlung bleiben bei speicher170, einschließlich
      // Serverkennung, SHA, Zustand nach Wechsel und privaten Ausgabekopien.
      const id=JSON.stringify([url,typ])
      let job=offen.get(id)
      if(!job){
        const stopp=new AbortController()
        job={stopp,anzahl:0,fertig:false,abgegeben:false}
        offen.set(id,job)
        job.antwort=Promise.resolve().then(()=>quelle.hole(url,stopp.signal,typ))
          .finally(()=>{
            job.fertig=true
            if(offen.get(id)===job)offen.delete(id)
          })
      }
      job.anzahl++
      let ende,aktiv=true
      function verlassen(){
        if(!aktiv)return
        aktiv=false
        if(!--job.anzahl&&!job.fertig){
          if(offen.get(id)===job)offen.delete(id)
          job.stopp.abort()
        }
      }
      try{
        const abbruch=new Promise((_,nein)=>{
          ende=()=>{verlassen();nein(signal.reason)}
          signal.addEventListener('abort',ende,{once:true})
        })
        const wert=await Promise.race([job.antwort,abbruch])
        quelle.pruefe(signal)
        if(!job.abgegeben){job.abgegeben=true;return wert}
        // Weitere Leser bekommen eigene Kopien aus dem geprüften Puffer.
        const kopie=await quelle.hole(url,signal,typ)
        quelle.pruefe(signal)
        return kopie
      }finally{
        signal.removeEventListener('abort',ende)
        verlassen()
      }
    }
    return Object.freeze({stand:quelle.stand,hole})
  })
})({"liste":[["/personen/blaumann.json","json",1317,"5f3fed6d9ba0958148f355664a5a778474a892822ece52543de3ae38d3997e67"],["/personen/blaumann.bin","arrayBuffer",1068128,"4be2b3a2fcb6b83885a2067d997dfa600309f87583f9161f575714a569d6b139"],["/personen/blaumann.png","blob",421975,"0f165a6cd707cb2c65a17dfca8f0a6f499c768c084b6b97a8a3d4131b035541b"],["/personen/flecht.json","json",1619,"904d43dfa1ca388facd79c051313ed153d1ea7fa8919ccfe0da745f385831233"],["/personen/flecht.bin","arrayBuffer",662005,"8cde039106b97f8b24341109bafb887269a636277c06372f449cb0de0cc0416f"],["/personen/flecht.png","blob",327378,"f4d210964bf4594476b117c930dfa5f8a83f6e7727de3307e2bcff139379c32d"],["/personen/gelb.json","json",1338,"02205e3be065bd51b4b7be29158bc8ead4e2e04ff37b6f7c763cc2fb9dc12c8d"],["/personen/gelb.bin","arrayBuffer",985181,"524c8a4f119e84fabb819db4944cfeb015924b337ec5cd8e79cc42822e3f93b8"],["/personen/gelb.png","blob",355537,"a23780912794df9d1fa47887776347673502e55b00d23bb17b585fe40c9782cc"],["/personen/glanz.json","json",1359,"971bf2e9ae046b3dc15c19c43b4237633e09cbf94fcf37159e9a0037d2b29265"],["/personen/glanz.bin","arrayBuffer",770292,"07efd8252e6c73e5e658018d06d07bdfb5051bf02fca0bd3cd426dfc3af5c22a"],["/personen/glanz.png","blob",328735,"4765a686a78283c9a724688d1a2c87225a92a861a3d187355433d3031aa31d00"],["/personen/gold.json","json",1580,"29ad1e32bc02f5672bde0fed2ef616276ddd974eef63c7100dac6f80969de2f8"],["/personen/gold.bin","arrayBuffer",655362,"300014bc473da16337d01fb40eb2b11b414b7954c7d98112bcbaebf4df8dd05a"],["/personen/gold.png","blob",324750,"5fa9b49a5def09493e70bebde5c742d7f4f06d8718bcb27f92c3a11fe05efcbd"],["/personen/grosser.json","json",1371,"4a990639875c1875e1b37972012d2569af15464ba503bfb84a6d06058c4eb7d4"],["/personen/grosser.bin","arrayBuffer",1169768,"9432fb9a75057b41c43b481ad61f4f01340c6ec58a994f72d2d0b12ca2ed8116"],["/personen/grosser.png","blob",346978,"fc6bf2787164eae85ac821844e647b5edd992c1c4bf05cd765522007a4de4a5e"],["/personen/kette.json","json",1789,"9a38e0598585b0e6d98d74ef32fae419006b7747111a324efd4317df23e2423f"],["/personen/kette.bin","arrayBuffer",698711,"670860d53ba015ddb1164ad7e1be289913c78bb394f6911d29e2d0899a939d7e"],["/personen/kette.png","blob",320575,"6ded9e2958ca149b30ba70b9dd43ea3b1613064de0bcdc8cfb088097e86a47c6"],["/personen/locke.json","json",1329,"c20692f812284b1b3479f7354b71f45c36bccac43b388844818203e94df7e718"],["/personen/locke.bin","arrayBuffer",1075951,"098a93843f3dcfda614acb54b877e675f5ed973e42e6971ffe46a119cf2bb34f"],["/personen/locke.png","blob",394168,"ce5d75f12a23631e48c2dacb668ecf201f9110c9aa5418ab41cd0988a5dc4159"],["/personen/muetze.json","json",1357,"d61f2781d5fc69d3cd65443c1519646774ed625018ccea99159d107cb5836455"],["/personen/muetze.bin","arrayBuffer",1068341,"a29cb5c15a85ef1f7971724a23c28f8fd926b9e477517ecbaba2d8524a06ff80"],["/personen/muetze.png","blob",316105,"2abfeb894e9e021edc6d6a03a3bbe1d22ca9662662d5615ce9bab6895a6edd5f"],["/personen/pink.json","json",1413,"5824fe9e4bdbac41d31fdf242c572b7abc8fb550199cfbeb1209a6df318aee9f"],["/personen/pink.bin","arrayBuffer",782091,"22d9a82c8f23792a3dda3e298ee460f128a6f4ab91bc06959d7ecee42ca57cd6"],["/personen/pink.png","blob",396333,"6f9acd8e7186b70986b05b46f113efe5d8778107fd58815283e79b2c07a39107"],["/personen/platin.json","json",1722,"f615d28c2c4d5ccf0d62b8d7e5cad3ba65beb83cb337b25bc9595394ffb761af"],["/personen/platin.bin","arrayBuffer",681940,"d6fe802ab5595f360a1e67cfd36e5ce0d49a365ff290d94756a39afefb237566"],["/personen/platin.png","blob",316530,"fa16e1572facc5b2df8e4c9f40bd870e78ef3f196f34554e7a5c555739849f06"],["/personen/tinte.json","json",1638,"f15891c9129077566d2333dfe66704421d24e47c8dc29737f279d5de4f778b61"],["/personen/tinte.bin","arrayBuffer",663773,"06b905d58476a83cbfe93e81b2b5e6ce42062280bcc8c52a8f381b351ccff088"],["/personen/tinte.png","blob",349384,"9ff396822b21e8b0796a48b9268aa3d6752625229e389ef7e04b81188f5f5b2d"],["/personen/tuerkis.json","json",1762,"6db2dac6ac9ccc56cfdfa8c2b62dc4e4401b2e6a09fa813e353667f25000298e"],["/personen/tuerkis.bin","arrayBuffer",685144,"b28bbbc021b45de417d3010a61ce00794d6648c8b610807af72bcd88e7d8f8ea"],["/personen/tuerkis.png","blob",336307,"c827ad70116ad1e638838659c3b98c13860d1ee59192af1f15326f625d8f19b0"],["/personen/zopf.json","json",1366,"fa3ddc30525b33ec339ae4c8492b0c00bee44fd03f6b8462eae5460116218a3c"],["/personen/zopf.bin","arrayBuffer",1029059,"ea45bb5fca81380c4d2ba9e3dfa3b16c2defc4c44d8356349291d36de7701dbb"],["/personen/zopf.png","blob",334544,"5ffbd3fbcab06fc85538309fe13b3eb2cf2f4bc4f479bc7207181bafaf824516"]],"id":"b219bac87eae551a7981464834113c2443bc863f81dd0f8e9e81b0e53b6815bb"},fetch,function speicher170(plan,abruf){
  const soll=new Map(plan.liste.map(([url,...werte])=>[url,werte]))
  const daten=new Map()
  const optionen={cache:'no-store',mode:'same-origin',credentials:'omit',redirect:'error'}
  let server,veraltet=false,ohneBindung=false
  function pruefe(signal){
    signal.throwIfAborted()
    if(veraltet)wechsel()
  }
  function wechsel(){
    veraltet=true
    daten.clear()
    throw Error('Spielversion geändert. Bitte neu laden. / Version changed. Please reload.')
  }
  async function stand(signal){
    pruefe(signal)
    if(ohneBindung)return false
    const r=await abruf('/dist/spiel.js',{...optionen,method:'HEAD',signal})
    pruefe(signal)
    const id=r.headers.get('x-plus-one-b')
    if(!server&&id===null&&r.status===200&&!r.redirected){ohneBindung=true;return false}
    if(r.status!==200||r.redirected||!/^[a-f0-9]{64}$/.test(id??'')||(server&&server!==id))wechsel()
    server=id
    return true
  }
  async function hole(url,signal,typ='json'){
    pruefe(signal)
    const pin=soll.get(url)
    if(!server||!pin||typ!==pin[0])throw Error('Personenpfad oder Format unbekannt')
    let roh=daten.get(url)
    if(!roh){
      const r=await abruf(url,{...optionen,signal})
      if(r.status!==200||r.redirected||r.headers.has('content-range'))throw Error('Datei fehlt '+url+' ('+r.status+')')
      if(r.headers.get('content-length')!==String(pin[1]))wechsel()
      const a=await r.arrayBuffer()
      pruefe(signal)
      if(a.byteLength!==pin[1])wechsel()
      const hash=await crypto.subtle.digest('SHA-256',a)
      pruefe(signal)
      if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')!==pin[2])wechsel()
      roh=typ==='blob'?new Blob([a],{type:'image/png'}):a
    }
    // Niemals den gehaltenen Puffer an Transportdecoder oder GPU übergeben.
    const wert=typ==='json'?JSON.parse(new TextDecoder().decode(roh)):typ==='blob'?roh:roh.slice(0)
    pruefe(signal)
    daten.set(url,roh)
    return wert
  }
  return {stand,hole,pruefe}
}):null
async function laden(s){
 const signal=s.stop.signal,modelle=s.modelle
 const figur170=vorrat170&&await vorrat170.stand(signal)?vorrat170.hole:holen
 let i=0
 async function einlesen(){
  while(i<namen.length){
   const id=namen[i++],url='/personen/'+id
   const [meta,daten,blob]=await Promise.all([figur170(url+'.json',signal),figur170(url+'.bin',signal,'arrayBuffer').then(transportfigur),figur170(url+'.png',signal,'blob')])
   signal.throwIfAborted()
   if(meta.id!==id||daten.byteLength!==meta.bytes||meta.version!==1)throw Error('Daten der Figur '+id+' unvollständig')
   const attribute={},clips={}
   for(const [name,key,typ,anz,normal]of [
     ['position','p',Float32Array,3,false],['normal','n',Int16Array,3,true],
     ['aKnochen','k',Uint8Array,4,false],['aGewicht','w',Uint8Array,4,true],
     ['aFarbe','c',Uint8Array,4,true],['aFotoUV','u',Uint16Array,2,true],
     ['aMaterial','a',Uint8Array,1,false]]){
     const x=new T.BufferAttribute(new typ(daten,...meta.daten[key]),anz,normal)
     if(x.count!==meta.n)throw Error('Fehlende Punkte in '+id)
     attribute[name]=x
   }
   for(const k of Object.keys(meta.clips)){
    clips[k]=leseClip(daten,meta.daten[k])
    if(clips[k].length!==meta.clips[k]*drei)throw Error('Bewegung fehlt '+id+' '+k)
   }
   const Index=meta.indexBytes===2?Uint16Array:Uint32Array
   const indizes=['i','i1','i2','i3','i4','i5','i6','i7','i8'].map(k=>new T.BufferAttribute(new Index(daten,...meta.daten[k]),1))
   const bild=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
   if(signal.aborted){bild.close();signal.throwIfAborted()}
   const textur=new T.Texture(bild)
   textur.colorSpace=T.SRGBColorSpace;textur.flipY=false;textur.needsUpdate=true
   textur.anisotropy=2
   const m={meta,attribute,clips,indizes,textur,bytes:meta.bytes+blob.size}
   haargrund(m);naht174(m);minafrisur177(m);flaum179(m);minaton185(m);spitzen187(m);haarkamm189(m);minastraehne197(m);minasaum191(m);minaschmuck191(m);loufrisur177(m);loulocke197(m);kontur177(m);seidel182(m);modelle.set(id,m)
   fernsparen192(m)
   armclips(m)
   for(const [key,name]of [['iNah','nah'],['iNahKurz','nahKurz']])
    if(meta.daten[key])m[name]=new T.BufferAttribute(new Index(daten,...meta.daten[key]),1)
  }
 }
 await Promise.all([einlesen(),einlesen(),einlesen(),einlesen()])
 if(vorrat170)await vorrat170.stand(signal)
 return s
}
export function vorab({filmEnde:signal}={}){
 const key=signal??ohneSignal
 let s=saetze.get(key)
 if(s)return s.fertig
 if(signal?.aborted)return Promise.reject(signal.reason)
 s={key,signal,stop:new AbortController(),modelle:new Map()}
 s.stopp=()=>s.abbau?s.abbau():freigeben(s)
 signal?.addEventListener('abort',s.stopp,{once:true})
 saetze.set(key,s)
 s.fertig=laden(s).catch(e=>{freigeben(s);throw e})
 return s.fertig
}
async function sonden(d,signal){
 if(d.id!=='elise-indoor'||(d.raum.sonden_oben&&typeof d.raum.sonden_oben!=='string'))return
 const ordner=new URLSearchParams(location.search).get('raeume')??'/raeume/'
 d.raum.sonden_oben=await holen(ordner+d.id+'/'+(d.raum.sonden_oben||'sonden_oben.json'),signal)
}
// Lokale Arm-Drehungen, je Clip nur einmal. Die mitgelieferten DQ
// verorten jeden Knochen absolut. Werden die unabhängig gemischt,
// verlassen die Finger ihren Ansatz. Qlokal = invers(Qeltern) * Qkind.
// Der lokale Drehpunkt h liegt in der gemeinsamen Ruhepose. Für die
// Drehung r um h ist d = (h*r - r*h)/2 = (cross(h,r.xyz),0). Damit
// bleibt die Drehachse auch bei den normierten Zwischenposen am Gelenk.
function armclips(m){
 const h=ruhe[m.meta.id]
 if(!h||h.length!==159||eltern.length!==53)throw Error('Arm-Rig fehlt '+m.meta.id)
 // Die Regie vermisst die unveränderten absoluten Quellbewegungen.
 profile(m)
 for(const a of Object.values(m.clips)){
  for(let offset=0;offset<a.length;offset+=drei){
   // Rückwärts, damit der Elternknochen noch im Weltbezug steht.
   for(let j=42;j>=5;j--){
    const i=offset+j*8,p=offset+eltern[j]*8
    const x=a[i],y=a[i+1],z=a[i+2],w=a[i+3]
    const u=a[p],v=a[p+1],r=a[p+2],s=a[p+3]
    const X=s*x-u*w-v*z+r*y,Y=s*y-v*w-r*x+u*z
    const Z=s*z-r*w-u*y+v*x,W=s*w+u*x+v*y+r*z
    const n=(W<0?-1:1)/Math.sqrt(X*X+Y*Y+Z*Z+W*W)
    const b=j*3,H=h[b],K=h[b+1],L=h[b+2]
    a[i]=X*n;a[i+1]=Y*n;a[i+2]=Z*n;a[i+3]=W*n
    a[i+4]=K*a[i+2]-L*a[i+1]
    a[i+5]=L*a[i]-H*a[i+2]
    a[i+6]=H*a[i+1]-K*a[i]
    a[i+7]=0
   }
  }
 }
}

// Hierarchie für das volle Rig und die entfernten Plätze. Beim kleinen
// Rig folgen auf die linke Hand gleich die vier rechten Armgelenke.
function armliste(kurz){
 const paar=[]
 for(let j=5;j<=42;j++){
  if(kurz&&knochen[gruppeK[j]]!==j)continue
  paar.push(8*(kurz?gruppeK[j]:j),8*(kurz?gruppeK[eltern[j]]:eltern[j]))
 }
 return new Uint16Array(paar)
}
const arme=armliste(false),fernArme=armliste(true)
function verketten(a,b,folge){
 for(let k=0;k<folge.length;k+=2){
  const i=b+folge[k],p=b+folge[k+1]
  const x=a[i],y=a[i+1],z=a[i+2],w=a[i+3]
  const dx=a[i+4],dy=a[i+5],dz=a[i+6]
  const u=a[p],v=a[p+1],r=a[p+2],s=a[p+3]
  const du=a[p+4],dv=a[p+5],dr=a[p+6],ds=a[p+7]
  // (q,d) = (qP*qL, dP*qL + qP*dL). dL.w ist konstruktiv null.
  const f=w<0?-1:1
  a[i]=f*(s*x+u*w+v*z-r*y)
  a[i+1]=f*(s*y+v*w+r*x-u*z)
  a[i+2]=f*(s*z+r*w+u*y-v*x)
  a[i+3]=f*(s*w-u*x-v*y-r*z)
  a[i+4]=f*(ds*x+du*w+dv*z-dr*y+s*dx+v*dz-r*dy)
  a[i+5]=f*(ds*y+dv*w+dr*x-du*z+s*dy+r*dx-u*dz)
  a[i+6]=f*(ds*z+dr*w+du*y-dv*x+s*dz+u*dy-v*dx)
  a[i+7]=f*(ds*w-du*x-dv*y-dr*z-u*dx-v*dy-r*dz)
 }
}

// Interpoliert beide Quaternionhälften gemeinsam. Gleiche Rotationen können
// in benachbarten Takten unterschiedliche Vorzeichen besitzen.
const wahl841=new URLSearchParams(globalThis.location?.search).getAll('fluss841')
const mess841={modus:wahl841.length===1&&['1','probe'].includes(wahl841[0])?wahl841[0]:'0',
 posen:0,arme:0,gemischt:0,abweichungen:0}
function waehle841(vor,nach,arm){
 if(mess841.modus!=='probe')return mess841.modus==='1'?nach:vor
 const kopie=new Float32Array(424),soll=new Uint32Array(kopie.buffer)
 return function(puffer,offset,folge,beat,faktor,...rest){
   const breite=arm?(rest[2]??424):rest[0]
   if(!(puffer instanceof Float32Array)||![160,424].includes(breite)||offset+breite>puffer.length)
     throw Error('Fluss 841, unerwartete Skelettzeile')
   kopie.set(puffer.subarray(offset,offset+breite))
   vor(kopie,0,folge,beat,faktor,...rest)
   nach(puffer,offset,folge,beat,faktor,...rest)
   const ist=new Uint32Array(puffer.buffer,puffer.byteOffset+offset*4,breite)
   for(let i=0;i<breite;i++)if(ist[i]!==soll[i]){
     mess841.abweichungen++
     throw Error('Fluss 841, andere Pose bei '+(offset+i))
   }
   mess841[arm?'arme':'posen']++
   if(faktor!==1)mess841.gemischt+=(arm?rest[1]-rest[0]:breite)/8
 }
}
const wahl849=new URLSearchParams(globalThis.location?.search).getAll('takt849')
const aktiv849=wahl849.length===1&&wahl849[0]==='1'
function arm207Alt841Takt849(puffer,offset,folge,beat,faktor,von,bis,drei=424){
 const n=folge.length/drei
 let zeit=(beat*15)%n
 if(zeit<0)zeit+=n
 const i=zeit|0,t=zeit-i,u=1-t,grund=faktor===1,rest=1-faktor
 let a=i*drei,b=((i+1)%n)*drei
 const ende=offset+bis;offset+=von;a+=von;b+=von
 if(grund){
 for(let p=offset;p<ende;p+=8,a+=8,b+=8){
  const x=folge[a],y=folge[a+1],z=folge[a+2],w=folge[a+3]
  const bx=folge[b],by=folge[b+1],bz=folge[b+2],bw=folge[b+3]
  const innen=x*bx+y*by+z*bz+w*bw
  const v=innen<0?-t:t
  const X=u*x+v*bx,Y=u*y+v*by,Z=u*z+v*bz,W=u*w+v*bw
  const l=Math.sqrt(Math.max(X*X+Y*Y+Z*Z+W*W,1e-14))
   // Der erste Clip überschreibt die vorige Pose vollständig. Kein
   // unnötiges Lesen alter Werte oder Multiplizieren mit null.
   const f=1/l
   puffer[p]=f*X;puffer[p+1]=f*Y;puffer[p+2]=f*Z;puffer[p+3]=f*W
   puffer[p+4]=f*(u*folge[a+4]+v*folge[b+4]);puffer[p+5]=f*(u*folge[a+5]+v*folge[b+5]);puffer[p+6]=f*(u*folge[a+6]+v*folge[b+6]);puffer[p+7]=f*(u*folge[a+7]+v*folge[b+7])
 }
 return
 }
 for(let p=offset;p<ende;p+=8,a+=8,b+=8){
  const x=folge[a],y=folge[a+1],z=folge[a+2],w=folge[a+3]
  const bx=folge[b],by=folge[b+1],bz=folge[b+2],bw=folge[b+3]
  const innen=x*bx+y*by+z*bz+w*bw
  const v=innen<0?-t:t
  const X=u*x+v*bx,Y=u*y+v*by,Z=u*z+v*bz,W=u*w+v*bw
  const l=Math.sqrt(Math.max(X*X+Y*Y+Z*Z+W*W,1e-14))
   const richtung=puffer[p]*X+puffer[p+1]*Y+puffer[p+2]*Z+puffer[p+3]*W
   const f=(richtung>=0?faktor:-faktor)/l
   puffer[p]=puffer[p]*rest+f*X;puffer[p+1]=puffer[p+1]*rest+f*Y
   puffer[p+2]=puffer[p+2]*rest+f*Z;puffer[p+3]=puffer[p+3]*rest+f*W
   let summe=0
   for(let j=0;j<4;j++)summe+=puffer[p+j]*puffer[p+j]
   const skala=1/Math.sqrt(Math.max(summe,1e-14))
   for(let j=0;j<4;j++)puffer[p+j]*=skala
   puffer[p+4]=Math.fround(puffer[p+4]*rest+f*(u*folge[a+4]+v*folge[b+4]))*skala;puffer[p+5]=Math.fround(puffer[p+5]*rest+f*(u*folge[a+5]+v*folge[b+5]))*skala;puffer[p+6]=Math.fround(puffer[p+6]*rest+f*(u*folge[a+6]+v*folge[b+6]))*skala;puffer[p+7]=Math.fround(puffer[p+7]*rest+f*(u*folge[a+7]+v*folge[b+7]))*skala
 }
}
function arm207Alt841Basis849(puffer,offset,folge,beat,faktor,von,bis,drei=424){
 const n=folge.length/drei
 let zeit=(beat*15)%n
 if(zeit<0)zeit+=n
 const i=zeit|0,t=zeit-i,u=1-t,grund=faktor===1,rest=1-faktor
 let a=i*drei,b=((i+1)%n)*drei
 const ende=offset+bis;offset+=von;a+=von;b+=von
 for(let p=offset;p<ende;p+=8,a+=8,b+=8){
  const x=folge[a],y=folge[a+1],z=folge[a+2],w=folge[a+3]
  const innen=x*folge[b]+y*folge[b+1]+z*folge[b+2]+w*folge[b+3]
  const v=innen<0?-t:t
  const X=u*x+v*folge[b],Y=u*y+v*folge[b+1],Z=u*z+v*folge[b+2],W=u*w+v*folge[b+3]
  const l=Math.sqrt(Math.max(X*X+Y*Y+Z*Z+W*W,1e-14))
  if(grund){
   // Der erste Clip überschreibt die vorige Pose vollständig. Kein
   // unnötiges Lesen alter Werte oder Multiplizieren mit null.
   const f=1/l
   puffer[p]=f*X;puffer[p+1]=f*Y;puffer[p+2]=f*Z;puffer[p+3]=f*W
   for(let j=4;j<8;j++)puffer[p+j]=f*(u*folge[a+j]+v*folge[b+j])
  }else{
   const richtung=puffer[p]*X+puffer[p+1]*Y+puffer[p+2]*Z+puffer[p+3]*W
   const f=(richtung>=0?faktor:-faktor)/l
   puffer[p]=puffer[p]*rest+f*X;puffer[p+1]=puffer[p+1]*rest+f*Y
   puffer[p+2]=puffer[p+2]*rest+f*Z;puffer[p+3]=puffer[p+3]*rest+f*W
   let summe=0
   for(let j=0;j<4;j++)summe+=puffer[p+j]*puffer[p+j]
   const skala=1/Math.sqrt(Math.max(summe,1e-14))
   for(let j=0;j<4;j++)puffer[p+j]*=skala
   for(let j=4;j<8;j++)puffer[p+j]=Math.fround(puffer[p+j]*rest+f*(u*folge[a+j]+v*folge[b+j]))*skala
  }
 }
}
const arm207Alt841=aktiv849?arm207Alt841Takt849:arm207Alt841Basis849
function arm207Neu841Takt849(puffer,offset,folge,beat,faktor,von,bis,drei=424){
 const n=folge.length/drei
 let zeit=(beat*15)%n
 if(zeit<0)zeit+=n
 const i=zeit|0,t=zeit-i,u=1-t,grund=faktor===1,rest=1-faktor
 let a=i*drei,b=((i+1)%n)*drei
 const ende=offset+bis;offset+=von;a+=von;b+=von
 if(grund){
 for(let p=offset;p<ende;p+=8,a+=8,b+=8){
  const x=folge[a],y=folge[a+1],z=folge[a+2],w=folge[a+3]
  const bx=folge[b],by=folge[b+1],bz=folge[b+2],bw=folge[b+3]
  const innen=x*bx+y*by+z*bz+w*bw
  const v=innen<0?-t:t
  const X=u*x+v*bx,Y=u*y+v*by,Z=u*z+v*bz,W=u*w+v*bw
  const l=Math.sqrt(Math.max(X*X+Y*Y+Z*Z+W*W,1e-14))
   // Der erste Clip überschreibt die vorige Pose vollständig. Kein
   // unnötiges Lesen alter Werte oder Multiplizieren mit null.
   const f=1/l
   puffer[p]=f*X;puffer[p+1]=f*Y;puffer[p+2]=f*Z;puffer[p+3]=f*W
   puffer[p+4]=f*(u*folge[a+4]+v*folge[b+4]);puffer[p+5]=f*(u*folge[a+5]+v*folge[b+5]);puffer[p+6]=f*(u*folge[a+6]+v*folge[b+6]);puffer[p+7]=f*(u*folge[a+7]+v*folge[b+7])
 }
 return
 }
 for(let p=offset;p<ende;p+=8,a+=8,b+=8){
  const x=folge[a],y=folge[a+1],z=folge[a+2],w=folge[a+3]
  const bx=folge[b],by=folge[b+1],bz=folge[b+2],bw=folge[b+3]
  const innen=x*bx+y*by+z*bz+w*bw
  const v=innen<0?-t:t
  const X=u*x+v*bx,Y=u*y+v*by,Z=u*z+v*bz,W=u*w+v*bw
  const l=Math.sqrt(Math.max(X*X+Y*Y+Z*Z+W*W,1e-14))
   const richtung=puffer[p]*X+puffer[p+1]*Y+puffer[p+2]*Z+puffer[p+3]*W
   const f=(richtung>=0?faktor:-faktor)/l
   const qx=Math.fround(puffer[p]*rest+f*X),qy=Math.fround(puffer[p+1]*rest+f*Y)
   const qz=Math.fround(puffer[p+2]*rest+f*Z),qw=Math.fround(puffer[p+3]*rest+f*W)
   const summe=qx*qx+qy*qy+qz*qz+qw*qw
   const skala=1/Math.sqrt(Math.max(summe,1e-14))
   puffer[p]=qx*skala;puffer[p+1]=qy*skala
   puffer[p+2]=qz*skala;puffer[p+3]=qw*skala
   puffer[p+4]=Math.fround(puffer[p+4]*rest+f*(u*folge[a+4]+v*folge[b+4]))*skala;puffer[p+5]=Math.fround(puffer[p+5]*rest+f*(u*folge[a+5]+v*folge[b+5]))*skala;puffer[p+6]=Math.fround(puffer[p+6]*rest+f*(u*folge[a+6]+v*folge[b+6]))*skala;puffer[p+7]=Math.fround(puffer[p+7]*rest+f*(u*folge[a+7]+v*folge[b+7]))*skala
 }
}
function arm207Neu841Basis849(puffer,offset,folge,beat,faktor,von,bis,drei=424){
 const n=folge.length/drei
 let zeit=(beat*15)%n
 if(zeit<0)zeit+=n
 const i=zeit|0,t=zeit-i,u=1-t,grund=faktor===1,rest=1-faktor
 let a=i*drei,b=((i+1)%n)*drei
 const ende=offset+bis;offset+=von;a+=von;b+=von
 for(let p=offset;p<ende;p+=8,a+=8,b+=8){
  const x=folge[a],y=folge[a+1],z=folge[a+2],w=folge[a+3]
  const innen=x*folge[b]+y*folge[b+1]+z*folge[b+2]+w*folge[b+3]
  const v=innen<0?-t:t
  const X=u*x+v*folge[b],Y=u*y+v*folge[b+1],Z=u*z+v*folge[b+2],W=u*w+v*folge[b+3]
  const l=Math.sqrt(Math.max(X*X+Y*Y+Z*Z+W*W,1e-14))
  if(grund){
   // Der erste Clip überschreibt die vorige Pose vollständig. Kein
   // unnötiges Lesen alter Werte oder Multiplizieren mit null.
   const f=1/l
   puffer[p]=f*X;puffer[p+1]=f*Y;puffer[p+2]=f*Z;puffer[p+3]=f*W
   for(let j=4;j<8;j++)puffer[p+j]=f*(u*folge[a+j]+v*folge[b+j])
  }else{
   const richtung=puffer[p]*X+puffer[p+1]*Y+puffer[p+2]*Z+puffer[p+3]*W
   const f=(richtung>=0?faktor:-faktor)/l
   const qx=Math.fround(puffer[p]*rest+f*X),qy=Math.fround(puffer[p+1]*rest+f*Y)
   const qz=Math.fround(puffer[p+2]*rest+f*Z),qw=Math.fround(puffer[p+3]*rest+f*W)
   const summe=qx*qx+qy*qy+qz*qz+qw*qw
   const skala=1/Math.sqrt(Math.max(summe,1e-14))
   puffer[p]=qx*skala;puffer[p+1]=qy*skala
   puffer[p+2]=qz*skala;puffer[p+3]=qw*skala
   for(let j=4;j<8;j++)puffer[p+j]=Math.fround(puffer[p+j]*rest+f*(u*folge[a+j]+v*folge[b+j]))*skala
  }
 }
}
const arm207Neu841=aktiv849?arm207Neu841Takt849:arm207Neu841Basis849
const arm207=waehle841(arm207Alt841,arm207Neu841,true)
function poseAlt841Takt849(puffer,offset,folge,beat,faktor,drei){
 const n=folge.length/drei
 let zeit=(beat*15)%n
 if(zeit<0)zeit+=n
 const i=zeit|0,t=zeit-i,u=1-t,grund=faktor===1,rest=1-faktor
 let a=i*drei,b=((i+1)%n)*drei
 const ende=offset+drei
 if(grund){
 for(let p=offset;p<ende;p+=8,a+=8,b+=8){
  const x=folge[a],y=folge[a+1],z=folge[a+2],w=folge[a+3]
  const bx=folge[b],by=folge[b+1],bz=folge[b+2],bw=folge[b+3]
  const innen=x*bx+y*by+z*bz+w*bw
  const v=innen<0?-t:t
  const X=u*x+v*bx,Y=u*y+v*by,Z=u*z+v*bz,W=u*w+v*bw
  const l=Math.sqrt(Math.max(X*X+Y*Y+Z*Z+W*W,1e-14))
   // Der erste Clip überschreibt die vorige Pose vollständig. Kein
   // unnötiges Lesen alter Werte oder Multiplizieren mit null.
   const f=1/l
   puffer[p]=f*X;puffer[p+1]=f*Y;puffer[p+2]=f*Z;puffer[p+3]=f*W
   puffer[p+4]=f*(u*folge[a+4]+v*folge[b+4]);puffer[p+5]=f*(u*folge[a+5]+v*folge[b+5]);puffer[p+6]=f*(u*folge[a+6]+v*folge[b+6]);puffer[p+7]=f*(u*folge[a+7]+v*folge[b+7])
 }
 return
 }
 for(let p=offset;p<ende;p+=8,a+=8,b+=8){
  const x=folge[a],y=folge[a+1],z=folge[a+2],w=folge[a+3]
  const bx=folge[b],by=folge[b+1],bz=folge[b+2],bw=folge[b+3]
  const innen=x*bx+y*by+z*bz+w*bw
  const v=innen<0?-t:t
  const X=u*x+v*bx,Y=u*y+v*by,Z=u*z+v*bz,W=u*w+v*bw
  const l=Math.sqrt(Math.max(X*X+Y*Y+Z*Z+W*W,1e-14))
   const richtung=puffer[p]*X+puffer[p+1]*Y+puffer[p+2]*Z+puffer[p+3]*W
   const f=(richtung>=0?faktor:-faktor)/l
   puffer[p]=puffer[p]*rest+f*X;puffer[p+1]=puffer[p+1]*rest+f*Y
   puffer[p+2]=puffer[p+2]*rest+f*Z;puffer[p+3]=puffer[p+3]*rest+f*W
   let summe=0
   for(let j=0;j<4;j++)summe+=puffer[p+j]*puffer[p+j]
   const skala=1/Math.sqrt(Math.max(summe,1e-14))
   for(let j=0;j<4;j++)puffer[p+j]*=skala
   puffer[p+4]=Math.fround(puffer[p+4]*rest+f*(u*folge[a+4]+v*folge[b+4]))*skala;puffer[p+5]=Math.fround(puffer[p+5]*rest+f*(u*folge[a+5]+v*folge[b+5]))*skala;puffer[p+6]=Math.fround(puffer[p+6]*rest+f*(u*folge[a+6]+v*folge[b+6]))*skala;puffer[p+7]=Math.fround(puffer[p+7]*rest+f*(u*folge[a+7]+v*folge[b+7]))*skala
 }
}
function poseAlt841Basis849(puffer,offset,folge,beat,faktor,drei){
 const n=folge.length/drei
 let zeit=(beat*15)%n
 if(zeit<0)zeit+=n
 const i=zeit|0,t=zeit-i,u=1-t,grund=faktor===1,rest=1-faktor
 let a=i*drei,b=((i+1)%n)*drei
 const ende=offset+drei
 for(let p=offset;p<ende;p+=8,a+=8,b+=8){
  const x=folge[a],y=folge[a+1],z=folge[a+2],w=folge[a+3]
  const innen=x*folge[b]+y*folge[b+1]+z*folge[b+2]+w*folge[b+3]
  const v=innen<0?-t:t
  const X=u*x+v*folge[b],Y=u*y+v*folge[b+1],Z=u*z+v*folge[b+2],W=u*w+v*folge[b+3]
  const l=Math.sqrt(Math.max(X*X+Y*Y+Z*Z+W*W,1e-14))
  if(grund){
   // Der erste Clip überschreibt die vorige Pose vollständig. Kein
   // unnötiges Lesen alter Werte oder Multiplizieren mit null.
   const f=1/l
   puffer[p]=f*X;puffer[p+1]=f*Y;puffer[p+2]=f*Z;puffer[p+3]=f*W
   for(let j=4;j<8;j++)puffer[p+j]=f*(u*folge[a+j]+v*folge[b+j])
  }else{
   const richtung=puffer[p]*X+puffer[p+1]*Y+puffer[p+2]*Z+puffer[p+3]*W
   const f=(richtung>=0?faktor:-faktor)/l
   puffer[p]=puffer[p]*rest+f*X;puffer[p+1]=puffer[p+1]*rest+f*Y
   puffer[p+2]=puffer[p+2]*rest+f*Z;puffer[p+3]=puffer[p+3]*rest+f*W
   let summe=0
   for(let j=0;j<4;j++)summe+=puffer[p+j]*puffer[p+j]
   const skala=1/Math.sqrt(Math.max(summe,1e-14))
   for(let j=0;j<4;j++)puffer[p+j]*=skala
   for(let j=4;j<8;j++)puffer[p+j]=Math.fround(puffer[p+j]*rest+f*(u*folge[a+j]+v*folge[b+j]))*skala
  }
 }
}
const poseAlt841=aktiv849?poseAlt841Takt849:poseAlt841Basis849
function poseNeu841Takt849(puffer,offset,folge,beat,faktor,drei){
 const n=folge.length/drei
 let zeit=(beat*15)%n
 if(zeit<0)zeit+=n
 const i=zeit|0,t=zeit-i,u=1-t,grund=faktor===1,rest=1-faktor
 let a=i*drei,b=((i+1)%n)*drei
 const ende=offset+drei
 if(grund){
 for(let p=offset;p<ende;p+=8,a+=8,b+=8){
  const x=folge[a],y=folge[a+1],z=folge[a+2],w=folge[a+3]
  const bx=folge[b],by=folge[b+1],bz=folge[b+2],bw=folge[b+3]
  const innen=x*bx+y*by+z*bz+w*bw
  const v=innen<0?-t:t
  const X=u*x+v*bx,Y=u*y+v*by,Z=u*z+v*bz,W=u*w+v*bw
  const l=Math.sqrt(Math.max(X*X+Y*Y+Z*Z+W*W,1e-14))
   // Der erste Clip überschreibt die vorige Pose vollständig. Kein
   // unnötiges Lesen alter Werte oder Multiplizieren mit null.
   const f=1/l
   puffer[p]=f*X;puffer[p+1]=f*Y;puffer[p+2]=f*Z;puffer[p+3]=f*W
   puffer[p+4]=f*(u*folge[a+4]+v*folge[b+4]);puffer[p+5]=f*(u*folge[a+5]+v*folge[b+5]);puffer[p+6]=f*(u*folge[a+6]+v*folge[b+6]);puffer[p+7]=f*(u*folge[a+7]+v*folge[b+7])
 }
 return
 }
 for(let p=offset;p<ende;p+=8,a+=8,b+=8){
  const x=folge[a],y=folge[a+1],z=folge[a+2],w=folge[a+3]
  const bx=folge[b],by=folge[b+1],bz=folge[b+2],bw=folge[b+3]
  const innen=x*bx+y*by+z*bz+w*bw
  const v=innen<0?-t:t
  const X=u*x+v*bx,Y=u*y+v*by,Z=u*z+v*bz,W=u*w+v*bw
  const l=Math.sqrt(Math.max(X*X+Y*Y+Z*Z+W*W,1e-14))
   const richtung=puffer[p]*X+puffer[p+1]*Y+puffer[p+2]*Z+puffer[p+3]*W
   const f=(richtung>=0?faktor:-faktor)/l
   const qx=Math.fround(puffer[p]*rest+f*X),qy=Math.fround(puffer[p+1]*rest+f*Y)
   const qz=Math.fround(puffer[p+2]*rest+f*Z),qw=Math.fround(puffer[p+3]*rest+f*W)
   const summe=qx*qx+qy*qy+qz*qz+qw*qw
   const skala=1/Math.sqrt(Math.max(summe,1e-14))
   puffer[p]=qx*skala;puffer[p+1]=qy*skala
   puffer[p+2]=qz*skala;puffer[p+3]=qw*skala
   puffer[p+4]=Math.fround(puffer[p+4]*rest+f*(u*folge[a+4]+v*folge[b+4]))*skala;puffer[p+5]=Math.fround(puffer[p+5]*rest+f*(u*folge[a+5]+v*folge[b+5]))*skala;puffer[p+6]=Math.fround(puffer[p+6]*rest+f*(u*folge[a+6]+v*folge[b+6]))*skala;puffer[p+7]=Math.fround(puffer[p+7]*rest+f*(u*folge[a+7]+v*folge[b+7]))*skala
 }
}
function poseNeu841Basis849(puffer,offset,folge,beat,faktor,drei){
 const n=folge.length/drei
 let zeit=(beat*15)%n
 if(zeit<0)zeit+=n
 const i=zeit|0,t=zeit-i,u=1-t,grund=faktor===1,rest=1-faktor
 let a=i*drei,b=((i+1)%n)*drei
 const ende=offset+drei
 for(let p=offset;p<ende;p+=8,a+=8,b+=8){
  const x=folge[a],y=folge[a+1],z=folge[a+2],w=folge[a+3]
  const innen=x*folge[b]+y*folge[b+1]+z*folge[b+2]+w*folge[b+3]
  const v=innen<0?-t:t
  const X=u*x+v*folge[b],Y=u*y+v*folge[b+1],Z=u*z+v*folge[b+2],W=u*w+v*folge[b+3]
  const l=Math.sqrt(Math.max(X*X+Y*Y+Z*Z+W*W,1e-14))
  if(grund){
   // Der erste Clip überschreibt die vorige Pose vollständig. Kein
   // unnötiges Lesen alter Werte oder Multiplizieren mit null.
   const f=1/l
   puffer[p]=f*X;puffer[p+1]=f*Y;puffer[p+2]=f*Z;puffer[p+3]=f*W
   for(let j=4;j<8;j++)puffer[p+j]=f*(u*folge[a+j]+v*folge[b+j])
  }else{
   const richtung=puffer[p]*X+puffer[p+1]*Y+puffer[p+2]*Z+puffer[p+3]*W
   const f=(richtung>=0?faktor:-faktor)/l
   const qx=Math.fround(puffer[p]*rest+f*X),qy=Math.fround(puffer[p+1]*rest+f*Y)
   const qz=Math.fround(puffer[p+2]*rest+f*Z),qw=Math.fround(puffer[p+3]*rest+f*W)
   const summe=qx*qx+qy*qy+qz*qz+qw*qw
   const skala=1/Math.sqrt(Math.max(summe,1e-14))
   puffer[p]=qx*skala;puffer[p+1]=qy*skala
   puffer[p+2]=qz*skala;puffer[p+3]=qw*skala
   for(let j=4;j<8;j++)puffer[p+j]=Math.fround(puffer[p+j]*rest+f*(u*folge[a+j]+v*folge[b+j]))*skala
  }
 }
}
const poseNeu841=aktiv849?poseNeu841Takt849:poseNeu841Basis849
const pose=waehle841(poseAlt841,poseNeu841,false)
function fuss(a,b,p,ort,aus,c=Math.cos(p.dreh),s=Math.sin(p.dreh)){
 const x=ort[1],y=ort[2],z=ort[3]
 const o=b+8*ort[0],qx=a[o],qy=a[o+1],qz=a[o+2],qw=a[o+3],dx=a[o+4],dy=a[o+5],dz=a[o+6],dw=a[o+7]
 const tx=qy*z-qz*y+qw*x,ty=qz*x-qx*z+qw*y,tz=qx*y-qy*x+qw*z
 const X=x+2*(qy*tz-qz*ty+qw*dx-dw*qx+qy*dz-qz*dy),Y=y+2*(qz*tx-qx*tz+qw*dy-dw*qy+qz*dx-qx*dz)
 const Z=z+2*(qx*ty-qy*tx+qw*dz-dw*qz+qx*dy-qy*dx)
 aus[0]=p.x+p.grosse*(X*c-Y*s);aus[1]=p.y+p.grosse*(X*s+Y*c);aus[2]=p.z+p.grosse*Z
}

// Für die Szenenregie dieselben Gesten direkt an den Knochen der Modelle
// messen. Augenmitte, Schultern und Fingerspitzen im unverformten Netz.
// Nur Figuren mit einer Rolle benötigen diese Messung, jeweils einmal.
function profile(m){
 if(m.profile)return m.profile
 const at=m.attribute,x=at.position.array,k=at.aKnochen.array,w=at.aGewicht.array,art=at.aMaterial.array
 const kopf=[m.meta.kopf,0,0,0],punkte=[]
 let n=0
 for(let i=0;i<art.length;i++){
  if(art[i]===1){
   for(let j=0;j<3;j++)kopf[j+1]+=x[i*3+j]
   n++
   continue
  }
  if(w[4*i]<120)continue
  const b=k[4*i], hand=b>=8&&b<=23||b>=27&&b<=42
  if(!hand&&b!==6&&b!==25)continue
  const a=punkte[b]
  if(!a||Math.abs(x[3*i])*(hand?1:-1)>Math.abs(a[1])*(hand?1:-1))
   punkte[b]=[b,x[3*i],x[3*i+1],x[3*i+2]]
 }
 if(!n||!punkte[6]||!punkte[25])throw Error('Kopf oder Schultern fehlen '+m.meta.id)
 for(let j=1;j<4;j++)kopf[j]/=n
 const profil={},ort={x:0,y:0,z:0,grosse:1,dreh:0},v=[0,0,0]
 for(const name in m.clips){
  const clip=m.clips[name],bilder=clip.length/drei
  const c=profil[name]={name:m.meta.id,tanz:name,bilder,schlaege:bilder/15,jeSchlag:15,kopf:[],hoch:new Float32Array(bilder),umriss:[]}
  for(let i=0;i<bilder;i++){
   const o=i*drei
   fuss(clip,o,ort,kopf,v)
   const a=[v[0],v[2],0,0],u=[0,0,0,0]
   fuss(clip,o,ort,punkte[6],v);a[2]=v[2]
   fuss(clip,o,ort,punkte[25],v);a[3]=v[2]
   for(let b=8;b<=42;b++){
    if(b===25||!punkte[b])continue
    fuss(clip,o,ort,punkte[b],v)
    const j=b<24?0:2
    if(v[2]>u[j+1]){u[j]=v[0];u[j+1]=v[2]}
   }
   if(Math.max(u[1],u[3])>a[1]+.16)c.arm=true
   c.kopf.push(a);c.umriss.push(u);c.hoch[i]=Math.max(a[1],u[1],u[3])
  }
 }
 return m.profile=profil
}
function abstand(a,t,v,b,s,w){
 const i=mod(Math.round(t*15),a.bilder),j=mod(Math.round(s*15),b.bilder)
 const p=a.kopf[i],q=b.kopf[j],r=a.kopf[(i+2)%a.bilder],u=b.kopf[(j+2)%b.bilder]
 const l=a.umriss[i],h=b.umriss[j]
 return Math.hypot(p[0]-q[0],p[1]-q[1])/.18+
  Math.hypot((r[0]-p[0])*v-(u[0]-q[0])*w,(r[1]-p[1])*v-(u[1]-q[1])*w)/.13+
  Math.hypot(p[2]-q[2],p[3]-q[3])/.36+
  Math.hypot(l[0]-h[0],l[1]-h[1],l[2]-h[2],l[3]-h[3])/1.35
}

// Jeder Platz hat eine Bühnenidentität. Die Regie benutzt ihre bisherige
// Namensliste und ihre Sichtprüfungen, die Pose stammt aus dem laufenden Rig.
function besetze(F,p,m){
 p.auf=p.visible===false?0:limit(p.alpha??1)
 p.tiefe=p.y
 p.blick=0
 p.farbe=[1,1,1]
 const M=F.M,beginn=M.posen.length
 const person=p.rolle??(F.d.id==='kisskat'&&F.vera==='kisskat'&&p.figur==='platin'?'bogen16a':puppe[p.id]??p.id)
 if(!p.zusatz207)for(const blick of ['frei','seite','pult'])M.posen.push({person,art:'tanz',miene:true,blick})
 const platz=p.platz={x:p.x,tiefe:p.y,oben:p.oben,figur:person,film:!!p.figur,auf:p.auf,pose:beginn,
  je:{schaut:{seite:[beginn+1],pult:[beginn+2]}}}
 if(!p.zusatz207)M.leute.push(platz)
 if(!p.figur)return
 const U={platz:{value:new T.Vector4(p.x,p.z,-p.y,0)}}
 for(const name of lampe)U[name]={value:new T.Vector3()}
 const g=p.rolle3d={m:platz,figur:p.figur,x:p.x,tiefe:p.y,nr:p.nummer,kehr:1,mass:p.grosse,wer:{puppe:person},
  K:{flaeche:{visible:p.auf>0},U},f:{name:p.id,tanz:profile(m)},tanz:'groove',tempo:1,ort:p.phase,hops:0,
  plan:null,lang:0,zeit:p.phase,anteil:0,versatz:0,mischung:0}
 F.T.push(g)
}
function lichtfarbe(F,p,z,beleuchtung){
 const g=p.rolle3d,U=g.K.U,v=p.farbe
 beleuchtung.sonden(p,U)
 v[0]=v[1]=v[2]=1
 if(F.torlicht){
  let x=0,y=0,b=0
  for(const name of lampe){
   const f=U[name].value;x+=f.x;y+=f.y;b+=f.z
  }
  F.torlicht(g,U)
  let r=0,a=0,c=0
  for(const name of lampe){
   const f=U[name].value;r+=f.x;a+=f.y;c+=f.z
  }
  v[0]=limit((r+.01)/(x+.01),.45,1.9)
  v[1]=limit((a+.01)/(y+.01),.45,1.9)
  v[2]=limit((c+.01)/(b+.01),.45,1.9)
 }
 const saum=F.ankunftsLicht
 if(saum?.figur===g&&!z.kante&&!z.schlaglicht)
  for(let i=0;i<3;i++)v[i]*=1+limit(saum.kraft)*.55*(limit(saum.farbe[i],0,2.4)-1)
}
function regie(F,z,s,ds){
 let neu=z.moment??'groove'
 const sprung=ds<0||ds>=.5
 if(sprung){F.feiern.length=0;F.alsDrop=null}
 if(neu!=='rollen')F.alsDrop=null
 else if(!sprung&&F.vorEigen&&F.moment==='groove')F.alsDrop=s+32
 if(F.alsDrop>s)neu='drop'
 if(sprung||F.moment!==neu)F.ab=s
 F.schlag=s;F.moment=neu
 F.vorEigen=!!(F.hoert&&neu==='groove'&&z.bisEigen>-.5&&z.bisEigen<=32&&(F.vorEigen||z.bisEigen<=17))
 F.blitzTanz=!!(z.sanft===false&&z.blitzTanz)
 F.gipfelKommt=!!z.gipfel||!!(F.gipfelKommt&&(neu==='drop'||neu==='halt'))
 for(let i=F.feiern.length-1;i>=0;i--){
  const q=F.feiern[i]
  if(q.bis<=s||q.ab>s+64)F.feiern.splice(i,1)
 }
 if(!sprung&&(F.sauber!==z.sauber&&z.sauber!=null||neu==='uebergang'&&F.ab===s)&&
    !(F.d.id==='kisskat'&&F.vera==='kisskat')&&!F.feiern.length&&!F.szenenTempo&&!F.wiedersehen&&!F.dachHand){
  const bereit=F.T.filter(g=>g.m.auf>.5)
  const mina=bereit.find(g=>g.figur==='pink'),karo=bereit.find(g=>g.figur==='glanz')
  if(F.eigeneBoxen&&F.d.id==='barn'&&!F.gemeinsam&&mina&&karo&&neu!=='uebergang'){
   F.gemeinsam=true
   F.feiern.push({nr:mina.nr,ab:s,bis:s+8},{nr:karo.nr,ab:s+4,bis:s+12})
  }else if(bereit.length){
   const ab=s+Number(neu==='uebergang')
   const gast=F.antworten===0&&mina?mina:bereit[F.antworten%bereit.length]
   F.antworten++
   F.feiern.push({nr:gast.nr,ab,bis:ab+8})
  }
 }
 F.sauber=z.sauber
 if(sprung)F.worte.clear()
 if(z.wirkung?.entries)for(const [name,w] of z.wirkung){
  if(!(s>=w?.schlag&&s<w.schlag+2)||F.worte.get(name)===w.schlag)continue
  if(!w.wer&&name!=='haende'&&name!=='huepfen')continue
  F.worte.set(name,w.schlag)
  let auswahl=F.T.filter(g=>g.m.auf>.5&&(!w.wer||g.wer.puppe===w.wer))
  if(name==='haende'&&!w.wer)auswahl.sort((a,b)=>Number(b.f.tanz.drop.arm)-Number(a.f.tanz.drop.arm))
  for(let i=0;i<Math.min(3,Math.ceil(auswahl.length/2));i++){
   const nr=auswahl[i].nr,ab=s+.7*i
   F.feiern.push({nr,ab,bis:ab+8,wort:name})
  }
 }
}
const frei916=new URLSearchParams(globalThis.location?.search).getAll('ausstieg916').join(',')==='1'
const gast916=new WeakMap(),plaene916={"barn_1v5nwkm":["locke","glanz","pink","blaumann"],"elise-indoor_1mf08f3":["pink","zopf","grosser"],"elise-yard_nf96oo":["muetze","grosser","pink","zopf"],"housegarden_7ddx4k":["pink","zopf","grosser","muetze"],"berghall_12kab39":["platin","tinte","pink","zopf"]}
function abklingen916(F,g,z,ds,dt,gross,ziel,halten){
 const sicher=dt>=0&&dt<.5&&Math.abs(ds-dt)<1e-6&&
   !halten&&!g.anteil&&!F.blitzTanz&&!F.wiedersehen&&!F.dachHand&&!F.szenenTempo&&
   !z.ruht&&!z.vier&&!z.tanz260&&!z.handschluss&&!z.wasserruhe&&!z.getragen&&z.bogen!=='handruhe'
 if(gross){
  g.vor916=sicher&&(F.moment==='drop'||F.moment==='rollen')
  g.ab916=null
  return dt
 }
 if(g.vor916){
  g.vor916=false
  if(F.moment==='uebergang'||F.moment==='klein'||F.moment==='groove'){
   g.ab916=F.ab
   g.weg916=0
  }
 }
 if(g.ab916==null)return dt
 // Der erste Schritt endet auf F.ab. Auch bei ungleichmäßiger
 // Bildrate zählt das tatsächlich gezeichnete Intervall genau einmal.
 const x=g.weg916
 if(!sicher||ziel!==0||g.ab916!==F.ab||!(x>=0&&x<1)){
  g.ab916=null
  return dt
 }
 // weich entspricht Salt smooth(0,1,x). Die Intervalle addieren sich
 // ab dem ersten vollen Schlag exakt wieder zur ursprünglichen Dauer.
 const y=x+dt
 g.weg916=y
 return y*weich(y)-x*weich(x)
}
function rolle(F,p,z,ds,t,schritt){
 const g=p.rolle3d,s=F.schlag
 const sprung=ds<0||ds>=.5||schritt<0||schritt>=.5
 let feier=0
 for(const q of F.feiern)if(q.nr===g.nr&&s>=q.ab)
  feier=Math.max(feier,weich((s-q.ab)*2)*weich((q.bis-s)*1.25))
 if(sprung){
  g.zeit=t+p.phase;g.tempo=1;g.anteil=0;g.plan=null;g.mischung=0;g.lang=0
 }else{
  let tempo=1
  if(!feier&&!F.blitzTanz&&F.szenenTempo)
   tempo=limit(F.szenenTempo(g,1,F.moment,s-F.ab),0,1.5)
  // Nach dem Lauschen die nächstliegende Eins weich wiederfinden.
  if(tempo===1){
   const e=t-schritt+p.phase-g.zeit
   tempo+=limit(e-Math.round(e),-.13,.13)
  }
  g.tempo+=(tempo-g.tempo)*(1-Math.exp(-schritt*6))
  g.zeit+=schritt*g.tempo
 }
 let halten=false
 if(!sprung&&!feier&&!F.blitzTanz){
  if(g.figur==='zopf'&&F.dachHand)halten=F.dachHand(g,s,ds,g.tanz,1,F.moment,abstand)
  if(g.figur==='pink'&&F.wiedersehen)halten=F.wiedersehen(g,z,ds,g.tanz,abstand)
 }
 if(halten&&g.plan){g.versatz=g.plan.versatz;g.plan=null}
 g.anteil=limit(g.anteil+(halten?2.55:-1.55)*Math.max(0,schritt))
 // Während der ruhigen Szenen bleibt der messbare Groove der Vorderleute
 // unvermischt. Im Drop wechseln sie einzeln und zeitversetzt die Bewegung.
 const gross=F.moment==='drop'||F.moment==='aufbau'||F.moment==='rollen'
 const ziel=limit(Math.max(feier,p.antwort,gross?p.drop:0))
 const weg916=frei916&&gast916.get(p)===p.id?abklingen916(F,g,z,ds,schritt,gross,ziel,halten):schritt
 g.mischung=sprung?ziel:g.mischung+(ziel-g.mischung)*(1-Math.exp(-weg916*6))
 // Lange Schleifen erst nach dem ersten Szenenbogen. Der Blick im
 // House Garden benötigt ausdrücklich die acht Schläge von pink_groove.
 if(g.f.tanz.lang&&!(g.figur==='pink'&&F.d.id==='housegarden')){
  const teil=mod(g.zeit,48)
  const ziel=weich(Math.min(teil,16-teil)/1.3)*weich((s-F.ab-30)/2)
  if(sprung)g.lang=0
  else if((!F.szenenTempo||F.szenenTempo.nr1302&&F.szenenTempo.nr1302!==g.nr)&&!halten)g.lang+=limit(ziel-g.lang,-schritt,schritt)
 }
 g.tanz=halten||g.mischung>=.5?'drop':g.lang>.5?'lang':'groove'
 g.ort=halten?s+g.versatz:g.zeit
 g.schnitt=s+g.versatz
}
function modus853(suche){
 const q=new URLSearchParams(suche)
 if(q.has('fluss841')||q.has('takt849'))return 'einzel'
 const v=q.getAll('rahmen853')
 if(v.length===0)return 'auto'
 return v.length===1&&['1','probe'].includes(v[0])?v[0]:'0'
}
function aktiv853(modus,raum,personen){
 if(modus==='1'||modus==='probe')return true
 if(modus!=='auto'||(personen.length!==88&&!personen[88]?.reihe2946)||!(raum==='rombus'||raum==='berghall'))return false
 for(let i=0;i<88;i++)if(!(personen[i].auf>0))return false
 return true
}
function vergleich853(info,buffer,b,m,p,beat,cos,sin){
 // Nur im expliziten Prüflauf. Der Originalpfad erhält dieselben
 // Eingabebits und eigene Zielwerte für Füße und Skelett.
 const ref=buffer.slice(b,b+424),kopie=Object.create(p)
 kopie.fuesse=[[0,0,0],[0,0,0]]
 tanzen(buffer,b,m,p,beat,cos,sin,poseNeu841Takt849,arm207Neu841Takt849)
 tanzen(ref,0,m,kopie,beat,cos,sin,poseAlt841Basis849,arm207Alt841Basis849)
 const x=new Uint32Array(ref.buffer),y=new Uint32Array(buffer.buffer,buffer.byteOffset+4*b,424)
 const fehler=ort=>{
   info.fehler++
   throw Error('Rahmen 853, abweichender '+ort+' bei Platz '+p.nummer+' und Schlag '+beat)
 }
 for(let i=0;i<424;i++)if(x[i]!==y[i]||!Number.isFinite(ref[i]))fehler('Pufferwert '+i)
 for(let i=0;i<2;i++)for(let j=0;j<3;j++)
   if(!Number.isFinite(kopie.fuesse[i][j])||!Object.is(kopie.fuesse[i][j],p.fuesse[i][j]))fehler('Fußwert '+i+'/'+j)
 info.geprueft++
 if(p.tanz207)info.duo++
}
function tanzen(a,b,m,p,beat,cos,sin,pose,arm207){
 const leise=p.leise,drei=leise?wenig:53*8,g=p.rolle3d
 const k=p.tanz207
 const auto473=k?1-.67*(p.ruhe473??0):1
 if(k&&!g&&!leise){
  pose(a,b,m.clips.groove,k.t,1,drei)
  if(k.l>.001)arm207(a,b,m.clips.drop,k.arm,k.l*auto473,5*8,24*8)
  if(k.r>.001)arm207(a,b,m.clips.drop,k.arm,k.r*auto473,24*8,43*8)
 }else{
 const t=g?g.zeit:beat*p.tempo*(leise&&!p.vorn2946&&p.nummer%3!==1?.5:1)+(p.beginn883??p.phase)
 let lang269=0
 if(!g&&m.clips.lang){
   const teil=mod(t+16,32)
   lang269=weich(Math.min(teil,16-teil)/1.2)
 }
 if(leise||lang269!==1)pose(a,b,m.clips.groove,t,1,drei)
 if(g?.lang>.001)pose(a,b,m.clips.lang,t,g.lang,drei)
 if(lang269>.001)pose(a,b,m.clips.lang,t,lang269,drei)
 const drop=g?g.mischung:limit(p.drop+(1-p.drop)*p.antwort)
 const anteil=leise?limit((drop-.28)*1.32)*(p.nummer%3===1?.92:.34):drop
 if(anteil>.001)pose(a,b,m.clips.drop,t,anteil,drei)
 if(g?.anteil>0)pose(a,b,m.clips.drop,g.schnitt,weich(g.anteil),drei)
 }

 // Der Pultblick läuft auf derselben Uhr wie vorher. Die beiden
 // Armwege des Duos und die einfachen Skelette durchlaufen dieselbe Mischung.
 if(p.tanz420<.995){
   const punkt=stand420(m,drei)
   if(p.impuls2466>0&&drei===424)oberkoerper2466(arm207,a,b,m.clips.groove,punkt,p,drei)
   else pose(a,b,m.clips.groove,punkt,1-(p.hub2010??p.tanz420),drei)
   if(p.arm473>0){
     const u=k?k.arm:g?g.zeit:beat*p.tempo*(leise&&!p.vorn2946&&p.nummer%3!==1?.5:1)+(p.beginn883??p.phase)
     arm207(a,b,m.clips.drop,u,p.arm473*(1-p.tanz420*auto473),leise?32:40,leise?96:344,drei)
   }
 }
 const r=b+m.meta.mitte*8
 // Kopf, Rumpf und Beine bleiben in ihrer absoluten Bewegung. Die
 // gemischten lokalen Arme erst nach Ausrichtung des Rumpfs verketten.
 const grenze=b+(leise?4:5)*8,endeArm=b+(leise?12:43)*8
 for(let k=b;k<b+drei;k+=8){
  if(k===grenze)k=endeArm
  const vor=a[r]*a[k]+a[r+1]*a[k+1]+a[r+2]*a[k+2]+a[r+3]*a[k+3]
  if(vor<0)for(let j=0;j<8;j++)a[k+j]=-a[k+j]
 }
 verketten(a,b,leise?fernArme:arme)
 for(let i=0;i<2;i++)fuss(a,b,p,m.meta.fuesse[i],p.fuesse[i],cos,sin)
}

export async function menschen(haken,optionen={}){
 const s=await vorab(optionen)
 s.stop.signal.throwIfAborted()
 if(s.aufbau)throw Error('Diese Besetzung ist bereits auf der Bühne')
 s.aufbau=true
 try{
  await sonden(haken.raum,s.stop.signal)
  s.stop.signal.throwIfAborted()
  return aufbauen(haken,optionen,s)
 }catch(e){s.stopp();throw e}
}

function aufbauen(haken,optionen,s){
 const modelle=new Map(s.modelle),personen=[],mesh=new T.Group()
 mesh.name='Publikum'
 const konfig853=modus853(globalThis.location?.search)
 const info853={modus:konfig853,aktiv:false,geprueft:0,duo:0,fehler:0}
 const beide853={modus:'1',posen:0,arme:0,gemischt:0,abweichungen:0}
 const gl=haken.renderer.getContext()
 if(!gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS))throw Error('WebGL 2 mit Skelett-Texturen erforderlich')
 const bestand207=besucher207(),kapazitaet207=bestand207.dichte796?88:bestand207.aktiv?76:anzahl
 const option2946=new URLSearchParams(globalThis.location?.search)
 const saum3112=(function licht3112(wahl){
 if(wahl.has('saum3112')&&wahl.getAll('saum3112').join(',')!=='1')return null
 const feld={value:0},kanal=[]
 let gruppen=null
 function raum(d,ps,P){
   feld.value=0
   kanal.length=0
   gruppen=null
   if(d.id!=='rombus'||(ps.length!==112&&!(ps.length===116&&ps[112]?.mehr3442))||!Array.isArray(P.groups))return
   for(let i=88;i<ps.length;i++){
     const p=ps[i]
     if(!p?.reihe2946||!p.dicht796||!p.zusatz207||p.nummer!==i+1||p.z!==0||
        p.rolle||p.rolle3d||p.figur||p.tanz207||p.oben)return
   }
   gruppen=P.groups
   for(let i=0;i<gruppen.length;i++){
     if(/^(?:traeger_[123]|gegenlicht)/.test(gruppen[i].name))kanal.push(i*3)
   }
 }
 function bild(z,P){
   feld.value=0
   if(!gruppen||P.groups!==gruppen||!z.licht||z.schlaglicht||z.blitzBand||z.blitz!=null||
      z.blendeHalten||z.pixel||z.getragen||z.vier||z.handschluss||z.moment==='ende')return
   // Die tatsächlichen Gewichte der RelightPlate nach der Lichtregie.
   // Die Schultern folgen nur dem kalten Anteil des Daches. Kein Sockel.
   const w=P.weights
   if(!w||w.length!==gruppen.length*3||z.licht.length!==w.length)return
   let kalt=0
   for(let j=0;j<kanal.length;j++){
     const i=kanal[j],r=w[i],g=w[i+1],b=w[i+2]
     if(!(r>=0&&g>=0&&b>=0&&Number.isFinite(r+g+b)))return
     kalt=Math.max(kalt,b-.76*Math.max(r,g))
   }
   feld.value=.072*kalt/(kalt+.0075)
 }
 function material(g){
   const a=g.weich,b=g.ganz
   if(g.stufe<5||g.stufe>7||a.defines?.FERN!==2||b.defines?.FERN!==2)return
   const kopf='flat out float vArt, vBoden;',platz=' vBoden=aPlatz.y;'
   const eingang='flat in float vArt, vBoden;',farbe='  c=weichBegrenzt(max(vec3(0.),c),1.25);'
   const vs=a.vertexShader
   if(vs!==b.vertexShader||vs.split(kopf).length!==2||vs.split(platz).length!==2||
      vs.includes('vSaum3112')||!vs.includes('in vec4 aPlatz,'))return
   for(const m of [a,b]){
     if(m.fragmentShader.split(eingang).length!==2||m.fragmentShader.split(farbe).length!==2||
        !m.fragmentShader.includes('float nv=clamp(dot(n,v),0.,1.);')||
        m.uniforms.uSaum3112||!m.depthTest||!m.depthWrite||m.transparent)return
   }
   // aPlatz.w ist der unveränderte nullbasierte Index im Skelettpuffer.
   // Der Abfall zur Rückwand lässt Lücken und die Staffelung lesbar.
   const v=vs.replace(kopf,kopf+'\nuniform highp float uSaum3112;\nflat out highp float vSaum3112;')
     .replace(platz,platz+'\n vSaum3112=aPlatz.w>=88. ? uSaum3112*(1.-.68*smoothstep(12.,25.,-aPlatz.z)) : 0.;')
   const licht=`
  if(vSaum3112>0. && hoch>1. && nv<.86 && (haar || haut || art==2 || art==3)){
    // Breiter Einfall vom linken Dach. Die dunkle Gegenseite bleibt offen.
    float fall3112=smoothstep(.04,.84,dot(n,vec3(-.69,.67,-.27)));
    float bogen3112=.84*(1.-smoothstep(.15,.86,nv));
    float stoff3112=haar ? 1. : (haut ? .42 : .86);
    float dose3112=vSaum3112*fall3112*bogen3112*stoff3112*smoothstep(1.,1.34,hoch);
    c+=vec3(.105,.345,1.)*dose3112*(1.-smoothstep(.012,.085,spitze(c)));
  }
`
   for(const m of [a,b]){
     m.uniforms.uSaum3112=feld
     m.vertexShader=v
     m.fragmentShader=m.fragmentShader.replace(eingang,eingang+'\nflat in highp float vSaum3112;')
       .replace(farbe,licht+farbe)
   }
 }
 return {raum,bild,material}
})(option2946)
 const an2946=bestand207.dichte796&&aktiv833&&aktiv877&&(!option2946.has("reihe2946")||option2946.getAll("reihe2946").join(",")==="1")&&
  !["bewegung210","verdeckt210","fruehz210"].some(k=>new URLSearchParams(suchstand213).has(k))
 const breite2946=an2946?88+Math.max(...Object.values(sitze2946).map(a=>a.length+(mehr3442.get(a)?.[1].length??0))):kapazitaet207
 let buffer=new Float32Array(drei*kapazitaet207)
 const wunsch210=new URLSearchParams(suchstand213).get('bewegung210')
 const modus210=wunsch210==='paar'||wunsch210==='fern'?wunsch210:null
 const vertexShader=modus210==='fern'?"\nin vec4 aKnochen, aGewicht, aFarbe;\nin vec2 aFotoUV;\nin float aMaterial;\nin vec4 aPlatz, aBlick, aTon;\nin vec4 aLook806;\nuniform vec4 uTop806;\nuniform vec2 uHose806;\nvec3 farbe806(float f){\n int rgb=int(abs(f));\n vec3 c=vec3(rgb>>16,(rgb>>8)&255,rgb&255)*(1./255.);\n return c*c;\n}\n\nuniform highp usampler2D uSkelett;\nvoid gelenk210(ivec2 ort,out vec4 q,out vec4 d){\n highp uvec4 u=texelFetch(uSkelett,ort,0);\n if((u.x & 0x40000000u)==0u){\n  q=uintBitsToFloat(u);\n  d=uintBitsToFloat(texelFetchOffset(uSkelett,ort,0,ivec2(1,0)));\n }else{\n  uint xy=(u.x & 0xbfffffffu)|((u.x>>1u)&0x40000000u);\n  d=vec4(unpackSnorm2x16(xy),unpackSnorm2x16(u.y))*vec4(2.,4.,2.,2.);\n  q=vec4(unpackSnorm2x16(u.z),unpackSnorm2x16(u.w));\n }\n}\nout vec3 vWelt, vNormal, vFarbe;\nout vec2 vUV;\nout float vFoto;\nout float vAlpha;\nflat out float vArt, vBoden;\n\nvec3 rollen(vec4 q,vec3 p){\n return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);\n}\nvec3 achsen(vec3 p) {\n vec2 r=vec2(dot(p.xy,aBlick.xy),dot(p.xy,vec2(-aBlick.y,aBlick.x)));\n return vec3(r.x,p.z,-r.y);\n}\nvoid main() {\n // Gewichte sind absteigend und auf 255 normiert. Das erste Gelenk\n // trägt immer. Nur vorhandene weitere Gelenke benötigen Texturzugriffe.\n ivec4 bein=ivec4(aKnochen+.5)*2;\n int wer=int(aPlatz.w+.5);\n vec4 q,d;\n gelenk210(ivec2(bein.x,wer),q,d);\n if(aGewicht.y>0.){\n  vec4 bezug=q,r,s;\n  q*=aGewicht.x;d*=aGewicht.x;\n  gelenk210(ivec2(bein.y,wer),r,s);\n  float f=dot(bezug,r)<0.?-aGewicht.y:aGewicht.y;\n  q+=f*r;d+=f*s;\n  if(aGewicht.z>0.){\n   gelenk210(ivec2(bein.z,wer),r,s);\n   f=dot(bezug,r)<0.?-aGewicht.z:aGewicht.z;\n   q+=f*r;d+=f*s;\n   if(aGewicht.w>0.){\n    gelenk210(ivec2(bein.w,wer),r,s);\n    f=dot(bezug,r)<0.?-aGewicht.w:aGewicht.w;\n    q+=f*r;d+=f*s;\n   }\n  }\n }\n float inv=inversesqrt(max(1.e-10,dot(q,q)));\n q*=inv;d*=inv;\n vec3 ort=rollen(q,position)+2.*(q.w*d.xyz-d.w*q.xyz+cross(q.xyz,d.xyz));\n vWelt=achsen(ort*aBlick.z)+aPlatz.xyz;\n vAlpha=aBlick.w;\n vNormal=normalize(achsen(rollen(q,normal)));\n vArt=aMaterial;\n vFoto=aFarbe.a;\n vFarbe=aFarbe.rgb*aFarbe.rgb*aTon.rgb;\n // Bei wiederverwendeten Körpern bleiben Gesicht und Haut unverändert.\n // Haar und Stoff erhalten je einen eigenen Farbton pro Person.\n if(aTon.w>.001){\n  float unikat=aTon.w;\n  vec3 stoff=mix(vec3(.026,.075,.096),vec3(.39,.17,.086),fract(unikat*3.71));\n  if(unikat<.33)stoff=vec3(.026,.023,.032);\n  else if(unikat<.48)stoff=vec3(.16,.18,.115);\n  else if(unikat<.66)stoff=vec3(.07,.012,.021);\n  else if(unikat>.84)stoff=vec3(.34,.26,.23);\n  float grau=dot(vFarbe,vec3(.22,.69,.09));\n  if(aLook806.x==0.&&aMaterial==2.&&position.z>.83) vFarbe=mix(stoff*(.68+min(1.35,2.1*grau)),vFarbe,.045+.13*unikat);\n  if(aMaterial==4.) {\n   float haar=fract(unikat*7.33);\n   vec3 tint=haar<.39?vec3(.014,.008,.006):haar<.64?vec3(.066,.029,.016):haar<.81?vec3(.22,.11,.029):vec3(.15,.077,.055);\n   vFarbe=mix(tint*(.72+min(.9,grau)),vFarbe,.08);\n  }\n  if(aMaterial==5.||aMaterial==8.)vFarbe=mix(vFarbe,vFarbe.bgr,unikat);\n }\n\n if(aLook806.x!=0. && (aMaterial==2. || aMaterial==3.)){\n  float id806=float(gl_VertexID);\n  bool top806=id806>=uTop806.x && id806<uTop806.z;\n  bool hose806=id806>=uHose806.x && id806<uHose806.y;\n  if(top806 || hose806){\n   float farbwert806=aLook806.z;\n   if(top806){\n    // Offene Hemden zeigen ein kontrastierendes Unterhemd. Bei der\n    // Schulterpasse folgt die Kante dem ruhenden Körper, auch im Tanz.\n    bool innen806=uTop806.y<uTop806.z && id806<uTop806.y;\n    float z806=(position.z+(aLook806.z<0. ? .76*position.x : 0.))*uTop806.w;\n    bool passe806=aLook806.y<0. && z806>(aLook806.z<0. ? .86 : .925);\n    farbwert806=innen806||passe806 ? aLook806.y : aLook806.x;\n    if(!innen806 && aLook806.x<0.)vArt=3.;\n   }\n   float schatten806=dot(aFarbe.rgb*aFarbe.rgb,vec3(.22,.69,.09));\n   vFarbe=farbe806(farbwert806)*(.78+min(.58,schatten806*1.35))*aTon.rgb;\n  }\n }\n vUV=aFotoUV;\n vBoden=aPlatz.y;\n gl_Position=projectionMatrix*viewMatrix*vec4(vWelt,1.);\n}":modus210==='paar'?"\nin vec4 aKnochen, aGewicht, aFarbe;\nin vec2 aFotoUV;\nin float aMaterial;\nin vec4 aPlatz, aBlick, aTon;\nin vec4 aLook806;\nuniform vec4 uTop806;\nuniform vec2 uHose806;\nvec3 farbe806(float f){\n int rgb=int(abs(f));\n vec3 c=vec3(rgb>>16,(rgb>>8)&255,rgb&255)*(1./255.);\n return c*c;\n}\n\nuniform highp sampler2D uSkelett;\nvoid gelenk210(ivec2 ort,out vec4 q,out vec4 d){\n q=texelFetch(uSkelett,ort,0);\n d=texelFetchOffset(uSkelett,ort,0,ivec2(1,0));\n}\nout vec3 vWelt, vNormal, vFarbe;\nout vec2 vUV;\nout float vFoto;\nout float vAlpha;\nflat out float vArt, vBoden;\n\nvec3 rollen(vec4 q,vec3 p){\n return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);\n}\nvec3 achsen(vec3 p) {\n vec2 r=vec2(dot(p.xy,aBlick.xy),dot(p.xy,vec2(-aBlick.y,aBlick.x)));\n return vec3(r.x,p.z,-r.y);\n}\nvoid main() {\n // Gewichte sind absteigend und auf 255 normiert. Das erste Gelenk\n // trägt immer. Nur vorhandene weitere Gelenke benötigen Texturzugriffe.\n ivec4 bein=ivec4(aKnochen+.5)*2;\n int wer=int(aPlatz.w+.5);\n vec4 q,d;\n gelenk210(ivec2(bein.x,wer),q,d);\n if(aGewicht.y>0.){\n  vec4 bezug=q,r,s;\n  q*=aGewicht.x;d*=aGewicht.x;\n  gelenk210(ivec2(bein.y,wer),r,s);\n  float f=dot(bezug,r)<0.?-aGewicht.y:aGewicht.y;\n  q+=f*r;d+=f*s;\n  if(aGewicht.z>0.){\n   gelenk210(ivec2(bein.z,wer),r,s);\n   f=dot(bezug,r)<0.?-aGewicht.z:aGewicht.z;\n   q+=f*r;d+=f*s;\n   if(aGewicht.w>0.){\n    gelenk210(ivec2(bein.w,wer),r,s);\n    f=dot(bezug,r)<0.?-aGewicht.w:aGewicht.w;\n    q+=f*r;d+=f*s;\n   }\n  }\n }\n float inv=inversesqrt(max(1.e-10,dot(q,q)));\n q*=inv;d*=inv;\n vec3 ort=rollen(q,position)+2.*(q.w*d.xyz-d.w*q.xyz+cross(q.xyz,d.xyz));\n vWelt=achsen(ort*aBlick.z)+aPlatz.xyz;\n vAlpha=aBlick.w;\n vNormal=normalize(achsen(rollen(q,normal)));\n vArt=aMaterial;\n vFoto=aFarbe.a;\n vFarbe=aFarbe.rgb*aFarbe.rgb*aTon.rgb;\n // Bei wiederverwendeten Körpern bleiben Gesicht und Haut unverändert.\n // Haar und Stoff erhalten je einen eigenen Farbton pro Person.\n if(aTon.w>.001){\n  float unikat=aTon.w;\n  vec3 stoff=mix(vec3(.026,.075,.096),vec3(.39,.17,.086),fract(unikat*3.71));\n  if(unikat<.33)stoff=vec3(.026,.023,.032);\n  else if(unikat<.48)stoff=vec3(.16,.18,.115);\n  else if(unikat<.66)stoff=vec3(.07,.012,.021);\n  else if(unikat>.84)stoff=vec3(.34,.26,.23);\n  float grau=dot(vFarbe,vec3(.22,.69,.09));\n  if(aLook806.x==0.&&aMaterial==2.&&position.z>.83) vFarbe=mix(stoff*(.68+min(1.35,2.1*grau)),vFarbe,.045+.13*unikat);\n  if(aMaterial==4.) {\n   float haar=fract(unikat*7.33);\n   vec3 tint=haar<.39?vec3(.014,.008,.006):haar<.64?vec3(.066,.029,.016):haar<.81?vec3(.22,.11,.029):vec3(.15,.077,.055);\n   vFarbe=mix(tint*(.72+min(.9,grau)),vFarbe,.08);\n  }\n  if(aMaterial==5.||aMaterial==8.)vFarbe=mix(vFarbe,vFarbe.bgr,unikat);\n }\n\n if(aLook806.x!=0. && (aMaterial==2. || aMaterial==3.)){\n  float id806=float(gl_VertexID);\n  bool top806=id806>=uTop806.x && id806<uTop806.z;\n  bool hose806=id806>=uHose806.x && id806<uHose806.y;\n  if(top806 || hose806){\n   float farbwert806=aLook806.z;\n   if(top806){\n    // Offene Hemden zeigen ein kontrastierendes Unterhemd. Bei der\n    // Schulterpasse folgt die Kante dem ruhenden Körper, auch im Tanz.\n    bool innen806=uTop806.y<uTop806.z && id806<uTop806.y;\n    float z806=(position.z+(aLook806.z<0. ? .76*position.x : 0.))*uTop806.w;\n    bool passe806=aLook806.y<0. && z806>(aLook806.z<0. ? .86 : .925);\n    farbwert806=innen806||passe806 ? aLook806.y : aLook806.x;\n    if(!innen806 && aLook806.x<0.)vArt=3.;\n   }\n   float schatten806=dot(aFarbe.rgb*aFarbe.rgb,vec3(.22,.69,.09));\n   vFarbe=farbe806(farbwert806)*(.78+min(.58,schatten806*1.35))*aTon.rgb;\n  }\n }\n vUV=aFotoUV;\n vBoden=aPlatz.y;\n gl_Position=projectionMatrix*viewMatrix*vec4(vWelt,1.);\n}":quelle210
 const pose210=modus210?rig210(T,buffer,kapazitaet207,modus210):null
 const skelett=pose210?.textur??new T.DataTexture(buffer,drei/4,kapazitaet207,T.RGBAFormat,T.FloatType)
 skelett.magFilter=skelett.minFilter=T.NearestFilter
 skelett.generateMipmaps=false
 const gruppen=new Map(),aktiv=[],netz={value:0}
 const status={gaeste:0,rahmen853:info853,takt849:aktiv849,fluss841:mess841,sichtbar:0,figuren:modelle.size,stufen:farben.map(()=>0),ruhig:0,dreiecke:0,
  bytes:Array.from(modelle.values()).reduce((s,m)=>s+m.bytes,0),zeichenbefehle:0,netz:false,
  aktiveStufen:farben.map(()=>0),einlass:0,instanzBytes:0,rigBytes:0,aufbau:0,vorlauf:0,bilderImRaum:0,bilder:0,sekunden:0,schlag:0,licht:0,bewegung:0,zeilen:0,szene:'Anfang'}
 const uMinaSchwarz={value:0},uVeraNetz={value:0}
 const pult210=anfang210(T,haken,status,buffer)
 let veraNetz,schatten,beleuchtung,gruppe,vier,letzter=null,alt=null,tanzAlt=null,rufe=0
 let einrichten=false
 const wahl197=new URLSearchParams(suchstand213).get('ausklang197')
 let test197=null
 let einlass177=null
 function netzTaste(e){
  if(e.code!=='F6'||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  e.preventDefault();e.stopImmediatePropagation()
  netz.value=netz.value?0:1;status.netz=!!netz.value
  for(const g of gruppen.values())g.ganz.wireframe=g.weich.wireframe=status.netz
  window.parent?.postMessage({typ:'probe-netz',sichtbar:status.netz,farben,stufen:status.stufen,dreiecke:status.dreiecke},location.origin)
 }
 function dispose(){
  if(s.aus)return
  window.removeEventListener('keydown',netzTaste,true)
  pult210?.ende()
  if(globalThis.elise3d===status)delete globalThis.elise3d
  mesh.removeFromParent()
  try{
   for(const g of gruppen.values()){
    g.mesh.removeFromParent();g.mesh.geometry.dispose();g.ganz.dispose();g.weich.dispose()
    if(g.hof177)for(const m of g.hof177)m.dispose()
   }
   gruppen.clear();aktiv.length=0;personen.length=0
   gruppe=vier=veraNetz=null;modelle.clear()
   schatten?.dispose();beleuchtung?.dispose();skelett.dispose()
  }finally{freigeben(s)}
 }
 s.abbau=dispose
 schatten=schattenBauen(haken,personen,modelle,skelett,vertexShader)
 status.lichttest=schatten.status
 if(pose210)status.bewegung210=pose210.info
 beleuchtung=licht(schatten.haken,personen)
 const shader=leder179(material({vertexShader,fragmentShader:beleuchtung.fragmentShader.replace('uniform float uNetz;','uniform float uNetz;uniform vec3 eliseNetz;').replace('mix(vec3(.62,.82,.77),vec3(.1,.4,.38),fern)*(.3+.70*nv)','eliseNetz*(.52+.48*nv)')}))
 // Dieselben Fragmente, aber ohne discard für vollständig sichtbare
 // Instanzen. Für weich eintretende Gäste bleibt das Originalprogramm.
 lou181Shader(shader)
 minaschmuckShader191(shader)
 minastoff191(shader)
 tinte198(shader)
 lougold199(shader)
 const pult191=formlicht191(shader,beleuchtung.uniforms)
 const gast193=kegel193(shader,beleuchtung.uniforms,status)
 gastShader807(shader)
 if(an2351)stoff2351(shader)
 const deckend=shader.fragmentShader.replace(/^[ \t]*if\(vAlpha<1\. && vAlpha<=[^;\n]+\)discard;[ \t]*$/m,'')
 if(deckend===shader.fragmentShader)throw Error('Dithering des Einlasses nicht gefunden')
 const variante207=kostuem627(shader212(shader207(shader,deckend)),suchstand213)
 // Ein Puffer für alle Gruppen. Eine feste Teilstrecke pro Gruppe enthält
 // nur anwesende Personen am Anfang und bleibt bis zum Raumwechsel gültig.
 const teil2946={start:0,count:0}
 const instanzen=new T.InstancedInterleavedBuffer(new Float32Array(breite2946*16),16).setUsage(T.DynamicDrawUsage)
 const z210=new URLSearchParams(suchstand213).get('fruehz210')==='1'?(status.fruehz210={aktiv:false}):null
 function belegung(){
  let frei=0
  for(const g of aktiv){
   const geo=g.mesh.geometry
   if(g.start!==frei){
    g.start=frei
    geo.setAttribute('aPlatz',g.platz=new T.InterleavedBufferAttribute(instanzen,4,frei))
    geo.setAttribute('aBlick',g.blick=new T.InterleavedBufferAttribute(instanzen,4,frei+4))
    geo.setAttribute('aTon',g.ton=new T.InterleavedBufferAttribute(instanzen,4,frei+8))
    geo.setAttribute('aLook806',g.look806=new T.InterleavedBufferAttribute(instanzen,4,frei+12))
   }
   frei+=g.liste.length*16
  }
  if(frei>instanzen.array.length)throw Error('Zu viele Gäste für die gemeinsame Instanzliste')
 }
 const fernwahl210=auswahl210()
 const vcache211=(function werk211(T,suche=suchstand213){
  const q=new URLSearchParams(suche).getAll('vcache211'),modus=q[0]
  if(q.length!==1||!['1','bericht','pruefen'].includes(modus))return null
  const pruefen=modus==='pruefen',rechnen=modus==='bericht',berichte=new WeakMap()
  const block=8192
  const namen=['fifo16','fifo24','fifo32','block32','block64','block128']
  const grund=new Set(['haut','oberteil','hose','schuhe','hemd'])

  // Nur homogene, vollständig unbemalte Körper- und Kleidungsflächen.
  // Fotopunkte und der ganze Kopf oberhalb der Kinnreserve sind Anker.
  function grenzen(m,g,n){
    const {position:p,aMaterial:a,aFarbe:c}=g.attributes
    if(!Array.isArray(m.meta.teile)||!p||!a||!c||p.itemSize!==3||c.itemSize!==4||
       a.itemSize!==1||!(p.array instanceof Float32Array)||!(a.array instanceof Uint8Array)||
       !(c.array instanceof Uint8Array)||p.count!==n||a.count!==n||c.count!==n||
       p.array.length!==3*n||a.array.length!==n||c.array.length!==4*n)return
    let von=0,auge=Infinity
    for(const [name,,zahl] of m.meta.teile){
      if(!Number.isInteger(zahl)||zahl<0||von+zahl>n)return
      if(name==='augen')for(let i=von;i<von+zahl;i++)auge=Math.min(auge,p.array[3*i+2])
      von+=zahl
    }
    if(von!==n||!Number.isFinite(auge)||auge<1||auge>2.3||m.meta.teile.length>255)return
    const teile=new Uint16Array(n)
    von=0
    let nr=0
    for(const [name,,zahl] of m.meta.teile){
      nr++
      if(grund.has(name)){
        for(let i=von;i<von+zahl;i++){
          const art=a.array[i]
          if(!c.array[i*4+3]&&p.array[i*3+2]<auge-.15&&
             (art===0||art===2||art===3||art===7||art===10||art===11))teile[i]=nr*256+art
        }
      }
      von+=zahl
    }
    return teile
  }

  // Geordnete Tripel bleiben atomar. Eine Materialnaht, ein geschütztes
  // Dreieck oder das nächste feste Präfix beendet die Nachbarschaft.
  function ordne(ix,n,teil,stufe){
    const kopf=new Uint16Array(n),offen=new Uint16Array(n),zeit=new Uint32Array(n)
    const weiter=new Uint16Array(3*block),fertig=new Uint8Array(block)
    const reihe=pruefen?new Uint16Array(block):null
    const neu=ix.slice()
    let tick=24
    function gruppe(ab,bis){
      const lang=bis-ab
      if(lang<24)return
      for(let j=ab;j<bis;j++){
        const v=ix[j]
        kopf[v]=offen[v]=zeit[v]=0
      }
      for(let j=lang-1;j>=0;j--){
        const v=ix[ab+j]
        weiter[j]=kopf[v]
        kopf[v]=j+1
        offen[v]++
      }
      fertig.fill(0,0,lang/3)
      let pos=0,rest=0,v=ix[ab]
      while(pos<lang){
        const beginn=pos
        for(let e=kopf[v];e;e=weiter[e-1]){
          const tri=((e-1)/3)|0
          if(fertig[tri])continue
          fertig[tri]=1
          if(pruefen)reihe[pos/3]=tri
          for(let k=0;k<3;k++){
            const u=ix[ab+3*tri+k]
            neu[ab+pos++]=u
            offen[u]--
            if(tick-zeit[u]>=24)zeit[u]=++tick
          }
        }
        if(pos===beginn)throw Error('VCache 211: kein Fortschritt')
        if(pos===lang)break
        v=-1
        let gut=-1
        for(let j=beginn;j<pos;j++){
          const u=neu[ab+j],alter=tick-zeit[u]
          if(offen[u]&&alter>gut&&alter+2*offen[u]<=24){gut=alter;v=u}
        }
        if(v<0){
          while(rest<lang/3&&fertig[rest])rest++
          v=ix[ab+3*rest]
        }
      }
      if(pruefen){
        fertig.fill(0)
        for(let j=0;j<lang;j+=3){
          const t=reihe[j/3]
          if(t>=lang/3||fertig[t]++)throw Error('VCache 211: Permutation')
          for(let k=0;k<3;k++)if(neu[ab+j+k]!==ix[ab+3*t+k])throw Error('VCache 211: Tripel')
        }
      }
    }
    // Pultabdeckung braucht in Stufe 0 am Ende die 128er-Grenzen.
    const schwelle=stufe===0?Math.max(0,Math.floor((ix.length/3-8192)/128)*384):ix.length
    for(let ab=0;ab<ix.length;){
      const ende=ab<schwelle?Math.min(ab+3*block,schwelle):Math.min(ab+384,ix.length)
      let alt=0,start=ab
      for(let j=ab;j<ende;j+=3){
        const a=teil[ix[j]],art=a&&teil[ix[j+1]]===a&&teil[ix[j+2]]===a?a:0
        if(art!==alt){
          if(alt)gruppe(start,j)
          start=j;alt=art
        }
      }
      if(alt)gruppe(start,ende)
      ab=ende
    }
    return neu
  }

  // Modell je Instanz bei leerem Cache. Keiner der sechs Werte darf steigen.
  function messe(ix,marke){
    marke.fill(0)
    let a=16,b=24,c=32,x=0,y=0,z=0
    // Drei Fenster und drei Blockgrößen gemeinsam, je Index nur ein Lesezugriff.
    for(let start=0;start<ix.length;start+=96){
      const ende=Math.min(start+96,ix.length)
      const ab64=start-start%192,ab128=start-start%384
      for(let i=start;i<ende;i++){
        const j=4*ix[i]
        if(a-marke[j]>=16)marke[j]=++a
        if(b-marke[j+1]>=24)marke[j+1]=++b
        if(c-marke[j+2]>=32)marke[j+2]=++c
        const letzter=marke[j+3]
        if(letzter<=start){
          x++
          if(letzter<=ab64)y++
          if(letzter<=ab128)z++
          marke[j+3]=start+1
        }
      }
    }
    return [a-16,b-24,c-32,x,y,z]
  }

  function baue(m,g){
    if(!(g.stufe>=0&&g.stufe<=2)||berichte.has(g))return
    const geo=g.mesh.geometry,ix=geo.index,alt=ix?.array,n=m.meta.n,k=geo.drawRange.count
    if(!Number.isInteger(n)||n<3||n>250000||geo.groups.length||geo.drawRange.start!==0||
       !(alt instanceof Uint16Array||alt instanceof Uint32Array)||ix.normalized||ix.itemSize!==1||
       !Number.isInteger(k)||k<=0||k>alt.length||ix.count!==alt.length||k%3||k>1500000||
       g.ganz.transparent||g.weich.transparent||!g.ganz.depthWrite||!g.weich.depthWrite||
       !g.ganz.depthTest||!g.weich.depthTest)return
    const start=performance.now(),teil=grenzen(m,geo,n)
    if(!teil)return
    const src=alt.subarray(0,k)
    for(let i=0;i<k;i++)if(src[i]>=n||src[i]===65535&&alt instanceof Uint16Array)return
    const neu=ordne(src,n,teil,g.stufe)
    const marke=new Uint32Array(4*n)
    const vor=messe(src,marke),nach=messe(neu,marke)
    const lohnt=nach[1]<=.92*vor[1]&&nach.every((zahl,j)=>zahl<=vor[j])&&nach[4]<vor[4]
    const b={vor,nach:lohnt?nach:vor,lohnt,bytes:0,ms:0}
    if(lohnt&&!rechnen){
      const ziel=new T.BufferAttribute(neu,1)
      ziel.gpuType=ix.gpuType
      geo.setIndex(ziel)
      b.bytes=neu.byteLength
      if(pruefen)b.paar={src,neu:neu.slice(),ziel,an:true}
    }
    b.ms=performance.now()-start
    berichte.set(g,b)
  }

  function bilanz(aktiv,status){
    const t={modus,gruppen:0,geeignet:0,ohneDaten:0,gaeste:0,dreiecke:0,bytes:0,neuMs:0,vor:{},nach:{}}
    for(const name of namen)t.vor[name]=t.nach[name]=0
    for(const g of aktiv){
      if(g.stufe>2)continue
      const b=berichte.get(g),anz=g.liste.length
      if(!b){t.ohneDaten+=anz;continue}
      t.gruppen++;t.gaeste+=anz;t.dreiecke+=anz*g.dreiecke
      if(b.lohnt)t.geeignet++
      t.bytes+=b.bytes;t.neuMs+=b.ms;b.ms=0
      for(let i=0;i<namen.length;i++){
        t.vor[namen[i]]+=anz*b.vor[i]
        t.nach[namen[i]]+=anz*b.nach[i]
      }
    }
    t.an=!rechnen
    status.vcache211=t
    if(pruefen){
      // Für identische Posen ohne weitere Upload-Objekte umschalten.
      // Nur in der getrennten QA. Die Funktion bleibt aus JSON und Kopien heraus.
      function vergleich(an){
        if(typeof an!=='boolean'||status.vcache211!==t)throw Error('VCache 211: Vergleich')
        const paare=[]
        for(const g of aktiv){
          const a=berichte.get(g)?.paar
          if(!a)continue
          const geo=g.mesh.geometry,ix=geo.index
          if(ix!==a.ziel||geo.drawRange.start!==0||geo.drawRange.count!==a.src.length||
            ix.array.length!==a.src.length)throw Error('VCache 211: andere Geometrie')
          const soll=a.an?a.neu:a.src
          for(let i=0;i<soll.length;i++)if(ix.array[i]!==soll[i])throw Error('VCache 211: fremde Änderung')
          paare.push(a)
        }
        for(const a of paare)if(an!==a.an){
          a.ziel.array.set(an?a.neu:a.src)
          a.ziel.needsUpdate=true
          a.an=an
        }
        t.an=an
        return paare.length
      }
      Object.defineProperty(status,'vergleich211',{value:vergleich,configurable:true})
      vergleich(true)
    }
  }
  return {baue,bilanz}
})(T)
 const sondenwahl225=(function auswahl225(suche=suchstand213){
  const werte=new URLSearchParams(suche).getAll('sonden225'),modus=werte[0]
  if(werte.length!==1||!['mitte','hinten','1'].includes(modus))return null
  const stand=new WeakMap()
  function einmal(s,a,b){
    const i=s.indexOf(a)
    if(i<0||i!==s.lastIndexOf(a))throw Error('Sonden 225, Anschluss fehlt oder doppelt bei '+a)
    return s.slice(0,i)+b+s.slice(i+a.length)
  }
  function vorbereiten(g){
    const a=g.weich,b=g.ganz
    const geeignet=m=>m?.isShaderMaterial&&!m.isRawShaderMaterial&&m.glslVersion==='300 es'&&
      m.depthTest&&m.depthWrite&&!m.transparent&&m.uniforms?.b166Raster?.value?.length===48&&
      m.uniforms.b166Raum?.value&&m.uniforms.eliseSonden?.value
    if(!geeignet(a)||!geeignet(b)||a===b||a.vertexShader!==b.vertexShader||
       ![1,2].includes(a.defines?.FERN)||a.defines.FERN!==b.defines?.FERN||
       a.uniforms.b166Raster!==b.uniforms.b166Raster||a.uniforms.b166Raum!==b.uniforms.b166Raum)
      throw Error('Sonden 225, unerwartetes Materialpaar')
    const v=a.vertexShader,fs=a.fragmentShader
    const raster='uniform vec4 b166Raster[12];',raum='uniform vec4 b166Raum;'
    const block=fs.match(/vec2 b166Koordinate\(vec3 p\)\{[^]*?\n\}/)?.[0]
    if(!block?.includes('vBoden>1.8')||!block.includes('b166Raster[5]')||
       v.includes('b166Raster')||v.includes('b166Raum')||v.includes('vSonde225')||
       v.indexOf(' vWelt=')<0||v.indexOf(' vWelt=')>=v.indexOf(' vBoden=aPlatz.y;'))
      throw Error('Sonden 225, unbekannte Rasterabbildung')
    // Dieselbe Funktion für Hauptraum und Empore. Die Position ist hier
    // bereits durch das Skelett, die Größe und die Drehung transformiert.
    const kopf='flat out float vArt, vBoden;',platz=' vBoden=aPlatz.y;'
    const vs=einmal(einmal(v,kopf,kopf+'\nsmooth out highp vec2 vSonde225;\n'+
      raster+'\n'+raum+'\n'+block),platz,platz+'\n vSonde225=b166Koordinate(vWelt);')
    function fragment(s){
      const uv='vec2 uv=(b166Koordinate(p)+vec2(.5))/vec2(textureSize(eliseSonden,0));'
      const ohne=einmal(einmal(s,raster,''),block,'smooth in highp vec2 vSonde225;')
      const neu=einmal(ohne,uv,uv.replace('b166Koordinate(p)','vSonde225'))
      if(!neu.includes(raum)||neu.includes('b166Koordinate')||neu.includes('b166Raster'))
        throw Error('Sonden 225, inkonsistente Fragmentkoordinaten')
      return neu
    }
    // Beide Texte vollständig prüfen, bevor das erste Material wechselt.
    return {an:false,alt:[v,fs,b.fragmentShader],neu:[vs,fragment(fs),fragment(b.fragmentShader)]}
  }
  return function belegen(aktiv,personen,status){
    const info=status.sonden225={modus,gruppen:0,mitte:0,hinten:0,geschuetzt:0}
    for(const g of aktiv){
      if(!Number.isInteger(g.stufe)||g.stufe<3||g.stufe>7)continue
      const art=g.stufe<5?'mitte':'hinten'
      if(modus!=='1'&&modus!==art)continue
      const frei=g.liste.length>0&&g.liste.every(i=>{
        const p=personen[i]
        return p?.stufe===g.stufe&&p.reihe>2&&!p.figur&&!p.rolle&&!p.rolle3d
      })
      let paar=stand.get(g)
      if(!frei)info.geschuetzt+=g.liste.length
      else{
        if(!paar){paar=vorbereiten(g);stand.set(g,paar)}
        info.gruppen++;info[art]+=g.liste.length
      }
      // Das Spiel nutzt Gruppen beim Raumwechsel erneut. Bei einer
      // Rollenbesetzung die ganze Gruppe auf ihre Originaltexte stellen.
      if(!paar||paar.an===frei)continue
      const [v,w,d]=frei?paar.neu:paar.alt
      g.weich.vertexShader=g.ganz.vertexShader=v
      g.weich.fragmentShader=w;g.ganz.fragmentShader=d
      g.weich.needsUpdate=g.ganz.needsUpdate=true
      paar.an=frei
    }
  }
})()
 const glanzwahl267=(function wahl267(){
 const s=new URLSearchParams(suchstand213)
 if(s.getAll('glanz267').length!==1||s.get('glanz267')!=='1'||
    ['gastkosten210','sonden225','xrampe236'].some(k=>s.getAll(k).some(x=>x!=='0')))return null
 const umgelegt=new WeakSet()
 const status=globalThis.__glanz267={gruppen:0,mitte:0,hinten:0}
 function fragment(m){
   const f=m.fragmentShader,l='vec3 l=achse(richtung);',h='strahl+=akzent*glanz*gerichtet*lack(n,v,l,rau*.62);'
   if(!m.isShaderMaterial||m.transparent||m.glslVersion!=='300 es'||!m.depthWrite||!m.depthTest||
      f.split(l).length!==3||f.split(h).length!==2||!f.includes('pow(h,k)*smoothstep(0.,.28,dot(n,l))')||
      !f.includes('vec3 saum=hi*.56+')||f.indexOf(h)>f.indexOf('vec3 saum=hi*.56+'))
      throw Error('Glanz 267, unerwartete Sonden')
   return f.replaceAll(l,l+'\n  if(dot(n,l)>0.){').replace(h,h+'\n  }')
 }
 return function(aktiv){
   status.gruppen=status.mitte=status.hinten=0
   for(const g of aktiv){
     const a=g.weich,b=g.ganz,fern=a.defines?.FERN
     if(!g.liste.length||![1,2].includes(fern))continue
     if(!umgelegt.has(g)){
       if(a===b||b.defines?.FERN!==fern)throw Error('Glanz 267, ungleiches Paar')
       const w=fragment(a),h=fragment(b)
       a.fragmentShader=w;b.fragmentShader=h
       a.needsUpdate=b.needsUpdate=true
       umgelegt.add(g)
     }
     status.gruppen++
     status[fern===1?'mitte':'hinten']+=g.liste.length
   }
 }
})()
 const wahl823=auswahl823(globalThis.location?.search)
 function zuordnen(p,i){
  const m=kleid207(vera182(lou181(modelle.get(p.id),p),p),p,haken.raum.id)
  // Nur vollständig unter dem festen Bildrand liegende Dreiecke auslassen.
  // Sämtliche Stufen sind Präfixe desselben unveränderten Nah-Index.
  const k=haken.raum.raum?.kamera
  const pult=k?.position?.[2]===2.05&&k.position[1]===0&&k.blick?.[2]===2.05&&k.blick[0]===k.position[0]&&k.blick[1]>0&&
   k.brennweite_mm===25&&k.sensor_breite_mm===36&&k.aufloesung?.[0]===1920&&k.aufloesung[1]===1200
  const unter=h=>p.z+.45*p.y+p.grosse*h<2.04
  const nah=p.stufe===0&&m.nah
  const stufe=pult&&nah&&(m.meta.id===p.id||m.meta.nahGefiltert)&&m.meta.nahStufen?.findLast(([h])=>unter(h))
  const kurz=!stufe&&pult&&nah&&m.nahKurz&&unter(m.meta.nahGrenze)
  const index=kurz?m.nahKurz:nah||m.indizes[p.stufe]
  const n=stufe?stufe[1]:index.count
  if(!Number.isInteger(n)||n<=0||n>index.count||n%3)throw Error('Ungültige Detailstufe '+p.id)
  const name=m.meta.id+'-'+p.stufe+(m.pass207?'Kleid207':'')+(m.lou181?'Lou':m.vera182?'V182':'')+(n!==index.count||kurz?'K'+n:'')
  let g=gruppen.get(name)
  if(!g){
   const fern=p.stufe<3?0:p.stufe<5?1:2
   const daten=p.leise?klein(m):m
   const geo=new T.InstancedBufferGeometry()
   g={id:p.id,stufe:p.stufe,liste:[],daten,start:-1}
   schmuck212(m)
   const [ix207,n207]=schnitt207(T,m,index,n)
   geo.setIndex(ix207);geo.setDrawRange(0,n207);g.dreiecke=n207/3
   for(const [n,at]of Object.entries(daten.attribute))geo.setAttribute(n,at)
   geo.instanceCount=0
   const parameter={
    defines:fern?{FERN:fern}:{},...(m.pass207?variante207.weich:shader),
    name:'Publikum '+name,glslVersion:T.GLSL3,wireframe:status.netz,
    uniforms:{...beleuchtung.uniforms,eliseNetz:{value:new T.Color(farben[g.stufe]).multiplyScalar(1.75)},uNetz:netz,
     ...(m.pass207?.uniforms),uMinaSchwarz,uVeraNetz,...zonen806(m.meta),uGast807:{value:profil807(m.meta.id)},uFigur:{value:namen.indexOf(g.id)},uGesicht:{value:m.textur},uSkelett:{value:skelett}},
    toneMapped:false,side:T.DoubleSide,depthTest:true,depthWrite:true
   }
   g.weich=new T.ShaderMaterial(parameter)
   g.ganz=new T.ShaderMaterial({...parameter,fragmentShader:m.pass207?variante207.ganz:deckend})
   if(fern)fernwahl210?.(g.weich,g.ganz)
   wahl823?.(g,m.pass207)
   saum3112?.material(g)
   g.mesh=new T.Mesh(geo,g.weich)
   g.mesh.renderOrder=g.stufe
   g.mesh.frustumCulled=false;g.mesh.name='Gast '+name;g.mesh.visible=false
   mesh.add(g.mesh)
   vcache211?.baue(m,g)
   gruppen.set(name,g)
   pult210?.gruppe(g)
  }
  if(!g.liste.length)aktiv.push(g)
  g.liste.push(i)
 }
 function raum(d){
  if(s.aus||M.film?.d===d)return
  if(M.film){M.film.an=false;M.film.sichtbar=false}
  for(const g of aktiv){g.liste.length=0;g.mesh.visible=false;g.mesh.geometry.instanceCount=0}
  aktiv.length=0;alt=tanzAlt=null;letzter=null;rufe=0;status.bilderImRaum=0
  haken.raum=schatten.haken.raum=d
  pult210?.raum(d)
  M.gast=d.id==='kisskat'?'kisskat':null
  uMinaSchwarz.value=Number(d.id==='berghall'||d.id==='sunrise')
  uVeraNetz.value=Number(d.id==='kisskat'&&optionen.vera==='kisskat')
  if(uVeraNetz.value&&!veraNetz){
   const original=s.modelle.get('platin')
   veraNetz=platinNetz(original)
   veraNetz.profile=original.profile
  }
  modelle.set('platin',uVeraNetz.value?veraNetz:s.modelle.get('platin'))
  M.szenenBlick=null;M.leute=[];M.posen=[]
  const leer=d.id==='gang'||d.id==='hof'||d.raum?.tanzflaeche===null
  gruppe=leer?null:tanzflaeche(anzahl,d,optionen)
  personen.splice(0,personen.length,...(gruppe?.personen??[]))
  gruppe=bestand207.fuelle(gruppe,d,personen,status,stufeFuer)
  standort209(d,personen,status)
  sicht674(d,personen,status)
  const plan2946=an2946&&personen.length===88&&gruppe?.mehr2946?sitze2946[kennung805(d,personen)]:null
  status.verteilung805=verteile805(d,personen)
  status.gaeste=personen.length;status.raum=d.id;status.ruhig=0;status.stufen.fill(0)
  if(an1153&&(d.id==='kstreet'||status.paar1153))Object.defineProperty(status,'paar1153',{
    value:d.id==='kstreet'?plaetze1153(personen):null,configurable:true
  })
  info853.geprueft=info853.duo=info853.fehler=0
  einlass177=hof177(T,d.id,personen.length>64?personen.slice(0,64):personen)
  const F=M.film={M,d,hoert:new URLSearchParams(suchstand213).get('tanz3d')==='neu',an:!leer,sichtbar:!leer,vera:optionen.vera,fensterplatz:optionen.fensterplatz,eigeneBoxen:optionen.eigeneBoxen,
   T:[],feiern:[],worte:new Map(),antworten:0,ab:0,schlag:0,moment:null}
  const typ807=typen807(d.id)
  const wahl806=auswahl806(d.id)
  const gesehen=new Set(['pink','glanz','platin','gold','locke','blaumann',...personen.filter(p=>p.figur).map(p=>p.id)])
  const kleiden2946=(p,i)=>{
   p.stufe=bestand207.stufe(p,stufeFuer(p));p.leise=sparsam&&p.stufe>=5
   p.stoff=mantel179(d,p)?-1:!p.figur&&gesehen.has(p.id)?(.037+((i+1)*.61803398875)%.957):0
   gesehen.add(p.id)
   p.antwort=0;p.nummer=i+1;p.fuesse=[[0,0,0],[0,0,0]]
   p.angebot=-1000;p.dauer=0;p.staerke=0
   besetze(F,p,modelle.get(p.id))
   p.look806=wahl806(p,i)
   p.typ807=typ807(p)
   zuordnen(p,i)
   status.stufen[p.stufe]++;status.ruhig+=Number(p.leise)
  }
  personen.forEach(kleiden2946)
  status.gaeste867=status.verteilung805?verteile867(d.id,personen):0
  if(aktiv877)status.farben877=status.verteilung805?verteile877(personen):0
  const alt2946=plan2946&&status.verteilung805&&personen.some(p=>p.typ807&&p.look806[0])?personen.slice():personen
  if(alt2946!==personen){
   gruppe.mehr2946(plan2946,kleiden2946)
   status.gaeste=personen.length
  }
  const hoehe2946=Math.max(kapazitaet207,personen.length)
  if(an2946&&hoehe2946!==skelett.image.height){
   skelett.dispose()
   buffer=new Float32Array(drei*hoehe2946)
   skelett.image={data:buffer,width:drei/4,height:hoehe2946}
   skelett.needsUpdate=true
  }
  teil2946.count=hoehe2946*16
  hinten197(T,aktiv,personen,status)
  vcache211?.bilanz(aktiv,status)
  belegung()
  sondenwahl225?.(aktiv,personen,status)
  glanzwahl267?.(aktiv)
  if(z210)plan210(aktiv,personen,d.raum?.kamera,z210)
  vier=leer?null:klatsch(d,personen[64]?.dicht796?personen.slice(0,64):personen,modelle)
  if(!leer)start207(F,alt2946,modelle,fuss)
  if(an883)status.haltung883=leer?0:start883(alt2946,status.farben877)
  if(plan2011&&!leer){const key2202=plan2011.get(personen[0]);if(key2202){plan2011.delete(personen[0]);gast2011(d,optionen,personen,status,key2202,F)}}
  schatten.besetzung()
  fernbericht192(status,personen,modelle)
  beleuchtung.raum(d)
  saum3112?.raum(d,personen,haken.plate)
  gast193?.leeren()
  pult191?.plaetze(personen.length>64?personen.slice(0,64):personen)
  test197=probe197(status,aktiv,personen,wahl197)
  einrichten=true
  try{M.zeichne({schlag:0},0,0,1)}finally{einrichten=false}
  alt=tanzAlt=null;letzter=null
 }
 const sprecher=p=>({wer:p.nummer,platz:limit(p.x/p.y*1333/960,-1,1),tiefe:limit((p.y-2.6)/8)})
 const da=p=>!p.zusatz207&&p.auf>.5&&Math.abs(p.x/p.y)<.64
 const M={mesh,status,personen,leute:[],posen:[],raum,dispose,
  vollzaehlig(){
   // Buehne._waerme hat die echten Programme jetzt auf dem Zielgerät
   // durchlaufen. Deren Vorlauf ist kein Spielbild.
   status.vorlauf+=status.bilder
   status.bilder=status.bilderImRaum=status.bewegung=0
   letzter=null
  },
  async tausche(d){if(!s.aus)await sonden(d,s.stop.signal)},
  schatten(){if(!s.aus){schatten.zeichne();gast193?.bild(personen)}},
  vorn3d(){return M.film.T.filter(g=>g.m.auf>0).map(g=>({person:g.wer.puppe,figur:g.figur,original:true,x:g.x,tiefe:g.tiefe}))},
  klatschplaetze(v){return vier?.klatschplaetze(v)??false},
  zurufer(zahl=1,{hinten=false}={}){
   const w=personen.filter(p=>da(p)&&(hinten?p.y>=4.8:p.y<5.4))
   if(!w.length)return []
   const w1=w[rufe++%w.length]
   return w.sort((a,b)=>Math.hypot(a.x-w1.x,a.y-w1.y)-Math.hypot(b.x-w1.x,b.y-w1.y)).slice(0,zahl).map(sprecher)
  },
  zuruf({stufe=1,schlag=status.schlag,dauer=2,platz=0,wer=null}={}){
   const l=Array.isArray(wer)?wer:[wer],w=personen.filter(da)
   if(!w.length)return
   const von=w.find(p=>l.includes(p.nummer))??(wer==null?w.reduce((a,b)=>Math.abs(sprecher(a).platz-platz)<Math.abs(sprecher(b).platz-platz)?a:b):null)
   if(!von)return
   for(const p of w){
    const dist=Math.hypot(p.x-von.x,p.y-von.y)
    if(l.includes(p.nummer)||p===von||stufe>=3||stufe>=2&&dist<1.5){
     p.angebot=schlag+dist*.17;p.dauer=limit(dauer,1.3,5);p.staerke=p===von?.8:.32;p.neben473=p!==von&&!l.includes(p.nummer)
    }
   }
  },
  serie({art,marke=1,schlag}={}){
   if(!Number.isFinite(schlag)||art!=='bestwert'&&art!=='marke'||['kisskat','housegarden','elise-yard'].includes(status.raum))return 0
   const alle=art==='bestwert',gruppe=personen.filter(p=>da(p)&&!p.figur&&p.y<(alle?6.5:5))
   if(!alle)gruppe.splice(marke>=3?3:2)
   gruppe.forEach((p,i)=>{
    p.angebot=schlag+(alle?(i%2?5:1):.7*i)+.25*(p.y-2.6)
    p.dauer=6;p.staerke=alle?.7:.15;p.neben473=!alle
   })
   return gruppe.length
  },
  zeichne(z,zeit,dt,hell){
   if(s.aus||z.ruht&&alt!==null)return
   const beat=Number.isFinite(z.schlag)?z.schlag:zeit*2
   const tanz=vier?.tanzbeat(z,beat)??beat
   const ds=alt===null?-1:beat-alt,schritt=tanzAlt===null?-1:tanz-tanzAlt
   const delta=ds===0?0:limit(dt||0,0,.12)
   const F=M.film
   for(const p of personen)p.dreh-=p.blick
   gruppe?.update(z,zeit,delta,hell)
   einlass177?.belegung(z,delta)
   for(const p of personen){
    const m=p.platz,b=M.szenenBlick
    m.auf=p.auf=p.visible===false?0:limit(p.alpha??1)
    if(p.rolle3d)p.rolle3d.K.flaeche.visible=p.auf>0
    if(ds<0&&alt!==null)p.angebot=-1000
    const alter=beat-p.angebot
    p.antwort=alter>0&&alter<p.dauer?Math.sin(alter/p.dauer*Math.PI)*p.staerke:0
    const blick=b?.m===m&&b.je===m.je&&p.auf>.5&&p.antwort<.1&&p.drop<.6
    m.pose=blick?b.pose:3*(p.nummer-1)
    const ziel=blick?(M.posen[b.pose]?.blick==='seite'?.54:Math.atan2(-p.x,p.y)-p.dreh):0
    p.blick+=(limit(ziel,-.7,.7)-p.blick)*(1-Math.exp(-delta*9))
    p.dreh+=p.blick
   }
   regie(F,z,beat,ds)
   const musik420=dynamik420(F.musik420??={},z,beat,ds)
   musik420.ruhe473=ruhe473(musik420,F,z,ds)
   if(an2010&&status.raum==='elise-indoor')musik420.frei2010=frei2010(F,z,musik420,ds)
   if(aktiv1545&&(status.raum==='berghall'||musik420.fern1545))musik420.fern1545=pegel1545(musik420,frei1545(status.raum,F,z,musik420,ds))
   status.musik420=musik420.aktiv?musik420.ziel:null
   status.takt420=musik420.aktiv?musik420.takt:null
   if(F.duo207)takt207(F,z,tanz,schritt,ds)
   status.sichtbar=status.dreiecke=status.zeichenbefehle=status.einlass=status.haende=0
   pult210?.bild()
   status.aktiveStufen.fill(0)
   const an853=aktiv853(konfig853,status.raum,personen)
   if(info853.aktiv!==an853){
     info853.aktiv=an853
     status.fluss841=an853?beide853:mess841
     status.takt849=an853||aktiv849
   }
   const ganz853=an853?poseNeu841Takt849:pose
   const arm853=an853?arm207Neu841Takt849:arm207
   for(const g of aktiv){
    const m=g.daten
    let i=0,einlass=false
    const ordne210=z210?.aktiv&&!einrichten&&!status.netz
    const slots210=ordne210&&g.slots210&&voll210(g,personen)
    for(const nr of g.liste){
     const p=personen[nr]
     if(p.rolle3d)rolle(F,p,z,ds,tanz,schritt)
     person420(p,musik420,beat,ds,!!(p.rolle3d&&(F.feiern?.some(v=>v.nr===p.rolle3d.nr&&beat>=v.ab)||(F.szenenTempo&&(!F.szenenTempo.nr1302||F.szenenTempo.nr1302===p.rolle3d.nr))||F.wiedersehen||F.dachHand||p.rolle3d.anteil>0)||
       p.antwort>.09&&!p.neben473||p.blick&&Math.abs(p.blick)>.25||z.tanz260||z.vier||z.handschluss||z.moment==='ende'))
     if(!p.auf)continue
     if(p.auf<1)einlass=true
     if(p.drop>.4)status.haende++
     const dreh473=p.zusatz207?p.dreh-.65*p.ruhe473*(p.dreh-p.basis207):p.dreh
     const cos=Math.cos(dreh473),sin=Math.sin(dreh473)
     if(konfig853==='probe')vergleich853(info853,buffer,nr*drei,m,p,tanz,cos,sin)
     else tanzen(buffer,nr*drei,m,p,tanz,cos,sin,ganz853,arm853)
     const ziel210=slots210?p.slot210:i
     g.platz.setXYZW(ziel210,p.x,p.z,-p.y,nr)
     g.blick.setXYZW(ziel210,cos,-sin,p.grosse,p.auf)
     if(an1153&&status.raum==='kstreet'&&(p===status.paar1153[0]||p===status.paar1153[1])){
       const b1153=p.bogen1153??={l:[0,0,0],r:[0,0,0],s:null}
       b1153.anker=anker1153(m,ankerSpeicher1153??=new WeakMap())
       b1153.cos=cos;b1153.sin=sin
     }
     p.instanz=ziel210;i++
    }
    const geo=g.mesh.geometry
    geo.instanceCount=i;g.mesh.visible=i>0
    if(z210?.aktiv)g.mesh.renderOrder=ordne210&&!einlass?g.ordnung210:g.stufe
    if(!i)continue
    // Beim Einrichten lädt die Bühne zuerst den Einlass-Shader. In ihren
    // hellen Proberunden danach wärmt sie auch den deckenden Shader auf.
    g.mesh.material=test197?.gruppe===g?test197.material(z,einrichten,einlass):(einrichten||einlass?g.weich:g.ganz)
    if(einlass177&&!status.netz&&(einrichten||einlass))einlass177.zeige(g,status,i)
    if(einlass)status.einlass++
    status.aktiveStufen[g.stufe]+=i
    status.zeichenbefehle++
    status.sichtbar+=i
    status.dreiecke+=i*g.dreiecke
   }
   vier?.update(z,beat,buffer,delta)
   if(an1153&&status.raum==='kstreet'){
     messen1153(status.paar1153[0],buffer,drei,z.schlag,fuss)
     messen1153(status.paar1153[1],buffer,drei,z.schlag,fuss)
   }
   beleuchtung.update(z,zeit,delta,hell)
   saum3112?.bild(z,haken.plate)
   pult191?.licht(z)
   for(const g of aktiv){
    if(!g.mesh.visible)continue
    for(const nr of g.liste){
     const p=personen[nr]
     if(!p.auf)continue
     if(p.rolle3d)lichtfarbe(F,p,z,beleuchtung)
     g.ton.setXYZW(p.instanz,p.ton[0]*p.farbe[0],p.ton[1]*p.farbe[1],p.ton[2]*p.farbe[2],p.stoff)
     g.look806.setXYZW(p.instanz,p.look806[0],p.look806[1],p.look806[2],p.haar877??p.typ807)
    }
   }
   if(pose210)pose210.aktualisiere(personen)
   if(status.sichtbar){
    if(an2946){
     instanzen.clearUpdateRanges()
     if(teil2946.count<instanzen.array.length)instanzen.updateRanges.push(teil2946)
    }
    instanzen.needsUpdate=true;skelett.needsUpdate=true
   }
   status.instanzBytes=status.sichtbar?teil2946.count*4:0
   status.rigBytes=status.sichtbar?buffer.byteLength:0
   alt=beat;tanzAlt=tanz
   status.schlag=beat;status.szene=z.moment||''
   status.nahe=personen[0]?.drop??0;status.sekunden=zeit
   if(einrichten)status.aufbau++
   else{status.bilder++;status.bilderImRaum++}
   status.licht=0
   if(z.licht?.length)for(let i=0;i<z.licht.length;i++)status.licht+=z.licht[i]
   const kopf=!einrichten&&personen[0]?.auf?buffer[44*8+2]:null
   if(letzter!==null&&kopf!==null)status.bewegung+=Math.abs(letzter-kopf)
   letzter=kopf
   if(!Number.isFinite(status.bewegung))throw Error('Ungültige Skelettbewegung')
  }}
 raum(haken.raum)
 vorbereiten204(M,aktiv)
 window.addEventListener('keydown',netzTaste,true)
 globalThis.elise3d=status
 return M
}

function auswahl806(raum,suche=suchstand213){
 const q=new URLSearchParams(suche)
 const aus=[0,0,0]
 if(q.get('garderobe806')==='0'||q.get('material')==='0'||raum==='kisskat')return ()=>aus
 // Oberstoff, Futter bzw. Unterhemd, Hose. Aus zehn Oberteilen pro Ort
 // wählt jedes Modell in einer anderen Reihenfolge, ohne frühe Wiederholung.
 // Die letzten drei Spalten sind Anteile in Zehnteln für Glanz, Passe und
 // eine schräge Teilung. Die übrigen Teile behalten ihren einfarbigen Stoff.
 const stoff={
  barn:['c99045 647b8d af4d42 374342 d0b990 608578 795556 9b734e 496083 dab594','e2c99d 3e4246 ac5d40 94ad9c','35425b 876844 4b5a67 48332d',0,4,0],
  'elise-yard':['558897 d98455 e0b663 486554 b76272 35373f b9be95 806889 497378 a84634','f0d7ae 2d4749 c76139 d79861','364254 626b68 886c50 42373d',1,5,1],
  'elise-indoor':['272739 406076 484257 363e42 698899 394554 87516c 33313e 606689 325b5c','a4abbf 242934 7f546b 547a81','1d2027 313746 424459 2a363a',2,2,0],
  waterbridge:['253641 9ca9aa 30333c 3c6065 6e6468 26232d 636c85 414852 b0a597 36314c','c7c7b9 262832 647373 817d89','232831 484c56 34373c 2a3a43',2,1,0],
  trezor:['212226 43505a 343b36 2b3544 68554a 32333b 754332 55605f 33445a 29262e','ba653b 272932 8699a2 5d6355','272732 394546 303544 4c4a43',3,5,0],
  rombus:['222831 526878 2f3035 465242 38465b 68414d 23222b 325d62 373942 595b69','a7b3ba 1e252b 79524a 718380','21232b 303944 424a48 2e2f37',4,4,2],
  globe:['77402f 344453 ad6841 5d4845 946f44 734354 303233 aa8762 453140 627066','d5b27d 452c32 79472b 454451','2b272e 453734 474852 4c3a33',3,3,1],
  housegarden:['c26b38 317b77 b580a0 dfaa4b 5b538c 50623f b64055 5586aa 945537 86447a','e9be68 412e55 5ba99b dd725b','46324b 3a5b67 6a5343 4d4b68',2,6,3],
  kstreet:['b04374 5951a1 c45535 287276 e29f4b 405c91 9b4571 7c9657 382d4a 8d5850','e6aa48 54adac 482c54 e38188','30273f 464f76 504046 334d59',3,7,5],
  berghall:['17181c 303039 242630 3b4858 22252a 53303a 202023 384049 28282f 1b2028','777f87 151519 3a4855 33282e','191b21 282932 354253 292627',5,2,0],
  sunrise:['a29a8d 665f78 3b465b a27776 7f949c 58464c 36424a 95705e 667874 b2a8b8','d3c4b5 3c3942 819ca3 ab8274','414350 494044 52616b 352e37',3,2,1]
 }
 if(!Object.hasOwn(stoff,raum))return ()=>aus
 const [oben,innen,unten,glanz,passe,diagonal]=stoff[raum]
 const farbe=s=>s.split(' ').map(n=>parseInt(n,16))
 const a=farbe(oben),b=farbe(innen),c=farbe(unten),zaehler=new Map()
 const zuletzt=Array(10).fill(-1)
 return (p,i)=>{
  if(p.figur||p.rolle3d||p.rolle||p.stoff<0||p.id==='glanz'&&i<6&&p.y<4.25)return aus
  const modell=zaehler.get(p.id)??{n:0,belegt:0}
  zaehler.set(p.id,modell)
  const n=modell.n++
  if(n%10===0)modell.belegt=0
  const start=p.id.charCodeAt(0)+p.id.charCodeAt(p.id.length-1)+(raumStartwerte[raum]?.blick ?? raum.length)
  // Erst alle Farben des eigenen Schnitts nutzen. Von den freien die
  // am längsten nicht vergebene wählen, auch bei wechselnden Modellen.
  let j=-1
  for(let m=0;m<10;m++){
   const t=(start+7*n+3*m)%10
   if((modell.belegt&(1<<t))===0&&(j<0||zuletzt[t]<zuletzt[j]))j=t
  }
  modell.belegt|=1<<j
  zuletzt[j]=i
  const k=(i+3*n+start)%10
  return [a[j]*((j+3*start)%10<glanz?-1:1),
          b[(n+start+Math.floor(n/10))%4]*(k<passe?-1:1),
          c[(Math.floor(n/2)+i)%4]*(k<diagonal?-1:1)]
 }
}
function zonen806(meta){
 const hoch={blaumann:1495,flecht:1398,gelb:1284,glanz:1593,gold:1367,grosser:1841,
  kette:1614,locke:1499,muetze:1590,pink:1390,platin:1542,tinte:1599,tuerkis:1493,zopf:1460}
 let von=0,top,hemd,hose
 for(const [name,,n] of meta.teile??[]){
  if(name==='oberteil')top=[von,von+n]
  if(name==='hemd')hemd=[von,von+n]
  if(name==='hose')hose=[von,von+n]
  von+=n
 }
 if(!top||!hose||!Object.hasOwn(hoch,meta.id)||hemd&&hemd[0]!==top[1])
  return {uTop806:{value:[0,0,0,0]},uHose806:{value:[0,0]}}
 return {uTop806:{value:[...top,hemd?.[1]??top[1],1000/hoch[meta.id]]},uHose806:{value:hose}}
}

function profil807(id){
 const plan={
  flecht:[1.535,261,324,-.01],gelb:[1.414,260,327,.09],
  kette:[1.749,261,303,-.01],muetze:[1.721,278,308,-.12],
  tinte:[1.744,254,300,.01],tuerkis:[1.636,264,298,-.02],
  zopf:[1.600,263,271,-.07]
 }
 if(!Object.hasOwn(plan,id))return [0,0,0,0]
 const [hoehe,x,y,m]=plan[id]
 return [hoehe,x/512,y/512,m]
}
function typen807(raum,suche=suchstand213){
 const q=new URLSearchParams(suche)
 if(['gast807','material','gesicht'].some(k=>q.get(k)==='0'))return ()=>0
 const folge=new Map()
 return p=>{
  if(p.figur||p.rolle||p.rolle3d||p.stoff<0||!profil807(p.id)[0])return 0
  // Die Nummer folgt der Person auch bei kompaktem Einlass oder einer
  // anderen Zeichenreihenfolge. Kein neuer Wurf bei Licht- oder Taktwechsel.
  const n=folge.get(p.id)??0
  folge.set(p.id,n+1)
  return 1+((raumStartwerte[raum]?.gesicht ?? raum.charCodeAt(0)+3*raum.length)+p.id.charCodeAt(0)+37*n)%127
 }
}
function gastShader807(shader,suche=suchstand213){
 const q=new URLSearchParams(suche)
 if(['gast807','material','gesicht'].some(k=>q.get(k)==='0'))return
 function vor(s,a,t){
  if(s.split(a).length!==2)throw Error('Gast 807, Materialanschluss '+a)
  return s.replace(a,()=>t+a)
 }
 let vs=shader.vertexShader,fs=shader.fragmentShader
 // Erst das fertige Farbprogramm anfassen. Der grobe Schattenatlas
 // und die festen Platz- und Regieprofile bleiben beim Ausgangsnetz.
 const pos=vs.includes('vec3 ort=rollen(q,pos179)+')?'pos179':'position'
 const anker='vec3 ort=rollen(q,'+pos+')+'
 vs=vor(vs,'in vec4 aLook806;',`
uniform vec4 uGast807;
flat out float vGast807;
`)
 vs=vor(vs,anker,`
 vec3 ort807=${pos};
 vGast807=aLook806.w;
 if(vGast807>0.){
  float h807=position.z-uGast807.x;
  if(h807>-.54){
   // Derselbe sanfte Übergang an Hals, Kinn, Ohr, Brille und Haaransatz.
   // Das Rig nimmt den veränderten Ruhepunkt durch die ganze Drehung mit.
   vec3 mass807=fract(vGast807*vec3(.618034,.414214,.732051))-.5;
   float kopf807=smoothstep(-.153,-.066,h807);
   float rumpf807=(1.-kopf807)*smoothstep(-.54,-.205,h807)
                 *(1.-smoothstep(.215,.395,abs(position.x)));
   ort807.x*=1.+.135*mass807.x*kopf807+.13*mass807.y*rumpf807;
   ort807.z+=.092*mass807.z*h807*kopf807;
   // Nur oberhalb der Stirn etwas mehr Volumen. Kurze Stoppeln bleiben
   // flach. Beim Wollrand darf die Spitze nach links oder rechts fallen.
   bool muetze807=uFigur==8. && aMaterial==2. && h807>-.055;
   if((aMaterial==4. || muetze807) && uFigur!=11.){
    float spitze807=smoothstep(.042,.142,h807);
    ort807.x+=(muetze807?.046:.024)*mass807.y*spitze807;
    ort807.z+=(muetze807?.032:.019)*(.5+mass807.x)*spitze807;
   }
  }
 }
 `).replace(anker,'vec3 ort=rollen(q,ort807)+')
 vs=vor(vs,' vBoden=aPlatz.y;',`
 if(vGast807>0.){
  float h807=position.z-uGast807.x;
  float ton807=fract(vGast807*.334179);
  if(aMaterial==4.){
   // Ansatz und aufgehellte Spitzen. Die Helligkeitszeichnung der
   // vorhandenen Strähnen bleibt unter den Lichtquellen sichtbar.
   vec3 haar807=ton807<.23?vec3(.018,.012,.013):
                ton807<.44?vec3(.095,.037,.020):
                ton807<.64?vec3(.045,.033,.027):
                ton807<.80?vec3(.196,.073,.035):
                ton807<.93?vec3(.266,.178,.097):vec3(.098,.057,.091);
   float licht807=smoothstep(.026,.143,h807+.49*position.x);
   float faser807=.72+min(.9,dot(aFarbe.rgb,aFarbe.rgb)*.55);
   if(uFigur==11.)haar807*=.43;
   vFarbe=haar807*(.77+.64*licht807)*faser807*aTon.rgb;
  }else if(uFigur==8. && aMaterial==2. && h807>-.055){
   vec3 wolle807=ton807<.25?vec3(.024,.022,.030):ton807<.5?
       vec3(.24,.062,.032):ton807<.75?vec3(.027,.091,.092):vec3(.32,.23,.106);
   vFarbe=wolle807*(.63+dot(aFarbe.rgb,aFarbe.rgb)*.32)*aTon.rgb;
  }else if(aMaterial==8.){
   vFarbe*=ton807<.5?vec3(.65,.94,1.08):vec3(1.15,.84,.63);
  }
 }
`)
 fs=vor(fs,'uniform float uFigur;',`
uniform vec4 uGast807;
flat in float vGast807;
`)
 // Nur innerhalb der bereits abgetasteten Gesichtstextur im Nahprogramm.
 // Bartstoppeln sind Bestandteil dreier Vorlagen. Lippen, Augen und die
 // übrige Haut bleiben außerhalb des jeweiligen lokalen Farbauftrags.
 fs=vor(fs,'    farbe=mix(farbe,hautfarbe,deckung);',`
    if(vGast807>0. && haut && nah>.001 && deckung>.02){
      vec2 m807=punkt-uGast807.yz;
      m807.y-=m807.x*uGast807.w;
      float w807=fract(vGast807*.259813);
      if(uFigur==6. || uFigur==8. || uFigur==11.){
        float kinn807=b166Fleck(m807-vec2(0.,.054),vec2(.186,.107));
        float mund807=b166Fleck(m807,vec2(.110,.036));
        float stoppeln807=1.-smoothstep(.12,.45,hautfarbe.r);
        hautfarbe*=1.+(w807-.5)*.84*kinn807*(1.-mund807)*stoppeln807*nah;
      }else{
        float lippe807=b166Fleck(m807,vec2(.098,.027));
        vec3 ton807=w807<.36?vec3(.82,.56,.67):w807<.71?
                    vec3(1.08,.91,.78):vec3(.74,.67,.91);
        hautfarbe*=mix(vec3(1.),ton807,lippe807*nah);
      }
    }
`)
 if(aktiv877)vs=vs.replace('vGast807=aLook806.w;','vGast807=floor(aLook806.w);')
   .replace('float ton807=fract(vGast807*.334179);','float ton807=fract(vGast807*.334179); float farbe877=fract(aLook806.w); if(farbe877>0. && (aMaterial==4. || (uFigur==8. && aMaterial==2. && h807>-.055)))ton807=farbe877;')
 shader.vertexShader=vs
 shader.fragmentShader=fs
}

function packen210(a,b,dst){
 const ende=b+160
 for(let i=b;i<ende;i+=8){
  const x=a[i],y=a[i+1],z=a[i+2],w=a[i+3]
  const norm=x*x+y*y+z*z+w*w
  if(!(norm>.9999&&norm<1.00002&&Math.abs(a[i+4])<1.999&&Math.abs(a[i+5])<1.999&&
     Math.abs(a[i+6])<1.999&&Math.abs(a[i+7])<1.999))return false
  // Die maximale Änderung des Skalarprodukts zweier Einheitsquaternionen
  // liegt unter 0,00007. Bei fast orthogonalen Gelenken keine Rundung.
  for(let j=b;j<i;j+=8)
   if(Math.abs(x*a[j]+y*a[j+1]+z*a[j+2]+w*a[j+3])<.00012)return false
 }
 for(let i=b;i<ende;i+=8){
  dst[i]=(Math.round(a[i+4]*16383.5)&65535)|(Math.round(a[i+5]*8191.75)<<16)|0x40000000
  dst[i+1]=(Math.round(a[i+6]*16383.5)&65535)|(Math.round(a[i+7]*16383.5)<<16)
  dst[i+2]=(Math.round(a[i]*32767)&65535)|(Math.round(a[i+1]*32767)<<16)
  dst[i+3]=(Math.round(a[i+2]*32767)&65535)|(Math.round(a[i+3]*32767)<<16)
 }
 return true
}
function rig210(T,a,h,modus){
 const fern=modus==='fern',bits=fern?new Uint32Array(a.buffer,a.byteOffset,a.length):null
 const daten=fern?new Uint32Array(a.length):a
 const textur=new T.DataTexture(daten,106,h,fern?T.RGBAIntegerFormat:T.RGBAFormat,fern?T.UnsignedIntType:T.FloatType)
 const info={modus,gepackt:0,geschuetzt:0,ungepackt:0,bytes:daten.byteLength}
 function aktualisiere(personen){
  info.gepackt=info.geschuetzt=info.ungepackt=0
  if(!fern)return
  daten.set(bits)
  for(let i=0;i<personen.length;i++){
   const p=personen[i]
   if(!(p.auf>0))continue
   if(!p.leise||p.stufe<5||p.reihe<=2||p.rolle||p.rolle3d||p.figur||p.nummer!==i+1){info.ungepackt++;continue}
   if(packen210(a,i*424,daten))info.gepackt++
   else info.geschuetzt++
  }
 }
 return {info,textur,aktualisiere}
}

const aktiv854=new URLSearchParams(globalThis.location?.search).get('tanz854')!=='0'
const aktiv907=new URLSearchParams(globalThis.location?.search).get('atem907')!=='0'
const aktiv829=new URLSearchParams(globalThis.location?.search).get('bewegung829')!=='0'
function dynamik420(h,z,beat,ds){
 // Vor den frühen Rückgaben für eine noch ladende Platte. Die Uhr und
 // die Musikdaten bleiben unverändert, auch bei einer Pause oder Suche.
 const frei907=aktiv907&&z.wasserruhe===true&&(z.moment==='groove'||z.moment==='break')
 if(frei907||h.atem907>0){
   if(!(ds>=0&&ds<4))h.atem907=Number(frei907)
   else h.atem907=frei907?Math.min(1,(h.atem907??0)+ds):Math.max(0,h.atem907-2*ds)
 }
 const p=z.puls,d=p?.deck,id=d?.stueck
 const frei829=aktiv829&&(z.moment==='break'||z.moment==='groove')&&
   !z.wasserruhe&&!z.getragen&&z.bogen!=='handruhe'&&!z.vier&&!z.handschluss&&!z.tanz260
 const alt829=h.folge829
 if(alt829&&!(frei829&&ds>=0&&ds<=.5&&beat>=alt829.bis&&beat-alt829.bis<=.5&&
     (!d||d.laeuft&&d===alt829.deck&&id===alt829.id)))h.folge829=null
 const aus=()=>{h.aktiv=false;h.platte=null;h.ziel=1;h.anfang=-1e9;return h}
 if(!p?.echt||!id||!d.laeuft||!Number.isFinite(beat)||typeof d.taktBei!=='function')return aus()
 const takt=d.taktBei(beat),i=Math.floor(takt+1e-6),e=id.energieJeTakt?.[i]
 if(!(e>=0&&e<=1)||!Array.isArray(id.abschnitte))return aus()
 const neu=h.platte!==id||!(ds>=0&&ds<4)
 if(neu)Object.assign(h,{platte:id,abschnitt:null,kick:0,tief:0,anfang:-1e9})
 let abs=h.abschnitt
 if(!abs||i<abs.von||i>=abs.bis)abs=h.abschnitt=id.abschnitte.find(a=>i>=a.von&&i<a.bis)
 const delta=neu?0:ds
 const gr=x=>x>1?1:x>0?x:0
 const schlag=gr(p.kick),bass=gr(p.bass)
 h.kick=Math.max(schlag,h.kick*Math.exp(-delta*.64))
 h.tief=Math.max(bass,h.tief*Math.exp(-delta*.84))
 const drums=gr(((id.pegelJeTakt?.schlagzeug?.[i]??-32)+36)/22)
 const grund=gr((e-.24)/.57)
 const puls=gr(h.kick*1.1+h.tief*.68+.22*gr(p.hihat)+.13*gr(p.klatsche))
 const struktur=abs?.art
 const bruch=struktur==='break'||z.moment==='break'
 const auf=struktur==='aufbau'||z.moment==='aufbau'
 const fort=struktur==='aufbau'?gr((takt-abs.von)/Math.max(.5,abs.bis-abs.von)):gr(z.fortschritt)
 let ziel=gr(.05+.39*grund+.31*puls+.25*drums)
 if(bruch)ziel=Math.min(ziel,.14+.17*grund+.085*puls)
 if(auf)ziel=Math.min(ziel+.21*fort,.28+.36*fort)
 if(z.moment==='halt'||z.getragen)ziel=.105
 if(z.moment==='einlass')ziel=Math.min(.57,ziel)
 if(puls<.08&&drums<.20)ziel=Math.min(ziel,.20+.085*gr(p.stimme))
 // Kein Sprung allein aufgrund einer Taktmarke. Den Einsatz hört man
 // wirklich erst mit der Rückkehr der tiefen Frequenzen.
 if(!bruch&&!auf&&z.moment!=='halt'&&puls>.43&&e>.53&&
    (struktur==='hoehepunkt'||z.moment==='drop')){
   if(h.letzteKraft<.47||h.vorher==='aufbau'||h.vorher==='break')h.anfang=beat
   ziel=Math.max(ziel,.92+.08*puls)
 }
 // Leise Stellen und Ausklänge dürfen nicht mit voller Höhe tanzen.
 // Die ersten acht Schläge nach der Rückkehr der Kick tragen alle.
 const ankunft=Math.min(1,Math.max(0,1-(beat-h.anfang-5)/4))
 h.gipfel=Math.max(ankunft,bruch||auf||z.moment==='halt'?0:
    z.moment==='drop'?1:struktur==='hoehepunkt'?.63:0)
 if(z.tanz260||z.vier||z.handschluss||z.moment==='ende')ziel=1
 h.aktiv=true;h.takt=i;h.vorher=struktur;h.letzteKraft=ziel;h.ziel=ziel
 // Nur den Anteil der laufenden Pose anheben. Während der Handruhe,
 // bei Szenen und am Drop bleibt die ursprüngliche Mischung bestehen.
 h.schritt795=0
 if(h.folge829&&(e>.32||drums>.32||puls>.43||h.gipfel>0))h.folge829=null
 h.pause795=-1
 if(neu)h.still795=null
 h.spuren854=false
 const still=e<.26&&puls<.10&&drums<.20&&gr(p.stimme)<.15
 if(z.getragen||z.wasserruhe||z.bogen==='handruhe'||z.vier||z.handschluss||
    z.tanz260||z.moment==='ende'){
   h.still795=null
 }else if(z.moment==='drop'||struktur==='hoehepunkt'||z.moment==='rollen'&&z.zweiter||h.gipfel>0){
   if(aktiv854&&z.moment!=='halt'){
     h.schritt795=.52
     // Beim Ende der Drop-Regie keine zweite Pause in derselben Stille.
     h.still795=still?(h.still795??beat):null
   }else h.still795=null
 }else{
   if(aktiv854&&z.moment!=='halt'){
     h.spuren854=true
     h.boden854=Math.max(h.kick,h.tief)
     h.hoch854=Math.max(gr(p.hihat),gr(p.klatsche))
     h.stimme854=gr(p.stimme)
   }
   if(still){
     h.still795??=beat
     if(frei829){
       const f=h.folge829??={ab:h.still795,deck:d,id}
       f.bis=beat
     }
     h.pause795=beat-h.still795
   }else if(e>.32||puls>.22||drums>.32||gr(p.stimme)>.32)h.still795=null
   h.schritt795=still?.62:Math.min(1,.70+.26*ziel+(auf?.09*fort:0))
 }
 return h
}
function person420(p,h,beat,ds,geschuetzt){
 const nr=p.nummer||1
 const f=(nr*.61803398875)%1
 const hoch=beat-h.anfang
 const leicht=p.neben473&&p.antwort>0
 const jetzt=h.aktiv&&!geschuetzt
 const ruhe=geschuetzt?0:Math.max(jetzt?h.ruhe473??0:0,h.atem907??0)
 p.ruhe473=ruhe
 p.arm473=leicht?ruhe*p.antwort:0
 let ziel=jetzt?h.ziel:1
 const frei829=h.folge829&&!geschuetzt&&!p.figur&&!p.rolle&&!p.rolle3d&&!p.tanz207
 if(frei829&&!h.aktiv&&!leicht&&p.tanz420!=null)ziel=p.tanz420
 if(jetzt&&h.schritt795>ziel){
   // Einmal kurz auspendeln, je nach Person etwas später. Der Clip
   // läuft durch, auch wenn die Stille mehrere Takte dauert.
   const t=(frei829&&h.pause795>=0?beat-h.folge829.ab:h.pause795)-.8*f
   const pause=t>0&&t<2?Math.min(1,2*t,2*(2-t)):0
   if(h.spuren854){
     // Manche bleiben mit dem Gewicht auf dem Bass, andere nehmen die
     // hohen Schläge oder die Stimme mit. Die vorhandene Glättung folgt.
     const spur=nr%3===0?h.boden854:nr%3===1?h.hoch854:h.stimme854
     const schritt=Math.min(1,h.schritt795+.095*spur)
     ziel+=(schritt-ziel)*(1-pause*(.40+.34*f))
   }else ziel+=(h.schritt795-ziel)*(1-pause)
 }
 if(jetzt){
   // Kein anderer Takt für den Fuß. Verschiedene Menschen setzen über
   // acht Takte an unterschiedlichen Stellen Schultern und Arme stärker ein.
   const phrase=.5+.5*Math.cos(.19634954084936207*beat+nr*2.39996323)
   const raum=1-h.gipfel
   const profil=(nr*17%29)/28
   const pause=phrase*phrase*(.04+profil*.18)
   const sparsam=p.tanz207?0:(.047+profil*.116)
   ziel*=1-(.24+.76*raum)*(sparsam+pause)
   if(hoch>=0&&hoch<.055+.48*f)ziel=Math.min(ziel,.54)
   ziel+=Math.min(.11,1-ziel)*(.63*Math.sin(.53*beat+nr*1.73)+.65*(f-.5))
   ziel=Math.min(1,Math.max(.055+.07*f,ziel))
   // Kleine Marke oder eine Antwort aus der Nachbarschaft. Bei vollem
   // Pegel bleibt der alte Einsatz erhalten. Leise antwortet der Arm.
   if(leicht&&p.antwort>.09)ziel+=(1-ziel)*(1-ruhe)
 }
 if(aktiv1545&&h.fern1545>0)ziel=kraft1545(p,h,geschuetzt,ziel)
 if(h.atem907>0&&!geschuetzt){
   const klein=Math.min(ziel,.12+.07*f+.12*ziel)
   ziel+=(klein-ziel)*h.atem907
 }
 if(!(ds>=0&&ds<4)||p.tanz420==null)p.tanz420=ziel
 else if(ds>0){
   const tau=ziel>p.tanz420?(hoch>=0&&hoch<3?.105+.20*f:.33+.26*f):.55+.89*f
   p.tanz420+=(ziel-p.tanz420)*(1-Math.exp(-ds/tau))
 }
 if(p.platz2010)p.hub2010=vorlauf2010(p,h,beat,geschuetzt)
 if(p.platz2466)p.impuls2466=auftakt2466(p,h,beat,ds,geschuetzt)
 return p.tanz420
}
function stand420(m,breite){
 if(m.anker420!=null)return m.anker420
 const c=m.clips.groove,n=c.length/breite
 const v=[0,0,0],nullpunkt={x:0,y:0,z:0,grosse:1},profil=m.profile?.groove
 let best=Infinity,at=0
 for(let i=0;i<n;i+=3){
   fuss(c,i*breite,nullpunkt,m.meta.fuesse[0],v,1,0)
   const l=v[2]
   fuss(c,i*breite,nullpunkt,m.meta.fuesse[1],v,1,0)
   const h=profil?.kopf[i],r=profil?.umriss[i]
   const score=3.5*Math.max(l,v[2])+1.35*Math.abs(l-v[2])+
     (h&&r?.length?Math.max(0,r[1]-h[2])+Math.max(0,r[3]-h[3])+.25*Math.abs(h[0])+.7*Math.abs(h[2]-h[3]):0)
   if(score<best){best=score;at=i}
 }
 return m.anker420=at/15
}
function ruhe473(h,F,z,ds){
 if(!h.aktiv||F.moment==='drop'||z.moment==='drop'||z.moment==='rollen'&&z.zweiter||
    z.tanz260||z.vier||z.handschluss||z.moment==='ende')return 0
 const x=Math.min(1,Math.max(0,(.52-h.ziel)/.32)),ziel=x*x*(3-2*x)
 if(h.ruhe473==null||!(ds>=0&&ds<4))return ziel
 return h.ruhe473+(ziel-h.ruhe473)*(1-Math.exp(-ds/(ziel>h.ruhe473?.65:.24)))
}

function kostuem627(variante,suche){
 const werte=new URLSearchParams(suche).getAll('gastzeit627')
 if(!variante||(werte.length&&(werte.length!==1||werte[0]!=='1')))return variante
 const vs=variante.weich.vertexShader
 // In stoff207 steht die Zuweisung außerhalb der Materialwahl. Sie folgt
 // auch auf Veras Ausnahme. Die Interpolation hat damit an allen drei
 // Ecken den Wert -1. floor(-1 + .5) ist selbst mit Rundungsfehlern -1.
 const fest='\n b166Ruhe.w=-1.;\n vUV=aFotoUV;'
 const i=vs.indexOf(fest)
 if(i<0||i!==vs.lastIndexOf(fest)||vs.slice(i+fest.length).includes('b166Ruhe')||
    !vs.includes('flat out vec4 vSamt207;')||!vs.includes('b166Ruhe=vec4(position,original ? uFigur : -1.);'))
  throw Error('Gastzeit 627: unbekannter Kostüm-Vertexshader')
 function spezial(fs){
  const rolle='int rolle=int(floor(b166Ruhe.w+.5));'
  if(fs.split(rolle).length!==2||!fs.includes('flat in vec4 vSamt207;')||
     !fs.includes('if(rolle>=0 && nah>.001)')||!fs.includes('vec3 ort=b166Ruhe.xyz;'))
   throw Error('Gastzeit 627: unbekannter Kostüm-Fragmentshader')
  return fs.replace(rolle,'const int rolle=-1; /* gastzeit627 */')
 }
 return {...variante,weich:{...variante.weich,fragmentShader:spezial(variante.weich.fragmentShader)},
  ganz:spezial(variante.ganz)}
}

function verteile867(id,personen,suche=globalThis.location?.search){
 if(id==='barn'||new URLSearchParams(suche).get('gaeste867')==='0')return 0
 const gaeste=[],anzahl=new Map(),farben=new Map()
 const nmax=personen.length,w=new Float64Array(nmax*nmax)
 for(const p of personen){
   if(!(p.typ807>0)||p.figur||p.rolle||p.rolle3d)continue
   const n=anzahl.get(p.id)??0
   anzahl.set(p.id,n+1)
   // Dieselben sechs Haarfarben und vier Mütztöne wie gastShader807.
   const ton=(p.typ807*.334179)%1
   const haar=p.id==='muetze'?Math.floor(4*ton):
     ton<.23?0:ton<.44?1:ton<.64?2:ton<.80?3:ton<.93?4:5
   const x=1333*p.x/p.y,y=1333*(p.z+profil807(p.id)[0]*p.grosse-2.05)/p.y
   const farbe=Math.abs(p.look806[0])
   if(!farben.has(farbe))farben.set(farbe,6+farben.size)
   if(farben.size>10)return 0
   const g={p,x,y,haar,hemd:farben.get(farbe),block:Math.floor(n/10),i:gaeste.length,
     frei:p.nummer>9&&p.reihe>1,summe:new Float64Array(16)}
   for(const a of gaeste){
     const d=(a.x-x)**2+(a.y-y)**2
     if(d>220**2)continue
     // Nahe Nachbarn zuerst. Die ersten 40 Grundplätze sind schon
     // bei etwa 60 Prozent Fülle im Bild.
     const wert=(1+(1-d/220**2)**2)*(p.nummer<=40?2:1)
     w[a.i*nmax+g.i]=w[g.i*nmax+a.i]=wert
     a.summe[g.hemd]+=wert;g.summe[a.hemd]+=wert
     if(a.p.id===g.p.id){a.summe[g.haar]+=wert;g.summe[a.haar]+=wert}
   }
   gaeste.push(g)
 }
 let wechsel=0
 for(const a of gaeste)if(a.frei)for(const k of ['haar','hemd']){
   let bester=null,max=.0001
   for(const b of gaeste){
     if(!b.frei||a.p.id!==b.p.id||a[k]===b[k]||k==='hemd'&&a.block!==b.block)continue
     // Die beiden Tauschpartner bleiben verschieden. Ihr Abstand
     // steckt in beiden Fremdfarbsummen und wird wieder abgezogen.
     const wert=a.summe[a[k]]-a.summe[b[k]]+b.summe[b[k]]-b.summe[a[k]]+2*w[a.i*nmax+b.i]
     if(wert>max){bester=b;max=wert}
   }
   if(!bester)continue
   const b=bester,v=a[k]
   for(const q of gaeste)if(k==='hemd'||q.p.id===a.p.id){
     const delta=w[q.i*nmax+b.i]-w[q.i*nmax+a.i]
     q.summe[a[k]]+=delta;q.summe[b[k]]-=delta
   }
   a[k]=b[k];b[k]=v
   if(k==='haar'){
     const t=a.p.typ807
     a.p.typ807=b.p.typ807;b.p.typ807=t
   }else{
     // Innerhalb jeder Zehnerfolge nur die Oberfarbe verschieben.
     // Glanz, Schnitt, Futter und Hose bleiben am Platz.
     const x=a.p.look806,y=b.p.look806,alt=Math.abs(x[0])
     x[0]=Math.sign(x[0])*Math.abs(y[0]);y[0]=Math.sign(y[0])*alt
   }
   wechsel++
 }
 verteile833(personen)
 return wechsel
}

function auswahl823(suche){
 const q=new URLSearchParams(suche)
 if(q.getAll('gastrolle823').length!==1||q.get('gastrolle823')!=='1'||
    q.has('hdr850')||q.has('material'))return null
 const ids={flecht:1,gelb:2,grosser:5,kette:6,muetze:8,tinte:11,tuerkis:12,zopf:13}
 const cache=new Map()
 const start='int rolle=int(floor(b166Ruhe.w+.5));'
 const marker='/* gastrolle823 */'
 const fehler=()=>{throw Error('Gastrolle 823, unbekanntes Materialpaar')}
 function kurz(fs){
  if(cache.has(fs))return cache.get(fs)
  if(typeof fs!=='string'||fs.includes(marker)||fs.split(start).length!==2||
     !fs.includes('if(rolle>=0 && nah>.001)')||fs.includes('vSamt207'))fehler()
  // Nur direkte Vergleiche gegen Literalwerte. rolle>=0, uFigur, Ortsdaten,
  // Licht und alle regulären Haut- und Kleidungszweige bleiben unverändert.
  let n=0
  const gl=fs.replace(/\brolle(==|!=)(0|3|4|7|9|10)(?![\w.])/g,(_,op)=>{
   n++
   return op==='=='?'false':'true'
  })
  if(!n||/\brolle\b/.test(gl.replace(start,'').replace('rolle>=0','')))fehler()
  const text=gl.replace(start,start+' '+marker)
  cache.set(fs,text)
  return text
 }
 return function speziell(g,pass){
  if(pass||![0,1,2].includes(g.stufe)||!Object.hasOwn(ids,g.id))return false
  const {weich:a,ganz:b}=g
  if(!a||!b||a===b||a.vertexShader!==b.vertexShader)fehler()
  for(const mat of [a,b])if(!mat.isShaderMaterial||mat.defines?.FERN!=null||
    mat.uniforms?.uFigur?.value!==ids[g.id])fehler()
  const vs=a.vertexShader
  if(typeof vs!=='string'||!vs.includes('in vec4 aPlatz, aBlick, aTon;')||
     !vs.includes('bool karoVorn=uFigur==3. && aPlatz.w<5.5 && aPlatz.z> -4.25;')||
     !vs.includes('bool original=aTon.w<=.001 || karoVorn;')||
     !vs.includes('b166Ruhe=vec4(position,original ? uFigur : -1.);')||
     !vs.includes('out vec4 b166Ruhe;')||
     /\bb166Ruhe\b/.test(vs.replace('out vec4 b166Ruhe;','')
        .replace('b166Ruhe=vec4(position,original ? uFigur : -1.);','')
        .replace('if(aTon.w<-.5 && uFigur==10.)b166Ruhe.w=10.25;','')))fehler()
  const weich=kurz(a.fragmentShader),ganz=kurz(b.fragmentShader)
  a.fragmentShader=weich
  b.fragmentShader=ganz
  return true
 }
}

function frei1545(raum,F,z,h,ds){
 if(raum!=='berghall'||!(ds>0&&ds<=.5)||z.ruht||!h.aktiv||!h.spuren854||
    !(h.pause795===-1&&h.schritt795>=.7&&h.ziel>=0&&h.ziel<.8)||
    h.gipfel>0||h.atem907>0||h.folge829||F.szenenTempo||F.wiedersehen||
    F.dachHand||F.blitzTanz||F.feiern?.length||F.moment==='drop'||
    (z.moment!=='groove'&&z.moment!=='break')||z.getragen||z.wasserruhe||
    z.bogen==='handruhe'||z.vier||z.handschluss||z.tanz260)return 0
 const d=z.puls?.deck
 if(!z.puls?.echt||!d?.laeuft||!h.platte||d.stueck!==h.platte)return 0
 return Math.min(1,(.8-h.ziel)/.18)
}
function kraft1545(p,h,geschuetzt,ziel){
 if(!(h.fern1545>0)||geschuetzt||!p.leise||!(p.nummer>0)||p.nummer%3===1||
    p.rolle3d||p.rolle||p.figur||p.tanz207||p.antwort>0||p.arm473>0||
    p.visible===false||!(p.auf>=.995)||p.drop>.28||!(ziel>0&&ziel<.94))return ziel
 return ziel+h.fern1545*Math.min(.12,.55*(.94-ziel))
}
function pegel1545(h,faktor=1){
 if(!faktor)return 0
 const t=h.takt,s=h.platte,e=s?.energieJeTakt,d=s?.pegelJeTakt?.schlagzeug
 if(!(Number.isInteger(t)&&t>=0&&Number.isFinite(e?.[t])&&e[t]>=0&&e[t]<=.48&&Number.isFinite(d?.[t])&&d[t]<=-20))return 0
 // Im Voraus bekannte laute Takte erhalten zwei Takte Auslauf.
 // 8 Schläge reichen für mehr als fünf der längsten bisherigen Zeitkonstanten.
 for(let i=t+1;i<=t+2;i++){
  if(!(Number.isFinite(e[i])&&e[i]>=0&&e[i]<.7&&Number.isFinite(d[i])&&d[i]<-18))return 0
 }
 return faktor
}
function schalter1545(){
 const w=new URLSearchParams(globalThis.location?.search).getAll('tanz1545')
 if(w.length)return w.length===1&&w[0]==='1'
 try{
  const modus=globalThis.sessionStorage?.getItem('plusone:tanz1545')
  return modus==null||modus==='1'
 }catch{return true}
}
const aktiv1545=schalter1545()

function schalter2010(s=globalThis.location?.search){
 const a=new URLSearchParams(s).getAll('schulter2010')
 return a.length===0||a.length===1&&a[0]==='1'
}
function frei2010(F,z,h,ds){
 if(!(ds>0&&ds<=.125)||!h.aktiv||!h.platte||h.platte!==z.puls?.deck?.stueck||
    !z.puls.echt||!z.puls.deck.laeuft||z.moment!=='groove'||z.ruht||z.vier||
    z.bogen==='handruhe'||z.handschluss||z.getragen||z.wasserruhe||z.tanz260||
    F.moment==='drop'||F.szenenTempo||F.wiedersehen||F.dachHand||F.blitzTanz||F.feiern?.length||
    h.vorher!=='hoehepunkt'||h.gipfel!==1||h.pause795!==-1||h.atem907>0||h.folge829||
    !Number.isInteger(h.takt)||h.takt<1||!(h.ziel>=.92&&h.ziel<=1))return false
 const a=h.platte.energieJeTakt
 return a?.[h.takt-1]>=0&&a[h.takt-1]<=.12&&a[h.takt]>=.88&&a[h.takt]<=1
}
function vorlauf2010(p,h,beat,schutz){
 if(!h.frei2010||schutz||p.id!=='tinte'||p.nummer!==47||p.rolle3d||p.figur||p.rolle||
    p.visible===false||!(p.auf>=.995)||p.leise||!p.tanz207||p.arm473!==0||p.antwort!==0||
    !(p.tanz420>0&&p.tanz420<h.ziel))return null
 const f=(p.nummer*.61803398875)%1,halt=.055+.48*f
 const u=(beat-h.anfang)/halt
 if(!(u>0&&u<2))return null
 const t=p.tanz207.t
 const phase=Math.abs(t-8*Math.round(t/8))
 if(!(phase<.25))return null
 const rand=Math.min(1,(.25-phase)*8)
 // An den Grenzen sind Wert und Ableitung null. In der Mitte höchstens
 // ein Viertel der bereits im Spiel vorgegebenen kurzen Einsatzverzögerung.
 const fenster=u*(2-u),zeit=.25*halt*fenster*fenster*rand*rand*(3-2*rand)
 const wert=p.tanz420+(h.ziel-p.tanz420)*(1-Math.exp(-zeit/(.105+.20*f)))
 return wert>p.tanz420?wert:null
}
const an2010=schalter2010()

function wahl2466(suche){
 const a=new URLSearchParams(suche).getAll('gewicht2466')
 return a.length===1&&a[0]==='1'
}
function auftakt2466(p,h,beat,ds,schutz){
 if(!h.frei2010||schutz||p.nummer!==18||p.id!=='muetze'||p.reihe!==2||p.stufe!==2||
    p.rolle3d||p.figur||p.rolle||p.tanz207||p.arm473!==0||p.antwort!==0||
    p.visible===false||p.leise||!(p.auf>=.995)||p.hub2010!=null||
    !(p.tanz420>0&&p.tanz420<.995&&p.tanz420<h.ziel)||
    !(ds>0&&ds<=.125)||h.platte?.energieJeTakt?.[h.takt]!==1)return 0
 const f=(p.nummer*.61803398875)%1,halt=.055+.48*f
 const seit=beat-h.anfang
 if(!(seit>=0&&seit<2*halt))return 0
 // Kurze Übergabe innerhalb der bestehenden Verzögerung. Die halbe
 // Abtastzeit steht für den ersten schon erklingenden Schlaganteil.
 const u=(seit+Math.min(.5*ds,.3*halt))/halt
 if(u>=2)return 0
 const kurve=u*(2-u),zeit=.24*halt*kurve*kurve
 return Math.min(.09,(h.ziel-p.tanz420)*(1-Math.exp(-zeit/(.105+.20*f))))
}
function oberkoerper2466(teil,a,b,clip,anker,p,drei){
 const ruhe=1-p.tanz420,d=p.impuls2466
 teil(a,b,clip,anker,ruhe,0,16,drei)
 teil(a,b,clip,anker,ruhe-.25*d,16,24,drei)
 teil(a,b,clip,anker,ruhe-.5*d,24,32,drei)
 teil(a,b,clip,anker,ruhe-.75*d,32,344,drei)
 teil(a,b,clip,anker,ruhe-d,344,360,drei)
 teil(a,b,clip,anker,ruhe,360,424,drei)
}
const an2466=wahl2466(globalThis.location?.search)
