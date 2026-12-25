// The player's sorceress: pre-rendered frames, one sheet per outfit, loaded when worn.
const sheets=new Map(),listeners=new Set();
export const onMageAtlasReady=fn=>listeners.add(fn);

function load(name){
  let s=sheets.get(name);
  if(s||typeof createImageBitmap==='undefined')return s;
  sheets.set(name,s={});
  const get=ext=>fetch(new URL('./mage-'+name+ext,import.meta.url)).then(r=>{if(!r.ok)throw Error(r.status);return r});
  // Decode off the main thread. Drawing a fresh file would stop the game.
  s.done=Promise.all([get('.json').then(r=>r.json()),get('.webp').then(r=>r.blob()).then(createImageBitmap)])
    .then(([data,image])=>{Object.assign(s,data,{image});for(const fn of listeners)fn(name)}).catch(()=>{});
  return s;
}
export const sheetOf=gear=>(gear?.robe==='royal'?'royal':gear?.robe?'robe':'starter')+(gear?.cape?'-cape':'');
// The bust in the character window. Hats without a picture of their own look like the wide one.
export const portraitOf=gear=>'portrait-'+sheetOf({robe:gear?.robe})+'-'+(!gear?.hat?'none':gear.hat==='crown'?'crown':'hat')+'.webp';
// Resolves when the pictures are ready, or could not be read.
export const preloadMage=gear=>Promise.all([load(sheetOf(gear))?.done,gear?.hat&&load('hat')?.done]);

