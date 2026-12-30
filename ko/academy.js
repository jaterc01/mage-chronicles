import {icon} from '../icons.js';
import {distance,sight} from './intent.js';

const paths={
 ice:{name:'빙계',icon:'ice',role:'거리 조절',steps:[
   '얼음 송곳의 감속 45%, 3초 지속. 보스는 최대 20%.',
   '얼음 송곳 뒤 3초 안에 같은 적에게 스타 볼트를 두 번 맞히면 1.2초 빙결. 빙결이 풀리면 해당 적은 6초 동안 아군 전체의 빙결 공격에 면역이 된다. 보스는 얼지 않는다.',
   '세 번째는 플레임 볼트도 가능.','한성 · 세 번 모두 맞히면 추가 피해 6.']},
 fire:{name:'화계',icon:'fire',role:'단일 대상 순간 화력',steps:[
   '스타 볼트 명중 뒤 3초 안에 플레임 볼트로 점화하면 피해 +4.',
   '먼저 스타 볼트를 두 번 연속 명중시키면 점화 추가 피해가 8로 증가한다.','불씨가 4.5초 동안 유지된다.','열화 · 점화할 때 추가 피해 6.']},
 storm:{name:'뇌계',icon:'light',role:'대상 전환',steps:[
   '스타 볼트 명중 후 3초 안에 첫 번째 적에게서 3칸 이내에 있는 다른 적을 공격하면 피해 +4.',
   '전호가 첫 번째 적을 한 번 더 때린다. 둘 다 시야와 사거리 안에 있어야 한다.','전하를 옮길 수 있는 적을 고르면 알려 준다.','뇌명 · 전하를 옮길 때 추가 피해 6.']}
};

export function combatLabel(data,me,focus,state){
 const t=state.time,remain=end=>((end-t)/1000).toFixed(1)+'초';
 const bits=[];
 if(focus.rootUntil>t)bits.push('속박 '+remain(focus.rootUntil));
 if(focus.frozenUntil>t)bits.push('빙결 '+remain(focus.frozenUntil));
 else if(focus.immuneUntil>t)bits.push('면역 '+remain(focus.immuneUntil));
 else if(focus.kind==='boss'&&me.school==='ice'&&state.schools.includes('ice'))bits.push('빙결 면역');
 const chain=me.combo;
 if(chain?.until>t){
  if(chain.target===focus.id){
   const label=me.school==='ice'?chain.hits+'/3 다음은 스타 볼트':me.school==='fire'?'불씨 '+chain.hits:'전하';
   bits.push(label+' '+remain(chain.until));
  }else if(me.school==='storm'&&me.level>=20){
   const prior=state.monsters.find(m=>m.id===chain.target);
   if(prior&&state.monsters.includes(focus)&&distance(prior,focus)<=3&&distance(me,prior)<=6&&
      sight(data.map,prior,focus)&&sight(data.map,me,prior))bits.push('옮길 수 있음');
  }
 }
 return bits.join(' · ');
}

export function academy({me,schools,iceRefund,preview,choose,refresh,el,btn,storage}){
 const root=el('section','');root.className='academy';
 const active=paths[me.school];
 el('strong',active?active.name+(me.core?' 핵심':'체험: ')+(schools.includes(me.school)?'':' (중지됨)'):'특화 계열 미선택',root);
 el('small',schools.length?'실험 중 · 마을에서 전투 중이 아닐 때 무료로 바꿀 수 있습니다. 재사용 대기시간은 유지됩니다.':'원소 특화는 아직 개방되지 않았습니다. 각 계열의 능력은 미리 볼 수 있습니다.',root);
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
 if(!open)el('small','지금은 미리보기만 가능',actions);
 else if(me.level<10)el('small','레벨 10부터 체험 가능',actions);
 else{
  if(!selected)btn('체험: '+path.name,()=>choose(preview,false),actions).disabled=!!me.schoolBlock;
  if(me.level>=15&&(!selected||!me.core))btn('확정: '+path.name+' 핵심',()=>choose(preview,true),actions).disabled=!!me.schoolBlock;
 }
 if(active&&schools.length)btn('무료 초기화',()=>choose(null,false),actions).disabled=!!me.schoolBlock;
 if(me.schoolBlock&&me.level>=10)el('small',me.schoolBlock,actions);
 const labels=['체험: ',' 핵심','고급','마무리','외형'];
 [...path.steps,'선택한 특화 계열의 색상이 적용된다. 전투력은 변하지 않는다.'].forEach((text,i)=>{
  const row=el('div','',root),level=10+i*5;
  row.className='stage';
  if(open&&selected&&me.level>=level&&(!i||me.core))row.classList.add('learned');
  if(iceRefund&&preview==='ice'&&level===15)text+=' 단독 시련에서는 두 번째 명중 시 '+iceRefund+' MP 회복.';
  el('b','Lv.'+level+' '+labels[i],row);el('span',text,row);
 });
 el('small','마무리 기술은 30초 재사용 대기시간을 공유한다. 계열을 바꿔도 기본 마법과 지팡이 타격은 그대로다.',root).className='more';
 el('small','연습 · 얼음 송곳을 맞힌 뒤 한 걸음 물러나 스타 볼트로 추격.',root).className='more';
 const hintKey='skipLesson.'+me.id,skipped=storage.get(hintKey)==='1';
 btn(skipped?'초보자 도움말 켜기':'초보자 도움말 건너뛰기',()=>{storage.set(hintKey,skipped?'0':'1');refresh(preview)},root);
}
