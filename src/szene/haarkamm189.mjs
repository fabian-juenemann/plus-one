// Nach spitzen187(m) beim Laden von pink. Die Aufhellung ist eine
// Änderung des Pigments entlang der Faser, unabhängig von Kamera und Licht.
const aktiv=new URLSearchParams(globalThis.location?.search).get('haarkamm189')!=='0'
const fertig=new WeakSet()
const weich=t=>t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t)
const ton=(wert,grenze)=>Math.round(wert<=grenze ? wert :
  grenze+(wert-grenze)/(1+(wert-grenze)/18))

export function haarkamm189(m){
  if(!aktiv||m.meta.id!=='pink'||fertig.has(m))return
  const {meta,attribute:{position,aFarbe}}=m
  let grund,start,offset=0
  for(const [name,,n] of meta.teile){
    if(name==='haargrund'&&n===577)grund=offset
    if(name==='schnitt'&&n===1824)start=offset
    offset+=n
  }
  const geteilt=position.count===meta.n+76*12
  if(grund==null||start!==grund+577||start+1824>meta.n||
     (!geteilt&&position.count!==meta.n)||aFarbe.count!==position.count)
    throw Error('Mina 189, unerwartete Haaraufteilung')
  const p=position.array,f=aFarbe.array
  const pol=3*(start-1),x=p[pol],y=p[pol+1],z=p[pol+2]

  // Der Ansatz liegt etwas links vom Pol. Auf dem Weg nach vorn
  // wird das V schmaler und endet vor dem Saum an der Stirn.
  function wurzel(v){
    const u=p[3*v]-x,d=y-p[3*v+1],h=p[3*v+2]-z
    const t=weich((d-.025)/.064)
    const abstand=Math.abs(u+.007-.004*t)
    const breite=.031-.025*t
    return weich((breite+.008-abstand)/.022)*weich((d+.015)/.038)*
      weich((.095-d)/.023)*weich((.032-h)/.021)
  }

  // Werte im Farbkanal vor der bestehenden Umrechnung in lineares Licht.
  // Nur relative Unterschiede. Helle Fasern bleiben rosa und der dunkle
  // Grund behält einen kleinen blauen Anteil.
  function faerbe(v,stufe,faser,anteil){
    if(anteil<=0)return
    const b=4*v
    const schatten=1-.245*wurzel(v)
    const pigment=schatten*(1+stufe)
    const gewicht=t=>1+anteil*(t-1)
    f[b]=ton(f[b]*gewicht(pigment*(1+.19*faser)),233)
    f[b+1]=ton(f[b+1]*gewicht(pigment*(1+.47*faser)),99)
    f[b+2]=ton(f[b+2]*gewicht((.14+.86*pigment)*(1+.18*faser)),143)
  }

  // Obere Haube unter den Büscheln. Kein Eingriff an der Haargrenze.
  for(let i=grund;i<grund+6*48;i++)faerbe(i,0,0,1)
  faerbe(start-1,0,0,1)

  for(let i=0;i<76;i++){
    const band=start+24*i,ende=3*(band+22)
    const oben=weich((p[ende+2]-z+.096)/.081)
    const stirn=weich((y-p[ende+1]-.041)/.051)
    const anteil=Math.max(oben,stirn)*weich((y-p[ende+1]+.044)/.043)
    if(!anteil)continue
    // Je Büschel eine durchgehende Farbfamilie. Heller gefärbte Grate
    // liegen zwischen zurückgenommenen Strähnen, ohne periodisches Raster.
    const lage=Math.sin(i*2.39+.4)*.68+Math.sin(i*1.17-.9)*.32
    const faden=.3+.7*weich((lage+.48)/1.18)
    const staffel=.094*lage
    const ast=meta.n+12*i
    const rechts=geteilt ? f[4*(ast+6)]>f[4*(ast+5)] : lage>0

    // Ein Grat setzt sich auf genau einem Innenrand der Gabel fort.
    // Die Punkte im ungeteilten Band bleiben für die Fernstufen passend.
    for(let r=1;r<8;r++){
      const v=band+3*r
      const t=weich((r-1)/2.5),mitte=t*faden
      const gewicht=anteil*(1-(1-oben)*weich((r-4)/3))
      for(let j=0;j<3;j++){
        const rand=j===1 ? 0 : (rechts===(j===2) ? .078 : .163)
        faerbe(v+j,t*(staffel-rand),j===1?mitte:0,gewicht)
      }
      if(!geteilt||r<5)continue
      const g=ast+4*(r-5)
      for(let j=0;j<4;j++){
        const innen=j===1||j===2,hell=rechts===(j>=2)
        const tiefe=hell ? (innen ? .013 : -.072) : (innen ? -.108 : -.177)
        faerbe(g+j,staffel+tiefe,hell&&innen ? mitte : 0,gewicht)
      }
    }
  }
  fertig.add(m)
}
