import * as spells from '../spells.js'
import {soundBank} from '../audio.js'
import {landOf,planAt} from './lands.js'
import {aside,treasure} from './render.js'
// All timings use the presentation clock. No spell results are predicted here.
const clamp = x => Math.max(0, Math.min(1, x))
const ink = {
  fire:'#ff7125', light:'#62a8ff', ice:'#70dfff', turn:'#ffd45b',
  summon:'#43f2e3', level:'#ffdf76', heal:'#66ffac', drink:'#7dffbd',
  attack:'#ffeacf', hurt:'#ff6358', drain:'#58acff', loot:'#ffde70',
  pickup:'#ffde70', miss:'#c0b6ad', kill:'#bcc9df', cast:'#b5deff',
  siphon:'#ff8fae', chain:'#d9c8ff', root:'#c2ef8a', rally:'#ffd98a', mend:'#8dffa6', meteor:'#ff9b3d', bolt:'#dfe6ee',
  venom:'#b6f26a', nova:'#8fdcff',
  blast:'#ff9b3d', blaze:'#ff7125', frost:'#70dfff', aegis:'#ffd98a', rise:'#9a7cff'
}
const projectiles = new Set(['fire','light','ice'])

// What is under her boots. The village square and the castle have stone floors.
function floor(x,y,map) {
  const tx=x/96+y/48, ty=y/48-x/96, land=landOf(Math.round(tx),Math.round(ty)), plan=planAt(Math.round(tx),Math.round(ty))
  if (map?.[Math.round(ty)]?.[Math.round(tx)]==='w') return 'water'
  if (plan==='c' || plan==='p' || land==='village' && Math.hypot(tx-16,ty-16)<4) return 'stone'
  return land==='frost' ? 'snow' : 'grass'
}
// These come from the rules, not from a blow. They have a sound and their own picture in omens.js.
const signs = new Set(['crack','howl','drift','omen','burst','ambush','shield','block','roar','fade','rift','riftopen','riftclose','stone','dodge','graze','boon','triumph','rival','revenge','round','teleport'])

function label(e) {
  const v=e.value
  switch(e.type) {
    case 'turn': return 'Slain!'
    case 'level': return 'Level up'
    case 'miss': return e.text || 'Resisted'
    case 'drink': case 'heal': return v>0 ? '+'+v+' HP' : ''
    case 'drain': return v>0 ? '+'+v+' MP' : ''
    case 'fire': case 'ice': case 'light': case 'attack': case 'hurt':
    case 'siphon': case 'chain': case 'root': case 'bolt': case 'venom': return v>0 ? '−'+v : ''
    default: return ''
  }
}

// Effects keep their place in world pixels, taken from where the actors are drawn.
const tint = (e) => e.type !== 'drink' ? ink[e.type] : /blue/i.test(e.item) ? '#6fb4ff' : /green/i.test(e.item) ? '#8df58f' : '#ff8f7a'

