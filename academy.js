import {icon} from './icons.js';
import {distance,sight} from './intent.js';

const paths={
 ice:{name:'冰系',icon:'ice',role:'控制距離',steps:[
   '冰錐減速 45%，持續 3 秒。首領最多減速 20%。',
   '冰錐後 3 秒內對同一目標命中兩發星矢。凍結 1.2 秒，解凍後全隊共用 6 秒免疫。首領不凍。',
   '第三擊也能用炎矢。','寒星 · 三擊成功時額外加 6 點傷害。']},
 fire:{name:'火系',icon:'fire',role:'單體爆發',steps:[
   '星矢命中後 3 秒內用炎矢引燃，傷害加 4。',
   '先連中兩發星矢，炎矢引燃改為加 8。','火種可保留 4.5 秒。','烈焰 · 引燃時額外加 6 點傷害。']},
 storm:{name:'雷系',icon:'light',role:'切換目標',steps:[
   '星矢命中後 3 秒內改打另一隻相距 3 格內的怪，傷害加 4。',
   '電弧回擊第一隻怪一次。兩隻怪都要在視線和射程內。','鎖定可轉移的目標時顯示提示。','雷鳴 · 轉移時額外加 6 點傷害。']}
};

export function combatLabel(data,me,focus,state){
 const t=state.time,remain=end=>((end-t)/1000).toFixed(1)+'秒';
 const bits=[];
 if(focus.rootUntil>t)bits.push('定身 '+remain(focus.rootUntil));
 if(focus.frozenUntil>t)bits.push('凍結 '+remain(focus.frozenUntil));
 else if(focus.immuneUntil>t)bits.push('免疫 '+remain(focus.immuneUntil));
 else if(focus.kind==='boss'&&me.school==='ice'&&state.schools.includes('ice'))bits.push('免疫凍結');
 const chain=me.combo;
 if(chain?.until>t){
  if(chain.target===focus.id){
   const label=me.school==='ice'?chain.hits+'/3 接星矢':me.school==='fire'?'火種 '+chain.hits:'電荷';
   bits.push(label+' '+remain(chain.until));
  }else if(me.school==='storm'&&me.level>=20){
   const prior=state.monsters.find(m=>m.id===chain.target);
   if(prior&&state.monsters.includes(focus)&&distance(prior,focus)<=3&&distance(me,prior)<=6&&
      sight(data.map,prior,focus)&&sight(data.map,me,prior))bits.push('可轉移');
  }
 }
 return bits.join(' · ');
}

export function academy({me,schools,iceRefund,preview,choose,refresh,el,btn,storage}){
 const root=el('section','');root.className='academy';
 const active=paths[me.school];
 el('strong',active?active.name+(me.core?'核心':'試用')+(schools.includes(me.school)?'':'（暫停）'):'尚未選系',root);
 el('small',schools.length?'實驗中 · 僅限村內脫戰後免費更換，保留冷卻。':'專精尚未開放，可先查看各系能力。',root);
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
 if(!open)el('small','目前僅供預覽',actions);
 else if(me.level<10)el('small','升到 10 級後可試用',actions);
 else{
  if(!selected)btn('試用'+path.name,()=>choose(preview,false),actions).disabled=!!me.schoolBlock;
  if(me.level>=15&&(!selected||!me.core))btn('確認'+path.name+'核心',()=>choose(preview,true),actions).disabled=!!me.schoolBlock;
 }
 if(active&&schools.length)btn('免費重置',()=>choose(null,false),actions).disabled=!!me.schoolBlock;
 if(me.schoolBlock&&me.level>=10)el('small',me.schoolBlock,actions);
 const labels=['試用','核心','進階','終結','外觀'];
 [...path.steps,'啟用專精色彩，不增加戰力。'].forEach((text,i)=>{
  const row=el('div','',root),level=10+i*5;
  row.className='stage';
  if(open&&selected&&me.level>=level&&(!i||me.core))row.classList.add('learned');
  if(iceRefund&&preview==='ice'&&level===15)text+=' 單人試驗中，第二擊命中回復 '+iceRefund+' MP。';
  el('b','Lv.'+level+' '+labels[i],row);el('span',text,row);
 });
 el('small','終結技共用 30 秒冷卻。換系保留所有基礎法術與敲杖。',root).className='more';
 el('small','練習 · 冰錐命中後退一步，再用星矢追擊。',root).className='more';
 const hintKey='skipLesson.'+me.id,skipped=storage.get(hintKey)==='1';
 btn(skipped?'開啟新手提示':'略過新手提示',()=>{storage.set(hintKey,skipped?'0':'1');refresh(preview)},root);
}
