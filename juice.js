// All timings use the presentation clock. No spell results are predicted here.
const tau = Math.PI * 2
const clamp = x => Math.max(0, Math.min(1, x))
const ink = {
  fire:'#ff7125', light:'#ffdf90', ice:'#70dfff', turn:'#ffd45b',
  summon:'#43f2e3', level:'#ffdf76', heal:'#66ffac', drink:'#7dffbd',
  attack:'#ffeacf', hurt:'#ff6358', drain:'#58acff', loot:'#ffde70',
  miss:'#c0b6ad', kill:'#bcc9df', cast:'#b5deff'
}
const projectiles = new Set(['fire','light','ice'])

function soundBank() {
  let ac, output, noise, voices = 0, volume = .72, muted = false
  const clips = new Map(), recent = new Map()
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
  function play(type, item, delay=0) {
    if (muted || !volume || ac?.state !== 'running' || document.hidden || voices >= 12) return
    const t = ac.currentTime
    if (t - (recent.get(type) ?? -1) < (type === 'loot' ? .1 : .035)) return
    recent.set(type,t)
    const sample = clips.get(type)
    if (sample) {
      const src = ac.createBufferSource()
      src.buffer = sample
      src.connect(output)
      start(src,t+delay,sample.duration)
      return
    }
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
      case 'loot':
        if (item === 'gold') bells([1318,1760],.055,.065)
        else if (/Scroll|book|home|blink/.test(item)) { air(1500,500,.24,.13); bells([659,988]) }
        else bells([880,1175],.05,.073)
    }
  }
  return { unlock, loadSound, play, mute(b) { muted=!!b; gain() }, volume(v) { if (Number.isFinite(v)) volume=clamp(v); gain() } }
}

function halo(c,x,y,r,color,strength=1) {
  const g = c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(.35,color+'77')
  g.addColorStop(1,color+'00')
  const alpha = c.globalAlpha
  c.globalAlpha *= clamp(strength)
  c.fillStyle = g
  c.fillRect(x-r,y-r,2*r,2*r)
  c.globalAlpha = alpha
}

function diamond(c,x,y,w,h,color) {
  c.fillStyle=color
  c.beginPath()
  c.moveTo(x,y-h)
  c.lineTo(x+w,y)
  c.lineTo(x,y+h)
  c.lineTo(x-w,y)
  c.closePath()
  c.fill()
}

function sigil(c,t,color,r) {
  c.save()
  c.scale(1,.5)
  c.rotate(t*1.8)
  c.strokeStyle=color
  c.lineWidth=1.2
  for (const size of [r,r*.84]) {
    c.beginPath()
    c.arc(0,0,size,0,tau)
    c.stroke()
  }
  c.beginPath()
  for (let i=0;i<=5;i++) c.lineTo(r*.8*Math.sin(i*tau*.4),r*.8*Math.cos(i*tau*.4))
  c.stroke()
  for (let i=0;i<10;i++) {
    c.rotate(tau/10)
    diamond(c,r,0,4,2,'#fff6ca')
  }
  c.restore()
}

function beam(c,t,color,up) {
  const h=300*(up ? Math.min(1,t*4) : 1)
  const width=8+Math.sin(t*Math.PI)*31
  const shaft=c.createLinearGradient(-width,0,width,0)
  for (const [p,col] of [[0,color+'00'],[.38,color+'90'],[.5,'#fffee3'],[.62,color+'90'],[1,color+'00']])
    shaft.addColorStop(p,col)
  c.fillStyle=shaft
  c.fillRect(-width,-h,width*2,h)
  for(let i=0;i<10;i++){
    const x=Math.sin(i*1.99)*width
    const y= -h*((i*.19+(up?t:1-t))%1)
    diamond(c,x,y,.9,28,'#fff4af')
  }
  sigil(c,t,color,19+t*56)
  halo(c,0,-24,120,color,.7)
}

function ribbon(c,dx,dy,t,color,drain) {
  const point = u => ({
    x:dx*(1-u)+Math.sin(Math.PI*u)*(drain ? 18 : 0),
    y:dy*(1-u)-Math.sin(Math.PI*u)*(drain ? 68 : 24)-33
  })
  const head=point(t)
  for(let i=12;i>=0;i--){
    const p=point(clamp(t-i*.035)), k=1-i/14
    c.fillStyle=i<3?'#fffbde':color
    c.beginPath()
    c.arc(p.x,p.y,k*(drain?3:6),0,tau)
    c.fill()
    diamond(c,p.x+Math.sin(i*6+t*17)*6,p.y+Math.cos(i*2)*6,1,3*k,color)
  }
  halo(c,head.x,head.y,54,color,.85)
  diamond(c,head.x,head.y,3,14,'#ffffff')
}

function label(e) {
  const v=e.value
  switch(e.type) {
    case 'turn': return '即死！'
    case 'level': return '等級提升'
    case 'miss': return e.text || '抵抗'
    case 'drink': case 'heal': return v>0 ? '+'+v+' HP' : ''
    case 'drain': return v>0 ? '+'+v+' MP' : ''
    case 'fire': case 'ice': case 'light': case 'attack': case 'hurt': return v>0 ? '−'+v : ''
    default: return ''
  }
}

