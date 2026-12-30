// The map of the world. The ground is painted once and used by the small map and the large one.
import {landOf} from './lands.js';

const STEP=6;
// [open ground, trees and rock]
const PAINT={village:['#7d7a52','#2a2b1c'],forest:['#3f5433','#131c12'],grave:['#565a47','#1a1b16'],
  castle:['#5d5750','#17151a'],swamp:['#4a5238','#141b14'],frost:['#a3b8c4','#40525f']};
const LAKE={village:'#2f6675',forest:'#2f6675',grave:'#25404a',castle:'#1e3245',swamp:'#1f4433',frost:'#8fc3dc'};
const DIRS=['오른쪽 아래','아래','왼쪽 아래','왼쪽','왼쪽 위','위','오른쪽 위','오른쪽'];
const eighth=(from,to)=>{
  const x=(to.x-to.y)-(from.x-from.y),y=((to.x+to.y)-(from.x+from.y))/2;
  return (Math.round(Math.atan2(y,x)*4/Math.PI)+15)%8;
};
export const pathway=(from,to)=>DIRS[eighth(from,to)];
export const arrow=(from,to)=>'↘↓↙←↖↑↗→'[eighth(from,to)];

export function createAtlas(data){
  const {map,look=[],places=[]}=data,H=map.length,W=map[0].length;
  let picture=null;
  const at=(x,y)=>[(x-y+H)*STEP,(x+y)*STEP/2+STEP];
  function ground(){
    if(picture)return picture;
    picture=document.createElement('canvas');picture.width=(W+H)*STEP;picture.height=(W+H)*STEP/2+STEP*2;
    const c=picture.getContext('2d');
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const v=map[y][x],[open,shut]=PAINT[landOf(x,y)],[px,py]=at(x,y);
      // Rock far from any path stays dark. The large map shows the shape of the paths.
      const plan=look[y]?.[x];
      c.fillStyle=plan==='~'?LAKE[landOf(x,y)]:v==='#'?shut:plan==='p'?'#8d8672':v==='w'?'#5f9a3a':v==='s'?'#a89a62':open;
      c.fillRect(px-STEP,py-STEP/2,STEP*2,STEP*.67);
    }
    return picture;
  }
  const dot=(c,x,y,r,color,edge)=>{c.beginPath();c.arc(x,y,r,0,7);if(edge){c.lineWidth=r*.7;c.strokeStyle=edge;c.stroke()}c.fillStyle=color;c.fill()};
  const stone=(c,x,y,r,lit)=>{
    c.beginPath();c.moveTo(x,y-r*1.4);c.lineTo(x+r,y);c.lineTo(x,y+r*1.4);c.lineTo(x-r,y);c.closePath();
    c.lineWidth=2;c.strokeStyle='#08131a';c.stroke();c.fillStyle=lit?'#74e4ff':'#6c7680';c.fill();
  };
  return {
    // The surroundings of the player.
    small(canvas,me,state,npcs){
      const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,[mx,my]=at(me.x,me.y);
      c.fillStyle='#080807';c.fillRect(0,0,w,h);
      c.drawImage(ground(),w/2-mx,h/2-my);
      const put=(a,draw)=>{const [x,y]=at(a.x,a.y),u=x-mx+w/2,v=y-my+h/2;if(u>-9&&v>-9&&u<w+9&&v<h+9)draw(u,v)};
      for(const s of data.stones)put(s,(x,y)=>stone(c,x,y,5,me.stones?.includes(s.id)));
      for(const a of state.monsters)if(!a.hidden)put(a,(x,y)=>dot(c,x,y,a.kind==='boss'||a.elite||a.foe?7:2.4,a.foe?'#ff9a3c':a.kind==='boss'||a.elite?'#ff3833':'#ff6a55'));
      for(const a of npcs)put(a,(x,y)=>dot(c,x,y,4,'#ffd76a'));
      if(state.rift){
        // An open tear outside the picture still shows at the rim.
        const [x,y]=at(state.rift.x,state.rift.y),u=Math.max(9,Math.min(w-9,x-mx+w/2)),v=Math.max(9,Math.min(h-9,y-my+h/2));
        dot(c,u,v,6,'#c48bff','#2a0b4e');
      }
      for(const a of state.pets)if(a.owner===me.id)put(a,(x,y)=>dot(c,x,y,3.4,'#5dffa0','#04140c'));
      for(const a of state.players)put(a,(x,y)=>dot(c,x,y,5,a.id===me.id?'#ffffcb':'#6ee2f1'));
    },
    // The whole world with names, bosses, stones and rifts.
    large(canvas,me,state){
      // Text keeps its size on a small screen.
      const g=ground(),wide=canvas.clientWidth||640,dpr=Math.min(3,devicePixelRatio||1),k=wide*dpr/g.width,tall=g.height,z=dpr*Math.max(.82,Math.min(1.25,wide/620));
      canvas.width=Math.round(g.width*k);canvas.height=Math.round(tall*k);
      const c=canvas.getContext('2d');c.imageSmoothingQuality='high';
      c.drawImage(g,0,0,g.width,tall,0,0,canvas.width,canvas.height);
      const place=a=>at(a.x,a.y).map(v=>v*k);
      c.textAlign='center';c.lineJoin='round';
      const write=(text,x,y,size,color)=>{c.font='bold '+size+'px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';c.lineWidth=size/4;c.strokeStyle='#0a0c10';c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y)};
      for(const [kind,x,y,elite] of data.spawns)if(elite||kind==='boss'){
        const [u,v]=place({x,y});dot(c,u,v,4*z,'#ff4438','#2a0605');
      }
      for(const s of data.stones){const [u,v]=place(s);stone(c,u,v,6*z,me.stones?.includes(s.id))}
      for(const p of places){
        const [u,v]=place(p);
        write(p.name,u,v-8*z,(p.big?14:11.5)*z,p.big?'#9fe9ff':'#ffe7ae');
        if(p.level)write('Lv. '+p.level,u,v+3*z,9.5*z,me.level<parseInt(p.level)?'#ff9c86':'#d5e8c0');
      }
      for(const f of me.foes||[])if(f.land===data.id){const [u,v]=place(f);dot(c,u,v,5*z,'#ff9a3c','#2a0605');write(f.name,u,v-8*z,11.5*z,'#ffbe8a')}
      if(state.rift){const [u,v]=place(state.rift);dot(c,u,v,6*z,'#c48bff','#2a0b4e');write('균열',u,v-9*z,12*z,'#e3c8ff')}
      const [u,v]=place(me);dot(c,u,v,5*z,'#ffffcb','#3a2c08');write('나',u,v-9*z,13*z,'#ffffcb');
    },
  };
}
