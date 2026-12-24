import {drawRelics,drawBanner} from './relics.js';
import {drawActor} from './actors.js';
import {bodies,closest} from './hunt.js';
import {hue,kin,travel} from './spells.js';
import {Corpses,loadParts} from './corpses.js';

import {createLand,landscape} from './land.js';
import {drawScenery} from './scenery.js';
import {floor,wall,gate,torch,throneFloor,throneWall} from './castle-art.js';
const tau=Math.PI*2;
const iso=(x,y)=>({x:48*(x-y),y:24*(x+y)});
const seed=(x,y)=>((x*1376312589 ^ y*12335253)>>>0);
function layer(width,height,paint) {
  const image=document.createElement('canvas');
  image.width=width; image.height=height;
  paint(image.getContext('2d'));
  return image;
}
function path(c,pts,fill,stroke,w=1) {
  c.beginPath(); c.moveTo(...pts[0]);
  for(let i=1;i<pts.length;i++) c.lineTo(...pts[i]);
  if(fill){c.closePath(); c.fillStyle=fill; c.fill()}
  if(stroke){c.strokeStyle=stroke; c.lineWidth=w; c.stroke()}
}
function oval(c,x,y,rx,ry,fill,stroke,w=1) {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
  if(fill){c.fillStyle=fill; c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function glow(c,x,y,r,colors){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}

// How far a fresh drop still is from the ground: it jumps out of the body and bounces once.
export function hop(age){
  if(!(age>=0&&age<520))return 0;
  return age<340?30*Math.sin(Math.PI*age/340):8*Math.sin(Math.PI*(age-340)/180);
}
// Several things from one body land side by side.
export function aside(id){
  const n=Number(String(id).slice(1))||0;
  return {x:Math.cos(n*2.4)*17,y:Math.sin(n*2.4)*8};
}
// A shaft of light over a rare find. It grows as the find lands and then breathes slowly.
const shafts=[,['#f3d9ff','#b06be0',11,104],['#fff4c4','#ffb52e',17,168]];
function shaft(c,d,t,grown){
  const [core,edge,wide,tall]=shafts[d.rare],h=tall*grown,pulse=.82+.18*Math.sin(t*.005+d.x);
  c.save();c.globalCompositeOperation='lighter';
  glow(c,0,0,wide*2.6,[edge+'70',edge+'00']);
  for(const [w,a] of [[wide,'45'],[wide*.42,'a8']]){
    const g=c.createLinearGradient(0,0,0,-h);
    g.addColorStop(0,(w<wide?core:edge)+a);g.addColorStop(1,edge+'00');
    c.globalAlpha=pulse;c.fillStyle=g;c.beginPath();
    c.moveTo(-w,0);c.quadraticCurveTo(0,w*.55,w,0);c.lineTo(w*.6,-h);c.lineTo(-w*.6,-h);c.fill();
  }
  c.restore();
}
export function treasure(c,d,t,up=0,grown=1) {
  const gold=d.item==='gold',rare=/blessed|royal|eclipse|crown|scroll|book|staff|wand|robe|hat|cloak/i.test(d.item);
  const col=gold?'#ffe881':rare?'#e9beff':d.item==='red'?'#ff8173':'#87edff';
  if(!d.flying)oval(c,0,0,10,4,'#04090a8a');
  if(d.rare&&!d.flying)shaft(c,d,t,grown);
  if(up)c.translate(0,-up);
  if(rare)glow(c,0,-8,24,['#bd77e378','#bc75d000']);
  for(let i=0;i<(gold?4:1);i++) {
    if(gold)oval(c,Math.sin(i*4)*5,-i*2,4,2,col,'#ab6827');
    else {
      oval(c,0,-5,5,5,col,'#16141e');
      c.fillStyle='#dcac65';c.fillRect(-2,-13,4,4);
      oval(c,-2,-6,1,2,'white');
    }
  }
  const h=3+2*Math.sin(t*.004+d.x);
  path(c,[[5,-14-h],[5,-14+h]],null,col);
  path(c,[[5-h,-14],[5+h,-14]],null,col);
}

// Where monsters rise from: a sunken ring of broken stones with old signs in it.
const den=()=>layer(220,130,g=>{
  g.translate(110,66);
  g.save();g.scale(1,.5);
  const pit=g.createRadialGradient(0,0,6,0,0,92);
  pit.addColorStop(0,'#07050de8');pit.addColorStop(.5,'#120e18b0');pit.addColorStop(1,'#1a141000');
  g.fillStyle=pit;g.beginPath();g.arc(0,0,92,0,tau);g.fill();
  g.strokeStyle='#8f74d66b';g.lineWidth=2.4;
  for(const r of [58,30]){g.beginPath();g.arc(0,0,r,0,tau);g.stroke()}
  g.beginPath();for(let i=0;i<=7;i++){const a=i*3*tau/7;g.lineTo(Math.cos(a)*58,Math.sin(a)*58)}g.stroke();
  g.restore();
  for(const front of [false,true])for(let i=0;i<9;i++){
    const a=i*tau/9+.3,x=Math.cos(a)*76,y=Math.sin(a)*38;
    if(y>0!==front)continue;
    const tall=9+seed(i,3)%13,wide=7+seed(i,5)%5,lean=seed(i,7)%7-3;
    oval(g,x+3,y+2,wide+4,4,'#04050870');
    path(g,[[x-wide,y],[x-wide*.7+lean,y-tall],[x+wide*.2+lean,y-tall-4],[x+wide*.9,y-tall*.5],[x+wide,y+2]],'#5b5a58','#1b191b',1.5);
    path(g,[[x-wide,y],[x-wide*.7+lean,y-tall],[x+wide*.2+lean,y-tall-4],[x-1,y+1]],'#85827a');
  }
});
// The reach of a spell and the ground it will cover. Distances are counted in whole
// tiles along both axes, so on screen they are diamonds.
const diamond=(c,r,fill,stroke,w)=>path(c,[[0,-r*48],[r*96,0],[0,r*48],[-r*96,0]],fill,stroke,w);
function sight(c,aim,from,t){
  if(aim.range){
    c.save();c.translate(from.x,from.y);c.setLineDash([10,8]);c.lineDashOffset=-t*.012;
    diamond(c,aim.range+.5,aim.color+'0c',aim.color+'70',1.6);c.restore();
  }
  if(aim.kind!=='ground'||!aim.at)return;
  const p=iso(aim.at.x,aim.at.y),col=aim.ok==='no'?'#ff4a3d':aim.ok==='far'?'#ffb45e':aim.color,beat=.5+.5*Math.sin(t*.008);
  c.save();c.translate(p.x,p.y);
  diamond(c,(aim.area||0)+.5,col+'30',col,2);
  c.globalAlpha=.35+.4*beat;diamond(c,.2+.16*beat,null,'#fffbe0',2);
  c.restore();
}

function mark(c,a,self,locked,t){
  // Keep the health bar clear of tall headwear.
  const tall=a.kind==='mage'?{hat:18,crown:9}[a.gear?.hat]||0:0;
  const y=3-(bodies[a.look||a.kind]?.[1]||92)-tall;
  c.textAlign='center'; c.lineJoin='round';c.font='bold 14px "Microsoft JhengHei",sans-serif';
  c.strokeStyle='#120f0b';c.lineWidth=3;
  function line(text,top,color){c.strokeText(text,0,top);c.fillStyle=color;c.fillText(text,0,top)}
  if(a.title)line('【'+a.title+'】',y-17,a.elite?'#ffad69':'#ffeaad');
  line(a.name,y,locked?'#ffd36f':self?'#fffbe6':a.kind==='pet'?'#b5f0dc':'#fff5d5');
  if(a.kind==='npc')return;
  if(locked||self||a.hp<a.maxHp||a.kind==='boss'){
   c.fillStyle='#130e0a';c.fillRect(-28,y+3,56,5);
   c.fillStyle=self?'#51c49c':'#cc4941';c.fillRect(-27,y+4,54*Math.max(0,a.hp/a.maxHp),3);
  }
}
export function createRenderer(canvas,map,npcs=[],dens=[]) {
  const c=canvas.getContext('2d',{alpha:false});
  const floors=Array.from({length:32},(_,i)=>floor(i));
  const walls=Array.from({length:10},(_,i)=>wall(i));
  const land=createLand(), props=landscape(map,iso);
  const tiles=[],blocks=[],tracked=new Map(),born=new Map(),lights=[],hits=[];
  const light=layer(340,340,g=>glow(g,170,170,170,['#ffae55e0','#de692f67','#bb56241d','#76291d00']));
  let sx=0,sy=0,safe=0;
  const open=(x,y)=>map[y]?.[x]&&map[y][x]!=='#';
  const directions=[[1,0],[0,1],[-1,0],[0,-1]];
  map.forEach((row,y)=>[...row].forEach((ch,x)=>{
    const n=seed(x,y),p=iso(x,y);
    if(ch==='s'){sx+=x;sy+=y;safe++}
    if(x<40||y<40)return;
    if(ch!=='#'){
      const shadow=directions.map(([dx,dy])=>!open(x+dx,y+dy));
      tiles.push({...p,art:throneFloor(x,y)||floors[n%floors.length],shadow});
      return;
    }
    if(!directions.some(([dx,dy])=>open(x+dx,y+dy)))return;
    const front=open(x+1,y)||open(x,y+1);
    const lit=front&&!throneWall(x,y)&&(x+y*3)%4===0&&!blocks.some(b=>b.lamp&&Math.hypot(b.x-p.x,b.y-p.y)<145);
    const lamp=lit?(open(x+1,y)?24:-24):0;
    blocks.push({...p,art:throneWall(x,y)||walls[n%walls.length],lamp,depth:p.y});
  }));
  const spawn=iso(sx/(safe||1),sy/(safe||1)),pits=dens.map(d=>({...iso(d.x,d.y),n:d.x+d.y})),pit=den();
  const door=iso(48,40);
  const focus={x:Infinity,y:0};
  let k=1,ox=0,oy=0,last=0,w=0,h=0,shade,lastEvent=-1,size=null;
  // Asking for the size makes the browser lay out the whole page, so ask only after a change.
  const watcher=globalThis.ResizeObserver&&new ResizeObserver(()=>{size=null});
  watcher?.observe(canvas);
  function project(x,y){
    const p=iso(x,y);
    return {x:p.x*k+ox,y:p.y*k+oy};
  }
  const corpses=new Corpses({
    wall:(x,y)=>{const u=x/48,v=y/48;return !open(Math.round((v+u)/2),Math.round((v-u)/2))},
    onContact:(matter,hit)=>sound?.(matter,hit)
  });
  let sound=null;
  loadParts();
  // Blows push the enemy for a moment, harder from heavy spells.
  const shove={light:9,fire:13,ice:6,attack:8,turn:0};
  function pick(clientX,clientY,slack,want){
    const rect=canvas.getBoundingClientRect();
    const px=(clientX-rect.left-ox)/k,py=(clientY-rect.top-oy)/k;
    const point={x:Math.round(px/96+py/48),y:Math.round(py/48-px/96)};
    const a=closest(hits,px,py,slack/k,want);
    return a?{x:a.x,y:a.y,id:a.id}:point;
  }
  function draw(state,me,targetId,ms,fx,predicted,aim){
    const dt=Math.min(100,ms-last); last=ms;
    if(!size||!watcher)size=[canvas.clientWidth||innerWidth,canvas.clientHeight||innerHeight];
    const [width,height]=size;
    const dpr=Math.min(window.devicePixelRatio||1,fx?.lowPower?1:width<960?1.5:2,Math.sqrt(3400000/(width*height)));
    if(w!==width||h!==height||canvas.width!==Math.round(width*dpr)){
      w=width;h=height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      k=Math.max(.72,Math.min(1.14,Math.min(w/1070,h/615)));
      shade=c.createRadialGradient(w*.5,h*.46,Math.min(w,h)*.17,w*.5,h*.46,Math.hypot(w,h)*.54);
      shade.addColorStop(0,'#010c1d00');shade.addColorStop(.64,'#110d0812');shade.addColorStop(1,'#06050594');
    }
    const actors=[...npcs,...(state.players||[]),...(state.monsters||[]),...(state.pets||[])];
    for(const a of actors){
      const local=a.id===me?.id&&predicted;
      const p=local?iso(predicted.x,predicted.y):iso(a.x,a.y);
      let e=tracked.get(a.id);
      if(!e){
        e={...p,angle:Math.PI/2,flash:0,cast:0,phase:0,hurtAt:-999,hitAt:-999,stopAt:-999};tracked.set(a.id,e);
      }
      e.a=a;e.seen=ms;
      // A spell charges until the world resolves it, then the caster follows through.
      const casting=a.casting?.skill!=='attack'&&a.casting;
      if(casting&&e.spell?.end!==casting.end)e.spell={skill:kin[casting.skill]||casting.skill,look:hue[casting.skill]?casting.skill:kin[casting.skill],at:ms,span:Math.max(80,casting.end-state.time),end:casting.end,done:0};
      else if(!casting&&e.spell){
        e.spell.done||=ms;
        if(ms-e.spell.done>=420)e.spell=null;
      }
      const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);
      // Advance the gait only by the distance the feet actually travel.
      const stagger=ms>=e.hurtAt&&ms<e.hurtAt+100;
      const snap=d>190;
      const movingSpeed=a.kind==='zombie'||a.kind==='boss'?.115:.195;
      // A monster takes exactly as long as the world gives it for a step, so it never walks in jerks.
      const stride=a.pace&&Math.hypot(48*(a.dx-a.dy),24*(a.dx+a.dy));
      const speed=stride?Math.max(stride/a.pace*1.03,(d-stride)/310):Math.max(movingSpeed,d/310);
      const move=local||snap||d<.1?1:stagger?0:Math.min(1,dt*speed/d);
      const dist=d*move;
      e.moving=!snap&&dist>.05;
      if(e.moving){
        e.angle=Math.atan2(dy,dx);
        e.phase=(e.phase+Math.hypot(dx,dy*1.65)*move*Math.PI/26)%tau;
        e.stopAt=ms;
      }else if(!stagger&&ms-e.stopAt<160){
        // Bring the feet together instead of freezing in the middle of a step.
        const rest=(Math.PI*1.5-e.phase%Math.PI)%Math.PI;
        if(rest>.08&&rest<Math.PI-.08){e.phase=(e.phase+Math.min(rest,dt*.0125))%tau;e.settling=true}
        else e.settling=false;
      }else e.settling=false;
      if(!e.moving&&(a.dx||a.dy))e.angle=Math.atan2((a.dx+a.dy)*24,(a.dx-a.dy)*48);
      e.x+=dx*move;e.y+=dy*move;e.depth=e.y;
    }

    for(const event of state.events||[]){
      if(event.id<=lastEvent)continue;
      lastEvent=event.id;
      if(['hurt','attack','ice','light','fire','turn','siphon','root','chain','bolt'].includes(event.type)){
        const e=tracked.get(event.target);
        const melee=event.type==='attack'||event.type==='hurt'&&event.source!==event.target,shot=event.type==='bolt'||event.bolt;
        const impact=ms+(event.arrow||shot?travel.shot:event.area?travel[event.area]||travel.fire:event.hop?(travel.chain||0)+event.hop*90:melee?130:event.type==='turn'?0:travel[event.type]||0);
        if(e){
          e.hurtAt=impact;e.flash=impact+75;
          const from=tracked.get(event.source);
          if(from&&from!==e){e.from=Math.atan2(e.y-from.y,e.x-from.x);e.shove=(shove[event.type]??5)*(event.heavy?1.6:1)/(e.a.kind==='boss'?4:e.a.elite?2:1)}
        }
        const striker=tracked.get(event.source);
        if((melee||shot)&&striker){
          striker.hitAt=ms+130;
          if(e)striker.swingAngle=Math.atan2(e.y-striker.y,e.x-striker.x);
        }
      }
      if(event.type==='rise'){const e=tracked.get(event.source);if(e)e.rise=ms}
      if(event.type==='kill'){
        const e=tracked.get(event.target);
        // The body falls when the blow lands, not when the world has decided it.
        if(e)Object.assign(e,{dieAt:Math.max(ms,e.hurtAt),by:event.by});
      }
      if(['enhance','break','level','teleport'].includes(event.type)){
        const e=tracked.get(event.source);
        if(e){e.star=ms+820;e.tint=event.type==='break'||event.success===false?'#fe5029':'#ffda7a'}
      }
      if(event.type==='cast'&&event.skill!=='attack'){
        const e=tracked.get(event.source);
        if(e)e.cast=ms+180;
      }
    }
    for(const [id,e] of tracked)if(e.seen!==ms){
      if(e.dieAt>ms){e.moving=false;e.dying=true;continue}
      if(e.dieAt)corpses.add({id,kind:e.a.kind,look:e.a.look,elite:e.a.elite,x:e.x,y:e.y,angle:e.angle,from:e.from??e.angle+Math.PI,by:e.by},ms);
      tracked.delete(id);
    }
    corpses.advance(ms,fx?.lowPower);
    sound=fx?.contact;
    const subject=tracked.get(me?.id)||spawn;
    // The camera trails slightly, so starts and stops do not jerk the whole screen.
    const gap=Math.hypot(subject.x-focus.x,subject.y-focus.y),ease=fx?.reduced||!(gap<190)?1:1-Math.exp(-dt/90);
    if(ease===1){focus.x=subject.x;focus.y=subject.y}
    else{focus.x+=(subject.x-focus.x)*ease;focus.y+=(subject.y-focus.y)*ease}
    const shake=fx?.shake?.(ms)||{x:0,y:0};
    ox=w*(state.preview&&w>h?.715:.5)-focus.x*k+shake.x;oy=h*(state.preview?.56:w>1000?.42:.48)-focus.y*k+shake.y;
    c.setTransform(dpr,0,0,dpr,0,0);
    c.fillStyle='#0a111a';c.fillRect(0,0,w,h);
    c.save();c.translate(ox,oy);c.scale(k,k);
    const visible=p=>p.x*k+ox>-70*k&&p.x*k+ox<w+70*k&&p.y*k+oy>-40*k&&p.y*k+oy<h+125*k;
    land(c,-ox/k,-oy/k,w/k,h/k);
    for(const tile of tiles){
      if(!visible(tile))continue;
      const {x,y,art,shadow}=tile;
      c.drawImage(art,x-49,y-25);
      for(let i=0;i<4;i++)if(shadow[i]){
        c.save();c.translate(x,y);c.scale(i===0||i===3?1:-1,i<=1?1:-1);
        path(c,[[0,24],[48,0],[21,-12],[-27,12]],'#04091459');
        path(c,[[0,24],[48,0],[40,-4],[-8,20]],'#03071369');c.restore();
      }
    }
    for(const p of pits)if(p.x*k+ox>-120*k&&p.x*k+ox<w+120*k&&p.y*k+oy>-80*k&&p.y*k+oy<h+80*k){
      c.drawImage(pit,p.x-110,p.y-66);
      c.save();c.translate(p.x,p.y);c.scale(1,.5);c.globalCompositeOperation='lighter';
      c.globalAlpha=.3+.12*Math.sin(ms*.0016+p.n);glow(c,0,0,70,['#8a63ffb0','#8a63ff00']);c.restore();
    }
    corpses.ground(c,ms,visible);
    const lying=state.drops||[];
    for(const id of born.keys())if(!lying.some(d=>d.id===id))born.delete(id);
    for(const drop of lying){
      const p=iso(drop.x,drop.y);
      // The world decides a kill before the spell has landed, so new loot waits for the blow.
      // expires is the time left of 120 seconds. Older loot is already on the ground.
      if(!born.has(drop.id))born.set(drop.id,drop.expires>119500?ms:-Infinity);
      const age=ms-born.get(drop.id)-travel.light;
      if(age<0||!visible(p))continue;
      const to=aside(drop.id),out=fx?.reduced?1:Math.min(1,age/340);
      c.save();c.translate(p.x+to.x*out,p.y+to.y*out);treasure(c,drop,ms,fx?.reduced?0:hop(age),out);c.restore();
    }
    for(const m of state.monsters||[])if(m.slam){
      const p=iso(m.x,m.y);
      c.save();c.translate(p.x,p.y);
      c.globalCompositeOperation='lighter';
      path(c,[[0,-168],[336,0],[0,168],[-336,0]],'#c823161f','#ff5638',3);
      c.globalAlpha=.35+.25*Math.sin(ms*.021);
      path(c,[[0,-166],[332,0],[0,166],[-332,0]],'#e7332050','#ffcc60',2);
      c.restore();
    }
    fx?.ground?.(c,iso,ms);
    if(aim)sight(c,aim,subject,ms);
    const entities=[...tracked.values()].filter(visible);
    const sorted=blocks.filter(visible);
    sorted.push(...entities,...props.filter(p=>p.x*k+ox>-170*k&&p.x*k+ox<w+170*k&&p.y*k+oy>-65*k&&p.y*k+oy<h+245*k));
    if(open(48,40)&&visible(door))sorted.push({...door,depth:door.y,gate:true});
    const flag=iso(55,54);
    if(visible(flag))sorted.push({...flag,banner:true,depth:flag.y});
    for(const body of corpses.falling())sorted.push({x:0,y:0,depth:corpses.depth(body),body});
    sorted.sort((a,b)=>a.depth-b.depth||a.x-b.x);
    lights.length=0;hits.length=0;
    for(const e of sorted){
      c.save();c.translate(e.x,e.y);
      if(e.body)corpses.draw(c,e.body);
      else if(e.banner)drawBanner(c,ms,!!state.castle);
      else if(e.kind){
        if(entities.some(u=>e.y>=u.y&&e.y-u.y<155&&Math.abs(u.x-e.x)<(e.kind==='house'?110:65)))c.globalAlpha=.36;
        drawScenery(c,e.kind,e.seed);
      }else if(e.art){
        if(entities.some(u=>e.y>=u.y&&e.y-u.y<105&&Math.abs(u.x-e.x)<54))c.globalAlpha=.31;
        c.drawImage(e.art,-55,-108);
        if(e.lamp){
          c.translate(e.lamp,-14);
          torch(c,ms+e.x*2);lights.push({x:e.x+e.lamp,y:e.y-49});
        }
      }else if(e.gate)gate(c);
      else{
        const {a}=e;
        if(!e.dying)hits.push(e);
        const rising=e.rise?(ms-e.rise)/800:1;
        if(rising<1){
          // It climbs out of the ground.
          c.beginPath();c.rect(-90,-190,180,200);c.clip();
          c.translate(0,(1-rising)*(1-rising)*70);c.globalAlpha=Math.min(1,.2+rising*1.6);
        }
        if(aim?.valid?.(a)){
          const on=a.id===aim.id;
          oval(c,0,0,on?34:27,on?17:13.5,aim.color+(on?'38':'14'),aim.color+(on?'':'90'),on?3:1.4);
        }
        if(a.id===targetId){
          const col=a.id===targetId?'#ffb15e':'#7ae7e2';
          oval(c,0,0,27,13,'#0309104a',col,1.3);
          c.save();c.scale(1,.5);c.rotate(ms*.0007);
          for(let j=0;j<4;j++){
            c.rotate(tau/4);path(c,[[0,23],[4,28],[0,34],[-4,28]],col);
          }
          c.restore();
        }
        const flash=e.flash-ms>75?0:Math.max(0,(e.flash-ms)/75);
        if(flash)c.translate(Math.sin(ms*.22)*flash*2,0);
        const since=(ms-e.hurtAt)/260;
        if(e.shove&&since>=0&&since<1&&!fx?.reduced){
          const d=e.shove*Math.min(1,since*6)*(1-since)**2;
          c.translate(Math.cos(e.from)*d,Math.sin(e.from)*d);
        }
        const hurt=Math.max(0,(ms-e.hurtAt)/250),attack=(ms-e.hitAt+130)/310;
        const pose={phase:e.phase,hurt:hurt<1?hurt:0,attack:attack>0&&attack<1?attack:0};
        if(e.spell)pose.spell={skill:e.spell.skill,look:e.spell.look,charge:Math.min(1,(ms-e.spell.at)/e.spell.span),
          release:e.spell.done?Math.min(1,(ms-e.spell.done)/420):0};
        const aiming=a.casting?.skill==='attack';
        if(aiming&&!pose.attack)pose.attack=.29;
        const angle=pose.attack&&!aiming?e.swingAngle??e.angle:e.angle;
        const casting=aiming?0:a.casting?1:Math.max(0,(e.cast-ms)/180);
        if(a.elite)c.scale(1.15,1.15);
        e.tip=drawActor(c,a,ms,(e.moving||e.settling)&&!pose.attack&&!pose.hurt,angle,flash,casting,pose);
        if(a.kind==='mage'&&(a.form||a.doll))drawRelics(c,a,ms,angle,pose);
        fx?.actor?.(c,a,ms,state.time,pose.spell,e);
        if(a.blueUntil>state.time||a.greenUntil>state.time||e.star>ms){
          c.save();c.globalCompositeOperation='lighter';
          const color=e.star>ms?e.tint:a.blueUntil>state.time?'#68c8ff':'#70ffa8';
          const size=e.star>ms?38:14;
          for(let q=0;q<3;q++){
            const t=ms*.003+q*2.09,r=size*(.6+.4*Math.sin(t*3));
            c.save();c.translate(Math.cos(t)*23,-44+Math.sin(t*1.8)*28);
            glow(c,0,0,r,[color+'b8',color+'00']);
            path(c,[[0,-r],[1.4,-1.4],[r,0],[1.4,1.4],[0,r],[-1.4,1.4],[-r,0],[-1.4,-1.4]],'#fffbda');
            c.restore();
          }
          c.restore();
        }
      }
      c.restore();
    }
    corpses.specks(c,ms,visible,false);
    c.save();c.globalCompositeOperation='lighter';
    const distance=p=>(focus.x-p.x)**2+(focus.y-p.y)**2;
    lights.sort((a,b)=>distance(a)-distance(b));
    for(let i=0;i<lights.length;i++){
      const {x,y}=lights[i], pulse=ms*.007+x-y;
      const dynamic=i<(fx?.lowPower?2:w<960?4:6);
      const radius=dynamic?156+Math.sin(pulse)*6+Math.sin(pulse*3)*4:59;
      c.globalAlpha=dynamic?.84+.08*Math.cos(pulse):.65;
      c.drawImage(light,x-radius,y-radius,radius*2,radius*2);
    }
    c.restore();
    c.restore();
    c.fillStyle=shade;c.fillRect(0,0,w,h);
    c.save();fx?.draw?.(c,project,ms,k);c.restore();
    if(state.preview)return;
    for(const e of hits){
      const size=Math.max(.86,k);
      c.save();c.translate(e.x*k+ox,e.y*k+oy-76*(k-size));c.scale(size,size);
      mark(c,e.a,e.a.id===me?.id,e.a.id===targetId,ms);c.restore();
    }
  }
  return {draw,pick,project};
}
