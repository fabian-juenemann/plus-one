// Die zwei Bühnenbilder der Wiese behalten die Originalplätze und das
// Gefälle. Der Maßstab gilt ab der Platzvergabe für alle folgenden Pässe.
import {tanzflaeche as basis} from './trezor173.mjs'

const aktiv=new URLSearchParams(globalThis.location?.search??'').get('hoehe179')!=='0'

// wiese.js WIESENGROESSE geteilt durch menschen/film/*_groove.json koerper.
// Je Rolle nur auf dem zugehörigen Bodenplatz des jeweiligen Abends.
const abende=[
  [['glanz',.432,2.97,1.78/1.877],['pink',.554,4.64,1.80/1.649]],
  [['glanz',.432,3.36,1.78/1.877],['pink',.696,4.18,1.80/1.649],['gold',.536,3.86,1.72/1.613]]
]

export function tanzflaeche(anzahl=64,raum='elise-indoor',optionen={}){
  const gruppe=basis(anzahl,raum,optionen)
  const id=typeof raum==='string'?raum:raum.id??raum.name??raum.raum?.name
  if(!aktiv||id!=='barn'||optionen.eigeneBoxen)return gruppe
  for(const [rolle,u,tiefe,faktor] of abende[optionen.zweiterBarn?1:0]){
    const p=gruppe.personen.find(q=>q.id===rolle&&q.figur===rolle)
    if(!p||p.grosse!==1||Math.abs(p.y-tiefe)>1e-6||Math.abs(p.z+.035*tiefe)>1e-6||
       Math.abs(.5+p.x/p.y*1333/1920-u)>1e-6)continue
    p.grosse=faktor
  }
  return gruppe
}
