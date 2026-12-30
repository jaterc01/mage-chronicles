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
 if(!inTown&&me.hp<=me.maxHp*.35)return me.mp>=9?'体力が少ない。まず癒しの光を使おう':'体力が少ない。まず戦いから離れよう';
 if(skip&&me.level<5)return quest(data,me,target,true);
 if(!inTown&&me.level<=4&&me.mp<(step?3:8)){
  if(me.weight>=ladenAt(data,me))return '荷物が重すぎる。村に戻るかバッグを整理しよう';
  if(me.items.blue&&me.blueUntil<=state.time)return 'MP が足りない。青い露で回復を速めよう';
  return me.gear.weapon==='mana'?'敵に近づき、月汲みの短杖で叩いて MP を回復しよう':'距離を取って MP の回復を待とう';
 }
 if(step?.target===target?.id&&step?.until>state.time){
  if(step.done)return '練習完了！別の敵でもう一度試そう';
  return step.back?'今だ、スターボルトで追撃しよう':'アイススパイク命中。空いた方へ一歩下がろう';
 }
 if(!target){
  const drops=state.drops.filter(d=>distance(me,d)<=8&&sight(data.map,me,d)).sort((a,b)=>distance(me,a)-distance(me,b));
  const drop=drops.find(d=>d.item!=='gold')??drops[0];
  if(drop&&me.level<=15&&distance(me,drop)>data.rules.pickup)return '近づくと自動で拾います：'+drop.name+'';
  if(inTown&&state.schools?.length&&me.level>=10&&(!me.school||me.level>=15&&!me.core))
   return '魔法ノート → 元素の系統：'+(me.level<15?'無料でお試しできます':'コアを確定できます');
  if(me.level===3){
   if(me.items.book)return 'バッグに魔法の覚え書きがあります。読むと経験値 80';
   return '森のスケルトンを狩ろう。Lv.4 までの経験値：'+(me.xpNext-me.xp)+'';
  }
 }
 if(state.players.length===1&&me.level>=12&&!me.captures){
  if(me.school==='ice'&&me.core&&state.schools?.includes('ice')&&target){
    if(target.kind==='boss')return '領主は凍らない。赤い範囲に注意';
    if(target.frozenUntil>state.time)return '凍結中。距離を取るか、フレイムボルトで追撃';
    if(target.immuneUntil>state.time)return 'しばらく凍結しない。フレイムボルトかスターボルトで攻めよう';
    if(me.combo?.target===target.id)return me.level>=20&&me.combo.hits===2?'3 発目はスターボルトかフレイムボルト':'標的を変えずにスターボルトで追撃';
    return 'アイススパイクから始め、3 秒以内にスターボルトを 2 発';
  }
 }
 return quest(data,me,target);
}

const LANDS=[[12,'grave','荒塚の墓地'],[20,'castle','黒鉄の古城'],[30,'swamp','幽光の沼'],[40,'frost','霜原']];
const TASKS={grave:'荒塚の墓地で Lv. 12 まで鍛えよう',castle:'黒鉄の古城で鍛え、クエスト順にボスへ挑もう',swamp:'幽光の沼で Lv. 30 まで鍛えよう。乾いた地面を歩くこと',frost:'霜原で鍛えよう。吹雪の時は焚き火のそばへ'};
// Where a player of this level belongs, and how to get there from the map they stand on.
function road(data,level){
 const [,id,name]=LANDS.find(([top])=>level<top)||[];
 if(!id)return '';
 if((data.id||'home')===id)return TASKS[id];
 return (data.id||'home')==='home'?'島の村の転送師セリーヌに頼んで移動：'+name:'転送石で島の村へ戻ってから移動：'+name;
}
// One line telling a player what to do next.
export function quest(data,me,target,skip=false){
 const spare=Object.keys(me.items).some(k=>{
  const slot=data.items[k]?.slot;
  return slot&&slot!=='weapon'&&!me.gear[slot];
 });
 if(!me.kills&&(data.id||'home')==='home')return data.map[me.y]?.[me.x]==='s'?'右下から村を出て、スケルトンを狩ろう':'敵をタップすると、近づいて攻撃する';
 if(me.level<5){
  if(!skip&&[2,3].includes(me.level)&&me.hp>me.maxHp*.35&&target&&
    target.kind!=='boss'&&!target.elite&&data.monsters[target.kind]&&target.kind!=='archer'&&
    (data.monsters[target.kind].range??1)===1&&data.map[me.y]?.[me.x]!=='s'&&
    distance(me,target)>=2&&distance(me,target)<=4&&me.mp>=8&&sight(data.map,me,target))
    return me.level===2?'アイススパイクで敵の移動速度を下げ、空いている場所へ一歩下がろう':'アイススパイクの後に一歩下がり、スターボルトで追撃';
  if(me.collection.includes('owl')&&!me.doll)return 'バッグの「人形と変身」で雪フクロウを有効化しよう';
  if(spare)return 'バッグの「装備」で防具を身につけよう';
  return '東の森で Lv. 5 まで狩ろう';
 }
 if(me.level<8)return '荒れた農場 (50, 26) の群れと戦い、Lv. 8 を目指そう';
 return road(data,me.level);
}
