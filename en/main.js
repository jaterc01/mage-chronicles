import {createTips} from '../tips.js';
import {sagaPanel} from './saga.js';
import {guidePanel} from './guide.js';
import {tierPicker,trialPanel} from './ordeal.js';
import {castCost} from './runes.js';
import {createRenderer} from './render.js';
import {createFX} from './juice.js';
import {Motion} from '../motion.js';
import {Solo,isBackup,unpackHero} from './solo.js';
import {icon} from '../icons.js';
import {Outbox} from '../outbox.js';
import {fieldHint,practice} from './quest.js';
import {academy,combatLabel} from './academy.js';
import {terrain} from '../land.js';
import {preloadMonsters} from '../monster-atlas.js';
import {portraitOf,preloadMage} from '../mage-atlas.js';
import {FAR,SAFE,castBlock,castHold,distance,hasty,sight} from './intent.js';
import {Hunt,nearestOf} from './hunt.js';
import {Bar,PAGES,facts,knows,levelOf,spellbook} from './skillbar.js';
import {absent,carryOf,ladenAt,lacks,spare,swornOf} from '../squad.js';
import {Strip,carriers,company,orders,squadKey} from './company.js';
import {hue,kin} from '../spells.js';
import {createAtlas,arrow,pathway} from './atlas.js';
import {LANDS,landOf,setLand,stormy,STORM} from './lands.js';
import {sceneOf} from '../score.js';
const $=id=>document.getElementById(id);
// Each language has its own copy of these beside this file.
const HERE=import.meta.url,data=await fetch(new URL('data.json',HERE)).then(r=>r.json());
const npcs=[],hunt=new Hunt(),fx=createFX();
let motion,atlas,renderer;
// data.json carries the home map. Every other map is a file of its own, read on the way there,
// and only one is held at a time.
const MAP=['id','map','look','spawn','spawns','npcs','destinations','stones','fires','tents','roads','decor','places','gates','banners','clear'];
const home=Object.fromEntries(MAP.map(k=>[k,data[k]]));home.id='home';
async function readMap(id){
 if(id==='home')return home;
 const res=await fetch(new URL('map-'+id+'.json',HERE),{cache:'no-cache',signal:AbortSignal.timeout(15000)}).catch(()=>null);
 if(!res?.ok)throw Error('Could not load the map. Check your connection');
 return res.json().catch(()=>{throw Error('Could not load the map. Check your connection')});
}
// The looks that can appear on the open map, called creatures and the squad included.
const mapLooks=()=>{
 const kinds=new Set();
 const add=(k,e)=>{const m=data.monsters[k];if(!m||kinds.has(k+(e||'')))return;kinds.add(k+(e||''));if(m.split)add(m.split[0])};
 for(const [k,,,e] of data.spawns)add(k,e);
 for(const k of data.rifts[data.id]||data.rifts.forest)add(k);
 const looks=new Set();
 for(const [k,,,e] of data.spawns){const s={...data.monsters[k],...data.elites[e]};looks.add(s.look||k);if(s.call)add(s.call.kind)}
 for(const k of kinds)looks.add(data.monsters[k]?.look||k);
 for(const b of me?.squad||[])looks.add(data.breeds[b]?.look);
 return [...looks].filter(Boolean);
};
function showMap(m){
 for(const k of MAP)data[k]=m[k]??(k==='id'?'home':[]);
 data.land=m.land;setLand(m.land||data.id,data.look);
 npcs.splice(0,npcs.length,...data.npcs.map(n=>({...n,kind:'npc',dx:1,dy:1})));
 motion=new Motion(data.map);atlas=createAtlas(data);fx.map=data.map;
 renderer?.dispose();
 renderer=createRenderer($('world'),data.map,npcs,
  [...new Map(data.spawns.filter(([kind,,,elite])=>kind!=='boss'&&!elite).map(([,x,y])=>[x+','+y,{x,y}])).values()],data);
}
showMap(home);
setTimeout(()=>preloadMonsters(mapLooks()),400);
const token=()=>crypto.randomUUID().replaceAll('-','');
const txt=(id,t)=>{if($(id).textContent!==String(t))$(id).textContent=t};
const on=(id,fn)=>$(id).onclick=fn;
const storage={
 get(k){try{return localStorage.getItem('mage.'+k)}catch{return null}},
 set(k,v){try{localStorage.setItem('mage.'+k,v)}catch{toast('Back up your save code in the save panel')}}
};
// Fetch the clothes she wore last, or those of a new hero, while the lobby is open.
{let worn=Object.fromEntries(data.starterWorn.map(k=>[data.items[k].slot,k]));try{worn=JSON.parse(storage.get('solo')).state.players[0][1].gear}catch{}preloadMage(worn)}
let state={preview:true,time:0,players:[{kind:'mage',x:data.spawn.x,y:data.spawn.y,hp:90,maxHp:90,id:'demo',name:'',dx:1,dy:0}],pets:[],monsters:[],events:[],drops:[]};
let me=null,target=null,key=storage.get('code')||token(),session=token();
const load=()=>Math.round(me.weight/carryOf(data,me)*100),laden=()=>me.weight>=ladenAt(data,me);
const outbox=new Outbox();
let timer,working=false,live=false,lastEvent=0,toastTimer,repeatAttack=false,save=false,exit=false;
let stickPointer=null;
let mode='',aim=null,pointer=null,direction=null,holdUntil=0,lastStep=0,lastAttack=0,muted=storage.get('muted')==='1';
let latest=0,syncedAt=0;
let solo=null,nextSave=0,refreshedAt=0;
let lesson=null,feedback=null;
// The server clock keeps running between snapshots.
const serverTime=()=>state.time+Math.min(1000,performance.now()-syncedAt);
const dialog=$('window');
const squad=()=>state.pets.filter(a=>a.owner===me?.id);
const pet=()=>squad()[0];
const blocked=(k,on,time)=>castBlock(data,me,k,on,time,150,state.pets);
// What hides under the water cannot be chosen.
const mob=id=>state.monsters.find(a=>a.id===id&&!a.hidden);
const ally=id=>state.players.find(a=>a.id===id)||state.pets.find(a=>a.id===id);
const digits='1234567890-=',potionKeys={q:'red',r:'blue',f:'green'};
let service=null,pending=null;
const titles={attack:'Staff Strike · Space',lock:'Next target · Tab',pick:'Pick up · E',dodge:'Dodge · Shift · Leave the red mark at the last moment to strengthen your next spell',minimap:'Minimap',atlas:'World map · N',quest:'Quests · J',music:'Turn music off',save:'Save and settings',sound:'Mute',mute:'Sound on',bag:'Bag · B',pet:'Summons'};
let omenLessons=Number(storage.get('omen')||0),grazes=Number(storage.get('graze')||0);
// A rare find (1) keeps its line against everyday news (0). A warning (2) goes over everything.
let toastRank=0;
function toast(t,rank=0){
 if(rank<toastRank)return;
 clearTimeout(toastTimer);toastRank=rank;txt('toast',t);$('toast').hidden=false;$('toast').classList.toggle('rare',rank===1);
 toastTimer=setTimeout(()=>{$('toast').hidden=true;toastRank=0},2200);
}
let ghostUntil=0,ghostX=0,ghostY=0,tapGen=0,pickReady=0;
let finger=false;
document.addEventListener('pointerdown',e=>{finger=e.pointerType==='touch';if(!finger)ghostUntil=0},{capture:true});
document.addEventListener('click',e=>{
 if(e.isTrusted&&e.detail>0&&performance.now()<ghostUntil&&Math.hypot(e.clientX-ghostX,e.clientY-ghostY)<36){
  ghostUntil=0;e.stopImmediatePropagation();e.preventDefault();
 }
},{capture:true});
// Hold or rest on a spell, an item or a button to read about it.
const tips=createTips({box:$('tip'),
 find:t=>{const b=t.closest?.('[data-tip],[data-k],button[title]');return b&&b!==attack&&!b.closest('#stick')?b:null},
 describe(b,title){
  const k=b.dataset.k,s=data.skills[k],item=data.items[k];
  // Nobody asks what a dodge is while something is about to strike.
  if(k==='dodge'&&finger&&state?.monsters.some(m=>distance(me,m)<=8))return [];
  if(b.dataset.tip)return b.dataset.tip.split('\n');
  if(s)return [s.name,facts(s,me||{},k),s.book&&me&&!me.spells.includes(k)?'Not learned yet. Its spellbook drops from '+carriers(data,'tome.'+k).join(', ')+'':s.level>(me?.level||1)?'Lv.'+s.level:'',s.desc].filter(Boolean);
  if(item)return [item.name,itemTitle(k).split(' · ').slice(1).join(' · '),item.desc].filter((t,i,a)=>t&&a.indexOf(t)===i);
  return title?title.split(' · '):[];
 }});
