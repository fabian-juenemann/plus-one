// Modified for Plus One. Salt Engine 2.3.0, Copyright 2026 Fabian Juenemann. Apache-2.0. See NOTICE.txt.
import {
  AdditiveBlending,BufferAttribute,BufferGeometry,ClampToEdgeWrapping,DoubleSide,GLSL3,InstancedBufferAttribute,
  InstancedBufferGeometry,LinearFilter,Matrix3,Mesh,NoBlending,Points,RGBFormat,ShaderMaterial,UnsignedInt101111Type,Vector2,Vector3,Vector4,
  WebGL3DRenderTarget,WebGLRenderTarget
} from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {vaporNoise} from './vapor-noise.js';
import {MAX_MOVERS,MOVING_LIGHTS_GLSL,MovingLights,plateRays} from './relight-plate.js';

/**
 * Haze for a camera that stands still: how much light the air throws towards the eye up to five distances, kept in a small
 * volume. Every surface looks up its own distance, so haze never spills over an edge, and people stand in it, not behind it.
 * Lamps that do not move come in as small baked layers. Moving heads and the mirror ball are integrated in closed form,
 * so there is no noise to smooth and nothing smears when a beam sweeps.
 */
export const HAZE_SLICES=5,MAX_SCATTER=40;
const K=HAZE_SLICES,u=value=>({value});
const vertexShader='out vec2 vUV;void main(){vUV=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';

/** What thin things such as laser lines ask the air: float saltAir(vec3 at), thickness per metre there, and float saltAirLeft(vec2 uv,float metres), what is left of light on its way to the eye. */
const AIR_GLSL=`
uniform highp sampler3D saltHazeNoise;
uniform vec3 saltHazeDrift;
uniform vec4 saltHazeAir;
float saltAir(vec3 at){
  float n=textureLod(saltHazeNoise,at*vec3(.115,.17,.115)+saltHazeDrift,0.).r+.7*(textureLod(saltHazeNoise,at.zxy*.62+saltHazeDrift*2.,0.).r-.5);
  return saltHazeAir.x*max(0.,1.+(n-.5)*saltHazeAir.z*1.5);
}
float saltAirLeft(vec2 uv,float metres){return exp(-saltHazeAir.x*metres);}
`;

/**
 * Mist that lies on the ground, thinning out with the height. The way of a ray through it has a closed form, so nothing is sampled.
 * vec4 saltOnGround(vec4 h,vec2 uv,float metres) lays it over light h.rgb and what is left h.a. Part of HAZE_GLSL and of the text of StageFog.
 */
export const GROUND_MIST_GLSL=`
uniform vec4 saltGround;                   // thickness per metre at the ground, 1/height, height of the eye in heights, where the sun stands across the view
uniform vec4 saltGroundRay;                // a ray one metre along the view axis: across at the edge of the picture, up at its edge, up in its middle
uniform vec3 saltGroundColour,saltGroundSun;
vec4 saltOnGround(vec4 h,vec2 uv,float metres){
  if(!(saltGround.x>0.))return h;
  vec2 q=vec2((uv.x*2.-1.)*saltGroundRay.x,(uv.y*2.-1.)*saltGroundRay.y+saltGroundRay.z);
  float t=min(metres,120.),x=clamp(q.y*t*saltGround.y,-saltGround.z,40.);
  float way=abs(x)<.002?1.-.5*x:(1.-exp(-x))/x,a=1.-exp(-saltGround.x*t*sqrt(1.+dot(q,q))*exp(-saltGround.z)*way);
  vec2 s=vec2(q.x-saltGround.w,q.y)*4.33;    // the glow around a low sun, about 13 degrees wide
  return vec4(mix(h.rgb,saltGroundColour+saltGroundSun*exp(-dot(s,s)),a),h.a*(1.-a));
}
`;

/**
 * GLSL for everything that stands in the haze. vec4 saltHaze(vec2 uv,float metres): light of the air in rgb, what is left
 * of the surface behind it in a. uv from the lower left corner of the picture, metres along the view axis.
 * Final colour: surface*h.a+h.rgb. Uniforms: HazeField.uniforms.
 */
