import {createTips} from './tips.js';
import {sagaPanel} from './saga.js';
import {guidePanel} from './guide.js';
import {tierPicker,trialPanel} from './ordeal.js';
import {castCost} from './runes.js';
import {createRenderer} from './render.js';
import {createFX} from './juice.js';
import {Motion} from './motion.js';
import {Solo,isBackup,unpackHero} from './solo.js';
import {icon} from './icons.js';
import {Outbox} from './outbox.js';
import {fieldHint,practice} from './quest.js';
import {academy,combatLabel} from './academy.js';
import {terrain} from './land.js';
import {preloadMonsters} from './monster-atlas.js';
import {portraitOf,preloadMage} from './mage-atlas.js';
import {FAR,SAFE,castBlock,castHold,distance,hasty,sight} from './intent.js';
import {Hunt,nearestOf} from './hunt.js';
import {Bar,PAGES,facts,knows,levelOf,spellbook} from './skillbar.js';
import {absent,carryOf,ladenAt,lacks,spare,swornOf} from './squad.js';
import {Strip,carriers,company,orders,squadKey} from './company.js';
import {hue,kin} from './spells.js';
import {createAtlas,arrow,pathway} from './atlas.js';
import {LANDS,landOf,setLand,stormy,STORM} from './lands.js';
import {sceneOf} from './score.js';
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
 if(!res?.ok)throw Error('地圖讀取失敗，請檢查網路');
 return res.json().catch(()=>{throw Error('地圖讀取失敗，請檢查網路')});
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
 set(k,v){try{localStorage.setItem('mage.'+k,v)}catch{toast('請在存檔面板備份存檔碼')}}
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
const titles={attack:'敲杖 · 空白鍵',lock:'切換目標 · Tab',pick:'拾取 · E',dodge:'閃避 · Shift · 紅框填滿前最後一刻躲開，下一發法術更強',minimap:'小地圖',atlas:'世界地圖 · N',quest:'任務 · J',music:'關閉背景音樂',save:'存檔與設定',sound:'靜音',mute:'開啟音效',bag:'背包 · B',pet:'召喚隊伍'};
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
  if(s)return [s.name,facts(s,me||{},k),s.book&&me&&!me.spells.includes(k)?'還沒學會。法術書由 '+carriers(data,'tome.'+k).join('、')+' 掉落':s.level>(me?.level||1)?'Lv.'+s.level:'',s.desc].filter(Boolean);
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
 audioBtn.title=muted?'開啟音效':'靜音';
 storage.set('muted',muted?'1':'0');
}
const audioBtn=slot('tools','sound',()=>{muted=!muted;audio()});
audio();
let tunes=storage.get('music')!=='0';
function music(){
 fx.music(tunes);
 musicBtn.firstChild.src=icon(tunes?'music':'musicoff');
 musicBtn.title=tunes?'關閉背景音樂':'開啟背景音樂';musicBtn.setAttribute('aria-label',musicBtn.title);
 storage.set('music',tunes?'1':'0');
}
const musicBtn=slot('tools','music',()=>{tunes=!tunes;music();toast(tunes?'背景音樂已開啟':'背景音樂已關閉')});
music();
document.addEventListener('click',()=>{if(!muted)fx.unlock()},{capture:true});
slot('tools','atlas',()=>panel('atlas'));
// Only the world on this device keeps the story.
const questBtn=slot('hud','quest',()=>panel('quest'));questBtn.id='quest';questBtn.classList.toggle('fresh',storage.get('oath')!=='1');questBtn.hidden=true;
on('map',()=>panel('atlas'));
slot('tools','book',()=>panel('skills')).title='法術筆記與技能列 · M';
slot('tools','shop',()=>visit(npcs.find(n=>n.role==='shop'))).title='前往商店';
slot('potions','red',()=>activate('red'),'Q');
slot('potions','blue',()=>activate('blue'),'R');
slot('tools','bag',()=>panel('bag'));
slot('tools','save',()=>panel('save'));
slot('tools','menu',()=>$('tools').classList.toggle('fold')).title='收合工具列';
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
const setStrike=k=>{strike=k;storage.set('strike',k);toast('點怪物時使用「'+data.skills[k].name+'」');shortcuts()};
const setQuiet=v=>{quiet=v;storage.set('quiet',v?'1':'0');$('hud').classList.toggle('quiet',v);document.body.classList.toggle('terse',v);$('journal').scrollTop=1e6;if(me)update()};
$('hud').classList.toggle('quiet',quiet);document.body.classList.toggle('terse',quiet);
function shortcuts(){
 const layout=mobile.matches?'touch':'wide';
 if(bar?.layout!==layout)bar=new Bar(data,layout,storage.get('bar.'+layout));
 $('spells').replaceChildren();
 bar.slots.forEach((k,i)=>{
  if(!k){
   const b=document.createElement('button');b.className='slot vacant';b.title='空格 · 點這裡放入法術或道具';
   b.setAttribute('aria-label',b.title);bindTap(b,()=>panel('skills'));$('spells').append(b);return;
  }
  const b=slot('spells',k,()=>press(k,true),digits[i]);
  if(data.skills[k])b.dataset.aim=data.skills[k].aim;
  b.classList.toggle('strike',!!me&&k===striker());
  // Right click arranges the bar. A long press tells what the spell does.
  b.oncontextmenu=e=>{e.preventDefault();if(finger)return;ui.held=k;panel('skills')};
 });
 const turn=document.createElement('button');turn.id='turn';turn.title='切換技能列 · [ ]';
 turn.setAttribute('aria-label','切換技能列，目前第 '+(bar.page+1)+' 頁');
 for(let i=0;i<PAGES;i++)turn.append(Object.assign(document.createElement('i'),{className:i===bar.page?'on':''}));
 turn.append(Object.assign(document.createElement('b'),{textContent:bar.page+1}));
 bindTap(turn,()=>flipBar(1));$('spells').append(turn);
 if(me)update();
}
function flipBar(step){bar.turn(step);shortcuts()}
const ui={tab:'all',held:''};
$('spells').addEventListener('wheel',e=>{if(e.deltaY)flipBar(Math.sign(e.deltaY))},{passive:true});
const selfHeal=slot('combat','heal',()=>activate('heal',me.id));
selfHeal.classList.add('self');selfHeal.title='Self · 自我治癒';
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
petMenu.title='切換全隊命令';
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
 txt('restore',!cloud?'使用備份碼':local?'使用存檔碼或備份碼':'使用存檔碼');
 txt('enter',carry?'沿用原角色':existing?'繼續冒險':local?'開始單機':'進入多人世界');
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
 $('code').placeholder=!cloud?'貼上備份碼':!copy?'貼上 32 位個人存檔碼':storage.get('code')?'留空使用原本的存檔碼':'貼上存檔碼或備份碼';
 $('name').hidden=load;
 document.querySelector('label').hidden=load;
 $('name').required=!load;
 if(load)txt('restore','返回');
 if(load){txt('enter',copy?'複製到這台裝置':'讀取存檔');$('code').focus()}else updateJoin();
});
$('join').onsubmit=e=>{
 e.preventDefault();if(working)return;
 const restore=!$('code').hidden;
 if($('playMode').value==='solo')return startSolo(restore||carry);
 if(restore&&!/^[a-f0-9]{32}$/.test($('code').value.trim()))return txt('notice','請輸入 32 位存檔碼');
 if(restore)key=$('code').value.trim();else key=storage.get('code')||token();
 $('enter').disabled=true;txt('notice','正在連接世界…');fx.unlock();
 session=token();outbox.reset();lastEvent=0;
 sync('join',restore);
};
$('enter').disabled=false;
async function startSolo(restore){
 const name=$('name').value.trim().replace(/[^\p{L}\p{N}_-]/gu,'').slice(0,10);
 if(!restore&&!name)return txt('notice','請輸入角色名稱');
 working=true;$('enter').disabled=true;$('restore').disabled=true;$('playMode').disabled=true;
 txt('notice','正在讀取本機世界…');fx.unlock();
 try{
  const {World,useMap}=await import('./world.js');
  let hero;
  if(restore){
   const code=$('code').value.trim()||storage.get('code');
   if(isBackup(code||''))hero=unpackHero(code);
   else if(!cloud)throw Error('請貼上完整備份碼，開頭是 MAGE1.');
   else{
    if(!/^[a-f0-9]{32}$/.test(code))throw Error('請輸入 32 位存檔碼或完整備份碼');
    const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({op:'copy',key:code,session,seq:1}),signal:AbortSignal.timeout(6000)}).catch(()=>{throw Error('無法連上雲端，請檢查網路，或改用備份碼')});
    const out=await res.json().catch(()=>({}));
    if(!res.ok||!out.hero)throw Error(out.error||'無法複製雲端存檔');
    hero=out.hero;
   }
  }
  const raw=hero&&storage.get('solo');
  if(raw){
   let old='無法讀取的角色';
   try{const p=JSON.parse(raw).state.players[0][1];old='「'+p.name+'」Lv.'+p.level}catch{}
   if(!confirm('這台裝置的'+old+'會被「'+hero.name+'」取代，無法復原。要保留請先取消，進遊戲複製備份碼。\n\n確定取代？'))return txt('notice','');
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
  solo=null;live=false;txt('notice',err.name==='Error'?err.message:'無法讀取或儲存本機世界，請確認瀏覽器儲存空間');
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
  toast(err.message||'傳送失敗');
 }finally{
  crossing=false;$('journey').hidden=true;
 }
}
function saveSolo(manual=false){
 if(!solo||!live)return;
 nextSave=performance.now()+5000;
 try{
  latest=solo.save();
  if(manual)toast('角色已儲存在本機');
  return true;
 }catch(err){toast(err.name==='Error'?err.message:'本機存檔失敗，請確認儲存空間');return false}
}
window.addEventListener('pagehide',()=>saveSolo());
// Only the newest tab may play. An older one could no longer save its progress.
window.addEventListener('storage',e=>{if(solo&&live&&e.key==='mage.solo'){solo=null;stop('已在另一個分頁遊玩')}});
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
 const packet=outbox.take({op,session,key,name:recover?'法師':$('name').value||'法師',recover});
 const {commands}=packet;op=packet.op;
 let delay=direction||motion.goal?40:125;
 try{
  const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(packet),signal:AbortSignal.timeout(6000)});
  const out=await res.json();
  if(res.status>=500)throw Error(out.error);
  outbox.answered();
  // The answer to an earlier leave may have been lost.
  if(op==='leave'&&(res.ok||res.status===401)){stop('已存檔並離開');location.reload();return}
  if(!res.ok){
    // Dropped after a long silence. Join again and return to the same place,
    // without replaying keys pressed before the connection was lost.
    if(res.status===401&&me&&op!=='join'){live=false;outbox.queue=[];timer=setTimeout(()=>sync('join'),100);return}
    return stop(out.error||'連線未成功');
  }
  if(op==='save'){save=false;toast('角色已儲存')}
  applyState(out,op,commands);
 }catch(err){
   console.warn(err);
   const now=performance.now();delay=outbox.failed(now);
   // Give up a first login quickly, but keep an adventure going for two minutes.
   if(op==='join'&&now-outbox.since>(me?120000:8000))return stop('無法連接世界，請重新嘗試');
   if(outbox.failures===3)toast('網路不穩，正在重新連線');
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
      log('歡迎來到海島村。點村民交易，往右下方出村練功。');
      log('點怪物會自動走過去攻擊。按 M 打開法術筆記，選點怪物時要用的招式。');
      log('按 B 打開背包，選「裝備」換杖、穿防具。按 I 查看屬性。');
    }else toast('已重新連線');
  }
  const events=state.events.filter(e=>e.id>lastEvent);
  for(const e of events){
   if(e.type==='loot'&&e.rare){const text=(e.rare>1?'稀有裝備！':'稀有掉落！')+data.items[e.item].name;if(!dialog.open)toast(text,1);log(text)}
   // The first few times someone stands on a marked place, words explain the red light.
   if(e.type==='omen'&&omenLessons<4&&distance(me,e)<=2){omenLessons++;storage.set('omen',omenLessons);toast('腳下亮起紅光，填滿前快離開！',2)}
   if(e.type==='ambush'&&e.target===me.id)toast('水裡有東西！',2);
   if(e.type==='speak'&&distance(me,e)<=16){
    speech(e);log(e.name+'：'+e.text);
    const need=e.part==='meet'&&lacks(data,me,e.sworn);
    // The quest button says that something is missing, and tells what when it is pressed.
    if(need){ui.oath=e.sworn;questBtn.classList.add('need')}
   }
   if(e.type==='keepsake'&&e.target===me.id){
    const text='獲得信物 · '+e.text;toast(text,1);log(text);ui.oath=e.sworn;questBtn.classList.add('fresh');
   }
   if(e.type==='graze'&&e.source===me.id&&grazes<3){grazes++;storage.set('graze',grazes);toast('驚險閃過！下一發法術更強')}
   if(e.type==='rival'&&e.target===me.id){const text='宿敵「'+e.name+'」　−'+e.value+' 金幣';toast(text,2);log(text)}
   if(e.type==='revenge'&&e.source===me.id){const text='打倒宿敵「'+e.name+'」，奪回 '+e.value+' 金幣';toast(text,1);log(text)}
   if(e.type==='triumph'&&e.source===me.id)log(e.value?'通過試煉，開放難度 '+e.value:'通過試煉');
   if(e.type==='warning'&&distance(me,e)<=6)toast('領主蓄力！快離開紅色範圍',2);
   if(e.source===me.id&&['msg','capture','unlock'].includes(e.type)){
    if(!dialog.open)toast(e.text);log(e.text);
    if(dialog.open&&['shop','bag'].includes(mode))txt('heading',e.text);
   }
   if(e.source===me.id&&['attack','fire','ice','light','turn','siphon','root','chain','drain','heal','kill'].includes(e.type))
    log(e.type==='kill'?'擊倒敵人，取得經驗值':(data.skills[e.type]?.name||'吸魔')+'　'+e.value);
   if(e.type==='hurt'&&e.target===me.id)log('受到 '+e.value+' 點傷害');
   const learned=e.type==='level'&&e.target===me.id&&Object.values(data.skills).find(s=>s.level===e.value&&!s.book);
   if(learned){toast('Lv. '+e.value+'　學會「'+learned.name+'」，法術筆記有說明',1);log('學會新法術「'+learned.name+'」。'+learned.desc)}
   else if(e.type==='level'&&e.target===me.id)toast('等級提升！ Lv. '+me.level+
    (state.schools?.length&&[10,15,20,25,30].includes(me.level)?'　打開法術筆記查看專精':''));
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
 if(!target&&!quiet)toast('附近沒有可鎖定的敵人');update();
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
 if(!foe){if(!held)toast('附近沒有敵人');return}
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
 if(!s){if(!me.items[k])return toast('沒有'+data.items[k].name);return activate(k)}
 if(me.level<levelOf(s))return toast('Lv.'+s.level+' 才能施放'+s.name);
 if(!knows(me,s,k))return toast('還沒學會'+s.name+'，法術書由 '+carriers(data,'tome.'+k).join('、')+' 掉落');
 if(k==='attack')return smite();
 if(s.aim==='self')return activate(k);
 if(aim?.k===k){
  // The same button again: the obvious target.
  const near=mob(target)||nearestFoe(s.range+(s.area||0));
  if(s.aim==='ground'&&!near)return toast('附近沒有敵人，請點選地面');
  stopAim();
  return s.aim==='ally'?activate(k,me.id):s.aim==='ground'?aimed(k,{x:near.x,y:near.y}):activate(k);
 }
 stopAim();
 const alone=!pet()&&state.players.length===1;
 if(s.aim==='enemy'&&mob(target)&&(quick||!clicked))return activate(k);
 if(s.aim==='ally'&&(alone||quick))return activate(k,ally(target)?target:me.id);
 if(s.aim==='ground'&&quick&&mob(target))return aimed(k,{x:mob(target).x,y:mob(target).y});
 if(me.mp<castCost(me,k,s.mp))return toast('魔力不足');
 if(s.aim!=='ally'&&inVillage())return toast(SAFE);
 startAim({k,kind:s.aim,range:s.range,area:s.area,color:hue[k]||hue[kin[k]]||hue.light},s.name,
  {enemy:'點選要攻擊的敵人',ally:'點選自己、召喚怪物或隊友',ground:'點選施放地點'}[s.aim],
  s.aim==='ally'?'再按一次：對自己':'再按一次：'+(mob(target)?'目前目標':'最近的敵人'));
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
 txt('aimText',name+'　'+what);txt('aimAgain',again);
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
  if(ok==='no')return toast('無法在那裡施放');
  stopAim();
  return k?aimed(k,at):send({type:'pet',mode:'stay',...at});
 }
 // A miss keeps the sight up, so nobody walks into the enemy by accident.
 if(!id)return toast(kind==='ally'?'請點選自己、召喚怪物或隊友':'請點選敵人');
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
  else if(!repeat&&mob(on)&&me.cd[k]>serverTime())feedback={target:on,text:'冷卻中',until:state.time+500};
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
  if(foe&&!direction)toast(reason&&reason!==FAR&&reason!==SAFE?reason:mob(hunt.id)?'走不到這個敵人':'走不到那裡');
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
 if(practiced?.done&&!lesson?.done)log('完成練習 · '+(me.level===2?'拉開距離':'星矢追擊'));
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
  const text='經驗 +'+gained+(item?'　掉落 '+data.items[item.item].name+' ×'+item.value:'');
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
 txt('riftName','試煉 '+Math.max(1,t.round)+'/'+total);txt('riftInfo',t.phase==='fight'?'剩 '+t.left:t.phase==='pick'?'選強化':t.phase==='won'?'通過':'');
 $('rift').dataset.tip='試煉\n'+(t.phase==='fight'?'還剩 '+t.left+' 隻':'準備下一關');
 $('rift').style.setProperty('--v',100*t.round/total+'%');
 const call=t.phase+t.round;
 if(['pick','won'].includes(t.phase)&&asked!==call&&!dialog.open){asked=call;panel('trial')}
}
function riftPanel(){
 const r=state.rift,on=!!r&&!r.offer&&(r.open||distance(me,r)<=40);
 $('stake').hidden=!r?.offer;
 if(r?.offer){txt('stakeLeft',Math.max(0,Math.ceil((r.until-state.time)/1000)));txt('stakeMore','再守一輪　獎勵 ×'+2**r.round)}
 if(state.trial)return trialSign(state.trial);
 asked=0;
 $('rift').hidden=!on;
 if(!on){riftKey='';return}
 const left=Math.max(0,Math.ceil((r.until-state.time)/1000)),next=r.goals.find(n=>r.kills<n);
 // Only a sign and a number. Holding a finger on it tells the rest.
 txt('riftName',r.open?left+' 秒':arrow(me,r)+' '+distance(me,r));
 txt('riftInfo',r.open?r.kills+(next?'/'+next:' ★'):'');
 const head=r.open?'裂隙　'+left+' 秒':'附近有裂隙',more=(r.open?'擊倒 '+r.kills+(next?' / '+next+'　獎勵 '+r.goals.filter(n=>r.kills>=n).length+' 級':'　最高獎勵'):pathway(me,r)+' '+distance(me,r)+' 格，碰觸後守 60 秒');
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
  $(id).style.setProperty('--v',100*me[k]/me[max]+'%');txt(id,k.toUpperCase()+'　'+me[k]+' / '+me[max]);
 }
 txt('level',me.level);
 const percent=Math.min(100,Math.max(0,100*(me.xp-me.xpFloor)/Math.max(1,me.xpNext-me.xpFloor)));
 txt('weight','AC '+me.ac+'　負重 '+load()+'%');
 txt('virtue','飽食 '+Math.floor(me.food)+'%　聲望 '+me.lawful);
 txt('expLabel','Exp '+percent.toFixed(4)+'%');
 $('xp').style.width=percent+'%';
 const safe=inVillage();
 txt('buffs',(me.title?'經驗 +25%　':'')+[me.doll,me.form].filter(Boolean).map(k=>data.collections[k].name+' ').join('')+(laden()&&!safe?'負重停魔　':'')+(me.wardUntil>t&&!safe?'✚ 重連保護 ':'')+(me.warm&&!safe?'♨ 火邊回魔 ':'')+(me.rallyUntil>t?'⚑ 戰號 '+Math.ceil((me.rallyUntil-t)/1000)+' ':'')+(me.aegisUntil>t?'◈ 護盾 '+Math.ceil((me.aegisUntil-t)/1000)+' ':'')+(me.poisonUntil>t?'☠ 中毒 ':'')+(me.greenUntil>t?'✦ 加速 ':'')+(me.blueUntil>t?'✧ 回魔 ':''));
 const land=landOf(me.x,me.y),storm=land==='frost'&&state.storm>t?state.storm-t:0;
 const sign=data.places.filter(p=>p.level&&distance(p,me)<=9).sort((a,b)=>distance(a,me)-distance(b,me))[0],level=sign?.level||LANDS[land].level?.join('–');
 txt('place',(sign&&!safe?sign.name:LANDS[land].name)+'　'+(safe?land==='village'?'Safety Zone':'營地 · 安全':storm?'暴風雪 '+Math.ceil(storm/1000)+' 秒'+(me.warm?' · 火邊溫暖':''):level?'Lv. '+level:'狩獵區')+(solo?'':'　'+state.players.length+'/5'));
 if(state.trial)$('place').textContent='試煉場';
 if(me.tier>1)$('place').textContent+='　難度 '+me.tier;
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
  const chasing=hunt.id===target?blocked(hunt.skill,focus,t)===FAR?'追擊中':'攻擊中':'';
  const detail=[hit||chasing,combatLabel(data,me,focus,state)].filter(Boolean).join(' · ');
  const note=mob(target)&&!quiet?(data.elites[focus.elite]||data.monsters[focus.kind])?.note:'';
  txt('enemy',(mob(target)?'':'我方　')+focus.name+(solo&&mob(target)&&lacks(data,me,swornOf(focus))?' · 力量倍增':'')+'　'+focus.hp+' / '+focus.maxHp+(detail&&!quiet?'\n'+detail:'')+(note?'\n'+note:''));
 }
 $('level').dataset.school=me.level>=30&&me.core&&state.schools?.includes(me.school)?me.school:'';
 if(dialog.open&&mode==='skills'&&bookKey!==bookState())showSkills();
 if(dialog.open&&mode==='academy'&&academyKey!==schoolKey())showAcademy(previewSchool);
 const mates=squad(),modes=new Set(mates.map(g=>g.mode));
 put(petMenu,!mates.length?'編隊':modes.size>1?'各自':orders[mates[0].mode]);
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
 txt('hint',aim?'':pending?'前往'+pending.title:reward||next);
 $('hint').classList.toggle('reward',!!reward);
 remind();
 if(mode==='bag'&&dialog.open){
  if(bagKey!==inventoryKey())bag();
  if($('reign')&&state.castle)txt('reign','領主將在 '+Math.ceil((state.castle.until-t)/1000)+' 秒後反攻');
 }
 const spot=me.x+','+me.y;
 if(!$('map').hidden&&(spot!==mapSpot||performance.now()-mapAt>=250)){mapSpot=spot;mapAt=performance.now();mapDraw()}
}
// Safari may clear site data after a week away, and the code is the only way back.
let remindLater=false;
const playedSince=performance.now();
async function copyCode(){
 const code=solo?solo.backup():key;
 try{await navigator.clipboard.writeText(code)}catch{prompt(solo?'請複製備份碼':'請複製個人存檔碼',code)}
 // A cloud code stays valid. A local backup is a copy and goes out of date.
 if(solo)storage.set('soloBackup',me.level);else storage.set('backup','1');
 $('backup').hidden=true;
}
function remind(){
 const due=!remindLater&&(solo?me.level>=5+Number(storage.get('soloBackup')||0):
  storage.get('backup')!=='1'&&(me.level>=2||performance.now()-playedSince>300000));
 const calm=!state.monsters.some(m=>distance(me,m)<=6);
 // Once shown it stays until answered, so it cannot vanish under a finger.
 if(due&&calm&&!dialog.open){txt('backupCopy',solo?'複製備份碼':'複製存檔碼');$('backup').hidden=false}
}
on('backupCopy',async()=>{await copyCode();toast(solo?'已複製備份碼，請貼到安全的地方':'已複製存檔碼，請貼到安全的地方')});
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
 const c=el('canvas','');c.className='worldMap';c.setAttribute('aria-label','世界地圖');
 atlas.large(c,me,state);
}
const stoneNear=()=>data.stones.find(s=>distance(me,s)<=2);
const asService=s=>({...s,role:'teleport',title:'傳送石',name:'傳送石 · '+s.name});
function visit(n){
 if(!n||!me)return;
 if(distance(me,n)>1){
   pending=n;send({type:'move',x:n.x,y:n.y});toast('前往'+n.title);
 }else{service=n;panel('shop')}
}
const inventoryKey=()=>JSON.stringify([me.gear,me.items,me.bank,me.bonus,me.gold,me.collection,me.doll,me.form,me.seals,state.castle,me.stored,me.tier,me.tierMax]);
let shoppingGear=false;
function trade(){
 bagKey=inventoryKey();content.replaceChildren();
 const role=service.role;
 el('div',service.name+'　金幣 '+me.gold+'　負重 '+load()+'%');
 const row=(k,name)=>{
   const line=el('div','');line.className='item';
   el('img','',line).src=icon(k);el('span',name,line);return line;
 };
 if(role==='shop'){
  const nav=el('nav','');
  for(const [label,gear] of [['補給與卷軸',false],['武器與防具',true]]){
   btn(label,()=>{shoppingGear=gear;trade();content.scrollTop=0},nav).classList.toggle('chosen',shoppingGear===gear);
  }
  for(const [k,price] of Object.entries(data.shop)){
   const item=data.items[k];
   if(!!item.slot!==shoppingGear)continue;
   const line=itemRow(k,item.name+' ×'+(me.items[k]||0),gearNote(k));
   btn('買 '+price,()=>send({type:'buy',item:k}),line).disabled=me.gold<price;
   sale(k,price,line);
  }
  const extra=spare(data,me),worth=extra.reduce((n,[,many,price])=>n+many*price,0);
  if(extra.length){
   const all=btn('一次賣掉多餘物品　+'+worth+' 金幣',()=>{if(confirm('要賣掉這些嗎？\n'+extra.map(([k,n])=>data.items[k].name+' ×'+n).join('、')))send({type:'sellspare'})});
   all.className='wide';content.insertBefore(all,nav.nextSibling);
   const note=el('small','重複的普通裝備各留一件，已學會的法術書和滿星的契約全賣。稀有裝備與藥水不會動。');content.insertBefore(note,all.nextSibling);
  }
  // Finds that no shop stocks still have a price.
  const finds=Object.keys(me.items).filter(k=>!data.shop[k]&&data.items[k].worth&&!!data.items[k].slot===shoppingGear);
  if(finds.length)el('h4','收購戰利品');
  for(const k of finds)sale(k,data.items[k].worth,itemRow(k,itemTitle(k)+' ×'+me.items[k],gearNote(k)));
 }
 if(role==='teleport'){
  // The porter of the village sends people to every map. A waystone leads home, and that is free.
  const porter=service.id==='n_tp',go=data.maps.filter(m=>!m.hidden&&m.id!==data.id&&(porter||m.id==='home'));
  if(porter&&solo)tierPicker({me,data,ui,el,btn,icon,send:c=>{send(c);if(c.type==='trial')dialog.close()},refresh(){content.replaceChildren();trade()}});
  if(porter)el('p','想去哪裡？路費一趟 '+data.rules.stone+' 金幣，回村免費。');
  const left=[...new Set(state.drops.filter(d=>d.rare).map(d=>d.name))];
  if(left.length&&go.length)el('p','地上還有：'+left.join('、')+'。離開這張地圖就會消失。').className='warn';
  const lands=el('div','');lands.className='ports lands';
  for(const m of go){
   const b=btn(m.name,()=>{send({type:'travel',to:m.id});dialog.close()},lands),hard=m.level&&me.level<m.level[0];
   el('small',m.level?'Lv. '+m.level.join('–')+(hard?'　還很危險':''):'免費',b);
   el('small',m.note,b).className='more';b.dataset.tip=m.name+'\n'+m.note;
   b.classList.toggle('hard',!!hard);
   b.disabled=!solo||m.id!=='home'&&me.gold<data.rules.stone;
  }
  if(!solo)el('p','其他地圖目前只在單機模式開放。');
  el('h4','這張地圖');
  el('p','每次 '+data.rules.stone+' 金幣。傳送石要先走到旁邊點亮，之後就能互相傳送。');
  const list=el('div','');list.className='ports';
  data.destinations.forEach((d,index)=>{
   const lit=!d.stone||me.stones.includes(d.stone);
   const b=btn(d.name+(lit?'':'　未點亮'),()=>{send({type:'teleport',index});dialog.close()},list);
   el('small',d.level?'Lv. '+d.level:'安全區',b);
   b.disabled=!lit||me.gold<data.rules.stone||distance(me,d)<=3;
  });
  worldMap();
 }
 if(role==='storage')for(const k of new Set([...Object.keys(me.items),...Object.keys(me.bank)])){
  const line=row(k,data.items[k].name+'　背包 '+(me.items[k]||0)+'／倉庫 '+(me.bank[k]||0));
  if(me.items[k])btn('存入',()=>send({type:'deposit',item:k}),line);
  if(me.bank[k])btn('領出',()=>send({type:'withdraw',item:k}),line);
 }
 if(role==='smith'){
  el('p','莫洛 · 祝福卷強化失敗仍會保留原裝備與強化值。');
  forge();
 }
}
function sale(k,price,line){
 const item=data.items[k];
 if(me.items[k]&&(me.items[k]>1||me.gear[item.slot]!==k&&!me.stored[k]))
  btn('賣 '+Math.max(1,Math.floor(price/2)),()=>{if(!item.rare||confirm('賣掉一件'+item.name+'？'))send({type:'sell',item:k})},line);
}
function flip(id){$(id).hidden=!$(id).hidden;drawSheets()}
let sheetKey='';
const bust=new Image();bust.alt='角色半身像';
function drawSheets(){
 const root=$('sheet');
 if(!me||root.hidden)return;
 const key=[me.id,me.hp,me.mp,me.xp,me.weight,inventoryKey()].join('/');
 if(root.dataset.key===key)return;
 root.dataset.key=key;root.replaceChildren();
 const header=el('header',me.name+'　Lv. '+me.level,root);
 btn('×',()=>flip('sheet'),header);
 const layout=el('div','',root);layout.className='attributes';
 // The same picture element stays, so that a change of numbers never makes it blink.
 const look=portraitOf(me.gear);
 if(bust.dataset.look!==look){bust.dataset.look=look;bust.src=look}
 el('figure','',layout).append(bust);
 const list=el('div','',layout);list.className='numbers';
 for(const [k,v] of Object.entries({'HP':me.hp+'/'+me.maxHp,'MP':me.mp+'/'+me.maxMp,'AC':me.ac,Weight:load()+'%',Str:8,Dex:10,Con:12,Int:me.gear.hat?17:16,Wis:14,Cha:me.cha,'Magic Level':Math.min(10,Math.ceil(me.level/4)),'Magic Bonus':Math.floor(((me.gear.hat?17:16)-10)/2),'魔攻':me.sp,'抗性':me.mr+'%'})){
  const line=el('div',k,list);el('b',v,line);
 }
 const gear=el('div','',layout);gear.className='gear';
 for(const [slot,label] of Object.entries(data.slots)){
  const k=me.gear[slot],b=btn('',()=>{gearFocus=slot;panel('bag','equipment')},gear);
  b.title=label+' · '+(k?itemTitle(k):'未裝備');
  if(k)el('img','',b).src=icon(k);
  el('small',k?itemTitle(k):label,b);
 }
 el('footer','EXP '+me.xp+' / '+me.xpNext+'　擊殺 '+me.kills,root);
}
const content=$('content');
function el(tag,label,parent=content){const e=document.createElement(tag);e.textContent=label;parent.append(e);return e}
function btn(text,fn,parent){const b=el('button',text,parent);b.onclick=fn;return b}
let bagKey,gearFocus='';
let tab='items',selected='',scrollKey='';
const scrolls=['weaponScroll','armorScroll','blessedWeapon','blessedArmor'];
const statsText=o=>[o.cha&&'魅力 +'+o.cha,o.def&&'防禦 +'+o.def,o.sp&&'魔攻 +'+o.sp,o.regen&&'回魔 +'+o.regen,o.mr&&'魔防 +'+o.mr+'%'].filter(Boolean).join(' · ');
function itemTitle(k){
 const item=data.items[k],slot=item.slot;
 const plus=slot?(me.gear[slot]===k?me.bonus[slot]:me.stored[k]):0;
 return (plus?'+'+plus+' ':'')+item.name;
}
function recipe(k,scroll){
 const slot=data.items[k].slot,level=me.bonus[slot]||0;
 const safe=slot==='weapon'?6:4,blessed=scroll.startsWith('blessed');
 const rate=level<safe?100:Math.round((Math.max(.1,.55-(level-safe)*.12)+(blessed?.15:0))*100);
 const risk=blessed?'失敗保留原裝備及強化值':k==='mana'?'失敗回到 +6':'失敗裝備會消失';
 return {level,safe,rate,risk,text:level>=12?'已達上限':level<safe?(blessed?'保證成功，50% 升兩級':'保證成功'):'成功率 '+rate+'% · '+risk};
}
function forge(){
 if(!scrollKey)scrollKey=scrolls.find(k=>me.items[k])||'weaponScroll';
 const tray=el('div','');tray.className='scrollTray';
 for(const [i,k] of scrolls.entries()){
   const b=btn('',()=>{scrollKey=k;if(mode==='shop')trade();else bag()},tray);
   b.classList.toggle('chosen',k===scrollKey);
   el('img','',b).src=icon(k);
   el('small',['武器卷','防具卷','星輝武器卷','星輝防具卷'][i]+' ×'+(me.items[k]||0),b);
 }
 const weapon=/weapon/i.test(scrollKey);
 el('small',(weapon?'武器安定 +6':'防具安定 +4')+'　選一件已穿戴裝備。卷軸可打怪取得。');
 const targets=Object.values(me.gear).filter(k=>k&&(data.items[k].slot==='weapon')===weapon);
 if(!targets.length)el('p','請先在背包穿上防具。');
 for(const k of targets){
   const {level,safe,text}=recipe(k,scrollKey);
   const row=itemRow(k,itemTitle(k),text);
   btn('強化',()=>{
     if(level>=safe&&!confirm(itemTitle(k)+' · '+text+'，確定使用一張'+data.items[scrollKey].name+'？'))return;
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
   el('h4',slot==='form'?'變身 · 可切換一種形態':'魔法娃娃 · 可與召喚隊伍並存');
   for(const [key,r] of Object.entries(data.collections)){
     if(r.slot!==slot)continue;
     const row=itemRow(key,r.name,r.desc);
     const owned=me.collection.includes(key),active=me[slot]===key;
     const b=btn(active?'解除':owned?'啟用':r.price+' 金',()=>{
       if(!owned&&!confirm('花費 '+r.price+' 金幣永久解鎖並啟用「'+r.name+'」？'))return;
       send({type:'collect',key});
     },row);
     b.classList.toggle('chosen',active);
     b.disabled=!owned&&me.gold<r.price;
   }
 }
 el('small','野外擊殺有機會永久解鎖，黑鐵領主會給每位參戰者一項未收集的能力，集滿為止。');
}
function conquest(){
 const c=state.castle;
 el('h4','黑鐵古堡　'+(c?'共同佔領中':'領主統治中'));
 el('p',c?'城主　'+c.names.join('、'):'在黑鐵古堡的王座廳打敗領主，就能佔城');
 el('small','目前位置 ('+me.x+', '+me.y+')　佔領 '+me.captures+' 次　城印 ×'+me.seals);
 if(c)el('small','',content).id='reign';
 el('h4','五張地圖');
 for(const land of data.maps.filter(m=>!m.hidden)){
  const here=land.id===data.id;
  const row=el('div',(land.level?'Lv. '+land.level.join('–'):'Lv. 1–12')+'　'+land.name+(here?'　（你在這裡）':''));
  row.classList.toggle('chosen',here);
  el('small',here?data.places.filter(p=>p.level).map(p=>p.name+' '+p.level).join('、'):land.note);
 }
 el('h4','這張地圖的首領');
 for(const [k,x,y,e] of data.spawns)if(e||k==='boss'){
  const b=data.elites[e]||data.monsters[k],own=Object.keys(data.hoard[e||k]).filter(i=>data.items[i]);
  itemRow(own[0],b.name+'　('+x+', '+y+')　HP '+b.hp,own.map(i=>data.items[i].name).join('、'));
 }
 el('p','首領免疫即死。紅色區域亮起後請在 1.8 秒內離開，重擊是法術傷害，只有魔防擋得住。擊倒領主，全體在線參戰者佔城 5 分鐘，各得 250 金、800 經驗與 1 城印。佔領時城主打怪經驗 +25%。').className='more';
 el('h4','城印兌換　每件 '+data.siege.exchange+' 枚');
 for(const k of data.groups.royal){
   const item=data.items[k];
   btn('兌換',()=>{
    if(confirm('使用 '+data.siege.exchange+' 枚城印兌換'+item.name+'？'))send({type:'exchange',item:k});
   },itemRow(k,item.name,statsText(item))).disabled=me.seals<data.siege.exchange;
 }
}
function gearNote(k){
 const item=data.items[k];
 return [data.slots[item.slot],statsText(item),k==='mana'?'近戰吸魔':k==='power'?'近戰 +4':k==='book'?'研讀 +80 經驗':'',item.teach||item.pact||item.rune?item.desc:''].filter(Boolean).join(' · ');
}
function dress(){
 const summary=el('div','AC '+me.ac+'　近戰 '+me.attack+'　魔攻 '+me.sp+'　魔防 '+me.mr+'%　回魔 '+(laden()&&!inVillage()?'暫停（負重）':'+'+me.regen));
 summary.className='gearSummary';
 const slots=el('div','');slots.className='rack';
 for(const [slot,label] of Object.entries(data.slots)){
   const item=me.gear[slot];
   const cell=btn('',()=>{gearFocus=gearFocus===slot?'':slot;bag();content.scrollTop=0},slots);
   cell.dataset.slot=slot;
   cell.classList.toggle('chosen',gearFocus===slot);
   cell.title=item?itemTitle(item):label+' · 未裝備';
   if(item)el('img','',cell).src=icon(item);
   else el('span','◇',cell);
   el('small',label+(me.bonus[slot]?' +'+me.bonus[slot]:''),cell);
 }
 const title=el('div',gearFocus?data.slots[gearFocus]+' · 點選部位可取消篩選':'隨身裝備',content);
 title.className='gearTitle';
 btn('前往裝備店',()=>{shoppingGear=true;dialog.close();visit(npcs.find(n=>n.role==='shop'))},title);
 const keys=Object.keys(me.items).filter(k=>data.items[k].slot&&(!gearFocus||data.items[k].slot===gearFocus));
 const bankGear=Object.keys(me.bank).filter(k=>data.items[k].slot&&(!gearFocus||data.items[k].slot===gearFocus));
 if(bankGear.length){
   const line=el('div','倉庫有 '+bankGear.length+' 種裝備');line.className='gearTitle';
   btn('前往領取',()=>{dialog.close();visit(npcs.find(n=>n.role==='storage'))},line);
 }
 if(!keys.length&&!bankGear.length)el('small','這個部位還沒有裝備，可向琳達購買或在野外打怪取得。');
 for(const k of keys.sort((a,b)=>Number(Object.values(me.gear).includes(a))-Number(Object.values(me.gear).includes(b)))){
   const slot=data.items[k].slot,worn=me.gear[slot]===k;
   const row=itemRow(k,itemTitle(k),gearNote(k));
   if(worn)row.classList.add('worn');
   if(worn&&slot==='weapon')el('b','使用中',row);
   else btn(worn?'卸下':me.gear[slot]?'換上':'穿上',()=>send({type:worn?'unequip':'use',item:k}),row)
     .setAttribute('aria-label',(worn?'卸下':'穿戴')+data.items[k].name);
 }
}
function bag(){
 bagKey=inventoryKey();
 content.replaceChildren();
 const nav=el('nav','');
 for(const [key,label] of Object.entries({items:'背包',equipment:'裝備',forge:'強化',collection:'娃娃變身',castle:'攻城'})){
   btn(label,()=>{tab=key;gearFocus='';bag();content.scrollTop=0},nav).classList.toggle('chosen',key===tab);
 }
 el('small','金幣 '+me.gold+'　負重 '+me.weight+' / '+carryOf(data,me)+'　'+load()+'%　城印 '+me.seals);
 if(tab==='equipment')return dress();
 if(tab==='forge')return forge();
 if(tab==='collection')return collection();
 if(tab==='castle')return conquest();
 const keys=Object.keys(me.items).sort((a,b)=>Number(!!data.items[b].slot)-Number(!!data.items[a].slot));
 if(!me.items[selected])selected=keys.find(k=>data.items[k].slot&&!Object.values(me.gear).includes(k))||keys[0];
 const k=selected,item=data.items[k],n=me.items[k],equipped=me.gear[item.slot]===k;
 const note=[equipped?'已裝備':'',gearNote(k),'重量 '+item.weight].filter(Boolean).join(' · ');
 const row=itemRow(k,itemTitle(k),note);
 if(equipped&&item.slot!=='weapon')btn('卸下',()=>send({type:'unequip',item:k}),row);
 if(!equipped)btn(scrolls.includes(k)?'強化':item.slot?'穿戴':item.teach?'研讀':item.pact?'締約':'使用',()=>{
    if(scrolls.includes(k)){scrollKey=k;tab='forge';bag();return}
    send({type:'use',item:k});
 },row);
 if(n>1||!equipped&&k!=='mana'&&!me.stored[k])btn('丟棄',()=>{if(confirm('丟棄一件'+item.name+'？'))send({type:'discard',item:k})},row);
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
   const question=school?'確認選擇此專精？':'免費重置目前專精？';
   if(!confirm(question+' 原有冷卻時間會保留。'))return;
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
  post(){dialog.close();startAim({kind:'ground',color:hue.summon},'召喚隊伍','點選停留位置')},
  choose(breed){send({type:'squad',breed})},
  aid(k,g){aimed(k,g.id)}
 }});
 content.scrollTop=at;
}
function showQuest(){
 const at=content.scrollTop;content.replaceChildren();
 const nav=el('nav','');
 for(const [k,label] of [['oath','任務'],['guide','怪物圖鑑']])btn(label,()=>{ui.pages=k;content.scrollTop=0;showQuest()},nav).classList.toggle('chosen',(ui.pages||'oath')===k);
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
 txt('heading',({shop:service?.title,stats:'法師屬性',bag:'隨身背包',pet:'召喚隊伍',save:'角色存檔與設定',academy:'元素專精',atlas:'世界地圖',quest:data.saga.title,trial:state.trial?.phase==='pick'?'選一個強化':'試煉',skills:'法術筆記與技能列'})[which]);
 $('window').dataset.mode=which;
 if(which==='skills')showSkills();
 if(which==='academy')showAcademy(me.school||'ice');
 if(which==='shop')trade();
 if(which==='trial')trialPanel({me,trial:state.trial,data,el,btn,icon,send,close:()=>dialog.close()});
 if(which==='quest'){questBtn.classList.remove('fresh','need');storage.set('oath',1);showQuest()}
 if(which==='atlas'){
  worldMap();
  const s=stoneNear();
  if(s)btn('使用傳送石',()=>{service=asService(s);panel('shop')}).className='gold';
  else el('p','藍色菱形是點亮的傳送石，灰色還沒點亮。紅點是首領。走到傳送石旁點它，就能傳送。');
 }
 fx.page();
 if(which==='bag'){tab=firstTab;scrollKey='';bag()}
 if(which==='pet'){
  showSquad();
 }
 if(which==='save'){
  el('p',me.name+'　Lv.'+me.level+'　金幣 '+me.gold);
  el('small',(solo?'本機存檔　':'雲端存檔　')+new Date(latest).toLocaleTimeString(document.documentElement.lang)+'　·　開啟選單不會暫停');
  btn('立即存檔',()=>{save=true;dialog.close()});
  btn('存檔並離開',()=>{exit=true;dialog.close()});
  if(solo){
   el('p','單機進度只存在這台裝置，清除瀏覽器資料就會消失。備份碼可在換手機時還原角色，會停在複製當下的進度。');
   btn('複製備份碼',async()=>{await copyCode();txt('heading','已複製備份碼')});
  }
  else{
   el('p','換裝置時，在首頁使用存檔碼。請勿將個人存檔碼提供給他人。');
   btn('複製存檔碼',async()=>{await copyCode();txt('heading','已複製存檔碼')});
  }
  if(!store)btn('分享遊戲網址',async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname);txt('heading','已複製遊戲網址')}catch{prompt('遊戲網址',location.origin+location.pathname)}});
  if(window.mageLanguages){el('p','Language');window.mageLanguages(el('select','')).setAttribute('aria-label','Language')}
  el('p','音量');
  const vol=el('input','');vol.type='range';vol.min=0;vol.max=100;vol.value=storage.get('volume')||'65';
  vol.oninput=()=>{fx.volume(+vol.value/100);storage.set('volume',vol.value)};
  btn('畫面：'+powerModes[power],()=>{
   const modes=Object.keys(powerModes);
   setPower(modes[(modes.indexOf(power)+1)%modes.length]);panel('save');
  });
  btn('背景音樂：'+(tunes?'開':'關'),()=>{tunes=!tunes;music();panel('save')});
  btn('說明文字：'+(quiet?'關':'開'),()=>{setQuiet(!quiet);panel('save')});
  btn(fx.reduced?'開啟震動':'減少動態',()=>{fx.reduced=!fx.reduced;storage.set('reduce',fx.reduced?'1':'0');panel('save')});
  el('small','數字鍵或 F1–F12 使用技能列，[ ] 換頁，M 開法術筆記，N 開世界地圖。Q／R／F 喝紅、藍露與疾風露。C 召喚，V 召喚隊伍，E 拾取，Tab 換目標，空白鍵敲杖，H 開關說明文字。').className='more';
  el('small','點法術後游標會變成準星，再點敵人、隊友或地面施放。右鍵或 Esc 取消，再按一次同一個法術會自動選目標。').className='more';
  el('small','手機點法術後再點目標，按住杖形按鈕近戰。點召喚怪物的頭像打開隊伍，點旁邊文字切換全隊命令。').className='more';
  // One of the sound packs asks to be named, together with its licence and that it was changed.
  const credit=el('details','');credit.className='credits';credit.innerHTML='<summary>Credits</summary>Some spell sounds: <a href="https://opengameart.org/content/jc-sounds-fantasy-sfx-pack-vol-1" target="_blank" rel="noopener">Fantasy SFX Pack Vol 1</a> by JC Sounds, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, edited and mixed.'
 }
 if(!dialog.open)dialog.showModal();
}
fx.volume(Number(storage.get('volume')||65)/100);
fx.reduced=storage.get('reduce')==='1'||matchMedia('(prefers-reduced-motion: reduce)').matches;
const powerModes={auto:'自動',high:'流暢',low:'省電'};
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
 if(k==='h'){setQuiet(!quiet);toast(quiet?'說明文字已關閉，按 H 打開':'說明文字已打開')}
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
  console.error(err);solo=null;stop('遊戲發生錯誤，已停在上次存檔');
 }
 const visual=live?motion.frame(ms,ms>holdUntil?direction:null,hasty(me,state.time),localTime):null;
 if(aim&&live)track();
 renderer.draw(state,me,target,ms,fx,visual,live?aim:null);
 $('veil').classList.toggle('on',terrain.missing>0);
}
requestAnimationFrame(frame);
