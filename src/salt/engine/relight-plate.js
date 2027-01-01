import {
  BufferAttribute,BufferGeometry,DataArrayTexture,HalfFloatType,AlwaysDepth,CustomBlending,GLSL3,LinearFilter,Matrix3,Matrix4,Mesh,NearestFilter,
  NoBlending,OneFactor,OneMinusSrcAlphaFactor,RedFormat,RepeatWrapping,RGBAFormat,RGBFormat,ShaderMaterial,UnsignedByteType,UnsignedInt101111Type,Vector2,Vector3,Vector4,
  WebGLRenderTarget,FloatType
} from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';

/**
 * A room photographed one lamp group at a time, for a camera that stands still.
 * Light adds up, so the picture is the weighted sum of its layers. What moves (heads, a mirror ball, glowing words) is
 * lit from the depth and the normals of the photograph at half size and brought up along the edges of the room.
 */
export const MAX_COLOURED=16,MAX_GREY=10,MAX_MOVERS=12,MAX_PANELS=6,BALL_BEAMS=2;
const u=value=>({value});
const PI=Math.PI,MAP=320;

const vertexShader='out vec2 vUV;void main(){vUV=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const OCT=`vec3 saltOct(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.xy-=t*(step(0.,n.xy)*2.-1.);return normalize(n);}
`;

/* ------------------------------------------------------------------ moving lamps */

/**
 * GLSL of the moving lamps, for every shader that has to agree with the room: people, haze, props.
 *   vec3 saltMovers(vec3 p,vec3 n)   light of all heads on a white surface at p with the normal n
 *   vec3 saltBall(vec3 p,vec3 n)     light of the mirror ball
 *   float saltScreen(vec3 lamp,vec3 p)  0 where the board of MovingLights.screen stands in between
 * The first two leave out shadows, the board included. Uniforms: MovingLights.uniforms.
 */
export const MOVING_LIGHTS_GLSL=`
#ifndef SALT_MOVING_LIGHTS
#define SALT_MOVING_LIGHTS
precision highp sampler2DArray;
uniform int saltMoverCount;
uniform vec4 saltMoverPos[${MAX_MOVERS}];
uniform vec4 saltMoverColour[${MAX_MOVERS}];
uniform vec4 saltMoverShape[${MAX_MOVERS}];
uniform mat3 saltMoverAim[${MAX_MOVERS}];
uniform sampler2DArray saltGobos;
uniform int saltBallCount;
uniform vec4 saltBallAt,saltBallTurn;
uniform vec3 saltBallLamp[${BALL_BEAMS}];
uniform vec3 saltBallColour[${BALL_BEAMS}];
uniform highp sampler2D saltBallMap;       // written by MovingLights.render()
uniform vec4 saltScreenBox;                // x0, y0, x1, y1 of an upright board across the view
uniform float saltScreenAt;                // its world z
// 0 where the board stands between a lamp and p.
float saltScreen(vec3 lamp,vec3 p){
  float t=(saltScreenAt-lamp.z)/(p.z-lamp.z);
  if(!(t>0.&&t<1.))return 1.;
  vec2 h=mix(lamp.xy,p.xy,t),d=max(saltScreenBox.xy-h,h-saltScreenBox.zw);
  return smoothstep(-.02,.02,max(d.x,d.y));
}
// The iris of head i at the plane position g, 1 at its rim. lod blurs the pattern.
float saltIris(int i,vec2 g,float lod){
  float r=dot(g,g);
  if(r>=1.)return 0.;
  vec4 s=saltMoverShape[i];
  float m=smoothstep(0.,s.x,1.-sqrt(r));
  if(s.z>=0.)m*=textureLod(saltGobos,vec3(g*.5+.5,s.z),lod).r;
  return m;
}
vec3 saltMover(int i,vec3 p,vec3 n){
  vec3 away=p-saltMoverPos[i].xyz,q=saltMoverAim[i]*away;
  if(q.z<=0.||dot(q.xy,q.xy)>=q.z*q.z)return vec3(0.);
  float d2=dot(away,away);
  float facing=-dot(n,away);
  if(facing<=0.)return vec3(0.);
  return saltMoverColour[i].rgb*(saltIris(i,q.xy/q.z,saltMoverShape[i].w)*facing*inversesqrt(d2)/(d2+saltMoverPos[i].w));
}
vec3 saltMovers(vec3 p,vec3 n){
  vec3 sum=vec3(0.);
  for(int i=0;i<saltMoverCount;i++)sum+=saltMover(i,p,n);
  return sum;
}
vec2 saltOctPack(vec3 n){
  n/=abs(n.x)+abs(n.y)+abs(n.z);
  return n.z>=0.?n.xy:(1.-abs(n.yx))*(step(0.,n.xy)*2.-1.);
}
vec3 saltOctOpen(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.xy-=t*(step(0.,n.xy)*2.-1.);return normalize(n);}
// The dot whose tile lies closest to halfway between the pinspot and this way. The map names the middle of that dot, the rest
// follows from the distance: a tile is flat, so its dot is a sharp little square near the ball. The lamp is no point, so the dot
// grows by its width on the way, gets soft and round, and thins out. By the book it would thin out with the square, here it does so with the distance only: the eye
// adapts to the far wall, a picture does not.
// d: unit way from the ball, far: metres.
vec3 saltBallAlong(vec3 d,float far,float spread){
  vec3 sum=vec3(0.);
  float tile=saltBallAt.w*${PI.toFixed(5)}/saltBallTurn.y,grow=far*saltBallTurn.z*spread,half_=.5*tile+grow*.8,blur=min(half_,grow+.004),size=.5*tile/half_;
  vec2 at=clamp(saltOctPack(d)*.5+.5,0.,.9999);
  for(int j=0;j<saltBallCount;j++){
    vec3 m=texelFetch(saltBallMap,ivec2((at+vec2(float(j),0.))*${MAP}.),0).rgb;
    if(m.z<=0.)continue;
    vec3 c=saltOctOpen(m.xy),off=(d-c)*far,e=normalize(vec3(-c.z,0.,c.x)+vec3(1.e-5,0.,0.));
    vec2 q=abs(vec2(dot(off,e),dot(off,cross(c,e))));
    float w=1.-smoothstep(half_-blur,half_+blur,mix(max(q.x,q.y),length(q),min(1.,grow/tile)));
    sum+=saltBallColour[j]*(w*size*m.z);
  }
  return sum;
}
vec3 saltBall(vec3 p,vec3 n){
  if(saltBallCount==0)return vec3(0.);
  vec3 d=p-saltBallAt.xyz;
  float far=length(d);
  d/=far;
  float facing=-dot(n,d);
  return facing>0.&&far>saltBallAt.w*1.02?saltBallAlong(d,far,1.)*facing:vec3(0.);
}
#endif
`;

// The tile of the ball that looks along h (world, one long): its true direction, a little askew, and how well it reflects.
const FACET=`
uniform vec4 saltBallAt,saltBallTurn;
vec3 hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
vec4 saltFacet(vec3 h,out vec2 edge){
  float rows=saltBallTurn.y,sn=saltBallTurn.x,cs=saltBallTurn.w;
  vec3 b=vec3(cs*h.x+sn*h.z,h.y,cs*h.z-sn*h.x);
  float up=acos(clamp(b.y,-1.,1.))*(rows/${PI.toFixed(5)}),row=floor(up),ring=sin((row+.5)*(${PI.toFixed(5)}/rows));
  float tiles=max(3.,floor(2.*rows*ring)),shift=fract(row*.381966),along=atan(b.z,b.x)*(tiles/${(2*PI).toFixed(5)})+shift,col=floor(along);
  edge=abs(vec2(along-col,up-row)-.5);
  // Tiles sit a little askew, some are dull or chipped.
  vec3 r=hash(vec2(row,mod(col,tiles))+vec2(3.,11.));
  float la=(row+.5+(r.x-.5)*.34)*(${PI.toFixed(5)}/rows),lo=(col+.5-shift+(r.y-.5)*.34)*(${(2*PI).toFixed(5)}/tiles);
  vec3 t=vec3(sin(la)*cos(lo),cos(la),sin(la)*sin(lo));
  return vec4(cs*t.x-sn*t.z,t.y,cs*t.z+sn*t.x,r.z<.07?.05:.45+.75*r.z);
}
`;
// Every way from the ball, and the dot it belongs to: rg middle of the dot, b its strength. One square per pinspot.
const BALL_MAP=FACET+`
in vec2 vUV;out vec4 o;
uniform int saltBallCount;
uniform vec3 saltBallLamp[${BALL_BEAMS}];
vec2 pack(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);return n.z>=0.?n.xy:(1.-abs(n.yx))*(step(0.,n.xy)*2.-1.);}
vec3 open(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.xy-=t*(step(0.,n.xy)*2.-1.);return normalize(n);}
void main(){
  float x=vUV.x*${BALL_BEAMS}.;
  int j=int(x);
  o=vec4(0.);
  if(j>=saltBallCount)return;
  vec3 d=open(vec2(fract(x),vUV.y)*2.-1.),s=saltBallLamp[j],h=d+s;
  float len=length(h);
  if(len<.12)return;
  vec2 edge;
  vec4 f=saltFacet(h/len,edge);
  vec3 t=f.xyz;
  float face=dot(t,s);
  if(face<=0.)return;
  o=vec4(pack(normalize(2.*face*t-s)),face*f.w,1.);
}`;

/** Patterns for the heads, drawn once: 0 leaves, 1 bars, 2 dots, 3 rays, 4 window. White lets light through. */
export function goboTexture(size=128){
  if(!Number.isInteger(size)||size<16||size>512)throw RangeError('Bad gobo size');
  const n=5,data=new Uint8Array(size*size*n),step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  let seed=77;const rnd=()=>(seed=Math.imul(seed^seed>>>15,2246822519)+3266489917|0,(seed>>>0)/4294967296);
  const leaves=Array.from({length:46},()=>{const a=rnd()*6.283,r=Math.sqrt(rnd())*1.02;return [Math.cos(a)*r,Math.sin(a)*r,.07+.13*rnd(),rnd()*3.1416,.35+.35*rnd()]});
  const dots=[];for(let i=0;i<400&&dots.length<38;i++){const a=rnd()*6.283,r=Math.sqrt(rnd())*.9,d=[Math.cos(a)*r,Math.sin(a)*r,.045+.05*rnd()];if(dots.every(e=>Math.hypot(e[0]-d[0],e[1]-d[1])>e[2]+d[2]+.035))dots.push(d)}
  const soft=2.4/size;
  const draw=[
    (x,y)=>{let v=1;for(const [a,b,s,t,k] of leaves){const c=Math.cos(t),d=Math.sin(t),p=((x-a)*c+(y-b)*d)/s,q=((y-b)*c-(x-a)*d)/(s*k);v=Math.min(v,step(1-soft/s,1+3*soft/s,Math.hypot(p,q)+.25*Math.abs(p)**3))}return .04+.96*v},
    (x,y)=>step(.21-2*soft,.21+2*soft,Math.abs(((y*3.1+.5)%1+1)%1-.5)*1),
    (x,y)=>{let v=0;for(const [a,b,s] of dots)v=Math.max(v,1-step(s-soft,s+soft,Math.hypot(x-a,y-b)));return v},
    (x,y)=>{const a=Math.atan2(y,x),r=Math.hypot(x,y),w=Math.abs(((a/6.28318*9)%1+1)%1-.5);return Math.max(step(.27-soft/Math.max(r,.05)*3,.27+soft/Math.max(r,.05)*3,w)*step(.1,.16,r),1-step(.05,.08,r))},
    (x,y)=>step(.045,.045+2*soft,Math.abs(x))*step(.045,.045+2*soft,Math.abs(y))*(1-step(.62-soft,.62+soft,Math.max(Math.abs(x),Math.abs(y))))
  ];
  for(let k=0,o=0;k<n;k++)for(let j=0;j<size;j++)for(let i=0;i<size;i++)data[o++]=Math.round(255*Math.min(1,Math.max(0,draw[k]((i+.5)/size*2-1,(j+.5)/size*2-1))));
  const t=new DataArrayTexture(data,size,size,n);
  t.format=RedFormat;t.type=UnsignedByteType;t.magFilter=LinearFilter;t.minFilter=1008;t.generateMipmaps=true;t.unpackAlignment=1;t.needsUpdate=true;
  t.name='Salt gobos';return t
}

const _f=/* @__PURE__ */new Vector3(),_r=/* @__PURE__ */new Vector3(),_q=/* @__PURE__ */new Vector3();
/** Up to twelve moving heads and one mirror ball. Dark lamps cost nothing: only lit ones reach the shader. */
export class MovingLights{
  constructor({gobos=goboTexture()}={}){
    const list=make=>Array.from({length:MAX_MOVERS},make);
    this.gobos=gobos;this.glsl=MOVING_LIGHTS_GLSL;
    this.heads=list(()=>({position:new Vector3(),target:new Vector3(0,-1,0),colour:new Vector3(),angle:.12,soft:.35,gobo:-1,roll:0,blur:0,radius:.06,slot:-1}));
    this.ball={position:new Vector3(),radius:.3,angle:0,rows:46,spread:.011,slot:-1,leak:0,
      lamps:Array.from({length:BALL_BEAMS},()=>({from:new Vector3(0,1,0),colour:new Vector3()}))};
    /** One upright board across the view that stops beams, {x0,y0,x1,y1,z} in world metres, or null. */
    this.screen=null;
    // Drawn again only while the ball turns or its pinspots move.
    this.map=floats(MAP*BALL_BEAMS,MAP);this.map.texture.name='Salt ball dots';this._drawn=NaN;
    this.uniforms={saltBallMap:u(this.map.texture),saltScreenBox:u(new Vector4(1,1,-1,-1)),saltScreenAt:u(1e6),saltMoverCount:u(0),saltMoverPos:u(list(()=>new Vector4())),saltMoverColour:u(list(()=>new Vector4())),
      saltMoverShape:u(list(()=>new Vector4(.35,0,-1,0))),saltMoverAim:u(list(()=>new Matrix3())),saltGobos:u(gobos),
      saltBallCount:u(0),saltBallAt:u(new Vector4(0,0,0,.3)),saltBallTurn:u(new Vector4(0,46,.012,1)),
      saltBallLamp:u(Array.from({length:BALL_BEAMS},()=>new Vector3(0,1,0))),saltBallColour:u(Array.from({length:BALL_BEAMS},()=>new Vector3()))}
  }
  /** Writes heads and ball into the uniforms. Call once per frame, before anything that uses them is drawn. */
  update(){
    const U=this.uniforms;let n=0;
    for(const h of this.heads){
      if(!(h.colour.x+h.colour.y+h.colour.z>1e-5))continue;
      _f.subVectors(h.target,h.position);
      if(!(_f.lengthSq()>1e-8))continue;
      _f.normalize();
      _r.set(-_f.z,0,_f.x);
      if(_r.lengthSq()<1e-6)_r.set(1,0,0);
      _r.normalize();_q.crossVectors(_r,_f);
      const c=Math.cos(h.roll),s=Math.sin(h.roll),k=1/Math.tan(Math.min(1.4,Math.max(.004,h.angle)));
      const rx=_r.x*c+_q.x*s,ry=_r.y*c+_q.y*s,rz=_r.z*c+_q.z*s,ux=_q.x*c-_r.x*s,uy=_q.y*c-_r.y*s,uz=_q.z*c-_r.z*s;
      U.saltMoverAim.value[n].set(rx*k,ry*k,rz*k,ux*k,uy*k,uz*k,_f.x,_f.y,_f.z);
      U.saltMoverPos.value[n].set(h.position.x,h.position.y,h.position.z,h.radius*h.radius);
      U.saltMoverColour.value[n].set(h.colour.x,h.colour.y,h.colour.z,1);
      U.saltMoverShape.value[n].set(Math.max(.002,h.soft),h.slot,h.gobo,h.blur);n++
    }
    U.saltMoverCount.value=n;
    const b=this.ball,q=this.screen;n=0;
    if(q){U.saltScreenBox.value.set(q.x0,q.y0,q.x1,q.y1);U.saltScreenAt.value=q.z}else{U.saltScreenBox.value.set(1,1,-1,-1);U.saltScreenAt.value=1e6}
    for(const l of b.lamps)if(l.colour.x+l.colour.y+l.colour.z>1e-5){
      U.saltBallLamp.value[n].subVectors(l.from,b.position).normalize();U.saltBallColour.value[n++].copy(l.colour)
    }
    U.saltBallCount.value=n;U.saltBallAt.value.set(b.position.x,b.position.y,b.position.z,b.radius);
    U.saltBallTurn.value.set(Math.sin(b.angle),b.rows,b.spread,Math.cos(b.angle));
    return this
  }
  /**
   * Rough light of the heads and of the ball at a few points of the picture, on the processor and ahead of the drawing, for a FlashGuard.
   * The same cones as in the shaders, but without shadows, patterns and normals, so it is never too dark. Adds luminance to out[i].
   * @param points  x, y, z of a surface in world metres per point, seen from eye
   * @param share   what a surface throws back, air: scattering of the haze per metre, forward: as in HazeField
   */
  glance(points,eye,out,{share=.3,air=0,forward:g=.55}={}){
    this.update();const U=this.uniforms,N=points.length/3,y=c=>.2126*c.x+.7152*c.y+.0722*c.z;
    for(let i=0;i<U.saltMoverCount.value;i++){
      const P=U.saltMoverPos.value[i],M=U.saltMoverAim.value[i].elements,light=y(U.saltMoverColour.value[i]),soft=U.saltMoverShape.value[i].x;
      const ox=eye.x-P.x,oy=eye.y-P.y,oz=eye.z-P.z,qx=M[0]*ox+M[3]*oy+M[6]*oz,qy=M[1]*ox+M[4]*oy+M[7]*oz,qz=M[2]*ox+M[5]*oy+M[8]*oz,C=qx*qx+qy*qy-qz*qz;
      for(let k=0;k<N;k++){
        const vx=points[3*k]-eye.x,vy=points[3*k+1]-eye.y,vz=points[3*k+2]-eye.z,wx=M[0]*vx+M[3]*vy+M[6]*vz,wy=M[1]*vx+M[4]*vy+M[7]*vz,wz=M[2]*vx+M[5]*vy+M[8]*vz;
        const A=wx*wx+wy*wy-wz*wz,B=qx*wx+qy*wy-qz*wz,D2=B*B-A*C;
        if(D2<=0)continue;
        const sx=qx+wx,sy=qy+wy,sz=qz+wz,r=sz>0?Math.hypot(sx,sy)/sz:1;
        if(r<1){const e=Math.min(1,(1-r)/soft);out[k]+=light*share*e*e*(3-2*e)/((ox+vx)**2+(oy+vy)**2+(oz+vz)**2+P.w)}
        if(!(air>0))continue;
        const D=Math.sqrt(D2);let a,b;
        if(A>0){a=(-B-D)/A;b=(-B+D)/A;if(qz+wz*.5*(a+b)<=0)continue}else if(wz>0){a=(-B-D)/A;b=1}else{a=0;b=(-B+D)/A}
        a=Math.max(a,0);b=Math.min(b,1);if(b<=a)continue;
        const L=Math.sqrt(vx*vx+vy*vy+vz*vz),ts=-(ox*vx+oy*vy+oz*vz)/(L*L),h=Math.max(.045,Math.hypot(ox+vx*ts,oy+vy*ts,oz+vz*ts)),m=Math.min(b,Math.max(a,ts));
        const lx=ox+vx*m,ly=oy+vy*m,lz=oz+vz*m,q=1+g*g+2*g*(lx*vx+ly*vy+lz*vz)/(L*Math.hypot(lx,ly,lz)||1);
        out[k]+=light*air*(1-g*g)/4/(q*Math.sqrt(q))*Math.exp(-air*L*m)/h*(Math.atan(L*(b-ts)/h)-Math.atan(L*(a-ts)/h))
      }
    }
    // The ball: its dots cover a small part of the room, a point stands for their mean.
    const n=U.saltBallCount.value,b=U.saltBallAt.value,T=U.saltBallTurn.value;let light=0;for(let j=0;j<n;j++)light+=y(U.saltBallColour.value[j]);
    if(light>0)for(let k=0;k<N;k++){
      const far=Math.max(b.w,Math.hypot(points[3*k]-b.x,points[3*k+1]-b.y,points[3*k+2]-b.z));
      out[k]+=light*share*(.5*b.w*PI/T.y+.8*far*T.z)*b.w*T.y/(4*PI*far*far)
    }
    return out
  }
  /** update() and the map of the dots. Call it instead of update() once per frame if there is a ball. */
  render(renderer){
    this.update();const U=this.uniforms,n=U.saltBallCount.value;
    if(!n)return this;
    const T=U.saltBallTurn.value,key=[n,T.x,T.y,T.w,...U.saltBallLamp.value.flatMap(v=>[v.x,v.y,v.z])].join();
    if(key===this._drawn)return this;
    this._drawn=key;const before=renderer.getRenderTarget(),q=this.passes[0];
    try{renderer.setRenderTarget(this.map);q.render(renderer)}finally{renderer.setRenderTarget(before)}
    return this
  }
  /** For a warmup. */
  get passes(){
    return this._passes??=[new FullScreenQuad(new ShaderMaterial({name:'Salt ball dots',glslVersion:GLSL3,vertexShader,fragmentShader:BALL_MAP,uniforms:this.uniforms,depthTest:false,depthWrite:false,blending:NoBlending,toneMapped:false}))]
  }
  get bytes(){return this.map.width*this.map.height*8}
  dispose(){this.gobos?.dispose();this.map.dispose();for(const q of this._passes??[]){q.material.dispose();q.dispose()}}
}

// A mirror shows its pinspot only where the tile is turned just right, so a handful of tiles sparkle and the rest stay dark.
const SPARKLE_VERTEX=`
uniform vec4 saltBallAt;uniform vec3 saltEye;uniform mat4 saltBallView;
out vec2 vUV;
void main(){
  vec4 c=saltBallView*vec4(saltBallAt.xyz,1.),e=saltBallView*vec4(saltBallAt.xyz+vec3(0.,saltBallAt.w*1.12,0.),1.);
  float h=abs(e.y/e.w-c.y/c.w);
  vec2 p=c.xy/c.w+position.xy*h*vec2(saltBallView[0][0]/saltBallView[1][1],1.);
  vUV=p*.5+.5;gl_Position=c.w>0.?vec4(p,0.,1.):vec4(2.,2.,2.,1.);
}`;

/* ------------------------------------------------------------------ the eye */

/**
 * Exposure that follows the light the way an eye does: quick towards bright, slow towards dark, and never all the way,
 * so that a dark room stays dark. Give it the mean light of the frame, it returns the gain.
 */
export class PlateEye{
  constructor({key=.16,strength=.62,min=.05,max=12,brighter=1.1,darker=5.5}={}){
    if(![key,strength,min,max,brighter,darker].every(v=>Number.isFinite(v)&&v>0)||min>max||strength>1)throw RangeError('Bad eye');
    Object.assign(this,{key,strength,min,max,brighter,darker});this.stops=NaN
  }
  /** Gain wanted for a mean light, before any delay. */
  aim(mean){return Math.min(this.max,Math.max(this.min,(this.key/Math.max(mean,1e-6))**this.strength))}
  update(mean,dt){
    const goal=Math.log2(this.aim(mean));
    if(Number.isNaN(this.stops))this.stops=goal;
    else this.stops+=(goal-this.stops)*(1-Math.exp(-Math.max(0,dt)/(goal<this.stops?this.brighter:this.darker)));
    return 2**this.stops
  }
  /** Take the next reading at once, for a cut in the dark. */
  reset(){this.stops=NaN;return this}
}

/* ------------------------------------------------------------------ the plate */

// A loop over a uniform count keeps this hardware from fetching the layers side by side: seven coloured and four grey ones
// took 4.0 ms at 1920x1200 on a Radeon 740M, written out in steps they take 2.7. A step looks at 4 coloured or 2 grey layers.
const range=(from,to)=>Array.from({length:to-from},(_,i)=>from+i);
const layerSum=(coloured,grey,tint,one='',three='')=>`
  vec3 c=vec3(0.);
