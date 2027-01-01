import {
  ClampToEdgeWrapping,Color,GLSL3,HalfFloatType,LinearFilter,LinearMipmapLinearFilter,NearestFilter,NoBlending,RedFormat,RepeatWrapping,RGBAFormat,
  ShaderMaterial,UnsignedByteType,Vector3,Vector4,WebGL3DRenderTarget,WebGLArrayRenderTarget,WebGLRenderTarget
} from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {GROUND_MIST_GLSL,HAZE_SLICES,HazeField,MAX_SCATTER} from './haze-field.js';
import {MAX_MOVERS,MOVING_LIGHTS_GLSL} from './relight-plate.js';

/**
 * Fog from a machine, for a camera that stands still. It leaves a nozzle as a dense jet, creeps over the floor, rises, is bent by
 * the draught, fills the room and thins out from the top. A small flow of air is worked out for real (one box, incompressible,
 * a few steps a second, spread evenly over the frames), the fog is carried along in it and gets its fine strands from eddies
 * that travel with the air. It throws light back, swallows what is behind it and keeps lamps from what lies in its shadow.
 *
 * A StageFog is a HazeField: the even haze of the room, its baked lamps, heads, ball and dust stay as they are, and
 * saltHaze(uv,metres) keeps its meaning. Metres in the room are written as [right, away from the camera, up].
 */
export const FOG_FLOW=[32,64,16],FOG_CLOUD=[72,144,40],FOG_VIEW=[160,100],FOG_LAYERS=8,MAX_NOZZLES=2;
// One step of the air in seconds. Its seven helpings fit into eight frames at 30 a second, with a little to spare for uneven ones.
const STEP=.28,HELPINGS=7,DRAIN=8,ROUNDS=[4,6],TILE=16,L=FOG_LAYERS,K=HAZE_SLICES;
const u=value=>({value}),list=(n,make)=>Array.from({length:n},(_,i)=>make(i));
/** A number from outside. The flow remembers everything, so one bad value would stay in the room for good. */
const sane=(v,low,high,other=low)=>Number.isFinite(v)?Math.min(high,Math.max(low,v)):other;
const vertexShader='out vec2 vUV;void main(){vUV=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';

/**
 * vec4 saltHaze(vec2 uv,float metres): light of the air in rgb, what is left of the surface behind it in a. Eight distances,
 * evenly spread over the logarithm, so near people part from each other and the far wall costs nothing.
 */
export const STAGE_FOG_GLSL=`
#ifndef SALT_HAZE
#define SALT_HAZE
precision highp sampler3D;
uniform sampler3D saltHazeMap;
uniform vec4 saltHazeNear,saltHazeStep;
uniform vec4 saltFogReach;                 // 1/first distance, layers per doubling. where in its layer the air begins, and the end of that layer
${GROUND_MIST_GLSL}
vec4 saltHaze(vec2 uv,float metres){
  float w=log2(max(1.,metres*saltFogReach.x))*saltFogReach.y;
  if(w<saltFogReach.w)w=saltFogReach.w-1.+max(0.,(w-saltFogReach.z)/(saltFogReach.w-saltFogReach.z));   // nothing is lit or dimmed in front of it
  float k=min(w,1.);
  vec4 h=textureLod(saltHazeMap,vec3(uv,(w-.5)*${(1/L).toFixed(6)}),0.);
  return saltOnGround(vec4(h.rgb*k,mix(1.,h.a,k)),uv,metres);
}
#endif
`;

/** For thin things, see airGlsl of HazeField. */
const FOG_AIR_GLSL=`
${STAGE_FOG_GLSL}
uniform highp sampler3D saltHazeNoise,fogCloud,fogNext;
uniform vec3 saltHazeDrift,fogFrom,fogSize;
uniform vec4 saltHazeAir;
uniform vec2 fogAgo;
uniform float fogOn;
float saltAir(vec3 at){
  float n=textureLod(saltHazeNoise,at*vec3(.115,.17,.115)+saltHazeDrift,0.).r+.7*(textureLod(saltHazeNoise,at.zxy*.62+saltHazeDrift*2.,0.).r-.5),d=saltHazeAir.x;
  if(fogOn>0.){
    vec3 g=(vec3(at.x,-at.z,at.y)-fogFrom)/fogSize,m=smoothstep(vec3(0.),vec3(.3,1.4,.3),min(g,1.-g)*fogSize);
    d+=mix(textureLod(fogCloud,g,0.).r,textureLod(fogNext,g,0.).r,fogAgo.y)*min(m.x,min(m.y,m.z));
  }
  return d*max(0.,1.+(n-.5)*saltHazeAir.z*1.5);
}
float saltAirLeft(vec2 uv,float metres){return saltHaze(uv,metres).a;}
`;

/** What BeamStarts asks: how much brighter than in even air the thin first part of a beam is, with the fog that stands there and the fog in front of it. */
const FOG_START_GLSL=`
${STAGE_FOG_GLSL}
uniform highp sampler3D fogCloud,fogNext;
uniform vec3 fogFrom,fogSize;
uniform vec2 fogAgo;
uniform float fogOn,fogPale,fogEnd;
float saltStartGain(vec3 at,vec2 uv,float metres){
  if(!(fogOn>0.))return 1.;
  vec3 g=(vec3(at.x,-at.z,at.y)-fogFrom)/fogSize,m=smoothstep(vec3(0.),vec3(.3,1.4,.3),min(g,1.-g)*fogSize);
  float air=max(saltHazeAir.x,1.e-5),d=mix(textureLod(fogCloud,g,0.).r,textureLod(fogNext,g,0.).r,fogAgo.y)*min(m.x,min(m.y,m.z));
  float extra=max(0.,-log(max(saltHaze(uv,fogEnd).a,1.e-4))-air*fogEnd);   // the same paling as in the volume
  return clamp((1.+d/air)*saltHaze(uv,metres).a*exp(air*metres),0.,40.)/(1.+fogPale*extra);
}
`;

/** A stack of images that a pass writes up to eight at a time. Three.js offers one per draw. */
class Stack{
  constructor(name,[width,height,depth],{format=RGBAFormat,type=HalfFloatType,flat=false,wrap=ClampToEdgeWrapping,mips=false,count=8}={}){
    this.count=count;
    const o={depthBuffer:false,stencilBuffer:false,type,format,minFilter:mips?LinearMipmapLinearFilter:LinearFilter,magFilter:LinearFilter,generateMipmaps:mips};
    this.target=new (flat?WebGLArrayRenderTarget:WebGL3DRenderTarget)(width,height,depth,o);this.size=[width,height,depth];
    const t=this.target.texture;t.name=name;t.wrapS=t.wrapT=t.wrapR=wrap;
    // Each carries a framebuffer. Their own images are one pixel in size and are replaced by the levels.
    this.carriers=list(depth/count,()=>{const c=new WebGLRenderTarget(1,1,{count,depthBuffer:false,stencilBuffer:false,type,format,minFilter:NearestFilter,magFilter:NearestFilter,generateMipmaps:false});c.viewport.set(0,0,width,height);c.scissor.set(0,0,width,height);return c});
    this._made=[];this.bytes=width*height*depth*(type===HalfFloatType?2:1)*(format===RGBAFormat?4:1)
  }
  get texture(){return this.target.texture}
  bind(renderer,part=0){
    const carrier=this.carriers[part];renderer.initRenderTarget(this.target);renderer.initRenderTarget(carrier);
    const gl=renderer.getContext(),framebuffer=renderer.properties.get(carrier).__webglFramebuffer,texture=renderer.properties.get(this.target.texture).__webglTexture;
    renderer.setRenderTarget(carrier);
    if(this._made[part]!==framebuffer||this._texture!==texture){
      for(let k=0,n=this.count;k<n;k++)gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+k,texture,0,n*part+k);
      this._made[part]=framebuffer;if(part===this.carriers.length-1)this._texture=texture
    }
  }
  dispose(){this.target.dispose();for(const c of this.carriers)c.dispose()}
}

