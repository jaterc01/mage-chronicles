// Light, weather and the time of day.
// The scene is multiplied by a small picture of the light that reaches it: the colour of
// the sky or the hall, and on top of it every lamp, fire, staff and spell. The same lamps
// are added once more, faintly, so that they also colour the air around them.
import {lightOf,stormy,STORM,CALM} from './lands.js';

const tau=Math.PI*2,clamp=v=>v<0?0:v>1?1:v,mix=(a,b,k)=>a+(b-a)*k;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
export const DAY=720000;
// A new world begins in the morning.
export const hour=time=>(time/DAY+.14)%1;
// 1 at noon, 0 in the middle of the night. Two thirds of a day are bright.
export function daylight(time){
  const p=hour(time);
  return smooth(0,.09,p)*(1-smooth(.62,.72,p));
}
// Dusk and dawn glow.
export function twilight(time){
  const p=hour(time);
  return Math.max(0,1-Math.abs(p-.66)/.07)+Math.max(0,1-Math.abs(p-.045)/.06);
}
// Colour of the light by day and by night in each land. The night never hides a monster.
const SKY={
  village:[[1,1,1],[.42,.48,.78]],
  forest:[[1,1,.98],[.43,.51,.80]],
  grave:[[.86,.90,.98],[.42,.48,.78]],
  castle:[[.74,.70,.80],[.74,.70,.80]],
  siege:[[.90,.89,.95],[.46,.50,.78]],
  swamp:[[.82,.95,.86],[.33,.50,.56]],
  frost:[[.97,.98,1],[.46,.55,.85]],
};
// How much the sun lifts the picture at noon. Snow is bright already.
const SUN={village:[.24,.21,.13],forest:[.25,.22,.12],grave:[.10,.11,.12],castle:[0,0,0],siege:[.12,.11,.10],swamp:[.13,.17,.11],frost:[.07,.07,.05]};
export function sky(land,time){
  const [day,night]=SKY[land],d=daylight(time),w=land==='castle'?0:twilight(time);
  const c=day.map((v,i)=>mix(night[i],v,d)*mix(1,[1.05,.90,.78][i],w*.55));
  if(land==='frost'&&stormy(time)){
    const s=smooth(0,3000,time%STORM-CALM)*(1-smooth(STORM-3000,STORM,time%STORM));
    return c.map((v,i)=>v*mix(1,[.80,.86,.95][i],s));
  }
  return c;
}

function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
// One soft round light for each colour, drawn once.
const lamps=new Map();
function lamp(color){
  let c=lamps.get(color);
  if(c)return c;
  if(lamps.size>60)lamps.clear();
  c=canvas(128,128);
  const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
  for(const [at,a] of [[0,1],[.18,.86],[.4,.46],[.65,.16],[.85,.035],[1,0]])r.addColorStop(at,color+Math.round(a*255).toString(16).padStart(2,'0'));
  g.fillStyle=r;g.fillRect(0,0,128,128);
  lamps.set(color,c);
  return c;
}
// Slow cloud shadows that repeat without a seam.
let clouds;
function cloud(){
  if(clouds)return clouds;
  const n=256;clouds=canvas(n,n);
  const g=clouds.getContext('2d'),r=i=>{const v=Math.sin(i*127.1)*43758.5453;return v-Math.floor(v)};
  for(let i=0;i<16;i++){
    const x=r(i)*n,y=r(i+40)*n,s=26+r(i+80)*44;
    for(const dx of [-n,0,n])for(const dy of [-n,0,n]){
      const q=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,s);
      q.addColorStop(0,'#1a274440');q.addColorStop(1,'#1a274400');g.fillStyle=q;g.fillRect(x+dx-s,y+dy-s,s*2,s*2);
    }
  }
  return clouds;
}

