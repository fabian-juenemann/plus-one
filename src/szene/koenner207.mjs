import {suchstand213} from "../einstellungen.js"
// Zwei Gäste pro Boden. Ein gemeinsamer musikalischer Rahmen, zwei verschiedene Stimmen.
// Kein eigener Renderpfad. Die Quellbewegungen sind die 53-Knochen-Clips aus publikumhand.
const tau=2*Math.PI
const begrenze=x=>Math.max(0,Math.min(1,x))
const weich=x=>{x=begrenze(x);return x*x*(3-2*x)}
const mod=(x,n)=>x-n*Math.floor(x/n)
const bild=p=>.5+p.x/p.y*(1333/1920)
const frei=p=>!p.figur&&!p.rolle&&!p.rolle3d&&!p.zusatz207&&!p.oben&&!p.leise&&
 p.nummer>=1&&p.nummer<=64&&p.reihe<=2&&p.id!=='pink'&&p.id!=='platin'&&p.id!=='glanz'
const boeden=['barn','elise-indoor','elise-yard','waterbridge','globe','trezor','rombus',
 'housegarden','kstreet','kisskat','berghall','sunrise']

// Nur bei Raumwechsel. Bevorzugt die Lücken neben den Gesichtern im Blick vom Pult.
// Ab dem zweiten Gast lassen wir Platz für die erste Antwort und wählen ein anderes Rig.
export function paar207(F,personen){
 const id=F.d.id,raum=boeden.indexOf(id)
 if(raum<0)return []
 const anker=id==='barn'?(F.eigeneBoxen?18:personen[4]?.figur?9:8):64
 const wahl=[]
 for(let i=0;i<2;i++){
  let gast=null,bester=-Infinity
  for(const p of personen){
   if(!frei(p)||p.nummer>anker||p.y<2||p.y>7||p.z>.4||p.visible===false)continue
   const x=bild(p),a=wahl[0]
   if(id==='elise-indoor'&&x*1920>614&&x*1920<902)continue
   if(!(x>.052&&x<.948)||a&&(p.id===a.id||Math.abs(x-bild(a))<.099))continue
   let wert=-.38*p.y-12*Math.max(0,.14-Math.min(x,1-x))-.18*Math.abs(p.dreh)
   for(const q of personen){
    if(q===p||q.zusatz207||q.nummer>anker||q.y>p.y+1.6)continue
    const luecke=Math.abs(bild(q)-x)
    if(q.y<p.y)wert-=4*begrenze(1-luecke*q.y/.265)
    if(q.figur||q.rolle)wert-=3.5*begrenze(1-luecke/.095)
   }
   if(a)wert-=1.4*Math.abs(.31-Math.abs(x-bild(a)))
   if(wert>bester){gast=p;bester=wert}
  }
  if(gast)wahl.push(gast)
 }
 if(raum%2)wahl.reverse()
 return wahl
}

// Die Vorverarbeitung lässt die Beine im Weltbezug. Kontaktpunkt und tiefe
// Schulter des Groove, danach die charakteristische Armpose des Drop bestimmen.
function vermesse(p,m,fuss,nr){
 const g=m?.profile?.groove,d=m?.profile?.drop
 if(!g?.bilder||!d?.bilder||m.meta.fuesse?.length!==2)return
 const v=[0,0,0],ursprung={x:0,y:0,z:0,grosse:1,dreh:0}
 let tief=Infinity,boden=0,spitze=-Infinity,hoch=0,links=true
 for(let i=0;i<g.bilder;i++){
  fuss(m.clips.groove,i*424,ursprung,m.meta.fuesse[0],v,1,0)
  const l=v[2]
  fuss(m.clips.groove,i*424,ursprung,m.meta.fuesse[1],v,1,0)
  const h=g.kopf[i],gewicht=.5*(h[2]+h[3])+2*Math.min(l,v[2])
  if(gewicht<tief){tief=gewicht;boden=i}
 }
 for(let i=0;i<d.bilder;i++){
  const h=d.kopf[i],u=d.umriss[i]
  const l=u[1]-h[2]+.16*Math.abs(u[0]),r=u[3]-h[3]+.16*Math.abs(u[2])
  const wert=Math.max(l,r)+.31*Math.abs(l-r)
  if(wert>spitze){spitze=wert;hoch=i;links=l>r}
 }
 if(!Number.isFinite(tief+spitze))return
 // Die vorhandenen Schutzstreifen an hohen Böden, Tafel und im KissKat berücksichtigen.
 const tafel=Math.abs(bild(p)-.5)<.37
 const limit=tafel&&p.z>0?.47:tafel&&p.y<3?.54:.97
 return {nr,boden:boden/15,hoch:hoch/15,links,limit,t:0,arm:0,l:0,r:0,bremse:0}
}

