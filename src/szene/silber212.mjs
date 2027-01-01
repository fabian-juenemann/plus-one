import {suchstand213} from "../einstellungen.js"
// Einbau in publikumhand direkt nach stoff207. Nur dessen KissKat-Kopien
// besitzen pass207. Die Originalmodelle samt Gurten und Ketten bleiben gleich.
const query=new URLSearchParams(suchstand213)
const aktiv=query.get('silber212')==='1'&&query.get('stoff207')==='1'&&query.get('material')!=='0'

export function schmuck212(m){
  const pass=m.pass207
  if(!aktiv||!pass||pass.silber212)return
  // Der bestehende Schnitt fragt nur w > .5 ab. 0 und 1 behalten ihren
  // Wert bei vorhandener kette0 sowie bei locke und gelb ohne Schmuck.
  const w=pass.uniforms.uSchnitt207.value
  switch(m.meta.id){
    case 'muetze': w[3]=2;break
    case 'grosser':w[3]=3;break
    case 'zopf':   w[3]=-2;break
  }
  pass.silber212=true
}

// Nach der Motivberechnung, vor der vorhandenen Metallauflage über dem Netz.
const kette=`
        float form212=uSchnitt207.w;
        if(abs(form212)>1.5 && x207<.132 && z207>.14 && o207.y<-.024){
          float d212;
          if(form212==3.){
            // Ein V, am Scheitel eine einzelne geschlossene Silberraute.
            float v212=.7071*abs(z207-.176-x207)-.0031;
            float stein212=x207+.72*abs(z207-.165)-.0095;
            d212=min(v212,stein212);
          }else{
            bool fein212=form212<0.;
            float bogen212=fein212 ? .293+3.45*x207*x207 : .267+2.8*x207*x207;
            d212=.86*abs(z207-bogen212)-(fein212 ? .0022 : .0035);
          }
          kette207=innen207(d212,aa207)*nah
                   *(1.-smoothstep(.102,.132,x207))*(1.-smoothstep(.006,.009,aa207))
                   *(1.-smoothstep(0.,.03,motiv207));
        }
`

function einmal(s,vor,nach){
  const i=s.indexOf(vor)
  if(i<0||i!==s.lastIndexOf(vor))throw Error('Silber 212, Anschluss fehlt oder doppelt bei '+vor)
  return s.slice(0,i)+nach+s.slice(i+vor.length)
}

export function shader212(variante){
  if(!aktiv||!variante)return variante
  function ersetzen(s){
    const ab=s.indexOf('        // Metallglieder folgen')
    const bis=s.indexOf('        // Motive in Ruhekoordinaten')
    if(ab<0||bis<=ab||!s.includes('bool mann207=uSchnitt207.w>.5;'))
      throw Error('Silber 212, unbekannter Kostümschnitt')
    const tinte='        grund207=mix(grund207,vec3(.021,.012,.027),.77*motiv207*nah);'
    return einmal(s.slice(0,ab)+s.slice(bis),tinte,kette+tinte)
  }
  const weich=variante.weich
  return {weich:{...weich,fragmentShader:ersetzen(weich.fragmentShader)},ganz:ersetzen(variante.ganz)}
}

export function silber212(q){
  const shader='shader207(shader,deckend)'
  const gruppe='   const [ix207,n207]=schnitt207(T,m,index,n)'
  q=einmal(q,'const variante207='+shader,'const variante207=shader212('+shader+')')
  q=einmal(q,gruppe,'   schmuck212(m)\n'+gruppe)
  return "import {schmuck212,shader212} from './silber212.mjs'\n"+q
}