${range(0,MAX_COLOURED/4).map(k=>`  if(saltColouredCount>${4*k}){${range(4*k,4*k+4).map(i=>`c+=saltColouredUse[${i}].rgb*${coloured(`saltColouredUse[${i}].w`)}${one&&`*${one}(${i})`};`).join('')}}`).join('\n')}
  if(saltGreyCount>0){
    vec3 g=vec3(0.),t=${tint};
${range(0,MAX_GREY/2).map(k=>`    if(saltGreyCount>${2*k}){${range(2*k,2*k+2).map(i=>`g+=saltGreyUse[${i}]*${three?`(${grey(`saltGreyLayer[${i}]`)}*${three}(${i}))`:grey(`saltGreyLayer[${i}]`)};`).join('')}}`).join('\n')}
    c+=g*t*t*4.;
  }
  return c;`;
const LAYERS=`
precision highp sampler2DArray;
uniform sampler2DArray saltColoured,saltGrey;
uniform sampler2D saltTint;
uniform int saltColouredCount,saltGreyCount;
uniform vec4 saltColouredUse[${MAX_COLOURED}];
uniform mat3 saltGreyUse[${MAX_GREY}];
uniform float saltGreyLayer[${MAX_GREY}];
// Light of the room towards the camera. uv counts from the upper left corner, like the picture files.
vec3 saltPlate(vec2 uv){${layerSum(l=>`textureLod(saltColoured,vec3(uv,${l}),0.).rgb`,l=>`textureLod(saltGrey,vec3(uv,${l}),0.).rgb`,'textureLod(saltTint,uv,0.).rgb')}
}
// The same at one pixel of the files.
vec3 saltPlatePixel(ivec2 k){${layerSum(l=>`texelFetch(saltColoured,ivec3(k,int(${l})),0).rgb`,l=>`texelFetch(saltGrey,ivec3(k,int(${l})),0).rgb`,'texelFetch(saltTint,k,0).rgb')}
}
`;
/** Panels of a veil at most. */
export const MAX_VEIL=8;
/**
 * What a veil leaves of a group at one pixel, the arithmetic of the shader. panel: 0 none, 1 to 8. need: how far that panel has to be open,
 * 0 to 1, until light passes there. open: how far each panel is. sign 1: light only where it is open, -1: only where it is still shut.
 * The mean over the panels stays 1, so a weight keeps its meaning: the light of the whole picture.
 */
export function veilShare(panel,need,open,panels,sign){
  if(!panel||!sign)return 1;
  let mean=0;for(let i=0;i<panels;i++)mean+=open[i]/panels;
  const o=open[panel-1],m=o>0?Math.min(1,Math.max(0,(o-need)/.008+.5)):0;
  return sign>0?m/Math.max(mean,.002):(1-m)/Math.max(1-mean,.002)
}
const VEIL=`
uniform sampler2D saltVeilMap;
uniform float saltVeilOpen[${MAX_VEIL}];
uniform vec2 saltVeilScale;
uniform float saltVeilColoured[${MAX_COLOURED}];
uniform vec3 saltVeilGrey[${MAX_GREY}];
vec2 saltVeilNow;
// Factor of the groups that need an open panel in x, of those that need a shut one in y.
vec2 saltVeilAt(vec2 map){
  int panel=int(map.x*255.+.5);
  if(panel==0)return vec2(1.);
  float open=saltVeilOpen[panel-1],m=open>0.?clamp((open-map.y)/.008+.5,0.,1.):0.;
  return vec2(m,1.-m)*saltVeilScale;
}
float saltVeilOne(int i){float s=saltVeilColoured[i];return s>0.?saltVeilNow.x:s<0.?saltVeilNow.y:1.;}
vec3 saltVeilThree(int i){vec3 s=saltVeilGrey[i];return vec3(s.x>0.?saltVeilNow.x:s.x<0.?saltVeilNow.y:1.,s.y>0.?saltVeilNow.x:s.y<0.?saltVeilNow.y:1.,s.z>0.?saltVeilNow.x:s.z<0.?saltVeilNow.y:1.);}
vec3 saltPlateVeiled(ivec2 k){saltVeilNow=saltVeilAt(texelFetch(saltVeilMap,k,0).rg);${layerSum(l=>`texelFetch(saltColoured,ivec3(k,int(${l})),0).rgb`,l=>`texelFetch(saltGrey,ivec3(k,int(${l})),0).rgb`,'texelFetch(saltTint,k,0).rgb','saltVeilOne','saltVeilThree')}
}
`;
const DEPTH=`
uniform sampler2D saltDepth;
uniform vec2 saltDepthRange;
// Metres along the view axis from near/z in two bytes.
float saltMetres(vec2 rg){return min(saltDepthRange.y,saltDepthRange.x/max(dot(rg,vec2(65280.,255.)/65535.),1.e-6));}
`;
const RAY=`
uniform vec3 saltEye;
uniform mat3 saltRays;
// World way of the pixel, one metre long along the view axis. uv from the lower left corner.
vec3 saltRay(vec2 uv){return saltRays*vec3(uv*2.-1.,1.);}
`;

function floats(width,height,format=RGBAFormat,type=HalfFloatType,filter=NearestFilter){
  const t=new WebGLRenderTarget(width,height,{depthBuffer:false,stencilBuffer:false,format,type,minFilter:filter,magFilter:filter,generateMipmaps:false});
  return t
}
/**
 * The sparkle on the mirror ball itself, in full resolution: a small square over the ball in the plate, light only. Its tiles
 * are those of the moving dots. Needs a level camera; add mesh to the scene after the plate.
 */
export class BallSparkle{
  constructor(plate){
    const M=plate.moving?.uniforms;
    if(!M)throw TypeError('BallSparkle needs a plate with moving lights');
    this.plate=plate;const P=plate.uniforms,g=new BufferGeometry();
    g.setAttribute('position',new BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),3));g.setIndex([0,1,2,2,1,3]);
    this.uniforms={saltBallAt:M.saltBallAt,saltBallTurn:M.saltBallTurn,saltBallCount:M.saltBallCount,saltBallLamp:M.saltBallLamp,saltBallColour:M.saltBallColour,
      saltDepth:P.saltDepth,saltDepthRange:P.saltDepthRange,saltEye:P.saltEye,saltRays:P.saltRays,saltBallView:u(new Matrix4()),saltSparkle:u(1)};
    this.mesh=new Mesh(g,new ShaderMaterial({name:'Salt ball sparkle',glslVersion:GLSL3,uniforms:this.uniforms,transparent:true,depthTest:false,depthWrite:false,
      blending:CustomBlending,blendSrc:OneFactor,blendDst:OneFactor,toneMapped:false,vertexShader:SPARKLE_VERTEX,fragmentShader:DEPTH+RAY+FACET+`