const outs=n=>list(n,k=>`layout(location=${k}) out highp vec4 o${k};`).join(''),OUTS=outs(8);
// Where a level lies: g in 0..1 along [right, away, up].
const ROOM=`
precision highp sampler3D;
uniform vec3 fogFrom,fogSize,fogShut0,fogShut1;   // corner and size of the box, 1 for a wall, 0 for an open side
uniform float fogStep;
uniform sampler3D fogFlow,fogEddies;
`;
const LEVELS=(depth,call)=>`
in vec2 vUV;${OUTS}
uniform int fogBase;
void main(){
  ${list(8,k=>`o${k}=${call(`vec3(vUV,(float(fogBase+${k})+.5)*${(1/depth).toFixed(8)})`,`ivec3(ivec2(gl_FragCoord.xy),fogBase+${k})`)};`).join('\n  ')}
}`;
const NOZZLES=`
uniform int fogNozzleCount;
uniform vec4 fogNozzleAt[${MAX_NOZZLES}],fogNozzleWay[${MAX_NOZZLES}];   // place and radius, way and speed
uniform vec4 fogNozzleGive[${MAX_NOZZLES}];                               // pressure, extinction per metre and second, length of the jet in one step
// How far p stands in the jet that leaves the nozzle within one step, 1 on its axis.
float inJet(int i,vec3 p,float least){
  vec3 q=p-fogNozzleAt[i].xyz;
  float s=dot(q,fogNozzleWay[i].xyz),far=fogNozzleGive[i].z,r=max(least,fogNozzleAt[i].w+.13*max(0.,s));
  float r2=max(0.,dot(q,q)-s*s);
  return exp(-r2/(r*r))*smoothstep(-r,0.,s)*(1.-smoothstep(far,far+r,s));
}
`;
const [FX,FD,FH]=FOG_FLOW;

const EDDIES=`
precision highp sampler3D;
uniform sampler3D fogNoise;
float n(vec3 p,float lod){return textureLod(fogNoise,p,lod).r;}
vec3 psi(vec3 p){return vec3(n(p,1.),n(p.yzx+.37,1.),n(p.zxy+.71,1.));}
// The curl of three noises has neither sources nor drains. a: strands, a noise pulled along by the first.
vec4 cell(vec3 p,ivec3 c){
  const float e=${(1/48).toFixed(8)};
  vec3 x=psi(p+vec3(e,0.,0.))-psi(p-vec3(e,0.,0.)),y=psi(p+vec3(0.,e,0.))-psi(p-vec3(0.,e,0.)),z=psi(p+vec3(0.,0.,e))-psi(p-vec3(0.,0.,e));
  vec3 curl=vec3(y.z-z.y,z.x-x.z,x.y-y.x);
  vec3 q=p+curl*.16;
  float strand=1.-abs(2.*n(q*2.+.13,0.)-1.),body=n(q,0.);
  return vec4(clamp(curl*1.5,-1.,1.)*.5+.5,clamp(.62*body+.38*strand*strand,0.,1.));
}`+LEVELS(48,(g,c)=>`cell(${g},${c})`);

// Air is carried by itself, then lift, draught, dancers, nozzle and gust act on it. a: how fresh the fog is here, 1 at the nozzle.
const STIR=ROOM+NOZZLES+`
uniform sampler3D fogCloud;
uniform vec4 fogAir;        // lift of old fog, sink of fresh fog, seconds until it is old, seconds until the draught has it
uniform vec3 fogWind,fogSwim;
uniform vec4 fogCrowd;      // x0, x1, away0, away1 of the floor
uniform vec4 fogPeople;     // height of the heads, drag per second, warm air they send up, swirl of the room in m/s
uniform vec4 fogGust;       // way and speed
vec4 cell(vec3 g,ivec3 c){
  vec3 here=textureLod(fogFlow,g,0.).xyz;
  vec4 v=textureLod(fogFlow,g-here*fogStep/fogSize,0.);
  float thick=min(textureLod(fogCloud,g,0.).r,2.5),fresh=clamp(v.w,0.,1.);
  vec3 p=fogFrom+g*fogSize;
  v.z+=fogStep*thick*mix(fogAir.x,-fogAir.y,fresh);
  v.w=fresh*exp(-fogStep/fogAir.z);
  vec2 at=smoothstep(vec2(-.5),vec2(.3),vec2(min(p.x-fogCrowd.x,fogCrowd.y-p.x),min(p.y-fogCrowd.z,fogCrowd.w-p.y)));
  float floor_=at.x*at.y;
  vec3 swirl=(textureLod(fogEddies,p*vec3(.11,.11,.15)+fogSwim,1.).rgb*2.-1.)+.6*(textureLod(fogEddies,p.zxy*.27-fogSwim*1.7,0.).rgb*2.-1.);
  vec3 wind=fogWind*(.5+.8*g.z)+swirl*fogPeople.w;
  // Warm air leaves the dancers in columns that wander, not as a sheet.
  wind.z+=floor_*fogPeople.z*max(0.,1.+3.*swirl.z)*smoothstep(.2,1.,p.z/fogPeople.x)*(1.-smoothstep(.75,1.,g.z));
  v.xyz=mix(wind,v.xyz,exp(-fogStep/fogAir.w));
  v.xyz*=exp(-fogStep*fogPeople.y*floor_*(1.-smoothstep(fogPeople.x*.75,fogPeople.x,p.z)));
  v.xyz+=fogGust.xyz*(fogGust.w*floor_*(1.-smoothstep(1.4,3.2,p.z)));
  float cell_=.6*max(fogSize.x*${(1/FX).toFixed(6)},fogSize.y*${(1/FD).toFixed(6)});
  for(int i=0;i<fogNozzleCount;i++){
    float k=inJet(i,p,cell_)*fogNozzleGive[i].x;
    v=mix(v,vec4(fogNozzleWay[i].xyz*fogNozzleWay[i].w,1.),clamp(k*1.4,0.,1.));
  }
  // Nothing blows through a wall.
  v.xyz*=1.-fogShut0*vec3(equal(c,ivec3(0)))-fogShut1*vec3(equal(c,ivec3(${FX-1},${FD-1},${FH-1})));
  return clamp(v,vec4(-9.,-9.,-9.,0.),vec4(9.,9.,9.,1.));
}`+LEVELS(FH,(g,c)=>`cell(${g},${c})`);

