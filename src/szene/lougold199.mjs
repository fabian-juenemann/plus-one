// Nach lou181Shader(shader) und vor der Bildung von deckend. Nur die
// Messwerte der sechs bereits geladenen Richtungen aus dem Nahprogramm.
const ableitung='  vec3 a=dFdx(n),b=dFdy(n);'
const richtung='  float gerichtet=clamp(length(richtung)/(dot(summe,eliseY)*2.5+.0001),0.,1.);'
const profil=`
#if FERN == 0
  // Material 5 oberhalb von 1,060 m umfasst ausschließlich beide Creolen,
  // die Halskette und den Reif. In der Ruhepose bleiben die Arme seitlich.
  bool schmuck199=rolle==4 && art==5 && ort.z>1.060 && nah>0.;
  if(schmuck199){
    // Die beiden Reifkanten folgen z - .26 y = 1.38955 bzw. 1.41022.
    // Zur Seite vor den Creolen ausblenden. Die Kette endet unter 1.371.
    float hoehe199=ort.z-.26*ort.y;
    if(hoehe199>1.380 && abs(ort.x)<.046){
      vec2 grad199=vec2(ox.z,oy.z)-.26*vec2(ox.y,oy.y);
      float pixel199=length(grad199);
      float sichtbar199=(1.-smoothstep(.032,.046,abs(ort.x)))
                       *(1.-smoothstep(.0036,.0085,pixel199));
      float quer199=clamp((hoehe199-1.39988)*96.75,-1.,1.);
      float hang199=quer199*smoothstep(.35,1.,abs(quer199));
      // Eine weiche Wölbung im Licht. Silhouette und Position bleiben gleich.
      n=b166Relief(n,px,py,grad199,-.41*hang199*sichtbar199*nah);
      nv=clamp(dot(n,v),0.,1.);
      rand=(1.-nv)*(1.-nv);
    }
    rau=mix(rau,69.,nah);
    kraft=mix(kraft,.48,nah);
  }
#endif
`

const reflex=`
#if FERN == 0
  if(schmuck199){
    vec3 r199=reflect(-v,n);
    vec3 q199=r199*r199;
    vec3 umfeld199=(r199.x>0.?re:li)*q199.x+
                   (r199.y>0.?ob:un)*q199.y+
                   (r199.z>0.?vo:hi)*q199.z;
    // Einen Teil der matten Beleuchtung durch gerichtete Reflexion ersetzen.
    // Glieder unter Pixelgröße erhalten einen breiteren, schwächeren Reflex.
    float form199=smoothstep(.07,.55,glatt);
    float h199=clamp(dot(r199,l),0.,1.);
    float breit199=h199*h199;
    float glanz199=mix(breit199,breit199*breit199,form199);
    vec3 diffus199=ton*mix(weich,summe,.07);
    vec3 gold199=mix(ton,vec3(dot(ton,eliseY)),.28);
    float anteil199=nah*mix(.40,1.,form199);
    strahl+=anteil199*(.58*(ton*umfeld199-diffus199)+
      gerichtet*(.72*glanz199*akzent*gold199-.18*diffus199));
  }
#endif
`

export function lougold199(shader,suche=globalThis.location?.search){
  if(!suche?.includes('lougold199'))return shader
  const q=new URLSearchParams(suche)
  if(q.get('lougold199')!=='1'||q.get('material')==='0'||q.get('lou181')==='0')return shader
  const gl=shader.fragmentShader
  if(gl.includes(profil)&&gl.includes(reflex))return shader
  const i=gl.indexOf(ableitung),j=gl.indexOf(richtung)
  if(i<0||j<=i||i!==gl.lastIndexOf(ableitung)||j!==gl.lastIndexOf(richtung)
    ||!gl.includes('if(art==9 && rolle==4){')||gl.includes('schmuck199'))
    throw Error('Lou 199, Materialanschluss fehlt oder ist nicht eindeutig')
  const k=j+richtung.length
  shader.fragmentShader=gl.slice(0,i)+profil+gl.slice(i,k)+reflex+gl.slice(k)
  return shader
}
