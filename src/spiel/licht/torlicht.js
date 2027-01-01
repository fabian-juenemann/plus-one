import { RECHT } from '../kern/rechte.js'

// Rombus, vor der ersten Platte. Der vordere sichtbare Stab unter
// der Traverse und der nächste in der Tiefe, die Mittelachse bleibt aus.
const sperren = RECHT.wechsel | RECHT.pause | RECHT.messung | RECHT.takt |
  RECHT.handruhe | RECHT.moment | RECHT.schlag | RECHT.leiter
const flanke = () => ({ seit: Infinity, vorn: 0, tief: 0 })
const zeit = dt => Math.min(.1, Math.max(0, dt))
const folge = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))

export function torlicht(L, kalt, warm) {
  const l = flanke(), r = flanke()
  const zug288=einlass288(L,sperren,'rombus',kalt,warm)
  let aktiv = false, hof = 0, angefangen = false
  function still() {
    zug288.still()
    aktiv = false
    l.seit = r.seit = Infinity
    l.vorn = l.tief = r.vorn = r.tief = 0
  }
  function neu() {
    still()
    hof = 0
    angefangen = false
  }
  function frei() {
    const z = L.zustand
    return L.raum?.name === 'rombus' && z.moment === 'einlass' && !z.ruht &&
      !z.schlaglicht && !z.handschluss && !z.frei && !z.vier && !z.getragen &&
      !z.gipfel && !L.beginn && !L.drops?.e && !(L.saalZiel < .98) &&
      !(L.belegt?.() & sperren)
  }
  function taste(e) {
    if(L.torZeile288 && !L.torLektion288()) {
      if(zug288.taste(e)){aktiv=false;angefangen=true}
      return
    }
    const f = e.finger
    if (!Number.isInteger(f) || f < 0 || f > 9 || e.hand !== (f < 5 ? 'l' : 'r') ||
        e.richtig !== true || e.still || e.geschenkt || e.repeat || e.maustaste ||
        e.code === 'Enter' || e.code === 'NumpadEnter' || !frei()) return
    const h = e.hand === 'l' ? l : r
    h.seit = 0
    aktiv = angefangen = true
  }
  function fenster(ziel, dt) {
    // Das Tageslicht kann nicht so schnell steigen wie zwei Anschläge.
    // Der Fortschritt erreicht weiterhin denselben Endwert.
    hof = angefangen ? folge(hof, ziel, zeit(dt), .42) : ziel
    return hof
  }
  function zug(h, dt, sanft) {
    if (h.seit === Infinity) return
    const ziel = Math.exp(-Math.max(0, h.seit - .08) / .145)
    h.seit += dt
    h.vorn = folge(h.vorn, ziel, dt, ziel > h.vorn ? (sanft ? .075 : .048) : .13)
    h.tief = folge(h.tief, h.vorn, dt, .096)
    if (h.seit > 1.65) {
      h.seit = Infinity
      h.vorn = h.tief = 0
    }
  }
  function bild(staebe, aus, dt) {
    if(zug288.aktiv())return !!zug288.bild(staebe,aus)
    if (!aktiv) return false
    if (!frei() || aus.staebe || !staebe?.length) { still(); return false }
    const sanft = !L.voll, d = zeit(dt)
    zug(l, d, sanft)
    zug(r, d, sanft)
    if (l.seit === Infinity && r.seit === Infinity) { still(); return false }
    const pegel = (sanft ? .185 : .245) / Math.max(1, l.vorn + r.vorn, l.tief + r.tief)
    let da = false
    for (const S of staebe) {
      if (Math.abs(S.x) < .1 || S.reihe !== 2 && S.reihe !== 3) continue
      const h = S.x < 0 ? l : r
      const kraft = pegel * (S.reihe === 2 ? h.vorn : .63 * h.tief)
      if (kraft <= .002) continue
      S.farbe = S.x < 0 ? kalt : warm
      S.glut = kraft
      da = true
    }
    if (da) aus.staebe = staebe
    return da
  }
  return { neu, still, taste, fenster, bild }
}