const NEIGHBOURS=`
const ivec3 LAST=ivec3(${FX-1},${FD-1},${FH-1});
uniform vec3 fogCell;       // metres per cell
`;
// Pressure and births lie four levels to a texel, so that one draw does the whole box.
const LEVELS_4=FH/4,PACKED=ROOM+NEIGHBOURS+`
in vec2 vUV;${outs(LEVELS_4)}
`;
const SOURCES=PACKED+`
vec3 at(ivec3 c){return texelFetch(fogFlow,clamp(c,ivec3(0),LAST),0).xyz;}
float born(ivec3 c){
  vec3 m=at(c),low=vec3(at(c-ivec3(1,0,0)).x,at(c-ivec3(0,1,0)).y,at(c-ivec3(0,0,1)).z),high=vec3(at(c+ivec3(1,0,0)).x,at(c+ivec3(0,1,0)).y,at(c+ivec3(0,0,1)).z);
  low=mix(low,-m,fogShut0*vec3(equal(c,ivec3(0))));high=mix(high,-m,fogShut1*vec3(equal(c,LAST)));
  return clamp(dot((high-low)*.5,1./fogCell),-40.,40.);
}
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy);
  ${list(LEVELS_4,l=>`o${l}=vec4(${list(4,k=>`born(ivec3(c,${4*l+k}))`).join(',')});`).join('\n  ')}
}`;
// One round of the search for the pressure that leaves no sources. A wall answers with the cell's own pressure, an open side with none.
const RELAX=PACKED+`
uniform sampler3D fogPress,fogBorn;
uniform float fogKeep;                         // share of the pressure of the step before that is a good first guess
vec4 side(ivec2 c,int l,float open_){return texelFetch(fogPress,ivec3(clamp(c,ivec2(0),LAST.xy),l),0)*open_;}
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy);
  vec3 w=1./(fogCell*fogCell);
  float a=c.x==0?fogShut0.x:1.,b=c.x==LAST.x?fogShut1.x:1.,d=c.y==0?fogShut0.y:1.,e=c.y==LAST.y?fogShut1.y:1.;
  vec4 p[${LEVELS_4}],q[${LEVELS_4}];
  for(int l=0;l<${LEVELS_4};l++)p[l]=texelFetch(fogPress,ivec3(c,l),0);
  for(int l=0;l<${LEVELS_4};l++){
    float under=l==0?p[0].x*fogShut0.z:p[max(l-1,0)].w,over=l==${LEVELS_4-1}?p[${LEVELS_4-1}].w*fogShut1.z:p[min(l+1,${LEVELS_4-1})].x;
    vec4 sum=w.x*(side(c-ivec2(1,0),l,a)+side(c+ivec2(1,0),l,b))+w.y*(side(c-ivec2(0,1),l,d)+side(c+ivec2(0,1),l,e))+w.z*(vec4(under,p[l].xyz)+vec4(p[l].yzw,over));
    q[l]=clamp((sum*fogKeep-texelFetch(fogBorn,ivec3(c,l),0))/(2.*(w.x+w.y+w.z)),-20.,20.);
  }
  ${list(LEVELS_4,l=>`o${l}=q[${l}];`).join('')}
}`;

const SETTLE=ROOM+NEIGHBOURS+`
uniform sampler3D fogPress;
float at(ivec3 c){
  vec3 out_=vec3(lessThan(c,ivec3(0)))*(1.-fogShut0)+vec3(greaterThan(c,LAST))*(1.-fogShut1);
  if(dot(out_,vec3(1.))>0.)return 0.;
  c=clamp(c,ivec3(0),LAST);
  return dot(texelFetch(fogPress,ivec3(c.xy,c.z>>2),0),vec4(equal(ivec4(c.z&3),ivec4(0,1,2,3))));
}
vec4 cell(vec3 g,ivec3 c){
  vec4 v=texelFetch(fogFlow,c,0);
  v.xyz-=.5*vec3(at(c+ivec3(1,0,0))-at(c-ivec3(1,0,0)),at(c+ivec3(0,1,0))-at(c-ivec3(0,1,0)),at(c+ivec3(0,0,1))-at(c-ivec3(0,0,1)))/fogCell;
  v.xyz*=1.-fogShut0*vec3(equal(c,ivec3(0)))-fogShut1*vec3(equal(c,LAST));
  return clamp(v,vec4(-9.,-9.,-9.,0.),vec4(9.,9.,9.,1.));
}`+LEVELS(FH,(g,c)=>`cell(${g},${c})`);

// The fog itself, finer than the air that carries it. What the coarse flow cannot hold, small eddies add.
const CARRY=ROOM+NOZZLES+`
uniform sampler3D fogCloud;
uniform vec3 fogSwim;
uniform vec4 fogLife;       // seconds until a third is left: near the floor, under the roof. corners, share lost every second to the drop
vec4 cell(vec3 g,ivec3 c){
  vec3 v=textureLod(fogFlow,g,0.).xyz,p=fogFrom+g*fogSize;
  v=textureLod(fogFlow,g-.5*fogStep*v/fogSize,0.).xyz;
  v+=(textureLod(fogEddies,p*.31+fogSwim*3.,0.).rgb*2.-1.)*(.07+.30*length(v));
  vec3 from=g-fogStep*v/fogSize;
  float d=textureLod(fogCloud,from,0.).r;
  // Clean air comes in through open sides.
  vec3 out_=max(-from,from-1.)*fogSize;
  vec3 open_=mix(1.-fogShut0,1.-fogShut1,step(.5,from));
  d*=1.-clamp(dot(max(out_,0.),open_)*6.,0.,1.);
  vec3 wall=min(g,1.-g)*fogSize;
  float corner=1.-smoothstep(.1,1.1,min(wall.x,wall.y)+.6*wall.z);
  float life=mix(fogLife.x,fogLife.y,smoothstep(.05,.95,g.z))*(1.+fogLife.z*corner);
  d*=exp(-fogStep*(1./life+fogLife.w*(1.-.6*corner)));
  d=max(0.,d-fogStep*2.e-4);
  for(int i=0;i<fogNozzleCount;i++)d+=inJet(i,p,.11)*fogNozzleGive[i].x*fogNozzleGive[i].y*fogStep;
  return vec4(clamp(d,0.,12.),0.,0.,1.);
}`+LEVELS(FOG_CLOUD[2],(g,c)=>`cell(${g},${c})`);

/* What the eye and the lamps make of it, once per frame. */
const CLOUD=`
uniform sampler3D fogCloud,fogNext;
uniform vec2 fogAgo;        // seconds since fogCloud was true, share of the step
// The two nearest states, each moved to this moment along the air: no beat of the steps is left.
float fogBody(vec3 g,vec3 v){
  return mix(textureLod(fogCloud,g-v*fogAgo.x/fogSize,0.).r,textureLod(fogNext,g+v*(fogStep-fogAgo.x)/fogSize,0.).r,fogAgo.y);
}
vec3 fogPlace(vec3 p){return (vec3(p.x,-p.z,p.y)-fogFrom)/fogSize;}
float fogInside(vec3 g){vec3 m=min(g,1.-g)*fogSize;m=smoothstep(vec3(0.),vec3(.3,1.4,.3),m);return min(m.x,min(m.y,m.z));}
`;
// Parts of the picture that never show fog: below the edge of the desk, and behind a board that nothing may veil.
const HIDDEN=`
uniform vec4 fogClear;                         // a window without fog in front of it (x0, y0, x1, y1)
uniform vec2 fogSkip;                          // height below which everything is too close for fog, 1 if the window is clear at any distance
bool fogHidden(vec2 uv,float rim){
  vec2 m=min(uv-fogClear.xy,fogClear.zw-uv);
  return uv.y<fogSkip.x-rim||fogSkip.y>0.&&min(m.x,m.y)>rim;
}
`;
const VIEW=ROOM+CLOUD+HIDDEN+`
in vec2 vUV;${outs(L/2)}
uniform int fogBase;                            // first of the layers drawn now
uniform vec3 saltEye;
uniform mat3 saltRays;
uniform vec4 saltHazeAir;
uniform vec3 fogSwim;
uniform vec4 fogMid[${L}],fogEdge;              // distances. first and last distance of clear air in y and z
uniform vec4 fogGrain;                           // contrast of the strands in old fog, in fresh fog, tiles per metre, seconds a strand lives
uniform vec2 fogBeat,fogFront;                 // fog of the machine begins at x and is all there at y metres
uniform float fogOn;
float look(vec3 v,float z){
  vec3 p=saltEye+v*z;
  vec3 g=fogPlace(p),q=vec3(p.x,-p.z,p.y)*fogGrain.z;
  float lod=max(0.,log2(z*.34));
  float room=fogOn>0.?fogInside(g):0.;           // beyond the box only the haze of the room is left
  vec4 flow=room>0.?textureLod(fogFlow,g,0.):vec4(0.);
  // Strands ride on the air. Two sets take turns, so that none is pulled out of shape.
  vec3 ride=flow.xyz*(fogGrain.z*fogGrain.w);
  float n=mix(textureLod(fogEddies,q-ride*fogBeat.x+fogSwim,lod).a,textureLod(fogEddies,q-ride*fogBeat.y+fogSwim+.43,lod).a,abs(2.*fogBeat.x-1.));
  float d=saltHazeAir.x*max(0.,1.+(n-.5)*saltHazeAir.z);
  if(room>0.){
    float body=fogBody(g,flow.xyz)*room,c=mix(fogGrain.x,fogGrain.y,clamp(flow.w,0.,1.));
    // Eddies eat into the rim, where the fog is thin, and only shade the core: curls instead of a soft ball.
    n=mix(n,textureLod(fogEddies,q*2.7-ride*2.7*fogBeat.x+fogSwim.zxy,lod+1.43).a,.3);
    float cut=.60-.75*body/(body+.45);
    body*=mix(1.,1.45*smoothstep(cut-.15,cut+.15,n),c);
    d+=body*exp(c*(n-.52)*1.6)*(.2+.8*smoothstep(fogFront.x,fogFront.y,z));
  }
  return clamp(d*smoothstep(fogEdge.y,fogEdge.z,z),0.,8.);
}
void main(){
  if(fogHidden(vUV,.03)){${list(L/2,k=>`o${k}=vec4(0.);`).join('')}return;}
  vec3 v=saltRays*vec3(vUV*2.-1.,1.);
  ${list(L/2,k=>`{vec4 z=fogMid[fogBase+${k}];o${k}=vec4(${[...'xyzw'].map(c=>`look(v,z.${c})`).join(',')});}`).join('\n  ')}
}`;

