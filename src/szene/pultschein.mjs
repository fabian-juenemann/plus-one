const an2351=(function wahl2351(suche){
 const p=new URLSearchParams(suche),v=p.getAll('rand2351')
 return v.length===1&&v[0]==='1'&&!p.getAll('innen2222').includes('1')
})(globalThis.location?.search)
function lauf2351(id,z,u){
 u[0]=u[1]=0
 if(id!=='berghall'||z?.paar831!==1||z.moment!=='groove'||!z.frei218||
    typeof z.sanft!=='boolean'||z.ruht||z.bogen==='handruhe'||z.handschluss||
    z.wasserruhe||z.blendeHalten||z.blitz!=null||z.blitzBand||z.schlaglicht||
    z.pixel||z.kante||z.vier||z.gipfel||z.getragen||z.auslauf227)return
 const w=z.wellenlauf212,t=z.bahn226,a=z.pan214
 if(w?.raum!==id||w.art!=='taste'||w.pruefen||Math.abs(w.richtung)!==1||
    !Number.isFinite(t)||t<0||t>=.60||!Number.isFinite(a)||a<=0||a>1||
    !Number.isFinite(w.kraft)||w.kraft<=0||w.kraft>1)return
 // Erst innen am Oberteil, dann gegenläufig nach außen. Der Vorzeichen-
 // wechsel erfolgt am vorderen Wendepunkt, am Rand des Fensters ist Ruhe.
 const q=t/.60
 u[0]=(1-q*q*(3-2*q))*a*Math.min(1,w.kraft/.60)
 u[1]=q*w.richtung
}
const an2094=(function wahl2094(suche){
 const a=new URLSearchParams(suche).getAll('saum2094')
 return a.length===1&&a[0]==='1'
})(globalThis.location?.search)
function pegel2094(id,z){
 if(id!=='rombus'||z?.moment!=='groove'||!z.frei218||z.paar831!==1||
    typeof z.sanft!=='boolean'||z.ruht||z.bogen==='handruhe'||z.handschluss||
    z.wasserruhe||z.blendeHalten||z.blitz!=null||z.blitzBand||z.schlaglicht||
    z.pixel||z.kante||z.vier||z.gipfel||z.getragen||z.auslauf227)return 0
 const w=z.wellenlauf212,t=z.bahn226,a=z.pan214
 if(w?.raum!==id||w.art!=='taste'||w.pruefen||
    !Number.isFinite(t)||t<0||!Number.isFinite(a)||a<=0||a>1||
    !Number.isFinite(w.kraft)||w.kraft<=0||w.kraft>1)return 0
 // Nur Station 2 auf der Rückfahrt. Die erste Reihe und die Wende
 // behalten ihre bisherige Beleuchtung ohne weitere Taste oder Uhr.
 if(w.richtung!==-1||t<=.30||t>=1.70)return 0
 const x=Math.abs(t-1)/.70
 if(x>=1)return 0
 return Math.min(1,w.kraft/.60)*a*(x<=0?1:1-x*x*(3-2*x))
}
const an1183=(function wahl1183(suche){
 const q=new URLSearchParams(suche),an=q.getAll('kontur1183')
 return an.length===1&&an[0]==='1'&&['kstreet878','schulter1153'].every(k=>{
   const a=q.getAll(k)
   return !a.length||a.length===1&&a[0]==='0'
 })
})(globalThis.location?.search)
const farbe1183="\n  if(kontur1183>0. && (art==2 || haar) && abs(p.x)<1.17 && -p.z<4.4){\n    float seite1183=1.-smoothstep(.20,.60,abs(abs(p.x)-.55));\n    float tiefe1183=1.-smoothstep(.30,.73,abs(-p.z-(p.x<0.?2.80:3.70)));\n    float hoehe1183=smoothstep(.99,1.30,hoch)*(1.-smoothstep(1.63,1.90,hoch));\n    float rand1183=seite1183*tiefe1183*hoehe1183*(1.-smoothstep(.14,.36,max(max(c.r,c.g),c.b)));\n    if(rand1183>0.){\n      // Der Grauanteil bleibt exakt stehen. Die restliche Farbe wird\n      // umverteilt und auf ihr vorheriges lineares Y normiert.\n      vec3 bunt1183=c-vec3(min(min(c.r,c.g),c.b));\n      vec3 ton1183=p.x<0.?vec3(1.,.16,.55):vec3(.05,.80,.85);\n      vec3 neu1183=bunt1183*ton1183;\n      float gewicht1183=dot(neu1183,eliseY);\n      if(gewicht1183>.00001){\n        vec3 delta1183=neu1183*(dot(bunt1183,eliseY)/gewicht1183)-bunt1183;\n        float spitze1183=max(max(abs(delta1183.r),abs(delta1183.g)),abs(delta1183.b));\n        c+=delta1183*(kontur1183*rand1183*min(1.,.035/max(spitze1183,.00001)));\n      }\n    }\n  }\n"
function pegel1183(id,z){
 if(id!=='kstreet'||z?.sanft!==true||z.moment!=='groove'||!z.frei218||
    z.nah||z.ruht||z.bogen==='handruhe'||z.handschluss||z.wasserruhe||
    z.blitz!=null||z.blitzBand||z.schlaglicht||z.pixel||z.kante||
    z.blendeHalten||z.getragen||z.vier||z.gipfel)return 0
 const w=z.wellenlauf212,G=z.zonen212,S=z.strahler
 if(w?.raum!==id||w.art!=='taste'||w.richtung!==1||w.pruefen||
    !Number.isFinite(w.kraft)||!Number.isFinite(w.lauf)||
    !(w.kraft>0&&w.kraft<=1&&w.lauf>=0&&w.lauf<1/3)||
    G?.length!==4||!S||G[0]?.length!==2||G[1]?.length!==2||
    G[0][0]!==S[1]||G[0][1]!==S[2]||G[1][0]!==S[0]||G[1][1]!==S[3])return 0
 for(const h of G[0])if(!(h?.farbe?.length===3&&h.farbe[0]===0&&h.farbe[1]===0&&h.farbe[2]===0))return 0
 for(const h of G[1])if(!(Number.isFinite(h?.winkel)&&h.winkel>0&&h.farbe?.length===3&&
     h.farbe.every(c=>Number.isFinite(c)&&c>=0)&&Math.max(...h.farbe)>1e-5))return 0
 const x=3*w.lauf
 // Nur die bestehende weiche Welle. Keine zweite Uhr und kein Puls.
 return .56*Math.min(1,w.kraft/.52)*(1-x*x*(3-2*x))
}
const wahl870=new URLSearchParams(globalThis.location?.search).getAll('pultkante870')
const an870=wahl870.length===1&&wahl870[0]==='1'
import {suchstand213} from "../einstellungen.js"
 
// Lampengewichte und Belichtung. Alle Oberflächen und die Luft bleiben linear.
import * as T from 'three'

const u = value => ({value})
const folge = ['+x','-x','+z','-z','-y','+y'] // Three: rechts, links, oben, unten, Pult, hinten
const helligkeit = (r,g,b) => .2126*r + .7152*g + .0722*b
const positiv = x => x > 0 && Number.isFinite(x) ? x : 0
const halb = x => T.DataUtils.toHalfFloat(Math.min(64, positiv(x)))

// Wie in spiel/bild/sonden.js jeden Kanal in seiner Messrichtung belassen.
// Einzelne Messpunkte im Scheinwerferkegel auf ihre Umgebung begrenzen.
// Die Originaldaten gehören der Bühne und bleiben unverändert.
function vorbereiten(S, gruppen, zeile, breite) {
  const reihe = folge.map(n => S.richtungen.indexOf(n))
  const nx = S.x.length, ny = S.y.length
  if (reihe.includes(-1) || nx < 2 || ny < 2) throw Error('Sonden ohne Raumachsen')
  const punkte = []
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = new Float32Array(gruppen.length * 18)
    const p = (j*nx+i)*18
    gruppen.forEach(({name}, g) => {
      const G = S.gruppen[name]
      if (!G) return
      const peak = a => Math.max(G[a], G[a+1], G[a+2])
      for (let r=0; r<6; r++) {
        const a = p + reihe[r]*3
        const nachbar = Math.max(i ? peak(a-18) : 0, i+1<nx ? peak(a+18) : 0,
          j ? peak(a-18*nx) : 0, j+1<ny ? peak(a+18*nx) : 0)
        const f = Math.min(1, (2*nachbar+.02) / Math.max(peak(a), 1e-8))
        for (let c=0; c<3; c++) k[g*18+r*3+c] = positiv(G[a+c]*f)
      }
    })
    punkte.push({x:S.x[i], tiefe:S.y[j], hoehe:S.z?.[j]??1.6, licht:{K:k}, index:4*((j+zeile)*breite+i)})
  }
  return punkte
}

