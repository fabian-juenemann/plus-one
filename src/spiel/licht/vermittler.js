const an866=((werte886)=>werte886.length===0||(werte886.length===1&&werte886[0]==='1'))(new URLSearchParams(globalThis.location?.search).getAll('erster866'))
const an831=((werte886)=>werte886.length===0||(werte886.length===1&&werte886[0]==='1'))(new URLSearchParams(globalThis.location?.search).getAll('vorne831'))
const an826=((werte886)=>werte886.length===0||(werte886.length===1&&werte886[0]==='1'))(new URLSearchParams(globalThis.location?.search).getAll('licht826'))
import {suchstand213} from "../../einstellungen.js"
function frei803(licht,z,L){
 const id=licht.raum.name,s=z.schlag
 if(L.raum!==id||!Number.isFinite(s)||L.ruht||L.frei||L.vier||L.vierAufbau||
    L.getragen||L.gipfel||L.gross>0||L.handschluss||L.wasserruhe||
    L.bogen==='handruhe'||L.schlaglicht||z.schlaglicht||z.blitzBand||
    z.blitz!=null||z.gegenlicht?.mal===0||licht.fort||licht.saalZiel<.5||
    licht.drops?.e?.strobo||licht.inszenierung?.hauptbild||
    licht.anlage?.abend?.bild||!freiRiss216('nah',licht.belegt?.()??0))return null
 const dunkel=s-L.wirkung?.get('dunkel')?.schlag
 if(dunkel>=0&&dunkel<12||id==='trezor'&&L.trezorDunst!=null&&!L.trezorNebel)return null
 return s-L.seit
}
import {RECHT as recht224} from '../kern/rechte.js'
const pan214=new URLSearchParams(suchstand213).get('pan214')==='1'
const pruefe214=new URLSearchParams(suchstand213).get('welle212')==='pruefen'
function uebergabe214(V,z,L,s,ds){
  const D=V.decke,A=V.licht.anlage
  z.wellenlauf212=V.wellen212?.(z,L,s)??null
  const w=z.wellenlauf212
  z.bahn226=undefined
  z.auslauf227=null
  if(w?.richtung){
    const x=3*Math.min(1,Math.max(0,w.richtung===1?w.lauf:1-w.lauf))
    const d=s-D.zeit226,alt=D.mitte226
    const direkt=w.pruefen||!Number.isFinite(d)||d<0||d>.45||!(D.anteil214>0)
    z.bahn226=D.mitte226=direkt?x:alt+Math.max(-3.8*d,Math.min(3.8*d,x-alt))
    const uebernahme226=(w.art==='echo'||w.art==='hoehen')&&w.lauf<.16
    if(!direkt&&uebernahme226&&Number.isFinite(D.kraft226))w.kraft=Math.max(w.kraft,D.kraft226*Math.exp(-d/.39))
    D.kraft226=w.kraft
    D.zeit226=s
  }else D.kraft226=0
  if(block224(V)||!V.wellen212||!(D.nah.pegel212>.001)||!A?.an||A.kegel<8||s-L.letzteNote<1.5||
     z.kante||z.schlaglicht||z.blitzBand||z.blitz!=null||z.pixel||
     A.handstrahl?.fuehrt?.(L,s,A.gipfel,V.licht.drops?.e?.name)){
    D.anteil214=0
    D.halt227=null
    return 0
  }
  // Die angehaltene Bildprobe braucht vor und nach dem Puls denselben
  // Aufbau. Im Spiel steuert allein die Uhr am Ohr die beiden Blenden.
  if(pruefe214)return 1
  const alt=D.anteil214||0
  if(!alt){D.rueck214=w?.richtung===-1;D.wahl224=null}
  const t=Math.min(.12,w?.art==='taste'?z.schritt361:ds)
  const anstieg281=w?.art==='taste'&&z.moment==='ankommen'&&(w.raum==='rombus'||w.raum==='berghall')?.48:.82
  const neu=w?.kraft>.001?Math.min(1,alt+t/anstieg281):Math.max(0,alt-t/1.26)
  if(!neu||!z.frei218){D.halt227=null}
  else if(w?.richtung){
    const hold=D.halt227??={}
    hold.raum=w.raum;hold.art=w.art;hold.richtung=w.richtung
    hold.kraft=0;hold.lauf=w.lauf;hold.dauer=w.dauer
  }else if(D.halt227&&Number.isFinite(D.mitte226)){
    z.auslauf227=D.halt227;z.bahn226=D.mitte226;D.zeit226=s
  }
  return D.anteil214=neu
}
function blende214(D,z,felder,zonen,frei){
  const a=D.blende214??={wert:new Float32Array(12),gruppen:[[],[],[],[]],liste:[]}
  const x=z.pan214
  const glatt=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
  a.liste.length=0
  for(const g of a.gruppen)g.length=0
  // Negative Werte blenden die bisherige Einstellung aus. Positive
  // öffnen den neuen Winkel. Ohne eigenen Wellenscheinwerfer gilt -2.
  a.wert.fill(-2)
  // Die übrigen Saalplätze blenden zuerst ab. Je Paar schaltet die eine
  // Seite früher um, damit die andere bis dahin noch das Buch spielt.
  for(let i=0;i<felder.length;i++){
    const f=felder[i],g=zonen[f.zone]
    if(!g.includes(f.h))continue
    const reihe=D.rueck214?3-f.zone:f.zone
    const ab=.28+.06*reihe
    a.wert[f.nr]=x<=ab?glatt((x-ab)/.28+1)-1:glatt((x-ab)/.30)
    if(an866&&f.zone===0&&x>0&&x<.58&&!D.rueck214&&z.frei218&&
       !z.ruht&&!z.handschluss&&!z.wasserruhe&&z.bogen!=='handruhe'&&
       (z.moment==='ankommen'||z.moment==='groove')){
      const w=z.wellenlauf212
      if(w?.art==='taste'&&w.richtung===1&&w.kraft>.001&&!w.pruefen&&
         (w.raum==='rombus'||w.raum==='berghall')&&z.bahn226>=0&&z.bahn226<1){
        // Kleine farbige Öffnung im ersten Bild. Danach in .24 bzw.
        // .16 Schlägen auf genau den normalen offenen Wert. Kein
        // zusätzlicher Kopf, kein RGB-Zuschlag, kein zweiter Impuls.
        const zeit=x*(z.moment==='ankommen'?.48:.82)
        a.wert[f.nr]=.08+.92*glatt(zeit/(z.sanft===false?.16:.24))
      }
    }
  }
  // Dieselbe Auswahl wie Nahbild.verteile vor dem Abblenden. So rückt
  // bei einem dunklen Umschaltbild kein zuvor unsichtbarer Kopf nach.
  let sichtbar=0
  for(let i=0;i<12;i++){
    const c=z.strahler[i].farbe
    const da=c[0]+c[1]+c[2]>1e-5&&sichtbar++<frei
    const k=a.wert[i]===-2?1-glatt(x/.28):-a.wert[i]
    if(a.wert[i]>=0||!da)c.fill(0)
    else for(let j=0;j<3;j++)c[j]*=k
  }
  return a
}
const newWinkel213=new URLSearchParams(suchstand213).get('winkel213')!=='0'
import {darf as freiBogen212} from '../kern/rechte.js'
import {GERAETE as geraete212} from './anlage.js'
const front212 = new URLSearchParams(suchstand213).get('front212')==='1'
function saal212(V,z,orte){
  const L=V.licht,N=L.nah,raum=L.raum.name
  if(raum!=='rombus'&&raum!=='berghall')return
  z.front212=null
  z.zonen212=null
  if(!N)return
  N.an212=false
  if(pan214&&!(z.pan214>0))return
  const D=V.decke,T=z.traverse
  if(!D||!T||z.nah!==N||orte.length!==12||!L.anlage?.an||L.anlage.kegel<8||
    z.schlag-L.zustand.letzteNote<1.5||z.schlaglicht||z.blitzBand||z.blitz!=null||z.pixel)return
  const frei=N.pegel212
  if(!(frei>.001))return
  let besetzt=0
  for(const k of T.koepfe)if(k.kraft>0)besetzt++
  // Alle schon aktiven Nahgeräte bleiben im Bild. Beim frühen Rombus-Drop
  // bleiben vier Saalplätze frei, einer pro Zone.
  const zahl=Math.min(8,12-besetzt)
  if(zahl<4)return
  const hoch=N.stahl
  if(!D.zonen212){
    // Die beiden hinteren Paare behalten ihre Originalorte und Sichtkarten.
    // Zwei weitere Paare nutzen die Höhe und Breite der ersten Saalreihe.
    const nummer=hoch?[0,3,8,11,1,2,9,10]:[0,5,6,11,1,4,8,9]
    const innen=orte[hoch?2:3].ort,breit=orte[hoch?3:4].ort
    const plan=hoch ? [
      [.72,3.39,1.52,246,1.74,4.52],[2.30,5.27,1.52,284,2.24,6.21],
      [2.78,10.36,1.31,432],[1.68,16.35,1.14,506]
    ] : [
      [.66,3.21,1.56,144,.72,4.16],[1.52,5.53,1.48,210,1.99,6.02],
      [2.85,10.48,1.29,382],[1.65,17.22,1.08,433]
    ]
    const ton=hoch?[[.58,.78,1],[.85,.9,1]]:[[.56,.80,1],[1,.77,.57]]
    const paare=[[],[],[],[]]
    const felder=nummer.map((nr,i)=>{
      const zone=i>>1,seite=i%2,vor=zone<2
      const basis=orte[nr].ort
      const ort=vor?[(seite?1:-1)*(zone?breit[0]:innen[0]),innen[2],zone?(hoch?-6.75:-6.4):-3.2]
                   :[basis[0],basis[2],-basis[1]]
      const h=z.strahler[nr]
      paare[zone].push(h)
      const [x,tiefe,y,pegel,xr=x,tr=tiefe]=plan[zone]
      return {h,zone,ort,nr,vor,ton:ton[seite],pegel,x:seite?xr:-x,y,tiefe:seite?tr:tiefe}
    })
    const teil=[4,5,6,7,8].map(n=>{
      const zonen=paare.map((paar,i)=>i<n-4?paar:[paar[i%2]])
      return {zonen,flach:zonen.flat()}
    })
    D.zonen212={teil,felder,bank224:bank224(paare)}
  }
  const {teil,felder}=D.zonen212
  const {zonen,flach}=felder224(D,z.wellenlauf212,zahl,teil[zahl-4])
  // Ein Haltewinkel je Gastgruppe mit einem kleinen mechanischen Schwenk.
  // Die Helligkeitswelle über alle vier Zonen wird anschließend gesetzt.
  const optik=geraete212.verfolger
  const pan=Math.sin(z.schlag*2*Math.PI/(hoch?96:64))
  const gang=pan214&&z.pan214<1?blende214(D,z,felder,zonen,12-besetzt):null
  if(!gang)  for(let i=0;i<12;i++)z.strahler[i].farbe.fill(0)
  for(const f of felder){
    const h=f.h
    if(!zonen[f.zone].includes(h))continue
    if(gang){
      if(!(gang.wert[f.nr]>0))continue
      gang.gruppen[f.zone].push(h)
      gang.liste.push(h)
    }
    h.zone212=f.zone
    h.ort212=f.ort
    h.ort=f.vor?f.ort:null
    h.ziel[0]=f.x+pan*(f.vor ? .065 : .18)
    h.ziel[1]=f.y
    h.ziel[2]=-f.tiefe
    h.winkel=(newWinkel213?[6.9,8.35,9.3,10.5][f.zone]:optik.kegel)*Math.PI/180
    h.weich=optik.weich
    h.schein=optik.schein
    h.gobo=-1
    h.unschaerfe=h.drehung=0
    for(let i=0;i<3;i++)h.farbe[i]=f.ton[i]*f.pegel*frei*(gang?gang.wert[f.nr]:1)
  }
  N.an212=true
  z.front212=gang?gang.liste:flach
  z.zonen212=gang?gang.gruppen:zonen
}
import { RECHT as R208 } from '../kern/rechte.js'
function pultseite208(menue,R,suche=suchstand213??''){
  const q=new URLSearchParams(suche),an=q.getAll('erstereihe208'),wahl=q.getAll('ziel208')
  if(!(an.length===0?menue:an.length===1&&an[0]==='1'))return null
  const ziel=wahl[0]??'bogen'
  if(wahl.length>1||!['bogen','schulter','front','fokus'].includes(ziel))return null
  // Salt-Achsen, Meter ab Pultmitte. Der Boden der Wiese fällt nach hinten ab.
  const plan=(seite,hoehe,z,ziel,schulter,tiefe,winkel,staerke,schlaege,...farben)=>
    ({seite,hoehe,z,ziel,schulter,tiefe,winkel,staerke,schlaege,farben})
  const plaene={
    barn:      plan(1.73,3.54,.48,1.00,1.21,4.76,.385,7.8,56,[1,.77,.57],[1,.68,.59]),
    'elise-yard':  plan(1.76,3.80,.55,1.86,1.38,5.25,.475,9.6,48,[.54,.78,1],[1,.76,.53]),
    'elise-indoor':plan(1.62,3.03,.39,1.58,1.36,4.55,.465,6.6,32,[.67,.59,1],[.77,.62,1]),
    sunrise: plan(0,3.50,.65,.40,1.51,4.58,.588,9.8,64,[1,.73,.60])
  }
  const tabu=R.pause|R.wechsel|R.handruhe|R.moment
  const druck={ankommen:.58,groove:.81,break:.52,aufbau:.5,drop:1,rollen:.94,klein:.69}
  const eng=x=>Math.min(1,Math.max(0,x))
  const aus={id:null,plan:null,kraft:0,bogen:0,hub:0,fokus:ziel==='fokus'}
  return function licht208(licht,L,z){
    const id=licht.raum.name,p=plaene[id],s=z.schlag,m=L.moment
    if(!Object.hasOwn(plaene,id)||L.raum!==id||!Number.isFinite(s)||!Object.hasOwn(druck,m)||
       licht.saalZiel<.5||L.ruht||L.frei||L.vier||L.getragen||L.gross||L.gipfel||L.handschluss||
       z.schlaglicht||z.blitz!=null||z.nah||((licht.belegt?.()??0)&tabu))return null
    // aussen.js hält nur die Belichtung fest, auch während regulärer Drops.
    if(z.blendeHalten&&id!=='barn'&&id!=='elise-yard')return null
    if(id==='sunrise'&&(L.auf||L.gipfelBald&&m==='aufbau'))return null
    const seit=s-(L.wirkung?.get('dunkel')?.schlag??-Infinity)
    if(seit>=0&&seit<5)return null
    const hell=id==='elise-yard'?.52+.48*eng(L.lampen??0):
      id==='barn'?1-.57*eng(Math.max(L.sonne??0,L.tagsonne??0)):1
    const frei=m==='aufbau'?1-eng((L.fortschritt??0)*1.6):1
    const kraft=p.staerke*druck[m]*hell*frei*eng(licht.saal??1)*(z.sanft===false?1:.66)
    if(!(kraft>0))return null
    const phase=2*Math.PI*s/p.schlaege
    aus.id=id;aus.plan=p;aus.kraft=kraft
    aus.paar229=id==='elise-indoor'&&m!=='drop'&&m!=='rollen'
    aus.griff229=aus.paar229?Math.min(1,Math.max(0,L.pultGriff?.[0]?.wert||0,L.pultGriff?.[1]?.wert||0)):0
    aus.bogen=ziel==='bogen'||aus.fokus?Math.sin(phase)*(z.sanft===false?1:.64):0
    aus.hub=ziel==='schulter'?0:ziel==='front'?1:.5-.5*Math.cos(phase)
    return aus
  }
}
import {Blitzschutz as Schutz208} from './blitzschutz.js'
const an208=new URLSearchParams(suchstand213??'').get('lichtnah208')==='1'
function pult208(id,gruppen){
 const T=id==='trezor',G=id==='globe',W=id==='waterbridge'
 const index=name=>gruppen.findIndex(g=>g.name===name)
 const deck=index('pultlicht'),k=deck*3
 const links=index(T?'rot_pult':G?'staebe_5':'spots')*3
 const rechts=index(T?'blau_punkte':G?'staebe_6':'fenster')*3
 const kolben=W?gruppen.flatMap((g,i)=>/^led_b\d\d$/.test(g.name)?[i*3]:[]):[]
 const bericht={raum:id,moment:null,sanft:true,an:false,ruhe:false,seite:0,kraft:0,spitze:0,punkte:0,farbe:[0,0,0]}
 const schutz=new Schutz208([{flaeche:1,seite:'m'}])
 const spektrum=new Float32Array(3),angefragt=new Float32Array(3)
 let alt,plate,zeit,dt,lage,staerke=0,achse=0,breite=1,start,bereit=false,geschuetzt=false
 function glatt(q){return q<=0?0:q>=1?1:q*q*(3-2*q)}
 function bogen(s,a,b,c,d){return glatt((s-a)/(b-a))*(1-glatt((s-c)/(d-c)))}
 function spur(s,t){return t>=0&&s>=t?Math.exp(-(s-t)/1.44):0}
 function hoch(v,o){return Math.max(0,v[o],v[o+1],v[o+2])}
 function bild(z,L,b,uhr,s){
  const n=bericht,m=z.moment,seit=s-(L.seit??0),nach=s-(L.letzterDrop??s)
  const ruhe=W&&(L.wasserruhe||L.art==='frei'||L.bogen==='handruhe')
  const dunkel=s-(L.wirkung?.get?.('dunkel')?.schlag??-Infinity)
  const aus=ruhe||L.ruht||L.frei||L.vier||L.gipfel||L.gross>0||L.getragen||L.handschluss||
   L.schlaglicht||z.schlaglicht||z.blitzBand||z.gegenlicht?.mal===0||z.gegenlicht?.auslauf>0||
   L.raum!==id||b?.raum?.id!==id||!b.plate?.weights||k<0||links<0||rechts<0||
   (m!=='groove'&&m!=='klein'&&m!=='ankommen'&&m!=='aufbau'&&m!=='rollen')||
   (m==='rollen'&&(nach<(T?16:8)||z.art==='eigen'))||(dunkel>=0&&dunkel<8)||(T&&L.keller?.an===0)
  const vorher=zeit
  zeit=uhr.zeitFuer(s)
  dt=Number.isFinite(vorher)?Math.min(.1,Math.max(0,zeit-vorher)):1/30
  n.moment=m;n.sanft=z.sanft!==false;n.ruhe=!!ruhe
  n.an=false;n.spitze=n.punkte=n.seite=n.kraft=0;n.farbe.fill(0)
  z.lichtnah208=n
  if(aus||!Number.isFinite(s+zeit+seit)||seit<0){
   staerke=0;bereit=false;spektrum.fill(0);geschuetzt=false
   return
  }
  // Große Bögen mit ganzen Takten Luft. Das Pult reagiert auch auf eine
  // einzelne erfolgreiche Handbewegung außerhalb dieser Fenster.
  const l=spur(s,L.hand?.l),r=spur(s,L.hand?.r)
  const q=((seit%32)+32)%32
  let a,h
  if(T){
   a=bogen(q,.3,1.8,3.8,6.6)+.66*bogen(q,21,22.7,23.5,26.8)
   h=.91*bogen(q,11.1,13.3,15.4,18.3)
  }else if(G){
   a=bogen(q,.1,1.6,4.4,7.3)+.80*bogen(q,18,19.5,21,23.6)
   h=bogen(q,4.1,6.9,8.5,11.3)+.71*bogen(q,24,26.2,27.7,30.4)
  }else{
   a=bogen(q,.3,2.1,3.4,6.1)+.67*bogen(q,17,18.7,20.2,22.7)
   h=.94*bogen(q,8.5,10.8,12.4,15.7)+.62*bogen(q,19,21.5,22.6,25.4)
  }
  const luft=m==='aufbau'?1-glatt(((z.fortschritt??0)-.16)/.49):m==='ankommen'?.66:m==='klein'?.71:1
  const puls=Math.max(0,Math.min(1,z.puls?.bass??0))
  const ziel=luft*Math.min(1,Math.max(a,h)*(.93+.07*puls)+.67*Math.max(l,r))
  const seite=(h-a+.95*(r-l))/(.10+h+a+Math.max(l,r))
  const tau=n.sanft?.33:.19
  staerke+=(ziel-staerke)*(1-Math.exp(-dt/(ziel>staerke?tau:tau*1.52)))
  achse+=(seite-achse)*(1-Math.exp(-dt/(n.sanft?.46:.28)))
  if(staerke<.001&&ziel===0)staerke=0
  alt=z.front;plate=b.plate;lage=achse
  bereit=false
  if(!(staerke>0))return
  z.front=prisma
 }
 // Erst nach Buehne._licht und der LED-Decke sind die endgültigen
 // Lampenwerte verfügbar. Für alle Sonden eines Bildes gemeinsam lesen.
 function messen(){
  bereit=true
  const n=bericht,w=plate.weights,licht=hoch(w,k)
  if(!(licht>.00001&&w.length===gruppen.length*3))return
  const li=hoch(w,links),re=hoch(w,rechts)
  let kraft=0,r=0,g=0,b=0
  if(W){
   for(const i of kolben){r+=w[i];g+=w[i+1];b+=w[i+2]}
   kraft=Math.max(r,g,b)
  }
  const ort=W?Math.min(1,.89*li+.26*re+.11*kraft):Math.min(1,(li+re)*(T?1.18:2.1))
  const v=licht/(licht+(T?.108:G?.47:2.1))
  const quelle=W?Math.min(1,ort*1.55):T?.33+.67*ort:.47+.53*ort
  const druck=Math.min(1,staerke*v*1.38*quelle)
  const seite=Math.max(-1,Math.min(1,lage+(G?.21:.07)*(re-li)/(.12+li+re)))
  const basis=T?.17:G?.177:.165
  const deckfarbe=T?.39:G?.19:.43
  let max=0
  for(let c=0;c<3;c++){
   const h=W&&kraft>.001?(c===0?r:c===1?g:b)/kraft:
    (w[links+c]*(1-seite)+w[rechts+c]*(1+seite))/(.015+li*(1-seite)+re*(1+seite))
   angefragt[c]=deckfarbe*w[k+c]/licht+(1-deckfarbe)*h
   max=Math.max(max,angefragt[c])
  }
  const weich=T?.635:G?.57:.535
  const an=1-Math.exp(-dt/(n.sanft?.46:.26))
  for(let c=0;c<3;c++){
   const farbe=weich+(1-weich)*angefragt[c]/Math.max(.0001,max)
   spektrum[c]+=(farbe-spektrum[c])*(geschuetzt?an:1)
   angefragt[c]=spektrum[c]*basis*druck*(n.sanft?.56:1)
   n.farbe[c]=spektrum[c]
  }
  geschuetzt=true
  if(n.sanft)schutz.pruefe(angefragt,zeit,dt)
  else schutz.sieh(angefragt,zeit)
  if(!(hoch(angefragt,0)>1e-5))return
  n.seite=seite;n.kraft=druck;n.an=true
  start=(T?1.37:G?1.74:2.03)*seite
  breite=T?1.34:G?1.82:1.55
 }
 const prisma={beleuchte(m,L,hell){
  alt?.beleuchte?.(m,L,hell)
  if(!bereit)messen()
  if(!bericht.an||m.tiefe>=4.6||!(hell>.001)||!Number.isFinite(m.x+m.tiefe))return
  const x=m.x,t=m.tiefe,f=1-glatt((t-(T?2.54:G?2.48:2.38))/(T?1.92:G?2.04:2.02))
  if(f<=0)return
  const dx=x-start
  const spot=1/(1+dx*dx/(breite*breite))
  const vorn=Math.max(0,.2126*L[16]+.7152*L[17]+.0722*L[18])*hell
  const frei=1/(1+(vorn/.157)**2)
  // Nur Reflexion aus dem wirklichen Deckbereich. Bei Waterbridge
  // bleibt die schon helle Mittelsonde unter dem LED-Band fast unberührt.
  const weg=W?.08+.92*glatt(Math.abs(x)/1.65):1
  const wert=f*spot*weg*frei/Math.max(.65,hell)
  if(!(wert>0))return
  const seitlich=dx>0?4:0
  const rand=Math.min(.62,Math.abs(dx)/Math.max(1,t-1.08))*.78
  for(let c=0;c<3;c++){
   const lux=wert*angefragt[c]
   L[16+c]+=lux
   L[seitlich+c]+=rand*lux
   L[12+c]+=(T?.25:G?.14:.18)*lux
   bericht.spitze=Math.max(bericht.spitze,lux)
  }
  bericht.punkte++
 }}
 return {id,gruppen,bild}
}
const vorn208 = new URLSearchParams(suchstand213).get('vorn208')==='1'?lichtweg208():null
function lichtweg208(){
 const weich=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 const fenster=(t,a,b,r)=>weich((t-a)/r)*weich((b-t)/r)
 const umlauf=(s,n)=>s-n*Math.floor(s/n)
 function lenke(k,ort,f,x,y,d,w,rand,max,volumen,gewinn=1){
  const kraft=Math.max(k.farbe[0],k.farbe[1],k.farbe[2])
  if(!(f>0&&kraft>0&&k.winkel>0))return
  // Der Vermittler gibt jeder Achse sieben Meter Länge. So bleibt der Übergang
  // zwischen eigener Fahrt und den Zielen des Lichtbuchs auch im Nahbereich weich.
  const dx=x-ort[0],dy=y-ort[2],dz=ort[1]-d
  const p=7/Math.sqrt(dx*dx+dy*dy+dz*dz)
  k.ziel[0]+=(ort[0]+p*dx-k.ziel[0])*f
  k.ziel[1]+=(ort[2]+p*dy-k.ziel[1])*f
  k.ziel[2]+=(-ort[1]+p*dz-k.ziel[2])*f
  k.weich+=(Math.max(k.weich,rand)-k.weich)*f
  k.winkel+=(w-k.winkel)*f
  // Bei breiteren Kegeln nicht die Energie des schmalen Strahls übernehmen.
  // Das Original steuert Nullstellen und die Farbverhältnisse.
  const g=1+f*(Math.min(gewinn,max/kraft)-1)
  for(let i=0;i<3;i++)k.farbe[i]*=g
  k.schein*=1+f*(volumen-1)
 }
 return function fahre(licht,z,L,s,orte){
  const id=licht.raum.name
  if(id!=='housegarden'&&id!=='kstreet'&&id!=='kisskat')return
  const drop=z.moment==='drop'
  if(!(drop||z.moment==='groove'||z.moment==='rollen')||
     L.ruht||L.frei||L.getragen||L.gipfel||L.gross>0||L.handschluss||L.schlaglicht||
     z.schlaglicht||z.blitzBand||z.blitz!=null||z.pixel||z.kante||licht.fort||
     licht.drops?.e?.strobo||licht.anlage?.abend?.bild||licht.saalZiel<=.1)return
  const dunkel=s-L.wirkung?.get('dunkel')?.schlag,blitz=s-L.wirkung?.get('strobo')?.schlag
  if((dunkel>=0&&dunkel<12)||(blitz>=0&&blitz<4))return
  const t=s-(drop||id==='kstreet'?L.letzterDrop:L.seit)
  if(!(t>=0))return
  const mild=z.sanft
  for(let j=0;j<2;j++){
   const i=(id==='kstreet'?8+j:id==='kisskat'?10+j:2*j)
   const k=z.strahler[i],quelle=orte[i],ort=quelle?.ort,seite=j?1:-1
   // Keine fremde Aufhängung, kein vom Vermittler geschützter Plattenkopf.
   if(!ort||!k||licht.aus.strahler[i]===z.saal?.kegel?.[i]||
      k.ort&&(k.ort[0]!==ort[0]||k.ort[1]!==ort[2]||k.ort[2]!==-ort[1]))continue
   if(id==='kstreet'){
    if(!(drop||z.moment==='rollen')||orte.length!==10||ort[1]<14||t<3||t>32)continue
    // K-Street. Die Seiten bleiben stehen, zwei hintere Köpfe tauchen nach
    // der ersten dunklen Passage auf Schulterhöhe ab. Die Schrift bleibt oben.
    // Nur die schmale, fast waagerechte Salve. Der Gerätewechsel ist im
    // Buch dunkel. Keine Interpolation zwischen oberer und unterer Achse.
    if(k.winkel>.048||k.ziel[1]<ort[2]-.92||k.ziel[2]<-ort[1]+6)continue
    const u=t-j*1.35
    const a=weich((u-7.5)/6.7)*weich((24-u)/8)
    lenke(k,ort,1,seite*(1.55-1.42*a),1.02,3.55+1.5*a,
     mild?.077:.069,.66,mild?26:76,.41)
   }else if(id==='housegarden'){
    if(orte.length!==7||ort[1]<3.7||ort[1]>3.9)continue
    // House Garden. Der nähere Seitenkopf geht vom äußeren Tisch an der
    // Schulter entlang zur Mitte. Die Antwort beginnt auf der Gegenseite.
    const u=(drop?t:umlauf(t,32))-j*3.4
    const f=fenster(u,drop?1.5:6,drop?11.8:17,2.6)
    if(!f)continue
    const a=weich((u-(drop?3:7.5))/6.5)
    lenke(k,ort,f,seite*(1.84-1.8*a),1.37,3.36+1.25*a,
     .245,.72,mild?5.8:17,.69)
   }else{
    if(orte.length!==12||!quelle.vorn||ort[1]!==1.6)continue
    // KissKat. Die vorderen Warmlichter greifen über die erste Reihe.
    // Die zehn Fächer dahinter, die Handrufe und die Kugel bleiben im Buch.
    const u=(drop?t:umlauf(t,32))-j*2
    const f=fenster(u,drop?4:3,drop?13.9:15,2.1)
    if(!f)continue
    const a=weich((u-5)/6)
    lenke(k,ort,f,seite*(2.04-1.93*a),.98,4.61-.85*a,
     .225,.81,mild?3.5:9.2,.26,mild?1:2.55)
   }
  }
 }
}
import {darf as freiRiss216} from '../kern/rechte.js'
const anRiss216=new URLSearchParams(suchstand213??'').get('riss216')==='1'
function eins216(licht,z,L){
 const id=licht.raum.name
 if(!(id==='trezor'||id==='elise-indoor'||id==='kstreet')||L.raum!==id||
    !(z.moment==='drop'||z.moment==='rollen')||!Number.isFinite(L.letzterDrop)||
    L.ruht||L.frei||L.vier||L.getragen||L.gipfel||L.gross>0||L.handschluss||
    L.wasserruhe||L.bogen==='handruhe'||L.schlaglicht||z.schlaglicht||z.blitzBand||
    z.blitz!=null||z.blendeHalten||z.pixel||z.gegenlicht?.mal===0||licht.fort||
    licht.saalZiel<.5||licht.drops?.e?.strobo||licht.inszenierung?.hauptbild||
    licht.anlage?.abend?.bild||!freiRiss216('nah',licht.belegt?.()??0))return null
 const dunkel=z.schlag-L.wirkung?.get('dunkel')?.schlag
 return dunkel>=0&&dunkel<12?null:L.letzterDrop
}
/**
 * Übersetzt zwischen Lichtregie und Bühne: gibt jeder gerechneten Lampengruppe eine Rolle, macht aus Schwenks Ziele im Raum
 * und lässt getippte Wörter als Neonschrift in der Gasse aufgehen. Hier wird nichts gestaltet, das steht im Lichtbuch.
 */
