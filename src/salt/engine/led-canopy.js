import {
  AdditiveBlending,BufferAttribute,BufferGeometry,ClampToEdgeWrapping,DataTexture,DoubleSide,FloatType,GLSL3,HalfFloatType,LinearFilter,Mesh,NearestFilter,NoBlending,
  OrthographicCamera,PerspectiveCamera,RGBAFormat,ShaderMaterial,Vector2,Vector3,Vector4,WebGLRenderTarget
} from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {LED_EFFECTS,LED_KIT} from './led-effects.js';

/**
 * A strip of single light points, for example an LED ceiling that folds down into a wall. Every point has its own colour and
 * brightness and is worked out on the graphics card: one small picture with a texel per point. Two patterns can run at once
 * and flow into each other, touches of the player lay on top, and an afterglow keeps every point from jumping.
 */
export const MAX_TOUCHES=24;
export const LED_WAYS=Object.freeze(['fade','sweep','return','melt','centre']);
const u=value=>({value}),clamp=v=>Math.min(1,Math.max(0,v)),need=(ok,what)=>{if(!ok)throw RangeError(what)};
const vertexShader='out vec2 vUV;void main(){vUV=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const HEAD=`
precision highp float;
in vec2 vUV;
out vec4 light;
uniform vec2 count,size,pitch,focus;
uniform float foldRow,S,B,kick,bass,hat,tune,tone,build,D,seed;
uniform vec3 inks[4];
uniform float amount,contrast,zones;
vec2 metres(vec2 uv){vec2 c=floor(uv*count);return vec2((c.x+.5)*pitch.x-size.x,c.y<foldRow?(c.y+.5)*pitch.y:-(c.y-foldRow+.5)*pitch.x);}
`;
/** The whole fragment text of one pattern, also for tests. */
export const ledEffectGlsl=body=>`${HEAD}${LED_KIT}
vec3 led(vec2 p){${body}}
// Black between the lights: a faint glow sinks to nothing, and wide dark patches drift over the strip. A bright crest still shows as it runs through one.
vec3 deep(vec3 c,vec2 p){
  float v=max(c.r,max(c.g,c.b));
  c*=mix(1.,smoothstep(.08,.58,v),contrast);
  float q=fb(vec2(p.x*.55+3.,p.y*.34-B*.045),B*.035);
  return c*mix(1.,max(.02+.98*smoothstep(.45,.62,q),.5*smoothstep(.6,1.,v)),zones);
}
void main(){vec2 p=metres(vUV);light=vec4(deep(clamp(led(p),0.,4.),p),1.);}`;

export const LED_GLOW_GLSL=`${HEAD}
uniform sampler2D fromMap,toMap,lastMap;
uniform float flow,way,glowUp,glowDown,redUp,level;
uniform vec4 touch[${MAX_TOUCHES}],touchInk[${MAX_TOUCHES}];
uniform int touches;
float order(vec2 p){
  float y=clamp(p.y/size.y,0.,1.),n=.5+.25*(sin(p.x*3.1+p.y*1.7)+sin(p.y*2.9-p.x*4.3+1.3));
  if(way<.5)return .5;
  if(way<1.5)return y*.88+n*.12;
  if(way<2.5)return (1.-y)*.88+n*.12;
  if(way<3.5)return n;
  return clamp(length(vec2(p.x*.5,p.y-focus.y))/size.y*1.1,0.,1.)*.9+n*.1;
}
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy);
  vec2 p=metres(vUV);
  float soft=way<.5?1.:.34,m=way<.5?smoothstep(0.,1.,flow):smoothstep(0.,1.,(flow*(1.+soft)-order(p))/soft);
  vec3 c=mix(texelFetch(fromMap,at,0).rgb,texelFetch(toMap,at,0).rgb,m)*level;
  // A touch: x where it starts, y age in beats, z strength, w kind. 0 a point that runs away over the ceiling, 1 a wave as wide as the strip, 2 a ring.
  for(int i=0;i<touches;i++){
    vec4 t=touch[i];
    vec4 k=touchInk[i];
    float v=0.;
    if(t.w<.5){
      float y=.4+t.y*k.w,d=y-p.y,w=.11+.03*max(d,0.);
      float x=(p.x-t.x)/w;
      v=exp(-x*x)*(d>0.?exp(-d/.42):exp(d*7.))+exp(-dot(p-vec2(t.x,.5),p-vec2(t.x,.5))*7.)*exp(-t.y*3.);
    }else if(t.w<1.5){
      float d=t.y*k.w-.2-.25*p.x*p.x-p.y;
      v=d>0.?exp(-d/.38):exp(-d*d*9.);
    }else{
      float r=length(p-vec2(t.x,focus.y)),e=r-t.y*k.w;
      v=exp(-e*e/(.05+.03*t.y));
    }
    c+=k.rgb*(v*t.z);
  }
  // Afterglow: quick to rise, slow to fall, each colour for itself.
  // Deep red never jumps, it swells: red flashes are the ones that hurt.
  vec3 last=texelFetch(lastMap,at,0).rgb;
  float up=mix(glowUp,redUp,smoothstep(.70,.84,c.r/max(c.r+c.g+c.b,1.e-4)));
  light=vec4(mix(last,c,vec3(c.r>last.r?up:glowDown,c.g>last.g?up:glowDown,c.b>last.b?up:glowDown)),1.);
}`;
const target=(w,h,name,type=HalfFloatType,filter=NearestFilter)=>{const t=new WebGLRenderTarget(w,h,{type,format:RGBAFormat,depthBuffer:false,stencilBuffer:false,generateMipmaps:false,minFilter:filter,magFilter:filter,wrapS:ClampToEdgeWrapping,wrapT:ClampToEdgeWrapping});t.texture.name=name;return t};

/** Compiles for a linear target, as the picture is drawn later. For the screen three.js would build another program and the first frame would wait for it. */
const compile=(renderer,object,camera,into)=>{
  if(!renderer.compileAsync)return null;
  const before=renderer.getRenderTarget();renderer.setRenderTarget(into);
  try{return renderer.compileAsync(object,camera).catch(()=>{})}finally{renderer.setRenderTarget(before)}
};

export class LedCanopy{
  /**
   * @param columns,rows  points across and along. Rows from `fold` on hang down behind the near end, first the uppermost
   * @param pitch         metres between two points, across and along
   * @param fields        {columns:[edges],rows:[edges]} borders of the lamp groups that light the room, in points
   */
  constructor({columns=15,rows=85,fold=79,pitch=[.2,.152],fields=null,effects=LED_EFFECTS,focus=[0,2.8],seed=1}={}){
    need(Number.isInteger(columns)&&Number.isInteger(rows)&&columns>0&&rows>0&&columns*rows<=65536,'Bad number of points');
    need(fold>0&&fold<=rows&&pitch[0]>0&&pitch[1]>0,'Bad fold or pitch');
    Object.assign(this,{columns,rows,fold,effects});
    /** Seconds until a point has followed by two thirds, brighter and darker. */
    this.rise=.028;this.fall=.16;
    /** The same for deep red getting brighter. */
    this.redRise=.34;
    /** Overall level of the patterns, not of the touches. */
    this.level=1;
    /** Black between the lights, 0 to 1: how far a faint glow sinks to nothing, and how dark the patches are that drift over the strip. Patterns of the families 'build' and 'dark' stay as they are. */
    this.contrast=0;this.zones=0;
    this.name='dark';this.next=null;this.flow=0;this.way='sweep';this.time=0;this.beat=0;this._over=1;this._touches=[];
    this._maps=[0,1].map(i=>target(columns,rows,`Salt LED pattern ${i}`));this._glow=[0,1].map(i=>target(columns,rows,`Salt LED glow ${i}`,HalfFloatType,LinearFilter));this._quads=new Map();
    this.uniforms={count:u(new Vector2(columns,rows)),size:u(new Vector2(columns*pitch[0]/2,fold*pitch[1])),pitch:u(new Vector2(...pitch)),focus:u(new Vector2(...focus)),foldRow:u(fold),
      S:u(0),B:u(0),kick:u(0),bass:u(0),hat:u(0),tune:u(0),tone:u(.5),build:u(0),D:u(99),seed:u(seed),inks:u([new Vector3(1,.10,.03),new Vector3(1,.45,.08),new Vector3(.04,.30,1),new Vector3(.5,.05,.7)])};
    this._deep={contrast:u(0),zones:u(0)};this._flat={contrast:u(0),zones:u(0)};
    this._mix={...this.uniforms,amount:u(1),...this._flat,fromMap:u(this._maps[0].texture),toMap:u(this._maps[1].texture),lastMap:u(null),flow:u(0),way:u(1),glowUp:u(1),glowDown:u(1),redUp:u(1),level:u(1),
      touches:u(0),touch:u(Array.from({length:MAX_TOUCHES},()=>new Vector4())),touchInk:u(Array.from({length:MAX_TOUCHES},()=>new Vector4()))};
    this._glowQuad=new FullScreenQuad(new ShaderMaterial({name:'Salt LED glow',glslVersion:GLSL3,vertexShader,fragmentShader:LED_GLOW_GLSL,uniforms:this._mix,depthTest:false,depthWrite:false,blending:NoBlending,toneMapped:false}));
    if(fields)this._makeFields(fields)
  }
  /** The light of every point, linear, row 0 at the near end. */
  get texture(){return this._glow[0].texture}
  _makeFields({columns:cx,rows:cy}){
    const ok=(e,n)=>e.length>1&&e[0]===0&&e.at(-1)===n&&e.every((v,i)=>!i||v>e[i-1]);need(ok(cx,this.columns)&&ok(cy,this.rows),'Bad fields');
    const w=cx.length-1,h=cy.length-1,data=new Float32Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set([cx[x],cy[y],cx[x+1],cy[y+1]],4*(y*w+x));
    const edges=new DataTexture(data,w,h,RGBAFormat,FloatType);edges.needsUpdate=true;this.fieldColumns=w;this.fieldRows=h;this._edges=edges;this._field=target(w,h,'Salt LED fields',FloatType);
    /** Mean colour of every field, three numbers each, row by row. A frame or two behind the picture. */
    this.fields=new Float32Array(w*h*3);this._raw=new Float32Array(w*h*4);this._busy=false;
    this._fieldQuad=new FullScreenQuad(new ShaderMaterial({name:'Salt LED fields',glslVersion:GLSL3,vertexShader,uniforms:{map:u(null),edges:u(edges)},depthTest:false,depthWrite:false,blending:NoBlending,toneMapped:false,fragmentShader:`
