/**
 * Minas Anlage aus dem Lastenrad. Auf den Paletten kommt der Spanngurt
 * um beide Gehäuse. Hinter der Lampe bleibt das Trichterhorn sichtbar.
 * Raum Barn, Meter in Three-Achsen. Die Gasse fällt um 3,5 Prozent.
 */
import { BufferGeometry, Float32BufferAttribute, GLSL3, Mesh, NoBlending, ShaderMaterial } from 'three'
import { Sonden } from './sonden.js'

const LINKS = -2.263, TIEFE = 3.65, DREHUNG = .74
const leer = { ende() {} }
const nah = (a, b) => Math.abs(a - b) < .001

// Plus One. Zwei getrennte Gehäuse pro Seite, auf denselben Paletten
// wie Minas alte Anlage. Alle Maße in Metern, die Front zeigt nach +z.
function eigenbau(seite, brett, flaeche) {
  const schnitt = [.818, .604, .358, 4], birke = [.68, .441, .228, 1]
  const lack = [.029, .054, .061, 5], stahl = [.47, .44, .36, 0]
  const schatten = [.006, .006, .008, 0], korb = [.064, .071, .079, 0]
  const gummi = [.019, .018, .019, 0], messing = [.60, .275, .081, 0]

  // Zargen und gefräste Fase. Vier schwarze Gummifüße zwischen den Kisten.
  for (const [von, bis] of [[.58, 1.24], [1.256, 2.158]]) {
    const y = (von+bis)/2, h = bis-von
    for (const s of [-1, 1]) {
      brett(.226*s, y, -.004, .024, h, .378, lack)
      brett(.226*s, y, .185, .024, h, .004, schnitt)
      brett(0, y+s*(h/2-.012), -.004, .428, .024, .378, birke)
      brett(0, y+s*(h/2-.012), .185, .428, .024, .004, schnitt)
      brett(.212*s, y, .174, .004, h-.048, .018, birke)
      if (von > 1) for (const z of [-.134,.134]) brett(s*.18, 1.248, z, .055, .016, .058, gummi)
    }
    brett(0, y, -.182, .428, h-.048, .018, lack)
    // Schallwand des Tieftöners, oben endet sie direkt unter dem Horn.
    const oben = Math.min(1.842, bis-.024)
    brett(0, (oben+von+.024)/2, .14, .428, oben-von-.024, .024, lack)
  }
  for (const s of [-1, 1]) for (const y of [.650, 1.192, 1.310, 1.800, 2.096])
    brett(s*.193, y, .155, .009, .009, .005, stahl)
  brett(0, .683, .154, .346, .066, .004, schatten)
  brett(0, .653, .158, .346, .005, .006, birke)

  // Die Konturen laufen gegen den Uhrzeigersinn. Der helle Holzmund
  // öffnet sich vom dunklen Treiber über eine gekrümmte Schallführung.
  function band(a, b, ton) {
    for (let i = 0; i < a.length; i++) {
      const j = (i+1)%a.length
      flaeche(a[i], a[j], b[j], b[i], ton)
    }
  }
  function horn(w, h, z) {
    const k = x => Math.sign(x)*Math.abs(x)**.48
    return Array.from({ length: 32 }, (_, i) => {
      const t = Math.PI*i/16
      return [w*k(Math.cos(t)), 1.988+h*k(Math.sin(t)), z]
    })
  }
  brett(0, 1.988, -.033, .428, .292, .012, schatten)
  const rahmen = horn(.215, .147, .155), mund = horn(.198, .129, .182)
  for (const s of [-1, 1]) {
    brett(.200*s, 1.988, .132, .028, .292, .024, lack)
    brett(0, 1.988+.133*s, .132, .372, .026, .024, lack)
  }
  band(rahmen, mund, schnitt)
  let a = mund
  for (let j = 1; j <= 10; j++) {
    const t = 1-j/10, f = .18+.82*t
    const b = horn(.042+.156*t*t, .025+.104*t*t, -.017+.199*t)
    band(a, b, [.78*f, .258*f, .052*f, 1])
    a = b
  }
  brett(0, 1.988, -.020, .080, .050, .003, schatten)

  // Korbrand, Sicke, Papiermembran und Staubkappe mit einem hellen
  // Messingring. Die beiden Chassis teilen sich keine Frontfläche.
  for (const y of [.970, 1.506]) {
    const kreis = (r, z) => Array.from({ length: 40 }, (_, i) => {
      const t = Math.PI*i/20
      return [r*Math.cos(t), y+r*Math.sin(t), z]
    })
    let last = kreis(.204, .153)
    for (const [r, z, ton] of [
      [.200, .164, korb], [.193, .166, messing], [.180, .166, gummi],
      [.172, .173, korb], [.164, .176, korb], [.154, .172, gummi],
      [.146, .165, schatten], [.070, .154, [.054, .057, .059, 2]],
      [.064, .160, gummi], [.041, .17, korb], [.0005, .174, gummi]
    ]) {
      const next = kreis(r, z)
      band(last, next, ton)
      last = next
    }
    for (let i = 0; i < 8; i++) {
      const t = Math.PI*(i+.5)/4
      brett(.187*Math.cos(t), y+.187*Math.sin(t), .168, .007, .007, .004, stahl)
    }
  }

  // Versatz und Riss der beiden Klebestreifen sind verschieden.
  // Rechts hat Mina vor dem Tragen mit Filzstift +One geschrieben.
  const plus = seite === 1, papier = [.95, .819, .536, 6]
  const pos = (x, y, z) => [x+(plus ? -.04 : .063), 1.778+y+(plus ? .045 : -.072)*x, z]
  const b = plus ? .123 : .073
  for (let i = 0; i < 7; i++) {
    const ecke = (s, n) => pos(s*(b+.003*Math.sin(n*17+s)), (n/7-.5)*.069, .154)
    flaeche(ecke(-1,i), ecke(1,i), ecke(1,i+1), ecke(-1,i+1), papier)
  }
  const tusche = [.010, .013, .021, 0]
  function zug(...weg) {
    for (let i = 2; i < weg.length; i += 2) {
      const u = weg[i]-weg[i-2], v = weg[i+1]-weg[i-1]
      const r = 3.45 / Math.hypot(u,v)
      const p = (a, s, t) => pos((weg[a]+s*v*r+t*u*r*.75)*.001,
        (weg[a+1]-s*u*r+t*v*r*.75)*.001, .1555)
      flaeche(p(i-2,1,-1), p(i,1,1), p(i,-1,1), p(i-2,-1,-1), tusche)
    }
  }
  if (!plus) {
    // Links ist nur das einfache Kreuz, mit demselben Stift.
    zug(-20,-2, 20,0)
    zug(-3,-19, 3,18)
    return
  }
  zug(-101,-2, -69,0)
  zug(-87,-17, -83,16)
  zug(-41,20, -54,11, -59,-6, -55,-18, -43,-22, -30,-16, -24,-2, -24,14, -31,21, -43,20)
  zug(-11,-20, -6,9, -9,-8, 2,6, 13,9, 17,3, 14,-13, 17,-18, 23,-17)
  zug(33,-8, 53,-4, 59,3, 56,9, 44,9, 35,1, 32,-10, 38,-18, 51,-19, 62,-14)
  // Abgestreifte orange Farbe am rechten Bandende auf dem Lack.
  flaeche([.092,1.746,.153],[.159,1.746,.153],[.159,1.831,.153],[.092,1.831,.153], [.029,.054,.061,7])
}