import { Kombo } from '../kern/kombo.js'
import { KomboRaum } from '../kern/komboraum.js'
import { setzeichen } from '../bild/abschied.js'
import { Eingabe } from '../kern/eingabe.js'
import { Schreiben } from '../kern/schreiben.js'
import { handplan } from '../kern/handaufbau.js'
import { tasteFuer } from '../kern/lernen/tastatur.js'
import { Griffanzeige } from '../bild/griffanzeige.js'
import { Tafel } from '../bild/tafel.js'
import { rufwort } from '../kern/rufwort.js'
import { huelle } from './licht.js'
import { Nebelmaschine } from './nebelmaschine.js'
import { Decke, alt } from './decke.js'
import { ANLAGE, DUNKEL } from './anlage.js'
/** Dropformen, die vom Dunkel leben: So viel vom sonst geltenden Ziel bekommen die Gesichter dort. Und bis zu diesem Vielfachen wird überhaupt gehoben. */
const IM_DUNKEL = .55, HOECHSTENS = 9, TAGESLICHT = /^(sonne|himmel|aussen)/

/** @param {string[]} namen Gruppen in der Reihenfolge der Bühne @param {[RegExp, object][]} regeln aus dem Lichtbuch, der erste Treffer gewinnt */
export function rollen(namen, regeln) {
  return namen.map(name => ({ name, rolle: 'aus', flaeche: .05, seite: 'm', ...(regeln.find(([m]) => m.test(name))?.[1] ?? {}) }))
}
/** Dieselbe Reihenfolge wie in bild/laden.js, für Läufe ohne Bild. */
export const namenAus = s => [...s.rgb, ...(s.grau ?? []).flat()].map(g => g.name)

