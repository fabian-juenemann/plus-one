import {suchstand213} from "../einstellungen.js"
// Nur Gäste im KissKat, nur per URL. Die Rollen und das Stammmodell behalten
// ihre Geometrie. Laufzeitteil und Textadapter haben keine Abhängigkeiten.
const query=new URLSearchParams(suchstand213)
const aktiv=query.get('stoff207')==='1'&&query.get('material')!=='0'
const kopien=new WeakMap()

// Schulterhöhe, Bund, Oberkörpermarke in Millimetern am unverformten Rig.
// RGB aus den Hautpunkten neben den Stoffflächen. Letzte Spalte für freie
// Männeroberkörper. Gäste mit fremden Modellen behalten ihr eigenes Outfit.
const masse={
  flecht: [1398,1001,1195,194,139,115,0],
  gelb:   [1284, 915,1099,189,142,112,0],
  gold:   [1367, 971,1166,177,122, 92,0],
  grosser:[1841,1317,1562,136, 93, 78,1],
  kette:  [1614,1108,1383,194,127, 98,1],
  locke:  [1499,1076,1263,155,105, 84,1],
  muetze: [1590,1140,1344,175,125,106,1],
  tinte:  [1599,1104,1376,188,128,103,1],
  tuerkis:[1493,1068,1282,193,135,107,0],
  zopf:   [1460,1033,1251,167,115, 91,0]
}

export function kleid207(m,p,raum){
  if(!aktiv||raum!=='kisskat'||p.figur||p.rolle3d||p.stufe>4||m.meta.id!==p.id||
     !Object.hasOwn(masse,p.id))return m
  if(p.rolle&&!['bogen21a','bogen17a','bogen8a'].includes(p.rolle))return m
  if(p.nummer===1&&p.id==='tinte')return m
  if(kopien.has(m))return kopien.get(m)
  const [hoch,bund,brust,r,g,b,mann]=masse[p.id]
  const art=m.attribute.aMaterial.clone()
  let offset=0,hemd=null,teile=0
  for(const [name,,n] of m.meta.teile){
    if(name==='oberteil'||name==='hose'){
      art.array.fill(name==='oberteil'?10:11,offset,offset+n)
      teile++
    }
    if(name==='hemd')hemd=[offset,offset+n]
    offset+=n
  }
  if(teile!==2||offset!==art.count)throw Error('Kostüm 207, unerwartete Teile bei '+p.id)
  const pass={hemd,uniforms:{
    uHaut207:{value:[r,g,b].map(c=>(c/255)**2)},
    uSchnitt207:{value:[1500/hoch,.001*bund,220/(brust-bund),mann]}
  }}
  // klein(m) baut die reduzierte Gelenktabelle bei Bedarf auf der Kopie.
  const neu={...m,klein:null,pass207:pass,attribute:{...m.attribute,aMaterial:art}}
  kopien.set(m,neu)
  return neu
}

// Erst nach der üblichen Auswahl des sichtbaren Indexpräfixes pro Gruppe.
// Das geschlossene körpernahe Oberteil darunter bleibt vollständig erhalten.
export function schnitt207(T,m,index,n){
  const hemd=m.pass207?.hemd
  if(!hemd)return [index,n]
  const [ab,bis]=hemd,alt=index.array,neu=new alt.constructor(n)
  let j=0
  for(let i=0;i<n;i+=3){
    if(alt[i]>=ab&&alt[i]<bis)continue
    neu[j++]=alt[i];neu[j++]=alt[i+1];neu[j++]=alt[i+2]
  }
  if(!j)throw Error('Kostüm 207, leeres Nahnetz')
  return j===n?[index,n]:[new T.BufferAttribute(neu.subarray(0,j),1),j]
}

const vertex=`
 // Der feste Platz ist die Zeile des Skeletts, unabhängig von Tanz und LOD.
 float platz207=aPlatz.w+1.;
 float wahl207=fract(platz207*.61803399+.261);
 // Kette, Flecht, Gelb und Zopf in der ersten Gruppe.
 if(uFigur==6. && platz207==2.)wahl207=.07;
 if(uFigur==1. && platz207==4.)wahl207=.44;
 if(uFigur==2. && platz207==6.)wahl207=.59;
 if(uFigur==13. && platz207==7.)wahl207=.79;
 vec3 farb207=wahl207<.17?vec3(.038,.354,.322):
               wahl207<.34?vec3(.568,.052,.091):
               wahl207<.50?vec3(.658,.045,.268):
               wahl207<.67?vec3(.324,.505,.031):
               wahl207<.83?vec3(.065,.142,.617):vec3(.438,.157,.529);
 vSamt207=vec4(farb207*aTon.rgb,wahl207);
 if(aMaterial==10.||aMaterial==11.)vFarbe=uHaut207*aTon.rgb;
 // Keine Übernahme der Hauptrollen-Masken durch einen Statisten.
 b166Ruhe.w=-1.;
`

