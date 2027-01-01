/**
 * Keeps a whole picture from flashing too often. Feed it the light of a coarse grid of the picture before the picture is
 * drawn: check() says whether this frame would start a new flash too soon after the last one. The caller then holds
 * everything that is rising at the level of the last frame, and passes what is really shown to commit().
 *
 * A flash is counted as in WCAG 2.3.1: a cell climbs by `step` of full white from a dark side below .8 within `quick` seconds,
 * in at least `area` of any window a third of the picture wide and high. Growing darker is always allowed. More light within
 * `join` seconds of a start belongs to the same flash, and the gap counts from the last of it. Unless the same cells went dark in
 * between: that is a second flash, however quickly it follows, as in a strobe.
 * Plain numbers only, no renderer needed.
 */
const need=(ok,what)=>{if(!ok)throw RangeError(what)};
export class FlashGuard{
  constructor({columns=12,rows=6,gap=.36,step=.07,area=.2,quick=.42,join=.16}={}){
    need(Number.isInteger(columns)&&Number.isInteger(rows)&&columns>=3&&rows>=3&&columns*rows<=4096,'Bad grid');
    need([gap,step,area,quick,join].every(v=>Number.isFinite(v)&&v>0)&&area<=1&&step<1&&join<gap,'Bad limits');
    const n=columns*rows;Object.assign(this,{columns,rows,gap,step,area,quick,join,count:n});
    this._turn=new Float32Array(n);this._since=new Float64Array(n);this._up=new Uint8Array(n);this._rose=new Float64Array(n);this._new=new Uint8Array(n);
    this._windows=[];const w=Math.max(1,Math.round(columns/3)),h=Math.max(1,Math.round(rows/3));
    for(let y=0;y<=rows-h;y++)for(let x=0;x<=columns-w;x++)this._windows.push([x,y]);
    this._w=w;this._h=h;this._need=Math.max(1,Math.ceil(area*w*h-1e-9));this.reset()
  }
  /** Forget everything, for a cut in the dark. */
  reset(){this._first=true;this.last=this._start=-1e9;this.flashes=0;this.held=0;return this}
  /** again: only cells that rose with the present flash, fell and rise once more. */
  _look(light,time,again=false){
    const{_turn:T,_since:S,_up:U,_rose:R,_new:N}=this;let any=false;
    for(let i=0;i<this.count;i++){
      const y=light[i];N[i]=0;
      if(again&&(U[i]||R[i]<this._start))continue;
      if(U[i]?time-R[i]<.08&&time>=R[i]:y>T[i]+this.step&&T[i]<.8&&time-S[i]<=this.quick){N[i]=1;if(!U[i])any=true}
    }
    if(!any)return false;
    for(const[x0,y0]of this._windows){let k=0;for(let y=y0;y<y0+this._h;y++)for(let x=x0;x<x0+this._w;x++)k+=N[y*this.columns+x];if(k>=this._need)return true}
    return false
  }
  /** True if this light may be shown. `light` is relative luminance on the screen per cell, 0 to 1, row by row. */
  check(light,time){need(light.length>=this.count,'Too few cells');return this._first||time-this.last>=this.gap||!this._look(light,time,time-this._start<=this.join)}
  /** Tell the guard what is really shown. Returns true if a flash began with it. */
  commit(light,time){
    const{_turn:T,_since:S,_up:U,_rose:R}=this;
    if(this._first){for(let i=0;i<this.count;i++){T[i]=light[i];S[i]=time;U[i]=0;R[i]=-1e9}this._first=false;return false}
    const more=this._look(light,time),began=more&&(time-this._start>this.join||this._look(light,time,true));if(more)this.last=time;if(began){this._start=time;this.flashes++}
    for(let i=0;i<this.count;i++){
      const y=light[i];
      if(U[i]){if(y>T[i])T[i]=y;else if(y<T[i]-this.step){U[i]=0;T[i]=y;S[i]=time}}
      else if(y<=T[i]){T[i]=y;S[i]=time}
      else if(y>T[i]+this.step){if(T[i]<.8&&time-S[i]<=this.quick)R[i]=time;U[i]=1;T[i]=y}
    }
    return began
  }
}
