// Einmal nach haargrund(m), vor dem Hochladen. Die vorhandenen Bänder
// und ihre geschlossene Unterlage folgen derselben räumlichen Verformung.
const aktiv=new URLSearchParams(globalThis.location?.search??'').get('lou177')!=='0'
const fertig=new WeakSet()

function weich(a,b,x){
  const u=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return u*u*(3-2*u)
}

// Modellkoordinaten in Millimetern. Zuerst Breite gewinnen, dann die
// äußeren Locken neben dem Ohr fallen lassen. Die Rückseite wird etwas
// früher erfasst als die Schläfen. Y und der eingezogene Saum bleiben fest.
function kontur(x,y,z){
  const hinten=weich(-5,60,y)
  const rand=weich(81-15*hinten,136-19*hinten,Math.abs(x))
  const breite=29*rand*weich(-135,-57,y)*(1-.9*weich(1545,1670,z))
  const aussen=Math.abs(x)+breite
  const frei=weich(86-12*hinten,153-13*hinten,aussen)
  const fall=44*frei*weich(-125,-35,y)*(1-weich(1505,1635,z))
  return [Math.sign(x)*aussen,z-fall]
}

function forme(p,n,i){
  const x=p[i]*1000,y=p[i+1]*1000,z=p[i+2]*1000
  const [X,Z]=kontur(x,y,z)
  if(X===x&&Z===z)return
  // Invers transponierte lokale Ableitung für die ursprünglichen geglätteten
  // Normalen. Der mittlere Einheitsvektor ist die unveränderte Zeile für Y.
  const h=.01
  const [a,b]=kontur(x+h,y,z),[c,d]=kontur(x,y+h,z),[e,f]=kontur(x,y,z+h)
  const xx=(a-X)/h,zx=(b-Z)/h,xy=(c-X)/h,zy=(d-Z)/h,xz=(e-X)/h,zz=(f-Z)/h
  const det=xx*zz-zx*xz
  const u=(zz*n[i]-zx*n[i+2])/det,w=(xx*n[i+2]-xz*n[i])/det
  const v=n[i+1]-xy*u-zy*w
  const skala=32767/Math.hypot(u,v,w)
  if(!(det>0&&Number.isFinite(skala)))throw Error('Lou 177, ungültige Haarfläche')
  p[i]=X*.001
  p[i+2]=Z*.001
  n[i]=Math.round(u*skala)
  n[i+1]=Math.round(v*skala)
  n[i+2]=Math.round(w*skala)
}

export function loufrisur177(m){
  if(!aktiv||m.meta.id!=='gold'||fertig.has(m))return
  let ab=0,grund,locken
  for(const [name,art,zahl] of m.meta.teile){
    if(art==='haar'&&name==='haargrund'&&zahl===577)grund=ab
    if(art==='haar'&&name==='spiralen'&&zahl===85*24)locken=ab
    ab+=zahl
  }
  const p=m.attribute.position.array,n=m.attribute.normal.array
  if(grund==null||locken!==grund+577||ab!==m.meta.n||
    !(p instanceof Float32Array)||!(n instanceof Int16Array)||p.length!==3*ab||n.length!==3*ab)
    throw Error('Lou 177, unbekanntes Haarnetz')
  for(let i=3*grund;i<3*(locken+85*24);i+=3)forme(p,n,i)
  fertig.add(m)
}
