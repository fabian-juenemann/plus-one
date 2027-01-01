import {ACESFilmicToneMapping,Color} from 'three';
import {clamp} from './math.js';

/**
 * The film curve per channel turns a bright orange into yellow and then white, because the channels saturate one after
 * the other. These curves treat the three channels together. Greys look the same in all of them except neutral.
 *   channel    ACES fit per channel, as three.js draws it (the default of LensPass)
 *   luminance  one gain from the curve at the luminance. Bright saturated light still clips.
 *   hue        the curve at the largest and the smallest channel, the middle one placed in between in proportion
 *   neutral    Khronos PBR Neutral, as three.js draws it
 *   agx        AgX with a firm print: bright coloured light rolls off softly and pales like in a photograph
 */
export const TONE_MODES=Object.freeze(['channel','luminance','hue','neutral','agx']);
const TAG='/* salt tone curve */';
const START=`${TAG}
#ifdef TONE_MAPPING
`,END='#define toneMapping saltTone\n';
const number=n=>{const s=String(n);return /[.e]/.test(s)?s:s+'.'};

// Largest and smallest channel through the curve and the middle one in proportion keep the hue: the idea of the DNG
// reference code (RefBaselineRGBTone) and of the DCP profiles, written anew. The film curve is the ACES fit of three.js.
// It passes 1 by up to 1.6 %, so both ends are cut before the middle one is placed.
const film='max(RRTAndODTFit(x),vec3(0.))';
// AgX after Troy Sobotka, with the fit of Benjamin Wrensch that three.js and Filament use, and both matrices of its way in
// multiplied. The two powers around the look (2.2 out, KICK in) make one with the way back to linear light.
const AGX_IN=[[.544812,.373797,.081381],[.140419,.754108,.105397],[.088817,.178860,.732315]];
const AGX_LOOK=[[1.1271005818,-.1106066431,-.0164939387],[-.1413297635,1.1578237022,-.0164939387],[-.1413297635,-.1106066431,1.2519366066]];
const AGX_OUT=[[1.6605,-.5876,-.0728],[-.1246,1.1329,-.0083],[-.0182,-.1006,1.1187]];
const AGX_LOW=-12.47393,AGX_SPAN=16.5,AGX_KICK=1.12;
// punch 1: a harder print with deeper shadows and more colour, -1: a softer and paler one.
const PUNCH_KICK=.3,PUNCH_KEEP=.42;
const mat3=m=>`mat3(${[0,1,2].map(c=>m.map(r=>number(+r[c].toFixed(6))).join(',')).join(',')})`;
const BODY={
  luminance:`float y=dot(c,vec3(.2126,.7152,.0722));
  vec3 x=vec3(y);
  return clamp(c*(${film}.x/max(y,1e-7)),0.,1.);`,
  hue:`float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));
  vec3 x=vec3(hi,lo,0.);
  vec2 t=min(${film}.xy,1.);
  return clamp(mix(t.y+(c-lo)*((t.x-t.y)/max(hi-lo,1e-7)),c*(t.x/max(hi,1e-7)),KEEP),0.,1.);`,
  neutral:'return NeutralToneMapping(c);',
  agx:`vec3 x=clamp((log2(max(${mat3(AGX_IN)}*c,vec3(1e-10)))+${number(-AGX_LOW)})/${number(AGX_SPAN)},0.,1.),q=x*x;
  x=max((((15.5*x-40.14)*x+31.96)*q-6.868*x+.4298)*q+.1191*x-.00232,vec3(0.));
  x=pow(x,vec3(${number(AGX_KICK)}PUNCH_KICK));
  x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,.86+.44*KEEPPUNCH_KEEP);
  return clamp(${mat3(AGX_OUT)}*pow(max(${mat3(AGX_LOOK)}*x,vec3(0.)),vec3(2.2)),0.,1.);`
};

/** GLSL that replaces the tone mapping of three.js in the shader text after it. Empty for the mode channel. */
export function toneGLSL(mode='hue',keep=0,live=false){
  if(!TONE_MODES.includes(mode))throw RangeError('Unknown tone curve '+mode);
  if(!(keep>=0&&keep<=1))throw RangeError('Expected keep from 0 to 1');
  if(mode==='channel')return '';
  // saltOutput() of an HDR output and <tonemapping_fragment> both call toneMapping(), so both follow the macro.
  const p=live&&mode==='agx',body=BODY[mode].replace('PUNCH_KICK',p?`+${number(PUNCH_KICK)}*saltPunch`:'').replace('PUNCH_KEEP',p?`+${number(PUNCH_KEEP)}*saltPunch`:'');
  return `${START}${p?'uniform float saltPunch;\n':''}vec3 saltTone(vec3 c){
  c=min(max(c,vec3(0.)),vec3(65504.))*${mode==='neutral'?'1.':mode==='agx'?'toneMappingExposure':'(toneMappingExposure/.6)'};
  ${body.replace('KEEP',number(keep))}
}
${END}#endif
`
}
/**
 * saltTone() of a camera material, or '' without a ToneCurve. Three leaves tone mapping out of a draw into a buffer, so
 * a pass that applies the curve there puts this text after <tonemapping_pars_fragment> and calls saltTone().
 */
export function toneFunction(material){
  const s=material?.fragmentShader??'',at=s.indexOf(START);
  return at<0?'':s.slice(at+START.length,s.indexOf(END,at))
}