const RUHE = [.34, .30, .38, .33, .22, .22, .36, .31, .40, .35] // So stehen die Fader, wenn niemand schreibt

function stuetzenWert(x, y, h0, h1, N, ox, oy, oz, dx, dy, dz, dxy2, r, T, L, weich) {
  const vx = x - ox, vy = y - oy
  const w = (vx * dx + vy * dy) / dxy2
  if (!(w > 0)) return 0
  let h = oz + w * dz
  if (h < h0) h = h0
  if (h > h1) h = h1
  const vz = h - oz, z = vx * dx + vy * dy + vz * dz, cos = N === 0 ? r * vx : vy
  if (!(z > 0) || !(cos > 0)) return 0
  const q = vx * vx + vy * vy + vz * vz, d2 = q - z * z
  const i = 1 - Math.sqrt(d2 > 0 ? d2 : 0) / z / T
  if (!(i > 0)) return 0
  const m = Math.min(1, i / weich)
  return L * m * m * (3 - 2 * m) * cos / Math.sqrt(q) / q
}

/**
 * Ein schmaler Strahl auf einer Betonstütze ein paar Meter neben der Lampe brennt reinweiß ins Bild und zieht den Blick auf sich. Solange er eine trifft, nimmt er darum die Farbe der Nacht an, bekommt einen weichen Rand und blendet so weit ab, dass der Fleck unter S.hell bleibt: ein Lichtfleck, kein Fehler.
 * stuetzenlicht gibt das Licht an der hellsten Stelle, gezählt im stärksten Kanal, sonst käme Blau zu hell durch. Gerechnet wie saltMover im Grundbild: Kraft mal Winkel zur Fläche durch Abstand im Quadrat, am Punkt der Stütze, der der Strahlmitte am nächsten liegt. Stetig, darum kein Sprung beim Schwenken. a: Strahler, o: Ort [x, Tiefe, Höhe], vor: 1 zum Pult hin.
 */
