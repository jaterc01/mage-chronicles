// What a button does is told only to those who ask: rest the pointer on it, or hold a finger on it.
export const REST=500,HOLD=450,STAY=5000;
export function createTips({box,find,describe}){
  let timer=0,shown=null,at=null,ate=null,title='';
  const later=(f,ms)=>{clearTimeout(timer);timer=setTimeout(f,ms)};
  function hide(){
    clearTimeout(timer);
    if(at?.type==='mouse'&&title&&at.el.isConnected&&!at.el.title)at.el.title=title;
    at=null;title='';
    if(!shown)return;
    shown=null;try{box.hidePopover()}catch{}box.hidden=true;
  }
  function show(el){
    const text=describe(el,title);
    if(!text?.length||!el.isConnected)return false;
    box.replaceChildren(...text.map((t,i)=>Object.assign(document.createElement(i?'span':'b'),{textContent:t})));
    // A popover lies above an open window as well.
    box.hidden=false;try{box.showPopover()}catch{}
    const r=el.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight,gap=10;
    box.style.left=Math.max(gap,Math.min(innerWidth-w-gap,r.left+r.width/2-w/2))+'px';
    box.style.top=(r.top-h-gap>=gap?r.top-h-gap:Math.min(innerHeight-h-gap,r.bottom+gap))+'px';
    shown=el;return true;
  }
  document.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse')return;
    const el=find(e.target);
    if(el===at?.el)return;
    hide();if(!el||e.buttons)return;
    // The browser's own label would appear on top of this one.
    at={el,type:'mouse'};title=el.title;el.title='';later(()=>show(el),REST);
  });
  // A lifted finger leaves the page too, but its note stays a while.
  document.documentElement.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hide()});
  document.addEventListener('pointerdown',e=>{
    hide();ate=null;
    if(e.pointerType==='mouse')return;
    const el=find(e.target);if(!el)return;
    at={el,type:'touch',id:e.pointerId,x:e.clientX,y:e.clientY};title=el.title;
    later(()=>{if(show(el))ate=e.pointerId},HOLD);
  },{capture:true});
  document.addEventListener('pointermove',e=>{
    if(at?.type==='touch'&&at.id===e.pointerId&&!shown&&Math.hypot(e.clientX-at.x,e.clientY-at.y)>12)hide();
  },{capture:true,passive:true});
  for(const type of ['pointerup','pointercancel'])document.addEventListener(type,e=>{
    if(at?.type!=='touch'||at.id!==e.pointerId)return;
    if(shown)later(hide,STAY);else hide();
  },{capture:true});
  // The journal scrolls by itself. Only the list that holds the button matters.
  document.addEventListener('scroll',e=>{if(at&&e.target.contains?.(at.el))hide()},{capture:true,passive:true});
  // A sign on the screen that is pressed tells what it means.
  const open=el=>{hide();if(show(el))later(hide,STAY)};
  // True for the finger that asked a question: lifting it must not press the button as well.
  return {hide,open,ate:id=>ate!==null&&ate===id,get shown(){return shown}};
}
