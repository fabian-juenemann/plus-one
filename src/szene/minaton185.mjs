// Nach flaum179(m) beim Einlesen der v23-Modelle. Nur RGB im Haar von Mina.
const aktiv=new URLSearchParams(globalThis.location?.search).get('minaton185')!=='0'
const fertig=new WeakSet()
const weich=t=>t<=0?0:t>=1?1:t*t*(3-2*t)

function schatten(f,i,t){
  const k=4*i
  for(let c=k;c<k+3;c++)f[c]=Math.round(f[c]*(1-t))
}

export function minaton185(m){
  if(!aktiv||m.meta.id!=='pink'||fertig.has(m))return
  let grund,start,offset=0
  for(const [name,,n] of m.meta.teile){
    if(name==='haargrund'&&n===577)grund=offset
    if(name==='schnitt'&&n===76*24)start=offset
    offset+=n
  }
  if(grund==null||start!==grund+577||start+76*24>m.meta.n)
    throw Error('Mina 185, unerwarteter Haaraufbau')
  const p=m.attribute.position.array,f=m.attribute.aFarbe.array
  const pol=start-1,x=p[3*pol],y=p[3*pol+1],z=p[3*pol+2]

  // Nur die obere Haube zwischen den Büscheln. Am Pol geht die
  // Richtungsabhängigkeit gegen null. Ringe 7 bis 11 bleiben unberührt.
  schatten(f,pol,.105)
  for(let r=0;r<7;r++)for(let j=0;j<48;j++){
    const v=grund+48*r+j
    const front=weich((y-p[3*v+1]+.006)/.055)
    const deckung=1-weich((r-4)/3)
    const oben=1-weich((r+1)/4)
    schatten(f,v,deckung*(.105*oben+.125*(1-oben)*front))
  }

  // Nähe zum Wirbel oder zur Stirn anhand des Endes der ungeteilten
  // Bahn. Die tatsächlichen Spitzen, auch die Gabeln, bleiben erhalten.
  const radius=i=>Math.hypot(p[3*i]-x,p[3*i+1]-y,p[3*i+2]-z+.122)
  for(let i=0;i<76;i++){
    const band=start+24*i,ende=3*(band+22)
    const stirn=weich((y-p[ende+1]-.055)/.039)
    const wirbel=weich((p[ende+2]-z+.025)/.038)
    const anteil=Math.max(stirn,wirbel)
    if(!anteil)continue
    for(let r=2;r<=4;r++){
      const v=band+3*r
      // In die Haube geneigte Flanke stärker zurücknehmen.
      const kipp=weich(.5+(radius(v+2)-radius(v))/.006)
      const rand=anteil*(r===2 ? .165 : r===3 ? .15 : .11)
      schatten(f,v,rand*(.55+.45*kipp))
      schatten(f,v+2,rand*(1-.45*kipp))
      if(r===2)schatten(f,v+1,anteil*.075)
    }
  }
  fertig.add(m)
}
