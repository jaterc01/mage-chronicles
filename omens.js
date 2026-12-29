// Signs on the ground and in the world that come from the rules: places about to be struck,
// poison pools, rifts, camp fires and waystones. Everything is drawn in world pixels.

const tau=Math.PI*2,clamp=v=>v<0?0:v>1?1:v,out=t=>1-(1-clamp(t))**3;
const iso=p=>({x:48*(p.x-p.y),y:24*(p.x+p.y)});
const rnd=(i,n=0)=>{const v=Math.sin(i*127.1+n*311.7)*43758.5453;return v-Math.floor(v)};
// The edge says danger in every look. The filling says what is coming.
const LOOKS={
  frost:{edge:'#ff6a5e',fill:'#8fdcff',light:'#86d4ff'},icefall:{edge:'#ff6a5e',fill:'#8fdcff',light:'#86d4ff'},
  shard:{edge:'#ff6a5e',fill:'#b8ecff',light:'#a8e4ff'},quake:{edge:'#ff6a5e',fill:'#e8d2a8',light:'#ffd9a0'},
  root:{edge:'#ff6a5e',fill:'#9fd05a',light:'#a6d860'},spore:{edge:'#ff6a5e',fill:'#c8f06a',light:'#c0f070'},
  blade:{edge:'#ff6a5e',fill:'#f1e6d2',light:'#ffe9c8'},blood:{edge:'#ff6a5e',fill:'#d8465a',light:'#ff6f7e'},
  goo:{edge:'#ff6a5e',fill:'#9be07a',light:'#b4f08c'},fire:{edge:'#ff6a5e',fill:'#ff9a3c',light:'#ff9a48'},
  web:{edge:'#ff6a5e',fill:'#e6e6f2',light:'#e2e4ff'},soul:{edge:'#ff6a5e',fill:'#a585ff',light:'#b79bff'},
  water:{edge:'#ff6a5e',fill:'#6fc7b8',light:'#9fe8d6'},
};
export const RIFT='#b06bff';
const LAST={blade:380,blood:480,goo:480,fire:760,web:800,soul:1000,water:800,frost:900,icefall:900,shard:700,quake:900,root:1100,spore:1300};

function diamond(c,r){c.beginPath();c.moveTo(0,-r*48);c.lineTo(r*96,0);c.lineTo(0,r*48);c.lineTo(-r*96,0);c.closePath()}
function glow(c,x,y,r,color,a){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');
  c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function shard(c,x,y,h,w,lean,fill,edge){
  c.beginPath();c.moveTo(x-w,y);c.lineTo(x+lean,y-h);c.lineTo(x+w,y);c.closePath();c.fillStyle=fill;c.fill();
  c.beginPath();c.moveTo(x-w,y);c.lineTo(x+lean,y-h);c.lineTo(x-w*.1,y);c.closePath();c.fillStyle=edge;c.fill();
}
export function flame(c,ms,size=1,seed=0){
  c.save();c.globalCompositeOperation='lighter';
  glow(c,0,-12*size,58*size,'#ff8a34',.42+.08*Math.sin(ms*.011+seed));
  for(let i=0;i<9;i++){
    const life=((ms*.0011*(1+rnd(i)*.5)+rnd(i,2))%1),x=(rnd(i,3)-.5)*22*size*(1-life*.7)+Math.sin(ms*.006+i)*3*size,y=-life*46*size,r=(11*(1-life)+2)*size;
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,life<.35?'#fff3b8':'#ffb648');g.addColorStop(.5,'#ff7a22b0');g.addColorStop(1,'#d8320000');
    c.globalAlpha=1-life;c.fillStyle=g;c.beginPath();c.ellipse(x,y,r*.75,r*1.25,0,0,tau);c.fill();
  }
  c.fillStyle='#ffc266';
  for(let i=0;i<5;i++){
    const life=(ms*.0005+rnd(i,5))%1;c.globalAlpha=(1-life)*.9;
    c.fillRect((rnd(i,6)-.5)*30*size+Math.sin(ms*.003+i*2)*8,-20-life*76*size,1.7,1.7);
  }
  c.restore();
}

