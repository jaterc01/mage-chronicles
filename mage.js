// The player's mage, built from separate parts: head, hair/hood, torso, pauldrons,
// arms, cuffs, hands/gauntlets, legs, boots and layered garments.
// Origin is between the soles, one unit is one world pixel.
import {smooth,gait,mageKinematics} from './pose.js';
import {paintMageAtlas} from './mage-atlas.js';
import {
  INK,GOLD,GOLD_BRIGHT,MAT,blend,tone,pathOf,shape,line,oval,ramp,round,strokePts,glow,gem,
  drawStaff,drawHatBack,drawHatFront,drawMantle,drawSleeveCuff,drawTomeLocal,drawTabard
} from './mage-assets.js';

const lerp=(a,b,t)=>a+(b-a)*t;
const parts=new Map();

// Five identities stay readable at a glance: dye, hair, skin, eyes and jewel accent.
const looks=[
  {cloth:'#385a8e',hair:'#bfb29e',skin:'#dba780',eye:'#4b88bc',jewel:'#9bdeed',cut:'crop',beard:true},
  {cloth:'#8e3341',hair:'#3e2726',skin:'#edbda0',eye:'#8d4a2b',jewel:'#ffa869',cut:'long'},
  {cloth:'#2a6b5d',hair:'#ae5c32',skin:'#eec29f',eye:'#3d8d5c',jewel:'#adeca5',cut:'wave'},
  {cloth:'#65467d',hair:'#2b2333',skin:'#cc9270',eye:'#9b6ad0',jewel:'#e3baff',cut:'hood'},
  {cloth:'#a26d34',hair:'#dfc282',skin:'#eab68e',eye:'#487c98',jewel:'#ffe79d',cut:'tousle'}
];

