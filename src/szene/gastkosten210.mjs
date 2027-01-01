import {suchstand213} from "../einstellungen.js"
// Variante für die beiden bereits vorhandenen Fernprogramme. Der Adapter
// arbeitet erst nach Aufbau der jeweiligen ShaderMaterial-Instanzen, vor
// der ersten Bindung. Das Schattenmaterial wird hier nicht übergeben.
const anfang='#if FERN >= 2\n  // Die Richtung des Glanzes'
const ende='  strahl+=akzent*glanz*gerichtet*lack(n,v,l,rau*.62);'
const pruefung=`
  // 25 mm Brennweite auf 36 mm Sensorbreite. Ein 16-mm-Detail hat bei
  // 0,0035 bzw. 0,00525 m je Bildpunkt auf Sensormaß 3,17 bzw. 2,12 px.
  float raster210=meter*elisePixel.x;
  float sichtbar210=1.;
  if(!(metall||glas||auge) && raster210>.0035){
    float last210=spitze(summe)*spitze(glanz);
    sichtbar210=max(1.-smoothstep(.0035,.00525,raster210),
                    smoothstep(.00032,.00089,last210));
  }
  if(sichtbar210>0.){
`

function ferntext210(gl){
  const i=gl.indexOf(anfang),j=gl.indexOf(ende)
  if(i<0||j<=i||i!==gl.lastIndexOf(anfang)||j!==gl.lastIndexOf(ende)
    ||!gl.includes('vec3 summe=gesamt/6., vo=V.rgb, hi=H.rgb, seite=X.rgb;')
    ||!gl.includes('float meter=1./max(gl_FragCoord.w,1.e-5);')||gl.includes('sichtbar210'))
    throw Error('Gastkosten 210, Fernlicht nicht eindeutig')
  // Die einzige gekürzte Rechnung ist der gerichtete Glanz der Raumsonden.
  // Direktstrahler, Schatten, Nebenlicht, UV, Bodenkontakt und Dunst folgen
  // unverändert. Im Zweig gibt es keine Texturabfrage oder Ableitung.
  return gl.slice(0,i)+pruefung+gl.slice(i,j)+
    '  strahl+=akzent*glanz*gerichtet*lack(n,v,l,rau*.62)*sichtbar210;\n  }'+
    gl.slice(j+ende.length)
}

export function auswahl210(suche=suchstand213){
  const modus=new URLSearchParams(suche).get('gastkosten210')
  if(modus!=='1'&&modus!=='vier')return null
  const quellen=new Map()
  function quelle(gl){
    if(modus==='vier')return gl
    if(!quellen.has(gl))quellen.set(gl,ferntext210(gl))
    return quellen.get(gl)
  }
  return (weich,ganz)=>{
    const fern=weich.defines?.FERN
    if(fern!==1&&fern!==2)return
    if(ganz.defines?.FERN!==fern)throw Error('Gastkosten 210, verschiedene Fernstufen')
    const a=quelle(weich.fragmentShader),b=quelle(ganz.fragmentShader)
    // Auflösung der Sonden wie in FERN 2. Die RGB-Summe aller sechs
    // Richtungen steckt bereits in den drei Alpha-Kanälen O, V und H.
    // Es gibt keinen zusätzlichen Define und keine neue Materialinstanz.
    weich.defines.FERN=2
    ganz.defines.FERN=2
    weich.fragmentShader=a
    ganz.fragmentShader=b
  }
}

// Letzte Anpassung des Publikums in Probe 208, nach stoff207 und fuelle207.
export function gastkosten210(q){
  if(q.includes("from './gastkosten210.mjs'"))return q
  const anlage=' function zuordnen(p,i){'
  const mesh='   g.mesh=new T.Mesh(geo,g.weich)'
  if(q.split(anlage).length!==2||q.split(mesh).length!==2
    ||q.indexOf(anlage)>q.indexOf(mesh)||!q.includes('g.ganz=new T.ShaderMaterial('))
    throw Error('Gastkosten 210, Publikumsanschluss fehlt oder ist doppelt')
  return "import {auswahl210} from './gastkosten210.mjs'\n"+
    q.replace(anlage,' const fernwahl210=auswahl210()\n'+anlage)
     .replace(mesh,'   if(fern)fernwahl210?.(g.weich,g.ganz)\n'+mesh)
}

