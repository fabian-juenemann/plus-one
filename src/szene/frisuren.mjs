// Der geschlossene Unterbau, sein LOD-Schutz und alle übrigen Figuren
// kommen unverändert aus haare.mjs. Nur die 76 offenen Decksträhnen der
// beiden Comicfiguren werden beim Einlesen umgelegt.
import { haargrund as unterbau } from './haare.mjs'

const fertig = new WeakSet()
const tau = 2 * Math.PI
const mische = (a,b,t) => a+(b-a)*t
const kreuz = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
function einheit(x,y,z) {
  const d = 1/Math.hypot(x,y,z)
  return [x*d,y*d,z*d]
}

// In jedem Exemplar dieselbe Frisur, ohne einen Zufallswert des Spiels
// oder der Platzvergabe zu verbrauchen.
function variation(start) {
  return () => {
    start = (Math.imul(start,1664525)+1013904223) >>> 0
    return start/4294967296
  }
}

// Ring 0 ist der Pol, Ring 12 der eingezogene Saum.
// Der tatsächliche Ringverlauf schließt Schläfen, Ohren und Nacken ein.
function aufHaube(p,grund,winkel,ring) {
  const spalte = (winkel/tau+2)%1*48, i = Math.floor(spalte), r = Math.floor(ring)
  const l = grund+i, rechts = grund+(i+1)%48
  function lese(n,k) {
    if (!n) return p[(grund+576)*3+k]
    const versatz = 48*(n-1)
    return mische(p[3*(l+versatz)+k],p[3*(rechts+versatz)+k],spalte-i)
  }
  const stelle = k => mische(lese(r,k),lese(r+1,k),ring-r)
  return [stelle(0),stelle(1),stelle(2)]
}

// Gleicher gekielter Querschnitt und gleiche Drehrichtung wie _locks.
// Jede der drei Längskanten behält eine eigene Normale. Dadurch bleiben
// die Ränder der feinen Strähnen auch bei flachem Licht sichtbar.
function band(p,n,farbe,start,weg,aussen,breite) {
  const quer = [-1,-.16,1], relief = [-.28,.42,-.24], neigung = [-.72,.1,.56]
  for (let j=0;j<8;j++) {
    const a=weg[Math.max(0,j-1)], b=weg[Math.min(7,j+1)]
    const entlang=einheit(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const seite=einheit(...kreuz(aussen[j],entlang)), hoch=kreuz(entlang,seite)
    for (let k=0;k<3;k++) {
      const i=start+3*j+k, faktor=32767/Math.hypot(1,neigung[k])
      for (let c=0;c<3;c++) {
        p[3*i+c]=weg[j][c]+breite[j]*(quer[k]*seite[c]+relief[k]*hoch[c])
        n[3*i+c]=Math.round(faktor*(hoch[c]+neigung[k]*seite[c]))
        if (j>=5) farbe[4*i+c]=Math.min(255,Math.round(farbe[4*i+c]*(1+.016*(j-4))))
      }
    }
  }
}

function legen(m,mina) {
  let grund, schnitt, offset=0
  for (const [teil,,zahl] of m.meta.teile) {
    if (teil==='haargrund' && zahl===577) grund=offset
    if (teil==='schnitt' && zahl===76*8*3) schnitt=offset
    offset+=zahl
  }
  if (grund==null || schnitt==null) throw Error('Unbekannter Haarschnitt '+m.meta.id)
  const { position,normal,aFarbe }=m.attribute, p=position.array
  const pol=(grund+576)*3, cx=p[pol], cy=p[pol+1], cz=p[pol+2]-(mina ? .122 : .106)
  const los=variation(mina?919:475)
  for (let i=0;i<76;i++) {
    // Jede dritte Bahn endet bereits am Wirbel. Die übrigen reichen
    // über die geschlossene Unterlage bis an Stirn, Ohr oder Nacken.
    const kurz=i>0 && i%3===0, winkel=tau*(i+(los()-.5)*.81)/76
    const vorn=Math.max(0,Math.cos(winkel)), stirn=vorn**3
    const seitlich=Math.abs(Math.sin(winkel))
    const beginn=kurz ? .15+los()*1.25 : 1.05+los()*3.05
    const feder=kurz && (i%2 || i%4===0) && Math.cos(winkel)>-.45
    const ende=kurz ? 2.45+1.75*los()+vorn*1.35-(feder ? .65 : 0) : 8.45+1.85*los()
    // Die kurzen Spitzen teilen sich locker nach beiden Seiten. Bei
    // Seidel läuft eine kleine unregelmäßige Welle durch die weiße Mähne.
    const bogen=(los()-.5)*(kurz?1.32:.58)
    const welle=(mina ? .044 : .049)*(.57+.67*los())*(.45+.55*vorn), phase=tau*los()
    const falte=mina ? 4.8 : 5.7
    const hebung=((mina ? .0085 : .0065)+los()*(mina ? .010 : .008))*(kurz ? 1 : .72)
    const spitze=kurz?hebung*(.50+.70*los()):.004+.008*los()
    const staerke=(kurz ? .0035 : .0051)+los()*(kurz ? .0024 : .0030)
    const franse=mina ? .007-.032*los() : .010-.023*los()
    const rand=aufHaube(p,grund,winkel,11)
    const weg=[], aussen=[], breite=[]
    for (let j=0;j<8;j++) {
      const t=j/7, flug=Math.sin(Math.PI*t)
      const schwenk=bogen*(1-t)+welle*Math.sin(phase+t*falte)*flug
      const ort=aufHaube(p,grund,winkel+schwenk,mische(beginn,ende,t))
      const radial=einheit(ort[0]-cx,ort[1]-cy,ort[2]-cz)
      // Die erste Querschnittsmitte liegt unter der Haube. Mitte und
      // Spitzen heben sich nach außen, die letzten Millimeter laufen aus.
      const h=mische(-.0038,spitze,t)+hebung*flug
      for (let c=0;c<3;c++) ort[c]+=radial[c]*h
      if (!kurz) {
        const ziel=rand[2]+franse
        ort[2]=mische(ort[2],ziel,stirn*t**4)
        ort[0]+=Math.sin(winkel)*seitlich*t**3*(mina ? .006 : .003)
      }
      weg.push(ort)
      aussen.push(radial)
      breite.push(j===7 ? .00028 : staerke*(.30*(1-t)+.87*flug)*(mina && j===6 ? .63 : 1))
    }
    // Einige gebogene Enden überragen den Wirbel. Nur der dünne
    // Auslauf liegt frei. Die volle Breite bleibt am Kopf.
    if (feder) {
      const ziel=p[pol+2]+(mina ? .016 : .009)*(1+.40*Math.sin(phase))
      const hub=Math.min(mina ? .021 : .014,Math.max(0,ziel-weg[7][2]))
      for (let j=1;j<8;j++) {
        weg[j][2]+=hub*(j/7)**2.4
        breite[j]*=.84
      }
    }
    band(p,normal.array,aFarbe.array,schnitt+24*i,weg,aussen,breite)
  }
}

export function haargrund(m) {
  const ergebnis=unterbau(m)
  const id=m.meta.id
  if ((id==='pink'||id==='blaumann') && !fertig.has(m)) {
    legen(m,id==='pink')
    fertig.add(m)
  }
  return ergebnis
}