export const HAZE_GLSL=`
#ifndef SALT_HAZE
#define SALT_HAZE
${GROUND_MIST_GLSL}
precision highp sampler3D;
uniform sampler3D saltHazeMap;
uniform vec4 saltHazeNear,saltHazeStep;
uniform vec4 saltHazeEnd;
uniform vec2 saltHazeSpan;
vec4 saltHaze(vec2 uv,float metres){
  float z=min(metres,saltHazeEnd.x);
  float w=dot(clamp((z-saltHazeNear)*saltHazeStep,0.,1.),vec4(1.))+clamp((z-saltHazeEnd.y)*saltHazeEnd.z,0.,1.);
  vec2 q=(uv*2.-1.)*saltHazeSpan;
  return saltOnGround(vec4(textureLod(saltHazeMap,vec3(uv,(w-.5)*${(1/K).toFixed(6)}),0.).rgb*min(w,1.),exp(-saltHazeEnd.w*max(0.,z-saltHazeNear.x)*sqrt(1.+dot(q,q)))),uv,metres);
}
#endif
`;

const BEAMS=`
uniform vec3 saltEye;
uniform mat3 saltRays;
uniform highp sampler3D saltHazeNoise;
uniform vec3 saltHazeDrift;
uniform vec4 saltHazeAir;                  // scattering per metre now, phase g, billows, phase scale
uniform float saltHazeFar[${K}];
float saltBillow(vec3 p){
  vec3 q=p*vec3(.115,.17,.115)+saltHazeDrift;
  float n=textureLod(saltHazeNoise,q,0.).r+.45*(textureLod(saltHazeNoise,q.zxy*2.7+saltHazeDrift*1.6,0.).r-.5);
  return max(0.,1.+(n-.5)*saltHazeAir.z);
}
float saltPhase(float c){float g=saltHazeAir.y,d=1.+g*g-2.*g*c;return saltHazeAir.w/(d*sqrt(d));}
`;

/**
 * One moving head in the air. The view ray enters the cone at a and leaves it at b. Light falls with the square of the way from
 * the lamp, so what the air throws back is a difference of two angles. way: angle at a, nearest point to the lamp, its distance, b.
 * Close to its lamp a beam is thinner than the pixels of the small volume and would show stairs. start true gives only that first
 * part, which BeamStarts draws at full size, start false the rest. Both together are the whole beam.
 */
const BEAM=`
uniform float saltHazeStart[${MAX_MOVERS}],saltHazeBegin;
float saltBeam(int i,vec3 v,float len,float end,float gain,bool start,out vec4 way){
  vec3 o=saltEye-saltMoverPos[i].xyz,q=saltMoverAim[i]*o,w=saltMoverAim[i]*v;
  float A=dot(w.xy,w.xy)-w.z*w.z,B=dot(q.xy,w.xy)-q.z*w.z,C=dot(q.xy,q.xy)-q.z*q.z,D=B*B-A*C;
  way=vec4(0.);
  if(D<=0.)return 0.;
  D=sqrt(D);
  float a,b;
  if(A>0.){a=(-B-D)/A;b=(-B+D)/A;if(q.z+w.z*.5*(a+b)<=0.)return 0.;}
  else if(w.z>0.){a=(-B-D)/A;b=end;}
  else{a=0.;b=(-B+D)/A;}
  a=max(a,saltHazeBegin);b=min(b,end);
  if(b<=a)return 0.;
  float ts=-dot(o,v)/(len*len),h=max(.045,length(o+v*ts));
  // Shape and unevenness from three looks inside the chord.
  float shape=0.;
  for(int j=0;j<3;j++){
    float t=mix(a,b,(float(j)+.5)/3.);
    vec3 e=q+w*t,p=saltEye+v*t;
    float part=saltHazeStart[i]>0.?smoothstep(.5*saltHazeStart[i],saltHazeStart[i],e.z):1.;
    shape+=saltIris(i,e.xy/max(e.z,1.e-4),saltMoverShape[i].w+1.5)*saltBillow(p)*saltScreen(saltMoverPos[i].xyz,p)*(start?1.-part:part);
  }
  float m=clamp(ts,a,b),air=saltHazeAir.x;
  vec3 l=normalize(o+v*m);
  way=vec4(atan(len*(a-ts)/h),ts,h,b);
  return shape*(1./3.)*air*saltPhase(-dot(l,v)/len)*exp(-air*len*m)/h*gain;
}
`;

/**
 * Draws into every slice of a volume at once. Three.js offers one slice per draw, which would repeat the work five times.
 * Small floats: haze has no alpha and is always mixed between texels, and half the bytes make it cheaper to look up.
 */
