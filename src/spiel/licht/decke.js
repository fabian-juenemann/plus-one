const zug875=new URLSearchParams(globalThis.location?.search).getAll('seiten875')
const an875=zug875.length===0||(zug875.length===1&&zug875[0]==='1')
function schultern875(schiene,halle,schlag){
  // Dieselbe Phrasenlänge wie 210. Gespiegelte Achsen, gegenläufiges
  // Gewicht aus 210, tiefere Ziele am äußeren Ende der Fahrt.
  const phi=(schlag-20)*2*Math.PI/(halle?48:32)
  const u=.5+.5*Math.sin(phi)
  for(let i=0;i<2;i++){
    const k=schiene.koepfe[i]
    if(!k.seite210)continue
    k.seite875=true
    k.ziel[0]=(i?1:-1)*(1.40+1.10*u)
    k.ziel[1]=1.43+.06*u
    k.ziel[2]=-(halle?3.75:3.54)-.93*u
  }
}
import {suchstand213} from "../../einstellungen.js"
const pan214=new URLSearchParams(suchstand213).get('pan214')==='1'
const front212 = new URLSearchParams(suchstand213).get('front212')==='1'
const mittig210 = new URLSearchParams(suchstand213).get('mittig210')==='1'
function zug210(schiene,halle,s,pegel){
  // Eine gemeinsame Fahrt in der Phrase. Der rechte Kopf nimmt den Weg
  // zwei Schläge später auf. Auf dem Rückweg tauschen beide das Gewicht.
  const phi=(s-20)*2*Math.PI/(halle?48:32)
  const links=.5+.5*Math.cos(phi)
  for(let i=0;i<2;i++){
    const k=schiene.koepfe[i]
    if(!k.seite210){
      // An den beiden Kopfenden des vorhandenen Trägers abhängen. Der
      // Anschlag bleibt senkrecht über dem Drehpunkt, seitlich außer Bild.
      const ende=schiene.traeger[i]
      k.ort[0]=ende[0]
      k.ort[1]=halle ? 2.81 : 2.83
      k.winkel=halle ? .072 : .079
      k.weich=halle ? .40 : .52
      k.ton=halle ? (i?[.78,.86,1]:[.54,.76,1]) : (i?[1,.77,.56]:[.62,.84,1])
      k.seite210=true
    }
    const u=Math.sin(phi-(i?4*Math.PI/(halle?48:32):0))
    k.ziel[0]=(i ? .40 : -.40)+u*(halle ? .91 : .86)
    k.ziel[1]=i?1.41:1.44
    k.ziel[2]=halle ? (i?-4.64+.15*u:-3.57-.29*u)
                     : (i?-4.1+.08*u:-3.36-.10*u)
    const anteil=i?1-links:links
    k.kraft=pegel*(halle?318:290)*(.54+.46*anteil)
    for(let c=0;c<3;c++)k.farbe[c]=k.kraft*k.ton[c]
  }
}
const traverse208 = new URLSearchParams(suchstand213).get('traverse208') === '1'
function schiene208(halle,K) {
  const tiefe=halle?6.75:6.40, hoehe=halle?9.53:6.63
  const breite=halle?5.60:5.35, decke=halle?15:9.90
  const anschlag=seite=>[seite*breite,decke,-tiefe]
  const traeger=seite=>[seite*breite,hoehe+.42,-tiefe]
  const ton=halle?[[.62,.79,1],[.85,.89,1]]:[[.56,.79,1],[1,.81,.63]]
  const koepfe=[-1,1].map((seite,i)=>{
    const ort=traeger(seite)
    ort[0]*=.81
    ort[1]=hoehe
    return Object.assign(Object.create(K[4+i]),{ort,ziel:[0,0,0],ton:ton[i],
      kraft:0,farbe:[0,0,0],winkel:halle ? .055:.073,weich:halle ? .34:.46,
      schein:.88,drehung:0,gobo:-1,unschaerfe:0})
  })
  return {decke:[anschlag(-1),anschlag(1)],traeger:[traeger(-1),traeger(1)],
    original:[K[4],K[5]],koepfe}
}
function fahrt208(D,L,z,blitz) {
  const N=D.nah,K=D.traverse.koepfe,halle=N.stahl
  const schiene=D.schiene208??=schiene208(halle,K)
  const an=N.fahrt208>.001&&!blitz&&!L.aus.schlaglicht&&(!z.nah||z.nah===N)&&
    !N.koepfe[4].kraft&&!N.koepfe[5].kraft
  K[4]=an?schiene.koepfe[0]:schiene.original[0]
  K[5]=an?schiene.koepfe[1]:schiene.original[1]
  if(!an){
    for(const k of schiene.koepfe){k.kraft=0;k.farbe.fill(0)}
    return
  }
  // Keine Zufallsfahrt. Rombus zieht schräg durch die Gruppen,
  // Berghall setzt längere, steilere Säulen an die seitlichen Ränge.
  // Auf demselben Schlag liegt die Achse auch nach Pause am selben Ort.
  if(mittig210){
    zug210(schiene,halle,z.schlag,N.fahrt208*(1-.17*(N.vorne207||0)))
    if(an875&&(N.name==='rombus'||N.name==='berghall'))schultern875(schiene,halle,z.schlag)
    z.nah=N
    return
  }
  const phi=z.schlag*(2*Math.PI/(halle?96:64))
  const druck=N.fahrt208*(halle?217:142)*(1-.17*(N.vorne207||0))
  for(let i=0;i<2;i++){
    const k=schiene.koepfe[i],seite=i?1:-1
    const u=.5-.5*Math.cos(phi+(i?(halle?2.45:1.88):0))
    k.ziel[0]=seite*(halle?2.48+1.15*u:2.27+1.07*u)
    k.ziel[1]=halle?1.31:1.26
    k.ziel[2]=halle?-4.94-1.42*u:-4.60-1.52*u
    k.kraft=druck*(.81-.19*u)
    for(let c=0;c<3;c++)k.farbe[c]=k.kraft*k.ton[c]
  }
  z.nah=N
}
const vorderlicht207 = new URLSearchParams(suchstand213).get('vorderlicht207') === '1'
function paar207(D, L, z, blitz) {
  const N = D.nah, K = D.traverse.koepfe
  if (D.original207) {
    K[6] = D.original207[0]
    K[7] = D.original207[1]
  }
  if (!(N.vorne207 > .001) || blitz || L.aus.schlaglicht || (z.nah && z.nah !== N) ||
      N.koepfe[6].kraft || N.koepfe[7].kraft) return
  const hoch = N.stahl
  if (!D.original207) {
    D.original207 = [K[6], K[7]]
    // x, Höhe, negative Tiefe in Metern. Die Achsen treffen die Lücken
    // zwischen den Köpfen. Schultern und Wangen liegen auf dem weichen Saum.
    const plan = hoch ? [
      [[-.88, 1.42, -4.29], .138, [.58, .77, 1], 111],
      [[1.14, 1.39, -4.33], .128, [.79, .865, 1], 89]
    ] : [
      [[-1.16, 1.43, -3.80], .183, [.53, .78, 1], 59],
      [[1.49, 1.48, -4.14], .200, [1, .77, .57], 54]
    ]
    D.paar207 = plan.map(([ziel, winkel, ton, watt], i) => Object.assign(Object.create(K[6+i]),
      { ziel, winkel, ton, watt, farbe: [0,0,0], schein: .43, weich: hoch ? .54 : .65 }))
  }
  // Zwei feste Achsen statt eines umlaufenden Kegels. Über 32 Takte
  // wechselt das Gewicht langsam von der linken zur rechten Seite.
  const v = Math.cos(z.schlag * Math.PI / (hoch ? 192 : 128)) * (hoch ? .11 : .22)
  for (let i=0; i<2; i++) {
    const k = D.paar207[i]
    k.kraft = k.watt * N.vorne207 * (.78 + (i ? -v : v))
    for (let c=0; c<3; c++) k.farbe[c] = k.kraft * k.ton[c]
    K[6+i] = k
  }
  z.nah = N
}
// Bühnenachsen in Metern. Das Pult schaut nach -Z.
// Die ersten Blenden gehen beim Schreiben mit der Hand.
// Auf der Eins kreuzen sie sich unter dem Rahmen.
const BAU = {
  berghall: [[1.05, 8.24, 1.42], [.82, 8.36, .94],
    [.16, 8.34, .14], [1.56, 8.12, .26]],
  rombus: [[.50, 5.41, .84], [.26, 5.45, .76],
    [.16, 5.46, .28], [1.04, 5.45, .22], [.50, 5.41, .84]]
}

