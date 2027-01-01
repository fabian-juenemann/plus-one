// Vera in Rombus und Berghall. Die Auswahl liegt auf der Instanz.
// Nur die Sprechrolle erhält den freien negativen Wert von aTon.w.
// Haar, Gesicht, Brille und Schmuck behalten weiterhin die Rolle 10.
const schalter=()=>{
  const q=new URLSearchParams(globalThis.location?.search)
  return q.get('leder179')!=='0'&&q.get('material')!=='0'
}
export function mantel179(d,p){
  return (d?.id==='rombus'||d?.id==='berghall')&&
    p?.figur==='platin'&&p.id==='platin'&&schalter()
}

// Blender-Koordinaten des ursprünglichen Platinmodells vor der DQ-Pose.
// Die Verschiebung hängt allein vom Ort ab. Die doppelten Randpunkte
// zwischen Schulter und Stoff bleiben trotz getrennter Normalen zusammen.
const schnitt=`
// Der Nahpass setzt FERN nur im Fragmentcode. Der Vertexcode braucht seinen eigenen Standard.
#ifndef FERN
#define FERN 0
#endif
 vec3 pos179=position;
#if FERN == 0
 if(aTon.w<-.5 && uFigur==10. && (aMaterial==0. || aMaterial==2.) &&
    position.z>1.086 && position.z<1.55 && aFarbe.a<.001){
   float x179=abs(position.x), z179=position.z;
   float laenge179=.50*x179-.60*position.y+.62*(1.45-z179);
   float seite179=sign(position.x);
   float ende179=1.-smoothstep(.458,.499,laenge179);
   float arm179=smoothstep(.137,.205,x179)*ende179*smoothstep(1.086,1.13,z179);
   // Ärmelweite an Schulter, Ellbogen und Manschette.
   float unter179=smoothstep(.292,.35,x179);
   vec2 mitte179=mix(vec2(-.024,1.426)+vec2(-.26,-1.23)*(x179-.193),
                     vec2(-.057,1.255)+vec2(-.92,-.94)*(x179-.334),unter179);
   vec2 abstand179=position.yz-mitte179;
   vec2 versatz179=abstand179*(.0075*arm179*inversesqrt(.0007+dot(abstand179,abstand179)));
   pos179.yz+=versatz179;
   pos179.x+=seite179*dot(versatz179,vec2(.31,.59));
   // Der schmale Kragen steigt außen an beiden Halsseiten auf.
   float hals179=smoothstep(.038,.07,x179)*(1.-smoothstep(.079,.137,x179));
   float stand179=hals179*smoothstep(1.472,1.521,z179)*(1.-smoothstep(1.525,1.55,z179));
   pos179.x+=seite179*.010*stand179;
   pos179.z+=.013*stand179;
   pos179.y-=.006*stand179;
 }
#endif
`

