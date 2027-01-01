// Einmal nach dem Lesen der Körperattribute, vor der Variante für Vera.
// Alle Modelle und alle Stufen benutzen weiterhin dieselben Rig-Punkte.
const fertig=new WeakMap()
const begrenze=x=>Math.max(0,Math.min(1,x))
const weich=x=>{x=begrenze(x);return x*x*(3-2*x)}
const zweiPi=2*Math.PI

function bereich(meta,teil){
  let a=0
  for(const [name,,n] of meta.teile){
    if(name===teil)return [a,n]
    a+=n
  }
  return null
}

// Der Haargrund hat 48 Winkel, zwölf Ringe und einen Pol.
// Das ursprüngliche Ende liegt knapp innerhalb der Kopfhaut. Ein Punkt
// gehört nur dann zur Unterlage, wenn er tatsächlich hinter dem Ansatz
// der zugehörigen Frisur liegt. Ohrmuscheln stehen radial weiter außen.
function unterlegen(m,anfang){
  const [haut,n]=bereich(m.meta,'haut')
  const a=m.attribute,p=a.position.array,k=a.aKnochen.array,w=a.aGewicht.array
  const farbe=a.aFarbe.array,art=a.aMaterial.array
  const pol=anfang+576,cx=p[3*pol],cy=p[3*pol+1]
  const seidel=m.meta.id==='blaumann'
  let anzahl=0
  for(let i=haut;i<haut+n;i++){
    const j=i*4
    if(art[i]!==0||k[j]!==m.meta.kopf||w[j]<140||farbe[j+3]!==0)continue
    const x=p[3*i]-cx,y=p[3*i+1]-cy,z=p[3*i+2]
    const phi=(Math.atan2(x,-y)/zweiPi+1)%1*48
    const ring=Math.floor(phi),l=anfang+ring,r=anfang+(ring+1)%48
    const f=phi-ring,g=1-f
    const randz=p[3*(l+528)+2]*g+p[3*(r+528)+2]*f
    const hoehe=z-randz
    const winkel=Math.min(phi,48-phi)
    const seite=weich((winkel-7)/3)*weich((16-winkel)/3)
    const grenze=.003+.005*seite+.005*weich((8-winkel)/3)
    if(hoehe<=grenze)continue
    // Der nächste Punkt auf der Unterlage bestimmt die echte Ansatzfarbe
    // dieser Stelle. Die darüberliegenden einzelnen Strähnen bleiben frei.
    let gleich=pol,abstand=(z-p[3*pol+2])**2+x*x+y*y
    for(let row=0;row<12;row++){
      const v=(f<.5?l:r)+48*row
      const d=(p[3*v]-p[3*i])**2+(p[3*v+1]-p[3*i+1])**2+(p[3*v+2]-z)**2
      if(d<abstand){abstand=d;gleich=v}
    }
    if(seite>.25&&hoehe<.038){
      const vx=p[3*gleich]-cx,vy=p[3*gleich+1]-cy
      if(Math.hypot(x,y)>Math.hypot(vx,vy)+.003)continue
    }
    // Seidels heller, dünner Ansatz bleibt an der Stirn offen. Seine
    // Kopfhaut scheint auch am Scheitel durch das kurze Haar.
    if(seidel&&winkel<7.5)continue
    const deckung=weich((hoehe-grenze)/.009)
    let anteil=.84+.16*deckung
    if(seidel)anteil*=.57+.20*weich((winkel-8)/8)
    for(let c=0;c<3;c++){
      const grund=farbe[j+c],wurzel=farbe[4*gleich+c]
      farbe[j+c]=Math.round(Math.sqrt((1-anteil)*grund*grund+anteil*wurzel*wurzel))
    }
    // Dieselbe Rolle und dasselbe Haarmaterial wie auf der Unterlage.
    // So wirkt die Zweitbesetzung auch bei abweichender Haarfarbe einheitlich.
    art[i]=4
    anzahl++
  }
  return anzahl
}

// Regelmäßige Winkel halten am Hinterkopf die Rundung. Der letzte Ring
// läuft wie im Ausgangsnetz ein kleines Stück in die Kopfhaut zurück.
function haube(start,hut,kurz){
  const spalten=hut?96:48,schritt=spalten/24
  // Bei sehr kurzem Haar deckt ein weiterer Ring den Übergang zum Nacken.
  const reihen=hut?[1,3,5,8,11,13,16]:kurz?[1,3,5,7,9,11]:[1,3,5,7,11]
  const pol=start+(hut?1632:576)
  const ix=[]
  for(let j=0;j<spalten;j+=schritt){
    const l=start+j,r=start+(j+schritt)%spalten
    const oben=spalten*reihen[0]
    ix.push(pol,l+oben,r+oben)
    for(let k=1;k<reihen.length;k++){
      const u=spalten*reihen[k-1],v=spalten*reihen[k]
      ix.push(l+u,l+v,r+u,r+u,l+v,r+v)
    }
  }
  return ix
}

function verdichten(attr,start,ende,neu){
  const a=attr.array
  let anfang=-1,schluss=-1
  for(let i=0;i<a.length;i+=3){
    if(a[i]>=start&&a[i]<ende){
      if(anfang<0)anfang=i
      if(schluss>=0&&schluss!==i)throw Error('Geteilte Haarunterlage')
      schluss=i+3
    }
  }
  if(anfang<0||schluss-anfang>=neu.length)return 0
  const z=new a.constructor(a.length+neu.length-(schluss-anfang))
  z.set(a.subarray(0,anfang))
  z.set(neu,anfang)
  z.set(a.subarray(schluss),anfang+neu.length)
  attr.array=z
  attr.count=z.length
  return (z.length-a.length)/3
}

export function haargrund(m){
  if(fertig.has(m))return fertig.get(m)
  const hut=m.meta.id==='muetze'
  const teil=bereich(m.meta,hut?'strickmuetze':'haargrund')
  if(!teil||teil[1]!== (hut?1633:577))throw Error('Unbekannter Haaransatz '+m.meta.id)
  const [start,n]=teil
  const punkte=hut?0:unterlegen(m,start)
  const kurz=['platin','grosser','glanz','kette','tinte'].includes(m.meta.id)
  const neu=haube(start,hut,kurz)
  const mehr=Array(9).fill(0)
  // Nahstufen und Schattensilhouette unverändert. Nur der zu grob
  // reduzierte Anteil des Haargrundes in den anderen Stufen wird ersetzt.
  for(let s=2;s<=7;s++)mehr[s]=verdichten(m.indizes[s],start,start+n,neu)
  const ergebnis={punkte,mehr}
  fertig.set(m,ergebnis)
  return ergebnis
}
