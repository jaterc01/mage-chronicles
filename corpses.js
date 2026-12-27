// Fallen monsters: runs the ragdolls, draws their pieces, and keeps the bodies on the ground.
import {Ragdoll,KINDS,flat} from './ragdoll.js';
import {paintMonsterDead,isMonsterAtlasReady} from './monster-atlas.js';

const LIFE=90000,FADE=4000,MOST=28,FEW=12;
let art=null;
// Pictures of loose limbs. Plain shapes stand in until they have loaded.
export function loadParts(){
  import('./parts-data.js').then(async({PARTS,RIG})=>{
    const sheets=await Promise.all(PARTS.sheets.map(f=>fetch(new URL('./'+f,import.meta.url))
      .then(r=>{if(!r.ok)throw Error(r.status);return r.blob()}).then(createImageBitmap)));
    art={pieces:PARTS.pieces,rig:RIG,sheets};
  }).catch(()=>{});
}

const plain={skeleton:['#e6d9b8','#6d5a3e'],archer:['#e6d9b8','#6d5a3e'],zombie:['#8f9a72','#3d4231'],
  ghoul:['#8a6a5c','#3a2723'],warden:['#7f97b4','#26303f'],boss:['#5b5f70','#17181f'],slime:['#52d98c','#14613c'],
  knight:['#7f97b4','#26303f'],marshal:['#7f97b4','#26303f'],guard:['#cfe3de','#3a5e63']};
const rigAlias={knight:'warden',marshal:'warden',guard:'skeleton'};
const flatShadow={wolf:25,hound:25,alpha:34,spider:26,matron:36,wraith:24,golem:32,rime:32,drake:34,
  gator:38,sporeling:24,sporelet:15,marshwisp:12,mite:26,yeti:36,witch:24,treant:40,rootking:52,wyrm:51,
  sexton:34,jailer:44,brood:54,oracle:32};
const thick={torso:9,head:8,armUpper:3.2,armLower:3,legUpper:4,legLower:3.6,weapon:2};
// What the killing blow leaves on the body.
const washes={fire:['#1c0d07',.46],ice:['#9fe4ff',.5],turn:['#fff1b8',.22],light:['#7fb8ff',.14]};
const order={cape:0,legUpper:1,legLower:1,armUpper:2,torso:3,armLower:4,head:5,weapon:6,shield:6};

function piece(c,set,view,A,B,len,scale){
  const box=set&&(set[view]||set.side||set.front);
  const angle=Math.atan2(B.y-A.y,B.x-A.x),span=Math.hypot(B.x-A.x,B.y-A.y);
  if(!box)return false;
  const [sheet,sx,sy,sw,sh,ax,ay]=box;
  c.save();c.translate(A.x,A.y);c.rotate(angle);
  c.scale(Math.max(.42,Math.min(1.1,span/(len||1)))*scale,scale);
  // Keep the light on top: do not let a limb turn upside down.
  if(Math.cos(angle)<0)c.scale(1,-1);
  c.drawImage(art.sheets[sheet],sx,sy,sw,sh,-ax/2,-ay/2,sw/2,sh/2);
  c.restore();return true;
}
function stick(c,kind,name,A,B,scale){
  const [light,dark]=plain[kind]||plain.zombie,w=thick[name]*scale;
  c.lineCap='round';
  for(const [col,k] of [[dark,1.35],[light,1]]){
    c.strokeStyle=col;c.lineWidth=w*2*k*.5;
    c.beginPath();c.moveTo(A.x,A.y);c.lineTo(B.x+.01,B.y);c.stroke();
  }
}
// Draw one body with the world position of its middle at the origin.
function paint(c,body,cx,cy){
  const {doll,kind}=body;
  if(doll.type.flat){
    const m=flat(doll.middle());
    c.save();c.translate(m.x-cx,m.y-cy);
    if(!paintMonsterDead(c,kind,body.angle)){
      const r=flatShadow[kind]||26;
      c.fillStyle='#191d24';
      c.beginPath();c.ellipse(0,-4,r,r*.48,0,0,Math.PI*2);c.fill();
    }
    c.restore();return;
  }
  const artKind=rigAlias[kind]||kind;
  const scale=doll.type.scale&&!art?doll.type.scale:1,set=art?.pieces[artKind];
  if(kind==='slime')return puddle(c,body,cx,cy);
  const list=doll.bones.map(b=>({b,A:flat(b.a),B:flat(b.b),d:(b.a.y+b.b.y)*.5+order[b.name]*3}));
  list.sort((u,v)=>u.d-v.d);
  for(const {b,A,B} of list){
    A.x-=cx;A.y-=cy;B.x-=cx;B.y-=cy;
    let view='side';
    if(b.wide){
      // Broad when the shoulders lie across the picture.
      const [s,t]=b.wide.map(flat);
      view=Math.hypot(s.x-t.x,s.y-t.y)>11?'front':'side';
    }
    if(!piece(c,set?.[b.name],view,A,B,b.len,scale))stick(c,kind,b.name,A,B,scale);
  }
}
function puddle(c,body,cx,cy){
  const {doll}=body,set=art?.pieces.slime,m=doll.middle(),low=doll.asleep||m.z<9;
  if(low){
    const x=m.x-cx,y=m.y*.5-cy,box=set?.puddle?.[body.shape%set.puddle.length];
    if(box){const [s,sx,sy,sw,sh,ax,ay]=box;c.drawImage(art.sheets[s],sx,sy,sw,sh,x-ax/2,y-ay/2,sw/2,sh/2)}
    else{c.fillStyle='#1f8f55d0';c.beginPath();c.ellipse(x,y,24,10,0,0,7);c.fill()}
  }
  for(const b of doll.bones){
    const p=flat(b.a),box=set?.blob?.[b.shape%set.blob.length];
    if(box){const [s,sx,sy,sw,sh,ax,ay]=box;c.drawImage(art.sheets[s],sx,sy,sw,sh,p.x-cx-ax/2,p.y-cy-ay/2,sw/2,sh/2)}
    else{c.fillStyle='#4fd486';c.beginPath();c.ellipse(p.x-cx,p.y-cy,5,4,0,0,7);c.fill()}
  }
}
function wash(c,body,w,h){
  const tone=washes[body.by];
  if(!tone)return;
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-atop';
  c.globalAlpha=tone[1];c.fillStyle=tone[0];c.fillRect(0,0,w,h);
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
}