// Das breit gestreute Licht außerhalb der scharfen Lichtkegel entspricht
// menschen.js. Der gerichtete Anteil selbst wird pixelgenau in Salt berechnet.
function streuung(m,L,heads) {
  for (const h of heads) {
    if (h.schein===0 || !(h.colour.x+h.colour.y+h.colour.z>1e-5)) continue
    const x=h.position.x-m.x, y=h.position.y-m.hoehe, z=h.position.z+m.tiefe
    const a=h.position.x-h.target.x, b=h.position.y-h.target.y, c=h.position.z-h.target.z
    const q=x*x+y*y+z*z, l=Math.sqrt(q)
    const cos=(x*a+y*b+z*c)/(l*Math.sqrt(a*a+b*b+c*c)+1e-7)
    if (!(cos>.56 && l>.01)) continue
    const f=cos**18*.038*(h.schein??1)/(q+1)
    for (let r=0; r<6; r++) {
      const v = r<2 ? x : r<4 ? y : z
      const w=f*(.15+Math.max(0, r%2 ? -v : v)/l)
      L[4*r]+=h.colour.x*w
      L[4*r+1]+=h.colour.y*w
      L[4*r+2]+=h.colour.z*w
    }
  }
}

// Das Messraster wechselt mit dem Raum. Seine Textur und alle Uniformobjekte
// behalten ihre Identität, auch wenn gerade ein Übergangsraum ohne Gäste läuft.
// Sechs Spalten reichen für das obere Feld in Elise, acht Zeilen für die Halle.
const w=6, hoch=8, h=12
const eins=x=>Math.max(0,Math.min(1,x))
const glatt=x=>{x=eins(x);return x*x*(3-2*x)}
const farbe=[0,0,0]
const richtungen=['lampeR','lampeL','lampeO',null,'lampeV','lampeH']

// Ein reguläres Texel entspricht einer Sonde. Skalierung und Offset je
// Intervall transformieren die unregelmäßigen Abstände in eine Summe
// von linearen Rampen. Der Abstand zum letzten Punkt ist keine Konstante.
function achsen(U,S,oben) {
  const block=oben?24:0
  for(const [a,offset] of [[S.x,0],[S.y,5]]){
    for(let i=0;i<a.length-1;i++){
      const d=a[i+1]-a[i],k=offset+i
      const j=block+8*(k>>2)+(k&3)
      U[j]=1/d
      U[j+4]=-a[i]/d
    }
  }
}
function gueltig(S,zeilen) {
  const achse=(a,n)=>a?.length>=2 && a.length<=n && a.every((v,i)=>Number.isFinite(v) && (!i||v>a[i-1]))
  return !!S?.gruppen && achse(S.x,w) && achse(S.y,zeilen) && folge.every(n=>S.richtungen?.includes(n))
}
function stelle(a,x){
  let i=0
  while(i<a.length-2&&x>a[i+1])i++
  return i+eins((x-a[i])/(a[i+1]-a[i]))
}

const parameter236=new URLSearchParams(suchstand213).getAll('xrampe236')
const xrampe236=parameter236.length===1&&parameter236[0]==='1'
const glRaster=`
uniform vec4 b166Raster[12];
uniform vec3 b166UV;
uniform vec4 b166Raum;
vec2 b166Koordinate(vec3 p){
  // Konstante Adressen für ANGLE. Nur die obere Bühne hat sechs
  // Spalten und dort genügen drei Abstände in der Tiefe.
  if(vBoden>1.8 && b166Raum.w>0.){
    vec4 a=clamp(p.x*b166Raster[6]+b166Raster[7],0.,1.);
    vec4 b=clamp(vec4(p.x,-p.zzz)*b166Raster[8]+b166Raster[9],0.,1.);
    return vec2(dot(a,vec4(1.))+b.x,8.+b.y+b.z+b.w);
  }
  vec4 a=clamp(p.x*b166Raster[0]+b166Raster[1],0.,1.);
${xrampe236?"  vec3 b=clamp(-p.zzz*b166Raster[2].yzw+b166Raster[3].yzw,0.,1.);\n  vec4 c=clamp(-p.z*b166Raster[4]+b166Raster[5],0.,1.);\n  return vec2(dot(a,vec4(1.)),b.x+b.y+b.z+dot(c,vec4(1.)));":"  vec4 b=clamp(vec4(p.x,-p.zzz)*b166Raster[2]+b166Raster[3],0.,1.);\n  vec4 c=clamp(-p.z*b166Raster[4]+b166Raster[5],0.,1.);\n  return vec2(dot(a,vec4(1.))+b.x,b.y+b.z+b.w+dot(c,vec4(1.)));"}
}
`

// Die vorgegebene Sonnenrichtung und die breiten Reflexe der ursprünglichen
// Lichtregie ergänzen die Sonden. Nur der stärkste Sonnenstand setzt die Kante.
function sonnenlicht(m,L,s,w){
  if(!s)return
  const an=eins(w[3*s.i])
  const streif=.3+.7*glatt(.5+.9*Math.sin((m.x*1.3+m.tiefe*.9)*2.1))
  const k=s.rechts?0:4
  for(let c=0;c<3;c++){
    const e=eins(w[3*s.i+c])*streif
    L[k+c]+=e*1.15
    L[20+c]+=e*.32
    L[8+c]+=e*.22
    L[4-k+c]*=1-.45*an
    L[16+c]*=1-.22*an
  }
}

// Die Anteile der LED-Decke in Waterbridge kommen über die 24 gewichteten
// LED-Gruppen bereits mit den 70 Feldern an. Kein zweiter GPU-Lesezugriff.
function reihen(id,m,L,z,W,decke,hell,haken){
  const gegen=z?.gegenlicht, q=gegen?.reihen
  if(q?.length>=3){
    const t=Math.max(0,Math.min(1.999,(9-m.tiefe)/2.2)),i=Math.floor(t)
    const f=q[i]+(q[i+1]-q[i])*(t-i)
    for(let c=0;c<24;c++)L[c]*=f
  }
  const rand=z?.randlicht?.name===id?z.randlicht:null
  if(id==='barn' && !z?.front && !rand?.gesicht)gegen?.vonLinks?.(m,L,decke,m.tiefe)
  if(id==='trezor' && gegen?.gast297===true && z.moment==='einlass' &&
      !z.front && !z.schlaglicht && z.blitz==null && !z.blitzBand && !z.blendeHalten &&
      !z.pixel && !z.kante && !rand?.gesicht && m.hoehe<=2 && m.tiefe<=4.15)
    gegen.vonLinks(m,L)
  if(id==='berghall')gegen?.streiflichtEinlass?.(m,L,W,decke,m.tiefe)
  z?.front?.beleuchte?.(m,L,hell)
  if(rand?.gesicht)rand.vomPult?.(m,L,W,hell,haken.nahbild?.lampen)
  if(rand?.warm)rand.vonOben?.(m,L,W,hell)
  const k=z?.kante
  if(k?.kraft>0&&k.farbe){
    const f=k.kraft*(1-glatt((m.tiefe-3.9)/1.3))
    for(let c=0;c<3;c++){
      L[8+c]+=.55*k.farbe[c]*f
      L[20+c]+=.8*k.farbe[c]*f
    }
  }
}

// Lichtsonden messen die Helligkeit einer matten weißen Karte (E / pi).
// Auf der Vorderseite bis zum Knie linear belassen. Danach schließt
// sich die Kurve stetig an und hat dieselbe obere Grenze wie zuvor.
function schulter(x,knie){
  if(x<=knie)return 1
  const rest=x-knie
  return 1-rest*rest/(x*(rest+1-knie))
}

// Eigener Rückwurf der beiden beleuchteten Decks. Er folgt den realen
// Lichtgruppen. Im Dunkeln, hinten und auf der Empore wirkt er nicht.
// Ein Beitrag pro Sonde und Bild, keine Lichtquelle pro Figur.
function streifband(id,m,L,decke,nacht,mal,deck870){
 const halle=id==='berghall'
 if((!halle && id!=='kisskat' && !deck870) || m.hoehe>1.92 || m.tiefe>=4.55 || decke<=0 || mal<=0)return
 const x=Math.abs(m.x)
 const platz=(1-glatt((m.tiefe-2.28)/2.05))*(1-glatt((x-2.24)/2.36))
 if(platz<=0)return
 const seite=m.x>0?4:0
 const f=platz*Math.min(1,mal)*nacht
 const kraft=deck870|| (halle?Math.min(.34,1.9*decke):Math.min(.061,.155*decke))
 const lux=helligkeit(L[16],L[17],L[18])
 const leise=k=>k*k/(k+lux+.000001)
 const rueck=f*leise(kraft)
 const r=rueck*(deck870?.81:halle?.73:.97), g=rueck*(deck870?.91:halle?.93:.55), b=rueck*(deck870?1.04:halle?1.17:1.55)
 L[16]+=r; L[17]+=g; L[18]+=b
 L[seite]+=.39*r; L[seite+1]+=.39*g; L[seite+2]+=.39*b
 L[12]+=.23*r; L[13]+=.23*g; L[14]+=.23*b
}

