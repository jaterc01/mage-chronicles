// The screens of the difficulty and of the trial.
import {TOP,scale,nextPrize,parOf} from '../tiers.js';
import {BOONS} from './runes.js';
const times=n=>'×'+(Math.round(n*10)/10);
export function tierPicker({me,data,ui,el,btn,icon,send,refresh}){
 el('h4','난이도');
 const row=el('div','');row.className='tiers';
 for(let t=1;t<=TOP;t++){
  const shut=t>me.tierMax,b=btn(t,()=>{if(shut)return;send({type:'tier',to:t});refresh()},row);
  b.classList.toggle('chosen',t===me.tier);b.classList.toggle('shut',shut);b.setAttribute('aria-label','난이도 '+t+(shut?' 잠김':''));
  b.dataset.tip='난이도 '+t+(shut?'\n통과하면 개방: 난이도 '+me.tierMax+'의 시련':'\n몬스터 생명력 '+times(scale(t).hp)+' 피해 '+times(scale(t).hit))+'\n경험치 '+times(scale(t).xp)+' 골드 '+times(scale(t).gold)+' 드롭률 '+times(scale(t).drop);
 }
 const s=scale(me.tier),next=nextPrize(data,me.tier);
 el('small','몬스터 생명력 '+times(s.hp)+' 경험치 '+times(s.xp)+' 드롭률 '+times(s.drop));
 if(next){const p=el('p','');p.className='prize';const img=el('img','',p);img.src=icon(next);img.alt='';el('span','난이도 '+data.items[next].tier+'부터 드롭 “'+data.items[next].name+'”',p);p.dataset.tip=data.items[next].name+'\n등장 난이도 '+data.items[next].tier+' 이상'}
 const go=btn('시련 입장',()=>send({type:'trial'}));go.className='gold';go.disabled=me.level<data.rules.trial.level;
 go.dataset.tip='시련\n모두 다섯 관문. 관문마다 강화 하나를 고른다.\n통과하면 다음 난이도가 열린다. '+Math.round(parOf(data.rules.trial,me.level,me.tier)/1000)+'초 안에, 생명력이 절반 아래로 떨어지지 않고 끝내면 두 단계가 열린다.';
 el('small',go.disabled?'Lv.'+data.rules.trial.level+'부터 입장 가능':'시련을 통과하면 더 높은 난이도가 열립니다');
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
  el('p',trial.easy?'여유롭게 통과!':'시련 통과!').className='triumph';
  if(trial.opened)el('p','개방: 난이도 '+trial.opened).className='triumph';
  const row=el('p','');row.className='owned prizes';
  for(const {item,count} of trial.loot||[]){if(item==='gold'){el('b','골드 +'+count,row);continue}const b=el('span','',row),i=el('img','',b);i.src=icon(item);i.alt=data.items[item].name;b.dataset.tip=data.items[item].name;if(count>1)el('small',count,b)}
 }
 if(me.boons.length){
  const list=el('p','');list.className='owned';
  for(const k of me.boons){const i=el('img','',list);i.src=icon(BOONS[k].icon);i.alt=BOONS[k].name;i.dataset.tip=BOONS[k].name+'\n'+BOONS[k].desc}
 }
 btn(trial?.phase==='won'?'마을로 돌아가기':'시련 포기',()=>{send({type:'trial',leave:true});close()}).className=trial?.phase==='won'?'gold':'';
}