export function stuetzenlicht(a, o, vor, S) {
  if (a.kegel > 2.5 || a.ort || !(a.staerke > .05)) return 0
  const c = Math.cos(a.neig), dx = Math.sin(a.dreh) * c, dy = -vor * Math.cos(a.dreh) * c, dz = Math.sin(a.neig)
  const r = Math.sign(dx)
  if (!r) return 0
  const f = a.farbe, T = Math.tan(a.kegel * Math.PI / 180), L = 60 * a.staerke * Math.max(f[0], f[1], f[2])
  const ox = o[0], oy = o[1], oz = o[2], dxy2 = dx * dx + dy * dy
  const weich = Math.max(.002, a.weich ?? .3)
  const sx = S.x, sxb = sx + S.breit, rx = r * sx, rxb = r * sxb
  const yMitte = oy + (rx - ox) / dx * dy
  const reihen = S.reihen
  let e = 0, v
  for (let ri = 0; ri < reihen.length; ri++) {
    const reihe = reihen[ri], vorn = reihe[0], hinten = reihe[1], hoehen = reihe[2]
    let ym = yMitte
    if (ym < vorn) ym = vorn
    if (ym > hinten) ym = hinten
    let xm = 0
    if (dy > 0) {
      xm = r * (ox + (vorn - oy) / dy * dx)
      if (xm < sx) xm = sx
      if (xm > sxb) xm = sxb
    }
    for (let hi = 0; hi < hoehen.length; hi++) {
      const H = hoehen[hi], h0 = H[0], h1 = H[1]
      // Innenseite: beide Kanten und wo die Mitte trifft
      v = stuetzenWert(rx, vorn, h0, h1, 0, ox, oy, oz, dx, dy, dz, dxy2, r, T, L, weich); if (v > e) e = v
      v = stuetzenWert(rx, hinten, h0, h1, 0, ox, oy, oz, dx, dy, dz, dxy2, r, T, L, weich); if (v > e) e = v
      v = stuetzenWert(rx, ym, h0, h1, 0, ox, oy, oz, dx, dy, dz, dxy2, r, T, L, weich); if (v > e) e = v
      // Stirnseite zum Pult
      if (dy > 0) {
        v = stuetzenWert(rx, vorn, h0, h1, 1, ox, oy, oz, dx, dy, dz, dxy2, r, T, L, weich); if (v > e) e = v
        v = stuetzenWert(rxb, vorn, h0, h1, 1, ox, oy, oz, dx, dy, dz, dxy2, r, T, L, weich); if (v > e) e = v
        v = stuetzenWert(r * xm, vorn, h0, h1, 1, ox, oy, oz, dx, dy, dz, dxy2, r, T, L, weich); if (v > e) e = v
      }
    }
  }
  return e
}
export const stuetzenblende = (a, o, vor, S) => { const e = stuetzenlicht(a, o, vor, S); return e > S.hell ? S.hell / e : 1 }
export class Vermittler {
  /** Nur die Licht-Prüfseite ruft diese Bildprobe im Aufnahmeauftrag auf. */
  async pruefeHilfe(szene, daten) {
    const { pruefeHilfe } = await import('../bild/pruef/hilfe.js')
    return pruefeHilfe(szene, this.buehne, daten)
  }
  /** @param {{bus, uhr, licht, buehne:any|null}} o */
  constructor({ bus, uhr, licht, buehne }) {
    Object.assign(this, { bus, uhr, licht, buehne }); licht.zaehler = () => this.buehne?.nr; this.maschine = new Nebelmaschine({ bus, uhr }); this.#muster(); this.wort = null; this.letztesWort = -99; this.wartend = []; this.gesammelt = [] // Wörter, die in diesem Raum schon geleuchtet haben
    this.erstereihe208=pultseite208(false,R208)
    this.deckeAlt = alt
    this.wellen212=steuerung212(this)
    if(pan214&&front212){
      const aus214=()=>{if(this.decke)this.decke.anteil214=0}
      bus.hoere('pause',aus214)
      bus.hoere('moment',e=>{if(e.neuerRaum||['rast','gehen','ausklang','einlass'].includes(e.nach))aus214()})
    }
    this.z = { schlag: 0, licht: null, strahler: [], kugel: { winkel: 0, farben: [[0, 0, 0], [0, 0, 0]] }, nebel: .3, energie: .5, fader: new Float32Array(10), belichtung: 1, spur: [.5, .5], lampen: {} }
    bus.hoere('zeile-neu', z => this.#merke(z)); bus.hoere('zeile', e => { if (e.sauber) this.z.sauber = this.uhr.schlagAmOhr() })
    // Für die Leute: das letzte Ereignis der Serie, je Ereignis ein neues Objekt, und wie nah der Spieler an seiner längsten Serie ist. Ohne Kombo fehlen beide
    licht.ausgabe = this
    this.ringe = []
    if (licht.anlage?.handstrahl) licht.anlage.handstrahl.kamera = buehne?.kamera
    bus.hoere('moment', e => {
      setzeichen(this.z, e)
      if (e.neuerRaum || e.nach === 'gehen' || e.nach === 'rast' || e.nach === 'halt') this.z.gruppe = null
    })
    const antwort = e => { this.z.gruppe = e }
    bus.hoere('wortwechsel', antwort); bus.hoere('allein', antwort)
    bus.hoere('kombo-an', e => { if (!e.an) this.z.gruppe = null })
    bus.hoere('raumserie', e => { this.z.serie = { ...e }; this.buehne?.menschen?.serie?.(e) /* die Foto-Leute, menschen.js */ }); bus.hoere('kombo-stand', e => { this.z.serieWarm = e.serie?.warm }); bus.hoere('kombo-an', e => { if (!e.an) this.z.serie = this.z.serieWarm = undefined })
    this.wand1978=wahl2113(bus.wand2113)
    if(this.wand1978)bus.hoere('wirkung',e=>wirkung1978(this,e))
    bus.hoere('schild', e => { if (e.text && this.wort && gleich(e.text, this.wort)) { if (!this.gesammelt.includes(this.wort)) this.gesammelt.push(this.wort); if(!ort1978(this))this.wartend.push({ schlag: this.licht.zustand.handlicht ? e.griff ?? e.schlag : e.schlag, wort: this.wort, hell: e.sauber ? 1 : .7 }); this.wort = null } })
    bus.hoere('moment', e => { this.eins = e.nach === 'halt' ? e.drop : null; this.draussen = e.raum === 'weg' || e.nach === 'rast'; if (['aufbau', 'halt', 'gehen'].includes(e.nach)) { this.wort = null; this.wartend.push({ schlag: e.schlag, aus: e.nach === 'halt' ? .12 : 1.6 }) } if (e.neuerRaum) this.gesammelt = []; if (e.gipfel && e.nach === 'aufbau') this.#erinnere(e.schlag); if (e.nach === 'drop') { this.wort = null; if (e.gipfel && this.rueckblick?.length > 3) this.#rueckblick(e.schlag); else if (this.schluss) this.wartend.push({ schlag: e.schlag, wort: this.schluss, hell: 1.25 }); this.schluss = null } })
  }
  /** Die Schrift erlebt dieselben Einsen wie alle Lampen, auch bei
   * einem getrennten Ausgabefenster mit eigener Bildzeit. */
  // Ein getrenntes Ausgabefenster spielt den Tastenmitschnitt
  // durch dieselbe Eingabe wie das Pult.
  get eingabe() { return { Schreiben, Kombo, KomboRaum, handplan, tasteFuer, Griffanzeige, Eingabe } }
  tafel(optionen) {
    return new Tafel({ ...optionen, bus: this.bus, schlag: () => this.uhr.schlagAmOhr() })
  }
  setzeBuehne(b) { this.buehne = b; if (this.licht.anlage?.handstrahl) this.licht.anlage.handstrahl.kamera = b?.kamera; this.#muster() }
  /** Die Köpfe bekommen zu den fünf Mustern der Engine die Prismen aus muster.js, einmal je Bühne. */
  /** Die Gehäuse der bewegten Köpfe, wo der Raum eine Anlage hat (bild/kopfbild.js). Fehlen die Bilder, bleibt alles wie zuvor. */
  #koepfe(orte) {
    const B = this.buehne; if (!B?.haken || !B.raum) return; const an = this.licht.anlage?.B && this.licht.anlage.an && this.licht.raum.name === B.raum.id
    if (an && this.kopfVon !== B) { this.kopfVon = B; this.kopf?.weg(); this.kopf = null; import('../bild/kopfbild.js').then(m => m.kopfbild(B.haken)).then(k => { if (this.kopfVon === B) this.kopf = k; else k?.weg() }).catch(e => console.warn('Kopfbilder fehlen', e.message)) }
    if (!this.kopf) return; if (!an) { this.kopf.mesh.visible = false; this.kopf.neu(); return }
    const t = performance.now() / 1000, dt = Math.min(.1, t - (this.kopfZeit ?? t)), m = Math.min(.25, B.helligkeit ?? 0); this.kopfZeit = t
    const nah = this.decke?.aufhaengung ?? this.licht.nah
    this.kopf.setze(this.z.strahler, orte, [m, m, m * 1.05], dt, B.raum.tafelfeld, this.licht.anlage.B.gehaeuse, nah?.koepfe, this.z.nah)
  }
  #muster() { const l = this.buehne?.lichter; if (!ANLAGE || !l?.uniforms?.saltGobos || l.muster) return; l.muster = true; import('../bild/mustertextur.js').then(({ musterTextur }) => { const alt = l.gobos; l.gobos = l.uniforms.saltGobos.value = musterTextur(); alt?.dispose() }).catch(e => console.warn('Muster fehlen', e.message)) } // erst hier geladen, damit Läufe ohne Bild kein three brauchen

  /** Vor dem Gipfel: quer durch die Zeit in diesem Raum Wörter aussuchen, die der Spieler hier geschrieben hat, und still vorbereiten. */
  #erinnere(schlag) {
    const g = this.gesammelt, n = Math.min(12, g.length); this.rueckblick = Array.from({ length: n }, (_, i) => g[Math.round(i * (g.length - 1) / Math.max(1, n - 1))])
    const worte = this.rueckblick.slice(0, 6); this.wartend.push({ schlag: schlag + 8, fn: () => { for (const w of worte /* festgehalten: Kam nach einem Aussetzer der Drop zuerst, ist der Rückblick schon leer */) this.buehne?.neon?.vorbereiten(w) } }) // die alten Schilder sind dann ausgegangen
  }
  /** Mit dem Drop schreibt die Gasse alles noch einmal hin: sechs Wörter in zwölf Schlägen, danach löst alle vier Schläge eines das älteste ab. */
  #rueckblick(schlag) {
    this.rueckblick.forEach((wort, i) => { const s = schlag + (i < 6 ? i * 2 : 12 + (i - 5) * 4); this.wartend.push({ schlag: s, wort, hell: 1.15 }); if (i >= 6) this.wartend.push({ schlag: s - 3, fn: () => this.buehne?.neon?.vorbereiten(wort) }) })
    this.letztesWort = schlag + 40; this.rueckblick = null
  }

  /** Ein Wort je Zeile wird zu Neon: das wirkende, sonst das stärkste Hauptwort. Ohne eins bleibt die Wand dunkel. Es wird schon beim Erscheinen vorbereitet. */
  #merke(z) {
    if (z && this.licht.zustand.moment === 'aufbau') { const x = z.wirkungen?.find(w => w.name === 'jetzt'); if (x && !this.draussen) { this.schluss = rufwort(z.text); if (this.schluss.length > 13) this.schluss = null; else this.buehne?.neon?.vorbereiten(this.schluss) } } // das letzte Wort des Aufbaus ist das erste, das im Drop leuchtet
    const m = this.licht.zustand.moment; this.wort = null; if (!z || this.draussen || m === 'aufbau' || m === 'einlass' || m === 'halt') return
    const s = this.uhr.schlagAmOhr(); if (s - this.letztesWort < 14) return
    const w = z.wirkungen?.[0]; if(ort1978(this)){this.marke1978=w?.name==='jetzt'?null:w?.name; this.gezeigt1978=false}
    const n = w ? rein(z.text.slice(w.von, w.bis)) : hauptwort(z.text)
    if (!n || n.length > 13) return
    this.wort = n; this.letztesWort = s; if(!ort1978(this)||this.marke1978)this.buehne?.neon?.vorbereiten(n)
  }

