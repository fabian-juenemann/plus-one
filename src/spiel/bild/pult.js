function kante208(ecken){
  const x=(ecken[0][0]+ecken[1][0])/2
  const y=Math.min(ecken[0][1],ecken[1][1])-3
  return [[x-177,y-42],[x+177,y-42],[x+181,y],[x-181,y]]
}
function zeige208(x,g){
  x.save()
  x.textBaseline='middle'
  x.textAlign='center'
  x.scale(.625,1)
  if(g.wert){
    x.font='560 44px Tafel, sans-serif'
    x.fillStyle='#dedede'
    x.fillText(g.wert,157,34,292)
    x.fillStyle='#fff'
    x.beginPath()
    x.moveTo(320,34);x.lineTo(367,34)
    x.moveTo(351,24);x.lineTo(367,34);x.lineTo(351,44)
    x.strokeStyle='#fff';x.lineWidth=4;x.lineJoin='round';x.lineCap='round';x.stroke()
  }
  x.font='700 48px Tafel, sans-serif'
  x.fillText(g.wort,g.wert?525:346,34,g.wert?301:638)
  x.restore()
}
/**
 * Bewegliches am Pult: zehn Faderkappen, Lämpchen, Pegelanzeige, laufende Wellenform auf den Bildschirmen, Zittern im Wasserglas.
 * Alles liegt als kleine Vierecke in einem einzigen Zeichenaufruf über dem Raumfoto. Die Kappen nehmen das Licht der Stelle an,
 * auf der sie stehen, also auch jedes Neon und jeden Strahler.
 * Das Pult ist zugleich die Tastatur: zehn Fader, zehn Finger. Unter den Fadern klebt ein beschriebener Streifen, und die nächste Taste
 * leuchtet in der Bahn ihres Fingers auf der Höhe ihrer Reihe. Was zu zeigen ist, sagt finger.js, die Zeichen malt tastenbild.js.
 */
import { BufferAttribute, CanvasTexture, CustomBlending, DataTexture, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, RGBAFormat, ShaderMaterial, SRGBColorSpace, UnsignedByteType, Vector2 } from 'three'
import { PLATE_LAYERS_GLSL } from "../../salt/engine/relight-plate.js"
import { LAYOUT, LAYOUTS } from '../layouts/aktiv.js'
import { BLATT, STREIFEN, feld, tastenbild } from './tastenbild.js'
import { Plattenschild, SCHILD_GLSL } from './plattenschild.js'

const MAX = 96, FADER = 10, u = value => ({ value })
const FARBEN = { finger: [1, .42, .10], rot: [1, .05, .02], gruen: [.10, 1, .22], orange: [1, .36, .04], blau: [.10, .34, 1], weiss: [1, .9, .75] }
const leer = () => { const t = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat, UnsignedByteType); t.needsUpdate = true; return t }

/** Gewichte für ein perspektivisch richtiges Viereck aus seinen vier Bildpunkten. */
function gewichte([a, b, c, d]) {   // a oben links, b oben rechts, c unten rechts, d unten links
  const nx = (a[0] - c[0]) * (b[1] - d[1]) - (a[1] - c[1]) * (b[0] - d[0]); if (Math.abs(nx) < 1e-6) return [1, 1, 1, 1]
  const t = ((a[0] - b[0]) * (b[1] - d[1]) - (a[1] - b[1]) * (b[0] - d[0])) / nx, m = [a[0] + t * (c[0] - a[0]), a[1] + t * (c[1] - a[1])], e = p => Math.hypot(p[0] - m[0], p[1] - m[1]), q = (p, g) => (e(p) + e(g)) / Math.max(e(g), 1e-6)
  return [q(a, c), q(b, d), q(c, a), q(d, b)]
}
/** Ecken in beliebiger Reihenfolge -> oben links, oben rechts, unten rechts, unten links. */
function ordne(e) { const y = [...e].sort((p, q) => p[1] - q[1]), o = y.slice(0, 2).sort((p, q) => p[0] - q[0]), n = y.slice(2).sort((p, q) => p[0] - q[0]); return [o[0], o[1], n[1], n[0]] }
/** Höhe der Tastenreihen auf dem Pult, in Bildpunkten: Zahlen bei den Reglern, obere Reihe bei den Tasten, Grundreihe am Fader, untere Reihe darunter. */
export const REIHEN = { zahlen: 986, oben: 1034, mitte: 1083, leer: 1083, unten: 1131 }
const STREIFEN_OBEN = 1141, STREIFEN_UNTEN = 1194, SEITE = 36, TASTE = 42, RAND = 26, WARM = [1, .43, .095], ZU = .11 // ein geschlossener Kanal: so tief, dass die Kappe den Buchstaben auf dem Band nicht verdeckt
const ANZEIGE_EN = { HÖHEN: 'HIGHS', HALL: 'REVERB', LICHTER: 'LIGHTS', SERIE: 'STREAK', 'BESTE SERIE': 'BEST STREAK', ZURÜCK: 'RECOVER', KOMBO: 'COMBO',
  '1/2 Schlag': '1/2 beat', '1 Schlag': '1 beat', aus: 'off', offen: 'open' }