class Volume{
  constructor(name,width,height){
    this.width=width;this.height=height;
    this.target=new WebGL3DRenderTarget(width,height,K,{depthBuffer:false,stencilBuffer:false,type:UnsignedInt101111Type,format:RGBFormat,minFilter:LinearFilter,magFilter:LinearFilter,generateMipmaps:false});
    const t=this.target.texture;t.name=name;t.wrapS=t.wrapT=t.wrapR=ClampToEdgeWrapping;
    // Carries the framebuffer. Its own images are one pixel in size and are replaced by the slices.
    this.carrier=new WebGLRenderTarget(1,1,{count:K,depthBuffer:false,stencilBuffer:false,type:UnsignedInt101111Type,format:RGBFormat,generateMipmaps:false});
    this.carrier.viewport.set(0,0,width,height);this.carrier.scissor.set(0,0,width,height);this._framebuffer=null
  }
  get texture(){return this.target.texture}
  bind(renderer){
    renderer.initRenderTarget(this.target);renderer.initRenderTarget(this.carrier);
    const gl=renderer.getContext(),framebuffer=renderer.properties.get(this.carrier).__webglFramebuffer,texture=renderer.properties.get(this.target.texture).__webglTexture;
    renderer.setRenderTarget(this.carrier);
    if(this._framebuffer!==framebuffer||this._texture!==texture){
      for(let k=0;k<K;k++)gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+k,texture,0,k);
      this._framebuffer=framebuffer;this._texture=texture
    }
  }
  dispose(){this.target.dispose();this.carrier.dispose()}
}

