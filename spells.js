// Spell art. Film strips and ice come from art/fx; circles, glows and rays are painted once at start.
// Everything is a pure function of time, so a slow frame never leaves a particle behind.
const tau=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const out=t=>1-(1-clamp(t))**3;
const back=t=>{t=clamp(t)-1;return 1+2.7*t*t*t+1.7*t*t};
const roll=n=>{n=Math.sin(n*127.1+11.7)*43758.5453;return n-Math.floor(n)};
export const hue={fire:'#ff7a26',light:'#3f93ff',ice:'#6fd6ff',turn:'#ffd45b',heal:'#67f79d',summon:'#3fe6d6',
  drain:'#58a8ff',level:'#ffdc70',hurt:'#ff5a4c',attack:'#ffe9c4',kill:'#b9d2ec',drink:'#ff8f7a',loot:'#ffe07a',ember:'#ff9b3d',aegis:'#ffd98a',rise:'#9a7cff',
  siphon:'#ff4a7d',root:'#8fd84a',rally:'#ffbf47',chain:'#b79dff',mend:'#8dffa6',meteor:'#ff6a2a',wraith:'#a184ff',drake:'#ff8a3a',
  venom:'#9be84e',nova:'#8fdcff',marshwisp:'#5fffc8',wyrm:'#7fd0ff'};
// Newer spells share the gestures and the gathering light of an older one.
export const kin={blaze:'fire',frost:'ice',aegis:'turn',siphon:'light',chain:'light',root:'summon',rally:'turn',mend:'heal',meteor:'turn',venom:'fire',nova:'turn'};
const REACH=170; // Five tiles across, seen from above at an angle.
const strips={boom:[192,192,8,16],ball:[160,96,4,8],wisp:[64,128,8,8]};
const ice={spike:[[0,0,192,256],[192,0,192,256],[384,0,192,256]],back:[0,256,256,288],front:[256,256,256,288],
  shard:[[576,0,64,64],[640,0,64,64],[704,0,64,64],[768,0,64,64]],star:[576,64,192,192],feather:[768,64,64,192]};

