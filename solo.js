// Local saves contain the complete world, never a cloud key or a network session.
const slot='mage.solo',id='solo';
// Browsers may clear site data, so a hero can also travel as text.
const mark='MAGE1.';
export const isBackup=text=>text.startsWith(mark);
export const packHero=hero=>mark+btoa(Array.from(new TextEncoder().encode(JSON.stringify(hero)),b=>String.fromCharCode(b)).join(''));
export function unpackHero(text){
  let hero;
  try{hero=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.slice(mark.length).replace(/\s/g,'')),c=>c.charCodeAt(0))))}catch{}
  if(![1,2].includes(hero?.version)||typeof hero.name!=='string'||!hero.name.trim())throw Error('備份碼不完整，請重新複製');
  hero.name=hero.name.trim().slice(0,10);
  return hero;
}
export class Solo {
  constructor(World,storage,name,hero,replace=false){
    this.storage=storage;
    this.previous=storage.getItem(slot);
    if(this.previous!==null&&!(hero&&replace)){
      if(hero)throw Error('本機已有角色，無法覆蓋');
      const file=JSON.parse(this.previous),s=file?.state;
      const p=s?.players?.[0]?.[1];
      if(file?.version!==1||s?.version!==2||s.players?.length!==1||s.players[0][0]!==id||
        p?.id!==id||!p.name||!Number.isInteger(p.x)||!Number.isInteger(p.y)||!p.items||!p.gear||
        !Number.isFinite(s.time)||!Number.isFinite(s.serial)||
        !['monsters','pets','respawn','credits','events','drops','paths'].every(k=>Array.isArray(s[k])))
        throw Error('本機存檔無法讀取，已保留原檔');
      this.world=World.restore(s);
      this.world.paths.delete(id);
    }else{
      if(hero&&![1,2].includes(hero.version))throw Error('不支援此存檔版本');
      this.world=new World();
      this.world.join(id,name,hero);
    }
    this.player=this.world.players.get(id);
    this.elapsed=0;
    this.saved=0;
  }
  save(){
    if(this.storage.getItem(slot)!==this.previous)throw Error('另一個分頁已存檔，請重新載入');
    const saved=Date.now(),raw=JSON.stringify({version:1,saved,state:this.world.serialize()});
    this.storage.setItem(slot,raw);
    this.previous=raw;
    this.saved=saved;
    return saved;
  }
  backup(){return packHero(this.world.save(id))}
  command(c){
    const w=this.world,p=this.player;
    if(c.type==='step'){
      if(this.walk?.dx!==c.dx||this.walk?.dy!==c.dy)this.assistAt=w.time+125;
      this.walk=c;
      c={...c,assist:w.time>=this.assistAt};
    }else if(c.type==='stop'||c.type==='move')this.walk=null;
    if(c.type==='stop'&&w.paths.get(id)?.step&&p.next<=w.time)return;
    const {casting,warp}=p;
    w.command(id,c);
    if(p.warp!==warp||p.casting&&p.casting!==casting)this.walk=null;
  }
  advance(ms,update){
    const w=this.world,p=this.player;
    this.elapsed+=Math.max(0,Math.min(100,ms-(this.last??ms)));
    this.last=ms;
    while(this.elapsed>=50){
      this.elapsed-=50;
      if(this.walk&&!p.casting&&p.next<=w.time+50)this.command(this.walk);
      w.tick();
      update();
    }
    return w.time+this.elapsed;
  }
  snapshot(){
    const state=this.world.snapshot();
    state.players[0].next=this.player.next;
    return {id,state,saved:this.saved};
  }
}