const funktionen=`
flat in vec4 vSamt207;
uniform vec4 uSchnitt207;
#if FERN > 0
in vec4 b166Ruhe;
#endif
float innen207(float distanz,float aa){
 return 1.-smoothstep(-aa,aa,distanz);
}
#if FERN == 0
// Blüte mit sechs Blättern, dünner Innenlinie und dunklem Fruchtstand.
// Das Dreifachwinkelpolynom vermeidet atan und Winkelnaht.
float blume207(vec2 p,float aa){
 float r=length(p);
 float x=p.x/max(.0001,r);
 float blatt=abs(x*(4.*x*x-3.));
 float rand=r-.018-.022*blatt;
 float linie=innen207(abs(rand)-.0027,aa);
 float kern=innen207(r-.007,aa);
 return max(kern,max(linie,.35*innen207(rand+.006,aa)));
}
float tinte207(vec2 p,float art,float aa){
 if(art<.45){
   float b=blume207(p,aa);
   vec2 zweig=p+vec2(.009,.058);
   float stiel=abs(zweig.x-.24*zweig.y)-.0018;
   vec2 blatt=vec2(zweig.x-.013,.012+zweig.y);
   blatt=vec2(.8*blatt.x-.6*blatt.y,.6*blatt.x+.8*blatt.y);
   float laub=length(blatt*vec2(.56,1.))-.007;
   return max(b,innen207(min(max(stiel,abs(zweig.y)-.043),laub),aa));
 }
 if(art<.72){
   float mond=max(length(p)-.034,.030-length(p-vec2(.013,.010)));
   float stern=abs(p.x-.022)+.52*abs(p.y-.029)-.007;
   return innen207(min(mond,stern),aa);
 }
 vec2 r=vec2(abs(p.x),p.y);
 float winkel=abs(abs(r.y+.65*r.x)-.013)-.0037;
 float raute=abs(r.x+.54*abs(r.y+.038)-.014)-.0028;
 return innen207(max(min(winkel,raute),r.x-.042),aa);
}
#endif
`

