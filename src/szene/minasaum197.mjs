// Austauschimport für minastoff194.mjs. Nur ?minasaum197=1 wählt das neue Paar.
import {minastoff191 as basis, pruefe191} from './minastoff194.mjs'
export {minasaum191, pruefe191} from './minastoff194.mjs'

const aktiv=q=>q.get('minasaum197')==='1'&&q.get('minastoff192')!=='0'&&q.get('material')!=='0'
const an=aktiv(new URLSearchParams(globalThis.location?.search))

// Der gemeinsame Abschnitt davor errechnet Falten, Gewebeachsen und trikot172.
// Die Einfassung nutzt dasselbe geglättete Randmaß wie die Clubfassung in v28.
const jersey=`
      if(rolle==9 && vUV.y>.999 && ort.z>1. && nah>0.){
        float dunkel197=uMinaSchwarz;
        float ab197=.072*vUV.x-.008;
        vec2 randgrad197=.072*vec2(dx.x,dy.x);
        float px197=max(length(randgrad197),.6*max(length(ox),length(oy)));
        float weich197=clamp(.76*px197,.0019,.010);
        float band197=1.-smoothstep(.009-weich197,.009+weich197,ab197);
        float kamm197=1.-smoothstep(.001,.0046+weich197,abs(ab197-.0038));
        float naht197=1.-smoothstep(.0005,.0029+weich197,abs(ab197-.0105));
        float innen197=1.-smoothstep(-.003,.002+weich197,ab197);
        float deck197=1.-smoothstep(.006,.019,px197);

        // Leichter Zug zu den Trägern. Dieselbe gekrümmte Koordinate und
        // ihr analytischer Gradient steuern sowohl Schattierung als auch Filter.
        float z197=ort.z-1.23;
        float quer197=ort.x*(1.+.54*z197)+.26*ort.y+.19*z197*z197;
        vec3 achse197=vec3(1.+.54*z197,.26,.54*ort.x+.38*z197);
        vec2 grad197=vec2(dot(ox,achse197),dot(oy,achse197));
        float maschen197=mix(87.,99.,dunkel197);
        float phase197=quer197*maschen197;
        float dicht197=maschen197*length(grad197);
        float frei197=1.-band197;
        float ripp197=b166Rippe(phase197,dicht197)*frei197;
        float lage197=b166Hang(phase197,dicht197)*frei197;

        // Schmale Zugfalten zur Taille. Profil und Neigung folgen den
        // vorhandenen Falten des Grundstoffs, oberhalb der Achseln ausgeblendet.
        float seite197=smoothstep(.04,.146,abs(ort.x));
        float taille197=(1.-smoothstep(1.11,1.30,ort.z))*(.20+.80*seite197)*frei197;
        float zug197=b166Rippe(13.*falte,13.*spanne)+.43*b166Rippe(31.*falte,31.*spanne);
        float form197=1.+mix(.40,.16,dunkel197)*ripp197
                      +mix(.38,.17,dunkel197)*taille197*zug197;
        // Beide Farben erhalten eine gerollte Einfassung mit einem schmalen
        // Schatten auf der Innenseite. Die Wiese behält das Orange aus vFarbe.
        float saum197=deck197*(.10*band197+.38*kamm197-.34*naht197-.11*innen197);
        vec3 garn191=mix(farbe,farbe*.52+vec3(.055,.053,.063),dunkel197);
        farbe=mix(farbe,garn191*form197*(1.+saum197),nah);
        float rund197=clamp((ab197-.0038)/.0048,-1.,1.)*band197*deck197;
        n=b166Relief(n,px,py,grad197,nah*mix(.082,.043,dunkel197)*lage197);
        n=b166Relief(n,px,py,randgrad197,nah*.146*rund197);
        nv=clamp(dot(n,v),0.,1.);
        rand=(1.-nv)*(1.-nv);
        kraft=.016+nah*(mix(-.004,.003,dunkel197)+.009*kamm197*deck197);
        rau=11.+nah*(1.+3.*band197);
        // Nur Anthrazit nutzt die bestehende Reflexion im dunklen Raum.
        // Keine periodische Verstärkung der einzelnen Masche im Gegenlicht.
        faser192=dunkel197*nah*(.032+deck197*(.025*band197+.035*kamm197
                     +.044*innen197-.016*naht197));
      }else{`

function einsetzen(gl){
  // lichtgesicht172 ändert die Bestimmung von dicht und den Rippenkontrast.
  // Sein Licht auf der Wiese soll in beiden Fassungen unverändert mitlaufen.
  const marken=['      float rippe=b166Rippe(phase,dicht)',
    '      if(rolle==9 && uMinaSchwarz>.5 && vUV.y>.999 && ort.z>1. && nah>0.){',
    '        faser192=nah*(', '\n    }else{\n      float garn=b166Rippe(']
  const [a,b,c,ende]=marken.map((m,i)=>{
    const p=gl.indexOf(m)
    if(p<0||gl.lastIndexOf(m)!==p)throw Error('Mina 197, Stoffanschluss '+i+' fehlt oder ist doppelt')
    return p
  })
  if(!(a<b && b<c && c<ende))
    throw Error('Mina 197, unerwartete Abfolge im Stoffshader')
  return gl.slice(0,a)+jersey+'\n'+gl.slice(a,b)+'      }'+gl.slice(ende)
}

export function minastoff191(shader){
  const s=basis(shader)
  if(an)s.fragmentShader=einsetzen(s.fragmentShader)
  return s
}

// Rein synthetischer Test ohne Browser, Gerätezugriff oder Modelldatei.
export function pruefe197(){
  pruefe191()
  const ok=(bedingt,msg)=>{if(!bedingt)throw Error('Mina 197, '+msg)}
  for(const [q,soll] of [['',false],['minasaum197=0',false],['minasaum197=1',true],
    ['minasaum197=1&minastoff192=0',false],['minasaum197=1&material=0',false]])
    ok(aktiv(new URLSearchParams(q))===soll,q)
  const rumpf=`uniform float uVeraNetz;
vec2 dx=dFdx(vUV),dy=dFdy(vUV);
  float nah=1.-smoothstep(3.2,6.8,meter);
      float rippe=b166Rippe(phase,dicht);
      kraft=(rolle==3 ? .009:.016)*(1.+rippe);
      rau=11.;
    }else{
      float garn=b166Rippe(0.,0.);
  float gerichtet=clamp(length(richtung)`
  const gl=basis({fragmentShader:rumpf}).fragmentShader
  if(rumpf===gl){
    ok(!an,'Materialschalter')
    return 'Stoff laut URL deaktiviert'
  }
  const neu=einsetzen(gl)
  ok(neu.includes('if(rolle==9 && vUV.y>.999')&&neu.includes('vec3 garn191=mix(farbe,'),'Maske')
  ok(!neu.includes('paar192')&&neu.includes('strahl+=einfall192*'),'Reflexion')
  ok(neu.includes('kraft=(rolle==3 ? .009:.016)')&&!/texture\(|uniform sampler/.test(neu),'Nachbarstoff')
  for(const text of [neu,'',gl+gl]){
    let fehler=false
    try{einsetzen(text)}catch{fehler=true}
    ok(fehler,'Anschluss fehlt oder mehrfach verwendet')
  }
  return 'OK · Rand, Maske, Materialschalter, Reflexion und Nachbarstoff'
}
