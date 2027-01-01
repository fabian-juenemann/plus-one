// Optionaler Importersatz für loustoff191. Nur im Nahpass von Lous
// Oberteil. Der Schnitt, die Schulterfarbe, die Kette und das Rig bleiben.
import {lou181Shader as basis} from './lou181.mjs'
import {loustoff191 as vorher} from './loustoff191.mjs'
export {lou181} from './lou181.mjs'

const start='  if(art==9 && rolle==4){'
const stoff='    vec3 lame181=vec3(.39,.171,.035)*(hell181+.34*saum181);'
const gold='    if(rolle==4 && farbe.r>2.*farbe.b){\n      metall=true;\n      kraft=.31;\n      rau=49.;'
const licht='  strahl+=akzent*glanz*gerichtet*lack(n,v,l,rau*.62);'

// Die 24 mm breiten Träger liegen oberhalb der großen Stauchfalten.
// Auf dem Träger längs, unterhalb der Achsel schräg über den Stoff.
// Die Ortsableitungen aus materialfinal liegen vor der Materialauswahl.
const drapierung=`
    stoff192=nah*smoothstep(0.,.004,rand181);
    if(stoff192>0.){
      float traeger192=smoothstep(1.179,1.268,ort.z);
      float s192=sign(ort.x);
      float zug192=x181-.105+.14*(ort.z-1.266)+.045*(ort.y+.125);
      vec3 achse192=vec3(s192,.045,.14);
      vec2 grad192=vec2(dot(ox,achse192),dot(oy,achse192));
      float u192=zug192*31.+.21;
      float du192=31.*(abs(grad192.x)+abs(grad192.y));
      float hang192=b166Hang(u192,du192);

      float k192=ort.z-1.176+x181*(.58-1.62*x181)+.16*(ort.y+.15);
      vec3 schraeg192=vec3(s192*(.58-3.24*x181),.16,1.);
      vec2 g192=vec2(dot(ox,schraeg192),dot(oy,schraeg192));
      float t192=k192*19.+.03;
      float dt192=19.*(abs(g192.x)+abs(g192.y));
      float falte192=b166Hang(t192,dt192);
      n=b166Relief(n,px,py,grad192,hang192*stoff192*(.115+.355*traeger192));
      n=b166Relief(n,px,py,g192,falte192*stoff192*(.376-.185*traeger192));

      // Die Vertiefungen zwischen den Falten reflektieren weniger vom
      // umgebenden Licht. Der vorhandene flache Saum bleibt getrennt.
      float tal192=mix(b166Rippe(t192,dt192),b166Rippe(u192,du192),traeger192);
      vec3 gewebe192=vec3(.410,.207,.057)*(1.+.20*saum181+.435*tal192);
      lame181=mix(lame181,gewebe192,stoff192);
    }`

// Normalen nach der allgemeinen Stoffbehandlung für die Beleuchtung
// übernehmen. Die Stärke des normalen, engeren Glanzes wird reduziert.
const neigung=`
      if(stoff192>0.){
        nv=clamp(dot(n,v),0.,1.);
        rand=(1.-nv)*(1.-nv);
        rau=mix(rau,23.,stoff192);
        kraft=mix(kraft,.245,stoff192);
      }`

// Breites Glanzband. Das Pult spiegelt sich abhängig von der Blickrichtung
// in den aufgeworfenen Falten. Nur Licht aus den sechs vorhandenen Sonden
// verwenden. Die Stärke der diffusen Reflexion dafür anteilig reduzieren.
const spiegel=`
#if FERN == 0
  if(stoff192>0.){
    vec3 r192=reflect(-v,n),q192=r192*r192;
    vec3 umfeld192=(r192.x>0.?re:li)*q192.x+
                   (r192.y>0.?ob:un)*q192.y+
                   (r192.z>0.?vo:hi)*q192.z;
    vec3 weich192=mix(weich,summe,.07);
    float h192=nv*nv*nv;
    float band192=h192*h192;
    vec3 glanz192=vec3(.272,.174,.082)*band192;
    strahl+=stoff192*(umfeld192*glanz192-.18*ton*weich192);
  }
#endif
`

function einmal(q,s,t){
  const i=q.indexOf(s)
  if(i<0||i!==q.lastIndexOf(s))throw Error('Lou 192, Anschluss fehlt oder doppelt bei '+s.slice(0,40))
  return q.slice(0,i)+t+q.slice(i+s.length)
}
function einsetzen(shader,q){
  if(q.get('loustoff192')==='0'||q.get('lou181')==='0'||q.get('material')==='0')return shader
  let gl=shader.fragmentShader
  if(gl.includes('float stoff192='))return shader
  if(gl.includes('float stoff191='))throw Error('Lou 192 benötigt die unveränderte Stoffbasis 181')
  gl=einmal(gl,start,'  float stoff192=0.;\n'+start)
  gl=einmal(gl,stoff,stoff+drapierung)
  gl=einmal(gl,gold,gold+neigung)
  gl=einmal(gl,licht,licht+spiegel)
  shader.fragmentShader=gl
  return shader
}
export function loustoff192(shader){
  return einsetzen(shader,new URLSearchParams(globalThis.location?.search))
}
// Auch beim alternativen Einzelaufruf auf einer fertigen Basis 181
// entscheidet die URL. Bei zwei gesetzten Schaltern hat 192 Vorrang.
export function loustoff191(shader){
  return new URLSearchParams(globalThis.location?.search).get('loustoff192')!=='0'
    ? loustoff192(shader) : vorher(shader)
}
export function lou181Shader(shader){
  return loustoff191(basis(shader))
}

export function pruefe192(){
  const vorlage=[start,stoff,gold,licht].join('\n')
  const test=(suche,text=vorlage)=>einsetzen({fragmentShader:text},new URLSearchParams(suche)).fragmentShader
  for(const s of ['loustoff192=0','loustoff192=1&lou181=0','loustoff192=1&material=0'])
    if(test(s)!==vorlage)throw Error('Lou 192, unerwartet aktiv')
  const an=test('')
  if(test('loustoff192=1')!==an)throw Error('Standardstoff fehlt')
  if(!an.includes(drapierung)||!an.includes(neigung)||!an.includes(spiegel)||
     test('loustoff192=1',an)!==an||/texture|sampler|uniform/.test(an))
    throw Error('Lou 192, unvollständiger Aufbau')
  for(const t of [vorlage+vorlage,vorlage.replace(start,''),'float stoff191=0.;'+vorlage]){
    let stop=false
    try{test('loustoff192=1',t)}catch{stop=true}
    if(!stop)throw Error('Lou 192, ungültiger Anschluss angenommen')
  }
  return 'OK · Maske, Falten, Reflex, Schalter und eindeutige Anschlüsse.'
}
export {pruefe191} from './loustoff191.mjs'

