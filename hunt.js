// Walk to a chosen enemy, then use the skill. This only decides; main.js sends the commands.
import {FAR,SAFE} from './intent.js';

export class Hunt{
 constructor(){this.clear()}
 clear(){this.id=null}
 start(id,skill,repeat,now){Object.assign(this,{id,skill,repeat,since:now,moved:-Infinity,at:''})}
 get on(){return !!this.id}
 // reason comes from castBlock. Returns 'cast', 'move', 'wait' or 'stop'.
 step(me,target,reason,now){
  if(!target||target.hp<=0)return 'stop';
  if(reason===null){this.since=now;return 'cast'}
  if(reason!==FAR&&reason!==SAFE)return reason?'stop':'wait';
  if(me.casting)return 'wait';
  const at=me.x+','+me.y;
  if(at!==this.at){this.at=at;this.since=now}
  // No way through.
  if(now-this.since>2500)return 'stop';
  if(now-this.moved<350)return 'wait';
  this.moved=now;
  return 'move';
 }
}

// The nearest of a list. Of two at the same distance the present target stays.
export function nearestOf(me,list,now){
 const far=m=>Math.max(Math.abs(m.x-me.x),Math.abs(m.y-me.y)),keep=m=>m.id===now?0:1;
 return [...list].sort((a,b)=>far(a)-far(b)||keep(a)-keep(b)||Math.hypot(a.x-me.x,a.y-me.y)-Math.hypot(b.x-me.x,b.y-me.y))[0];
}

// Half the width and the height of bodies that are not shaped like a person.
export const bodies={slime:[24,42],wolf:[36,60],hound:[36,60],alpha:[46,80],spider:[36,52],matron:[48,72],wraith:[26,104],golem:[36,130],rime:[36,130],drake:[52,104],boss:[46,128],
 gator:[62,58],sporeling:[34,86],sporelet:[24,54],marshwisp:[28,84],mite:[44,64],yeti:[54,132],witch:[32,118],treant:[58,168],rootking:[74,214],wyrm:[78,156],
 sexton:[36,146],marshal:[34,136],jailer:[50,178],brood:[84,82],oracle:[42,156]};
// The enemy nearest to a click. Fingers are less exact than a mouse.
// With want, only those actors count, and all of them get the slack.
export function closest(hits,px,py,slack=0,want){
 let best=null,score=Infinity;
 for(const {x,y,a} of hits){
  if(want&&!want(a))continue;
  const foe=want?true:!!a.maxHp&&!a.owner&&a.kind!=='mage'&&a.kind!=='npc';
  const [half,top]=bodies[a.look||a.kind]||[a.elite?30:24,92];
  const give=foe?slack:0;
  const dx=Math.max(0,Math.abs(px-x)-half),dy=Math.max(0,y-top-py,py-y-12);
  if(dx>give||dy>give)continue;
  // An enemy wins over anyone standing in front of it.
  const s=Math.hypot(dx,dy)*4+Math.abs(px-x)+(foe?0:200)-y*.001;
  if(s<score){score=s;best=a}
 }
 return best;
}