precision highp float;
out vec4 light;
uniform sampler2D map,edges;
void main(){
  vec4 b=texelFetch(edges,ivec2(gl_FragCoord.xy),0);
  vec3 s=vec3(0.);
  float n=0.;
  for(float y=b.y;y<b.w;y++)for(float x=b.x;x<b.z;x++){s+=texelFetch(map,ivec2(int(x),int(y)),0).rgb;n+=1.;}
  light=vec4(s/max(n,1.),1.);
}`}))
  }
  _quad(name){
    let q=this._quads.get(name);
    if(!q){
      const e=this.effects[name];need(e,`Unknown pattern ${name}`);
      const amount=u(1);q=new FullScreenQuad(new ShaderMaterial({name:`Salt LED ${name}`,glslVersion:GLSL3,vertexShader,fragmentShader:ledEffectGlsl(e.body),uniforms:{...this.uniforms,...(['build','dark'].includes(e.family)?this._flat:this._deep),amount},depthTest:false,depthWrite:false,blending:NoBlending,toneMapped:false}));
      q.amount=amount;this._quads.set(name,q)
    }
    return q
  }
  /** Compiles patterns ahead of time, without holding up the picture: `together` at once, the next one starts when one is done. */
  async prepare(renderer,names=Object.keys(this.effects),{together=8}={}){
    this._camera??=new OrthographicCamera(-1,1,1,-1,0,1);need(together>=1,'Bad number at once');
    const jobs=[...[...new Set(names)].map(n=>this._quad(n)),this._glowQuad,this._fieldQuad].filter(Boolean);let next=0;
    const lane=async()=>{while(next<jobs.length)await compile(renderer,jobs[next++]._mesh,this._camera,this._maps[0])};
    await Promise.all(Array.from({length:Math.min(together,jobs.length)},lane));
    return this
  }
  /** Lets another pattern flow in. `over` in beats, 0 at once. `way`: fade, sweep (from the near end), return, melt or centre. */
  play(name,{over=8,way='sweep',amount=1}={}){
    need(this.effects[name],`Unknown pattern ${name}`);need(LED_WAYS.includes(way)&&over>=0,'Bad way or time');
    if(this.next&&this.flow>=.5){this.name=this.next;this._quad(this.name)}
    this._quad(name).amount.value=amount;if(name===this.name&&!this.next)return this;
    if(!over){this.name=name;this.next=null;this.flow=0;return this}
    this.next=name;this.flow=0;this.way=way;this._over=over;return this
  }
  /** Turns the free dial of a pattern. */
  dial(name,amount){this._quad(name).amount.value=amount;return this}
  /** Four colours, linear, each [r,g,b]. The patterns walk through them in this order and back to the first. */
  colours(list){need(list.length===4,'Four colours');list.forEach((c,i)=>this.uniforms.inks.value[i].set(...c));return this}
  /** A key, a word or a finished line. `x` -1 to 1 across. kind: 'point' runs away, 'wave' is as wide as the strip, 'ring' grows from the focus. */
  touch(x=0,{strength=1,colour=[1,.92,.8],kind='point',speed=2.6}={}){
    const k=['point','wave','ring'].indexOf(kind);need(k>=0,'Bad kind');if(this._touches.length>=MAX_TOUCHES)this._touches.shift();
    this._touches.push({x:Math.min(1,Math.max(-1,x))*this.uniforms.size.value.x*.93,age:0,strength,colour,kind:k,speed});return this
  }
  /**
   * One step. Levels 0 to 1: kick, bass, hat, tune (melody), tone (its pitch), build (rise before the drop). drop: seconds since it.
   * Draws three or four pictures of one texel per point, so the cost hardly shows.
   */
  update(renderer,{delta=0,beat=this.beat,...levels}={}){
    const U=this.uniforms,steps=Math.max(0,beat-this.beat);this._deep.contrast.value=clamp(this.contrast);this._deep.zones.value=clamp(this.zones);this.time+=delta;this.beat=beat;U.S.value=this.time;U.B.value=beat;
    for(const k of ['kick','bass','hat','tune','tone','build'])if(levels[k]!==undefined)U[k].value=clamp(levels[k]);
    if(levels.drop!==undefined)U.D.value=Math.max(0,levels.drop);
    if(this.next){this.flow=Math.min(1,this.flow+steps/this._over);if(this.flow>=1){this.name=this.next;this.next=null;this.flow=0}}
    const M=this._mix,far=U.size.value.y+6;
    this._touches=this._touches.filter(t=>(t.age+=steps)*t.speed<far);
    this._touches.forEach((t,i)=>{M.touch.value[i].set(t.x,t.age,t.strength*Math.max(0,1-t.age*t.speed/far),t.kind);M.touchInk.value[i].set(...t.colour,t.speed)});M.touches.value=this._touches.length;
    M.flow.value=this.next?this.flow:0;M.way.value=LED_WAYS.indexOf(this.way);M.level.value=this.level;
    for(const[k,s]of[['glowUp',this.rise],['glowDown',this.fall],['redUp',this.redRise]])M[k].value=delta>0?1-Math.exp(-delta/Math.max(1e-4,s)):1;
    const before=renderer.getRenderTarget(),auto=renderer.autoClear;renderer.autoClear=false;
    try{
      renderer.setRenderTarget(this._maps[0]);this._quad(this.name).render(renderer);
      if(this.next){renderer.setRenderTarget(this._maps[1]);this._quad(this.next).render(renderer)}
      M.lastMap.value=this._glow[0].texture;renderer.setRenderTarget(this._glow[1]);this._glowQuad.render(renderer);this._glow.reverse();
      if(this._field){this._fieldQuad.material.uniforms.map.value=this._glow[0].texture;renderer.setRenderTarget(this._field);this._fieldQuad.render(renderer)}
    }finally{renderer.setRenderTarget(before);renderer.autoClear=auto}
    return this
  }
  /** Fetches the mean colours of the fields without waiting for the card. Calls while one is under way do nothing. */
  async readFields(renderer){
    if(!this._field||this._busy||this._gone)return this.fields;this._busy=true;
    try{await renderer.readRenderTargetPixelsAsync(this._field,0,0,this.fieldColumns,this.fieldRows,this._raw);if(!this._gone)for(let i=0,n=this.fields.length/3;i<n;i++)for(let k=0;k<3;k++)this.fields[3*i+k]=this._raw[4*i+k]}
    finally{this._busy=false}
    return this.fields
  }
  dispose(){this._gone=true;for(const t of [...this._maps,...this._glow,this._field])t?.dispose();this._edges?.dispose();for(const q of [...this._quads.values(),this._glowQuad,this._fieldQuad])if(q){q.material.dispose();q.dispose()}this._quads.clear()}
}

/**
 * GLSL of the skin: vec3 saltLeds(vec2 at,vec2 blur), light of the skin at a place counted in points (whole numbers between two
 * points), blur the size of a pixel there in metres. A hot core, a soft halo and the glow of the skin itself. The mean over the
 * cell of a point is exactly its colour, near or far, so what the eye sees and what lights the room stay one thing. ledBetween
 * below 1 takes light out of the halo and the skin only: the points stay, the space between them gets darker.
 */
export const LED_SKIN_GLSL=`
uniform sampler2D ledMap;
uniform vec2 ledCount,ledPitch;
uniform float ledFold,ledBetween;
uniform vec4 ledDot;
float ledBell(vec2 d,vec2 s){d/=s;return exp(-.5*dot(d,d))/(s.x*s.y);}
vec3 saltLeds(vec2 at,vec2 blur){
  vec2 q=clamp(at,vec2(.5),vec2(ledCount.x,ledFold)-.5);
  vec3 even=textureLod(ledMap,vec2(q.x,min(q.y,ledFold-.5))/ledCount,0.).rgb;
  float far=max(smoothstep(.34,.62,blur.x/ledPitch.x),smoothstep(.34,.62,blur.y/ledPitch.y));
  vec3 wide=even*mix(ledDot.y,1.,ledBetween);
  if(far>=1.)return wide;
  vec2 corner=floor(at-.5),core=sqrt(ledDot.x*ledDot.x+blur*blur),halo=sqrt(ledDot.z*ledDot.z+blur*blur);
  float area=ledPitch.x*ledPitch.y/6.2831853;
  vec3 sum=even*((1.-ledDot.y-ledDot.w)*ledBetween);
  for(int k=0;k<4;k++){
    vec2 c=corner+vec2(k%2==1?1.:0.,k>1?1.:0.);
    if(c.x<0.||c.y<0.||c.x>=ledCount.x||c.y>=ledFold)continue;
    vec2 d=(at-c-.5)*ledPitch;
    sum+=texelFetch(ledMap,ivec2(c),0).rgb*(area*(ledDot.y*ledBell(d,core)+ledDot.w*ledBetween*ledBell(d,halo)));
  }
  return mix(sum,wide,far);
}
`;
/**
 * Draws the points of a canopy into a prerendered picture (RelightPlate), after the plate and before people. The sheet stands
 * where the ceiling stands, `group` is the layer of the plate that holds how much of it every pixel sees, so trusses, boards
 * of smoked glass and smooth edges are right without any depth test.
 */
export class LedSkin{
  /**
   * Leave `plate` and `group` out to prepare the skin before the room is there, and call use() when it is.
   * @param corner  place of the first point's cell corner in the scene, metres
   * @param across,along  unit vectors, along points away from the near end
   * @param core,halo     [spread in metres, share of the light]
   * @param haze          HazeField or StageFog: pales the points with distance. Only what the air leaves is asked for, never saltHaze().a alone: with
   *                      a HazeField the driver then drops its map, the sampler without a place collides with the mask, and nothing is drawn
   */
  constructor({plate=null,canopy,group=null,corner,across,along,core=[.012,.58],halo=[.032,.32],haze=null,renderOrder=-950}){
    this.canopy=canopy;this.plate=null;
    const [a,b,c]=[new Vector3(...corner),new Vector3(...across),new Vector3(...along)],P=canopy.uniforms.pitch.value,n=[canopy.columns,canopy.fold],pos=[],uv=[];
    // Cut into strips so that the part behind the eye is clipped cleanly.
    for(let k=0;k<n[1];k++)for(const[x,y]of[[0,k],[n[0],k],[n[0],k+1],[0,k],[n[0],k+1],[0,k+1]]){pos.push(...a.clone().addScaledVector(b,x*P.x).addScaledVector(c,y*P.y));uv.push(x,y)}
    const geometry=new BufferGeometry();geometry.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));geometry.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
    /** How bright the skin is on the picture against the light it gives the room. */
    this.uniforms={ledMap:u(null),ledCount:u(new Vector2(canopy.columns,canopy.rows)),ledPitch:u(P),ledFold:u(canopy.fold),ledDot:u(new Vector4(core[0],core[1],halo[0],halo[1])),ledGain:u(1),ledBetween:u(1),ledSeen:u(null),ledLayer:u(new Vector2()),ledPick:u(new Vector3(1,0,0)),ledScreen:u(new Vector2(1,1)),...(haze?.uniforms??{})};
    this.mesh=new Mesh(geometry,new ShaderMaterial({name:'Salt LED skin',glslVersion:GLSL3,uniforms:this.uniforms,transparent:true,depthTest:false,depthWrite:false,side:DoubleSide,blending:AdditiveBlending,premultipliedAlpha:true,toneMapped:false,
      vertexShader:'out vec2 vAt;void main(){vAt=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`
