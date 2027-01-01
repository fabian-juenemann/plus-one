// Zuschaltbarer Zuschnitt für den Mantel in Rombus und Berghall.
// Position, Stoffkennung und Zeichengruppe bleiben unter Kontrolle der
// vorhandenen Adapter. Die Maske für die Naht bleibt in Ruhekoordinaten.
import {leder179 as basis, montage179 as vorher, mantel179} from './leder181.mjs'
export {mantel179}

// Maße in Metern, auf einer Körperhälfte vor der Pose.
// x: Innenkante, Beginn und Ende des Kamms, Auslauf auf der Schulter.
// z: Ansatz, Scheitel, oberes Ende des Kragens.
// Hub nach außen und oben, zuletzt der Vorschub in Blickrichtung.
const alt=[.042,.069,.086,.145,1.472,1.516,1.518,1.55,.014,.019,.007]
const neu=[.044,.077,.096,.156,1.454,1.499,1.499,1.55,.019,.0235,.003]

function einmal(q,s,t){
  const i=q.indexOf(s)
  if(i<0||i!==q.lastIndexOf(s))throw Error('Kragen 187, Anschluss fehlt oder doppelt bei '+s)
  return q.slice(0,i)+t+q.slice(i+s.length)
}

function schnitt(werte){
  const [a,b,c,d,e,f,g,h,x,z,y]=werte.map(n=>String(n).replace(/^0\./,'.'))
  return [
    'smoothstep('+a+','+b+',x179)*(1.-smoothstep('+c+','+d+',x179))',
    'smoothstep('+e+','+f+',z179)*(1.-smoothstep('+g+','+h+',z179))',
    'seite179*'+x+'*stand179','pos179.z+='+z+'*stand179','pos179.y-='+y+'*stand179'
  ]
}

function ausstellen(s){
  const altText=schnitt(alt),neuText=schnitt(neu)
  let v=s.vertexShader
  for(let i=0;i<altText.length;i++)v=einmal(v,altText[i],neuText[i])
  return {...s,vertexShader:v}
}

export function leder179(shader){
  const s=basis(shader)
  const q=new URLSearchParams(globalThis.location?.search)
  return s!==shader&&q.get('kragen187')!=='0'&&q.get('leder181')!=='0'?ausstellen(s):s
}

export function montage179(q){
  return einmal(vorher(q),"from './leder181.mjs'","from './kragen187.mjs'")
}

// Synthetischer Kurztest. Als ungenutzter Export beim Bündeln entfernbar.
export function pruefe187(){
  const muss=(ok,was)=>{if(!ok)throw Error('Kragen 187, '+was)}
  const rolle={id:'platin',figur:'platin'}
  for(const id of ['rombus','berghall','kisskat','elise-indoor']){
    muss(mantel179({id},rolle)===(id==='rombus'||id==='berghall'),'Raumauswahl '+id)
    muss(!mantel179({id},{...rolle,figur:null}),'Gast ohne Rolle')
  }
  const eingang={vertexShader:' vec3 ort=rollen(q,position)+\n b166Ruhe=vec4(position,original ? uFigur : -1.);',
    fragmentShader:'  vec3 a=dFdx(n),b=dFdy(n);\n  vec3 saum=hi*.56+oben*max(n.y,0.)+seite*abs(n.x);'}
  const a=basis(eingang),b=ausstellen(a)
  muss(leder179(eingang).vertexShader===b.vertexShader,'Standard')
  muss(b.fragmentShader===a.fragmentShader,'Licht')
  const ohneZahl=q=>q.replace(/\d*\.\d+/g,'#')
  muss(ohneZahl(a.vertexShader)===ohneZahl(b.vertexShader),'Nur Maße ändern')
  muss(b.vertexShader.includes('aTon.w<-.5 && uFigur==10. && (aMaterial==0. || aMaterial==2.)'),'Mantelmaske')
  muss(montage179(' const shader=synthetisch\n   p.stoff=!p.figur').includes("from './kragen187.mjs'"),'Anschluss')
  const weich=(a,b,x)=>{
    const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
    return t*t*(3-2*t)
  }
  const profil=(x,z,[a,b,c,d,e,f,g,h])=>weich(a,b,x)*(1-weich(c,d,x))*weich(e,f,z)*(1-weich(g,h,z))
  const [dx,dz,dy]=neu.slice(8)
  let kleinster=Infinity,vorschub=0
  // Determinante der Abbildung (x,z) -> (x,z) + stand * (dx,dz).
  // Die y-Komponente wird nur verschoben und hängt nicht von y ab.
  const eps=.0001
  for(let i=40;i<=160;i++)for(let j=1450;j<=1550;j++){
    const x=i*.001,z=j*.001,k=profil(x,z,neu)
    const fx=(profil(x+eps,z,neu)-k)/eps,fz=(profil(x,z+eps,neu)-k)/eps
    kleinster=Math.min(kleinster,1+fx*dx+fz*dz)
    vorschub=Math.max(vorschub,dy*k-alt[10]*profil(x,z,alt))
    if(i<=44||i>=156||j<=1454||j>=1550)muss(k<1e-10,'Auslauf')
  }
  muss(kleinster>.19,'Lokaler Umschlag')
  muss(vorschub<.0017,'Vorschub')
  const probe=w=>w.slice(8).map(v=>+(1000*v*profil(.098,1.497,w)).toFixed(2))
  return {minimum:+kleinster.toFixed(3),mehrNachVornMm:+(1000*vorschub).toFixed(2),
    probeAltMm:probe(alt),probeNeuMm:probe(neu)}
}
