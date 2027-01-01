// Nahfiguren nach Comic und den Aufnahmen von toncheck01 und v07.
// Ortsgebundene Details der Hauptfiguren. Die Lichtquellen, Sichtbarkeit,
// Skelettverformung und Ausgabekurve bleiben beim gemeinsamen Körper-Shader.
// ?material=0 vergleicht dieselben Körper mit dem unveränderten Lichtshader.
const vertexKopf=`
uniform float uFigur, uMinaSchwarz;
out vec4 b166Ruhe;
`

const vertexStoff=`
 // Texturmaß in Metern am ungedrehten Rig, auch während eines Tanzschritts.
 // Die Indexnummern folgen namen in publikum.mjs. Statisten behalten ihre Töne.
 // Drei feste Plätze mit Karo in den ersten sechs Einträgen sind ohne
 // Sprechrolle besetzt. Die Platznummer bleibt auch beim Einlass stabil.
 bool karoVorn=uFigur==3. && aPlatz.w<5.5 && aPlatz.z> -4.25;
 if(karoVorn)vFarbe=aFarbe.rgb*aFarbe.rgb*aTon.rgb;
 bool original=aTon.w<=.001 || karoVorn;
 b166Ruhe=vec4(position,original ? uFigur : -1.);
 if(original){
  int figur=int(uFigur+.5);
  float hell=dot(vFarbe,vec3(.2126,.7152,.0722));
  if(aMaterial==4.){
   if(figur==9){
    // Mina. Der dunklere Haargrund behält die Schattierung der einzelnen Büschel.
    float spitzen=smoothstep(.18,.48,vFarbe.r);
    vFarbe*=mix(vec3(.82,.96,.93),vec3(1.34,2.36,1.48),spitzen);
    vFarbe.g+=vFarbe.r*.048*spitzen;
   }
   if(figur==3)vFarbe=vec3(.119,.086,.073)*hell;
   if(figur==0)vFarbe=vec3(2.1,2.05,1.98)*hell;
   if(figur==10)vFarbe=vec3(1.61,1.52,1.38)*hell;
  }
  if(figur==9 && aMaterial==0.)vFarbe*=vec3(.959,.945,.876);
  if(aMaterial==2.){
   if(figur==3 && position.z>1.10)vFarbe*=vec3(.81,.82,.86);
   // Farbkanäle trennen Oberteil und Hose auch am überlappenden Bund.
   if(figur==9){
    if(aFarbe.r>aFarbe.b)
     vFarbe=mix(vFarbe*vec3(.975,.88,.84),vec3(.058,.055,.064)*hell,uMinaSchwarz);
    else vFarbe=vec3(.28,.29,.33)*hell;
   }
   if(figur==0 && aFarbe.b>1.28*aFarbe.r)vFarbe=vec3(3.12,3.10,3.04)*hell;
   // Lous Goldlamé und schwarze Bundfaltenhose auf der zweiten Wiese.
   if(figur==4)vFarbe=aFarbe.b<.40
      ? vec3(.43,.205,.048)*(.84+.71*hell)*aTon.rgb
      : vec3(.089,.078,.073)*hell;
  }
  // Tätowierung am rechten Unterarm. Die schwarze Druckfarbe steckt im Netz.
  if(figur==9 && aMaterial==6.)vFarbe*=vec3(.88,.71,.55);
  if((figur==9 || figur==3) && aMaterial==5.)vFarbe*=vec3(1.05,.89,.54);
 }
`