  /**
   * Ab geht die Blende schnell, auf langsam, sonst zuckt ein Strahl, der an der Stütze entlangfährt. ds: Schläge seit dem letzten Bild.
   * da: wie weit der Strahl schon Farbe und weichen Rand angenommen hat. Es beginnt, bevor die Blende greift. Wer schon farbig ist, behält seine Farbe.
   */
  #stuetze(i, a, o, vor, S, ds) {
    const e = stuetzenlicht(a, o, vor, S), B = (this.blenden ??= [])[i] ??= { blende: 1, da: 0, farbe: [1, 1, 1] }, zu = (ist, soll, schnell) => ist + (soll - ist) * (1 - Math.exp(-ds / (schnell ? .3 : 1))), soll = e > S.hell ? S.hell / e : 1, t = Math.min(1, e / (.5 * S.hell))
    B.blende = zu(B.blende, soll, soll < B.blende); B.da = zu(B.da, t, t > B.da); const hoch = Math.max(...a.farbe, 1e-6), blass = Math.min(...a.farbe) / hoch, ton = this.licht.anlage?.farbe?.[0], k = ton ? B.da * blass : 0, th = ton ? Math.max(...ton) : 1
    for (let c = 0; c < 3; c++) B.farbe[c] = a.farbe[c] + ((ton?.[c] ?? 0) / th * hoch - a.farbe[c]) * k; return B
  }
  /**
   * Nach der Eins bleiben die Gesichter hell. Die Leute richten sich nach dem hellsten Feld im Raum (menschen.js, deckeln): Macht ein Drop nur einen Teil der Halle auf, stünden sie im Dunkeln.
   * Wo die Anlage `gesicht` nennt, bekommen sie darum in Drop und Rollen mindestens so viel Mal das Licht aus dem Groove. Das trifft nur Menschen, weder Dunst noch Wand. Gipfel und Dropformen führen ihr Licht selbst.
   */
  #gesichter(L, s, aus) {
    const H = aus.gegenlicht ?? this.licht.buch.gegenlicht?.(L) ?? null, A = this.licht.anlage, eigen = this.licht.buch.gesicht ?? 0 /* Räume ohne Anlage nennen die Zahl im Lichtbuch, sie gilt dort auch unter Dropformen */, soll = eigen || (A?.an ? A.B?.gesicht : 0), G = this.buehne?.plate?.groups; if (!soll || !G) return H
    const form = this.licht.drops?.e, m = L.moment, flut = m === 'drop' || m === 'rollen'; if (!flut && m !== 'groove') { this.hebt = 1; return H }
    if (this.feldVon !== G) { this.feldVon = G; this.felder = G.map(g => TAGESLICHT.test(g.name) ? null : g.map ?? null) /* Mittags hell heißt nicht, dass die Leute nachts so hell sein sollen */; this.feld = new Float32Array(Math.min(24 * 8, this.felder.find(Boolean)?.length / 3 || 0)) /* dieselben Felder wie in menschen.js, der Boden zählt nicht */; this.imGroove = null; this.hebt = 1 }
    const w = aus.werte, F = this.feld, len = F.length, felder = this.felder
    F.fill(0)
    for (let i = 0, o = 0; i < felder.length; i++, o += 3) {
      const k = felder[i]
      if (!k) continue
      const r = w[o] * .2126, g = w[o + 1] * .7152, b = w[o + 2] * .0722
      if (r + g + b > 1e-4) {
        for (let j = 0, p = 0; j < len; j++, p += 3) F[j] += r * k[p] + g * k[p + 1] + b * k[p + 2]
      }
    }
    let hell = 0
    for (let j = 0; j < len; j++) if (F[j] > hell) hell = F[j]
    if (eigen) hell *= (H?.mal ?? 1) * (H?.vorn ?? 1) /* Im Globe steht die erste Reihe im Groove auf einem Fünftel (vorn in globe.js). Ohne das kam aus dem 1,2-fachen ein Acht- bis Neunfaches, und die Gesichter waren flach und blass (26.12.). */; const ds = Math.min(1, Math.max(0, s - (this.feldBei ?? s))); this.feldBei = s
    if (!flut) { if (s - L.seit > 4) this.imGroove = this.imGroove === null ? hell : this.imGroove + (hell - this.imGroove) * (1 - Math.exp(-ds / 8)); this.hebt = 1; return H }
    if (L.gipfelAb >= 0 || L.gross > 0 || (!eigen && form) || this.imGroove === null) { this.hebt = 1; return H }
    const neu = Math.min(HOECHSTENS, Math.max(1, soll * (form && DUNKEL.has(form.name) ? IM_DUNKEL : 1) * this.imGroove / Math.max(1e-4, hell))), eins = m === 'drop' && s - L.letzterDrop < 1; this.hebt = eins ? neu : this.hebt + (neu - this.hebt) * (1 - Math.exp(-ds / (form && neu < this.hebt ? .3 : 1.5))) /* Kommt eine Form aus dem Schwarz zurück, dürfen die Gesichter nicht nachblitzen */ // langsam, damit die Kick weiter auf den Leuten zu sehen ist
    return this.hebt > 1.001 ? { dazu: 0, ...H, mal: (H?.mal ?? 1) * this.hebt } : H
  }
  /** Platz jedes Kopfs von hinten nach vorn, 0 ganz hinten. Nur Köpfe, die zum Pult schauen. */
  #rang(orte) {
    if (this.rangVon === orte) return this.raenge
    const r = orte.map(() => 99); orte.map((o, i) => [o.ort[1], i, o.richtung ?? (o.ort[1] < 9 ? -1 : 1)]).filter(x => x[2] > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach((x, n) => { r[x[1]] = n })
    this.rangVon = orte; return this.raenge = r
  }
  /** @param aus Ergebnis von Licht.bild @param {{energie:number, spur?:number[]}} mehr */
  bild(aus, { energie, spur }) {
    const s = this.uhr.schlagAmOhr(), z = this.z, L = this.licht.zustand, neon = this.buehne?.neon
    z.zonen212=null
    z.wellenlauf212=null
    z.elise287 = !L.ruht && L.moment==='einlass' ? L.elise287 : null
    z.nah = aus.nah ?? null
    z.saal = aus.saal ?? null
    const nahlicht = this.licht.nah
    z.randlicht = nahlicht?.gesicht || nahlicht?.warm ? nahlicht : null
    if(neon&&this.wand1978)neon.schlag1978=s
    for (let i = 0; i < this.wartend.length;) {
      const w = this.wartend[i]; if (w.schlag > s + .01) { i++; continue } this.wartend.splice(i, 1)
      if (w.fn) w.fn(); else if (w.aus) neon?.loescheAlle(w.aus); else if (neon) { const ton208=this.licht.buch.neonfarbe(L, (this.nr = (this.nr ?? 0) + 1) % 2 ? .1 : .9); if(w.ort1978&&(w.ort1978!==this.licht.raum||s>=w.schlag+4))continue; const feld1978=neon.zuende(w.wort, { farbe: this.licht.harmonie208?.neon(ton208)??ton208, hell: w.hell * .85 }); if(ort1978(this)){if(!feld1978)continue;neon.felder[feld1978.feld].ab1978=w.schlag; if(s>=w.schlag+4)continue} this.bus.sende('neonwort', w.wort) }
    }
    z.tor320=aus.staebe&&aus.tor320===aus.staebe?this.licht.raum.name:null
    z.lampion321=aus.lampion321===true&&this.licht.raum?.name==='kstreet'
    z.hof328=this.licht.raum?.name==='barn'?aus.hof328??null:null
    z.fuehrt330=z.lampion321?aus.fuehrt330:null
    z.seite359=z.lampion321?this.licht.paar289.seite359(s):null
    z.vier = L.vier
    z.getragen = L.getragen
    z.wasserruhe = L.raum === 'waterbridge' && L.wasserruhe === true
    if(this.licht.harmonie208 || z.harmonie208)z.harmonie208=this.licht.harmonie208
    z.schlaglicht = this.licht.voll ? aus.schlaglicht ?? null : null
    z.schlag = s; z.licht = aus.werte; z.front = z.schlaglicht ?? this.licht.front; z.puls = this.licht.puls?.aus ?? null; z.motiv = L.motiv ?? null; z.bisEigen = L.vorEinsatz == null ? undefined : L.vorEinsatz - s /* beides für die Leute: das Motiv des Spielers und die Schläge bis zum Drop aus der Platte selbst */; z.nebel = aus.nebel; z.rollo = aus.rollo ?? null; z.bodennebel = aus.bodennebel ?? 0; z.sanft = !this.licht.voll; z.halo = aus.halo ?? null; if (aus.staebe) { const r = this.ringe
      r.length = z.halo?.length ?? 0
      for (let i = 0; i < r.length; i++) r[i] = z.halo[i]
      r.staebe = aus.staebe; z.halo = r } z.laser = aus.laser ?? null; z.pixel = aus.pixel ?? null; z.kante = aus.kante ?? null; z.stufe = this.licht.anlage?.stufe ?? 1; z.blitz = aus.blitz ?? null; z.blendeHalten = !!aus.blendeHalten; this.maschine.aus = !!this.buehne?.dunst?.rest; const n = this.maschine.bild(L, s, this.buehne?.dunst?.room, z.fuelle ?? 1, energie); z.maschine = n.maschine; z.riss = n.riss; z.belichtung = aus.belichtung; z.biss = aus.biss ?? 0; z.decke = aus.decke ?? null; z.gegenlicht = z.schlaglicht ? null : this.#gesichter(L, s, aus); z.energie = energie; z.moment = this.licht.zustand.moment; z.art = L.art; z.fortschritt = L.fortschritt; z.bisDrop = this.eins == null ? undefined : this.eins - s; z.gipfel = this.licht.zustand.gipfel; z.nummer = this.licht.zustand.nummer ?? 0 /* der wievielte Drop dieser Platte, für die Armwelle */; z.wirkung = this.licht.zustand.wirkung; z.feuer = aus.feuer; if (spur) z.spur = spur
    if (L.handlicht && L.handschluss) {
      z.gegenlicht = z.randlicht = z.feuer = null
      z.maschine = z.riss = 0
    }
    z.blitzBand = !z.sanft && !!L.schlaglicht
    z.blitzTanz = z.blitzBand && (L.moment === 'drop' || L.moment === 'rollen')
    if (z.schlaglicht) {
      z.randlicht = z.feuer = z.randlicht = null
      if (!z.schlaglicht.an) z.maschine = z.riss = 0
    }
    for (let i = 0; i < 10; i++) z.fader[i] = RUHE[i] + (.92 - RUHE[i]) * aus.fader[i]
    // Nach den vier Takten bleibt der linke Regler auf dem Weg liegen,
    // den die Hand schon geschrieben hat. Seine Fingertaste bewegt ihn weiter.
    if (L.vierAufbau) z.fader[0] += (.98 - z.fader[0]) * L.fortschritt
    // Der Dunst selbst zieht weiter. Die Nebelmaschine darf im festen
    // Gegenlicht keine zusätzlichen Köpfe aufdrehen oder laufen lassen.
    const ds = Math.min(1, Math.max(0, s - (this.eben ?? s))); this.eben = s; const orte = this.licht.raum.strahler ?? [], nebel = !L.getragen && this.buehne?.dunst?.room?.nozzles.length ? this.buehne.dunst.room : null, farbe = nebel && (this.licht.buch.neonfarbe?.(L, .5) ?? [1, 1, 1]) // nur mit Nebelmaschine, siehe bild/nebel.js
    for (let i = 0; i < orte.length; i++) {
      // Ein von der Platte gestellter Kopf behält seine
      // Achse im Nebel. Die Stützenblende gilt weiter.
      const kopf = aus.strahler[i]
      const frei = kopf !== z.saal?.kegel[i]
      const vorn = orte[i].richtung ?? (orte[i].ort[1] < 9 ? -1 : 1), a = nebel && frei ? n.strahl(i, kopf, orte[i].ort, vorn, this.#rang(orte)[i], L, s, nebel, farbe) : kopf, o = a.ort ?? orte[i].ort, h = z.strahler[i] ??= { farbe: [0, 0, 0], ziel: [0, 0, 0], winkel: .08, weich: .3, gobo: -1, drehung: 0, unschaerfe: 0 }
      // Vordere Köpfe zeigen die Gasse hinunter, hintere kommen dem Pult entgegen. ort liegt in Blenderachsen (x, Tiefe, Höhe).
      const vor = a.vor ?? orte[i].richtung ?? (o[1] < 9 ? -1 : 1), c = Math.cos(a.neig)
      h.ziel[0] = o[0] + 7 * Math.sin(a.dreh) * c; h.ziel[1] = o[2] + 7 * Math.sin(a.neig); h.ziel[2] = -o[1] + vor * 7 * Math.cos(a.dreh) * c
      // Die freien Plätze neben dem Kreuz gehören dem Saal.
      const T = this.licht.buch.stuetzen ? this.#stuetze(i, a, o, vor, this.licht.buch.stuetzen, ds) : null; for (let k = 0; k < 3; k++) h.farbe[k] = (T?.farbe ?? a.farbe)[k] * a.staerke * 60 * (T?.blende ?? 1)
      if (z.schlaglicht || L.handlicht && L.handschluss) h.farbe.fill(0)
      h.ort = a.ort ? [a.ort[0], a.ort[2], -a.ort[1]] : null // ein Lichtbuch darf einen dunklen Strahler umhängen (Rombus, Gipfel)
      h.winkel = a.kegel * Math.PI / 180; h.gobo = a.gobo ?? -1; h.weich = (a.weich ?? .3) + (1 - (a.weich ?? .3)) * (T?.da ?? 0); h.schein = a.schein ?? 1; h.drehung = a.roll ?? s * .15; h.unschaerfe = a.blur ?? 0
    }
    if(vorn208)vorn208(this.licht,z,L,s,orte)
    if(club212)club212(this.licht,z,L,orte)
    const quelle = !this.deckeAlt && (nahlicht?.name === 'berghall' || nahlicht?.name === 'rombus') ? nahlicht : null
    if ((this.decke?.nah ?? null) !== quelle) {
      this.decke = quelle ? new Decke(quelle) : null
      if (!quelle) delete z.traverse
    }
    if(this.erstereihe208)z.erstereihe208=this.erstereihe208(this.licht,L,z)
    const regie214=pan214&&front212&&this.decke
    if(regie214)z.pan214=uebergabe214(this,z,L,s,ds)
    else if(an826&&z.pan214!==undefined){
      z.pan214=z.bahn226=undefined
      z.auslauf227=z.front212=null
    }
    this.decke?.bild(this.licht, z)
    if(anRiss216)z.eins216=eins216(this.licht,z,L)
    z.takt803=frei803(this.licht,z,L)
    if(an208){
      const id208=this.licht.raum.name
      if(id208==='trezor'||id208==='globe'||id208==='waterbridge'){
        if(this.nah208?.gruppen!==this.licht.gruppen||this.nah208.id!==id208)
          this.nah208=pult208(id208,this.licht.gruppen)
        this.nah208.bild(z,L,this.buehne,this.uhr,s)
      }else if(this.nah208){this.nah208=null;delete z.lichtnah208}
    }
    if(front212)saal212(this,z,orte)
    if(bogen212)bogen212(this,z,L,s)
    if(this.wellen212){if(!regie214)z.wellenlauf212=this.wellen212(z,L,s);zonenlicht212(z)}
    this.#koepfe(orte); const k = z.kugel; k.winkel = aus.kugel.drehung * 6.283; for (let j = 0; j < 2; j++) for (let c = 0; c < 3; c++) k.farben[j][c] = aus.kugel.farbe[c] * aus.kugel.an * (j ? 16 : 26)
    if (z.nah) {
      // Das Buch behält alle Geräte und die Wirkungen
      // der getippten Wörter. Erst die Bühne verteilt
      // die freien Plätze an die beiden Gruppen.
      z.nah.hinten = z.strahler
      z.nah.noten = s - L.letzteNote < 1.5 ? L.koepfe : null
      z.nah.schlag = s
      // Das Buch steuert weiter Farbe und Gegenlicht.
      // Das Auge gleicht das Schreiben nicht wieder aus.
      if (z.moment === 'aufbau') z.blendeHalten = true
      z.nebel = Math.max(z.sanft ? .22 : .29, z.nebel ?? .35)
    }
    return z
  }
}
/** Hauptwörter schreibt das Deutsche groß. Das erste Wort eines Satzes zählt nicht, dort ist jedes groß. Das längste gewinnt, bei Gleichstand das spätere. */
export function hauptwort(text) {
  let best = null; const worte = text.split(/\s+/)
  for (let i = 1; i < worte.length; i++) { const x = rein(worte[i]); if (/[.!?:]$/.test(worte[i - 1]) || !/^\p{Lu}/u.test(x) || x.length < 3 || x.length > 11) continue; if (!best || x.length >= best.length) best = x }
  return best
}
const rein = w => w.replace(/[^\p{L}\d-]/gu, ''), gleich = (a, b) => rein(a).toLowerCase() === rein(b).toLowerCase()
export { huelle }