// Schwarzes Leder vor der Lichtberechnung, ohne selbstleuchtende Farbe.
// Der unversetzte Ort in b166Ruhe bleibt der Maßstab für Nähte und Falten.
const leder=`
#if FERN == 0
  float lack179=0., kante179=0.;
  if(uFigur==10. && b166Ruhe.w>10.125 && uVeraNetz<.5 &&
     (art==0 || art==2) && vFoto<.001 && ort.z>1.086 && ort.z<1.55){
    float x179=abs(ort.x), z179=ort.z;
    float laenge179=.50*x179-.60*ort.y+.62*(1.45-z179);
    float vorn179=1.-smoothstep(-.044,-.009,ort.y);
    // Offene Front vom Bund zur Schulter. Der Rücken bleibt geschlossen.
    float innen179=.036+.026*smoothstep(1.38,1.51,z179);
    float rand179=x179-innen179*vorn179;
    float breite179=clamp(.53*(stufe.x+stufe.y),.0014,.0055);
    float klappe179=1.-smoothstep(1.526,1.549,z179);
    float ober179=smoothstep(1.086,1.104,z179);
    float buendchen179=1.-smoothstep(.499,.505,laenge179);
    lack179=smoothstep(-breite179,breite179,rand179+.009*(1.-vorn179))*klappe179*ober179*buendchen179;
    if(lack179>.001){
      float arm179=smoothstep(.156,.21,x179);
      float knick179=x179-.061-.42*(z179-1.339);
      float kragen179=x179-.157+.92*(z179-1.465);
      float umschlag179=mix(knick179,kragen179,smoothstep(1.455,1.46,z179));
      float brust179=vorn179*smoothstep(1.334,1.419,z179)*(1.-arm179);
      float klappe=brust179*(1.-smoothstep(-breite179,breite179,umschlag179));
      float naht179=min(abs(rand179-.003),abs(umschlag179)+.1*(1.-brust179));
      float streifen179=1.-smoothstep(.0012,.0027+breite179,naht179);
      float saum179=arm179*(1.-smoothstep(.002,.006,abs(laenge179-.487)));
      kante179=max(streifen179,saum179);
      // Schräg verlaufende Stauchfalten auf dem gebeugten Ärmel.
      vec3 achse179=vec3(.50*sign(ort.x),-.60,-.62);
      vec2 steigung179=vec2(dot(ox,achse179),dot(oy,achse179));
      float ellbogen179=1.-smoothstep(.032,.145,abs(laenge179-.329));
      float falte179=b166Hang(laenge179*24.,dot(abs(steigung179),vec2(24.)));
      float hang179=arm179*(.055+.16*ellbogen179)*falte179;
      vec2 schraeg179=vec2(ox.x,oy.x)*sign(ort.x)-.42*vec2(ox.z,oy.z);
      n=b166Relief(n,px,py,mix(steigung179,schraeg179,klappe),
        lack179*(hang179+.29*klappe-.08*kante179));
      nv=clamp(dot(n,v),0.,1.);
      rand=(1.-nv)*(1.-nv);
      float ton179=1.+.44*klappe+.35*kante179+.11*falte179*arm179;
      farbe=mix(farbe,vec3(.013,.012,.015)*ton179,lack179);
      rau=mix(rau,39.+15.*klappe,lack179);
      kraft=mix(kraft,.205+.045*klappe+.086*kante179,lack179);
      if(lack179>.5)haut=false;
    }
  }
#endif
`

// An dunklen Ärmeln zeichnet das Streiflicht eine lange Spiegelung.
// Nur das vorhandene Licht von Seite, Decke und Rückwand trägt dazu bei.
const streif=`
#if FERN == 0
  if(lack179>.001){
    float bogen179=rand*(.12+.15*rand);
    strahl+=lack179*(saum*bogen179+summe*(.018+.099*kante179));
  }
#endif
`

function ersetze(q,s,t){
  const i=q.indexOf(s)
  if(i<0||i!==q.lastIndexOf(s))throw Error('Leder 179, Anschluss fehlt oder doppelt bei '+s.slice(0,55))
  return q.slice(0,i)+t+q.slice(i+s.length)
}
export function leder179(shader){
  if(!schalter())return shader
  const pose=' vec3 ort=rollen(q,position)+'
  const rolle=' b166Ruhe=vec4(position,original ? uFigur : -1.);'
  const ober='  vec3 a=dFdx(n),b=dFdy(n);'
  const saum='  vec3 saum=hi*.56+oben*max(n.y,0.)+seite*abs(n.x);'
  let v=ersetze(shader.vertexShader,pose,schnitt+' vec3 ort=rollen(q,pos179)+')
  // 10.25 bleibt für die vorhandene ganzzahlige Rollenzuordnung bei 10.
  v=ersetze(v,rolle,rolle+'\n if(aTon.w<-.5 && uFigur==10.)b166Ruhe.w=10.25;')
  const f=ersetze(ersetze(shader.fragmentShader,ober,leder+ober),saum,saum+streif)
  return {...shader,vertexShader:v,fragmentShader:f}
}

export function montage179(q){
  const aus=q.match(/^ const shader=([^\r\n]+)$/m)
  if(!aus||q.includes('mantel179('))throw Error('Leder 179, Publikumsaufbau prüfen')
  q=ersetze(q,aus[0],' const shader=leder179('+aus[1]+')')
  q=ersetze(q,'   p.stoff=!p.figur','   p.stoff=mantel179(d,p)?-1:!p.figur')
  return "import {leder179,mantel179} from './leder179.mjs'\n"+q
}