const fragmentKopf=`
uniform float uFigur;
#if FERN == 0
in vec4 b166Ruhe;
uniform float uVeraNetz;
float b166Fleck(vec2 punkt,vec2 radien){
 vec2 a=(vUV-punkt)/radien;
 return 1.-smoothstep(.48,1.,dot(a,a));
}
// Wenige Sommersprossen über Nase und Wangen. Der Ort im Gesichtsatlas
// bestimmt Lage und Größe. Unterhalb eines Pixels tritt das Pigment zurück.
float b166Pigment(vec2 punkt,float pixel){
 vec2 p=punkt-vec2(.489,.527);
 p.y+=.14*p.x;
 vec2 zone=p*vec2(6.12,23.);
 float maske=1.-smoothstep(.48,1.,dot(zone,zone));
 vec2 raster=p*vec2(54.,60.);
 vec3 z=fract(floor(raster).xyx*vec3(.1031,.1030,.0973));
 z+=dot(z,z.yzx+33.33);
 z=fract((z.xxy+z.yzz)*z.zyx);
 vec2 d=fract(raster)-(.19+.62*z.xy);
 float r=.074+.097*z.z, w=30.*pixel;
 float punktwert=1.-smoothstep(max(.0,r-w),r+w,length(d));
 return maske*punktwert*smoothstep(.44,.94,z.z)*(1.-smoothstep(.004,.012,pixel));
}
// Bei weniger als zwei Pixeln pro Faden zum mittleren Ton überblenden.
float b166Rippe(float phase,float breite){
 float k=abs(fract(phase)-.5);
 return (smoothstep(.035,.31,k)-.655)*(1.-smoothstep(.20,.52,breite));
}
// Neigung eines glatten Faltenprofils. Der Mittelwert einer unaufgelösten
// Periode ist null. Die Ableitungen stammen aus der unverformten Kleidung.
float b166Hang(float phase,float breite){
 float x=fract(phase)-.5;
 return x*(1.-2.*abs(x))*8.*(1.-smoothstep(.19,.48,breite));
}
// Entlang einer Höhenlinie im verformten Weltkoordinatensystem laufen.
// Die Tangente trägt die Neigung auch bei gebeugtem Oberkörper mit.
vec3 b166Relief(vec3 n,vec3 px,vec3 py,vec2 steigung,float hang){
 vec3 t=cross(px*steigung.y-py*steigung.x,n);
 return normalize(n+t*(hang*inversesqrt(max(1.e-14,dot(t,t)))));
}
#endif
`

