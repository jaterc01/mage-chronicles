// Original modular equipment & material asset painters for the player's mage.
// Combines original Gemini (gemini-nano-banana-3) transparent modular sprites
// (mage-sprites.js) with crisp procedural Canvas 2D armor, cloth, and lighting.
import {getMageSprite} from './mage-sprites.js';

const TAU=Math.PI*2;
export const INK='#160f18';
export const GOLD='#ddb464';
export const GOLD_BRIGHT='#f7e0a3';

const lerp=(a,b,t)=>a+(b-a)*t;
const outlines=new Map(),tones=new Map();

export function pathOf(s){
  let p=outlines.get(s);
  if(!p)outlines.set(s,p=new Path2D(s));
  return p;
}

export function blend(a,b,t){
  const at=(h,i)=>parseInt(h.slice(i,i+2),16);
  return '#'+[1,3,5].map(i=>Math.round(lerp(at(a,i),at(b,i),t)).toString(16).padStart(2,'0')).join('');
}

// Shadows lean cool indigo and highlights lean warm parchment, matching the world palette.
export function tone(m){
  let p=tones.get(m);
  if(!p){
    p={
      x:blend(m,'#090614',.80),
      d:blend(m,'#0e0a1e',.64),
      s:blend(m,'#161028',.36),
      m,
      l:blend(m,'#ffefcf',.26),
      h:blend(m,'#fff6e2',.56)
    };
    tones.set(m,p);
  }
  return p;
}

export const MAT={
  leather:tone('#764a2e'),
  darkLeather:tone('#4a2d21'),
  dark:tone('#372728'),
  linen:tone('#dfd0b0'),
  brass:tone('#be8e44'),
  gold:tone('#d7aa52'),
  steel:tone('#909aa8'),
  darkSteel:tone('#49505e'),
  velvet:tone('#573c7a'),
  arcane:tone('#524080'),
  bootTravel:tone('#5c3954'),
  crimson:tone('#8e293d'),
  obsidian:tone('#261d32')
};

export function shape(c,s,fill,stroke,w=.6){
  const p=pathOf(s);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
}

export const line=(c,s,color,w)=>shape(c,s,null,color,w);

export function oval(c,x,y,a,b,fill,stroke,w=.5,turn=0){
  c.beginPath();c.ellipse(x,y,a,b,turn,0,TAU);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
}

export function ramp(c,x,y,u,v,...stops){
  const g=c.createLinearGradient(x,y,u,v);
  stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
  return g;
}

export const round=(c,x,u,p)=>ramp(c,x,0,u,0,p.s,p.l,p.m,p.s,p.d);

export function strokePts(c,points,color,w){
  c.beginPath();c.moveTo(...points[0]);
  if(points.length===3)c.quadraticCurveTo(...points[1],...points[2]);
  else for(const p of points.slice(1))c.lineTo(...p);
  c.strokeStyle=color;c.lineWidth=w;c.stroke();
}

export function glow(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#fffbe9');
  g.addColorStop(.26,col);
  g.addColorStop(1,col+'00');
  oval(c,x,y,r,r,g);
}

export function gem(c,x,y,a,b,col){
  oval(c,x,y,a+.85,b+.85,MAT.brass.m,INK,.45);
  oval(c,x,y,a+.35,b+.35,MAT.gold.h);
  oval(c,x,y,a,b,col,INK,.3);
  oval(c,x+a*.22,y+b*.25,a*.45,b*.38,'#0c081845');
  oval(c,x-a*.32,y-b*.36,a*.36,b*.32,'#ffffffe6');
}