export class Corpses{
  constructor({wall,onContact}={}){this.list=[];this.bits=[];this.wall=wall;this.onContact=onContact;this.scratch=null}
  add({id,kind,look,elite,x,y,angle,from,by},ms){
    const raw=look||kind;
    const key=raw==='ghoul'&&elite?'warden':raw;
    if(!KINDS[key])return;
    let seed=7;for(const ch of id+ms)seed=(seed*31+ch.charCodeAt(0))>>>0;
    // Screen y is half of ground y.
    const rigKey=rigAlias[key]||key;
    const doll=new Ragdoll({kind:key,x,y:y*2,angle,from,by,seed,rig:art?.rig?.[rigKey],wall:this.wall});
    const body={id,doll,kind:key,angle:angle??Math.PI/2,by,at:ms,last:ms,shape:seed%7,image:null,noise:0,dust:0};
    this.list.push(body);
    if(by==='ice')this.scatter('ice',x,y,8,ms,from);
    if(by==='fire')this.scatter('smoke',x,y,5,ms,from);
    if(KINDS[key].matter==='bone'&&by!=='ice')this.scatter('chip',x,y,by==='turn'?2:5,ms,from);
    return body;
  }
  // It has got up again, so there is no body any more.
  remove(id){this.list=this.list.filter(b=>b.id!==id)}
  // Small loose pieces that only fly and drop.
  scatter(type,x,y,n,ms,from){
    for(let i=0;i<n;i++){
      if(type==='dust'){
        const a=Math.random()*7,v=14+Math.random()*22;
        this.bits.push({type,x:x+Math.cos(a)*4,y,z:3,at:ms,shape:i,spin:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.5,vz:9,life:620});
        continue;
      }
      const a=from+(Math.random()-.5)*2.4,v=type==='smoke'?8:60+Math.random()*130;
      this.bits.push({type,x:x+(Math.random()-.5)*16,y,z:18+Math.random()*44,at:ms,shape:i,spin:Math.random()*7,
        vx:Math.cos(a)*v,vy:Math.sin(a)*v*.5,vz:type==='smoke'?26:90+Math.random()*130,life:type==='smoke'?1700:type==='ice'?5200:9000});
    }
    if(this.bits.length>90)this.bits.splice(0,this.bits.length-90);
  }
  advance(ms,few){
    const most=few?FEW:MOST;
    if(this.list.length>most)this.list.splice(0,this.list.length-most);
    this.list=this.list.filter(b=>ms-b.at<LIFE+FADE);
    for(const b of this.list){
      const dt=Math.max(0,Math.min(100,ms-b.last))/1000;b.last=ms;
      if(b.image)continue;
      b.doll.advance(dt);
      for(const hit of b.doll.contacts.splice(0))if(hit.speed>150&&ms-b.noise>70){
        b.noise=ms;this.onContact?.(b.doll.type.matter,hit,b.by,{x:hit.x,y:hit.y*.5});
        // The first hard landings raise dust.
        if(b.dust<3&&b.kind!=='slime'&&!few){b.dust++;this.scatter('dust',hit.x,hit.y*.5,3,ms,0)}
      }
      const ready=b.doll.type.flat?isMonsterAtlasReady(b.kind):!!art;
      if(b.doll.asleep&&(ready||ms-b.at>8000))this.bake(b);
    }
    for(let i=this.bits.length-1;i>=0;i--){
      const p=this.bits[i],t=ms-p.at;
      if(t>p.life){this.bits.splice(i,1);continue}
      const dt=Math.min(.05,Math.max(0,(ms-(p.last??p.at))/1000));p.last=ms;
      if(p.still)continue;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      if(p.type==='smoke'||p.type==='dust'){p.vz*=.99;continue}
      p.vz-=700*dt;p.spin+=dt*9;
      if(p.z<=1){p.z=1;if(p.vz<-60){p.vz*=-.32;p.vx*=.5;p.vy*=.5}else p.still=true}
    }
  }
  bounds(b){
    if(b.doll.type.flat){
      const q=flat(b.doll.middle()),s=b.doll.type.scale||1;
      const hw=Math.ceil(96*s),ht=Math.ceil(86*s),hb=Math.ceil(52*s);
      return {x:Math.floor(q.x-hw),y:Math.floor(q.y-ht),w:hw*2,h:ht+hb};
    }
    let l=1e9,t=1e9,r=-1e9,d=-1e9;
    for(const p of b.doll.p){const q=flat(p);l=Math.min(l,q.x);r=Math.max(r,q.x);t=Math.min(t,q.y);d=Math.max(d,q.y)}
    const m=b.kind==='boss'?46:30;
    return {x:Math.floor(l-m),y:Math.floor(t-m),w:Math.ceil(r-l+2*m),h:Math.ceil(d-t+2*m)};
  }
  render(b,canvas){
    const o=this.bounds(b);
    if(canvas.width!==o.w*2||canvas.height!==o.h*2){canvas.width=o.w*2;canvas.height=o.h*2}
    const c=canvas.getContext('2d');
    c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,canvas.width,canvas.height);
    c.setTransform(2,0,0,2,0,0);
    paint(c,b,o.x,o.y);wash(c,b,canvas.width,canvas.height);
    return o;
  }
  // A body at rest becomes one picture.
  bake(b){b.image=document.createElement('canvas');b.box=this.render(b,b.image)}
  shadow(c,b){
    c.fillStyle='#05070a3c';
    if(b.doll.type.flat){
      const m=b.doll.middle(),r=flatShadow[b.kind]||26;
      c.beginPath();c.ellipse(m.x,m.y*.5,r,r*.44,0,0,7);c.fill();
      return;
    }
    for(const n of b.doll.bones)if(n.name==='torso'||n.name==='head'||n.name==='legUpper'){
      const x=(n.a.x+n.b.x)/2,y=(n.a.y+n.b.y)/4;
      c.beginPath();c.ellipse(x,y,n.name==='torso'?17:9,n.name==='torso'?7:4,0,0,7);c.fill();
    }
  }
  // Bodies at rest and all shadows, under the living.
  ground(c,ms,visible){
    for(const b of this.list){
      const m=b.doll.middle();
      if(!visible({x:m.x,y:m.y*.5}))continue;
      c.globalAlpha=Math.min(1,Math.max(0,(LIFE+FADE-ms+b.at)/FADE));
      if(b.kind!=='slime')this.shadow(c,b);
      if(b.image)c.drawImage(b.image,b.box.x,b.box.y,b.box.w,b.box.h);
      c.globalAlpha=1;
    }
    this.specks(c,ms,visible,true);
  }
  // Bodies still falling, to be sorted among the living.
  falling(){return this.list.filter(b=>!b.image)}
  depth(b){return b.doll.middle().y*.5}
  draw(c,b){
    this.scratch||=document.createElement('canvas');
    const o=this.render(b,this.scratch);
    c.drawImage(this.scratch,o.x,o.y,o.w,o.h);
  }
  specks(c,ms,visible,still){
    for(const p of this.bits){
      if(!!p.still!==!!still||!visible(p))continue;
      const t=(ms-p.at)/p.life,y=p.y-p.z*.87,set=art?.pieces.shared?.[p.type];
      c.save();c.translate(p.x,y);
      if(p.type==='dust'){
        const r=5+13*Math.sqrt(t);
        c.globalAlpha=.34*(1-t);c.fillStyle='#b9a582';
        c.beginPath();c.ellipse(0,0,r,r*.55,0,0,7);c.fill();c.restore();continue;
      }
      c.globalAlpha=p.type==='smoke'?Math.max(0,.5*Math.sin(Math.PI*Math.min(1,t))):Math.min(1,(1-t)*4);
      if(p.type==='smoke')c.scale(.7+t*1.5,.7+t*1.5);else c.rotate(p.spin);
      if(set){const [s,sx,sy,sw,sh]=set[p.shape%set.length];c.drawImage(art.sheets[s],sx,sy,sw,sh,-sw/4,-sh/4,sw/2,sh/2)}
      else if(p.type==='smoke'){c.fillStyle='#2a2624';c.beginPath();c.arc(0,0,9,0,7);c.fill()}
      else{c.fillStyle=p.type==='ice'?'#bdeeffd8':'#e2d5b4';c.beginPath();c.moveTo(-4,0);c.lineTo(0,-2.2);c.lineTo(4,0);c.lineTo(0,1.8);c.fill()}
      c.restore();
    }
  }
}