export const alt = new URLSearchParams(suchstand213).get('decke') === 'alt'
const satt = x => Math.max(0, Math.min(1, x))

// Nur Ort und Richtung liegen auf der Traverse.
// Blende, Farbe und Motor bleiben im Lichtbuch.
export class Decke {
  constructor(nah) {
    this.nah = nah
    const bau = BAU[nah.name]
    this.traverse = Object.create(nah)
    this.traverse.vonDecke = true
    this.traverse.koepfe = nah.koepfe.map((k, i) => {
      const o = bau[i >> 1], b = Object.create(k)
      b.ort = [-k.seite * o[0], o[1], o[2]]
      b.ziel = [0, 0, -10]
      return b
    })
  }

  // Nur der alte, schon geglättete Stellweg bewegt
  // das Ziel. Keine zweite Uhr und kein zweiter Motor.
  richten(moment) {
    const N = this.nah, st = N.stahl, fern = st ? 14.8 : 21.8
    for (let i = 0; i < N.koepfe.length; i++) {
      const k = N.koepfe[i]
      const p = k.ziel, z = this.traverse.koepfe[i].ziel
      const seite = -k.seite
      if (i < 2) {
        const o = this.traverse.koepfe[i].ort
        const basis = BAU[N.name][0]
        o[0] = seite * basis[0]
        o[1] = basis[1]
        o[2] = basis[2]
        if (moment === 'aufbau') {
          // Etwa 2,6 m über die Zeile. Keine Bewegung
          // ohne Fortschritt, auch im langen Wort.
          const u = N.anteil, d = st ? 3.64 : 4.60
          o[0] = seite * .16
          o[2] = .14
          z[0] = seite * (.61 * d - (st ? 1.35 : 1.65) * u)
          z[1] = 1.56
          z[2] = -d - (st ? 2.25 : 1.95) * u
          continue
        }
        if (!k.kraft) continue
        const f = satt((-p[2] - (st ? 3.64 : 2.73)) / (st ? 2.62 : 3.61))
        if (moment === 'drop' && N.kreuz > 0) {
          // Der Stellweg bleibt gespiegelt. Die beiden Achsen kommen
          // aus der echten vorderen Reihe und öffnen sich nach außen.
          const gang798 = N.oeffnung798??0
          z[0] = seite * (st ? 1.45 + .85 * gang798 : 1.27 + .65 * gang798)
          z[1] = (st ? 1.52 : 1.48) + .08 * gang798
          z[2] = -(st ? 4.12 + 1.15 * gang798 : 3.78 + .92 * gang798)
          continue
        }
        // In Rombus lag das Ziel auf Augenhöhe der
        // ersten Reihe. Über die Schulter dahinter.
        const d = st ? 3.18 + 1.22 * f : 4.44 + .68 * f
        z[0] = seite * (st ? 1.53 + .64 * f : 2.23 + .42 * f)
        z[1] = 1.52 + .12 * f + .16 * (p[1] - 1.9)
        z[2] = -d
      } else if (!k.kraft) continue
      else if (i < 4) {
        const f = p[2] === 0 ? .5 + .55 * p[0] * k.seite : (-p[2] - 9.3) / 6.8
        const d = (st ? 9.95 : 10.52) + 1.6 * f
        z[0] = seite * d * (.51 + .052 * f)
        z[1] = 0
        z[2] = -d
      } else {
        const x = p[0] * k.seite
        z[0] = seite * (i < 6 ? -2.7 + .42 * x : i < 8 ? 1.65 + .42 * (x + 2) : -.42 * (x - 2))
        const nullpunkt = i < 6 ? (st ? 14.9 : 9.86) : i < 8 ? 1.65 : 4.26
        z[1] = 1.57 + .13 * (p[1] - nullpunkt)
        if (moment === 'drop' && N.kreuz > 0 && (i === 4 || i === 5 || i >= 8))
          z[0] = seite * ((i < 6 ? 1.88 : 3.35) + .18 * Math.abs(x))
        z[2] = -fern
      }
    }
  }

