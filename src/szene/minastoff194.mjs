// Im Modell direkt nach haarkamm189, im Shader nach lou181Shader.
// Keine neuen Attribute. Die beiden für das Hemd ungenutzten Komponenten
// des Gesichtsatlas tragen Abstand zur Einfassung und Stoffkennung.
const aktiv=q=>q.get('minastoff192')!=='0'&&q.get('material')!=='0'
const an=aktiv(new URLSearchParams(globalThis.location?.search))
const fertig=new WeakSet()

function einfassung(m){
  const {position,aMaterial,aFotoUV,aFarbe}=m.attribute
  const p=position.array,f=aFarbe.array,art=aMaterial.array,uv=aFotoUV.array
  const n=position.count,ind=m.indizes[0].array
  // Entspricht den Oberteilpunkten aus materialfinal.mjs. Nur die obere
  // Partie berücksichtigen, nie den Hosenbund oder die Haut am Saum.
  const top=i=>art[i]===2&&p[3*i+2]>1.00&&f[4*i]>f[4*i+2]&&f[4*i+3]===0
  const punkte=new Set(),frei=new Map()
  function rand(a,b,c){
    const k=a<b?a*n+b:b*n+a
    if(!frei.delete(k))frei.set(k,c)
  }
  for(let i=0;i<ind.length;i+=3){
    const a=ind[i],b=ind[i+1],c=ind[i+2]
    if(!top(a)||!top(b)||!top(c))continue
    punkte.add(a);punkte.add(b);punkte.add(c)
    rand(a,b,c);rand(b,c,a);rand(c,a,b)
  }

  // Freie Kanten am Ausschnitt und an den Trägern. Der dritte Punkt
  // des Randdreiecks zeigt ins Innere des Tops. Nur die Materiallinie
  // entspannen, nie die Positionen, Normalen oder die Haut am Armausschnitt.
  const nachbarn=new Map(),saeume=[]
  function anschluss(i,j,k){
    if(!nachbarn.has(i))nachbarn.set(i,[])
    nachbarn.get(i).push([j,k])
  }
  for(const [key,c] of frei){
    const a=Math.floor(key/n),b=key%n
    if(Math.min(p[3*a+2],p[3*b+2])<1.10)continue
    anschluss(a,b,c);anschluss(b,a,c);saeume.push([a,b])
  }
  const kurve=new Map()
  for(const [i,liste] of nachbarn){
    const r=[p[3*i],p[3*i+1],p[3*i+2]]
    let ab=0
    if(liste.length===2){
      const [[a,c],[b,d]]=liste
      const versatz=r.map((x,j)=>.24*(p[3*a+j]+p[3*b+j]-2*x))
      const innen=r.map((x,j)=>.5*(p[3*c+j]+p[3*d+j])-x)
      const faktor=Math.min(1,.0036/Math.max(1e-8,Math.hypot(...versatz)))
      const laenge=Math.max(1e-8,Math.hypot(...innen))
      for(let j=0;j<3;j++){
        const s=versatz[j]*faktor
        r[j]+=s
        ab-=s*innen[j]/laenge
      }
    }
    kurve.set(i,{r,ab})
  }
  const kanten=[]
  for(const [a,b] of saeume){
    const [x,y,z]=kurve.get(a).r,[i,j,k]=kurve.get(b).r
    const u=i-x,v=j-y,w=k-z,len=u*u+v*v+w*w
    if(len>1e-12)kanten.push({x,y,z,u,v,w,inv:1/len})
  }
  if(!kanten.length)return 0
  for(const i of punkte){
    let best=.064*.064
    const x=p[3*i],y=p[3*i+1],z=p[3*i+2]
    const amRand=kurve.get(i)
    if(!amRand&&z>1.036)for(const e of kanten){
      const a=x-e.x,b=y-e.y,c=z-e.z
      const t=Math.max(0,Math.min(1,(a*e.u+b*e.v+c*e.w)*e.inv))
      const dx=a-e.u*t,dy=b-e.v*t,dz=c-e.w*t
      best=Math.min(best,dx*dx+dy*dy+dz*dz)
    }
    const ab=amRand?amRand.ab:Math.sqrt(best)
    uv[2*i]=Math.round(65535*(ab+.008)/.072)
    uv[2*i+1]=65535
  }
  return kanten.length
}