// ---- STAFF HEADS & SHAFTS (Gemini Nano Banana 3 transparent finials + sculpted shafts) ----
export function drawStaff(c,{weapon,cast,jewel}){
  const eclipse=weapon==='eclipse',power=weapon==='power';
  const shaftMat=eclipse?MAT.steel:power?MAT.darkLeather:MAT.leather;

  // Tapered shaft with carved grip and metallic end-cap (connects cleanly to finial neck at y=-20)
  if(eclipse){
    shape(c,'M-1.25 42L-1.15 -21L1.15 -21L1.2 41Z',
      ramp(c,-1.7,0,1.4,0,MAT.steel.h,MAT.steel.m,MAT.darkSteel.d),INK,.55);
    line(c,'M-.55 38L-.55 -20',MAT.steel.h,.55);
    shape(c,'M-1.45 6H1.45V20H-1.45Z',ramp(c,-1.5,0,1.5,0,MAT.crimson.l,MAT.crimson.m,MAT.crimson.d),INK,.45);
    for(let v=8;v<=18;v+=3)line(c,`M-1.4 ${v}L1.4 ${v-1.2}`,GOLD,.65);
    shape(c,'M-1.6 38L0 44L1.6 38Z',ramp(c,-1.6,38,1.6,44,GOLD_BRIGHT,MAT.gold.m,MAT.brass.d),INK,.45);
    for(const v of [-9,-6,37])line(c,`M-1.8 ${v}l3.6 -.4`,GOLD,1.15);
  }else if(power){
    shape(c,'M-1.25 42L-1.2 -21L1.2 -21L1.2 41Z',
      ramp(c,-1.8,0,1.4,0,shaftMat.l,shaftMat.m,shaftMat.d),INK,.55);
    line(c,'M-.55 38L-.55 -20',shaftMat.h,.45);
    shape(c,'M-1.5 7H1.5V19H-1.5Z',ramp(c,-1.5,0,1.5,0,MAT.crimson.l,MAT.crimson.d),INK,.45);
    for(let v=9;v<=17;v+=3)line(c,`M-1.5 ${v}L1.5 ${v+1.1}`,MAT.brass.h,.6);
    for(const v of [-10,-7,38])line(c,`M-1.7 ${v}l3.4 -.4`,MAT.brass.h,1.1);
  }else{
    shape(c,'M-1.15 42L-1.05 -21L1.05 -21L1.15 41Z',
      ramp(c,-1.8,0,1.3,0,shaftMat.l,shaftMat.m,shaftMat.d),INK,.55);
    line(c,'M-.55 38L-.55 -20',shaftMat.h,.5);
    line(c,'M-.9 10L.9 8.5M-.9 14L.9 12.5M-.9 18L.9 16.5M-.9 22L.9 20.5',shaftMat.d,.55);
    for(const v of [-8,-6,38])line(c,`M-1.55 ${v}l3.1 -.5`,GOLD,1.05);
  }

  // Gemini transparent sprite finials (synchronous ImageData canvas, zero async lag)
  const spKey=eclipse?'staff_eclipse':power?'staff_power':'staff_mana';
  const sp=getMageSprite(spKey);
  if(sp){
    if(eclipse){
      c.drawImage(sp,-10.8,-44.2,21.6,24.9);
      glow(c,1.6,-33.5,cast?12.5:4.6,'#ffae42');
    }else if(power){
      c.drawImage(sp,-8.1,-43.3,16.2,23.8);
      glow(c,0,-33.2,cast?12.0:4.6,'#ff5e22');
    }else{
      c.drawImage(sp,-7.8,-43.2,15.6,23.9);
      if(cast){
        oval(c,-5.4,-36.5,.8,.8,'#e5fbff');
        oval(c,5.6,-30.5,.7,.7,'#9beeff');
      }
      glow(c,.2,-33.4,cast?11.5:3.9,jewel||'#68dcff');
    }
    return;
  }

  // Procedural fallback (unreachable when mage-sprites.js is present)
  glow(c,0,-32,cast?11:4,eclipse?'#ffae42':power?'#ff5e22':jewel||'#68dcff');
}

// ---- HEADWEAR: WIZARD HAT & FROST ROYAL CROWN (Gemini front/side + directional back) ----
export function drawHatBack(c,{hat}){
  if(hat!=='hat')return;
  const felt=MAT.velvet;
  c.save();c.translate(0,-12.5);c.rotate(-.05);
  oval(c,0,-.2,14.2,4.4,felt.d,INK,.7);
  oval(c,0,-.5,12.6,3.2,felt.x);
  c.restore();
}