export function einlass288(L,sperren,id,kalt,warm) {
  const stahl=id==='berghall', weg=[0,1,2,3,2,1]
  // Gleicher Farbwert je Paar hält auch die getrennten Helligkeitswächter
  // synchron. In Rombus wandert der Farbwechsel mit der Tiefe.
  const toene=stahl?null:[0,1,2,3].map(i=>kalt.map((x,j)=>x+(warm[j]-x)*i/3))
  const ab=new Float64Array(4).fill(-Infinity), anteil=new Float64Array(4)
  const glatt=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  let n=0, zuletzt=-Infinity, an=false, quelle, kopie, gruppen313, l313, r313
  function still() {
    ab.fill(-Infinity)
    n=0
    zuletzt=-Infinity
    an=false
  }
  function frei(e) {
    const z=L.zustand
    if(L.raum?.name!==id || z.moment!=='einlass')return false
    const maske=L.belegt()
    return !z.ruht && !z.schlaglicht &&
      !z.handschluss && !z.vier && !z.frei && !z.getragen && !z.gipfel && !z.gross &&
      !L.beginn && !L.drops?.e && !L.fort && L.saalZiel>=(stahl?1:.98) &&
      !(maske & (sperren & ~RECHT.messung)) && L.torZeile288(e,maske)
  }
  function taste(e) {
    if(!frei(e))return false
    const s=L.uhr.schlagAmOhr()
    if(!Number.isFinite(s))return false
    if(s<zuletzt || s-zuletzt>2.65)still()
    ab[weg[n++%weg.length]]=zuletzt=s
    an=true
    return true
  }
  function bild(staebe,aus) {
    const s=L.uhr.schlagAmOhr()
    if(!frei() || !Number.isFinite(s) || s<zuletzt ||
       !staebe?.length || aus.staebe || aus.laser || aus.blitz!=null || aus.schlaglicht || aus.pixel) {
      still()
      return
    }
    // Das Licht erlischt früher als die Erinnerung an den letzten Griff.
    if(s-zuletzt>=.98){an=false;return}
    let summe=0
    for(let i=0;i<4;i++) {
      const t=s-ab[i]
      anteil[i]=glatt(t/.22)*(1-glatt((t-.39)/.59))
      summe+=anteil[i]
    }
    // Beide Seiten und alle noch ausklingenden Reihen teilen ein Budget.
    const deckel=stahl?(L.voll?.041:.028)*glatt(L.saal):(L.voll?.245:.185)
    const pegel=.5*deckel/Math.max(1,summe)
    if(stahl && quelle!==staebe) {
      quelle=staebe
      kopie=quelle.map(k=>({...k,hell:0,glut:0,farbe:[0,0,0]}))
    }
    const feld=stahl?kopie:staebe
    let da=false
    for(const k of feld) {
      k.glut=0
      const i=k.reihe-(stahl?0:2)
      if(i<0 || i>=4 || Math.abs(k.x)<.1 || !(anteil[i]*pegel>.002))continue
      k.glut=anteil[i]*pegel
      if(stahl) {
        if(gruppen313!==L.gruppen) {
          gruppen313=L.gruppen
          l313=3*gruppen313.findIndex(g=>g.rolle==='rand' && g.tiefe===0 && g.seite==='l')
          r313=3*gruppen313.findIndex(g=>g.rolle==='rand' && g.tiefe===0 && g.seite==='r')
        }
        const w=L.roh, o=k.x<0?l313:r313
        const spitze=o<0?0:Math.max(w[o],w[o+1],w[o+2])
        for(let c=0;c<3;c++) {
          const ton=L.zustand.stahl[c]
          k.farbe[c]=spitze>.001?.42*ton+.58*w[o+c]/spitze:ton
        }
      } else k.farbe=toene[i]
      da=true
    }
    if(da)return aus.tor320=aus.staebe=feld
  }
  return {taste,bild,still,aktiv:()=>an}
}
