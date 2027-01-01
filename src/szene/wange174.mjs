// Aktiv auf der Wiese. Rückvergleich mit ?wange=0.
import {material as basis} from './lichtgesicht172.mjs'

// Die Konturen folgen Karos Kopfneigung im 512er Porträt. Beide Seiten
// bleiben getrennt. Auch der schwächere Übergang trifft nur die Haut.
const anker='      if(wiese172)hautfarbe*=1.+.21*lid172*schatten*nah;'
const wange=`
      if(wiese172 && rolle==3 && haut && nah>.001 && schatten>0.){
        vec2 atlas174=punkt*512.;
        // Links im Bild von der unteren Wange schräg zum Nasenflügel.
        vec2 l174=atlas174-vec2(184.,294.);
        vec2 links174=vec2(dot(l174,vec2(.84,-.54))/56.,
                           dot(l174,vec2(.54, .84))/25.);
        // Die Gegenseite ist perspektivisch schmaler und verläuft steiler.
        vec2 r174=atlas174-vec2(310.,326.);
        vec2 rechts174=vec2(dot(r174,vec2(.39,.92))/43.,
                            dot(r174,vec2(.92,-.39))/19.);
        vec2 flitter174=(punkt-vec2(.288,.434))/vec2(.11,.138);
        float lRand174=smoothstep(1.,1.25,dot(flitter174,flitter174))
                    *(1.-smoothstep(311.,322.,atlas174.y))
                    *(1.-smoothstep(216.,227.,atlas174.x));
        float rRand174=smoothstep(290.,302.,atlas174.x)
                    *(1.-smoothstep(320.,328.,atlas174.x));
        float zone174=max(lRand174*(1.-smoothstep(.10,1.,dot(links174,links174))),
                          rRand174*(1.-smoothstep(.10,1.,dot(rechts174,rechts174))));
        // Auch nahe dem Rand der Flitterfelder keine silbrigen Pixel tönen.
        float haut174=funkeln>0. ? 0. : zone174;
        hautfarbe=mix(hautfarbe,farbe,.16*haut174*schatten*nah);
      }`

export function material(shader){
  const aus=basis(shader)
  const q=new URLSearchParams(globalThis.location?.search)
  if(q.get('wange')==='0' || q.get('gesicht')==='0' || q.get('material')==='0')return aus
  const gl=aus.fragmentShader
  if(gl.indexOf(anker)<0 || gl.indexOf(anker)!==gl.lastIndexOf(anker))
    throw Error('B166 Wange, Lichtanschluss fehlt oder ist mehrdeutig')
  return {...aus,fragmentShader:gl.replace(anker,anker+wange)}
}
