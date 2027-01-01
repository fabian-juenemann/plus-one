// Elise. Fünf nacheinander versetzte Lichtkörper, getrennt von ihrer Hüllkurve.
// Die bestehenden Anschläge, Verschlüsse, Blendkurven und der Blitzwächter bleiben aktiv.
const kupfer=[1,.165,.027],eis=[.43,.67,1],blau=[.073,.241,1],jade=[.035,.72,.44],
 pink=[.77,.075,.55],flieder=[.43,.135,1],aquamarin=[.036,.545,.90],gold=[1,.44,.115],rosa=[1,.285,.28]
const tafeln=[[kupfer,flieder,aquamarin,jade],[flieder,blau,jade,kupfer],[jade,aquamarin,pink,flieder],[kupfer,rosa,flieder,eis]]
const landen=[[eis,aquamarin],[eis,blau],[rosa,pink],[gold,jade]]
const weich=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const neu=()=>Array.from({length:5},()=>[0,0,0])
const ton=(a,b,f,out)=>{
 // Wahrgenommene Helligkeit zwischen den Farbwelten erhalten.
 const r=a[0]+(b[0]-a[0])*f,g=a[1]+(b[1]-a[1])*f,l=a[2]+(b[2]-a[2])*f
 const k=Math.min(1.16,.383/(.2126*r+.7152*g+.0722*l))
 out[0]=r*k;out[1]=g*k;out[2]=l*k
 return out
}
export function eliseBogen(z,s,dt,o){
 const x=z.eliseBogen??={basis:neu(),kraft:neu(),ziel:neu(),zeit:null}
 const a=x.basis,k=x.kraft
 const nr=z.mal,abschnitt=z.moment,q=abschnitt==='aufbau',seit=s-z.letzterDrop
 const durchlauf=Math.max(0,Math.floor(s/64))
 const w=tafeln[(Math.floor(durchlauf/4)+nr)%4]
 const f=landen[Math.max(0,nr-1)%4]
 const ad=x.zeit==null||s<x.zeit?1:1-Math.exp(-dt/(abschnitt==='drop'?.20:q?.43:.61))
 for(let i=0;i<5;i++){
  const lauf=Math.max(0,s-i*1.35)
  const p=Math.floor(lauf/16)%4
  let c=w[p],d=w[(p+1)%4],t=weich((lauf%16-8)/8)
  if(abschnitt==='einlass'||abschnitt==='ausklang'||abschnitt==='gehen'){
   c=kupfer;d=gold;t=i*.045
  }else if(o>=0){
   c=flieder;d=eis;t=weich((o-i*1.7)/10)
   if(o>26){c=eis;d=kupfer;t=weich((o-26-i*2.8)/25)}
  }else if(q||abschnitt==='break'){
   c=blau;d=abschnitt==='break'?flieder:eis
   t=weich(q?(z.fortschritt-i*.09)*1.6:i*.25)
  }else if(abschnitt==='drop'||abschnitt==='rollen'&&seit<16){
   c=f[0];d=f[1];t=weich((seit-(4-i)*.51)/4)
  }else if(z.mal===0&&s<6){
   c=kupfer;d=flieder;t=0
  }
  const ziel=ton(c,d,t,x.ziel[i])
  for(let j=0;j<3;j++)a[i][j]+=(ziel[j]-a[i][j])*ad
  ton(a[i],abschnitt==='drop'||o>=0?f[0]:eis,.37,k[i])
 }
 x.zeit=s
 return x
}