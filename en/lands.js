// Which land a tile belongs to. Shared by the world rules, the picture and the music.
export const LANDS={
  village:{name:'Home Island',level:null},
  forest:{name:'Eastern Woods',level:[1,12]},
  grave:{name:'Barrow Graveyard',level:[8,18]},
  castle:{name:'Black Iron Keep',level:[14,30]},
  swamp:{name:'Glimmer Marsh',level:[20,30]},
  frost:{name:'The Snowfield',level:[28,40]},
};
// Only one map exists at a time. The home map holds the village and the forest.
let here='home',plan=null;
export const setLand=(id,look)=>{here=id;plan=look||null};
// The letter of a tile on the ground plan: c castle hall, p paving, ~ deep water, y graveyard.
export const planAt=(x,y)=>plan?.[y]?.[x];
export function landOf(x,y){
  if(here!=='home')return here;
  return x>=8&&x<=24&&y>=8&&y<=24?'village':'forest';
}
// The castle halls know no day. The siege grounds around them do.
export const lightOf=(x,y)=>{const land=landOf(x,y);return land==='castle'&&planAt(x,y)!=='c'?'siege':land};
// Every two minutes a blizzard crosses the frost for forty seconds.
export const STORM=120000,CALM=80000;
export const stormy=time=>time%STORM>=CALM;
export const reach=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
export const inside=(z,p)=>reach(z,p)<=z.r;
