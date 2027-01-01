// Nach haarkamm189(m) und vor dem ersten Upload. Nur Gabeln des Nahnetzes.
// Band, Randpaar, alte Mitte der Spitze relativ zum Pol, Versatz und
// zusätzlicher seitlicher Schwung auf halber Strecke. Alle Maße in mm.
const pony=[
  [17,0, [-63,-101, -89], [ 3,-1,-20], -1],
  [17,2, [-49,-108,-101], [-5, 0,  8], -3],
  [21,0, [-38,-116,-112], [ 8, 1, -8], -2],
  [21,2, [-23,-118,-103], [ 6, 0, 11], -1],
  [ 0,0, [ -1,-118,-112], [ 7, 0,-11], -4],
  [ 0,2, [ 13,-118, -94], [ 3, 0, -6], -3],
  [ 1,0, [ 23,-114, -65], [ 6,-1,-17], -3],
  [ 1,2, [ 32,-114, -59], [11, 0, -3], -1],
  [64,0, [ 41,-112,-105], [ 0, 1, 15], -3],
  [64,2, [ 48,-112, -94], [ 8, 3,-16],  2]
]
const fertig=new WeakSet()

function versetzen(p,index,delta,schwung,ende){
  const n=3*index
  for(let k=0;k<3;k++){
    const weg=ende ? delta[k] : .55*delta[k]+(k===0 ? .86*schwung : 0)
    // Den Querschnitt von beiden Seiten gleichmäßig verjüngen.
    const schmal=(p[n+k+3]-p[n+k])*.5*(ende ? .17 : .05)
    p[n+k]+=weg*.001+schmal
    p[n+k+3]+=weg*.001-schmal
  }
}

export function minastraehne197(m){
  if(m.meta.id!=='pink'||fertig.has(m))return
  const q=new URLSearchParams(globalThis.location?.search)
  if(q.get('minastraehne197')!=='1'||['mina177','flaum179','flaum181'].some(k=>q.get(k)==='0'))return
  const {meta,attribute:{position}}=m
  // Die ursprünglichen Bahnen werden auch von den Fernstufen genutzt.
  // Nur die zwölf angehängten Punkte pro Band gehören den Nahgabeln.
  if(position.count!==meta.n+76*12||position.itemSize!==3)return
  let anfang=0,pol
  for(const [name,,n] of meta.teile){
    if(name==='haargrund'&&n===577)pol=anfang+576
    if(name==='schnitt'&&n===1824)break
    anfang+=n
  }
  if(pol==null||anfang!==pol+1||anfang+1824>meta.n)return
  const p=position.array
  // Vor dem ersten Schreibzugriff alle zehn vorhandenen Gabelenden prüfen.
  // Bei anderer Aufteilung oder Frisur bleibt der gesamte Schnitt erhalten.
  for(const [i,s,vor] of pony){
    const j=3*(meta.n+12*i+s+8)
    for(let k=0;k<3;k++){
      const mm=((p[j+k]+p[j+k+3])*.5-p[3*pol+k])*1000
      if(!(Math.abs(mm-vor[k])<.75))return
    }
  }
  for(const [i,s,,delta,schwung] of pony){
    const j=meta.n+12*i+s
    versetzen(p,j+4,delta,schwung,false)
    versetzen(p,j+8,delta,schwung,true)
  }
  fertig.add(m)
}
