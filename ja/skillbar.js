// What sits on the skill bar. Everything is read from data.json, so a new spell or
// potion shows up in the book by itself and can be put on any page of the bar.
import {fits,castCost,castCool} from './runes.js';

export const PAGES=3;
export const SIZE={wide:12,touch:8};
const first={
 wide:['light','fire','ice','turn','heal','summon','blaze','frost','aegis','red','blue','green','orange','antidote','blink','home','book'],
 touch:['light','fire','ice','turn','blaze','frost','heal','aegis','blink','home','orange','green','antidote','book']
};

export const levelOf=skill=>skill.level||1;
export const knows=(me,s,k)=>me.level>=levelOf(s)&&(!s.book||!!me.spells?.includes(k));
// Things that are used up on the spot. Gear and enchanting scrolls belong to the bag.
export const usable=data=>Object.keys(data.items).filter(k=>!data.items[k].slot&&k!=='gold'&&!/weapon|armor/i.test(k)&&!data.items[k].teach&&!data.items[k].pact&&!data.items[k].rune);
export const spells=data=>Object.keys(data.skills).filter(k=>k!=='attack');
export function groups(data){
 const all=spells(data),by=(...aims)=>all.filter(k=>aims.includes(data.skills[k].aim));
 return {all:[...all,...usable(data)],strike:by('enemy','ground'),aid:by('ally','self'),items:usable(data)};
}

export class Bar{
 constructor(data,layout,raw){
  this.data=data;this.layout=layout;this.size=SIZE[layout];this.page=0;
  this.known=new Set([...spells(data),...usable(data)]);
  let saved;try{saved=JSON.parse(raw)}catch{}
  if(Array.isArray(saved)&&saved.some(Array.isArray))this.pages=this.tidy(saved);
  else this.reset();
 }
 tidy(pages){
  return Array.from({length:PAGES},(_,p)=>{
   const seen=new Set();
   return Array.from({length:this.size},(_,i)=>{
    const k=Array.isArray(pages[p])?pages[p][i]:null;
    if(!this.known.has(k)||seen.has(k))return null;
    seen.add(k);return k;
   });
  });
 }
 reset(){
  const list=first[this.layout];
  this.pages=this.tidy(Array.from({length:PAGES},(_,p)=>list.slice(p*this.size,(p+1)*this.size)));
 }
 get slots(){return this.pages[this.page]}
 turn(step){this.page=(this.page+step+PAGES)%PAGES}
 // A spell that is already on this page trades places instead of appearing twice.
 put(i,k){
  if(!this.known.has(k)||!(i>=0&&i<this.size))return;
  const old=this.slots.indexOf(k);
  if(old>=0)this.slots[old]=this.slots[i];
  this.slots[i]=k;
 }
 remove(i){this.slots[i]=null}
 // A new spell takes the first free place, wherever that is.
 learn(k){
  if(!this.known.has(k)||this.pages.some(p=>p.includes(k)))return;
  const page=this.pages.find(p=>p.includes(null));
  if(page)page[page.indexOf(null)]=k;
 }
 toString(){return JSON.stringify(this.pages)}
}

