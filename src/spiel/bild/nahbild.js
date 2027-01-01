/**
 * Die dünnen Strahlen nutzen den vorhandenen Zug
 * BeamStarts bis zur Wand, mit dem Tiefentest der Bühne.
 * Der kleine Dunstpuffer lässt sie dafür ganz aus.
 * Alle Maße und Schatten liegen im Raum, in Metern.
 */

const MAX = 12
const u = value => ({ value })
const tafel = [-2, -2, -1, -1]
/** Der Rahmen um das Schreibfeld, in Bildteilen: links, unten, rechts, oben. Dort endet ein Strahl, der hinter der Tafel weiterläuft.
 * Der Shader lässt RAND frei, das passt in Rombus genau. Im Berghall ist der Rahmen schmaler, sonst stünde ein dunkler Kasten um die Tafel. */
const RAND = [.016, .022, .016, .022], RAHMEN = { berghall: [19 / 1920, 15 / 1200, 19 / 1920, 18 / 1200] }
const werte = () => new Float32Array(4 * MAX)
const ecke = (m, o, p) => m[o] * p[0] + m[o + 1] * p[1] + m[o + 2] * (p[2] ?? 0) + m[o + 3]

/** Erste Wand, Boden oder Decke entlang der optischen Achse. */
export function anschlag(o, x, y, z, stahl) {
  let t = 50
  if (x > 0) t = Math.min(t, ((stahl ? 9.75 : 9) - o[0]) / x)
  if (x < 0) t = Math.min(t, ((stahl ? -15 : -9) - o[0]) / x)
  if (y > 0) t = Math.min(t, ((stahl ? 15 : 9.9) - o[1]) / y)
  if (y < 0) t = Math.min(t, -o[1] / y)
  if (z > 0) t = Math.min(t, (-1.25 - o[2]) / z)
  if (z < 0) t = Math.min(t, ((stahl ? -31 : -37) - o[2]) / z)
  // Die Innenseiten der Stützen aus den beiden Raumbauten.
  // Trifft der Strahl die Stirnseite, endet er schon dort.
  if (Math.abs(x) > 1e-6) {
    const ab = ((stahl ? 8.6 : 6.29) - Math.sign(x) * o[0]) / Math.abs(x)
    if (ab < t) {
      const bis = ab + (stahl ? .8 : .62) / Math.abs(x)
      const halbe = stahl ? .5 : .39
      for (let d = stahl ? 2.5 : 4; d <= 34; d += stahl ? 5.5 : 6) {
        if (Math.abs(z) < 1e-6) {
          if (Math.abs(-o[2] - d) <= halbe) t = Math.min(t, ab)
        } else {
          const mitte = (-d - o[2]) / z, weg = halbe / Math.abs(z)
          const ein = Math.max(ab, mitte - weg)
          if (ein <= Math.min(bis, mitte + weg)) t = Math.min(t, ein)
        }
      }
    }
  }
  return Math.max(0, t)
}

/**
 * Projektion der zwei nächsten Hindernisse in die Blende.
 * u und v sind Querabstände in Radien des Lichtkegels.
 * Erst hinter dem Körper liegt sein Schatten.
 */