function lichtfeld(haken) {
  let ort870=null
  const reflexe214=new URLSearchParams(suchstand213).get("zug218")==="1"?reflex214(haken):new URLSearchParams(suchstand213).get("reflex214")==="1"?reflex214():null
  const {plate:P}=haken
  const daten=new Uint16Array(w*6*h*4)
  const tex=new T.DataTexture(daten,w*6,h,T.RGBAFormat,T.HalfFloatType)
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.name='B166 · sechs Richtungen, Hauptraum und obere Bühne'
  const raster=new Float32Array(48)
  const uniform={b166Raster:u(raster),b166UV:u(new T.Vector3()),b166Raum:u(new T.Vector4())}
  const rand320=new Float32Array(6)
  let kL328=-1,kR328=-1
  const L=new Float32Array(24), feld=new Float32Array(24*8)
  const summe=new Float64Array(3)
  const himmel=new Float32Array(3), pult=[.92,1,1.12]
  let S,G,R,id,art,punkte,aktiv,sonnen,uv,geladen,alt,gruppe,laterne232=-1
  function raum(d){
    if(!d)return
    if(d===geladen && d.raum?.sonden_oben===alt && P.groups===gruppe && S===d.raum?.sonden)return
    if(xrampe236&&d.raum?.sonden?.x?.length>5)throw Error('X-Rampe 236, zu viele Hauptspalten in '+d.id)
    geladen=d;gruppe=P.groups;id=d.id
    ort870=an870?plan870(id,P):null
    R=d.raum??{}
    alt=R.sonden_oben
    S=gueltig(R.sonden,hoch)?R.sonden:null
    G=gueltig(alt,h-hoch)?alt:null
    const winter=id==='housegarden'
    art={nacht:winter ? .35:1,farbe:winter ? .7:1.15,pult:.18,hinten:.2,
      relief:winter ? .45:1,umriss:id==='kisskat'?1:.58,fall:winter||id==='barn' ? .25:id==='kisskat' ? .4:.65,...R.menge}
    if(id==='elise-indoor'){art.umriss=1;art.farbe=1}
    // Gang und Hof besitzen keine Posensonden. Für den kurzen Übergang
    // bleiben alle Kacheln schwarz. Ein aktiver Raum ohne Messdaten erhält
    // nur eine Schätzung aus den aktuell gemessenen Gruppenmitteln.
    const ersatz={x:[-4,4],y:[2,12],z:[1.6,1.6],gruppen:{},richtungen:folge}
    const haupt=S??ersatz
    raster.fill(0);daten.fill(0);tex.needsUpdate=true
    achsen(raster,haupt,false)
    punkte= !S && (id==='gang'||id==='hof') ? [] : vorbereiten(haupt,gruppe,0,6*w)
    if(G){achsen(raster,G,true);punkte.push(...vorbereiten(G,gruppe,hoch,w*6))}
    if(xrampe236&&(raster[8]!==0||raster[12]!==0)){
      geladen=null
      throw Error('X-Rampe 236, fünfte Hauptrampe belegt in '+id)
    }
    aktiv=new Int32Array(gruppe.length)
    const sonne=R.sonne
    sonnen=gruppe.flatMap(({name},i)=>sonne && (sonne.gruppe===name||sonne.mehr?.includes(name)) ?
      [{i,rechts:!!sonne.rechts?.includes(name)}]:[])
    uv=gruppe.findIndex(g=>g.name==='schwarzlicht')
    kL328=id==='barn'&&S ? 3*gruppe.findIndex(g=>g.name==='lichterkette_2'):-1
    kR328=id==='barn'&&S ? 3*gruppe.findIndex(g=>g.name==='lichterkette_1'):-1
    laterne232=id==='kstreet'&&S ? 3*gruppe.findIndex(g=>g.name==='laternen_vorn'):-1
    uniform.b166UV.value.set(0,0,0)
    uniform.b166Raum.value.set(art.umriss,art.relief,art.fall,G?1:0)
  }
  // Die Story liest die gleichen fünf Lampen wie der Fragmentshader, vor
  // einer eventuellen Akzentuierung durch einen persönlichen Auftritt.
  function sonden(p,U){
    const oben=!!G&&(p.oben||p.z>1.8),r=oben?G:S
    const x=r?stelle(r.x,p.x):0, y=r?stelle(r.y,p.y):0
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
    const basis=4*(i+((oben?hoch:0)+j)*6*w), schritt=w*6*4
    const f=T.DataUtils.fromHalfFloat
    for(let k=0;k<6;k++){
      const t=U[richtungen[k]]?.value
      if(k===3||!t)continue
      for(let c=0;c<3;c++){
        const o=basis+4*w*k+c
        const l=f(daten[o]),rl=a>0?f(daten[o+4]):l
        const v=b>0?f(daten[o+schritt]):l,rv=a>0&&b>0?f(daten[o+schritt+4]):v
        farbe[c]=(l+(rl-l)*a)*(1-b)+(v+(rv-v)*a)*b
      }
      t.set(...farbe)
    }
  }
  function update(z,belichtung) {
    if(!geladen)return
    if(P.groups!==gruppe || geladen.raum?.sonden_oben!==alt || (!S && R.sonden?.gruppen))raum(geladen)
    const W=P.weights, heads=haken.lichter.heads
    const hof328=id==='barn'&&z?.hof328&&z.moment==='einlass'&&!z.blitzBand&&z.blitz==null&&
      !z.schlaglicht&&!z.blendeHalten&&!z.kante&&!z.laser&&!z.pixel&&z.hof328
    const impuls321=laterne232>=0?leuchten321(z,id,W,laterne232):0
    const antwort232=laterne232>=0?ruecklicht232(z):0
    let sonne=null
    for(const s of sonnen)if(W[3*s.i]>(sonne?W[3*sonne.i]:.01))sonne=s
    const dunkel=1-(sonne?eins(W[3*sonne.i]):0)
    const nacht=art.nacht*dunkel
    const bunt=1+.5*(art.farbe-1)*dunkel
    if(uv>=0)uniform.b166UV.value.fromArray(art.schwarzlicht??[.35,.25,1])
      .multiplyScalar(Math.max(0,W[uv*3],W[uv*3+1],W[uv*3+2]))
    // Wie die Originalmenge die hellsten Felder im oberen Teil der Raumplatte
    // messen. Das schwache Pultlicht geht zusammen mit dem Raum aus.
    feld.fill(0)
    himmel.fill(0)
    let decke=0, zahl=0
    for (let g=0; g<P.groups.length; g++) {
      const M=P.groups[g].map, k=g*3
      // Beim Einlass und im Hold sind zahlreiche Gruppen wirklich aus.
      // Auch kleinste von Null verschiedene Gewichte bleiben in der Messung.
      if (W[k]===0 && W[k+1]===0 && W[k+2]===0) continue
      aktiv[zahl++]=k
      if (!M || W[k]+W[k+1]+W[k+2]<1e-5) continue
      for (let j=0; j<feld.length && 3*j+2<M.length; j++) {
        const r=M[3*j]*W[k], gr=M[3*j+1]*W[k+1], b=M[3*j+2]*W[k+2]
        feld[j]+=helligkeit(r,gr,b)
        himmel[0]+=r
        himmel[1]+=gr
        himmel[2]+=b
      }
    }
    for (const f of feld) decke=Math.max(decke,f)
    const y=helligkeit(himmel[0],himmel[1],himmel[2])
    for (let c=0; c<3; c++) himmel[c]=y>1e-7?Math.min(2.4,himmel[c]/y):1
    const gegen=z?.gegenlicht, mal=gegen?.mal??1
    const deck870=ort870?leistung870(ort870,W,z,decke):0
    const limitVorn=decke>0 ? Math.max(.035,decke*(.24+(art.vorn??.14))) : 1.15
    const limitRand=decke>0 ? Math.max(.035,decke*(.40+(art.rand??.23))) : 1.15
    const tor320=S&&decke>0&&z?.tor320&&sammle320(z,id,rand320,limitRand,belichtung)
    const wellen214=reflexe214?.lese(z,id,nacht)
    for (const m of punkte) {
      L.fill(0)
      const K=m.licht.K
      for(let g=0; g<zahl; g++) {
        const k=aktiv[g], rot=W[k], gruen=W[k+1], blau=W[k+2]
        const mittel=!S && gruppe[k/3].mean
        if(mittel){
          for(let i=0;i<24;i+=4){
            L[i]+=mittel[0]*rot/.22
            L[i+1]+=mittel[1]*gruen/.22
            L[i+2]+=mittel[2]*blau/.22
          }
          continue
        }
        for(let i=0,a=6*k; i<24; i+=4,a+=3) {
          L[i]+=K[a]*rot
          L[i+1]+=K[a+1]*gruen
          L[i+2]+=K[a+2]*blau
        }
      }
      if(antwort232>0)antworte232(m,L,K,W,laterne232,antwort232)
      streuung(m,L,heads)
      sonnenlicht(m,L,sonne,W)
      const nah=Math.max(0,Math.min(1,(4.6-m.tiefe)/1.6))
      const vorne=helligkeit(L[16],L[17],L[18])
      // Abnehmender Raumwinkel der Tischfläche in den ersten Reihen.
      // Kein Sockel und keine Abhängigkeit von der automatischen Blende.
      const abstand=Math.max(0,m.tiefe-2.2)
      const sicht=(1-glatt((m.tiefe-3.8)/2.6)) / (1+.28*abstand*abstand+.078*m.x*m.x)
      const seite=m.x>0?4:0
      const seitlich=.15*Math.min(1,Math.abs(m.x)*.5)
      const tag=1-nacht
      const fehlt=Math.max(0,decke*art.pult*nah*mal-vorne)*nacht
      const tisch=(id==='elise-indoor' ? .095 : .055*(art.vorn??.14)/.14)*nacht
      for (let c=0; c<3; c++) {
        // Bildschirme, Glas und Decks streuen nach vorn, von leicht
        // unterhalb und zu den Rändern hin von der Mitte. Bei Tageslicht
        // kommt die Farbe dieser Reflexion aus der gemessenen Himmelsseite.
        const f=fehlt*(.75*pult[c]+.25*himmel[c])
        const deck=nah*decke*tisch*(.75*pult[c]+.25*himmel[c])
        const reflex=sicht*(.075*Math.min(L[8+c],2*vorne+.6*decke)*tag+
          .12*L[16+c]+.42*deck+.12*f)
        L[16+c]+=f+deck+.48*reflex
        L[12+c]+=reflex
        L[seite+c]+=seitlich*reflex
        const kante=(decke*art.hinten*mal*himmel[c]+(gegen?.dazu??0)+(gegen?.kante?.[c]??0))
          *nacht*(1-.6*Math.max(0,Math.min(1,(m.tiefe-5)/4)))
        L[20+c]+=kante
        L[8+c]+=.4*kante
      }
      reihen(id,m,L,z,W,decke,belichtung,haken)
      streifband(id,m,L,decke,nacht,mal,deck870)
      if(hof328)kette328(m,L,W,kL328,kR328,hof328)
      if(impuls321>0)spiegel321(m,L,W,laterne232,impuls321)
      if(tor320)streife320(m,L,rand320)
      const lokalerRand234=wellen214?(reflexe214.wurf(m,L,limitRand)||0):0
      summe.fill(0)
      for(let r=0; r<6; r++) {
        const i=4*r, j=m.index+4*w*r
        const a=positiv(L[i]), b=positiv(L[i+1]), c=positiv(L[i+2])
        const limit=(r===4 ? limitVorn : limitRand)+((r<=2)?lokalerRand234:0)+(id==='berghall' && r===4 && decke>0 ? .29*nah:0)
        const y=helligkeit(a,b,c), x=y*nacht/limit
        // Sanftere Kompression der vorderen Halbkugel. Die Decke und
        // die Gegenlichter behalten die bisherige Wirkung im Hintergrund.
        const knie=r===4 ? .12+.29*sicht : (r===3 ? .23:.086)*sicht
        const f=knie>0 ? schulter(x,knie) : 1/(1+x)
        const rot=Math.max(0,y+(a-y)*bunt)*f
        const gruen=Math.max(.24*rot,(y+(b-y)*bunt)*f)
        const blau=Math.max(.24*rot,(y+(c-y)*bunt)*f)
        daten[j]=halb(rot)
        daten[j+1]=halb(gruen)
        daten[j+2]=halb(blau)
        summe[0]+=rot; summe[1]+=gruen; summe[2]+=blau
        if (r===1) {
          const quer=halb(helligkeit(summe[0],summe[1],summe[2]))
          daten[m.index+3]=daten[j+3]=quer
        }
      }
      // Sechs freie Alphakanäle pro Messort. X trägt die Helligkeit beider
      // Seiten, Y und ±Z die Summe aller sechs Farben. Bilineare Filterung
      // und Addition sind vertauschbar. Das erste RGB-Feld bleibt unverändert.
      const a=m.index+3, d=4*w
      daten[a+2*d]=daten[a+3*d]=halb(summe[0])
      daten[a+4*d]=halb(summe[1])
      daten[a+5*d]=halb(summe[2])
    }
    tex.needsUpdate=true
  }
  raum(haken.raum)
  return {tex,uniform,raum,sonden,update}
}