export function start207(F,personen,modelle,fuss,suche=suchstand213){
 if(new URLSearchParams(suche).get('koenner207')!=='1')return
 const duo=[]
 const wahl846=paar207(F,personen)
 const an846=new URLSearchParams(suche).get('tanzpaar846')==='1'
 if(an846)sicht846(F,personen,wahl846)
 for(const p of wahl846){
  const k=vermesse(p,modelle.get(p.id),fuss,duo.length)
  if(!k)continue
  if(F.d.id==='kisskat'||F.d.id==='housegarden'||F.d.id==='barn')k.limit*=.72
  p.tanz207=k
  duo.push(p)
 }
 if(duo.length)F.duo207=duo
 if(duo.length===2&&an846)
   F.paar846={bereit:false,ab:null,vorn:1,zuletzt:-Infinity}
}

function bogen(x,zeit){
 return weich(x/.58)*weich((zeit-x)/.8)
}

// t ist die Tanzuhr inklusive Rombus-Versatz. Während der Klatschpartitur
// übernimmt die bestehende IK die Hände. Die Fußphase läuft auf derselben Uhr weiter.
export function takt207(F,z,t,schritt,ds){
 const sprung=ds<0||ds>=.5||schritt<0||schritt>=.5
 if(!sprung&&schritt===0)return
 const s=F.schlag,m=F.moment
 const drop=m==='drop'||m==='rollen'&&z.zweiter===true
 const leise=z.vier||z.getragen||m==='ende'||m==='gehen'||m==='ausklang'||m==='rast'||m==='einlass'
 const pause=m==='halt'||m==='break'||m==='klein'
 const aufbau=m==='aufbau'?begrenze(z.fortschritt??0):0
 const n=z.tanz260
 const antwort254=drop&&n?.nachsatz252&&n.raum===F.d?.id&&n.schlag===z.leuteSeit&&n.haupt===8
 const seit=s-(Number.isFinite(z.leuteSeit)?z.leuteSeit:F.ab)-(antwort254?8:0)
 const teil=mod(t,16),wechsel=teil>=8,acht=mod(teil,8)
 const weichheit=sprung?1:1-Math.exp(-5*schritt)
 const seit846=F.paar846?einsatz846(F,z,t,sprung):-1
 for(const p of F.duo207){
  const k=p.tanz207,antwort=k.nr===1
  const nach=antwort!==wechsel
  const figur=pause||leise?0:bogen(acht-(nach?3.5:.5),nach?2.45:3.3)
  // Druck auf dem Viertel, die zweite Stimme etwas hinter der Eins.
  // Kleine Zeitdehnung mit exakt null Drift statt ein zweites Metronom.
  k.bremse+=((pause?.018:antwort?.023:.033)-k.bremse)*weichheit
  const tritt=t-(antwort?.087:0)
  k.t=tritt+k.boden-k.bremse*Math.sin(tau*tritt)
  // Die maximale Armkontur sitzt bei 1.5 bzw. 4.5 Schlägen der ersten Phrase.
  // Der Akzent geht danach an die andere Person, die eigene Clipuhr bleibt stetig.
  k.arm=t+k.hoch-(antwort?4.5:1.5)+(antwort?.054:-.037)*Math.sin(Math.PI*t)
  const gross=drop?weich((seit-(antwort?1.12:.03))/.56):0
  const offen=leise?0:pause?.02:Math.max(p.drop*(drop?.36+.6*gross:1),figur*(antwort?.72:.81),
    (.78+.17*Math.cos(Math.PI*.5*(seit-(antwort?1.5:.4))))*gross,.45*aufbau)
  const kraft=Math.max(z.vier?0:p.antwort,Math.min(k.limit,offen))
  const gegen=kraft*(.38+.34*gross+.22*aufbau)
  // Die freie Hand öffnet die Silhouette. Eine gute Viertelnote
  // später antwortet der Partner. Die Hauptgeste behält ihren Weg.
  // Auf dem hohen Boden in Waterbridge kann die laufende Geste schon
  // nahe an der niedrigen Armgrenze liegen. Von dort aus öffnen, damit
  // der erste Teil der Bewegung nicht unter der laufenden Geste verschwindet.
  const grund846=Math.max(gegen,z.vier?0:p.antwort)
  const wink846=seit846>=0&&seit846<3.5?
    bogen(.82*(seit846-(k.nr===F.paar846.vorn?0:1.125)),1.75):0
  const neben=grund846+wink846*Math.max(0,.82*k.limit-grund846)
  k.l+=((k.links?kraft:neben)-k.l)*weichheit
  k.r+=((k.links?neben:kraft)-k.r)*weichheit
 }
}

