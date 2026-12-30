// The screens of the difficulty and of the trial.
import {TOP,scale,nextPrize,parOf} from '../tiers.js';
import {BOONS} from './runes.js';
const times=n=>'×'+(Math.round(n*10)/10);
export function tierPicker({me,data,ui,el,btn,icon,send,refresh}){
 el('h4','難易度');
 const row=el('div','');row.className='tiers';
 for(let t=1;t<=TOP;t++){
  const shut=t>me.tierMax,b=btn(t,()=>{if(shut)return;send({type:'tier',to:t});refresh()},row);
  b.classList.toggle('chosen',t===me.tier);b.classList.toggle('shut',shut);b.setAttribute('aria-label','難易度 '+t+(shut?'　未開放':''));
  b.dataset.tip='難易度 '+t+(shut?'\n突破すると開放：難易度 '+me.tierMax+' の試練':'\n敵の体力 '+times(scale(t).hp)+'　ダメージ '+times(scale(t).hit))+'\n経験値 '+times(scale(t).xp)+'　ゴールド '+times(scale(t).gold)+'　ドロップ率 '+times(scale(t).drop);
 }
 const s=scale(me.tier),next=nextPrize(data,me.tier);
 el('small','敵の体力 '+times(s.hp)+'　経験値 '+times(s.xp)+'　ドロップ率 '+times(s.drop));
 if(next){const p=el('p','');p.className='prize';const img=el('img','',p);img.src=icon(next);img.alt='';el('span','難易度 '+data.items[next].tier+' からドロップ「'+data.items[next].name+'」',p);p.dataset.tip=data.items[next].name+'\n出現する難易度 '+data.items[next].tier+' 以上'}
 const go=btn('試練に入る',()=>send({type:'trial'}));go.className='gold';go.disabled=me.level<data.rules.trial.level;
 go.dataset.tip='試練\n全 5 戦。勝つたびに強化を 1 つ選ぶ。\n突破すると次の難易度が開放。'+Math.round(parOf(data.rules.trial,me.level,me.tier)/1000)+' 秒以内に、体力を半分未満にせず突破すると 2 段階開放。';
 el('small',go.disabled?'Lv.'+data.rules.trial.level+' から入れます':'試練を突破すると、より高い難易度が開放されます');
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
  el('p',trial.easy?'楽々突破！':'試練突破！').className='triumph';
  if(trial.opened)el('p','開放：難易度 '+trial.opened).className='triumph';
  const row=el('p','');row.className='owned prizes';
  for(const {item,count} of trial.loot||[]){if(item==='gold'){el('b','ゴールド +'+count,row);continue}const b=el('span','',row),i=el('img','',b);i.src=icon(item);i.alt=data.items[item].name;b.dataset.tip=data.items[item].name;if(count>1)el('small',count,b)}
 }
 if(me.boons.length){
  const list=el('p','');list.className='owned';
  for(const k of me.boons){const i=el('img','',list);i.src=icon(BOONS[k].icon);i.alt=BOONS[k].name;i.dataset.tip=BOONS[k].name+'\n'+BOONS[k].desc}
 }
 btn(trial?.phase==='won'?'村へ戻る':'試練をあきらめる',()=>{send({type:'trial',leave:true});close()}).className=trial?.phase==='won'?'gold':'';
}