const LAMPS=MAX_MOVERS*TILE;
// How much light of each head is left at eight distances along its beam.
const SHADE=ROOM+CLOUD+MOVING_LIGHTS_GLSL+`
in vec2 vUV;${OUTS}
void main(){
  float s[8];
  for(int k=0;k<8;k++)s[k]=1.;
  float x=vUV.x*${MAX_MOVERS}.;
  int i=int(x);
  if(i<saltMoverCount){
    vec2 c=(vec2(fract(x),vUV.y)*2.-1.)*${(TILE/(TILE-2)).toFixed(6)};
    mat3 m=transpose(saltMoverAim[i]);
    vec3 way=m[2]+(c.x*m[0]+c.y*m[1])/dot(m[0],m[0]);
    float long_=length(way),before=0.,sum=0.;
    for(int k=0;k<8;k++){
      float at=.6*exp2(float(k)*.68),part=(at-before)*.5;
      for(int j=0;j<2;j++){vec3 g=fogPlace(saltMoverPos[i].xyz+way*(before+part*(float(j)+.5)));sum+=textureLod(fogCloud,g,0.).r*fogInside(g)*part*long_;}
      before=at;
      // Much of the light that fog takes out of a beam goes on forward.
      s[k]=.62*exp(-.75*sum)+.38*exp(-.13*sum);
    }
  }
  ${list(8,k=>`o${k}=vec4(clamp(s[${k}],0.,1.));`).join('')}
}`;
const LAMP_LIGHT=`
uniform sampler3D fogShade;
float fogLit(int i,vec3 e){
  if(e.z<=0.)return 1.;
  vec2 c=clamp(e.xy/e.z,-1.,1.)*${((TILE-2)/TILE/2).toFixed(6)}+.5;
  return textureLod(fogShade,vec3((float(i)+c.x)*${(1/MAX_MOVERS).toFixed(8)},c.y,(log2(max(e.z,.6)*${(1/.6).toFixed(6)})*${(1/.68).toFixed(6)}+.5)*.125),0.).r;
}
`;
// Light that dense fog hands on, before it spreads, and how open each place is to the light from above.
const KINDLE=ROOM+CLOUD+MOVING_LIGHTS_GLSL+LAMP_LIGHT+`
vec4 cell(vec3 g,ivec3 c){
  vec3 p=fogFrom+g*fogSize,at=vec3(p.x,p.z,-p.y),sum=vec3(0.);
  float d=min(3.,textureLod(fogCloud,g,0.).r);
  if(d>.004)for(int i=0;i<saltMoverCount;i++){
    vec3 away=at-saltMoverPos[i].xyz,q=saltMoverAim[i]*away;
    if(q.z<=.05)continue;
    // The beam is thinner than a cell: spread it, keep its light.
    float wide=1.+.28*length(vec3(saltMoverAim[i][0].x,saltMoverAim[i][1].x,saltMoverAim[i][2].x))/q.z,r2=dot(q.xy,q.xy)/(q.z*q.z*wide*wide);
    if(r2<4.)sum+=saltMoverColour[i].rgb*(exp(-1.6*r2)/(wide*wide*(dot(away,away)+.3))*fogLit(i,q));
  }
  float up=0.,h=0.;
  for(int k=0;k<5;k++){
    float s=.16*exp2(float(k)*.9);
    up+=textureLod(fogCloud,g+vec3(0.,0.,(h+s)*.5)/fogSize,0.).r*(s-h);h=s;
  }
  return vec4(clamp(sum*d,vec3(0.),vec3(4.e3)),clamp(.55*exp(-.85*up)+.45*exp(-.13*up),0.,1.));
}`+LEVELS(FH,(g,c)=>`cell(${g},${c})`);
const SPREAD=ROOM+`
uniform sampler3D fogGlow;
uniform float fogWide;
vec4 cell(vec3 g,ivec3 c){
  vec3 e=fogWide/fogSize;vec4 sum=vec4(0.);
  for(int i=0;i<8;i++)sum+=textureLod(fogGlow,g+e*vec3(float(i&1)*2.-1.,float((i>>1)&1)*2.-1.,float(i>>2)*2.-1.),0.);
  return clamp(sum*.125,vec4(0.),vec4(4.e3));
}`+LEVELS(FH,(g,c)=>`cell(${g},${c})`);

// The light of the baked lamps per metre of air that throws all of it back.
const LAYERS=`
precision highp sampler2DArray;
in vec2 vUV;${list(K,k=>`layout(location=${k}) out highp vec4 o${k};`).join('')}
uniform sampler2DArray saltScatter;
uniform int saltScatterCount;
uniform vec4 saltScatterUse[${MAX_SCATTER}];
uniform float saltScatterScale[${MAX_SCATTER*K}],saltHazeBaked,saltHazeFar[${K}];
uniform mat3 saltRays;
void main(){
  vec3 s[${K}];
  for(int k=0;k<${K};k++)s[k]=vec3(0.);
  vec2 uv=vec2(vUV.x,1.-vUV.y);
  for(int i=0;i<saltScatterCount;i++){
    vec4 g=saltScatterUse[i];
    for(int k=0;k<${K};k++)s[k]+=g.rgb*(saltScatterScale[i*${K}+k]*textureLod(saltScatter,vec3(uv,g.w+float(k)),0.).rgb);
  }
  float len=length(saltRays*vec3(vUV*2.-1.,1.)),before=0.;
  for(int k=0;k<${K};k++){
    s[k]=min(s[k]*exp(saltHazeBaked*len*.5*(before+saltHazeFar[k]))/(saltHazeBaked*len*(saltHazeFar[k]-before)),vec3(6.e4));
    before=saltHazeFar[k];
  }
  ${list(K,k=>`o${k}=vec4(s[${k}],1.);`).join('')}
}`;

// Lamps and glowing lines get a soft halo in thick fog: the light of the baked lamps once more, wide and small.
const HALO=`
precision highp sampler3D;
in vec2 vUV;${list(K,k=>`layout(location=${k}) out highp vec4 o${k};`).join('')}
uniform sampler3D fogHaloFrom;
uniform vec3 fogRing;                          // radius of the ring over the picture, turn
void main(){
  ${list(K,k=>`o${k}=textureLod(fogHaloFrom,vec3(vUV,${((k+.5)/K).toFixed(6)}),0.)*.2;`).join('')}
  for(int i=0;i<8;i++){
    float a=(float(i)+fogRing.z)*.7853982;
    vec2 uv=vUV+fogRing.xy*vec2(cos(a),sin(a));
    ${list(K,k=>`o${k}+=textureLod(fogHaloFrom,vec3(uv,${((k+.5)/K).toFixed(6)}),0.)*.1;`).join('')}
  }
}`;

