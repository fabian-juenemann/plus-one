// Nach haargrund(m), vor dem ersten Upload. Ausschließlich Minas Schnitt.
// Die beiden ersten Querschnitte jedes Büschels und der Haargrund bleiben fest.
const fertig=new WeakSet()
const aktiv=new URLSearchParams(globalThis.location?.search).get('mina177')!=='0'

// Pro Band aus wirbel172.mjs: Nummer im Netz, bisherige und neue Spitzenlage
// in Millimetern zum Pol, dann Biegung auf dem Weg dorthin. Die Kamera
// schaut auf die negative Y-Seite. Kürzere Haare neben längerem Pony zeigen
// die Stirn. Die äußeren Strähnen heben sich seitlich aus den Schläfen.
const schnitt=[
  // Von der Mitte zur rechten Bildseite
  [ 0, [ -1,-110, -91], [  6,-116,-109], [ -1, 0, 0]],
  [ 1, [ 12,-109, -79], [ 27,-113, -64], [  2,-2, 0]],
  [64, [ 28,-109, -96], [ 43,-111,-103], [ -5,-3, 0]],
  [ 7, [ 49, -99, -76], [ 59, -98, -65], [  1, 0, 0]],
  [ 5, [ 55, -94, -89], [ 71, -91,-103], [  0,-4, 0]],
  [59, [ 67, -84, -73], [ 83, -82, -64], [ -5, 0, 1]],
  [ 8, [ 73, -81, -98], [ 86, -80,-113], [  6,-1, 0]],
  [10, [ 89, -66, -79], [111, -63, -69], [ -3, 0, 0]],
  [ 9, [ 98, -56, -98], [113, -58,-108], [  4,-1, 0]],
  [13, [101, -51,-116], [108, -52,-128], [  6,-1, 0]],
  [14, [119, -40, -76], [133, -38, -66], [  0, 0,-3]],
  [19, [108, -35,-136], [107, -37,-146], [  3,-1, 1]],
  [51, [125, -13,-107], [139, -13,-103], [ -2, 0, 0]],
  [33, [118,   7, -85], [136,   7, -78], [  1, 0,-3]],
  // Linke Seite, das längere Büschel hinter der Ohrkante lassen
  [55, [-130,-12, -85], [-144,-11, -74], [  0, 0,-1]],
  [16, [-108,-27,-135], [-111,-29,-146], [ -4,-1, 0]],
  [58, [-120,-40,-107], [-139,-38,-113], [  1, 0, 1]],
  [ 2, [-128,-24, -58], [-138,-26, -48], [  1, 0,-1]],
  [61, [ -98,-40,-126], [-119,-41,-135], [ -2,-1, 0]],
  [62, [-109,-50, -88], [-127,-51, -81], [  2, 0,-2]],
  [63, [ -83,-73,-105], [-101,-70,-113], [ -1, 0, 0]],
  [73, [ -87,-74, -82], [-106,-68, -76], [  0, 0,-3]],
  [65, [ -68,-87,-101], [ -84,-82,-120], [ -4,-1, 1]],
  [68, [ -58,-91, -78], [ -76,-89, -76], [  1,-1, 0]],
  [17, [ -42,-103,-95], [ -55,-103,-99], [ -8, 0, 2]],
  [71, [ -44,-101,-66], [ -57,-100,-55], [ -1, 0, 0]],
  [21, [ -20,-111,-90], [ -31,-115,-113], [  2,-1, 1]],
  [74, [  -9,-114,-69], [ -24,-111,-60], [ -3,-2, 0]],
  // Die oberste Lage reicht an beiden Seiten in den äußeren Umriss
  [56, [ -98,-58, -36], [-117,-58, -33], [ -2, 0, 0]],
  [24, [  97,-44, -28], [ 113,-44, -25], [  0, 0,-2]],
  [27, [-114,-42, -23], [-126,-41, -11], [ -1, 0,-2]],
  [30, [ 113,-19, -44], [ 129,-20, -40], [  2, 0,-3]]
]

const minus=(a,b)=>a.map((v,i)=>v-b[i])
const kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const einheit=v=>{const h=Math.hypot(...v);return v.map(x=>x/h)}
const lies=(v,i)=>[v[3*i],v[3*i+1],v[3*i+2]]
function richtung(weg,j){
  return einheit(minus(weg[Math.min(7,j+1)],weg[j-1]))
}

// Kleinste Drehung zwischen alter und neuer Tangente. Der Querschnitt dreht
// sich als Ganzes mit seinen bereits von haarlicht174 geformten Normalen.
function drehen(a,b){
  const k=kreuz(a,b), d=1+a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  return v=>{
    const u=kreuz(k,v), w=kreuz(k,u)
    return v.map((x,i)=>x+u[i]+w[i]/d)
  }
}

function biegen(p,n,start,delta,bogen){
  const alt=Array.from({length:8},(_,j)=>lies(p,start+3*j+1))
  const neu=alt.map((ort,j)=>{
    const t=Math.max(0,(j-1)/6)
    return ort.map((v,i)=>v+.001*t*t*((2.35-1.35*t)*delta[i]+6.75*(1-t)*bogen[i]))
  })
  for(let j=2;j<8;j++){
    const dreh=drehen(richtung(alt,j),richtung(neu,j))
    for(let k=0;k<3;k++){
      const index=start+3*j+k
      const ort=dreh(minus(lies(p,index),alt[j]))
      const normal=einheit(dreh(lies(n,index)))
      for(let f=0;f<3;f++){
        p[3*index+f]=neu[j][f]+ort[f]
        n[3*index+f]=Math.round(32767*normal[f])
      }
    }
  }
}

export function minafrisur177(m){
  if(!aktiv || m.meta.id!=='pink' || fertig.has(m))return
  let grund,start=0
  for(const [name,,zahl] of m.meta.teile){
    if(name==='haargrund'&&zahl===577)grund=start
    if(name==='schnitt'&&zahl===1824)break
    start+=zahl
  }
  if(grund==null||start!==grund+577||start+1824>m.meta.n)
    throw Error('Mina 177, Haaraufbau hat sich geändert')
  const p=m.attribute.position.array,n=m.attribute.normal.array,pol=lies(p,start-1)
  for(const [i,vor] of schnitt){
    const spitze=minus(lies(p,start+24*i+22),pol)
    if(!spitze.every((v,k)=>Math.abs(1000*v-vor[k])<.9))
      throw Error('Mina 177 benötigt die vorhandene Frisur an Band '+i)
  }
  for(const [i,vor,nach,bogen] of schnitt)
    biegen(p,n,start+24*i,minus(nach,vor),bogen)
  fertig.add(m)
}
