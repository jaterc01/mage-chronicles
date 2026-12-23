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
 if(!inTown&&me.hp<=me.maxHp*.35)return me.mp>=9?'血量偏低，先用治癒術':'血量偏低，先離開戰鬥';
 if(skip&&me.level<5)return quest(data,me,target,true);
 if(!inTown&&me.level<=4&&me.mp<(step?3:8)){
  if(me.weight*2>=data.rules.carry)return '負重過半，回村回魔或整理背包';
  if(me.items.blue&&me.blueUntil<=state.time)return '魔力不足，喝藍水加快回魔';
  return me.gear.weapon==='mana'?'靠近敵人，用吸魔杖敲擊回魔':'先拉開距離，等魔力恢復';
 }
 if(step?.target===target?.id&&step?.until>state.time){
  if(step.done)return '完成練習！換一隻怪再試一次';
  return step.back?'現在用光箭追擊':'冰錐命中，往空地退一步';
 }
 if(!target){
  const drops=state.drops.filter(d=>distance(me,d)<=8&&sight(data.map,me,d)).sort((a,b)=>distance(me,a)-distance(me,b));
  const drop=drops.find(d=>d.item!=='gold')??drops[0];
  if(drop&&me.level<=15&&distance(me,drop)>data.rules.pickup)return '走近'+drop.name+'會自動拾取';
  if(inTown&&state.schools?.length&&me.level>=10&&(!me.school||me.level>=15&&!me.core))
   return '魔法書 → 元素專精，'+(me.level<15?'可免費試用':'可確認核心');
  if(me.level===3){
   if(me.items.book)return '背包裡有魔法書，研讀可得 80 經驗';
   return '再 '+(me.xpNext-me.xp)+' 經驗升 4 級，找林地骷髏';
  }
 }
 if(state.players.length===1&&me.level>=12&&!me.captures){
  if(me.level<15)return '在墓園挑戰守墓騎士，升到 15 級';
  if(me.school==='ice'&&me.core&&state.schools?.includes('ice')&&target){
    if(target.kind==='boss')return '領主不會凍結，留意紅色範圍';
    if(target.frozenUntil>state.time)return '凍結中，拉開距離或用火箭追擊';
    if(target.immuneUntil>state.time)return '暫時免疫凍結，改用火箭或光箭';
    if(me.combo?.target===target.id)return me.level>=20&&me.combo.hits===2?'第三擊可用光箭或火箭':'用光箭追擊，別換目標';
    return '冰錐起手，3 秒內命中兩發光箭';
  }
  return '前往古堡王座 (54, 55)，避開領主重擊';
 }
 return quest(data,me,target);
}

// One line telling a player what to do next. Empty once the castle has been taken.
export function quest(data,me,target,skip=false){
 const spare=Object.keys(me.items).some(k=>{
  const slot=data.items[k]?.slot;
  return slot&&slot!=='weapon'&&!me.gear[slot];
 });
 if(!me.kills)return data.map[me.y]?.[me.x]==='s'?'往右下方走出村莊，找骷髏練功':'點選敵人，再點一次就會追過去攻擊';
 if(me.level<5){
  if(!skip&&[2,3].includes(me.level)&&me.hp>me.maxHp*.35&&target&&
    target.kind!=='boss'&&!target.elite&&data.monsters[target.kind]&&target.kind!=='archer'&&
    (data.monsters[target.kind].range??1)===1&&data.map[me.y]?.[me.x]!=='s'&&
    distance(me,target)>=2&&distance(me,target)<=4&&me.mp>=8&&sight(data.map,me,target))
    return me.level===2?'冰錐讓牠走慢，往空地退一步':'冰錐後退一步，用光箭追擊';
  if(me.collection.includes('owl')&&!me.doll)return '打開背包的「娃娃變身」，啟用雪鴞';
  if(spare)return '打開背包的「裝備」，穿上防具';
  return '在東境林地打怪，升到 Lv. 5';
 }
 if(me.level<8)return '到東境深處 (48, 24) 對付小隊，升到 Lv. 8';
 if(me.level<12)return '到荒塚墓園 (38, 43) 練功，升到 Lv. 12';
 return me.captures?'':'集結隊友，挑戰古堡王座 (54, 55) 的黑鐵領主';
}