export function createFX() {
  const audio=soundBank(), effects=[]
  let shock=0, impact=0
  const fx={
    reduced:false, unlock:audio.unlock, loadSound:audio.loadSound,
    mute:audio.mute, volume:audio.volume,
    push(events,meId) {
      const now=performance.now()
      const flights = new Map()
      for (const e of events) {
        const type=e.type
        if(type==='enhance'||type==='break'){
          if(e.source===meId)audio.play(e.success?'enhance':'break')
          continue
        }
        if (!Object.hasOwn(ink,type) || !Number.isFinite(e.x) || !Number.isFinite(e.y)) continue
        if (type==='drain' && !e.value) continue
        const travel=e.arrow?290:projectiles.has(type) ? 156 : type==='drain' ? 330 : 0
        if (projectiles.has(type)) flights.set(e.target, travel)
        const contact=type==='attack'||type==='hurt'&&e.source!==e.target
        if(contact)flights.set(e.target,travel||130)
        const delay = travel || (contact?130:0) || (type==='kill' ? flights.get(e.target) :
          type==='loot' ? flights.get(e.source) : 0) || 0
        const color=ink[type==='cast' ? e.skill : type] || ink.cast
        const heavy=type==='turn' || type==='level'
        const duration=heavy ? 1180 : type==='cast' ? 325 : type==='kill' ? 460 : 820
        effects.push({e,color,now,delay,duration,heavy,travel,text:label(e)})
        if (effects.length>48) effects.shift()
        if (projectiles.has(type)) audio.play('release')
        audio.play(type,e.item,type==='drain'?0:delay/1000)
        if ((e.source===meId || e.target===meId) && ['fire','ice','turn'].includes(type)) {
          impact=now+delay
          shock=type==='turn'?3:2
        }
      }
    },
    shake(ms) {
      const age=ms-impact, a=fx.reduced || age<0 ? 0 : shock*clamp(1-age/(shock*40))
      return {x:Math.sin(age*.31)*a,y:Math.cos(age*.19)*a*.66}
    },
    draw(c,project,ms,scale) {
      let budget=fx.reduced||fx.lowPower?48:120
      for (let i=effects.length-1;i>=0;i--) {
        const {e,color,now,delay,duration,heavy,travel,text}=effects[i]
        const type=e.type, elapsed=ms-now
        if (elapsed<delay && !travel) continue
        const stop=fx.reduced ? 0 : type==='turn' ? 60 : type==='fire'||type==='ice' ? 35 : 0
        const t=clamp((elapsed-delay-stop)/duration)
        if (t>=1) { effects.splice(i,1); continue }
        const end=type==='cast' ? project(e.fromX??e.x,e.fromY??e.y) : project(e.x,e.y)
        c.save()
        c.translate(end.x,end.y)
        c.scale(scale,scale)
        c.globalCompositeOperation='lighter'
        c.globalAlpha=(fx.reduced ? .55 : 1)*clamp((1-t)*2)
        if (elapsed<delay && delay>0) {
          const start=project(e.fromX??e.x,e.fromY??e.y)
          if(e.arrow){
            if(elapsed>130){
              const dx=(start.x-end.x)/scale,dy=(start.y-end.y)/scale-14;
              const remaining=(delay-elapsed)/160;
              c.translate(dx*remaining,dy*remaining-35);
              c.rotate(Math.atan2(-dy,-dx));
              c.fillStyle='#ebc983';c.fillRect(-29,-1,29,2);
              diamond(c,0,0,6,3,'#fff1bf');
            }
          }else ribbon(c,(start.x-end.x)/scale,(start.y-end.y)/scale,clamp(elapsed/delay),color,type==='drain')
          c.restore()
          continue
        }
        const rising=heavy || ['heal','drink','summon','drain','cast'].includes(type)
        const y=type==='loot'?-6:-33
        if (heavy) beam(c,t,color,type==='level')
        else if (type==='cast'||type==='summon'||type==='heal') {
          sigil(c,t,color,21+12*t)
          halo(c,0,-42,44,color,.5)
          diamond(c,0,-60-12*t,3,9,'#fffceb')
        } else if (type!=='miss') {
          const radius=type==='fire'?122:type==='ice'?85:47
          halo(c,0,y,radius,color,.82*(1-t)**3)
          if (t<.3) diamond(c,0,y,5*(1-t),23*(1-t*3),'#fff7db')
        }
        const count=Math.min(budget,heavy?30:projectiles.has(type)?21:type==='miss'?0:8)
        budget-=count
        for(let j=0;j<count;j++) {
          const angle=j*2.4, extent=(.5+.5*Math.sin(j*15.23)), k=1-t
          const d=8+extent*(rising?31:74*(1-k**3))
          const px=Math.cos(angle)*d, py=y+Math.sin(angle)*d*.7+(rising?-t*95:58*t*t)
          const size=(1.2+extent*2)*k
          if (type==='ice') {
            c.save()
            c.translate(px,py)
            c.rotate(angle+4*t)
            diamond(c,0,0,size*.85,size*3,'#94dfff')
            diamond(c,0,-size,size*.36,size*1.7,'#ffffff')
            c.restore()
          } else diamond(c,px,py,size*.6,size*1.5,j%4?color:'#fffbe0')
        }
        if(text) {
          c.globalCompositeOperation='source-over'
          c.globalAlpha=clamp((1-t)*3.8)
          const bounce=fx.reduced ? 0 : Math.sin(Math.PI*t)*(projectiles.has(type)?37:19)
          const pop=heavy && !fx.reduced ? Math.sin(Math.min(1,t*4)*Math.PI)*.35 : 0
          c.translate(heavy&&!fx.reduced?4*Math.sin(t*44)*(1-t)**5:0,-67-34*t-bounce)
          c.scale(1+pop,1+pop)
          c.font=heavy?'900 25px serif':'bold 18px sans-serif'
          c.textAlign='center'
          c.lineJoin='round'
          c.strokeStyle='#130f18'
          c.lineWidth=4
          c.strokeText(text,0,0)
          c.fillStyle=projectiles.has(type)?'#ffb44e':type==='attack'?'#fff':color
          c.fillText(text,0,0)
        }
        c.restore()
      }
    }
  }
  return fx
}