export function schatten(a, b, j, leute, zahl, o, dx, dy, dz, eng, bis, oben = false) {
  let ende = bis
  const horizontal = Math.sqrt(dx * dx + dz * dz)
  const rx = horizontal > 1e-4 ? -dz / horizontal : 1
  const rz = horizontal > 1e-4 ? dx / horizontal : 0
  const ux = -rz * dy, uy = horizontal, uz = rx * dy
  a[j + 2] = b[j + 2] = 100
  for (let k = 0; k < zahl; k += 4) {
    const x = leute[k] - o[0], y = leute[k + 1] - o[1], z = leute[k + 2] - o[2]
    const t = dx * x + dy * y + dz * z
    if (t <= .18 || t > bis) continue
    const l = rx * x + rz * z, h = ux * x + uy * y + uz * z
    const r = Math.abs(leute[k + 3]), hand = leute[k + 3] < 0, radius = t / eng
    // Nur unter der Traverse. Gerät ein Kopf in
    // den Kern, endet der Strahl vor der Stirn.
    // Am Rand geht er stufenlos weiter bis zum Boden.
    if (oben && !hand) {
      const quer = l * l + h * h, kern = r * 1.36 + .36 * radius
      const rand = kern + .16
      if (quer < rand * rand) {
        const u = Math.max(0, (quer - kern * kern) / (rand * rand - kern * kern))
        const frei = t - 1.64 * r
        ende = Math.min(ende, frei + (bis - frei) * u * u * (3 - 2 * u))
      }
    }
    if (t >= b[j + 2]) continue
    if (Math.abs(l) > radius + r * (hand ? 1 : 2) || h < -radius - r * 1.22) continue
    if (h > radius + (hand ? 1.22 * r : 1.8)) continue
    if (Math.abs(l) > radius + r && h < .85 * r - radius) continue
    const f = eng / t
    let W = b
    if (t < a[j + 2]) {
      for (let i = 0; i < 4; i++) b[j + i] = a[j + i]
      W = a
    }
    W[j] = l * f
    W[j + 1] = h * f
    W[j + 2] = t
    W[j + 3] = 1 / (leute[k + 3] * f)
  }
  return ende
}

const SCHATTEN = `
#define NAHLICHT
uniform float nahAn;
uniform int nahAb;
uniform vec4 nahTafel,nahLauf[12],nahA[12],nahB[12];

bool nahSchrift(vec2 uv) {
  vec2 rand=min(uv-nahTafel.xy,nahTafel.zw-uv);
  return rand.x>-.016 && rand.y>-.022;
}
float nahFrei(vec3 q,vec4 s) {
  // Von oben schneidet die Ebene durch die Schulter.
  // Die Deckung wächst entlang des Strahls über einen
  // Hand- oder Kopfdurchmesser. Der Umriss bleibt scharf.
  float bis=s.z+.20;
  float weg=(nahAn>2.5 || nahAn<1.) ? (s.w<0. ? .134 : .21) : 0.;
  if(q.z<bis-weg)return 1.;
  vec2 d=(q.xy/q.z-s.xy)*s.w;
  float kopf=dot(d*vec2(1.,.84),d*vec2(1.,.84));
  float leib=max(abs(d.x)*.51,d.y+1.94);
  float frei=smoothstep(.83,1.08,s.w<0. ? kopf : min(kopf,leib));
  if(q.z>=bis)return frei;
  return mix(1.,frei,smoothstep(bis-weg,bis,q.z));
}
float nahSicht(int i,vec3 q) {
  if(nahAn<.5 || i<nahAb)return 1.;
  if(q.z>nahLauf[i].y+.38)return 0.;
  return nahFrei(q,nahA[i])*nahFrei(q,nahB[i]);
}
`

// Die grobe Probe entscheidet nur, wo sich der genaue
// Lichttest lohnt. Auch eine schmale Kante bleibt scharf.
const HAUT = `
vec3 nahProbe(int i,vec3 p,vec3 n) {
  if(nahAn<.5)return saltMover(i,p,n);
  if(i<nahAb)return vec3(0.);
  vec3 q=saltMoverAim[i]*(p-saltMoverPos[i].xyz);
  float r=q.z+.94*nahLauf[i].w;
  return vec3(q.z>0. && q.z<nahLauf[i].y+.38 && dot(q.xy,q.xy)<r*r ? 1. : 0.);
}
vec4 nahDirekt(vec3 p,vec3 n) {
  vec3 summe=vec3(0.);
  float glanz=0.;
  float saum=1.-clamp(dot(n,normalize(cameraPosition-p)),0.,1.);
  saum*=saum;
  for(int i=nahAb;i<saltMoverCount;i++) {
    vec3 hin=saltMoverPos[i].xyz-p;
    vec3 q=saltMoverAim[i]*(-hin);
    vec4 lauf=nahLauf[i];
    if(q.z<lauf.x || q.z>lauf.y)continue;
    float r=q.z+.61*lauf.w;
    float d2=dot(q.xy,q.xy);
    if(d2>=r*r)continue;
    // Abstand vom Mantel in Metern. Unter dem Strahl
    // bleibt mehr Streulicht als darüber oder daneben.
    float d=sqrt(d2),ab=max(0.,d-q.z)/lauf.w;
    float unten=clamp(-q.y/max(.001,d),0.,1.);
    float luft=1.-smoothstep(.0,.32+.29*unten,ab);
    if(luft<=0.)continue;
    // Am nächsten Punkt im Kegel auf Schatten prüfen.
    vec3 punkt=vec3(q.xy*min(1.,q.z/max(.001,d)),q.z);
    float frei=nahSicht(i,punkt)*saltScreen(saltMoverPos[i].xyz,p);
    if(frei<=0.)continue;
    float weg=dot(hin,hin),inv=inversesqrt(max(weg,.0001));
    float seite=max(0.,dot(n,hin)*inv);
    vec3 lampe=saltMoverColour[i].rgb;
    vec3 l=lampe*(frei/(lampe.b+3.1*weg+.25));
    float iris=1.-smoothstep(1.-saltMoverShape[i].x,1.,d/q.z);
    float rand=(1.-smoothstep(.035,.31,ab))*seite;
    float streu=luft*luft*(.10+.22*unten)*(.48+.52*seite);
    summe+=l*(streu+rand*(.34+2.8*saum)+iris*seite*2.7);
    glanz=max(glanz,l.b*(rand*(.025+.68*saum)+iris*(.025+seite*seite*1.35)));
  }
  return vec4(summe,glanz)*(nahAn>1.5 ? 1. : .31);
}
`

