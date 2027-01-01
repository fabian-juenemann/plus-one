// Nur Lou als Figur. Das gemeinsame Modell der übrigen Gäste bleibt erhalten.
const schalter=new URLSearchParams(globalThis.location?.search??'')
const an=schalter.get('lou181')!=='0'&&schalter.get('material')!=='0'
const bereit=new WeakMap()

// Der Packer hat die Kanten am Hals und an beiden Armen doppelt gespeichert.
// Position, Normalen und Gewichtung sind gleich. Dort exakt dieselbe Hautfarbe
// wie am Nachbarpunkt verwenden. Zwischen den Kanten den Grundton fortsetzen.
function schulter(a,haut,top){
  const pos=a.position.array,farben=a.aFarbe.array,ind=a.aMaterial.array
  const key=i=>pos[3*i]+','+pos[3*i+1]+','+pos[3*i+2]
  const saum=new Map()
  for(let i=haut[0];i<haut[1];i++){
    const x=Math.abs(pos[3*i]),z=pos[3*i+2]
    if(z>1.125&&z<1.375&&x<.24)saum.set(key(i),i)
  }
  let zahl=0
  for(let i=top[0];i<top[1];i++){
    const j=saum.get(key(i))
    if(j!==undefined){
      for(let k=0;k<3;k++)farben[4*i+k]=farben[4*j+k]
      zahl++
    }else{
      const t=Math.max(0,Math.min(1,(Math.abs(pos[3*i])-.08)/.12))
      farben[4*i]=Math.round(168+7*t)
      farben[4*i+1]=Math.round(119+5*t)
      farben[4*i+2]=Math.round(90+4*t)
    }
    ind[i]=9
  }
  if(zahl!==196)throw Error('Lou 181, unbekannte Schulterkanten')
}

const plus=(a,b,t)=>a.map((v,k)=>v+b[k]*t)
const minus=(a,b)=>a.map((v,k)=>v-b[k])
const einheit=v=>{const f=1/Math.hypot(...v);return v.map(x=>x*f)}
const kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

// Sechs Querschnitte je Seite in Millimetern am gold-Rig. Die Gewichte
// stammen aus den benachbarten Oberteildreiecken. Knochen 5 und 6 auf
// der gegenüberliegenden Seite an Schulter 24 und Oberarm 25 spiegeln.
const fall=[
  [78,-83,1316,[[5,108],[4,85],[6,42],[43,20]]],
  [68,-130,1260,[[4,216],[5,34],[6,5]]],
  [61,-156,1202,[[4,242],[5,13]]],
  [48,-161,1145,[[4,233],[3,16],[2,6]]],
  [27,-155,1103,[[4,162],[3,63],[2,30]]],
  [0,-157,1086,[[4,122],[3,87],[2,42],[1,4]]]
]

function kette(a,start){
  const p=a.position.array,n=a.normal.array,k=a.aKnochen.array,w=a.aGewicht.array,f=a.aFarbe.array
  const pfad=[],gewicht=[]
  // Geschlossene Schnur aus 24 Dreierquerschnitten. Am Nacken bleiben
  // die vorhandenen Führungspunkte und ihre Bindung erhalten.
  for(let j=0;j<24;j++){
    const i=start+3*j,h=5-Math.abs(j-12),seite=j<12?-1:1
    if(h>=0){
      const [x,y,z,bindung]=fall[h]
      pfad.push([seite*x,y,z])
      gewicht.push(bindung.map(([b,r])=>[seite<0&&(b===5||b===6)?b+19:b,r]))
    }else{
      pfad.push([0,1,2].map(c=>(p[3*i+c]+p[3*i+3+c]+p[3*i+6+c])*1000/3))
      gewicht.push([0,1,2,3].map(c=>[k[i*4+c],w[i*4+c]]))
    }
  }
  const schreiben=(i,ort,normal,bindung,glanz)=>{
    for(let c=0;c<3;c++){
      p[3*i+c]=ort[c]*.001
      n[3*i+c]=Math.round(normal[c]*32767)
      f[4*i+c]=Math.round([245,196,104][c]*glanz)
    }
    let rest=255
    for(let c=0;c<4;c++){
      const wert=Math.min(rest,Math.round(bindung[c]?.[1]??0))
      k[4*i+c]=bindung[c]?.[0]??0
      w[4*i+c]=c===3?rest:wert
      rest-=wert
    }
  }
  // Rohrquerschnitt mit derselben Orientierung wie die Indexliste.
  function ring(i,zentrum,richtung,quer,radius,gew,licht){
    const u=einheit(kreuz(richtung,quer)),v=kreuz(richtung,u)
    for(let j=0;j<3;j++){
      const t=j*2*Math.PI/3
      const norm=u.map((x,c)=>x*Math.cos(t)+v[c]*Math.sin(t))
      schreiben(i+j,plus(zentrum,norm,radius),norm,gew,licht)
    }
  }
  for(let j=0;j<24;j++){
    const T=einheit(minus(pfad[(j+1)%24],pfad[(j+23)%24]))
    ring(start+3*j,pfad[j],T,[0,0,1],3.05,gewicht[j],.84)
  }
  // Zwanzig Glieder aus je sechs Dreierquerschnitten, gegeneinander
  // gedreht. Jedes Glied erhält eine gemeinsame Bindung an den Rumpf.
  for(let g=0;g<20;g++){
    const i=7+(g+.5)/2,j=Math.floor(i),t=i-j
    const richtung=minus(pfad[j+1],pfad[j]),T=einheit(richtung)
    const mitte=plus(pfad[j],richtung,t)
    const quer=einheit(kreuz(T,[0,-1,0]))
    const Q=einheit(plus(quer,kreuz(T,quer),g%2 ? .55 : -.55))
    const achse=kreuz(T,Q)
    const bind=new Map()
    for(const [b,r] of gewicht[j])bind.set(b,r*(1-t))
    for(const [b,r] of gewicht[j+1])bind.set(b,(bind.get(b)??0)+r*t)
    const werte=[...bind].sort((a,b)=>b[1]-a[1]).slice(0,4)
    const summe=werte.reduce((s,v)=>s+v[1],0)
    const gew=werte.map(([b,r])=>[b,255*r/summe])
    for(let h=0;h<6;h++){
      const phi=h*Math.PI/3,dx=Math.cos(phi),dy=Math.sin(phi)
      const ort=plus(plus(mitte,T,9.3*dx),Q,4.2*dy)
      const tangent=einheit(T.map((v,c)=>-9.3*v*dy+4.2*Q[c]*dx))
      ring(start+72+g*18+3*h,ort,tangent,achse,1.9,gew,g%2 ? .93 : 1.04)
    }
  }
}