function anlage(seite) {
  const punkte = [], farben = [], index = []
  const birke = [.36, .194, .092, 1], kante = [.52, .33, .168, 1], alt = [.19, .097, .045, 1]
  const gummi = [.009, .008, .008, 0], eisen = [.075, .066, .059, 0]
  const stahl = [.41, .384, .335, 0], gurt = [.74, .122, .018, 3]

  function flaeche(a, b, c, d, ton) {
    const n = punkte.length / 3
    punkte.push(...a, ...b, ...c, ...d)
    farben.push(...ton, ...ton, ...ton, ...ton)
    index.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  function brett(x, y, z, b, h, t, ton) {
    const l = x - b / 2, r = x + b / 2, u = y - h / 2, o = y + h / 2, v = z + t / 2, a = z - t / 2
    // Die feste Barn-Kamera liegt im lokalen Raum der beiden Türme
    // bei x ≈ ±0,79 m (links negativ), y ≈ 2,18 m, z ≈ 4,22 m.
    // Von jedem Brett sieht sie nur Front, Oberseite und eine Flanke.
    // Für die alte Einzelbox (seite 0) bleibt der vollständige Bau.
    flaeche([l,u,v], [r,u,v], [r,o,v], [l,o,v], ton)
    if (!seite) flaeche([r,u,a], [l,u,a], [l,o,a], [r,o,a], ton)
    flaeche([l,o,v], [r,o,v], [r,o,a], [l,o,a], ton)
    if (!seite) flaeche([l,u,a], [r,u,a], [r,u,v], [l,u,v], ton)
    if (seite <= 0) flaeche([l,u,a], [l,u,v], [l,o,v], [l,o,a], ton)
    if (seite >= 0) flaeche([r,u,v], [r,u,a], [r,o,a], [r,o,v], ton)
  }
  // Unter dem Pult verschwinden die vier kleinen Ladungsträger im Bild.
  // Das letzte Deck liegt bei 58 cm, darauf die beiden Tieftöner.
  for (let i = 0; i < 4; i++) {
    const y = i * .145
    for (const x of [-.202, 0, .202]) brett(x, y + .064, 0, .083, .128, .394, alt)
    for (const z of [-.15, -.05, .05, .15]) brett(0, y + .1365, z, .5, .017, .094, birke)
  }
  if (seite) {
    eigenbau(seite, brett, flaeche)
    return fertig()
  }
  function gehause(von, bis) {
    const y = (von + bis) / 2
    brett(0, y, -.174, .424, bis - von - .052, .02, alt)
    for (const s of [-1, 1]) {
      brett(.224 * s, y, 0, .024, bis - von, .378, birke)
      brett(.224 * s, y, .19, .024, bis - von, .002, kante)
    }
    for (const h of [von + .013, bis - .013]) brett(0, h, 0, .424, .026, .378, birke)
  }
  gehause(.58, 1.796)
  brett(0, 1.201, .098, .424, 1.16, .014, alt)

  function kreis(y, radius, z, i) {
    const a = i * Math.PI / 16
    return [radius * Math.cos(a), y + radius * Math.sin(a), z]
  }
  function ring(y, a, b, z, t, ton) {
    for (let i = 0; i < 32; i++) flaeche(kreis(y, a, z, i), kreis(y, a, z, i + 1),
      kreis(y, b, t, i + 1), kreis(y, b, t, i), ton)
  }
  for (const y of [.961, 1.521]) {
    ring(y, .201, .193, .109, .154, gummi)
    ring(y, .193, .188, .154, .16, eisen)
    ring(y, .188, .177, .16, .16, gummi)
    ring(y, .177, .163, .16, .154, [.046, .044, .042, 2])
    ring(y, .163, .069, .154, .122, [.021, .02, .02, 2])
    ring(y, .069, .048, .122, .143, [.012, .012, .012, 2])
    ring(y, .048, .001, .143, .149, [.029, .028, .028, 2])
    for (let i = 2; i < 32; i += 4) {
      const [x, h] = kreis(y, .182, 0, i)
      brett(x, h, .162, .007, .007, .005, eisen)
    }
  }
  brett(0, .685, .108, .356, .074, .008, gummi)
  brett(0, 1.232, .136, .4, .028, .062, birke)

  // Die Schallführung ist hinten schmaler und tiefer als an der Front.
  brett(0, 1.802, 0, .414, .012, .35, gummi)
  gehause(1.808, 2.118)
  const mitte = 1.963
  for (const s of [-1, 1]) {
    brett(s * .195, mitte, .155, .034, .258, .026, birke)
    brett(0, mitte + s * .108, .155, .356, .042, .026, birke)
  }
  const rechteck = (x, y, z) => [[-x,mitte-y,z], [x,mitte-y,z], [x,mitte+y,z], [-x,mitte+y,z]]
  const mund = rechteck(.178, .087, .171), lippe = rechteck(.164, .075, .174), hals = rechteck(.051, .027, .045)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    flaeche(mund[i], mund[j], lippe[j], lippe[i], eisen)
    flaeche(lippe[i], lippe[j], hals[j], hals[i], [.018, .017, .016, 0])
  }
  flaeche(...hals, gummi)
  for (const x of [-.168, .168]) for (const y of [mitte - .082, mitte + .082])
    brett(x, y, .174, .006, .006, .005, stahl)

  // Gewebtes Band um das linke Seitenteil, die Ratsche sitzt außen.
  const x = -.212
  for (const z of [-.194, .194]) brett(x, 1.349, z, .039, 1.54, .006, gurt)
  for (const y of [2.121, .577]) brett(x, y, 0, .039, .006, .394, gurt)
  brett(x, 1.765, .202, .047, .092, .01, eisen)
  for (const seite of [-1, 1]) brett(x + seite * .023, 1.773, .211, .005, .103, .023, stahl)
  for (const y of [1.73, 1.794, 1.821]) brett(x, y, .219, .052, .009, .011, stahl)
  brett(x, 1.762, .213, .037, .054, .008, gurt)

  return fertig()

  function fertig() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(punkte, 3))
    g.setAttribute('pigment', new Float32BufferAttribute(farben, 4))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }
}