const art={},cache=new Map();
let loading;
export function loadArt(){
  if(loading||typeof Image==='undefined')return;
  loading=true;
  for(const k of ['boom','ball','wisp','ice']){
    const i=new Image();
    i.src=new URL('./fx-'+k+'.webp',import.meta.url).href;
    // Without the picture the glows below still tell the story.
    i.decode().then(()=>createImageBitmap(i)).then(b=>{
      art[k]=b;
      if(k==='wisp')for(const c of ['heal','summon','turn','drain','ember','kill','siphon','wraith','marshwisp'])later(()=>wisps(c));
    }).catch(()=>{});
  }
  // Paint the rest in small idle steps, so that the first spell does not stutter.
  for(const k of Object.keys(figures))later(()=>circle(k));
  for(const k of Object.keys(hue))later(()=>{glow(hue[k]);dot(hue[k])});
  for(const k of ['fire','light','ice','heal','level','attack'])later(()=>ray(hue[k]));
  for(const k of ['fire','light','turn','level','kill','attack','ice'])later(()=>shock(hue[k]));
  for(const k of ['turn','level','heal','summon'])later(()=>shaft(hue[k]));
  later(bolt);
  for(const k of ['siphon','chain','rally','mend','meteor'])later(()=>shock(hue[k]));
  for(const paint of [scorch,cracks,rime,vine,flag,rock])later(paint);
}
const queue=[];
function later(paint){
  queue.push(paint);
  if(queue.length>1)return;
  const next=()=>{queue[0]();queue.shift();if(queue.length)setTimeout(next,24)};
  setTimeout(next,300);
}
function made(key,w,h,paint){
  let i=cache.get(key);
  if(!i){
    i=document.createElement('canvas');i.width=w;i.height=h;
    const c=i.getContext('2d');c.translate(w/2,h/2);paint(c,w,h);cache.set(key,i);
  }
  return i;
}
const glow=color=>made('glow'+color,96,96,c=>{
  const g=c.createRadialGradient(0,0,0,0,0,48);
  for(const [p,a] of [[0,'ff'],[.12,'d8'],[.3,'70'],[.55,'26'],[.8,'08'],[1,'00']])g.addColorStop(p,color+a);
  c.fillStyle=g;c.fillRect(-48,-48,96,96);
});
// Blue spells have a cold core, the others a warm one.
const cold=color=>color===hue.light||color===hue.ice;
const dot=color=>made('dot'+color,24,24,c=>{
  const g=c.createRadialGradient(0,0,0,0,0,12);
  g.addColorStop(0,cold(color)?'#fbfdff':'#fffdf2');g.addColorStop(.28,cold(color)?'#cfe6ff':'#fff4cf');g.addColorStop(.45,color+'c0');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(-12,-12,24,24);
});
// A comet pointing right. Its head is at the right end.
const ray=color=>made('ray'+color,128,24,c=>{
  for(const [h,a] of [[11,.28],[6,.5],[2.6,1]]){
    const g=c.createLinearGradient(-64,0,60,0);
    g.addColorStop(0,color+'00');g.addColorStop(.7,color+'90');g.addColorStop(.95,a===1?'#ffffff':color);g.addColorStop(1,color+'00');
    c.globalAlpha=a;c.fillStyle=g;c.beginPath();c.moveTo(-64,0);c.quadraticCurveTo(30,-h,62,0);c.quadraticCurveTo(30,h,-64,0);c.fill();
  }
});
// The magic arrow: a bright head, a thin shaft and two swept vanes of light.
const bolt=()=>made('bolt',176,72,c=>{
  c.lineCap=c.lineJoin='round';
  const shape=()=>{
    c.beginPath();c.moveTo(80,0);c.lineTo(44,-15);c.quadraticCurveTo(52,-5,46,-3);c.lineTo(-40,-1.6);
    c.lineTo(-40,1.6);c.lineTo(46,3);c.quadraticCurveTo(52,5,44,15);c.closePath();
  };
  const vanes=()=>{
    for(const s of [-1,1])for(const [x,h] of [[-22,17],[-42,13]]){
      c.beginPath();c.moveTo(x+18,s*2);c.quadraticCurveTo(x-6,s*4,x-26,s*h);c.quadraticCurveTo(x-10,s*3,x-2,s*2);c.closePath();c.fill();
    }
  };
  c.shadowColor='#1d6dff';c.shadowBlur=14;c.fillStyle='#2f86ff';shape();c.fill();c.fill();vanes();
  c.shadowBlur=5;c.shadowColor='#7cc0ff';c.fillStyle='#8cc8ff';c.save();c.scale(.96,.72);shape();c.fill();c.restore();
  c.shadowBlur=0;c.fillStyle='#fafdff';c.save();c.translate(4,0);c.scale(.9,.4);shape();c.fill();c.restore();
});
const shock=color=>made('shock'+color,256,256,c=>{
  const g=c.createRadialGradient(0,0,70,0,0,126);
  g.addColorStop(0,color+'00');g.addColorStop(.55,color+'2e');g.addColorStop(.82,color+'c8');g.addColorStop(.88,cold(color)?'#e6f3ff':'#fffbe8');g.addColorStop(.93,color+'90');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(-128,-128,256,256);
});
const shaft=color=>made('shaft'+color,128,256,(c,w,h)=>{
  const g=c.createLinearGradient(-64,0,64,0);
  for(const [p,a] of [[0,'00'],[.18,'12'],[.34,'55'],[.44,'c0'],[.56,'c0'],[.66,'55'],[.82,'12'],[1,'00']])g.addColorStop(p,color+a);
  c.fillStyle=g;c.fillRect(-64,-h/2,w,h);
  const m=c.createLinearGradient(-22,0,22,0);
  m.addColorStop(0,'#fffbe600');m.addColorStop(.5,'#fffdf4');m.addColorStop(1,'#fffbe600');
  c.fillStyle=m;c.fillRect(-22,-h/2,44,h);
  // Fade out toward the sky.
  c.globalCompositeOperation='destination-in';
  const v=c.createLinearGradient(0,-h/2,0,h/2);
  v.addColorStop(0,'#0000');v.addColorStop(.45,'#000a');v.addColorStop(.92,'#000');v.addColorStop(1,'#0008');
  c.fillStyle=v;c.fillRect(-64,-h/2,w,h);
});
// Each school has its own figure inside two rings of invented letters.
const figures={fire:[3,1],light:[4,1],ice:[6,2],turn:[8,3],heal:[6,1],summon:[5,2],level:[8,3],siphon:[3,1],root:[7,3],rally:[4,1]};
const drawn={chain:'light',mend:'heal',meteor:'fire',blaze:'fire',frost:'ice',venom:'root',nova:'ice'};
const circle=kind=>made('circle'+kind,320,320,c=>{
  const color=hue[kind],[n,skip]=figures[kind];
  c.strokeStyle=color;c.lineCap=c.lineJoin='round';
  const stroke=(w,a,draw)=>{for(const [k,b] of [[4.5,.16],[2.2,.3],[1,1]]){c.lineWidth=w*k;c.globalAlpha=a*b;c.beginPath();draw();c.stroke()}};
  const ring=(r,w,a=1)=>stroke(w,a,()=>c.arc(0,0,r,0,tau));
  ring(150,2.6);ring(143,1,.7);ring(114,2);ring(108,.8,.6);ring(46,1.6);
  stroke(1.8,1,()=>{for(let s=0;s<skip&&s<n;s++)for(let i=0;i<=n;i++){
    const a=((i*skip+s)%n)*tau/n-tau/4;c[i?'lineTo':'moveTo'](Math.cos(a)*107,Math.sin(a)*107);
  }});
  for(let i=0;i<n;i++){
    const a=i*tau/n-tau/4;
    stroke(1.6,1,()=>c.arc(Math.cos(a)*107,Math.sin(a)*107,9,0,tau));
  }
  // The letters are strokes between nine points, chosen by a fixed seed.
  const letters=26;
  for(let i=0;i<letters;i++){
    c.save();c.rotate(i*tau/letters);c.translate(0,-128.5);
    stroke(1.7,.95,()=>{
      for(let j=0;j<3;j++){
        const p=q=>[(Math.floor(roll(i*9+j*3+q+n*31)*3)-1)*5,(Math.floor(roll(i*7+j*5+q+n*17)*3)-1)*6];
        c.moveTo(...p(0));c.lineTo(...p(1));
      }
    });
    c.restore();
  }
  c.globalAlpha=.5;c.drawImage(glow(color),-60,-60,120,120);
});
const wisps=kind=>art.wisp&&made('wisp'+kind,512,128,(c,w,h)=>{
  c.drawImage(art.wisp,-w/2,-h/2);
  c.globalCompositeOperation='source-atop';
  const g=c.createLinearGradient(0,-h/2,0,h/2);
  g.addColorStop(0,hue[kind]);g.addColorStop(.6,hue[kind]);g.addColorStop(.86,'#fffdf0');
  c.globalAlpha=.8;c.fillStyle=g;c.fillRect(-w/2,-h/2,w,h);
});
const scorch=()=>made('scorch',160,160,c=>{
  for(let i=0;i<46;i++){
    const a=i*2.4,r=roll(i)*46,s=14+roll(i+90)*26,g=c.createRadialGradient(0,0,0,0,0,s);
    g.addColorStop(0,'#120a0670');g.addColorStop(1,'#120a0600');
    c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r);c.fillStyle=g;c.fillRect(-s,-s,s*2,s*2);c.restore();
  }
});
const cracks=()=>made('cracks',160,160,c=>{
  c.lineCap='round';
  for(const [w,color] of [[6,'#ff541838'],[3,'#ff8a2c80'],[1.2,'#ffe49a']]){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();
    for(let i=0;i<9;i++){
      let a=i*tau/9+roll(i)*.5,x=Math.cos(a)*8,y=Math.sin(a)*8;c.moveTo(x,y);
      for(let j=0;j<4;j++){a+=(roll(i*5+j)-.5)*1.3;x+=Math.cos(a)*13;y+=Math.sin(a)*13;c.lineTo(x,y)}
    }
    c.stroke();
  }
});
const rime=()=>made('rime',192,192,c=>{
  const g=c.createRadialGradient(0,0,0,0,0,92);
  g.addColorStop(0,'#dff6ffb8');g.addColorStop(.5,'#a7dcf580');g.addColorStop(1,'#8fd0f000');
  c.fillStyle=g;c.fillRect(-96,-96,192,192);
  c.lineCap='round';
  const fern=(len,w,depth)=>{
    c.lineWidth=w;c.beginPath();c.moveTo(0,0);c.lineTo(len,0);c.stroke();
    if(depth)for(let i=1;i<6;i++)for(const s of [-1,1]){
      c.save();c.translate(len*i/6,0);c.rotate(s*1.02);fern(len*.3*(1-i/8),w*.6,depth-1);c.restore();
    }
  };
  for(let i=0;i<9;i++){
    c.save();c.rotate(i*tau/9+roll(i)*.4);c.strokeStyle=i%2?'#ffffffd0':'#d3f3ffc0';fern(52+roll(i+5)*34,1.7,2);c.restore();
  }
});