export function lou181(m,p){
  if(!an||p.figur!=='gold'||p.id!=='gold'||p.stufe!==0||m.meta.id!=='gold')return m
  if(bereit.has(m))return bereit.get(m)
  let ab=0
  const teile={}
  for(const [name,,n] of m.meta.teile){teile[name]=[ab,ab+n];ab+=n}
  const {haut,oberteil,kette0}=teile
  if(!haut||!oberteil||!kette0||oberteil[1]-oberteil[0]!==1721||kette0[1]-kette0[0]!==432)
    throw Error('Lou 181, unbekannter Schnitt oder Schmuck')
  const attribute={...m.attribute}
  for(const name of ['position','normal','aMaterial','aFarbe','aKnochen','aGewicht'])
    attribute[name]=attribute[name].clone()
  schulter(attribute,haut,oberteil)
  kette(attribute,kette0[0])
  const neu={...m,attribute,lou181:true}
  bereit.set(m,neu)
  return neu
}

// Den Ausschnitt über feste Körperkoordinaten begrenzen. Haut und Stoff
// benutzen die geschlossene Fläche und dieselbe Beleuchtung wie die Arme.
const ausschnitt=`
#if FERN == 0
  if(art==9 && rolle==4){
    float x181=abs(ort.x);
    float vorn181=1.-smoothstep(-.049,.005,ort.y);
    float hoch181=mix(1.335,1.298,vorn181);
    float y181=min(0.,ort.z-hoch181);
    float radius181=mix(.068,.086,vorn181);
    float innen181=(length(vec2(x181/.096,y181/radius181))-1.)*.088;
    float aussen181=.120+.027*(1.-smoothstep(1.145,1.282,ort.z))-x181;
    float rand181=min(innen181,aussen181);
    float aa181=clamp(.53*max(stufe.x,stufe.z),.0014,.0042);
    float deck181=smoothstep(-aa181,aa181,rand181);
    float saum181=1.-smoothstep(.002,.006+aa181,abs(rand181-.003));
    float phase181=ort.z*19.+ort.x*3.4+5.4*ort.y;
    float hell181=1.+.14*b166Rippe(phase181,19.*stufe.z+3.4*stufe.x+5.4*stufe.y);
    vec3 lame181=vec3(.39,.171,.035)*(hell181+.34*saum181);
    farbe=mix(farbe,lame181,deck181);
    art=deck181<.5 ? 0 : 2;
    haut=art==0;
  }
#endif
`

export function lou181Shader(shader){
  if(!an)return shader
  const anker='  float rau=haar?20.'
  const text=shader.fragmentShader
  if(!text.includes('vec3 ort=b166Ruhe.xyz;')||text.split(anker).length!==2)
    throw Error('Lou 181, Materialanschluss fehlt')
  shader.fragmentShader=text.replace(anker,ausschnitt+anker)
  return shader
}