const MARCH=ROOM+MOVING_LIGHTS_GLSL+LAMP_LIGHT+HIDDEN+`
in vec2 vUV;${OUTS}
uniform sampler2DArray fogView;
uniform sampler3D saltHazeSum,fogGlow,fogHalo;
uniform float fogHaloBy;
uniform vec3 saltEye;
uniform mat3 saltRays;
uniform vec4 saltHazeAir;
uniform float saltHazeSumOn,fogOn,fogGlowBy,fogPale,fogAmbient;
uniform float fogLooks;                         // looks inside the chord of a beam, 2 or 3
uniform vec4 fogEdge;                          // distance of the window in x, its strength in w
uniform float saltHazeStart[${MAX_MOVERS}];     // up to where BeamStarts draws a beam, metres from its lamp
uniform vec4 fogFine,fogWisp;                  // where the small curls are now and tiles per metre. their contrast in haze and in fog
uniform vec2 saltHazeGain;
uniform vec4 fogLow[${L}],fogHigh[${L}];       // where every one of the four steps of a layer begins and ends
uniform vec4 fogLayer[${L}];                    // begin, end, middle of the layer, its place among the baked slices
float saltPhase(float c){float g=saltHazeAir.y,d=1.+g*g-2.*g*c;return saltHazeAir.w/(d*sqrt(d));}
void main(){
  if(fogHidden(vUV,.012)){${list(L,k=>`o${k}=vec4(0.,0.,0.,1.);`).join('')}return;}
  vec3 v=saltRays*vec3(vUV*2.-1.,1.),light[${L}];
  float len=length(v),left=1.,rest[${L}],even[${L}];
  vec2 pane=smoothstep(vec2(0.),vec2(.007,.011),min(vUV-fogClear.xy,fogClear.zw-vUV)+vec2(.004,.006));
  vec4 weight[${L}];                             // light thrown back per metre that still reaches the eye
  for(int k=0;k<${L};k++){
    vec4 thick=(fogHigh[k]-fogLow[k])*len,deep=textureLod(fogView,vec3(vUV,float(k)),0.)*thick*(1.-fogEdge.w*pane.x*pane.y*(1.-smoothstep(fogEdge.x-.2,fogEdge.x+.1,fogLayer[k].z))),o=1.-exp(-deep);
    vec4 before;
    before.x=left;before.y=before.x*(1.-o.x);before.z=before.y*(1.-o.y);before.w=before.z*(1.-o.z);
    left=before.w*(1.-o.w);rest[k]=left;
    vec4 w=before*o;
    weight[k]=w/thick;
    float all=dot(w,vec4(1.));
    vec4 near=vec4(0.,0.,0.,1.);
    if(fogOn>0.){vec3 p=saltEye+v*fogLayer[k].z;near=textureLod(fogGlow,(vec3(p.x,-p.z,p.y)-fogFrom)/fogSize,0.);}
    even[k]=clamp(saltHazeAir.x*dot(thick,vec4(1.))/max(dot(deep,vec4(1.)),1.e-6),0.,1.);
    light[k]=near.rgb*(all*fogGlowBy);
    if(saltHazeSumOn>0.){
      // The lamps of the room light the fog of the machine less than their haze: billows stay dark against the beams.
      vec3 lamps=textureLod(saltHazeSum,vec3(vUV,fogLayer[k].w),0.).rgb;
      if(fogOn>0.)lamps=mix(lamps,textureLod(fogHalo,vec3(vUV,fogLayer[k].w),0.).rgb,fogHaloBy*(1.-rest[k]));
      light[k]+=lamps*(all*near.a*mix(fogAmbient,1.,even[k]));
    }
  }
  // Heads. The view ray enters the cone at a and leaves it at b. Light falls with the square of the way from the lamp,
  // so what the air throws back is a difference of two angles, layer by layer times the fog that stands there.
  for(int i=0;i<saltMoverCount;i++){
    vec3 o=saltEye-saltMoverPos[i].xyz,q=saltMoverAim[i]*o,w=saltMoverAim[i]*v;
    float A=dot(w.xy,w.xy)-w.z*w.z,B=dot(q.xy,w.xy)-q.z*w.z,C=dot(q.xy,q.xy)-q.z*q.z,D=B*B-A*C;
    if(D<=0.)continue;
    D=sqrt(D);
    float a,b,end=fogLayer[${L-1}].y;
    if(A>0.){a=(-B-D)/A;b=(-B+D)/A;if(q.z+w.z*.5*(a+b)<=0.)continue;}
    else if(w.z>0.){a=(-B-D)/A;b=end;}
    else{a=0.;b=(-B+D)/A;}
    a=max(a,fogLayer[0].x);b=min(b,end);
    if(b<=a)continue;
    float shape=0.;
    for(float j=.5;j<fogLooks;j+=1.){
      float t=mix(a,b,j/fogLooks);
      vec3 e=q+w*t,p=saltEye+v*t;
      // Curls too small for the layers are seen where a beam cuts them.
      float n=fogWisp.x>0.?textureLod(fogEddies,vec3(p.x,-p.z,p.y)*fogFine.w+fogFine.xyz,max(0.,log2(t*.27*fogFine.w))).a:0.;
      float part=saltHazeStart[i]>0.?smoothstep(.5*saltHazeStart[i],saltHazeStart[i],e.z):1.;
      shape+=part*saltIris(i,e.xy/max(e.z,1.e-4),saltMoverShape[i].w+1.5)*saltScreen(saltMoverPos[i].xyz,p)*max(0.,1.+fogWisp.x*(n-fogWisp.y));
    }
    if(shape<=0.)continue;
    float ts=-dot(o,v)/(len*len),h=max(.045,length(o+v*ts));
    vec3 l=normalize(o+v*clamp(ts,a,b));
    float base=shape/fogLooks*saltPhase(-dot(l,v)/len)/h*saltHazeGain.x,from=atan(len*(a-ts)/h);
    vec2 ends=fogOn>0.?vec2(fogLit(i,q+w*mix(a,b,.2)),fogLit(i,q+w*mix(a,b,.8))):vec2(1.);   // what is left of the light changes slowly along the chord
    for(int k=0;k<${L};k++){
      if(fogLayer[k].y<=a)continue;
      if(fogLayer[k].x>=b)break;
      float to=atan(len*(min(b,fogLayer[k].y)-ts)/h);
      vec4 part=max(vec4(0.),min(vec4(b),fogHigh[k])-max(vec4(a),fogLow[k]));
      float all=dot(part,vec4(1.));
      if(all>0.){
        float lit=mix(ends.x,ends.y,clamp((.5*(max(a,fogLayer[k].x)+min(b,fogLayer[k].y))-a)/max(b-a,1.e-4)*1.667-.333,0.,1.));
        light[k]+=saltMoverColour[i].rgb*(base*(dot(weight[k],part)/all)*(to-from)*lit);
      }
      from=to;
    }
  }
  // Rays of the mirror ball. Looks lie on cones around the ball, there every ray keeps its direction over the picture.
  if(saltBallCount>0&&saltHazeGain.y>0.){
    vec3 o=saltEye-saltBallAt.xyz;
    float tb=-dot(o,v)/(len*len),rho=length(o+v*tb);
    if(rho>saltBallAt.w)for(int j=0;j<4;j++){
      float m=float(j)*.55-.825,t=tb+m*rho/len;
      if(t<fogLayer[0].x)continue;
      vec3 d=o+v*t;
      float far=length(d);
      d/=far;
      vec3 c=saltBallAlong(d,far,2.2);
      if(c.r+c.g+c.b<=0.)continue;
      float s=saltPhase(-dot(d,v)/len)*rho*.55*saltHazeGain.y*saltScreen(saltBallAt.xyz,saltEye+v*t);
      for(int k=0;k<${L};k++)if(t>=fogLayer[k].x&&t<fogLayer[k].y)light[k]+=c*(s*dot(weight[k],vec4(.25))*mix(.14,1.,even[k]));   // in thick fog the many small rays of a ball run into each other
    }
  }
  // A wall of fog would throw back all light and burn out. Thicker than the room's own haze it gets paler, so that faces and curls stay.
  float extra=max(0.,-log(max(rest[${L-1}],1.e-4))-saltHazeAir.x*len*fogLayer[${L-1}].y),pale=1./(1.+fogPale*extra);
  vec3 sum=vec3(0.);
  ${list(L,k=>`sum+=light[${k}]*pale;o${k}=vec4(clamp(sum,vec3(0.),vec3(3.e4)),clamp(rest[${k}],0.,1.));`).join('\n  ')}
}`;