  bild(L, z) {
    const Z = L.zustand, s = z.schlag, A = L.anlage
    // Einschließlich der schwarzen Zwischenbilder
    // bleibt die ganze Salve in der alten Aufhängung.
    const ruf = s - Z.wirkung?.get('strobo')?.schlag
    const blitz = z.schlaglicht || z.blitzBand || z.blitz != null || z.pixel ||
      (z.moment === 'drop' && L.drops?.e?.strobo) || (ruf >= 0 && ruf < 4) ||
      (!z.sanft && Z.handlauf && A?.auftritte?.some(a => a.T.strobo && a.an > 0))
    if(vorderlicht207)paar207(this, L, z, blitz)
    if(traverse208)fahrt208(this,L,z,blitz)
    if(front212&&(!pan214||z.pan214>0)&&!blitz&&!z.nah&&this.nah.pegel212>.001&&L.anlage?.an&&
       L.anlage.kegel>=8&&!(s-Z.letzteNote<1.5))z.nah=this.nah
    this.aufhaengung = blitz ? this.nah : this.traverse
    // Das Lichtbuch behält sogar dieselbe Kopfliste.
    // Erst die Bühne liest die neuen Orte und Ziele.
    z.traverse = z.nah && !blitz ? this.traverse : null
    if (z.traverse) this.richten(z.moment)
  }
}