function deckenplan212(){
 const plan={
  housegarden:{n:7,lagen:[[4,5],[0,2],[1,3],[6]],front:[[-1.42,4.02,-1.34],[1.42,4.02,-1.34]]},
  kstreet:{n:10,lagen:[[1,2],[0,3],[4,5,6,7],[8,9]],front:[[-1.22,4.53,-1.62],[1.22,4.53,-1.62]]},
  kisskat:{n:12,lagen:[[5,4,10,11],[3,2],[0,1],[6,7,8,9]],front:[[-1.28,2.80,-1.23],[1.28,2.80,-1.23]]}
 }
 const lauf=new WeakMap()
 const grenze=(x,w)=>Math.max(-w,Math.min(w,x))
 return function teile(licht,z,L,orte){
  const id=licht.raum.name,p=plan[id]
  let r=lauf.get(z)
  if(r&&z.zonen212===r.list)z.zonen212=null
  if(!p||orte.length!==p.n||z.strahler.length<p.n)return
  if(!r||r.ort!==orte||r.id!==id||r.kopf!==z.strahler[0]){
   r={ort:orte,id,kopf:z.strahler[0],list:p.lagen.map(a=>a.map(i=>z.strahler[i]))}
   lauf.set(z,r)
  }
  z.zonen212=r.list
  // In der Pause, bei Handgesten und bei Sonderbildern bleiben die
  // Originaltraversen frei. Die Farbe Null bleibt in jeder Phase Null.
  if(!(z.moment==='groove'||z.moment==='aufbau'||z.moment==='drop'||z.moment==='rollen')||
     L.ruht||L.frei||L.getragen||L.gipfel||L.gross>0||L.handschluss||L.schlaglicht||
     licht.anlage?.handstrahl?.fuehrt?.(L,z.schlag,licht.anlage.gipfel,licht.drops?.e?.name)||
     z.schlaglicht||z.blitzBand||z.blitz!=null||z.pixel||z.kante||licht.fort||
     licht.drops?.e?.strobo||licht.anlage?.abend?.bild||licht.saalZiel<=.1)return
  const dunkel=z.schlag-L.wirkung?.get('dunkel')?.schlag
  const blitz=z.schlag-L.wirkung?.get('strobo')?.schlag
  if((dunkel>=0&&dunkel<12)||(blitz>=0&&blitz<4))return
  const garten=id==='housegarden',club=id==='kisskat'
  for(let j=0;j<2;j++){
   const i=p.lagen[0][j],k=r.list[0][j],q=orte[i].ort
   if(licht.aus.strahler[i]===z.saal?.kegel?.[i]||
      k.ort&&(k.ort[0]!==q[0]||k.ort[1]!==q[2]||k.ort[2]!==-q[1]))continue
   // Die beiden festen Warmlichter, Kugelverfolger und alle sechs Köpfe
   // für Handrufe bleiben unverändert. Nur zwei freie Fächer greifen vor.
   if(club&&(L.kugelkoepfe?.has(i)||L.handkoepfe?.l.includes(i)||L.handkoepfe?.r.includes(i)||
      L.stufenkoepfe?.l===i||L.stufenkoepfe?.r===i))continue
   const o=p.front[j],v=k.ziel,seite=j?1:-1
   // Sieben Meter Stellweg aus dem Lichtbuch. Der ursprüngliche Schwenk
   // bewegt auch die neue Front über den ersten beiden Publikumsreihen.
   const x=seite*(garten?.95:club?1.07:.82)+grenze((v[0]-q[0])*(garten?.59:club?.198:.32),club?.94:.73)
   const d=club?4.47+grenze((v[2]+q[1]-5.8)*.39,.45):
    (garten?3.16:3.58)+grenze((v[2]+q[1]-(garten?2.2:1.55))*.27,.54)
   const dx=x-o[0],dy=(garten?1.39:club?1.24:1.21)-o[1],dz=-d-o[2]
   const meter=7/Math.sqrt(dx*dx+dy*dy+dz*dz)
   k.ort=o
   v[0]=o[0]+meter*dx;v[1]=o[1]+meter*dy;v[2]=o[2]+meter*dz
   if(!(k.winkel>0))continue
   k.winkel=garten?Math.min(.24,k.winkel):club?Math.min(.143,.065+k.winkel):Math.min(.22,.094+.37*k.winkel)
   k.weich=Math.min(.74,Math.max(z.sanft?.69:.53,k.weich))
   // Kürzerer Lichtweg. Alle drei Farbanteile um denselben Faktor absenken.
   const c=k.farbe,spitze=Math.max(c[0],c[1],c[2])
   const deckel=garten?(z.sanft?6:18):club?(z.sanft?5.5:15):(z.sanft?8:24)
   const f=1/Math.sqrt(1+(spitze/deckel)**2)
   c[0]*=f;c[1]*=f;c[2]*=f
   k.schein=Math.max(k.schein,z.sanft?.44:.75)
  }
 }
}
const club212 = vorn208 && new URLSearchParams(suchstand213).get('club212')==='1'?deckenplan212():null

