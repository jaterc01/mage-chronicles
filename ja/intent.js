// Client-side intent checks. The server stays authoritative; these only avoid
// sending casts that cannot start, so a wasted key press never stops walking.
import {absent} from '../squad.js';
import {castCost} from './runes.js';
export const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));

// Reasons that walking can solve.
export const FAR='遠すぎるか、さえぎられています',SAFE='安全地帯の外でのみ攻撃できます';

export function sight(map,a,b){
 let prev=a;
 for(let i=1,n=distance(a,b);i<=n;i++){
  const x=Math.round(a.x+(b.x-a.x)*i/n),y=Math.round(a.y+(b.y-a.y)*i/n);
  if([map[y]?.[x],map[prev.y]?.[x],map[y]?.[prev.x]].some(c=>!c||c==='#'))return false;
  prev={x,y};
 }
 return true;
}

export const hasty=(me,time)=>me.greenUntil>time||me.form==='raven';

// How long steps wait for a cast that is expected to start.
export const castHold=(skill,fast)=>(skill.cast+260)*(fast?.8:1);

// null: may start. '': blocked, no message needed. Text: blocked, tell the player.
// A cooldown that ends while the request travels is not worth blocking.
export function castBlock(data,me,k,target,time,travel=150,pets=[]){
 const skill=data.skills[k];
 if(!skill)return '';
 if(me.level<(skill.level||1))return 'Lv.'+skill.level+' で使用可能：'+skill.name;
 if(me.casting||(me.cd[k]||0)>time+travel)return '';
 if(skill.book&&!me.spells?.includes(k))return '未習得：'+skill.name;
 if(k==='summon'){
  const missing=absent(data,me,pets);
  return !missing.length?'召喚隊はそろっています':me.mp<data.breeds[missing[0]].mp?'MP が足りません':null;
 }
 if(me.mp<castCost(me,k,skill.mp))return 'MP が足りません';
 if(k==='rally'&&!pets.some(g=>g.owner===me.id))return '召喚獣がいません';
 if(skill.aim==='self')return skill.area&&data.map[me.y]?.[me.x]==='s'?SAFE:null;
 if(!target)return '近くに敵がいません';
 if(skill.aim==='ally'){
  if(k==='heal'&&target.hp>=target.maxHp)return '体力は満タンです';
 }else{
  if(data.map[me.y]?.[me.x]==='s')return SAFE;
  if(skill.aim==='ground'&&(data.map[target.y]?.[target.x]??'#')==='#')return 'そこには使えません';
  if(k==='turn'&&(target.kind==='slime'||data.monsters[target.kind]?.alive))return 'アンデッドにのみ有効です';
  if(k==='turn'&&(target.kind==='boss'||target.elite))return 'ボスには無効です';
 }
 if(distance(me,target)>skill.range||!sight(data.map,me,target))return FAR;
 return null;
}
