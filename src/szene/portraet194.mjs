// Plus One B, optionale Lichtstudie für Arme und dunklen Jersey vorn.
// In montage.mjs aus './portraet194.mjs' die Funktion portraet191 importieren.
// Gleich nach q=montage179(q) noch q=portraet191(q) aufrufen.
// Im Spiel aktiv. ?portraet191=0 schaltet
// die Variante ab. Bei &material=0 fehlt das Maß der Ruhepose, deshalb aus.
 
 
// A/B bei gleicher Zeit, Pose und Blende vergleichen. Auf der Wiese (Bild 0)
// linke Schulter und Unterarm prüfen, in Berghall (6) das schwarze Oberteil,
// im Sonnenaufgang (7) die orange Lichtkante. Als Gegenproben Gesicht, Haare,
// Tattoo, Lous Gold (4), Veras Netz (5), Zuschauer ab Reihe drei und Halt.
// Die Messung im Browser muss auch den tatsächlichen Shaderbau und die
// Wirkung im fertigen Bild prüfen. Der Kurztest braucht keine Grafikbibliothek.

function einmal(s,a,b){
  const k=s.indexOf(a)
  if(k<0||s.lastIndexOf(a)!==k)throw Error('Porträt 191, Anschluss fehlt oder doppelt bei '+a)
  return s.slice(0,k)+b+s.slice(k+a.length)
}

// Einmal beim Bündeln hinter die bestehenden Materialanpassungen hängen.
// Der separate Schattenvertex und seine Instanzen bleiben unangetastet.
export function portraet191(q){
  if(q.includes('pult191'))throw Error('Porträt 191 doppelt')
  const vorher=' const deckend=shader.fragmentShader'
  const raum='  beleuchtung.raum(d)'
  const zeit='   beleuchtung.update(z,zeit,delta,hell)'
  q=einmal(q,vorher,' const pult191=formlicht191(shader,beleuchtung.uniforms)\n'+vorher)
  q=einmal(q,raum,raum+'\n  pult191?.plaetze(personen)')
  q=einmal(q,zeit,zeit+'\n   pult191?.licht(z)')
  return "import {formlicht191} from './portraet194.mjs'\n"+q
}

const amPlatz=`
#ifndef FERN
#define FERN 0
#endif
#if FERN == 0
uniform highp vec4 pReihen191;
uniform highp float pLicht191;
flat out highp float vForm191;
#endif
`
const gewicht=`
#if FERN == 0
 // aPlatz.w ist die stabile Nummer im Rig, auch in kompakten Einlassgruppen.
 int index191=int(aPlatz.w+.5);
 uint zeile191=uint(pReihen191[index191 >> 4]);
 vForm191=pLicht191*float((zeile191 >> uint(index191 & 15)) & 1u);
#endif
`
const empfang=`
#if FERN == 0
flat in highp float vForm191;
#endif
`
const lichtkante=`
#if FERN == 0
  // Hauptachse l und Richtungsanteil gerichtet stammen aus den sechs bereits
  // gewichteten Halbräumen. Ohne gemessene Richtung gibt es keine Modellierung.
  // Nur diffuse Energie anfassen. Glanz, Streulicht im Gesicht, Saum 172,
  // Bewegung der Strahler, Schatten, UV-Licht und Dunst bleiben separat.
  if(vForm191>0. && (haut || (art==2 && !metall && rolle!=10))){
    float form191;
    if(haut){
      // In der Ruhepose seitlich der Achseln. Beim Hochheben wandert die
      // Maske mit dem Arm. Kopf, Hals, Brustmitte und Tattoo ausnehmen.
      form191=smoothstep(.115,.19,abs(ort.x)) * smoothstep(.65,.94,ort.z)
        * (1.-smoothstep(1.38,1.52,ort.z)) * (1.-smoothstep(.0,.01,vFoto));
    }else{
      // Gedämpfter Jersey, ohne schwarze Hose, Lamé oder Ledermantel.
      form191=smoothstep(.985,1.09,ort.z) * (1.-smoothstep(1.40,1.57,ort.z))
        * (1.-smoothstep(.052,.15,dot(ton,eliseY)));
    }
    float ortslicht191=dot(summe,eliseY);
    float aktiv191=vForm191*form191*glatt*smoothstep(.045,.44,gerichtet)
      * smoothstep(.003,.020,ortslicht191)*(1.-smoothstep(.26,.66,ortslicht191));
    // Eine gleichmäßig auf die Kamera projizierte Kugel hat im Mittel
    // n = 2/3 v. Anstelle eines Sockels heben wir die Lichtseite etwas
    // an und nehmen die abgewandte Seite zurück. Kein Zuwachs gegen l.
    float fall191=dot(n,l)-.666667*max(dot(v,l),0.);
    float profil191=clamp(fall191*(haut ? .43:.63),-.155,.205);
    vec3 diffus191=ton*mix(weich,summe,haut ? .135:.07);
    strahl+=diffus191*(aktiv191*profil191);
  }
#endif
`

