// The screens of the difficulty and of the trial.
import {TOP,scale,nextPrize,parOf} from '../tiers.js';
import {BOONS} from './runes.js';
const times=n=>'×'+(Math.round(n*10)/10);
export function tierPicker({me,data,ui,el,btn,icon,send,refresh}){
 el('h4','难度');
 const row=el('div','');row.className='tiers';
 for(let t=1;t<=TOP;t++){
  const shut=t>me.tierMax,b=btn(t,()=>{if(shut)return;send({type:'tier',to:t});refresh()},row);
  b.classList.toggle('chosen',t===me.tier);b.classList.toggle('shut',shut);b.setAttribute('aria-label','难度 '+t+(shut?'　还没开放':''));
  b.dataset.tip='难度 '+t+(shut?'\n通过难度 '+me.tierMax+' 的试炼后开放':'\n怪物生命 '+times(scale(t).hp)+'　伤害 '+times(scale(t).hit))+'\n经验 '+times(scale(t).xp)+'　金币 '+times(scale(t).gold)+'　掉落率 '+times(scale(t).drop);
 }
 const s=scale(me.tier),next=nextPrize(data,me.tier);
 el('small','怪物生命 '+times(s.hp)+'　经验 '+times(s.xp)+'　掉落率 '+times(s.drop));
 if(next){const p=el('p','');p.className='prize';const img=el('img','',p);img.src=icon(next);img.alt='';el('span','难度 '+data.items[next].tier+' 起会掉落“'+data.items[next].name+'”',p);p.dataset.tip=data.items[next].name+'\n只在难度 '+data.items[next].tier+' 以上出现'}
 const go=btn('进入试炼',()=>send({type:'trial'}));go.className='gold';go.disabled=me.level<data.rules.trial.level;
 go.dataset.tip='试炼\n五关，每关后选一个强化。\n通过就开放下一级难度。'+Math.round(parOf(data.rules.trial,me.level,me.tier)/1000)+' 秒内完成、生命没掉到一半以下，一次开放两级。';
 el('small',go.disabled?'Lv.'+data.rules.trial.level+' 才能进入':'通过试炼，开放更高难度');
}
export function trialPanel({me,trial,data,el,btn,icon,send,close}){
 if(trial?.phase==='pick'){
  const row=el('div','');row.className='boons';
  for(const k of trial.picks){
   const s=BOONS[k],b=btn('',()=>{send({type:'boon',key:k});close()},row);b.className='boon';b.dataset.boon=k;
   el('img','',b).src=icon(s.icon);el('b',s.name,b);el('small',s.desc,b);
  }
 }
 if(trial?.phase==='won'){
  el('p',trial.easy?'轻松通过！':'通过试炼！').className='triumph';
  if(trial.opened)el('p','开放难度 '+trial.opened).className='triumph';
  const row=el('p','');row.className='owned prizes';
  for(const {item,count} of trial.loot||[]){if(item==='gold'){el('b','金币 +'+count,row);continue}const b=el('span','',row),i=el('img','',b);i.src=icon(item);i.alt=data.items[item].name;b.dataset.tip=data.items[item].name;if(count>1)el('small',count,b)}
 }
 if(me.boons.length){
  const list=el('p','');list.className='owned';
  for(const k of me.boons){const i=el('img','',list);i.src=icon(BOONS[k].icon);i.alt=BOONS[k].name;i.dataset.tip=BOONS[k].name+'\n'+BOONS[k].desc}
 }
 btn(trial?.phase==='won'?'回村庄':'放弃试炼',()=>{send({type:'trial',leave:true});close()}).className=trial?.phase==='won'?'gold':'';
}