const stoff=`
  // Alle Maße sind im Ruhezustand des Körpers definiert. Schulter, Bund und
  // Brust liegen bei jedem Grundmodell anders. Die Front zeigt nach -Y.
  if(art==5){
    float grau207=dot(farbe,eliseY);
    farbe=vec3(.69,.78,.85)*clamp(grau207,.21,.65);
    kraft=.61;
    rau=49.;
  }
  if(art==10||art==11||(art==0 && vFoto<.001)){
    vec3 pf207=b166Ruhe.xyz;
    vec3 o207=vec3(pf207.xy*uSchnitt207.x,(pf207.z-uSchnitt207.y)*uSchnitt207.z);
    float x207=abs(o207.x),z207=o207.z;
    float w207=vSamt207.w;
    vec3 satin207=vSamt207.rgb;
    bool mann207=uSchnitt207.w>.5;
    bool hose207=art==11;
    bool top207=art==10;
    bool rumpf207=(top207||art==0)&&x207<.19&&z207<.405&&z207>-.11;
    float aa207=.006;
    #if FERN == 0
      aa207=clamp(.53*max(length(ox),length(oy))*uSchnitt207.x,.0013,.009);
    #endif
    float stoff207=0.;
    float kette207=0.;
    float druck207=0.;
    float rand207=0.;
    vec3 grund207=farbe;
    vec3 stoffton207=satin207;
    if(hose207){
      // Geschlossene Shorts über farblich passenden, matten Strümpfen.
      // Auch bei gespreizten Beinen bleibt der gesamte Schritt bedeckt.
      float saum207=z207+.448+.069*w207-.20*(x207-.10)+.045*(1.-smoothstep(.025,.094,x207));
      float short207=smoothstep(-aa207,aa207,saum207);
      float bund207=smoothstep(-.046,-.036,z207);
      vec3 jersey207=mix(satin207*.64,vec3(.019,.016,.029),step(.49,w207));
      vec3 bein207=mix(vec3(.029,.023,.039),grund207*.79,step(.44,w207));
      vec3 leder207=mix(jersey207,vec3(.014,.014,.025),bund207);
      rand207=max(1.-smoothstep(.003,.008+aa207,abs(saum207-.014)),
                  1.-smoothstep(.002,.006+aa207,abs(z207+.036)));
      stoffton207=mix(bein207,mix(leder207,satin207,rand207),short207);
      stoff207=1.;
    }else if(rumpf207){
      float vorn207=1.-smoothstep(-.024,.020,o207.y);
      // Ein durchgehender, vollständig opaker Unterstoff trägt die beiden
      // Schnitte. Darauf sitzen schmale Einfassungen und je nach Gast Netz.
      float taille207=z207-.015;
      float hals207=mix(.098,.056,step(.57,w207));
      float mitte207=clamp((z207-.25)*6.,0.,1.);
      float steg207=mix(.084,hals207,mitte207);
      float traeger207=max(abs(x207-steg207)-mix(.012,.006,step(.50,w207)),.243-z207);
      float bogen207=abs(x207-.075);
      float ober207=mix(.299-.24*bogen207,.354-1.11*bogen207,step(.50,w207));
      float oberkant207=mix(.247,ober207,vorn207);
      float basis207=mix(.128,.143,step(.33,w207));
      float band207=max(basis207-z207,z207-oberkant207);
      float form207=min(band207,traeger207);
      if(mann207)form207=.1;
      float abschluss207=min(taille207,form207);
      // Sichtbare Haut an Taille und Schultern hat dieselbe Farbe wie die
      // angrenzenden Arme. Kein Alpha und kein zusätzlicher Tiefenpass.
      stoff207=innen207(abschluss207,aa207);
      rand207=innen207(abs(abschluss207+.005)-.0032,aa207);
      vec3 kontrast207=mix(vec3(.023,.011,.029),vec3(.625,.334,.125),step(.84,w207));
      stoffton207=mix(satin207,kontrast207,rand207*.86);
      if(taille207<.012)stoffton207=mix(vec3(.018,.014,.027),satin207,rand207);
      #if FERN == 0
        if(oberkant207>.20&&w207>.36&&w207<.86&&z207>.06&&z207<.374){
          // Netz über blickdichtem Grund, mit Flächenmittel unter zwei Pixeln.
          vec2 uv207=vec2(o207.x+.29*o207.y,z207);
          vec2 gitter207=abs(fract(vec2(uv207.x+uv207.y,uv207.x-uv207.y)*39.)-.5);
          float garn207=1.-smoothstep(.048,.107+aa207*13.,min(gitter207.x,gitter207.y));
          garn207=mix(garn207,.29,smoothstep(.003,.007,aa207));
          float passe207=mann207 ? .0 : innen207(max(.101-z207,z207-.338+.34*x207),aa207);
          grund207=mix(grund207,vec3(.021,.014,.028),.23*passe207);
          druck207=garn207*passe207;
        }
      #endif
    }
    #if FERN == 0
      if(!hose207&&nah>.0&&z207>-.035&&z207<.394&&o207.y<.021){
        // Metallglieder folgen der Brust und dem Schlüsselbein. Zwei
        // Schlaufen, eine kleine Raute und ein feiner Strang zur Taille.
        if(x207<.148 && z207>.022 && o207.y<-.024){
          float kurve207=.284+5.25*x207*x207;
          float tief207=.132+1.40*x207;
          float linie207=abs(z207-kurve207)*.79;
          if(w207<.54||w207>.69)
            linie207=min(linie207,min(abs(z207-tief207)*.58,max(x207,z207-.129)));
          float anker207=abs(x207+.61*abs(z207-.133)-.010);
          if(w207<.54||w207>.69)linie207=min(linie207,anker207);
          float glied207=abs(fract(59.*(x207+.72*z207))-.5);
          float silber207=1.-smoothstep(.0023,.0045+aa207,linie207);
          kette207=silber207*(.78+.22*smoothstep(.16,.36,glied207))*nah
                   *(1.-smoothstep(.112,.148,x207))*(1.-smoothstep(.006,.009,aa207));
        }
        // Motive in Ruhekoordinaten auf Oberarm und Schlüsselbein.
        float seite207=(w207<.35||w207>.73)?-1.:1.;
        vec2 ort207=vec2(seite207*o207.x,z207);
        float motiv207=0.;
        if(ort207.x>.142&&ort207.x<.34){
          vec2 arm207=ort207-vec2(.242,.208);
          arm207.x+=.34*arm207.y;
          motiv207=tinte207(arm207,w207,aa207);
        }else if(ort207.x<-.021&&z207>.266&&w207>.065&&w207<.54){
          motiv207=tinte207((ort207-vec2(-.084,.326))*1.12,fract(w207+.40),aa207);
        }
        grund207=mix(grund207,vec3(.021,.012,.027),.77*motiv207*nah);
      }
    #endif
    farbe=mix(grund207,stoffton207,stoff207);
    farbe=mix(farbe,vec3(.018,.011,.026),.87*druck207);
    if(top207||hose207){
      art=stoff207>.48||druck207>.50?2:0;
      haut=art==0;
      rau=mix(35.,24.,stoff207);
      kraft=mix(.029,.074,stoff207)+.041*rand207;
    }
    if(kette207>.001){
      farbe=mix(farbe,vec3(.42,.51,.57),kette207);
      rau=mix(rau,39.,kette207);
      kraft+=.51*kette207;
      if(kette207>.45){metall=true;haut=false;art=5;}
    }
  }
`