export function minasaum191(m){
  if(!an||m.meta.id!=='pink'||fertig.has(m))return
  if(einfassung(m))fertig.add(m)
}

// Der Wert ist nur im Nahpass sichtbar. In der Lichtstufe wird er mit
// den am Kleidungsstück gemessenen Sonden multipliziert.
const stoff=`
      if(rolle==9 && uMinaSchwarz>.5 && vUV.y>.999 && ort.z>1. && nah>0.){
        float ab192=.072*vUV.x-.008;
        vec2 gefaelle192=.072*vec2(dx.x,dy.x);
        float px192=max(length(gefaelle192),.6*max(length(ox),length(oy)));
        float weich192=clamp(.85*px192,.0024,.009);
        float bund192=1.-smoothstep(.011-weich192,.011+weich192,ab192);
        float wulst192=1.-smoothstep(.0008,.005+weich192,abs(ab192-.004));
        float rille192=1.-smoothstep(.0004,.0025+weich192,abs(ab192-.0125));
        float rand192=1.-smoothstep(-.003,.003+weich192,ab192);

        // Neben den feinen Fäden bleibt ein Paar als breitere Rippe
        // erkennbar. Ableitungen im Ruhekoordinatensystem filtern die
        // Wiederholung an schrägen Flächen vor dem Abtasten.
        vec3 zug192=vec3(1.+.13*(ort.z-1.23),.38,.13*ort.x);
        vec2 garnrichtung192=vec2(dot(ox,zug192),dot(oy,zug192));
        float raster192=49.*length(garnrichtung192);
        float paar192=b166Rippe(phase*.5,raster192)*(1.-bund192);
        float griff192=b166Hang(phase*.5,raster192)*(1.-bund192);
        float form192=1.+.32*paar192+.14*rippe-.26*rille192;
        vec3 garn191=vec3(.055,.053,.063)*form192;
        vec3 jersey192=farbe*.52+garn191*(1.+.20*bund192+.39*wulst192+.47*rand192);
        farbe=mix(farbe,jersey192,nah);
        float rund192=clamp((ab192-.004)/.005,-1.,1.)*bund192;
        n=b166Relief(n,px,py,garnrichtung192,nah*.075*griff192);
        n=b166Relief(n,px,py,gefaelle192,nah*.118*rund192);
        kraft+=nah*(.014+.015*wulst192+.010*paar192);
        rau+=nah*(2.+4.*bund192);
        faser192=nah*(.032+.011*griff192+.014*paar192+.026*bund192
                    +.031*wulst192+.058*rand192-.014*rille192);
      }`

const reflex=`
#if FERN == 0
  if(faser192>0.){
    // Breite Faserreflexion. Im Streiflicht fängt die Einfassung mehr
    // vom oberen Halbraum auf. Bei erloschenen Lampen ist der Beitrag null.
    vec3 einfall192=.44*summe+.36*ob+.20*seite;
    float neigung192=.66+.34*smoothstep(-.36,.52,n.y);
    float daempfung192=1./(1.+3.*dot(einfall192,eliseY));
    strahl+=einfall192*(faser192*neigung192*daempfung192);
  }
#endif`

function erweitere(shader){
  const kopf='uniform float uVeraNetz;'
  const anker='      kraft=(rolle==3 ? .009:.016)*(1.+rippe);\n      rau=11.;'
  const nah='  float nah=1.-smoothstep(3.2,6.8,meter);'
  const licht='  float gerichtet=clamp(length(richtung)'
  let gl=shader.fragmentShader
  for(const a of [kopf,anker,nah,licht,'vec2 dx=dFdx(vUV),dy=dFdy(vUV);'])
    if(gl.split(a).length!==2)throw Error('Mina 192, Shaderanschluss fehlt oder ist doppelt bei '+a)
  if(gl.includes('float faser192=')||gl.includes('uniform float uMinaSchwarz;'))
    throw Error('Mina 192, nur eine Fassung für den Stoff verwenden')
  gl=gl.replace(kopf,kopf+'\nuniform float uMinaSchwarz;')
       .replace(nah,nah+'\n  float faser192=0.;')
       .replace(anker,anker+stoff)
       .replace(licht,reflex+'\n'+licht)
  shader.fragmentShader=gl
  return shader
}