precision highp sampler2DArray;
in vec2 vAt;
layout(location=0) out highp vec4 pc_fragColor;
uniform sampler2DArray ledSeen;
uniform vec2 ledLayer,ledScreen;
uniform vec3 ledPick;
uniform float ledGain;
${LED_SKIN_GLSL}${haze?haze.airGlsl:''}
void main(){
  vec2 s=gl_FragCoord.xy/ledScreen;
  float seen=dot(textureLod(ledSeen,vec3(s.x,1.-s.y,ledLayer.x),0.).rgb,ledPick)*ledLayer.y;
  vec2 blur=.42*vec2(length(vec2(dFdx(vAt.x),dFdy(vAt.x))),length(vec2(dFdx(vAt.y),dFdy(vAt.y))))*ledPitch;
  vec3 c=saltLeds(vAt,blur)*(seen*ledGain);
  ${haze?'c*=saltAirLeft(s,1./gl_FragCoord.w);':''}
  pc_fragColor=vec4(c,0.);
}`}));
    this.mesh.name='Salt LED skin';this.mesh.frustumCulled=false;this.mesh.renderOrder=renderOrder;
    if(plate)this.use(plate,group)
  }
  /** Takes the mask from a plate, also after plate.setPlate(). The shader stays the same for every room. */
  use(plate,group){
    const i=typeof group==='number'?group:plate.index(group),g=plate.groups[i];need(g,`No group ${group}`);this.plate=plate;const U=this.uniforms,grey=g.kind==='grey';
    U.ledSeen.value=(grey?plate.uniforms.saltGrey:plate.uniforms.saltColoured).value;U.ledLayer.value.set(g.layer,g.scale);U.ledPick.value.set(0,0,0).setComponent(grey?g.channel:0,1);return this.update({width:plate.width,height:plate.height})
  }
  /** Compiles the shader ahead of time, without holding up the picture. Works before use(). */
  async prepare(renderer){await compile(renderer,this.mesh,new PerspectiveCamera(),this.canopy._maps[0]);return this}
  /** After canopy.update(). between: light in the space between the points, 0 to 1. Takes effect on the picture only, not on the light in the room. */
  update({gain=this.uniforms.ledGain.value,between=this.uniforms.ledBetween.value,width=this.uniforms.ledScreen.value.x,height=this.uniforms.ledScreen.value.y}={}){this.uniforms.ledMap.value=this.canopy.texture;this.uniforms.ledGain.value=gain;this.uniforms.ledBetween.value=between;this.uniforms.ledScreen.value.set(width,height);return this}
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose()}
}
