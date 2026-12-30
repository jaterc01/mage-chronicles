import {icon} from '../icons.js';
import {distance,sight} from './intent.js';

const paths={
 ice:{name:'Ice',icon:'ice',role:'Control distance',steps:[
   'Ice Spike slows by 45% for 3 seconds. Bosses by 20% at most.',
   'After Ice Spike, hit the same target with two Star Bolts within 3 seconds to freeze it for 1.2 seconds. Then nobody can freeze it for 6 seconds. Bosses do not freeze.',
   'The third hit may also be Flame Bolt.','Cold Star · completing the three hits adds 6 damage.']},
 fire:{name:'Fire',icon:'fire',role:'Burst on one target',steps:[
   'After a Star Bolt hit, a Flame Bolt within 3 seconds ignites the target for 4 more damage.',
   'Land two Star Bolts in a row first and the ignition adds 8 instead.','The ember lasts 4.5 seconds.','Blaze · ignition adds 6 more damage.']},
 storm:{name:'Thunder',icon:'light',role:'Switch targets',steps:[
   'After a Star Bolt hit, strike another monster within 3 tiles of the first inside 3 seconds for 4 more damage.',
   'An arc strikes the first monster once more. Both must be in sight and in range.','Shows a hint when your target can take the charge.','Thunderclap · passing the charge adds 6 more damage.']}
};

export function combatLabel(data,me,focus,state){
 const t=state.time,remain=end=>((end-t)/1000).toFixed(1)+'s';
 const bits=[];
 if(focus.rootUntil>t)bits.push('Rooted '+remain(focus.rootUntil));
 if(focus.frozenUntil>t)bits.push('Frozen '+remain(focus.frozenUntil));
 else if(focus.immuneUntil>t)bits.push('Immune '+remain(focus.immuneUntil));
 else if(focus.kind==='boss'&&me.school==='ice'&&state.schools.includes('ice'))bits.push('Cannot freeze');
 const chain=me.combo;
 if(chain?.until>t){
  if(chain.target===focus.id){
   const label=me.school==='ice'?chain.hits+'/3 then Star Bolt':me.school==='fire'?'Ember '+chain.hits:'Charged';
   bits.push(label+' '+remain(chain.until));
  }else if(me.school==='storm'&&me.level>=20){
   const prior=state.monsters.find(m=>m.id===chain.target);
   if(prior&&state.monsters.includes(focus)&&distance(prior,focus)<=3&&distance(me,prior)<=6&&
      sight(data.map,prior,focus)&&sight(data.map,me,prior))bits.push('Can pass charge');
  }
 }
 return bits.join(' · ');
}

export function academy({me,schools,iceRefund,preview,choose,refresh,el,btn,storage}){
 const root=el('section','');root.className='academy';
 const active=paths[me.school];
 el('strong',active?active.name+(me.core?' core':' trial ')+(schools.includes(me.school)?'':' (paused)'):'No school chosen',root);
 el('small',schools.length?'Experimental · change for free in the village, out of combat. Cooldowns stay.':'Schools are not open yet. You can still read what each one does.',root);
 const tabs=el('div','',root);tabs.className='elements';
 for(const [k,path] of Object.entries(paths)){
  const b=btn('',()=>refresh(k),tabs);
  b.setAttribute('aria-pressed',String(k===preview));
  el('img','',b).src=icon(path.icon);
  el('span',path.name,b);
 }
 const path=paths[preview],open=schools.includes(preview);
 el('strong',path.role,root);
 const actions=el('div','',root);
 const selected=me.school===preview;
 if(!open)el('small','Preview only for now',actions);
 else if(me.level<10)el('small','Try it from level 10',actions);
 else{
  if(!selected)btn(' trial '+path.name,()=>choose(preview,false),actions).disabled=!!me.schoolBlock;
  if(me.level>=15&&(!selected||!me.core))btn('Confirm '+path.name+' core',()=>choose(preview,true),actions).disabled=!!me.schoolBlock;
 }
 if(active&&schools.length)btn('Free reset',()=>choose(null,false),actions).disabled=!!me.schoolBlock;
 if(me.schoolBlock&&me.level>=10)el('small',me.schoolBlock,actions);
 const labels=[' trial ',' core','Advanced','Finisher','Looks'];
 [...path.steps,'Shows the colors of your school. No extra power.'].forEach((text,i)=>{
  const row=el('div','',root),level=10+i*5;
  row.className='stage';
  if(open&&selected&&me.level>=level&&(!i||me.core))row.classList.add('learned');
  if(iceRefund&&preview==='ice'&&level===15)text+=' In the solo trial, the second hit returns '+iceRefund+' MP.';
  el('b','Lv.'+level+' '+labels[i],row);el('span',text,row);
 });
 el('small','Finishers share a 30-second cooldown. Changing schools keeps all basic spells and Staff Strike.',root).className='more';
 el('small','Practice · after Ice Spike hits, step back and follow up with Star Bolt.',root).className='more';
 const hintKey='skipLesson.'+me.id,skipped=storage.get(hintKey)==='1';
 btn(skipped?'Turn on beginner tips':'Skip beginner tips',()=>{storage.set(hintKey,skipped?'0':'1');refresh(preview)},root);
}