const gesicht=`
#if FERN == 0
  int rolle=int(floor(b166Ruhe.w+.5));
  vec3 ort=b166Ruhe.xyz;
  vec3 ox=dFdx(ort),oy=dFdy(ort);
  vec3 px=dFdx(p),py=dFdy(p);
  vec3 stufe=abs(ox)+abs(oy);
  float funkeln=0., naht=0.;
  float nah=1.-smoothstep(3.2,6.8,meter);
  if(vFoto>.001){
    // Derselbe Kopfatlas mit stärkerer Ortsauflösung für Brauen und Augen.
    // Explizite Gradienten halten Details bei Drehungen ruhig.
    vec2 punkt=clamp(vUV,0.,1.);
    vec4 foto=textureGrad(uGesicht,punkt,dx*.79,dy*.79);
    vec3 hautfarbe=foto.rgb;
    if(rolle>=0 && nah>.001){
      float pixel=max(.0015,.5*(length(dx)+length(dy)));
      float feine=1.-smoothstep(.018,.056,pixel);
      if(rolle==9){
        // Die Augen selbst bleiben scharf. Schläfen und Stirn sind weicher.
        float weichheit=max(b166Fleck(vec2(.49,.328),vec2(.195,.058)),
          max(b166Fleck(vec2(.313,.492),vec2(.066,.040)),
              b166Fleck(vec2(.672,.455),vec2(.055,.041))));
        // Nur den Verlauf der seitlichen Mimikfalten glätten.
        vec2 mund=punkt-vec2(.495,.592);
        float linie=abs(abs(mund.x)-.146);
        weichheit=max(weichheit,.55*(1.-smoothstep(.004,.036,linie))
                 *(1.-smoothstep(.026,.066,abs(mund.y+.12*mund.x))));
        float radius=max(1.45,.017/pixel);
        vec3 weich=textureGrad(uGesicht,punkt,dx*radius,dy*radius).rgb;
        hautfarbe=mix(hautfarbe,weich,weichheit*.79*feine);
        float braue=max(b166Fleck(vec2(.377,.416),vec2(.088,.022)),
                        b166Fleck(vec2(.586,.393),vec2(.081,.022)));
        if(haut){
          hautfarbe*=vec3(.932,.925,.857);
          hautfarbe*=1.-vec3(.19,.28,.26)*b166Pigment(punkt,pixel);
        }
        hautfarbe*=1.-.255*braue*(1.-smoothstep(.04,.31,hautfarbe.g));
        // Silberner Septumring und einzelner Stecker an der linken Nasenseite.
        vec2 ring=(punkt-vec2(.491,.591))*vec2(1.,1.16);
        float distanz=min(max(abs(length(ring)-.016)-.0024,-ring.y-.002),
                          length(punkt-vec2(.535,.553))-.0042);
        float silber=(1.-smoothstep(-pixel*.46,pixel*.46,distanz))
                      *clamp(.006/pixel,0.,1.)*feine;
        hautfarbe=mix(hautfarbe,vec3(.61,.59,.56),silber);
        funkeln=silber;
      }
      if(rolle==3){
        // Karos Flitter und Septum folgen den vorhandenen hellen Silberpartikeln.
        float maske=max(b166Fleck(vec2(.288,.434),vec2(.11,.138)),
                        b166Fleck(vec2(.692,.587),vec2(.051,.087)));
        maske=max(maske,b166Fleck(vec2(.510,.614),vec2(.030,.027)));
        funkeln=maske*smoothstep(.10,.345,hautfarbe.b)*(.54+.46*feine);
        hautfarbe+=funkeln*vec3(.075,.088,.106);
      }
      if(rolle==0){
        float bart=b166Fleck(vec2(.495,.605),vec2(.150,.047));
        float grau=smoothstep(.30,.75,hautfarbe.b/max(.02,hautfarbe.r));
        hautfarbe=mix(hautfarbe,vec3(1.04,1.02,.98)*dot(hautfarbe,eliseY)*1.58,bart*grau);
      }
      if(rolle==10 && uVeraNetz>.5){
        // Amorbogen und Mundwinkel aus der Originaltextur platin.png.
        float x=(punkt.x-.508)*10.;
        float mitte=.621-.019*x*x-.008*x;
        float kontur=abs(punkt.y-mitte)/(.031-.008*(1.-smoothstep(.0,.28,abs(x))));
        float lippe=(1.-smoothstep(.61,1.07,x*x+kontur*kontur))
                     *smoothstep(.12,.49,(hautfarbe.b-hautfarbe.g)/max(.04,hautfarbe.g)+.24);
        hautfarbe*=mix(vec3(1.),vec3(.85,.21,.23),lippe);
      }
    }
    // Das Lid liegt bereits in der Vorlage im Schatten. Rotbraune
    // Doppelverschattung nur dort zurücknehmen, wo die Vorlage dunkler
    // als die Haut im Netz ist. Der Lidstrich bleibt erhalten.
    if(haut || auge){
      float y=dot(hautfarbe,eliseY);
      float referenz=max(.018,dot(farbe,eliseY));
      float tiefe=y/referenz;
      float schatten=(1.-smoothstep(.43,.92,tiefe))*smoothstep(.04,.19,tiefe);
      float lid=auge ? .46 : .0;
      // Am Zopfmodell liegen die Augen an diesen Atlaspositionen, auch
      // bei mehrfach besetzten Gästen mit andersfarbigem Oberteil.
      if(uFigur==1.){
        vec2 abstand=vec2(abs(punkt.x-.509)-.098,punkt.y-.428)*vec2(12.,16.);
        lid=max(lid,1.-smoothstep(.35,1.12,dot(abstand,abstand)));
      }
      float anteil=nah*(.07*schatten+lid*(.19+.23*schatten));
      hautfarbe=mix(hautfarbe,vec3(y),anteil);
      hautfarbe*=1.+.05*schatten*nah;
    }
    float deckung=clamp(vFoto*foto.a,0.,1.);
    farbe=mix(farbe,hautfarbe,deckung);
    funkeln*=deckung*nah;
  }
#else
$FOTO
#endif
`

