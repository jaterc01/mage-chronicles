import {icon} from '../icons.js';
import {distance,sight} from './intent.js';

const paths={
 ice:{name:'氷系',icon:'ice',role:'距離を保つ',steps:[
   'アイススパイクで敵の移動速度を 3 秒間 45% 下げる。ボスへの減速効果は最大 20%。',
   'アイススパイク命中後 3 秒以内に、同じ敵にスターボルトを 2 発当てると 1.2 秒間凍結する。凍結解除後 6 秒間は、味方の誰が攻撃しても再び凍結しない。ボスには凍結無効。',
   '3 発目はフレイムボルトでもよい。','寒星 · 3 発決まると追加で 6 ダメージ。']},
 fire:{name:'炎系',icon:'fire',role:'単体への瞬間火力',steps:[
   'スターボルト命中後 3 秒以内のフレイムボルトで着火し、ダメージ +4。',
   '先にスターボルトを 2 発連続で当てると、着火の追加ダメージが +8 になる。','火種は 4.5 秒間残る。','烈火 · 着火時に追加で 6 ダメージ。']},
 storm:{name:'雷系',icon:'light',role:'標的の切り替え',steps:[
   'スターボルト命中後 3 秒以内に、最初の敵から 3 マス以内にいる別の敵を攻撃するとダメージ +4。',
   '電弧が最初の敵にもう一度当たる。2 体とも視界と射程の中にいること。','電荷を移せる敵を狙うとヒントを表示する。','雷鳴 · 電荷を移すと追加で 6 ダメージ。']}
};

export function combatLabel(data,me,focus,state){
 const t=state.time,remain=end=>((end-t)/1000).toFixed(1)+'秒';
 const bits=[];
 if(focus.rootUntil>t)bits.push('拘束 '+remain(focus.rootUntil));
 if(focus.frozenUntil>t)bits.push('凍結 '+remain(focus.frozenUntil));
 else if(focus.immuneUntil>t)bits.push('無効 '+remain(focus.immuneUntil));
 else if(focus.kind==='boss'&&me.school==='ice'&&state.schools.includes('ice'))bits.push('凍結無効');
 const chain=me.combo;
 if(chain?.until>t){
  if(chain.target===focus.id){
   const label=me.school==='ice'?chain.hits+'/3 次はスターボルト':me.school==='fire'?'火種 '+chain.hits:'電荷';
   bits.push(label+' '+remain(chain.until));
  }else if(me.school==='storm'&&me.level>=20){
   const prior=state.monsters.find(m=>m.id===chain.target);
   if(prior&&state.monsters.includes(focus)&&distance(prior,focus)<=3&&distance(me,prior)<=6&&
      sight(data.map,prior,focus)&&sight(data.map,me,prior))bits.push('移せる');
  }
 }
 return bits.join(' · ');
}

export function academy({me,schools,iceRefund,preview,choose,refresh,el,btn,storage}){
 const root=el('section','');root.className='academy';
 const active=paths[me.school];
 el('strong',active?active.name+(me.core?' のコア':'お試し：')+(schools.includes(me.school)?'':'（停止中）'):'系統未選択',root);
 el('small',schools.length?'実験中 · 村の中で、戦闘していない時に無料で変更できます。クールダウンは残ります。':'系統選択はまだ開放されていません。各系統の能力は確認できます。',root);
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
 if(!open)el('small','現在は閲覧のみ',actions);
 else if(me.level<10)el('small','レベル 10 からお試しできます',actions);
 else{
  if(!selected)btn('お試し：'+path.name,()=>choose(preview,false),actions).disabled=!!me.schoolBlock;
  if(me.level>=15&&(!selected||!me.core))btn('確定：'+path.name+' のコア',()=>choose(preview,true),actions).disabled=!!me.schoolBlock;
 }
 if(active&&schools.length)btn('無料リセット',()=>choose(null,false),actions).disabled=!!me.schoolBlock;
 if(me.schoolBlock&&me.level>=10)el('small',me.schoolBlock,actions);
 const labels=['お試し：',' のコア','上級','決め技','見た目'];
 [...path.steps,'選んだ系統の色をまとう。強さは変わらない。'].forEach((text,i)=>{
  const row=el('div','',root),level=10+i*5;
  row.className='stage';
  if(open&&selected&&me.level>=level&&(!i||me.core))row.classList.add('learned');
  if(iceRefund&&preview==='ice'&&level===15)text+='　シングルプレイで試験中。2 発目が命中すると '+iceRefund+' MP 回復。';
  el('b','Lv.'+level+' '+labels[i],row);el('span',text,row);
 });
 el('small','決め技は 30 秒のクールダウンを共有する。系統を変えても基本の魔法と杖打ちはすべて使える。',root).className='more';
 el('small','練習 · アイススパイクを当てたら一歩下がり、スターボルトで追撃。',root).className='more';
 const hintKey='skipLesson.'+me.id,skipped=storage.get(hintKey)==='1';
 btn(skipped?'初心者ヒントを表示':'初心者ヒントを飛ばす',()=>{storage.set(hintKey,skipped?'0':'1');refresh(preview)},root);
}