// A thorny shoot, rooted at the bottom edge.
const vine=()=>made('vine',96,160,c=>{
  c.lineCap=c.lineJoin='round';
  const path=()=>{c.beginPath();c.moveTo(4,78);c.bezierCurveTo(-34,34,34,4,4,-34);c.bezierCurveTo(-14,-62,-34,-50,-27,-36);c.bezierCurveTo(-22,-27,-12,-34,-16,-40)};
  for(const [w,color] of [[13,'#10200d'],[9,'#2f5a22'],[4,'#5f9a35']]){c.lineWidth=w;c.strokeStyle=color;path();c.stroke()}
  c.translate(-2,-2);c.lineWidth=1.6;c.strokeStyle='#c4f07a';path();c.stroke();c.translate(2,2);
  for(const [x,y,a] of [[-9,56,2.7],[4,38,-.3],[-3,28,2.9],[14,14,.1],[1,2,3],[17,-10,-.5],[-2,-22,2.8],[2,-46,-.9]]){
    c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#10200d';c.beginPath();c.moveTo(2,-6);c.lineTo(17,-2);c.lineTo(2,5);c.fill();
    c.fillStyle='#d8c98a';c.beginPath();c.moveTo(3,-3.5);c.lineTo(14,-1.7);c.lineTo(3,2);c.fill();c.restore();
  }
});
const flag=()=>made('flag',112,144,c=>{
  c.lineJoin='round';
  c.fillStyle='#4a2f16';c.fillRect(-42,-66,6,136);c.fillStyle='#e9c06a';c.fillRect(-42,-66,2,136);
  c.fillStyle='#fff0b8';c.beginPath();c.arc(-39,-66,6,0,tau);c.fill();
  const g=c.createLinearGradient(-36,0,48,0);g.addColorStop(0,'#ffdf87');g.addColorStop(.45,'#d9861f');g.addColorStop(.7,'#ffc65a');g.addColorStop(1,'#b8641a');
  c.fillStyle=g;c.strokeStyle='#5a2c0d';c.lineWidth=2.5;c.beginPath();c.moveTo(-36,-58);c.bezierCurveTo(-8,-72,14,-44,48,-56);c.lineTo(34,-30);c.lineTo(48,-4);c.bezierCurveTo(14,8,-8,-20,-36,-6);c.closePath();c.fill();c.stroke();
  // A curled horn as the crest.
  c.strokeStyle='#fff6d6';c.lineCap='round';c.lineWidth=5;c.beginPath();c.arc(0,-34,11,.4,3.9);c.stroke();c.lineWidth=2.5;c.beginPath();c.moveTo(10,-30);c.lineTo(17,-36);c.stroke();
});
const rock=()=>made('rock',112,112,c=>{
  c.lineJoin='round';
  const at=(i,r)=>{const a=i*tau/9;return [Math.cos(a)*r*(.82+.3*roll(i+3)),Math.sin(a)*r*(.82+.3*roll(i+8))]};
  c.beginPath();for(let i=0;i<9;i++)c.lineTo(...at(i,42));c.closePath();
  const g=c.createRadialGradient(-12,-14,4,0,0,50);g.addColorStop(0,'#9a6a4c');g.addColorStop(.5,'#4a2c22');g.addColorStop(1,'#1c100e');
  c.fillStyle=g;c.fill();
  c.strokeStyle='#ff9a3a';c.lineWidth=3;c.stroke();
  c.lineCap='round';
  for(const [w,color] of [[5,'#ff5418a0'],[2,'#ffe49a']]){c.strokeStyle=color;c.lineWidth=w;c.beginPath();for(let i=0;i<5;i++){c.moveTo(...at(i*2,6));c.lineTo(...at(i*2+.5,20));c.lineTo(...at(i*2+.2,33))}c.stroke()}
});

let low=false;
function put(c,image,x,y,w,h,alpha=1,turn=0,src){
  if(!image||alpha<=.004)return;
  c.save();c.translate(x,y);if(turn)c.rotate(turn);
  c.globalAlpha*=Math.min(1,alpha);
  if(src)c.drawImage(image,...src,-w/2,-h/2,w,h);
  else c.drawImage(image,-w/2,-h/2,w,h);
  c.restore();
}
const add=c=>{c.globalCompositeOperation='lighter'};
const normal=c=>{c.globalCompositeOperation='source-over'};
const orb=(c,x,y,r,color,alpha)=>put(c,glow(color),x,y,r*2,r*2,alpha);
function film(c,name,t,x,y,w,alpha=1,turn=0,image=art[name]){
  const [fw,fh,cols,count]=strips[name];
  const i=Math.min(count-1,Math.floor(clamp(t)*count));
  put(c,image,x,y,w,w*fh/fw,alpha,turn,[i%cols*fw,Math.floor(i/cols)*fh,fw,fh]);
}
const wisp=(c,kind,ms,seed,x,y,h,alpha,turn=0)=>
  film(c,'wisp',((ms*.0011+roll(seed))%1),x,y-h*.4,h/2,alpha,turn,wisps(kind));
const star=(c,x,y,size,alpha,turn=0)=>art.ice?put(c,art.ice,x,y,size,size,alpha,turn,ice.star):orb(c,x,y,size*.2,'#fff6d8',alpha);
// Ground pictures are squashed to the 2:1 view.
function flat(c,image,x,y,r,alpha,turn=0){
  if(alpha<=.004)return;
  c.save();c.translate(x,y);c.scale(1,.5);c.rotate(turn);c.globalAlpha*=Math.min(1,alpha);c.drawImage(image,-r,-r,r*2,r*2);c.restore();
}
// Sparks thrown from one point. They slow down in the air and fall.
function sparks(c,t,n,x,y,{speed=70,fall=90,color,size=5,seed=0,rise=0,streak=false}){
  if(low)n=Math.ceil(n/2);
  const image=streak?ray(color):dot(color);
  for(let i=0;i<n;i++){
    const life=.55+.45*roll(seed+i*3.1),k=t/life;
    if(k>=1)continue;
    const a=i*2.4+roll(seed+i)*.9,v=speed*(.4+.6*roll(seed+i*7.7)),d=out(k)*v;
    const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.75-rise*k+fall*k*k,s=size*(1-k*.7);
    if(streak)put(c,image,px,py,s*7,s*1.3,1-k*k,Math.atan2(Math.sin(a)*.75*(1-k)*v+fall*k,Math.cos(a)*(1-k)*v));
    else put(c,image,px,py,s,s,1-k*k);
  }
}
function shards(c,t,n,x,y,{speed=62,seed=0,size=17}={}){
  if(!art.ice)return sparks(c,t,n,x,y,{color:hue.ice,seed});
  if(low)n=Math.ceil(n*.6);
  for(let i=0;i<n;i++){
    const a=i*2.4+seed,v=speed*(.45+.55*roll(seed+i)),k=clamp(t);
    const px=x+Math.cos(a)*v*out(k),py=y+Math.sin(a)*v*.5*out(k)-34*Math.sin(Math.min(1,k*1.25)*Math.PI*.8)+52*k*k;
    const s=size*(.55+.6*roll(seed+i*5));
    put(c,art.ice,px,py,s,s,(1-k)*3,a+k*(roll(i)-.5)*14,ice.shard[i%4]);
  }
}
// One spike, rooted at its foot, bursting up with a slight overshoot.
function spike(c,x,y,h,grow,alpha,kind,flip){
  if(!art.ice||grow<=0||alpha<=0)return;
  const src=ice.spike[kind],w=h*.75,k=back(grow);
  c.save();c.translate(x,y);c.scale(flip?-1:1,1);c.globalAlpha*=Math.min(1,alpha);
  c.drawImage(art.ice,...src,-w/2*(.7+.3*k),-h*k*.83,w*(.7+.3*k),h*k);c.restore();
}
// Shoots stand on their foot like the ice does.
function shoot(c,x,y,h,grow,alpha,flip,tilt=0){
  if(grow<=0||alpha<=.004)return;
  const k=back(grow);
  c.save();c.translate(x,y);if(tilt)c.rotate(tilt);c.scale(flip?-1:1,1);c.globalAlpha*=Math.min(1,alpha);
  c.drawImage(vine(),-h*.3,-h*k*.98,h*.6,h*k);c.restore();
}
// A jagged line between two points that jumps to a new shape every few frames.
function lightning(c,x,y,u,v,seed,alpha,color){
  const d=Math.hypot(u-x,v-y),n=Math.max(3,Math.round(d/22)),px=-(v-y)/(d||1),py=(u-x)/(d||1);
  c.save();c.lineCap=c.lineJoin='round';
  const trace=()=>{
    c.beginPath();c.moveTo(x,y);
    for(let i=1;i<n;i++){const o=(roll(seed*5+i)-.5)*26;c.lineTo(x+(u-x)*i/n+px*o,y+(v-y)*i/n+py*o)}
    c.lineTo(u,v);
  };
  trace();
  const base=c.globalAlpha;
  for(const [w,a,s] of [[13,.16,color],[6,.45,color],[2.2,1,'#fbf8ff']]){c.globalAlpha=base*a*Math.min(1,alpha);c.lineWidth=w;c.strokeStyle=s;c.stroke()}
  c.restore();
}
function motes(c,t,n,x,y,{color,width=26,height=90,seed=0,size=6,ms=0}){
  if(low)n=Math.ceil(n/2);
  for(let i=0;i<n;i++){
    const k=(t*(1+roll(seed+i)*.7)+roll(seed+i*3))%1,a=i*2.4+ms*.0016+k*3;
    put(c,dot(color),x+Math.cos(a)*width*(1-.35*k),y+Math.sin(a)*width*.3-k*height,size*(1-k*.5),size*(1-k*.5),Math.sin(k*Math.PI)*(1-t*t));
  }
}

