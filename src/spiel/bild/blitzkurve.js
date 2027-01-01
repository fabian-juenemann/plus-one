/**
 * Die AgX-Matrix verschiebt helle blaue Lampen nach Weiß.
 * Für eine einzelne Lichtfarbe genügt die neutrale Kennlinie
 * der Bühne. Nur die tatsächlich brennenden Kanäle belichten.
 * Der Raum, seine Schatten und der Dunst liegen schon in c.
 * Der bisherige Zweig bleibt für alle anderen Bilder bestehen.
 */
const ANFANG = 'vec3 saltTone(vec3 c){'
const KURVE = `uniform vec3 blitzSpektrum;
uniform float blitzPult;
${ANFANG}
  if (blitzSpektrum.b < 0. && gl_FragCoord.y > blitzPult && max(max(c.r,c.g),c.b)<.004) return vec3(0.);
  if (blitzSpektrum.b > 0. && gl_FragCoord.y > blitzPult) {
    float a = blitzSpektrum.g > .5 ? dot(c,vec3(.2126,.7152,.0722))
      : (blitzSpektrum.r > 0. ? .5*(c.r+c.b) : c.b);
    float x = clamp((log2(max(a*toneMappingExposure,1e-10))+12.47393)/16.5,0.,1.);
    float q = x*x;
    float y = (((15.5*x-40.14)*x+31.96)*q-6.868*x+.4298)*q+.1191*x-.00232;
    return blitzSpektrum*pow(clamp(y,0.,1.),2.464);
  }`

const NORMAL = [0, 0, 0], DUNKEL = [0, 0, -1]

// Das übliche Fülllicht würde die dunkle Wange aufhellen.
// Die Lichtseite der 3D-Leute wechselt ohne Nachlauf.
export function streiflicht(lampe, U, spiegel) {
  U.neigung.value = (lampe.links ? -1 : 1) * spiegel
  U.regler.value.set(.65, .38, .08, 0)
  U.fuell.value = .014
}

/** Einmal vor dem Vorwärmen, ohne weiteren Zeichengang. */
export function blitzkurve(lens, canvas) {
  // Die Fader und ihre Tasten haben eigenes, warmes Licht.
  // Nur im Saal gilt die Spektralkurve der einzelnen Röhre.
  const spektrum = { value: NORMAL }, pult = { value: 0 }
  // Das nachträgliche Glühen der Röhre lag im Trezor auf
  // der Schrift. Nur das schon vorhandene Streulicht im
  // Dunst bleibt. Der Filter liest im Blitz keine Bildpunkte.
  const glanz = lens.glint
  if (glanz?.fragmentShader?.includes('void main(){')) {
    const alt = glanz.fragmentShader
    glanz.uniforms.blitzSpektrum = spektrum
    glanz.fragmentShader = alt.replace('void main(){', `uniform vec3 blitzSpektrum;
void main(){
  if (blitzSpektrum.b != 0.) { gl_FragColor=vec4(0.,0.,0.,1.); return; }`)
    glanz.needsUpdate = true
    lens._edited?.(alt, glanz.fragmentShader)
  }
  const material = new Set([lens.final, lens.standardFinal, lens.photoFinal])
  for (const m of material) {
    if (!m?.fragmentShader?.includes(ANFANG)) continue
    const alt = m.fragmentShader
    m.uniforms.blitzSpektrum = spektrum
    m.uniforms.blitzPult = pult
    m.fragmentShader = alt.replace(ANFANG, KURVE)
    m.needsUpdate = true
    lens._edited?.(alt, m.fragmentShader)
  }
  let korn
  return lampe => {
    spektrum.value = lampe?.an === false ? DUNKEL : lampe?.ton ?? NORMAL
    if (lampe) pult.value = (canvas?.height || 1200) * .245
    // Wechselt der Raum mitten im Blitz, setzt er sein eigenes
    // Korn (kinofarbe.js). Dann gilt danach dieses, nicht das alte.
    const G = lens.grain
    if (lampe) {
      if (G.amount) { korn = G.amount; G.amount = 0 }
    } else if (korn != null) {
      if (!G.amount) G.amount = korn
      korn = null
    }
  }
}