/** The room as the fog knows it, all in metres [right, away, up]. */
const ROOM_DEFAULTS={
  from:[-4,1,0],size:[8,16,4],                       // the box in which the air moves
  open:{left:false,right:false,near:true,far:true,up:false},
  nozzles:[{at:[-3,6,.3],way:[1,-.1,.15],speed:4.5,radius:.18,output:40}],
  wind:[.04,.10,0],swirl:.42,
  floor:{x:[-2.5,2.5],away:[2.5,12],heads:1.6,drag:.4,warmth:.16},
  lift:.045,sink:1.1,cool:13,yields:9,                 // m/s2 per unit of thickness, seconds
  life:[75,34],corners:1.2,
  gust:[0,1,.35]
};

export class StageFog extends HazeField{
  /** @param reach first and last distance in metres, the rest as for HazeField. room: see setRoom, without one there is no machine */
  constructor({reach=[1.44,44.3],room=null,width=288,height=180,...haze}){
    super({width,height,...haze});
    if(!(reach[0]>0&&reach[1]>reach[0]))throw RangeError('Bad reach of the fog');
    this.reach=reach;
    this.map.dispose();this.map=new Stack('Salt stage fog',[width,height,L]);
    /** Pressure on the button, 0 to 1. The person at the desk decides, nothing here does. */
    this.press=0;
    /** Share of the fog that is swept out every second, on top of its own life: for the first moments of a drop. */
    this.sweep=0;
    /** Contrast of the strands in old and in fresh fog. How much dense fog hands light on to its surroundings. */
    this.strands=[.85,1.1];this.handOn=.12;
    /** How much a wall of fog is held back in brightness, 0 not at all. */
    this.pale=.35;
    /** How often the inside of a beam is looked at along one ray, 1 to 3. */
    this.looks=3;
    /** Share of the light of the room's own lamps that the fog of the machine throws back, against 1 for its haze. Low keeps the room dark behind the beams. */
    this.ambient=.25;
    /** How wide lamps and glowing lines glow in thick fog, 0 to 1. The thicker the fog in front of them, the more. */
    this.halo=.8;
    /** Contrast of the small curls inside beams. */
    this.wisps=4;
    /** How many repeats of the curls fit into a metre. */
    this.curls=.45;
    /** Fog of the machine stays thin up to the first distance and is all there from the second: people in the first row stand in front of it. */
    this.front=[2.2,4.6];
    /** Part of the picture without fog in front of it, uv from the lower left, up to so many metres, and by how much. */
    this.window=new Vector4(-2,-2,-1,-1);this.windowTo=5;this.windowBy=.95;
    /** Height in the picture, uv from below, under which everything is closer than the fog begins, such as a desk. Nothing is worked out there. */
    this.below=0;
    /** true: the machine stands still and what is left drains away within DRAIN seconds. After that only the even haze is worked out. */
    this.rest=false;this._rested=0;
    const flow=()=>new Stack('Salt fog flow',FOG_FLOW),press=()=>new Stack('Salt fog pressure',[FX,FD,LEVELS_4],{count:LEVELS_4}),cloud=()=>new Stack('Salt fog',FOG_CLOUD,{format:RedFormat});
    this._flow=[flow(),flow()];this._press=[press(),press()];this._born=press();this._cloud=[cloud(),cloud(),cloud()];
    this._eddies=new Stack('Salt fog eddies',[48,48,48],{type:UnsignedByteType,wrap:RepeatWrapping,mips:true});
    this._view=new Stack('Salt fog view',[...FOG_VIEW,L],{flat:true,count:L/2});
    this._shade=new Stack('Salt fog shade',[LAMPS,TILE,8],{format:RedFormat});this._glow=[0,1,2].map(()=>new Stack('Salt fog glow',FOG_FLOW));
    this._halo=[0,1].map(()=>new Stack('Salt fog halo',[80,50,K],{count:K}));
    const vec=()=>new Vector4(),U=this._u;
    Object.assign(this.uniforms,{saltFogReach:u(null)});this.uniforms.saltHazeMap.value=this.map.texture;
    this.uniforms.saltFogReach.value={x:1/reach[0],y:L/Math.log2(reach[1]/reach[0]),z:0,w:0};
    this.glsl=STAGE_FOG_GLSL;this.airGlsl=FOG_AIR_GLSL;this.startGlsl=FOG_START_GLSL;
    Object.assign(U,{fogFrom:u(new Vector3()),fogSize:u(new Vector3(1,1,1)),fogShut0:u(new Vector3()),fogShut1:u(new Vector3()),fogCell:u(new Vector3()),fogStep:u(STEP),fogBase:u(0),
      fogFlow:u(null),fogPress:u(null),fogBorn:u(this._born.texture),fogKeep:u(1),fogCloud:u(null),fogNext:u(null),fogEddies:u(this._eddies.texture),fogNoise:u(this.noise),fogView:u(this._view.texture),fogShade:u(this._shade.texture),fogGlow:u(null),
      fogNozzleCount:u(0),fogNozzleAt:u(list(MAX_NOZZLES,vec)),fogNozzleWay:u(list(MAX_NOZZLES,vec)),fogNozzleGive:u(list(MAX_NOZZLES,vec)),
      fogAir:u(vec()),fogWind:u(new Vector3()),fogSwim:u(new Vector3()),fogCrowd:u(vec()),fogPeople:u(vec()),fogGust:u(vec()),fogLife:u(vec()),
      fogAgo:u({x:0,y:0}),fogBeat:u({x:0,y:0}),fogFront:u({x:2.2,y:4.6}),fogOn:u(0),fogWide:u(.2),fogGlowBy:u(.12),fogPale:u(.35),fogAmbient:u(.25),fogHaloFrom:u(null),fogHalo:u(this._halo[1].texture),fogHaloBy:u(.8),fogRing:u(new Vector3()),fogFine:u(vec()),fogWisp:u(vec()),fogGrain:u(vec()),fogClear:u(this.window),fogEdge:u(vec()),fogSkip:u({x:0,y:0}),fogEnd:u(this.reach[1]),fogLooks:u(3),
      fogMid:u(list(L,vec)),fogLow:u(list(L,vec)),fogHigh:u(list(L,vec)),fogLayer:u(list(L,vec))});
    const at=i=>reach[0]*(reach[1]/reach[0])**(i/(4*L));
    for(let k=0;k<L;k++){
      const e=[0,1,2,3,4].map(i=>at(4*k+i));
      U.fogLow.value[k].set(...e.slice(0,4));U.fogHigh.value[k].set(...e.slice(1));U.fogMid.value[k].set(...[0,1,2,3].map(i=>Math.sqrt(e[i]*e[i+1])));
      U.fogLayer.value[k].set(e[0],e[4],Math.sqrt(e[0]*e[4]),0)
    }
    this._places();
    const quad=(name,fragmentShader)=>new FullScreenQuad(new ShaderMaterial({name,glslVersion:GLSL3,vertexShader,fragmentShader,uniforms:U,depthTest:false,depthWrite:false,blending:NoBlending,toneMapped:false}));
    for(const q of [this._add,this._beam]){q.material.dispose();q.dispose()}
    this._add=quad('Salt fog lamps',LAYERS);this._beam=quad('Salt fog light',MARCH);
    this._do={eddies:quad('Salt fog eddies',EDDIES),stir:quad('Salt fog stir',STIR),born:quad('Salt fog sources',SOURCES),relax:quad('Salt fog pressure',RELAX),settle:quad('Salt fog settle',SETTLE),
      carry:quad('Salt fog carry',CARRY),view:quad('Salt fog view',VIEW),shade:quad('Salt fog shade',SHADE),kindle:quad('Salt fog kindle',KINDLE),spread:quad('Salt fog spread',SPREAD),halo:quad('Salt fog halo',HALO)};
    this.setRoom(room)
  }
  /** Another room: box, nozzles, draught, floor. The air is clear and at rest afterwards. */
  setRoom(room){
    room??={nozzles:[]};const r=this.room={...ROOM_DEFAULTS,...room,open:{...ROOM_DEFAULTS.open,...room.open},floor:{...ROOM_DEFAULTS.floor,...room.floor}},U=this._u,o=r.open,f=r.floor;
    if(![...r.from,...r.size,...r.wind,...r.life].every(Number.isFinite)||r.size.some(v=>!(v>0))||r.life.some(v=>!(v>0)))throw RangeError('Bad room for the fog');
    if(r.nozzles.length>MAX_NOZZLES||r.nozzles.some(n=>![...n.at,...n.way].every(Number.isFinite)))throw RangeError('Bad nozzles');
    U.fogFrom.value.set(...r.from);U.fogSize.value.set(...r.size);U.fogCell.value.set(r.size[0]/FX,r.size[1]/FD,r.size[2]/FH);
    U.fogShut0.value.set(o.left?0:1,o.near?0:1,1);U.fogShut1.value.set(o.right?0:1,o.far?0:1,o.up?0:1);
    U.fogAir.value.set(r.lift,r.sink,r.cool,r.yields);U.fogWind.value.set(...r.wind);U.fogPeople.value.set(f.heads,f.drag,f.warmth,r.swirl);
    U.fogCrowd.value.set(f.x[0],f.x[1],f.away[0],f.away[1]);
    return this.clear()
  }
  /** Clear air at rest. */
  clear(){this._fresh=true;this._i=this._at=0;this._idle=1e9;this._gust=0;this._beat=0;this._last=null;this.press=0;this.sweep=0;this._rested=this.rest?DRAIN:0;return this}
  setHaze(o){super.setHaze(o);if(this._do)this._places();return this}
  get air(){const {fogCloud,fogNext,fogFrom,fogSize,fogAgo,fogOn}=this._u;return {...super.air,fogCloud,fogNext,fogFrom,fogSize,fogAgo,fogOn}}
  _places(){
    // Where the middle of each layer lies among the five baked slices.
    const d=this.distances,mid=d.map((v,i)=>.5*(v+(i?d[i-1]:0)));
    for(const l of this._u.fogLayer.value){
      let i=0;while(i<K-1&&l.z>mid[i+1])i++;
      const k=i===K-1?K-1:i+Math.min(1,Math.max(0,(l.z-mid[i])/(mid[i+1]-mid[i])));l.w=(k+.5)/K
    }
  }
  /** One push of air over the floor, as from the first kick after silence. */
  gust(strength=1){this._gust=sane(strength,0,3);return this}
  /** True while there is fog of the machine in the room. */
  get alive(){return this._idle<4*Math.max(...this.room.life)}

