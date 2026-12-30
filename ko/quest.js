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
 if(!inTown&&me.hp<=me.maxHp*.35)return me.mp>=9?'생명력이 낮다. 먼저 치유의 빛을 쓰자':'생명력이 낮다. 먼저 전투에서 벗어나자';
 if(skip&&me.level<5)return quest(data,me,target,true);
 if(!inTown&&me.level<=4&&me.mp<(step?3:8)){
  if(me.weight>=ladenAt(data,me))return '짐이 너무 무겁다. 마을로 돌아가거나 가방을 정리하자';
  if(me.items.blue&&me.blueUntil<=state.time)return '마나가 부족하다. 푸른 이슬로 회복을 빠르게 하자';
  return me.gear.weapon==='mana'?'적에게 다가가 달빛 단장으로 공격해 마나를 회복하자':'거리를 벌리고 마나 회복을 기다리자';
 }
 if(step?.target===target?.id&&step?.until>state.time){
  if(step.done)return '연습 완료! 다른 적으로 다시 해 보자';
  return step.back?'지금 스타 볼트로 추격하자':'얼음 송곳 명중. 빈 곳으로 한 걸음 물러나자';
 }
 if(!target){
  const drops=state.drops.filter(d=>distance(me,d)<=8&&sight(data.map,me,d)).sort((a,b)=>distance(me,a)-distance(me,b));
  const drop=drops.find(d=>d.item!=='gold')??drops[0];
  if(drop&&me.level<=15&&distance(me,drop)>data.rules.pickup)return '다가가면 자동으로 줍기: '+drop.name+'';
  if(inTown&&state.schools?.length&&me.level>=10&&(!me.school||me.level>=15&&!me.core))
   return '마법 노트 → 원소 특화: '+(me.level<15?'무료 체험 가능':'핵심 확정 가능');
  if(me.level===3){
   if(me.items.book)return '가방에 마법 비망록이 있습니다. 읽으면 경험치 80';
   return '숲의 스켈레톤을 사냥하자. 레벨 4까지 경험치 '+(me.xpNext-me.xp)+'';
  }
 }
 if(state.players.length===1&&me.level>=12&&!me.captures){
  if(me.school==='ice'&&me.core&&state.schools?.includes('ice')&&target){
    if(target.kind==='boss')return '영주는 얼지 않는다. 붉은 범위를 조심하자';
    if(target.frozenUntil>state.time)return '빙결 중. 거리를 벌리거나 플레임 볼트로 추격하자';
    if(target.immuneUntil>state.time)return '잠시 얼지 않는다. 플레임 볼트나 스타 볼트를 쓰자';
    if(me.combo?.target===target.id)return me.level>=20&&me.combo.hits===2?'세 번째는 스타 볼트나 플레임 볼트':'대상을 바꾸지 말고 스타 볼트로 추격';
    return '얼음 송곳으로 시작해 3초 안에 스타 볼트 두 번';
  }
 }
 return quest(data,me,target);
}

const LANDS=[[12,'grave','황폐한 묘지'],[20,'castle','흑철 고성'],[30,'swamp','유광 늪지'],[40,'frost','서리 평원']];
const TASKS={grave:'황폐한 묘지에서 Lv. 12까지 수련하자',castle:'흑철 고성에서 수련하고 퀘스트 순서대로 보스에 도전하자',swamp:'유광 늪지에서 Lv. 30까지 수련하자. 마른 땅을 밟을 것',frost:'서리 평원에서 수련하자. 눈보라 때는 모닥불 곁으로'};
// Where a player of this level belongs, and how to get there from the map they stand on.
function road(data,level){
 const [,id,name]=LANDS.find(([top])=>level<top)||[];
 if(!id)return '';
 if((data.id||'home')===id)return TASKS[id];
 return (data.id||'home')==='home'?'섬마을의 전송술사 셀린을 찾아 이동: '+name:'전송석으로 섬마을에 돌아간 뒤 이동: '+name;
}
// One line telling a player what to do next.
export function quest(data,me,target,skip=false){
 const spare=Object.keys(me.items).some(k=>{
  const slot=data.items[k]?.slot;
  return slot&&slot!=='weapon'&&!me.gear[slot];
 });
 if(!me.kills&&(data.id||'home')==='home')return data.map[me.y]?.[me.x]==='s'?'오른쪽 아래로 마을을 나가 스켈레톤을 사냥하자':'적을 누르면 다가가 공격한다';
 if(me.level<5){
  if(!skip&&[2,3].includes(me.level)&&me.hp>me.maxHp*.35&&target&&
    target.kind!=='boss'&&!target.elite&&data.monsters[target.kind]&&target.kind!=='archer'&&
    (data.monsters[target.kind].range??1)===1&&data.map[me.y]?.[me.x]!=='s'&&
    distance(me,target)>=2&&distance(me,target)<=4&&me.mp>=8&&sight(data.map,me,target))
    return me.level===2?'얼음 송곳으로 느리게 하고 한 걸음 물러나자':'얼음 송곳 뒤 한 걸음 물러나 스타 볼트로 추격';
  if(me.collection.includes('owl')&&!me.doll)return '가방의 “인형과 변신”에서 눈올빼미를 활성화하자';
  if(spare)return '가방의 “장비”에서 방어구를 착용하자';
  return '동쪽 숲에서 Lv. 5까지 사냥하자';
 }
 if(me.level<8)return '버려진 농장 (50, 26)의 무리를 상대하며 Lv. 8을 노리자';
 return road(data,me.level);
}