// What a monster leaves behind: fire, webs, spores. The red rim says that it hurts.
function remains(c,f,ms,time){
  const p=iso(f),left=clamp((f.until-time)/700),in_=out((time-f.from)/350),look=LOOKS[f.look]||LOOKS.fire,R=f.r+.42;
  c.save();c.translate(p.x,p.y);c.scale(in_,in_);
  diamond(c,R);c.globalAlpha=.2*left;c.fillStyle=f.look==='fire'?'#5a1606':f.look==='web'?'#8a8a9c':'#4c5a16';c.fill();
  c.globalAlpha=.75*left;c.strokeStyle=look.edge;c.lineWidth=1.8;c.setLineDash([7,6]);c.stroke();c.setLineDash([]);
  const spots=f.r?[[0,0],[-.75,-.2],[.7,.15],[.1,.75],[-.1,-.75]]:[[0,0]];
  if(f.look==='fire')for(const [i,[u,v]] of spots.entries()){c.save();c.translate(48*(u-v),24*(u+v));c.globalAlpha=left;flame(c,ms,(i?.42:.55)*left,i*7+f.x);c.restore()}
  else if(f.look==='web'){
    c.strokeStyle='#f0f0ff';c.lineWidth=1.2;c.globalAlpha=.75*left;
    for(let i=0;i<10;i++){const a=i*tau/10+.2;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*R*70,Math.sin(a)*R*35);c.stroke()}
    for(let j=1;j<5;j++){c.beginPath();for(let i=0;i<=10;i++){const a=i*tau/10+.2;c.lineTo(Math.cos(a)*R*15*j,Math.sin(a)*R*7.5*j)}c.stroke()}
  }else{
    c.globalCompositeOperation='lighter';
    for(let i=0;i<9;i++){const life=(ms*.0005+rnd(i))%1;glow(c,(rnd(i,1)-.5)*R*110,(rnd(i,2)-.5)*R*55-life*26,16+14*rnd(i,3),'#b8dc52',.34*left*Math.sin(Math.PI*life))}
  }
  c.restore();
}
export function createOmens(){
  const bursts=[];let seen=-1;
  return {
    // Places on the way to being struck now, for tests and for the camera.
    get bursts(){return bursts},
    hear(events,ms){
      // Old news, or a world that has started again: nothing of it is shown.
      const last=events.at(-1)?.id;
      if(last===undefined)return;
      if(seen<0||last<seen){seen=last;return}
      for(const e of events){
        if(e.id<=seen)continue;seen=e.id;
        if(e.type==='burst')bursts.push({kind:e.look,r:e.area,...iso(e),at:ms,n:e.id,last:LAST[e.look]||800});
        else if(e.type==='blast'&&(e.skill==='nova'||e.skill==='venom'))bursts.push({kind:e.skill,r:e.area,...iso(e),at:ms,n:e.id,last:e.skill==='nova'?1000:600});
        else if(e.type==='stone'||e.type==='riftclose'||e.type==='riftopen')bursts.push({kind:'ring',color:e.type==='stone'?'#7fe8ff':RIFT,...iso(e),at:ms,n:e.id,last:1500});
        else if(e.type==='ambush')bursts.push({kind:'splash',...iso({x:e.fromX??e.x,y:e.fromY??e.y}),at:ms,n:e.id,last:700});
        else if(e.type==='crack')bursts.push({kind:'chips',...iso({x:e.x,y:e.y}),at:ms,n:e.id,last:700});
        else if(e.type==='dodge')for(let i=0;i<4;i++)bursts.push({kind:'dash',...iso({x:e.fromX+(e.x-e.fromX)*i/4,y:e.fromY+(e.y-e.fromY)*i/4}),at:ms+i*35,n:e.id+i,last:420});
        else if(e.type==='graze')bursts.push({kind:'ring',color:'#7fe8ff',...iso({x:e.x,y:e.y}),at:ms,n:e.id,last:700});
        else if(['boon','triumph','rival','revenge'].includes(e.type))bursts.push({kind:'ring',color:e.type==='rival'?'#ff5a3c':'#ffd98a',...iso({x:e.x,y:e.y}),at:ms,n:e.id,last:1300});
        else if(e.type==='drift'||e.type==='rise'&&e.from)bursts.push({kind:'mist',...iso({x:e.x,y:e.y}),at:ms,n:e.id,last:800});
        else if(e.type==='howl')bursts.push({kind:'howl',...iso({x:e.x,y:e.y}),at:ms,n:e.id,last:800});
        else if(e.type==='roar')bursts.push({kind:'roar',...iso({x:e.fromX??e.x,y:e.fromY??e.y}),at:ms,n:e.id,last:900});
      }
      while(bursts.length>60)bursts.shift();
    },
    ground(c,state,ms,time){
      for(const f of state.fields||[]){
        if(f.foe){remains(c,f,ms,time);continue}
        const p=iso(f),left=clamp((f.until-time)/900),in_=out((time-f.from)/500);
        c.save();c.translate(p.x,p.y);c.scale(in_,in_);
        // A pool with a rim of foam. The corners of the struck square are rounded off.
        const R=(f.r+.5)*96;
        c.beginPath();
        for(let i=0;i<=40;i++){const a=i*tau/40,q=1/Math.max(.72,(Math.abs(Math.cos(a))+Math.abs(Math.sin(a)))*.78),j=q*(.9+.05*Math.sin(a*7+ms*.0016)+.03*Math.sin(a*3-ms*.001));c.lineTo(Math.cos(a)*R*j,Math.sin(a)*R*.5*j)}
        c.closePath();
        const pool=c.createRadialGradient(0,0,0,0,0,R);pool.addColorStop(0,'#5f9a22');pool.addColorStop(.6,'#2f5a18');pool.addColorStop(1,'#17310e');
        c.globalAlpha=.62*left;c.fillStyle=pool;c.fill();c.globalAlpha=.8*left;c.lineWidth=2.4;c.strokeStyle='#b6f26a';c.stroke();
        c.globalCompositeOperation='lighter';glow(c,0,0,R*.75,'#7fe043',.28*left);
        for(let i=0;i<16;i++){
          const u=(rnd(i)-.5)*2*(f.r+.3),v=(rnd(i,1)-.5)*2*(f.r+.3),life=(ms*.0009*(1+rnd(i,2))+rnd(i,3))%1,x=48*(u-v),y=24*(u+v);
          c.globalAlpha=(1-life)*.75*left;c.strokeStyle='#c6ff7e';c.lineWidth=1.6;c.beginPath();c.ellipse(x,y-life*16,2+life*7,1.4+life*4.6,0,0,tau);c.stroke();
        }
        c.restore();
      }
      for(const z of state.zones||[]){
        const p=iso(z),look=LOOKS[z.look]||LOOKS.quake,k=clamp((time-z.from)/(z.at-z.from)),R=z.r+.5;
        c.save();c.translate(p.x,p.y);
        diamond(c,R);c.globalAlpha=.16+.12*k;c.fillStyle='#c8201a';c.fill();
        // It fills from the middle. When it reaches the edge, it strikes.
        diamond(c,R*k);c.globalAlpha=.34+.2*k;c.fillStyle=look.fill;c.fill();
        diamond(c,R);c.globalAlpha=1;c.strokeStyle='#1a0808';c.lineWidth=5;c.stroke();
        c.strokeStyle=k>.78&&Math.sin(ms*.04)>0?'#fff4d8':look.edge;c.lineWidth=2.6;c.stroke();
        c.restore();
      }
      for(const b of bursts){
        const t=(ms-b.at)/b.last;if(t<0||t>=1)continue;
        c.save();c.translate(b.x,b.y);
        if(b.kind==='quake'){
          c.globalAlpha=.75*(1-t);c.strokeStyle='#120c08';c.lineWidth=4;
          for(let i=0;i<9;i++){const a=i*tau/9+rnd(b.n)*2;c.beginPath();let x=0,y=0;for(let j=1;j<5;j++){x=Math.cos(a+(rnd(i,j)-.5)*.6)*j*48*(b.r+.4)/3;y=Math.sin(a+(rnd(i,j)-.5)*.6)*j*24*(b.r+.4)/3;c.lineTo(x,y)}c.stroke()}
        }
        c.globalCompositeOperation='lighter';
        const ring=out(t*1.5),color=b.color||LOOKS[b.kind]?.light||(b.kind==='nova'?'#8fdcff':b.kind==='venom'?'#9be84e':'#ffd9a0'),R=(b.r??1.2)+.5;
        if(b.kind==='howl')for(let i=0;i<2;i++){const q=clamp(t*1.5-i*.25);c.globalAlpha=(1-q)*.5*(q>0);c.strokeStyle='#ffc6a0';c.lineWidth=2.5;c.beginPath();c.ellipse(0,-20,q*130,q*65,0,0,tau);c.stroke()}
        else if(!['splash','roar','chips','mist','dash'].includes(b.kind)){
          glow(c,0,0,R*78,color,.6*(1-t)**2);
          c.globalAlpha=(1-t)**1.6;c.strokeStyle=color;c.lineWidth=9*(1-t)+1;c.beginPath();c.ellipse(0,0,R*78*ring,R*39*ring,0,0,tau);c.stroke();
        }
        if(b.kind==='roar')for(let i=0;i<3;i++){const q=clamp(t*1.6-i*.2);c.globalAlpha=(1-q)*.6*(q>0);c.strokeStyle='#ffb08a';c.lineWidth=4;c.beginPath();c.ellipse(0,-30,q*230,q*115,0,0,tau);c.stroke()}
        c.restore();
      }
    },
    // Upright parts, sorted with the actors by whoever calls this.
    burst(c,b,ms){
      const t=(ms-b.at)/b.last;if(t<0||t>=1)return;
      const up=out(t*5),fade=1-clamp((t-.55)/.45),R=(b.r??1)+.3;
      c.save();
      if(['frost','icefall','shard','nova'].includes(b.kind)){
        const n=b.kind==='nova'?26:7+b.r*5;
        for(let i=0;i<n;i++){
          const a=i*2.399+b.n,q=b.kind==='nova'?.45+.55*rnd(i,4):Math.sqrt((i+.5)/n),x=Math.cos(a)*q*R*72,y=Math.sin(a)*q*R*36,h=(26+36*rnd(i,1))*up*(b.kind==='nova'?1:1.15-q*.5);
          c.globalAlpha=fade;shard(c,x,y,h,5+5*rnd(i,2),(rnd(i,3)-.5)*18+x*.12,'#6cc3f2','#e2f8ff');
        }
        if(b.kind==='icefall'&&t<.16){c.globalAlpha=1;shard(c,0,0,-120,0,0,'#fff','#fff');c.fillStyle='#d6f4ff';c.beginPath();c.moveTo(-9,-150);c.lineTo(9,-150);c.lineTo(0,-6);c.fill()}
      }else if(b.kind==='root'){
        c.lineCap='round';
        for(let i=0;i<9;i++){
          const a=i*2.399+b.n,q=Math.sqrt((i+.5)/9)*R,x=Math.cos(a)*q*62,y=Math.sin(a)*q*31,h=(34+34*rnd(i,1))*up*(1-clamp((t-.7)/.3)),s=rnd(i,2)>.5?1:-1;
          for(const [w,col] of [[9,'#22150c'],[6,'#5d3d22'],[2,'#94683a']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+s*16,y-h*.6,x-s*5,y-h);c.stroke()}
        }
      }else if(b.kind==='blade'||b.kind==='blood'||b.kind==='goo'){
        // One quick slash across the tile.
        c.globalCompositeOperation='lighter';c.lineCap='round';
        const s=b.n%2?1:-1,q=out(t*2.4),col=LOOKS[b.kind].fill;
        for(const [w,v] of [[9,.25],[3.4,.95]]){c.globalAlpha=v*(1-t);c.lineWidth=w*(1-t*.6);c.strokeStyle=col;c.beginPath();c.moveTo(-s*34,-34);c.quadraticCurveTo(s*4,-30+14*q,-s*34+s*70*q,-34+38*q);c.stroke()}
      }else if(b.kind==='fire'){
        c.globalAlpha=1-t;flame(c,ms,.7+.5*(1-t),b.n);
      }else if(b.kind==='soul'||b.kind==='mist'){
        c.globalCompositeOperation='lighter';const col=b.kind==='mist'?'#b9c8d8':'#9a7cff';
        for(let i=0;i<12;i++){const a=i*2.4,q=Math.sqrt((i+.5)/12)*R;glow(c,Math.cos(a)*q*58,Math.sin(a)*q*29-t*70*(.4+rnd(i)),12+18*rnd(i,1),col,.5*(1-t))}
      }else if(b.kind==='dash'){
        c.globalCompositeOperation='lighter';
        glow(c,0,-34,30,'#7fd8ff',.5*(1-t));glow(c,0,-60,20,'#c9f1ff',.35*(1-t));glow(c,0,-8,26,'#4aa8ff',.4*(1-t));
      }else if(b.kind==='web'){
        c.strokeStyle='#f2f2ff';c.lineWidth=1.3;c.globalAlpha=(1-t)*.9;
        for(let i=0;i<9;i++){const a=i*tau/9;c.beginPath();c.moveTo(0,-46*(1-up));c.lineTo(Math.cos(a)*R*66*up,Math.sin(a)*R*33*up);c.stroke()}
      }else if(b.kind==='chips'){
        for(let i=0;i<13;i++){const a=i*2.4,h=30+Math.sin(Math.PI*clamp(t*1.25))*(16+30*rnd(i,1))-t*30,s=2.4+4*rnd(i,2);c.globalAlpha=1-t;c.fillStyle=i%2?'#d8cdb8':'#8b8274';c.fillRect(Math.cos(a)*(12+52*out(t*1.6)*(.5+rnd(i))),Math.sin(a)*(8+20*t)-h,s,s*.8)}
      }else if(b.kind==='spore'||b.kind==='venom'){
        c.globalCompositeOperation='lighter';
        for(let i=0;i<20;i++){const a=i*2.4,q=Math.sqrt((i+.5)/20)*R*out(t*2.2);glow(c,Math.cos(a)*q*76,Math.sin(a)*q*38-t*46*rnd(i),18+30*rnd(i,1),'#a8d84a',.32*(1-t))}
      }else if(b.kind==='quake'){
        for(let i=0;i<16;i++){const a=i*2.4,q=(.3+rnd(i))*R,h=Math.sin(Math.PI*clamp(t*1.5))*(26+50*rnd(i,1)),s=3+6*rnd(i,2);c.globalAlpha=1-t;c.fillStyle=i%2?'#7a6a58':'#4c4038';c.fillRect(Math.cos(a)*q*66*out(t*2),Math.sin(a)*q*33-h,s,s*.8)}
      }else if(b.kind==='splash'||b.kind==='water'){
        for(let i=0;i<18;i++){const a=i*2.4,h=Math.sin(Math.PI*clamp(t*1.3))*(24+42*rnd(i,1));c.globalAlpha=(1-t)*.85;c.fillStyle=i%3?'#9fd8b8':'#e2fff0';c.beginPath();c.ellipse(Math.cos(a)*(10+44*t*(1+rnd(i))),Math.sin(a)*(5+22*t)-h,2.4,3.6,0,0,tau);c.fill()}
      }
      c.restore();
    },
    // A tear in the air: a dark deep with slow stars, and a rim of light that never rests.
    rift(c,r,ms,time){
      const p=.5+.5*Math.sin(ms*.004),s=r.open?1.22:.88+.04*p,s2=ms*.001;
      const edge=(w,h)=>{
        c.beginPath();
        const n=22,at=i=>{const a=i*tau/n-tau/4,q=Math.abs(Math.cos(a))**1.35*Math.sign(Math.cos(a)),j=1+.11*Math.sin(a*3+s2*2.1)+.08*Math.sin(a*7-s2*3.4);return [q*w*j,Math.sin(a)*h*(1+.04*Math.sin(s2*2+a*2))]};
        let [px,py]=at(0);const [qx,qy]=at(n-1);c.moveTo((px+qx)/2,(py+qy)/2);
        for(let i=1;i<=n;i++){const [x,y]=at(i);c.quadraticCurveTo(px,py,(px+x)/2,(py+y)/2);px=x;py=y}
        c.closePath();
      };
      c.save();
      // Its light and its cracks on the ground.
      c.save();c.scale(1,.5);c.globalCompositeOperation='lighter';glow(c,0,0,r.open?170:110,RIFT,.4+.15*p);
      c.lineCap='round';
      for(let i=0;i<7;i++){
        const a=i*tau/7+.4;c.beginPath();c.moveTo(Math.cos(a)*14,Math.sin(a)*14);
        for(let j=1;j<4;j++)c.lineTo(Math.cos(a+(rnd(i,j)-.5)*.7)*(14+j*(r.open?24:14)),Math.sin(a+(rnd(i,j)-.5)*.7)*(14+j*(r.open?24:14)));
        for(const [w,v] of [[7,.16],[2.4,.7]]){c.globalAlpha=v*(.6+.4*Math.sin(s2*3+i));c.lineWidth=w;c.strokeStyle='#c48bff';c.stroke()}
      }
      c.restore();
      c.translate(0,-66*s);c.scale(s,s);
      c.save();c.globalCompositeOperation='lighter';glow(c,0,0,104,RIFT,.42+.14*p);c.restore();
      edge(27,62);
      const deep=c.createRadialGradient(0,4,2,0,0,60);
      deep.addColorStop(0,'#05020c');deep.addColorStop(.45,'#1b0a3a');deep.addColorStop(.8,'#5a22a8');deep.addColorStop(1,'#a55cff');
      c.fillStyle=deep;c.fill();
      c.save();c.clip();c.globalCompositeOperation='lighter';
      for(let i=0;i<3;i++){
        // Arms of a slow whirl.
        c.beginPath();
        for(let k=0;k<=18;k++){const q=k/18,a=i*tau/3-s2*1.1+q*4.2;c.lineTo(Math.cos(a)*q*30,Math.sin(a)*q*62)}
        c.globalAlpha=.4;c.lineWidth=5;c.strokeStyle='#7a3ae0';c.stroke();c.globalAlpha=.55;c.lineWidth=1.4;c.strokeStyle='#d9b8ff';c.stroke();
      }
      for(let i=0;i<16;i++){c.globalAlpha=.35+.65*Math.max(0,Math.sin(s2*2+i*1.9));c.fillStyle='#f3e8ff';c.fillRect((rnd(i,1)-.5)*46,(rnd(i,2)-.5)*108,1.5,1.5)}
      c.restore();
      c.globalCompositeOperation='lighter';edge(27,62);
      for(const [w,v,col] of [[13,.16,'#a34dff'],[6,.4,'#b56cff'],[2.2,1,'#f0dcff']]){c.globalAlpha=v;c.lineWidth=w;c.strokeStyle=col;c.stroke()}
      for(let i=0;i<14;i++){
        // What lies around is drawn in, faster and faster.
        const q=(s2*.55+rnd(i))%1,a=i*2.4+q*2.2,d=(1-q*q)*(r.open?120:76)+10;
        c.globalAlpha=Math.min(1,q*2);c.lineWidth=1.2+q*1.4;c.strokeStyle=i%3?'#c79bff':'#ffffff';
        c.beginPath();c.moveTo(Math.cos(a)*d*.8,Math.sin(a)*d*.72);c.lineTo(Math.cos(a+.09)*(d-9)*.8,Math.sin(a+.09)*(d-9)*.72);c.stroke();
      }
      c.restore();
    },
    // The runes of a stone that has been touched, over its own picture.
    stone(c,lit,ms){
      c.save();c.globalCompositeOperation='lighter';
      const p=.75+.25*Math.sin(ms*.0022),col=lit?'#6fe6ff':'#54708a';
      c.strokeStyle=col;c.lineWidth=2;c.globalAlpha=lit?p:.35;
      for(let i=0;i<4;i++){const y=-34-i*18;c.beginPath();c.moveTo(-5,y);c.lineTo(3,y-6);c.lineTo(-3,y-11);c.stroke()}
      if(lit){
        glow(c,0,-60,78,col,.26*p);
        for(let i=0;i<7;i++){const q=(ms*.0004+rnd(i))%1;c.globalAlpha=(1-q)*.9;c.fillStyle='#d2f8ff';c.fillRect(Math.cos(i*2.4)*24,-q*120,2,2)}
      }
      c.restore();
    },
    lights(add,state,ms,time){
      for(const z of state.zones||[]){const p=iso(z);add(p.x,p.y,(z.r+1)*110,'#ff5a48',.35*clamp((time-z.from)/400))}
      for(const f of state.fields||[]){const p=iso(f);add(p.x,p.y,(f.r+1)*100,f.foe?LOOKS[f.look]?.light||'#ff9a48':'#86e048',f.look==='web'?.2:.6)}
      if(state.rift){const p=iso(state.rift);add(p.x,p.y-30,state.rift.open?430:300,RIFT,.85+.1*Math.sin(ms*.004))}
      for(let i=bursts.length-1;i>=0;i--){
        const b=bursts[i],t=(ms-b.at)/b.last;if(t>=1){bursts.splice(i,1);continue}
        if(t>=0&&!['roar','splash','chips','mist','howl'].includes(b.kind))add(b.x,b.y,((b.r??1.5)+1.4)*120,b.color||LOOKS[b.kind]?.light||(b.kind==='venom'?'#9be84e':'#8fdcff'),1.1*(1-t)**2);
      }
    },
  };
}
