 
// Raums bleiben unangetastet, auch wenn Vera dieselbe Pultseite sieht.
import {licht as basis} from './pultschein.mjs'

const kennung = 'const vec3 eliseY='
const stelle = '  direkt=weichBegrenzt(direkt,1.08);'
const uniform = `
#if FERN == 0
uniform vec4 b166Saum172;
#endif
`
const saum = `
#if FERN == 0
  // Erst pro Zeichengruppe, dann am Original in der Ruhepose prüfen.
  // Der Hosenbund reicht bis 0,989 m. Die Richtung zeigt zum rechten Deck.
  if(b166Saum172.w>0. && uFigur==9.){
    if(rolle==9 && art==2 && ort.z>1. && ort.z<1.42 && nah>0.){
      float licht172=dot(weich+direkt,eliseY);
      if(licht172<.16){
        float leise172=1.-smoothstep(.032,.16,licht172);
        float stoff172=smoothstep(1.,1.074,ort.z)*nah;
        float fall172=smoothstep(-.19,.47,n.z-.38*n.x-.16*n.y);
        float faser172=(.069*rand+.011*fall172)*(.43+.57*fall172);
        strahl+=b166Saum172.rgb*(leise172*stoff172*faser172);
      }
    }
  }
#endif
`

function einfuegen(gl,anker,ersatz){
  const i=gl.indexOf(anker)
  if(i<0 || i!==gl.lastIndexOf(anker))throw Error('B166 Saumanschluss fehlt oder ist mehrdeutig bei '+anker)
  return gl.slice(0,i)+ersatz+gl.slice(i+anker.length)
}

export function licht(haken,personen=[]){
  const l=basis(haken,personen)
  const opt=new URLSearchParams(globalThis.location?.search)
  if(opt.get('saum')==='0'||opt.get('material')==='0')return l
  let gl=einfuegen(l.fragmentShader,kennung,uniform+kennung)
  gl=einfuegen(gl,stelle,stelle+saum)

  // Ein CPU-Lesepunkt im bereits vorliegenden Sondenfeld vor Mina, ohne
  // GPU-Rücklesen, zusätzliche Textur oder Änderung am Feld der Nachbarn.
  const band=new Float32Array(4)
  const ort={x:0,y:3.6,z:0}
  const sonde={lampeV:{value:{set(r,g,b){
    const hell=Math.max(r,g,b)
    if(!(hell>0)){band.fill(0);return}
    const k=.12/(.12+hell)
    band[0]=.78*r*k
    band[1]=.94*g*k
    band[2]=1.06*b*k
    band[3]=1
  }}}}
  let mina
  function besetze(d){
    band.fill(0)
    mina=d?.id==='berghall' ? personen.find(p=>p.figur==='pink'&&p.id==='pink') : null
  }
  besetze(haken.raum)
  return {...l,fragmentShader:gl,uniforms:{...l.uniforms,b166Saum172:{value:band}},
    raum(d){
      l.raum(d)
      if(d)besetze(d)
    },
    update(z,zeit,dt,hell){
      l.update(z,zeit,dt,hell)
      if(!mina)return
      if(mina.visible===false || mina.auf<=0 || z?.gegenlicht?.mal<=0){band.fill(0);return}
      ort.x=mina.x
      l.sonden(ort,sonde)
    }
  }
}
