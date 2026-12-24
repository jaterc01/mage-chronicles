import * as spells from './spells.js'
import {cues,loadBank,pick} from './sounds.js'
import {aside,treasure} from './render.js'
// All timings use the presentation clock. No spell results are predicted here.
const clamp = x => Math.max(0, Math.min(1, x))
const ink = {
  fire:'#ff7125', light:'#62a8ff', ice:'#70dfff', turn:'#ffd45b',
  summon:'#43f2e3', level:'#ffdf76', heal:'#66ffac', drink:'#7dffbd',
  attack:'#ffeacf', hurt:'#ff6358', drain:'#58acff', loot:'#ffde70',
  pickup:'#ffde70', miss:'#c0b6ad', kill:'#bcc9df', cast:'#b5deff',
  siphon:'#ff8fae', chain:'#d9c8ff', root:'#c2ef8a', rally:'#ffd98a', mend:'#8dffa6', meteor:'#ff9b3d', bolt:'#dfe6ee',
  blast:'#ff9b3d', blaze:'#ff7125', frost:'#70dfff', aegis:'#ffd98a', rise:'#9a7cff'
}
const projectiles = new Set(['fire','light','ice'])

function soundBank() {
  let ac, output, noise, voices = 0, volume = .72, muted = false
  const recent = new Map(), lastClip = new Map()
  let bank = null
  function gain() {
    if (output) output.gain.setTargetAtTime(muted ? 0 : volume, ac.currentTime, .02)
  }
  async function unlock() {
    try {
      if (!ac) {
        const Engine = window.AudioContext || window.webkitAudioContext
        if (!Engine) return false
        ac = new Engine()
        output = ac.createGain()
        const limiter = ac.createDynamicsCompressor()
        limiter.threshold.value = -15
        limiter.ratio.value = 6
        output.connect(limiter).connect(ac.destination)
        gain()
        // Recorded sounds. Until they arrive, or without them, the tones below play.
        loadBank(ac).then(b => { bank = b })
        noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
        const samples = noise.getChannelData(0)
        for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1
        // Distant flame bed with irregular short crackles.
        const hiss = ac.createBufferSource(), bed = ac.createGain(), low = ac.createBiquadFilter()
        low.frequency.value = 440
        bed.gain.value = .043
        hiss.buffer = noise
        hiss.loop = true
        hiss.connect(low).connect(bed).connect(output)
        hiss.start()
        setInterval(() => {
          if (ac.state === 'running' && !muted && !document.hidden && Math.random() < .33)
            note(1100, 300, .04 + Math.random()*.06, .022, 0, 'noise')
        }, 413)
        document.addEventListener('visibilitychange', () => {
          if (document.hidden && ac.state === 'running') ac.suspend().catch(() => {})
          else if (!document.hidden) void unlock()
        })
      }
      if (ac.state !== 'running') {
        await Promise.race([ac.resume(),new Promise(resolve => setTimeout(resolve,1200))])
      }
      return ac.state === 'running'
    } catch { return false }
  }
  async function loadSound(id, urls) {
    if (!ac) return false
    for (const url of urls) {
      try {
        const response = await fetch(url)
        if (!response.ok) continue
        const result = await Promise.race([
          ac.decodeAudioData(await response.arrayBuffer()),
          new Promise(resolve => setTimeout(() => resolve(null),3000))
        ])
        if (!result) continue
        clips.set(id, result)
        return true
      } catch { /* Try another codec, then retain the synthesized sound. */ }
    }
    return false
  }
  function start(node, when, duration) {
    voices++
    node.onended = () => { voices-- }
    node.start(when)
    node.stop(when + duration)
  }
  function note(hz, end, length, amp, delay=0, wave='sine') {
    if (voices >= 12) return
    const when = ac.currentTime + delay
    const env = ac.createGain()
    let node, freq
    if (wave === 'noise') {
      node = ac.createBufferSource()
      node.buffer = noise
      const filter = ac.createBiquadFilter()
      filter.type = 'bandpass'
      freq = filter.frequency
      node.connect(filter).connect(env)
    } else {
      node = ac.createOscillator()
      node.type = wave
      freq = node.frequency
      node.connect(env)
    }
    freq.setValueAtTime(hz, when)
    freq.exponentialRampToValueAtTime(end, when + length*.8)
    env.gain.setValueAtTime(.0001, when)
    env.gain.linearRampToValueAtTime(amp, when + Math.min(.012,length/5))
    env.gain.exponentialRampToValueAtTime(.0001, when+length)
    env.connect(output)
    start(node, when, length+.01)
  }
  const silent = () => muted || !volume || ac?.state !== 'running' || document.hidden
  // Plays the recorded layers of one game event. Returns false when there are none.
  function sample(event, delay=0, level=1) {
    if (silent()) return true
    if (!bank) return false
    const list = cues(event)
    for (const {id,gain,delay:wait,rate} of list) {
      const when = ac.currentTime + delay + wait/1000
      // One blow that strikes a crowd must not add up to a roar.
      if (voices >= 24 || Math.abs(when - (recent.get(id) ?? -1)) < .05) continue
      const clip = pick(id, lastClip.get(id)), at = bank.offsets[clip]
      if (!at) continue
      recent.set(id,when); lastClip.set(id,clip)
      const src = ac.createBufferSource(), vol = ac.createGain()
      src.buffer = bank.buffer
      src.playbackRate.value = rate[0] + Math.random()*(rate[1]-rate[0])
      vol.gain.value = gain*level
      src.connect(vol).connect(output)
      voices++
      src.onended = () => { voices-- }
      src.start(when, at[0]+bank.shift, at[1])
    }
    return list.length>0
  }
  function play(type, item, delay=0) {
    if (silent() || voices >= 12) return
    const t = ac.currentTime
    if (t - (recent.get(type) ?? -1) < (type === 'loot' ? .1 : .035)) return
    recent.set(type,t)
    const tone = (a,b,d,v,dt=0,w='sine') => note(a,b,d,v,delay+dt,w)
    const air = (a,b,d,v) => tone(a,b,d,v,0,'noise')
    const bells = (notes,step=.055,amp=.1) => notes.forEach((n,i) => tone(n,n*.998,.52,amp,i*step))
    switch(type) {
      case 'cast': tone(246,494,.34,.069); tone(370,740,.32,.04); break
      case 'release': air(350,2000,.22,.14); break
      case 'fire': air(1350,100,.62,.49); tone(156,38,.34,.32); break
      case 'light': tone(1240,620,.18,.08); bells([880,1320],.026,.06); break
      case 'ice': air(3200,700,.32,.18); bells([1480,1976,1109,1661],.026,.047); break
      case 'turn': air(2500,180,.46,.36); tone(190,47,.44,.27); bells([659,988,1319,1975],.032,.093); break
      case 'drain': tone(260,1050,.44,.103,.06); tone(390,1575,.46,.043,.08); break
      case 'attack': air(800,170,.12,.3); tone(225,78,.18,.22,0,'triangle'); break
      case 'hurt': air(740,80,.19,.24); tone(125,49,.24,.21); break
      case 'heal': bells([440,554,659,880]); break
      case 'drink': tone(620,150,.13,.094); tone(300,590,.16,.082,.11); break
      case 'summon': tone(105,210,.65,.17); bells([277,415,554]); break
      case 'miss': air(500,130,.18,.13); break
      case 'level': bells([392,494,587,784,988,1175],.09,.13); break
      case 'enhance': tone(330,990,.32,.065); bells([659,988,1319],.07,.095); break
      case 'break': air(2900,130,.47,.34); tone(260,46,.38,.16); break
      case 'rare': bells([1175,1568,1976,2349,3136],.075,.12); tone(196,392,.9,.09,.02); break
      case 'loot':
        if (item === 'gold') bells([1318,1760],.055,.065)
        else if (/Scroll|book|home|blink/.test(item)) { air(1500,500,.24,.13); bells([659,988]) }
        else bells([880,1175],.05,.073)
    }
  }
  // A deep push under a heavy blow.
  const thump = delay => { if (!silent()) note(118,34,.34,.42,delay) }
  return { unlock, sample, thump, play, mute(b) { muted=!!b; gain() }, volume(v) { if (Number.isFinite(v)) volume=clamp(v); gain() } }
}

