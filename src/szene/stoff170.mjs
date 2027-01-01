// Optionaler Vergleich zu materialfinal.mjs. Nur Veras vorhandene
// Stofffläche im KissKat, mit unverändertem Schnitt und derselben Beleuchtung.
import {material as basis} from './materialfinal.mjs'

const anfang='      // Schwarzes Rautennetz über einem geschlossenen Bandeau.'
const ende='    }else if(rolle==10){'

const stoff=`      // Beide Fadenrichtungen haben unter Perspektive verschiedene
      // Pixelbreiten. ox und oy sind die Ableitungen der Ruhepose vor
      // der Verzweigung nach Material. Das Muster sitzt fest auf dem Rig.
      vec2 uv170=vec2(quer*68.)+ort.z*vec2(51.,-51.);
      vec2 gx170=vec2((ox.x+.38*ox.y)*68.)+ox.z*vec2(51.,-51.);
      vec2 gy170=vec2((oy.x+.38*oy.y)*68.)+oy.z*vec2(51.,-51.);
      vec2 span170=clamp(sqrt(gx170*gx170+gy170*gy170),.001,1.);
      // Flächenanteil eines Fadens im Pixel. Die Stammfunktion enthält
      // jede volle Periode und das Teilstück der angebrochenen Periode.
      // Bei einem Pixel pro Periode ist der Anteil unabhängig von der Phase.
      const float garn170=.222;
      vec2 pos170=fract(uv170+.5)+.5*garn170;
      vec2 hi170=pos170+.5*span170, lo170=pos170-.5*span170;
      vec2 deck170=((floor(hi170)-floor(lo170))*garn170
        +min(fract(hi170),vec2(garn170))-min(fract(lo170),vec2(garn170)))/span170;
      // Am Rand der Auflösung auch beim Schwenken keine Schwebung.
      deck170=mix(deck170,vec2(garn170),smoothstep(vec2(.36),vec2(.69),span170));
      float masche=(1.-deck170.x)*(1.-deck170.y);
      // Blickdichter warmer Grund unter dem schwarzen Garn. Breite und
      // Höhe des Bandeaus entsprechen dem bestehenden Kostüm. Kein Eigenlicht.
      float kante170=max(.003,.55*stufe.z);
      float band=1.-smoothstep(.0855-kante170,.0855+kante170,abs(ort.z-1.31309));
      vec3 grund=mix(vec3(.155,.103,.086),farbe*1.29,band);
      farbe=mix(farbe*.41,grund,masche);
      kraft=.018;
`

export function material(shader){
  const aus=basis(shader)
  if(aus.fragmentShader===shader.fragmentShader ||
      new URLSearchParams(globalThis.location?.search).get('stoff')==='0')return aus
  const gl=aus.fragmentShader
  const i=gl.indexOf(anfang),j=gl.indexOf(ende,i)
  if(i<0 || j<=i || gl.lastIndexOf(anfang)!==i || gl.lastIndexOf(ende)!==j)
    throw Error('B166 Stoffanschluss für Vera fehlt oder ist mehrdeutig')
  return {...aus,fragmentShader:gl.slice(0,i)+stoff+gl.slice(j)}
}