function einmal(text,anker,ziel){
  const i=text.indexOf(anker)
  if(i<0||i!==text.lastIndexOf(anker))throw Error('Kostüm 207, Anschluss fehlt oder doppelt bei '+anker)
  return text.slice(0,i)+ziel+text.slice(i+anker.length)
}

export function shader207(shader,deckend){
  if(!aktiv)return null
  const ausgang=' vUV=aFotoUV;'
  const anker='  vec3 a=dFdx(n),b=dFdy(n);'
  const vs='uniform vec3 uHaut207;\nflat out vec4 vSamt207;\n'+einmal(shader.vertexShader,ausgang,vertex+ausgang)
  const fs=s=>einmal(einmal(s,'const vec3 eliseY=',funktionen+'\nconst vec3 eliseY='),anker,stoff+anker)
  return {weich:{...shader,vertexShader:vs,fragmentShader:fs(shader.fragmentShader)},ganz:fs(deckend)}
}

// Einmal am Schluss der Textanpassungen im onLoad für publikumhand.mjs.
// Die bestehenden Materialien und Gruppen anderer Räume bleiben erhalten.
export function stoff207(q){
  if(q.includes("from './stoff207.mjs'"))return q
  const ersetze=(a,b)=>{q=einmal(q,a,b)}
  const shader=" if(deckend===shader.fragmentShader)throw Error('Dithering des Einlasses nicht gefunden')"
  ersetze(shader,shader+'\n const variante207=shader207(shader,deckend)')
  const wahl='vera182(lou181(modelle.get(p.id),p),p)'
  ersetze('  const m='+wahl,'  const m=kleid207('+wahl+',p,haken.raum.id)')
  ersetze("const name=m.meta.id+'-'+p.stufe+","const name=m.meta.id+'-'+p.stufe+(m.pass207?'Kleid207':'')+")
  ersetze('   geo.setIndex(index);geo.setDrawRange(0,n);g.dreiecke=n/3',
    '   const [ix207,n207]=schnitt207(T,m,index,n)\n   geo.setIndex(ix207);geo.setDrawRange(0,n207);g.dreiecke=n207/3')
  ersetze('defines:fern?{FERN:fern}:{},...shader,','defines:fern?{FERN:fern}:{},...(m.pass207?variante207.weich:shader),')
  ersetze('uMinaSchwarz,uVeraNetz,uFigur:{value:namen.indexOf(g.id)}',
    '...(m.pass207?.uniforms),uMinaSchwarz,uVeraNetz,uFigur:{value:namen.indexOf(g.id)}')
  ersetze('new T.ShaderMaterial({...parameter,fragmentShader:deckend})',
    'new T.ShaderMaterial({...parameter,fragmentShader:m.pass207?variante207.ganz:deckend})')
  return "import {kleid207,schnitt207,shader207} from './stoff207.mjs'\n"+q
}