// The arrow flies a little slower than the rest, so that the eye can follow it.
export const travel={fire:156,light:235,ice:156,drain:330,meteor:280,shot:290};
// How long each picture lasts after it lands.
export const lasts={fire:760,light:420,ice:980,turn:1500,heal:1050,summon:1250,level:1500,drain:320,attack:260,hurt:280,kill:620,drink:760,loot:520,thaw:460,miss:0,blaze:980,frost:1300,aegis:1100,rise:900,
  siphon:640,chain:380,root:900,rally:1500,mend:1200,meteor:1200,wraith:420,drake:560,
  venom:420,nova:760,marshwisp:420,wyrm:560};
export const marks={nova:3200,fire:2600,ice:2200,blaze:3200,frost:3000,meteor:4600};

// Light gathering at the staff. (x,y) is the staff head.
export function charge(c,skill,k,x,y,ms,quiet){
  const color=hue[skill];if(!color)return;
  const grow=out(k),pulse=1+.08*Math.sin(ms*.03);
  add(c);
  orb(c,x,y,(16+30*grow)*pulse,color,.5+.4*grow);
  if(!quiet)for(let i=0,n=low?4:8;i<n;i++){
    // Motes fall in along a spiral and speed up as the spell fills.
    const p=(ms*.0028+i/n)%1,a=i*2.4+p*2.6,r=(1-p)*(30+12*roll(i));
    put(c,dot(color),x+Math.cos(a)*r,y+Math.sin(a)*r*.8,5*p+1.5,5*p+1.5,p*k*1.4);
  }
  if(skill==='fire'||skill==='meteor')wisp(c,'ember',ms*1.7,1,x,y+9,30+30*grow,.5+.5*grow);
  else if(skill==='ice'&&art.ice){
    normal(c);
    for(let i=0;i<5;i++){
      const a=i*tau/5+ms*.006,r=24-11*grow;
      put(c,art.ice,x+Math.cos(a)*r,y+Math.sin(a)*r*.55,15*grow+4,15*grow+4,grow,a*.3+i,ice.shard[i%4]);
    }
    add(c);
  }else if(skill==='summon')for(let i=0;i<3;i++){
    const a=i*tau/3+ms*.005;wisp(c,'summon',ms,i,x+Math.cos(a)*13,y+Math.sin(a)*6+6,26+12*grow,.75*grow);
  }
  if(!quiet&&skill!=='summon')star(c,x,y,(26+(skill==='light'||skill==='turn'?64:34)*grow)*pulse,.35+.6*grow,ms*.0012);
}
export function chargeGround(c,skill,k,release,x,y,ms){
  const kind=figures[skill]?skill:drawn[skill]||'light',r=(['turn','summon','rally','meteor','mend'].includes(skill)?44:34)*(.55+.45*out(k*1.5)+release*.5);
  add(c);
  flat(c,glow(hue[kind]),x,y,r*1.7,.34*k*(1-release));
  flat(c,circle(kind),x,y,r,Math.min(1,k*2.4)*(1-release)**1.5,ms*.0011);
}

