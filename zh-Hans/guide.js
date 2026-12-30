// The field guide: what the mage has learnt about each monster, one fallen enemy after another.
import {stageOf,stagesOf,luck} from './beasts.js';
import {LORE} from './lore.js';
const words={light:'星矢',fire:'火系',ice:'冰系',chain:'雷链',attack:'敲杖',venom:'毒沼',siphon:'噬魂丝'};
// Who lives where, from the maps' own lists. Leaders come after the common ones.
const lives={home:['slime','wolf','skeleton','spider','archer','zombie','ghoul','wraith','hound','golem','alpha','matron','ash'],grave:['warden','sexton'],castle:['marshal','jailer','boss'],
 swamp:['gator','sporeling','sporelet','marshwisp','brood','rootking'],frost:['mite','witch','yeti','oracle','wyrm']};
const weakness=m=>[...Object.entries(m.weak||{}).filter(([,n])=>n>1).map(([k])=>'怕'+(words[k]||k)),m.turn>.3?'怕归尘圣光':'',m.rise||m.split?'用火系收尾':'',m.shell?'先敲掉外壳':'',m.ghost?'敲杖没什么用':''].filter(Boolean);
export function guidePanel({me,data,ui,el,btn,icon,root,refresh}){
 const info=k=>data.elites[k]||data.monsters[k];
 if(me.foes.length){
  el('h4','宿敌');
  for(const f of me.foes)el('p',f.name+'（'+data.monsters[f.kind].name+'）　'+data.maps.find(m=>m.id===f.land).name+'　抢走 '+f.gold+' 金币').className='rival';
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
   el('p','击倒 '+n+(next?' / '+next:''),page);
   if(!n)continue;
   if(stage>0){
    el('p',m.note,page);
    el('p','招式 · '+(m.arts||[]).map(a=>a.name).filter(Boolean).join('、'),page);
   }
   if(stage>1){
    const weak=weakness(m);
    if(weak.length)el('p','弱点 · '+weak.join('、'),page);
    const tale=LORE[k]||data.saga.list[k]?.clue;
    if(tale)el('p',tale,page).className='tale';
   }
   if(stage>2){
    const finds=Object.keys(data.hoard[k]||{}).map(i=>data.items[i]?.name).filter(Boolean);
    if(finds.length)el('p','掉落 · '+finds.join('、'),page);
   }
   const more=luck(me,k);
   el('small',more>1?'稀有掉落 +'+Math.round(more*100-100)+'%':'击倒越多，记得越多',page);
  }
 }
}