// Dieselben sechs Lichtrichtungen wie auf den Gesichtern nebenan.
// Der Dunst geht wie bei den Gästen nur bis zur Tiefe der jeweiligen Ecke.
const ecken = `
in vec4 pigment;
uniform vec4 wiesenLicht[6];
uniform bool amPlatz;
out vec3 ort, holzlicht;
out vec4 stoff, luft;
void main(){
  vec4 blick = modelViewMatrix * vec4(position, 1.);
  gl_Position = amPlatz ? projectionMatrix * blick : vec4(2.,2.,2.,1.);
  ort = position;
  stoff = pigment;
  vec3 n = mat3(modelMatrix) * normal;
  vec3 licht = n.x*n.x * (n.x > 0. ? wiesenLicht[0].rgb : wiesenLicht[1].rgb)
             + n.y*n.y * (n.y > 0. ? wiesenLicht[2].rgb : wiesenLicht[3].rgb)
             + n.z*n.z * (n.z > 0. ? wiesenLicht[4].rgb : wiesenLicht[5].rgb);
  holzlicht = licht + .045 * wiesenLicht[2].rgb;
  #ifdef MIT_LUFT
    luft = saltHaze(clamp(gl_Position.xy/gl_Position.w*.5+.5,0.,1.),-blick.z);
  #else
    luft = vec4(0.,0.,0.,1.);
  #endif
}`