// Under the actors. a is the time since the spell left the staff, b since it landed.
export function ground(c,f,from,at,a,b,ms,quiet){
  const {type,seed}=f,{x,y}=at;
  add(c);
  if(b<0){
    if(type==='ice'){
      // Ice breaks through the soil along the way to the target.
      normal(c);
      for(let i=1;i<5;i++){
        const p=i/5.2,g=(a-p*140)/90;
        spike(c,from.x+(x-from.x)*p+(i%2?5:-5),from.y+(y-from.y)*p,25+i*4,g,1,i%3,i%2);
      }
    }else if(type==='meteor'){
      // The shadow under the falling rock.
      const p=a/f.delay;
      flat(c,glow(hue.fire),x,y,REACH*1.5*p,.55*p);
      normal(c);flat(c,scorch(),x,y,40+50*p,.9*p);
    }else if(['fire','light','wraith','drake','marshwisp','wyrm'].includes(type)){
      const p=a/f.delay;
      flat(c,glow(hue[type]),from.x+(x-from.x)*p,from.y+(y-from.y)*p,type==='fire'||type==='drake'||type==='wyrm'?62:40,.4);
    }
    return;
  }
  const t=clamp(b/f.duration),flash=1-clamp(b/260);
  switch(type){
    case 'fire':
      flat(c,glow(hue.fire),x,y,125,.75*(1-clamp(b/520)));
      if(!quiet)flat(c,shock(hue.fire),x,y,18+92*out(b/340),.85*(1-clamp(b/340)));
      break;
    case 'light':flat(c,glow(hue.light),x,y,64,.6*flash);break;
    case 'ice':{
      flat(c,glow(hue.ice),x,y,96,.55*(1-t));
      normal(c);
      for(let i=1;i<5;i++){
        const p=i/5.2;spike(c,from.x+(x-from.x)*p+(i%2?5:-5),from.y+(y-from.y)*p,25+i*4,1,1-(b-160)/170,i%3,i%2);
      }
      if(!f.held)for(let i=0;i<3;i++)
        spike(c,x+[-23,3,25][i],y+[-7,-13,-6][i],[58,76,62][i],(b-i*22)/110,(560-b)/70,i,i===2);
      break;
    }
    case 'turn':
      flat(c,glow(hue.turn),x,y,135,.6*Math.sin(Math.PI*clamp(t*1.25)));
      flat(c,circle('turn'),x,y,74*out(b/240),1-clamp((t-.55)/.45),b*.0009);
      if(!quiet)flat(c,shock(hue.turn),x,y,20+110*out(b/460),.7*(1-clamp(b/460)));
      break;
    case 'heal':
      flat(c,glow(hue.heal),x,y,72,.5*(1-t));
      flat(c,circle('heal'),x,y,38+10*out(t*2),.9*(1-t*t),-b*.0012);
      break;
    case 'summon':
      flat(c,glow(hue.summon),x,y,96,.6*(1-t));
      flat(c,circle('summon'),x,y,62*out(b/260),1-clamp((t-.6)/.4),b*.0014);
      break;
    case 'level':
      flat(c,glow(hue.level),x,y,120,.6*(1-t));
      flat(c,circle('level'),x,y,64*out(b/300),1-clamp((t-.55)/.45),b*.001);
      if(!quiet)flat(c,shock(hue.level),x,y,20+100*out(b/520),.8*(1-clamp(b/520)));
      break;
    case 'blaze':
      flat(c,glow(hue.fire),x,y,REACH*1.35,.8*(1-t));
      flat(c,circle('fire'),x,y,REACH*out(b/200),(1-t)**1.6,b*.0012);
      if(!quiet)flat(c,shock(hue.fire),x,y,30+REACH*1.1*out(b/420),.9*(1-clamp(b/420)));
      break;
    case 'frost':
      flat(c,glow(hue.ice),x,y,REACH*1.3,.6*(1-t));
      flat(c,circle('ice'),x,y,REACH*out(b/220),(1-t)**1.4,-b*.0008);
      normal(c);
      for(let i=0,n=low?9:17;i<n;i++){
        const a=i*2.4,r=REACH*.92*Math.sqrt((i+.5)/n),dy=Math.sin(a)*r*.5;
        spike(c,x+Math.cos(a)*r,y+dy,36+26*roll(i),(b-r*1.1)/120,(980+80*roll(i)-b)/110,i%3,i%2);
      }
      break;
    case 'meteor':
      flat(c,glow(hue.meteor),x,y,REACH*1.9,.85*(1-t));
      if(!quiet){flat(c,shock(hue.meteor),x,y,30+REACH*1.6*out(b/480),1-clamp(b/480));flat(c,shock(hue.level),x,y,20+REACH*1.05*out((b-90)/420),b<90?0:.7*(1-clamp((b-90)/420)))}
      break;
    case 'root':
      flat(c,glow(hue.root),x,y,86,.6*(1-t));
      flat(c,circle('root'),x,y,48*out(b/200),1-clamp((t-.45)/.5),b*.0009);
      normal(c);
      for(let i=0;i<(low?3:5);i++)shoot(c,x+[-26,0,27,-14,15][i],y+[-6,-13,-5,-11,-10][i],[60,74,64,46,50][i],(b-i*24)/170,(f.duration-b)/160,i%2,[-.2,0,.22,-.1,.12][i]);
      break;
    case 'rally':
      flat(c,glow(hue.rally),x,y,150,.6*(1-t));
      flat(c,circle('rally'),x,y,66*out(b/280),1-clamp((t-.5)/.5),b*.0008);
      if(!quiet)for(let i=0;i<2;i++){const k=(b-i*190)/640;if(k>0)flat(c,shock(hue.rally),x,y,24+REACH*1.7*out(k),.8*(1-clamp(k)))}
      break;
    case 'mend':
      flat(c,glow(hue.mend),x,y,REACH*1.4,.42*(1-t));
      flat(c,circle('heal'),x,y,REACH*1.25*out(b/420),(1-t)**1.3,-b*.0006);
      if(!quiet)flat(c,shock(hue.mend),x,y,30+REACH*1.5*out(b/620),.6*(1-clamp(b/620)));
      break;
    case 'siphon':flat(c,glow(hue.siphon),x,y,58,.5*(1-t));break;
    case 'chain':flat(c,glow(hue.chain),x,y,66,.6*flash);break;
    case 'wraith':case 'marshwisp':case 'venom':flat(c,glow(hue[type]),x,y,48,.4*(1-t));break;
    case 'drake':case 'wyrm':flat(c,glow(hue[type]),x,y,80,.5*(1-t));break;
    case 'aegis':
      flat(c,glow(hue.aegis),x,y,80,.5*(1-t));
      flat(c,circle('turn'),x,y,46*out(b/220),(1-t)**1.2,b*.0014);
      break;
    case 'rise':
      flat(c,glow(hue.rise),x,y,70,.7*(1-t));
      flat(c,shock(hue.rise),x,y,12+34*out(t*1.4),.5*(1-t));
      break;
    case 'kill':flat(c,shock(hue.kill),x,y,14+30*out(t*1.6),.35*(1-t));break;
    case 'hurt':flat(c,glow(hue.hurt),x,y,42,.35*(1-t));break;
  }
}
export function mark(c,type,x,y,age){
  const t=clamp(age/marks[type]),wide=REACH/62;
  if(type==='meteor'){
    normal(c);flat(c,scorch(),x,y,62*wide*1.25,Math.min(1,age/90)*(1-t**3),1.1);
    add(c);return flat(c,cracks(),x,y,50*wide*(.6+.4*out(age/240)),(1-clamp(age/2600))**1.3,1.1);
  }
  if(type==='blaze'||type==='frost'||type==='nova'){
    normal(c);
    if(type!=='blaze')return flat(c,rime(),x,y,REACH*1.1*out(age/360),.75*(1-t**2.4),.3);
    flat(c,scorch(),x,y,62*wide,.8*Math.min(1,age/120)*(1-t**3),.4);
    add(c);return flat(c,cracks(),x,y,44*wide*(.6+.4*out(age/260)),.8*(1-clamp(age/1500))**1.4,.4);
  }
  if(type==='fire'){
    normal(c);flat(c,scorch(),x,y,62,.85*Math.min(1,age/90)*(1-t**3),.4);
    add(c);flat(c,cracks(),x,y,44*(.6+.4*out(age/200)),(1-clamp(age/1500))**1.4,.4);
  }else{
    normal(c);flat(c,rime(),x,y,66*out(age/320),.8*(1-t**2.4),.3);
  }
}

