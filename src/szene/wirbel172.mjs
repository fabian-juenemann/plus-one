// Optionaler Austausch für den Import aus frisuren.mjs im Publikum.
// Derselbe Grund, dieselbe Belegung der Stufen und dasselbe Kopf-Rig.
import { haargrund as basis } from './frisuren.mjs'

const fertig = new WeakSet()

// In mm relativ zum Pol der pinken Haube. X rechts im Frontalbild,
// Y zum Nacken, Z aufwärts. Die Wurzeln sitzen in der geschlossenen Haube.
// Je eine kubische Kurve mit zwei Griffpunkten und freiem Ende.
// Die letzte Zahl markiert ein helleres Ende. Die Kurven bilden kleine
// Gruppen, deren Spitzen sich voneinander lösen und gegeneinander drehen.
const wirbel = [
  // Versetzter Scheitel, von dort vorwärts durch den Pony.
  [[-6,-37,-16], [-15,-71, 13], [ 18,-87, -4], [ 19,-106,-42]],
  [[-9,-34,-15], [-18,-69, 14], [-44,-78,  1], [-41, -96,-44]],
  [[-8,-36,-16], [  6,-75, 12], [ 43,-77,-18], [ 53, -89,-37],1],
  [[-4,-35,-16], [  7,-69,  2], [ -8,-98,-10], [-16,-107,-40]],
  [[-6,-37,-16], [-12,-74, 16], [-67,-65,-18], [-79, -76,-52]],
  [[-2,-38,-15], [ 16,-69, 19], [ 58,-50,-12], [ 77, -72,-47]],
  // Seitliche Büschel heben sich ungleich weit vom Kopf ab.
  [[-16,-29,-13], [-34,-47, 21], [ -89,-50,  6], [ -98,-58,-36]],
  [[ -4,-26,-13], [ 31,-58, 22], [  70,-47, 11], [  97,-44,-28]],
  [[-13,-21,-10], [-47,-44, 26], [ -87,-26, -5], [-114,-42,-23],1],
  [[ 10,-18, -9], [ 63,-31, 16], [  89,-32,  3], [ 113,-19,-44]],
  [[-18, -4, -8], [-40, 16, 15], [ -94, -4,  4], [-111,  3,-50]],
  [[  8,  1, -8], [ 46, 26, 22], [ 103,  1,-18], [ 116, 15,-29],1],
  // Kurze Strähnen am Wirbel. Ein paar steigen am Ende wieder an.
  [[ -6,-22,-12], [-38,-30, 30], [-58,-39, -7], [-86,-33,  5]],
  [[ -5,-23,-10], [ 11,-28, 17], [ 57,-51, 11], [ 72,-36, -4]],
  [[-12,-19,-10], [-14,-26, 25], [-55,-12, 12], [-79, -7, 18],1],
  [[  3,-16, -9], [  6,-31, 22], [ 51,-15, 11], [ 68,-11, 23]],
  [[ -6,-13, -9], [-19,-27, 24], [-40,-23, 12], [-51,-28, 26]],
  [[ -5,-21,-10], [ 12,-37, 26], [ 24,-35,  8], [ 46,-31, 10]],
  [[ -8,-14,-10], [-23,-15, 10], [-16,  6, 25], [-39, 13, 30],1],
  [[ -6,-12, -9], [ 12,  5, 24], [ 34,  1, 21], [ 49, 15, 15]],
  [[-10,-24,-10], [  3,-25,  5], [-18,-26, 23], [-15,-28, 35]],
  [[-11,-13, -9], [  2,-20,  7], [ -1, -8, 24], [ 24, -4, 30],1],
  [[ -9,-19,-10], [-31,-23, 20], [-29,-45,  1], [-50,-51,  8]],
  [[ -7,-27,-13], [  0,-48, 23], [ 28,-47, 16], [ 31,-58,  2]],
  [[ -4,-18,-10], [ -8, -9,  6], [  4, 21, 21], [  0, 26, 23]],
]

