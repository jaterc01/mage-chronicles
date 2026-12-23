// The main thread and terrain worker use exactly the same world-space noise.
// Visible patches still on their way. The page covers the view until they arrive,
// so a teleport fades instead of freezing.
export const terrain={missing:0};
const side=256, mix=(a,b,k)=>a+(b-a)*k;
function surface(w,h){
 if(typeof document==='undefined')return new OffscreenCanvas(w,h);
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 return canvas;
}
function hash(x,y){
 let h=Math.imul(x,374761393)+Math.imul(y,668265263);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967296;
}
function noise(x,y,s){
 const i=Math.floor(x/s),j=Math.floor(y/s);
 return mix(mix(hash(i,j),hash(i+1,j),x/s-i),mix(hash(i,j+1),hash(i+1,j+1),x/s-i),y/s-j);
}
function stone(c,x,y,w,h,angle,r){
 c.save();c.translate(x,y);c.rotate(angle);c.fillStyle='#382e26a8';
 c.beginPath();
 // Safari before 16 has no roundRect. Square stones are better than no game.
 if(c.roundRect)c.roundRect(-w/2,-h/2+1.4,w,h,2.2);else c.rect(-w/2,-h/2+1.4,w,h);
 c.fill();
 const light=43+Math.floor(r()*17);
 c.fillStyle='hsl('+(25+r()*12)+' 14% '+light+'%)';c.fill();
 c.strokeStyle='#302b245e';c.lineWidth=1.1;c.stroke();
 c.beginPath();c.moveTo(-w/2+.6,0);c.lineTo(-w/2+1.4,-h/2+1);
 c.lineTo(w/2-2,-h/2+.5);c.strokeStyle='#ffedc580';c.stroke();c.restore();
}
function plaza(){
 const canvas=surface(710,360);
 const c=canvas.getContext('2d');c.translate(355,180);c.scale(1,.5);
 let n=3;const r=()=>hash(n++,342);
 for(let ring=0;ring<24;ring++){
  const radius=ring*14+6;
  const num=Math.max(4,Math.floor(Math.PI*2*radius/(ring%5===0?16:24)));
  for(let i=0;i<num;i++){
   if(ring>=20&&r()<.23*(ring-19))continue;
   const a=(i+ring*.376)*2*Math.PI/num;
   stone(c,radius*Math.cos(a),radius*Math.sin(a),12+r(),radius*2*Math.PI/num-1,a,r);
  }
 }
 return canvas;
}
function patch(i,j,square){
 const canvas=surface(side,side);
 const c=canvas.getContext('2d'),left=i*side,top=j*side;
 const image=c.createImageData(side,side),d=image.data;
 let seed=0;const r=()=>hash(seed++,i*1000+j);
 for(let v=0,k=0;v<side;v++){
  const y=top+v,dy=(y-768)*2;
  for(let u=0;u<side;u++,k+=4){
   const x=left+u;
   const a=noise(x,y*2,83),b=noise(x,y*2,18),z=hash(x,y);
   const road=Math.min(Math.abs(Math.abs(x)-Math.abs(dy))*.71,Math.hypot(x,dy)-365);
   const soil=Math.min(1,Math.max(0,(130-road+a*152+b*55-131+z*36)/45));
   const dust=(a-.5)*46+(b-.5)*28+(noise(x,y*2,5)-.5)*30+(z-.5)*39;
   d[k]=mix(71,159,soil)+dust;d[k+1]=mix(78,134,soil)+dust;
   d[k+2]=mix(42,102,soil)+dust*.87;d[k+3]=255;
  }
 }
 c.putImageData(image,0,0);
 for(let q=0;q<4900;q++){
  const u=r()*side,v=r()*side,k=(Math.floor(u)+Math.floor(v)*side)*4;
  if(d[k]<d[k+1]){
   c.fillStyle=['#d7c87982','#454b23ba','#b3a84d9b','#2e3422b0','#e6d59883'][q%5];
   c.beginPath();c.moveTo(u,v);c.lineTo(u+1.7,v);c.lineTo(u+r()*6-3,v-r()*7);c.fill();
   if(q%58===0){c.fillStyle=q%116?'#e8dbc2':'#cc932f';c.fillRect(u,v,2,2)}
  }else{
   c.fillStyle=q%2?'#3e2c2457':'#fff6d745';
   c.fillRect(u,v,1+r()*2,r()*1.6);
  }
 }
 c.drawImage(square,-355-left,588-top);
 const film=c.getImageData(0,0,side,side);
 for(let n=0;n<film.data.length;n+=4){
   const grit=(r()-.5)*30;
   for(let k=0;k<3;k++)film.data[n+k]+=grit;
 }
 c.putImageData(film,0,0);
 return canvas;
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 const square=plaza();
 self.onmessage=({data:[i,j]})=>{
  const image=patch(i,j,square).transferToImageBitmap();
  self.postMessage(image,[image]);
 };
}
export function createLand(){
 const cache=new Map();
 let square,waiting=0;
 const draw=(i,j)=>patch(i,j,square??=plaza());
 const defer=window.requestIdleCallback?.bind(window)??(fn=>setTimeout(fn,24));
 let worker,active,bounds,queue=[],wanted=new Set();
 function fallback(){
  worker?.terminate();worker=null;
  if(active)queue.unshift(active);
  active=null;
 }
 if(typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&OffscreenCanvas.prototype.transferToImageBitmap){
  try{
   worker=new Worker(import.meta.url,{type:'module'});
   worker.onerror=worker.onmessageerror=fallback;
   worker.onmessage=({data:image})=>{
    if(active&&wanted.has(active.key)&&!cache.has(active.key))cache.set(active.key,image);
    else image.close();
    active=null;
    prefetch();
   };
  }catch{fallback()}
 }
 // Keep just one job in flight. A turn or teleport replaces the remaining queue.
 function prefetch(){
  if(active||document.hidden)return;
  while(queue.length){
   const job=queue.shift();
   if(cache.has(job.key))continue;
   active=job;
   if(worker)worker.postMessage([job.i,job.j]);
   else defer(()=>{
    if(wanted.has(job.key)&&!cache.has(job.key))cache.set(job.key,draw(job.i,job.j));
    active=null;
   },{timeout:150});
   break;
  }
 }
 return function paint(c,x,y,w,h){
  const left=Math.floor(x/side),right=Math.floor((x+w)/side),top=Math.floor(y/side),bottom=Math.floor((y+h)/side);
  if(!bounds||left!==bounds.left||right!==bounds.right||top!==bounds.top||bottom!==bounds.bottom){
   const dx=Math.sign(x-(bounds?.x??x)),dy=Math.sign(y-(bounds?.y??y));
   bounds={x,y,left,right,top,bottom};
   wanted.clear();queue=[];
   // A one-patch border scales with the viewport, even on 4K displays.
   for(let j=top-1;j<=bottom+1;j++)for(let i=left-1;i<=right+1;i++){
    const key=i+':'+j;
    wanted.add(key);
    if(cache.has(key)||key===active?.key)continue;
    const u=i<left?-1:i>right?1:0,v=j<top?-1:j>bottom?1:0;
    queue.push({i,j,key,priority:u||v?u*dx+v*dy:9});
   }
   queue.sort((a,b)=>b.priority-a.priority);
   for(const [key,image] of cache)if(!wanted.has(key)){
    image.close?.();cache.delete(key);
   }
  }
  const gaps=[];
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++)if(!cache.has(i+':'+j))gaps.push([i,j]);
  if(!gaps.length)waiting=0;
  // A step or two may outrun the worker and is drawn right here, without holes.
  // Whole screens go to the worker, unless it has gone silent.
  terrain.missing=worker&&gaps.length>2&&performance.now()-(waiting||=performance.now())<4000?gaps.length:0;
  if(!terrain.missing)for(const [i,j] of gaps)cache.set(i+':'+j,draw(i,j));
  prefetch();
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   const image=cache.get(i+':'+j);
   if(image)c.drawImage(image,i*side,j*side,side+.4,side+.4);
  }
 };
}
export function landscape(map,iso){
 const result=[];
 function add(kind,x,y){
  const p=iso(x,y);result.push({...p,kind,seed:x*157+y,depth:p.y});
 }
 for(const [kind,x,y] of [
  ['house',10,15],['house',15,10],['house',11,20],['house',20,11],
  ['house',22,15],['house',16,23],['stall',12,15],['well',13,12],
  ['stall',18,13],['crate',19,14],['crate',14,12],['crate',19,17],
  ['tree',11,14],['tree',13,20],['tree',19,10],['tree',10,19],['pine',17,11],
  ['tree',18,22],['tree',21,14],['tree',10,12],['crate',14,20],['ruin',9,16],
  ['tree',16,21],['ruin',22,17],['tree',13,9],['well',23,23]
 ])add(kind,x,y);
 for(let y=0;y<map.length;y++)for(let x=0;x<map[y].length;x++){
  if((x>=8&&x<=24&&y>=8&&y<=24)||(x>=40&&y>=40))continue;
  const n=hash(x,y),grave=x>=29&&x<=43&&y>=36&&y<=47;
  if(map[y][x]==='#'||(n<.082&&Math.abs(x-16)>1&&Math.abs(y-16)>1))
    add(grave?'ruin':hash(y,x)>.53?'tree':'pine',x,y);
  else if(n>.986)add(grave?'ruin':'crate',x,y);
 }
 return result;
}