export function minastoff191(shader){
  return an?erweitere(shader):shader
}

// Export nur für den synthetischen Test. Im Spiel nicht aufrufen.
export function pruefe191(){
  function muss(ok,s){if(!ok)throw Error('Mina 192, '+s)}
  for(const [query,soll] of [['',true],['minastoff192=1',true],['minastoff192=0',false],
    ['minastoff192=1&material=0',false],['portraet191=1',true],['minastoff191=1',true]])
    muss(aktiv(new URLSearchParams(query))===soll,query)
  // 3 x 3 Punkte. Abstand des Mittelpunktes zur nächsten Kante 20 mm.
  const p=[],ind=[]
  for(let z=0;z<3;z++)for(let x=0;x<3;x++){
    const i=3*z+x
    p.push((x-1)*.025,-.103,1.22+z*.02)
    if(z<2&&x<2)ind.push(i,i+1,i+4,i,i+4,i+3)
  }
  const f=new Uint8Array(4*12),uv=new Uint16Array(2*12).fill(25)
  const art=new Uint8Array(12).fill(2)
  for(let i=0;i<12;i++)f.set([170,95,24,0],4*i)
  art[9]=0;f[4*10+3]=255
  p.push(.01,-.1,1.2,.03,-.1,1.3,0,-.1,.94)
  ind.push(0,1,9,0,1,10,0,1,11)
  const modell={attribute:{position:{count:12,array:new Float32Array(p)},aMaterial:{array:art},
    aFarbe:{array:f},aFotoUV:{array:uv}},indizes:[{array:new Uint16Array(ind)}]}
  muss(einfassung(modell)===8,'Anzahl der freien Kanten')
  // Die geglätteten Ecken verkürzen das Lot vom Mittelpunkt zum Rand.
  const k=.0036/Math.hypot(.025,.020),x=.025*(1-k)
  const lot=.020*x/Math.hypot(x,.020*k)
  muss(Math.abs(uv[8]/65535*.072-.008-lot)<1e-6,'Abstand innen')
  muss(Math.abs(uv[0]/65535*.072-.008)<.0037&&uv[1]===65535&&uv[9]===65535,'äußerer Saum')
  muss(uv.slice(18).every(x=>x===25),'Haut, Atlas oder Bund verändert')
  muss(f[0]===170&&f[1]===95&&f[2]===24,'Grundfarbe')
  const ecke=uv[0]/65535*.072-.008
  muss(ecke<-.001&&ecke>=-.003601,'Glättung der Ecke')
  muss(Math.abs(uv[2]/65535*.072-.008)<.00001,'Gerade Kante')
  const s={fragmentShader:'uniform float uVeraNetz;\nvec2 dx=dFdx(vUV),dy=dFdy(vUV);\n      kraft=(rolle==3 ? .009:.016)*(1.+rippe);\n      rau=11.;\n  float nah=1.-smoothstep(3.2,6.8,meter);\n  float gerichtet=clamp(length(richtung)'}
  const gl=erweitere(s).fragmentShader
  muss(gl.includes('rolle==9 && uMinaSchwarz>.5')&&gl.includes('strahl+=einfall192*')&&!/texture\(|uniform sampler/.test(gl),'Materialgrenzen')
  for(const test of [s,{fragmentShader:''}]){
    let abgelehnt=false
    try{erweitere(test)}catch{abgelehnt=true}
    muss(abgelehnt,'fehlender oder doppelter Anschluss')
  }
  return 'OK · Rand, Kurve, Abstand, Grundfarbe, Ausschlüsse und Shaderanschluss'
}
