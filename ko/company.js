// Everything on screen about the summoned squad: the strip of portraits and the panel.
import {squadOf,absent,ready,tamed,charm,cost} from '../squad.js';
import {starsOf,teacherOf,pairsOf,PAIRS} from './beasts.js';
export const orders={follow:'따라오기',attack:'공격',stay:'대기'};
// Which monsters carry a thing. Nobody should have to guess where a book comes from.
export const carriers=(data,k)=>Object.entries(data.hoard).filter(([,list])=>k in list)
 .map(([m])=>(data.elites[m]||data.monsters[m]).name);

// One portrait for everyone in the squad. Those who are missing stay as grey places.
export class Strip{
 constructor(root,data,icon,tapped){Object.assign(this,{root,data,icon,tapped,key:''})}
 update(me,pets,bindTap,aiming){
  const own=pets.filter(g=>g.owner===me.id),list=[...own.map(g=>g.breed)];
  for(const k of squadOf(this.data,me))if(!list.includes(k)&&list.length<me.slots)list.push(k);
  const key=list.join();
  if(key!==this.key){
   this.key=key;this.root.replaceChildren();
   for(const k of list){
    const b=document.createElement('button'),img=document.createElement('img');
    b.className='mate';b.dataset.k=k;img.src=this.icon('pet.'+k);img.alt='';
    b.append(img,document.createElement('i'),document.createElement('em'));
    bindTap(b,()=>this.tapped(k));this.root.append(b);
   }
  }
  for(const b of this.root.children){
   const g=own.find(g=>g.breed===b.dataset.k),b0=this.data.breeds[b.dataset.k];
   const share=g?g.hp/g.maxHp:0,mode=g?orders[g.mode][0]:'';
   b.classList.toggle('gone',!g);b.classList.toggle('weak',!!g&&share<.35);b.classList.toggle('aim',!!g&&aiming);
   if(b.share!==share)b.style.setProperty('--hp',Math.round((b.share=share)*100)+'%');
   if(b.lastChild.textContent!==mode)b.lastChild.textContent=mode;
   const label=b0.name+(g?' · 생명력 '+g.hp+' / '+g.maxHp+' · '+orders[g.mode]:' · 눌러서 소환 ('+b0.mp+' MP)');
   if(b.title!==label){b.title=label;b.setAttribute('aria-label',label)}
  }
 }
}

export const squadKey=(me,pets)=>JSON.stringify([me.level,me.squad,me.pacts,me.stars,me.tome,me.cha,me.slots,Math.floor(me.mp/5),
 pets.filter(g=>g.owner===me.id).map(g=>[g.id,g.mode,Math.ceil(g.hp/g.maxHp*20)])]);
export function company({me,pets,data,el,btn,icon,act}){
 const own=pets.filter(g=>g.owner===me.id),squad=squadOf(data,me),missing=absent(data,me,pets);
 const next=data.rules.squadCha.find(n=>n>me.cha),bonus=charm(data,me);
 const head=el('div','');head.className='muster';
 el('b','매력 '+me.cha,head);
 el('span','동시 소환 '+me.slots+'종류까지'+(next?', 매력 '+next+'에서 한 종류 추가':', 최대치'),head);
 el('small','3레벨마다 매력 +1. 일부 장비도 매력을 올려 줍니다'+(bonus?'. 장비 매력 +'+bonus+': 소환수 생명력과 피해 +'+Math.round(bonus*data.rules.charm*100)+'%':'')+'.',head).className='more';
 const call=el('div','');call.className='orders';
 el('small','초록 고리와 ◆는 내 소환수, 빨간 고리는 적입니다.',head).className='more';
 const b=btn(missing.length?'소환 '+missing.length+'마리 · '+cost(data,missing)+' MP':'부대가 모두 모였습니다',()=>act.call(),call);
 b.disabled=!missing.length;b.classList.add('main');
 for(const [m,label] of Object.entries(orders)){
  const o=btn(label,()=>act.order(m),call);o.disabled=!own.length;o.classList.toggle('chosen',!!own.length&&own.every(g=>g.mode===m));
 }
 btn('여기서 대기',()=>act.post(),call).disabled=!own.length;
 btn('해산',()=>act.order('dismiss'),call).disabled=!own.length;
 const title=el('div','편성 '+squad.length+' / '+me.slots);title.className='gearTitle';
 const auto=btn(me.squad?'자동 편성으로 바꾸기':'자동 편성 중',()=>act.choose(null),title);auto.disabled=!me.squad;
 // Two that fight well together. Those who stand in the field shine, the rest can be made.
 const here=pairsOf(data,own.map(g=>g.breed)),able=PAIRS.filter(o=>o.with.every(k=>ready(data,me,k)));
 if(able.length){
  const row=el('div','');row.className='pairs';
  for(const o of able){
   const p=el('span',o.name,row);p.classList.toggle('chosen',here.includes(o));p.tabIndex=0;
   p.dataset.tip=o.name+'\n'+o.with.map(k=>data.breeds[k].name).join(' + ')+'\n'+o.desc;
  }
 }
 const list=el('div','');list.className='breeds';
 // Those who can come first, then by level.
 const rank=k=>squad.includes(k)?0:ready(data,me,k)?1:2;
 for(const k of Object.keys(data.breeds).sort((a,b)=>rank(a)-rank(b)||data.breeds[a].level-data.breeds[b].level)){
  const s=data.breeds[k],g=own.find(g=>g.breed===k),can=ready(data,me,k),line=el('div','',list);
  line.className='breed';line.dataset.k=k;line.classList.toggle('chosen',squad.includes(k));line.classList.toggle('shut',!can);
  el('img','',line).src=icon('pet.'+k);
  const text=el('span','',line);
  const stars=starsOf(data,me,k);
  el('b',s.name+(stars?' '+'★'.repeat(stars):'')+' '+s.role,text);
  el('small',s.desc,text).className='more';text.dataset.tip=s.name+'\n'+s.desc+'\n'+(teacherOf(k)?'도감이 채워질수록 별이 늘어납니다':'중복된 계약으로 별 등급을 올릴 수 있습니다')+'. 별 하나마다 생명력과 피해 +10%';
  const why=!tamed(data,me,k)?'계약 필요. 드롭: '+carriers(data,'pact.'+k).join(', ')+''+(me.level<s.level?' (Lv.'+s.level+'부터)':''):
   me.level<s.level?'Lv.'+s.level+'부터 소환 가능':'';
  el('small',why||s.mp+' MP'+(g?' 생명력 '+g.hp+' / '+g.maxHp+' '+orders[g.mode]:''),text);
  if(g){const bar=el('i','',text);bar.style.setProperty('--hp',Math.round(g.hp/g.maxHp*100)+'%')}
  const keys=el('div','',line);
  if(g){
   btn('치유',()=>act.aid('heal',g),keys);
   if(me.level>=data.skills.aegis.level)btn('보호막',()=>act.aid('aegis',g),keys);
  }
  if(can)btn(squad.includes(k)?'빼기':'넣기',()=>act.choose(k),keys).classList.toggle('chosen',squad.includes(k));
 }
}
