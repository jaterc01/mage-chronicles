// The quest list: twelve who swore, what each of them left behind, and what they knew.
import {keepsakeFor,lacks,revealed} from '../squad.js';
export const nextSworn=(data,me)=>Object.keys(data.saga.list).find(k=>!me.saga.includes(k));
export function sagaPanel({me,data,ui,el,btn,icon,root,refresh}){
 const list=data.saga.list,all=Object.keys(list),next=nextSworn(data,me);
 if(ui.oath===undefined)ui.oath=next||all.at(-1);
 el('p',next?'열두 명의 맹세로 겨울 하나가 끝났다. 하지만 종은 열두 번만 울렸다. 한 번이 모자란다.':'겨울은 끝났다. 열세 번째 종소리는 이미 울렸다.').className='oathIntro';
 el('small','완료 '+me.saga.length+' / '+all.length);
 const box=el('div','');box.className='oaths';
 for(const k of all){
  const s=list[k],done=me.saga.includes(k),known=revealed(data,me,k),open=ui.oath===k;
  const row=btn('',()=>{ui.oath=open?null:k;refresh()},box);
  row.className='oath'+(done?' done':known?'':' veiled')+(open?' chosen':'');row.dataset.oath=k;row.setAttribute('aria-expanded',String(open));
  el('i',done?'✓':String(all.indexOf(k)+1),row);
  el('b',known?(data.elites[k]||data.monsters[k]).name:'???',row);
  el('small',known?data.maps.find(l=>l.id===s.land).name:'',row);
  if(k===next&&known)el('em','다음 목표',row);
  if(!open)continue;
  const page=el('div','',box);page.className='oathPage';
  if(!known){el('p','앞선 맹세자를 쓰러뜨리면 나타난다',page);continue}
  if(done){
   el('p',s.tale,page);
   el('p','단서 · '+s.clue,page).className='clue';
   const gift=el('p','',page);gift.className='gift';
   const img=el('img','',gift);img.src=icon('quest');img.alt='';
   el('span','징표 · '+s.relic+': '+s.use,gift);
  }else{
   const need=keepsakeFor(data,k);
   const line=el('p',need?'필요한 징표 · '+list[need].relic+(lacks(data,me,k)?' (없음: 몇 배 강해짐)':' (보유)'):'징표 필요 없음',page);
   line.className=lacks(data,me,k)?'warn':'clue';
  }
 }
 root.querySelector('.oath.chosen')?.scrollIntoView({block:'nearest'});
}
