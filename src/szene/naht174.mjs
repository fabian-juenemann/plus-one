// Nur beim Laden. Der Hautrand ist mit dem Unterhemd vernäht.
// Das äußere T-Shirt liegt an beiden Schulterkappen teilweise darunter.
import {haargrund as basis} from './seidel172.mjs'

const fertig=new WeakSet()
function weich(t){
  return t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t)
}

export function naht174(m){
  if(m.meta.id!=='muetze'||fertig.has(m))return
  if(new URLSearchParams(globalThis.location?.search).get('naht')==='0')return
  let start=0,anzahl=0
  for(const [name,,n] of m.meta.teile){
    if(name==='hemd'){anzahl=n;break}
    start+=n
  }
  if(start!==11380||anzahl!==11049)throw Error('Unbekannter Ärmelschnitt bei muetze')
  const p=m.attribute.position.array,n=m.attribute.normal.array
  for(let i=3*start;i<3*(start+anzahl);i+=3){
    // Der Armansatz im ursprünglichen Rig verläuft bei x = ±226 mm.
    // Innen 10 mm gleichmäßig, bis 45 mm weich auslaufend.
    const d=Math.abs(Math.abs(p[i])-.226)
    if(d>=.045||p[i+2]<=1.430)continue
    const weg=.0028*weich((.045-d)/.035)*weich((p[i+2]-1.430)/.052)/32767
    p[i]+=weg*n[i]
    p[i+1]+=weg*n[i+1]
    p[i+2]+=weg*n[i+2]
  }
  fertig.add(m)
}

export function haargrund(m){
  const wert=basis(m)
  naht174(m)
  return wert
}