const oberflaeche=`
#if FERN == 0
  if(haut){
    rau=37.;
    kraft=mix(.030,.31,funkeln);
  }else if(auge){
    // Aus dem Foto stammt der Lidrand, nur die Hornhaut trägt den engen Reflex.
    rau=88.;
    kraft=.14;
  }else if(haar){
    // Der Wirbel ist gekrümmt. Große Büschel brechen die Lichtkante,
    // feine Strähnen behalten einen kleinen Farbkontrast ohne Streifen.
    float quer=ort.x+.46*ort.y+.18*ort.z+1.93*ort.x*ort.y;
    vec3 querachse=vec3(1.+1.93*ort.y,.46+1.93*ort.x,.18);
    vec2 g=vec2(dot(ox,querachse),dot(oy,querachse));
    float breite=abs(g.x)+abs(g.y);
    float locke=b166Hang(quer*63.,breite*63.);
    float faden=b166Rippe(quer*151.-ort.z*37.,breite*151.+stufe.z*37.);
    float bueschel=rolle==3 ? faden : locke+.34*faden;
    n=b166Relief(n,px,py,g,.118*bueschel*nah);
    farbe*=1.+(.135*faden+.055*locke)*nah;
    kraft=(rolle==3 ? .019:(rolle==10 ? .074:.054))*(1.+.32*bueschel);
    rau=rolle==10 ? 22. : 17.;
  }else if(art==2){
    float quer=ort.x+.38*ort.y;
    float breite=stufe.x+.38*stufe.y;
    // Geringe Neigung an den Zugfalten zwischen Bund und Achseln.
    // Auf der Brust klingt die Wirkung aus. Der Farbton bleibt konstant.
    float oberteil=smoothstep(.86,1.07,ort.z)*(1.-smoothstep(1.34,1.57,ort.z));
    float falte=ort.z+(.24+.87*ort.x)*ort.y+1.21*ort.x*ort.x;
    vec3 achseFalte=vec3(.87*ort.y+2.42*ort.x,.24+.87*ort.x,1.);
    vec2 g=vec2(dot(ox,achseFalte),dot(oy,achseFalte));
    float spanne=abs(g.x)+abs(g.y);
    float hang=b166Hang(13.*falte,13.*spanne)+.49*b166Hang(31.*falte,31.*spanne);
    n=b166Relief(n,px,py,g,hang*nah*oberteil*.135);
    kraft=.034;
    rau=13.;
    if(rolle==4 && farbe.r>2.*farbe.b){
      metall=true;
      kraft=.31;
      rau=49.;
    }else if(rolle==10 && ort.z>1.075 && uVeraNetz>.5){
      // Schwarzes Rautennetz über einem geschlossenen Bandeau.
      float k=quer*68.,z=ort.z*51.,abstand=breite*68.+stufe.z*51.;
      vec2 f=abs(fract(vec2(k+z,k-z))-.5);
      float masche=smoothstep(.058,.136,min(f.x,f.y));
      masche=mix(masche,.648,smoothstep(.22,.58,abstand));
      // Abmessungen von Veras Top im Rig, obere Kante bei 1.39859 m.
      float band=1.-smoothstep(.0825,.0885,abs(ort.z-1.31309));
      vec3 grund=mix(vec3(.048,.040,.045),farbe*1.29,band);
      farbe=mix(farbe*.49,grund,masche);
      kraft=.018;
    }else if(rolle==10){
      kraft=.085;
      rau=46.;
    }else if((rolle==9 && ort.z>.969) || (rolle==3 && ort.z>1.10)){
      // Gewölbter, vertikal gerippter Jersey. Ausrichtung und Neigung
      // liegen am Netz. Dieselbe Rippe reagiert bei Drehung auf neues Licht.
      float teilung=rolle==3 ? 92. : 98.;
      float phase=(quer+.13*ort.x*(ort.z-1.23))*teilung;
      float dicht=breite*teilung;
      float rippe=b166Rippe(phase,dicht);
      vec2 stoff=vec2(ox.x+.38*ox.y,oy.x+.38*oy.y);
      n=b166Relief(n,px,py,stoff,b166Hang(phase,dicht)*(.096*nah));
      farbe*=1.+(rolle==3 ? .54:.40)*rippe*nah;
      kraft=(rolle==3 ? .009:.016)*(1.+rippe);
      rau=11.;
    }else{
      float garn=b166Rippe((quer+.62*ort.z)*136.,(breite+.62*stufe.z)*136.);
      farbe*=1.+.17*garn*nah;
    }
  }else if(rolle==9 && art==6){
    kraft=.014;
    rau=37.;
  }
#endif
`

