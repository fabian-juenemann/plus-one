// Farbauftrag an Minas vorhandenen Büscheln vor dem ersten GPU-Upload.
// Der Einzelaufruf setzt den Aufbau aus seidel172 / wirbel172 voraus.
import {haargrund as basis} from './seidel172.mjs'

const fertig=new WeakSet()
const aktiv=new URLSearchParams(globalThis.location?.search).get('haarlicht')!=='0'
const byte=x=>Math.max(0,Math.min(255,Math.round(x)))

// Die dunkle Unterlage schaut zwischen den Einzelsträhnen hervor.
// Breite, mit dem Wirbel wandernde Farbstufen laufen am Pol zusammen.
function ansatz(f,grund){
  for(let i=0;i<=576;i++){
    const j=i===576?0:1+Math.floor(i/48)
    const a=2*Math.PI*(i%48)/48+.022*j
    const struktur=Math.min(j/4,1)*(.055*Math.sin(a*7)+.035*Math.sin(a*13+.7))
    const deckung=.73+.18*Math.min(j/7,1)+struktur
    const k=4*(grund+i)
    f[k]=byte(f[k]*deckung)
    f[k+1]=byte(f[k+1]*.90)
    f[k+2]=byte(f[k+2]*(.80+.012*j+struktur))
  }
}

function straehne(p,n,f,start,pol,i){
  // Lage und Breite der helleren Zone variieren pro Büschel. Bei einer
  // Drehung der Figur bleiben sie an den gleichen Längskanten des Netzes.
  const ton=(i*17%29)/28, warm=(i*31%19)/18
  const scheitel=3.1+2.9*((i*13%23)/22)
  const seite=i%5<2?-1:1
  const spitze=3*(start+22)
  const kurz=p[spitze+2]-p[3*pol+2]>-.055
  for(let j=0;j<8;j++){
    const t=j/7,mittig=3*(start+3*j+1)
    const u=p[mittig]-p[3*pol],v=p[mittig+1]-p[3*pol+1],w=p[mittig+2]-p[3*pol+2]+.122
    const radial=32767/Math.hypot(u,v,w)
    const nx=n[mittig],ny=n[mittig+1],nz=n[mittig+2]
    const bogen=Math.max(0,1-((j-scheitel)/2.9)**2)
    const farbig=Math.min(1,j/3)
    const saum=seite*(.68+1.6*(t-.5))
    const tiefe=.81+.14*ton+.085*farbig+(kurz ? .025 : 0)
    for(let k=0;k<3;k++){
      const index=start+3*j+k,h=4*index,a=3*index
      // Weinrote Täler und je eine wärmere Kante, die zur Spitze
      // ausläuft. Das Original bestimmt weiterhin Farbton und Ansatz.
      const kante=k===1 ? 1 : .845+.095*(k-1)*saum
      const licht=farbig*bogen*(k===1 ? .92 : .27+.22*(k-1)*saum)
      const pigment=tiefe*kante
      const rot=f[h]*pigment+licht*13
      // Das hellste Pink weich begrenzen. Auch benachbarte stark
      // gefärbte Kanten behalten so einen Helligkeitsunterschied.
      f[h]=byte(rot<=235 ? rot : 235+20*(rot-235)/(rot-215))
      f[h+1]=byte(f[h+1]*(.80+.18*warm+.10*ton)+licht*(13+25*warm))
      f[h+2]=byte(f[h+2]*(.16+.86*pigment-.065*warm)+licht*(15-8*warm))

      // Die glänzende Kante soll beim Schwenken nicht von einem
      // harten Knick zum nächsten springen. Den Querknick mildern,
      // die bestehende Richtung der einzelnen Strähnen beibehalten.
      const anteil=k===1 ? .10 : .19
      const x=.71*n[a]+.29*nx+anteil*u*radial
      const y=.71*n[a+1]+.29*ny+anteil*v*radial
      const z=.71*n[a+2]+.29*nz+anteil*w*radial
      const skala=32767/Math.hypot(x,y,z)
      n[a]=Math.round(x*skala)
      n[a+1]=Math.round(y*skala)
      n[a+2]=Math.round(z*skala)
    }
  }
}

export function haarlicht174(m){
  if(m.meta.id!=='pink'||!aktiv||fertig.has(m))return
  let grund,start=0
  for(const [name,,zahl] of m.meta.teile){
    if(name==='haargrund'&&zahl===577)grund=start
    if(name==='schnitt'&&zahl===76*24)break
    start+=zahl
  }
  if(grund==null||start!==grund+577||start+76*24>m.meta.n)
    throw Error('Minas Haaraufbau hat sich geändert')
  const {position,normal,aFarbe}=m.attribute
  ansatz(aFarbe.array,grund)
  for(let i=0;i<76;i++)straehne(position.array,normal.array,aFarbe.array,start+i*24,start-1,i)
  fertig.add(m)
}

export function haargrund(m){
  const ergebnis=basis(m)
  haarlicht174(m)
  return ergebnis
}