const fit=v=>Math.max((v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081),0);
const IN=[[.59719,.35458,.04823],[.076,.90834,.01566],[.0284,.13383,.83777]];
const OUT=[[1.60475,-.53108,-.07367],[-.10208,1.10813,-.00605],[-.00327,-.07276,1.07602]];
const apply=(m,v)=>m.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]);
function neutral(v){
  const start=.8-.04,low=Math.min(...v),offset=low<.08?low-6.25*low*low:.04;
  v=v.map(x=>x-offset);
  const peak=Math.max(...v);
  if(peak<start)return v;
  const d=1-start,next=1-d*d/(peak+d-start),g=1-1/(.15*(peak-next)+1);
  return v.map(x=>x*next/peak*(1-g)+next*g)
}
function agx(v,keep,punch){
  const x=apply(AGX_IN,v).map(a=>{const t=clamp((Math.log2(Math.max(a,1e-10))-AGX_LOW)/AGX_SPAN);
    return Math.max((((15.5*t-40.14)*t+31.96)*t*t-6.868*t+.4298)*t*t+.1191*t-.00232,0)**(AGX_KICK+PUNCH_KICK*punch)});
  const y=.2126*x[0]+.7152*x[1]+.0722*x[2],k=.86+.44*keep+PUNCH_KEEP*punch;
  return apply(AGX_OUT,apply(AGX_LOOK,x.map(a=>y+(a-y)*k)).map(a=>Math.max(a,0)**2.2))
}
/** The same curves on the CPU: linear Rec. 709 in, linear display light from 0 to 1 out. */
export function toneMap(color,{mode='hue',exposure=1,keep=0,punch=0}={}){
  if(!TONE_MODES.includes(mode))throw RangeError('Unknown tone curve '+mode);
  const list=color.isColor?color.toArray():Array.from(color),e=mode==='neutral'||mode==='agx'?exposure:exposure/.6;
  const c=list.map(v=>Math.max(v,0)*e);
  let out;
  if(mode==='channel')out=apply(OUT,apply(IN,c).map(fit));
  else if(mode==='neutral')out=neutral(c);
  else if(mode==='agx')out=agx(c,keep,punch);
  else if(mode==='luminance'){
    const y=.2126*c[0]+.7152*c[1]+.0722*c[2],g=fit(y)/Math.max(y,1e-7);
    out=c.map(v=>v*g)
  }else{
    const hi=Math.max(...c),lo=Math.min(...c),a=Math.min(fit(hi),1),b=Math.min(fit(lo),1),slope=(a-b)/Math.max(hi-lo,1e-7),g=a/Math.max(hi,1e-7);
    out=c.map(v=>(b+(v-lo)*slope)*(1-keep)+v*g*keep)
  }
  out=out.map(v=>clamp(v));
  return color.isColor?new Color().fromArray(out):out
}

// Lenses with a ToneCurve. The mode channel leaves no text that a second one could find.
const taken=/* @__PURE__ */new WeakSet();
/** Another tone curve for the final pass of a LensPass. Changing mode or keep compiles the pass again. */
export class ToneCurve{
  constructor(lens,{mode='hue',keep=0,live=false}={}){
    if(typeof lens?.final?.fragmentShader!=='string')throw TypeError('Expected a Salt LensPass');
    this._mode=mode;this._keep=keep;this._live=live;this._punch={value:0};this._materials=[];
    const text=toneGLSL(mode,keep,live);
    const all=[lens.final,lens.standardFinal,lens.photoFinal].filter(Boolean);
    if(taken.has(lens)||all.some(m=>m.fragmentShader.includes(TAG)))throw Error('This lens already has a tone curve');
    this._lens=lens;this._materials=all;this._text='';
    this._write(text);taken.add(lens)
  }
  get mode(){return this._mode}
  set mode(v){if(v!==this._mode){this._write(toneGLSL(v,this._keep,this._live));this._mode=v}}
  /** From 0, bright light bleaches as on film, to 1, it keeps its saturation. Modes hue and agx. In agx .5 is the plain look. */
  get keep(){return this._keep}
  set keep(v){if(v!==this._keep){this._write(toneGLSL(this._mode,v,this._live));this._keep=v}}
  /** With live, in agx: 0 is the plain print, up to 1 harder and more colourful, down to -1 softer and paler. Free to change in every frame. */
  get punch(){return this._punch.value}
  set punch(v){
    if(!(v>=-1&&v<=1))throw RangeError('Expected punch from -1 to 1');
    if(!this._live)throw Error('Create the ToneCurve with live to change punch');
    this._punch.value=v
  }
  /** Adds a camera material that shares the shader text, for example a copy without glare. */
  add(material){
    if(typeof material?.fragmentShader!=='string')throw TypeError('Expected a camera material');
    if(!this._lens||this._materials.includes(material))return this;
    if(!material.fragmentShader.includes(TAG))this._edit(material,'',this._text);
    this._materials.push(material);return this
  }
  _edit(m,from,to){
    const old=m.fragmentShader;
    if(this._live&&m.uniforms){if(to)m.uniforms.saltPunch=this._punch;else delete m.uniforms.saltPunch}
    if(from===to||!old.startsWith(from))return;
    m.fragmentShader=to+old.slice(from.length);m.needsUpdate=true;
    this._lens._edited?.(old,m.fragmentShader)
  }
  _write(text){
    if(!this._lens)throw Error('Tone curve disposed');
    for(const m of this._materials)this._edit(m,this._text,text);
    this._text=text
  }
  /** The curve of the CPU copy, with the exposure of a renderer if one is given. */
  map(color,exposure=1){return toneMap(color,{mode:this._mode,keep:this._keep,punch:this._punch.value,exposure})}
  dispose(){if(this._lens){this._write('');this._materials.length=0;taken.delete(this._lens);this._lens=null}}
}
/** True while the renderer draws a curve that the modes above are matched to. */
export const matchesFilm=renderer=>renderer?.toneMapping===ACESFilmicToneMapping;
