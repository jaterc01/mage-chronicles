// The quest list: twelve who swore, what each of them left behind, and what they knew.
import {keepsakeFor,lacks,revealed} from '../squad.js';
export const nextSworn=(data,me)=>Object.keys(data.saga.list).find(k=>!me.saga.includes(k));
export function sagaPanel({me,data,ui,el,btn,icon,root,refresh}){
 const list=data.saga.list,all=Object.keys(list),next=nextSworn(data,me);
 if(ui.oath===undefined)ui.oath=next||all.at(-1);
 el('p',next?'Twelve swore an oath to end one winter. The bell rang twelve times. One is missing.':'The winter is over. The thirteenth bell has rung.').className='oathIntro';
 el('small','Done '+me.saga.length+' / '+all.length);
 const box=el('div','');box.className='oaths';
 for(const k of all){
  const s=list[k],done=me.saga.includes(k),known=revealed(data,me,k),open=ui.oath===k;
  const row=btn('',()=>{ui.oath=open?null:k;refresh()},box);
  row.className='oath'+(done?' done':known?'':' veiled')+(open?' chosen':'');row.dataset.oath=k;row.setAttribute('aria-expanded',String(open));
  el('i',done?'✓':String(all.indexOf(k)+1),row);
  el('b',known?(data.elites[k]||data.monsters[k]).name:'???',row);
  el('small',known?data.maps.find(l=>l.id===s.land).name:'',row);
  if(k===next&&known)el('em','Next',row);
  if(!open)continue;
  const page=el('div','',box);page.className='oathPage';
  if(!known){el('p','Appears after the one before it has fallen',page);continue}
  if(done){
   el('p',s.tale,page);
   el('p','Clue · '+s.clue,page).className='clue';
   const gift=el('p','',page);gift.className='gift';
   const img=el('img','',gift);img.src=icon('quest');img.alt='';
   el('span','Keepsake · '+s.relic+': '+s.use,gift);
  }else{
   const need=keepsakeFor(data,k);
   const line=el('p',need?'Keepsake needed · '+list[need].relic+(lacks(data,me,k)?' (missing: takes half damage, hits 50% harder)':' (have it)'):'No keepsake needed',page);
   line.className=lacks(data,me,k)?'warn':'clue';
  }
 }
 root.querySelector('.oath.chosen')?.scrollIntoView({block:'nearest'});
}