/** Wo die Taste eines Griffs auf dem Pult liegt. Umschalt liegt beim kleinen Finger der anderen Hand, ganz außen. */
export function platz(bahn, g, umschalt = false) {
  const y = umschalt ? REIHEN.unten : REIHEN[g.reihe]
  if (g.reihe === 'leer') return { x: (bahn(4, y) + bahn(5, y)) / 2, y, w: 118, h: 34, feld: 0 }
  if (umschalt) return { x: bahn(g.umschalt, y) + (g.umschalt ? 1 : -1) * SEITE * 1.25, y: y - 7, w: 54, h: 40, feld: 1 }
  return { x: bahn(g.finger, y) + g.seit * SEITE, y, w: TASTE, h: 44, feld: feld(g.schrift) }
}
const kasten = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]

export class Pult {
  constructor({ plate, sprache = 'de', layout = LAYOUT }) {
    const P = plate.uniforms, g = this.geometrie = new InstancedBufferGeometry(), neu = (n, k) => { const a = new InstancedBufferAttribute(new Float32Array(MAX * k), k); g.setAttribute(n, a); return a }
    this.plate = plate; this._oben = neu('oben', 4); this._unten = neu('unten', 4); this._gewicht = neu('gewicht', 4); this._art = neu('art', 4); this._farbe = neu('farbe', 4)
    g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 2, 1, 1, 2, 3]); g.instanceCount = 0
    this._leer = leer(); this.teile = []; this.pegel = [0, 0]; /** Künstler und Titel auf den beiden Bildschirmen */ this.schild = new Plattenschild(); this._zitter = 0; this._offen = new Float32Array(10).fill(1); this._griffAn = 0; this._stellung = 0; /** @type {import('./griffanzeige.js').Griffanzeige|null} Was der Spieler gerade dreht. Das Spiel setzt es. */ this.griffe = null
    /** @type {import('./finger.js').Fingerzeig|null} Sagt jedes Bild, welche Taste zu zeigen ist. Das Spiel setzt es. */ this.finger = null; /** Eigenes Licht des Klebestreifens, damit er im Dunkeln lesbar bleibt */ this.leise = .055
    this.uniforms = { ...Object.fromEntries(['saltColoured', 'saltGrey', 'saltTint', 'saltColouredCount', 'saltGreyCount', 'saltColouredUse', 'saltGreyUse', 'saltGreyLayer', 'saltAlbedo', 'saltDynamic', 'saltDynamicOn'].map(k => [k, P[k]])),
      schirm: u(new Vector2(1920, 1200)), kappen: u(this._leer), kappenNormale: u(this._leer), tasten: u(this._leer), griffe: u(this._leer), schlag: u(new Vector2()), spur: u(new Vector2()), ...this.schild.uniforms }; this.uniforms.schild.value = this._leer
    const m = new ShaderMaterial({ name: 'Pult', glslVersion: GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: this.uniforms,
      vertexShader: `
in vec4 oben,unten,gewicht,art,farbe;
out vec3 q;flat out vec4 a,f;flat out vec3 lichtL,lichtR;
uniform vec2 schirm;
uniform sampler2D saltAlbedo,saltDynamic;uniform float saltDynamicOn;
${PLATE_LAYERS_GLSL}
// Licht auf einer weissen Fläche an dieser Stelle des Fotos.
vec3 hell(vec2 b){
  vec2 uv=b/schirm;vec3 d=textureLod(saltAlbedo,uv,0.).rgb;
  vec3 c=saltPlate(uv)/max(d,vec3(.03));
  if(saltDynamicOn>0.)c+=textureLod(saltDynamic,vec2(uv.x,1.-uv.y),0.).rgb;
  return c;
}
void main(){
  bool r=position.x>.5,o=position.y<.5;
  vec2 p=o?(r?oben.zw:oben.xy):(r?unten.xy:unten.zw);
  float w=o?(r?gewicht.y:gewicht.x):(r?gewicht.z:gewicht.w);
  q=vec3(position.xy,1.)*w;a=art;f=farbe;lichtL=lichtR=vec3(0.);
  if(art.x>3.5&&art.x<4.5){lichtL=hell(mix(oben.xy,unten.zw,.5)+vec2(14.,0.));lichtR=hell(mix(oben.zw,unten.xy,.5)-vec2(14.,0.));}
  if(art.x>4.5){vec2 m=(oben.xy+unten.xy)*.5;lichtL=vec3(max(.62,2.0*dot(hell(m+vec2(0.,30.))+hell(m-vec2(0.,30.)),vec3(.1,.35,.05))));}
  if(art.x<.5){vec2 m=art.zw;lichtL=.5*(hell(m+vec2(-17.,-6.))+hell(m+vec2(-16.,9.)));lichtR=.5*(hell(m+vec2(17.,-6.))+hell(m+vec2(16.,9.)));}
  gl_Position=vec4(p/schirm*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`,
      fragmentShader: `
in vec3 q;flat in vec4 a,f;flat in vec3 lichtL,lichtR;
layout(location=0) out highp vec4 pc_fragColor;
uniform sampler2D kappen,kappenNormale,tasten,griffe;uniform vec2 schlag,spur;
${SCHILD_GLSL}
float zufall(float x){return fract(sin(x*127.1)*43758.5453);}
float eckig(vec2 p,vec2 halb,float r){vec2 e=abs(p)-halb+r;return length(max(e,0.))+min(max(e.x,e.y),0.)-r;}

uniform vec4 bDeck[2], bPegel[16];
float b166Zeile(vec2 p,float wert,bool tempo){
  if(p.x<0. || p.x>=50. || abs(p.y)>=11.)return 0.;
  // Der Atlas hat feste Ganzzahlfelder. Auch bei einer vollen Minute
  // darf eine gerundete Kehrwertmultiplikation niemals 60 Sekunden zeigen.
  int spalte=int(p.x*.1);
  int n=int(wert), zeile;
  if(tempo){
    if(spalte==0 && n<1000)return 0.;
    zeile=spalte==3 ? 10 : (n/(spalte==0?1000:spalte==1?100:spalte==2?10:1))%10;
  }else{
    int minuten=n/60,sekunden=n%60;
    zeile=spalte==0 ? minuten/10 : spalte==1 ? minuten%10 :
          spalte==2 ? 11 : spalte==3 ? sekunden/10 : sekunden%10;
  }
  float z=float(zeile);
  vec2 texel=vec2(376.+48.*z,252.)+vec2(p.x-10.*float(spalte)-5.,p.y)*vec2(3.35,2.38);
  return textureLod(schild,texel/vec2(1024.,280.),0.).r;
}
vec3 b166AnzeigeBild(vec2 uv,int i,bool zeit){
  vec4 d=bDeck[i];
  vec2 p=uv*vec2(300.,72.);
  vec3 c=vec3(0.);
  if(d.z<.5)return c;
  vec3 farbe=d.z>1.5 ? vec3(.56,.75,1.) : vec3(.16,.68,.39);
  if(p.y<24. && d.x>0.){
    c+=farbe*b166Zeile(p-vec2(206.,13.),d.x,true);
    if(p.x>257. && p.x<290. && abs(p.y-13.)<9.)
      c+=farbe*.73*textureLod(schild,(vec2(976.,252.)+(p-vec2(273.5,13.))*2.85)/vec2(1024.,280.),0.).r;
  }
  if(p.y>=45.){
    if(d.y>=0.)c+=vec3(1.,.51,.115)*b166Zeile(p-vec2(10.,57.),d.y,false);
    float x=(p.x-69.)/(zeit?46.:221.);
    if(x>=0. && x<=1.){
      float ort=i==0 ? spur.x : spur.y;
      if(p.y>=65. && p.y<69.){
        c+=x<ort ? farbe*.78 : vec3(.032,.050,.087);
        c+=vec3(.69)*float(abs(x-ort)<(zeit?.016:.005));
      }
      if(p.y<64. && d.w>=0.){
        float j=x*32.+d.w;
        int n=min(31,int(j));
        float a=bPegel[i*8+n/4][n%4];
        float y=abs(p.y-55.);
        float rand=abs(fract(j)-.5);
        float hell=(1.-smoothstep(.34,.52,rand))*(1.-smoothstep(a*7.,a*7.+1.,y));
        c+=mix(vec3(.032,.25,.79),farbe,a)*hell*(x<.5?.96:.62);
        c+=vec3(.96,.24,.046)*(1.-smoothstep(.45,1.3,abs(p.x-(zeit?92.:179.5))));
      }
    }
  }
  return c;
}
void main(){
  vec2 uv=q.xy/q.z;vec4 c=vec4(0.);
  if(a.x<.5){
    // Faderkappe mit weichem Schatten auf dem Blech
    vec2 k=(uv-.5)*1.5+.5;
    // Das Licht kommt aus der Gasse, also von hinten: unter der Kappe ist es dunkel, und ihr Schatten fällt zum Betrachter hin
    vec2 s=(uv-vec2(.5,.60))*vec2(3.0,4.6),w=vec2(max(0.,abs(uv.x-.5)-.17),uv.y-.70)*vec2(7.5,uv.y<.70?14.:5.2);
    float schatten=1.-(1.-.70*exp(-dot(s,s)*1.1))*(1.-.62*exp(-dot(w,w)));
    vec2 t=vec2((a.y+clamp(k.x,.02,.98))*.1,clamp(k.y,.02,.98)),e=step(abs(k-.5),vec2(.5));
    vec4 b=textureGrad(kappen,t,dFdx(uv)*vec2(.15,1.5),dFdy(uv)*vec2(.15,1.5))*(e.x*e.y);
    vec3 n=textureGrad(kappenNormale,t,dFdx(uv)*vec2(.15,1.5),dFdy(uv)*vec2(.15,1.5)).xyz/max(b.a,.05)*2.-1.;
    // Jede Seite nimmt das Licht, das neben ihr auf dem Blech liegt. Die Seite zum Betrachter bleibt im Schatten.
    vec3 licht=mix(lichtR,lichtL,clamp(.5-.8*n.x,0.,1.));
    float form=.07+.62*max(0.,n.z)*max(0.,n.z)+.30*max(0.,n.y)+.16*abs(n.x);
    // Glanz: die hintere Kante fängt einen Streif, die Mulde einen weichen Schein
    float kante=pow(max(0.,dot(n,vec3(0.,.622,.783))),22.),mulde=pow(max(0.,dot(n,vec3(0.,.34,.94))),7.);
    c=vec4(b.rgb*licht*form+licht*(kante*.10+mulde*.016)*b.a+f.rgb*f.w*b.a*(.05+.11*dot(licht,vec3(.2,.7,.1)))*(.35+.65*n.z),b.a);
    c+=vec4(0.,0.,0.,schatten)*(1.-b.a);
  }else if(a.x<1.5){
    // Lämpchen: Glas, Kern, kleiner Hof
    vec2 d=(uv-.5)*vec2(a.z,a.w);float r;
    if(a.y<.5)r=length(d)-1.;
    else if(a.y<1.5){vec2 e=abs(d)-vec2(a.z,a.w)*.5+vec2(3.4);r=(length(max(e,0.))+min(max(e.x,e.y),0.)-1.)*.42;}
    else r=abs(length(d*vec2(1.,a.z/a.w))-a.z*.30)*.35-.5;
    float kern=smoothstep(.35,-.55,r),hof=exp(-max(r,0.)*1.5)*(a.y>.5&&a.y<1.5?smoothstep(1.,.7,max(abs(uv.x-.5),abs(uv.y-.5))*2.):smoothstep(1.,.3,length(uv-.5)*2.));
    c=vec4(f.rgb*f.w*(kern*(.75+.5*smoothstep(.1,-.9,r))+hof*.12),kern*.85*min(1.,f.w));
  }else if(a.x<2.5){
    // Pegel: zwölf Stufen, grün, gelb, rot
    float n=a.y,s=(1.-uv.y)*n,i=floor(s),an=smoothstep(i,i+.9,f.w*n),fuge=smoothstep(.08,.2,fract(s))*smoothstep(.98,.86,fract(s))*smoothstep(0.,.12,uv.x)*smoothstep(1.,.88,uv.x);
    vec3 z=i<n-4.5?vec3(.08,1.,.2):i<n-1.5?vec3(1.,.62,.04):vec3(1.,.04,.02);
    c=vec4(z*fuge*(.02+1.7*an),.75);
  }else if(a.x>4.5&&a.x<5.5){
    // Leuchtende Taste: warm von innen, die Schrift steht dunkel darin. a.w Breite, a.z Höhe mit Rand, a.y Feld im Blatt, +100 = matt, +200 = leerer Umriss
    // f.w Licht, f.x Deckung. F und J tragen den fühlbaren Strich
    float umriss=step(199.5,a.y),matt=step(99.5,a.y)-umriss,nr=mod(a.y,100.);vec2 p=(uv-.5)*vec2(a.w,a.z),halb=vec2(a.w,a.z)*.5-${RAND.toFixed(1)};
    float aussen=eckig(p,halb,8.),oben=eckig(p-vec2(0.,-3.),halb-vec2(3.5,6.),6.);
    float koerper=smoothstep(.6,-.6,aussen),flaeche=smoothstep(.7,-.7,oben);
    vec2 g=(p-vec2(0.,-3.))/44.+.5;float tinte=0.;
    if(all(greaterThan(g,vec2(.02)))&&all(lessThan(g,vec2(.98))))tinte=texture(tasten,(vec2(mod(nr,16.),floor(nr/16.))*64.+g*64.+vec2(0.,${BLATT.oben.toFixed(1)}))/vec2(${BLATT.breite.toFixed(1)},${BLATT.hoehe.toFixed(1)})).r*step(.5,nr);
    if(nr==${feld('F').toFixed(1)}||nr==${feld('J').toFixed(1)})tinte=max(tinte,smoothstep(.6,-.6,eckig(p-vec2(0.,13.5),vec2(6.5,1.1),1.))*.9);
    // Glas: in der Mitte hell, zum Rand satter. Die Vorderkante fällt ab
    float mitte=exp(-dot(p/halb,p/halb)*.55);
    vec3 glut=mix(vec3(1.,.23,.02),vec3(1.,.43,.085),mitte)*mix(.32,.60+.62*mitte,flaeche)*lichtL.x;
    vec3 stumpf=vec3(.105,.098,.090)*mix(.5,1.,flaeche)*lichtL.x;
    vec3 z=mix(glut*(1.-.965*tinte),mix(stumpf,vec3(.62,.57,.49)*lichtL.x,tinte),matt);
    float hof=exp(-max(aussen,0.)*.17)*smoothstep(0.,-6.,max(abs(p.x)-a.w*.5,abs(p.y)-a.z*.5))*(1.-koerper)*(1.-matt),schatten=exp(-max(eckig(p-vec2(0.,4.),halb,8.),0.)*.28)*(1.-koerper);
    float kasten=smoothstep(0.,-4.,max(abs(p.x)-a.w*.5,abs(p.y)-a.z*.5));
    if(umriss>.5){float rand=smoothstep(1.7,.5,abs(aussen+1.6));c=vec4(vec3(1.,.40,.08)*lichtL.x*f.w*(rand*.30+koerper*(.02+.17*tinte)),koerper*.62*f.x);}
    else c=vec4(z*koerper*f.w*f.x+vec3(1.,.40,.07)*hof*.24*f.w*f.x*lichtL.x,(koerper*.97+schatten*mix(.35,.55,matt))*f.x*kasten);
  }else if(a.x>7.5){
    // Lichtring um einen Regler: elf Punkte auf dem Blech, leuchtend bis zur Stellung. So dreht er sich sichtbar mit
    vec2 p=(uv-.5)*2.;float w=atan(p.x,p.y),i=floor((w+2.4)/.48+.5),m=(i*.48-2.4),r=length((p-vec2(sin(m),cos(m))*.80)*vec2(a.y,a.z)*.5);
    float an=smoothstep(-.6,.4,a.w*10.-i+.2)*step(-.5,i)*step(i,10.5);c=vec4(vec3(1.,.40,.07)*(smoothstep(1.9,.9,r)*(.10+1.15*an)+exp(-r*.55)*.10*an)*f.w,smoothstep(2.2,1.2,r)*.8*min(1.,f.w)*step(-.5,i)*step(i,10.5));
  }else if(a.x>6.5){
    // Kleine Anzeige: was gerade gedreht wird
    float t=texture(griffe,uv).r;vec2 e=vec2(108.,20.)*uv;float balken=step(17.,e.y)*step(e.y,18.6)*step(4.,e.x)*step(e.x,104.);
    c=vec4((vec3(.004,.003,.002)+vec3(1.,.52,.13)*(t*1.15+balken*(e.x<4.+100.*a.w?.9:.09)))*f.w,f.w);
  }else if(a.x>5.5){
    // Der Weg vom ruhenden Finger zur Taste: ein warmer Streif, der zur Taste hin heller wird
    float quer=abs(uv.x-.5)*2.,lang=a.y<.5?1.-uv.y:uv.y;c=vec4(vec3(1.,.40,.07)*exp(-quer*quer*5.)*smoothstep(1.,.7,quer)*(.10+.65*lang*lang)*smoothstep(0.,.12,lang)*f.w*lichtL.x*1.3,0.);
  }else if(a.x>3.5){
    // Klebestreifen: weißes Papierband, mit dem Stift beschrieben. Er nimmt das Licht des Raums und bleibt auch im Dunkeln leise lesbar
    vec3 t=texture(tasten,(vec2(a.y,a.z)+uv*vec2(a.w,${BLATT.streifen.toFixed(1)}))/vec2(${BLATT.breite.toFixed(1)},${BLATT.hoehe.toFixed(1)})).rgb;float da=smoothstep(.35,.65,t.g);
    vec2 korn=floor(uv*vec2(a.w,${BLATT.streifen.toFixed(1)})*.7);float faser=.93+.10*zufall(korn.x*.37+korn.y*1.71)+.03*sin(uv.x*a.w*.09+uv.y*3.);
    float d=textureOffset(tasten,(vec2(a.y,a.z)+uv*vec2(a.w,${BLATT.streifen.toFixed(1)}))/vec2(${BLATT.breite.toFixed(1)},${BLATT.hoehe.toFixed(1)}),ivec2(0,3)).b-textureOffset(tasten,(vec2(a.y,a.z)+uv*vec2(a.w,${BLATT.streifen.toFixed(1)}))/vec2(${BLATT.breite.toFixed(1)},${BLATT.hoehe.toFixed(1)}),ivec2(0,-3)).b;
    vec3 papier=mix(vec3(.60,.565,.48)*faser,vec3(.012,.011,.015),smoothstep(.12,.7,t.r));papier*=1.+.85*d;papier=mix(papier,papier*.52,t.b*.8);papier*=mix(1.,.80,smoothstep(.76,.84,uv.y)); // ab dort liegt das Band um die Vorderkante
    vec3 licht=mix(lichtL,lichtR,uv.x)*.72;licht=sqrt(licht*licht+vec3(1.,.64,.30)*f.w*f.w);
    c=vec4(papier*licht*da,da);
  }else{
    int i=a.y<.5 ? 0 : 1;
    bool zeit=i==1 && zeitfeld>.5;
    vec3 g=vec3(.001,.0016,.003)+schildbild(a.y,uv)*.98;
    g+=b166AnzeigeBild(uv,i,zeit)*min(1.,platte[i].z);
    vec3 uhr=zeit ? zeitzeile(uv)*.92 : vec3(0.);
    c=vec4(g*f.w+uhr,1.);
  }
  pc_fragColor=c;
}` })
    this.mesh = new Mesh(g, m); this.mesh.name = 'Pult'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 100; this.mesh.visible = false
    this.sprache = sprache; this.layout = layout
  }
  // Das Pult kann schon im Vorraum geladen sein, bevor das Spiel seine Menüsprache übergibt.
  get sprache() { return this._sprache }
  set sprache(wert) {
    this._sprache = wert === 'en' ? 'en' : 'de'
    this.schild.sprache = this._sprache
    this._beschrifte()
  }
  get layout() { return this._layout }
  set layout(wert) {
    this._layout = LAYOUTS[wert?.id ?? wert] ?? LAYOUT
    // Ruheplätze und Papier folgen gemeinsam der Belegung. Die Daumen teilen die Leertaste.
    this._heimat = this._layout.heim.map((zeichen, finger) => ({ zeichen, finger, schrift: zeichen.toUpperCase(), seit: 0, reihe: zeichen === ' ' ? 'leer' : 'mitte' }))
    this._beschrifte()
  }
  _beschrifte() {
    if (!this._spalten) return
    const key = `${this.sprache}|${this.layout.id}|${this._spalten}`
    if (this._tastenKey === key) return
    const alt = this._tasten
    this.uniforms.tasten.value = this._tasten = tastenbild(this._spalten, this.sprache, this.layout)
    this._tastenKey = key
    alt?.dispose()
  }
  _setze(i, ecken) { const [a, b, c, d] = ecken, w = gewichte(ecken); this._oben.setXYZW(i, a[0], a[1], b[0], b[1]); this._unten.setXYZW(i, c[0], c[1], d[0], d[1]); this._gewicht.setXYZW(i, ...w) }

  raum(d) {
    this.uniforms.schirm.value.set(d.breite || 1920, d.hoehe || 1200); const p = d.raum.pult, k = d.texturen; this.mesh.visible = !!p; this.plate.ripple.set(0, 0, 0, 0); this.plate.rippleBox.set(-1, -1, .01, .01); this.teile = []; if (!p) return
    this.uniforms.kappen.value = k.kappen ?? this._leer; this.uniforms.kappenNormale.value = k.kappenNormale ?? this._leer; this.anker = { massstab: 4, feld: [208, 192], anker: [], ...p.kappen }
    let n = 0; const T = this.teile
    const dazu = (art, daten, ecken, a = 0, b = 0, c = 0) => { if (n >= MAX) return; this._setze(n, ecken); this._art.setXYZW(n, art, a, b, c); this._farbe.setXYZW(n, 0, 0, 0, 0); T.push({ art, i: n++, ...daten }) }
    ;(p.schirme ?? []).filter(s => /[01]$/.test(s.name)).forEach((s, i) => dazu(3, { deck: i }, ordne(s.ecken).map(([x,y],j)=>[x+(j===0||j===3?-2:2),y+(j<2?-1.5:1.5)]), i))
    for (const l of p.laempchen ?? []) {
      const farbe = Array.isArray(l.farbe) ? l.farbe : FARBEN[l.farbe] ?? FARBEN.weiss, pad = l.name.includes('pad'), ring = l.r > 18, w = ring ? l.r * 3.2 : pad ? l.r * 2.2 + 9 : l.r * 5.2, h = ring ? l.r * 1.9 : pad ? 14.5 : l.r * 5.2
      const faderNr = l.name.startsWith('fader_') ? +l.name.slice(6) : -1
      const ruheH = pad ? ((+l.name.at(-1) + (l.name[7] === 'l' ? 0 : 3)) % 4 === 1 ? .30 : .045) : l.name.endsWith('1') ? .06 : .8
      dazu(1, { name: l.name, farbe, pad, ring, faderNr, ruheH }, kasten(l.x, l.y, w, h), ring ? 2 : pad ? 1 : 0, pad ? w - 9 : ring ? w : w / l.r, pad ? h - 9 : ring ? h : h / l.r)
    }
    ;(p.pegel ?? []).forEach((l, i) => dazu(2, { kanal: i }, ordne(l.ecken ?? kasten(l.x + l.breite / 2, l.y + l.hoehe / 2, l.breite, l.hoehe)), l.stufen ?? 12))
    // Klebestreifen: folgt der Neigung des Blechs, jeder Buchstabe steht in der Bahn seines Faders
    const F = p.fader ?? []; this.bahn = F.length >= FADER ? (i, y) => F[i].x_unten + (F[i].x_oben - F[i].x_unten) * (y - F[i].y_unten) / (F[i].y_oben - F[i].y_unten) : null
    if (this.bahn) {
      const b = this.bahn, mitte = (STREIFEN_OBEN + STREIFEN_UNTEN) / 2, seite = (i, y, l) => b(i, y) + l * .52 * (b(1, y) - b(0, y)), spalten = []
      for (const s of STREIFEN) {
        const ecken = [[seite(s.von, STREIFEN_OBEN, -1), STREIFEN_OBEN], [seite(s.bis, STREIFEN_OBEN, 1), STREIFEN_OBEN], [seite(s.bis, STREIFEN_UNTEN, 1), STREIFEN_UNTEN], [seite(s.von, STREIFEN_UNTEN, -1), STREIFEN_UNTEN]]
        const l = seite(s.von, mitte, -1), r = seite(s.bis, mitte, 1); spalten.push(Array.from({ length: FADER }, (_, i) => (b(i, mitte) - l) / (r - l) * s.w)); dazu(4, {}, ecken, s.x, s.y, s.w)
      }
      this._spalten = spalten; this._beschrifte()
    }
    if (k.kappen) (p.fader ?? []).slice(0, FADER).forEach((f, i) => dazu(0, { f, wert: -1, nr: f.finger ?? i }, kasten(f.x, 1100, 10, 10), f.finger ?? i))
    // Darüber: Grundstellung, leerer Ruheplatz, Lichtweg, verklungene Taste, Taste, die ab jetzt sitzt, Umschalt, nächste Taste
    if (this.bahn) for (const name of [...this._heimat.keys()].filter(i => i !== 4).map(i => `heim${i}`).concat(['umriss', 'weg', 'alt', 'fest', 'umschalt', 'taste'])) dazu(name === 'weg' ? 6 : 5, { name, finger: name.startsWith('heim') ? +name[4] : -1 }, kasten(-99, -99, 1, 1))
    // Kleine Anzeige in der Mitte und die Lichtringe um die beiden großen Regler daneben
    const m = (p.schirme ?? []).find(s => s.name === 'schirm_mischer'); if (m) {
      const e = ordne(m.ecken), y = e[3][1] - 2, x = [e[3][0] - 82, e[2][0] + 82]; dazu(7, { stellung: NaN, original208:e }, e)
      x.forEach((x, i) => dazu(8, { regler: i, stellung: NaN }, kasten(x, y, 54, 25), 54, 25))
    }
    this.geometrie.instanceCount = n; for (const a of [this._oben, this._unten, this._gewicht, this._art, this._farbe]) a.needsUpdate = true
    if (p.glas) { const g = p.glas; this.plate.rippleBox.set((g.x + g.breite / 2) / 1920, 1 - (g.y + g.hoehe / 2) / 1200, g.breite / 2 / 1920, g.hoehe / 2 / 1200) }
    this._zitter = 0
  }

  /** Diese Platte läuft jetzt: ein Stück aus dem Katalog. Ihr Name steht acht Takte lang groß da. */
  laeuft(stueck, schlag) { this.schild.laeuft(stueck, schlag); return this }
  /** Diese Platte liegt auf dem anderen Abspieler bereit. null: keine. */
  naechste(stueck) { this.schild.naechste(stueck); return this }

  /** Text der kleinen Anzeige. Nur neu gemalt, wenn er sich ändert. */
  _griff(g) {
    if (!g) return
    const text = (g.pult208?'208|':'')+`${this.sprache}|${g.wort}|${g.wert}`; if (text === this._griffText) return; this._griffText = text
    const en = this.sprache === 'en', wort = en ? ANZEIGE_EN[g.wort] ?? g.wort : g.wort, wert = en ? ANZEIGE_EN[g.wert] ?? g.wert.replace(',', '.') : g.wert
    const c = this._griffblatt ??= new OffscreenCanvas(432, 80), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 432, 80); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'
    // Zwischen Bezeichnung und Wert auch bei „LOOP 1/2“ mit „1/2 Schlag“ Luft lassen.
    if(g.pult208)zeige208(x,g)
    else {
    x.font = '560 40px Tafel, sans-serif'; x.textAlign = 'right'
    const rechts = Math.min(202, x.measureText(wert).width)
    if (wert) x.fillText(wert, 420, 52, 202)
    x.font = '700 50px Tafel, sans-serif'; x.textAlign = 'left'; x.fillText(wort, 12, 53, wert ? 392 - rechts : 408)
    }
    if (!this._griffbild) { const t = this._griffbild = new CanvasTexture(c); t.flipY = false; t.minFilter = t.magFilter = LinearFilter; t.generateMipmaps = false; this.uniforms.griffe.value = t } this._griffbild.needsUpdate = true
  }

  /**
   * z.fader 0..1 je Finger, z.pegel [links, rechts] 0..1, z.schlag, z.moment, z.energie, z.bass 0..1 für das Glas,
   * z.lampen ersetzt einzelne Farben. z.bildschirm regelt die Helligkeit, Vorgabe 0,5.
   */
  aktualisiere(z, zeit, dt) {
    if (!this.mesh.visible) return
    const F = z.fader ?? [], A = this.anker, s = A.massstab, bw = A.feld[0] / s, bh = A.feld[1] / s, gr = A.groesse ?? .8; let geom = false, art = false
    const zeig = this.bahn && this.finger ? this.finger.bild() : null, g = zeig?.griff, daumen = g?.reihe === 'leer', ruht = i => (zeig?.heim?.[i] ?? 0) * (i === 3 || i === 6 ? .26 : .13), dran = i => !g ? ruht(i) : i === g.finger || (daumen && i === 4) ? zeig.staerke : i === g.umschalt ? .6 * zeig.staerke : ruht(i)
    const griff = this.griffe?.bild(z.schlag ?? 0) ?? null, schlag = z.schlag ?? 0, puls = z.getragen ? 0 : Math.exp(-3 * (schlag - Math.floor(schlag))), pegel = z.pegel, ruhe = z.getragen ? 0 : .35 + .5 * (z.energie ?? .5)
    for (const t of this.teile) {
      if (t.art === 0) {
        let v = Math.min(1, Math.max(0, F[t.nr] ?? 0)); this._farbe.setXYZW(t.i, ...WARM, 6 * dran(t.nr))
        // Kanalprobe: ein Fader steht unten, bis sein Finger ihn hochzieht
        const o = this._offen[t.nr] += ((zeig?.offen ? +zeig.offen[t.nr] : 1) - this._offen[t.nr]) * Math.min(1, dt * 9); v = ZU + (v - ZU) * o
        if (Math.abs(v - t.wert) > 5e-4) {
          t.wert = v; geom = art = true; const f = t.f, x = f.x_unten + (f.x_oben - f.x_unten) * v, y = f.y_unten + (f.y_oben - f.y_unten) * v, g = gr * (1 + (.5 - v) * .13), a = A.anker[t.nr] ?? [A.feld[0] / 2, 140], ax = a[0] / s, ay = a[1] / s
          this._setze(t.i, kasten(x + (bw / 2 - ax) * g, y + (bh / 2 - ay) * g, bw * 1.5 * g, bh * 1.5 * g)); this._art.setXYZW(t.i, 0, t.nr, x, y)
        }
      } else if (t.art === 1) {
        const e = z.lampen?.[t.name] ?? this.griffe?.lampe?.(t.name, schlag), f = e ?? t.farbe; let h = 1
        if (!e) h = t.faderNr >= 0 ? .10 + 1.5 * (F[t.faderNr] ?? 0) * this._offen[t.faderNr] + 1.4 * dran(t.faderNr) : t.ring ? .55 + .18 * puls : t.ruheH
        this._farbe.setXYZW(t.i, f[0], f[1], f[2], h * (z.lampenhell ?? .5))
      } else if (t.art === 2) {
        const ziel = pegel ? pegel[t.kanal] ?? 0 : ruhe * (.55 + .45 * puls) * (1 - .05 * t.kanal), alt = this.pegel[t.kanal]; this.pegel[t.kanal] = ziel > alt ? ziel : alt + (ziel - alt) * Math.min(1, dt * 7)
        this._farbe.setXYZW(t.i, 0, 0, 0, this.pegel[t.kanal])
      } else if (t.art === 3) this._farbe.setXYZW(t.i, 0, 0, 0, z.bildschirm ?? .5)
      else if (t.art === 4) {
        // Das Papierband hat eine eigene kleine Leuchte.
        // Sie bleibt auch zwischen zwei Blitzen aufgedreht.
        const leise = z.sanft === false && z.blitzBand ? Math.max(this.leise, .28) : this.leise
        this._farbe.setXYZW(t.i, 0, 0, 0, leise)
      }
      else if (t.art === 7) {
        const hinweis=this.zeichen208?.(), signal=hinweis||griff
        if(!!hinweis!==!!t.anzeige208){
          t.anzeige208=!!hinweis
          this._setze(t.i,hinweis?(t.kante208??=kante208(t.original208)):t.original208)
          geom=true
          if(!hinweis&&!griff)this._griffAn=0
        }
        this._griff(signal); this._griffAn += ((signal ? 1 : 0) - this._griffAn) * Math.min(1, dt * 14); this._farbe.setXYZW(t.i, 0, 0, 0, this._griffAn)
        const st = signal?.stellung ?? this._stellung
        if (st !== t.stellung) { t.stellung = st; this._art.setW(t.i, st); art = true }
      }
      else if (t.art === 8) {
        const an = griff?.regler === t.regler; if (an) this._stellung = griff.stellung
        this._farbe.setXYZW(t.i, 0, 0, 0, t.an = (t.an ?? 0) + ((an ? 1 : 0) - (t.an ?? 0)) * Math.min(1, dt * 10))
        if (an && griff.stellung !== t.stellung) { t.stellung = griff.stellung; this._art.setW(t.i, griff.stellung); art = true }
      }
      else if (this._zeige(t, zeig)) { geom = true; art = true }
    }
    this._farbe.needsUpdate = true
    if (geom) this._oben.needsUpdate = this._unten.needsUpdate = this._gewicht.needsUpdate = true
    if (art) this._art.needsUpdate = true
    const S = this.schild; S.aktualisiere(schlag, dt, z.moment); this.uniforms.schlag.value.fromArray(S.schlaege); this.uniforms.spur.value.set(S.anteil(0), S.anteil(1))
    // Wasser: jeder Bassschlag stößt es an, danach klingt es aus
    const stoss = z.getragen ? 0 : z.bass ?? (z.energie ?? 0) * puls; this._zitter = Math.max(stoss, this._zitter * Math.exp(-dt * 3.2)); this.plate.ripple.set(this._zitter * this._zitter * .085, 17, (zeit * 21) % 6283.18, 0)
  }
  /** Eine der Tastenflächen stellen. Gibt true zurück, wenn sich ihre Lage geändert hat. */
  _zeige(t, zeig) {
    const n = t.name, G = zeig?.griff, W = zeig?.staerke ?? 0, b = this.bahn; let g = G, da = 0, licht = 1, wie = 0, sprung = 1, p = null
    if (t.finger >= 0) { // Grundstellung: alle Finger liegen. F und J sind heller, die fühlt man blind. Wo gerade die nächste Taste leuchtet, braucht es sie nicht
      const f = t.finger; g = this._heimat[f]; da = zeig?.heim?.[f] ?? 0; licht = f === 3 || f === 6 ? .36 : .20; if (G && G.finger === f && !G.hoch && !G.seit) da *= 1 - W
    } else if (n === 'taste') { da = W; sprung = 1 + .10 * Math.max(0, 1 - (zeig?.seit ?? 1e9) / 140) } // beim Erscheinen einen Hauch größer: das sieht man aus dem Augenwinkel
    else if (n === 'umschalt') { da = G?.umschalt != null ? W * .85 : 0; licht = .85 }
    else if (n === 'umriss') { da = zeig?.umriss ?? 0; if (da) { g = this._heimat[zeig.heimwaerts]; da *= 1 - (zeig.heim?.[zeig.heimwaerts] ?? 0); wie = 200 } }
    else if (n === 'weg') da = G && (G.hoch || G.seit) ? W : 0
    else if (n === 'fest') { const f = zeig?.fest; g = f?.griff; da = f?.staerke ?? 0; if (f) { sprung = 1 + .22 * (1 - f.setzt) ** 2; wie = f.setzt < 1 ? 0 : 200 } } // wie eine Taste, die einrastet
    else if (n === 'alt') { g = zeig?.alt?.griff; da = zeig?.alt?.staerke ?? 0; licht = .8 }
    this._farbe.setXYZW(t.i, da, 0, 0, !da ? 0 : t.art === 6 || wie === 200 ? da : licht); if (!da) return false
    const w = n === 'alt' ? zeig.alt.weg ?? 0 : 0, key = `${g.zeichen}|${sprung.toFixed(3)}|${w.toFixed(3)}|${wie}`; if (t.key === key) return false
    t.key = key; p = platz(b, g, n === 'umschalt')
    if (n === 'weg') {
      const y0 = REIHEN.mitte, x0 = b(g.finger, y0), l = Math.hypot(p.x - x0, p.y - y0) || 1, nx = -(p.y - y0) / l * 15, ny = (p.x - x0) / l * 15 // Streifen quer zur Richtung, die Taste ist oben
      this._setze(t.i, [[p.x - nx, p.y - ny], [p.x + nx, p.y + ny], [x0 + nx, y0 + ny], [x0 - nx, y0 - ny]]); this._art.setXYZW(t.i, 6, 0, 0, 0); return true
    }
    if (w) { const h = platz(b, this._heimat[g.finger]), e = w * w * (3 - 2 * w); p = { ...p, x: p.x + (h.x - p.x) * e, y: p.y + (h.y - p.y) * e, feld: w > .12 ? 0 : p.feld } } // das Licht geht mit dem Finger heim
    this._setze(t.i, kasten(p.x, p.y, (p.w + 2 * RAND) * sprung, (p.h + 2 * RAND) * sprung)); this._art.setXYZW(t.i, 5, p.feld + wie, p.h + 2 * RAND, p.w + 2 * RAND); return true
  }
  dispose() { this.geometrie.dispose(); this.mesh.material.dispose(); this._leer.dispose(); this.schild.dispose(); this._tasten?.dispose(); this._griffbild?.dispose() }
}