// Above the world, in screen space scaled to world pixels. (0,0) is the target's feet.
export function flight(c,f,start,a,ms,quiet){
  if(f.type==='meteor')return fall(c,clamp(a/f.delay),ms,quiet);
  const p=clamp(a/f.delay),{type,seed}=f,end={x:0,y:-36};
  const arc=type==='drain'?-46:type==='fire'?-16:0;
  const point=q=>({x:start.x+(end.x-start.x)*q,y:start.y+(end.y-start.y)*q+Math.sin(q*Math.PI)*arc});
  const now=point(p),next=point(p+.04),angle=Math.atan2(next.y-now.y,next.x-now.x);
  add(c);
  if(type==='fire'){
    orb(c,now.x,now.y,74,hue.fire,.7);
    sparks(c,p*.8,low?5:10,point(p*.6).x,point(p*.6).y,{color:hue.ember,speed:20,fall:26,size:6,seed});
    if(art.ball)film(c,'ball',(ms*.004)%1,now.x-Math.cos(angle)*26,now.y-Math.sin(angle)*26,112,1,angle);
    else put(c,ray(hue.fire),now.x,now.y,90,34,1,angle);
  }else if(type==='light'){
    const reach=Math.hypot(now.x-start.x,now.y-start.y),u=Math.cos(angle),v=Math.sin(angle);
    put(c,ray(hue.light),(start.x+now.x)/2,(start.y+now.y)/2,reach,16,.6,angle);
    orb(c,now.x,now.y,58,hue.light,.75);
    // Two strands of sparks wind around the path behind the arrow.
    for(let i=0,n=low?6:14;i<n;i++){
      const q=p-i*.035;if(q<0)break;
      const w=point(q),side=Math.sin(q*22+(i%2)*Math.PI)*8*(1-i/n),s=7*(1-i/n)+2;
      put(c,dot(hue.light),w.x-v*side,w.y+u*side,s,s,1-i/n);
    }
    put(c,bolt(),now.x-u*22,now.y-v*22,112,46,1,angle);put(c,bolt(),now.x-u*22,now.y-v*22,112,46,.6,angle);
    if(!quiet)star(c,now.x+u*22,now.y+v*22,34,.8,ms*.004);
  }else if(type==='ice'){
    for(let i=0;i<3;i++){
      const q=point(clamp(p-i*.09)),off=[0,-11,10][i];
      put(c,ray(hue.ice),q.x-Math.cos(angle)*24,q.y+off-Math.sin(angle)*24,74,13,.9,angle);
      if(art.ice){normal(c);put(c,art.ice,q.x,q.y+off,30,30,1,angle+Math.PI,ice.shard[0]);add(c)}
    }
    orb(c,now.x,now.y,46,hue.ice,.55);
  }else if(type==='wraith'||type==='marshwisp'){
    for(let i=0;i<(low?3:6);i++){const q=point(clamp(p-i*.05));orb(c,q.x,q.y+Math.sin(p*14-i)*4,19-2.4*i,hue[type],.8-i*.1)}
    wisp(c,type,ms,2,now.x-Math.cos(angle)*8,now.y+8,46,1,angle+Math.PI/2);
    put(c,dot('#fff6ff'),now.x,now.y,11,11,1);
  }else if(type==='wyrm'){
    orb(c,now.x,now.y,66,hue.wyrm,.75);
    put(c,ray(hue.wyrm),now.x-Math.cos(angle)*30,now.y-Math.sin(angle)*30,120,34,1,angle);
    shards(c,(ms*.003)%1,low?4:9,now.x,now.y,{seed,speed:26,size:16});add(c);
    sparks(c,p*.8,low?4:9,point(p*.7).x,point(p*.7).y,{color:'#c9f1ff',speed:24,fall:30,size:6,seed});
  }else if(type==='drake'){
    orb(c,now.x,now.y,54,hue.drake,.7);
    if(art.ball)film(c,'ball',(ms*.004)%1,now.x-Math.cos(angle)*18,now.y-Math.sin(angle)*18,84,1,angle);
    else put(c,ray(hue.drake),now.x,now.y,70,26,1,angle);
  }else if(type==='drain'){
    for(let i=0;i<(low?4:8);i++){
      const q=point(clamp(p*1.15-i*.05)),s=1-i/9;
      orb(c,q.x+Math.sin(i*2.1+p*9)*5,q.y+Math.cos(i*1.7+p*8)*5,20*s,hue.drain,.75*s);
    }
    wisp(c,'drain',ms,2,now.x,now.y+12,40,.9,angle+Math.PI/2);
  }
}
// The meteor comes down from the upper right, behind a long flame.
function fall(c,p,ms,quiet){
  const k=p*p,x=190*(1-k),y=-26-470*(1-k),angle=Math.atan2(470,-190);
  add(c);
  orb(c,x,y,120,hue.meteor,.8);
  put(c,ray(hue.fire),x+60,y-148,330,74,.8,angle);
  if(art.ball)film(c,'ball',(ms*.004)%1,x+22,y-54,210,1,angle);
  if(!quiet)sparks(c,p*.7,low?5:12,x+30,y-70,{color:hue.ember,speed:50,fall:-60,size:8,seed:3});
  normal(c);put(c,rock(),x,y,74,74,1,ms*.006);
}
// A blow that takes a large part of the life: a hard flash, a ring and cuts along the blow.
export function heavy(c,type,start,b,quiet){
  const t=clamp(b/300);if(t===1||b<0)return;
  const color=hue[type]||hue.attack,angle=Math.atan2(-36-start.y,-start.x);
  add(c);
  orb(c,0,-37,120,color,.7*(1-t)**2);
  if(quiet)return;
  star(c,0,-37,150+50*out(t),(1-t)**2,angle);
  put(c,shock(color),0,-37,60+130*out(t),60+130*out(t),.8*(1-t)**1.5);
  for(let i=0;i<5;i++){
    const a=angle+(i-2)*.32,d=26+84*out(t)*(1-Math.abs(i-2)*.16);
    put(c,ray(color),Math.cos(a)*d,-37+Math.sin(a)*d*.8,86*(1-t*.5),12*(1-t),1-t,a);
  }
}
export function impact(c,f,start,b,ms,quiet){
  const {type,seed}=f,t=clamp(b/f.duration),flash=quiet?0:1-clamp(b/170);
  add(c);
  switch(type){
    case 'fire':
      orb(c,0,-38,150,hue.fire,.8*(1-clamp(b/420)));
      if(art.boom){normal(c);film(c,'boom',b/690,0,-52,178);add(c)}
      else orb(c,0,-38,80*out(t),'#ffcf70',1-t);
      if(flash)star(c,0,-40,190,flash,seed);
      sparks(c,b/720,low?9:20,0,-42,{color:hue.ember,speed:104,fall:92,rise:26,size:7,seed});
      break;
    case 'light':{
      const angle=Math.atan2(-36-start.y,-start.x);
      const u=Math.cos(angle),v=Math.sin(angle),k=out(b/150);
      put(c,ray(hue.light),start.x/2,(start.y-36)/2,Math.hypot(start.x,start.y+36),10*(1-t),.6*(1-clamp(b/130)),angle);
      orb(c,0,-37,88,hue.light,.95*(1-t));
      // The arrow goes through and leaves a streak on the far side.
      put(c,ray(hue.light),u*(20+46*k),-37+v*(20+46*k),104,24,1-clamp(b/210),angle);
      if(b<70)put(c,bolt(),u*b*.3,-37+v*b*.3,96,40,1-b/70,angle);
      if(!quiet)star(c,0,-37,64+80*out(t),1-t*t,.4+seed);
      c.save();c.translate(0,-37);c.rotate(angle);c.scale(.42,1);
      put(c,shock(hue.light),0,0,30+92*out(t),30+92*out(t),.95*(1-t));c.restore();
      sparks(c,t,low?8:16,0,-37,{color:hue.light,speed:86,fall:26,size:6,seed,streak:true});
      break;
    }
    case 'ice':
      orb(c,0,-30,92,hue.ice,.75*(1-clamp(b/360)));
      if(flash)star(c,0,-34,150,flash,seed);
      if(!f.held){
        normal(c);
        for(let i=0;i<4;i++)spike(c,[-31,-11,14,32][i],[8,15,16,6][i],[42,50,46,38][i],(b-20-i*20)/110,(560-b)/70,(i+1)%3,i%2);
        if(b>540)shards(c,(b-540)/440,16,0,-26,{seed});
        add(c);
      }
      shards(c,b/380,low?4:7,0,-34,{seed:seed+3,speed:50,size:13});
      add(c);sparks(c,t,low?6:12,0,-34,{color:'#c9f1ff',speed:70,fall:40,size:5,seed});
      break;
    case 'turn':{
      const w=(b<120?out(b/120):1-clamp((t-.42)/.5)**1.5)*(1+.06*Math.sin(ms*.05));
      put(c,shaft(hue.turn),0,-168,150*w,340,.62);
      put(c,shaft(hue.turn),0,-168,50*w,340,.42*(1-t));
      orb(c,0,-26,90,hue.turn,.8*(1-t));
      if(flash)star(c,0,-30,210,flash,.2);
      motes(c,t,low?8:18,0,2,{color:hue.turn,width:40,height:190,seed,size:7,ms});
      wisp(c,'turn',ms,1,0,-20-130*out(clamp((b-120)/900)),76,(1-clamp((b-120)/900))*.9);
      if(art.ice){
        normal(c);
        for(let i=0,n=low?4:8;i<n;i++){
          const k=clamp((b-60-i*45)/1150);if(!k||k===1)continue;
          const sway=Math.sin(k*7+i*1.9);
          put(c,art.ice,(i-n/2+.5)*15+sway*15,-190+172*k,9,27,Math.sin(k*Math.PI)*1.6,sway*.75+.3,ice.feather);
        }
      }
      break;
    }
    case 'heal':
      // When a whole group is healed, each one gets a smaller share of the light.
      if(!f.small)put(c,shaft(hue.heal),0,-62,74,140,.42*Math.sin(Math.PI*clamp(t*1.2)));
      orb(c,0,-40,54,hue.heal,.45*(1-t));
      for(let i=0;i<(low||f.small?3:6);i++){
        const k=clamp(t*1.35-i*.06),a=i*tau/6+k*5.2;
        put(c,ray(i%2?hue.heal:hue.level),Math.cos(a)*27,-6-k*92+Math.sin(a)*8,46,9,Math.sin(k*Math.PI),-Math.PI/2+Math.cos(a)*.35);
      }
      motes(c,t,low||f.small?6:14,0,0,{color:hue.heal,width:29,height:104,seed,size:7,ms});
      break;
    case 'summon':
      put(c,shaft(hue.summon),0,-82,120*Math.sin(Math.PI*clamp(t*1.1)),190,.45);
      for(let i=0;i<(low?4:7);i++){
        const a=i*tau/7+b*.0022,h=54+26*roll(i);
        wisp(c,'summon',ms,i,Math.cos(a)*50,Math.sin(a)*25-34*t,h,Math.sin(Math.PI*clamp(t*1.15))*.9);
      }
      motes(c,t,low?6:12,0,0,{color:hue.summon,width:46,height:120,seed,size:6,ms});
      break;
    case 'level':{
      const w=b<200?out(b/200):1-clamp((t-.4)/.6)**1.4;
      put(c,shaft(hue.level),0,-150,130*w,320,.5);
      if(flash)star(c,0,-40,220,flash,.3);
      motes(c,t,low?9:22,0,2,{color:hue.level,width:44,height:170,seed,size:8,ms});
      for(let i=0;i<5;i++){const k=clamp(t*1.4-i*.09);star(c,(i-2)*21,-28-k*110,30,Math.sin(k*Math.PI),k*2+i)}
      break;
    }
    case 'drain':orb(c,0,-40,52,hue.drain,1-t);sparks(c,t,8,0,-40,{color:hue.drain,speed:34,fall:-20,size:6,seed});break;
    case 'attack':
      if(!quiet)star(c,0,-37,78,1-t,seed);
      sparks(c,t,8,0,-37,{color:hue.attack,speed:52,fall:34,size:4,seed,streak:true});break;
    case 'hurt':
      orb(c,0,-38,46,hue.hurt,.7*(1-t));
      sparks(c,t,7,0,-38,{color:hue.hurt,speed:46,fall:46,size:5,seed});break;
    case 'kill':
      wisp(c,'kill',ms,seed,0,-14-62*out(t),58,.75*(1-t));
      sparks(c,t,8,0,-28,{color:hue.kill,speed:44,fall:24,size:5,seed});break;
    case 'drink':
      orb(c,0,-40,44,f.color,.5*(1-t));
      motes(c,t,low?5:11,0,-4,{color:f.color,width:20,height:80,seed,size:7,ms});break;
    case 'blaze':
      // One burst in the middle, then a ring of smaller ones.
      orb(c,0,-30,220,hue.fire,.7*(1-clamp(b/460)));
      if(art.boom)for(let i=0,n=low?4:7;i<n;i++){
        const a=i*tau/(n-1)+.4,r=i?REACH*.66:0,k=(b-(i?70+i*24:0))/640;
        if(k>0&&k<1){normal(c);film(c,'boom',k,Math.cos(a)*r,Math.sin(a)*r*.5-46,i?138:212)}
      }
      add(c);
      if(!quiet)sparks(c,b/860,low?12:30,0,-30,{color:hue.ember,speed:190,fall:120,rise:40,size:8,seed});
      break;
    case 'frost':
      orb(c,0,-20,190,hue.ice,.5*(1-clamp(b/420)));
      shards(c,b/620,low?8:20,0,-20,{seed,speed:170,size:17});
      add(c);motes(c,t,low?8:20,0,4,{color:'#c9f1ff',width:130,height:80,seed,size:6,ms});
      break;
    case 'meteor':
      orb(c,0,-30,300,hue.fire,.85*(1-clamp(b/480)));
      if(flash)star(c,0,-40,300,flash,.4);
      if(art.boom)for(let i=0,n=low?5:9;i<n;i++){
        const a=i*tau/(n-1)+.2,r=i?REACH*(i%2?.62:1.02):0,k=(b-(i?60+i*22:0))/720;
        if(k>0&&k<1){normal(c);film(c,'boom',k,Math.cos(a)*r,Math.sin(a)*r*.5-(i?46:76),i?140:310)}
      }
      // Pieces of the rock are thrown out and come down again.
      normal(c);
      for(let i=0,n=low?4:9;i<n;i++){
        const k=clamp(b/(620+240*roll(i))),a=i*2.4,d=(90+110*roll(i+4))*k,s=13+13*roll(i+2);
        if(k<1)put(c,rock(),Math.cos(a)*d,Math.sin(a)*d*.5-(110+70*roll(i+6))*Math.sin(k*Math.PI)-6,s,s,(1-k)*4,k*9*(i%2?1:-1));
      }
      add(c);
      if(!quiet)sparks(c,b/900,low?12:30,0,-30,{color:hue.ember,speed:240,fall:150,rise:60,size:9,seed});
      break;
    case 'siphon':{
      orb(c,0,-38,64,hue.siphon,.7*(1-t));
      const to={x:start.x,y:start.y+20},d=Math.hypot(to.x,to.y+38)||1,u=-(to.y+38)/d,v=to.x/d;
      for(let i=0,n=low?3:5;i<n;i++)for(let j=0;j<(low?5:9);j++){
        const q=clamp(b/430-i*.05-j*.035);if(q<=0||q>=1)continue;
        const e=q*q*(3-2*q),o=Math.sin(e*Math.PI)*(i-(n-1)/2)*17+Math.sin(e*9+i)*4,s=(9-j*.7)*(1-.3*e);
        put(c,dot(hue.siphon),to.x*e+u*o,-38+(to.y+38)*e+v*o,s,s,1-j*.09);
      }
      wisp(c,'siphon',ms,1,0,-18,44,.8*(1-t));
      if(t>.4)orb(c,to.x,to.y,46,hue.siphon,.8*Math.sin(Math.PI*clamp((t-.4)/.6)));
      break;
    }
    case 'chain':{
      const shape=seed+Math.floor(b/45),k=1-clamp(b/290);
      if(k){lightning(c,start.x,start.y,0,-37,shape,k*1.6,hue.chain);if(!low)lightning(c,start.x,start.y,0,-37,shape+31,k*.5,hue.chain)}
      orb(c,0,-37,76,hue.chain,.9*(1-t));
      if(!quiet)star(c,0,-37,60+70*out(t),1-t*t,seed);
      // Small discharges run down the body.
      if(!quiet&&t<.7)for(let i=0;i<(low?1:3);i++){const a=i*2.1+shape;lightning(c,0,-40,Math.cos(a)*30,-34+Math.sin(a)*30,shape+i*7,.7*(1-t),hue.chain)}
      sparks(c,t,low?5:10,0,-37,{color:hue.chain,speed:64,fall:40,size:5,seed,streak:true});
      break;
    }
    case 'root':
      orb(c,0,-14,56,hue.root,.5*(1-clamp(b/300)));
      sparks(c,b/620,low?6:13,0,-8,{color:'#c9b27a',speed:58,fall:90,rise:34,size:6,seed});
      normal(c);
      for(let i=0;i<(low?2:4);i++)shoot(c,[-20,-7,9,22][i],[7,12,11,6][i],[44,40,46,42][i],(b-30-i*22)/170,(f.duration-b)/160,i%2,[-.24,-.05,.1,.26][i]);
      add(c);break;
    case 'rally':{
      const up=back(b/260),a=Math.min(1,b/90)*(1-clamp((t-.6)/.4));
      put(c,shaft(hue.level),0,-90,120,230,.35*Math.sin(Math.PI*clamp(t*1.2)));
      if(!quiet)for(let i=0;i<8;i++){const w=i*tau/8+.2,r=44+60*out(b/700);put(c,ray(hue.rally),Math.cos(w)*r,-118+Math.sin(w)*r*.8,70,10,.7*(1-clamp(b/700)),w)}
      normal(c);c.save();c.translate(6,-72-34*up);c.transform(1,Math.sin(ms*.009)*.05,0,1,0,0);put(c,flag(),0,0,84,108,a);c.restore();
      add(c);motes(c,t,low?6:14,0,0,{color:hue.rally,width:44,height:120,seed,size:7,ms});
      break;
    }
    case 'mend':
      put(c,shaft(hue.mend),0,-90,130,220,.4*Math.sin(Math.PI*clamp(t*1.2)));
      motes(c,t,low?8:20,0,4,{color:hue.mend,width:120,height:90,seed,size:8,ms});
      break;
    case 'venom':
      orb(c,0,-30,46,hue.venom,.6*(1-t));
      sparks(c,t,low?4:8,0,-30,{color:hue.venom,speed:38,fall:-34,size:6,seed});break;
    case 'nova':
      orb(c,0,-24,210,hue.nova,.7*(1-clamp(b/420)));
      if(flash)star(c,0,-40,250,flash,.3);
      shards(c,b/700,low?12:30,0,-22,{seed,speed:230,size:19});
      add(c);motes(c,t,low?8:20,0,4,{color:'#c9f1ff',width:150,height:80,seed,size:6,ms});break;
    case 'wyrm':
      orb(c,0,-37,90,hue.wyrm,.75*(1-t));
      shards(c,t,low?6:14,0,-34,{seed,speed:88,size:16});add(c);break;
    case 'wraith':case 'marshwisp':
      orb(c,0,-37,58,hue[type],.8*(1-t));
      wisp(c,type,ms,seed,0,-22-30*out(t),46,.9*(1-t));
      sparks(c,t,low?4:7,0,-37,{color:hue[type],speed:48,fall:-20,size:6,seed});break;
    case 'drake':
      orb(c,0,-37,90,hue.drake,.7*(1-t));
      if(art.boom){normal(c);film(c,'boom',b/540,0,-44,112);add(c)}
      sparks(c,t,low?4:9,0,-37,{color:hue.ember,speed:70,fall:60,size:6,seed});break;
    case 'aegis':
      put(c,shaft(hue.level),0,-70,84*(1-t*.5),170,.45*Math.sin(Math.PI*clamp(t*1.2)));
      motes(c,t,low?6:14,0,0,{color:hue.aegis,width:32,height:100,seed,size:6,ms});
      break;
    case 'rise':motes(c,t,low?4:9,0,2,{color:hue.rise,width:24,height:58,seed,size:7,ms});break;
    case 'loot':orb(c,0,-8,30,hue.loot,.6*(1-t));star(c,0,-10,58*(1-t*.4),1-t,t);break;
    case 'thaw':
      normal(c);shards(c,t,20,0,-30,{seed,speed:78,size:20});
      add(c);orb(c,0,-32,64,hue.ice,.6*(1-t));break;
  }
}
// Ice around a frozen monster: one half behind it, one in front.
export function prison(c,half,x,y,age,scale=1,ending=1){
  if(!art.ice||age<0)return;
  const k=back(age/130),w=126*scale,h=142*scale;
  normal(c);
  c.save();c.translate(x,y);c.globalAlpha*=half==='front'?.82:.95;
  c.drawImage(art.ice,...ice[half],-w/2,-h*k*.83,w,h*k);
  add(c);
  // The ice flickers when it is about to give way.
  if(half==='front'&&ending<250&&Math.sin(ending*.07)>0)orb(c,0,-34*scale,40*scale,hue.ice,.5);
  c.restore();
}
// The shield around someone. It flickers when it is about to run out.
export function shell(c,ms,left,scale=1){
  if(left<3000&&Math.sin(left*.02)>.4)return;
  add(c);
  c.save();c.translate(0,-42*scale);c.scale(.64*scale,scale);
  c.globalAlpha*=.42+.1*Math.sin(ms*.004);
  c.drawImage(shock(hue.turn),-62,-62,124,124);
  c.restore();
}
// Thorns that hold a monster by the feet.
export function bind(c,x,y,ms,left,age=1e3){
  const a=clamp(left/300);
  normal(c);
  for(let i=0;i<4;i++)shoot(c,x+[-21,-8,8,21][i],y+[4,10,9,3][i],[40,35,38,42][i],age/200,a,i%2,[-.18,.06,-.05,.2][i]+Math.sin(ms*.003+i*2)*.035);
  add(c);flat(c,glow(hue.root),x,y,34,.28*a);
}
// The war cry lasts: a quiet golden ring at the feet.
export function banner(c,ms,left){
  if(left<3000&&Math.sin(left*.02)>.4)return;
  add(c);
  flat(c,glow(hue.rally),0,0,34,.3);
  flat(c,shock(hue.rally),0,0,27+2*Math.sin(ms*.005),.5);
  for(let i=0;i<2;i++){const k=(ms*.0007+i/2)%1,a=i*3+ms*.0012;put(c,dot(hue.rally),Math.cos(a)*19,4-k*34,4.5,4.5,Math.sin(k*Math.PI)*.8)}
}
export function chill(c,x,y,ms){
  add(c);
  for(let i=0;i<3;i++){
    const k=(ms*.0008+i/3)%1,a=i*2.1+ms*.001;
    put(c,dot(hue.ice),x+Math.cos(a)*17,y-6-k*46,5,5,Math.sin(k*Math.PI)*.8);
  }
  flat(c,glow(hue.ice),x,y,34,.3);
}
export const saving=on=>{low=!!on};
