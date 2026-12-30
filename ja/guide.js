// The field guide: what the mage has learnt about each monster, one fallen enemy after another.
import {stageOf,stagesOf,luck} from './beasts.js';
import {LORE} from './lore.js';
const words={light:'スターボルト',fire:'炎系',ice:'氷系',chain:'連鎖雷',attack:'杖打ち',venom:'毒沼',siphon:'魂喰いの糸'};
// Who lives where, from the maps' own lists. Leaders come after the common ones.
const lives={home:['slime','wolf','skeleton','spider','archer','zombie','ghoul','wraith','hound','golem','alpha','matron','ash'],grave:['warden','sexton'],castle:['marshal','jailer','boss'],
 swamp:['gator','sporeling','sporelet','marshwisp','brood','rootking'],frost:['mite','witch','yeti','oracle','wyrm']};
const weakness=m=>[...Object.entries(m.weak||{}).filter(([,n])=>n>1).map(([k])=>''+(words[k]||k)),m.turn>.3?'浄化の聖光':'',m.rise||m.split?'炎でとどめを刺す':'',m.shell?'先に殻を砕く':'',m.ghost?'杖打ちは効きにくい':''].filter(Boolean);
export function guidePanel({me,data,ui,el,btn,icon,root,refresh}){
 const info=k=>data.elites[k]||data.monsters[k];
 if(me.foes.length){
  el('h4','宿敵');
  for(const f of me.foes)el('p',f.name+'（'+data.monsters[f.kind].name+'）　'+data.maps.find(m=>m.id===f.land).name+'　奪われた額 '+f.gold+' ゴールド').className='rival';
 }
 for(const land of data.maps.filter(m=>lives[m.id])){
  el('h4',land.name);
  const grid=el('div','');grid.className='beasts';
  for(const k of lives[land.id]){
   const n=me.tome[k]||0,stage=stageOf(me,k),open=ui.beast===k;
   const b=btn('',()=>{ui.beast=open?null:k;refresh();if(!open)root.querySelector('.beastPage')?.scrollIntoView({block:'nearest'})},grid);
   b.className='beast'+(n?'':' unknown')+(open?' chosen':'')+(data.elites[k]||k==='boss'?' lord':'');b.dataset.beast=k;b.setAttribute('aria-expanded',String(open));
   el('b',n?info(k).name:'？？？',b);
   el('small','★'.repeat(stage)+'☆'.repeat(3-stage),b);
   if(!open)continue;
   const page=el('div','',grid),next=stagesOf(k).find(s=>s>n),m=info(k);page.className='beastPage';
   el('p','討伐 '+n+(next?' / '+next:''),page);
   if(!n)continue;
   if(stage>0){
    el('p',m.note,page);
    el('p','技 · '+(m.arts||[]).map(a=>a.name).filter(Boolean).join('、'),page);
   }
   if(stage>1){
    const weak=weakness(m);
    if(weak.length)el('p','弱点 · '+weak.join('、'),page);
    const tale=LORE[k]||data.saga.list[k]?.clue;
    if(tale)el('p',tale,page).className='tale';
   }
   if(stage>2){
    const finds=Object.keys(data.hoard[k]||{}).map(i=>data.items[i]?.name).filter(Boolean);
    if(finds.length)el('p','ドロップ · '+finds.join('、'),page);
   }
   const more=luck(me,k);
   el('small',more>1?'レアドロップ +'+Math.round(more*100-100)+'%':'倒すほど記録が増えます',page);
  }
 }
}