// Nur die vorhandenen, tiefengeprüften Streifen.
// Die Breite folgt der Distanz zur Lampe in Metern.
const ECKE = `
out vec3 nahP;
out float nahRand;
void main(){
  nahP=vec3(0.);
  nahRand=0.;
  if(nahAn>.5 && gl_InstanceID>=nahAb){
    int i=gl_InstanceID;
    mat3 m=saltMoverAim[i];
    vec3 o=saltMoverPos[i].xyz,d=vec3(m[0].z,m[1].z,m[2].z);
    vec3 quer=cross(d,o-cameraPosition);
    float s2=dot(quer,quer);
    quer=s2>1.e-6 ? quer*inversesqrt(s2) : vec3(1.,0.,0.);
    float t=mix(nahLauf[i].x,nahLauf[i].y,position.x);
    float r=t/nahLauf[i].w;
    nahRand=position.y*r;
    nahP=o+t*d+quer*nahRand;
    gl_Position=projectionMatrix*viewMatrix*vec4(nahP,1.);
    onScreen=gl_Position.xyw;
    lamp=i;
    return;
  }
`
const LUFT = `
in vec3 nahP;
in float nahRand;
void main(){
  if(nahAn>.5 && lamp>=nahAb){
    vec2 uv=onScreen.xy/onScreen.z*.5+.5;
    if(nahSchrift(uv))discard;
    vec3 o=saltMoverPos[lamp].xyz;
    vec3 q=saltMoverAim[lamp]*(nahP-o);
    float r=abs(nahRand)*nahLauf[lamp].w/max(.01,q.z);
    // Beim Auftreffen bleibt die Vorderseite beleuchtet.
    // In der Luft endet der Weg schon an der Vorderkante.
    vec4 a=nahA[lamp],b=nahB[lamp];
    a.z-=a.w<0. ? .24 : .29;
    b.z-=b.w<0. ? .24 : .29;
    float deckung=nahFrei(q,a)*nahFrei(q,b)*saltScreen(o,nahP);
    if(r>=1. || deckung<.001)discard;
    float rand=1.-smoothstep(1.-saltMoverShape[lamp].x,1.,r);
    float sehne=sqrt(max(0.,1.-r*r));
    bool seide798=nahLauf[lamp].z<0.;
    float kern=1./(1.+r*r*(seide798?6.:48.));
    // Zwei Körnungen im selben, langsam ziehenden Dunst.
    vec3 wolke=nahP*vec3(.11,.18,.11)+saltHazeDrift;
    float grob=textureLod(saltHazeNoise,wolke,0.).r;
    float fein=textureLod(saltHazeNoise,wolke.zxy*3.+saltHazeDrift,0.).r;
    // Die ganze Bahn bleibt im Streifen. Von oben
    // zeichnet die harte Dichtegrenze sonst Absätze.
    float luft=saltHazeAir.x*((nahAn>2.5 || nahAn<1.)
      ? .88+.12*(grob+.48*fein-.74)
      : clamp(1.+(grob+.48*fein-.74)*2.65,.32,1.58));
    float weg=length(nahP-saltEye);
    float hell=luft*exp(-saltHazeAir.x*weg)*abs(nahLauf[lamp].z);
    // Zur Linse wird die Luft über der Pultkante klar.
    // Der letzte Querschnitt darf nicht im Bild stehen.
    if(saltMoverAim[lamp][2].z>0.)hell*=smoothstep(1.39,2.50,-nahP.z);
    if(nahAn>2.5 || nahAn<1.)hell*=smoothstep(0.,1.30,nahLauf[lamp].y-q.z);
    hell*=rand*sehne*(.012+.052*(1.-r)+.936*kern*kern)*deckung;
    // Im ersten Meter ist der Kern schmaler als ein Pixel.
    // Nur die Leistung ändert sich, der Rand bleibt stehen.
    float nah=nahAn>1.5 ? 2.85/(1.+1.55*q.z*q.z) : 0.;
    hell*=(1.+nah)*1.78/(.69+q.z*(.185+.045*q.z));
    vec3 licht=saltMoverColour[lamp].rgb;
    licht=mix(licht*vec3(.78,.89,1.),vec3(licht.b),kern*(seide798?.12:.95));
    pc_fragColor=vec4(licht*hell,1.);
    return;
  }
`

