import {suchstand213} from "../../einstellungen.js"
/**
 * Kino-Farben: satt, tiefes Schwarz, kein Schleier, kein Korn. Kein Lichthof und keine Unschärfe.
 * Rechnet nach der Filmkurve (tone.js) mit dem fertigen Licht des Schirms, 0 bis 1 und noch linear. Jeder Schritt ist
 * ein Faktor, darum bleibt Schwarz schwarz, nichts wird abgeschnitten, und Verläufe behalten ihre Stufen.
 * Der harte Blitz (blitzkurve.js) kehrt vorher zurück und bleibt, wie er ist.
 * Räume ohne Eintrag sehen aus wie zuvor, auf den Bildpunkt genau.
 */
export const KINO = Object.freeze({
  // Schleier heraus, davon Helligkeit zurück, Sattheit, Dichte, Mitten heben, Schatten kühl gegen Licht warm
  schleier: .45, zurueck: .75, satt: .34, dichte: .10, heben: .16, teilung: 1
})
/** Weit unter einer Stufe des Schirms, also nicht da. Ganz 0 hieße ein eigenes Programm der Linse, das mitten im Spiel übersetzt wird. */
export const OHNE_KORN = 1e-6
const RAEUME = Object.freeze({ rombus: 1, berghall: .85, trezor: .9, globe: .6, sunrise: 1, 'elise-indoor': 1, barn: .65 })
/** 0 heißt unverändert: K-Street, Waterbridge, KissKat, House Garden, Elise Yard, Gang und Hof. */
export const anteil = id => Object.hasOwn(RAEUME, id) ? RAEUME[id] : 0

const klemm = x => Math.min(1, Math.max(0, x)), stufe = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t) }
/** Dieselbe Rechnung wie im Shader, zum Prüfen. c: drei Zahlen, linear. */
export function kino(c, a) {
  if (!(a > 0)) return [...c]
  const hell = q => .2126 * q[0] + .7152 * q[1] + .0722 * q[2]
  const y0 = hell(c), grau = Math.min(...c) * KINO.schleier * a * (1 - stufe(.05, .5, y0))
  // Das Grau geht, die Helligkeit kommt in den Mitten zurück: Haut bleibt hell, nur das Tiefe wird tiefer
  const zurueck = 1 + (y0 / Math.max(y0 - grau, 1e-6) - 1) * KINO.zurueck * stufe(.003, .03, y0)
  let q = c.map(v => (v - grau) * zurueck)
  const y = hell(q), hoch = Math.max(...q), s = (hoch - Math.min(...q)) / (hoch + .004)
  q = q.map(v => Math.max(0, y + (v - y) * (1 + KINO.satt * a * (1 - .6 * s))))
  const tief = 1 - stufe(.003, .07, y), licht = stufe(.03, .20, y) * (1 - stufe(.55, .92, y)), T = KINO.teilung * a
  const kraft = (1 - KINO.dichte * a * s * stufe(.10, .6, hoch)) * (1 + KINO.heben * a * licht)
  const ton = [1 + T * (.030 * licht - .045 * tief), 1 + T * .004 * licht, 1 + T * (.055 * tief - .040 * licht)]
  return q.map((v, i) => klemm(v * kraft * ton[i]))
}

