// What sits on the skill bar. Everything is read from data.json, so a new spell or
// potion shows up in the book by itself and can be put on any page of the bar.
export const PAGES=3;
export const SIZE={wide:12,touch:8};
const first={
 wide:['light','fire','ice','turn','heal','summon','blaze','frost','aegis','red','blue','green','orange','antidote','blink','home','book'],
 touch:['light','fire','ice','turn','blaze','frost','heal','aegis','blink','home','orange','green','antidote','book']
};

export const levelOf=skill=>skill.level||1;
// Things that are used up on the spot. Gear and enchanting scrolls belong to the bag.
export const usable=data=>Object.keys(data.items).filter(k=>!data.items[k].slot&&k!=='gold'&&!/weapon|armor/i.test(k));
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
 toString(){return JSON.stringify(this.pages)}
}

// The book: every spell and potion in rows, with the bar underneath to arrange.
const aims={enemy:'選敵人',ground:'選地點',ally:'選自己、守衛或隊友',self:'直接施放'};
const tabs={all:'全部',strike:'攻擊',aid:'輔助',items:'道具'};
export function spellbook({me,data,bar,ui,direct,el,btn,icon,root,refresh,changed,cast,school,mode}){
 const pick=k=>{ui.held=ui.held===k?'':k;refresh()};
 const nav=el('nav','');
 for(const [key,label] of Object.entries(tabs))btn(label,()=>{ui.tab=key;ui.held='';root.scrollTop=0;refresh()},nav).classList.toggle('chosen',ui.tab===key);
 btn('元素專精',school,nav);
 const list=el('div','');list.className='spellList';
 for(const k of groups(data)[ui.tab]){
  const s=data.skills[k],item=data.items[k],shut=s&&me.level<levelOf(s);
  const line=el('div','',list);line.className='spell';line.dataset.k=k;
  line.classList.toggle('chosen',ui.held===k);line.classList.toggle('shut',!!shut);
  const card=btn('',()=>pick(k),line);card.className='card';card.setAttribute('aria-pressed',String(ui.held===k));
  el('img','',card).src=icon(k);
  const text=el('span','',card);
  el('b',(s||item).name+(item?' ×'+(me.items[k]||0):''),text);
  el('small',s?s.mp+' MP · 冷卻 '+s.cd/1000+' 秒 · '+(s.aim==='self'?'':'射程 '+s.range+' · ')+aims[s.aim]:'點一下就使用',text);
  el('small',s?s.desc:item.desc||'',text);
  const go=btn(shut?'Lv.'+s.level:s?'施放':'使用',()=>cast(k),line);
  go.disabled=!!shut||!!item&&!me.items[k];
 }
 const row=el('div','');row.className='trayTop modes';
 btn('點法術時：'+(direct?'對鎖定目標直接施放':'每次選目標'),mode,row);
 btn('恢復預設',()=>{if(confirm('把三頁技能列都恢復成預設？')){bar.reset();ui.held='';changed()}},row);
 const tray=el('div','');tray.className='tray '+bar.layout;
 const top=el('div','',tray);top.className='trayTop';
 const name=k=>(data.skills[k]||data.items[k]).name;
 el('small',ui.held?'「'+name(ui.held)+'」要放在哪一格？':'點上面的法術或道具，再點下面的格子',top);
 const pages=el('div','',top),spot=bar.slots.indexOf(ui.held);
 if(spot>=0)btn('移除',()=>{bar.remove(spot);ui.held='';changed()},pages);
 for(let p=0;p<bar.pages.length;p++)btn(String(p+1),()=>{bar.page=p;changed()},pages).classList.toggle('chosen',p===bar.page);
 const grid=el('div','',tray);grid.className='trayGrid';
 bar.slots.forEach((k,i)=>{
  const b=btn('',()=>{
   if(ui.held){bar.put(i,ui.held);ui.held='';changed()}
   else if(k)pick(k);
  },grid);
  b.dataset.i=i;b.classList.toggle('chosen',!!k&&k===ui.held);
  b.setAttribute('aria-label','第 '+(i+1)+' 格 · '+(k?name(k):'空'));
  if(k)el('img','',b).src=icon(k);
 });
}