const licht = s => s.replace('vec3 saltMover(int i,', SCHATTEN + 'vec3 saltMover(int i,')
  .replace('return saltMoverColour[i].rgb*(', 'return saltMoverColour[i].rgb*nahSicht(i,q)*(')

/** Einmal vor dem Vorwärmen, auch beim späteren Raumwechsel. */
export class Nahbild {
  constructor(B) {
    this.U = {
      nahAn: u(0), nahAb: u(0), nahTafel: u(new Float32Array(tafel)),
      nahLauf: u(werte()), nahA: u(werte()), nahB: u(werte())
    }
    this.leute = new Float32Array(4 * 112)
    this.reihe = new Array(MAX)
    this.orte = new Uint8Array(MAX)
    this.lampen = new Array(MAX)
    this.hinten = 0
    this.zahl = 0
    const M = B.lichter, feld = B.dunst, start = B.anfaenge.mesh.material
    const wand = B.plate._lit.material
    this.licht = licht(M.glsl) + HAUT
    Object.assign(wand.uniforms, this.U)
    wand.fragmentShader = licht(wand.fragmentShader)
      .replace('vec3 l=saltMover(i,p,n);', 'if(nahAn>.5 && nahSchrift(vUV))break; vec3 l=saltMover(i,p,n);')
    Object.assign(start.uniforms, this.U)
    start.vertexShader = start.vertexShader.replace('void main(){', SCHATTEN + ECKE)
    start.fragmentShader = start.fragmentShader.replace('void main(){', SCHATTEN + LUFT)
    const an = this.U.nahAn, ab = this.U.nahAb, m = feld._beam.material
    // Nur dieser Zug lässt die Köpfe aus. Wand, Haut und
    // Streifen sehen dieselben geprüften Farben wie zuvor.
    const n = m.uniforms.saltMoverCount
    m.uniforms = { ...m.uniforms, saltMoverCount: { get value() { return an.value ? ab.value : n.value } } }
  }

  menschen(menge) {
    const luft = menge._points.material
    luft.fragmentShader = luft.fragmentShader.replace('c=saltMover(k,p,l);', 'c=nahProbe(k,p,l);')
    for (const { material: m } of menge.meshes) {
      m.fragmentShader = m.fragmentShader.replace('if(strong>1.e-5){', `
        if(nahAn>.5){
          if(strong>1.e-5){
            vec4 von=nahDirekt(vAt,n);
            float hand=smoothstep(.22,.32,vTall-vLeft.w);
            c+=((cloth+.018)*von.rgb+vec3(von.a*(.22+3.1*hand)))*deep*mix(shade.b,1.,.45);
          }
        }else if(strong>1.e-5){`)
    }
  }