const pony = [
  // Keine waagrechte Schnittkante über den Brauen. Einzelne feine
  // Ausläufer biegen zur Mitte zurück oder kreuzen die Nachbarsträhne.
  [[ -4,-44,-18], [-35, -83, 14], [  -6,-117,-48], [  -1,-110,-91]],
  [[ -7,-43,-18], [ -5, -81,  6], [  19,-116,-35], [  12,-109,-79]],
  [[ -7,-46,-18], [  8, -76,  6], [  37,-108,-43], [  28,-109,-96],1],
  [[ -4,-40,-16], [ 35, -77, 12], [  33,-110,-54], [  49, -99,-76]],
  [[  6,-41,-16], [ 28, -78,  6], [  66, -86,-45], [  55, -94,-89]],
  [[  9,-29,-13], [ 70, -68, 11], [  41,-102,-59], [  67, -84,-73]],
  [[ 15,-34,-15], [ 76, -71,  4], [  69, -79,-61], [  73, -81,-98]],
  [[ 17,-32,-14], [ 47, -67, 16], [  94, -71,-50], [  89, -66,-79],1],
  [[ 19,-23,-11], [ 82, -62,  9], [  82, -75,-65], [  98, -56,-98]],
  [[ 32,-22,-12], [ 86, -40, 16], [ 115, -50,-71], [ 101, -51,-116]],
  [[ 30,-19,-12], [ 97, -48, -1], [  81, -51,-50], [ 119, -40,-76]],
  [[ 30, -9,-12], [ 98, -27, 17], [ 115, -33,-60], [ 108, -35,-136]],
  [[ 55,-10,-20], [102, -46, -8], [ 113, -37,-92], [ 125, -13,-107]],
  [[ 40, -5,-13], [ 94, -12, 21], [ 129, -25,-55], [ 118,   7,-85],1],
  [[ 50,  5,-15], [108,  -1,  2], [ 119,  25,-89], [ 106,  21,-131]],
  [[ 58, 14,-22], [111,  37,-18], [ 101,   2,-90], [ 120,  23,-121]],
  [[-48, 10,-17], [-98,  20, -9], [-121,  27,-48], [-105,  38,-145]],
  [[-45,  4,-13], [-96,  -2,  7], [-124,  -2,-93], [-119,  21,-123]],
  [[-55,  1,-17], [-99, -13, -4], [-113,  -6,-78], [-130, -12,-85],1],
  [[-62, -6,-22], [-98,  -6, -2], [-122, -18,-65], [-108, -27,-135]],
  [[-43, -9,-13], [-85, -36,  7], [-112, -46,-72], [-120, -40,-107]],
  [[-41,-19,-15], [-95, -25, -1], [-115, -14,-56], [-128, -24,-58]],
  [[-25,-18,-12], [-59, -35, 17], [-112, -52,-63], [ -98, -40,-126]],
  [[-26,-26,-13], [-51, -38, 17], [ -93, -72,-43], [-109, -50,-88]],
  [[-18,-27,-12], [-77, -58,  5], [ -90, -64,-59], [ -83, -73,-105]],
  [[-23,-27,-13], [-68, -63, 18], [ -57, -84,-82], [ -87, -74,-82],1],
  [[-19,-39,-18], [-55, -66,  9], [ -54, -89,-55], [ -68, -87,-101]],
  [[-17,-41,-18], [-57, -74,  9], [ -38,-103,-55], [ -58, -91,-78]],
  [[-12,-40,-16], [-58, -66,  6], [ -24,-114,-48], [ -42,-103,-95]],
  [[-11,-39,-16], [-18, -77, 17], [ -24,-103,-48], [ -44,-101,-66],1],
  [[ -7,-41,-17], [-41, -80, 18], [ -15,-115,-56], [ -20,-111,-90]],
  [[ -9,-40,-16], [ -5, -74,  9], [ -27,-110,-51], [  -9,-114,-69]],
]

const kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const einheit=v=>{const h=Math.hypot(...v);return v.map(x=>x/h)}
const verlauf=[.33,.68,.94,1,.91,.72,.44,.052]
const quer=[-1,-.16,1], relief=[-.28,.42,-.24], knick=[-.72,.1,.56]

function bueschel(m,pol,start,jBahn) {
  const kurz=jBahn<wirbel.length, i=kurz?jBahn:jBahn-wirbel.length
  const bahn=kurz?wirbel[i]:pony[i]
  const { position,normal,aFarbe }=m.attribute, p=position.array
  const [a,b,c,d,licht]=bahn, spitz=kurz&&i>=12
  const dicke=(spitz ? 4.1 : kurz ? 5.4 : 6.1)+((i*17)%11)*.19
  const ziel=licht ? [255,104,155] : [243,63,121]
  const weg=[]
  for(let j=0;j<8;j++){
    const t=j/7,u=1-t
    weg.push(a.map((x,k)=>x*u*u*u+3*b[k]*t*u*u+3*c[k]*t*t*u+d[k]*t*t*t))
  }
  for(let j=0;j<8;j++){
    const links=weg[Math.max(0,j-1)],rechts=weg[Math.min(7,j+1)]
    const entlang=einheit(rechts.map((x,k)=>x-links[k]))
    const [x,y,z]=weg[j]
    const aussen=kurz ? [x*.45,y-78,42] : [x,y-12,z+115]
    const seite=einheit(kreuz(aussen,entlang)), hoch=kreuz(entlang,seite)
    const breite=dicke*verlauf[j]
    for(let k=0;k<3;k++){
      const v=start+3*j+k, wert=32767/Math.hypot(1,knick[k])
      const s=(licht ? .89 : .38)*(k===1 ? 1 : .68)*Math.max(0,(j-2)/5)
      for(let f=0;f<3;f++){
        p[3*v+f]=p[3*pol+f]+.001*(weg[j][f]+breite*(quer[k]*seite[f]+relief[k]*hoch[f]))
        normal.array[3*v+f]=Math.round(wert*(hoch[f]+knick[k]*seite[f]))
        // Helle Rosakanten laufen zum Ende hin aus. Der Ansatz bleibt dunkel.
        const h=4*v+f
        aFarbe.array[h]=Math.round(aFarbe.array[h]*(1-s)+ziel[f]*s)
      }
    }
  }
}

// Zuordnung zu den bereits vereinfachten Dreiecken der Fernstufen.
// Jede Bahn bekommt ein Band mit passenden erhaltenen Kanten. -1 behält
// die bisherige Nackensträhne samt zugehöriger Fernsilhouette.
const belegung=[
  25,26,46,2,5,29,1,28,31,33,32,0,3,34,35,4,44,53,16,
  36,39,55,40,-1,7,-1,-1,8,-1,-1,9,-1,-1,38,-1,-1,11,-1,
  -1,12,-1,-1,13,-1,-1,14,-1,-1,15,-1,-1,37,41,42,17,43,6,
  18,45,30,10,47,48,49,27,51,21,19,52,22,23,54,20,50,56,24
]

export function haargrund(m) {
  const ergebnis=basis(m)
  if(m.meta.id!=='pink'||fertig.has(m))return ergebnis
  let start=0,pol
  for(const [name,,zahl] of m.meta.teile){
    if(name==='haargrund'&&zahl===577)pol=start+576
    if(name==='schnitt'&&zahl===76*24)break
    start+=zahl
  }
  if(pol==null||start!==pol+1||start+76*24>m.meta.n)throw Error('Mina: Haarnetz stimmt nicht')
  for(let i=0;i<76;i++){
    const j=belegung[i]
    if(j>=0)bueschel(m,pol,start+i*24,j)
  }
  fertig.add(m)
  return ergebnis
}