const z = n => { const t = String(+n.toFixed(5)); return /[.e]/.test(t) ? t : t + '.' }
const GLSL = `uniform float kinoAnteil;
vec3 kinoFarbe(vec3 c){
  float a=kinoAnteil;
  if(a<=0.)return c;
  const vec3 W=vec3(.2126,.7152,.0722);
  float y0=dot(c,W),grau=min(c.r,min(c.g,c.b))*(${z(KINO.schleier)}*a)*(1.-smoothstep(.05,.5,y0));
  c=(c-grau)*(1.+(y0/max(y0-grau,1.e-6)-1.)*${z(KINO.zurueck)}*smoothstep(.003,.03,y0));
  float y=dot(c,W),hoch=max(c.r,max(c.g,c.b)),s=(hoch-min(c.r,min(c.g,c.b)))/(hoch+.004);
  c=max(vec3(y)+(c-y)*(1.+${z(KINO.satt)}*a*(1.-.6*s)),vec3(0.));
  float tief=1.-smoothstep(.003,.07,y),licht=smoothstep(.03,.20,y)*(1.-smoothstep(.55,.92,y)),T=${z(KINO.teilung)}*a;
  c*=(1.-${z(KINO.dichte)}*a*s*smoothstep(.10,.6,hoch))*(1.+${z(KINO.heben)}*a*licht);
  c*=vec3(1.+T*(.030*licht-.045*tief),1.+T*.004*licht,1.+T*(.055*tief-.040*licht));
  return clamp(c,0.,1.);
}
`
const wahl207=new URLSearchParams(suchstand213??'').getAll('kontrast207')
const an207=wahl207.length===1 && wahl207[0]==='1'
const staerke207={"kstreet":0.46,"elise-indoor":0.42,"trezor":0.4,"rombus":0.36,"berghall":0.34,"globe":0.34,"kisskat":0.32,"housegarden":0.29,"sunrise":0.24}
const farbe207=an207 ? GLSL+"\nuniform float tiefe207,ton416;\nvec3 kontrast207(vec3 c){\n  if((tiefe207<=0.&&ton416<=0.) || blitzSpektrum.b!=0.)return c;\n  vec2 p=gl_FragCoord.xy;\n  vec2 d=abs(p-vec2(960.,770.))-vec2(640.,140.);\n  float frei=smoothstep(0.,96.,max(d.x,d.y))*smoothstep(324.,444.,p.y);\n  float k=tiefe207*frei*(.80+.20*smoothstep(430.,680.,p.y));\n  c*=1.-k/(1.+8.*c); float y416=dot(c,vec3(.2126,.7152,.0722)); float m416=frei*smoothstep(.015,.070,y416)*(1.-smoothstep(.20,.58,y416))*(1.-smoothstep(.72,.96,max(c.r,max(c.g,c.b)))); return c-ton416*m416*mix(vec3(min(c.r,min(c.g,c.b))),c,.5);\n}\n" : GLSL
const KOPF = 'vec3 saltTone(vec3 c){', ENDE = /return (clamp\([^;]+\));\n\}\n(#define toneMapping saltTone\n)/

/** Einmal vor dem Vorwärmen, nach blitzkurve(). Gibt zurück, was beim Betreten eines Raums zu rufen ist (Name oder Stärke). */
export function kinofarbe(lens) {
  const wert = { value: 0 }, tiefe207 = { value: 0 }, ton416 = { value: 0 }
  let zahl = 0
  for (const m of new Set([lens.final, lens.standardFinal, lens.photoFinal])) {
    const alt = m?.fragmentShader, an = alt?.indexOf(KOPF) ?? -1
    if (an < 0 || !ENDE.test(alt)) continue
    m.uniforms.kinoAnteil = wert
    if(an207){
      if(!m.uniforms.blitzSpektrum || !alt.slice(0,an).includes('uniform vec3 blitzSpektrum;')) throw Error('Kontrast 207 braucht die Blitzkurve vor der Filmfarbe')
      m.uniforms.tiefe207=tiefe207;m.uniforms.ton416=ton416
    }
    // Die Uniform des Blitzes steht direkt vor dem Kopf, davor kommt unsere Funktion.
    m.fragmentShader = (alt.slice(0, an) + farbe207 + alt.slice(an)).replace(ENDE, an207 ? 'return kontrast207(kinoFarbe($1));\n}\n$2' : 'return kinoFarbe($1);\n}\n$2')
    m.needsUpdate = true; lens._edited?.(alt, m.fragmentShader); zahl++
  }
  if (!zahl) throw Error('Kino-Farben: Die Kurve der Linse sieht anders aus als erwartet')
  const korn = lens.grain.amount
  return id => {
    const a = typeof id === 'number' ? id : anteil(id)
    wert.value = a
    if(an207)tiefe207.value=Object.hasOwn(staerke207,id)?staerke207[id]:0
    if(an207)ton416.value=id==='rombus'?.16:id==='kisskat'?.15:
      ['barn','elise-yard','waterbridge','sunrise'].includes(id)?.04:
       Object.hasOwn(staerke207,id)?.08:0
    lens.grain.amount = a ? OHNE_KORN : korn
    return a
  }
}
