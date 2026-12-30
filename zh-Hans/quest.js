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
 if(!inTown&&me.hp<=me.maxHp*.35)return me.mp>=9?'血量偏低，先用愈光术':'血量偏低，先离开战斗';
 if(skip&&me.level<5)return quest(data,me,target,true);
 if(!inTown&&me.level<=4&&me.mp<(step?3:8)){
  if(me.weight>=ladenAt(data,me))return '负重太高，回村回魔或整理背包';
  if(me.items.blue&&me.blueUntil<=state.time)return '魔力不足，喝蓝露加快回魔';
  return me.gear.weapon==='mana'?'靠近敌人，用汲月短杖敲击回魔':'先拉开距离，等魔力恢复';
 }
 if(step?.target===target?.id&&step?.until>state.time){
  if(step.done)return '完成练习！换一只怪再试一次';
  return step.back?'现在用星矢追击':'冰锥命中，往空地退一步';
 }
 if(!target){
  const drops=state.drops.filter(d=>distance(me,d)<=8&&sight(data.map,me,d)).sort((a,b)=>distance(me,a)-distance(me,b));
  const drop=drops.find(d=>d.item!=='gold')??drops[0];
  if(drop&&me.level<=15&&distance(me,drop)>data.rules.pickup)return '走近'+drop.name+'会自动拾取';
  if(inTown&&state.schools?.length&&me.level>=10&&(!me.school||me.level>=15&&!me.core))
   return '法术笔记 → 元素专精，'+(me.level<15?'可免费试用':'可确认核心');
  if(me.level===3){
   if(me.items.book)return '背包里有法术笔记，研读可得 80 经验';
   return '再 '+(me.xpNext-me.xp)+' 经验升 4 级，找林地骷髅';
  }
 }
 if(state.players.length===1&&me.level>=12&&!me.captures){
  if(me.school==='ice'&&me.core&&state.schools?.includes('ice')&&target){
    if(target.kind==='boss')return '领主不会冻结，留意红色范围';
    if(target.frozenUntil>state.time)return '冻结中，拉开距离或用炎矢追击';
    if(target.immuneUntil>state.time)return '暂时免疫冻结，改用炎矢或星矢';
    if(me.combo?.target===target.id)return me.level>=20&&me.combo.hits===2?'第三击可用星矢或炎矢':'用星矢追击，别换目标';
    return '冰锥起手，3 秒内命中两发星矢';
  }
 }
 return quest(data,me,target);
}

const LANDS=[[12,'grave','荒冢墓园'],[20,'castle','黑铁古堡'],[30,'swamp','幽光沼泽'],[40,'frost','霜原']];
const TASKS={grave:'在荒冢墓园练功，升到 Lv. 12',castle:'在黑铁古堡练功，照任务列表挑战首领',swamp:'在幽光沼泽练功，升到 Lv. 30。踩着干地走',frost:'在霜原练功，暴风雪时靠近营火'};
// Where a player of this level belongs, and how to get there from the map they stand on.
function road(data,level){
 const [,id,name]=LANDS.find(([top])=>level<top)||[];
 if(!id)return '';
 if((data.id||'home')===id)return TASKS[id];
 return (data.id||'home')==='home'?'到海岛村找传送师席琳，前往'+name:'从传送石回海岛村，再前往'+name;
}
// One line telling a player what to do next.
export function quest(data,me,target,skip=false){
 const spare=Object.keys(me.items).some(k=>{
  const slot=data.items[k]?.slot;
  return slot&&slot!=='weapon'&&!me.gear[slot];
 });
 if(!me.kills&&(data.id||'home')==='home')return data.map[me.y]?.[me.x]==='s'?'往右下方走出村庄，找骷髅练功':'点一下敌人，就会走过去攻击';
 if(me.level<5){
  if(!skip&&[2,3].includes(me.level)&&me.hp>me.maxHp*.35&&target&&
    target.kind!=='boss'&&!target.elite&&data.monsters[target.kind]&&target.kind!=='archer'&&
    (data.monsters[target.kind].range??1)===1&&data.map[me.y]?.[me.x]!=='s'&&
    distance(me,target)>=2&&distance(me,target)<=4&&me.mp>=8&&sight(data.map,me,target))
    return me.level===2?'冰锥让它走慢，往空地退一步':'冰锥后退一步，用星矢追击';
  if(me.collection.includes('owl')&&!me.doll)return '打开背包的“娃娃变身”，启用雪鸮';
  if(spare)return '打开背包的“装备”，穿上防具';
  return '在东境林地打怪，升到 Lv. 5';
 }
 if(me.level<8)return '到荒废农庄 (50, 26) 对付小队，升到 Lv. 8';
 return road(data,me.level);
}