const spells=['light','fire','ice','turn','heal','summon'];
// Which picture shows this moment. Exported for tests.
export function frameOf({phase,idle,attack,hurt,cast,spell}){
  if(hurt>0)return ['hurt',hurt<.5?0:1];
  if(spell&&spells.includes(spell.skill)){
    const {charge:c,release:r}=spell;
    if(r>0)return r<.93?[spell.skill,r<.14?3:r<.42?4:r<.68?5:6]:['idle',0];
    return [spell.skill,c<.35?0:c<.75?1:2];
  }
  if(attack>0)return ['attack',attack<.2?0:attack<.36?1:attack<.49?2:attack<.65?3:attack<.82?4:5];
  if(cast>0)return ['light',cast<.4?0:1];
  if(phase!=null){const n=Math.floor(phase/(Math.PI*2)*12+.5);return ['walk',(n%12+12)%12]}
  return ['idle',idle>.2?1:idle<-.2?3:0];
}
// Names the picture, so that a caller can keep one drawing for all moments that share it.
// Empty while there are no pictures.
export function pictureOf(gear,pose){
  const s=sheets.get(sheetOf(gear));
  if(s)s.used=performance.now();
  return s?.image||shown?frameOf(pose).join('-'):'';
}
// The pictures show the mana staff. The other two get their own stone.
function finial(c,weapon,x,y){
  const color={power:['#ff5a24','#ffb27a','#7d130c'],eclipse:['#ffb03a','#fff0bd','#2a1430']}[weapon];
  if(!color)return;
  c.save();c.translate(x,y);
  const g=c.createRadialGradient(0,0,1,0,0,13);
  g.addColorStop(0,color[0]+'b0');g.addColorStop(1,color[0]+'00');
  c.fillStyle=g;c.fillRect(-13,-13,26,26);
  c.lineWidth=1;c.strokeStyle='#1c0d12';
  if(weapon==='eclipse'){
    // A dark sun in a golden ring.
    c.fillStyle=color[0];c.beginPath();
    for(let i=0;i<16;i++){const a=i*Math.PI/8,r=i%2?5.2:8.6;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
    c.closePath();c.fill();c.stroke();
    c.fillStyle=color[2];c.beginPath();c.arc(0,0,3.7,0,7);c.fill();
    c.strokeStyle=color[1];c.beginPath();c.arc(0,0,3.7,3.4,5.4);c.stroke();
  }else{
    c.fillStyle=color[2];c.beginPath();c.moveTo(0,-8);c.lineTo(4.6,-1);c.lineTo(0,7);c.lineTo(-4.6,-1);c.closePath();c.fill();c.stroke();
    c.fillStyle=color[0];c.beginPath();c.moveTo(0,-7);c.lineTo(3.8,-1);c.lineTo(0,2);c.lineTo(-3.8,-1);c.closePath();c.fill();
    c.fillStyle=color[1];c.beginPath();c.moveTo(0,-7);c.lineTo(0,2);c.lineTo(-3.8,-1);c.closePath();c.fill();
  }
  c.restore();
}
// The rune book floats open at her free side.
function grimoire(c,x,y){
  c.save();c.translate(x,y);
  const g=c.createRadialGradient(0,-2,1,0,-2,13);
  g.addColorStop(0,'#59b8ff70');g.addColorStop(1,'#59b8ff00');
  c.fillStyle=g;c.fillRect(-13,-15,26,26);
  c.lineWidth=.8;c.strokeStyle='#1a1020';
  for(const k of [-1,1]){
    c.fillStyle='#4a2466';c.beginPath();c.moveTo(0,3);c.lineTo(k*8.8,-.4);c.lineTo(k*8.8,-9);c.lineTo(0,-5);c.closePath();c.fill();c.stroke();
    c.fillStyle=k<0?'#f6ead0':'#dccdb0';c.beginPath();c.moveTo(0,1.6);c.quadraticCurveTo(k*4,-2.6,k*7.8,-1.6);c.lineTo(k*7.8,-9.4);c.quadraticCurveTo(k*4,-10,0,-6);c.closePath();c.fill();
    c.fillStyle='#3a8fe0';for(let i=0;i<3;i++)c.fillRect(k*4.4-1.8,-7.6+i*2,3.6,.9);
  }
  c.restore();
}
// Feet at the origin. Returns the place of the staff crystal, or null when nothing was drawn.
let shown=null;
// An open sheet takes 24 MB. Two outfits stay in memory, others for a minute, because
// several players may wear different clothes.
function forget(now){
  const old=[...sheets].filter(([name,s])=>name!=='hat'&&s.image).sort((a,b)=>(b[1].used||0)-(a[1].used||0)).slice(2).filter(([,s])=>now-(s.used||0)>6e4);
  for(const [name,s] of old){sheets.delete(name);s.image.close?.()}
}
export function paintMageAtlas(c,pose){
  const {angle,gear}=pose;
  const s=load(sheetOf(gear));
  if(!s)return null;
  // While a new outfit is loading she keeps the last one.
  s.used=performance.now();
  if(s.image&&s!==shown){shown=s;forget(s.used)}
  const sheet=shown;
  if(!sheet)return null;
  const raw=((Math.round(angle*4/Math.PI)%8)+8)%8,dir=raw>2&&raw<6?(12-raw)%8:raw;
  const [act,i]=frameOf(pose),box=sheet.f[dir]?.[act]?.[i];
  if(!box)return null;
  const [x,y,w,h,ax,ay,tx,ty,hx,hy]=box,k=1/sheet.r;
  c.drawImage(sheet.image,x,y,w,h,-ax*k,-ay*k,w*k,h*k);
  if(gear?.hat){
    const hats=load('hat'),b=hats?.image&&(hats.f[dir]?.[gear.hat]||hats.f[dir]?.hat)?.[0];
    if(b){const [u,v,p,q,bx,by,,,mx,my]=b,r=1/hats.r;c.drawImage(hats.image,u,v,p,q,hx-mx-bx*r,hy-my-by*r,p*r,q*r)}
  }
  finial(c,gear?.weapon,tx,ty);
  if(gear?.shield)grimoire(c,tx>0?-25:25,hy+34);
  return {x:tx,y:ty,sprite:true};
}
