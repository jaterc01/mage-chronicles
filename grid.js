// Both the local preview and the authoritative world use this exact grid.
export function stepTime(dx,dy,fast=false){
  return dx&&dy?(fast?400:500):(fast?300:350);
}
// The same pace for a stretch that starts or ends between two tiles.
export function legTime(dx,dy,fast=false){
  const a=Math.max(Math.abs(dx),Math.abs(dy)),b=Math.min(Math.abs(dx),Math.abs(dy));
  return a?a*stepTime(1,0,fast)+b*(stepTime(1,1,fast)-stepTime(1,0,fast)):0;
}
// Where a walker is on its present leg. Before the leg starts it is still finishing the last one.
export function legAt(leg,time){
  if(time<leg.start&&leg.prev)return legAt(leg.prev,time);
  const t=leg.end>leg.start?Math.max(0,Math.min(1,(time-leg.start)/(leg.end-leg.start))):1;
  return {x:leg.x+(leg.tx-leg.x)*t,y:leg.y+(leg.ty-leg.y)*t};
}
const adjacent=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
export function legalStep(x,y,dx,dy,pass){
  return pass(x+dx,y+dy)&&(!dx||!dy||(pass(x+dx,y)&&pass(x,y+dy)));
}
export function steerStep(x,y,dx,dy,pass,assist){
  if(legalStep(x,y,dx,dy,pass))return {x:x+dx,y:y+dy};
  // Only a sustained direction can follow a free edge. Never cut a corner.
  if(!assist)return;
  if(dx&&dy){
    if(pass(x+dx,y))return {x:x+dx,y};
    if(pass(x,y+dy))return {x,y:y+dy};
  }else if(pass(x+2*dx,y+2*dy)){
    // A one-cell post or an occupied cell, not a solid wall.
    for(const sign of [1,-1]){
      const sx=dy*sign,sy=dx*sign;
      if(pass(x+sx,y+sy)&&pass(x+sx+dx,y+sy+dy)&&pass(x+sx+dx*2,y+sy+dy*2))
        return {x:x+sx,y:y+sy};
    }
  }
}
export function routeStep(x,y,goal,pass){
  const tx=goal.x,ty=goal.y,reach=pass(tx,ty)?0:1;
  if(Math.max(Math.abs(tx-x),Math.abs(ty-y))<=reach)return;
  const dx=Math.sign(tx-x),dy=Math.sign(ty-y);
  // Try the unobstructed line first. A direct step alone can lead into a dead end.
  let a=x,b=y;
  while(a!==tx||b!==ty){
    const u=Math.sign(tx-a),v=Math.sign(ty-b);
    if(!legalStep(a,b,u,v,pass))break;
    a+=u;b+=v;
  }
  if(a===tx&&b===ty)return {x:x+dx,y:y+dy};
  const queue=[{x,y}],seen=new Set([y*65536+x]);
  const dirs=adjacent.slice().sort(([a,b],[c,d])=>(c-a)*dx+(d-b)*dy);
  for(let i=0;i<queue.length;i++){
    const n=queue[i];
    for(const [u,v] of dirs){
      const a=n.x+u,b=n.y+v,k=b*65536+a;
      if(seen.has(k)||!legalStep(n.x,n.y,u,v,pass))continue;
      const first=n.first||{x:a,y:b};
      if(Math.max(Math.abs(tx-a),Math.abs(ty-b))<=reach)return first;
      seen.add(k);queue.push({x:a,y:b,first});
    }
  }
}
