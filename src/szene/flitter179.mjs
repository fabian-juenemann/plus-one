// Karo auf der Wiese. Alle Ortsangaben sind Pixel des 512er Porträts glanz.png.
import {material as basis} from './wange174.mjs'

// x, y, Größe und Reflexrichtung einer Schuppe. Auf der abgewandten
// Gesichtshälfte ist das Feld im Porträt schmaler und weiter unten.
const links=[
  [129,184,1.56,-.41],[142,197,2.25,.33],[122,206,1.82,-.16],
  [157,216,2.08,.60],[139,220,2.68,-.52],[123,234,1.36,.16],
  [174,238,2.35,.04],[153,239,1.76,-.28],[137,249,1.89,.44]
]
const rechts=[
  [362,278,1.36,.14],[350,286,1.75,.71],[359,297,1.27,.43],
  [347,309,1.93,-.04],[354,317,1.44,.55],[343,324,1.18,.24]
]

// Faltung mit dem projizierten Bildpixel. Die Hauptachsen folgen der
// Kopfbewegung und der Perspektive. Über die Fläche bleibt die Energie
// bei schräger Sicht und beim Übergang zu kleineren Mips begrenzt.
const helfer=`
float schuppe179(vec2 ort179, vec3 pixel179, float blick179, vec4 k179) {
  float rr=k179.z*k179.z;
  vec3 c179=pixel179+vec3(rr,0.,rr);
  float inv179=1./max(rr*rr,c179.x*c179.z-c179.y*c179.y);
  vec2 d179=ort179-k179.xy;
  float q179=(c179.z*d179.x*d179.x+c179.x*d179.y*d179.y
               -2.*c179.y*d179.x*d179.y)*inv179;
  float fleck179=max(0.,1.-.22*q179);
  float glitzern179=1.-smoothstep(.0,.32,abs(blick179-k179.w));
  return fleck179*fleck179*rr*sqrt(inv179)*(.82+.53*glitzern179);
}
`

const streue=liste=>liste.map(p=>
  '              licht179=max(licht179,schuppe179(ort179,pixel179,blick179,vec4('+
  p.map(x=>x.toFixed(2)).join(',')+')));').join('\n')

// Innerhalb von FERN == 0, vFoto, rolle == 3, wiese172 und haut.
// Blickabhängige Antwort direkt im bisherigen Silberkanal der Wiese.
const glitzer=`
          if(maske>.001 && lid172<.05 && pixel<.056){
            vec2 ort179=punkt*512.;
            vec2 x179=vec2(dx.x,dy.x)*(512.*.46);
            vec2 y179=vec2(dx.y,dy.y)*(512.*.46);
            vec3 pixel179=vec3(dot(x179,x179),dot(x179,y179),dot(y179,y179));
            float blick179=dot(reflect(-v,n),vec3(.85,.46,.25));
            float licht179=0.;
            if(punkt.x<.50){
${streue(links)}
            }else{
${streue(rechts)}
            }
            float silber179=min(.91,licht179)*maske*(1.-smoothstep(.0,.05,lid172))
                           *(1.-smoothstep(.024,.056,pixel))*smoothstep(.08,.38,nv);
            funkeln+=silber179*5.6;
            hautfarbe+=silber179*vec3(.075,.13,.20)*nah;
          }`

export function flitter179(shader){
  const q=new URLSearchParams(globalThis.location?.search)
  if(['flitter179','gesicht','material'].some(k=>q.get(k)==='0'))return shader
  let gl=shader.fragmentShader
  const anker='          hautfarbe+=ring172*vec3(.075,.088,.106);'
  const kopf='float b166Fleck(vec2 punkt,vec2 radien){'
  for(const a of [kopf,anker])if(gl.indexOf(a)<0 || gl.lastIndexOf(a)!==gl.indexOf(a))
    throw Error('B166 Flitter für Karo, Anschluss fehlt oder ist mehrdeutig bei '+a.trim())
  gl=gl.replace(kopf,helfer+kopf).replace(anker,anker+glitzer)
  return {...shader,fragmentShader:gl}
}

export function material(shader){return flitter179(basis(shader))}