export class HazeField{
  /**
   * @param layers  baked haze: array texture, slices of group 0 first. Each slice holds the light thrown back between the
   *                distance before it and its own, for the scattering `baked` per metre
   * @param groups  [{name,scale:[5 numbers]}] in the order of the layers
   */
  constructor({camera,moving,width=384,height=240,distances=[2.5,5,9,16,40],layers=null,groups=[],baked=.03,thickest=.045,forward=.55,noise=null}){
    if(!camera?.isPerspectiveCamera||!(width>0&&height>0))throw TypeError('Expected a camera and a size');
    this.camera=camera;this.moving=moving??new MovingLights();this.width=width;this.height=height;
    /** 0 clear air, 1 as thick as it gets. */
    this.density=.35;
    /** Unevenness of the haze, 0 to 2. */
    this.billows=.5;
    /** Metres per second. */
    this.drift=new Vector3(.05,.018,.035);
    this.forward=forward;this.thickest=thickest;
    /** Strength of the beams and of the rays of the mirror ball against what the air would do. */
    this.beams=1;this.rays=1;
    /** Half width in pixels of the volume from which on a beam is left to it. The part before that needs BeamStarts. 0: the volume draws all. */
    this.finest=0;
    /** Metres in front of the eye without any haze, such as up to the edge of a desk, and metres over which it then thickens. begin 0: haze from the eye on. */
    this.begin=0;this.rise=1.25;
    /** false: baked layers stay as they are, only beams and rays begin later. For a room whose layers were already made thinner in front. */
    this.beginBaked=true;
    this._own=noise?null:vaporNoise({size:48,seed:5});this.noise=noise??this._own;
    const dunst201 = new.target===HazeField && width===384 && height===240 && K===5
      ? new URLSearchParams(globalThis.location?.search??'').get('dunst201') : null;
    const raster201=dunst201==='176'?176:dunst201==='160'?160:0;
    this.sum=raster201 ? new Volume('Salt haze lamps',raster201,raster201*5/8)
                     : new Volume('Salt haze lamps',Math.ceil(width/2),Math.ceil(height/2));
    this.map=new Volume('Salt haze',width,height);
    const M=this.moving.uniforms;
    this.uniforms={saltHazeMap:u(this.map.texture),saltHazeNear:u(new Vector4()),saltHazeStep:u(new Vector4()),saltHazeEnd:u(new Vector4()),saltHazeSpan:u(new Vector2()),saltGround:u(new Vector4()),saltGroundRay:u(new Vector4()),saltGroundColour:u(new Vector3()),saltGroundSun:u(new Vector3())};
    /** How much of the mist of setGround lies there now, 0 to 1. */
    this.mist=0;this._ground=null;
    this.glsl=HAZE_GLSL;this.airGlsl=AIR_GLSL;
    /** What BeamStarts multiplies its strips with, for a field whose air is thicker in places: point in the beam, its place in the picture, metres along the view axis. */
    this.startGlsl='float saltStartGain(vec3 at,vec2 uv,float metres){return 1.;}';
    const rays=plateRays(camera,{saltEye:u(new Vector3()),saltRays:u(new Matrix3())});
    this._u={...M,...rays,saltHazeSum:u(this.sum.texture),saltHazeNoise:u(this.noise),saltHazeDrift:u(new Vector3()),saltHazeAir:u(new Vector4()),
      saltHazeFar:u(new Float32Array(K)),saltHazeBaked:u(baked),saltHazeGain:u(new Vector2(1,1)),saltHazeSumOn:u(0),saltHazeStart:u(new Float32Array(MAX_MOVERS)),saltHazeBegin:u(0),
      saltScatter:u(null),saltScatterCount:u(0),saltScatterUse:u(Array.from({length:MAX_SCATTER},()=>new Vector4())),saltScatterScale:u(new Float32Array(MAX_SCATTER*K))};
    const outs=Array.from({length:K},(_,k)=>`layout(location=${k}) out vec4 o${k};`).join('');
    const quad=(name,fragmentShader)=>new FullScreenQuad(new ShaderMaterial({name,glslVersion:GLSL3,vertexShader,fragmentShader,uniforms:this._u,depthTest:false,depthWrite:false,blending:NoBlending,toneMapped:false}));
    this._add=quad('Salt haze lamps',`
precision highp sampler2DArray;
in vec2 vUV;${outs}
uniform sampler2DArray saltScatter;
uniform int saltScatterCount;
uniform vec4 saltScatterUse[${MAX_SCATTER}];
uniform float saltScatterScale[${MAX_SCATTER*K}];
void main(){
  vec3 s[${K}];
  for(int k=0;k<${K};k++)s[k]=vec3(0.);
  vec2 uv=vec2(vUV.x,1.-vUV.y);
  for(int i=0;i<saltScatterCount;i++){
    vec4 g=saltScatterUse[i];
    for(int k=0;k<${K};k++)s[k]+=g.rgb*(saltScatterScale[i*${K}+k]*textureLod(saltScatter,vec3(uv,g.w+float(k)),0.).rgb);
  }
  ${Array.from({length:K},(_,k)=>`o${k}=vec4(s[${k}],1.);`).join('')}
}`);
    this._beam=quad('Salt haze beams',`
precision highp sampler2DArray;
in vec2 vUV;${outs}
${BEAMS}${MOVING_LIGHTS_GLSL}${BEAM}
uniform highp sampler3D saltHazeSum;
uniform float saltHazeBaked,saltHazeSumOn;
uniform vec2 saltHazeGain;
void main(){
  vec3 v=saltRays*vec3(vUV*2.-1.,1.),s[${K}];
  float len=length(v),air=saltHazeAir.x,before=0.;
  vec3 sum=vec3(0.);
  for(int k=0;k<${K};k++){
    float mid=.5*(before+saltHazeFar[k]);
    before=saltHazeFar[k];
    if(saltHazeSumOn>0.)sum+=textureLod(saltHazeSum,vec3(vUV,(float(k)+.5)*${(1/K).toFixed(6)}),0.).rgb
      *(air/saltHazeBaked*saltBillow(saltEye+v*mid)*exp((saltHazeBaked-air)*len*mid));
    s[k]=sum;
  }
  for(int i=0;i<saltMoverCount;i++){
    vec4 way;
    float base=saltBeam(i,v,len,saltHazeFar[${K-1}],saltHazeGain.x,false,way);
    if(base>0.)for(int k=0;k<${K};k++)s[k]+=saltMoverColour[i].rgb*(base*max(0.,atan(len*(min(way.w,saltHazeFar[k])-way.y)/way.z)-way.x));
  }
  // Rays of the mirror ball. Looks lie on cones around the ball, there every ray keeps its direction over the picture.
  if(saltBallCount>0&&saltHazeGain.y>0.){
    vec3 o=saltEye-saltBallAt.xyz;
    float tb=-dot(o,v)/(len*len),rho=length(o+v*tb);
    if(rho>saltBallAt.w)for(int j=0;j<4;j++){
      float m=float(j)*.55-.825,t=tb+m*rho/len;
      if(t<max(.3,saltHazeBegin))continue;
      vec3 d=o+v*t;
      float far=length(d);
      d/=far;
      vec3 c=saltBallAlong(d,far,2.2);
      if(c.r+c.g+c.b<=0.)continue;
      c*=(air*saltPhase(-dot(d,v)/len)*rho*.55*exp(-air*len*t)*saltHazeGain.y*saltBillow(saltEye+v*t)*saltScreen(saltBallAt.xyz,saltEye+v*t));
      for(int k=0;k<${K};k++)s[k]+=c*smoothstep(.6,1.,saltHazeFar[k]/t);
    }
  }
  ${Array.from({length:K},(_,k)=>`o${k}=vec4(s[${k}],1.);`).join('')}
}`);
    this.setHaze({layers,groups,baked,distances})
  }
  /** Uniforms of airGlsl. */
  get air(){const {saltHazeNoise,saltHazeDrift,saltHazeAir}=this._u;return {saltHazeNoise,saltHazeDrift,saltHazeAir}}
  /** Another room. Texture stays with the caller. */
  setHaze({layers=null,groups=[],baked=.03,distances=[2.5,5,9,16,40]}){
    if(distances.length!==K||distances.some((d,i)=>!(d>(i?distances[i-1]:0))))throw RangeError(`Expected ${K} rising distances`);
    if(groups.length&&!layers?.isTexture||groups.some(g=>g.scale?.length!==K))throw TypeError('Bad haze layers');
    const [a,b,c,d,e]=distances,U=this.uniforms;
    U.saltHazeNear.value.set(0,a,b,c);U.saltHazeStep.value.set(1/a,1/(b-a),1/(c-b),1/(d-c));U.saltHazeEnd.value.set(e,d,1/(e-d),0);
    this._u.saltHazeFar.value.set(distances);this._u.saltScatter.value=layers;this._u.saltHazeBaked.value=baked;
    plateRays(this.camera,this._u);this.groups=groups;this.weights=new Float32Array(groups.length*3);this.distances=distances;return this
  }
  /** Scattering per metre at the present density. */
  /**
   * Mist on the ground, null: none. density per metre at the ground, height in metres over which it falls to a third, floor: y of the
   * ground, colour, sun: colour added around a low sun, bearing: where that stands, degrees to the right of the view axis.
   */
  setGround(o){
    if(!o){this._ground=null;return this}
    const {density=.05,height=.5,floor=0,colour=[.1,.14,.2],sun=[0,0,0],bearing=0}=o;
    if(!(density>=0&&height>0)||![density,height,floor,bearing,...colour,...sun].every(Number.isFinite)||Math.abs(bearing)>80)throw RangeError('Bad ground mist');
    this._ground={density,height,floor,bearing:Math.tan(bearing*Math.PI/180)};this.uniforms.saltGroundColour.value.set(...colour);this.uniforms.saltGroundSun.value.set(...sun);return this
  }
  _mist(){
    const U=this.uniforms,g=this._ground,by=g?Math.min(1,Math.max(0,Number.isFinite(this.mist)?this.mist:0)):0,p=this.camera.projectionMatrix.elements,e=this.camera.matrixWorld.elements;
    if(!(by>0)){U.saltGround.value.x=0;return}
    U.saltGround.value.set(g.density*by,1/g.height,Math.min(30,Math.max(0,e[13]-g.floor)/g.height),g.bearing);U.saltGroundRay.value.set(1/p[0],e[5]/p[5],-e[9],0)
  }
  get scattering(){return this.thickest*Math.max(0,this.density)}
  render(renderer,time=0){
    const U=this._u,air=Math.max(1e-5,this.scattering),g=this.forward,w=this.weights;let n=0;
    this.uniforms.saltHazeEnd.value.w=air;this._mist();
    U.saltHazeAir.value.set(air,g,this.billows*1.6,(1-g*g)/4);
    // The volume repeats after one unit, so the drift stays small however long the night is.
    const k=.115;U.saltHazeDrift.value.set((-this.drift.x*time*k)%1,(-this.drift.y*time*.17)%1,(-this.drift.z*time*k)%1);
    U.saltHazeGain.value.set(this.beams,this.rays);
    const share=this._begins();
    for(let i=0;i<this.groups.length&&n<MAX_SCATTER;i++){
      const r=w[3*i],s=w[3*i+1],b=w[3*i+2];
      if(!(r+s+b>1e-5))continue;
      U.saltScatterUse.value[n].set(r,s,b,i*K);for(let k=0;k<K;k++)U.saltScatterScale.value[n*K+k]=this.groups[i].scale[k]*share[k];n++
    }
    U.saltScatterCount.value=n;U.saltHazeSumOn.value=n?1:0;this._starts();
    const before=renderer.getRenderTarget();
    try{
      if(n){this.sum.bind(renderer);this._add.render(renderer)}
      this.map.bind(renderer);this._beam.render(renderer)
    }finally{renderer.setRenderTarget(before)}
    return this
  }
  /** Where the haze begins, and which part of each baked slice is left of it. A slice counts as lit evenly along its depth. */
  _begins(all=this.beginBaked){
    const D=this.distances,z=Number.isFinite(this.begin)?Math.max(0,Math.min(this.begin,D[3])):0,r=z>0?Math.max(.01,Number.isFinite(this.rise)?this.rise:0):0,V=this.uniforms;
    // Air from the eye to a distance, in metres of full haze: the integral of a smoothstep.
    const air=d=>{const x=Math.max(0,Math.min(1,(d-z)/r));return r*(x*x*x-.5*x*x*x*x)+Math.max(0,d-z-r)},S=this._share??=new Float32Array(K);
    for(let k=0;k<K;k++)S[k]=z>0&&all?(air(D[k])-(k?air(D[k-1]):0))/(D[k]-(k?D[k-1]:0)):1;
    const n=[z,...D.slice(0,3).map(d=>Math.max(d,z))];V.saltHazeNear.value.fromArray(n);V.saltHazeStep.value.fromArray(n.map((a,k)=>1/Math.max(.01,D[k]-a)));this._u.saltHazeBegin.value=z+r/2;return S
  }
  /** How far from its lamp each beam is thinner than finest pixels of the volume on either side, in metres. */
  _starts(){
    const U=this._u,p=this.camera.projectionMatrix.elements,e=this.camera.matrixWorld.elements,pixel=2/(p[5]*this.height),S=U.saltHazeStart.value;
    for(let i=0;i<U.saltMoverCount.value;i++){
      const at=U.saltMoverPos.value[i],m=U.saltMoverAim.value[i].elements,away=-((at.x-e[12])*e[8]+(at.y-e[13])*e[9]+(at.z-e[14])*e[10]);
      S[i]=this.finest>0&&away>0?Math.min(8,this.finest*pixel*away*Math.hypot(m[0],m[3],m[6])):0
    }
  }
  /** Draws the pass for baked layers once, so that a later room with layers compiles nothing. */
  warm(renderer){const before=renderer.getRenderTarget();try{this.sum.bind(renderer);this._add.render(renderer)}finally{renderer.setRenderTarget(before)}return this}
  get passes(){return [this._add,this._beam]}
  get bytes(){return (this.width*this.height+this.sum.width*this.sum.height)*K*4}
  dispose(){this.sum.dispose();this.map.dispose();this._own?.dispose();for(const q of this.passes){q.material.dispose();q.dispose()}}
}