const beize = `
in vec3 ort, holzlicht;
in vec4 stoff, luft;
layout(location=0) out highp vec4 pc_fragColor;
float korn(vec2 p) {
  vec3 q = fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main() {
  vec2 p = vec2(ort.x + ort.z, ort.y);
  vec3 ton = stoff.rgb;
  #ifdef EIGENE_BOXEN
  if (stoff.a > 3.5) {
    float rau = korn(floor(p*341.));
    if (stoff.a < 4.5) {
      // Stirnholz der laminierten Birke. Schräg gesehen mitteln sich
      // die Leinlinien, die Kante bleibt als warmes Holz sichtbar.
      float schicht = 430.*(abs(ort.x) > .214 ? abs(ort.x) : ort.y);
      float lage = 1.-smoothstep(.20,.62,fwidth(schicht));
      ton *= .92 + .16*rau + .20*lage*sin(6.283*schicht);
    } else if (stoff.a < 5.5) {
      ton *= .92+.16*rau;
    } else if (stoff.a < 6.5) {
      ton *= .952+.08*rau;
    } else {
      // Fleck im Lack. Offene, gegeneinander verschobene Bögen
      // mit ausgefransten Rändern statt eines echten Fingerabdrucks.
      vec2 d = (ort.xy-vec2(.125,1.788))*vec2(38.,26.);
      d.x -= .34*d.y;
      float radius = length(d);
      float druck = 1.-smoothstep(.76,.97,radius+.12*rau);
      float welle = length(d+vec2(.14+.12*d.y*d.y,-.2))*4.3;
      float steg = .71+.26*(1.-smoothstep(.2,.7,fwidth(welle)))*sin(6.283*welle);
      float luecke = smoothstep(.015,.095,abs(d.x+.10-.08*d.y)) + step(.0,d.y);
      ton = mix(ton,vec3(.99,.248,.041),druck*steg*min(1.,luecke));
    }
  } else
  #endif
  if (stoff.a > .5 && stoff.a < 1.5) {
    // Die Fasern der abgewetzten Kiste laufen um die Kante weiter.
    float quer = p.x + .003*sin(24.*p.y + sin(46.*p.x)) + .007*sin(9.*p.y);
    float poren = korn(floor(vec2(quer,p.y) * vec2(312.,25.)));
    float fleck = korn(floor(p * vec2(36.,18.)));
    float span = korn(floor(p*297.));
    float abrieb = smoothstep(.91,1.,.75 * poren + .25 * span);
    ton *= .43 + .64*poren + .31*fleck + .18*span;
    ton += abrieb * vec3(.185,.126,.075);
    float falz = min(.212-abs(ort.x),1.77-ort.y);
    if (ort.z < .17 && ort.z > .10 && falz > 0.) ton *= mix(.31,1.,smoothstep(0.,.04,falz));
  } else if (stoff.a > 1.5 && stoff.a < 2.5) {
    // Versetzte Löcher des Schutzgitters, auf Abstand mittelt sich das Muster.
    vec2 g = ort.xy * 108.;
    float deckung = 1.-smoothstep(.42,.82,max(fwidth(g.x),fwidth(g.y)));
    g.x += .5*mod(floor(g.y),2.);
    float steg = smoothstep(.24,.47,length(fract(g)-.5));
    ton = mix(ton,vec3(.052,.049,.045),mix(.47,steg,deckung));
  } else if (stoff.a > 2.5) {
    float saum = smoothstep(.014,.018,abs(ort.x+.212));
    ton *= (.92+.16*korn(floor(p*260.))) * (1.-.4*saum);
  }
  pc_fragColor = vec4(ton*holzlicht*luft.a+luft.rgb,1.);
}`

