// Server-only. The deployment build defaults to no experimental effects.
export const schoolList=mode=>mode==='all'?['ice','fire','storm']:mode==='ice'?['ice']:[];
export function normalizeSchool(p,enabled){
  if(p.level<10||!schoolList('all').includes(p.school)){
    delete p.school;delete p.core;
  }else p.core=p.level>=15&&p.core===true;
  if(!enabled.includes(p.school)||(p.school==='ice'&&!p.core)||!Number.isFinite(p.combo?.until))delete p.combo;
}
export function schoolBlock(w,p,inTown){
  if(!inTown)return 'Return to the village to choose a school';
  if(p.casting||p.busy>w.time||p.stagger>w.time)return 'Wait until the action ends';
  if(p.combatUntil>w.time||[...w.monsters.values()].some(m=>m.aggro===p.id||w.petsOf(p.id).some(g=>g.id===m.aggro)))
    return 'You can change this 10 seconds after a fight';
  return '';
}
export function selectSchool(w,p,c,inTown){
  if(!w.schools.length||p.level<10)return w.msg(p,'Schools are not open yet');
  const block=schoolBlock(w,p,inTown);
  if(block)return w.msg(p,block);
  if(typeof c.core!=='boolean'||(c.school!==null&&!w.schools.includes(c.school))||
    (c.core&&(!c.school||p.level<15)))return w.msg(p,'This stage of the school is not open yet');
  delete p.combo;
  if(c.school===null){delete p.school;delete p.core}
  else {p.school=c.school;p.core=c.core}
  w.msg(p,c.school?c.core?'Core confirmed':'Trial started':'Reset for free. Cooldowns stay');
}

// Cold slows an enemy, more so from a mage of the ice school.
export function chill(w,p,m){
  const until=w.time+(p.form==='oracle'?5000:3000);
  if(p.school==='ice'&&w.schools.includes('ice'))m.frostUntil=until;
  else m.slowUntil=until;
}
export function schoolStrike(w,p,m,k,visiblePath){
  const now=w.time,active=w.schools.includes(p.school);
  if(k==='ice')chill(w,p,m);
  if(!active)return 0;
  const combo=p.combo?.until>now?p.combo:null;
  const same=combo?.target===m.id;
  delete p.combo;
  const start=(ms)=>{p.combo={target:m.id,hits:1,until:now+ms}};
  let bonus=0;
  if(p.school==='ice'){
    if(!p.core)return 0;
    if(k==='ice')start(3000);
    if(!same)return 0;
    if(k==='light'&&combo.hits===1){
      p.combo={...combo,hits:2};
      // The cast already paid its cost. Refund only a confirmed second hit.
      if(w.iceRefund)p.mp=Math.min(p.maxMp,p.mp+w.iceRefund);
    }
    if(combo.hits!==2||!(k==='light'||k==='fire'&&p.level>=20))return 0;
    if(m.kind!=='boss'&&!(m.immuneUntil>now)){
      m.frozenUntil=now+1200;
      m.immuneUntil=m.frozenUntil+6000;
    }
  }else if(p.school==='fire'){
    if(k==='light'){
      start(p.core&&p.level>=20?4500:3000);
      if(same&&p.core)p.combo.hits=2;
    }
    if(k!=='fire'||!same)return 0;
    bonus=combo.hits===2?8:4;
  }else{
    if(k!=='light')return 0;
    const prior=w.monsters.get(combo?.target);
    if(!prior||same){start(3000);return 0}
    // Only bounce back to the caster's own first, still visible target.
    const reach=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
    if(!w.credits.get(prior.id)?.has(p.id)||reach(prior,m)>3||reach(p,prior)>6||
       !visiblePath(m,prior)||!visiblePath(p,prior)){start(3000);return 0}
    bonus=4;
    if(p.core)w.hit(p,prior,'light',4);
  }
  if(p.core&&p.level>=25&&!(p.cd.finish>now)){
    p.cd.finish=now+30000;
    bonus+=6;
  }
  return bonus;
}