/* ------------------------------------------------------------------ dust */

/** A few motes that light up where a baked lamp group (the sun) shines through the haze. One draw, no work on the processor. */
export function hazeDust(field,{count=70,box=[[-2.5,.2,-9],[2.5,3.5,-1.5]],group=0,size=.0035,seed=3}={}){
  let s=seed;const rnd=()=>{s=Math.imul(s^s>>>15,2246822519)+3266489917|0;return (s>>>0)/4294967296};
  const at=new Float32Array(count*3),kind=new Float32Array(count*4);
  for(let i=0;i<count;i++){for(let k=0;k<3;k++)at[3*i+k]=rnd();for(let k=0;k<4;k++)kind[4*i+k]=rnd()}
  const g=new BufferGeometry().setAttribute('position',new BufferAttribute(at,3)).setAttribute('kind',new BufferAttribute(kind,4));
  const material=new ShaderMaterial({name:'Salt haze dust',glslVersion:GLSL3,transparent:true,depthWrite:false,blending:AdditiveBlending,
    uniforms:{...field.uniforms,saltScatter:field._u.saltScatter,dustGroup:u(group),dustLight:u(new Vector3()),dustTime:u(0),dustFrom:u(new Vector3(...box[0])),dustSize:u(new Vector3().subVectors(new Vector3(...box[1]),new Vector3(...box[0]))),dustGrain:u(new Vector2(size,1200)),dustClear:u(new Vector4(-2,-2,-1,-1))},
    vertexShader:`
precision highp sampler2DArray;
in vec4 kind;
out vec3 light;
${field.glsl}
uniform sampler2DArray saltScatter;
uniform float dustGroup,dustTime;
uniform vec3 dustLight,dustFrom,dustSize;
uniform vec2 dustGrain;
uniform vec4 dustClear;
vec3 lit(vec2 uv,float at){return textureLod(saltScatter,vec3(uv.x,1.-uv.y,at),0.).rgb;}
void main(){
  // Slow air: a common drift and a wander of its own.
  vec3 p=position+vec3(.0035,.0016,.002)*dustTime*(.4+kind.x)+.018*sin(dustTime*(.11+.17*kind.yzx)+kind.zxy*40.);
  p=dustFrom+fract(p)*dustSize;
  vec4 e=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*e;
  vec2 uv=gl_Position.xy/gl_Position.w*.5+.5;
  float z=-e.z,w=dot(clamp((z-saltHazeNear)*saltHazeStep,0.,1.),vec4(1.));
  float at=dustGroup*${K}.+clamp(floor(w),0.,${K-1}.);
  vec3 s=lit(uv,at),wide=.25*(lit(uv+vec2(.07,0.),at)+lit(uv-vec2(.07,0.),at)+lit(uv+vec2(0.,.11),at)+lit(uv-vec2(0.,.11),at));
  // Only inside a shaft: brighter than the air around it. Even light shows no motes, and none hang in front of dustClear.
  const vec3 Y=vec3(.2126,.7152,.0722);
  s*=smoothstep(1.08,1.7,dot(s,Y)/max(dot(wide,Y),1.e-6));
  if(all(greaterThan(uv,dustClear.xy))&&all(lessThan(uv,dustClear.zw)))s=vec3(0.);
  // Motes glitter: a flake turns and shows its flat side now and then, slowly.
  float turn=.35+.65*pow(.5+.5*sin(dustTime*(.5+1.1*kind.w)+kind.y*30.),6.);
  float px=dustGrain.x*(.5+kind.z)*dustGrain.y*projectionMatrix[1][1]*.5/z,seen=clamp(px,2.4,4.);
  light=dustLight*s*(turn*min(1.,px*px/(seen*seen)));
  gl_PointSize=seen*2.3;
}`,
    fragmentShader:`
in vec3 light;
layout(location=0) out highp vec4 pc_fragColor;
void main(){vec2 q=gl_PointCoord*2.-1.;float r=max(0.,1.-dot(q,q));pc_fragColor=vec4(light*r*r*r,1.);}`});
  const mesh=new Points(g,material);mesh.name='Salt haze dust';mesh.frustumCulled=false;mesh.renderOrder=40;return mesh
}