export function wiese(buehne, eigeneBoxen = false) {
  const d = buehne?.raum, szene = buehne?.szene, plate = buehne?.plate
  const k = d?.raum?.kamera
  if (d?.id !== 'barn' || d.raum?.name !== 'barn' || !szene?.isScene ||
      !d.plate?.depth?.isTexture || !plate?.groups?.length || !(plate.weights?.length >= plate.groups.length * 3) ||
      !nah(k?.position?.[0], 0) || !nah(k.position[1], 0) || !nah(k.position[2], 2.05) ||
      !nah(k.blick?.[0], 0) || !(k.blick[1] > 0) || !nah(k.blick[2], 2.05) ||
      !nah(k.brennweite_mm, 25) || !nah(k.sensor_breite_mm, 36)) return leer
  const sonden = new Sonden(d, plate)
  if (eigeneBoxen !== true) return aufstellen(buehne, sonden, 0)
  const links = aufstellen(buehne, sonden, -1)
  const rechts = aufstellen(buehne, sonden, 1)
  return { ende() { links.ende(); rechts.ende() } }
}

function aufstellen(buehne, sonden, seite) {
  const d = buehne.raum, szene = buehne.szene, plate = buehne.plate
  const x = seite > 0 ? -LINKS : LINKS, platz = sonden.platz(x, TIEFE)
  const licht = new Float32Array(24), amPlatz = { value: true }
  const haken = buehne.haken, nebel = haken?.glsl?.nebel
  const material = new ShaderMaterial({
    name: seite ? 'Plus One, Birkenmultiplex' : 'Birke, Stahl und Zurrband', glslVersion: GLSL3,
    uniforms: { ...haken?.uniforms, wiesenLicht: { value: licht }, amPlatz },
    defines: { ...(nebel ? { MIT_LUFT: 1 } : {}), ...(seite ? { EIGENE_BOXEN: 1 } : {}) },
    vertexShader: (nebel || '') + '\n' + ecken, fragmentShader: beize,
    // Die Bühne zeichnet zuerst die Tiefenplatte, dann alle Gegenstände.
    transparent: true, blending: NoBlending, depthWrite: true, depthTest: true, toneMapped: false
  })
  const box = new Mesh(anlage(seite), material)
  box.name = seite > 0 ? 'Plus One, rechts' : seite < 0 ? 'Plus One, links' : 'Barn, Minas Box'
  box.position.set(x, -.035 * TIEFE, -TIEFE)
  box.rotation.y = seite > 0 ? -DREHUNG : DREHUNG
  box.updateMatrix()
  box.matrixAutoUpdate = false
  box.renderOrder = -940
  let abgebaut = false
  box.onBeforeRender = () => {
    amPlatz.value = !abgebaut && buehne.raum === d
    if (amPlatz.value) platz.summe(plate.weights, licht, 0)
  }
  szene.add(box)
  buehne.renderer?.compile?.(box, buehne.kamera, szene)

  function ende() {
    if (abgebaut) return
    abgebaut = true
    box.visible = false
    szene.remove(box)
    box.geometry.dispose()
    material.dispose()
  }
  return { ende }
}