  /* ---- the flow */

  _begin(){
    const U=this._u,r=this.room,press=this.rest?0:sane(this.press,0,1),t=this._clock=(this._clock??0)+STEP;
    U.fogNozzleCount.value=press>0?r.nozzles.length:0;
    r.nozzles.forEach((n,i)=>{
      // A machine spits: the pressure is never quite even.
      const l=Math.hypot(...n.way)||1,speed=sane(n.speed,.1,8)*(.55+.45*press)*(1+.12*Math.sin(t*5.1+i)+.08*Math.sin(t*11.7)),wag=.07*Math.sin(t*1.3+2*i);
      U.fogNozzleAt.value[i].set(...n.at,sane(n.radius,.02,1,.12));U.fogNozzleWay.value[i].set(n.way[0]/l+wag,n.way[1]/l,n.way[2]/l+.5*wag,speed);
      U.fogNozzleGive.value[i].set(press,sane(n.output,0,60)*(1+.2*Math.sin(t*3.7+1)),speed*STEP,0)
    });
    const g=r.gust,k=this._gust;this._gust=0;U.fogGust.value.set(g[0],g[1],g[2],k);
    U.fogLife.value.set(r.life[0],r.life[1],r.corners,Math.max(sane(this.sweep,0,2),this.rest?.7:0));
    const s=t*.013;U.fogSwim.value.set(s%1,(s*.61)%1,(s*.37)%1)
  }
  _pass(renderer,quad,into,part=0){this._u.fogBase.value=into.count*part;into.bind(renderer,part);quad.render(renderer)}
  _whole(renderer,quad,into){for(let p=0;p<into.carriers.length;p++)this._pass(renderer,quad,into,p)}
  // The work of one step in helpings of about equal weight, so that no frame carries more than another.
  _work(renderer,i){
    const U=this._u,D=this._do,F=this._flow,P=this._press,C=this._cloud;
    // While a step is under way the picture reads flow 0, clouds 0 and 1. Cloud 1 is what the step begins with.
    if(i>1){U.fogFlow.value=F[1].texture;U.fogCloud.value=C[1].texture;return this._pass(renderer,D.carry,C[2],i-2)}
    if(i===0){
      this._begin();U.fogFlow.value=F[0].texture;U.fogCloud.value=C[1].texture;this._whole(renderer,D.stir,F[1]);
      U.fogFlow.value=F[1].texture;this._whole(renderer,D.born,this._born)
    }
    for(let n=0;n<ROUNDS[i];n++){U.fogKeep.value=i+n?1:.8;U.fogPress.value=P[0].texture;this._whole(renderer,D.relax,P[1]);P.reverse()}
    if(i===1){
      // The settled flow goes where the spare one is: the picture still needs flow 0.
      U.fogFlow.value=F[1].texture;U.fogPress.value=P[0].texture;
      this._whole(renderer,D.settle,this._spare??=new Stack('Salt fog flow',FOG_FLOW));[F[1],this._spare]=[this._spare,F[1]]
    }
  }
  _flowOn(renderer,dt){
    if(this._fresh)this._wipe(renderer);
    if(this.rest){
      // Once drained the room is as empty as on the first day, so that a later start finds no old fog.
      if(this._rested>=DRAIN){if(this._u.fogOn.value>0){this._wipe(renderer);this._i=0;this._at=0;this._idle=1e9}this._gust=0;this._u.fogOn.value=0;return}
      this._rested+=dt
    }else this._rested=0;
    const press=this.rest?0:sane(this.press,0,1),wants=press>0||this._gust>0;
    this._idle=press>0?0:this._idle+dt;
    if(!wants&&!this.alive){this._u.fogOn.value=0;return}
    this._at+=Math.min(dt,.9*STEP);
    if(this._i<HELPINGS)this._work(renderer,this._i++);
    if(this._at>=STEP){for(;this._i<HELPINGS;)this._work(renderer,this._i++);this._at-=STEP;this._i=0;this._flow.reverse();this._cloud.push(this._cloud.shift())}
    this._u.fogOn.value=1
  }
  _wipe(renderer){
    const colour=renderer.getClearColor(this._colour??=new Color()).clone(),alpha=renderer.getClearAlpha();
    renderer.setClearColor(0,0);
    for(const s of [...this._flow,...this._press,this._born,...this._cloud,...this._glow])for(let p=0;p<s.carriers.length;p++){s.bind(renderer,p);renderer.clear(true,false,false)}
    renderer.setClearColor(colour,alpha);this._fresh=false
  }
  _makeEddies(renderer){
    this._whole(renderer,this._do.eddies,this._eddies);
    const gl=renderer.getContext(),t=renderer.properties.get(this._eddies.texture).__webglTexture;
    renderer.state?.bindTexture(gl.TEXTURE_3D,t);gl.generateMipmap?.(gl.TEXTURE_3D);renderer.state?.unbindTexture?.();this._eddied=t
  }