/* ------------------------------------------------------------------ beam starts */

/**
 * The first metres of every beam at full size, where it is too thin for the small volume. Add mesh to the scene after the surfaces
 * and call update() once per frame, before the field is rendered. It covers a few small strips, so it costs next to nothing.
 */
export class BeamStarts{
  constructor(field,{finest=5}={}){
    if(!(finest>0))throw RangeError('Expected a width in pixels');
    this.field=field;this.finest=finest;
    /** false: the volume draws whole beams again, stairs included. */
    this.on=true;
    const g=new InstancedBufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array([0,-1,0,1,-1,0,0,1,0,1,1,0]),3));
    g.setIndex([0,1,2,2,1,3]);g.instanceCount=0;
    this.mesh=new Mesh(g,new ShaderMaterial({name:'Salt beam starts',glslVersion:GLSL3,transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide,uniforms:{...field._u,...field.uniforms},
      vertexShader:`
precision highp sampler2DArray;
flat out int lamp;out vec3 onScreen;
${MOVING_LIGHTS_GLSL}
uniform float saltHazeStart[${MAX_MOVERS}];
void main(){
  int i=gl_InstanceID;
  mat3 m=saltMoverAim[i];
  vec3 at=saltMoverPos[i].xyz,d=vec3(m[0].z,m[1].z,m[2].z);
  float r=saltHazeStart[i]/length(vec3(m[0].x,m[1].x,m[2].x));
  // A strip along the beam that faces the eye, with room for the round end of the cone.
  vec3 p=at+d*saltHazeStart[i]*position.x,way=normalize(p-cameraPosition),side=cross(d,way);
  float sine=length(side);
  side=sine>1.e-3?side/sine:normalize(cross(way,vec3(0.,1.,.01)));
  p+=side*position.y*r*max(position.x,.04)*1.03+cross(way,side)*(position.x*2.-1.)*r*max(position.x,.04)*sign(dot(cross(way,side),d)+1.e-9);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);onScreen=gl_Position.xyw;lamp=i;
}`,
      fragmentShader:`
precision highp sampler3D;
precision highp sampler2DArray;
flat in int lamp;in vec3 onScreen;
layout(location=0) out highp vec4 pc_fragColor;
${BEAMS}${MOVING_LIGHTS_GLSL}${BEAM}
uniform vec2 saltHazeGain;
${field.startGlsl}
void main(){
  vec2 at=onScreen.xy/onScreen.z;
  vec3 v=saltRays*vec3(at,1.);
  vec4 way;
  float len=length(v),base=saltBeam(lamp,v,len,60.,saltHazeGain.x,true,way);
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(base<=0.)discard;
  float m=clamp(way.y,0.,way.w);
  pc_fragColor=vec4(saltMoverColour[lamp].rgb*(base*saltStartGain(saltEye+v*m,at*.5+.5,m)*max(0.,atan(len*(way.w-way.y)/way.z)-way.x)*(1.+(n-.5)*.022)),1.);
}`}));
    this.mesh.name='Salt beam starts';this.mesh.frustumCulled=false;this.mesh.renderOrder=44
  }
  update(){
    const n=this.on&&this.field.beams>0?this.field.moving.uniforms.saltMoverCount.value:0;
    this.field.finest=this.on?this.finest:0;this.mesh.geometry.instanceCount=n;this.mesh.visible=n>0;return this
  }
  dispose(){this.field.finest=0;this.mesh.geometry.dispose();this.mesh.material.dispose()}
}

