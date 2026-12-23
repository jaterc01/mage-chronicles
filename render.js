import {drawRelics,drawBanner} from './relics.js';
import {drawActor} from './actors.js';

import {createLand,landscape} from './land.js';
import {drawScenery} from './scenery.js';
const tau=Math.PI*2;
const iso=(x,y)=>({x:48*(x-y),y:24*(x+y)});
const seed=(x,y)=>((x*1376312589 ^ y*12335253)>>>0);
function random(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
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
function gradient(c,h,top,bottom) {
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,top);g.addColorStop(1,bottom);return g;
}

// Stagger individual stone courses. Use local grain and chipped edges before projection.
function stone(c,r,x,y,w,h,base){
  c.save();c.translate(x,y);
  const chip=()=>1+r()*Math.min(5,h/4);
  const a=chip(),b=chip(),d=chip(),e=chip();
  const outline=[[0,a],[a,0],[w-b,0],[w,b],[w,h-d],[w-d,h],[e,h],[0,h-e]];
  const col=t=>'rgb('+[base+t-11,base+t+1,base+t+10].join(',')+')';
  path(c,outline,gradient(c,h,col(9),col(-6)));
  c.clip();
  for(let k=0;k<w*h/8;k++){
    const xx=r()*w, yy=r()*h;
    c.fillStyle=r()<.45?'#d0dfef19':'#02060428';
    c.fillRect(xx,yy,.4+r()**3*5,.5+r());
  }
  for(let i=0;i<6;i++){
    oval(c,r()*w,r()*h,1+r()*w*.31,r()*h*.33,r()<.4?'#8faab510':'#0a111916');
  }
  path(c,[[0,h-e],[0,a],[a,0],[w-b,0]],null,col(43),1.9);
  path(c,[[w,b],[w,h-d],[w-d,h],[e,h]],null,'#09131990',2.5);
  if(r()<.36){
    const xx=r()*w;
    let p=[[xx,0],[xx-2,h*.24],[xx+2,h*.39],[xx-5,h*.67]];
    path(c,p,null,'#111921a3',1.2);
    path(c,[[xx+2,h*.39],[xx+6,h*.36],[xx+9,h*.27]],null,'#121c245c',.9);
  }
  c.restore();
}
function flagstones(n){
  const r=random(seed(n+1,29));
  return layer(98,50,c=>{
    c.setTransform(.75,.375,-.75,.375,49,.75);
    c.fillStyle='#17222a'; c.fillRect(-1,-1,66,66);
    const rows=n%4===0?1:2;
    for(let i=0;i<rows;i++){
      const part=r()<.47?64:21+Math.floor(r()*24);
      stone(c,r,0,64*i/rows,part-1,64/rows-1,60+r()*23);
      if(part<64)stone(c,r,part,64*i/rows,63-part,64/rows-1,60+r()*23);
    }
    if(n%3===1){
      for(let j=0;j<90;j++){
        oval(c,r()**2*19,r()*64,r()*4,r()*3,r()<.5?'#67783d44':'#11281656');
      }
    }
    if(n%5===1){
      for(let j=0;j<12;j++){
        let x=r()*40+10,y=r()*35+13;
        oval(c,x,y,r()*12,r()*11,'#17374c61');
        path(c,[[x-1,y],[x+3,y-4]],null,'#99dcf34d',1);
      }
    }
    if(n%3===0)for(let j=0;j<20;j++){
      const x=r()**2*40+3, y=24+r()*32, s=1+r()**4*5;
      oval(c,x+1,y+2,s,s,'#070a0cb3');
      path(c,[[x-s,y],[x,y-s],[x+s,y],[x,y+s*.5]],'#77838a');
    }
  });
}
function masonry(n){
  const r=random(seed(n+1,5));
  return layer(110,136,c=>{
    c.translate(55,108);
    for(const side of [-1,1]){
      c.save();c.transform(side,-.5,0,1,0,-59);
      c.fillStyle='#10171d';c.fillRect(-.5,0,49,84);
      for(let j=0;j<6;j++){
        let x=0;
        while(x<48){
          const width=(j%2===0&&x===0)?48:24;
          stone(c,r,x,j*14,width-.8,13,48+r()*19+(side<0?7:-4));
          x+=width;
        }
      }
      c.fillStyle=gradient(c,84,'#030c1ab3','#01070b49');c.fillRect(0,0,48,84);
      for(const y of [0,70,78]){
        stone(c,r,0,y,48,7,y===0?62:46);
      }
      for(let i=0;i<35;i++){
        c.fillStyle='#14251b70';c.fillRect(r()*47,7,r()*2,r()**2*50);
      }
      c.restore();
    }
    c.save(); c.transform(.75,.375,-.75,.375,0,-108);
    c.fillStyle='#0c141e';c.fillRect(0,0,64,64);
    stone(c,r,0,0,63,63,44+r()*13);
    c.strokeStyle='#0b101a95';c.lineWidth=3;c.strokeRect(7,7,49,49);
    c.fillStyle='#08121c77';c.fillRect(8,8,47,47);
    c.restore();
  });
}
function torch(c,t) {
  path(c,[[-3,0],[3,0],[5,-22],[-5,-22]],'#211a18','#83715a');
  for(let i=0;i<3;i++)path(c,[[-4,-5-i*7],[4,-5-i*7]],null,'#c38f4a',2);
  path(c,[[-10,-24],[10,-24],[5,-16],[-5,-16]],'#633b18','#d69248',1.5);
  const k=Math.sin(t*.013)*3;
  for(let j=0;j<3;j++){
    c.save(); c.translate(0,-24);c.scale(1-j*.26,1-j*.23);
    path(c,[[-7,0],[-9,-10],[-4,-8],[k-4,-21],[k+1,-32+k],[k+1,-19],[6,-9],[9,-16],[7,-3],[3,1]],['#ff6614','#ffbc2c','#fff8c9'][j]);
    c.restore();
  }
  for(let i=0;i<5;i++){
    const f=(t/870+i*.2)%1;
    oval(c,Math.cos(i+f*5)*7,-30-f*40,1-f*.6,1.6,'#ffc449');
  }
}
function gate(c) {
  for(const s of [1,-1]){
    c.save();c.translate(s*25,s*12);
    c.fillStyle='#0c0e13'; c.fillRect(-6,-75,12,75);
    c.fillStyle='#796a55'; c.fillRect(-5,-74,2,74);
    for(const y of [-70,-49,-12]){
      c.fillStyle='#917451'; c.fillRect(-7,y,14,5);
      oval(c,0,y+2,1.6,1.6,'#eab96b');
    }
    path(c,[[-6,-75],[0,-86],[6,-75]],'#a3987c');
    c.restore();
  }
}
function treasure(c,d,t) {
  const gold=d.item==='gold',rare=/blessed|royal|eclipse|crown|scroll|book|staff|wand|robe|hat|cloak/i.test(d.item);
  const col=gold?'#ffe881':rare?'#e9beff':d.item==='red'?'#ff8173':'#87edff';
  oval(c,0,0,10,4,'#04090a8a');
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

function mark(c,a,self,locked,t){
  // Keep the health bar clear of tall headwear.
  const tall=a.kind==='mage'?{hat:18,crown:9}[a.gear?.hat]||0:0;
  const y=a.kind==='boss'?-125:a.kind==='slime'?-36:-89-tall;
  c.textAlign='center'; c.lineJoin='round';c.font='bold 14px "Microsoft JhengHei",sans-serif';
  c.strokeStyle='#120f0b';c.lineWidth=3;
  function line(text,top,color){c.strokeText(text,0,top);c.fillStyle=color;c.fillText(text,0,top)}
  if(a.elite)line('【墓園首領】',y-17,'#ffad69');
  if(a.title)line('【'+a.title+'】',y-17,'#ffeaad');
  line(a.name,y,locked?'#ffd36f':self?'#fffbe6':a.kind==='pet'?'#b5f0dc':'#fff5d5');
  if(a.kind==='npc')return;
  if(locked||self||a.hp<a.maxHp||a.kind==='boss'){
   c.fillStyle='#130e0a';c.fillRect(-28,y+3,56,5);
   c.fillStyle=self?'#51c49c':'#cc4941';c.fillRect(-27,y+4,54*Math.max(0,a.hp/a.maxHp),3);
  }
}
export function createRenderer(canvas,map,npcs=[]) {
  const c=canvas.getContext('2d',{alpha:false});
  const floors=Array.from({length:32},(_,i)=>flagstones(i));
  const walls=Array.from({length:10},(_,i)=>masonry(i));
  const land=createLand(), props=landscape(map,iso);
  const tiles=[],blocks=[],tracked=new Map(),lights=[],hits=[];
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
      tiles.push({...p,art:floors[n%floors.length],shadow});
      return;
    }
    if(!directions.some(([dx,dy])=>open(x+dx,y+dy)))return;
    const front=open(x+1,y)||open(x,y+1);
    const lit=front&&(x+y*3)%4===0&&!blocks.some(b=>b.lamp&&Math.hypot(b.x-p.x,b.y-p.y)<145);
    const lamp=lit?(open(x+1,y)?24:-24):0;
    blocks.push({...p,art:walls[n%walls.length],lamp,depth:p.y});
  }));
  const spawn=iso(sx/(safe||1),sy/(safe||1));
  const door=iso(48,40);
  let k=1,ox=0,oy=0,last=0,w=0,h=0,shade,lastEvent=-1;
  function project(x,y){
    const p=iso(x,y);
    return {x:p.x*k+ox,y:p.y*k+oy};
  }
  function pick(clientX,clientY){
    const rect=canvas.getBoundingClientRect();
    const px=(clientX-rect.left-ox)/k,py=(clientY-rect.top-oy)/k;
    const point={x:Math.round(px/96+py/48),y:Math.round(py/48-px/96)};
    for(let i=hits.length-1;i>=0;i--){
      const {x,y,a}=hits[i];
      if(Math.abs(x-px)<22 && py>=y-77 && py<=y+8) return {x:a.x,y:a.y,id:a.id};
    }
    return point;
  }
  function draw(state,me,targetId,ms,fx,predicted){
    const dt=Math.min(100,ms-last); last=ms;
    const width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight;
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
        e={...p,angle:Math.PI/2,flash:0,cast:0,phase:0,hurtAt:-999,hitAt:-999};tracked.set(a.id,e);
      }
      e.a=a;e.seen=ms;
      const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);
      // Advance the gait only by the distance the feet actually travel.
      const stagger=ms>=e.hurtAt&&ms<e.hurtAt+100;
      const snap=d>190;
      const movingSpeed=a.kind==='zombie'||a.kind==='boss'?.115:.195;
      const move=local||snap||d<.1?1:stagger?0:Math.min(1,dt*Math.max(movingSpeed,d/310)/d);
      const dist=d*move;
      e.moving=!snap&&dist>.05;
      if(e.moving){
        e.angle=Math.atan2(dy,dx);
        e.phase=(e.phase+Math.hypot(dx,dy*1.65)*move*Math.PI/26)%tau;
      }else if(a.dx||a.dy)e.angle=Math.atan2((a.dx+a.dy)*24,(a.dx-a.dy)*48);
      e.x+=dx*move;e.y+=dy*move;e.depth=e.y;
    }

    for(const event of state.events||[]){
      if(event.id<=lastEvent)continue;
      lastEvent=event.id;
      if(['hurt','attack','ice','light','fire','turn'].includes(event.type)){
        const e=tracked.get(event.target);
        const melee=event.type==='attack'||event.type==='hurt'&&event.source!==event.target;
        const impact=ms+(event.arrow?290:melee?130:['ice','light','fire'].includes(event.type)?156:0);
        if(e){e.hurtAt=impact;e.flash=impact+75}
        const striker=tracked.get(event.source);
        if(melee&&striker){
          striker.hitAt=ms+130;
          if(e)striker.swingAngle=Math.atan2(e.y-striker.y,e.x-striker.x);
        }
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
      if(e.hurtAt+175>ms&&!e.a.owner&&e.a.kind!=='mage'){e.fading=true;e.moving=false}
      else tracked.delete(id);
    }
    const focus=tracked.get(me?.id)||spawn;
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
    for(const drop of state.drops||[]){
      const p=iso(drop.x,drop.y);
      if(!visible(p))continue;
      c.save();c.translate(p.x,p.y);treasure(c,drop,ms);c.restore();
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
    const entities=[...tracked.values()].filter(visible);
    const sorted=blocks.filter(visible);
    sorted.push(...entities,...props.filter(p=>p.x*k+ox>-170*k&&p.x*k+ox<w+170*k&&p.y*k+oy>-65*k&&p.y*k+oy<h+245*k));
    if(open(48,40)&&visible(door))sorted.push({...door,depth:door.y,gate:true});
    const flag=iso(55,54);
    if(visible(flag))sorted.push({...flag,banner:true,depth:flag.y});
    sorted.sort((a,b)=>a.depth-b.depth||a.x-b.x);
    lights.length=0;hits.length=0;
    for(const e of sorted){
      c.save();c.translate(e.x,e.y);
      if(e.banner)drawBanner(c,ms,!!state.castle);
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
        if(e.fading)c.globalAlpha=Math.min(1,Math.max(0,(e.hurtAt+175-ms)/160));
        else hits.push(e);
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
        const hurt=Math.max(0,(ms-e.hurtAt)/250),attack=(ms-e.hitAt+130)/310;
        const pose={phase:e.phase,hurt:hurt<1?hurt:0,attack:attack>0&&attack<1?attack:0};
        const aiming=a.casting?.skill==='attack';
        if(aiming&&!pose.attack)pose.attack=.29;
        const angle=pose.attack&&!aiming?e.swingAngle??e.angle:e.angle;
        const casting=aiming?0:a.casting?1:Math.max(0,(e.cast-ms)/180);
        if(a.elite)c.scale(1.15,1.15);
        drawActor(c,a,ms,e.moving&&!pose.attack&&!pose.hurt,angle,flash,casting,pose);
        if(a.kind==='mage'&&(a.form||a.doll))drawRelics(c,a,ms,angle,pose);
        if(a.casting||a.blueUntil>state.time||a.greenUntil>state.time||e.star>ms){
          c.save();c.globalCompositeOperation='lighter';
          const color=e.star>ms?e.tint:a.casting?'#ffe181':a.blueUntil>state.time?'#68c8ff':'#70ffa8';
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