  beginne(nah, sanft, feld) {
    this.zahl = 0
    this.hinten = this.U.nahAb.value = 0
    this.nah = nah
    // Unter 1,5 bleibt der sanfte Pegel aktiv.
    this.U.nahAn.value = !nah ? 0 : nah.vonDecke ? (sanft ? .75 : 3) : (sanft ? 1 : 2)
    if (nah) {
      const T = this.U.nahTafel.value, r = feld && RAHMEN[nah.name]; T.set(feld ?? tafel)
      if (r) for (let i = 0; i < 4; i++) T[i] += (i < 2 ? 1 : -1) * (RAND[i] - r[i])
    }
  }

  // Zwölf Plätze wie bisher. Im kleinen Dunstpuffer
  // stehen die Saalköpfe zuerst. Die offenen Geräte
  // vorn bekommen den Schluss im scharfen Streifen.
  verteile(H, orte) {
    const nah = this.nah, K = nah.koepfe, S = nah.hinten
    if (!S) {
      for (let i = 0; i < K.length; i++) this.lampen[i] = H[i]
      return K
    }
    const platz = Math.min(H.length, MAX)
    let frei = platz
    for (const k of K) if (k.kraft > 0) frei--
    let j = 0, toene = 0
    for (let i = 0; i < S.length && i < orte.length && (j < frei || nah.noten && toene < platz); i++) {
      const s = S[i], c = s.farbe
      if (!(c[0] + c[1] + c[2] > 1e-5)) continue
      // Eine Note bekommt den nächsten Saalplatz, auch wenn schon alle belegt sind.
      const n = nah.noten?.[i]?.note, spielt = n && nah.schlag - n.schlag < 1.5
      if (!spielt && j >= frei) continue
      const p = spielt ? toene++ : j
      if (p < j && j < frei) { this.orte[j] = this.orte[p]; this.reihe[j] = this.reihe[p] }
      this.orte[p] = i; this.reihe[p] = s
      if (p === j || j < frei) j++
    }
    this.hinten = j
    for (let i = 0; i < K.length; i++) {
      const k = K[i]
      this.lampen[i] = null
      if (!(k.kraft > 0) || j >= platz) continue
      this.lampen[i] = H[j]
      this.reihe[j++] = k
    }
    this.reihe.fill(null, j)
    return this.reihe
  }