in vec2 vUV;layout(location=0) out highp vec4 pc_fragColor;
uniform int saltBallCount;uniform vec3 saltBallLamp[${BALL_BEAMS}],saltBallColour[${BALL_BEAMS}];uniform float saltSparkle;
void main(){
  vec3 ray=saltRay(vUV),d=normalize(ray),o=saltEye-saltBallAt.xyz;
  float b=dot(o,d),k=b*b-dot(o,o)+saltBallAt.w*saltBallAt.w;
  if(k<=0.||saltBallCount==0)discard;
  float far=-b-sqrt(k),z=saltMetres(textureLod(saltDepth,vec2(vUV.x,1.-vUV.y),0.).rg)*length(ray);
  if(z<far-saltBallAt.w*.4)discard;
  vec2 edge;
  vec4 f=saltFacet((o+d*far)/saltBallAt.w,edge);
  vec3 m=reflect(d,f.xyz),c=vec3(0.);
  for(int j=0;j<saltBallCount;j++){
    float off=1.-dot(m,saltBallLamp[j]);
    // The lamp itself, and a faint veil from its housing and the haze around it.
    c+=saltBallColour[j]*(1.1*exp(-off*190.)+.0012*exp(-off*11.));
  }
  vec2 w=smoothstep(vec2(.5),vec2(.36),edge);
  pc_fragColor=vec4(c*(f.w*w.x*w.y*saltSparkle),0.);
}`}));
    this.mesh.name='Salt ball sparkle';this.mesh.frustumCulled=false;this.mesh.renderOrder=1
  }
  /** Once per frame, after MovingLights.update(). */
  update(){
    const c=this.plate.camera;this.uniforms.saltBallView.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
    this.mesh.visible=this.uniforms.saltBallCount.value>0;return this
  }
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose()}
}
/** Longest list of light groups that a surround view can hold. */
const MAX_SURROUND=64;
/**
 * The mirror ball itself, turning, for a plate that was photographed without it. Every tile is a flat mirror and shows one spot
 * of a small view of the room, seen from the middle of the ball. That view is stored per light group and summed with the weights
 * of the plate, so the ball follows the light of the room. The pinspots flash on the tiles that throw them at the camera.
 * Tiles and angle are those of the moving dots. Needs a level camera; add mesh to the scene after the plate, in place of BallSparkle.
 *
 * The view: one texture with a field of width x height texels per group of the plate, `columns` fields side by side, first row on
 * top. `fields` names the field of each group if their order differs, -1 for a group without one. Linear light towards the ball at weight one, with the colours of the surfaces, grey groups too. A way d (world) is found
 * at u = .5 + atan2(d.x, -d.z) / 2pi, v = .5 - asin(d.y) / pi.
 */
export class MirrorBall{
  constructor(plate){
    const M=plate.moving?.uniforms;
    if(!M)throw TypeError('MirrorBall needs a plate with moving lights');
    this.plate=plate;const P=plate.uniforms,haze=plate.haze,H=haze?.uniforms??{},g=new BufferGeometry();
    g.setAttribute('position',new BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),3));g.setIndex([0,1,2,2,1,3]);
    this.view=floats(1,1,RGBFormat,UnsignedInt101111Type,LinearFilter);this.view.texture.name='Salt view from the ball';this.view.texture.wrapS=RepeatWrapping;
    this._shown='';this.surround=null;
    this._sum={saltSurround:u(null),saltSurroundUse:u(Array.from({length:MAX_SURROUND},()=>new Vector4())),saltSurroundCount:u(0),saltSurroundColumns:u(1),saltSurroundSize:u(new Vector2(1,1))};
    this.uniforms={...H,saltBallAt:M.saltBallAt,saltBallTurn:M.saltBallTurn,saltBallCount:M.saltBallCount,saltBallLamp:M.saltBallLamp,saltBallColour:M.saltBallColour,
      saltDepth:P.saltDepth,saltDepthRange:P.saltDepthRange,saltEye:P.saltEye,saltRays:P.saltRays,saltPlateGain:P.saltPlateGain,saltCalm:P.saltCalm,saltCalmBy:P.saltCalmBy,
      saltBallView:u(new Matrix4()),saltSparkle:u(1),saltMirror:u(.86),saltAskew:u(.14),saltBallRoom:u(this.view.texture)};
    this.mesh=new Mesh(g,new ShaderMaterial({name:'Salt mirror ball',glslVersion:GLSL3,uniforms:this.uniforms,transparent:true,depthTest:false,depthWrite:false,
      blending:CustomBlending,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor,toneMapped:false,vertexShader:SPARKLE_VERTEX,fragmentShader:`
