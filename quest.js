import {ladenAt} from './squad.js';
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
 if(!inTown&&me.hp<=me.maxHp*.35)return me.mp>=9?'血量偏低，先用癒光術':'血量偏低，先離開戰鬥';
 if(skip&&me.level<5)return quest(data,me,target,true);
 if(!inTown&&me.level<=4&&me.mp<(step?3:8)){
  if(me.weight>=ladenAt(data,me))return '負重太高，回村回魔或整理背包';
  if(me.items.blue&&me.blueUntil<=state.time)return '魔力不足，喝藍露加快回魔';
  return me.gear.weapon==='mana'?'靠近敵人，用汲月短杖敲擊回魔':'先拉開距離，等魔力恢復';
 }
 if(step?.target===target?.id&&step?.until>state.time){
  if(step.done)return '完成練習！換一隻怪再試一次';
  return step.back?'現在用星矢追擊':'冰錐命中，往空地退一步';
 }
 if(!target){
  const drops=state.drops.filter(d=>distance(me,d)<=8&&sight(data.map,me,d)).sort((a,b)=>distance(me,a)-distance(me,b));
  const drop=drops.find(d=>d.item!=='gold')??drops[0];
  if(drop&&me.level<=15&&distance(me,drop)>data.rules.pickup)return '走近'+drop.name+'會自動拾取';
  if(inTown&&state.schools?.length&&me.level>=10&&(!me.school||me.level>=15&&!me.core))
   return '法術筆記 → 元素專精，'+(me.level<15?'可免費試用':'可確認核心');
  if(me.level===3){
   if(me.items.book)return '背包裡有法術筆記，研讀可得 80 經驗';
   return '再 '+(me.xpNext-me.xp)+' 經驗升 4 級，找林地骷髏';
  }
 }
 if(state.players.length===1&&me.level>=12&&!me.captures){
  if(me.school==='ice'&&me.core&&state.schools?.includes('ice')&&target){
    if(target.kind==='boss')return '領主不會凍結，留意紅色範圍';
    if(target.frozenUntil>state.time)return '凍結中，拉開距離或用炎矢追擊';
    if(target.immuneUntil>state.time)return '暫時免疫凍結，改用炎矢或星矢';
    if(me.combo?.target===target.id)return me.level>=20&&me.combo.hits===2?'第三擊可用星矢或炎矢':'用星矢追擊，別換目標';
    return '冰錐起手，3 秒內命中兩發星矢';
  }
 }
 return quest(data,me,target);
}

const LANDS=[[12,'grave','荒塚墓園'],[20,'castle','黑鐵古堡'],[30,'swamp','幽光沼澤'],[40,'frost','霜原']];
const TASKS={grave:'在荒塚墓園練功，升到 Lv. 12',castle:'在黑鐵古堡練功，照任務列表挑戰首領',swamp:'在幽光沼澤練功，升到 Lv. 30。踩著乾地走',frost:'在霜原練功，暴風雪時靠近營火'};
// Where a player of this level belongs, and how to get there from the map they stand on.
function road(data,level){
 const [,id,name]=LANDS.find(([top])=>level<top)||[];
 if(!id)return '';
 if((data.id||'home')===id)return TASKS[id];
 return (data.id||'home')==='home'?'到海島村找傳送師席琳，前往'+name:'從傳送石回海島村，再前往'+name;
}
// One line telling a player what to do next.
export function quest(data,me,target,skip=false){
 const spare=Object.keys(me.items).some(k=>{
  const slot=data.items[k]?.slot;
  return slot&&slot!=='weapon'&&!me.gear[slot];
 });
 if(!me.kills&&(data.id||'home')==='home')return data.map[me.y]?.[me.x]==='s'?'往右下方走出村莊，找骷髏練功':'點一下敵人，就會走過去攻擊';
 if(me.level<5){
  if(!skip&&[2,3].includes(me.level)&&me.hp>me.maxHp*.35&&target&&
    target.kind!=='boss'&&!target.elite&&data.monsters[target.kind]&&target.kind!=='archer'&&
    (data.monsters[target.kind].range??1)===1&&data.map[me.y]?.[me.x]!=='s'&&
    distance(me,target)>=2&&distance(me,target)<=4&&me.mp>=8&&sight(data.map,me,target))
    return me.level===2?'冰錐讓牠走慢，往空地退一步':'冰錐後退一步，用星矢追擊';
  if(me.collection.includes('owl')&&!me.doll)return '打開背包的「娃娃變身」，啟用雪鴞';
  if(spare)return '打開背包的「裝備」，穿上防具';
  return '在東境林地打怪，升到 Lv. 5';
 }
 if(me.level<8)return '到荒廢農莊 (50, 26) 對付小隊，升到 Lv. 8';
 return road(data,me.level);
}