// Der Adapter wird ausschließlich auf den publikumhand-Hook angewandt.
// Für lokale Arme denselben Vorzeichenabgleich und dieselbe Normierung wie pose()
// benutzen. Die Originalschleife für alle anderen Gäste bleibt bytegleich.
function einmal(q,a,b){
 const pos=q.indexOf(a)
 if(pos<0||pos!==q.lastIndexOf(a))throw Error('koenner207 Anschluss fehlt oder doppelt: '+a)
 return q.slice(0,pos)+b+q.slice(pos+a.length)
}
export function koenner207(q){
 if(q.includes('start207('))throw Error('koenner207 bereits eingebaut')
 const pose='function pose(puffer,offset,folge,beat,faktor,drei){'
 const ab=q.indexOf(pose),bis=q.indexOf('function fuss(',ab)
 if(ab<0||bis<=ab)throw Error('koenner207 erwartet die originale Poseninterpolation')
 let arm=einmal(q.slice(ab,bis),pose,'function arm207(puffer,offset,folge,beat,faktor,von,bis){\n const drei=424')
 arm=einmal(arm,' const ende=offset+drei',' const ende=offset+bis;offset+=von;a+=von;b+=von')
 q=einmal(q,pose,arm+pose)
 const start='  vier=leer?null:klatsch(d,personen,modelle)'
 q=einmal(q,start,start+'\n  if(!leer)start207(F,personen,modelle,fuss)')
 const takt='   regie(F,z,beat,ds)'
 q=einmal(q,takt,takt+'\n   if(F.duo207)takt207(F,z,tanz,schritt,ds)')
 const basis=' const t=g?g.zeit:beat*p.tempo*(leise&&p.nummer%3!==1?.5:1)+p.phase'
 q=einmal(q,basis,[
  ' const k=p.tanz207',
  ' if(k&&!g&&!leise){',
  '  pose(a,b,m.clips.groove,k.t,1,drei)',
  '  if(k.l>.001)arm207(a,b,m.clips.drop,k.arm,k.l,5*8,24*8)',
  '  if(k.r>.001)arm207(a,b,m.clips.drop,k.arm,k.r,24*8,43*8)',
  ' }else{',basis].join('\n'))
 const ende=' if(g?.anteil>0)pose(a,b,m.clips.drop,g.schnitt,weich(g.anteil),drei)'
 q=einmal(q,ende,ende+'\n }')
 return "import {start207,takt207} from './koenner207.mjs'\n"+q
}

function sicht846(F,personen,wahl){
 if(wahl.length!==2)return
 const id=F.d.id,a=wahl[0],b=wahl[1]
 let i=0,n,modell
 if(id==='elise-indoor'&&a.nummer===13&&a.id==='gold'&&b.nummer===47){
   n=60;modell='muetze'
 }else if(id==='kisskat'&&a.nummer===9&&a.id==='tuerkis'&&b.nummer===5){
   n=14;modell='zopf'
 }else if(id==='barn'&&F.eigeneBoxen&&a.nummer===11&&b.nummer===9){
   n=10;modell='tinte'
 }else if(id==='barn'&&!F.eigeneBoxen&&a.nummer===7&&b.nummer===9){
   i=1;n=8;modell='muetze'
 }else if(id==='globe'&&a.nummer===8&&b.nummer===5){
   i=1;n=9;modell='grosser'
 }else return
 const q=personen[n-1],partner=wahl[1-i]
 if(q?.nummer===n&&q.id===modell&&q.id!==partner.id&&frei(q)&&q.visible!==false&&
    q.y>=2&&q.y<=7&&q.z<=.4&&bild(q)>.052&&bild(q)<.948&&
    Math.abs(bild(q)-bild(partner))>=.099)wahl[i]=q
}
function einsatz846(F,z,t,sprung){
 const a=F.paar846,h=F.musik420,p=z.puls,paar=F.duo207
 // Nach Suche, Stille oder einer Regiegeste zuerst eine echte Lücke
 // abwarten. Ein ausklingender Schlag darf die Antwort nicht neu starten.
 if(sprung||F.moment!=='groove'||!h?.aktiv||!p?.echt||h.platte!==p.deck?.stueck||
    h.pause795>=0||h.atem907>0||z.wasserruhe||z.getragen||z.bogen==='handruhe'||
    z.handschluss||z.vier||z.tanz260||z.ruht||F.szenenTempo||F.wiedersehen||
    F.dachHand||F.feiern?.length||paar.length!==2||
    paar.some(g=>g.auf<.99||g.antwort>.09||g.figur||g.rolle||g.rolle3d)){
   a.bereit=false;a.ab=null
   if(sprung)a.zuletzt=-Infinity
   return -1
 }
 if(a.platte!==h.platte){
   a.ab=null;a.platte=h.platte;a.bereit=false
 }
 if(p.klatsche<.12)a.bereit=true
 if(a.bereit&&p.klatsche>=.53){
   a.bereit=false
   if(h.ziel>.36&&t-a.zuletzt>=16){
     a.ab=a.zuletzt=t
     a.vorn=1-a.vorn
   }
 }
 return a.ab===null?-1:t-a.ab
}
