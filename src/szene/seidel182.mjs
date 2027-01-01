// Einmal nach kontur177(m) und vor dem ersten Upload. Nur Seidels Haar.
// Die 16 Stirnsträhnen laufen unterschiedlich weit über den grauen Ansatz.
// Seitlicher Schwung und Höhenkorrektur in Millimetern am freien Ende.
const stirn=[
  [65,-1.2, 1.2],[67, 1.6,-1.3],[68, 2.2, 1.0],[70, 1.5,-2.4],
  [71, 2.6, 1.4],[73, 2.1,-1.0],[74,-1.9, 2.2],[ 0,-2.5,-2.1],
  [ 1,-2.1, 1.5],[ 2, 2.3,-1.7],[ 4,-2.4, 1.0],[ 5,-2.6,-2.0],
  [ 7, 1.6, 2.1],[ 8,-1.4,-1.6],[10, 1.5, 1.3],[11,-1.4, 1.1]
]
const fertig=new WeakSet()
const ton=[.024,.065,.09,.072,.036]

function grau(f,i,anteil){
  for(let k=4*i;k<4*i+3;k++)f[k]=Math.round(f[k]*(1-anteil))
}

export function seidel182(m){
  if(m.meta.id!=='blaumann'||fertig.has(m))return
  if(new URLSearchParams(globalThis.location?.search).get('seidel182')==='0')return
  let grund,start,offset=0
  for(const [name,art,n] of m.meta.teile){
    if(name==='haargrund'&&art==='haar'&&n===577)grund=offset
    if(name==='schnitt'&&art==='haar'&&n===76*24){start=offset;break}
    offset+=n
  }
  if(grund==null||start!==grund+577||start+76*24>m.meta.n)return
  const p=m.attribute.position.array,f=m.attribute.aFarbe.array

  // Auf der Stirn und an beiden Schläfen beginnt das Grau unterschiedlich
  // hoch. Der letzte, bereits abgedunkelte Ring bleibt fast unverändert.
  // Keine Verschiebung der geschlossenen Unterlage oder der Kopfhaut.
  for(let j=-11;j<=11;j++){
    const spalte=(j+48)%48
    const anteil=Math.min(1,(12-Math.abs(j))*.35)
    const welle=Math.sin(j*2.35+.82)*.038+Math.cos(j*1.41)*.021
    for(let r=7;r<=11;r++){
      grau(f,grund+48*r+spalte,anteil*ton[r-7]*(1+welle*8))
    }
  }

  // Die Schläfen behalten die Kontur. Bei den Stirnsträhnen verschiebt
  // sich jeweils der gesamte Querschnitt. Breite und Wurzel bleiben fest.
  for(const [i,dx,dz] of stirn){
    const anfang=start+24*i
    const tiefe=.135+.047*Math.sin(i*2.11+.5)
    for(let r=4;r<=7;r++){
      const t=(r-3)/4
      for(let j=0;j<3;j++){
        const v=anfang+3*r+j
        p[3*v]+=.001*dx*t*t
        p[3*v+2]+=.001*dz*t*t*t
        grau(f,v,t*tiefe*(j===1?1:.82))
      }
    }
  }
  // Kurze Strähnen direkt über den Ohren, deren letzte Dreiecke bei
  // Entfernung stark vereinfacht werden, nur im Farbwert anpassen.
  for(const i of [13,14,16,17,58,59,61,62,64]){
    const tiefe=.092+.031*Math.sin(i*2.11+.5)
    for(let r=4;r<=7;r++)for(let j=0;j<3;j++)
      grau(f,start+24*i+3*r+j,tiefe*(r-3)/4)
  }
  fertig.add(m)
}
