// Licht und Schnitt der schon markierten Vera-Instanz. Dieselbe Montage
// und Raumwahl wie beim korrigierten V20-Stand mit FERN-Vorgabe.
import {leder179 as bisher, montage179 as vorher} from './leder179.mjs'
export {mantel179} from './leder179.mjs'

function einmal(q,s,t){
  const i=q.indexOf(s)
  if(i<0||i!==q.lastIndexOf(s))throw Error('Leder 181, Anschluss fehlt oder doppelt bei '+s.slice(0,55))
  return q.slice(0,i)+t+q.slice(i+s.length)
}

// Einzig innerhalb von if(lack179>.001) hinter der ursprünglichen
// Streiflichtberechnung. Es werden nur die vorhandenen Sonden verwendet.
const schulter=`
    if(ort.z>1.396 && ort.z<1.549){
      float a181=abs(ort.x);
      float hoch181=smoothstep(1.396,1.475,ort.z);
      float kappe181=hoch181*smoothstep(.117,.173,a181)*(1.-smoothstep(.225,.278,a181));
      // Eine breite schräge Reflexion wandert mit der Oberfläche.
      // Das Spiegelbild des oberen Raumlichts kippt zum Bühnenhintergrund.
      vec3 spiegel181=2.*nv*n-v;
      float oben181=.88*spiegel181.y+.29*abs(spiegel181.x)-.30*spiegel181.z;
      float feld181=smoothstep(.32,.954,oben181)*smoothstep(.04,.44,n.y);
      float kamm181=feld181*feld181;
      float schulter181=kappe181*(.166*feld181+.31*kamm181);

      // Breiter Umschlag neben der vorhandenen Kappnaht. Das Maximum
      // verläuft auf der Außenseite des Revers, die Brust bleibt dunkel.
      float falz181=a181-.139+.94*(ort.z-1.465);
      float rand181=1.-smoothstep(.0025,.019,abs(falz181+.005));
      float kragen181=smoothstep(1.447,1.476,ort.z)*smoothstep(.051,.072,a181)
                     *(1.-smoothstep(.134,.162,a181))*(1.-smoothstep(-.037,.005,ort.y));
      float umschlag181=kragen181*(.030+.160*rand181+.046*kante179)
                       *(.59+.41*smoothstep(-.36,.40,n.y));
      // Die Streiflichtfarbe folgt dem Raum. Keine Untergrenze im
      // Dunkeln. Bei Spitzen begrenzt nur der gemessene Einfall den Anteil.
      vec3 decke181=.55*ob+.32*hi+.13*seite;
      float deckel181=1./(1.+.54*max(0.,dot(decke181,eliseY)));
      strahl+=decke181*(deckel181*lack179*(schulter181+umschlag181));
    }`

export function leder179(shader){
  const alt=bisher(shader)
  if(alt===shader||new URLSearchParams(globalThis.location?.search).get('leder181')==='0')return alt

  // Auf den vorhandenen Halsrändern aufstellen, mit sanftem Auslauf.
  // Höchstens 19 mm Hub und 14 mm Öffnung je Seite im Originalmaß.
  let v=einmal(alt.vertexShader,
    'smoothstep(.038,.07,x179)*(1.-smoothstep(.079,.137,x179))',
    'smoothstep(.042,.069,x179)*(1.-smoothstep(.086,.145,x179))')
  v=einmal(v,'smoothstep(1.472,1.521,z179)*(1.-smoothstep(1.525,1.55,z179))',
    'smoothstep(1.472,1.516,z179)*(1.-smoothstep(1.518,1.55,z179))')
  v=einmal(v,'seite179*.010*stand179','seite179*.014*stand179')
  v=einmal(v,'.013*stand179','.019*stand179')
  v=einmal(v,'.006*stand179','.007*stand179')

  let f=einmal(alt.fragmentShader,'float kragen179=x179-.157+.92*(z179-1.465);',
    'float kragen179=x179-.139+.94*(z179-1.465);')
  const ort='    strahl+=lack179*(saum*bogen179+summe*(.018+.099*kante179));'
  f=einmal(f,ort,ort+schulter)
  return {...alt,vertexShader:v,fragmentShader:f}
}

export function montage179(q){
  return einmal(vorher(q),"from './leder179.mjs'","from './leder181.mjs'")
}
