// Nach minaton185(m), vor dem ersten Upload. Nur die beiden letzten
// Querschnitte der vorhandenen Gabeln aus flaum181 im Nahnetz von Mina.
const suche=new URLSearchParams(globalThis.location?.search)
const aktiv=['spitzen187','flaum181','flaum179'].every(k=>suche.get(k)!=='0')
const fertig=new WeakSet()
const weich=t=>t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t)
const punkt=(p,i)=>[p[i*3],p[i*3+1],p[i*3+2]]
const mitte=(a,b)=>a.map((v,k)=>(v+b[k])*.5)
const minus=(a,b)=>a.map((v,k)=>v-b[k])
const kreuz=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const mal=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]

// Beide möglichen Diagonalen eines Streifens prüfen. Bei eng verdrehten
// Fasern bleibt das bisherige Ende, falls die Fläche kippt oder kollabiert.
function stabil(alt,neu){
  function lot(q,i,j,k){return kreuz(minus(q[j],q[i]),minus(q[k],q[i]))}
  for(const a of [0,2])for(const [i,j,k] of [[0,1,2],[0,1,3],[2,3,0],[2,3,1]]){
    const u=lot(alt,a+i,a+j,a+k),v=lot(neu,a+i,a+j,a+k)
    const s=mal(u,u)
    if(!(s>1e-18&&mal(u,v)>.35*s))return false
  }
  return true
}

function spitze(p,ast,anteil,lang,welle){
  const nummer=[ast,ast+1,ast+4,ast+5,ast+8,ast+9]
  const alt=nummer.map(i=>punkt(p,i)),neu=alt.slice()
  const b=mitte(alt[2],alt[3]),c=mitte(alt[4],alt[5])
  const achse=minus(c,b),laenge=Math.hypot(...achse)
  if(laenge<.001)return
  // Die letzte Tangente wird fortgesetzt. Längere Fasern enden feiner,
  // die kürzere Hälfte des Büschels behält etwas mehr von ihrer Fülle.
  const zug=anteil*(lang ? Math.min(.69,(.005+.005*welle)/laenge)
                          : -Math.min(.18,(.001+.002*welle)/laenge))
  for(const j of [2,4]){
    const u=j===2?b:c
    const breite=Math.hypot(...minus(alt[j],alt[j+1]))
    const minimum=j===2 ? .0056 : .00245
    const ziel=j===2 ? (lang ? .78 : .90) : (lang ? .52 : .74)
    const faktor=1-anteil*Math.max(0,1-Math.max(ziel,minimum/breite))
    for(let i=j;i<j+2;i++)
      neu[i]=u.map((x,k)=>x+faktor*(alt[i][k]-x)+(j===4?zug*achse[k]:0))
  }
  if(stabil(alt,neu))for(let i=2;i<6;i++)p.set(neu[i],nummer[i]*3)
}

export function spitzen187(m){
  if(!aktiv||m.meta.id!=='pink'||fertig.has(m))return
  const {meta,attribute:{position}}=m
  if(position.count===meta.n)return
  let grund,start,offset=0
  for(const [name,,n] of meta.teile){
    if(name==='haargrund'&&n===577)grund=offset
    if(name==='schnitt'&&n===1824)start=offset
    offset+=n
  }
  if(grund==null||start!==grund+577||start+1824>meta.n||position.count!==meta.n+76*12)
    throw Error('Mina 187, Gabeln aus flaum181 fehlen')
  const p=position.array,pol=punkt(p,start-1)
  for(let i=0;i<76;i++){
    const [x,y,z]=minus(punkt(p,start+24*i+22),pol)
    const wirbel=weich((z+.027)/.039)
    const seite=weich((Math.abs(x)-.096)/.027)*weich((z+.129)/.063)
    const anteil=Math.max(wirbel,seite)*weich((.040-y)/.030)
    if(!anteil)continue
    const welle=.5+.5*Math.sin(1.76*i+.4)
    const links=Math.sin(2.36*i+1.2)>0
    const ast=meta.n+12*i
    spitze(p,ast,anteil,links,welle)
    spitze(p,ast+2,anteil,!links,welle)
  }
  fertig.add(m)
}