export function createFX() {
  const audio=soundBank(), voiced=new Map(), effects=[], loot=[], scars=[], spots=new Map(), tips=new Map(), cold=new Map()
  let shock=0, impact=0, serial=0, hero='', foot=0
  spells.loadArt()
  const spot=(id,x,y) => spots.get(id) || {x:(x-y)*48,y:(x+y)*24}
  function begin(type,e,now,delay=0,extra) {
    // What is drawn may differ from what happened: a hit by a spirit still counts as a hit.
    effects.push({type:extra?.shot&&extra.shot!=='arrow'?extra.shot:type,e,now,delay,duration:spells.lasts[extra?.shot]??spells.lasts[type]??600,seed:++serial%97,text:label(e),color:tint(e),...extra})
    if (effects.length>48) effects.shift()
  }
  const fx={
    reduced:false, unlock:audio.unlock,
    mute:audio.mute, volume:audio.volume, music:audio.music, scene:audio.scene,
    // A page turns, a list opens.
    page() { audio.sample({type:'page'}) },
    get score() { return audio.score },
    // A falling body or a loose bone touches the ground.
    contact(matter,hit,by,at) {
      const level=Math.min(1,.25+hit.speed/700)
      audio.sample(matter==='slime'?{type:'attack',kind:'slime'}:
        {type:'contact',kind:matter==='bone'?'skeleton':matter==='metal'?'boss':'zombie'},0,matter==='slime'?level*.35:level,at)
    },
    push(events,meId) {
      const now=performance.now()
      const flights = new Map()
      hero=meId
      let gathered=0
      const group=events.some(e => e.type==='mend')
      const many=events.filter(e => e.type==='pickup').length>2
      for (const e of events) {
        // A spell on a place carries its own picture. The blows it deals follow as ordinary hits.
        const type=e.type==='blast'?e.skill:e.type
        if(type==='enhance'||type==='break'){
          if(e.source===meId){const as=e.success?'enhance':'break';audio.sample({type:as})||audio.play(as)}
          continue
        }
        if (signs.has(type)) {
          const by=type==='omen'||type==='ambush'||type==='roar'||type==='howl'||type==='drift'||type==='dodge'?spots.get(e.source):null
          audio.sample({type,look:e.look},0,1,type==='teleport'?null:by||{x:(e.x-e.y)*48,y:(e.x+e.y)*24})
          if (['stone','riftopen','riftclose'].includes(type)) audio.score?.rest(2.6)
          if (type==='burst'||type==='roar'||type==='riftopen') {
            const near=spots.get(meId)
            if (near && Math.hypot(near.x-(e.x-e.y)*48,near.y-(e.x+e.y)*24)<520) { impact=now; shock=type==='roar'?5:3 }
          }
          continue
        }
        if (!Object.hasOwn(ink,type) || !Number.isFinite(e.x) || !Number.isFinite(e.y)) continue
        if (type==='drain' && !e.value) continue
        if (type==='pickup') {
          // A pile comes in as a short stream, not all at once.
          const wait=(gathered++)*45
          if (gathered<=12) loot.push({e,at:now+wait})
          if (!many || gathered===1)
            audio.sample({type:'loot',item:e.item,sweep:many},(wait+260)/1000)||audio.play('loot',e.item,(wait+260)/1000)
          continue
        }
        const look=type==='bolt'?e.look:e.bolt, shot=e.arrow||look==='archer'?'arrow':look
        const travel=shot?spells.travel.shot:type==='meteor'?spells.travel.meteor:e.area&&e.target?0:spells.travel[type]||0
        const burst=type!=='meteor'&&e.area&&e.target?spells.travel[e.area]||spells.travel.fire:e.hop?e.hop*90:0
        const pet=String(e.source).startsWith('pet:')
        if (projectiles.has(type)||e.hop) flights.set(e.target, travel||burst)
        const contact=type==='attack'||type==='hurt'&&e.source!==e.target
        if(contact||shot)flights.set(e.target,travel||130)
        const delay = travel || burst || (contact?130:0) || (type==='kill' ? flights.get(e.target) :
          type==='loot' ? flights.get(e.source) : 0) || 0
        // The charge is drawn on the caster, not as an event.
        if (type!=='cast') {
          begin(type,e,now,delay,{flies:!!travel,shot,pet,small:group&&type==='heal',tip:e.source===meId||!shot?tips.get(e.source):null})
          if (spells.marks[type] && !burst) {
            scars.push({type,e,at:now+delay})
            if (scars.length>14) scars.shift()
          }
        }
        const here=spots.get(e.source)||{x:((e.fromX??e.x)-(e.fromY??e.y))*48,y:((e.fromX??e.x)+(e.fromY??e.y))*24}, there=spots.get(e.target)||{x:(e.x-e.y)*48,y:(e.x+e.y)*24}
        if (projectiles.has(type)&&!burst || e.type==='blast') audio.sample({type:'cast',skill:e.type==='blast'?type:spells.kin[type]||type},0,1,here)||audio.play('release')
        if (type==='rise') continue
        const when=type==='drain'?0:e.type==='blast'&&type!=='meteor'?.12:delay/1000
        if (type==='cast') {
          audio.sample({type:'charge',skill:e.skill},0,1,here)||audio.play(type)
          if (e.skill==='turn'||e.skill==='meteor') audio.sample({type:'cast',skill:e.skill},0,.7,here)
        } else {
          // The fall of the enemy has its own event, so the blow leaves it out.
          const hit=type==='hurt'&&e.target!==meId
          audio.sample({type:hit?'attack':type==='hurt'&&e.source===e.target?'poison':e.type,big:e.big,skill:e.skill,kind:hit?'pet':e.kind,elite:e.elite,by:e.by,item:e.item,look:e.look,heavy:e.heavy&&!pet,hop:e.hop},when,pet||hit?.45:e.hop?.6:group&&type==='heal'?.35:1,there)||audio.play(spells.kin[type]||type,e.item,when)
          if (e.heavy) audio.thump(when)
          if (type==='level'&&e.target===meId) audio.score?.rest(2.2)
          // A rare find rings out by itself once it has landed.
          if (type==='loot' && e.rare) audio.sample({type:'rare'},when+.2,1,there)||audio.play('rare',e.item,when+.2)
        }
        if ((e.source===meId || e.target===meId) && (e.heavy || ['fire','ice','turn','blaze','frost','meteor','nova'].includes(type)&&!pet)) {
          impact=now+delay
          shock=type==='meteor'||type==='nova'?6:e.heavy?4:type==='turn'?3:2
        }
      }
    },
    shake(ms) {
      const age=ms-impact, a=fx.reduced || age<0 ? 0 : shock*clamp(1-age/(shock*40))
      return {x:Math.sin(age*.31)*a,y:Math.cos(age*.19)*a*.66}
    },
    // Below the actors, in world pixels.
    ground(c,iso,ms) {
      spells.saving(fx.lowPower)
      c.save()
      for (let i=scars.length-1;i>=0;i--) {
        const s=scars[i],age=ms-s.at
        if (age>spells.marks[s.type]) { scars.splice(i,1); continue }
        if (age<0) continue
        s.p||={...spot(s.e.target,s.e.x,s.e.y)}
        spells.mark(c,s.type,s.p.x,s.p.y,age)
      }
      for (const t of tips.values()) if (t.skill && ms-t.ms<90) spells.chargeGround(c,t.skill,t.charge,t.release,t.x,t.y,ms)
      for (const f of effects) {
        const a=ms-f.now, b=a-f.delay
        if (a<0 || b<0&&!f.flies || b>f.duration || f.shot==='arrow') continue
        spells.ground(c,f,spot(f.e.source,f.e.fromX??f.e.x,f.e.fromY??f.e.y),spot(f.e.target,f.e.x,f.e.y),a,b,ms,fx.reduced)
      }
      for (const [id,k] of cold) {
        if (ms-k.ms>90 || k.done) {
          // It has thawed or died: the ice bursts.
          cold.delete(id)
          if (ms>k.at) begin('thaw',{type:'thaw',target:id,x:0,y:0},ms,0,{fixed:{x:k.x,y:k.y}})
        } else spells.prison(c,'back',k.x,k.y,ms-k.at,k.scale)
      }
      c.restore()
    },
    // On top of one actor, with its feet at the origin. e holds its drawn position.
    actor(c,a,ms,time,spell,e) {
      let s=spots.get(a.id)
      if (!s) {
        if (spots.size>300) { spots.clear(); tips.clear() }
        spots.set(a.id,s={x:0,y:0})
      }
      s.x=e.x; s.y=e.y
      if (a.id===hero && e.moving && a.kind==='mage') {
        // A foot lands twice in each stride.
        const step=Math.floor(e.phase/Math.PI+.5)%2
        if (step!==foot) { foot=step; audio.sample({type:'step',surface:floor(e.x,e.y,fx.map)}) }
      }
      const voice=a.maxHp&&!a.owner&&a.kind!=='mage'&&(a.look||a.kind)
      if (voice && !a.hidden) {
        // One of the crowd speaks at a time, and never often.
        const next=voiced.get(voice)??voiced.set(voice,ms+1500+Math.random()*5000).get(voice)
        if (ms>next) { voiced.set(voice,ms+5000+Math.random()*9000); audio.sample({type:'voice',kind:voice},0,1,s) }
      }
      if (spell) {
        const side=Math.sign(Math.round(Math.cos(e.angle)*4)), t=tips.get(a.id)||{}
        const head=e.tip||{x:side*20,y:-84}
        Object.assign(t,{skill:spell.look||spell.skill,charge:spell.charge,release:spell.release,x:e.x,y:e.y,ms,head})
        tips.set(a.id,t)
        c.save()
        c.globalAlpha=fx.reduced?.6:1
        if (!spell.release) spells.charge(c,t.skill,spell.charge,head.x,head.y,ms,fx.reduced)
        c.restore()
      }
      if (a.rallyUntil>time) { c.save(); spells.banner(c,ms,a.rallyUntil-time); c.restore() }
      if (a.rootUntil>time) { s.bound||=ms; c.save(); spells.bind(c,0,0,ms,a.rootUntil-time,ms-s.bound); c.restore() }
      else s.bound=0
      if (a.aegisUntil>time) { c.save(); spells.shell(c,ms,a.aegisUntil-time); c.restore() }
      if (a.frozenUntil>time) {
        let k=cold.get(a.id)
        if (!k) cold.set(a.id,k={at:ms+spells.travel.ice})
        const scale=a.kind==='boss'?1.5:a.kind==='slime'?.75:1
        Object.assign(k,{x:e.x,y:e.y,ms,scale})
        c.save(); spells.prison(c,'front',0,0,ms-k.at,scale,a.frozenUntil-time); c.restore()
      } else {
        const k=cold.get(a.id)
        if (k) k.done=true
        if (a.slowUntil>time) { c.save(); spells.chill(c,0,0,ms); c.restore() }
      }
    },
    // The light that spells throw on the ground.
    lights(add,ms) {
      for (const f of effects) {
        const a=ms-f.now, b=a-f.delay, color=spells.hue[f.type]
        if (!color || a<0 || f.shot==='arrow' || b>f.duration || f.type==='loot' || f.type==='kill' && b<0) continue
        const at=f.fixed||spot(f.e.target,f.e.x,f.e.y)
        if (b<0) {
          if (!f.flies) continue
          const from=spot(f.e.source,f.e.fromX??f.e.x,f.e.fromY??f.e.y), p=f.type==='meteor'?1:clamp(a/f.delay)
          add(from.x+(at.x-from.x)*p,from.y+(at.y-from.y)*p-20,f.type==='meteor'?160+300*clamp(a/f.delay):190,color,.85)
        } else {
          const big=f.type==='meteor'||f.type==='nova'||f.type==='blaze'||f.type==='frost'
          add(at.x,at.y-20,big?520:projectiles.has(f.type)?300:220,color,(big?1.25:projectiles.has(f.type)?1.05:.6)*(1-b/f.duration)**1.6)
        }
      }
    },
    // Above everything, in screen space.
    draw(c,project,ms,scale) {
      spells.saving(fx.lowPower)
      const place=p => project(p.x/96+p.y/48,p.y/48-p.x/96)
      for (let i=effects.length-1;i>=0;i--) {
        const f=effects[i], {e,delay,duration}=f
        const a=ms-f.now, b=a-delay
        if (b>=Math.max(duration,f.text?820:0)) { effects.splice(i,1); continue }
        if (a<0 || b<0&&!f.flies) continue
        const at=f.fixed||spot(e.target,e.x,e.y), end=place(at)
        // Lightning that leaps on starts at the last one it struck.
        const from=e.hop?{x:(e.fromX-e.fromY)*48,y:(e.fromX+e.fromY)*24}:spot(e.source,e.fromX??e.x,e.fromY??e.y)
        const head=f.type==='drain'||e.hop?{x:0,y:-37}:f.tip?.head||{x:0,y:-60}
        const start={x:from.x+head.x-at.x,y:from.y+head.y-at.y}
        if (b>=0) f.held??=cold.has(e.target)
        c.save()
        c.translate(end.x,end.y)
        c.scale(scale,scale)
        c.globalAlpha=fx.reduced ? .6 : 1
        if (f.shot==='arrow') { if (b<0) arrow(c,start,clamp(a/delay)); else spells.impact(c,f,start,b,ms,fx.reduced) }
        else if (b<0) spells.flight(c,f,start,a,ms,fx.reduced)
        else if (b<duration) spells.impact(c,f,start,b,ms,fx.reduced)
        if (e.heavy) spells.heavy(c,f.type,start,b,fx.reduced)
        c.restore()
      }
      // Loot flies to whoever picked it up.
      for (let i=loot.length-1;i>=0;i--) {
        const {e,at}=loot[i], t=(ms-at)/420
        if (t>=1) { loot.splice(i,1); continue }
        if (t<0) continue
        const o=aside(e.source), a=place({x:(e.fromX-e.fromY)*48+o.x,y:(e.fromX+e.fromY)*24+o.y}), b=place(spot(e.target,e.x,e.y)), q=t*t
        c.save()
        c.translate(a.x+(b.x-a.x)*q,a.y+(b.y-a.y)*q-(Math.sin(Math.PI*t)*46+34*q)*scale)
        c.scale(scale,scale)
        c.globalCompositeOperation='lighter'
        c.fillStyle=e.item==='gold'?'#ffb52e4d':'#4db8ff4d'
        c.beginPath();c.arc(0,-6,13,0,7);c.fill()
        c.globalCompositeOperation='source-over'
        c.scale(1.15-.45*q,1.15-.45*q)
        treasure(c,{item:e.item,x:0,flying:true},ms)
        c.restore()
      }
      // Numbers go last so that no flame can hide them.
      for (const f of effects) {
        const b=ms-f.now-f.delay
        if (!f.text || b<0) continue
        const end=place(spot(f.e.target,f.e.x,f.e.y)), kind=f.type, heavy=kind==='turn'||kind==='level'
        const t=clamp(b/(heavy?1180:820)), hit=projectiles.has(kind)
        c.save()
        c.translate(end.x,end.y)
        c.scale(scale,scale)
        c.globalAlpha=clamp((1-t)*3.8)
        if (f.e.heavy&&!f.pet) c.scale(1.35,1.35)
        // The squad's numbers stay small and beside each other, so that the mage's own stand out.
        if (f.pet) { c.translate((f.seed%5-2)*23,f.seed%3*11-12); c.scale(.72,.72); c.globalAlpha*=.8 }
        const bounce=fx.reduced ? 0 : Math.sin(Math.PI*t)*(hit?37:19)
        const pop=fx.reduced ? 0 : heavy ? Math.sin(Math.min(1,t*4)*Math.PI)*.35 : hit ? .7*(1-clamp(b/140))**2 : 0
        c.translate(heavy&&!fx.reduced?4*Math.sin(t*44)*(1-t)**5:0,-67-34*t-bounce)
        c.scale(1+pop,1+pop)
        c.font=heavy?'900 25px serif':hit?'900 20px sans-serif':'bold 18px sans-serif'
        c.textAlign='center'
        c.lineJoin='round'
        c.strokeStyle='#130f18'
        c.lineWidth=4
        c.strokeText(f.text,0,0)
        c.fillStyle={fire:'#ffb44e',ice:'#a8e6ff',light:'#a9d2ff',attack:'#fff'}[kind]||f.color
        c.fillText(f.text,0,0)
        c.restore()
      }
    }
  }
  return fx
}
function arrow(c,start,p) {
  if (p<.45) return
  const q=(p-.45)/.55, x=start.x*(1-q), y=start.y*(1-q)-36*q
  c.translate(x,y)
  c.rotate(Math.atan2(-36-start.y,-start.x))
  c.fillStyle='#ebc983';c.fillRect(-29,-1,29,2)
  c.fillStyle='#fff1bf';c.beginPath();c.moveTo(6,0);c.lineTo(-4,-3.5);c.lineTo(-4,3.5);c.fill()
}