// A finger that read a note lifts without pressing anything, in the windows too.
document.addEventListener('pointerup',e=>{if(tips.ate(e.pointerId)){ghostUntil=performance.now()+700;ghostX=e.clientX;ghostY=e.clientY}},{capture:true});
function bindTap(b,fn){
 let id=null,gen=0;
 b.onpointerdown=e=>{
  if(e.pointerType!=='touch')return;
  if(id!==null&&gen===tapGen)return;
  id=e.pointerId;gen=tapGen;b.setPointerCapture?.(id);
 };
 b.onpointerup=e=>{
  if(e.pointerType!=='touch'||e.pointerId!==id)return;
  id=null;ghostUntil=performance.now()+700;ghostX=e.clientX;ghostY=e.clientY;
  if(gen!==tapGen||b.disabled||tips.ate(e.pointerId))return;
  const r=b.getBoundingClientRect();
  if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
   if(!muted)fx.unlock();
   fn(e);
  }
 };
 b.onpointercancel=e=>{if(e.pointerId===id){id=null;ghostUntil=performance.now()+700;ghostX=e.clientX;ghostY=e.clientY}};
 b.onlostpointercapture=e=>{if(e.pointerId===id)id=null};
 b.onclick=fn;
}
function slot(parent,k,fn,bind=''){
 const b=document.createElement('button');
 b.className='slot';b.dataset.k=k;
 const s=data.skills[k];
 b.title=titles[k]|| (s?s.name+' · '+s.mp+' MP':data.items[k]?.name||k);
 b.setAttribute('aria-label',b.title);
 b.innerHTML='<img alt=""><b></b><span></span>'+(bind?'<em>'+bind+'</em>':'');
 b.firstChild.src=icon(k);if(fn)bindTap(b,fn);$(parent).append(b);
 return b;
}
// A game site may ask for silence. It never changes what the player chose.
let hushed=false;
const store='store' in document.documentElement.dataset,tellSite=what=>document.dispatchEvent(new CustomEvent('mage:'+what));
document.addEventListener('mage:mute',e=>{hushed=!!e.detail;fx.mute(muted||hushed)});
function audio(){
 fx.mute(muted||hushed);
 audioBtn.firstChild.src=icon(muted?'mute':'sound');
 audioBtn.title=muted?'Sound on':'Mute';
 storage.set('muted',muted?'1':'0');
}
const audioBtn=slot('tools','sound',()=>{muted=!muted;audio()});
audio();
let tunes=storage.get('music')!=='0';
function music(){
 fx.music(tunes);
 musicBtn.firstChild.src=icon(tunes?'music':'musicoff');
 musicBtn.title=tunes?'Turn music off':'Turn music on';musicBtn.setAttribute('aria-label',musicBtn.title);
 storage.set('music',tunes?'1':'0');
}
const musicBtn=slot('tools','music',()=>{tunes=!tunes;music();toast(tunes?'Music is on':'Music is off')});
music();
document.addEventListener('click',()=>{if(!muted)fx.unlock()},{capture:true});
slot('tools','atlas',()=>panel('atlas'));
// Only the world on this device keeps the story.
const questBtn=slot('hud','quest',()=>panel('quest'));questBtn.id='quest';questBtn.classList.toggle('fresh',storage.get('oath')!=='1');questBtn.hidden=true;
on('map',()=>panel('atlas'));
slot('tools','book',()=>panel('skills')).title='Spells and skill bar · M';
slot('tools','shop',()=>visit(npcs.find(n=>n.role==='shop'))).title='Go to the shop';
slot('potions','red',()=>activate('red'),'Q');
slot('potions','blue',()=>activate('blue'),'R');
slot('tools','bag',()=>panel('bag'));
slot('tools','save',()=>panel('save'));
slot('tools','menu',()=>$('tools').classList.toggle('fold')).title='Hide toolbar';
const compactTools=matchMedia('(max-width: 680px), (max-height: 460px) and (max-width: 1000px) and (orientation: landscape)');
function fitTools(){ $('tools').classList.toggle('fold',compactTools.matches) }
fitTools();
compactTools.addEventListener('change',fitTools);
// A tool that opens something puts the list away again. The two for sound stay for another press.
for(const type of ['pointerup','click'])$('tools').addEventListener(type,e=>{const k=e.target.closest('.slot')?.dataset.k;if(k&&!['menu','sound','music'].includes(k)&&(type==='click'||e.pointerType==='touch'&&!tips.ate(e.pointerId)))fitTools()});
// The bar has three pages for each layout. What is on them is the player's choice.
let bar,quick=storage.get('quick')==='1';
// Without the guiding text there is more world to see. It is the player's choice and is remembered.
let quiet=storage.get('quiet')!=='0';
const chosen=()=>storage.get('quiet')!==null;
// What a click on a monster does. The staff, until the player picks a spell in the book.
let strike=storage.get('strike');
const striker=()=>data.skills[strike]&&['enemy','ground'].includes(data.skills[strike].aim)&&knows(me,data.skills[strike],strike)?strike:'attack';
const setStrike=k=>{strike=k;storage.set('strike',k);toast('Tapping a monster now casts “'+data.skills[k].name+'”');shortcuts()};
const setQuiet=v=>{quiet=v;storage.set('quiet',v?'1':'0');$('hud').classList.toggle('quiet',v);document.body.classList.toggle('terse',v);$('journal').scrollTop=1e6;if(me)update()};
$('hud').classList.toggle('quiet',quiet);document.body.classList.toggle('terse',quiet);
function shortcuts(){
 const layout=mobile.matches?'touch':'wide';
 if(bar?.layout!==layout)bar=new Bar(data,layout,storage.get('bar.'+layout));
 $('spells').replaceChildren();
 bar.slots.forEach((k,i)=>{
  if(!k){
   const b=document.createElement('button');b.className='slot vacant';b.title='Empty · tap to add a spell or item';
   b.setAttribute('aria-label',b.title);bindTap(b,()=>panel('skills'));$('spells').append(b);return;
  }
  const b=slot('spells',k,()=>press(k,true),digits[i]);
  if(data.skills[k])b.dataset.aim=data.skills[k].aim;
  b.classList.toggle('strike',!!me&&k===striker());
  // Right click arranges the bar. A long press tells what the spell does.
  b.oncontextmenu=e=>{e.preventDefault();if(finger)return;ui.held=k;panel('skills')};
 });
 const turn=document.createElement('button');turn.id='turn';turn.title='Switch skill bar · [ ]';
 turn.setAttribute('aria-label','Switch skill bar, now page '+(bar.page+1)+'');
 for(let i=0;i<PAGES;i++)turn.append(Object.assign(document.createElement('i'),{className:i===bar.page?'on':''}));
 turn.append(Object.assign(document.createElement('b'),{textContent:bar.page+1}));
 bindTap(turn,()=>flipBar(1));$('spells').append(turn);
 if(me)update();
}
function flipBar(step){bar.turn(step);shortcuts()}
const ui={tab:'all',held:''};
$('spells').addEventListener('wheel',e=>{if(e.deltaY)flipBar(Math.sign(e.deltaY))},{passive:true});
const selfHeal=slot('combat','heal',()=>activate('heal',me.id));
selfHeal.classList.add('self');selfHeal.title='Self · heal yourself';
const pick=slot('combat','pick',()=>{if(performance.now()>=pickReady)send({type:'pick'})},'E');
slot('combat','lock',()=>pickOut(),'⇥');
// Out of the red light at once. It answers to the first touch, not to the lifting finger.
const dodgeBtn=slot('combat','dodge',null,'⇧');
dodgeBtn.onpointerdown=e=>{e.preventDefault();dodge()};
let stepBack=0;
function dodge(){
 if(!me||!solo||me.cd.dodge>serverTime())return;
 send({type:'dodge',dx:direction?.[0]||0,dy:direction?.[1]||0});
 // Whoever is attacking by itself does not run straight back into it.
 // The broken spell no longer holds her feet either.
 stepBack=performance.now()+700;queued=null;holdUntil=0;
}
const attack=slot('combat','attack',null,'␣');
attack.onpointerdown=e=>{attack.setPointerCapture(e.pointerId);repeatAttack='touch';smite();lastAttack=performance.now()};
attack.onpointerup=attack.onpointercancel=attack.onlostpointercapture=()=>{if(repeatAttack==='touch')repeatAttack=false};
const summon=slot('petbar','summon',()=>activate('summon'),'C');
const petMenu=document.createElement('button');
petMenu.title='Change squad order';
bindTap(petMenu,()=>pet()?cyclePet():panel('pet'));
// A portrait takes a healing spell, calls the one who is missing, or opens the squad.
const strip=new Strip($('squad'),data,icon,k=>{
 const g=squad().find(g=>g.breed===k);
 if(aimAlly(g))return;
 if(g)return panel('pet');
 send({type:'cast',skill:'summon',breed:k});
});
$('petbar').append(petMenu);
on('level',()=>{if(!aimAlly(me))flip('sheet')});
on('aimCancel',()=>stopAim());
on('close',()=>dialog.close());
// A plain file host has no shared world and no cloud saves.
const cloud=!('static' in document.documentElement.dataset);
let carry=false,fresh=false;
function updateJoin(){
 const local=$('playMode').value==='solo',raw=local&&storage.get('solo');
 // Someone with a cloud character should land on that character, not on an empty form.
 carry=cloud&&local&&!raw&&!fresh&&!!storage.get('code')&&!!storage.get('name');
 let existing=local&&!carry?'':storage.get('name');
 if(raw)try{existing=JSON.parse(raw).state.players[0][1].name}catch{}
 $('name').value=existing||(store?'Mage':'');
 $('name').readOnly=!!existing;
 $('fresh').hidden=!carry;
 txt('restore',!cloud?'Use a backup code':local?'Use a save or backup code':'Use a save code');
 txt('enter',carry?'Keep my character':existing?'Continue':local?'Start game':'Enter online world');
}
$('playMode').value='solo';
$('playMode').onchange=()=>{txt('notice','');updateJoin()};
on('fresh',()=>{fresh=true;txt('notice','');updateJoin();$('name').focus()});
updateJoin();
on('restore',()=>{
 $('code').hidden=!$('code').hidden;
 const load=!$('code').hidden;
 $('playMode').disabled=load;$('fresh').hidden=true;txt('notice','');
 $('code').value='';
 const copy=$('playMode').value==='solo';
 $('code').placeholder=!cloud?'Paste your backup code':!copy?'Paste your 32-character save code':storage.get('code')?'Leave empty to use your saved code':'Paste a save or backup code';
 $('name').hidden=load;
 document.querySelector('label').hidden=load;
 $('name').required=!load;
 if(load)txt('restore','Back');
 if(load){txt('enter',copy?'Copy to this device':'Load save');$('code').focus()}else updateJoin();
});
$('join').onsubmit=e=>{
 e.preventDefault();if(working)return;
 const restore=!$('code').hidden;
 if($('playMode').value==='solo')return startSolo(restore||carry);
 if(restore&&!/^[a-f0-9]{32}$/.test($('code').value.trim()))return txt('notice','Enter the 32-character save code');
 if(restore)key=$('code').value.trim();else key=storage.get('code')||token();
 $('enter').disabled=true;txt('notice','Connecting…');fx.unlock();
 session=token();outbox.reset();lastEvent=0;
 sync('join',restore);
};
$('enter').disabled=false;
async function startSolo(restore){
 const name=$('name').value.trim().replace(/[^\p{L}\p{N}_-]/gu,'').slice(0,10);
 if(!restore&&!name)return txt('notice','Enter a character name');
 working=true;$('enter').disabled=true;$('restore').disabled=true;$('playMode').disabled=true;
 txt('notice','Loading your world…');fx.unlock();
 try{
  const {World,useMap}=await import('./world.js');
  let hero;
  if(restore){
   const code=$('code').value.trim()||storage.get('code');
   if(isBackup(code||''))hero=unpackHero(code);
   else if(!cloud)throw Error('Paste the whole backup code. It starts with MAGE1.');
   else{
    if(!/^[a-f0-9]{32}$/.test(code))throw Error('Enter a 32-character save code or a whole backup code');
    const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({op:'copy',key:code,session,seq:1}),signal:AbortSignal.timeout(6000)}).catch(()=>{throw Error('Could not reach the cloud. Check your connection or use a backup code')});
    const out=await res.json().catch(()=>({}));
    if(!res.ok||!out.hero)throw Error(out.error||'Could not copy the cloud save');
    hero=out.hero;
   }
  }
  const raw=hero&&storage.get('solo');
  if(raw){
   let old='Unreadable character';
   try{const p=JSON.parse(raw).state.players[0][1];old='“'+p.name+'” Lv.'+p.level}catch{}
   if(!confirm('On this device, '+old+' will be replaced by “'+hero.name+'”. This cannot be undone. To keep it, cancel and copy a backup code in the game first.\n\nReplace it?'))return txt('notice','');
   storage.set('soloBackup','');
  }
  // She wakes on the map where she fell asleep. A new or restored hero starts at home.
  let sleep='home';
  if(!hero)try{sleep=JSON.parse(storage.get('solo')).state.place||'home'}catch{}
  const ground=await readMap(data.maps.some(m=>m.id===sleep)?sleep:'home');
  useMap(ground);
  const game=new Solo(World,localStorage,name,hero,!!raw);
  if(data.id!==ground.id)showMap(ground);
  worlds=World;
  const view=game.snapshot();
  // She must not appear in someone else's body. A slow network waits four seconds at most.
  await Promise.race([preloadMage(view.state.players[0].gear),new Promise(r=>setTimeout(r,4000))]);
  view.saved=game.save();
  solo=game;questBtn.hidden=false;nextSave=performance.now()+5000;
  applyState(view,'join',[]);
  // Leave the lobby ready for the next start in case the game stops.
  $('code').hidden=true;$('name').hidden=document.querySelector('label').hidden=false;$('name').required=true;
  navigator.storage?.persist?.().catch(()=>{});
 }catch(err){
  solo=null;live=false;txt('notice',err.name==='Error'?err.message:'Could not read or save the world. Check your browser\'s storage');
 }finally{
  working=false;$('enter').disabled=false;$('restore').disabled=false;$('playMode').disabled=!$('code').hidden;
 }
}
// Leave for another map: close the curtain, read the map, step through, open it again.
let worlds=null,crossing=false;
async function cross(){
 const to=solo.world.leaving?.to,game=solo,info=data.maps.find(m=>m.id===to);
 crossing=true;resetInput();dialog.close();
 $('journey').hidden=false;txt('journeyName',info.name);txt('journeyNote',info.note);
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),shown=wait(700);
 try{
  const ground=await readMap(to);
  await shown;
  if(solo!==game||!live)return;
  game.travel(worlds,ground);showMap(ground);
  target=null;hunt.clear();
  applyState(game.snapshot(),'join',[]);
  preloadMonsters(mapLooks());
  saveSolo();
  // The ground is painted behind the curtain. A slow device gets three seconds at most.
  for(let i=0;i<30&&(i<3||terrain.missing);i++)await wait(100);
 }catch(err){
  console.warn(err);if(game.world.leaving)game.world.leaving=null;
  toast(err.message||'Could not travel');
 }finally{
  crossing=false;$('journey').hidden=true;
 }
}
function saveSolo(manual=false){
 if(!solo||!live)return;
 nextSave=performance.now()+5000;
 try{
  latest=solo.save();
  if(manual)toast('Your character is saved on this device');
  return true;
 }catch(err){toast(err.name==='Error'?err.message:'Could not save. Check your storage space');return false}
}
window.addEventListener('pagehide',()=>saveSolo());
// Only the newest tab may play. An older one could no longer save its progress.
window.addEventListener('storage',e=>{if(solo&&live&&e.key==='mage.solo'){solo=null;stop('Already playing in another tab')}});
function stop(t){
 live=false;clearTimeout(timer);outbox.reset();save=exit=false;resetInput();me=null;target=null;
 dialog.close();$('hud').hidden=true;$('lobby').hidden=false;tellSite('stop');
 $('enter').disabled=false;updateJoin();txt('notice',t);
}
function send(c){
 if(!live||crossing)return;
 if(c.type==='move'){motion.go(c);if(!pending||pending.x!==c.x||pending.y!==c.y)pending=null}
 if(['stop','cast','teleport','travel'].includes(c.type)){motion.clear();pending=null}
 if(solo){solo.command(c);return}
 outbox.push(c);
 wakeSync();
}
// Sync scheduling: preempt idle polls for input and explicit saves, never a retry.
function wakeSync(){
 if(solo){
  const leaving=exit;save=exit=false;
  if(saveSolo(true)&&leaving){live=false;location.reload()}
  return;
 }
 if(live&&!working&&!outbox.sent){clearTimeout(timer);timer=setTimeout(sync,0)}
}
dialog.addEventListener('close',()=>{if(save||exit)wakeSync()});
async function sync(op='play',recover=false){
 if(solo)return;
 if(working||(!live&&op!=='join'&&!outbox.sent))return;
 working=true;clearTimeout(timer);
 if(op!=='join'){if(exit)op='leave';else if(save)op='save'}
 const packet=outbox.take({op,session,key,name:recover?'Mage':$('name').value||'Mage',recover});
 const {commands}=packet;op=packet.op;
 let delay=direction||motion.goal?40:125;
 try{
  const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(packet),signal:AbortSignal.timeout(6000)});
  const out=await res.json();
  if(res.status>=500)throw Error(out.error);
  outbox.answered();
  // The answer to an earlier leave may have been lost.
  if(op==='leave'&&(res.ok||res.status===401)){stop('Saved and left the game');location.reload();return}
  if(!res.ok){
    // Dropped after a long silence. Join again and return to the same place,
    // without replaying keys pressed before the connection was lost.
    if(res.status===401&&me&&op!=='join'){live=false;outbox.queue=[];timer=setTimeout(()=>sync('join'),100);return}
    return stop(out.error||'Could not connect');
  }
  if(op==='save'){save=false;toast('Character saved')}
  applyState(out,op,commands);
 }catch(err){
   console.warn(err);
   const now=performance.now();delay=outbox.failed(now);
   // Give up a first login quickly, but keep an adventure going for two minutes.
   if(op==='join'&&now-outbox.since>(me?120000:8000))return stop('Could not enter the world. Please try again');
   if(outbox.failures===3)toast('The connection is weak. Reconnecting');
 }finally{
   working=false;
   if(outbox.sent)timer=setTimeout(sync,delay);
   else if(live)timer=setTimeout(sync,outbox.queue.length||save||exit?10:delay);
 }
}
function applyState(out,op,commands){
 const before=me;
  state=out.state;syncedAt=performance.now();me=state.players.find(p=>p.id===out.id);
  latest=out.saved;
  // Carried somewhere else, by death or a scroll: whatever was being aimed at is gone.
  if(before&&(before.warp||0)!==(me.warp||0)){stopAim();hunt.clear()}
  const read=before?.spells&&me.spells.filter(k=>!before.spells.includes(k));
  if(read?.length){for(const layout of ['wide','touch']){const b=bar.layout===layout?bar:new Bar(data,layout,storage.get('bar.'+layout));read.forEach(k=>b.learn(k));storage.set('bar.'+layout,String(b))}shortcuts()}
  const wound=state.events.find(e=>e.id>lastEvent&&e.type==='hurt'&&e.target===me.id);
  if(wound)motion.impact=performance.now()+(wound.arrow?290:wound.source===me.id?0:130);
  motion.sync(me,[...state.players,...state.monsters,...state.pets],solo?state.time:syncedAt,op==='join');
  if(commands.some(c=>c.type==='stop')&&!direction&&me.x===motion.pos.x&&me.y===motion.pos.y)motion.release=null;
  if(pending&&distance(me,pending)<=1){service=pending;pending=null;send({type:'stop',arrived:true});panel('shop')}
  if(op==='join'){
    shortcuts();
    // Event numbers start over when the world comes back from a checkpoint.
    lastEvent=Math.max(0,...state.events.map(e=>e.id));
    live=true;
    if(!solo){storage.set('code',key);storage.set('name',me.name)}
    $('name').value=me.name;
    if($('hud').hidden){
      $('hud').hidden=false;$('lobby').hidden=true;tellSite('play');
      log('Welcome to the home island. Tap villagers to trade, and leave by the down-right road to train.');
      log('Tap a monster to walk up and attack. Press M to choose the spell that taps use.');
      log('Press B for your bag, then Gear to change staff and armor. Press I for your stats.');
    }else toast('Connected again');
  }
  const events=state.events.filter(e=>e.id>lastEvent);
  for(const e of events){
   if(e.type==='loot'&&e.rare){const text=(e.rare>1?'Rare gear!':'Rare drop!')+data.items[e.item].name;if(!dialog.open)toast(text,1);log(text)}
   // The first few times someone stands on a marked place, words explain the red light.
   if(e.type==='omen'&&omenLessons<4&&distance(me,e)<=2){omenLessons++;storage.set('omen',omenLessons);toast('The ground glows red. Leave before it fills!',2)}
   if(e.type==='ambush'&&e.target===me.id)toast('Something is in the water!',2);
   if(e.type==='speak'&&distance(me,e)<=16){
    speech(e);log(e.name+': '+e.text);
    const need=e.part==='meet'&&lacks(data,me,e.sworn);
    // The quest button says that something is missing, and tells what when it is pressed.
    if(need){ui.oath=e.sworn;questBtn.classList.add('need')}
   }
   if(e.type==='keepsake'&&e.target===me.id){
    const text='Keepsake found · '+e.text;toast(text,1);log(text);ui.oath=e.sworn;questBtn.classList.add('fresh');
   }
   if(e.type==='graze'&&e.source===me.id&&grazes<3){grazes++;storage.set('graze',grazes);toast('Close call! Your next spell is stronger')}
   if(e.type==='rival'&&e.target===me.id){const text='Rival "'+e.name+'" −'+e.value+' gold';toast(text,2);log(text)}
   if(e.type==='revenge'&&e.source===me.id){const text='Rival defeated: "'+e.name+'". Won back '+e.value+' gold';toast(text,1);log(text)}
   if(e.type==='triumph'&&e.source===me.id)log(e.value?'Trial passed. Open now: difficulty '+e.value:'Trial passed');
   if(e.type==='warning'&&distance(me,e)<=6)toast('The Lord gathers power! Leave the red area',2);
   if(e.source===me.id&&['msg','capture','unlock'].includes(e.type)){
    if(!dialog.open)toast(e.text);log(e.text);
    if(dialog.open&&['shop','bag'].includes(mode))txt('heading',e.text);
   }
   if(e.source===me.id&&['attack','fire','ice','light','turn','siphon','root','chain','drain','heal','kill'].includes(e.type))
    log(e.type==='kill'?'Defeat enemies to gain experience':(data.skills[e.type]?.name||'Mana drawn')+' '+e.value);
   if(e.type==='hurt'&&e.target===me.id)log('Took '+e.value+' damage');
   const learned=e.type==='level'&&e.target===me.id&&Object.values(data.skills).find(s=>s.level===e.value&&!s.book);
   if(learned){toast('Lv. '+e.value+' Learned “'+learned.name+'”. See your Spell Notes',1);log('New spell learned: “'+learned.name+'”.'+learned.desc)}
   else if(e.type==='level'&&e.target===me.id)toast('Level up! Lv. '+me.level+
    (state.schools?.length&&[10,15,20,25,30].includes(me.level)?' Open Spell Notes to see the schools':''));
   lastEvent=Math.max(lastEvent,e.id);
  }
  fx.push(events,me.id);
  // The local world ticks 20 times a second. Quiet ticks share an interface refresh.
  if(solo&&op!=='join'&&!events.length&&state.time-refreshedAt<100)return;
  refreshedAt=state.time;
  update(op==='join'?null:before,events);
}
// Coming back to the page or regaining signal should not wait for the timer.
function hurry(){if(!document.hidden&&!working&&(live||outbox.sent)){clearTimeout(timer);sync()}}
window.addEventListener('online',hurry);
document.addEventListener('visibilitychange',hurry);
// Farther than this an enemy is off the screen.
const VIEW=13;
function lock(range=9,quiet=false){
 const list=state.monsters.filter(m=>m.kind!=='slime'&&!m.hidden&&distance(me,m)<=range&&(!quiet||sight(data.map,me,m)))
  .sort((a,b)=>distance(me,a)-distance(me,b)||a.id.localeCompare(b.id));
 target=list[(list.findIndex(m=>m.id===target)+1)%list.length]?.id;
 if(!target&&!quiet)toast('No enemy nearby to target');update();
}
// The one that was locked by hand stays the target of the staff.
let picked='';
function pickOut(){lock();picked=target}
// The staff finds the nearest enemy by itself. One press locks it, walks up to it and strikes
// until it falls. Held down, it goes on to the next one.
function smite(held=false){
 if(!me||held&&hunt.on)return;
 if(aim)stopAim();
 const foe=target===picked&&mob(target)||nearestFoe(9)||nearestFoe(9,true);
 if(!foe){if(!held)toast('No enemies nearby');return}
 target=foe.id;
 if(direction){
  // The player is steering: strike only what is in reach.
  if(blocked('attack',foe,serverTime())===null){holdUntil=performance.now()+castHold(data.skills.attack,hasty(me,state.time));castOn('attack',foe.id)}
 }else if(hunt.id!==foe.id||hunt.skill!=='attack'||!hunt.repeat)chase(foe.id,'attack',true);
 update();
}
// Someone by id, or a place on the ground.
const who=on=>on&&typeof on==='object'?on:mob(on)||ally(on);
// A spell from the bar or the book. It asks for a target first: the pointer turns into a
// sight, and the next click on the world casts. Keys go straight to the enemy already chosen.
function press(k,clicked=false){
 if(!me)return;
 const s=data.skills[k];
 if(!s){if(!me.items[k])return toast('You have no '+data.items[k].name);return activate(k)}
 if(me.level<levelOf(s))return toast('Lv.'+s.level+' is needed to cast '+s.name);
 if(!knows(me,s,k))return toast('Not learned yet: '+s.name+'. Its spellbook drops from '+carriers(data,'tome.'+k).join(', ')+'');
 if(k==='attack')return smite();
 if(s.aim==='self')return activate(k);
 if(aim?.k===k){
  // The same button again: the obvious target.
  const near=mob(target)||nearestFoe(s.range+(s.area||0));
  if(s.aim==='ground'&&!near)return toast('No enemies nearby. Tap the ground');
  stopAim();
  return s.aim==='ally'?activate(k,me.id):s.aim==='ground'?aimed(k,{x:near.x,y:near.y}):activate(k);
 }
 stopAim();
 const alone=!pet()&&state.players.length===1;
 if(s.aim==='enemy'&&mob(target)&&(quick||!clicked))return activate(k);
 if(s.aim==='ally'&&(alone||quick))return activate(k,ally(target)?target:me.id);
 if(s.aim==='ground'&&quick&&mob(target))return aimed(k,{x:mob(target).x,y:mob(target).y});
 if(me.mp<castCost(me,k,s.mp))return toast('Not enough mana');
 if(s.aim!=='ally'&&inVillage())return toast(SAFE);
 startAim({k,kind:s.aim,range:s.range,area:s.area,color:hue[k]||hue[kin[k]]||hue.light},s.name,
  {enemy:'Tap an enemy to attack',ally:'Tap yourself, a summon or a companion',ground:'Tap where to cast'}[s.aim],
  s.aim==='ally'?'Press again: cast on yourself':'Press again: '+(mob(target)?'current target':'nearest enemy'));
}
const nearestFoe=(range,slimes=false)=>nearestOf(me,state.monsters.filter(m=>(slimes||m.kind!=='slime')&&!m.hidden&&distance(me,m)<=range&&sight(data.map,me,m)),target);
const isFoe=a=>!!a.maxHp&&!a.hidden&&!a.owner&&a.kind!=='mage'&&a.kind!=='npc',isAlly=a=>a.kind==='mage'||!!a.owner;
const cursors={};
function sightCursor(kind,color){
 const art=kind==='ally'?'<circle cx="20" cy="20" r="12"/><path d="M20 14V26M14 20H26"/>':
  kind==='ground'?'<path d="M20 11 38 20 20 29 2 20Z"/><path d="M20 16V24M14 20H26"/>':
  '<circle cx="20" cy="20" r="11"/><path d="M20 2V13M20 27V38M2 20H13M27 20H38"/>';
 const draw=(w,c)=>'<g fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round">'+art+'</g>';
 return cursors[kind+color]??='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40">'+
  draw(5,'#08060a')+draw(2.4,color)+'<circle cx="20" cy="20" r="1.8" fill="#fff"/></svg>')+'") 20 20,crosshair';
}
function startAim(next,name,what,again=''){
 aim={...next,valid:next.kind==='enemy'?isFoe:next.kind==='ally'?a=>isAlly(a):null};
 hunt.clear();
 $('aimIcon').hidden=!aim.k;if(aim.k)$('aimIcon').src=icon(aim.k);
 txt('aimText',name+' '+what);txt('aimAgain',again);
 $('hud').classList.toggle('finger',finger);$('aim').hidden=false;$('world').style.cursor=sightCursor(aim.kind,aim.color);
 update();
}
function stopAim(){
 if(!aim)return;
 aim=null;$('aim').hidden=true;$('world').style.cursor='';if(me)update();
}
// The portrait and the guard's buttons count as targets for a healing or protecting spell.
function aimAlly(a){
 if(aim?.kind!=='ally'||!a)return false;
 const {k}=aim;stopAim();aimed(k,a.id);return true;
}
// Follow the pointer. The camera moves too, so this runs on every frame.
function track(){
 aim.id='';aim.at=null;aim.ok='yes';
 if(!pointer)return;
 const hit=renderer.pick(pointer.x,pointer.y,aim.kind==='ground'?0:pointer.touch?44:26,
  aim.kind==='ground'?a=>aim.k&&isFoe(a):aim.valid);
 if(aim.kind==='ground'){
  aim.at={x:hit.x,y:hit.y};
  if((data.map[hit.y]?.[hit.x]??'#')==='#')aim.ok='no';
  else if(aim.k&&castBlock(data,{...me,cd:{},casting:null},aim.k,aim.at,0,150,state.pets)===FAR)aim.ok='far';
 }else aim.id=hit.id||'';
}
// The click that ends the aiming.
function fire(){
 track();
 const {k,kind,id,at,ok}=aim;
 if(kind==='ground'){
  if(ok==='no')return toast('You cannot cast there');
  stopAim();
  return k?aimed(k,at):send({type:'pet',mode:'stay',...at});
 }
 // A miss keeps the sight up, so nobody walks into the enemy by accident.
 if(!id)return toast(kind==='ally'?'Tap yourself, a summon or a companion':'Tap an enemy');
 stopAim();aimed(k,id);
}
// Cast on what was chosen. Out of reach means walking there, and a cooldown means waiting for it.
function aimed(k,on){
 if(mob(on))target=on;
 const reason=blocked(k,who(on),serverTime());
 if(reason===''&&!direction)return chase(on,k);
 activate(k,on);
}
// A press during another cast is not lost: it comes next, before the fight goes on.
let queued=null;
function flush(ms){
 // The world may still be busy with the last spell, so ask until it has begun.
 if(me.casting?.skill===queued.k||ms>queued.until||!who(queued.on)&&typeof queued.on!=='object'){queued=null;return}
 const reason=blocked(queued.k,who(queued.on),serverTime());
 if(reason==='')return;
 if(reason===null)return castOn(queued.k,queued.on);
 queued=null;if(reason!==FAR&&reason!==SAFE)toast(reason);
}
// Held keys repeat quietly. An explicit press explains why nothing happened.
function activate(k,on=target,repeat=false){
 if(!me)return;
 const skill=data.skills[k];
 if(!skill)return send({type:'use',item:k});
 if(k==='summon'&&!absent(data,me,state.pets).length)return panel('pet');
 if(skill.aim==='self')on=me.id;
 else if(skill.aim==='ally')on=ally(on)?.id||me.id;
 else if(skill.aim!=='ground'&&!mob(on)){
  lock(repeat?skill.range:9,repeat);on=target;
  if(!on)return;
 }
 const reason=blocked(k,who(on),serverTime());
 if(reason!==null){
  // Too far away: walk there first, unless the player is steering.
  if((reason===FAR||reason===SAFE)&&who(on)!==me&&!repeat&&!direction){chase(on,k);return}
  if(!repeat&&reason)toast(reason);
  else if(!repeat&&(me.casting||hunt.on)&&(me.cd[k]||0)<=serverTime()+1200)queued={k,on,until:performance.now()+2500};
  else if(!repeat&&mob(on)&&me.cd[k]>serverTime())feedback={target:on,text:'Cooling down',until:state.time+500};
  return;
 }
 holdUntil=performance.now()+castHold(skill,hasty(me,state.time));
 // During a fight the next blow may already be on its way, so keep asking until this one has begun.
 if(hunt.on&&!repeat&&k!=='attack'){queued={k,on,until:performance.now()+2500};return flush(performance.now())}
 castOn(k,on);
}
const castOn=(k,on)=>send(typeof on==='object'?{type:'cast',skill:k,x:on.x,y:on.y}:{type:'cast',skill:k,target:on});
function chase(id,k,again=false){
 queued=null;
 hunt.start(id,k,again,performance.now());pursue(performance.now());
}
const marked=()=>[...state.zones,...state.fields.filter(f=>f.foe)].some(z=>distance(me,z)<=z.r+2)||state.monsters.some(m=>m.slam>state.time&&distance(me,m)<=5);
function pursue(ms){
 const foe=who(hunt.id);
 let k=hunt.skill,reason=foe&&blocked(k,foe,serverTime());
 // The staff carries on when the mana is gone, when the spell cannot harm this one,
 // and while a long cooldown runs with the enemy right beside her.
 if(foe&&hunt.repeat&&k!=='attack'&&(reason&&reason!==FAR&&reason!==SAFE||
   reason===''&&!me.casting&&me.cd[k]>serverTime()+700&&distance(me,foe)<=1)){
  k='attack';reason=blocked(k,foe,serverTime());
 }
 // After a dodge she waits for the marked ground to clear before she walks up again.
 if(reason===FAR&&!direction&&ms<stepBack+4000&&marked())return;
 const next=direction?'stop':hunt.step(me,foe,reason,ms);
 if(next==='stop'){
  if(foe&&!direction)toast(reason&&reason!==FAR&&reason!==SAFE?reason:mob(hunt.id)?'Cannot reach this enemy':'Cannot walk there');
  hunt.clear();
 }else if(next==='move')send({type:'move',x:foe.x,y:foe.y});
 else if(next==='cast'){
  castOn(k,data.skills[k].aim==='ground'?{x:foe.x,y:foe.y}:hunt.id);
  if(!hunt.repeat)hunt.clear();
 }
}
function order(m){
 if(m==='attack'&&!mob(target))lock();
 send({type:'pet',mode:m,target});
}
function cyclePet(){order(({follow:'stay',stay:'attack',attack:'follow'})[pet().mode])}
const inVillage=()=>data.map[me.y]?.[me.x]==='s';
function combatFeedback(before,events){
 if(!before){feedback=null;lesson=null;return}
 const practiced=practice(lesson,me,mob(target),events,state.time);
 if(practiced?.done&&!lesson?.done)log('Practice done · '+(me.level===2?'Step back':'Follow up with Star Bolt'));
 lesson=practiced;
 for(const e of events){
  if(e.source!==me.id||!['attack','fire','ice','light','turn','siphon','root','chain','miss'].includes(e.type))continue;
  const label=e.type==='miss'?e.text:data.skills[e.type].name+' −'+e.value;
  feedback={target:e.target,text:label,until:state.time+850};
  if(e.type==='miss')log(label);
 }
 if(me.kills>before.kills&&me.xp>before.xp){
  const gained=me.xp-before.xp;
  const kill=events.find(e=>e.type==='kill'&&(e.source===me.id||squad().some(g=>g.id===e.source)));
  const loot=kill&&events.filter(e=>e.type==='loot'&&e.source===kill.target);
  const item=loot?.find(e=>e.item!=='gold')??loot?.[0];
  const text='Experience +'+gained+(item?' Dropped '+data.items[item.item].name+' ×'+item.value:'');
  log(text);feedback={text,until:state.time+1800};
 }
}
// The state of the rift nearby: where it is, and how the fight goes.
let riftKey='';
bindTap($('rift'),()=>state.trial?panel('trial'):tips.open($('rift')));
bindTap($('stakeTake'),()=>send({type:'stake'}));
bindTap($('stakeMore'),()=>send({type:'stake',more:true}));
let asked=0;
// The same sign counts the enemies of a trial. After each round the gifts open by themselves.
function trialSign(t){
 const total=data.rules.trial.rounds;
 $('rift').hidden=false;riftKey='';
 txt('riftName','Trial '+Math.max(1,t.round)+'/'+total);txt('riftInfo',t.phase==='fight'?'Left: '+t.left:t.phase==='pick'?'Choose':t.phase==='won'?'Passed':'');
 $('rift').dataset.tip='Trial\n'+(t.phase==='fight'?'Enemies left: '+t.left+'':'The next round is coming');
 $('rift').style.setProperty('--v',100*t.round/total+'%');
 const call=t.phase+t.round;
 if(['pick','won'].includes(t.phase)&&asked!==call&&!dialog.open){asked=call;panel('trial')}
}
function riftPanel(){
 const r=state.rift,on=!!r&&!r.offer&&(r.open||distance(me,r)<=40);
 $('stake').hidden=!r?.offer;
 if(r?.offer){txt('stakeLeft',Math.max(0,Math.ceil((r.until-state.time)/1000)));txt('stakeMore','Hold again Reward ×'+2**r.round)}
 if(state.trial)return trialSign(state.trial);
 asked=0;
 $('rift').hidden=!on;
 if(!on){riftKey='';return}
 const left=Math.max(0,Math.ceil((r.until-state.time)/1000)),next=r.goals.find(n=>r.kills<n);
 // Only a sign and a number. Holding a finger on it tells the rest.
 txt('riftName',r.open?left+' s':arrow(me,r)+' '+distance(me,r));
 txt('riftInfo',r.open?r.kills+(next?'/'+next:' ★'):'');
 const head=r.open?'Rift '+left+' s':'Rift nearby',more=(r.open?'Defeated '+r.kills+(next?' / '+next+' Reward tier '+r.goals.filter(n=>r.kills>=n).length+'':' Highest reward'):pathway(me,r)+' '+distance(me,r)+' tiles. Touch it and hold for 60 s');
 // What was read before the rift opened is no longer true.
 if(tips.shown===$('rift')&&!$('rift').dataset.tip?.startsWith(head.slice(0,2)))tips.hide();
 $('rift').dataset.tip=head+'\n'+more;
 const bar=r.open?r.kills/r.goals.at(-1):0;
 if(riftKey!==String(bar)){riftKey=String(bar);$('rift').style.setProperty('--v',Math.min(100,bar*100)+'%')}
}
// Leave text alone when it stays the same. The browser then has nothing to lay out.
function put(el,text){text=String(text);if(el.textContent!==text)el.textContent=text}
function update(before,events){
 if(!me)return;
 if(events)combatFeedback(before,events);
 const t=state.time;
 if(target&&(!mob(target)&&!ally(target)||mob(target)&&distance(me,mob(target))>VIEW))target=null;
 for(const [id,k,max] of [['health','hp','maxHp'],['mana','mp','maxMp']]){
  $(id).style.setProperty('--v',100*me[k]/me[max]+'%');txt(id,k.toUpperCase()+' '+me[k]+' / '+me[max]);
 }
 txt('level',me.level);
 const percent=Math.min(100,Math.max(0,100*(me.xp-me.xpFloor)/Math.max(1,me.xpNext-me.xpFloor)));
 txt('weight','AC '+me.ac+' Load '+load()+'%');
 txt('virtue','Food '+Math.floor(me.food)+'% Renown '+me.lawful);
 txt('expLabel','Exp '+percent.toFixed(4)+'%');
 $('xp').style.width=percent+'%';
 const safe=inVillage();
 txt('buffs',(me.title?'Experience +25% ':'')+[me.doll,me.form].filter(Boolean).map(k=>data.collections[k].name+' ').join('')+(laden()&&!safe?'Too heavy: no mana ':'')+(me.wardUntil>t&&!safe?'✚ Reconnect shield ':'')+(me.warm&&!safe?'♨ Fireside mana ':'')+(me.rallyUntil>t?'⚑ War Horn '+Math.ceil((me.rallyUntil-t)/1000)+' ':'')+(me.aegisUntil>t?'◈ Shield '+Math.ceil((me.aegisUntil-t)/1000)+' ':'')+(me.poisonUntil>t?'☠ Poison ':'')+(me.greenUntil>t?'✦ Swift ':'')+(me.blueUntil>t?'✧ Mana ':''));
 const land=landOf(me.x,me.y),storm=land==='frost'&&state.storm>t?state.storm-t:0;
 const sign=data.places.filter(p=>p.level&&distance(p,me)<=9).sort((a,b)=>distance(a,me)-distance(b,me))[0],level=sign?.level||LANDS[land].level?.join('–');
 txt('place',(sign&&!safe?sign.name:LANDS[land].name)+' '+(safe?land==='village'?'Safety Zone':'Camp · safe':storm?'Blizzard '+Math.ceil(storm/1000)+' s'+(me.warm?' · warm by the fire':''):level?'Lv. '+level:'Hunting ground')+(solo?'':' '+state.players.length+'/5'));
 if(state.trial)$('place').textContent='Hall of Trials';
 if(me.tier>1)$('place').textContent+=' Difficulty '+me.tier;
 $('hud').classList.toggle('keen',me.keenUntil>t);
 dodgeBtn.hidden=!solo;
 $('place').classList.toggle('storm',!!storm&&!me.warm&&!safe);
 riftPanel(land);
 fx.scene({...sceneOf({land,storm:!!storm,
  foe:Math.min(...state.monsters.filter(m=>(m.kind==='boss'||m.elite)&&(m.hp<m.maxHp||m.kind==='boss'&&distance(me,m)<=7)).map(m=>distance(me,m)),Infinity),
  rift:state.rift?.open?distance(me,state.rift):Infinity,camp:Math.min(...data.fires.map(f=>distance(me,f)))}),
  x:(motion.pos.x-motion.pos.y)*48,y:(motion.pos.x+motion.pos.y)*24});
 $('place').classList.toggle('safe',safe);
 drawSheets();
 if(dialog.open&&mode==='shop'&&service){
  if(distance(me,service)>1)dialog.close();
  else if(bagKey!==inventoryKey())trade();
 }
 const focus=mob(target)||ally(target);
 $('enemy').hidden=!focus||!!aim;$('enemy').classList.toggle('friend',!!focus&&!mob(target));
 if(focus){
  const hit=feedback?.target===target&&feedback.until>t?feedback.text:'';
  const chasing=hunt.id===target?blocked(hunt.skill,focus,t)===FAR?'Chasing':'Attacking':'';
  const detail=[hit||chasing,combatLabel(data,me,focus,state)].filter(Boolean).join(' · ');
  const note=mob(target)&&!quiet?(data.elites[focus.elite]||data.monsters[focus.kind])?.note:'';
  txt('enemy',(mob(target)?'':'Your side ')+focus.name+(solo&&mob(target)&&lacks(data,me,swornOf(focus))?' · far stronger':'')+' '+focus.hp+' / '+focus.maxHp+(detail&&!quiet?'\n'+detail:'')+(note?'\n'+note:''));
 }
 $('level').dataset.school=me.level>=30&&me.core&&state.schools?.includes(me.school)?me.school:'';
 if(dialog.open&&mode==='skills'&&bookKey!==bookState())showSkills();
 if(dialog.open&&mode==='academy'&&academyKey!==schoolKey())showAcademy(previewSchool);
 const mates=squad(),modes=new Set(mates.map(g=>g.mode));
 put(petMenu,!mates.length?'Squad':modes.size>1?'Each':orders[mates[0].mode]);
 put(summon.querySelector('span'),mates.length+'/'+me.slots);
 strip.update(me,state.pets,bindTap,aim?.kind==='ally');
 if(dialog.open&&mode==='pet'&&squadSeen!==squadKey(me,state.pets))showSquad();
 $('potions').firstChild.classList.toggle('want',me.hp<me.maxHp*.4&&!!me.items.red);
 // Loot comes in by itself. The button is for what did not fit in the bag.
 const hidePick=!state.drops.some(d=>d.expires<118500&&distance(d,me)<=data.rules.pickup&&sight(data.map,me,d));
 if(pick.hidden&&!hidePick)pickReady=performance.now()+250;
 pick.hidden=hidePick;
 for(const b of document.querySelectorAll('.slot')){
  const k=b.dataset.k;
  if(data.items[k]&&b.parentElement.id!=='tools')put(b.querySelector('span'),me.items[k]||0);
  if(!k)continue;
  const left=(me.cd[data.items[k]?'drink':k]||0)-t,s=data.skills[k],cover=b.querySelector('b');
  put(cover,left>0?(left/1000).toFixed(1):'');
  if(left>0)cover.style.setProperty('--left',Math.min(1,left/(s?.cd||(k==='dodge'?2500:2000))).toFixed(3));
  if(b.parentElement.id==='spells'){
   b.classList.toggle('shut',!!s&&!knows(me,s,k));
   b.classList.toggle('dry',s?me.mp<castCost(me,k,s.mp):!me.items[k]);
   b.classList.toggle('aiming',aim?.k===k);
  }
 }
 const skipLesson=dialog.open||state.monsters.some(m=>m.slam>t&&distance(me,m)<=6)||
   ([2,3].includes(me.level)&&storage.get('skipLesson.'+me.id)==='1');
 const reward=feedback&&!feedback.target&&feedback.until>t?feedback.text:'';
 const next=fieldHint(data,me,mob(target),state,lesson,skipLesson);
 // A new player keeps one line that says where to go.
 $('hud').classList.toggle('novice',!chosen()&&me.level<3);
 txt('hint',aim?'':pending?'Heading to '+pending.title:reward||next);
 $('hint').classList.toggle('reward',!!reward);
 remind();
 if(mode==='bag'&&dialog.open){
  if(bagKey!==inventoryKey())bag();
  if($('reign')&&state.castle)txt('reign','The Lord strikes back in '+Math.ceil((state.castle.until-t)/1000)+' s');
 }
 const spot=me.x+','+me.y;
 if(!$('map').hidden&&(spot!==mapSpot||performance.now()-mapAt>=250)){mapSpot=spot;mapAt=performance.now();mapDraw()}
}
// Safari may clear site data after a week away, and the code is the only way back.
let remindLater=false;
const playedSince=performance.now();
async function copyCode(){
 const code=solo?solo.backup():key;
 try{await navigator.clipboard.writeText(code)}catch{prompt(solo?'Copy your backup code':'Copy your save code',code)}
 // A cloud code stays valid. A local backup is a copy and goes out of date.
 if(solo)storage.set('soloBackup',me.level);else storage.set('backup','1');
 $('backup').hidden=true;
}
function remind(){
 const due=!remindLater&&(solo?me.level>=5+Number(storage.get('soloBackup')||0):
  storage.get('backup')!=='1'&&(me.level>=2||performance.now()-playedSince>300000));
 const calm=!state.monsters.some(m=>distance(me,m)<=6);
 // Once shown it stays until answered, so it cannot vanish under a finger.
 if(due&&calm&&!dialog.open){txt('backupCopy',solo?'Copy backup code':'Copy save code');$('backup').hidden=false}
}
on('backupCopy',async()=>{await copyCode();toast(solo?'Backup code copied. Paste it somewhere safe':'Save code copied. Paste it somewhere safe')});
on('backupLater',()=>{remindLater=true;$('backup').hidden=true});
let mapSpot='',mapAt=0;
function mapDraw(){if(me)atlas.small($('mini'),me,state,npcs)}
function log(line){
 const journal=$('journal');
 const entry=document.createElement('div');entry.textContent=line;journal.append(entry);
 while(journal.children.length>32)journal.firstChild.remove();
 journal.scrollTop=journal.scrollHeight;
}
// The picture of the whole world, in a window.
function worldMap(){
 const c=el('canvas','');c.className='worldMap';c.setAttribute('aria-label','World map');
 atlas.large(c,me,state);
}
const stoneNear=()=>data.stones.find(s=>distance(me,s)<=2);
const asService=s=>({...s,role:'teleport',title:'Waystone',name:'Waystone · '+s.name});
function visit(n){
 if(!n||!me)return;
 if(distance(me,n)>1){
   pending=n;send({type:'move',x:n.x,y:n.y});toast('Heading to '+n.title);
 }else{service=n;panel('shop')}
}
const inventoryKey=()=>JSON.stringify([me.gear,me.items,me.bank,me.bonus,me.gold,me.collection,me.doll,me.form,me.seals,state.castle,me.stored,me.tier,me.tierMax]);
let shoppingGear=false;
function trade(){
 bagKey=inventoryKey();content.replaceChildren();
 const role=service.role;
 el('div',service.name+' Gold '+me.gold+' Load '+load()+'%');
 const row=(k,name)=>{
   const line=el('div','');line.className='item';
   el('img','',line).src=icon(k);el('span',name,line);return line;
 };
 if(role==='shop'){
  const nav=el('nav','');
  for(const [label,gear] of [['Supplies and scrolls',false],['Weapons and armor',true]]){
   btn(label,()=>{shoppingGear=gear;trade();content.scrollTop=0},nav).classList.toggle('chosen',shoppingGear===gear);
  }
  for(const [k,price] of Object.entries(data.shop)){
   const item=data.items[k];
   if(!!item.slot!==shoppingGear)continue;
   const line=itemRow(k,item.name+' ×'+(me.items[k]||0),gearNote(k));
   btn('Buy '+price,()=>send({type:'buy',item:k}),line).disabled=me.gold<price;
   sale(k,price,line);
  }
  const extra=spare(data,me),worth=extra.reduce((n,[,many,price])=>n+many*price,0);
  if(extra.length){
   const all=btn('Sell all spares +'+worth+' gold',()=>{if(confirm('Sell all of these?\n'+extra.map(([k,n])=>data.items[k].name+' ×'+n).join(', ')))send({type:'sellspare'})});
   all.className='wide';content.insertBefore(all,nav.nextSibling);
   const note=el('small','Keeps one of each plain item. Sells books you know and contracts at five stars. Rare gear and potions stay.');content.insertBefore(note,all.nextSibling);
  }
  // Finds that no shop stocks still have a price.
  const finds=Object.keys(me.items).filter(k=>!data.shop[k]&&data.items[k].worth&&!!data.items[k].slot===shoppingGear);
  if(finds.length)el('h4','Sell loot');
  for(const k of finds)sale(k,data.items[k].worth,itemRow(k,itemTitle(k)+' ×'+me.items[k],gearNote(k)));
 }
 if(role==='teleport'){
  // The porter of the village sends people to every map. A waystone leads home, and that is free.
  const porter=service.id==='n_tp',go=data.maps.filter(m=>!m.hidden&&m.id!==data.id&&(porter||m.id==='home'));
  if(porter&&solo)tierPicker({me,data,ui,el,btn,icon,send:c=>{send(c);if(c.type==='trial')dialog.close()},refresh(){content.replaceChildren();trade()}});
  if(porter)el('p','Where to? One trip costs '+data.rules.stone+' gold. Returning to the village is free.');
  const left=[...new Set(state.drops.filter(d=>d.rare).map(d=>d.name))];
  if(left.length&&go.length)el('p','Still on the ground: '+left.join(', ')+'. It is lost when you leave this map.').className='warn';
  const lands=el('div','');lands.className='ports lands';
  for(const m of go){
   const b=btn(m.name,()=>{send({type:'travel',to:m.id});dialog.close()},lands),hard=m.level&&me.level<m.level[0];
   el('small',m.level?'Lv. '+m.level.join('–')+(hard?' Still dangerous for you':''):'Free',b);
   el('small',m.note,b).className='more';b.dataset.tip=m.name+'\n'+m.note;
   b.classList.toggle('hard',!!hard);
   b.disabled=!solo||m.id!=='home'&&me.gold<data.rules.stone;
  }
  if(!solo)el('p','Other maps are open in single player only.');
  el('h4','This map');
  el('p','Each trip costs '+data.rules.stone+' gold. Walk to a waystone to light it, then travel between lit ones.');
  const list=el('div','');list.className='ports';
  data.destinations.forEach((d,index)=>{
   const lit=!d.stone||me.stones.includes(d.stone);
   const b=btn(d.name+(lit?'':' Not lit'),()=>{send({type:'teleport',index});dialog.close()},list);
   el('small',d.level?'Lv. '+d.level:'Safe zone',b);
   b.disabled=!lit||me.gold<data.rules.stone||distance(me,d)<=3;
  });
  worldMap();
 }
 if(role==='storage')for(const k of new Set([...Object.keys(me.items),...Object.keys(me.bank)])){
  const line=row(k,data.items[k].name+' Bag '+(me.items[k]||0)+' / Storage '+(me.bank[k]||0));
  if(me.items[k])btn('Store',()=>send({type:'deposit',item:k}),line);
  if(me.bank[k])btn('Take out',()=>send({type:'withdraw',item:k}),line);
 }
 if(role==='smith'){
  el('p','Morro · A failed Starlit scroll still keeps the item and its level.');
  forge();
 }
}
function sale(k,price,line){
 const item=data.items[k];
 if(me.items[k]&&(me.items[k]>1||me.gear[item.slot]!==k&&!me.stored[k]))
  btn('Sell '+Math.max(1,Math.floor(price/2)),()=>{if(!item.rare||confirm('Sell one'+item.name+'?'))send({type:'sell',item:k})},line);
}
function flip(id){$(id).hidden=!$(id).hidden;drawSheets()}
let sheetKey='';
const bust=new Image();bust.alt='Portrait';
function drawSheets(){
 const root=$('sheet');
 if(!me||root.hidden)return;
 const key=[me.id,me.hp,me.mp,me.xp,me.weight,inventoryKey()].join('/');
 if(root.dataset.key===key)return;
 root.dataset.key=key;root.replaceChildren();
 const header=el('header',me.name+' Lv. '+me.level,root);
 btn('×',()=>flip('sheet'),header);
 const layout=el('div','',root);layout.className='attributes';
 // The same picture element stays, so that a change of numbers never makes it blink.
 const look=portraitOf(me.gear);
 if(bust.dataset.look!==look){bust.dataset.look=look;bust.src=look}
 el('figure','',layout).append(bust);
 const list=el('div','',layout);list.className='numbers';
 for(const [k,v] of Object.entries({'HP':me.hp+'/'+me.maxHp,'MP':me.mp+'/'+me.maxMp,'AC':me.ac,Weight:load()+'%',Str:8,Dex:10,Con:12,Int:me.gear.hat?17:16,Wis:14,Cha:me.cha,'Magic Level':Math.min(10,Math.ceil(me.level/4)),'Magic Bonus':Math.floor(((me.gear.hat?17:16)-10)/2),'Magic':me.sp,'Resistances':me.mr+'%'})){
  const line=el('div',k,list);el('b',v,line);
 }
 const gear=el('div','',layout);gear.className='gear';
 for(const [slot,label] of Object.entries(data.slots)){
  const k=me.gear[slot],b=btn('',()=>{gearFocus=slot;panel('bag','equipment')},gear);
  b.title=label+' · '+(k?itemTitle(k):'Nothing worn');
  if(k)el('img','',b).src=icon(k);
  el('small',k?itemTitle(k):label,b);
 }
 el('footer','EXP '+me.xp+' / '+me.xpNext+' Kills '+me.kills,root);
}
const content=$('content');
function el(tag,label,parent=content){const e=document.createElement(tag);e.textContent=label;parent.append(e);return e}
function btn(text,fn,parent){const b=el('button',text,parent);b.onclick=fn;return b}
let bagKey,gearFocus='';
let tab='items',selected='',scrollKey='';
const scrolls=['weaponScroll','armorScroll','blessedWeapon','blessedArmor'];
const statsText=o=>[o.cha&&'Charisma +'+o.cha,o.def&&'Defense +'+o.def,o.sp&&'Magic +'+o.sp,o.regen&&'Mana +'+o.regen,o.mr&&'Magic resistance +'+o.mr+'%'].filter(Boolean).join(' · ');
function itemTitle(k){
 const item=data.items[k],slot=item.slot;
 const plus=slot?(me.gear[slot]===k?me.bonus[slot]:me.stored[k]):0;
 return (plus?'+'+plus+' ':'')+item.name;
}
function recipe(k,scroll){
 const slot=data.items[k].slot,level=me.bonus[slot]||0;
 const safe=slot==='weapon'?6:4,blessed=scroll.startsWith('blessed');
 const rate=level<safe?100:Math.round((Math.max(.1,.55-(level-safe)*.12)+(blessed?.15:0))*100);
 const risk=blessed?'A failure keeps the item and its level':k==='mana'?'A failure returns it to +6':'A failure destroys the item';
 return {level,safe,rate,risk,text:level>=12?'Highest level':level<safe?(blessed?'Always works, 50% for two levels':'Always works'):'Chance '+rate+'% · '+risk};
}
function forge(){
 if(!scrollKey)scrollKey=scrolls.find(k=>me.items[k])||'weaponScroll';
 const tray=el('div','');tray.className='scrollTray';
 for(const [i,k] of scrolls.entries()){
   const b=btn('',()=>{scrollKey=k;if(mode==='shop')trade();else bag()},tray);
   b.classList.toggle('chosen',k===scrollKey);
   el('img','',b).src=icon(k);
   el('small',['Weapon scroll','Armor scroll','Starlit Weapon Scroll','Starlit Armor Scroll'][i]+' ×'+(me.items[k]||0),b);
 }
 const weapon=/weapon/i.test(scrollKey);
 el('small',(weapon?'Weapons are safe to +6':'Armor is safe to +4')+' Pick something you wear. Scrolls drop from monsters.');
 const targets=Object.values(me.gear).filter(k=>k&&(data.items[k].slot==='weapon')===weapon);
 if(!targets.length)el('p','Put on armor from your bag first.');
 for(const k of targets){
   const {level,safe,text}=recipe(k,scrollKey);
   const row=itemRow(k,itemTitle(k),text);
   btn('Enchant',()=>{
     if(level>=safe&&!confirm(itemTitle(k)+' · '+text+'. Use one scroll?'+data.items[scrollKey].name+'?'))return;
     send({type:'enhance',item:k,scroll:scrollKey});
   },row).disabled=!me.items[scrollKey]||level>=12;
 }
}
function itemRow(k,name,note){
 const row=el('div','');row.className='item';
 el('img','',row).src=icon(k);
 const label=el('span',name,row);el('small',note,label);
 return row;
}
function collection(){
 for(const slot of ['doll','form']){
   el('h4',slot==='form'?'Forms · one at a time':'Dolls · work alongside your summons');
   for(const [key,r] of Object.entries(data.collections)){
     if(r.slot!==slot)continue;
     const row=itemRow(key,r.name,r.desc);
     const owned=me.collection.includes(key),active=me[slot]===key;
     const b=btn(active?'Remove':owned?'Activate':r.price+' gold',()=>{
       if(!owned&&!confirm('Spend '+r.price+' gold to unlock and activate “'+r.name+'” for good?'))return;
       send({type:'collect',key});
     },row);
     b.classList.toggle('chosen',active);
     b.disabled=!owned&&me.gold<r.price;
   }
 }
 el('small','Kills in the wild may unlock one for good. The Black Iron Lord gives everyone who fights one they are missing.');
}
function conquest(){
 const c=state.castle;
 el('h4','Black Iron Keep '+(c?'Held by your side':'Ruled by the Lord'));
 el('p',c?'Lord of the keep '+c.names.join(', '):'Beat the Lord in the throne hall of the Black Iron Keep to take it');
 el('small','You are at ('+me.x+', '+me.y+') Captures '+me.captures+' Castle seals ×'+me.seals);
 if(c)el('small','',content).id='reign';
 el('h4','Five maps');
 for(const land of data.maps.filter(m=>!m.hidden)){
  const here=land.id===data.id;
  const row=el('div',(land.level?'Lv. '+land.level.join('–'):'Lv. 1–12')+' '+land.name+(here?' (you are here)':''));
  row.classList.toggle('chosen',here);
  el('small',here?data.places.filter(p=>p.level).map(p=>p.name+' '+p.level).join(', '):land.note);
 }
 el('h4','Bosses of this map');
 for(const [k,x,y,e] of data.spawns)if(e||k==='boss'){
  const b=data.elites[e]||data.monsters[k],own=Object.keys(data.hoard[e||k]).filter(i=>data.items[i]);
  itemRow(own[0],b.name+' ('+x+', '+y+') HP '+b.hp,own.map(i=>data.items[i].name).join(', '));
 }
 el('p','Bosses cannot be destroyed at once. When the ground turns red, leave within 1.8 seconds. The heavy blow is magic, so only magic resistance helps. Beat the Lord and everyone who fought holds the castle for 5 minutes and gets 250 gold, 800 experience and 1 castle seal. Holding it gives +25% experience.').className='more';
 el('h4','Castle seal trades Each costs '+data.siege.exchange+' ');
 for(const k of data.groups.royal){
   const item=data.items[k];
   btn('Trade',()=>{
    if(confirm('Use '+data.siege.exchange+' castle seals for '+item.name+'?'))send({type:'exchange',item:k});
   },itemRow(k,item.name,statsText(item))).disabled=me.seals<data.siege.exchange;
 }
}
function gearNote(k){
 const item=data.items[k];
 return [data.slots[item.slot],statsText(item),k==='mana'?'Melee draws mana':k==='power'?'Melee +4':k==='book'?'Study for +80 experience':'',item.teach||item.pact||item.rune?item.desc:''].filter(Boolean).join(' · ');
}
function dress(){
 const summary=el('div','AC '+me.ac+' Melee '+me.attack+' Magic '+me.sp+' Magic resistance '+me.mr+'% Mana '+(laden()&&!inVillage()?'Stopped (too heavy)':'+'+me.regen));
 summary.className='gearSummary';
 const slots=el('div','');slots.className='rack';
 for(const [slot,label] of Object.entries(data.slots)){
   const item=me.gear[slot];
   const cell=btn('',()=>{gearFocus=gearFocus===slot?'':slot;bag();content.scrollTop=0},slots);
   cell.dataset.slot=slot;
   cell.classList.toggle('chosen',gearFocus===slot);
   cell.title=item?itemTitle(item):label+' · Nothing worn';
   if(item)el('img','',cell).src=icon(item);
   else el('span','◇',cell);
   el('small',label+(me.bonus[slot]?' +'+me.bonus[slot]:''),cell);
 }
 const title=el('div',gearFocus?data.slots[gearFocus]+' · Tap the slot to clear the filter':'Gear in your bag',content);
 title.className='gearTitle';
 btn('To the gear shop',()=>{shoppingGear=true;dialog.close();visit(npcs.find(n=>n.role==='shop'))},title);
 const keys=Object.keys(me.items).filter(k=>data.items[k].slot&&(!gearFocus||data.items[k].slot===gearFocus));
 const bankGear=Object.keys(me.bank).filter(k=>data.items[k].slot&&(!gearFocus||data.items[k].slot===gearFocus));
 if(bankGear.length){
   const line=el('div','Storage holds '+bankGear.length+' pieces of gear');line.className='gearTitle';
   btn('Go and get them',()=>{dialog.close();visit(npcs.find(n=>n.role==='storage'))},line);
 }
 if(!keys.length&&!bankGear.length)el('small','No gear for this slot yet. Buy it from Linda or hunt for it.');
 for(const k of keys.sort((a,b)=>Number(Object.values(me.gear).includes(a))-Number(Object.values(me.gear).includes(b)))){
   const slot=data.items[k].slot,worn=me.gear[slot]===k;
   const row=itemRow(k,itemTitle(k),gearNote(k));
   if(worn)row.classList.add('worn');
   if(worn&&slot==='weapon')el('b','In use',row);
   else btn(worn?'Take off':me.gear[slot]?'Change':'Put on',()=>send({type:worn?'unequip':'use',item:k}),row)
     .setAttribute('aria-label',(worn?'Take off':'Wear')+data.items[k].name);
 }
}
function bag(){
 bagKey=inventoryKey();
 content.replaceChildren();
 const nav=el('nav','');
 for(const [key,label] of Object.entries({items:'Bag',equipment:'Gear',forge:'Enchant',collection:'Dolls and forms',castle:'Siege'})){
   btn(label,()=>{tab=key;gearFocus='';bag();content.scrollTop=0},nav).classList.toggle('chosen',key===tab);
 }
 el('small','Gold '+me.gold+' Load '+me.weight+' / '+carryOf(data,me)+' '+load()+'% Castle seals '+me.seals);
 if(tab==='equipment')return dress();
 if(tab==='forge')return forge();
 if(tab==='collection')return collection();
 if(tab==='castle')return conquest();
 const keys=Object.keys(me.items).sort((a,b)=>Number(!!data.items[b].slot)-Number(!!data.items[a].slot));
 if(!me.items[selected])selected=keys.find(k=>data.items[k].slot&&!Object.values(me.gear).includes(k))||keys[0];
 const k=selected,item=data.items[k],n=me.items[k],equipped=me.gear[item.slot]===k;
 const note=[equipped?'Worn':'',gearNote(k),'Weight '+item.weight].filter(Boolean).join(' · ');
 const row=itemRow(k,itemTitle(k),note);
 if(equipped&&item.slot!=='weapon')btn('Take off',()=>send({type:'unequip',item:k}),row);
 if(!equipped)btn(scrolls.includes(k)?'Enchant':item.slot?'Wear':item.teach?'Study':item.pact?'Make pact':'Use',()=>{
    if(scrolls.includes(k)){scrollKey=k;tab='forge';bag();return}
    send({type:'use',item:k});
 },row);
 if(n>1||!equipped&&k!=='mana'&&!me.stored[k])btn('Drop',()=>{if(confirm('Drop one'+item.name+'?'))send({type:'discard',item:k})},row);
 const grid=el('div','');grid.className='inventory';
 for(const id of keys){
   const b=btn('',()=>{selected=id;bag()},grid);
   b.title=itemTitle(id);b.setAttribute('aria-label',b.title);
   if(id===k)b.className='chosen';
   if(data.items[id].rare)b.classList.add('rare');
   el('img','',b).src=icon(id);
   if(Object.values(me.gear).includes(id))el('em','E',b);
   if(me.items[id]>1)el('b',me.items[id],b);
 }
 for(let i=keys.length;i<32;i++)el('div','',grid);
}
let previewSchool='ice',academyKey='';
const schoolKey=()=>[me.level,me.school,me.core,me.schoolBlock,state.schools,state.iceRefund].join('/');
function showAcademy(k){
 previewSchool=k;academyKey=schoolKey();content.replaceChildren();
 academy({me,schools:state.schools??[],iceRefund:state.iceRefund,preview:k,refresh:showAcademy,el,btn,storage,
  choose(school,core){
   const question=school?'Choose this school?':'Reset your school for free?';
   if(!confirm(question+' Running cooldowns stay.'))return;
   send({type:'school',school,core});dialog.close();
  }
 });
}
let bookKey='';
const bookState=()=>me.level+me.spells.join()+striker()+inventoryKey()+me.runes+JSON.stringify(me.sockets);
function showSkills(){
 const at=content.scrollTop;bookKey=bookState();content.replaceChildren();
 const changed=()=>{storage.set('bar.'+bar.layout,String(bar));shortcuts();showSkills()};
 spellbook({me,data,bar,ui,direct:quick,el,btn,icon,root:content,refresh:showSkills,changed,
  cast(k){dialog.close();press(k,true)},
  school(){panel('academy')},rune(k,r){send({type:'rune',skill:k,rune:r})},
  strike:{now:striker(),set(k){setStrike(k);showSkills()}},carriers:k=>carriers(data,k),
  mode(){quick=!quick;storage.set('quick',quick?'1':'0');showSkills()}
 });
 content.scrollTop=at;
}
let squadSeen='';
function showSquad(){
 const at=content.scrollTop;squadSeen=squadKey(me,state.pets);content.replaceChildren();
 company({me,pets:state.pets,data,el,btn,icon,act:{
  call(){dialog.close();activate('summon')},
  order(m){order(m);if(m==='dismiss')dialog.close()},
  post(){dialog.close();startAim({kind:'ground',color:hue.summon},'Summons','Tap where they should hold')},
  choose(breed){send({type:'squad',breed})},
  aid(k,g){aimed(k,g.id)}
 }});
 content.scrollTop=at;
}
function showQuest(){
 const at=content.scrollTop;content.replaceChildren();
 const nav=el('nav','');
 for(const [k,label] of [['oath','Quests'],['guide','Field guide']])btn(label,()=>{ui.pages=k;content.scrollTop=0;showQuest()},nav).classList.toggle('chosen',(ui.pages||'oath')===k);
 (ui.pages==='guide'?guidePanel:sagaPanel)({me,data,ui,el,btn,icon,root:content,refresh:showQuest});if(at)content.scrollTop=at;
}
// What a leader says stands on the screen like a line in a film.
let speechTimer=0;
function speech(e){
 const box=$('speech');box.firstChild.textContent=e.name;box.lastChild.textContent=e.text;box.hidden=false;
 clearTimeout(speechTimer);speechTimer=setTimeout(()=>{box.hidden=true},e.part==='fall'?6500:4500);
}
function panel(which,firstTab='items'){
 resetInput();mode=which;content.scrollTop=0;content.replaceChildren();
 txt('heading',({shop:service?.title,stats:'Your mage',bag:'Your bag',pet:'Summons',save:'Save and settings',academy:'Element schools',atlas:'World map',quest:data.saga.title,trial:state.trial?.phase==='pick'?'Choose a boon':'Trial',skills:'Spells and skill bar'})[which]);
 $('window').dataset.mode=which;
 if(which==='skills')showSkills();
 if(which==='academy')showAcademy(me.school||'ice');
 if(which==='shop')trade();
 if(which==='trial')trialPanel({me,trial:state.trial,data,el,btn,icon,send,close:()=>dialog.close()});
 if(which==='quest'){questBtn.classList.remove('fresh','need');storage.set('oath',1);showQuest()}
 if(which==='atlas'){
  worldMap();
  const s=stoneNear();
  if(s)btn('Use the waystone',()=>{service=asService(s);panel('shop')}).className='gold';
  else el('p','Blue diamonds are lit waystones, gray ones are not. Red dots are bosses. Walk to a waystone and tap it to travel.');
 }
 fx.page();
 if(which==='bag'){tab=firstTab;scrollKey='';bag()}
 if(which==='pet'){
  showSquad();
 }
 if(which==='save'){
  el('p',me.name+' Lv.'+me.level+' Gold '+me.gold);
  el('small',(solo?'Saved on this device ':'Saved in the cloud ')+new Date(latest).toLocaleTimeString(document.documentElement.lang)+' · The game goes on while this is open');
  btn('Save now',()=>{save=true;dialog.close()});
  btn('Save and leave',()=>{exit=true;dialog.close()});
  if(solo){
   el('p','Your progress is only on this device and is lost if you clear browser data. A backup code brings your character to a new phone, as it was when you copied it.');
   btn('Copy backup code',async()=>{await copyCode();txt('heading','Backup code copied')});
  }
  else{
   el('p','Use the save code on the title screen of another device. Do not share it with anyone.');
   btn('Copy save code',async()=>{await copyCode();txt('heading','Save code copied')});
  }
  if(!store)btn('Share the game',async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname);txt('heading','Link copied')}catch{prompt('Link to the game',location.origin+location.pathname)}});
  if(window.mageLanguages){el('p','Language');window.mageLanguages(el('select','')).setAttribute('aria-label','Language')}
  el('p','Volume');
  const vol=el('input','');vol.type='range';vol.min=0;vol.max=100;vol.value=storage.get('volume')||'65';
  vol.oninput=()=>{fx.volume(+vol.value/100);storage.set('volume',vol.value)};
  btn('Graphics: '+powerModes[power],()=>{
   const modes=Object.keys(powerModes);
   setPower(modes[(modes.indexOf(power)+1)%modes.length]);panel('save');
  });
  btn('Music: '+(tunes?'On':'Off'),()=>{tunes=!tunes;music();panel('save')});
  btn('Tips: '+(quiet?'Off':'On'),()=>{setQuiet(!quiet);panel('save')});
  btn(fx.reduced?'Vibration on':'Reduce motion',()=>{fx.reduced=!fx.reduced;storage.set('reduce',fx.reduced?'1':'0');panel('save')});
  el('small','Number keys or F1–F12 use the skill bar, [ ] change page, M spells, N world map. Q / R / F drink red, blue and swift dew. C summon, V squad orders, E pick up, Tab next target, Space Staff Strike, H tips.').className='more';
  el('small','After choosing a spell, the pointer becomes a sight: click an enemy, a friend or the ground. Right-click or Esc cancels. Press the same spell again to aim by itself.').className='more';
  el('small','On a phone, tap a spell, then its target. Hold the staff button to strike. Tap a summon\'s portrait to open the squad, or the text beside it to change orders.').className='more';
  // One of the sound packs asks to be named, together with its licence and that it was changed.
  const credit=el('details','');credit.className='credits';credit.innerHTML='<summary>Credits</summary>Some spell sounds: <a href="https://opengameart.org/content/jc-sounds-fantasy-sfx-pack-vol-1" target="_blank" rel="noopener">Fantasy SFX Pack Vol 1</a> by JC Sounds, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, edited and mixed.'
 }
 if(!dialog.open)dialog.showModal();
}
fx.volume(Number(storage.get('volume')||65)/100);
fx.reduced=storage.get('reduce')==='1'||matchMedia('(prefers-reduced-motion: reduce)').matches;
const powerModes={auto:'Auto',high:'Smooth',low:'Save battery'};
let power;
function setPower(mode){
 power=Object.hasOwn(powerModes,mode)?mode:'auto';
 storage.set('power',power);fx.lowPower=power==='low';
}
setPower(storage.get('power'));
let tap=null;
const follow=e=>pointer={x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'};
$('world').onpointerdown=e=>{follow(e);tap={x:e.clientX,y:e.clientY,id:e.pointerId,touch:e.pointerType==='touch'}};
$('world').oncontextmenu=e=>e.preventDefault();
// The mouse shows what can be attacked or talked to.
let hoverAt=0;
$('world').onpointermove=e=>{
 if(e.pointerType==='mouse'||tap?.id===e.pointerId)follow(e);
 if(aim)return;
 if(e.pointerType!=='mouse'||!live||e.timeStamp-hoverAt<70)return;
 hoverAt=e.timeStamp;
 const {id}=renderer.pick(e.clientX,e.clientY,6);
 const look=mob(id)?'crosshair':npcs.some(n=>n.id===id)?'pointer':'';
 if($('world').style.cursor!==look)$('world').style.cursor=look;
};
$('world').onpointerup=e=>{
 // The window this press opens must not feel the same finger.
 if(e.pointerType==='touch'){ghostUntil=performance.now()+700;ghostX=e.clientX;ghostY=e.clientY}
 if(aim&&live&&tap?.id===e.pointerId){
  // A finger may slide to the right spot before it lets go.
  follow(e);tap=null;
  if(e.button===2)stopAim();else fire();
  if(e.pointerType==='touch')pointer=null;
  return;
 }
 if(!live||tap?.id!==e.pointerId||Math.hypot(tap.x-e.clientX,tap.y-e.clientY)>9)return;
 const {id,x,y}=renderer.pick(e.clientX,e.clientY,tap.touch?20:6);
 if(id){const n=npcs.find(a=>a.id===id);if(n)return visit(n);
  // A click on an enemy walks into reach and attacks until it falls.
  target=id;
  if(!mob(id))hunt.clear();
  else if(hunt.id!==id||hunt.skill!==striker()||!hunt.repeat)chase(id,striker(),true);
  update();
  return;
 }
 hunt.clear();
 const s=data.stones.find(s=>distance(s,{x,y})<=1);
 if(s)return visit(asService(s));
 if(!direction&&data.map[y]?.[x]&&data.map[y][x]!=='#')send({type:'move',x,y});
};
$('world').onpointercancel=e=>{if(tap?.id===e.pointerId)tap=pointer=null};
const dirs=[[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1]];
const held=new Set();
function steer(x,y){
 const next=x||y?dirs[(Math.round(Math.atan2(y,x)*4/Math.PI)+8)%8]:null;
 if(next!==direction){
  motion.clear();hunt.clear();pending=null;holdUntil=0;lastStep=performance.now();
  if(live)send(next?{type:'step',dx:next[0],dy:next[1]}:{type:'stop'});
  if(live&&!next)motion.stop(direction,lastStep);
 }
 direction=next;
}
function resetInput(){
 tapGen++;hunt.clear();queued=null;stopAim();
 if(live&&(direction||motion.goal))send({type:'stop'});motion.clear();held.clear();stickPointer=null;direction=null;repeatAttack=false;tap=null;$('stick').firstElementChild.style.transform='';
}
function keys(){
 const k=(a,b)=>Number(held.has(a)||held.has(b));
 steer(k('d','arrowright')-k('a','arrowleft'),k('s','arrowdown')-k('w','arrowup'));
}
function useSlot(i){const k=bar.slots[i];if(k)press(k)}
window.onkeydown=e=>{
 if(!live||dialog.open||e.ctrlKey||e.altKey||e.metaKey)return;
 const k=e.key.toLowerCase();
 if(['tab',' '].includes(k))e.preventDefault();
 if(/^f([1-9]|1[0-2])$/.test(k)){e.preventDefault();if(!e.repeat)useSlot(Number(k.slice(1))-1);return}
 if(['a','s','d','w','arrowup','arrowleft','arrowdown','arrowright'].includes(k)){
  e.preventDefault();if(!held.has(k)){held.add(k);keys()}return;
 }
 if(e.repeat)return;
 if(digits.includes(k))return useSlot(digits.indexOf(k));
 if(potionKeys[k])return activate(potionKeys[k]);
 if(k==='['||k===']')return flipBar(k===']'?1:-1);
 if(k===' '){repeatAttack='key';smite();lastAttack=performance.now()}
 if(k==='escape'){if(aim)return stopAim();target=null;hunt.clear();update()}
 if(k==='tab')pickOut();
 if(k==='h'){setQuiet(!quiet);toast(quiet?'Tips are off. Press H to turn them on':'Tips are on')}
 if(k==='c')activate('summon');if(k==='v')panel('pet');
 if(k==='e')send({type:'pick'});
 if(k==='shift')dodge();
 if(k==='g'){panel('bag');tab='castle';bag()}
 if(k==='b')panel('bag');if(k==='i')flip('sheet');if(k==='m')panel('skills');if(k==='n')panel('atlas');if(k==='j'&&solo)panel('quest');
};
window.onkeyup=e=>{if(held.delete(e.key.toLowerCase()))keys();if(e.key===' '&&repeatAttack==='key')repeatAttack=false};
const stick=$('stick');
function drag(e){
 if(e.pointerId!==stickPointer||!stick.hasPointerCapture(e.pointerId))return;
 const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 const d=Math.hypot(x,y),z=Math.min(1,35/d);
 stick.firstElementChild.style.transform='translate('+x*z+'px,'+y*z+'px)';
 if(d<9){steer(0,0);return}
 if(direction){
   const angle=dirs.indexOf(direction)*Math.PI/4;
   if((x*Math.cos(angle)+y*Math.sin(angle))/d>Math.cos(Math.PI/6))return;
 }
 steer(x,y);
}
stick.onpointerdown=e=>{
 if(stickPointer!==null)return;
 stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);drag(e);
};
stick.onpointermove=drag;
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
 if(e.pointerId!==stickPointer)return;
 stickPointer=null;steer(0,0);stick.firstElementChild.style.transform='';
};
window.onblur=resetInput;
document.addEventListener('visibilitychange',()=>{
 if(solo)solo.last=undefined;
 if(document.hidden){resetInput();saveSolo()}
});
matchMedia('(orientation:portrait)').addEventListener('change',()=>{if(stickPointer!==null)resetInput()});
let lastFrame=0;
const mobile=matchMedia('(pointer:coarse), (max-width:1000px)');
shortcuts();mobile.addEventListener('change',shortcuts);
let samples=[],sampleAt=0,slow=0;
function frame(ms){
 requestAnimationFrame(frame);
 if(document.hidden||((!live||fx.lowPower)&&ms-lastFrame<32))return;
 if(mobile.matches&&live&&power==='auto'&&!fx.lowPower){
  if(lastFrame&&ms-lastFrame<250)samples.push(ms-lastFrame);
  if(ms-sampleAt>3000&&samples.length>30){
   samples.sort((a,b)=>a-b);
   slow=samples[Math.floor(samples.length*.95)]>23?slow+1:0;
   if(slow>=2)fx.lowPower=true;
   samples=[];sampleAt=ms;
  }
 }
 lastFrame=ms;
 if(live&&!dialog.open){
  if(direction&&ms>holdUntil&&ms-lastStep>220){send({type:'step',dx:direction[0],dy:direction[1]});lastStep=ms}
  if(queued)flush(ms);
  if(hunt.on&&!queued&&ms>stepBack)pursue(ms);
  if(repeatAttack&&ms>stepBack&&ms-lastAttack>450){smite(true);lastAttack=ms}
 }
 let localTime;
 if(live&&solo)try{
  if(crossing)solo.last=ms;
  else{
   localTime=solo.advance(ms,()=>applyState(solo.snapshot(),'play',[]));
   if(solo?.world.leaving)cross();
  }
  localTime??=solo.world.time+solo.elapsed;
  if(ms>=nextSave)saveSolo();
 }catch(err){
  // Keep the last good save instead of freezing or storing a broken world.
  console.error(err);solo=null;stop('Something went wrong. The game stopped at your last save');
 }
 const visual=live?motion.frame(ms,ms>holdUntil?direction:null,hasty(me,state.time),localTime):null;
 if(aim&&live)track();
 renderer.draw(state,me,target,ms,fx,visual,live?aim:null);
 $('veil').classList.toggle('on',terrain.missing>0);
}
requestAnimationFrame(frame);