function bauBogen212(){
 const speicher=new WeakMap()
 function richte(id,gruppen){
  const keller=id==='trezor',saal=id==='globe'
  // Je Reihe Tiefe, linkes und rechtes Ende, Höhe und Lichtkreise.
  // Waterbridge nach dem stärksten Ausschlag der jeweiligen Messgruppe.
  const plan=keller?[
   [2.5,-.83,1.4,3.15,['blitz_decke_1']],
   [3.4,-2,-.55,2.88,['blitz_rohr']],
   [4.6,-.3,1.4,3.15,['blitz_decke_2']],
   [8.4,-.3,1.4,3.15,['blitz_decke_3']]
  ]:saal?[
   [2.4,-1.2,1.2,3.5,['staebe_5'],['staebe_6']],
   [5,-1.7,1.7,3.5,['staebe_5'],['staebe_6']],
   [6.6,-1.7,1.7,3.5,['staebe_3'],['staebe_4']],
   [8.2,-1.7,1.7,3.5,['staebe_1'],['staebe_2']]
  ]:[
   [2.2,-.9,.9,3.05,[20,13,9],[15,17]],
   [3.4,-.9,.9,3.05,[5,11,4,1,22,0],[3,7,19,14,6,21],4.8],
   [6.4,-.9,.9,3.05,[8],[12]],
   [8.2,-.9,.9,3.05,[18,2,23],[10,16],10.4]
  ]
  const zonen=plan.map(([t,l,r,h,a,b=a,d=t])=>[a,b].map((liste,j)=>{
   const namen=liste.map(n=>typeof n==='number'?'led_b'+String(n).padStart(2,'0'):n)
   const quellen=namen.map(name=>3*gruppen.findIndex(g=>g.name===name))
   return {name:namen.join('+'),ort:[j?r:l,j?d:t,h],farbe:[1,1,1],quellen}
  }))
  const lampen=zonen.flat()
  // Im Groove sind die weißen Kreise oft alle aus. Das gemessene
  // farbige Streulicht im Keller liegt dann weiter auf den Gästen.
  const streu=keller?['rot_pult','rot_gang','blau_punkte'].map(name=>
   3*gruppen.findIndex(g=>g.name===name)).filter(k=>k>=0):[]
  const passt=lampen.every(l=>l.quellen.every(k=>k>=0))
  const punkte=new WeakMap()
  // Nur einmal je Sonde. Dieselben Koeffizienten wie im Gastlicht.
  // Bei einer gemeinsamen Röhre teilen die beiden Enden ihre Wirkung.
  function anteile(m){
   const K=m.licht.K,feld=[]
   for(let i=0;i<8;i++){
    const lampe=lampen[i],zone=i>>1
    const [t,l,r]=plan[zone]
    const x=Math.min(1,Math.max(0,(m.x-l)/(r-l)))
    const seite=keller?(i%2?x:1-x):1
    // Lokaler Anteil. Das breite Streulicht im restlichen Saal bleibt stehen.
    const d=Math.max(0,t-m.tiefe,m.tiefe-(plan[zone][6]??t))
    // Zwei benachbarte Kellerreihen teilen sich das Streulicht ohne
    // Doppelzählung. Der hinterste Auslauf endet vor der letzten Sonde.
    const reichweite=keller?(m.tiefe<t?t-(plan[zone-1]?.[0]??1):
     (plan[zone+1]?.[0]??11.4)-t):saal?2.36:2.1
    const u=Math.max(0,1-d/reichweite)
    const f=seite*u*u*(3-2*u)
    if(!(f>0))continue
    for(const k of keller?[...lampe.quellen,...streu]:lampe.quellen){
     const anfang=6*k
     for(let r=0;r<6;r++){
      const a=anfang+3*r
      if(K[a]+K[a+1]+K[a+2]>0)
       feld.push({k,o:r*4,farbe:lampe.farbe,r:f*K[a],g:f*K[a+1],b:f*K[a+2]})
     }
    }
   }
   punkte.set(K,feld)
   return feld
  }
  const bewegt=l=>l.farbe[0]!==1||l.farbe[1]!==1||l.farbe[2]!==1
  let alt,plate,limit,reihen
  const front={beleuchte(m,L,hell){
   alt?.beleuchte?.(m,L,hell)
   // Zwischen zwei Wellen ist die vorhandene Regie der gesamte Beitrag.
   if(!lampen.some(bewegt))return
   const K=m.licht?.K,w=plate.weights
   if(!(hell>0)||K?.length!==gruppen.length*18||w?.length!==gruppen.length*3)return
   const feld=punkte.get(K)??anteile(m)
   // Im Globe hat die vorhandene Regie die Reihen schon abgeblendet.
   const y=Math.min(1.999,Math.max(0,(9-m.tiefe)/2.2)),j=Math.floor(y)
   const pegel=reihen?reihen[j]+(reihen[j+1]-reihen[j])*(y-j):1
   // Das Grundlicht ist bereits in L. Nur die Differenz addieren,
   // bevor pultschein die sechs Richtungen komprimiert.
   for(let i=0;i<feld.length;i++){
    const a=feld[i],k=a.k,o=a.o,c=a.farbe
    L[o]=Math.max(0,L[o]+pegel*w[k]*a.r*(Math.min(limit,c[0])-1))
    L[o+1]=Math.max(0,L[o+1]+pegel*w[k+1]*a.g*(Math.min(limit,c[1])-1))
    L[o+2]=Math.max(0,L[o+2]+pegel*w[k+2]*a.b*(Math.min(limit,c[2])-1))
   }
  }}
  return {id,gruppen,bild(z,b){
   if(!passt)return
   alt=z.front;plate=b.plate;limit=z.sanft?1.64:2.1
   reihen=z.gegenlicht?.reihen
   for(const l of lampen)l.farbe.fill(1)
   z.zonen212=zonen
   z.front=front
  }}
 }
 return function stelle(V,z,L,s){
  const licht=V.licht,id=licht.raum.name,b=V.buehne,m=z.moment
  if(id!=='trezor'&&id!=='globe'&&id!=='waterbridge')return
  const seit=s-L.letzterDrop,dunkel=s-L.wirkung?.get('dunkel')?.schlag
  const strobo=s-L.wirkung?.get('strobo')?.schlag
  if(L.raum!==id||b?.raum?.id!==id||!b.plate?.weights||!Number.isFinite(s)||
     !(m==='groove'||m==='klein'||m==='ankommen'||m==='aufbau'||m==='rollen'||m==='drop')||
     L.ruht||L.frei||L.vier||L.handschluss||L.getragen||L.gipfel||L.gross>0||
     ((m==='drop'||m==='rollen')&&L.gipfelAb!=null&&L.gipfelAb>=0)||
     L.schlaglicht||z.schlaglicht||z.blitzBand||z.blitz!=null||z.pixel||z.kante||z.blendeHalten||
     z.gegenlicht?.mal===0||z.gegenlicht?.auslauf>0||licht.fort||licht.saalZiel<=.1||licht.saal<=.001||
     licht.inszenierung?.hauptbild||licht.anlage?.abend?.bild||licht.drops?.e?.strobo||
     licht.anlage?.handstrahl?.fuehrt?.(L,s,licht.anlage.gipfel,licht.drops?.e?.name)||
     !freiBogen212('nah',licht.belegt?.()??0)||(dunkel>=0&&dunkel<12)||(strobo>=0&&strobo<4)||
     ((m==='drop'||m==='rollen'||m==='aufbau')&&(licht.drops?.e||z.art==='eigen'))||
     (id==='trezor'&&(L.keller?.an===0||seit>=0&&seit<16))||
     (id==='waterbridge'&&(L.wasserruhe||L.bogen==='handruhe'||L.art==='frei'||!(z.decke?.an>0))))return
  let a=speicher.get(V)
  if(a?.gruppen!==licht.gruppen||a.id!==id){
   a=richte(id,licht.gruppen)
   speicher.set(V,a)
  }
  a.bild(z,b)
 }
}
const bogen212 = an208 && new URLSearchParams(suchstand213).get('bogen212')==='1'?bauBogen212():null

function steuerung212(v,suche=suchstand213??''){
 const schalter=new URLSearchParams(suche).getAll('welle212')
 if(schalter.length!==1||!['1','pruefen'].includes(schalter[0]))return null
 const pruefen=schalter[0]==='pruefen'
 const finger=new URLSearchParams(suche).get('zug218')==='1'?finger218(v):null
 // Länge in Schlägen, Gewicht, Breite in Reihen, Versatz für Wechsel.
 const buch={
   barn:[6,.53,1.56,0],'elise-indoor':[4,.97,1.24,0],
   'elise-yard':[6,.76,1.55,1],waterbridge:[8,.65,1.72,1],
   globe:[4,.89,1.48,1],trezor:[4,.95,1.14,0],
   rombus:[4,1,1.24,0],housegarden:[6,.85,1.49,0],
   kstreet:[4,.94,1.20,1],kisskat:[4,.86,1.39,1],
   berghall:[6,1,1.37,0],sunrise:[8,.68,1.66,1]
 }
 let raum=null,zuletzt=-Infinity,griff=null,vorher=-Infinity,stand=0
 const f={richtung:0,lauf:0,kraft:0,breite:1.3,raum:null,pruefen}
 const eng=x=>Math.max(0,Math.min(1,x))
 const weich=x=>(x=eng(x),x*x*(3-2*x))
 function still(){finger?.frei();griff=null;zuletzt=vorher=-Infinity;stand=0}
 v.bus.hoere('pause',still)
 v.bus.hoere('moment',e=>{
   if(e.neuerRaum||['rast','gehen','ausklang','einlass'].includes(e.nach))still()
   if(!['groove','rollen'].includes(e.nach))griff=null
 })
 v.bus.hoere('pultklang225',e=>{
   if(!e||e!==v.bus.klang225||!(e.bis>e.ab)||!(e.dauer>0))return
   if(!e||!['echo','hoehen'].includes(e.art)||!Number.isFinite(e.schlag))return
   if(e.schlag-zuletzt>=(finger?7.88:11.5))griff=e
 })
 // Für geplante Einsen rechnen wir rückwärts vom tatsächlichen hörbaren
 // Ziel. Die Mikro-Pause bleibt im Besitz des jeweiligen Lichtbuchs.
 return function lauf212(z,L,s) {
   const id=v.licht.raum?.name
   if(raum!==id||vorher>s+.025){still();raum=id}
   const dt=Number.isFinite(vorher)?Math.min(.24,Math.max(0,s-vorher)):0
   vorher=s
   z.frei218=false
   const plan=buch[id]
   if(block224(v)||!plan||!Number.isFinite(s)||L.ruht||L.frei||L.vier||L.getragen||L.gipfel||
      L.gross||L.handschluss||L.wasserruhe||L.bogen==='handruhe'||z.schlaglicht||
      z.blitz!=null||z.blitzBand||z.moment==='halt'||z.moment==='gehen'||z.moment==='rast'||
      z.moment==='einlass'||z.moment==='ausklang'||(L.raum&&L.raum!==id)){
      griff=null
      finger?.frei()
      if(pruefen)globalThis.wellenwert212=null
      return null
   }
   const [dauer,staerke,breite,versatz]=plan
   z.frei218=!!finger
   if(z.moment==='aufbau')finger?.frei()
   let art=z.moment==='aufbau'?'aufbau':z.moment==='rollen'||z.moment==='drop'?'drop':'lauf'
   function setze(r,l,k=1){
     if(art!=='taste')finger?.frei()
     f.art=art;f.dauer=dauer
     f.raum=id;f.richtung=r;f.lauf=eng(l);f.kraft=staerke*eng(k);f.breite=breite
     return f
   }
   if(pruefen){
     globalThis.wellenwert212=null
     const p=globalThis.wellenprobe212
     if(p&&[-1,0,1].includes(p.richtung)&&Number.isFinite(p.lauf))
        return setze(p.richtung,p.lauf,p.richtung?1:0)
     return null
   }
   // Auch bei langsamen Fingern folgen die Reihen dem Fortschritt statt
   // einer absoluten Stoppuhr. Zwischen zwei Tasten gleitet das Licht.
   const m=z.moment
   if(m==='aufbau'){
     const x=eng(L.fortschritt||0)
     stand+=Math.min(.46*dt,Math.max(0,x-stand))*(1-Math.exp(-dt*12))
     const t=stand
     if(t<=0)return null
     return t<.56 ? setze(1,weich(t/.56),weich(t/.12)) : setze(-1,weich((t-.56)/.44))
   }
   stand=0
   const bis=z.bisEigen
   if(m==='groove'&&Number.isFinite(bis)&&bis>=0&&bis<=dauer*2){
     const x=bis/dauer
     return x>1?setze(1,2-x,weich((2-x)*4)):setze(-1,1-x)
   }
   // Beim Drop trifft die Eins vorn. Anschließend erst ab der nächsten
   // Phrase reagieren, damit der Akzent selbst Platz und Luft bekommt.
   const seit=s-(L.letzterDrop??-1e9)
   const p253=v.bus.landung
   if(p253?.nachsatz252&&p253.raum===id&&p253.schlag===L.letzterDrop&&p253.haupt===8&&
      (m==='drop'||m==='rollen')&&seit>=0&&seit<16){
     const zug254=akzent253(id,seit,setze)
     if(zug254||m==='drop')return zug254
   }
   if((m==='drop'||m==='rollen')&&seit>=0&&seit<1.6){
     return setze(-1,1,1-weich(seit/1.6))
   }
   const hand226=griff&&griff===v.bus.klang225&&s>=griff.ab&&s<griff.bis&&v.bus.hoerbar225?.(s)
   if((m==='drop'||m==='rollen'&&!hand226)&&
      !(p253?.nachsatz252&&p253.raum===id&&p253.schlag===L.letzterDrop&&p253.haupt===8)){
     const art=L.dropweg?.nr??z.nummer??0
     const ab=id==='trezor'?16:art===2?8:4
     const x=(seit-ab)/dauer
     if(x>=0&&x<=1.24){
       const richtung=((art+versatz)&1)?-1:1
       return setze(richtung,x,.82*weich(x*5)*weich((1.24-x)/.24))
     }
   }
   const wechsel=L.tausch
   if(finger&&wechsel&&wechsel.ab>=0&&s>=wechsel.ab&&s<wechsel.schlag){
     art='tausch'
     const x=(s-wechsel.ab)/(wechsel.schlag-wechsel.ab)
     return setze(1,weich(x),.90*weich(x*6)*weich((1-x)*6))
   }
   function paar(){
     if(!['ankommen','groove','rollen','uebergang'].includes(m)||seit<5){finger?.frei();return null}
     const hand=finger?.bild(s,dt,z)
     if(!hand)return null
     art='taste'
     return setze(hand.richtung,hand.richtung===1?hand.ort:1-hand.ort,hand.kraft)
   }
   if(!griff||griff.gespielt208===false||!['groove','rollen'].includes(m))return paar()
   if(griff!==v.bus.klang225||s>=griff.bis||(s>=griff.ab&&!v.bus.hoerbar225?.(s))){griff=null;return paar()}
   const d=(s-griff.ab)/griff.dauer
   if(d<0)return paar()
   if(!(griff.bis>griff.ab)){griff=null;return paar()}
   art=griff.art
   zuletzt=griff.schlag
   const aus=weich((griff.bis-s)/(.20*griff.dauer))
   const wert=setze(griff.art==='echo'?1:-1,d,(finger?1:.82)*weich(d*9)*aus)
   wert.dauer=griff.dauer;wert.echoNach225=griff.echoNach
   return wert
 }
}
function zonenlicht212(z){
 const g=z.zonen212,folge=z.wellenlauf212
 if(!folge||!g||g.length<4||g.length>8)return
 const {richtung,lauf,raum,pruefen,breite,kraft}=folge
 const mitte=z.bahn226??((richtung===1?lauf:1-lauf)*(g.length-1))
 const sanft=z.sanft!==false
 const k=sanft?.64:1.10
 const dunkel=sanft?.22:.40
 const werte=pruefen?[]:null
 for(let i=0;i<g.length;i++){
   // Ein weicher heller Kamm. Die Nachbarreihe greift in den Auslauf,
   // ohne dass alle Reihen gleichzeitig heller werden. Farbe bleibt gleich.
   const x=Math.min(1,Math.abs(i-mitte)/breite)
   const w=.5+.5*Math.cos(Math.PI*x)
   const faktor=1+kraft*((k+dunkel)*w-dunkel)
   if(pruefen)werte.push(faktor)
   if(faktor===1)continue
   const gruppe=g[i]
   if(!gruppe)continue
   const teil338=faktor>1&&folge.art==='hoehen'&&richtung===-1&&g.length===4&&
     (raum==='globe'||raum==='waterbridge'||raum==='trezor')&&breite>0&&
     gruppe.length===2&&gruppe[0]?.quellen?.length&&gruppe[1]?.quellen?.length&&
     gruppe[0].farbe&&gruppe[1].farbe
   const seite338=teil338?Math.max(0,Math.min(1,.5+(i-mitte)/breite)):0
   for(let j=0;j<gruppe.length;j++){
     const a=gruppe[j]
     if(a?.farbe){
       const h=teil338?faktor-.25*(faktor-1)*(j?1-seite338:seite338):faktor
       a.farbe[0]*=h;a.farbe[1]*=h;a.farbe[2]*=h
     }
     else a?.colour?.multiplyScalar(faktor)
   }
 }
 if(pruefen)globalThis.wellenwert212={richtung,lauf,raum,gewichte:werte}
}