in vec2 vUV;layout(location=0) out highp vec4 pc_fragColor;
${haze?haze.glsl:''}${DEPTH}${RAY}${FACET}
uniform int saltBallCount;uniform vec3 saltBallLamp[${BALL_BEAMS}],saltBallColour[${BALL_BEAMS}];
uniform float saltSparkle,saltMirror,saltAskew,saltPlateGain,saltCalmBy;uniform vec4 saltCalm;uniform sampler2D saltBallRoom;
// Every tile leans its own way, more than the dots know: neighbours show different corners of the room, which is what glitters.
vec3 lean(vec3 h){
  float rows=saltBallTurn.y;
  vec3 b=vec3(saltBallTurn.w*h.x+saltBallTurn.x*h.z,h.y,saltBallTurn.w*h.z-saltBallTurn.x*h.x);
  float row=floor(acos(clamp(b.y,-1.,1.))*(rows/${PI.toFixed(5)})),tiles=max(3.,floor(2.*rows*sin((row+.5)*(${PI.toFixed(5)}/rows))));
  vec3 r=hash(vec2(row,mod(floor(atan(b.z,b.x)*(tiles/${(2*PI).toFixed(5)})+fract(row*.381966)),tiles))+vec2(41.,7.))-.5;
  return vec3(saltBallTurn.w*r.x-saltBallTurn.x*r.z,r.y,saltBallTurn.w*r.z+saltBallTurn.x*r.x);
}
vec3 room(vec3 d){return textureLod(saltBallRoom,vec2(.5+atan(d.x,-d.z)*${(.5/PI).toFixed(7)},.5-asin(clamp(d.y,-1.,1.))*${(1/PI).toFixed(7)}),0.).rgb;}
void main(){
  vec3 ray=saltRay(vUV),d=normalize(ray),o=saltEye-saltBallAt.xyz;
  float b=dot(o,d),by=sqrt(max(0.,dot(o,o)-b*b)),cover=clamp((saltBallAt.w-by)/max(fwidth(by),1.e-6)+.5,0.,1.);
  if(cover<=0.)discard;
  // What stands nearer in the photograph hides the ball.
  float far=-b-sqrt(max(0.,saltBallAt.w*saltBallAt.w-by*by)),z=saltMetres(textureLod(saltDepth,vec2(vUV.x,1.-vUV.y),0.).rg)*length(ray);
  if(z<far-saltBallAt.w*.4)discard;
  vec3 h=normalize(o+d*far);
  vec2 edge;
  vec4 f=saltFacet(h,edge);
  // Towards the rim the tiles get smaller than a pixel: there the ball shows the room as a smooth mirror would.
  float facing=-dot(h,d),tile=smoothstep(.10,.34,facing);
  vec3 n=normalize(mix(h,f.xyz+lean(h)*saltAskew,tile)),m=reflect(d,n),flash=vec3(0.);
  if(dot(m,h)<0.)m=reflect(d,h);
  for(int j=0;j<saltBallCount;j++){
    float off=1.-dot(m,saltBallLamp[j]);
    flash+=saltBallColour[j]*(1.1*exp(-off*190.)+.0012*exp(-off*11.));
  }
  vec2 w=smoothstep(vec2(.5),vec2(.36),edge);
  float lit=mix(.72,w.x*w.y,tile),good=mix(.8,min(1.,f.w),tile);
  // Glass on foam: the joints are dark and take a little of the light around them. They are no mirror, so a lamp must not shine from them.
  vec3 joint=room(h)*saltPlateGain;
  vec3 c=room(m)*(saltPlateGain*saltMirror*good*lit)+joint*(.05*(1.-lit)/(1.+3.*max(joint.r,max(joint.g,joint.b))));
  c+=flash*(good*lit*saltSparkle);
  ${haze?'vec4 a=saltHaze(vUV,far/length(ray));vec2 l=smoothstep(-.006,.006,vUV-saltCalm.xy)*smoothstep(-.006,.006,saltCalm.zw-vUV);c=c*a.a+a.rgb*(1.-saltCalmBy*l.x*l.y);':''}
  pc_fragColor=vec4(c*cover,cover);
}`}));
    this.mesh.name='Salt mirror ball';this.mesh.frustumCulled=false;this.mesh.renderOrder=1;this.mesh.visible=false;
    this._pass=new FullScreenQuad(new ShaderMaterial({name:'Salt view from the ball',glslVersion:GLSL3,vertexShader,uniforms:this._sum,depthTest:false,depthWrite:false,blending:NoBlending,toneMapped:false,fragmentShader:`
