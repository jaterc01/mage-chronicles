// Runes change what a spell does. One rune per spell, one spell per rune. The boons of a
// trial use the same effects, but on every spell at once and only until the trial ends.
// Shared by the world rules and the spell book. No imports: the build inlines this file.
const STRIKING=['light','fire','ice','siphon','root','chain','blaze','frost','meteor','venom','nova'],CARING=['heal','mend','aegis'];
// A pool of poison burns every second, so nothing may spread from it.
const SPREADING=STRIKING.filter(k=>k!=='venom');
export const RUNES={split:SPREADING,burst:SPREADING,frost:STRIKING,leech:STRIKING,hunter:STRIKING,
  swift:[...STRIKING,...CARING],thrift:[...STRIKING,...CARING],echo:[...STRIKING,'heal','mend']};
// Those marked single do nothing more the second time and are offered once.
export const BOONS={
  split:{name:'Splitlight',desc:'Spells throw two sparks',icon:'rune.split',single:true},
  burst:{name:'Outburst',desc:'Hits hurt those around',icon:'rune.burst',single:true},
  frost:{name:'Chill',desc:'Hits slow for 2 seconds',icon:'rune.frost',single:true},
  leech:{name:'Lightdrinker',desc:'Damage gives you health',icon:'rune.leech',single:true},
  echo:{name:'Afterecho',desc:'20% chance of a free recast',icon:'rune.echo',single:true},
  swift:{name:'Quick Mind',desc:'25% shorter cooldowns',icon:'rune.swift'},
  thrift:{name:'Still Water',desc:'Spells cost 35% less',icon:'rune.thrift'},
  power:{name:'Burning Heart',desc:'+20% spell damage',icon:'fire'},
  rage:{name:'Guttering Candle',desc:'Below half health: +50% damage',icon:'meteor',single:true},
  harvest:{name:'Harvest',desc:'8 mana for each kill',icon:'siphon'},
  skin:{name:'Stoneskin',desc:'Take 20% less damage',icon:'aegis'},
  herd:{name:'The Herd',desc:'Summons deal +40%',icon:'summon'},
  dance:{name:'Light Step',desc:'Dodge twice as often',icon:'dodge',single:true},
  flare:{name:'Flare',desc:'A close call bursts and hurts those near',icon:'nova',single:true}
};
export const fits=(data,r,k)=>Object.hasOwn(RUNES,r)&&RUNES[r].includes(k);
const boonCount=(p,b)=>(p.boons||[]).reduce((n,k)=>n+(k===b),0);
// How many times an effect acts on a spell: once for its rune, once for each boon.
const effect=(p,k,r)=>RUNES[r].includes(k)?(p.sockets?.[k]===r)+boonCount(p,r):0;
export const effects=(p,k)=>new Set(Object.keys(RUNES).filter(r=>effect(p,k,r)));
// Repairs what a save brought: p.runes is a list of keys, p.sockets is {spell:rune}.
export function normRunes(data,p){
  p.runes=[...new Set(Array.isArray(p.runes)?p.runes:[])].filter(r=>typeof r==='string'&&Object.hasOwn(RUNES,r));
  const kept={},old=p.sockets&&typeof p.sockets==='object'&&!Array.isArray(p.sockets)?Object.entries(p.sockets):[];
  for(const [k,r] of old)if(p.runes.includes(r)&&fits(data,r,k)&&!Object.values(kept).includes(r))kept[k]=r;
  p.sockets=kept;
}
// Puts a rune on a spell, or takes it off with rune null. Returns the reason when it cannot.
export function socket(data,p,k,r){
  if(p.casting)return 'Not while casting';
  if(r===null){delete p.sockets[k];return ''}
  if(!p.runes.includes(r))return 'You do not have this rune';
  if(!fits(data,r,k))return 'This rune does not fit this spell';
  for(const o of Object.keys(p.sockets))if(p.sockets[o]===r)delete p.sockets[o];
  p.sockets[k]=r;return '';
}
export const castCost=(p,k,mp)=>{const n=effect(p,k,'thrift');return n?Math.max(1,Math.round(mp*.65**n)):mp};
export const castCool=(p,k,cd)=>Math.round(cd*.75**effect(p,k,'swift'));
// When a spell leaves the staff. True lets it happen once more a moment later, for free.
export const onCast=(w,p,k)=>effect(p,k,'echo')>0&&w.random()<.2;
// Multiplies the damage of a spell on this monster, before armour.
export function strikeForce(p,m,k){
  let force=1+.2*boonCount(p,'power');
  if(p.hp<p.maxHp/2&&boonCount(p,'rage'))force*=1.5;
  if((m.elite||m.kind==='boss')&&effect(p,k,'hunter'))force*=1.2;
  return force;
}
const awake=o=>o.hp>0&&(o.kind!=='slime'||o.aggro);
const others=(w,at,m,r)=>[...w.monsters.values()].filter(o=>o!==m&&awake(o)&&Math.max(Math.abs(o.x-at.x),Math.abs(o.y-at.y))<=r&&w.sees(at,o));
// Whoever is hurt in passing knows who did it.
const strikeToo=(w,p,o,...how)=>{if(o.kind!=='boss')o.aggro=p.id;w.hit(p,o,...how)};
// After a spell of the mage has struck. m keeps its place even when it has just fallen.
export function onStrike(w,p,m,k,amount){
  if(!STRIKING.includes(k)||!(amount>0))return;
  if(effect(p,k,'frost'))m.slowUntil=Math.max(m.slowUntil||0,w.time+2000);
  if(effect(p,k,'leech'))p.hp=Math.min(p.maxHp,p.hp+Math.min(8,Math.floor(amount*.12)));
  const split=effect(p,k,'split'),burst=effect(p,k,'burst'),cast=k+'@'+w.time;
  // A spell that strikes many at once spreads only from the first of them.
  if(!split&&!burst||p.spread===cast)return;
  p.spread=cast;
  const from={side:true,fromX:m.x,fromY:m.y},far=o=>Math.hypot(o.x-m.x,o.y-m.y);
  if(split)for(const o of others(w,m,m,2).sort((a,b)=>far(a)-far(b)).slice(0,2))strikeToo(w,p,o,'light',amount*.4,from);
  if(burst)for(const o of others(w,m,m,1))strikeToo(w,p,o,'fire',amount*.35,from);
}
// What only the boons of a trial do.
export const boonGuard=p=>.8**boonCount(p,'skin');
export const boonDash=(p,cd)=>boonCount(p,'dance')?cd/2:cd;
export const boonHerd=p=>1+.4*boonCount(p,'herd');
export function boonFall(p){p.mp=Math.min(p.maxMp,p.mp+8*boonCount(p,'harvest'))}
export function boonGraze(w,p,damage){
  if(boonCount(p,'flare'))for(const o of others(w,p,null,2))strikeToo(w,p,o,'fire',damage,{side:true,fromX:p.x,fromY:p.y});
}
