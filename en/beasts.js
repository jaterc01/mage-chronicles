// What the mage has learnt about each monster, how far each contract has grown, and which
// creatures fight well together. Shared by the world and the screens. No imports.
export const STAGES=[10,50,150],LORD_STAGES=[1,3,10],MOST_STARS=5;
const LORDS=['boss','warden','alpha','matron','ash','rootking','wyrm','sexton','marshal','jailer','brood','oracle'];
export const stagesOf=kind=>LORDS.includes(kind)?LORD_STAGES:STAGES;
export const stageOf=(p,kind)=>stagesOf(kind).filter(n=>(p.tome?.[kind]||0)>=n).length;
// Better odds for the rare finds of a kind that is well known.
export const luck=(p,kind)=>[1,1,1.1,1.25][stageOf(p,kind)];
// Creatures that need no contract grow with what is known about their kind.
const TEACHERS={guard:'skeleton',wolf:'wolf',spider:'spider',wraith:'wraith',golem:'golem'};
export const teacherOf=breed=>TEACHERS[breed];
export const starsOf=(data,p,breed)=>TEACHERS[breed]?[0,1,3,5][stageOf(p,TEACHERS[breed])]:p.stars?.[breed]||0;
export const starPower=n=>1+.1*n;
export function normBeasts(data,p){
  const keep=(o,ok,most)=>Object.fromEntries(Object.entries(o&&typeof o==='object'&&!Array.isArray(o)?o:{})
    .filter(([k,n])=>ok(k)&&Number.isInteger(n)&&n>0).map(([k,n])=>[k,Math.min(most,n)]));
  p.tome=keep(p.tome,k=>Object.hasOwn(data.monsters,k)||Object.hasOwn(data.elites,k),99999);
  p.stars=keep(p.stars,k=>Object.hasOwn(data.breeds,k)&&!!data.breeds[k].pact,MOST_STARS);
}
// These two are only ever met as leaders, so they have no page of their own.
const LEADERS_ONLY=['drake','treant'];
// One more of a kind has fallen. A leader also counts as one of its kind.
export function study(w,p,m,name){
  for(const kind of new Set([m.elite||m.kind,m.kind])){
    if(LEADERS_ONLY.includes(kind))continue;
    const was=stageOf(p,kind);p.tome[kind]=Math.min(99999,(p.tome[kind]||0)+1);
    if(stageOf(p,kind)>was)w.event('unlock',p,p,0,{text:'Field guide · '+(kind===m.elite?m.name:name)+' '+(was+1)+'/3'});
  }
}
// A second contract of the same breed. True when it was used.
export function addStar(w,p,breed,name){
  if(TEACHERS[breed]||(p.stars[breed]||0)>=MOST_STARS)return false;
  p.stars[breed]=(p.stars[breed]||0)+1;
  w.event('unlock',p,p,0,{text:name+' grows stronger '+'★'.repeat(p.stars[breed])});
  return true;
}
export const PAIRS=[
  {key:'pincer',with:['guard','wolf'],name:'Pincer',desc:'The wolf bites 40% harder at what the guard holds back'},
  {key:'barb',with:['spider','archer'],name:'Venom Arrow',desc:'The archer deals 40% more to slowed enemies'},
  {key:'chase',with:['wolf','hound'],name:'Hunting Pack',desc:'Bites on the enemy you are fighting hurt 30% more'},
  {key:'wall',with:['guard','knight'],name:'Shield Wall',desc:'You take 20% less damage while they stand near'},
  {key:'slide',with:['golem','rime'],name:'Rockslide',desc:'50% more damage to slowed enemies'},
  {key:'soul',with:['wraith','drake'],name:'Soulfire',desc:'Each hit gives you 2 mana'},
  {key:'bloom',with:['sporeling','yeti'],name:'Snowcap',desc:'Each hit gives you 6 health'}
];
export const pairsOf=(data,breeds)=>PAIRS.filter(o=>o.with.every(k=>breeds.includes(k)));
const breedIn=g=>g.breed||'guard';
const partner=(w,p,breed)=>{for(const g of w.pets.values())if(g.owner===p.id&&g.hp>0&&breedIn(g)===breed)return g};
// The blow of a summoned creature, before it lands. Returns the damage.
export function pairStrike(w,p,g,m,damage){
  const breed=breedIn(g),slowed=m.slowUntil>w.time||m.frostUntil>w.time;
  for(const o of PAIRS){
    if(o.key==='wall'||!o.with.includes(breed))continue;
    const mate=partner(w,p,o.with[0]===breed?o.with[1]:o.with[0]);
    if(!mate)continue;
    if(o.key==='pincer'&&breed==='wolf'&&Math.max(Math.abs(mate.x-m.x),Math.abs(mate.y-m.y))<=1)damage*=1.4;
    else if(o.key==='barb'&&breed==='archer'&&slowed)damage*=1.4;
    else if(o.key==='chase'&&p.mark===m.id)damage*=1.3;
    else if(o.key==='slide'&&slowed)damage*=1.5;
    else if(o.key==='soul')p.mp=Math.min(p.maxMp,p.mp+2);
    else if(o.key==='bloom')p.hp=Math.min(p.maxHp,p.hp+6);
  }
  return damage;
}
// How much of a blow reaches the mage while her squad stands with her.
export function pairGuard(w,p){
  const by=['guard','knight'].map(k=>partner(w,p,k));
  return by.every(g=>g&&Math.max(Math.abs(g.x-p.x),Math.abs(g.y-p.y))<=3)?.8:1;
}