out vec4 o;
uniform highp sampler2D saltSurround;
uniform vec4 saltSurroundUse[${MAX_SURROUND}];
uniform int saltSurroundCount,saltSurroundColumns;
uniform ivec2 saltSurroundSize;
void main(){
  vec3 c=vec3(0.);ivec2 at=ivec2(gl_FragCoord.xy);
  for(int i=0;i<saltSurroundCount;i++){
    int k=int(saltSurroundUse[i].w);
    c+=saltSurroundUse[i].rgb*texelFetch(saltSurround,at+saltSurroundSize*ivec2(k%saltSurroundColumns,k/saltSurroundColumns),0).rgb;
  }
  o=vec4(min(c,vec3(6.e4)),1.);
}`}));
  }
  /** Another room. The texture stays the property of the caller. Null hides the ball. */
  setSurround(surround){
    if(surround){
      const {texture,width,height,columns,fields=null}=surround,n=fields?Math.max(...fields)+1:this.plate.groups.length;
      if(!texture?.isTexture||![width,height,columns].every(v=>Number.isInteger(v)&&v>0))throw TypeError('Bad surround view');
      if(fields&&fields.length!==this.plate.groups.length)throw RangeError('A surround view names one field per group');
      if(this.plate.groups.length>MAX_SURROUND)throw RangeError('Too many light groups for a surround view');
      if(texture.image.width<width*columns||texture.image.height<height*Math.ceil(n/columns))throw RangeError('The surround view has too few fields');
      this.view.setSize(width,height);const S=this._sum;S.saltSurround.value=texture;S.saltSurroundColumns.value=columns;S.saltSurroundSize.value.set(width,height)
    }
    this.surround=surround??null;this._shown='';this.mesh.visible=!!surround;return this
  }
  /** Once per frame, after MovingLights.update() and after the weights of the plate are set. Draws the small view only when the light of the room changed. */
  render(renderer){
    const s=this.surround;if(!s)return this;
    const c=this.plate.camera,w=this.plate.weights,S=this._sum;this.uniforms.saltBallView.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
    let n=0,key='';
    for(let i=0;3*i<w.length;i++){
      const k=s.fields?s.fields[i]:i;if(!(k>=0&&w[3*i]+w[3*i+1]+w[3*i+2]>1e-5))continue;
      S.saltSurroundUse.value[n++].set(w[3*i],w[3*i+1],w[3*i+2],k);key+=`${i}:${w[3*i].toFixed(4)},${w[3*i+1].toFixed(4)},${w[3*i+2].toFixed(4)};`}
    S.saltSurroundCount.value=n;if(key===this._shown&&key)return this;
    this._shown=key;const before=renderer.getRenderTarget();
    try{renderer.setRenderTarget(this.view);this._pass.render(renderer)}finally{renderer.setRenderTarget(before)}
    return this
  }
  /** For a warmup. */
  get passes(){return [this._pass]}
  get bytes(){return this.view.width*this.view.height*4}
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose();this._pass.material.dispose();this._pass.dispose();this.view.dispose()}
}
/** Writes the rays of a perspective camera (without lens shift) into the uniforms saltEye and saltRays. */
export function plateRays(camera,uniforms){
  camera.updateMatrixWorld();
  const e=camera.matrixWorld.elements,p=camera.projectionMatrix.elements,x=1/p[0],y=1/p[5];
  uniforms.saltEye.value.set(e[12],e[13],e[14]);
  uniforms.saltRays.value.set(e[0]*x,e[4]*y,-e[8],e[1]*x,e[5]*y,-e[9],e[2]*x,e[6]*y,-e[10]);
  return uniforms
}

export class RelightPlate{
  /**
   * @param coloured  array texture, linear RGB, one layer per group with colours of its own
   * @param grey      array texture, three groups per layer (R, G, B), brightness only. The game picks their colour
   * @param tint      colour of the surfaces for the grey groups, sqrt(tint/4) in 8 bits
   * @param normal    directions in octahedral form, two bytes. normalSpace 'world', or 'view' as Cycles writes its
   *                  denoising normals: x right, y up, z away from the camera
   * @param groups    [{name, kind:'coloured'|'grey', layer, channel, scale, mean}]
   */
  constructor({width,height,camera,groups,coloured,grey=null,tint=null,albedo,normal,depth,depthNear,depthFar=camera?.far,normalSpace='world',
    seen=null,moving=null,haze=null,dynamicScale=.5}){
    if(!camera?.isPerspectiveCamera||!(width>0&&height>0)||!(dynamicScale>0&&dynamicScale<=1))throw TypeError('Expected a camera and a size');
    this.width=width;this.height=height;this.camera=camera;this.moving=moving;this.haze=haze;this.dynamicScale=dynamicScale;
    this.panels=Array.from({length:MAX_PANELS},()=>({position:new Vector3(),right:new Vector3(1,0,0),normal:new Vector3(0,0,1),width:1,height:.3,colour:new Vector3()}));
    /** Names of the groups that were lit but did not fit into the picture since setPlate(). Empty when all is well. */
    this.dropped=new Set();
    /** How far each panel of the veil is open, 0 to 1. Write it before render(). */
    this.veilOpen=new Float32Array(MAX_VEIL);
    this.ripple=new Vector4(0,0,0,0);this.rippleBox=new Vector4(-1,-1,.01,.01);
    /** Part of the picture (uv from the lower left: x0, y0, x1, y1) whose haze is dimmed, such as a screen that has to stay black, and by how much. */
    this.calm=new Vector4(-2,-2,-1,-1);
    const M=moving?.uniforms??new MovingLights({gobos:null}).uniforms,H=haze?.uniforms??{};
    const rays=plateRays(camera,{saltEye:u(new Vector3()),saltRays:u(new Matrix3())});
    this._dynamic=floats(1,1,RGBFormat,UnsignedInt101111Type,LinearFilter);this._dynamic.texture.name='Salt moving light';
    this._geometry=floats(1,1);this._guide=floats(1,1,RGBAFormat,UnsignedByteType);
    this.uniforms={saltColoured:u(null),saltGrey:u(null),saltTint:u(null),saltAlbedo:u(null),saltDepth:u(null),
      saltDepthRange:u(new Vector2(1,100)),saltNormal:u(null),saltNormalTurn:u(new Matrix3()),saltSeen:u(null),saltSeenOn:u(0),
      saltColouredCount:u(0),saltColouredUse:u(Array.from({length:MAX_COLOURED},()=>new Vector4())),
      saltGreyCount:u(0),saltGreyUse:u(Array.from({length:MAX_GREY},()=>new Matrix3())),saltGreyLayer:u(new Float32Array(MAX_GREY)),
      saltDynamic:u(this._dynamic.texture),saltDynamicOn:u(0),saltGeometry:u(this._geometry.texture),saltGuide:u(this._guide.texture),
      saltDynamicSize:u(new Vector2(1,1)),saltProjection:u(camera.projectionMatrix),saltPlateGain:u(1),
      saltPanelCount:u(0),saltPanelAt:u(Array.from({length:MAX_PANELS},()=>new Vector4())),saltPanelRight:u(Array.from({length:MAX_PANELS},()=>new Vector4())),
      saltPanelNormal:u(Array.from({length:MAX_PANELS},()=>new Vector3())),saltPanelColour:u(Array.from({length:MAX_PANELS},()=>new Vector3())),
      saltRipple:u(this.ripple),saltRippleBox:u(this.rippleBox),saltCalm:u(this.calm),saltCalmBy:u(0),...rays};
    const quad=(name,fragmentShader,uniforms,glsl='')=>new FullScreenQuad(new ShaderMaterial({name,glslVersion:GLSL3,vertexShader,fragmentShader:glsl+fragmentShader,
      uniforms,depthTest:false,depthWrite:false,blending:NoBlending,toneMapped:false}));
    // Half-size geometry. Neighbours take turns between the nearest and the farthest of their four pixels, so that both
    // sides of an edge stay in reach of the guide.
    this._shape=quad('Salt plate geometry',`
