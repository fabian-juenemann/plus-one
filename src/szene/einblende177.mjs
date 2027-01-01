// Weicher Einlass für den Hof. Kein Import neuer Szenen oder Texturen.
// Die Montage setzt nur den Aufruf ein. Die Wahl selbst erfolgt je Raum.
function einmal(text,suche,ersatz){
  const i=text.indexOf(suche)
  if(i<0||i!==text.lastIndexOf(suche))throw Error('Einlass 177, Anschluss fehlt oder doppelt: '+suche)
  return text.slice(0,i)+ersatz+text.slice(i+suche.length)
}

export function einblende177(q){
  if(q.includes('einlass177'))throw Error('Einlass 177 schon eingebaut')
  const nach=(s,t)=>{q=einmal(q,s,s+'\n'+t)}
  nach('let einrichten=false',' let einlass177=null')
  nach('g.mesh.geometry.dispose();g.ganz.dispose();g.weich.dispose()',
    '    if(g.hof177)for(const m of g.hof177)m.dispose()')
  nach('status.gaeste=personen.length;status.raum=d.id;status.ruhig=0;status.stufen.fill(0)',
    '  einlass177=hof177(T,d.id,personen)')
  nach('gruppe?.update(z,zeit,delta,hell)','   einlass177?.belegung(z,delta)')
  nach('g.mesh.material=einrichten||einlass?g.weich:g.ganz',
    '    if(einlass177&&!status.netz&&(einrichten||einlass))einlass177.zeige(g,status,i)')
  return "import {hof177} from './einblende177.mjs'\n"+q
}

// Vollständige Personen in der ersten und zweiten Reihe sind nie betroffen.
// Bei konstantem Wert, z.B. 64 * .60 = 38.4, bleibt kein halber Gast.
// Das Ziel wechselt jeweils beim nächsten ganzen Platz. Anders als bei
// alpha=fuelle*64-i bestimmt die Steigung der Fülle nicht die Blenddauer.
export function hof177(T,id,personen,suche=globalThis.location?.search){
  if(id!=='elise-yard'||personen.length!==64)return null
  const wahl=new URLSearchParams(suche).get('ein177')
  if(wahl!==null&&wahl!=='hof')return null
  let besetzt=null
  function belegung(z,dt){
    if(z.moment==='gehen'||!Number.isFinite(z.fuelle))return
    const ziel=Math.round(Math.max(0,Math.min(1,z.fuelle))*64)
    // Beim Einrichten, einem unmittelbaren Wechsel und der vollen Eins
    // bleiben alle Plätze auf dem durch die Regie bestimmten Stand.
    if(besetzt===null||z.moment==='drop'||Math.abs(ziel-besetzt)>1)besetzt=ziel
    else if(dt>0){
      const d=ziel-besetzt
      const schritt=dt*30/8
      besetzt=Math.abs(d)<=schritt+1e-8?ziel:besetzt+Math.sign(d)*schritt
    }
    for(let i=0;i<64;i++){
      const p=personen[i]
      if(p.reihe<=2||p.figur||p.rolle)continue
      const x=Math.min(1,Math.max(0,besetzt-i))
      p.alpha=x*x*(3-2*x)
      p.visible=p.alpha>0
    }
  }

  function zeige(g,status,n){
    const geo=g.mesh.geometry
    if(!g.hof177){
      const basis=g.ganz
      // Dieselbe Pose und derselbe Index in beiden Durchgängen. Erst die
      // nächstgelegene Fläche bestimmen, dann nur diese in HDR einblenden.
      // Beide Gruppen sind im transparenten Durchgang des gleichen Objekts,
      // damit die Gäste dahinter schon in Farbe und Tiefe vorliegen.
      const opts={uniforms:basis.uniforms,defines:basis.defines,glslVersion:basis.glslVersion,
        vertexShader:basis.vertexShader,side:T.DoubleSide,toneMapped:false,
        depthTest:true,transparent:true,forceSinglePass:true}
      const ausgabe=einmal(basis.fragmentShader,'eliseFarbe=vec4(c,1.);',
        'eliseFarbe=vec4(c,clamp(vAlpha,0.,1.));')
      if(geo.groups.length)throw Error('Einlass 177, Geometrie enthält bereits Gruppen')
      const tiefe=new T.ShaderMaterial({...opts,name:'Hof 177 Tiefe',colorWrite:false,
        blending:T.NoBlending,depthWrite:true,depthFunc:T.LessEqualDepth,
        fragmentShader:'layout(location=0) out highp vec4 tiefe177; void main(){tiefe177=vec4(0.);}'})
      const farbe=new T.ShaderMaterial({...opts,name:'Hof 177 Person',
        blending:T.NormalBlending,depthWrite:false,depthFunc:T.EqualDepth,fragmentShader:ausgabe})
      geo.addGroup(geo.drawRange.start,geo.drawRange.count,0)
      geo.addGroup(geo.drawRange.start,geo.drawRange.count,1)
      g.hof177=[tiefe,farbe]
    }
    g.mesh.material=g.hof177
    // Die vorhandene Zählung erfasst den Farbdurchgang.
    status.zeichenbefehle++
    status.dreiecke+=n*g.dreiecke
  }
  return {belegung,zeige}
}
