// Local saves contain the complete world, never a cloud key or a network session.
import {legAt,legTime} from '../grid.js';
import {hasty} from './intent.js';
const slot='mage.solo',id='solo';
// Browsers may clear site data, so a hero can also travel as text.
const mark='MAGE1.';
export const isBackup=text=>text.startsWith(mark);
export const packHero=hero=>mark+btoa(Array.from(new TextEncoder().encode(JSON.stringify(hero)),b=>String.fromCharCode(b)).join(''));
export function unpackHero(text){
  let hero;
  try{hero=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.slice(mark.length).replace(/\s/g,'')),c=>c.charCodeAt(0))))}catch{}
  if(![1,2].includes(hero?.version)||typeof hero.name!=='string'||!hero.name.trim())throw Error('This backup code is incomplete. Copy it again');
  hero.name=hero.name.trim().slice(0,10);
  return hero;
}
export class Solo {
  constructor(World,storage,name,hero,replace=false){
    this.storage=storage;
    this.previous=storage.getItem(slot);
    if(this.previous!==null&&!(hero&&replace)){
      if(hero)throw Error('There is already a character here');
      const file=JSON.parse(this.previous),s=file?.state;
      const p=s?.players?.[0]?.[1];
      if(file?.version!==1||s?.version!==2||s.players?.length!==1||s.players[0][0]!==id||
        p?.id!==id||!p.name||!Number.isInteger(p.x)||!Number.isInteger(p.y)||!p.items||!p.gear||
        !Number.isFinite(s.time)||!Number.isFinite(s.serial)||
        !['monsters','pets','respawn','credits','events','drops','paths'].every(k=>Array.isArray(s[k])))
        throw Error('The save could not be read. The original was kept');
      this.world=World.restore(s);
      this.world.paths.delete(id);
    }else{
      if(hero&&![1,2].includes(hero.version))throw Error('This save version is not supported');
      this.world=new World();
      this.world.join(id,name,hero);
    }
    this.player=this.world.players.get(id);
    this.elapsed=0;
    this.saved=0;
  }
  // Move to another map. The caller has read its file already.
  travel(World,map){
    const old=this.world,fee=old.leaving?.fee||0;
    old.leaving=null;
    this.world=World.cross(old,map);
    this.leg=this.walk=this.turn=null;this.halt=false;this.shown=null;this.warp=null;
    this.player=this.world.players.get(id);this.player.gold-=fee;
  }
  save(){
    if(this.storage.getItem(slot)!==this.previous)throw Error('Saved in another tab. Please reload');
    const saved=Date.now(),raw=JSON.stringify({version:1,saved,state:this.world.serialize()});
    this.storage.setItem(slot,raw);
    this.previous=raw;
    this.saved=saved;
    return saved;
  }
  backup(){return packHero(this.world.save(id))}
  // Interrupt the present leg. The hero stays where it is drawn and belongs to the
  // tile under its feet, so a release or a turn acts at once.
  cut(time,keep,dir){
    const w=this.world,p=this.player,leg=this.leg;
    if(!leg||leg.dash||time>=leg.end)return;
    const at=legAt(leg,time),here={x:p.x,y:p.y},under={x:Math.round(at.x),y:Math.round(at.y)};
    let rest=Math.abs(at.x-p.x)<=.5&&Math.abs(at.y-p.y)<=.5;
    if(!rest&&!keep&&w.route(p,under,false,true)){Object.assign(p,under);w.swap(p,here,250);rest=true}
    if(dir&&!w.route(p,{x:p.x+dir.dx,y:p.y+dir.dy},false,true)){if(rest&&(p.x!==here.x||p.y!==here.y)){Object.assign(p,here);w.swap(p,under,250)}return}
    // When the other tile is taken, finish only as far as the near edge of this one.
    const edge=k=>p[k]+Math.max(-.5,Math.min(.5,at[k]-p[k]));
    const tx=rest?at.x:edge('x'),ty=rest?at.y:edge('y');
    this.leg={...at,tx,ty,start:time,end:time+legTime(tx-at.x,ty-at.y,hasty(p,w.time))};
    p.next=Math.max(w.time,this.leg.end-50,p.stagger||0);
    // A spell cuts the leg between two ticks, and the next frame must show it.
    if(this.shown)this.shown.leg=this.leg;
  }
  // Turn the tile the world just entered into a timed path from the drawn position.
  follow(from){
    const w=this.world,p=this.player;
    // A jump may also have come between two ticks.
    const warp=p.warp||0,jumped=warp!==(this.warp??(from.warp||0));this.warp=warp;
    if(jumped||Math.max(Math.abs(p.x-from.x),Math.abs(p.y-from.y))>1){this.leg=null;return}
    if(p.x===from.x&&p.y===from.y)return;
    const last=this.leg,x=last?.tx??from.x,y=last?.ty??from.y;
    const start=Math.max(w.time,last?.end||0);
    if(last)last.prev=null;
    this.leg={x,y,tx:p.x,ty:p.y,start,end:start+legTime(p.x-x,p.y-y,hasty(p,w.time)),prev:last};
    // Enter the next tile one tick early, so legs join without a pause.
    p.next=this.leg.end-50;
  }
  command(c){
    const w=this.world,p=this.player;
    if(c.type==='step'&&(this.walk?.dx!==c.dx||this.walk?.dy!==c.dy)||c.type==='move')this.turn=c.type==='step'?c:null;
    // Having arrived, she finishes the step she is on. Any other stop may take it back.
    if(c.type==='stop'){this.turn=null;this.halt=!!this.leg&&!c.arrived}
    else if(c.type==='step'||c.type==='move')this.halt=false;
    if(c.type==='step'){
      if(this.walk?.dx!==c.dx||this.walk?.dy!==c.dy)this.assistAt=w.time+125;
      this.walk=c;
      c={...c,assist:w.time>=this.assistAt};
    }else if(c.type==='stop'||c.type==='move')this.walk=null;
    if(c.type==='stop'&&w.paths.get(id)?.step&&p.next<=w.time)return;
    const {casting,warp}=p;
    if(c.type==='dodge'){
      // One quick glide from where she is drawn. Whoever keeps steering runs on from there.
      const now=w.time+this.elapsed,at=this.leg?legAt(this.leg,now):{x:p.x,y:p.y},cd=p.cd.dodge;
      w.command(id,c);
      if(p.cd.dodge===cd)return;
      this.turn=null;this.halt=false;
      this.leg={...at,tx:p.x,ty:p.y,start:now,end:p.next,dash:true};
      p.next=this.leg.end-50;
      if(this.shown)this.shown.leg=this.leg;
      return;
    }
    w.command(id,c);
    if(p.warp!==warp){this.leg=null;this.walk=null;this.warp=p.warp||0}
    if(p.casting&&p.casting!==casting){this.walk=this.turn=null;this.cut(w.time+this.elapsed,true)}
  }
  advance(ms,update){
    const w=this.world,p=this.player;
    this.elapsed+=Math.max(0,Math.min(100,ms-(this.last??ms)));
    this.last=ms;
    while(this.elapsed>=50){
      this.elapsed-=50;
      if(this.halt)this.cut(w.time+50,false);
      else if(this.turn&&!p.casting)this.cut(w.time+50,false,this.turn);
      this.halt=false;this.turn=null;
      if(this.walk&&!p.casting&&p.next<=w.time+50)this.command(this.walk);
      const from={x:p.x,y:p.y,warp:p.warp};
      w.tick();
      this.follow(from);
      update();
    }
    return w.time+this.elapsed;
  }
  snapshot(){
    const state=this.world.snapshot();
    state.players[0].next=this.player.next;
    this.shown=Object.assign(state.players[0],{leg:this.leg});
    return {id,state,saved:this.saved};
  }
}