export function paintMage(c,pose){
  // The rendered sorceress. The drawing below stands in when her pictures are missing.
  const sprite=paintMageAtlas(c,pose);
  if(sprite)return sprite;
  const {dye,angle,phase,idle,cast,attack,hurt,gear,blink,spell}=pose;
  const look=looks[dye]||looks[0];
  const skin=tone(look.skin),hair=tone(look.hair),jewel=look.jewel;
  const royal=gear?.robe==='royal',robed=royal||gear?.robe==='robe',cloak=gear?.cape==='cape';
  const cloth=tone(royal?'#473566':robed?'#3555a6':look.cloth);
  const lining=tone(cloak?'#8f293d':blend(look.cloth,'#1a1424',.32));
  const hooded=look.cut==='hood'&&!gear?.hat;

  const kine=mageKinematics({angle,phase,idle,cast,attack,hurt,spell});
  const {
    front,side,back,profile,quarter,walking,
    step,pass,shoulderSwing,wristSwing,
    recoil,wind,strike,follow,channel,
    sway,lean,rise,tilt,chestY,shoulder,
    trail,flutter,drag,capeBillow,sp
  }=kine;
  const w=sp?sp.w:0;
  const castLit=sp?sp.glow>.28:cast>0;
  // Spell effects light the crystal themselves, in the colour of the spell.
  const staffLit=!sp&&cast>0;
  const origin=c.getTransform();
  let tip=null;
  // Character-local (forward, up, lateral) -> screen offset for the current view.
  const proj=(fwd,up,lat)=>[side*fwd+front*lat,front*fwd*.72-up-side*lat*.42];
  c.lineJoin=c.lineCap='round';

  // Rigid parts are painted once per look at 2x (matching actors.js backing scale for
  // crisp 1:1 blits and 2.25x lower offscreen fill cost), then only moved and turned.
  function part(name,spec,[x,y,w,h],draw,fixed=false){
    const key=(fixed?[name,dye,...spec]:[name,dye,angle.toFixed(2),...spec]).join('/');
    let image=parts.get(key);
    if(image)parts.delete(key);
    else{
      if(parts.size>=240){
        const oldest=parts.keys().next().value;
        image=parts.get(oldest);parts.delete(oldest);
      }else image=document.createElement('canvas');
      image.width=w*2;image.height=h*2;
      const live=c;
      try{
        c=image.getContext('2d');
        c.setTransform(2,0,0,2,-x*2,-y*2);
        c.lineJoin=c.lineCap='round';
        draw();
      }finally{c=live}
    }
    parts.set(key,image);
    c.drawImage(image,x,y,w,h);
  }

  // Bent organic tube with rounded joint cap and upper-left key lighting.
  function tube(a,b,d,wa,wb,wd,p,bow=1.7){
    const cx=b[0]*bow-(a[0]+d[0])*(bow-1)/2,cy=b[1]*bow-(a[1]+d[1])*(bow-1)/2;
    const left=[],right=[],mid=[];
    for(let i=0;i<=10;i++){
      const t=i/10,u=1-t;
      const x=u*u*a[0]+2*u*t*cx+t*t*d[0],y=u*u*a[1]+2*u*t*cy+t*t*d[1];
      const tx=u*(cx-a[0])+t*(d[0]-cx),ty=u*(cy-a[1])+t*(d[1]-cy),n=Math.hypot(tx,ty)||1;
      const w=t<.5?lerp(wa,wb,smooth(t*2)):lerp(wb,wd,smooth(t*2-1));
      const nx=-ty/n,ny=tx/n;
      left.push([x+nx*w,y+ny*w]);right.push([x-nx*w,y-ny*w]);
      mid.push({x,y,nx,ny,w,tx:tx/n,ty:ty/n});
    }
    const m=mid[5],lit=m.nx+m.ny<0?1:-1;
    const cap=Math.atan2(mid[0].ny,mid[0].nx);
    c.beginPath();c.arc(a[0],a[1],wa,cap+Math.PI,cap,true);
    for(const q of left)c.lineTo(...q);
    for(const q of right.reverse())c.lineTo(...q);
    c.closePath();
    c.fillStyle=ramp(c,m.x+m.nx*m.w*lit,m.y+m.ny*m.w*lit,m.x-m.nx*m.w*lit,m.y-m.ny*m.w*lit,p.m,p.l,p.m,p.s,p.d);
    c.fill();c.strokeStyle=INK;c.lineWidth=.6;c.stroke();
    return mid;
  }

  function crease(q,amount,p,flip=1){
    const {x,y,nx,ny,w,tx,ty}=q,e=flip*w*.92;
    strokePts(c,[[x+nx*e,y+ny*e],[x+nx*e*.3+tx*amount,y+ny*e*.3+ty*amount],[x-nx*e*.35+tx*amount*.5,y-ny*e*.35+ty*amount*.5]],p.d,.75);
    strokePts(c,[[x+nx*e*.8-tx*.8,y+ny*e*.8-ty*.8],[x+nx*e*.2+tx*(amount-.9),y+ny*e*.2+ty*(amount-.9)]],p.h+'90',.5);
  }

  // ---- LEGS & BOOTS (starter rugged leather vs knee-high reinforced traveler greave-boots) ----
  const stride=26/Math.hypot(side,front*1.65),spread=5*(1-.76*side);
  const legs=[-1,1].map(k=>{
    const {travel,lift,roll}=gait(phase,k);
    const x=k*spread+side*travel*stride,hip=k*spread*.8+sway+k*side*step*1.5;
    const knee=(hip+x)*.5+side*(2.1+lift*1.15+wind*3+recoil*3)+k*lift*.22;
    return {k,x,hip,knee,depth:front*travel*stride+k*side*2,lift,roll};
  }).sort((a,b)=>a.depth-b.depth);

  const booted=!!gear?.boots;
  const bootHide=booted?MAT.bootTravel:MAT.leather;

  function boot(){
    if(profile){
      shape(c,'M-3.1 -6.6L2.1 -6.6C2.5 -4.4 4.6 -3.5 6.6 -2.9C8.2 -2.4 8.4 -.9 8.0 0L-3.2 0C-3.7 -2 -3.5 -4.4 -3.1 -6.6Z',
        ramp(c,0,-6.6,0,0,bootHide.l,bootHide.m,bootHide.s),INK,.6);
      if(booted){
        // Reinforced steel-trimmed toe cap, gold instep strap & sculpted heel guard
        shape(c,'M4.0 -3.8C6.9 -3.6 8.5 -2.2 8.1 -.5L4.4 -.5C5.1 -1.6 5.0 -2.8 4.0 -3.8Z',
          ramp(c,4,-3.8,8.2,-.5,MAT.steel.h,MAT.steel.m,MAT.darkSteel.d),INK,.48);
        shape(c,'M-3.3 -2.6L-1.4 -2.2L-1.6 0L-3.3 0Z',MAT.darkSteel.m,INK,.4);
        line(c,'M3.9 -3.7Q4.9 -2.1 4.4 -.6',GOLD_BRIGHT,.75);
        line(c,'M-3.3 -.2H8.2',INK,1.45);
        line(c,'M5.2 -2.9Q6.8 -2.6 7.5 -1.6','#ffffffd8',.65);
      }else{
        shape(c,'M4.4 -3.6C6.6 -3.4 8.2 -2.2 7.8 -.7L4.6 -.7C5.2 -1.6 5 -2.7 4.4 -3.6Z',bootHide.l);
        line(c,'M-3.2 -.2H7.9',INK,1.3);
        line(c,'M-2.9 -2.6L1.4 -2.2M2 -5.4L4 -3.9',bootHide.d,.6);
        line(c,'M-1.4 -5.6Q1 -3.6 5.2 -2.8',bootHide.h,.5);
      }
    }else if(quarter){
      shape(c,'M-3.0 -6.6L2.5 -6.6C2.9 -4.2 4.7 -3.2 6.0 -2.2C7.0 -1.2 6.4 .5 5.0 .8L-1.1 .6C-3.1 .4 -3.4 -3 -3.0 -6.6Z',
        ramp(c,0,-6.6,0,1,bootHide.l,bootHide.m,bootHide.s),INK,.6);
      if(!back){
        if(booted){
          shape(c,'M2.3 -3.4C5.0 -3.2 6.8 -1.4 5.9 .15L2.0 .25C2.9 -1.0 3.2 -2.2 2.3 -3.4Z',
            ramp(c,2.0,-3.4,6.2,0,MAT.steel.h,MAT.steel.m,MAT.darkSteel.d),INK,.48);
          line(c,'M2.4 -3.2Q3.1 -1.6 2.2 .1',GOLD_BRIGHT,.75);
          line(c,'M3.5 -2.5Q5.1 -2.0 5.5 -.9','#ffffffd8',.6);
        }else shape(c,'M2.6 -3.2C4.8 -3 6.4 -1.4 5.6 0L2.2 .1C3 -1 3.2 -2.2 2.6 -3.2Z',bootHide.l);
      }
      line(c,'M-2.2 .6L5.0 .9',INK,1.25);line(c,'M-2.6 -2.8L1.8 -2.2',bootHide.d,.6);
    }else if(back){
      shape(c,'M-2.9 -6.6L2.9 -6.6C3.1 -4 3.5 -1.6 3.0 0L-3.0 0C-3.5 -1.6 -3.1 -4 -2.9 -6.6Z',round(c,-3,3,bootHide),INK,.6);
      line(c,'M-3.0 -.2H3.0',INK,1.4);line(c,'M0 -6V-1.8M-2.6 -2Q0 -1.2 2.6 -2',bootHide.d,.6);
      if(booted)line(c,'M-2.6 -2.4Q0 -1.6 2.6 -2.4',GOLD,.6);
    }else{
      shape(c,'M-2.9 -6.6L2.9 -6.6C3.0 -4.2 4.0 -2.6 3.9 -.4C3.7 1.3 1.7 1.7 0 1.7C-1.7 1.7 -3.7 1.3 -3.9 -.4C-4.0 -2.6 -3.0 -4.2 -2.9 -6.6Z',
        ramp(c,0,-6.6,0,1.7,bootHide.s,bootHide.m,bootHide.l,bootHide.s),INK,.6);
      if(booted){
        shape(c,'M-3.4 -2.3Q0 -3.8 3.4 -2.3C3.7 -.3 2.1 1.4 0 1.4C-2.1 1.4 -3.7 -.3 -3.4 -2.3Z',
          ramp(c,-3,-3.5,3,1.4,MAT.steel.h,MAT.steel.m,MAT.darkSteel.d),INK,.48);
        line(c,'M-3.1 -2.4Q0 -3.5 3.1 -2.4',GOLD_BRIGHT,.75);
        oval(c,-1.1,-1.1,1.35,.68,'#ffffffcc');
      }else{
        line(c,'M-3 -2.4Q0 -3.6 3 -2.4',bootHide.d,.7);
        oval(c,-1,-1,1.3,.7,bootHide.h+'88');
      }
      line(c,'M-3.6 .7Q0 2.3 3.6 .7',INK,1.05);
    }
  }

  function leg({k,x,hip,knee,depth,lift,roll}){
    const pitch=roll*side,pivot=pitch>0?6:-3,y=depth-lift-pivot*Math.sin(pitch);
    const hipY=-39-rise-k*tilt*.5;
    const joint=(hipY+depth)*.5-lift*1.15+front*lift*.22,ankle=y-4;
    const trouser=tube([hip,hipY],[knee,joint],[x,ankle],4.5,3.6,2.5,MAT.dark,1.35);
    crease(trouser[5],1.4,MAT.dark,-1);crease(trouser[4],1,MAT.dark);

    // Boot shaft: traveler boots rise to knee with flared greave cuff & brass buckles
    const top=booted?.06:.40,at=t=>[lerp(knee,x,t),lerp(joint,ankle,t)];
    const shaft=tube(at(top),at((top+1)/2),[x,ankle-.6],booted?4.25:3.7,booted?3.55:3.4,2.95,bootHide);
    const cuff=shaft[1],wide=cuff.w+.45;
    if(booted){
      // Pointed knee-guard flare with gold-edged cuff & top rivet
      strokePts(c,[[cuff.x-wide,cuff.y+.4],[cuff.x,cuff.y-2.0],[cuff.x+wide,cuff.y+.4]],INK,2.8);
      strokePts(c,[[cuff.x-wide,cuff.y+.3],[cuff.x,cuff.y-1.9],[cuff.x+wide,cuff.y+.3]],MAT.darkSteel.l,1.6);
      strokePts(c,[[cuff.x-wide*.92,cuff.y+.9],[cuff.x,cuff.y-.7],[cuff.x+wide*.92,cuff.y+.9]],GOLD,.9);
      if(!back)oval(c,cuff.x+side*1.2,cuff.y-.4,.75,.75,GOLD_BRIGHT,INK,.25);
    }else{
      strokePts(c,[[cuff.x-wide,cuff.y-.3],[cuff.x,cuff.y+1.6],[cuff.x+wide,cuff.y-.3]],INK,2.5);
      strokePts(c,[[cuff.x-wide,cuff.y-.4],[cuff.x,cuff.y+1.4],[cuff.x+wide,cuff.y-.4]],bootHide.l,1.4);
    }
    for(const i of [5,8]){
      const q=shaft[i];
      strokePts(c,[[q.x-q.w,q.y],[q.x,q.y+1.1],[q.x+q.w,q.y-.1]],bootHide.d,1.15);
      if(!back)oval(c,q.x+side*1.4,q.y+.7,booted?.9:.75,booted?.85:.75,booted?GOLD_BRIGHT:MAT.brass.l,booted?INK:null,.25);
    }
    c.save();c.translate(x-pivot*(1-Math.cos(pitch)),y);c.rotate(pitch);
    if(!profile&&!quarter&&k<0)c.scale(-1,1);
    part('boot',[booted?1:0,profile?2:quarter?1:0,back?1:0],[-6,-8,16,12],boot,true);
    c.restore();
  }

  // ---- ROBE SKIRT & CAPE ----
  const feet=legs.map(l=>l.x),knees=legs.map(l=>l.knee-sway),robeHem=royal?-7.5:robed?-8.5:-15.5;
  const hemY=robeHem-pass*pass*1.2+flutter*.6-(sp?sp.robeLift*w:0);
  const flare=lerp(royal?14.2:robed?13.6:11.6,royal?9.8:robed?9.4:8.2,side);
  const hemL=Math.min(-flare,Math.min(...feet)-3.8)+drag*.5;
  const hemR=Math.max(Math.max(flare,Math.max(...feet)+3.8)+drag*.35,Math.max(...knees)+side*4.6);
  const waist=lerp(6.6,5,side);
  const drapeL=Math.min(hemL+1.6,Math.min(...knees)-5.5),drapeR=Math.max(hemR-1.6,Math.max(...knees)+6.5+side*3);

  function hemline(l,r,y,n,dip){
    for(let i=0;i<n;i++){
      const a=lerp(r,l,i/n),b=lerp(r,l,(i+1)/n);
      c.quadraticCurveTo((a+b)/2,y+dip+(i%2?.55:0),b,y-(i+1===n?0:.5));
    }
  }

  function lapel(){
    // Deep inner skirt lining visible behind the legs
    c.beginPath();c.moveTo(-waist,-43);c.lineTo(hemL+.8,hemY-1);
    c.quadraticCurveTo((hemL+hemR)/2,hemY-5,hemR-.8,hemY-1);
    c.lineTo(waist,-43);c.closePath();
    c.fillStyle=ramp(c,0,-30,0,hemY,cloth.d,'#100b18');c.fill();
  }

  function skirt(){
    const split=!robed&&!back&&!profile,mid=side*3+drag*.2,y=hemY;
    const outerY=royal?y-3.4:y;

    // Royal robe double-hem: draw only the peeking lower obsidian-and-gold under-hem crescent (half the overdraw!)
    if(royal){
      const topBand=outerY-5.5;
      c.beginPath();c.moveTo(hemR-.6,topBand);c.lineTo(hemR+.6,y+.4);
      hemline(hemL-.6,hemR+.6,y+1.4,profile?4:5,1.0);
      c.lineTo(hemL+.6,topBand);c.closePath();
      c.fillStyle=ramp(c,hemL,0,hemR,0,MAT.obsidian.s,MAT.obsidian.l,MAT.obsidian.m,MAT.obsidian.d);
      c.fill();c.strokeStyle=INK;c.lineWidth=.65;c.stroke();
      strokePts(c,[[hemL,y-.2],[(hemL+hemR)/2,y+1.8],[hemR,y-.2]],GOLD,.95);
    }

    c.beginPath();c.moveTo(waist,-44);
    c.bezierCurveTo(waist+2,-36,drapeR,lerp(-44,outerY,.5),hemR,outerY-1);
    if(split){
      hemline(mid+4.6,hemR,outerY,2,.95);
      c.quadraticCurveTo(mid+1.8,-25.5,mid*.5,-33.5);
      c.quadraticCurveTo(mid-1.8,-25.5,mid-4.6,outerY-.6);
      hemline(hemL,mid-4.6,outerY,2,.95);
    }else hemline(hemL,hemR,outerY,profile?4:5,royal?1.45:1.1);
    c.bezierCurveTo(drapeL,lerp(-44,outerY,.5),-waist-2,-36,-waist,-44);c.closePath();
    c.fillStyle=ramp(c,hemL,0,hemR,0,cloth.s,cloth.l,cloth.m,cloth.m,cloth.s,cloth.d);
    c.fill();c.strokeStyle=INK;c.lineWidth=.62;c.stroke();

    c.save();c.clip();
    const n=profile?5:7;
    for(let i=1;i<n;i++){
      const t=i/n,a=lerp(-waist,waist,t)*.9,b=lerp(hemL,hemR,t)+(i%2?.9:-.6),w=i%2?2.6:1.8;
      c.beginPath();c.moveTo(a,-43);c.quadraticCurveTo(lerp(a,b,.35),-28,b-w,outerY+3);
      c.lineTo(b+w*.7,outerY+3);c.quadraticCurveTo(lerp(a,b,.5),-26,a,-43);
      c.fillStyle=cloth.d+'7c';c.fill();
      strokePts(c,[[a-.6,-39],[lerp(a,b,.35)-1.4,-27],[b-w-.7,outerY+1]],cloth.h+(i<n/2?'84':'38'),.68);
    }
    // Deep belt waist shadow
    c.fillStyle=ramp(c,0,-44,0,-33,'#0c081ab8','#0c081a00');c.fillRect(-20,-44,40,12);
    // Tier-distinct woven border along the hem
    const edge=royal?2.3:robed?2.8:2.0;
    strokePts(c,[[hemL-1,outerY-edge],[(hemL+hemR)/2,outerY-edge+2.0],[hemR+1,outerY-edge]],
      robed?MAT.brass.s:cloth.d,robed?2.8:1.6);
    strokePts(c,[[hemL-1,outerY-edge-.5],[(hemL+hemR)/2,outerY-edge+1.5],[hemR+1,outerY-edge-.5]],
      royal?GOLD_BRIGHT:robed?GOLD:cloth.h+'b0',royal?1.2:robed?1.0:.7);
    if(royal){
      strokePts(c,[[hemL-1,outerY-edge-2.4],[(hemL+hemR)/2,outerY-edge-.4],[hemR+1,outerY-edge-2.4]],GOLD,.55);
    }
    c.restore();

    if(robed&&!back)drawTabard(c,{mid,y,side,royal,cloth,jewel});
    if(split){
      for(const q of [-1,1]){
        strokePts(c,[[mid*.5,-33.5],[mid+q*1.8,-25.5],[mid+q*4.4,outerY-1]],GOLD,.95);
      }
    }
  }

  function cape(){
    c.save();c.translate(0,back?-rise:0);
    const wideBoost=cloak?2.2:0;
    const l=back?lerp(-15.5-wideBoost*.6,-13.0,side):-lerp(15.2+wideBoost,13.4+wideBoost*.5,side);
    const r=back?lerp(15.5+wideBoost*.6,8.8,side):lerp(14.6+wideBoost,6.8,side);
    const low=(cloak?-5.2:-10.8)+flutter*.85-(sp?sp.capeLift*w:0);
    const pull=drag*1.25+(walking?trail*1.2:0);
    const neck=lerp(7.8,5.2,side);
    const flareOut=capeBillow*.55+(sp?sp.capeBlow*.16*w:0);

    c.beginPath();
    c.moveTo(lean+neck,shoulder-1);
    c.bezierCurveTo(lean+neck+3.8,shoulder+12,r+pull*.5-1+flareOut,-28,r+pull+flareOut,low);
    const n=4;
    for(let i=0;i<n;i++){
      const a=lerp(r+flareOut,l-flareOut,i/n)+pull,b=lerp(r+flareOut,l-flareOut,(i+1)/n)+pull;
      c.quadraticCurveTo((a+b)/2,low+1.9+(i%2)*.7,b,low-(i===n-1?0:.45));
    }
    c.bezierCurveTo(l+pull*.5+1-flareOut,-28,lean-neck-3.8,shoulder+12,lean-neck,shoulder-1);
    c.closePath();

    // Rich crimson lining peeks unmistakably in front/side views; rich cloak body in back view
    const outerMat=back&&cloak?tone('#56243a'):lining;
    c.fillStyle=ramp(c,l+pull,0,r+pull,0,outerMat.s,outerMat.l,outerMat.m,outerMat.s,outerMat.m,outerMat.d);
    c.fill();c.strokeStyle=INK;c.lineWidth=.68;c.stroke();

    c.save();c.clip();
    // Crimson inner-lining reveal along back-view outer hem corners when wearing magic cape
    if(back&&cloak){
      c.beginPath();c.moveTo(l+pull-flareOut-1,low+3);c.lineTo(l+pull-flareOut+4.2,low-13);c.lineTo(l+pull-flareOut-2,low-14);c.closePath();
      c.fillStyle=lining.l;c.fill();
      c.beginPath();c.moveTo(r+pull+flareOut+1,low+3);c.lineTo(r+pull+flareOut-3.8,low-12);c.lineTo(r+pull+flareOut+2,low-13);c.closePath();
      c.fillStyle=lining.m;c.fill();
    }
    for(let i=1;i<6;i++){
      const t=i/6,a=lean+lerp(-neck,neck,t),b=lerp(l-flareOut,r+flareOut,t)+pull;
      c.beginPath();c.moveTo(a,shoulder+3);c.quadraticCurveTo(lerp(a,b,.4),-34,b-2.1,low+4);
      c.lineTo(b+1.5,low+4);c.quadraticCurveTo(lerp(a,b,.55),-30,a,shoulder+3);
      c.fillStyle=outerMat.d+(i%2?'b8':'74');c.fill();
      strokePts(c,[[a-.8,shoulder+8],[lerp(a,b,.4)-1.6,-34],[b-3.1,low]],outerMat.h+(i<4?'66':'30'),.72);
    }
    // Dual brocade gold hem border on Magic Cape
    strokePts(c,[[l+pull-flareOut-1,low-2.2],[(l+r)/2+pull,low+.7],[r+pull+flareOut+1,low-2.2]],
      cloak?GOLD:outerMat.h+'90',cloak?1.4:.75);
    if(cloak){
      strokePts(c,[[l+pull-flareOut-1,low-4.6],[(l+r)/2+pull,low-1.7],[r+pull+flareOut+1,low-4.6]],GOLD_BRIGHT,.6);
    }
    if(back){
      // Ornate compass-star order emblem, foreshortened cleanly with shoulder angle
      c.translate(lean+pull*.35-side*2.4,-42);c.scale(1-side*.35,1);
      const ink=cloak?GOLD_BRIGHT:lining.h;
      oval(c,0,0,6.8,7.2,null,ink,.95);
      oval(c,0,0,5.2,5.5,null,cloak?GOLD:lining.h+'80',.5);
      line(c,'M0 -10.2L1.7 -2.1L7.6 0L1.7 2.1L0 10.2L-1.7 2.1L-7.6 0L-1.7 -2.1Z',ink,.9);
      line(c,'M-4.6 -4.6L4.6 4.6M4.6 -4.6L-4.6 4.6',ink+'90',.55);
      gem(c,0,0,1.7,1.9,jewel);
    }
    c.restore();c.restore();
  }

  // ---- TORSO, BELT, AMULET ----
  function chest(draw){
    c.save();c.translate(0,-40);
    c.transform(1,tilt/22+(sp?sp.twist*.12*w:0),-lean/22,1-chestY/22,0,0);
    c.translate(0,40);draw();c.restore();
  }

  function torso(){
    const trunk=profile
      ?'M-3.6 -66C-6.4 -64 -6.8 -57 -5.4 -51C-5 -47 -5.4 -43 -5.8 -39L5.6 -39C5.4 -43 5.6 -47 6.2 -51C7 -57 5.4 -64 2.6 -66Z'
      :quarter
        ?'M-3.8 -67C-7.4 -65.6 -9 -63 -8.4 -57C-7.6 -51 -6.4 -48 -6.8 -39L6.6 -39C6.6 -46 7.6 -52 8 -57C8.4 -62.6 6.8 -65.6 3.6 -67Z'
        :'M-3.8 -67C-7.6 -66 -10.4 -63.6 -9.8 -58C-8.6 -52 -6.8 -48 -7 -39L7 -39C6.8 -48 8.6 -52 9.8 -58C10.4 -63.6 7.6 -66 3.8 -67Z';
    const girth=profile?7:quarter?9:10;
    shape(c,trunk,round(c,-girth,girth,cloth),INK,.62);
    const w=lerp(9,6,side);

    if(!back){
      c.save();if(profile)c.clip(pathOf(trunk));c.translate(side*2.6,0);c.scale(1-side*.34,1);
      if(royal){
        // Royal sovereign surcoat: dark obsidian plastron + silver-gilded chevron lapels + glowing chest seal
        shape(c,'M-5.2 -66.5L0 -46.5L5.2 -66.5L3.2 -68L-3.2 -68Z',ramp(c,0,-66,0,-47,MAT.obsidian.l,MAT.obsidian.m,MAT.obsidian.x),INK,.5);
        shape(c,'M-7.9 -65.4L-4.5 -67.2L.3 -47.2L-1.6 -44.6Z',ramp(c,-7.5,0,1,0,MAT.steel.h,MAT.steel.m,MAT.darkSteel.s),INK,.48);
        shape(c,'M7.9 -65.4L4.5 -67.2L-.3 -47.2L1.6 -44.6Z',ramp(c,0,0,8,0,MAT.steel.m,MAT.darkSteel.m,MAT.darkSteel.x),INK,.48);
        line(c,'M-6.4 -64.2L0 -49.2L6.4 -64.2',GOLD_BRIGHT,.85);
        line(c,'M-4.2 -61.8L0 -53.2L4.2 -61.8',GOLD,.6);
      }else if(robed){
        // Scholar robe: crisp linen inner tunic + warm brass-edged V-lapels
        shape(c,'M-5 -66.5L0 -47L5 -66.5L3 -68L-3 -68Z',ramp(c,0,-66,0,-47,MAT.linen.m,MAT.linen.l,MAT.linen.s),INK,.5);
        shape(c,'M-7.6 -65.4L-4.4 -67L.2 -47.6L-1.4 -45Z',ramp(c,-7,0,1,0,MAT.brass.h,MAT.brass.m,MAT.brass.s),INK,.45);
        shape(c,'M7.6 -65.4L4.4 -67L-.2 -47.6L1.4 -45Z',ramp(c,0,0,8,0,MAT.brass.m,MAT.brass.s,MAT.brass.d),INK,.45);
        line(c,'M-5.8 -64.4L0 -50.6L5.8 -64.4',GOLD_BRIGHT,.65);
      }else{
        // Starter wrapped travel tunic with cross-laced linen shirt & leather strap
        shape(c,'M-4.3 -67L0 -51L4.3 -67Z',ramp(c,-4,0,4,0,MAT.linen.l,MAT.linen.m,MAT.linen.s),INK,.45);
        shape(c,'M-6.1 -66L-3.6 -67.4L1.9 -49L-.4 -45.4Z',ramp(c,-6,0,2,0,cloth.h,cloth.m),INK,.45);
        shape(c,'M6.1 -66L3.6 -67.4L-.4 -53L1.1 -47Z',ramp(c,0,0,6,0,cloth.m,cloth.s),INK,.45);
        line(c,'M-1.5 -60L1.7 -58.6M1.9 -60.4L-1 -57.8M-.8 -56.8L1 -55.6',MAT.leather.d,.65);
        line(c,'M-5.1 -65.6L.8 -48.6M5.1 -65.6L0 -53.6',GOLD,.65);
      }
      c.restore();
    }else{
      line(c,profile?'M-4 -60V-44':'M0 -65C-.8 -58 .8 -50 0 -42',cloth.d+'c8',1.05);
      line(c,'M-5.4 -61Q-3 -57 -4.2 -52M5.4 -61Q3 -57 4.2 -52',cloth.d+'98',.9);
    }

    for(const k of [-1,1]){
      if(profile&&k<0)continue;
      strokePts(c,[[k*w*.86,-55],[k*w*.5,-50],[k*w*.34,-45.4]],cloth.d+'c8',.85);
      strokePts(c,[[k*w*.8,-52],[k*w*.62,-48],[k*w*.5,-45]],cloth.d+'94',.7);
      strokePts(c,[[k*w*.7-.8,-55],[k*w*.42-.8,-50],[k*w*.28,-46]],cloth.h+(k<0?'84':'3c'),.52);
    }
    belt();

    // Moon-Spring Amulet (amulet slot): gold collar chain + crescent-cradled luminous sapphire
    if(gear?.amulet&&!back){
      const ax=profile?4.6:side*2.1;
      line(c,profile?'M.8 -65.2Q4.8 -60.2 4.6 -55.4':'M-3.8 -66Q-2.2 -58.8 0 -56.2M3.8 -66Q2.2 -58.8 0 -56.2',GOLD_BRIGHT,.75);
      shape(c,`M${ax-2.1} -56.2Q${ax} -52.8 ${ax+2.1} -56.2Q${ax} -54.4 ${ax-2.1} -56.2Z`,GOLD_BRIGHT,INK,.3);
      gem(c,ax,-55.4,1.65,2.05,'#86e0ff');
    }
  }

  function belt(){
    const w=lerp(7.2,5.7,side),stone=!!gear?.belt,p=stone?tone('#63606c'):MAT.leather,x=side*3;
    c.beginPath();c.moveTo(-w,-45.2);c.quadraticCurveTo(0,-42.6,w,-45.2);
    c.lineTo(w+.35,-40.6);c.quadraticCurveTo(0,-38.0,-w-.35,-40.6);c.closePath();
    c.fillStyle=round(c,-w,w,p);c.fill();c.strokeStyle=INK;c.lineWidth=.62;c.stroke();
    strokePts(c,[[-w+.4,-44.4],[0,-41.9],[w-.4,-44.4]],p.h+'98',.48);

    if(stone){
      // Segmented carved-stone side plates along the belt
      for(const q of [-4.4,4.4]){
        if(profile&&q<0)continue;
        shape(c,`M${q-1.3} -44.2H${q+1.3}V-40.4H${q-1.3}Z`,ramp(c,q-1,-44,q+1,-40,MAT.steel.l,MAT.darkSteel.m),INK,.4);
      }
    }
    if(back){
      for(const q of [-3.4,3.4])oval(c,q,-41.6,.6,.6,stone?GOLD_BRIGHT:MAT.brass.l);
      return;
    }
    if(stone){
      // Mountain-Rock Belt heavy forged shield-buckle with glowing amber rune stone
      shape(c,profile?'M1.4 -45.6L5.8 -46.2L6.8 -41.2L4.0 -37.6L1.2 -39.8Z':'M-3.4 -45.6L3.4 -45.6L4.4 -41.6L0 -37.0L-4.4 -41.6Z',
        ramp(c,0,-46,0,-37,MAT.steel.h,MAT.steel.m,MAT.darkSteel.d),INK,.6);
      line(c,profile?'M2.0 -44.6L5.2 -45.0':'M-2.7 -44.6H2.7',GOLD,.7);
      gem(c,profile?4.1:0,-41.8,1.5,1.7,'#ffba5a');
    }else{
      c.save();c.translate(x,-41.4);c.scale(1-side*.3,1);
      shape(c,'M-2.6 -2.2H2.6V2.2H-2.6Z',null,INK,2.0);
      shape(c,'M-2.6 -2.2H2.6V2.2H-2.6Z',null,GOLD,1.1);
      line(c,'M0 0H2.8',MAT.brass.h,.75);
      c.restore();
    }
    // Hanging leather alchemy pouch on the hip
    const px=profile?-2.6:-lerp(6.1,5.1,side);
    c.save();c.translate(px,-38.4);
    shape(c,'M-2.6 -2.4H2.4L3.0 3.5Q0 5.0 -3.1 3.5Z',ramp(c,-3,0,3,0,MAT.leather.l,MAT.leather.m,MAT.leather.d),INK,.55);
    shape(c,'M-2.9 -2.5H2.7L2.1 1.0Q0 2.2 -2.3 1.0Z',ramp(c,0,-2.5,0,1.6,MAT.leather.h,MAT.leather.m),INK,.45);
    oval(c,0,.85,.65,.65,GOLD_BRIGHT,INK,.25);
    c.restore();
  }

  // ---- ARMS, CUFFS, GLOVES & HANDS ----
  const gloved=!!gear?.gloves,palm=gloved?MAT.arcane:skin;

  function finger(x,y,u,v,w){
    strokePts(c,[[x,y],[(x+u)/2+(v-y)*.08,(y+v)/2],[u,v]],INK,w+.75);
    strokePts(c,[[x,y],[(x+u)/2+(v-y)*.08,(y+v)/2],[u,v]],palm.m,w);
    strokePts(c,[[x-.2,y],[u-.2,v-.2]],palm.l,w*.42);
  }

  function openHand(k,spreadOut){
    const t=-k;
    const long=[3.0,3.8,3.6,2.8];
    for(let i=0;i<4;i++){
      const x=(i-1.5)*1.04*t,a=(i-1.5)*(spreadOut?.32:.07)*t+(spreadOut?0:.12*t);
      finger(x,2.7,x+Math.sin(a)*long[i],2.7+Math.cos(a)*long[i]*(spreadOut?1.08:1),1.05);
    }
    shape(c,'M-1.7 -.9L1.7 -.9Q2.5 1 2.2 3.1Q0 4.0 -2.2 3.1Q-2.5 1 -1.7 -.9Z',ramp(c,-2,0,2,0,palm.l,palm.m,palm.s),INK,.5);
    finger(1.5*t,.8,(spreadOut?4.1:2.8)*t,spreadOut?2.4:3.6,1.15);
    if(gloved){
      // Metallic knuckle plate + glowing mystic hand-back rune
      line(c,'M-1.9 2.3Q0 3.1 1.9 2.3',GOLD_BRIGHT,1.0);
      line(c,'M-1.6 -.4Q0 .2 1.6 -.4',GOLD,.7);
      oval(c,0,1.1,1.05,1.15,'#a8ecff',INK,.3);
      oval(c,-.2,.85,.4,.4,'#ffffff');
    }else line(c,'M-1.1 2.6h.01M0 2.8h.01M1.1 2.6h.01',palm.s,.6);
    if(gear?.ring){
      oval(c,.5*t,4.0,.85,.62,GOLD_BRIGHT,INK,.25);
      oval(c,.5*t,3.9,.38,.35,'#ffffff');
    }
  }

  function gripBack(){
    shape(c,'M-2.3 -2.6Q1.6 -3.4 2.6 -1.8L2.4 2.6Q0 3.6 -2.4 2.6Z',ramp(c,-2,0,2.6,0,palm.m,palm.s),INK,.5);
  }

  function gripFront(){
    for(let i=0;i<4;i++)finger(2,-1.7+i*1.25,-1.7+(i===3?.3:0),-1.4+i*1.25,1.02);
    finger(-1.9,-1.9,1.4,-2.9,1.1);
    if(gloved){
      line(c,'M2.3 -2.5V2.7',GOLD_BRIGHT,1.05);
      oval(c,1.15,0,.85,.95,'#a8ecff',INK,.25);
      oval(c,.95,-.2,.32,.32,'#ffffff');
    }
    if(gear?.ring){
      oval(c,.1,-.3,.7,.7,GOLD_BRIGHT,INK,.25);
      oval(c,-.05,-.45,.3,.3,'#ffffff');
    }
  }

  const wide=lerp(9.2,1.8,smooth(side*side));
  function arm(k){
    const armed=k===1;
    const x=k*(wide-side*shoulderSwing*1.4)*(1-w)+lean,y=shoulder+k*tilt*(1-.5*side)+.8;
    const swing=-k*wristSwing*(armed?5.5:9)*(1-channel)*(1-wind-strike)*(1-w),ext=side+.32*(1-side);
    let hand=x+k*(armed?5:4.4)*(1-.4*side)+side*(armed?10:3)+side*swing;
    let level=y+(armed?18:26)+front*swing*.55-swing*swing*.034;
    if(armed){
      hand+=ext*(strike*10.5-wind*15.5+channel*5.2)-recoil*7;
      level+=-wind*23.5-strike*(18.5-front*11)+follow*6.5-channel*16.5+recoil*4;
    }else{
      hand+=ext*(wind*10-strike*9+channel*22.5)-recoil*7;
      level-=wind*11+strike*5+channel*(30.5-front*6)+recoil*13;
    }
    const flare=sp?sp.sleeveFlare*w:0;
    if(sp){
      const p=proj(...(armed?sp.staffHand:sp.freeHand));
      hand=lerp(hand,x+p[0],w);level=lerp(level,y+p[1],w);
    }
    const elbow=(x+hand)*.5+k*(3.2+wind*2+flare*.6)*(1-.6*side)-side*4;
    const bend=(level+y)*.5+Math.max(1,7-Math.abs(level-y)*.22)-recoil*2+flare*.8;
    const aim=Math.atan2(level-bend,hand-elbow),wx=Math.cos(aim),wy=Math.sin(aim);
    const sleeve=tube([x,y],[elbow,bend],[hand-wx*(robed?1.2:2),level-wy*(robed?1.2:2)],4.55+flare*.3,robed?4.4+flare*.3:3.75+flare*.3,robed?5.9:3.0,cloth,1.7+flare*.22);
    crease(sleeve[4],1.7,cloth,k);crease(sleeve[5],1.3,cloth,k);crease(sleeve[2],1.5,cloth,-k);

    const e=sleeve[10];
    c.save();c.translate(e.x,e.y);c.rotate(aim-Math.PI/2);
    part('cuff',[royal?2:robed?1:0,gloved?1:0],[-8,-7,16,11],()=>drawSleeveCuff(c,{royal,robed,gloved,cloth}),true);
    c.restore();

    c.save();c.translate(hand,level);
    if(armed){
      const arc=1.24+front*(1.04-.66*side);
      let turn=.09+side*.1+step*.07+pass*.11+channel*.34-wind*1.20+strike*arc+follow*.58-recoil*.52;
      if(sp){
        const tip=proj(sp.staffTip[0],sp.staffTip[1],0);
        if(Math.hypot(tip[0],tip[1])>.3)turn=lerp(turn,Math.atan2(tip[1],tip[0])+Math.PI/2,w);
      }
      c.save();c.rotate(turn);
      gripBack();
      part('staff',[gear?.weapon,staffLit],[-16,-50,32,96],()=>drawStaff(c,{weapon:gear?.weapon,cast:staffLit,jewel}),true);
      gripFront();
      // The spell effects start at the crystal, wherever the pose has put it.
      const m=c.getTransform(),scale=Math.hypot(origin.a,origin.b);
      tip={x:(m.e-m.c*33.4-origin.e)/scale,y:(m.f-m.d*33.4-origin.f)/scale};
      c.restore();
    }else{
      c.save();c.rotate(aim-Math.PI/2);
      openHand(k,sp?sp.freeOpen>.45:channel>.2);
      c.restore();
      if(channel>.05){
        // Channeling arcane sigil burst around casting hand
        glow(c,wx*5,wy*5-1,9.5*channel,sp?sp.color:jewel);
        oval(c,wx*5,wy*5-1,4.6*channel,4.6*channel,null,'#fff8dfcc',.6);
      }
    }
    c.restore();
  }

  // ---- HEAD: SCULPTED FACE, EXPRESSIONS, 5 HAIRSTYLES, DEEP MAGE HOOD, HEADWEAR ----
  const eyesShut=blink||recoil>.45||(sp&&sp.s>.62);
  const shout=strike>.3||recoil>.45||(sp?sp.s>.42||sp.glow>.85:channel>.6);
  const fierce=wind+strike>.4||(sp&&(sp.s>.25||sp.a>.45));

  function eye(x,y,w,lookX){
    if(eyesShut){
      strokePts(c,[[x-w,y+.1],[x,y+.85],[x+w,y-.1]],'#331b1d',.82);
      return;
    }
    // Soft upper eyelid shadow
    strokePts(c,[[x-w-.1,y-.5],[x,y-1.75],[x+w+.1,y-.6]],skin.s+'98',.6);
    c.beginPath();c.moveTo(x-w,y+.15);c.quadraticCurveTo(x-.1,y-1.5,x+w,y-.1);
    c.quadraticCurveTo(x,y+1.15,x-w,y+.15);c.closePath();
    c.fillStyle='#fcf4ea';c.fill();
    c.save();c.clip();
    oval(c,x+lookX,y-.1,.96,1.08,look.eye);
    oval(c,x+lookX,y-.05,.48,.60,'#120a14');
    // Subtle lower iris glow for readability at 1x scale
    oval(c,x+lookX,y+.55,.55,.35,'#ffffff48');
    c.restore();
    oval(c,x+lookX-.34,y-.52,.30,.30,'#ffffff');
    strokePts(c,[[x-w-.15,y+.1],[x-.1,y-1.65],[x+w+.2,y-.25]],'#221216',.82);
    strokePts(c,[[x-w*.65,y+.9],[x+.1,y+1.18],[x+w*.7,y+.62]],skin.s+'b8',.42);
  }

  function brow(x,y,w,k){
    const angry=fierce?.8:0;
    strokePts(c,[
      [x-w,y+(k<0?-.1:.5)+(k>0?angry:0)],
      [x,y-.8+angry*.4],
      [x+w,y+(k<0?.5:-.1)+(k<0?angry:0)]
    ],hair.d,1.08);
  }

  function ear(x,y,flip=1){
    c.save();c.translate(x,y);c.scale(flip,1);
    shape(c,'M.8 -2.1C-1.2 -2.9 -2.3 -1.1 -1.7 .5C-1.4 1.8 -.5 2.7 .7 2Z',ramp(c,-2,0,1,0,skin.m,skin.s),INK,.45);
    line(c,'M.2 -1.2Q-1.3 -1.1 -.8 .4Q-.6 1.1 .2 1.1',skin.d+'a8',.48);
    c.restore();
  }

  function face(){
    const flesh=(a,b)=>ramp(c,a,-15,b,-2,skin.l,skin.m,skin.m,skin.s);
    if(profile){
      shape(c,'M-3.8 -9C-3.4 -4.6 -1.2 -2 1.2 -.2C2.8 .5 4.6 .1 4.8 -1.3L4.5 -2.5L5.2 -3.1L4.8 -3.8L5.3 -4.4L5.1 -5.2L7.0 -5.9C7.0 -6.9 5.5 -8.3 5.3 -9.4C5.4 -11 5.6 -12.6 4.8 -14.2C3 -17 -3.8 -16 -3.8 -9Z',flesh(4,-3),INK,.54);
      shape(c,'M-3.1 -6C-1.6 -2.8 .4 -1.2 2.2 -.2C-.6 -.5 -2.9 -2.6 -3.1 -6Z',skin.s+'d0');
      oval(c,2.9,-6.6,.7,1.4,skin.h+'68');
      eye(3.5,-7.7,1.18,.45);brow(3.5,-9.9,1.55,1);
      line(c,'M5.0 -5.2Q5.5 -4.8 6.0 -5.4',skin.d,.55);
      if(shout)shape(c,'M5.0 -3.8Q2.9 -3.6 3.1 -2.6Q3.6 -1.8 4.6 -2.4Z','#561e24');
      else line(c,'M5.1 -3.4L2.9 -3.1',blend(skin.s,'#8a2c36',.52),.7);
      oval(c,2.1,-5.0,1.4,.9,'#d8685432');ear(-.9,-7.2);
    }else if(quarter){
      ear(-4.3,-7.0);
      shape(c,'M-4.9 -9C-4.9 -5 -2.8 -1.4 1.0 -.1C2.8 .3 4.2 -.8 4.9 -2.6C5.3 -4 5.2 -5.2 5.6 -6.6C5.9 -8 5.5 -8.8 5.7 -10.2C5.8 -14.6 2.6 -16.6 -.4 -16.4C-3.6 -16.2 -4.9 -12.6 -4.9 -9Z',flesh(4,-4),INK,.54);
      shape(c,'M-4.6 -7C-3.6 -3.2 -1.4 -1.0 1.4 -.2C-1.6 -.3 -4.6 -3 -4.6 -7Z',skin.s+'c4');
      // Sculpted cheekbone highlight & brow bridge shadow
      oval(c,-1.5,-5.8,1.5,1.0,skin.h+'44');
      eye(-.1,-7.6,1.42,.35);eye(4.15,-7.6,.98,.22);brow(-.2,-9.9,1.72,-1);brow(4.2,-9.9,1.08,1);
      strokePts(c,[[2.7,-8.2],[3.6,-6.1],[4.2,-4.9]],skin.s,.65);
      strokePts(c,[[4.2,-4.9],[3.6,-4.3],[2.5,-4.6]],skin.d+'c8',.62);
      oval(c,3.0,-6.2,.44,.95,skin.h+'d0');
      if(shout)oval(c,2.6,-2.4,1.25,.95,'#561e24',skin.d,.42);
      else{
        line(c,'M1.1 -2.7Q2.6 -2.1 3.9 -2.9',blend(skin.d,'#8a2c36',.45),.7);
        line(c,'M1.9 -1.7Q2.7 -1.4 3.3 -1.8',skin.h+'98',.52);
      }
      oval(c,-1.3,-5.0,1.4,.9,'#d8685434');
    }else{
      ear(-5.5,-7.0);ear(5.5,-7.0,-1);
      shape(c,'M-5.6 -9.4C-5.7 -5.4 -4.2 -2.2 -1.6 -.5Q0 .4 1.6 -.5C4.2 -2.2 5.7 -5.4 5.6 -9.4C5.6 -14.2 3 -16.6 0 -16.6C-3 -16.6 -5.6 -14.2 -5.6 -9.4Z',flesh(-3,4),INK,.54);
      shape(c,'M5.4 -8C4.9 -4.3 3 -1.5 .8 -.2C2.4 -2 3.6 -4.6 3.9 -8Z',skin.s+'a8');
      oval(c,-2.8,-5.8,1.5,.95,skin.h+'40');
      eye(-2.45,-7.6,1.48,.12);eye(2.45,-7.6,1.48,-.12);brow(-2.5,-9.9,1.75,-1);brow(2.5,-9.9,1.75,1);
      strokePts(c,[[.5,-8.1],[.9,-5.9],[1.15,-4.9]],skin.s,.65);
      strokePts(c,[[-.8,-4.6],[.1,-4.1],[1.0,-4.6]],skin.d+'c8',.62);
      oval(c,-.15,-6.3,.45,1.05,skin.h+'d4');
      if(shout)oval(c,0,-2.4,1.45,1.0,'#561e24',skin.d,.42);
      else{
        line(c,'M-1.7 -2.7Q0 -2.1 1.7 -2.7',blend(skin.d,'#8a2c36',.45),.72);
        line(c,'M-.8 -1.7Q0 -1.4 .8 -1.7',skin.h+'98',.52);
      }
      oval(c,-3.3,-5.0,1.4,.9,'#d8685436');oval(c,3.4,-5.0,1.3,.8,'#d868542a');
    }
  }

  const locks=(a,b)=>ramp(c,a,-17.5,b,-3.5,hair.h,hair.l,hair.m,hair.s);

  function mane(s,a,b,crownX,crownY,reachY,n=10){
    shape(c,s,locks(a,b),INK,.6);
    c.save();c.clip(pathOf(s));
    for(let i=0;i<n;i++){
      const t=(i+.5)/n*2-1,x=crownX+t*7.6,bow=crownX+t*9.0;
      strokePts(c,[[crownX+t*1.6,crownY],[bow,lerp(crownY,reachY,.34)],[x,reachY]],i%2?hair.d+'c0':hair.s,i%2?.58:.82);
      if(i%3===1)strokePts(c,[[crownX+t*1.6-.5,crownY+.4],[bow-.7,lerp(crownY,reachY,.32)],[x-.7,reachY]],hair.h+(t<.35?'d0':'58'),.58);
    }
    oval(c,crownX-1.6,crownY+2.5,3.9,1.25,hair.h+'62',null,0,-.32);
    c.restore();
  }

  function beard(){
    if(!look.beard||back)return;
    c.save();
    if(profile){
      shape(c,'M-1.8 -5.8C-1.0 -3.6 1.5 -4.0 2.5 -4.4Q3.8 -4.8 5.2 -4.1L4.4 -3.2L2.8 -2.8L4.9 -1.9C5.6 .8 4.4 3.8 2.2 5.4C.2 3.6 -1.6 -1.4 -1.8 -5.8Z',locks(3,0),INK,.48);
      line(c,'M.4 -2.2Q1.6 .8 2.6 4.0M2.6 -1.6Q3.6 .8 3.2 3.2',hair.d+'b8',.5);
      line(c,'M1.2 -3.4Q2.6 -3.8 4.6 -3.4',hair.h+'a0',.5);
    }else if(quarter){
      shape(c,'M-4.0 -6.4C-3.0 -3.8 -.5 -3.3 1.0 -3.9Q2.8 -4.8 4.8 -3.7L4.1 -2.9L2.6 -3.1L1.0 -2.8L1.3 -1.9L3.6 -1.9L5.1 -2.9C5.4 .4 3.9 4.2 1.8 5.8C-1.0 4.2 -3.8 -1.2 -4.0 -6.4Z',locks(2,-1),INK,.48);
      line(c,'M-1.5 -2.0Q0 1.4 1.2 4.6M1.5 -1.0Q2.1 1.6 1.9 4.4M3.5 -1.0Q3.5 1.2 2.7 3.2',hair.d+'b8',.5);
      line(c,'M-.6 -3.3Q1.6 -4.0 4.2 -3.2',hair.h+'a0',.5);
    }else{
      shape(c,'M-5.4 -6.6C-4.4 -3.8 -2.6 -3.7 -1.8 -3.9Q0 -4.9 1.8 -3.9C2.6 -3.7 4.4 -3.8 5.4 -6.6C5.6 -1.2 3.2 4.2 0 6.0C-3.2 4.2 -5.6 -1.2 -5.4 -6.6Z',locks(-2,3),INK,.48);
      // Distinct mustache arch & layered wizard beard strands
      line(c,'M-1.6 -2.6Q0 -2.1 1.6 -2.6','#64282e',.75);
      line(c,'M-3.4 -3.2Q-1.4 -4.2 0 -3.5Q1.4 -4.2 3.4 -3.2',hair.h+'a8',.6);
      line(c,'M-3.5 -2.2Q-2.0 1.6 -.8 4.4M0 -.8V4.8M3.5 -2.2Q2.0 1.6 .8 4.4',hair.d+'b8',.5);
      line(c,'M-2.7 -1.2Q-1.6 1.8 -.6 3.8',hair.h+'b8',.5);
    }
    c.restore();
  }

  const longHair=look.cut==='long'||look.cut==='wave';

  function hairBack(){
    const wave=look.cut==='wave';
    if(profile){
      shape(c,wave
        ?'M2.0 -17.2C-7.2 -18.4 -9.8 -10.8 -7.4 -4.6C-10.4 -.2 -6.4 4.2 -9.4 9.0Q-4.6 10.6 -1.2 6.8L.4 -4.0Z'
        :'M2.0 -17.2C-6.6 -18.2 -7.8 -10.0 -6.8 -4.0C-6.8 1.4 -6.6 5.6 -6.8 9.8Q-3.2 10.2 -.8 7.4L.4 -4.0Z',
        locks(-7,0),INK,.6);
    }else if(quarter){
      shape(c,wave
        ?'M1.0 -17.2C-7.8 -18.0 -9.8 -9.6 -7.4 -4.6C-10.4 -.2 -6.6 4.2 -9.4 9.0Q-2.6 10.8 0 5.8L4.4 3.4L5.4 -9.0Z'
        :'M1.0 -17.2C-7.0 -17.8 -7.8 -9.2 -7.0 -4.0L-7.0 9.4Q-2.8 10.4 0 6.4L4.2 3.2L5.2 -9.0Z',
        locks(-7,3),INK,.6);
    }else{
      shape(c,wave
        ?'M0 -18.2C-8.4 -18.2 -9.8 -9.4 -7.4 -4.4C-10.6 -.2 -6.8 4.2 -9.8 8.8Q-5.0 10.8 -2.6 5.4L2.6 5.4Q5.0 10.8 9.8 8.8C6.8 4.2 10.6 -.2 7.4 -4.4C9.8 -9.4 8.4 -18.2 0 -18.2Z'
        :'M0 -18.2C-7.2 -18.2 -7.8 -9.2 -7.0 -4.0L-7.4 9.2Q-4.2 10.2 -2.6 5.4L2.6 5.4Q4.2 10.2 7.4 9.2L7.0 -4.0C7.8 -9.2 7.2 -18.2 0 -18.2Z',
        locks(-6,6),INK,.6);
    }
    if(wave){
      line(c,profile?'M-7.8 -6Q-5.4 -2 -8.0 2Q-5.6 5 -7.4 8':'M-8.2 -5Q-5.8 -1 -8.4 3M8.2 -5Q5.8 -1 8.4 3',hair.h+'a8',.68);
    }
  }

  function hairTop(){
    if(hooded)return hood();
    const wild=look.cut==='tousle',wave=look.cut==='wave';
    if(back){
      c.save();if(quarter)c.translate(1,0);
      if(longHair){
        mane(wave
          ?'M0 -18.4C-8.6 -18.4 -9.6 -10.4 -7.4 -5.0C-10.4 -.8 -6.4 4.2 -9.0 9.8Q-4.2 12.6 0 11.0Q4.2 12.6 9.0 9.8C6.4 4.2 10.4 -.8 7.4 -5.0C9.6 -10.4 8.6 -18.4 0 -18.4Z'
          :'M0 -18.4C-7.6 -18.4 -7.8 -10.0 -7.0 -5.0L-7.2 10.2Q-3.2 12.4 0 11.2Q3.2 12.4 7.2 10.2L7.0 -5.0C7.8 -10.0 7.6 -18.4 0 -18.4Z',
          -6,6,0,-18,11);
        // Hair clasp / silk ribbon band in back
        shape(c,'M-5.8 -.8Q0 1.6 5.8 -.8L5.5 1.5Q0 3.8 -5.5 1.5Z',wave?MAT.crimson.m:MAT.brass.m,INK,.45);
        if(wave)oval(c,0,1.4,1.3,1.1,GOLD_BRIGHT,INK,.3);
      }else{
        mane(wild
          ?'M0 -19.8L-2.6 -18.6L-5.4 -20.0L-5.6 -17.0L-8.4 -16.4L-7.0 -13.2L-9.0 -10.2L-6.8 -7.8L-7.2 -4.0L-4.2 -3.4L-2.6 -1.2L0 -2.6L2.6 -1.2L4.2 -3.4L7.2 -4.0L6.8 -7.8L9.0 -10.2L7.0 -13.2L8.4 -16.4L5.6 -17.0L5.4 -20.0L2.6 -18.6Z'
          :'M0 -18.2C-7.2 -18.2 -7.4 -10.0 -6.2 -4.8Q-4.0 -1.8 -2.0 -2.5Q0 -1.5 2.0 -2.5Q4.0 -1.8 6.2 -4.8C7.4 -10.0 7.2 -18.2 0 -18.2Z',
          -5.5,5.5,0,-16,-2);
      }
      c.restore();return;
    }

    if(profile){
      if(wild){
        mane('M6.0 -11.4Q8.4 -13.8 5.8 -15.6Q6.8 -18.8 3.0 -18.2Q1.0 -21.2 -2.2 -18.4Q-5.4 -20.4 -6.0 -16.6Q-8.8 -15.8 -7.0 -12.4Q-9.2 -9.4 -6.0 -7.2L-6.4 -4.0L-2.4 -3.4L-1.6 -7.8L-.4 -10.4Q2.6 -11.8 6.0 -11.4Z',1,-4,.4,-18.5,-3);
      }else{
        mane('M5.8 -11.8C6.0 -16.2 2.4 -18.6 -1.0 -18.2C-6.4 -17.8 -6.8 -11.0 -5.8 -4.4L-2.2 -3.4L-1.8 -8.0L.3 -10.2L2.2 -10.8Q4.2 -12.6 5.8 -11.8Z',1,-3.2,.6,-17.8,-3);
      }
      if(wave)shape(c,'M-2.2 -8.6Q-5.2 -3.2 -2.0 1.6Q-5.6 4.8 -3.6 8.2L-6.2 6.6Q-7.4 2.0 -5.0 -3.2Z',locks(-6,-2),INK,.48);
    }else if(quarter){
      if(wild){
        mane('M6.2 -9.4Q8.6 -12.8 5.8 -15.2Q6.8 -18.6 3.0 -18.4Q.4 -21.2 -2.4 -18.6Q-5.8 -20.2 -6.0 -16.4Q-8.8 -15.2 -6.8 -12.0Q-8.8 -9.2 -6.0 -6.8L-5.6 -4.6L-3.6 -6.0L-3.2 -9.8Q-.6 -13.2 2.6 -11.8Q4.8 -11.6 6.2 -9.4Z',-1,2.5,1.2,-18.5,-4);
      }else{
        mane('M6.1 -8.4C7.2 -14.6 4.2 -18.6 0 -18.4C-5.6 -18.4 -7.2 -12.4 -6.0 -4.6L-3.8 -5.8C-3.6 -9.0 -2.4 -11.8 1.6 -13.2Q3.8 -12.6 5.2 -11.2Z',-1,2,1.4,-17.8,-4);
      }
      if(wave){
        mane('M-5.8 -9.6C-8.8 -5.0 -5.4 -.6 -8.4 4.6Q-5.8 8.0 -3.0 6.0C-2.4 1.2 -4.4 -2.8 -3.4 -7.2Z',-7.5,-3,-4.8,-9,6,6);
      }else if(longHair){
        mane('M-5.8 -9.2C-7.2 -4.0 -6.0 0 -6.8 5.6L-3.6 6.8C-3.0 1.2 -3.6 -3.0 -3.4 -7.2Z',-6,-3,-4,-9,6,5);
      }
    }else{
      if(wild){
        // Sculpted windswept golden tufts with dynamic silhouette
        mane('M-6.4 -6.8Q-9.0 -10.2 -6.8 -13.4Q-8.4 -16.8 -5.2 -17.4Q-4.4 -20.4 -1.4 -18.6Q.8 -21.2 3.2 -18.6Q6.4 -20.2 6.6 -16.6Q9.0 -15.4 7.0 -12.4Q8.8 -9.6 6.4 -6.8L5.0 -10.2Q3.2 -13.0 1.4 -10.4Q0 -13.4 -1.8 -10.2Q-3.6 -13.0 -5.0 -10.0Z',-4.5,4.5,.6,-19.0,-5);
      }else{
        mane('M-6.0 -4.6C-7.6 -12.2 -5.6 -18.6 0 -18.5C5.6 -18.6 7.6 -12.2 6.0 -4.6L4.9 -8.6Q4.4 -12.0 .8 -13.6Q-3.6 -12.8 -4.9 -8.6Z',-4,4,.8,-17.8,-5);
      }
      if(wave){
        // Voluminous curling cheek-framing auburn ringlets
        shape(c,'M-5.8 -9.4C-8.6 -4.8 -5.2 -.8 -8.2 4.6Q-6.0 7.6 -3.6 5.6C-3.0 1.2 -5.0 -2.6 -4.5 -8.0Z',locks(-8,-4),INK,.48);
        shape(c,'M5.8 -9.4C8.6 -4.8 5.2 -.8 8.2 4.6Q6.0 7.6 3.6 5.6C3.0 1.2 5.0 -2.6 4.5 -8.0Z',hair.s,INK,.48);
      }else if(longHair){
        shape(c,'M-5.8 -9.0C-6.8 -4.0 -5.6 0 -6.4 5.6L-4.0 6.4C-3.8 1.2 -4.8 -3.0 -4.7 -8.0Z',locks(-6,-4),INK,.46);
        shape(c,'M5.8 -9.0C6.8 -4.0 5.6 0 6.4 5.6L4.0 6.4C3.8 1.2 4.8 -3.0 4.7 -8.0Z',hair.s,INK,.46);
      }
    }
  }

  // DEEP OVERHANGING POINTED MEDIEVAL MAGE COWL (replaces tight balaclava hood)
  function hood(){
    const cowl=cloak?lining:cloth;
    if(back){
      shape(c,'M0 -24.2Q-4.4 -21.2 -7.4 -17.6C-10.2 -13.0 -10.0 -7.6 -9.0 -3.4C-8.6 0 -9.8 3.0 -10.6 5.6Q0 9.6 10.6 5.6C9.8 3.0 8.6 0 9.0 -3.4C10.0 -7.6 10.2 -13.0 7.4 -17.6Q4.4 -21.2 0 -24.2Z',
        round(c,-10.5,10.5,cowl),INK,.65);
      shape(c,'M0 -23.6L-3.0 -11.0L0 -3.0L3.0 -11.0Z',cowl.d+'90');
      line(c,'M0 -23.4Q-1.8 -9.2 0 5.8',cowl.d,1.0);
      line(c,'M-6.4 -16.0Q-7.8 -6.6 -6.8 2.6M5.0 -17.4Q7.2 -9.4 6.4 1.2',cowl.h+'80',.75);
      line(c,'M-9.8 4.8Q0 8.6 9.8 4.8',GOLD,1.0);
      return;
    }

    if(!profile&&!quarter){
      shape(c,'M-6.0 -15.2Q0 -18.4 6.0 -15.2L5.6 -8.8Q0 -11.6 -5.6 -8.8Z','#10081ab8');
    }else if(quarter){
      shape(c,'M-5.0 -14.2Q.4 -17.8 6.4 -14.0L5.8 -8.8Q1.6 -11.4 -4.4 -9.2Z','#10081ab8');
    }else{
      shape(c,'M-.8 -14.6Q3.4 -16.8 6.4 -13.6L5.4 -9.2Q2.4 -11.0 -.4 -9.8Z','#10081ab8');
    }

    const s=profile
      ?'M7.2 -14.2Q5.4 -20.0 0 -22.2Q-4.8 -24.0 -9.2 -20.8Q-8.2 -17.8 -10.8 -12.6C-10.4 -7.8 -9.4 -4.6 -8.4 -2.2L-9.6 5.6Q-2.2 8.0 3.8 4.0C-.6 -.8 -2.8 -6.2 -1.0 -11.8Q2.2 -15.8 7.2 -14.2Z'
      :quarter
        ?'M7.8 -10.2C8.4 -17.0 4.6 -21.2 1.2 -22.8Q-3.8 -24.4 -8.2 -20.2C-10.4 -15.8 -10.4 -9.2 -8.6 -3.4L-9.8 5.6Q-1.2 8.6 6.6 3.8L1.8 1.0C-2.6 -1.4 -5.8 -5.8 -5.2 -10.4Q-2.8 -16.6 3.0 -16.2Q6.4 -15.2 7.8 -10.2Z'
        :'M0 -24.4Q-4.8 -21.2 -8.2 -16.6C-10.6 -12.2 -10.4 -7.2 -9.0 -3.4L-10.2 5.8Q0 9.4 10.2 5.8L9.0 -3.4C10.4 -7.2 10.6 -12.2 8.2 -16.6Q4.8 -21.2 0 -24.4ZM0 -17.0C5.0 -17.0 6.6 -12.0 6.0 -7.4C5.6 -3.4 2.8 -.4 0 1.4C-2.8 -.4 -5.6 -3.4 -6.0 -7.4C-6.6 -12.0 -5.0 -17.0 0 -17.0Z';
    const p=pathOf(s);
    c.fillStyle=round(c,-10.5,10.5,cowl);c.fill(p,'evenodd');
    c.strokeStyle=INK;c.lineWidth=.65;c.stroke(p);

    if(!profile&&!quarter){
      shape(c,'M-5.4 -9.4C-5.6 -14.0 -3.4 -16.4 0 -16.5C3.4 -16.4 5.6 -14.0 5.4 -9.4L3.6 -12.8L1.4 -11.0L-.4 -13.2L-2.6 -10.8L-3.8 -12.6Z',locks(-4,4),INK,.4);
      line(c,'M0 1.6C-3.2 -.4 -6.0 -3.4 -6.4 -7.6C-6.8 -12.2 -5.2 -17.4 0 -17.4C5.2 -17.4 6.8 -12.2 6.4 -7.6C6.0 -3.4 3.2 -.4 0 1.6Z',GOLD,1.0);
      line(c,'M-9.2 4.8Q0 8.0 9.2 4.8',GOLD,.9);
    }else if(quarter){
      shape(c,'M-4.6 -9.8Q-2.8 -15.6 2.6 -15.8Q5.4 -15.0 6.4 -11.4L4.2 -13.0L2.4 -11.0L.6 -13.0L-1.6 -10.6L-2.8 -11.6Z',locks(-3,4),INK,.4);
      line(c,'M7.8 -10.6Q6.4 -15.6 3.0 -16.6Q-3.2 -16.8 -5.6 -10.2Q-6.0 -5.0 1.4 1.2',GOLD,1.0);
      line(c,'M-8.8 4.6Q-1.2 7.4 5.6 3.4',GOLD,.85);
    }else{
      shape(c,'M5.8 -12.0L6.0 -14.6L1.6 -14.0L-1.0 -11.2L.6 -11.0L2.2 -12.6L3.4 -11.4Z',hair.m,INK,.4);
      line(c,'M7.2 -14.4Q2.0 -16.0 -1.4 -12.0Q-3.2 -6.2 3.0 3.4',GOLD,1.0);
      line(c,'M-8.6 4.6Q-2.2 6.8 3.0 3.4',GOLD,.85);
    }
    line(c,'M-6.6 -17.4Q-8.8 -9.6 -7.4 -1.6',cowl.h+'94',.8);
    line(c,'M-8.2 -13.0Q-5.4 -7.4 -6.2 1.8',cowl.d+'90',.7);
  }

  function headPose(fn){
    c.save();
    c.translate(lean+side*(strike-recoil*3)+side*.8+(sp?sp.twist*2.4*w:0),shoulder-3.6);
    c.rotate(side*(wind*.14+strike*.15-recoil*.52)+tilt*.03+(walking?0:idle*.012)+(sp?sp.headPitch*.045*w:0));
    fn();c.restore();
  }

  function neck(){
    c.save();c.translate(lean*.96,shoulder);
    shape(c,profile?'M-3 -8L2 -7L2.6 -2.6L-3.4 -2Z':'M-2.7 -8H2.7L3.3 -2.6Q0 -.4 -3.3 -2.6Z',
      ramp(c,0,-8,0,-2,skin.d,skin.s,skin.m),INK,.45);
    c.restore();
  }

  function collar(){
    const p=cloak?lining:robed?cloth:tone(blend(look.cloth,'#241a2c',.22));
    if(back)shape(c,'M-6.4 -1.6Q0 -4.8 6.4 -1.6L7.4 3.6Q0 6.4 -7.4 3.6Z',round(c,-7.4,7.4,p),INK,.62);
    else if(profile)shape(c,'M-5.2 -3.8Q-2.4 -1.4 1.2 -.4L4.2 1.8L1.6 4.6Q-3.2 4.2 -5.8 2.4Z',round(c,-6,5,p),INK,.62);
    else shape(c,'M-6.8 -3.0Q-4.6 .4 0 3.8Q4.6 .4 6.8 -3.0L7.6 2.8L1.7 6.6L0 5.0L-1.7 6.6L-7.6 2.8Z',round(c,-7.6,7.6,p),INK,.62);
    line(c,back?'M-6.2 -1.4Q0 -4.4 6.2 -1.4':profile?'M-5.0 -3.6Q-2.4 -1.2 1.2 -.2L4.0 1.8':'M-6.6 -2.8Q-4.6 .6 0 4.0Q4.6 .6 6.6 -2.8',
      royal||cloak?GOLD_BRIGHT:GOLD,royal||cloak?1.0:.85);
    // Cloak clasp brooch with gold chain across the collar
    if(cloak&&!back){
      if(!profile)line(c,'M-4.6 3.0Q0 5.6 4.6 3.0',GOLD_BRIGHT,.75);
      gem(c,side*2.4,5.1,1.65,1.65,'#de445e');
    }
  }

  function looseHair(){
    if(!longHair)return;
    headPose(()=>{
      c.transform(1,0,(side*(walking?2.2:.6)-trail*.8)/14,1,0,0);
      part('hair',[],[-13,-20,26,33],hairBack);
    });
  }

  function head(){
    headPose(()=>part('head',[gear?.hat,gear?.robe,gear?.cape,eyesShut,shout,fierce],[-18,-36,36,46],()=>{
      drawHatBack(c,{hat:gear?.hat});
      if(back){
        for(const k of quarter?[1]:[-1,1])ear(k*(quarter?5.2:5.9),-7,-k);
        shape(c,'M-5 -4C-3.6 0 3.6 0 5 -4V-10H-5Z',skin.s);
      }else{
        face();beard();
        if(gear?.hat==='hat')shape(c,'M-5.4 -13H5.8L5.7 -9.6Q0 -7.6 -5.3 -9.6Z','#180d246c');
      }
      hairTop();
      drawHatFront(c,{hat:gear?.hat,back,side,jewel});
    }));
  }

  // ---- ASSEMBLY, FAR TO NEAR ----
  const outfit=[gear?.robe,gear?.cape];
  const drawTorso=()=>chest(()=>part('torso',[...outfit,gear?.belt,gear?.amulet],[-15,-72,30,42],torso));
  const drawMantlePart=()=>chest(()=>part('mantle',outfit,[-16,-74,32,24],()=>
    drawMantle(c,{royal,robed,cloak,cloth,lining,look,back,profile,quarter})
  ));
  function drawCollar(){
    if(hooded)return;
    c.save();c.translate(lean,shoulder-4);part('collar',outfit,[-11,-8,22,18],collar);c.restore();
  }

  function drawTomeCached(){
    if(!gear?.shield)return;
    const tx=(back?6.5:-9.2)*(1-.55*side)-side*2,ty=-33+Math.abs(trail);
    c.save();c.translate(tx+sway,ty);c.rotate(.1+trail*.09);
    part('tome',[castLit?1:0],[-8,-11,16,20],()=>drawTomeLocal(c,{cast:castLit}),true);
    c.restore();
  }
  const raised=!back&&!profile&&(sp?['turn','heal','summon'].includes(sp.skill):channel>.1||wind+strike>.25);
  if(!back)cape();
  c.save();c.translate(sway,-rise);lapel();c.restore();
  for(const l of legs)leg(l);
  c.translate(sway,-rise);
  if(!back&&!profile)looseHair();
  if(back)arm(1);
  if(back||profile)arm(-1);
  skirt();
  if(!back&&!profile&&!raised)arm(-1);
  drawTorso();
  if(!back)drawTomeCached();
  neck();
  if(!back)arm(1);
  drawMantlePart();
  if(back){
    drawTomeCached();
    cape();
  }
  drawCollar();
  if(raised)arm(-1);
  if(profile)looseHair();
  head();
  return tip;
}