  /* ---- the picture */

  render(renderer,time=0){
    const U=this._u,D=this._do,air=Math.max(0,this.scattering),g=this.forward,w=this.weights,before=renderer.getRenderTarget();let n=0;
    const now=sane(time,-1e9,1e9),dt=this._last===null||this._last===undefined?0:sane(now-this._last,0,.1);this._last=now;
    U.saltHazeAir.value.set(sane(air,1e-5,1),g,this.billows*1.6,(1-g*g)/4);U.saltHazeGain.value.set(this.beams,this.rays);
    const k=.115;U.saltHazeDrift.value.set((-this.drift.x*now*k)%1,(-this.drift.y*now*.17)%1,(-this.drift.z*now*k)%1);
    // The air of every layer thickens by itself from begin on. Baked slices that were made thinner in front must not lose it twice.
    const share=this._begins(true),begin=this.uniforms.saltHazeNear.value.x,R=this.uniforms.saltFogReach.value,at=begin*R.x>1?Math.log2(begin*R.x)*R.y:0;R.z=at;R.w=at>0?Math.floor(at)+1:0;
    for(let i=0;i<this.groups.length&&n<MAX_SCATTER;i++){
      const r=w[3*i],s=w[3*i+1],b=w[3*i+2];if(!(r+s+b>1e-5))continue;
      U.saltScatterUse.value[n].set(r,s,b,i*K);for(let k=0;k<K;k++)U.saltScatterScale.value[n*K+k]=this.groups[i].scale[k]/(this.beginBaked?1:Math.max(.25,share[k]));n++
    }
    U.saltScatterCount.value=n;U.saltHazeSumOn.value=n?1:0;this._starts();this._mist();
    try{
      if(this._eddied===undefined||this._eddied!==renderer.properties.get(this._eddies.texture).__webglTexture)this._makeEddies(renderer);
      this._flowOn(renderer,dt);const on=U.fogOn.value>0;
      U.fogFlow.value=this._flow[0].texture;U.fogCloud.value=this._cloud[0].texture;U.fogNext.value=this._cloud[1].texture;U.fogAgo.value.x=this._at;U.fogAgo.value.y=this._at/STEP;
      const lives=4.5,turn=(((now/lives)%1)+1)%1;U.fogBeat.value.x=turn;U.fogBeat.value.y=(turn+.5)%1;U.fogGrain.value.set(this.strands[0],this.strands[1],.42,lives);
      U.fogEdge.value.set(this.windowTo,begin||this.reach[0]*1.05,begin?begin+Math.max(.01,sane(this.rise,0,this.reach[1])):this.reach[0]*1.9,sane(this.windowBy,0,1));U.fogSkip.value.x=sane(this.below,0,1);if((U.fogSkip.value.y=this.windowBy>=.95&&this.windowTo>=this.reach[1]?1:0))U.fogEdge.value.w=1;U.fogGlowBy.value=this.handOn;U.fogPale.value=sane(this.pale,0,9);U.fogLooks.value=Math.round(sane(this.looks,1,3,3));U.fogFront.value.x=this.front[0];U.fogFront.value.y=this.front[1];
      U.fogAmbient.value=sane(this.ambient,0,2);U.fogWisp.value.set(sane(on?this.wisps:this.billows,0,4),.47,0,0);U.fogFine.value.set((now*.055)%1,(-now*.03)%1,(-now*.05)%1,this.curls);
      // Fog drifts slowly, so near and far layers take turns, and so do shadows and glow. Beams are worked out anew in every frame.
      const beat=this._beat++,all=beat===0||on!==this._was;this._was=on;
      if(all||beat%2===0)this._pass(renderer,D.view,this._view,0);if(all||beat%2===1)this._pass(renderer,D.view,this._view,1);
      if(on){
        // Lamps look at the later of the two states: a quarter of a second is not to be seen in a shadow.
        const G=this._glow;U.fogCloud.value=this._cloud[1].texture;
        if(all||beat%2===0)this._pass(renderer,D.shade,this._shade);
        if(all||beat%4===1)this._whole(renderer,D.kindle,G[0]);
        if(all||beat%4===2){U.fogWide.value=.22;U.fogGlow.value=G[0].texture;this._whole(renderer,D.spread,G[1])}
        if(all||beat%4===3){U.fogWide.value=.45;U.fogGlow.value=G[1].texture;this._whole(renderer,D.spread,G[2])}
        U.fogGlow.value=G[2].texture
      }
      if(n){this.sum.bind(renderer);this._add.render(renderer);if(on)this._halos(renderer)}
      U.fogHaloBy.value=sane(this.halo,0,1);this.map.bind(renderer);this._beam.render(renderer);U.fogCloud.value=this._cloud[0].texture
    }finally{renderer.setRenderTarget(before)}
    return this
  }
  _halos(renderer){
    const U=this._u,H=this._halo;
    U.fogHaloFrom.value=this.sum.texture;U.fogRing.value.set(.016,.0256,0);this._pass(renderer,this._do.halo,H[0]);
    U.fogHaloFrom.value=H[0].texture;U.fogRing.value.set(.042,.067,.5);this._pass(renderer,this._do.halo,H[1])
  }
  /** Draws every pass once, so that nothing is compiled when the button is pressed for the first time. */
  warm(renderer){
    const before=renderer.getRenderTarget(),press=this.press;
    try{
      this._makeEddies(renderer);this._wipe(renderer);this.press=1;for(let i=0;i<HELPINGS;i++)this._work(renderer,i);
      const U=this._u;U.fogOn.value=1;U.fogFlow.value=this._flow[0].texture;U.fogCloud.value=U.fogNext.value=this._cloud[0].texture;
      this._whole(renderer,this._do.view,this._view);this._whole(renderer,this._do.shade,this._shade);
      this._whole(renderer,this._do.kindle,this._glow[0]);U.fogGlow.value=this._glow[0].texture;this._whole(renderer,this._do.spread,this._glow[2]);U.fogGlow.value=this._glow[2].texture;
      this.sum.bind(renderer);this._add.render(renderer);this._halos(renderer);this.map.bind(renderer);this._beam.render(renderer)
    }finally{renderer.setRenderTarget(before);this.clear();this.press=press}
    return this
  }
  get passes(){return [this._add,this._beam,...Object.values(this._do??{})]}
  get bytes(){
    const all=[this.map,...this._flow,...this._press,this._born,...this._cloud,this._eddies,this._view,this._shade,...this._glow,...this._halo];
    return all.reduce((s,t)=>s+t.bytes,this._spare?.bytes??0)+this.sum.width*this.sum.height*K*4
  }
  dispose(){
    for(const s of [...this._flow,...this._press,this._born,...this._cloud,this._eddies,this._view,this._shade,...this._glow,...this._halo,this._spare])s?.dispose();
    super.dispose()
  }
}