export function createLight(){
  let dark,air,dc,ac,w=0,h=0,now=null,land='village',last=0,gloom=1;
  const list=[],Q=4;
  return {
    // Colour of the open light right now, for whoever draws shadows.
    get tone(){return now},
    // World pixels. strength 1 is a camp fire.
    add(x,y,r,color,strength=1){list.push(x,y,r,color,strength)},
    // Which way a shadow falls at this place, and how strong it is. By day the sun stands on
    // the left. In the dark every body throws its shadow away from the brightest lamp near it.
    cast(x,y,time){
      const d=land==='castle'?0:daylight(time),storm=land==='frost'&&stormy(time);
      let best=0,u=1,v=.18;
      for(let i=0;i<list.length;i+=5){
        const dx=x-list[i],dy=(y-list[i+1])*1.6,far=Math.hypot(dx,dy);
        if(list[i+4]<.7||far<26||far>=list[i+2])continue;
        const s=(1-far/list[i+2])*list[i+4]*(1.05-d*.8);
        if(s>best){best=s;u=dx/far;v=dy/far*.62}
      }
      const sun=storm?.1:d*.62;
      return sun>=best?[1,.18,sun]:[u,v,Math.min(.95,best*1.5)];
    },
    clear(){list.length=0},
    paint(c,vw,vh,k,ox,oy,time,at,ms,quality=1){
      const W=Math.ceil(vw/Q),H=Math.ceil(vh/Q);
      if(!dark||W!==w||H!==h){
        w=W;h=H;dark=canvas(w,h);air=canvas(w,h);dc=dark.getContext('2d');ac=air.getContext('2d');
      }
      land=lightOf(Math.round(at.x),Math.round(at.y));
      const want=sky(land,time),dt=Math.min(200,ms-last);last=ms;
      // Walking from one land to another takes a breath.
      now=now?now.map((v,i)=>v+(want[i]-v)*(1-Math.exp(-dt/700))):want;
      dc.globalCompositeOperation='source-over';
      dc.fillStyle='rgb('+now.map(v=>Math.round(Math.min(1,v)*255)).join()+')';dc.fillRect(0,0,w,h);
      const d=daylight(time);
      if(land!=='castle'&&quality>.5&&d>.2){
        const s=640*k/Q,sx=((ox/Q-ms*.0022*k)%s+s)%s-s,sy=((oy/Q-ms*.0009*k)%s+s)%s-s,img=cloud();
        dc.globalAlpha=d*(land==='frost'?.6:.85);
        for(let y=sy;y<h;y+=s)for(let x=sx;x<w;x+=s)dc.drawImage(img,x,y,s,s);
        dc.globalAlpha=1;
      }
      ac.clearRect(0,0,w,h);
      dc.globalCompositeOperation=ac.globalCompositeOperation='lighter';
      for(let i=0;i<list.length;i+=5){
        const r=list[i+2]*k/Q,x=(list[i]*k+ox)/Q,y=(list[i+1]*k+oy)/Q;
        if(x<-r||y<-r||x>w+r||y>h+r)continue;
        const img=lamp(list[i+3]),a=list[i+4];
        // A light on the ground is seen at a slant.
        dc.globalAlpha=Math.min(1,a);dc.drawImage(img,x-r,y-r*.62,r*2,r*1.24);
        ac.globalAlpha=Math.min(1,a);ac.drawImage(img,x-r,y-r*.62,r*2,r*1.24);
      }
      dc.globalAlpha=ac.globalAlpha=1;
      c.save();c.imageSmoothingEnabled=true;
      c.globalCompositeOperation='multiply';c.drawImage(dark,0,0,w*Q,h*Q);
      // The sun goes away in a blizzard.
      gloom=clamp(gloom+(land==='frost'&&stormy(time)?-1:1)*dt/2500);
      const s=SUN[land].map(v=>v*d*gloom);
      if(quality>.5&&s[0]>.02){
        c.globalCompositeOperation='color-dodge';
        c.fillStyle='rgb('+s.map(v=>Math.round(v*255)).join()+')';c.fillRect(0,0,vw,vh);
      }
      // In daylight lamps only tint. At night they glow.
      const lum=now[0]*.3+now[1]*.59+now[2]*.11;
      c.globalCompositeOperation='lighter';c.globalAlpha=mix(.46,.10,clamp((lum-.5)/.45));c.drawImage(air,0,0,w*Q,h*Q);
      c.restore();
    },
  };
}