/* ------------------------------------------------------------------ lasers */

/** A fan of laser lines in the haze, drawn at full size: they are too thin for the small volume. */
export class LaserFan{
  constructor(field,{lines=24}={}){
    if(!Number.isInteger(lines)||lines<1||lines>128)throw RangeError('Bad laser lines');
    this.position=new Vector3();this.direction=new Vector3(0,0,1);this.across=new Vector3(1,0,0);this.colour=new Vector3();
    /** Half angle of the fan, length of the lines in metres, share of the lines that are lit. */
    this.spread=.5;this.length=30;this.lines=lines;this.width=.006;
    const g=new InstancedBufferGeometry();
    g.setAttribute('position',new BufferAttribute(new Float32Array([0,-1,0,1,-1,0,0,1,0,1,1,0]),3));g.setIndex([0,1,2,2,1,3]);
    g.setAttribute('line',new InstancedBufferAttribute(new Float32Array(lines).map((_,i)=>lines>1?i/(lines-1)*2-1:0),1));g.instanceCount=lines;
    this.uniforms={...field.uniforms,...field.air,
      laserAt:u(this.position),laserWay:u(this.direction),laserAcross:u(this.across),laserColour:u(this.colour),laserShape:u(new Vector4(.5,30,.006,1200))};
    this.mesh=new Mesh(g,new ShaderMaterial({name:'Salt laser fan',glslVersion:GLSL3,transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide,uniforms:this.uniforms,
      vertexShader:`
in float line;
out vec3 at,light;out float side,metres;out vec3 onScreen;
uniform vec3 laserAt,laserWay,laserAcross,laserColour;
uniform vec4 laserShape;
uniform vec4 saltHazeAir;
void main(){
  vec3 d=normalize(laserWay*cos(line*laserShape.x)+laserAcross*sin(line*laserShape.x));
  vec3 p=laserAt+d*position.x*laserShape.y;
  // Keep both ends in front of the eye.
  float near=-(viewMatrix*vec4(laserAt,1.)).z,slope=-(mat3(viewMatrix)*d).z;
  float t=position.x*laserShape.y;
  if(near+slope*t<.2)t=(.2-near)/min(slope,-1.e-4);
  p=laserAt+d*max(t,0.);
  vec4 e=viewMatrix*vec4(p,1.);
  vec3 way=normalize(p-cameraPosition),across=cross(d,way);
  float sine=max(.06,length(across));
  float px=-e.z*2./(projectionMatrix[1][1]*laserShape.w),wide=max(laserShape.z,1.1*px);
  p+=across/sine*position.y*wide*1.8;
  float c=dot(d,-way),g=saltHazeAir.y,q=1.+g*g-2.*g*c;
  light=laserColour*(saltHazeAir.w/(q*sqrt(q))/sine*laserShape.z/wide);
  at=p;side=position.y*1.8;metres=-e.z;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);onScreen=gl_Position.xyw;
}`,
      fragmentShader:`
precision highp sampler3D;
in vec3 at,light,onScreen;in float side,metres;
layout(location=0) out highp vec4 pc_fragColor;
${field.airGlsl}
void main(){
  pc_fragColor=vec4(light*(exp(-side*side*2.2)*saltAir(at)*saltAirLeft(onScreen.xy/onScreen.z*.5+.5,metres)),1.);
}`}));
    this.mesh.name='Salt laser fan';this.mesh.frustumCulled=false;this.mesh.renderOrder=45
  }
  update(height=1200){
    this.direction.normalize();this.across.addScaledVector(this.direction,-this.across.dot(this.direction)).normalize();
    this.uniforms.laserShape.value.set(this.spread,this.length,this.width,height);
    this.mesh.visible=this.colour.x+this.colour.y+this.colour.z>1e-5;return this
  }
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose()}
}
export {MAX_MOVERS};
