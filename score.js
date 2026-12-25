// The music and the air of each land. Pieces cross over, and only the last two stay in memory.
import {AIR,PIECES,PRE} from './score-data.js';

// piece, air, its loudness, the room for echoes, how much of the village fire is heard
export const SCENES={
  village:['village','forest',.34,'open',1],
  forest:['forest','forest',.62,'wood',.15],
  grave:['grave','crypt',.6,'tomb',.35],
  castle:['castle','crypt',.75,'hall',1],
  swamp:['swamp','swamp',.8,'marsh',0],
  frost:['frost','frost',.7,'snow',0],
};
// What should be heard now. Pure, so that it can be tested.
// foe: how near a boss that fights is, in tiles. rift: the same for an open rift.
export function sceneOf({land,storm=false,foe=Infinity,rift=Infinity,camp=Infinity}){
  const [piece,air,airLevel,room,fire]=SCENES[land]||SCENES.forest;
  return {
    piece:rift<=12?'rift':foe<=11?'boss':piece,
    air:land==='frost'&&storm?'storm':air,airLevel:land==='frost'&&storm?.42:airLevel,
    room:rift<=12?'rift':room,fire:Math.max(fire,camp<8?1-camp/8:0),
  };
}

const LEVEL=.7,KEEP=2;
export function createScore(ac,out){
  const bus=ac.createGain(),pieces=ac.createGain(),airs=ac.createGain(),store=new Map(),lanes={};
  let on=true,duck=0;
  pieces.gain.value=LEVEL;pieces.connect(bus);airs.connect(bus);bus.connect(out);
  // Decoded music is large, about 28 MB for a piece, so the oldest one goes.
  function load(file){
    let e=store.get(file);
    if(e)store.delete(file);
    else e=fetch(new URL('./'+file,import.meta.url)).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
      .then(b=>ac.decodeAudioData(b)).catch(()=>{store.delete(file);return null});
    store.set(file,e);
    const music=[...store.keys()].filter(k=>k.startsWith('music'));
    if(music.length>KEEP)store.delete(music[0]);
    const air=[...store.keys()].filter(k=>k.startsWith('air'));
    if(air.length>KEEP)store.delete(air[0]);
    return e;
  }
  // One lane plays one thing. A change waits a moment, so that walking along a border does not flutter.
  function turn(lane,name,level,fade,wait){
    const l=lanes[lane]??={name:null,want:null,since:0,node:null},now=ac.currentTime;
    if(l.want!==name){l.want=name;l.since=now}
    if(l.name===name){l.node?.gain.gain.setTargetAtTime(level,now,.8);return}
    if(l.busy||l.name!==null&&now-l.since<wait)return;
    if(l.missed?.name===name&&now<l.missed.until)return;
    l.busy=true;
    load(name&&(lane==='music'?'music-':'air-')+name+'.mp3').then(buffer=>{
      l.busy=false;
      if(l.want!==name)return;
      if(!buffer){l.missed={name,until:ac.currentTime+20};return}
      const t=ac.currentTime,old=l.node,gain=ac.createGain(),src=ac.createBufferSource();
      if(old){old.gain.gain.cancelScheduledValues(t);old.gain.gain.setTargetAtTime(0,t,fade/3);old.src.stop(t+fade*2)}
      src.buffer=buffer;src.loop=true;src.loopStart=PRE;src.loopEnd=Math.min(buffer.duration,PRE+(lane==='music'?PIECES[name]:AIR));
      gain.gain.value=0;gain.gain.setTargetAtTime(level,t+(old?fade*.25:0),fade/3);
      src.connect(gain).connect(lane==='music'?pieces:airs);src.start(t,PRE);
      l.name=name;l.node={src,gain};
    });
  }
  function hush(lane){
    const l=lanes[lane];if(!l?.node)return;
    const t=ac.currentTime;l.node.gain.gain.setTargetAtTime(0,t,.25);l.node.src.stop(t+1.5);
    lanes[lane]=null;delete lanes[lane];
  }
  return {
    enable(v){on=v;if(!v)hush('music')},
    play(s,silent){
      // Nothing is fetched for a player who has turned the sound off.
      if(silent||ac.state!=='running')return;
      const danger=s.piece==='boss'||s.piece==='rift',leaving=['boss','rift'].includes(lanes.music?.name);
      if(on)turn('music',s.piece,1,danger?1.2:3.2,danger?.4:leaving?7:3);
      turn('air',s.air,s.airLevel,3,1.5);
      pieces.gain.setTargetAtTime(ac.currentTime<duck?LEVEL*.4:LEVEL,ac.currentTime,.35);
    },
    // A short tune of its own stands out better over quiet music.
    rest(seconds){duck=ac.currentTime+seconds},
    get now(){return {piece:lanes.music?.name??null,air:lanes.air?.name??null}},
  };
}
