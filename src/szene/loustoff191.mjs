// Optionaler Importersatz für lou181.mjs. Dessen Oberteil und Schmuck
// werden weiter unverändert aufgebaut. Nur der Nahshader ändert sich.
import {lou181Shader as basis} from './lou181.mjs'
export {lou181} from './lou181.mjs'

const start='  if(art==9 && rolle==4){'
const phase='    float phase181=ort.z*19.+ort.x*3.4+5.4*ort.y;'
const rippe='    float hell181=1.+.14*b166Rippe(phase181,19.*stufe.z+3.4*stufe.x+5.4*stufe.y);'
const gold='    if(rolle==4 && farbe.r>2.*farbe.b){\n      metall=true;\n      kraft=.31;\n      rau=49.;'
const licht='  strahl+=akzent*glanz*gerichtet*lack(n,v,l,rau*.62);'

// rand181 ist der vor dem Mischen bestimmte Abstand zur Stoffkante.
// Im schmalen Saum und an den Trägern bleibt die Form von Lou 181 maßgeblich.
const anteil=`
    stoff191=nah*smoothstep(.002,.016,rand181)*(1.-smoothstep(1.206,1.305,ort.z));
`

// Breite Stauchung an der Seite und flacher Gegenzug in Richtung Träger.
// Beide Falten liegen in Ruhekoordinaten und folgen der Körperdrehung.
// Steigungen aus den vorher berechneten Ableitungen bleiben im Abstand ruhig.
const falten=`
      if(stoff191>0.){
        float x191=ort.x;
        float quer191=ort.z-1.144+x191*(.23-1.32*x191)+.13*ort.y;
        vec3 grad191=vec3(.23-2.64*x191,.13,1.);
        vec2 g191=vec2(dot(grad191,ox),dot(grad191,oy));
        float a191=b166Hang(16.*quer191,16.*(abs(g191.x)+abs(g191.y)));
        float zug191=ort.z-1.174-.57*x191+.21*ort.y;
        vec3 querachse191=vec3(-.57,.21,1.);
        vec2 h191=vec2(dot(querachse191,ox),dot(querachse191,oy));
        float b191=b166Hang(23.*zug191,23.*(abs(h191.x)+abs(h191.y)));
        n=b166Relief(n,px,py,g191,stoff191*.205*a191);
        n=b166Relief(n,px,py,h191,stoff191*.084*b191);
        nv=clamp(dot(n,v),0.,1.);
        rand=(1.-nv)*(1.-nv);
        // Breiterer Halbvektorreflex mit niedrigerer Spitze.
        rau=mix(rau,25.,stoff191);
        kraft=mix(kraft,.245,stoff191);
      }`

// Einen Teil des diffusen Lichts gegen die in Blickrichtung gespiegelte
// Umgebung tauschen. Alle sechs Werte stammen aus dem vorhandenen Nahpass.
// Bei gleichmäßiger Beleuchtung ist die Differenz null.
const spiegel=`
#if FERN == 0
  if(stoff191>0.){
    vec3 r191=reflect(-v,n);
    vec3 q191=r191*r191;
    vec3 umfeld191=(r191.x>0.?re:li)*q191.x+
                   (r191.y>0.?ob:un)*q191.y+
                   (r191.z>0.?vo:hi)*q191.z;
    vec3 diffus191=mix(weich,summe,.07);
    strahl+=ton*(umfeld191-diffus191)*stoff191*(.235+.095*rand);
  }
#endif
`

function einmal(q,s,t){
  const i=q.indexOf(s)
  if(i<0||i!==q.lastIndexOf(s))throw Error('Lou 191, Anschluss fehlt oder doppelt bei '+s.slice(0,40))
  return q.slice(0,i)+t+q.slice(i+s.length)
}

function einsetzen(shader,q){
  if(q.get('loustoff191')!=='1'||q.get('lou181')==='0'||q.get('material')==='0')return shader
  let gl=shader.fragmentShader
  if(gl.includes('float stoff191='))return shader
  gl=einmal(gl,start,'  float stoff191=0.;\n'+start)
  gl=einmal(gl,phase,anteil+phase)
  gl=einmal(gl,rippe,rippe.replace('.14*b166Rippe','mix(.14,.045,stoff191)*b166Rippe'))
  gl=einmal(gl,gold,gold+falten)
  gl=einmal(gl,licht,licht+spiegel)
  shader.fragmentShader=gl
  return shader
}

export function loustoff191(shader){
  return einsetzen(shader,new URLSearchParams(globalThis.location?.search))
}

export function lou181Shader(shader){
  return loustoff191(basis(shader))
}

// Kleine Strukturprobe für Node ohne Bühne oder Browser.
export function pruefe191(){
  const vorlage=[start,phase,rippe,gold,licht].join('\n')
  const test=(suche,text=vorlage)=>einsetzen({fragmentShader:text},new URLSearchParams(suche)).fragmentShader
  for(const s of ['','loustoff191=0','loustoff191=1&lou181=0','loustoff191=1&material=0'])
    if(test(s)!==vorlage)throw Error('Lou 191, unerwartet aktiv')
  const an=test('loustoff191=1')
  if(!an.includes(anteil)||!an.includes(falten)||!an.includes(spiegel)||
     test('loustoff191=1',an)!==an||/texture|sampler|uniform/.test(an))
    throw Error('Lou 191, unvollständiger Aufbau')
  for(const t of [vorlage+vorlage,vorlage.replace(start,'')]){
    let stop=false
    try{test('loustoff191=1',t)}catch{stop=true}
    if(!stop)throw Error('Lou 191, ungültiger Anschluss angenommen')
  }
  return 'OK · Schalter, Stoffmaske, Falten, Reflex und eindeutige Anschlüsse.'
}

