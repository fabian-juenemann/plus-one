// Places a stereo programme in front of the listener through a measured or simulated four-way response.
// The deepest octaves skip the room: mono, dry and delayed to line up with the direct sound.
// Nodes exist only for what is audible. Audio time drives every fade, so a hidden tab stays correct.
import {audioRamp} from './audio-controls.js';
const db=v=>10**(v/20);
const LINKWITZ=-10*Math.log10(2); // BiquadFilterNode reads lowpass and highpass Q in dB. Two at -3.01 dB make 24 dB per octave.
const FILTERS=new Set(['lowshelf','highshelf','peaking','lowpass','highpass','notch']);
function range(value,name,min,max){
  if(!Number.isFinite(value)||value<min||value>max)throw RangeError(`${name} must be between ${min} and ${max}`);
  return value
}
// Direct sound adds in phase between two aligned rooms, reflections do not. The exponent sits between linear and equal power.
const IN=Float32Array.from({length:65},(_,i)=>(i/64)**.75),OUT=IN.slice().reverse();

/** Scale everything after the first arrival. Overall energy stays the same, so the room size changes and the loudness does not. */
export function scaleRoom(channels,sampleRate,{split=.0065,amount=1}={}){
  range(sampleRate,'sampleRate',3000,768000);range(split,'split',0,1);range(amount,'amount',0,2);
  const n=channels[0]?.length??0,ramp=Math.max(1,Math.round(sampleRate*.0015)),at=Math.round(sampleRate*split)-(ramp>>1);
  if(!n||channels.some(c=>c.length!==n))throw TypeError('Expected channels of equal length');
  if(amount===1)return channels.map(c=>Float32Array.from(c));
  let before=0,after=0;
  const out=channels.map(c=>{
    const x=new Float32Array(n);
    for(let i=0;i<n;i++){
      const u=Math.min(1,Math.max(0,(i-at)/ramp)),v=c[i]*(1+(amount-1)*u);
      x[i]=v;before+=c[i]*c[i];after+=v*v
    }
    return x
  });
  const g=after?Math.sqrt(before/after):1;
  for(const x of out)for(let i=0;i<n;i++)x[i]*=g;
  return out
}

/** Rectifier plus soft clip: octave and fifth above the bass, in proportion to its level. */
export function bodyCurve(samples=2049){
  if(!Number.isSafeInteger(samples)||samples<3||!(samples&1))throw RangeError('Expected an odd sample count');
  const c=new Float32Array(samples),mid=samples>>1;
  for(let i=0;i<samples;i++){
    const x=(i-mid)/mid;
    c[i]=.75*Math.abs(x)+.25*Math.tanh(4*x)
  }
  return c
}

/** Fetch a room description and decode its responses at the rate of this context. */
export async function loadBinauralRoom(context,url,{fetch=globalThis.fetch,signal}={}){
  const get=async(u,kind)=>{
    const r=await fetch(u,{signal});
    if(!r.ok)throw Error(`Room request failed: ${r.status} ${u}`);
    return r[kind]()
  };
  const base=new URL(url,globalThis.document?.baseURI??globalThis.location?.href),json=await get(base.href,'json'),d=json.engine??json;
  const pcm=async file=>{
    const b=await context.decodeAudioData(await get(new URL(file,base).href,'arrayBuffer'));
    if(b.numberOfChannels!==4)throw TypeError(`Expected 4 channels: ${file}`);
    return b
  };
  const [impulse,crowd]=await Promise.all([pcm(d.impulse),d.crowd?pcm(d.crowd.impulse):null]);
  return {name:d.name??base.pathname,impulse,level:d.level??0,bass:d.bass??0,split:d.split,
    crowd:crowd&&{impulse:crowd,level:d.crowd.level??0}}
}

