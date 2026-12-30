// The quest list: twelve who swore, what each of them left behind, and what they knew.
import {keepsakeFor,lacks,revealed} from '../squad.js';
export const nextSworn=(data,me)=>Object.keys(data.saga.list).find(k=>!me.saga.includes(k));
export function sagaPanel({me,data,ui,el,btn,icon,root,refresh}){
 const list=data.saga.list,all=Object.keys(list),next=nextSworn(data,me);
 if(ui.oath===undefined)ui.oath=next||all.at(-1);
 el('p',next?'十二人の誓いが、一つの冬を終わらせた。だが鐘は十二回しか鳴っていない。あと一回、足りない。':'冬は終わった。十三度目の鐘は、もう鳴った。').className='oathIntro';
 el('small','達成 '+me.saga.length+' / '+all.length);
 const box=el('div','');box.className='oaths';
 for(const k of all){
  const s=list[k],done=me.saga.includes(k),known=revealed(data,me,k),open=ui.oath===k;
  const row=btn('',()=>{ui.oath=open?null:k;refresh()},box);
  row.className='oath'+(done?' done':known?'':' veiled')+(open?' chosen':'');row.dataset.oath=k;row.setAttribute('aria-expanded',String(open));
  el('i',done?'✓':String(all.indexOf(k)+1),row);
  el('b',known?(data.elites[k]||data.monsters[k]).name:'？？？',row);
  el('small',known?data.maps.find(l=>l.id===s.land).name:'',row);
  if(k===next&&known)el('em','次の目標',row);
  if(!open)continue;
  const page=el('div','',box);page.className='oathPage';
  if(!known){el('p','前の誓いの主を倒すと現れる',page);continue}
  if(done){
   el('p',s.tale,page);
   el('p','手がかり · '+s.clue,page).className='clue';
   const gift=el('p','',page);gift.className='gift';
   const img=el('img','',gift);img.src=icon('quest');img.alt='';
   el('span','形見 · '+s.relic+'：'+s.use,gift);
  }else{
   const need=keepsakeFor(data,k);
   const line=el('p',need?'必要な形見 · '+list[need].relic+(lacks(data,me,k)?'（未所持：数倍強くなる）':'（所持）'):'形見は不要',page);
   line.className=lacks(data,me,k)?'warn':'clue';
  }
 }
 root.querySelector('.oath.chosen')?.scrollIntoView({block:'nearest'});
}
