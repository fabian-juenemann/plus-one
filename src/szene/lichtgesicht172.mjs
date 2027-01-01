// Gezielte Variante für die drei Nahfiguren auf der Wiese.
// ?gesicht=0 reicht die Ausgabe von stoff170 unverändert weiter.
import {material as basis} from './stoff170.mjs'

const silberAlt=`        maske=max(maske,b166Fleck(vec2(.510,.614),vec2(.030,.027)));
        funkeln=maske*smoothstep(.10,.345,hautfarbe.b)*(.54+.46*feine);
        hautfarbe+=funkeln*vec3(.075,.088,.106);`

const flitter=`        if(wiese172 && haut){
          // glanz.png enthält bereits viele Silberpunkte. Wenn sie im Mip
          // verschmelzen, führt ihr kühler Farbanteil zurück zur Wangenfarbe.
          // Augenweiß und Septum liegen außerhalb der Korrektur.
          float kuehl172=max(0.,hautfarbe.b-.43*hautfarbe.r);
          float silber172=kuehl172/(.016+kuehl172);
          float wange172=maske*(1.-lid172)*silber172;
          vec3 grund172=mix(farbe,min(farbe*1.35,hautfarbe),.36);
          hautfarbe=mix(hautfarbe,grund172,wange172*(.81-.15*feine)*nah);
          float ring172=b166Fleck(vec2(.510,.614),vec2(.030,.027))
            *smoothstep(.10,.345,foto.b)*(.54+.46*feine);
          funkeln=ring172+.23*wange172*feine*smoothstep(.17,.43,foto.b);
          hautfarbe+=ring172*vec3(.075,.088,.106);
        }else{
${silberAlt}
        }`

const blick=`  // Profil aus pultschein.mjs und barn/raum.json. Auch beim zweiten
  // Besuch derselben Wiese. Statisten und andere Räume bleiben ausgenommen.
  bool wiese172=abs(b166Raum.y-.60)<.01 && abs(b166Raum.z-.25)<.01
                && (rolle==3 || rolle==9 || rolle==0);
  float lid172=0.;
  float trikot172=0.;`

const lid=`    if(wiese172 && (haut || auge)){
      // Die Haltung der Augen im jeweiligen Atlas folgt der Kopfneigung
      // im Porträt. Keine Veränderung der Pupillen oder des UV-Verlaufs.
      vec2 links172=rolle==3 ? vec2(.399,.394)
                   :(rolle==9 ? vec2(.375,.459):vec2(.409,.421));
      vec2 rechts172=rolle==3 ? vec2(.654,.481)
                    :(rolle==9 ? vec2(.576,.431):vec2(.617,.430));
      vec2 radius172=vec2(.094,.052);
      lid172=max(b166Fleck(links172,radius172),b166Fleck(rechts172,radius172));
    }`

const gewebe=`      vec2 stoff=vec2(ox.x+.38*ox.y,oy.x+.38*oy.y);
      float dicht=breite*teilung;
      if(wiese172){
        // Die echte projizierte Breite der schräg verlaufenden Rippe
        // enthält auch den Zug zum oberen Saum. Die Frequenz bleibt gleich.
        vec3 zug172=vec3(.13*(ort.z-1.23),0.,.13*ort.x);
        stoff+=vec2(dot(ox,zug172),dot(oy,zug172));
        dicht=length(stoff)*teilung;
        trikot172=nah;
      }
      float rippe=b166Rippe(phase,dicht)*(1.+.18*trikot172);`

const himmel=`  if(wiese172 && (haut || auge || trikot172>0.)){
    // Der offene obere Halbraum wirkt unter der Braue etwas breiter.
    // Nur den diffusen Fehlbetrag der zugewandten Fläche übernehmen.
    // Die Obergrenze hängt vom Messwert aller sechs Richtungen ab.
    vec3 offen172=.56*ob+.22*vo+.11*(li+re);
    vec3 streu172=min(max(offen172-weich,vec3(0.)),1.18*summe);
    float kopf172=auge ? 1. : clamp(vFoto,0.,1.);
    float anteil172=art==2 ? .14*trikot172
      : nah*kopf172*(.21+.19*lid172);
    strahl+=ton*streu172*anteil172;
  }`

export function material(shader){
  const aus=basis(shader)
  if(aus.fragmentShader===shader.fragmentShader ||
     new URLSearchParams(globalThis.location?.search).get('gesicht')==='0')return aus
  let gl=aus.fragmentShader
  function ersetze(alt,neu){
    const i=gl.indexOf(alt)
    if(i<0 || gl.lastIndexOf(alt)!==i)
      throw Error('B166 Lichtanschluss fehlt oder ist mehrdeutig bei '+alt.trim().slice(0,40))
    gl=gl.slice(0,i)+neu+gl.slice(i+alt.length)
  }
  const nah='  float nah=1.-smoothstep(3.2,6.8,meter);'
  const farbe='    vec3 hautfarbe=foto.rgb;'
  const schatten='      hautfarbe*=1.+.05*schatten*nah;'
  const reflex='    strahl+=vo*(form*(auge ? .063:.017)*(1.-fern)*b166Raum.y);'
  ersetze(nah,nah+'\n'+blick)
  ersetze(farbe,farbe+'\n'+lid)
  ersetze(silberAlt,flitter)
  ersetze(schatten,schatten+`
      if(wiese172)hautfarbe*=1.+.21*lid172*schatten*nah;`)
  ersetze('    kraft=.14;','    kraft=wiese172 ? mix(.14,.091,nah) : .14;')
  ersetze(`      float dicht=breite*teilung;
      float rippe=b166Rippe(phase,dicht);
      vec2 stoff=vec2(ox.x+.38*ox.y,oy.x+.38*oy.y);`,gewebe)
  ersetze(reflex+'\n  }',`    if(wiese172 && auge)form*=1.-.39*nah;
${reflex}
  }
${himmel}`)
  return {...aus,fragmentShader:gl}
}