export class BinauralRoom{
  #slot=null;#fade=null;#pending=null;#ready=new WeakMap();#profile=null;#body=null;#plain=null;#amount=1;#built=0;#old=0;#clocks=new Map();
  constructor(context,{destination=context?.destination,crossover=110,bassDelay=.0025,amount=1,volume=1}={}){
    if(!context?.createConvolver||!destination?.context&&!destination?.connect)throw TypeError('Expected an audio context and a destination node');
    range(crossover,'crossover',40,300);range(bassDelay,'bassDelay',0,.05);
    this.#amount=range(amount,'amount',0,2);
    this.context=context;this.crossover=crossover;this.closed=false;
    const node=(value=1)=>{const g=context.createGain();g.gain.value=value;return g};
    this.input=node();this.crowd=node();
    for(const n of [this.input,this.crowd]){n.channelCount=2;n.channelCountMode='explicit'}
    this.wet=node();this.sum=node();this.output=node(volume);
    this.wet.connect(this.sum);this.sum.connect(this.output);this.output.connect(destination);
    // One channel in the first filter folds the bass to mono at half the sum.
    const low=this.low=this.#pair('lowpass'),delay=this.delay=context.createDelay(Math.max(.05,bassDelay));
    low[0].channelCount=1;low[0].channelCountMode='explicit';
    delay.delayTime.value=bassDelay;this.bass=node();
    this.input.connect(low[0]);low[1].connect(delay);delay.connect(this.bass);this.bass.connect(this.sum)
  }
  #check(){if(this.closed)throw Error('BinauralRoom disposed')}
  // A silent source marks the end of a fade on the audio clock. No wall-clock timer.
  #after(seconds,done){
    if(!seconds){done();return null}
    const c=this.context,clock=c.createConstantSource();
    clock.offset.value=0;clock.connect(this.sum);
    clock.onended=()=>this.#flush(clock);
    this.#clocks.set(clock,done);
    clock.start();clock.stop(c.currentTime+seconds+.02);
    return clock
  }
  #flush(clock){
    const done=this.#clocks.get(clock);
    if(!this.#clocks.delete(clock))return;
    clock.onended=null;try{clock.stop()}catch{/* Already over. */}
    clock.disconnect();done()
  }
  #pair(type){
    const f=[0,1].map(()=>{
      const b=this.context.createBiquadFilter();
      b.type=type;b.frequency.value=this.crossover;b.Q.value=LINKWITZ;return b
    });
    f[0].connect(f[1]);return f
  }
  #convolver(pcm,split){
    const c=this.context;
    if(!pcm?.getChannelData||pcm.numberOfChannels!==4||pcm.sampleRate!==c.sampleRate)throw TypeError('Expected a 4-channel response at the context sample rate');
    let buffer=pcm;
    if(this.#amount!==1){
      const x=scaleRoom([0,1,2,3].map(i=>pcm.getChannelData(i)),pcm.sampleRate,{split,amount:this.#amount});
      buffer=c.createBuffer(4,pcm.length,pcm.sampleRate);
      x.forEach((d,i)=>buffer.copyToChannel(d,i))
    }
    const fx=c.createConvolver();
    fx.normalize=false;fx.buffer=buffer;this.#built++;
    return fx
  }
  /** Build the filters of the next room ahead of time. Setting a response costs main-thread time. */
  prepare(room){
    this.#check();
    const old=this.#ready.get(room);
    if(old?.amount===this.#amount)return this;
    this.#ready.set(room,{amount:this.#amount,main:this.#convolver(room.impulse,room.split),
      crowd:room.crowd?this.#convolver(room.crowd.impulse,room.split):null});
    return this
  }
  #open(room){
    this.prepare(room);
    const {main,crowd}=this.#ready.get(room),gain=this.context.createGain();
    this.#ready.delete(room);
    const slot={room,main,crowd,gain,amount:this.#amount};
    if(crowd){
      const g=slot.crowdGain=this.context.createGain();g.gain.value=db((room.crowd.level??0)-(room.level??0));
      this.crowd.connect(crowd);crowd.connect(g);g.connect(gain)
    }
    this.input.connect(main);main.connect(gain);gain.connect(this.wet);
    return slot
  }
  #drop(slot){
    if(!slot)return;
    this.input.disconnect(slot.main);slot.main.disconnect();
    if(slot.crowd){this.crowd.disconnect(slot.crowd);slot.crowd.disconnect();slot.crowdGain.disconnect()}
    slot.gain.disconnect()
  }
  get room(){return this.#slot?.room??null}
  get amount(){return this.#amount}
  /** Cross-fade to a room. A request during a fade waits for it, and only the newest one is kept. */
  enter(room,{seconds=1.5}={}){
    this.#check();range(seconds,'seconds',0,30);
    if(!room?.impulse)throw TypeError('Expected a room with an impulse');
    if(this.#fade&&seconds){this.#pending={room,seconds};return this}
    this.#pending=null;
    const old=this.#slot;
    if(old?.room===room&&old.amount===this.#amount)return this;
    const t=this.context.currentTime,slot=this.#open(room),level=db(room.level??0),gain=slot.gain.gain;
    if(this.#fade)this.#flush(this.#fade);
    this.#slot=slot;
    const s=old?seconds:0;
    audioRamp(this.bass.gain,t,db(room.bass??0)*level,s);
    if(this.#plain)audioRamp(this.#plain.gain.gain,t,level,s);
    if(!s){
      gain.value=level;this.#drop(old);return this
    }
    const from=db(old.room.level??0);
    gain.value=0;gain.setValueCurveAtTime(IN.map(v=>v*level),t,s);
    old.gain.gain.cancelScheduledValues(t);old.gain.gain.setValueCurveAtTime(OUT.map(v=>v*from),t,s);
    this.#old=1+Number(!!old.crowd);
    this.#fade=this.#after(s,()=>{
      this.#fade=null;this.#old=0;this.#drop(old);
      const p=this.#pending;this.#pending=null;
      if(p&&!this.closed&&this.context.state!=='closed')this.enter(p.room,p)
    });
    return this
  }
  /** Share of reflections and tail: 0 is a pair of speakers outdoors, 1 the room as delivered, up to 2. */
  setAmount(amount,{seconds=.2}={}){
    this.#check();range(amount,'amount',0,2);
    if(amount===this.#amount)return this;
    this.#amount=amount;
    const room=this.#pending?.room??this.room;
    return room?this.enter(room,{seconds}):this
  }
  /** Replace the correction for the headphones in use. Null or an empty list removes it. */
  setProfile(filters,{preamp=0,seconds=.05}={}){
    this.#check();range(preamp,'preamp',-24,6);range(seconds,'seconds',0,5);
    const c=this.context,t=c.currentTime,old=this.#profile;
    const list=(filters??[]).map(f=>{
      if(!FILTERS.has(f.type))throw TypeError(`Unknown filter type ${f.type}`);
      const b=c.createBiquadFilter();
      b.type=f.type;b.frequency.value=range(f.frequency,'frequency',10,c.sampleRate/2);
      b.Q.value=range(f.q??.707,'q',-30,30);b.gain.value=range(f.gain??0,'gain',-15,12);return b
    });
    const gain=c.createGain();
    gain.gain.value=db(preamp);
    const chain=[...list,gain];
    chain.reduce((a,b)=>(a.connect(b),b));
    if(!old)this.sum.disconnect(this.output);
    this.sum.connect(chain[0]);gain.connect(this.output);
    this.#profile={chain,gain,count:list.length};
    if(old){
      if(seconds){
        gain.gain.value=0;audioRamp(gain.gain,t,db(preamp),seconds);audioRamp(old.gain.gain,t,0,seconds)
      }
      this.#after(seconds,()=>{this.sum.disconnect(old.chain[0]);for(const n of old.chain)n.disconnect()})
    }
    return this
  }
  /** Add harmonics of the bass between 90 and 260 Hz for small drivers. Zero removes the branch. */
  setBody(amount,{seconds=.1}={}){
    this.#check();range(amount,'amount',0,1);range(seconds,'seconds',0,5);
    const c=this.context;
    let b=this.#body;
    if(!amount&&!b)return this;
    if(!b){
      const pre=c.createGain(),shape=c.createWaveShaper(),hp=c.createBiquadFilter(),lp=c.createBiquadFilter(),gain=c.createGain();
      pre.gain.value=.5;shape.curve=bodyCurve();
      hp.type='highpass';hp.frequency.value=90;lp.type='lowpass';lp.frequency.value=260;hp.Q.value=lp.Q.value=LINKWITZ;
      gain.gain.value=0;
      b=this.#body={nodes:[pre,shape,hp,lp,gain],gain};
      b.nodes.reduce((x,y)=>(x.connect(y),y));
      this.delay.connect(pre);gain.connect(this.bass)
    }
    b.amount=amount;audioRamp(b.gain.gain,c.currentTime,2*amount,seconds);
    if(!amount){
      this.#body=null;
      this.#after(seconds,()=>{this.delay.disconnect(b.nodes[0]);for(const n of b.nodes)n.disconnect()})
    }
    return this
  }
  /** Plain stereo with the same bass path and level, to compare against. */
  setBypass(on,{seconds=.05}={}){
    this.#check();range(seconds,'seconds',0,5);
    if(typeof on!=='boolean')throw TypeError('Expected a boolean');
    if(on===!!this.#plain)return this;
    const c=this.context,t=c.currentTime,level=db(this.room?.level??0);
    if(on){
      const f=this.#pair('highpass'),delay=c.createDelay(.05),gain=c.createGain();
      delay.delayTime.value=this.delay.delayTime.value;gain.gain.value=0;
      this.input.connect(f[0]);f[1].connect(delay);delay.connect(gain);gain.connect(this.sum);
      this.#plain={nodes:[...f,delay,gain],gain};
      audioRamp(gain.gain,t,level,seconds)
    }else{
      const p=this.#plain;this.#plain=null;
      audioRamp(p.gain.gain,t,0,seconds);
      this.#after(seconds,()=>{this.input.disconnect(p.nodes[0]);for(const n of p.nodes)n.disconnect()})
    }
    audioRamp(this.wet.gain,t,on?0:1,seconds);
    return this
  }
  report(){
    const s=this.#slot,r=s?.room;
    return {room:r?.name??null,seconds:r?r.impulse.length/r.impulse.sampleRate:0,
      convolvers:(s?1+Number(!!s.crowd):0)+this.#old,built:this.#built,fading:!!this.#fade,pending:this.#pending?.room.name??null,
      amount:this.#amount,profile:this.#profile?.count??0,body:this.#body?.amount??0,bypass:!!this.#plain}
  }
  dispose(){
    if(this.closed)return;
    this.#pending=null;
    if(this.#plain)this.setBypass(false,{seconds:0});
    this.setBody(0,{seconds:0});
    this.closed=true;
    for(const clock of [...this.#clocks.keys()])this.#flush(clock);
    this.#drop(this.#slot);this.#slot=this.#fade=null;
    for(const n of [...this.low,this.delay,this.bass,...this.#profile?.chain??[],this.input,this.crowd,this.wet,this.sum,this.output])n.disconnect();
    this.#profile=null;this.#ready=new WeakMap()
  }
}
