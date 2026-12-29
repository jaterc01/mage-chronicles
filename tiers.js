// How hard the world is, from 1 to 10. Shared by the world and the screens.
export const TOP=10,OPEN=3;
export const tierOf=p=>Math.max(1,Math.min(TOP,Math.floor(p?.tier)||1));
export const tierCap=p=>Math.max(OPEN,Math.min(TOP,Math.floor(p?.tierMax)||OPEN));
// Level 1 is the game as it always was.
export function scale(t){
  const n=t-1;
  return {hp:1+.3*n+.03*n*n,hit:1+.13*n,xp:1+.25*n,gold:1+.25*n,drop:1+.15*n};
}
// How long an easy trial may last. Harder worlds and the far lands take longer.
export const parOf=(trial,level,t)=>(trial.bands.find(b=>level<=b.upto)||trial.bands.at(-1)).par*(1+.1*(t-1));
// Things that only exist from a certain level on.
export const prizes=(data,t)=>Object.keys(data.items).filter(k=>data.items[k].tier<=t);
export const nextPrize=(data,t)=>Object.keys(data.items).filter(k=>data.items[k].tier>t).sort((a,b)=>data.items[a].tier-data.items[b].tier)[0];
