import {icon} from '../icons.js';
import {distance,sight} from './intent.js';

const paths={
 ice:{name:'冰系',icon:'ice',role:'控制距离',steps:[
   '冰锥减速 45%，持续 3 秒。首领最多减速 20%。',
   '冰锥后 3 秒内对同一目标命中两发星矢。冻结 1.2 秒，解冻后全队共用 6 秒免疫。首领不冻。',
   '第三击也能用炎矢。','寒星 · 三击成功时额外加 6 点伤害。']},
 fire:{name:'火系',icon:'fire',role:'单体爆发',steps:[
   '星矢命中后 3 秒内用炎矢引燃，伤害加 4。',
   '先连中两发星矢，炎矢引燃改为加 8。','火种可保留 4.5 秒。','烈焰 · 引燃时额外加 6 点伤害。']},
 storm:{name:'雷系',icon:'light',role:'切换目标',steps:[
   '星矢命中后 3 秒内改打另一只相距 3 格内的怪，伤害加 4。',
   '电弧回击第一只怪一次。两只怪都要在视线和射程内。','锁定可转移的目标时显示提示。','雷鸣 · 转移时额外加 6 点伤害。']}
};

export function combatLabel(data,me,focus,state){
 const t=state.time,remain=end=>((end-t)/1000).toFixed(1)+'秒';
 const bits=[];
 if(focus.rootUntil>t)bits.push('定身 '+remain(focus.rootUntil));
 if(focus.frozenUntil>t)bits.push('冻结 '+remain(focus.frozenUntil));
 else if(focus.immuneUntil>t)bits.push('免疫 '+remain(focus.immuneUntil));
 else if(focus.kind==='boss'&&me.school==='ice'&&state.schools.includes('ice'))bits.push('免疫冻结');
 const chain=me.combo;
 if(chain?.until>t){
  if(chain.target===focus.id){
   const label=me.school==='ice'?chain.hits+'/3 接星矢':me.school==='fire'?'火种 '+chain.hits:'电荷';
   bits.push(label+' '+remain(chain.until));
  }else if(me.school==='storm'&&me.level>=20){
   const prior=state.monsters.find(m=>m.id===chain.target);
   if(prior&&state.monsters.includes(focus)&&distance(prior,focus)<=3&&distance(me,prior)<=6&&
      sight(data.map,prior,focus)&&sight(data.map,me,prior))bits.push('可转移');
  }
 }
 return bits.join(' · ');
}

export function academy({me,schools,iceRefund,preview,choose,refresh,el,btn,storage}){
 const root=el('section','');root.className='academy';
 const active=paths[me.school];
 el('strong',active?active.name+(me.core?'核心':'试用')+(schools.includes(me.school)?'':'（暂停）'):'尚未选系',root);
 el('small',schools.length?'实验中 · 仅限村内脱战后免费更换，保留冷却。':'专精尚未开放，可先查看各系能力。',root);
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
 if(!open)el('small','目前仅供预览',actions);
 else if(me.level<10)el('small','升到 10 级后可试用',actions);
 else{
  if(!selected)btn('试用'+path.name,()=>choose(preview,false),actions).disabled=!!me.schoolBlock;
  if(me.level>=15&&(!selected||!me.core))btn('确认'+path.name+'核心',()=>choose(preview,true),actions).disabled=!!me.schoolBlock;
 }
 if(active&&schools.length)btn('免费重置',()=>choose(null,false),actions).disabled=!!me.schoolBlock;
 if(me.schoolBlock&&me.level>=10)el('small',me.schoolBlock,actions);
 const labels=['试用','核心','进阶','终结','外观'];
 [...path.steps,'启用专精色彩，不增加战力。'].forEach((text,i)=>{
  const row=el('div','',root),level=10+i*5;
  row.className='stage';
  if(open&&selected&&me.level>=level&&(!i||me.core))row.classList.add('learned');
  if(iceRefund&&preview==='ice'&&level===15)text+=' 单人试验中，第二击命中回复 '+iceRefund+' MP。';
  el('b','Lv.'+level+' '+labels[i],row);el('span',text,row);
 });
 el('small','终结技共用 30 秒冷却。换系保留所有基础法术与敲杖。',root).className='more';
 el('small','练习 · 冰锥命中后退一步，再用星矢追击。',root).className='more';
 const hintKey='skipLesson.'+me.id,skipped=storage.get(hintKey)==='1';
 btn(skipped?'打开新手提示':'略过新手提示',()=>{storage.set(hintKey,skipped?'0':'1');refresh(preview)},root);
}
