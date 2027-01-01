// Nur der violett gekleidete Gast zwischen Mina und Karo im Trezor.
// Einmaliger Standplatz auf dem Boden, vor Instanzzuordnung und Rig.
import {tanzflaeche as original} from './tanzfinal.mjs'

const x=.687,y=4.10
function pult(k){
  return !k||(k.position?.[0]===0&&k.position[1]===0&&k.position[2]===2.05&&
    k.blick?.[0]===0&&k.blick[1]>0&&k.blick[2]===2.05&&
    k.brennweite_mm===25&&k.sensor_breite_mm===36&&
    k.aufloesung?.[0]===1920&&k.aufloesung[1]===1200)
}

export function tanzflaeche(anzahl=64,raum='elise-indoor',optionen={}){
  const gruppe=original(anzahl,raum,optionen)
  const id=typeof raum==='string'?raum:raum.id??raum.name??raum.raum?.name
  if(id!=='trezor'||optionen.trezor173===false)return gruppe
  if(!pult(raum.raum?.kamera??raum.kamera))return gruppe
  const p=gruppe.personen[5]
  if(p?.id!=='gelb'||p.figur||p.reihe!==1||p.z!==.35||
    Math.abs(p.x-.4765215664)>1e-6||Math.abs(p.y-4.14872183016)>1e-6)return gruppe
  // Die 84,7 cm bisheriger Mindestabstand und die Sichtkegel aus
  // tanzfinal.mjs gelten auch bei abweichender Gästezahl.
  for(const q of gruppe.personen){
    if(q===p)continue
    if((q.x-x)**2+(q.y-y)**2<.847**2)return gruppe
    if(q.figur&&y<q.y&&Math.abs(q.x/q.y-x/y)*1333<126)return gruppe
  }
  p.x=x
  p.y=y
  return gruppe
}