export function drawHatFront(c,{hat,back,side,jewel}){
  if(hat==='hat'){
    const sp=!back&&getMageSprite('hat');
    if(sp){
      c.save();c.translate(0,-12.5);c.rotate(-.03);
      // Slight directional foreshortening keeps brim natural in profile & 3/4 views
      const sx=1-side*.1;
      c.scale(sx,1);
      c.drawImage(sp,-14.6,-19.2,29.2,21.6);
      c.restore();
      return;
    }
    // Back view keeps clean rear brim without showing the front buckle on the back
    const felt=MAT.velvet;
    c.save();c.translate(0,-12.5);c.rotate(-.05);
    shape(c,'M-7.4 -.5C-6.8 -5.4 -5 -9.8 -4.8 -13.2C-6.2 -15.4 -9 -16.4 -11.4 -15.2C-8.4 -18.8 -2.2 -19.2 1.2 -15.2C4.4 -11.2 6.2 -5.6 7.4 -.5Z',
      ramp(c,-9,-16,7,0,felt.l,felt.h,felt.m,felt.s,felt.d),INK,.62);
    line(c,'M-4.6 -12.6Q-1.2 -11.8 .8 -13.6M-5.4 -9.2Q-2.2 -7.6 .6 -8.8',felt.d,.75);
    shape(c,'M-7.5 -.7Q0 2.0 7.5 -.7L6.5 -4.1Q0 -1.5 -6.5 -4.1Z',
      ramp(c,-7.5,0,7.5,0,GOLD_BRIGHT,MAT.brass.m,MAT.brass.d),INK,.5);
    shape(c,'M-14.2 -.2C-12.4 5.2 12.4 5.2 14.2 -.2C10.2 1.9 -10.2 1.9 -14.2 -.2Z',
      ramp(c,-14,0,14,0,felt.l,felt.m,felt.d),INK,.62);
    line(c,'M-13.2 1.1C-9.2 4.6 9.2 4.6 13.2 1.1',GOLD,.85);
    c.restore();
  }else if(hat==='crown'){
    const sp=getMageSprite('crown');
    if(sp){
      c.save();c.translate(0,-13.0);
      const sx=1-side*.12;
      c.scale(sx,1);
      c.drawImage(sp,-9.2,-10.8,18.4,14.6);
      if(back){
        // Cover the front ice-sapphire on the rear silhouette so back view stays consistent
        shape(c,'M-2.2 -3.8H2.2V.6H-2.2Z',ramp(c,-2,0,2,0,MAT.steel.m,MAT.darkSteel.m),null);
        line(c,'M-7.8 1.2Q0 3.6 7.8 1.2',GOLD,.85);
      }
      c.restore();
      return;
    }
    // Fallback
    c.save();c.translate(0,-13.2);
    shape(c,'M-7.1 1.6L-8.8 -5.8L-5.1 -2.4L-3.4 -8.4L-.6 -3.8L0 -9.6L.6 -3.8L3.4 -8.4L5.1 -2.4L8.8 -5.8L7.1 1.6Q0 4.6 -7.1 1.6Z',
      ramp(c,-8.5,-9,8.5,3,'#ffffff','#dce7f5',MAT.steel.m,MAT.darkSteel.d),INK,.58);
    if(!back)gem(c,side*3.6,-.2,1.55,2.0,'#7ce2ff');
    c.restore();
  }
}

