// The summoned squad: shared by the world and the screens, so both always agree.
export const charisma=(data,p)=>data.rules.cha+Math.floor(p.level/data.rules.chaLevels)+charm(data,p);
// Charisma from gear also makes every creature stronger.
export const charm=(data,p)=>Object.values(p.gear).reduce((n,k)=>n+(data.items[k]?.cha||0),0);
// What a mage can carry grows with the level. Close to the limit the mana stops coming back.
export const carryOf=(data,p)=>data.rules.carry+data.rules.carryLv*(p.level-1);
export const ladenAt=(data,p)=>Math.floor(carryOf(data,p)*data.rules.laden);
// Things nobody needs twice: more than one of the same plain gear, books already read, contracts
// already signed. [item, how many, gold for one]
export const spare=(data,p)=>Object.entries(p.items).flatMap(([k,n])=>{
  const i=data.items[k],price=data.shop[k]||i.worth;
  if(!price)return [];
  const many=i.slot&&!i.rare?n-1:i.teach&&p.spells?.includes(i.teach)||i.pact&&p.pacts?.includes(i.pact)?n:0;
  return many>0?[[k,many,Math.max(1,Math.floor(price/2))]]:[];
});
export const slotsFor=(data,cha)=>Math.max(1,data.rules.squadCha.filter(n=>cha>=n).length);
export const squadSlots=(data,p)=>slotsFor(data,charisma(data,p));
export const tamed=(data,p,k)=>!data.breeds[k].pact||!!p.pacts?.includes(k);
export const ready=(data,p,k)=>p.level>=data.breeds[k].level&&tamed(data,p,k);
// Without a choice of their own, a mage calls the strongest.
export function squadOf(data,p){
  const able=(p.squad||Object.keys(data.breeds).sort((a,b)=>data.breeds[b].level-data.breeds[a].level)).filter(k=>ready(data,p,k));
  return able.slice(0,squadSlots(data,p));
}
// Who a cast would call now, and what all of them cost.
export function absent(data,p,pets){
  const here=new Set(pets.filter(g=>g.owner===p.id).map(g=>g.breed||'guard'));
  return squadOf(data,p).filter(k=>!here.has(k));
}
export const cost=(data,list)=>list.reduce((n,k)=>n+data.breeds[k].mp,0);