// What moves in the air, in screen space, tied to the ground so that walking passes through it.
export function createWeather(){
  const seeds=Array.from({length:300},(_,i)=>{const r=n=>{const v=Math.sin(i*91.7+n*37.3)*9631.17;return v-Math.floor(v)};return [r(1),r(2),r(3),r(4)]});
  let gale=0,last=0,mist;
  const wrap=(v,n)=>((v%n)+n)%n;
  function fog(){
    if(mist)return mist;
    mist=canvas(256,128);const g=mist.getContext('2d');
    for(let i=0;i<14;i++){
      const [a,b,s]=seeds[i],x=50+a*156,y=44+b*40,r=26+s*34,q=g.createRadialGradient(x,y,0,x,y,r);
      q.addColorStop(0,'#ffffff30');q.addColorStop(1,'#ffffff00');g.fillStyle=q;g.fillRect(0,0,256,128);
    }
    return mist;
  }
  return {
    get gale(){return gale},
    paint(c,w,h,k,ox,oy,time,at,ms,quality=1,still=false){
      const land=lightOf(Math.round(at.x),Math.round(at.y)),d=daylight(time),dt=Math.min(200,ms-last);last=ms;
      const storm=land==='frost'&&stormy(time);
      gale+=((storm?1:0)-gale)*(1-Math.exp(-dt/1400));
      if(still)return;
      const t=ms*.001,area=Math.min(1.6,w*h/900000);
      c.save();
      if(land==='frost'){
        const n=Math.round((46+190*gale)*area*quality),fall=34+130*gale,blow=-18-430*gale;
        c.strokeStyle='#eef6ff';c.lineCap='round';
        for(const near of [0,1]){
          c.globalAlpha=near?.85:.5;c.lineWidth=near?2.3*k:1.3*k;c.beginPath();
          for(let i=near;i<Math.min(n,seeds.length);i+=2){
            const [a,b,s,q]=seeds[i],far=.55+s*.6;
            const x=wrap(a*w*1.3+(blow*t+Math.sin(t*(.6+q)+a*9)*16)*far+ox*far,w+60)-30,y=wrap(b*h*1.3+fall*t*(1+s)*far+oy*far,h+60)-30;
            c.moveTo(x,y);c.lineTo(x-.4-gale*(9+14*s)*k,y+.4+gale*(3+4*s)*k);
          }
          c.stroke();
        }
        if(gale>.02){
          c.globalCompositeOperation='source-over';
          const m=fog();
          for(let i=0;i<5;i++){
            const [a,b,s]=seeds[i+20],W=w*(.9+s*.5),x=wrap(a*w*2-t*(230+s*260)+ox*.8,w+W)-W;
            c.globalAlpha=.34*gale;c.drawImage(m,x,b*h*.9-h*.1,W,h*.5);
          }
          // The eye reaches less far, but never less than a few steps.
          const g=c.createRadialGradient(w/2,h*.48,Math.min(w,h)*.26,w/2,h*.48,Math.hypot(w,h)*.56);
          g.addColorStop(0,'#c6d6ea00');g.addColorStop(1,'#b9cbe2');c.globalAlpha=.62*gale;c.fillStyle=g;c.fillRect(0,0,w,h);
        }
      }else if(land==='swamp'){
        const m=fog();
        for(let i=0;i<Math.round(6*quality);i++){
          const [a,b,s]=seeds[i+40],W=(420+s*380)*k;
          c.globalAlpha=(.16+.08*Math.sin(t*.3+i))*(1.15-d*.4);
          c.drawImage(m,wrap(a*w*1.7+t*(7+s*9)+ox,w+W)-W,wrap(b*h*1.5+oy,h+W*.5)-W*.5,W,W*.42);
        }
      }
      const bugs=land==='swamp'?26:land==='forest'||land==='village'?Math.round(18*(1-d)):0;
      if(bugs){
        c.globalCompositeOperation='lighter';
        const img=lamp(land==='swamp'?'#7dffc4':'#ffe27a');
        for(let i=0;i<Math.round(bugs*area*quality);i++){
          const [a,b,s,q]=seeds[i+70],blink=Math.max(0,Math.sin(t*(.7+q)+i*2.1));
          const x=wrap(a*w*1.4+ox+Math.sin(t*(.4+s*.5)+i)*42*k,w+40)-20,y=wrap(b*h*1.4+oy+Math.cos(t*(.5+q*.4)+i*3)*24*k,h+40)-20,r=(5+8*s)*k*(.5+blink*.5);
          c.globalAlpha=blink*.9;c.drawImage(img,x-r,y-r,r*2,r*2);
        }
      }
      if((land==='forest'||land==='village')&&d>.35&&quality>.5){
        // Shafts of sun between the crowns, and dust in them.
        c.globalCompositeOperation='lighter';
        for(let i=0;i<4;i++){
          const [a,b,s]=seeds[i+110],W=(90+120*s)*k,x=wrap(a*w*1.8+ox*.9,w+W*4)-W*2,g=c.createLinearGradient(0,0,0,h*.85);
          g.addColorStop(0,'#fff0c0');g.addColorStop(1,'#fff0c000');
          c.globalAlpha=(.045+.03*Math.sin(t*.22+i*2))*d*(land==='village'?.6:1);c.fillStyle=g;
          c.beginPath();c.moveTo(x+h*.34,-10);c.lineTo(x+h*.34+W,-10);c.lineTo(x+W*.7,h*.85);c.lineTo(x-W*.3,h*.85);c.fill();
        }
      }
      if(land==='castle'||land==='siege'||land==='grave'){
        c.globalCompositeOperation='lighter';
        const img=lamp(land==='grave'?'#8fb4ff':'#ff9a4d');
        for(let i=0;i<Math.round(16*area*quality);i++){
          const [a,b,s,q]=seeds[i+140],life=wrap(t*(.06+.05*s)+q,1),r=(2+3*s)*k;
          c.globalAlpha=Math.sin(life*Math.PI)*.5;
          c.drawImage(img,wrap(a*w*1.4+ox+Math.sin(t*.5+i)*20,w+40)-20-r,wrap(b*h*1.4+oy-life*160*k,h+40)-20-r,r*2,r*2);
        }
      }
      c.restore();
    },
  };
}