// ---- LAYERED PAULDRONS & SHOULDER MANTLE (4 distinct tiers) ----
export function drawMantle(c,{royal,robed,cloak,cloth,lining,look,back,profile,quarter}){
  const p=cloak?lining:robed?cloth:tone(blend(look.cloth,'#241a2c',.22));
  if(back){
    const s=quarter
      ?'M-4.2 -68.2C-8.6 -67.2 -11.4 -63.2 -10.8 -57.2Q-4 -52.6 2.2 -53.4Q8 -54.2 9.6 -57.8C9.6 -63.2 6.8 -67.2 3.8 -68.2Z'
      :'M-4.2 -68.2C-9.2 -67.2 -12.4 -63.2 -11.8 -57.0Q-5.6 -52.4 0 -52.0Q5.6 -52.4 11.8 -57.0C12.4 -63.2 9.2 -67.2 4.2 -68.2Z';
    shape(c,s,round(c,-12,12,p),INK,.62);
    line(c,quarter?'M-10 -58.4Q-4 -54.2 2.2 -54.8Q7.4 -55.4 9 -58.8':'M-11.2 -58.4Q-5.2 -54.0 0 -53.6Q5.2 -54.0 11.2 -58.4',
      royal||robed||cloak?GOLD:MAT.leather.l,royal||cloak?1.05:.8);
    if(royal){
      for(const k of [-1,1]){
        if(quarter&&k>0)continue;
        c.save();c.scale(k,1);
        shape(c,'M4.5 -67.4Q10.8 -68.6 13.0 -62.4L11.4 -59.2Q7.6 -61.8 4.8 -61.4Z',
          ramp(c,4,-68,13,-59,MAT.steel.h,MAT.steel.m,MAT.darkSteel.d),INK,.55);
        line(c,'M5.4 -65.4Q9.8 -66.2 12.1 -61.8',GOLD,.85);
        c.restore();
      }
    }
    return;
  }

  for(const k of [-1,1]){
    if(profile&&k<0)continue;
    c.save();
    if(profile)c.translate(-1.0,0);else c.scale(k,1);

    if(royal){
      if(profile){
        shape(c,'M-4.8 -61.2Q-.4 -58.4 4.8 -61.2L5.6 -56.4Q-.4 -53.6 -5.8 -56.6Z',
          ramp(c,-5,-61,5,-54,MAT.darkSteel.l,MAT.darkSteel.m,MAT.darkSteel.x),INK,.55);
        line(c,'M-5.2 -57.2Q-.4 -54.6 5.0 -57.2',GOLD,.8);
        shape(c,'M-4.6 -67.6Q0 -70.6 4.6 -67.4L6.2 -61.4Q0 -58.6 -6.2 -61.4Z',
          ramp(c,-6,-70,6,-59,MAT.steel.h,MAT.steel.m,MAT.darkSteel.m,MAT.darkSteel.d),INK,.62);
        line(c,'M-5.6 -62.2Q0 -59.6 5.6 -62.2',GOLD,.95);
        line(c,'M-3.6 -67.0Q0 -69.2 3.4 -66.8',MAT.steel.h,.65);
        oval(c,-3.2,-63.2,.55,.55,GOLD_BRIGHT);oval(c,3.2,-63.2,.55,.55,GOLD_BRIGHT);
      }else{
        const under=quarter&&k>0
          ?'M2.6 -67.6C6.8 -66.6 9.4 -63.2 9.2 -58.0Q6.6 -55.8 3.8 -57.4Q5 -62.4 2.6 -67.6Z'
          :'M3 -67.8C8.4 -67.0 12.0 -63.4 11.6 -57.4Q8.4 -54.8 4.4 -56.8Q5.4 -62.4 3 -67.8Z';
        shape(c,under,k<0?ramp(c,12,0,3,0,p.m,p.h,p.m,p.s):ramp(c,3,0,12,0,p.m,p.s,p.d),INK,.58);
        const l2=quarter&&k>0
          ?'M4.6 -62.8Q8.4 -63.6 10.2 -59.4L8.8 -57.2Q6.4 -59.2 4.4 -59.0Z'
          :'M5.2 -62.6Q10.2 -63.6 12.8 -58.8L11.2 -56.4Q7.8 -58.8 4.8 -58.6Z';
        shape(c,l2,ramp(c,5,-63,12,-56,MAT.darkSteel.l,MAT.darkSteel.m,MAT.darkSteel.x),INK,.52);
        const l1=quarter&&k>0
          ?'M3.4 -67.4Q8.6 -69.4 10.6 -63.2L9.2 -60.8Q6.6 -63.4 4.2 -62.8Z'
          :'M3.8 -67.8Q10.4 -70.4 13.4 -63.4L11.8 -60.4Q8.0 -63.6 4.8 -62.8Z';
        shape(c,l1,k<0
          ?ramp(c,13,-69,4,-60,MAT.steel.m,MAT.steel.h,'#eef4fc',MAT.steel.m,MAT.darkSteel.d)
          :ramp(c,4,-69,13,-60,MAT.steel.l,MAT.steel.m,MAT.darkSteel.m,MAT.darkSteel.x),INK,.62);
        line(c,quarter&&k>0?'M4.6 -63.2Q7.8 -64.4 9.8 -61.4':'M5.0 -63.4Q9.2 -64.8 12.2 -61.0',GOLD,.95);
        oval(c,quarter&&k>0?7.2:8.6,-65.2,.6,.6,GOLD_BRIGHT);
        oval(c,quarter&&k>0?8.8:10.8,-63.0,.55,.55,GOLD_BRIGHT);
      }
    }else if(robed||cloak){
      const s=profile
        ?'M-3.2 -67.6C-6.8 -65.0 -7.0 -60.0 -5.6 -56.2Q-.4 -53.2 4.8 -56.6C6.0 -60.6 5.2 -65.6 2.2 -67.6Q0 -66.4 -3.2 -67.6Z'
        :quarter&&k>0
          ?'M2.6 -67.6C6.8 -66.8 9.4 -63.0 9.0 -57.8Q6.6 -55.4 3.8 -57.2Q5 -62.4 2.6 -67.6Z'
          :'M2.8 -67.8C8.4 -67.2 12.0 -63.4 11.4 -57.2Q8.4 -54.4 4.4 -56.4Q5.4 -62.4 2.8 -67.8Z';
      shape(c,s,profile?round(c,-6.5,6.5,p):k<0?ramp(c,12,0,3,0,p.m,p.h,p.m,p.s):ramp(c,3,0,12,0,p.m,p.m,p.s,p.d),INK,.6);
      line(c,profile?'M-5.4 -62.4Q-.4 -60.2 4.6 -62.4':quarter&&k>0?'M4.4 -62.6Q6.8 -61.8 8.8 -63.0':'M4.8 -62.6Q8.2 -61.4 11.2 -63.0',p.d+'b0',.75);
      line(c,profile?'M-5.4 -57.8Q-.4 -55.0 4.6 -58.2':quarter&&k>0?'M4.0 -58.6Q6.6 -57.2 8.8 -59.2':'M4.6 -58.0Q8.2 -56.2 11.2 -59.0',GOLD,.95);
      if(k<0||profile)line(c,profile?'M-3.8 -65.4Q-.6 -64.0 2.6 -65.6':'M4.8 -66.2Q8.4 -65.8 10.6 -62.4',p.h+'90',.6);
    }else{
      const s=profile
        ?'M-3.0 -67.4C-6.2 -65.0 -6.4 -60.6 -5.0 -57.4Q-.4 -55.2 4.2 -57.8C5.2 -61.2 4.6 -65.6 2.0 -67.4Z'
        :quarter&&k>0
          ?'M2.8 -67.4C6.2 -66.6 8.4 -63.4 8.2 -59.0Q6.2 -57.2 4.0 -58.4Q5.0 -62.6 2.8 -67.4Z'
          :'M3.0 -67.6C7.6 -67.0 10.6 -63.8 10.2 -58.8Q7.6 -56.6 4.6 -58.0Q5.4 -62.6 3.0 -67.6Z';
      const yoke=MAT.leather;
      shape(c,s,profile?round(c,-6,6,yoke):k<0?ramp(c,10.5,0,3,0,yoke.m,yoke.l,yoke.m,yoke.s):ramp(c,3,0,10.5,0,yoke.m,yoke.s,yoke.d),INK,.58);
      line(c,profile?'M-4.6 -58.8Q-.4 -56.8 3.8 -59.2':quarter&&k>0?'M4.4 -59.6Q6.2 -58.6 7.8 -60.0':'M5.0 -59.4Q7.6 -58.0 9.8 -60.0',yoke.h+'99',.55);
      oval(c,profile?0:quarter&&k>0?6.2:7.2,-61.6,.55,.55,MAT.brass.h);
    }
    c.restore();
  }
}

