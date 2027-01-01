// Nach haargrund(m) einmalig am fertig gebundenen Modell aufrufen.
// Der erste und zweite Querschnitt jeder Strähne bleiben unverändert.
const fertig=new WeakSet()
const weich=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const ton=(x,f)=>Math.max(0,Math.min(255,Math.round(x*f)))

// Der letzte eingezogene Ring liegt direkt an der Stirn. Die Haarfarbe
// läuft hier in den dunkleren Ansatz. Die geschlossene Fläche bleibt fest.
function ansatz(f,grund,vera){
  for(let ring=7;ring<12;ring++)for(let j=0;j<48;j++){
    const u=j*(2*Math.PI/48)
    const vorn=weich((Math.cos(u)+.25)/1.15)
    const anteil=weich((ring-6)/5)*(.48+.52*vorn)
    const schatten=(vera ? .19:.235)+.035*Math.sin(u*7)+.025*Math.cos(u*11)
    const i=4*(grund+ring*48+j)
    for(let k=0;k<3;k++)f[i+k]=ton(f[i+k],1.-anteil*schatten)
  }
}

function straehne(p,n,f,start,pol,i,vera){
  const ende=3*(start+22)
  const x=p[ende]-p[pol],y=p[ende+1]-p[pol+1],z=p[ende+2]-p[pol+2]
  const stirn=weich((-y-.037)/.046)
  const kurz=!vera && i>0 && i%3===0
  // Tiefe Schläfenpartien neben Veras Bügeln und die in der Ferne
  // sehr schmalen seitlichen Dreiecke bei Seidel behalten ihre Lage.
  const frei=vera?weich((z+.068)/.024):weich((z+.100)/.028)
  const phase=Math.sin(i*2.39+.41),tiefe=Math.cos(i*1.63+.79)
  const schwung=vera ? (.0048+.0018*phase)*stirn
                     : (.0045*phase+.0015*tiefe)*(.48+.52*stirn)
  const hub=vera ? (.0018+.0014*tiefe)*stirn
                 : kurz ? .0025+.002*phase : (.0048+.004*tiefe)*stirn
  const dicke=vera ? .39+.07*phase:.21+.055*phase
  // Eine breite Welle im weißen Haar. Nur die letzten Millimeter der
  // platinblonden Strähnen legen sich gemeinsam über die Stirn.
  for(let r=2;r<8;r++){
    const mitte=3*(start+3*r+1),t=(r-1)/6
    const auslauf=weich((t-.35)/.60)
    const bogen=vera?weich(t):t*t
    const welle=vera?0:.0023*Math.sin(i*.88)*Math.sin(t*Math.PI)*t
    const dx=frei*(schwung*bogen+welle)
    const dy=vera?dx*x/.108:welle*.6*frei
    const dz=frei*hub*bogen
    const breite=1.-dicke*auslauf*frei
    const a=p[mitte],b=p[mitte+1],c=p[mitte+2]
    const nx=n[mitte],ny=n[mitte+1],nz=n[mitte+2]
    const schattierung=(vera ? .98:.95)+phase*(vera ? .037:.07)
    const endeTon=1.-auslauf*(vera ? .125:.135+.05*tiefe)*(kurz ? .30:1.)
    for(let k=-1;k<=1;k++){
      const v=mitte+3*k,h=4*(start+3*r+1+k)
      p[v]=a+(p[v]-a)*breite+dx
      p[v+1]=b+(p[v+1]-b)*breite+dy
      p[v+2]=c+(p[v+2]-c)*breite+dz
      // Den scharfen Lichtwechsel von Flanke zu Grat mildern.
      if(k!==0){
        const m=(vera ? .33:.20)+.13*auslauf
        const u=(1.-m)*n[v]+m*nx,l=(1.-m)*n[v+1]+m*ny,w=(1.-m)*n[v+2]+m*nz
        const s=32767/Math.hypot(u,l,w)
        n[v]=Math.round(u*s)
        n[v+1]=Math.round(l*s)
        n[v+2]=Math.round(w*s)
      }
      const relief=k===0 ? (vera ? .925:.965) : (k===-1?1.105:1.034)
      const faktor=schattierung*endeTon*relief
      for(let j=0;j<3;j++)f[h+j]=ton(f[h+j],faktor)
    }
  }
}

export function kontur177(m){
  const vera=m.meta.id==='platin'
  if((!vera&&m.meta.id!=='blaumann')||fertig.has(m))return
  if(new URLSearchParams(globalThis.location?.search).get('kontur177')==='0')return
  let grund,start=0
  for(const [name,,zahl] of m.meta.teile){
    if(name==='haargrund'&&zahl===577)grund=start
    if(name==='schnitt'&&zahl===76*24)break
    start+=zahl
  }
  if(grund==null||start!==grund+577||start+76*24>m.meta.n)
    throw Error('Haaraufbau von '+m.meta.id+' hat sich geändert')
  const {position,normal,aFarbe}=m.attribute
  ansatz(aFarbe.array,grund,vera)
  for(let i=0;i<76;i++)
    straehne(position.array,normal.array,aFarbe.array,start+i*24,3*(start-1),i,vera)
  fertig.add(m)
}

