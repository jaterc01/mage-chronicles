import {routeStep,steerStep,stepTime} from './grid.js';

// Client positions are display-only. Each frame spends its remaining time on the next stride.
export class Motion {
  constructor(map){
    this.map=map;
    this.open=(x,y)=>!!map[y]?.[x]&&map[y][x]!=='#'&&!this.blocked.has(y*65536+x);
  }
  sync(player,actors,now,joining=false){
    // A delayed position update is not a teleport unless severely desynced (>12 tiles).
    const severe=this.pos&&Math.max(Math.abs(player.x-this.pos.x),Math.abs(player.y-this.pos.y))>12;
    if(joining||!this.pos||this.me.id!==player.id||this.me.warp!==player.warp||severe){
      this.pos={x:player.x,y:player.y};this.last=now;this.clear();this.impact=undefined;
      this.stride=null;
    }else if(player.next>now&&(player.x!==this.me.x||player.y!==this.me.y)){
      // Only the local world supplies the exact end time of a legal stride.
      this.stride={x:this.me.x,y:this.me.y,start:now,end:player.next};
    }
    if(this.dir&&this.me){
      const [dx,dy]=this.dir;
      const progress=(player.x-this.me.x)*dx+(player.y-this.me.y)*dy;
      if(progress>0)this.confirmed=true;
    }
    this.me=player;
    this.blocked=new Set(actors.filter(a=>a.id!==player.id).map(a=>a.y*65536+a.x));
    if(this.goal&&this.goal.x===player.x&&this.goal.y===player.y)this.goal=null;
    if(this.step&&!this.open(this.step.x,this.step.y))this.step=null;
  }
  go(goal){
    this.clear();
    const tile=this.map[goal.y]?.[goal.x];
    if(tile&&tile!=='#')this.goal=goal;
  }
  clear(){this.step=null;this.goal=null;this.release=null;this.dir=null;this.confirmed=false;this.assistAt=Infinity}
  stop(dir,now){
    this.clear();
    if(dir)this.release={dir,until:now+550};
  }
  frame(now,dir,fast=false,localTime){
    const p=this.pos,m=this.me;
    if(!p)return;
    if(localTime!==undefined){
      // A release or turn changes the next command, never a stride already in progress.
      const s=this.stride;
      if(!s||localTime>=s.end){p.x=m.x;p.y=m.y;this.stride=null}
      else{
        const t=Math.max(0,(localTime-s.start)/(s.end-s.start));
        p.x=s.x+(m.x-s.x)*t;p.y=s.y+(m.y-s.y)*t;
      }
      return p;
    }
    let dt=Math.min(50,Math.max(0,now-this.last));this.last=now;
    if(now>=this.impact&&now<this.impact+100)return p;
    if(this.release){
      const {dir:[dx,dy],until}=this.release;
      if(!dir&&now<until&&(p.x-m.x)*dx+(p.y-m.y)*dy>0)return p;
      this.release=null;
    }
    if(dir?.[0]!==this.dir?.[0]||dir?.[1]!==this.dir?.[1]){
      this.dir=dir;this.confirmed=false;this.step=null;this.assistAt=now+125;
    }
    while(dt>.001){
      const a=Math.round(p.x),b=Math.round(p.y);
      const gap=Math.max(Math.abs(m.x-p.x),Math.abs(m.y-p.y));
      const behind=dir&&((m.x-p.x)*dir[0]+(m.y-p.y)*dir[1])>0;
      if(!this.step){
        // Follow the confirmed route if rendering fell behind; never chase a stale
        // position in the opposite direction when the stick has just turned.
        const goalAhead=this.goal&&Math.max(Math.abs(this.goal.x-m.x),Math.abs(this.goal.y-m.y))<Math.max(Math.abs(this.goal.x-p.x),Math.abs(this.goal.y-p.y));
        const catchingUp=gap>1.5&&(behind||(!dir&&(!this.goal||goalAhead)));
        const next=catchingUp?routeStep(a,b,m,this.open):
          dir?steerStep(a,b,...dir,this.open,now>=this.assistAt):
          this.goal?routeStep(a,b,this.goal,this.open):null;
        if(next){
          // Allow one extra visual stride only after the server confirms travel.
          const lead=dir&&this.confirmed?3:2;
          const separation=Math.max(Math.abs(next.x-m.x),Math.abs(next.y-m.y));
          if(!catchingUp&&separation>lead&&separation>=gap)break;
          this.step=next;
        }else if(dir&&((p.x-m.x)*dir[0]+(p.y-m.y)*dir[1])>0)break;
        else if(this.goal&&a===this.goal.x&&b===this.goal.y){
          if(Math.hypot(a-p.x,b-p.y)<.001)break;
          this.step={x:a,y:b};
        }else if(this.goal){
          // The world also drops an unreachable destination. Do not repeat a full search per frame.
          this.goal=null;
        }
      }
      const to=this.step||m,dx=to.x-p.x,dy=to.y-p.y;
      const distance=Math.max(Math.abs(dx),Math.abs(dy));
      if(distance<.0001){this.step=null;break}
      const duration=stepTime(Math.abs(dx)>.0001,Math.abs(dy)>.0001,fast);
      // Never multiply speed by the number of missing cells.
      const speed=!this.step?1.15:behind||!dir?1+Math.min(.18,Math.max(0,gap-1)*.2):1;
      const cost=duration*distance/speed;
      if(dt+.001<cost){p.x+=dx*dt/cost;p.y+=dy*dt/cost;break}
      p.x=to.x;p.y=to.y;dt-=cost;this.step=null;
      if(to===m||(!dir&&this.goal?.x===p.x&&this.goal.y===p.y))break;
    }
    return p;
  }
}