in vec2 vUV;out vec4 o;
uniform sampler2D saltNormal;
uniform mat3 saltNormalTurn;
uniform vec2 saltDynamicSize;
${OCT}
void main(){
  vec2 uv=vec2(vUV.x,1.-vUV.y),d=.25/saltDynamicSize,best=uv;
  bool near=(int(gl_FragCoord.x)+int(gl_FragCoord.y))%2==0;
  float z=near?1.e9:0.;
  for(int i=0;i<4;i++){
    vec2 q=uv+d*vec2(i%2==0?-1.:1.,i<2?-1.:1.);
    float m=saltMetres(textureLod(saltDepth,q,0.).rg);
    if(near?m<z:m>z){z=m;best=q;}
  }
  vec3 n=saltNormalTurn*saltOct(textureLod(saltNormal,best,0.).rg*2.-1.);
  n/=abs(n.x)+abs(n.y)+abs(n.z);
  o=vec4((n.z>=0.?n.xy:(1.-abs(n.yx))*(step(0.,n.xy)*2.-1.))*.5+.5,min(z,saltDepthRange.y),1.);
}`,this.uniforms,DEPTH);
    // For every pixel of the picture: its depth, and how far to move a bilinear look into the half-size light so that it
    // stays on the same surface. The room stands still, so this is worked out once.
    this._guiding=quad('Salt plate guide',`
in vec2 vUV;out vec4 o;
uniform sampler2D saltNormal,saltGeometry;
uniform mat3 saltNormalTurn;
uniform vec2 saltDynamicSize;
${OCT}
void main(){
  vec2 uv=vec2(vUV.x,1.-vUV.y),rg=textureLod(saltDepth,uv,0.).rg;
  float z=saltMetres(rg);
  vec3 n=saltNormalTurn*saltOct(textureLod(saltNormal,uv,0.).rg*2.-1.);
  vec2 p=vUV*saltDynamicSize-.5;
  ivec2 base=ivec2(floor(p)),last=ivec2(saltDynamicSize)-1;
  float best=1.e9;vec2 move=vec2(0.);bool same=true;
  for(int j=-1;j<3;j++)for(int i=-1;i<3;i++){
    ivec2 k=base+ivec2(i,j);
    if(any(lessThan(k,ivec2(0)))||any(greaterThan(k,last)))continue;
    vec4 g=texelFetch(saltGeometry,k,0);
    float cost=min(1.,abs(g.z-z)/(.02*z+.01))+max(0.,.8-dot(n,saltOct(g.xy*2.-1.)))*1.5;
    if(i>=0&&i<2&&j>=0&&j<2&&cost>.8)same=false;
    vec2 way=vec2(k)-p;
    cost+=.06*dot(way,way);
    if(cost<best){best=cost;move=way;}
  }
  if(same)move=vec2(0.);
  o=vec4(rg,move*.25+.5);
}`,this.uniforms,DEPTH);
    this._lit=quad('Salt plate moving light',`
in vec2 vUV;out vec4 o;
uniform sampler2D saltGeometry;
uniform sampler2DArray saltSeen;
uniform float saltSeenOn;
uniform int saltPanelCount;
uniform vec4 saltPanelAt[${MAX_PANELS}],saltPanelRight[${MAX_PANELS}];
uniform vec3 saltPanelNormal[${MAX_PANELS}],saltPanelColour[${MAX_PANELS}];
float seen(float slot){
  if(saltSeenOn==0.||slot<0.)return 1.;
  float k=floor(slot*.25);
  vec4 v=textureLod(saltSeen,vec3(vUV.x,1.-vUV.y,k),0.);
  return v[int(slot-4.*k)];
}
void main(){
  vec4 g=texelFetch(saltGeometry,ivec2(gl_FragCoord.xy),0);
  if(g.z>=saltDepthRange.y*.98){o=vec4(0.);return;}
  vec3 p=saltEye+saltRay(vUV)*g.z,n=saltOct(g.xy*2.-1.),c=vec3(0.);
  for(int i=0;i<saltMoverCount;i++){
    vec3 l=saltMover(i,p,n);
    if(l.r+l.g+l.b>0.)c+=l*(saltMoverShape[i].y<0.?saltScreen(saltMoverPos[i].xyz,p):seen(saltMoverShape[i].y));
  }
  if(saltBallCount>0){
    vec3 l=saltBall(p,n);
    if(l.r+l.g+l.b>0.)c+=l*(saltBallSlot.x<0.?saltScreen(saltBallAt.xyz,p):max(seen(saltBallSlot.x),saltBallSlot.y*saltScreen(saltBallAt.xyz,p)));
  }
  // A glowing rectangle, seen from its nearest point: soft near the wall, a pool of colour on the floor.
  for(int i=0;i<saltPanelCount;i++){
    vec3 to=saltPanelAt[i].xyz-p,m=saltPanelNormal[i],r=saltPanelRight[i].xyz,up=cross(m,r);
    to+=r*clamp(-dot(to,r),-saltPanelRight[i].w,saltPanelRight[i].w)+up*clamp(-dot(to,up),-saltPanelAt[i].w,saltPanelAt[i].w);
    float d2=dot(to,to)+.02,inv=inversesqrt(d2),a=max(0.,-dot(m,to))*inv,b=max(0.,dot(n,to)*inv*.85+.15);
    c+=saltPanelColour[i]*((.12+.88*a)*b*saltPanelAt[i].w*saltPanelRight[i].w*4./(d2+saltPanelRight[i].w*saltPanelAt[i].w));
  }
  o=vec4(c,1.);
}`,{...this.uniforms,...M,saltBallSlot:this._ballSlot=u(new Vector2(-1,0))},OCT+DEPTH+RAY+MOVING_LIGHTS_GLSL+'uniform vec2 saltBallSlot;\n');
    const g=new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
    this.mesh=new Mesh(g,new ShaderMaterial({name:'Salt relight plate',defines:{SALT_PIXELS:1},glslVersion:GLSL3,depthFunc:AlwaysDepth,vertexShader,blending:NoBlending,
      uniforms:{...this.uniforms,...H},fragmentShader:`