// ---- CUFFS & ARCANE RUNE GAUNTLETS ----
export function drawSleeveCuff(c,{royal,robed,gloved,cloth}){
  if(royal){
    shape(c,'M-6.1 -1.6Q0 .8 6.1 -1.6Q5.6 1.8 0 2.3Q-5.6 1.8 -6.1 -1.6Z',cloth.x,INK,.6);
    shape(c,'M-6.0 -2.2Q0 .1 6.0 -2.2L5.2 -4.8Q0 -2.8 -5.2 -4.8Z',
      ramp(c,-6,0,6,0,MAT.darkSteel.l,MAT.steel.h,MAT.darkSteel.m,MAT.darkSteel.d),INK,.5);
    line(c,'M-5.9 -2.0Q0 .3 5.9 -2.0',GOLD,1.15);
    line(c,'M-5.1 -4.4Q0 -2.5 5.1 -4.4',GOLD_BRIGHT,.65);
    shape(c,'M-2.5 -.2H2.5L2.1 2.2H-2.1Z',round(c,-2.5,2.5,gloved?MAT.arcane:MAT.linen),INK,.4);
  }else if(robed){
    shape(c,'M-6.0 -1.5Q0 .7 6.0 -1.5Q5.5 1.8 0 2.2Q-5.5 1.8 -6.0 -1.5Z',cloth.d,INK,.6);
    line(c,'M-5.9 -1.8Q0 .5 5.9 -1.8',MAT.brass.s,2.2);
    line(c,'M-5.9 -2.1Q0 .2 5.9 -2.1',GOLD,1.1);
    line(c,'M-5.3 -3.7Q0 -1.6 5.3 -3.7',GOLD_BRIGHT,.55);
    shape(c,'M-2.4 -.3H2.4L2.0 2.3H-2.0Z',round(c,-2.4,2.4,gloved?MAT.arcane:MAT.linen),INK,.4);
  }else if(gloved){
    shape(c,'M-3.9 -4.8Q0 -3.6 3.9 -4.8L3.1 1.0Q0 2.0 -3.1 1.0Z',
      ramp(c,-3.9,0,3.9,0,MAT.arcane.l,MAT.arcane.h,MAT.arcane.m,MAT.arcane.d),INK,.58);
    line(c,'M-3.7 -4.2Q0 -3.0 3.7 -4.2',GOLD,1.0);
    line(c,'M-3.1 -.2Q0 .8 3.1 -.2',GOLD,.75);
    shape(c,'M0 -3.1L1.1 -1.8L0 -.5L-1.1 -1.8Z','#9ee6ff',INK,.25);
  }else{
    shape(c,'M-3.4 -4.5Q0 -3.4 3.4 -4.5L2.9 .9Q0 1.8 -2.9 .9Z',round(c,-3.4,3.4,MAT.leather),INK,.58);
    line(c,'M-3.1 -3.5Q0 -2.5 3.1 -3.5M-2.8 -.2Q0 .7 2.8 -.2',MAT.brass.l,.6);
    line(c,'M-1.2 -2.7L1.2 -.9M1.2 -2.7L-1.2 -.9',MAT.leather.h,.5);
  }
}

