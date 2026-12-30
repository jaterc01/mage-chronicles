// The screens of the difficulty and of the trial.
import {TOP,scale,nextPrize,parOf} from '../tiers.js';
import {BOONS} from './runes.js';
const times=n=>'×'+(Math.round(n*10)/10);
export function tierPicker({me,data,ui,el,btn,icon,send,refresh}){
 el('h4','Difficulty');
 const row=el('div','');row.className='tiers';
 for(let t=1;t<=TOP;t++){
  const shut=t>me.tierMax,b=btn(t,()=>{if(shut)return;send({type:'tier',to:t});refresh()},row);
  b.classList.toggle('chosen',t===me.tier);b.classList.toggle('shut',shut);b.setAttribute('aria-label','Difficulty '+t+(shut?' locked':''));
  b.dataset.tip='Difficulty '+t+(shut?'\nOpens after the trial of difficulty '+me.tierMax+'':'\nMonster health '+times(scale(t).hp)+' Damage '+times(scale(t).hit))+'\nExperience '+times(scale(t).xp)+' Gold '+times(scale(t).gold)+' Drops '+times(scale(t).drop);
 }
 const s=scale(me.tier),next=nextPrize(data,me.tier);
 el('small','Monster health '+times(s.hp)+' Experience '+times(s.xp)+' Drops '+times(s.drop));
 if(next){const p=el('p','');p.className='prize';const img=el('img','',p);img.src=icon(next);img.alt='';el('span','Difficulty '+data.items[next].tier+' and up can drop "'+data.items[next].name+'”',p);p.dataset.tip=data.items[next].name+'\nOnly on difficulty '+data.items[next].tier+' and up'}
 const go=btn('Enter the trial',()=>send({type:'trial'}));go.className='gold';go.disabled=me.level<data.rules.trial.level;
 go.dataset.tip='Trial\nFive rounds. Choose one boon after each.\nPassing opens the next difficulty. Finishing within '+Math.round(parOf(data.rules.trial,me.level,me.tier)/1000)+' s without dropping below half health opens two at once.';
 el('small',go.disabled?'Lv.'+data.rules.trial.level+' to enter':'Pass the trial to open higher levels');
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
  el('p',trial.easy?'An easy victory!':'Trial passed!').className='triumph';
  if(trial.opened)el('p','Open now: difficulty '+trial.opened).className='triumph';
  const row=el('p','');row.className='owned prizes';
  for(const {item,count} of trial.loot||[]){if(item==='gold'){el('b','Gold +'+count,row);continue}const b=el('span','',row),i=el('img','',b);i.src=icon(item);i.alt=data.items[item].name;b.dataset.tip=data.items[item].name;if(count>1)el('small',count,b)}
 }
 if(me.boons.length){
  const list=el('p','');list.className='owned';
  for(const k of me.boons){const i=el('img','',list);i.src=icon(BOONS[k].icon);i.alt=BOONS[k].name;i.dataset.tip=BOONS[k].name+'\n'+BOONS[k].desc}
 }
 btn(trial?.phase==='won'?'To the village':'Give up the trial',()=>{send({type:'trial',leave:true});close()}).className=trial?.phase==='won'?'gold':'';
}
