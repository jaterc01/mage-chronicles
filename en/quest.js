import {ladenAt} from '../squad.js';
import {distance,sight} from './intent.js';

// Local practice has no rewards. Only confirmed hits and movement advance it.
export function practice(last,me,target,events,time){
 if(![2,3].includes(me.level))return null;
 if(last?.back&&!target&&events.some(e=>e.type==='light'&&e.source===me.id&&e.target===last.target&&e.time<last.until))
   return {...last,done:true};
 let step=last?.until>time&&last.target===target?.id?last:null;
 for(const e of events){
  if(e.source!==me.id)continue;
  if(e.type==='ice'&&e.target===target?.id&&e.time+3000>time){
   const from={x:e.fromX,y:e.fromY};
   step={target:e.target,from,range:distance(from,e),until:e.time+3000,back:false};
  }
  if(step?.back&&e.type==='light'&&e.target===step.target&&e.time<step.until)return {...step,done:true};
 }
 if(step&&!step.back&&distance(me,step.from)>0&&distance(me,target)>step.range)
   step={...step,back:true,done:me.level===2};
 return step;
}

export function fieldHint(data,me,target,state,step,skip=false){
 const inTown=data.map[me.y]?.[me.x]==='s';
 if(!me.kills)return quest(data,me,target,true);
 if(!inTown&&me.hp<=me.maxHp*.35)return me.mp>=9?'Health is low. Cast Mending Light':'Health is low. Leave the fight';
 if(skip&&me.level<5)return quest(data,me,target,true);
 if(!inTown&&me.level<=4&&me.mp<(step?3:8)){
  if(me.weight>=ladenAt(data,me))return 'Too heavy. Rest in the village or clear your bag';
  if(me.items.blue&&me.blueUntil<=state.time)return 'Low on mana. Drink Blue Dew';
  return me.gear.weapon==='mana'?'Get close and strike with the Moondraw Rod to draw mana':'Step back until your mana returns';
 }
 if(step?.target===target?.id&&step?.until>state.time){
  if(step.done)return 'Practice done! Try it on another monster';
  return step.back?'Now follow up with Star Bolt':'Ice Spike hit. Step back into the open';
 }
 if(!target){
  const drops=state.drops.filter(d=>distance(me,d)<=8&&sight(data.map,me,d)).sort((a,b)=>distance(me,a)-distance(me,b));
  const drop=drops.find(d=>d.item!=='gold')??drops[0];
  if(drop&&me.level<=15&&distance(me,drop)>data.rules.pickup)return 'Walk up to '+drop.name+' to pick it up';
  if(inTown&&state.schools?.length&&me.level>=10&&(!me.school||me.level>=15&&!me.core))
   return 'Spell Notes → Element schools: '+(me.level<15?'try one for free':'confirm your core');
  if(me.level===3){
   if(me.items.book)return 'You have Spell Notes in your bag. Study them for 80 experience';
   return 'Hunt skeletons in the woods. Experience to level 4: '+(me.xpNext-me.xp)+'';
  }
 }
 if(state.players.length===1&&me.level>=12&&!me.captures){
  if(me.school==='ice'&&me.core&&state.schools?.includes('ice')&&target){
    if(target.kind==='boss')return 'The Lord does not freeze. Watch the red areas';
    if(target.frozenUntil>state.time)return 'Frozen. Step back, or strike with Flame Bolt';
    if(target.immuneUntil>state.time)return 'Cannot freeze for now. Use Flame Bolt or Star Bolt';
    if(me.combo?.target===target.id)return me.level>=20&&me.combo.hits===2?'Third hit: Star Bolt or Flame Bolt':'Follow up with Star Bolt on the same target';
    return 'Open with Ice Spike, then two Star Bolts within 3 seconds';
  }
 }
 return quest(data,me,target);
}

const LANDS=[[12,'grave','Barrow Graveyard'],[20,'castle','Black Iron Keep'],[30,'swamp','Glimmer Marsh'],[40,'frost','The Snowfield']];
const TASKS={grave:'Train in the Barrow Graveyard up to Lv. 12',castle:'Train in the Black Iron Keep and face its leaders in quest order',swamp:'Train in Glimmer Marsh up to Lv. 30. Stay on dry ground',frost:'Train in the Snowfield. Stay near campfires in a blizzard'};
// Where a player of this level belongs, and how to get there from the map they stand on.
function road(data,level){
 const [,id,name]=LANDS.find(([top])=>level<top)||[];
 if(!id)return '';
 if((data.id||'home')===id)return TASKS[id];
 return (data.id||'home')==='home'?'See Celine, the teleporter on the home island, and go to '+name:'Use a waystone to return to the home island, then go to '+name;
}
// One line telling a player what to do next.
export function quest(data,me,target,skip=false){
 const spare=Object.keys(me.items).some(k=>{
  const slot=data.items[k]?.slot;
  return slot&&slot!=='weapon'&&!me.gear[slot];
 });
 if(!me.kills&&(data.id||'home')==='home')return data.map[me.y]?.[me.x]==='s'?'Leave the village down-right and hunt skeletons':'Tap an enemy to walk up and attack';
 if(me.level<5){
  if(!skip&&[2,3].includes(me.level)&&me.hp>me.maxHp*.35&&target&&
    target.kind!=='boss'&&!target.elite&&data.monsters[target.kind]&&target.kind!=='archer'&&
    (data.monsters[target.kind].range??1)===1&&data.map[me.y]?.[me.x]!=='s'&&
    distance(me,target)>=2&&distance(me,target)<=4&&me.mp>=8&&sight(data.map,me,target))
    return me.level===2?'Slow it with Ice Spike, then step back to open ground':'Ice Spike, step back, then Star Bolt';
  if(me.collection.includes('owl')&&!me.doll)return 'Open Dolls and forms in your bag and activate the Snow Owl';
  if(spare)return 'Open Gear in your bag and put on armor';
  return 'Hunt in the Eastern Woods up to Lv. 5';
 }
 if(me.level<8)return 'Fight the pack at the Abandoned Farm (50, 26) up to Lv. 8';
 return road(data,me.level);
}
