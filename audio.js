// Everything one hears: the recorded sounds, their place in the room, the music and the air.
import {REST,cues,loadBank,loadLands,pick} from './sounds.js'
import {createScore} from './score.js'
const clamp = x => Math.max(0, Math.min(1, x))
// The clips are all equally loud, with room above them for their first strike.
const LIFT = 1.3
// Seconds of echo, its loudness and how bright it stays.
const ROOMS = {open:[.5,.05,.35], wood:[.8,.09,.3], hall:[2.1,.26,.42], tomb:[2.7,.3,.22], marsh:[1.1,.13,.18], snow:[1.5,.12,.62], rift:[3.2,.34,.3]}
function echo(ac, seconds, bright) {
  const n=Math.floor(ac.sampleRate*seconds), buffer=ac.createBuffer(2,n,ac.sampleRate)
  for (let k=0;k<2;k++) {
    const d=buffer.getChannelData(k)
    let low=0
    for (let i=0;i<n;i++) {
      const t=i/n
      // The high tones die first.
      low+=(Math.random()*2-1-low)*(bright+(1-bright)*.5*(1-t)**6)
      d[i]=low*(1-t)**3.2*(i<ac.sampleRate*.012?i/(ac.sampleRate*.012):1)
    }
  }
  return buffer
}

export function soundBank() {
  let ac, output, noise, voices = 0, volume = .72, muted = false
  // dry and wet: near sounds, and the same sounds thrown back by the walls of the place.
  let dry, wet, room, bed, score, roomKind = ''
  const ear = {x:0,y:0}
  let musicOn = true
  const recent = new Map(), lastClip = new Map()
  let bank = null, lands = null
  function gain() {
    if (output) output.gain.setTargetAtTime(muted ? 0 : volume, ac.currentTime, .02)
  }
  async function unlock() {
    try {
      if (!ac) {
        const Engine = window.AudioContext || window.webkitAudioContext
        if (!Engine) return false
        // An iPhone in silent mode mutes a page's sound unless the page says it plays media.
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch {}
        ac = new Engine()
        output = ac.createGain()
        const limiter = ac.createDynamicsCompressor()
        // It only catches the peaks, so that a single blow keeps its snap.
        limiter.threshold.value = -11
        limiter.knee.value = 9
        limiter.ratio.value = 9
        limiter.release.value = .16
        dry = ac.createGain()
        room = ac.createConvolver()
        wet = ac.createGain()
        wet.gain.value = 0
        dry.connect(limiter)
        dry.connect(wet).connect(room).connect(limiter)
        limiter.connect(output).connect(ac.destination)
        gain()
        score = createScore(ac, output)
        score.enable(musicOn)
        // Recorded sounds. Until they arrive, or without them, the tones below play.
        loadBank(ac).then(b => { bank = b; return loadLands(ac) }).then(b => { lands = b })
        noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
        const samples = noise.getChannelData(0)
        for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1
        // Distant flame bed with irregular short crackles.
        const hiss = ac.createBufferSource(), low = ac.createBiquadFilter()
        low.frequency.value = 440
        bed = ac.createGain()
        bed.gain.value = .043
        hiss.buffer = noise
        hiss.loop = true
        hiss.connect(low).connect(bed).connect(dry)
        hiss.start()
        setInterval(() => {
          if (ac.state === 'running' && !muted && !document.hidden && bed.gain.value > .02 && Math.random() < .33)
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
    env.connect(dry)
    start(node, when, length+.01)
  }
  const silent = () => muted || !volume || ac?.state !== 'running' || document.hidden
  // Plays the recorded layers of one game event. Returns false when there are none.
  // at: where it happens, in world pixels. Without it the sound is right here.
  function sample(event, delay=0, level=1, at=null) {
    if (silent()) return true
    let side=0
    if (at) {
      const dx=at.x-ear.x, dy=(at.y-ear.y)*1.7, far=Math.hypot(dx,dy)
      side=clamp((dx/760+1)/2)*1.6-.8
      level*=1/(1+(far/620)**2)
      if (level<.02) return true
    }
    if (!bank) return false
    const list = cues(event)
    for (const {id,gain,delay:wait,rate} of list) {
      const when = ac.currentTime + delay + wait/1000
      // One blow that strikes a crowd must not add up to a roar.
      // In a big fight the faint ones go first.
      if (voices >= 24 || voices >= 12 && gain*level < .28 || Math.abs(when - (recent.get(id) ?? -1)) < (REST[id] || .05)) continue
      const clip = pick(id, lastClip.get(id)), from = bank.offsets[clip] ? bank : lands?.offsets[clip] ? lands : null
      if (!from) continue
      const cut = from.offsets[clip]
      recent.set(id,when); lastClip.set(id,clip)
      const src = ac.createBufferSource(), vol = ac.createGain()
      src.buffer = from.buffer
      src.playbackRate.value = rate[0] + Math.random()*(rate[1]-rate[0])
      vol.gain.value = gain*level*LIFT
      if (side && ac.createStereoPanner) {
        const pan = ac.createStereoPanner()
        pan.pan.value = side
        src.connect(vol).connect(pan).connect(dry)
      } else src.connect(vol).connect(dry)
      voices++
      src.onended = () => { voices-- }
      src.start(when, cut[0]+from.shift, cut[1])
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
  const thump = delay => { if (!silent()) note(104,38,.3,.3,delay) }
  // Where the hero stands and what is around her: the music, the air and the echo follow.
  function scene(s) {
    ear.x=s.x; ear.y=s.y
    if (!ac) return
    if (s.room!==roomKind) {
      roomKind=s.room
      const [seconds,level,bright]=ROOMS[s.room]||ROOMS.open
      wet.gain.setTargetAtTime(0, ac.currentTime, .05)
      setTimeout(() => {
        if (roomKind!==s.room) return
        room.buffer=echo(ac,seconds,bright)
        wet.gain.setTargetAtTime(level, ac.currentTime, .4)
      },260)
    }
    bed.gain.setTargetAtTime(.043*s.fire, ac.currentTime, .6)
    score.play(s, muted||!volume)
  }
  return { unlock, sample, scene, music(v) { musicOn=v; score?.enable(v) }, get score() { return score }, thump, play, mute(b) { muted=!!b; gain() }, volume(v) { if (Number.isFinite(v)) volume=clamp(v); gain() } }
}