  /** Die Wachkarte kennt den alten Dunst. Zusätzlich
   * bekommt jedes berührte Feld die Spitze des Streifens.
   * Die Kamera beider Räume hat 25 mm auf 36 mm Breite.
   * Kein Abzug für Tafel, Köpfe oder abnehmende Dichte. */
  felder(H, L, luft) {
    if (!this.nah) return
    const f = 24 * 25 / 36, gewinn = (this.U.nahAn.value <= 1 ? .19 : 1.36) * luft * 2.8
    for (let i = 0; i < this.nah.koepfe.length; i++) {
      const k = this.nah.koepfe[i], h = this.nah.hinten ? this.lampen[i] : H[i]
      if (!h) continue
      const hell = h.colour.z * gewinn
      if (!(hell > 0)) continue
      const o = k.ort
      const x = k.ziel[0] - o[0], y = k.ziel[1] - o[1], z = k.ziel[2] - o[2]
      const inv = 1 / Math.sqrt(x * x + y * y + z * z)
      const dx = x * inv, dy = y * inv, dz = z * inv
      const a = dz < 0 ? Math.max(.19, (-1.25 - o[2]) / dz) : .19
      const b = anschlag(o, dx, dy, dz, this.nah.stahl)
      if (b <= a) continue
      const fa = f / (-o[2] - dz * a), fb = f / (-o[2] - dz * b)
      const ax = 12 + (o[0] + dx * a) * fa, ay = 7.5 + (2.05 - o[1] - dy * a) * fa
      const bx = 12 + (o[0] + dx * b) * fb, by = 7.5 + (2.05 - o[1] - dy * b) * fb
      const vx = bx - ax, vy = by - ay, q = 1 / Math.max(1e-8, vx * vx + vy * vy)
      const breit = 1.34 * Math.tan(k.winkel)
      const ra = a * fa * breit + .71, rb = b * fb * breit + .71
      const x0 = Math.max(0, Math.floor(Math.min(ax - ra, bx - rb)))
      const y0 = Math.max(0, Math.floor(Math.min(ay - ra, by - rb)))
      const x1 = Math.min(24, Math.ceil(Math.max(ax + ra, bx + rb)))
      const y1 = Math.min(15, Math.ceil(Math.max(ay + ra, by + rb)))
      for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) {
        const px = u + .5 - ax, py = v + .5 - ay
        const t = Math.max(0, Math.min(1, (px * vx + py * vy) * q))
        const r = ra + t * (rb - ra)
        if ((px - t * vx) ** 2 + (py - t * vy) ** 2 <= r * r) L[v * 24 + u] += hell
      }
    }
  }

  person(x, y, z, r, hand = false) {
    const a = this.leute
    if (z < -10 || this.zahl >= a.length || !Number.isFinite(x + y + z + r) || r <= 0) return
    a[this.zahl++] = x
    a[this.zahl++] = y
    a[this.zahl++] = z
    a[this.zahl++] = hand ? -r : r
  }

  foto(g, m, o, mass) {
    // Der vierte Knochen trägt den Kopf.
    o += 3 * 12
    const p = g.kopfmitte ?? g.kopf
    const h = ecke(m, o + 4, p)
    this.person(ecke(m, o, p), h, ecke(m, o + 8, p), .105 * mass)
    // Hände über dem Kopf schneiden die waagerechte Bahn.
    // Das Vorzeichen trennt Hand und ganzen Körper.
    for (let seite = 0; seite < 2; seite++) {
      const hand = seite ? g.hand_r : g.hand_l
      if (!hand) continue
      const j = o + (seite ? 4 : 2) * 12
      const oben = ecke(m, j + 4, hand)
      if (oben > h) this.person(ecke(m, j, hand), oben, ecke(m, j + 8, hand), .067 * mass, true)
    }
  }

  /** Gleiche Reihenfolge wie MovingLights.update nach der
   * Prüfung. Ein ganz geschlossener Kopf belegt keinen Platz. */
  stelle(nah, H) {
    const U = this.U, lauf = U.nahLauf.value
    let j = 0
    for (let i = 0; i < this.hinten; i++) {
      const c = H[i].colour
      if (c.x + c.y + c.z > 1e-5) j += 4
    }
    U.nahAb.value = j / 4
    for (let i = 0; i < nah.koepfe.length; i++) {
      const h = nah.hinten ? this.lampen[i] : H[i]
      if (!h) continue
      const c = h.colour
      if (!(c.x + c.y + c.z > 1e-5)) continue
      const k = nah.koepfe[i], o = k.ort
      const x = k.ziel[0] - o[0], y = k.ziel[1] - o[1], z = k.ziel[2] - o[2]
      const f = 1 / Math.sqrt(x * x + y * y + z * z)
      const dx = x * f, dy = y * f, dz = z * f
      const beginn = dz < 0 ? Math.max(.19, (-1.25 - o[2]) / dz) : .19
      const ende = anschlag(o, dx, dy, dz, nah.stahl)
      const eng = 1 / Math.tan(k.winkel)
      const bis = schatten(U.nahA.value, U.nahB.value, j, this.leute,
        this.zahl, o, dx, dy, dz, eng, ende, nah.vonDecke)
      lauf[j] = Math.min(beginn, bis)
      lauf[j + 1] = bis
      lauf[j + 2] = U.nahAn.value <= 1 ? .135 : .25
      if(nah.kreuz&&i<2)lauf[j + 2] *= nah.vonDecke ? -.52 : 0
      if(k.seite875&&k.seite210&&nah.vonDecke&&(i===4||i===5)){
        // 72 cm hinter der Schulter endet der Weg. Der vorhandene
        // 1,30-m-Auslauf blendet ihn schon vor dem Ziel langsam ab.
        lauf[j + 1] = Math.min(lauf[j + 1],Math.sqrt(x*x+y*y+z*z)+.72)
        lauf[j + 2] *= -.30
      }
      lauf[j + 3] = eng
      j += 4
    }
  }
}