function koerper(haken) {
  return `
precision highp float;
precision highp int;
in vec3 vWelt, vNormal, vFarbe;
in vec2 vUV;
in float vFoto;
flat in float vArt, vBoden;
in float vAlpha;
${glRaster}
uniform sampler2D uGesicht, eliseSonden;${an2094?"uniform float saum2094;":''}${an1183?'uniform float kontur1183;':''}
uniform float uNetz;
uniform vec2 elisePixel;
layout(location=0) out highp vec4 eliseFarbe;
${haken.glsl.licht}
${haken.glsl.nebel}

#ifndef FERN
#define FERN 0
#endif
const vec3 eliseY=vec3(.2126,.7152,.0722);
float spitze(vec3 c){return max(c.r,max(c.g,c.b));}
vec3 achse(vec3 s){return s*inversesqrt(max(1.e-10,dot(s,s)));}
vec3 messung(vec2 uv, float k) {
  return textureLod(eliseSonden,uv+vec2(k/6.,0.),0.).rgb;
}
vec3 weichBegrenzt(vec3 c, float maxwert) {
  return c/(1.+max(0.,spitze(c)-.35*maxwert)/maxwert);
}
// Halbvektor und Glanz nur auf der dem Strahler zugewandten Seite.
// Der Exponent sinkt bei kleinen, stark gekrümmten Dreiecken gegen Funkeln.
float lack(vec3 n,vec3 v,vec3 l,float k) {
  float h=clamp(dot(n,achse(v+l)),0.,1.);
  return pow(h,k)*smoothstep(0.,.28,dot(n,l));
}

void main() {
  if(vAlpha<1. && vAlpha<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
  vec3 p=vWelt, n=achse(vNormal), v=achse(cameraPosition-p);
  if (!gl_FrontFacing) n=-n;
  float nv=clamp(dot(n,v),0.,1.);
  float rand=(1.-nv)*(1.-nv);
  float meter=1./max(gl_FragCoord.w,1.e-5);
  float hoch=p.y-vBoden;
  float fern=smoothstep(3.2,12.,meter);
  if(uNetz>.5){eliseFarbe=vec4(mix(vec3(.62,.82,.77),vec3(.1,.4,.38),fern)*(.3+.70*nv),1.);return;}
  int art=int(vArt+.5);
  bool haut=art==0, haar=art==4, metall=art==5, auge=art==1, glas=art==8;
  vec3 farbe=max(vFarbe,vec3(0.));
  vec2 dx=dFdx(vUV),dy=dFdy(vUV);
  if (vFoto>.001) {
    vec4 foto=textureGrad(uGesicht,clamp(vUV,0.,1.),dx,dy);
    farbe=mix(farbe,foto.rgb,clamp(vFoto*foto.a,0.,1.));
  }
  float rau=haar?20.:(art==2?10.:(art==3||art==7?42.:(metall||glas||auge?105.:30.)));
  float kraft=haut ? .065:(haar ? .074:(art==2 ? .022:(metall ? .55:(auge||glas ? .34:(art==3 ? .115:.052)))));
  vec3 a=dFdx(n),b=dFdy(n);
  float glatt=inversesqrt(1.+rau*.20*(dot(a,a)+dot(b,b)));
  rau=max(6.,rau*glatt);
  vec3 glanz=metall?mix(vec3(.25),farbe,.75):vec3(1.);
  glanz*=kraft*glatt*(.84+.6*rand)*b166Raum.y;

  // Eine weiße, matte Fläche steht mit der jeweiligen Normale am Messpunkt.
  // Entlang der Achsen genau ihr Messwert, dazwischen der Ambient Cube.
  vec2 uv=(b166Koordinate(p)+vec2(.5))/vec2(textureSize(eliseSonden,0));
  vec3 w=n*n;
#if FERN > 0
  // Richtungen mit Gewicht Null brauchen keinen Texturzugriff. Für den
  // Saum bleiben hinten und der positive Anteil von oben in beiden Stufen.
  vec4 X=textureLod(eliseSonden,uv+vec2(n.x>0.?0.:1./6.,0.),0.);
#if FERN == 1
  vec4 O=textureLod(eliseSonden,uv+vec2(2./6.,0.),0.);
#else
  vec4 O=textureLod(eliseSonden,uv+vec2(n.y>0.?2./6.:3./6.,0.),0.);
#endif
  vec4 V=textureLod(eliseSonden,uv+vec2(4./6.,0.),0.);
  vec4 H=textureLod(eliseSonden,uv+vec2(5./6.,0.),0.);
  vec3 gesamt=vec3(O.a,V.a,H.a);
  vec3 summe=gesamt/6., vo=V.rgb, hi=H.rgb, seite=X.rgb;
#if FERN == 1
  vec3 ob=O.rgb, un=messung(uv,3.);
  vec3 oben=n.y>0.?ob:un;
  vec3 andere=max(vec3(0.),gesamt-ob-un-vo-hi-seite);
  vec3 re=n.x>0.?seite:andere, li=n.x>0.?andere:seite;
#else
  vec3 oben=O.rgb;
#endif
  vec3 weich=seite*w.x+oben*w.y+(n.z>0.?vo:hi)*w.z;
#else
  vec3 re=messung(uv,0.),li=messung(uv,1.),ob=messung(uv,2.);
  vec3 un=messung(uv,3.),vo=messung(uv,4.),hi=messung(uv,5.);
  vec3 summe=(re+li+ob+un+vo+hi)/6.;
  vec3 seite=n.x>0.?re:li, oben=n.y>0.?ob:un;
  vec3 weich=seite*w.x+oben*w.y+(n.z>0.?vo:hi)*w.z;
#endif
  // Streulicht im Gesicht folgt der Farbe der tatsächlichen Lampen.
  vec3 ton=mix(farbe,vec3(dot(farbe,eliseY)),haut ? .10:.025);
  vec3 strahl=ton*mix(weich,summe,haut ? .135:(haar ? .05:.07));
#if FERN == 0
  if(haut||auge){
    // Breiter Reflex der Pultfläche. Die Hornhaut bildet sie schmaler ab.
    // Seine Energie kommt aus der vorderen Sonde und verschwindet mit ihr.
    vec3 zumPult=vec3(-p.x,1.03-p.y,-1.12-p.z);
    float treff=dot(n*(2.*nv)-v,achse(zumPult));
    float form=auge ? smoothstep(.86,.99,treff) : smoothstep(.54,.96,treff);
    strahl+=vo*(form*(auge ? .063:.017)*(1.-fern)*b166Raum.y);
  }
#endif
#if FERN >= 2
  // Die Richtung des Glanzes folgt auch hinten den Messwerten. Nur seine
  // Farbe folgt dem lokalen Mittel. Die Helligkeit bleibt die des jeweils
  // stärkeren Halbraums, gewichtet wie in der Nahansicht.
  float seitlich=X.a, senkrecht=dot(gesamt-vo-hi,eliseY)-seitlich;
  vec3 richtung=vec3((n.x>0.?1.:-1.)*(2.*dot(seite,eliseY)-seitlich),
                     (n.y>0.?1.:-1.)*(2.*dot(oben,eliseY)-senkrecht),dot(vo-hi,eliseY));
  vec3 l=achse(richtung);
  // max(a,b) = (a+b+abs(a-b))/2. Die rekonstruierte Summe reicht,
  // um den Glanz der sechs Richtungen ohne zwei weitere RGB-Zugriffe zu bestimmen.
  vec3 paare=vec3(seitlich,senkrecht,dot(vo+hi,eliseY));
  float glanzlicht=.5*dot(l*l,paare+abs(richtung));
  vec3 akzent=summe*(max(0.,glanzlicht)/max(.000001,dot(summe,eliseY)));
#else
  vec3 richtung=vec3(dot(re-li,eliseY),dot(ob-un,eliseY),dot(vo-hi,eliseY));
  vec3 l=achse(richtung);
  vec3 q=l*l;
  vec3 akzent=(l.x>0.?re:li)*q.x+(l.y>0.?ob:un)*q.y+(l.z>0.?vo:hi)*q.z;
#endif
  // Nur eine tatsächlich stärkere Richtung erzeugt gerichteten Glanz.
  float gerichtet=clamp(length(richtung)/(dot(summe,eliseY)*2.5+.0001),0.,1.);
  strahl+=akzent*glanz*gerichtet*lack(n,v,l,rau*.62);
  // Ein dunkler Stoffrand streut vor einer hellen Lampe fein zurück.
  // Der Rücken bekommt keine erfundene Lichtquelle auf der Kameraseite.
  vec3 saum=hi*.56+oben*max(n.y,0.)+seite*abs(n.x);
  strahl+=rand*mix(1.,b166Raum.x,fern)*(haar ? .40:(haut ? .16:.099))*saum*(.36+ton);

  if(art==2 || art==6){
    float hell=smoothstep(.35,.8,min(ton.r,min(ton.g,ton.b)));
    strahl+=b166UV*hell*.36;
  }
  vec3 direkt=vec3(0.);${an2094?"\n  float band2094=0.;\n  vec3 licht2094=vec3(0.);\n  if(saum2094>0. && art==2 && rand>.16){\n    float radius2094=length(vec2(abs(p.x)-1.80,p.z+5.83)/vec2(.75,.95));\n    band2094=saum2094*smoothstep(.16,.68,rand)\n        *smoothstep(1.05,1.30,hoch)*(1.-smoothstep(1.51,1.68,hoch))\n        *(1.-smoothstep(.44,1.,radius2094));\n  }":''}
#ifdef NAHLICHT
  if(nahAn>.5){
    vec4 H=nahDirekt(p,n);
    direkt+=H.rgb*ton+H.a*glanz;
  }
#endif
  {
    for(int i=0;i<saltMoverCount;i++){
#ifdef NAHLICHT
      if(nahAn>.5 && i>=nahAb)break;
#endif
      vec3 d=saltMoverPos[i].xyz-p;
      float lichtseite=dot(n,d);
      if(lichtseite<=0.)continue;
      vec3 lux=saltMover(i,p,n);
      if(spitze(lux)<=0.)continue;
      float frei=saltScreen(saltMoverPos[i].xyz,p);
      vec3 dir=achse(d);
      direkt+=lux*frei*(ton+glanz*2.35*lack(n,v,dir,rau)+rand*(haar ? .23:.065));${an2094?"\n      if(band2094>0.){\n        vec3 ziel2094=vec3(sign(p.x)*1.80,1.48,-5.83);\n        vec3 ort2094=saltMoverPos[i].xyz;\n        vec3 q2094=saltMoverAim[i]*(ziel2094-ort2094);\n        if(ort2094.x*p.x>0. && q2094.z>0. &&\n           dot(q2094.xy,q2094.xy)<.0004*q2094.z*q2094.z)\n          licht2094+=lux*frei;\n      }":''}
    }
  }
  if(saltBallCount>0)
    direkt+=saltBall(p,n)*saltScreen(saltBallAt.xyz,p)*(ton+glanz);
${an2094?"\n  if(band2094>0. && spitze(licht2094)>0.){\n    float dunkel2094=1.-smoothstep(.10,.30,spitze(strahl)+spitze(direkt));\n    direkt+=licht2094*(band2094*dunkel2094*min(.045,.018/max(.00001,spitze(licht2094))));\n  }\n":''}  direkt=weichBegrenzt(direkt,1.08);
  // Unter dem Kinn und zwischen den Beinen fehlen weit mehr indirekte
  // Richtungen als an der Oberfläche einer frei liegenden Schulter.
  float unten=1.-smoothstep(.0,.54,hoch);
  float kontakt=1.-.52*unten*clamp(b166Raum.z/.65,.5,1.1)-.23*(1.-smoothstep(.0,.085,hoch));
  float kinn=1.-(haut ? .17:.11)*max(0.,-n.y)*smoothstep(1.05,1.30,hoch);
  vec3 c=(strahl*kinn*kontakt+direkt*mix(.63,1.,kontakt))*(1.12-.29*fern);
  c=weichBegrenzt(max(vec3(0.),c),1.25);
  // Gleiche Strahlentfernung und unterer UV-Ursprung wie RelightPlate.
  // Der Tiefentest gegen die Platte und andere Figuren bleibt nativ.
${an1183?farbe1183:''}  vec4 luft=saltHaze(gl_FragCoord.xy*elisePixel,meter);
  c=c*luft.a+luft.rgb;
  if(any(isnan(c))||any(isinf(c)))c=vec3(0.);
  eliseFarbe=vec4(c,1.);
}
`
}