in vec2 vUV;
layout(location=0) out highp vec4 pc_fragColor;
${LAYERS}${DEPTH}${haze?haze.glsl:''}
uniform sampler2D saltAlbedo,saltGuide,saltDynamic;
uniform vec2 saltDynamicSize;
uniform float saltDynamicOn,saltPlateGain,saltCalmBy;
uniform vec4 saltCalm;
uniform mat4 saltProjection;
uniform vec4 saltRipple,saltRippleBox;
void main(){
  vec2 at=vUV;
  // A small liquid surface: rings run across the photograph of a glass.
  vec2 w=(at-saltRippleBox.xy)/saltRippleBox.zw;
  float r=dot(w,w);
  if(r<1.){
    float q=sqrt(r),edge=1.-r;
    at+=(q>1.e-3?w/q:vec2(0.))*saltRippleBox.zw*(edge*saltRipple.x*(sin(q*saltRipple.y-saltRipple.z)+.4*sin(q*saltRipple.y*2.1+saltRipple.z*.7+w.x*3.)));
  }
  vec2 uv=vec2(at.x,1.-at.y);
  vec4 guide=textureLod(saltGuide,vUV,0.);
  float z=saltMetres(guide.rg);
  // One way through the layers only: a small GPU pays for the size of a program even where a branch is closed. Rings move
  // by whole pixels with a trace of noise, which the eye reads as water.
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  #ifdef SALT_PIXELS
  ivec2 px=ivec2(gl_FragCoord.xy);
  if(r<1.)px=ivec2(at*vec2(textureSize(saltDepth,0))+n-.5);
  vec3 c=saltPlatePixel(ivec2(px.x,textureSize(saltDepth,0).y-1-px.y));
  #else
  vec3 c=saltPlate(uv);
  #endif
  if(saltDynamicOn>0.)c+=textureLod(saltAlbedo,uv,0.).rgb*textureLod(saltDynamic,at+(guide.ba-.50196)*4./saltDynamicSize,0.).rgb;
  c*=saltPlateGain;
  ${haze?'vec4 h=saltHaze(vUV,z);vec2 l=smoothstep(-.006,.006,vUV-saltCalm.xy)*smoothstep(-.006,.006,saltCalm.zw-vUV);c=c*h.a+h.rgb*(1.-saltCalmBy*l.x*l.y);':''}
  // The small floats of the scene image hold six bits: a trace of noise hides their steps in dark gradients.
  pc_fragColor=vec4(c*(1.+(n-.5)*.022),1.);
  float e=-min(z,saltDepthRange.y*.999);
  gl_FragDepth=.5-.5*(saltProjection[2][2]*e+saltProjection[3][2])/e;
}`}));
    this._open=this.mesh.material;
    this.mesh.name='Salt relight plate';this.mesh.frustumCulled=false;this.mesh.renderOrder=-1000;
    this.setPlate({groups,coloured,grey,tint,albedo,normal,normalSpace,depth,depthNear,depthFar,seen})
  }
  /**
   * Another room with the same shaders. Textures stay the property of the caller. The next render() works out the guide.
   */
  setPlate({groups,coloured,grey=null,tint=null,albedo,normal,normalSpace='world',depth,depthNear,depthFar=this.camera.far,seen=null}){
    if(!Array.isArray(groups)||!groups.length||!albedo?.isTexture||!normal?.isTexture||!depth?.isTexture||!(depthNear>0&&depthFar>depthNear))throw TypeError('Bad plate');
    if(groups.some(g=>!(g.kind==='coloured'&&coloured||g.kind==='grey'&&grey&&tint)||!(g.layer>=0)||!(g.scale>0)))throw TypeError('A group has no layer');
    if(normalSpace!=='world'&&normalSpace!=='view')throw RangeError('Unknown space of the normals');
    const U=this.uniforms;this._view=normalSpace==='view';
    U.saltColoured.value=coloured;U.saltGrey.value=grey;U.saltTint.value=tint;U.saltAlbedo.value=albedo;U.saltNormal.value=normal;
    U.saltDepth.value=depth;U.saltDepthRange.value.set(depthNear,depthFar);U.saltSeen.value=seen;U.saltSeenOn.value=seen?1:0;
    // Files as large as the picture are read pixel by pixel, which is faster than a filtered look.
    const exact=[coloured,grey,tint,depth].every(t=>!t||t.image.width===this.width&&t.image.height===this.height),m=this._open;
    if(exact!==('SALT_PIXELS' in m.defines)){if(exact)m.defines.SALT_PIXELS=1;else delete m.defines.SALT_PIXELS;m.needsUpdate=true}
    this._pixels=exact;this.setVeil(null);
    this.groups=groups;this.weights=new Float32Array(groups.length*3);this._stale=true;this.dropped.clear();return this
  }
  /**
   * Shutters, curtains and the like while they move: a map says for every pixel which panel its light passes and how far that has to be open.
   * Only while the panels are neither all shut nor all open does another material run. Before and after, the picture is the one without a veil,
   * bit for bit and at the same cost. The weight of a group stays its light in the mean of the picture. null takes the veil away, setPlate() too.
   * @param map     picture as large as the plate, row 0 at the top. Red: panel, 0 none, 1 to 8. Green: opening it needs, 0 to 1
   * @param signs   {name of a group: 1 light only where it is open, -1 only where it is still shut}
   */
  setVeil(veil){
    if(!veil){this._veil=null;this.mesh.material=this._open;return this}
    const {map,panels,signs={}}=veil;
    if(!map?.isTexture||!Number.isInteger(panels)||panels<1||panels>MAX_VEIL)throw TypeError('Bad veil');
    if(!this._pixels)throw TypeError('A veil needs a plate as large as the picture');
    for(const [name,s] of Object.entries(signs))if(this.index(name)<0||s!==1&&s!==-1)throw RangeError(`Bad sign of ${name}`);
    map.minFilter=map.magFilter=NearestFilter;map.generateMipmaps=false;
    if(!this._veiled){
      // The uniforms are shared below. Cloning them first would copy every texture for nothing, and three warns about those of render targets
      const o=this._open,U=o.uniforms;o.uniforms={};const m=this._veiled=o.clone();o.uniforms=U;m.name='Salt relight plate veiled';
      m.uniforms={...U,...this._veilUniforms={saltVeilMap:u(null),saltVeilOpen:u(this.veilOpen),saltVeilScale:u(new Vector2(1,1)),saltVeilColoured:u(new Float32Array(MAX_COLOURED)),saltVeilGrey:u(Array.from({length:MAX_GREY},()=>new Vector3()))}};
      m.fragmentShader=this._open.fragmentShader.replace('void main(){',()=>VEIL+'void main(){').replace('vec3 c=saltPlatePixel(','vec3 c=saltPlateVeiled(')
    }
    this._veilUniforms.saltVeilMap.value=map;this._veil={panels,signs:this.groups.map(g=>signs[g.name]??0)};return this
  }
  /** Compiles the material of the veil ahead of time, so that nothing stops when the panels start to move. */
  async warmVeil(renderer){
    if(!this._veiled)return;
    const before=renderer.getRenderTarget(),mesh=new Mesh(this.mesh.geometry,this._veiled);let done;
    try{renderer.setRenderTarget(this._dynamic);done=renderer.compileAsync(mesh,this.camera)}finally{renderer.setRenderTarget(before)}
    await done
  }
  /** Whether the panels are on their way, and what follows from it for this frame. */
  _veiling(){
    const v=this._veil;let mean=0,shut=true,open=true;
    if(v)for(let i=0;i<v.panels;i++){const o=this.veilOpen[i];mean+=o/v.panels;if(o>0)shut=false;if(o<1)open=false}
    const on=!!v&&!shut&&!open;
    if(on)this._veilUniforms.saltVeilScale.value.set(1/Math.max(mean,.002),1/Math.max(1-mean,.002));
    this.mesh.material=on?this._veiled:this._open;return on
  }
  get calmBy(){return this.uniforms.saltCalmBy.value}
  set calmBy(v){this.uniforms.saltCalmBy.value=v}
  index(name){return this.groups.findIndex(g=>g.name===name)}
  /** Mean light of the picture for the present weights, without reading anything back. */
  get mean(){
    let y=0;const w=this.weights;
    this.groups.forEach((g,i)=>{const m=g.mean??0;y+=typeof m==='number'?m*(.2126*w[3*i]+.7152*w[3*i+1]+.0722*w[3*i+2]):.2126*m[0]*w[3*i]+.7152*m[1]*w[3*i+1]+.0722*m[2]*w[3*i+2]});
    return y
  }
  /** A lamp that is on but not to be seen is a mistake nobody finds by looking: say so, once per group and room. */
  _drop(g){
    if(this.dropped.has(g.name))return;
    this.dropped.add(g.name);
    console.warn(g.kind==='grey'?`Salt RelightPlate: '${g.name}' stays dark. At most ${MAX_GREY} grey layers can be lit at once: pack groups that shine together into one layer, three per layer.`
      :`Salt RelightPlate: '${g.name}' stays dark. At most ${MAX_COLOURED} coloured groups can be lit at once.`)
  }
  _collect(){
    const U=this.uniforms,w=this.weights,V=this._veiling()?this._veilUniforms:null;let n=0,k=0;
    const slot=this._slot??=new Int8Array(64);slot.fill(-1);
    for(let i=0;i<this.groups.length;i++){
      const g=this.groups[i],r=w[3*i],s=w[3*i+1],b=w[3*i+2];
      if(!(r+s+b>1e-5))continue;
      if(g.kind==='coloured'){
        if(n===MAX_COLOURED){this._drop(g);continue}
        if(V)V.saltVeilColoured.value[n]=this._veil.signs[i];
        U.saltColouredUse.value[n++].set(r*g.scale,s*g.scale,b*g.scale,g.layer)
      }else{
        let j=slot[g.layer];
        if(j<0){if(k===MAX_GREY){this._drop(g);continue}j=slot[g.layer]=k;U.saltGreyLayer.value[k]=g.layer;U.saltGreyUse.value[k++].elements.fill(0)}
        const e=U.saltGreyUse.value[j].elements,c=3*g.channel;
        e[c]=r*g.scale;e[c+1]=s*g.scale;e[c+2]=b*g.scale;
        if(V)V.saltVeilGrey.value[j].setComponent(g.channel,this._veil.signs[i])
      }
    }
    U.saltColouredCount.value=n;U.saltGreyCount.value=k;
    // The rest of a started step adds nothing, but it is looked up: keep it on a layer that exists.
    for(;n%4;n++)U.saltColouredUse.value[n].set(0,0,0,0);
    for(;k%2;k++){U.saltGreyUse.value[k].elements.fill(0);U.saltGreyLayer.value[k]=0}
    n=0;
    for(const p of this.panels)if(p.colour.x+p.colour.y+p.colour.z>1e-5){
      U.saltPanelAt.value[n].set(p.position.x,p.position.y,p.position.z,p.height*.5);U.saltPanelRight.value[n].set(p.right.x,p.right.y,p.right.z,p.width*.5);
      U.saltPanelNormal.value[n].copy(p.normal);U.saltPanelColour.value[n++].copy(p.colour)
    }
    U.saltPanelCount.value=n;
    this._ballSlot.value.set(this.moving?.ball.slot??-1,this.moving?.ball.leak??0)
  }
  /** Everything before the main image: guide after a change of room, then the moving light at small size. */
  render(renderer){
    const w=Math.max(1,Math.round(this.width*this.dynamicScale)),h=Math.max(1,Math.round(this.height*this.dynamicScale)),U=this.uniforms;
    const before=renderer.getRenderTarget();
    try{
      if(this._dynamic.width!==w||this._dynamic.height!==h||this._guide.width!==this.width||this._guide.height!==this.height){
        this._dynamic.setSize(w,h);this._geometry.setSize(w,h);this._guide.setSize(this.width,this.height);U.saltDynamicSize.value.set(w,h);this._stale=true
      }
      if(this._stale){
        plateRays(this.camera,U);
        const e=this.camera.matrixWorld.elements,N=U.saltNormalTurn.value;
        if(this._view)N.set(e[0],e[4],-e[8],e[1],e[5],-e[9],e[2],e[6],-e[10]);else N.identity();
        renderer.setRenderTarget(this._geometry);this._shape.render(renderer);
        renderer.setRenderTarget(this._guide);this._guiding.render(renderer);this._stale=false
      }
      this._collect();
      const M=this.moving?.uniforms,on=U.saltPanelCount.value>0||!!M&&(M.saltMoverCount.value>0||M.saltBallCount.value>0);
      U.saltDynamicOn.value=on?1:0;
      if(on){renderer.setRenderTarget(this._dynamic);this._lit.render(renderer)}
    }finally{renderer.setRenderTarget(before)}
    return this
  }
  /** Meshes for a warmup of the passes that do not live in the scene. */
  get passes(){return [this._shape,this._guiding,this._lit]}
  get bytes(){return this._dynamic.width*this._dynamic.height*(4+8)+this._guide.width*this._guide.height*4}
  dispose(){
    for(const t of [this._dynamic,this._geometry,this._guide])t.dispose();
    for(const q of this.passes){q.material.dispose();q.dispose()}
    this.mesh.geometry.dispose();this._open.dispose();this._veiled?.dispose()
  }
}
let gauge=null;
/**
 * Mean light of one group, for the eye: writes groups[i].mean and resolves with it, and groups[i].map, the light of the
 * group in PLATE_MAP cells of the picture (red, green, blue, row by row as the textures lie). About 1,400 points come back without
 * waiting, so one group per frame while a room loads goes unnoticed. The lamps themselves are held down: a bulb is bright
 * but blinds nobody.
 */
export const PLATE_MAP=[24,15];
export async function measurePlate(renderer,{groups,coloured,grey=null,tint=null},i){
  const g=groups[i],w=48,h=30;
  if(gauge?.renderer!==renderer){
    gauge?.target.dispose();
    const uniforms={saltColoured:u(null),saltGrey:u(null),saltTint:u(null),use:u(new Vector4()),pick:u(new Vector3())};
    gauge={renderer,uniforms,target:new WebGLRenderTarget(w,h,{depthBuffer:false,type:FloatType,format:RGBAFormat,minFilter:NearestFilter,magFilter:NearestFilter,generateMipmaps:false}),
      quad:new FullScreenQuad(new ShaderMaterial({name:'Salt plate measure',glslVersion:GLSL3,vertexShader,uniforms,depthTest:false,depthWrite:false,blending:NoBlending,toneMapped:false,fragmentShader:`