// Keine neue Textur, kein zusätzliches Attribut. 64 Plätze in vier exakt
// darstellbaren 16-Bit-Zahlen. Das Bitfeld ändert sich nur beim Raumwechsel.
export function formlicht191(shader,uniforms,suche=globalThis.location?.search){
  const q=new URLSearchParams(suche)
  if((q.has('portraet191')&&q.get('portraet191')!=='1')||q.get('material')==='0')return null
  if('pReihen191' in uniforms||'pLicht191' in uniforms)throw Error('Porträt 191 bereits eingerichtet')
  const v='flat out float vArt, vBoden;',platz=' vBoden=aPlatz.y;'
  const f='const vec3 eliseY=',anker='  strahl+=akzent*glanz*gerichtet*lack(n,v,l,rau*.62);'
  let vs=einmal(shader.vertexShader,v,v+amPlatz)
  vs=einmal(vs,platz,platz+gewicht)
  let fs=einmal(shader.fragmentShader,f,empfang+f)
  for(const a of ['vec3 ort=b166Ruhe.xyz;', 'int rolle=int(floor(b166Ruhe.w+.5));',
    'vec3 strahl=ton*mix(weich,summe,haut ? .135:(haar ? .05:.07));']){
    if(!fs.includes(a))throw Error('Porträt 191, Material fehlt bei '+a)
  }
  fs=einmal(fs,anker,lichtkante+anker)
  shader.vertexShader=vs
  shader.fragmentShader=fs
  const bit=new Float32Array(4),kraft={value:0}
  uniforms.pReihen191={value:bit}
  uniforms.pLicht191=kraft
  return {
    plaetze(personen){
      bit.fill(0)
      kraft.value=0
      if(personen.length>64)throw Error('Porträt 191, mehr als 64 Plätze')
      for(let i=0;i<personen.length;i++){
        const r=personen[i].reihe
        if(r===1||r===2)bit[i>>4]|=1<<(i&15)
      }
    },
    licht(z){
      // Halt, Pause, Dunkelphasen und unbezeichnete Zustände auslassen.
      const m=z?.moment
      const spielt=m==='einlass'||m==='ankommen'||m==='groove'||m==='klein'||
        m==='aufbau'||m==='drop'||m==='rollen'
      const mal=z?.gegenlicht?.mal??1
      kraft.value=spielt&&!z.ruht&&mal>0 ? Math.min(1,mal)*(z.sanft===false?1:.85):0
    }
  }
}

export function pruefe191(){
  const muss=(ok,wer)=>{if(!ok)throw Error('Porträt 191, Gegenprobe '+wer)}
  const paar=()=>({vertexShader:'flat out float vArt, vBoden;\n vBoden=aPlatz.y;',
    fragmentShader:'const vec3 eliseY=\nvec3 ort=b166Ruhe.xyz;\nint rolle=int(floor(b166Ruhe.w+.5));\n'+
    'vec3 strahl=ton*mix(weich,summe,haut ? .135:(haar ? .05:.07));\n'+
    '  strahl+=akzent*glanz*gerichtet*lack(n,v,l,rau*.62);'})
  const aktiv='?portraet191=1'
  for(const url of ['?portraet191=0', '?portraet191=ja', aktiv+'&material=0']){
    const s=paar(),u={}
    muss(!formlicht191(s,u,url)&&JSON.stringify(s)===JSON.stringify(paar())&&!Object.keys(u).length,'Aus')
  }
  const s=paar(),u={},x=formlicht191(s,u,'')
  muss(s.vertexShader.includes('flat out highp float vForm191;')&&s.fragmentShader.includes('flat in highp float vForm191;'),'Schnittstelle')
  muss(!/texture|sampler|discard/.test(lichtkante),'Keine zusätzlichen Zugriffe')
  const p=Array.from({length:64},(_,i)=>({reihe:[1,2,3,7][i%4]}))
  p[63].reihe=2
  x.plaetze(p)
  for(let i=0;i<64;i++)muss((u.pReihen191.value[i>>4]>>(i&15)&1)===Number(p[i].reihe<=2),'Platz '+i)
  for(const z of [{moment:'halt'},{moment:'break'},{moment:'groove',gegenlicht:{mal:0}},{moment:'rollen',ruht:true},{}]){
    x.licht(z);muss(u.pLicht191.value===0,'Dunkel')
  }
  x.licht({moment:'einlass',sanft:true});muss(u.pLicht191.value===.85,'Sanft')
  x.plaetze([]);muss(!u.pReihen191.value.some(Boolean)&&u.pLicht191.value===0,'Wechsel')
  let fehler=0
  for(const f of [()=>formlicht191(s,u,aktiv),()=>formlicht191({...paar(),fragmentShader:''},{},aktiv),
    ()=>x.plaetze(Array(65)),()=>portraet191('')])try{f()}catch{fehler++}
  muss(fehler===4,'Fehlende Anker')
  return 'Porträt 191 · 64 Plätze, Schalter, Dunkel, Raumwechsel und Shaderanschlüsse geprüft'
}