// ---- RUNE GRIMOIRE TOME (Gemini transparent sprite + belt chain, painted inside part cache) ----
export function drawTomeLocal(c,{cast}){
  line(c,'M0 -8.5L-.6 -4.0',GOLD,1.0);
  oval(c,-.2,-6.8,.65,.85,null,GOLD_BRIGHT,.45);
  const sp=getMageSprite('tome');
  if(sp){
    c.drawImage(sp,-5.8,-5.2,11.6,11.0);
    if(cast)glow(c,0,.1,5.4,'#70d8ff');
    return;
  }
  shape(c,'M-4.3 -4.6L3.7 -5.2L4.2 5.0L-3.8 5.6Z',
    ramp(c,-4.3,-5,4.2,5,'#8660b8','#4c3178','#201336'),INK,.6);
  shape(c,'M0 -2.7L1.6 .1L0 2.9L-1.6 .1Z',cast?'#e8fbff':'#9ae2ff',INK,.25);
}

// ---- ROYAL & SCHOLAR TABARDS ----
export function drawTabard(c,{mid,y,side,royal,cloth,jewel}){
  const w=lerp(3.8,2.5,side),b=lerp(5.8,4.0,side),x=side*2.6;
  c.beginPath();
  c.moveTo(x-w,-43);
  c.quadraticCurveTo(mid-w-.6,-26,mid-b,y-3.2);
  c.lineTo(mid,y+1.2);
  c.lineTo(mid+b,y-3.2);
  c.quadraticCurveTo(mid+w+.4,-26,x+w,-43);
  c.closePath();
  const p=royal?MAT.obsidian:MAT.linen;
  c.fillStyle=ramp(c,mid-b,0,mid+b,0,p.l,p.m,p.s);
  c.fill();
  c.strokeStyle=INK;c.lineWidth=1.45;c.stroke();
  c.strokeStyle=GOLD;c.lineWidth=.9;c.stroke();

  if(royal){
    c.beginPath();
    c.moveTo(x-w+1.1,-41.5);
    c.lineTo(mid-b+1.3,y-4.2);
    c.lineTo(mid,y-.6);
    c.lineTo(mid+b-1.3,y-4.2);
    c.lineTo(x+w-1.1,-41.5);
    c.strokeStyle=GOLD_BRIGHT+'90';c.lineWidth=.45;c.stroke();
  }

  c.save();c.translate((x+mid)/2,-23);c.scale(1-side*.3,1);
  if(royal){
    oval(c,0,0,4.2,4.6,null,GOLD,.55);
    shape(c,'M0 -6.8L1.3 -1.6L4.6 0L1.3 1.6L0 6.8L-1.3 1.6L-4.6 0L-1.3 -1.6Z',GOLD_BRIGHT,INK,.4);
    oval(c,0,0,1.15,1.25,'#ff9a52',INK,.25);
  }else{
    shape(c,'M0 -6.2L1.15 -1.4L4.2 0L1.15 1.4L0 6.2L-1.15 1.4L-4.2 0L-1.15 -1.4Z',cloth.m,INK,.4);
    oval(c,0,0,.95,1.05,jewel);
  }
  c.restore();
  strokePts(c,[[lerp(x,mid,.18),-39.5],[lerp(x,mid,.3),-30.5]],royal?GOLD:cloth.m,.85);
}