// Auf kleinen Haarbüscheln kippen die Normalen über wenige Pixel.
// Für dunkles Haar den breit reflektierten Anteil des Materials dämpfen.
// Die Glas-, Schmuck- und Stoffwerte der Bookerin bleiben gleich.
const reflex=`
  float haarAnteil=1.;
  if(haar && uFigur!=10.){
    float tonwert=dot(farbe,eliseY);
    float spitz=min(1.,2.*(dot(a,a)+dot(b,b)));
    haarAnteil=mix(.37,.95,smoothstep(.015,.39,tonwert))*(1.-.42*spitz);
    glanz*=mix(vec3(.59),vec3(.87),haarAnteil);
  }
#if FERN == 0
  if(metall && (rolle==9 || rolle==3))glanz=vec3(.095,.071,.032)+farbe*.86;
#endif
`

const licht=`
#if FERN == 0
  // Streuung im Schatten nur aus dem gemessenen Umgebungslicht. Der rote
  // Anteil trägt an beleuchteten Wangen etwas weiter als Grün und Blau.
  if(haut){
    vec3 rueckseite=max(summe-weich,vec3(0.));
    strahl+=ton*rueckseite*vec3(.086,.073,.064)*nah;
    strahl+=summe*funkeln*.16;
  }
  // Geringe Faserstreuung an dunklem Stoff und Haar in flachem Licht.
  // Nur Reflexion aus der gemessenen Gegenrichtung des jeweiligen Ortes.
  if(art==2 || haar){
    vec3 streuung=max(summe-weich,vec3(0.));
    float faser=haar ? .025 : .032;
    strahl+=streuung*nah*(.15+.85*rand)*faser;
  }
  // Kontur folgt den Normalen, auch wenn der Kopf sich bewegt.
  float kontur=rand*smoothstep(.035,.38,dot(a,a)+dot(b,b));
  naht=nah*kontur*(haut ? .118:(metall||glas ? .025:.17));
#endif
`

function tausche(quelle,anker,ersatz){
 const start=quelle.indexOf(anker)
 if(start<0 || quelle.lastIndexOf(anker)!==start)throw Error('B166 Materialanschluss fehlt oder ist mehrdeutig bei '+anker.slice(0,48))
 return quelle.slice(0,start)+ersatz+quelle.slice(start+anker.length)
}

export function material({vertexShader,fragmentShader}){
 if(new URLSearchParams(globalThis.location?.search).get('material')==='0')return {vertexShader,fragmentShader}
 const vor=(quelle,anker,text)=>tausche(quelle,anker,text+anker)
 vertexShader=vor(vertexShader,'vec3 rollen(vec4 q,vec3 p){',vertexKopf)
 vertexShader=vor(vertexShader,' vUV=aFotoUV;',vertexStoff)
 fragmentShader=vor(fragmentShader,'const vec3 eliseY=',fragmentKopf)
 const foto=fragmentShader.match(/  if \(vFoto>\.001\) \{[^{}]*\}/)?.[0]
 if(!foto)throw Error('B166 Gesichtstextur fehlt')
 fragmentShader=tausche(fragmentShader,foto,gesicht.replace('$FOTO',foto))
 fragmentShader=vor(fragmentShader,'  vec3 a=dFdx(n),b=dFdy(n);',oberflaeche)
 fragmentShader=vor(fragmentShader,'  glanz*=kraft*glatt',reflex)
 fragmentShader=tausche(fragmentShader,'(haar ? .40:(haut ? .16:.099))','(haar ? .40*haarAnteil:(haut ? .16:.099))')
 fragmentShader=tausche(fragmentShader,'rand*(haar ? .23:.065)','rand*(haar ? .23*haarAnteil:.065)')
 fragmentShader=vor(fragmentShader,'  float gerichtet=clamp(length(richtung)',licht)
 fragmentShader=vor(fragmentShader,'  c=weichBegrenzt(max(vec3(0.),c),1.25);',`
#if FERN == 0
  c*=1.-naht;
#endif
`)
 return {vertexShader,fragmentShader}
}