// The book: every spell and potion in rows, with the bar underneath to arrange.
const aims={enemy:'敵を選ぶ',ground:'場所を選ぶ',ally:'自分・召喚獣・仲間を選ぶ',self:'すぐに発動'};
export const facts=(s,me={},k)=>castCost(me,k,s.mp)+' MP · クールダウン '+castCool(me,k,s.cd)/1000+' 秒 · '+(s.aim==='self'?'':'射程 '+s.range+' · ')+aims[s.aim];
const tabs={all:'すべて',strike:'攻撃',aid:'補助',items:'道具'};
export function spellbook({me,data,bar,ui,direct,el,btn,icon,root,refresh,changed,cast,school,mode,strike,carriers,rune}){
 const pick=k=>{ui.held=ui.held===k?'':k;refresh()};
 const nav=el('nav','');
 for(const [key,label] of Object.entries(tabs))btn(label,()=>{ui.tab=key;ui.held=ui.socket='';root.scrollTop=0;refresh()},nav).classList.toggle('chosen',ui.tab===key);
 btn('元素の系統',school,nav);
 if(ui.tab==='all'||ui.tab==='strike'){
  // What a click on a monster does.
  const box=el('div','');box.className='strike';
  el('small','モンスターをタップした時に使う：',box);
  for(const k of ['attack',...groups(data).strike].filter(k=>knows(me,data.skills[k],k))){
   const b=btn('',()=>strike.set(k),box);b.title=data.skills[k].name;b.setAttribute('aria-label','モンスターをタップした時に使う：'+b.title);
   b.dataset.k=k;b.classList.toggle('chosen',strike.now===k);b.setAttribute('aria-pressed',String(strike.now===k));el('img','',b).src=icon(k);
  }
  el('b',data.skills[strike.now].name,box);
 }
 const list=el('div','');list.className='spellList';
 for(const k of groups(data)[ui.tab]){
  const s=data.skills[k],item=data.items[k],shut=s&&!knows(me,s,k),found=s?.book&&!me.spells.includes(k);
  const line=el('div','',list);line.className='spell';line.dataset.k=k;
  line.classList.toggle('chosen',ui.held===k);line.classList.toggle('shut',!!shut);
  const card=btn('',()=>pick(k),line);card.className='card';card.setAttribute('aria-pressed',String(ui.held===k));
  el('img','',card).src=icon(k);
  const text=el('span','',card);
  el('b',(s||item).name+(item?' ×'+(me.items[k]||0):''),text);
  el('small',s?facts(s,me,k):'タップで使用',text).className='more';
  el('small',found?'未習得。魔法書のドロップ：'+carriers('tome.'+k).join('、')+'':s?s.desc:item.desc||'',text).className='more';
  if(s&&me.runes?.length){
   const choices=me.runes.filter(r=>fits(data,r,k)),current=me.sockets?.[k],open=ui.socket===k;
   const stone=r=>data.items['rune.'+r],label=r=>stone(r).name.split(/[:：]/).pop().trim();
   const tip=r=>stone(r).name+'\n'+stone(r).desc;
   const slot=btn(current?'':'＋',()=>{ui.socket=open?'':k;refresh()},line);
   if(current)el('img','',slot).src=icon('rune.'+current);
   slot.className='socket';slot.classList.toggle('chosen',open||!!current);
   slot.disabled=!choices.length;
   slot.dataset.tip=current?tip(current):choices.length?'ルーンを装着':'合うルーンがありません';
   slot.setAttribute('aria-label',s.name+' · '+slot.dataset.tip.split('\n')[0]);
   slot.setAttribute('aria-expanded',String(open));
   if(open){
    const row=el('div','',list);row.className='runeChoices';
    const put=r=>{ui.socket='';rune(k,r);refresh()};
    for(const r of choices){
     const b=btn('',()=>put(r),row);el('img','',b).src=icon('rune.'+r);el('span',label(r),b);
     b.dataset.tip=tip(r);b.classList.toggle('chosen',r===current);
    }
    btn('外す',()=>put(null),row).disabled=!current;
    // On a low screen the runes would open behind the bar below.
    if(ui.runesOf!==ui.socket)requestAnimationFrame(()=>{
     const tray=document.querySelector('.tray');row.style.scrollMargin='60px 0 '+((tray?.offsetHeight||0)+6)+'px';row.scrollIntoView({block:'nearest'});
    });
   }
  }
  if(!ui.socket||ui.socket===k)ui.runesOf=ui.socket;
  const go=btn(found&&me.level>=levelOf(s)?'未習得':shut?'Lv.'+s.level:s?'使う':'使う',()=>cast(k),line);
  go.disabled=!!shut||!!item&&!me.items[k];
 }
 const row=el('div','');row.className='trayTop modes';
 btn('魔法をタップした時：'+(direct?'ロックした標的にすぐ使う':'毎回標的を選ぶ'),mode,row);
 btn('初期設定に戻す',()=>{if(confirm('スキルバー 3 ページをすべて初期設定に戻しますか？')){bar.reset();for(const k of me.spells||[])bar.learn(k);ui.held='';changed()}},row);
 const tray=el('div','');tray.className='tray '+bar.layout;
 const top=el('div','',tray);top.className='trayTop';
 const name=k=>(data.skills[k]||data.items[k]).name;
 el('small',ui.held?'「'+name(ui.held)+'」をどの枠に置きますか？':'上の魔法か道具をタップし、次に下の枠をタップ',top);
 const pages=el('div','',top),spot=bar.slots.indexOf(ui.held);
 if(spot>=0)btn('外す',()=>{bar.remove(spot);ui.held='';changed()},pages);
 for(let p=0;p<bar.pages.length;p++)btn(String(p+1),()=>{bar.page=p;changed()},pages).classList.toggle('chosen',p===bar.page);
 const grid=el('div','',tray);grid.className='trayGrid';
 bar.slots.forEach((k,i)=>{
  const b=btn('',()=>{
   if(ui.held){bar.put(i,ui.held);ui.held='';changed()}
   else if(k)pick(k);
  },grid);
  b.dataset.i=i;b.classList.toggle('chosen',!!k&&k===ui.held);
  if(k)b.dataset.k=k;
  b.setAttribute('aria-label','枠 '+(i+1)+' · '+(k?name(k):'空き'));
  if(k)el('img','',b).src=icon(k);
 });
}
