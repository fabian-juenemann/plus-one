import {DataTexture,NearestFilter,RepeatWrapping,RGBAFormat,UnsignedByteType} from 'three';

/**
 * A tile of film grain: clumps a little larger than a pixel that all three layers share, and a fine part for each colour.
 * Mean .5, standard deviation about .16, seamless at the edges.
 */
export function grainTile(size=256,{seed=1,clump=.62,colour=.22}={}){
  if(!Number.isInteger(size)||size<32||size>1024||size&size-1)throw RangeError('Expected a power of two from 32 to 1024');
  let s=seed>>>0||1;
  const rnd=()=>{s=Math.imul(s^s>>>15,2246822519)+3266489917>>>0;return (s+.5)/4294967296};
  const noise=()=>{const a=new Float32Array(size*size);for(let i=0;i<a.length;i+=2){const r=Math.sqrt(-2*Math.log(rnd())),t=6.2831853*rnd();a[i]=r*Math.cos(t);a[i+1]=r*Math.sin(t)}return a};
  const shared=noise(),soft=new Float32Array(size*size),m=size-1,w=[-2,-1,0,1,2].map(k=>Math.exp(-k*k/(2*clump*clump))),sum=w.reduce((a,b)=>a+b),line=new Float32Array(size*size);
  let power=0;for(const k of w)power+=(k/sum)**2;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){let v=0;for(let k=-2;k<3;k++)v+=w[k+2]*shared[y*size+(x+k&m)];line[y*size+x]=v/sum}
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){let v=0;for(let k=-2;k<3;k++)v+=w[k+2]*line[(y+k&m)*size+x];soft[y*size+x]=v/sum/power}
  const own=[noise(),noise(),noise()],data=new Uint8Array(size*size*4),share=Math.sqrt(1-colour*colour);
  for(let i=0;i<size*size;i++){for(let c=0;c<3;c++)data[4*i+c]=Math.max(0,Math.min(255,Math.round(127.5+41*(share*soft[i]+colour*own[c][i]))));data[4*i+3]=255}
  return {data,size}
}

const HEAD='vec4 lensFinish(vec4 o){',FROM='uvec3 v=uvec3(',TO='float l=clamp(dot(o.rgb,';
/**
 * Grain from a tile in place of the hash that LensPass works out for every pixel. It looks like film instead of like
 * television snow, and on small GPUs one look is cheaper than the hash. lens.grain stays the switch and the amount.
 */
export class FilmGrain{
  constructor(lens,{size=256,seed=1,clump,colour}={}){
    const text=lens?.final?.fragmentShader;
    if(typeof text!=='string')throw TypeError('Expected a Salt LensPass');
    if(text.includes('saltGrainTile'))throw Error('This lens already has film grain');
    const at=text.indexOf(HEAD),from=text.indexOf(FROM,at),to=text.indexOf(TO,from);
    if(at<0||from<0||to<0)throw Error('The grain of this lens is not the one FilmGrain knows');
    const tile=grainTile(size,{seed,clump,colour});
    this.texture=new DataTexture(tile.data,size,size,RGBAFormat,UnsignedByteType);
    const t=this.texture;t.name='Salt film grain';t.wrapS=t.wrapT=RepeatWrapping;t.minFilter=t.magFilter=NearestFilter;t.needsUpdate=true;
    this._lens=lens;this._materials=[...new Set([lens.final,lens.standardFinal,lens.photoFinal].filter(m=>m?.fragmentShader.includes(FROM)))];
    this._old=text.slice(from,to);
    // Far apart from picture to picture, so that the tile never seems to slide.
    this._new=`uint v=uint(lensFilm.w);
    vec3 n=texelFetch(saltGrainTile,(ivec2(gl_FragCoord.xy)+ivec2(v*uvec2(${size*5/8+13|0}u,${size*3/8+7|0}u)))&${size-1},0).rgb-.5;
    `;
    this._head=`uniform sampler2D saltGrainTile;\n${HEAD}`;
    for(const m of this._materials){m.uniforms.saltGrainTile={value:t};this._edit(m,[HEAD,this._head],[this._old,this._new])}
  }
  _edit(m,...pairs){
    const old=m.fragmentShader;let text=old;
    for(const [a,b] of pairs)text=text.replace(a,()=>b);
    if(text===old)return;
    m.fragmentShader=text;m.needsUpdate=true;this._lens._edited?.(old,text)
  }
  get bytes(){return this.texture.image.data.length}
  dispose(){
    if(!this._lens)return;
    for(const m of this._materials){this._edit(m,[this._head,HEAD],[this._new,this._old]);delete m.uniforms.saltGrainTile}
    this.texture.dispose();this._lens=null
  }
}