precision highp sampler2DArray;
in vec2 vUV;out vec4 o;
uniform sampler2DArray saltColoured,saltGrey;uniform sampler2D saltTint;
uniform vec4 use;uniform vec3 pick;
vec3 look(vec2 uv){
  if(use.y<.5)return textureLod(saltColoured,vec3(uv,use.x),0.).rgb*use.z;
  vec3 t=textureLod(saltTint,uv,0.).rgb;
  return dot(textureLod(saltGrey,vec3(uv,use.x),0.).rgb,pick)*use.z*t*t*4.;
}
void main(){vec2 d=vec2(.0053,.0083);o=vec4(.25*(look(vUV+d*vec2(-1.,-.4))+look(vUV+d*vec2(.4,-1.))+look(vUV+d*vec2(1.,.4))+look(vUV+d*vec2(-.4,1.))),1.);}`}))}
  }
  const {uniforms:U,target,quad}=gauge,data=new Float32Array(w*h*4),before=renderer.getRenderTarget(),y=new Float32Array(w*h),mean=[0,0,0];
  U.saltColoured.value=coloured;U.saltGrey.value=grey;U.saltTint.value=tint;U.use.value.set(g.layer,g.kind==='grey'?1:0,g.scale,0);U.pick.value.set(0,0,0).setComponent(g.channel??0,1);
  let done;
  try{renderer.setRenderTarget(target);quad.render(renderer);done=renderer.readRenderTargetPixelsAsync(target,0,0,w,h,data)}finally{renderer.setRenderTarget(before)}
  await done;
  for(let k=0;k<w*h;k++)y[k]=.2126*data[4*k]+.7152*data[4*k+1]+.0722*data[4*k+2];
  const cap=Math.max(1e-6,y.slice().sort()[Math.floor(y.length*.93)]*1.5);
  for(let k=0;k<w*h;k++){const f=Math.min(1,cap/Math.max(y[k],1e-9));for(let c=0;c<3;c++)mean[c]+=data[4*k+c]*f/(w*h)}
  const [cw,ch]=PLATE_MAP,map=g.map=new Float32Array(cw*ch*3),share=cw*ch/(w*h);
  for(let k=0;k<w*h;k++){const o=3*(Math.floor(Math.floor(k/w)*ch/h)*cw+Math.floor(k%w*cw/w));for(let c=0;c<3;c++)map[o+c]+=data[4*k+c]*share}
  return g.mean=mean
}
/** GLSL and uniforms to look up the light of the room elsewhere, for example to light a prop like the spot it stands on. */
export const PLATE_LAYERS_GLSL=LAYERS;
