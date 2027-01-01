// Optional nach dem bisherigen Porträtmaterial. Unveränderte Kamera,
// Körper, Augenstellung, Beleuchtung und UVs. Nur ?nahportraet197=1.
import {material as bisher} from './flitter179.mjs'

// Augenmitten und Mund in den sechs 512er Porträts von Plus One B.
// Reihenfolge wie namen in publikumhand.mjs. Bei Seidel liegt der
// Schnurrbart dicht über dem Mund. Dort fällt die Korrektur schwächer aus.
const atlas=[
  [0,210,216,316,220,256,331,.56],
  [3,204,202,335,246,236,353,.86],
  [4,214,204,304,204,260,300,1],
  [7,203,219,326,226,257,334,.69],
  [9,192,235,296,221,255,337,.91],
  [10,209,211,307,211,257,315,.88]
]
const zahlen=v=>Number.isInteger(v)?v+'.':String(v)
const wahl=atlas.map(([r,x,y,u,v,a,b,h])=>
  `    ${r?'else ':''}if(rolle==${r}){augen197=vec4(${[x,y,u,v].map(zahlen)});mund197=vec3(${[a,b,h].map(zahlen)});}`).join('\n')

// Diese Zeilen liegen im bestehenden Block FERN == 0 und vFoto > .001.
// Eine gröbere Stufe derselben Textur misst die Umgebung des Details.
// Die ursprüngliche feinere Probe liefert das Signal für den Vergleich.
const detail=`
    vec4 augen197=vec4(0.);
    vec3 mund197=vec3(0.);
${wahl}
    if(mund197.z>0. && (haut || auge) && deckung>.02 && meter<6.65){
      vec2 skala197=vec2(1./512.);
      vec2 radius197=vec2(51.,31.)*skala197;
      float lid197=max(b166Fleck(augen197.xy*skala197,radius197),
                       b166Fleck(augen197.zw*skala197,radius197));
      float lippe197=b166Fleck(mund197.xy*skala197,vec2(74.,31.)*skala197);
      float maske197=max(lid197,.68*lippe197)*mund197.z;
      // Am Bildrand und bei stark gedrehter Fläche zählt der größere
      // Texelfußabdruck. Flitter, Nasenringe und Atlasränder ausblenden.
      float pixel197=max(dot(dx,dx),dot(dy,dy));
      float fein197=1.-smoothstep(.000400,.001681,pixel197);
      float sicht197=maske197*fein197*(1.-smoothstep(4.35,6.65,meter))
                     *smoothstep(.12,.62,nv)*(1.-smoothstep(.0,.08,funkeln));
      if(sicht197>.005){
        vec4 breit197=textureGrad(uGesicht,punkt,dx*1.95,dy*1.95);
        float y197=dot(foto.rgb,eliseY);
        float mittel197=dot(breit197.rgb,eliseY);
        float signal197=(y197-mittel197)/(.024+y197+mittel197);
        // Helle und dunkle Zeichnung verstärken, die tiefsten Schatten
        // unter den Lidern vor weiterem Absinken schützen.
        float unten197=-.115*smoothstep(.014,.093,y197);
        float hub197=clamp(signal197*.94,unten197,.218);
        float innen197=smoothstep(.60,.99,min(foto.a,breit197.a));
        hautfarbe*=1.+sicht197*innen197*hub197;
      }
    }
`

const deckung='    float deckung=clamp(vFoto*foto.a,0.,1.);'
const mischen='    farbe=mix(farbe,hautfarbe,deckung);'
const original='    vec4 foto=textureGrad(uGesicht,punkt,dx*.79,dy*.79);'

export function nahportraet197(shader,suche=globalThis.location?.search){
  const q=new URLSearchParams(suche)
  if(q.get('nahportraet197')!=='1'||q.get('material')==='0'||q.get('gesicht')==='0')return shader
  const gl=shader.fragmentShader
  if(gl.includes('vec4 augen197='))return shader
  let ab=-1
  for(const s of [original,deckung,mischen]){
    const i=gl.indexOf(s)
    if(i<=ab||i!==gl.lastIndexOf(s))throw Error('Nahporträt 197, Anschluss fehlt oder doppelt bei '+s.trim())
    ab=i
  }
  shader.fragmentShader=gl.slice(0,ab)+detail+gl.slice(ab)
  return shader
}

export function material(shader){
  return nahportraet197(bisher(shader))
}

// Kleiner reiner Texttest, ohne Laden der Texturen oder Erzeugen eines Renderers.
export function pruefe197(){
  const muss=(ok,t)=>{if(!ok)throw Error('Nahporträt 197, '+t)}
  const quelle=[original,deckung,mischen].join('\n')
  const test=(q,text=quelle)=>nahportraet197({fragmentShader:text},q).fragmentShader
  const an='?nahportraet197=1'
  for(const q of ['', '?nahportraet197=0',an+'&material=0',an+'&gesicht=0'])
    muss(test(q)===quelle,'Abschaltung')
  const gl=test(an)
  muss(gl.includes(detail)&&gl.replace(detail,'')===quelle&&test(an,gl)===gl,'Einbau')
  muss((detail.match(/textureGrad\(/g)||[]).length===1&&!/strahl|uniform|sampler|discard/.test(detail),'Zugriffe')
  muss(atlas.map(x=>x[0]).join(',')==='0,3,4,7,9,10','Rollen')
  for(const text of [quelle+quelle,quelle.replace(original,''),mischen+deckung+original]){
    let abbruch=false
    try{test(an,text)}catch{abbruch=true}
    muss(abbruch,'Falscher Anschluss')
  }
  return 'OK · sechs Gesichter, eine zusätzliche Probe, Anschlüsse und Abschaltung'
}

