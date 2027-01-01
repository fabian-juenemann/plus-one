// Vergleich für Minas zwei vorhandene Creolen und den Nasenschmuck
// aus materialfinal.mjs. Nur vor dem Upload bzw. der Shadererzeugung.
const suche=new URLSearchParams(globalThis.location?.search)
const aktiv=suche.get('minaschmuck191')!=='0'&&suche.get('material')!=='0'
const fertig=new WeakSet()

function creole(p,f,start){
  // 22 Querschnitte mit je sechs Punkten. Den Draht zur Öffnung des
  // Rings hin verdicken, die ursprüngliche äußere Ausdehnung behalten.
  for(let k=0;k<3;k++){
    let min=Infinity,max=-Infinity
    for(let i=start;i<start+132;i++){
      const a=p[3*i+k]
      min=Math.min(min,a)
      max=Math.max(max,a)
    }
    const mitte=(min+max)*.5
    for(let i=start;i<start+132;i+=6){
      let kern=0
      for(let j=0;j<6;j++)kern+=p[3*(i+j)+k]/6
      const innen=mitte+(kern-mitte)*(12.675/13)
      for(let j=0;j<6;j++){
        const a=3*(i+j)+k
        p[a]=Math.max(min,Math.min(max,innen+1.25*(p[a]-kern)))
      }
    }
  }
  for(let i=4*start;i<4*(start+132);i+=4){
    f[i]=Math.min(255,Math.round(f[i]*1.045))
    f[i+1]=Math.min(255,Math.round(f[i+1]*1.083))
    f[i+2]=Math.min(255,Math.round(f[i+2]*1.08))
  }
}

export function minaschmuck191(m){
  if(!aktiv||m.meta.id!=='pink'||fertig.has(m))return
  const anfang=[]
  let v=0
  for(const [name,art,n] of m.meta.teile){
    if((name==='creole234'||name==='creole454')&&art==='metall'&&n===132)anfang.push(v)
    v+=n
  }
  if(anfang.length!==2||v!==m.meta.n)throw Error('Mina 191, unbekannter Ohrschmuck')
  for(const i of anfang)creole(m.attribute.position.array,m.attribute.aFarbe.array,i)
  fertig.add(m)
}

const nase=`        // In Millimetern am unverformten Nasensteg von pink.
        // Der Ring endet beidseits unter den Nasenflügeln.
        if(haut && ort.y<-.145 && abs(ort.x)<.024 && abs(ort.z-1.498)<.018){
          vec2 bogen191=1000.*(ort.xz-vec2(-.0008,1.4933));
          float r191=length(bogen191);
          vec2 radial191=bogen191/max(.001,r191);
          float breite191=1000.*length(vec2(dot(ox.xz,radial191),dot(oy.xz,radial191)));
          float w191=clamp(breite191,.45,9.);
          float d191=abs(r191-5.3);
          // Überdeckte Länge des 1,7 mm breiten Drahts im Pixel.
          float ring191=clamp(.5+(.85-d191)/w191,0.,1.)
                       -clamp(.5-(.85+d191)/w191,0.,1.);
          ring191*=1.-smoothstep(-.4,.85+min(w191,4.)*.5,bogen191.y);
          ring191*=1.-smoothstep(8.,16.,breite191);

          // Silberstecker am linken Nasenflügel. Bei kleiner Abbildung
          // die Fläche mitteln und den Farbanteil entsprechend absenken.
          vec2 stift191=1000.*(ort.xz-vec2(.0139,1.5032));
          float flaeche191=1.e6*abs(ox.x*oy.z-ox.z*oy.x);
          float s191=2.25+.32*min(flaeche191,64.);
          float knopf191=(1.-smoothstep(0.,2.*s191,dot(stift191,stift191)))
                       *(2.25/s191)*(1.-smoothstep(48.,100.,flaeche191));
          float silber191=max(ring191,knopf191)*smoothstep(0.,.42,nah);
          hautfarbe=mix(hautfarbe,vec3(.69,.68,.65),silber191);
          funkeln=silber191;
        }`

export function minaschmuckShader191(shader){
  if(!aktiv)return
  const gl=shader.fragmentShader
  const anfang='        vec2 ring=(punkt-vec2(.491,.591))*vec2(1.,1.16);'
  const ende='        funkeln=silber;'
  const i=gl.indexOf(anfang),j=gl.indexOf(ende,i)
  if(i<0||j<=i||j-i>640||gl.lastIndexOf(anfang)!==i)
    throw Error('Mina 191, Anschluss am Nasenschmuck fehlt')
  shader.fragmentShader=gl.slice(0,i)+nase+gl.slice(j+ende.length)
}