// Ein gemeinsamer Drawcall für alle sichtbaren Standflächen. Das matte Licht
// der Luft vor dem Boden bleibt erhalten. Der Tiefenpuffer sperrt Körper und
// Pult, der zusätzliche Höhenvergleich auch Löcher im Rost und Stufenkanten.
function kontaktschatten(haken, personen, uniforms) {
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geo.setIndex([0,1,2,0,2,3])
  const anzahl=Math.max(128,personen.length)*3
  const ort=new T.InstancedBufferAttribute(new Float32Array(4*anzahl),4).setUsage(T.DynamicDrawUsage)
  const form=new T.InstancedBufferAttribute(new Float32Array(3*anzahl),3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('eliseOrt',ort)
  geo.setAttribute('eliseForm',form)
  geo.instanceCount=0
  const P=haken.plate.uniforms
  const mat=new T.ShaderMaterial({
    name:'B166 · Bodenkontakt',glslVersion:T.GLSL3,transparent:true,depthWrite:false,
    depthTest:true,toneMapped:false,
    uniforms:{...uniforms,saltGuide:P.saltGuide,saltDepthRange:P.saltDepthRange},
    vertexShader:`
      in vec4 eliseOrt;
      in vec3 eliseForm;
      out vec2 eAt;
      out float eBoden;
      flat out float eKraft;
      void main(){
        eAt=position.xy;
        eKraft=eliseOrt.w;
        vec2 versatz=eAt*eliseForm.xy;
        eBoden=eliseOrt.y+eliseForm.z*versatz.y;
        vec3 p=vec3(eliseOrt.x+versatz.x,eBoden+.012,eliseOrt.z-versatz.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      ${haken.glsl.nebel}
      in vec2 eAt;
      in float eBoden;
      flat in float eKraft;
      uniform sampler2D saltGuide;
      uniform vec2 saltDepthRange, elisePixel;
      layout(location=0) out highp vec4 eFarbe;
      void main(){
        float r=dot(eAt,eAt);
        if(r>=1.)discard;
        vec2 uv=gl_FragCoord.xy*elisePixel;
        vec2 rg=textureLod(saltGuide,uv,0.).rg;
        float z=min(saltDepthRange.y,saltDepthRange.x/max(dot(rg,vec2(65280.,255.)/65535.),1.e-6));
        float hoehe=cameraPosition.y+(eBoden+.012-cameraPosition.y)*z*gl_FragCoord.w;
        float boden=1.-smoothstep(.012,.042,abs(hoehe-eBoden));
        if(boden<=0.)discard;
        vec3 nebel=saltHaze(uv,z).rgb;
        eFarbe=vec4(nebel,boden*eKraft*(1.-r)*(1.-r));
      }
    `
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.name='B166 · Kontaktschatten'
  const kontakt208=new URLSearchParams(suchstand213).get('kontakt208')==='1'
  if(kontakt208)mesh.userData.kontakt208=true
  mesh.frustumCulled=false
  mesh.renderOrder=-2 // transparenter Durchgang nach Platte und Körpern
  haken.szene.add(mesh)
  let n=0,neigung=0,alpha=1
  const zug216=kontakt208&&new URLSearchParams(suchstand213).get('schatten216')==='1'
    ?lichtkamm216(haken):null
  function fleck(x,y,z,rx,ry,k){
    k*=alpha
    if (k<=.002 || n>=anzahl) return
    ort.setXYZW(n,x,z,-y,k)
    form.setXYZ(n++,rx,ry,neigung)
  }
  function update(id,z){
    const kamm216=zug216?.lese(z,id)
    n=0
    for(const p of personen){
      const boden=p.z??0
      if(boden+.02>=haken.kamera.position.y || p.visible===false) continue
      neigung=id==='kstreet'||id==='barn' ? -.035 : 0
      alpha=eins(p.alpha??1)
      const mass=Math.min(1.25,Math.max(.7,p.grosse||1))
      const paar=p.fuesse,mitte208=n
      fleck(p.x,p.y,boden,mass*.53,mass*.43,paar?.length ? .26 : .42)
      if(!paar)continue
      const folgt208=kontakt208&&n>mitte208
      let x208=0,y208=0,last208=0
      for(const fuss of paar){
        if(!fuss || !Number.isFinite(fuss[0]+fuss[1]+fuss[2]))continue
        const grund=boden+neigung*(fuss[1]-p.y)
        const abstand=Math.max(0,fuss[2]-grund-.08)
        const stand208=Math.exp(-10*abstand)
        fleck(fuss[0],fuss[1],grund,.135*mass+abstand*.24,.215*mass,.58*stand208)
        if(folgt208){
          const x=fuss[0]-p.x,y=fuss[1]-p.y
          if(x*x+y*y<mass*mass){
            x208+=x*stand208;y208+=y*stand208;last208+=stand208
          }
        }
      }
      if(last208>0){
        // Der feste Anteil verhindert Sprünge, wenn beide Füße angehoben sind.
        // Der radiale Begrenzer hält den Standpunkt auch bei großen Schritten.
        const f=.72/(1+last208+6*(x208*x208+y208*y208)/(mass*mass))
        let x=p.x+f*x208,dy=f*y208
        if(kamm216){
          zug216.treffer(p,boden,mass,last208)
          x+=zug216.x;dy+=zug216.y
        }
        ort.setXYZ(mitte208,x,boden+neigung*dy,-p.y-dy)
      }
    }
    geo.instanceCount=n
    mesh.visible=n>0
    if(n){ort.needsUpdate=true;form.needsUpdate=true}
  }
  return {update,dispose(){mesh.removeFromParent();mat.dispose();geo.dispose()}}
}

export function licht(haken, personen=[]) {
  const feld=lichtfeld(haken)
  let id=haken.raum?.id
  const uniforms={...haken.uniforms,...feld.uniform,elisePixel:haken.optik?.uniforms?.pixel??u(new T.Vector2(1/haken.breite,1/haken.hoehe)),eliseSonden:u(feld.tex)}
  if(an1183)uniforms.kontur1183=u(0)
  if(an2094)uniforms.saum2094=u(0)
  if(an2351)uniforms.rand2351=u(new Float32Array(2))
  const schatten=kontaktschatten(haken,personen,uniforms)
  function raum(d){
    if(!d)return
    id=d.id
    feld.raum(d)
    if(an2351)uniforms.rand2351.value.fill(0)
    if(an2094)uniforms.saum2094.value=0
    if(an1183)uniforms.kontur1183.value=0
    schatten.update(id)
  }
  function update(z,zeit,dt,hell){
    // Die LensPass-Belichtung gilt auch für die Menge. hell ist nur für die
    // Kalibrierung der Frontlampen vorgesehen, kein zweiter Farb-Multiplikator.
    feld.update(z,hell)
    if(an2351)lauf2351(id,z,uniforms.rand2351.value)
    if(an2094)uniforms.saum2094.value=pegel2094(id,z)
    if(an1183)uniforms.kontur1183.value=pegel1183(id,z)
    schatten.update(id,z)
  }
  update(null,0,0,1)
  return {uniforms,fragmentShader:koerper(haken),raum,sonden:feld.sonden,update,
    dispose(){schatten.dispose();feld.tex.dispose()}}
}
function reflex214(haken218){
 const profile={
  rombus:[3.55,5.83,10.38,17.04,1.00],berghall:[3.90,5.64,8.95,16.19,1.00],
  'elise-indoor':[3.82,6.21,7.62,9.78,.75],'elise-yard':[4.39,8.45,13.31,18.24,.69],
  barn:[4.11,6.24,8.31,10.04,.45],sunrise:[4.15,5.67,7.36,8.81,.58],
  kisskat:[3.64,4.74,6.55,10.52,.73],kstreet:[3.74,5.65,8.46,10.68,.78],
  housegarden:[3.51,4.53,5.88,6.79,.71]
 }
 if(haken218)return kante218(haken218,profile)
 const licht=new Float32Array(16)
 let plan,innen
 function lese(z,id,nacht){
  if(!z)return false
  const w=z.wellenlauf212,g=z.zonen212
  if(!w||!g||g.length!==4||!(w.kraft>.001)||!Object.hasOwn(profile,id)||w.raum!==id||z.schlaglicht||z.blitz!=null)return false
  plan=profile[id]
  const pos=3*(w.richtung===1?w.lauf:1-w.lauf)
  innen=id==='rombus'||id==='berghall'
  const max=(z.sanft===false?1:.74)*w.kraft*plan[4]*(.25+.75*nacht)
  for(let i=0;i<4;i++){
   const h=g[i],o=i*4
   let r=0,b=0,a=0
   for(let j=0;j<h.length;j++){
    const q=h[j],k=q.colour
    if(k){r+=k.x;a+=k.y;b+=k.z}
    else if(q.farbe){r+=q.farbe[0];a+=q.farbe[1];b+=q.farbe[2]}
   }
   const peak=Math.max(r,a,b)
   if(!(peak>.0001)){licht[o+3]=0;continue}
   const hue=1/peak
   licht[o]=r*hue;licht[o+1]=a*hue;licht[o+2]=b*hue
   licht[o+3]=max*Math.min(1,peak/(innen?20:1.75))*(.5+.5*Math.cos(Math.PI*Math.min(1,Math.abs(i-pos)/1.20)))
  }
  return true
 }
 function wurf(m,L,rand){
  const y=m.tiefe,i=y<plan[1]?0:y<plan[2]?1:2
  const p=i+(y-plan[i])/(plan[i+1]-plan[i])
  if(p<-.85||p>3.78)return
  const j=Math.max(0,Math.min(3,Math.round(p))),o=j*4
  const h=licht[o+3]
  if(!(h>.001))return
  const q=(p-j)*.99
  // Die Schwerpunkte befinden sich an den tatsächlichen Treffpunkten der
  // Leuchten. Ein kurzes, farbiges Streiflicht zieht quer über den Rücken.
  const f=h*Math.max(0,1-q*q)*Math.min(.48,Math.max(0,rand))*(innen?1.55:1.08)*(.76+.27*j)
  const seite=m.x>0?4:0
  for(let c=0;c<3;c++){
   const k=f*licht[o+c]
   L[8+c]+=k
   L[20+c]+=.77*k
   L[seite+c]+=.42*k
   L[16+c]+=.12*k
  }
 }
 return {lese,wurf}
}

function lichtkamm216(haken){
  // Zwölf Bühnenköpfe. Je Kopf Ort, normierte Achse, Iris, Weichheit,
  // Radiusquadrat, Leuchtdichte und Anteil des hellen Kamms.
  const a=new Float64Array(12*11)
  let n=0
  function lese(z,id){
    n=0
    const w=z?.wellenlauf212,g=z?.zonen212
    if(!w||w.raum!==id||!(w.kraft>.001&&w.breite>0)||!w.richtung||g?.length!==4||
       z.blitz!=null||z.blitzBand||z.schlaglicht||z.pixel)return false
    const H=haken.lichter.heads
    // Bei Nahlicht verteilt die Bühne nur die freien Plätze an Saalköpfe.
    // Die Farbe im Kopf enthält bereits Raumblende und Blitzschutz.
    const S=z.nah?haken.nahbild?.reihe:z.strahler
    const mitte=3*(w.richtung===1?w.lauf:1-w.lauf)
    for(let i=0;i<4;i++){
      const t=Math.abs(i-mitte)/w.breite
      if(!(t<1))continue
      const k=.5+.5*Math.cos(Math.PI*t)
      // Nur den positiven Teil der Modulation in zonenlicht212 verwenden.
      const plus=w.kraft*(z.sanft===false?1.50*k-.40:.86*k-.22)
      if(!(plus>0))continue
      for(const q of g[i]){
        // Sonne 212 referenziert die Köpfe direkt. Reine LED-Gruppen
        // ohne gerichteten Kegel liefern keine belastbare Schattenrichtung.
        const h=q.position?(H.includes(q)?q:null):H[S?.indexOf(q)]
        if(!h||h.gobo>=0||!(h.angle>0))continue
        const c=h.colour,o=h.position,b=h.target
        const licht=helligkeit(c.x,c.y,c.z)
        const x=b.x-o.x,y=b.y-o.y,d=b.z-o.z,l=x*x+y*y+d*d
        if(!(licht>.00001&&l>.00001)||n>=a.length)continue
        const f=1/Math.sqrt(l)
        a[n++]=o.x;a[n++]=o.y;a[n++]=o.z
        a[n++]=x*f;a[n++]=y*f;a[n++]=d*f
        a[n++]=Math.tan(Math.min(1.4,Math.max(.004,h.angle)))
        a[n++]=1/Math.max(.002,h.soft)
        a[n++]=(h.radius??.06)**2
        a[n++]=licht
        a[n++]=Math.min(1,plus)
      }
    }
    return n>0
  }
  const zug={lese,treffer,x:0,y:0}
  function treffer(p,boden,mass,stand){
    let sx=0,sy=0,summe=0
    for(let i=0;i<n;i+=11){
      // Kegelschnitt am Oberkörper. Die Tiefe der Tanzfläche ist -Z.
      const x=p.x-a[i],y=boden+1.36*mass-a[i+1],d=-p.y-a[i+2]
      if(y>=0)continue
      const t=x*a[i+3]+y*a[i+4]+d*a[i+5]
      if(t<=0)continue
      const r2=x*x+y*y+d*d,r=t*a[i+6],quer=r2-t*t
      if(!(quer<r*r))continue
      const iris=Math.min(1,(1-Math.sqrt(Math.max(0,quer))/r)*a[i+7])
      const e=a[i+9]*iris*iris*(3-2*iris)/(r2+a[i+8])
      // Die hellere Lampe führt. Bei gleich starkem Gegenlicht gleitet
      // der Fleck zurück zur Stütze, ohne beim Kopfwechsel zu springen.
      const gewicht=e*e*a[i+10]
      const f=gewicht*a[i+10]/Math.sqrt(r2)
      sx+=f*x;sy-=f*d;summe+=gewicht
    }
    const k=.075*mass*Math.min(1,stand)/(.018+summe)
    zug.x=k*sx;zug.y=k*sy
  }
  return zug
}

function kante218(haken,profile){
  profile.trezor=[2.5,3.4,4.6,8.4,.85]
  profile.globe=[2.4,5,6.6,8.2,.82]
  profile.waterbridge=[2.2,3.4,6.4,8.2,.72]
  profile.berghall.saal234=1;profile.rombus.saal234=.66
  const ton=new Float64Array(3)
  let plan,pos,pegel,licht251
  function lese(z,id,nacht){
    const w=z?.wellenlauf212,g=z?.zonen212
    if(!w||w.raum!==id||!(w.kraft>0)||!w.richtung||g?.length!==4||
       !Object.hasOwn(profile,id)||z.schlaglicht||z.blitz!=null||z.blitzBand||z.pixel)return false
    plan=profile[id]
    licht251=0
    pos=z.bahn226??(3*eins(w.richtung===1?w.lauf:1-w.lauf))
    const H=haken.lichter.heads,S=z.nah?haken.nahbild?.reihe:z.strahler
    const W=haken.plate.weights
    ton.fill(0)
    pegel=0
    // Zwei benachbarte Gruppen überblenden. Bei den Bögen ist farbe nur
    // ein Faktor, bei den Saalköpfen zählt die bereits geschützte Farbe.
    for(let i=0;i<4;i++){
      const teil=1-glatt(Math.abs(pos-i))
      if(!(teil>0))continue
      let r=0,v=0,b=0,paar251=0
      for(const q of g[i]){
        if(q.quellen){
          for(const k of q.quellen){
            r+=W[k]*q.farbe[0];v+=W[k+1]*q.farbe[1];b+=W[k+2]*q.farbe[2]
          }
        }else{
          const c=q.position?q.colour:H[S?.indexOf(q)]?.colour
          if(c){r+=c.x;v+=c.y;b+=c.z;if(i===3&&c.x+c.y+c.z>1e-5)paar251++}
        }
      }
      if(id==='elise-indoor'&&i>=2){
        const h=H[i===2?2:7]
        if(h&&(z.paar232&(1<<i))){
          r+=h.colour.x;v+=h.colour.y;b+=h.colour.z
          if(i===3&&h.colour.x+h.colour.y+h.colour.z>1e-5)paar251++
        }
      }
      if(i===3&&paar251===2&&(id==='berghall'||(id==='elise-indoor'&&(z.paar232&8))))licht251=.065*teil
      const peak=Math.max(r,v,b)
      if(!(peak>0))continue
      const f=teil*Math.min(1,peak/(id==='rombus'||id==='berghall'?20:1.75))
      pegel+=f
      ton[0]+=f*r/peak;ton[1]+=f*v/peak;ton[2]+=f*b/peak
    }
    if(!(pegel>0))return false
    const kraft=eins(w.kraft)*(z.sanft===false?1:.74)*(.25+.75*eins(nacht))
    for(let c=0;c<3;c++)ton[c]*=kraft*plan[4]
    pegel*=kraft
    return true
  }
  function wurf(m,L,rand){
    const y=m.tiefe,i=y<plan[1]?0:y<plan[2]?1:2
    const d=Math.abs(i+(y-plan[i])/(plan[i+1]-plan[i])-pos)
    if(d>=1.46)return
    // Ein breiter, weicher Abfall des Fülllichts um den schmalen Saum.
    // In den ersten Reihen bleiben mindestens 82 Prozent der Frontsonde.
    const nah=1-glatt((y-3.9)/2.3)
    const band=pegel*(1-glatt((d-.26)/1.20))
    const grund=1-band*(.61-.23*nah),vorn=1-band*(.56-.38*nah)
    const steil=verteilung234(plan,y,pos)
    const oben251=licht251&&y>=10.2&&m.hoehe<=1.92?licht251:0
    const hinten=steil*glatt(pos-2)*glatt((y-plan[3])/2.3)
    const saum=(1-glatt((d-.06)/(.92+.36*hinten)))*Math.min(.48,Math.max(0,rand))*(1.85+.22*pos)
    const rechts=glatt(.5-.6*m.x)
    for(let c=0;c<3;c++){
      const k=ton[c]*saum
      L[c]=L[c]*grund+(.21*rechts+.105*steil)*k
      L[4+c]=L[4+c]*grund+(.21*(1-rechts)+.105*steil)*k
      L[8+c]=L[8+c]*grund+(.34+.16*steil+oben251)*k
      L[12+c]*=grund
      L[16+c]=L[16+c]*vorn+.13*steil*k
      L[20+c]+=(1-.50*steil)*k
    }
    return .06*steil*band
  }
  return {lese,wurf}
}

function ruecklicht232(z){
 const a=z?.wellenlauf212
 if(z?.moment!=='ankommen'||!z.frei218||z.nah?.noten||z.schlaglicht||z.blitz!=null||z.blitzBand||
    z.pixel||z.kante||a?.raum!=='kstreet'||!a.richtung||a.art!=='taste'||!(a.kraft>0))return 0
 const pos=z.bahn226??3*(a.richtung===1?a.lauf:1-a.lauf)
 const f=Math.min(1,Math.max(0,1-pos))
 return f*f*(3-2*f)*Math.min(1,a.kraft)*(z.sanft===false?1.18:.86)
}
function antworte232(m,L,K,W,k,f){
 const x=Math.min(1,Math.abs(m.tiefe-3.74)/2.26)
 const a=f*(1-x*x*(3-2*x))
 if(!(a>0))return
 for(let r=0;r<6;r++){
  if(r===3||r===4)continue
  const w=r===5?1.30:r===2?1:.64
  for(let c=0;c<3;c++)
    L[4*r+c]+=Math.min(.18,Math.max(0,K[6*k+3*r+c]*W[k+c])*w*a)
 }
}

function verteilung234(plan,y,pos){
 const staerke=plan.saal234
 if(!staerke||y<=6||pos<=1)return 0
 const f=Math.min(1,(y-6)/5),p=Math.min(1,pos-1)
 return staerke*f*f*(3-2*f)*p*p*(3-2*p)
}

function sammle320(z,id,rand,limitRand,belichtung) {
 if((id!=='berghall'&&id!=='rombus')||z?.tor320!==id||z.moment!=='einlass'||
    z.blitz!=null||z.blitzBand||z.blitzTanz||z.schlaglicht||z.blendeHalten||
    z.pixel||z.kante||z.laser||z.vier||z.getragen||z.gipfel||z.handschluss||
    !(belichtung>0&&limitRand>0)||!z.halo?.staebe?.length)return false
 rand.fill(0)
 const max=Math.min(2.6*limitRand,(z.sanft?.17:.23)/Math.max(1,belichtung))
 if(!(max>0))return false
 for(const k of z.halo.staebe) {
   if(!(k.hell>.002&&Math.abs(k.x)>.1)||!k.farbe)continue
   const i=k.x<0?0:3
   for(let c=0;c<3;c++)rand[i+c]+=(k.hell-.002)*Math.max(0,k.farbe[c])
 }
 const spitze=Math.max(rand[0],rand[1],rand[2],rand[3],rand[4],rand[5])
 if(!(spitze>0&&Number.isFinite(spitze)))return false
 const hub325=id==='berghall'?19:7
 const gain325=max*hub325/(max+spitze*hub325)
 for(let i=0;i<6;i++)rand[i]*=gain325
 return true
}
function streife320(m,L,rand) {
 if(m.hoehe>1.92||Math.abs(m.x)>1.65||Math.abs(m.x)<1.4||m.tiefe<2||m.tiefe>5.3)return
 const g=m.tiefe<3?.35:m.tiefe<4.4?1:.75
 const k=m.x<0?0:3, seite=k?0:4
 for(let c=0;c<3;c++){
   const h=g*rand[k+c]
   L[seite+c]+=h
   L[8+c]+=.6*h
   L[20+c]+=.4*h
 }
}

function leuchten321(z,id,W,k) {
 if(id!=='kstreet'||!z?.lampion321||z.moment!=='einlass'||!(k>=0)||
    z.blitz!=null||z.blitzBand||z.blitzTanz||z.schlaglicht||z.blendeHalten||
    z.pixel||z.kante||z.laser||z.vier||z.getragen||z.gipfel||z.handschluss)return 0
 const y=.2126*W[k]+.7152*W[k+1]+.0722*W[k+2]
 if(!(y>0&&Number.isFinite(y)))return 0
 const a=Math.min(1,y/.012)
 return a*a*(3-2*a)
}
function spiegel321(m,L,W,k,a) {
 if(!(a>0)||m.hoehe>1.92||m.tiefe<1.8||m.tiefe>4.5||Math.abs(m.x)>1.5)return
 const max=Math.max(W[k],W[k+1],W[k+2])
 if(!(max>0&&Number.isFinite(max)))return
 const g=Math.min(a,1)*(m.tiefe<2.6?.55:m.tiefe<3.6?1:.72)/max
 for(let c=0;c<3;c++){
   const h=Math.max(0,W[k+c])*g
   L[20+c]+=.14*h
   L[8+c]+=.035*h
   if(Math.abs(m.x)<.1) {L[c]+=.0275*h;L[4+c]+=.0275*h}
   else L[(m.x>0?4:0)+c]+=.055*h
 }
}

function kette328(m,L,W,kL,kR,antwort){
 if(!antwort||m.hoehe>1.82||m.tiefe<1.8||m.tiefe>4.5||Math.abs(m.x)>1.5)return
 const innen=Math.abs(m.x)<.1,tief=m.tiefe>4,nah=m.tiefe<2.2
 const links=innen?(tief?.22:.78):m.x<0?1:0
 const skala=(innen?1:.58)*(nah?.46:1)
 for(let i=0;i<2;i++){
   const k=i?kR:kL
   const gewicht=(i?1-links:links)*skala*(i?antwort.r:antwort.l)
   if(!(gewicht>0&&k>=0))continue
   const max=Math.max(W[k],W[k+1],W[k+2])
   if(!(max>0&&Number.isFinite(max)))continue
   const g=gewicht*Math.min(2.8,.14/max)
   for(let c=0;c<3;c++){
     const v=g*Math.max(0,W[k+c])
     L[(i?0:4)+c]+=v
     L[8+c]+=.76*v
     L[16+c]+=.43*v
   }
 }
}

function plan870(id,P){
 if(id!=='rombus')return null
 const glas=P.index('fenster_hoch'),pult=P.index('pultlicht')
 if(![glas,pult].every(k=>Number.isInteger(k)&&k>=0&&3*k+2<P.weights.length)||glas===pult)return null
 return {glas:3*glas,pult:3*pult}
}
function leistung870(plan,W,z,decke){
 if(!plan||!(decke>0)||!z||!['ankommen','groove'].includes(z.moment)||
   z.ruht||z.bogen==='handruhe'||z.handschluss||z.wasserruhe||z.blitz!=null||z.blitzBand||
   z.pixel||z.schlaglicht||z.blendeHalten||z.getragen||z.vier||z.gipfel)return 0
 const {glas:g,pult:p}=plan
 if(W[g]!==0||W[g+1]!==0||W[g+2]!==0)return 0
 const deck=.2126*W[p]+.7152*W[p+1]+.0722*W[p+2]
 return deck>0?Math.min(.032,.21*decke,.032*deck):0
}