function finger218(v){
 let ab=-Infinity,bis=-Infinity,weg=0,soll=0,an=0,offen=0,rest=0
 function frei(){ab=bis=-Infinity;weg=soll=an=offen=rest=0}
 function lauf(s){
   if(!(s>bis))return
   if(soll>weg&&Number.isFinite(bis)){
     // Die Geschwindigkeit schwankt mit dem Beat. Der integrierte Weg
     // zwischen zwei Uhrzeiten ist unabhängig von der Anzahl der Bilder.
     const tau=2*Math.PI
     const d=s-bis+.15*(Math.sin(tau*s)-Math.sin(tau*bis))/tau
     const bpm=v.uhr?.bpmBei?.(s)
     const tempo=Math.max(.31,Math.min(.46,43.8/(bpm>0&&Number.isFinite(bpm)?bpm:120)))
     const r=tempo/5.4,diff=soll-weg
     const gleich=Math.min(d,Math.max(0,(diff-r)/tempo))
     weg=soll-Math.max(0,diff-tempo*gleich)*Math.exp(-5.4*(d-gleich))
   }
   bis=s
 }
 let folge354=false,start361=0,stand361=0
 function druck(s,n=1){
   if(s<ab-.025||s-ab>2.65){
     folge354=false
     start361=s
     stand361=0
     weg=soll=an=rest=0
     bis=s
     n--
   }else{
     lauf(s)
     rest=impuls(s)
     if(s>ab+.015)folge354=true
   }
   // Weniger als zwei Reihen Restweg, auch beim schnellsten Triller.
   // Die Korrektur oberhalb eines Viertels verhindert einen harten Stopp.
   for(let i=0;i<n;i++)soll+=Math.max(0,1-Math.max(0,soll-weg-.25)*3)/12
   ab=s
 }
 function impuls(s){
   if(!folge354)return 0
   const t=Math.max(0,Math.min(1,(s-ab)/.45))
   const a=Math.min(1,t*3.0),r=Math.max(0,(t-1/3)*1.5)
   return (rest+(1-rest)*a*a*(3-2*a))*(1-r*r*(3-2*r))
 }
 v.bus.hoere('taste',e=>{
   if(!e?.richtig||!e.eigen213||e.still||e.geschenkt||e.repeat||e.maustaste||
     (e.hand!=='l'&&e.hand!=='r'))return
   if(sperre224(v)){frei();return}
   const s=v.uhr?.schlagAmOhr?.()
   if(Number.isFinite(s))druck(s)
   else offen=Math.min(12,offen+1)
 })
 function bild(s,dt,z){
   if(offen){druck(s,offen);offen=0}
   if(s-ab>2.65){an=0;return null}
   lauf(s)
   const x=Math.min(1,Math.max(0,(s-ab-.55)/1.95))
   const t=1-x*x*(3-2*x)
   const seit361=Math.max(0,s-start361)
   const vor361=Math.max(0,1-seit361/.05)
   const zeit361=seit361+.012*vor361*vor361
   z.schritt361=Math.max(0,zeit361-stand361)
   stand361=Math.max(stand361,zeit361)
   dt=Math.min(.24,z.schritt361)
   const m=1-Math.exp(-dt/(z.sanft===false?.105:.16))
   an+=m*(t-an)
   const takt=.5+.5*Math.cos(2*Math.PI*s)
   const ort=1-Math.abs(1-weg%2)
   if(an831)z.paar831=Math.floor((weg+1)/2)%4
   const kraft=an*(.65+.08*takt+(z.sanft===false?.17:.105)*impuls(s))
   return an>.005?{ort,kraft,richtung:weg%2<=1?1:-1}:null
 }
 return {frei,bild}
}

function bank224(paare){
 return [4,5,6,7,8].map(n=>[0,1,2].map(start=>{
   const gruppen=paare.map(()=>[])
   const a=[2,0,1][start]
   const b=start===2?0:3
   gruppen[start]=paare[start]
   gruppen[start+1]=paare[start+1]
   if(n>=6)gruppen[a]=paare[a]
   else if(n===5)gruppen[a]=[paare[a][a%2]]
   if(n===8)gruppen[b]=paare[b]
   else if(n===7)gruppen[b]=[paare[b][b%2]]
   return {zonen:gruppen,flach:gruppen.flat()}
 }))
}
function felder224(D,w,n,standard){
 if(!w?.richtung||!Number.isFinite(w.lauf))return D.wahl224?.[n-4]??standard
 const x=D.mitte226??(3*Math.min(1,Math.max(0,w.richtung===1?w.lauf:1-w.lauf)))
 // Drei Paare reichen bis zum Mittelpunkt, danach liegen sie weiter hinten.
 const bank=D.zonen212.bank224
 D.wahl224??=[]
 for(let j=0;j<5;j++)D.wahl224[j]=bank[j][j<2?Math.min(2,Math.floor(x)):x<1.5?0:2]
 return D.wahl224[n-4]
}
function block224(v){
 const belegt=v.licht.belegt?.()??0
 return !!(belegt&(recht224.pause|recht224.wechsel|recht224.handruhe|recht224.moment))
}
function sperre224(v){
 const L=v.licht.zustand
 if(block224(v))return true
 if(!L)return false
 const s=v.uhr?.schlagAmOhr?.(),tausch=L.tausch
 return L.ruht||L.frei||L.vier||L.getragen||L.gipfel||L.gross||L.handschluss||
   L.wasserruhe||L.bogen==='handruhe'||s-L.letzterDrop<5||
   tausch?.ab>=0&&s>=tausch.ab&&s<tausch.schlag||
   ['halt','gehen','rast','einlass','ausklang','aufbau','drop'].includes(L.moment)
}

function akzent253(id,b,setze){
 const glatt=x=>x*x*(3-2*x)
 if(b<1.6)return setze(-1,1,.28*(1-glatt(b/1.6)))
 const hof=id==='elise-yard',kat=id==='kisskat'
 const vor=hof?4.8:kat?2.75:3.5,nach=hof?5.25:kat?4:4.5
 if(b<8-vor||b>8+nach)return null
 const zug=kat?.77:hof?.88:.93
 if(b<8){
   const x=(b-8+vor)/vor
   return setze(-1,glatt(x),zug*glatt(x))
 }
 const x=(b-8)/nach
 return setze(1,glatt(x),zug*(1-glatt(x)))
}

const orte1978=new Set(["barn","elise-yard","elise-indoor","kstreet","kisskat","rombus","berghall","housegarden","globe","trezor","sunrise","waterbridge"])
function wahl2113(werte){
 return Array.isArray(werte)&&(werte.length===0||werte.length===1&&werte[0]==='1')
}
function ort1978(v){
 return v.wand1978&&orte1978.has(v.licht.raum?.name)
}
function wirkung1978(v,e){
 if(!ort1978(v)||!v.wort||v.marke1978!==e.name||!e.wort||!gleich(e.wort,v.wort)||
    !Number.isFinite(e.schlag)||!(e.staerke>0))return
 if(v.gezeigt1978)return
 v.wartend.push({schlag:e.schlag,wort:v.wort,hell:e.staerke>=1?1:.7,ort1978:v.licht.raum})
 v.gezeigt1978=true
}