// The village square and the castle have stone floors.
function paved(x,y) {
  const tx=x/96+y/48, ty=y/48-x/96
  return tx>39 && ty>39 || Math.hypot(tx-16,ty-16)<4
}

function label(e) {
  const v=e.value
  switch(e.type) {
    case 'turn': return '即死！'
    case 'level': return '等級提升'
    case 'miss': return e.text || '抵抗'
    case 'drink': case 'heal': return v>0 ? '+'+v+' HP' : ''
    case 'drain': return v>0 ? '+'+v+' MP' : ''
    case 'fire': case 'ice': case 'light': case 'attack': case 'hurt':
    case 'siphon': case 'chain': case 'root': case 'bolt': return v>0 ? '−'+v : ''
    default: return ''
  }
}

// Effects keep their place in world pixels, taken from where the actors are drawn.
const tint = (e) => e.type !== 'drink' ? ink[e.type] : /blue/i.test(e.item) ? '#6fb4ff' : /green/i.test(e.item) ? '#8df58f' : '#ff8f7a'

export function createFX() {
  const audio=soundBank(), effects=[], loot=[], scars=[], spots=new Map(), tips=new Map(), cold=new Map()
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
    mute:audio.mute, volume:audio.volume,
    // A falling body or a loose bone touches the ground.
    contact(matter,hit) {
      const level=Math.min(1,.25+hit.speed/700)
      audio.sample(matter==='slime'?{type:'attack',kind:'slime'}:
        {type:'contact',kind:matter==='bone'?'skeleton':matter==='metal'?'boss':'zombie'},0,matter==='slime'?level*.35:level)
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
          if(e.source===meId)audio.play(e.success?'enhance':'break')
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
        if (projectiles.has(type)&&!burst || e.type==='blast') audio.sample({type:'cast',skill:spells.kin[type]||type})||audio.play('release')
        if (type==='rise') continue
        const when=type==='drain'?0:e.type==='blast'&&type!=='meteor'?.12:delay/1000
        if (type==='cast') {
          audio.play(type)
          if (e.skill==='turn'||e.skill==='meteor') audio.sample({type:'cast',skill:e.skill},0,.7)
        } else {
          // The fall of the enemy has its own event, so the blow leaves it out.
          const hit=type==='hurt'&&e.target!==meId
          audio.sample({type:hit?'attack':e.type,skill:e.skill,kind:hit?'pet':e.kind,elite:e.elite,by:e.by,item:e.item,look:e.look},when,pet||hit?.45:e.hop?.6:group&&type==='heal'?.35:1)||audio.play(spells.kin[type]||type,e.item,when)
          if (e.heavy) audio.thump(when)
          // A rare find rings out by itself once it has landed.
          if (type==='loot' && e.rare) audio.play('rare',e.item,when+.2)
        }
        if ((e.source===meId || e.target===meId) && (e.heavy || ['fire','ice','turn','blaze','frost','meteor'].includes(type)&&!pet)) {
          impact=now+delay
          shock=type==='meteor'?6:e.heavy?4:type==='turn'?3:2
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
        if (step!==foot) { foot=step; audio.sample({type:'step',surface:paved(e.x,e.y)?'stone':'grass'}) }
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
