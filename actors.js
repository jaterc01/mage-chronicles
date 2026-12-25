import {paintMage} from './mage.js'
import {onMageAtlasReady,pictureOf} from './mage-atlas.js'
import {smooth,gait} from './pose.js'
import {paintGraveMonster} from './grave-monsters.js'
import {frameOf,isBeastLook} from './monster-atlas.js'

// Coordinates are in world pixels, with the origin between the soles.
const frames = new Map()
// Eight distinct walkers already need 200 poses. A combat burst must not
// evict their entire gait before the next stride.
const strides = new Map()
const shadows = new Map()
const paths = new Map()
let grain
// One fixed texture for all cached poses. No pixel reads during animation.
function weather(c,strength=1) {
  if(!grain){
    grain=document.createElement('canvas')
    grain.width=grain.height=480
    const g=grain.getContext('2d'), pixels=g.createImageData(480,480)
    let seed=173
    for(let i=0;i<pixels.data.length;i+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const v=seed>>>31?246:14
      pixels.data[i]=v;pixels.data[i+1]=v;pixels.data[i+2]=v
      pixels.data[i+3]=(seed>>>24)%35
    }
    g.putImageData(pixels,0,0)
  }
  c.globalAlpha=strength
  c.drawImage(grain,0,0)
  c.globalAlpha=1
}
const dyes = [
  ['#101827','#30476a','#849ab7','#9bdeed','#c6b69d'],
  ['#26121a','#73313a','#be7770','#ffa869','#41302a'],
  ['#0e211e','#28554c','#83a69a','#adeca5','#9e693e'],
  ['#21192c','#594269','#af95be','#e3baff','#211c1a'],
  ['#30231d','#926036','#d3ad75','#ffe79d','#d5c9b5']
]
// Every slot that changes the drawn outfit belongs in the pose key.
const worn = ['hat','robe','cape','weapon','gloves','boots','belt','amulet','ring','shield']
const roles = ['shop','storage','teleport','smith']
const playerDyes = new Map()

// Keep the first five active identities distinct even when their hashes collide.
function dyeFor(id, hash) {
  if (playerDyes.has(id)) {
    const dye = playerDyes.get(id)
    playerDyes.delete(id)
    playerDyes.set(id,dye)
    return dye
  }
  if (playerDyes.size === dyes.length) playerDyes.delete(playerDyes.keys().next().value)
  const used = new Set(playerDyes.values())
  let dye = hash % dyes.length
  while (used.has(dye)) dye = (dye+1)%dyes.length
  playerDyes.set(id,dye)
  return dye
}

const pi=Math.PI
onMageAtlasReady(()=>{
  for(const cache of [frames,strides])for(const key of cache.keys())if(key.startsWith('mage/'))cache.delete(key)
})
// World-pixel bounds [top, half, bottom, roomyTop, roomyHalf] for looks using the new models or aliases.
const LOOK_BOX={
  wolf:  [82, 64, 26,  90,  82],
  hound: [82, 64, 26,  90,  82],
  alpha: [112,84, 36, 122, 108],
  spider:[64, 68, 36,  72,  68],
  matron:[88, 92, 50,  98,  92],
  wraith:[96, 56, 16, 104,  60],
  golem: [128,80, 22, 142,  86],
  rime:  [128,80, 22, 142,  86],
  drake: [118,98, 40, 122, 100],
  knight:[124,74, 19, 124,  92],
  guard: [101,46, 16, 104,  76],
  gator: [92,112, 50, 100, 116],
  sporeling:[96,58,22,112,72],
  sporelet:[58,36,14,68,44],
  marshwisp:[92,40,12,96,48],
  mite:  [84, 78, 38,  90,  82],
  yeti:  [148,96, 44, 150, 104],
  witch: [128,72, 32, 134,  90],
  treant:[186,104,48,190, 128],
  rootking:[242,136,62,247,167],
  wyrm:  [177,147,60, 183, 150],
  sexton:[139,81, 23, 151,  87],
  marshal:[155,93,24, 155, 115],
  jailer:[179,112,31, 199, 120],
  brood: [133,162,72, 145, 168],
  oracle:[173,97, 43, 181, 122],
}
const LOOK_SHADOW={
  wolf:24,hound:24,alpha:32,spider:28,matron:38,wraith:18,golem:31,rime:31,drake:32,knight:24,guard:20,
  gator:34,sporeling:24,sporelet:15,marshwisp:15,mite:28,yeti:36,witch:21,treant:38,rootking:50,wyrm:52,
  sexton:26,marshal:30,jailer:43,brood:49,oracle:28
}
// The marsh light: a small skull in a drop of cold fire. It has no picture file.
function paintWisp(c,phase,idle,attack,hurt){
  const lift=48+Math.sin(phase)*3+idle*4,flare=1+.35*Math.sin(Math.min(1,attack)*Math.PI),dip=hurt*8
  c.save()
  c.translate(0,-lift+dip)
  c.globalCompositeOperation='lighter'
  const halo=c.createRadialGradient(0,0,2,0,0,38*flare)
  halo.addColorStop(0,'#d8fff2');halo.addColorStop(.25,'#4fe8b8b0');halo.addColorStop(.6,'#1f9c8a50');halo.addColorStop(1,'#0c5a6000')
  c.fillStyle=halo;c.beginPath();c.arc(0,0,38*flare,0,pi*2);c.fill()
  for(let i=0;i<4;i++){
    const w=Math.sin(phase*1.0+i*1.7)*6,x=(i-1.5)*6
    const g=c.createLinearGradient(0,-34,0,12)
    g.addColorStop(0,'#2fd8b800');g.addColorStop(.5,'#46e6c088');g.addColorStop(1,'#b8fff0cc')
    c.fillStyle=g;c.beginPath();c.moveTo(x-7,8);c.quadraticCurveTo(x-9+w,-14,x+w*1.4,-36-(i%2)*8);c.quadraticCurveTo(x+9+w,-12,x+7,8);c.closePath();c.fill()
  }
  c.globalCompositeOperation='source-over'
  c.fillStyle='#e9fff4';c.strokeStyle='#0f4a44';c.lineWidth=1.3
  c.beginPath();c.ellipse(0,-1,9.5,9,0,0,pi*2);c.fill();c.stroke()
  c.beginPath();c.moveTo(-5.5,6);c.lineTo(-4.5,12);c.lineTo(4.5,12);c.lineTo(5.5,6);c.closePath();c.fill();c.stroke()
  c.fillStyle='#062c2a'
  c.beginPath();c.ellipse(-3.8,0,2.6,3.1,.2,0,pi*2);c.ellipse(3.8,0,2.6,3.1,-.2,0,pi*2);c.fill()
  c.beginPath();c.moveTo(0,3);c.lineTo(-1.4,6);c.lineTo(1.4,6);c.fill()
  c.lineWidth=.8;c.beginPath();for(const x of [-2,0,2]){c.moveTo(x,8);c.lineTo(x,12)}c.stroke()
  c.fillStyle='#7dffe0';c.beginPath();c.arc(-3.8,.4,1.1,0,pi*2);c.arc(3.8,.4,1.1,0,pi*2);c.fill()
  // The tail and the small bones it carries.
  c.globalCompositeOperation='lighter'
  for(let i=0;i<6;i++){c.globalAlpha=.7-i*.1;c.fillStyle='#6dffd0';c.beginPath();c.arc(Math.sin(phase+i*.8)*(4+i),16+i*5,3.2-i*.4,0,pi*2);c.fill()}
  c.restore()
}
function paintSilhouette(c,look){
  c.save()
  c.fillStyle='#141820'
  c.strokeStyle='#2d3748'
  c.lineWidth=1.2
  c.beginPath()
  if(look==='wolf'||look==='hound'||look==='alpha'){
    const s=look==='alpha'?1.35:1
    c.ellipse(0,-22*s,24*s,14*s,0,0,Math.PI*2)
    c.ellipse(16*s,-36*s,11*s,10*s,0,0,Math.PI*2)
  }else if(look==='spider'||look==='matron'){
    const s=look==='matron'?1.4:1
    c.ellipse(0,-16*s,30*s,14*s,0,0,Math.PI*2)
  }else if(look==='wraith'||look==='sexton'){
    c.moveTo(0,-76);c.quadraticCurveTo(22,-54,18,-10);c.lineTo(-18,-10);c.quadraticCurveTo(-22,-54,0,-76)
  }else if(['golem','rime','yeti','treant','rootking','jailer'].includes(look)){
    c.ellipse(0,-52,32,44,0,0,Math.PI*2)
  }else if(['drake','wyrm','gator','brood','mite','sporeling','sporelet'].includes(look)){
    c.ellipse(0,-34,34,24,0,0,Math.PI*2)
    c.ellipse(14,-64,14,12,0,0,Math.PI*2)
  }else{
    c.ellipse(0,-42,16,38,0,0,Math.PI*2)
  }
  c.fill();c.stroke()
  c.restore()
}

function paint(c,kind,dye,role,angle,phase,idle,cast,attack,hurt) {
  if(kind!=='npc'){
    if(!paintGraveMonster._wired){
      paintGraveMonster._wired=true
      paintGraveMonster.onReady?.(()=>{
        // Only monsters change their looks. Everybody else keeps the finished drawings.
        for(const cache of [frames,strides])for(const key of cache.keys())
          if(!/^(mage|npc)\//.test(key))cache.delete(key)
      })
    }
    if(paintGraveMonster.atlas?.(c,kind,dye,role,angle,phase,idle,attack,hurt))return true
    if(kind==='marshwisp'){paintWisp(c,phase??0,idle,attack,hurt);return true}
    if(isBeastLook(kind)){paintSilhouette(c,kind);return true}
  }
  const boss=kind==='boss', human=kind==='npc'
  const shop=role==='shop', smith=role==='smith', vault=role==='storage', oracle=role==='teleport'
  const pet=kind==='pet', bow=kind==='archer', feral=kind==='ghoul', corpse=kind==='zombie'
  const undead=corpse||feral, bones=!human&&!undead&&!boss
  const [deep,mid,light,jewel,hair]=dyes[dye]
  const dx=Math.cos(angle), front=Math.sin(angle), side=Math.abs(dx), back=front<-.35
  const walking=phase!=null
  const step=walking?Math.cos(phase):0
  const pass=walking?Math.sin(phase):0
  const shoulderSwing=step*.97+pass*.24
  const wristSwing=step*.85+pass*.52
  const recoil=smooth(hurt/.12)*(1-smooth((hurt-.34)/.66))
  const wind=smooth(attack/.26)*(1-smooth((attack-.26)/.16))*(1-recoil)
  const strike=smooth((attack-.26)/.16)*(1-smooth((attack-.42)/.58))*(1-recoil)
  const follow=smooth((attack-.42)/.18)*(1-smooth((attack-.6)/.4))*(1-recoil)
  const reach=strike*7-wind*4-recoil*10
  const turn=1-.4*side, sway=pass*1.65*Math.abs(front)+side*strike*2
  const lean=side*((feral?11:corpse?6:1.2)+(walking?2:0)+reach)+front*(step*1.7+wind*3-strike*3+recoil*3)
  const rise=(walking?pass*pass*1.85-.5-pass*step*.7:idle)-wind*2-strike*1.5-recoil*2.5+cast
  const tilt=shoulderSwing*1.45+wind*3-strike*2+recoil*2.5
  const chestY=front*reach*.5+recoil*1.5
  const sx=boss?1.43:pet?.91:1, sy=boss?1.2:pet?.91:1
  c.lineJoin=c.lineCap='round'
  c.scale(sx,sy)

  function path(s,fill,stroke,w=.65) {
    let p=paths.get(s)
    if(!p){
      p=new Path2D(s)
      // Animated coordinates are unique to each frame. Only keep reusable outlines.
      if(paths.size<512&&!/\.\d{4}/.test(s))paths.set(s,p)
    }
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
  }
  const line=(s,color,w)=>path(s,null,color,w)
  function oval(x,y,a,b,color) {
    c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  function ramp(x,y,u,v,...colors) {
    const g=c.createLinearGradient(x,y,u,v)
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
    return g
  }
  function glow(x,y,r,col) {
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'#fff9e9');g.addColorStop(.24,col);g.addColorStop(1,col+'00')
    oval(x,y,r,r,g)
  }
  const silk=oracle?['#655b52','#f4ead3','#baaa91','#51475d','#b6a992','#473e50']:[mid,light,mid,deep,mid,deep]
  const hide=['#38231d','#9d6d47','#603c2b','#281b19']
  const iron=['#222630','#a3a6a0','#ede5cb','#747879','#393b41','#15171d']
  const brass=['#664422','#ead199','#b08249','#50341e']
  const ivory=['#645346','#e8dbb6','#bcab8a','#534b41']
  const skin=feral?['#392a2a','#af9182','#765654','#36262c']:
    corpse?['#353427','#aba580','#757459','#38372e']:
    ['#714533','#efc596','#c08765','#563528']
  const body=human||undead?skin:boss?iron:ivory
  const band=(x,u,colors)=>ramp(x,0,u,0,...colors)
  const trim='#cfaa68', shade='#120f14a6', shine='#fff2c9b0'
  // Tapered pieces keep highlights perpendicular to the limb as joints move.
  function limb(x,y,u,v,a,b,colors) {
    c.save();c.translate(x,y);c.rotate(Math.atan2(y-v,x-u)+Math.PI/2)
    const h=Math.hypot(u-x,v-y)
    c.beginPath();c.moveTo(-a,0);c.quadraticCurveTo(0,-a,a,0)
    c.lineTo(b,h);c.quadraticCurveTo(0,h+2,-b,h);c.closePath()
    c.fillStyle=band(-a,a,colors);c.fill()
    c.strokeStyle=shade;c.lineWidth=.4;c.stroke()
    c.restore()
  }

  if(kind==='skeleton'||kind==='archer'||feral){
    return paintGraveMonster(c,{kind,warden:role==='warden',phase,idle,side,front,back,
      step,pass,wind,strike,follow,recoil,attack},{path,line,oval,band,limb,ivory,iron,brass,hide})
  }
  if(kind==='slime'){
    const squash=wind*.25-strike*.19+recoil*.29-rise*.04
    const surge=reach+step*1.8
    c.transform(1+squash,0,-side*surge*.055,1-squash-front*surge*.025,0,0)
    const mass=c.createRadialGradient(-7,-20,1,0,-10,23)
    ;['#b0c494','#718960','#385748','#122d2b'].forEach((v,i)=>mass.addColorStop(i/3,v))
    path('M-23 -3C-19 -8 -16 -5 -14 -16C-12 -29 5 -30 12 -20Q15 -16 16 -10C18 -6 25 -5 22 0Q17 4 11 2Q6 6 -5 3C-11 5 -25 2 -23 -3Z',mass,'#172a24')
    path('M-18 -3Q-10 -2 -6 -11T6 -9Q9 -1 19 -3Q7 5 -18 -3','#1d312d99')
    const coreX=side*7+pass*1.2,coreY=-13+front*4+step
    oval(coreX,coreY,4.6,3.6,'#102c27a8')
    oval(coreX-.5,coreY-.6,2.9,2.2,back?'#90b47987':'#c4d97cce')
    oval(coreX-1.4,coreY-1.4,.8,.6,shine)
    for(let i=0;i<15;i++){
      const x=Math.sin(17*i)*13,y=-4-i%6*2.9,r=.6+i%3*.43
      oval(x,y,r,r,'#b1cb9166');oval(x-.3,y-.4,.38,.35,shine)
    }
    line('M-14 -13Q-12 -24 -4 -24M-17 -6l-3 2M6 1q5 -2 7 -1','#d8efbead',1.1)
  } else {
    const spread=(boss||feral?7:5)*(1-.76*side)
    const trail=walking?Math.sin(phase-.84):0
    const flutter=walking?Math.sin(phase*2-1.2):0
    const hem=trail*3.3+flutter*.85-side*(walking?6:2)-reach*side*.4
    const mantle=human||boss||bow||pet
    const cloth=boss?['#40191c','#8d3731','#481d20','#190f16']:silk
    function cape(){
      c.save()
      // Anchor the collar to the shoulders and delay the lower folds.
      c.translate(lean,-62+(back?0:-rise))
      c.transform(1,trail*.055,(hem-lean)/54,1-.035*flutter,0,0)
      c.translate(0,62)
      path('M-8 -66Q-10 -33 -18 -10L-14 -11L-15 -7Q-4 -4 3 -8L10 -5L9 -9L14 -8Q10 -28 10 -62Z',band(-18,14,cloth),shade)
      for(let i=-2;i<=2;i++){
        const x=i*6
        path(`M${i*3} -56Q${x-2} -21 ${x-3} -9l4 -1Z`,i%2?shade:'#ffefd323')
      }
      line('M-16 -12Q-4 -8 3 -11L10 -8',trim)
      if(back){
        line('M-6 -54L0 -42L6 -54M0 -51V-30M-4 -36L0 -42L4 -36L0 -31Z',trim,.85)
        oval(0,-43,1.6,2,jewel)
      }
      c.restore()
    }
    if(mantle&&!back&&!smith&&!vault)cape()
    // Match render.js's distance metric before any character-specific scaling.
    const stride=26/Math.hypot(side,front*1.65)
    const legs=[-1,1].map(k=>{
      const {travel,lift,roll}=gait(phase,k)
      const x=k*spread+side*travel*stride/sx
      const depth=front*travel*stride/sy+k*side*2
      return {k,x,depth,lift,roll}
    })
    for(const {k,x,depth,lift,roll} of legs.sort((a,b)=>a.depth-b.depth)){
      const pitch=roll*side
      const pivot=pitch>0?6:-3
      const y=depth-lift-pivot*Math.sin(pitch)
      const hip=k*spread*.8+sway+k*side*step*1.5
      const hipY=-39-rise-k*tilt*.5
      const knee=(hip+x)*.5+side*(2.1+lift*1.15+wind*3+recoil*3)+k*lift*.22
      const joint=(hipY+depth)*.5-lift*.9+front*lift*.22
      limb(hip,hipY,knee,joint,bones?2:4.7,bones?1.35:3,bones?ivory:boss?iron:undead?skin:silk)
      limb(knee,joint,x,y-4,bones?1.6:3.6,bones?1:2.2,bones?ivory:boss?iron:hide)
      oval(knee,joint, bones?2:3,2.4,band(knee-3,knee+3,bones?ivory:boss?iron:hide))
      if(bones)line(`M${knee-1.8} ${joint}L${x-1.6} ${y-4}`,ivory[2],.9)
      else for(let i=0;i<3;i++){
        const t=.15+i*.22,px=knee+(x-knee)*t,py=joint+(y-4-joint)*t
        line(`M${px-2.6} ${py}l5 1`,shade,1.3)
        line(`M${px-2.6} ${py-.5}l4 1`,shine,.55)
      }
      c.save();c.translate(x+pivot*(1-Math.cos(pitch)),y);c.rotate(pitch);c.scale((k===-1&&side<.5?-1:1)*(.68+.38*side),1)
      path('M-2 -6L2 -6L3 -3Q8 -2 6 0L-3 0Z',ramp(0,-5,0,0,...(bones?ivory:boss?iron:hide)),shade)
      line('M-2 -4l4 1M0 -2l3 1',shine,.45)
      c.restore()
    }

    c.translate(sway,-rise)
    const shoulder=-62+(feral?5:0)+chestY
    const width=(boss?12:smith?11:9)*turn
    function arm(k){
      const armed=k===1
      const x=k*(width-side*shoulderSwing*2)+lean, y=shoulder+k*tilt
      const swing=-k*wristSwing*(armed?5.5:9)*(1-cast)*(1-wind-strike)
      const ext=side+.32*(1-side)
      const aim=wind+strike
      const draw=smooth(attack/.34)*(1-smooth((attack-.42)/.095))*(1-recoil)
      const bowX=lean+16+ext*13*aim
      const bowY=shoulder+16-aim*(17-front*8)
      const bowScale=.48+.52*side
      const nock=-6-22*draw
      let hand=x+k*5+side*(armed?7:5)+side*swing
      let level=y+(armed?18:27)+front*swing*.55-swing*swing*.034
      if(armed){
        hand+=ext*(strike*(undead?5:10)-wind*15+cast*5)-recoil*7
        level+=-wind*23-strike*(18-front*11)+follow*6-cast*16+recoil*4+(smith?4:0)
        if(bow){
          hand=bowX+swing*.55
          level=bowY+front*swing*.45
        }
      }else{
        hand+=ext*(wind*10-strike*9+cast*22)-recoil*7
        level-=wind*11+strike*5+cast*(30-front*6)+recoil*13
        if(bow){
          hand+=(bowX+nock*bowScale-hand)*aim
          level+=(bowY+nock*front*.53-level)*aim
        }
      }
      if(undead){
        hand+=side*(armed?4:8)
        level-=armed?5:11+strike*8
      }
      const elbow=(x+hand)*.5+k*(4+wind*2)-side*(4+draw*4)
      const bend=(level+y)*.5+Math.max(1,8-Math.abs(level-y)*.25)-recoil*2
      const sleeve=boss?iron:human?(smith?skin:silk):body
      limb(x,y,elbow,bend,bones?1.7:3.9,bones?1.1:3.1,sleeve)
      oval(elbow,bend,bones?1.7:3,2.4,band(elbow-3,elbow+3,sleeve))
      limb(elbow,bend,hand,level,bones?1.45:3,bones?1:human&&!smith?4:2.1,boss?iron:human&&!smith?silk:body)
      if(human||boss||pet){
        for(let i=1;i<=3;i++){
          const t=i*.22,px=x+(elbow-x)*t,py=y+(bend-y)*t
          line(`M${px-2.6} ${py}q2 2.3 5 -.6`,shade,1)
          line(`M${px-2.3} ${py-.5}l2 .6`,shine,.55)
        }
        limb(hand*.8+elbow*.2,level*.8+bend*.2,hand,level,3.6,3.2,boss?iron:brass)
      }
      c.save();c.translate(hand,level)
      if(armed){
        const arc=(oracle?1.2:1.52)+front*(1.04-.66*side)
        if(!bow)c.rotate(.09+step*.07+pass*.11+cast*.32-wind*1.18+strike*arc+follow*.56-recoil*.52)
        if(oracle){
          path('M-1 42L-1 -11L-2 -23L-1 -29L1 -27L.6 -15L1 41Z',band(-1.5,1.2,hide),'#231612',.55)
          line('M-.4 38L-.5 -12L-1.5 -22','#cb9658',.55)
          for(const v of [-23,-21,-8,-6,38])line(`M-1.4 ${v}l2.8 -.5`,trim,1)
          path('M-1 -22Q-7 -30 -3 -34Q-4 -26 0 -26Q5 -28 3 -36Q8 -28 1 -22Z',band(-4,4,brass),shade)
          path('M0 -37L3 -31L0 -26L-3 -31Z',band(-3,3,['#fff',jewel,'#273576']),trim)
          glow(0,-31,cast?10:3.1,jewel)
        }else if(bow){
          c.save();c.transform(bowScale,front*.53,0,1,0,0)
          line('M-3 -25Q16 -1 -3 24','#3a2319',2.8)
          line('M-3 -25Q14 -1 -3 24','#cb9759',1.25)
          line(`M-3 -25L${nock} 0L-3 24`,'#dac5a0',.6)
          if(attack<=.42||attack>.85){
            c.save();c.translate(nock,0)
            line('M-2 0H34M1 0L-2 -2M1 0L-2 2','#dec596',.95)
            path('M37 0L31 -2V2Z',band(31,37,iron))
            c.restore()
          }
          c.restore()
        }else if(smith){
          limb(0,7,0,-12,1.4,1.5,hide)
          path('M-7 -16H6V-9H-7Z',ramp(0,-16,0,-9,...iron),shade)
        }else if(shop||vault){
          if(shop)path('M-5 -4L4 -6L6 7L-4 9Z',band(-5,6,hide),trim,1)
          else for(let i=-1;i<=1;i++){
            line(`M0 1l${i*3} 9h2`,trim,1.1);oval(i*2,3,1.5,1.5,'#ecd697')
          }
        }else if(!undead){
          const w=boss?4.6:2.5
          limb(0,7,0,-6,1.3,1.5,hide)
          path(`M${-w} -5L${-w} -30L0 -39L${w} -30L${w} -5Z`,band(-w,w,iron),shade)
          line('M-6 -7Q0 -4 6 -7',trim,2)
          line('M0 -9V-32',boss?'#ee6939':shine)
        }
      }
      oval(0,0,2.25,2.95,band(-2,2,body))
      line('M-1 -1h2M-1 .4h2',shade,.45)
      if(undead)for(let i=0;i<3;i++)line(`M${i-1} 1l${i-1} 4`,ivory[2],.7)
      if(!armed&&cast&&(oracle||boss))glow(0,-3,10,boss?'#ff6028':jewel)
      c.restore()
    }
    const far=back?1:-1
    arm(far)
    c.save();c.scale(turn,1)
    if(human||boss){
      const end=smith?-24:vault?-15:-9-pass*pass*1.6+flutter*.8
      const drift=hem*.58+side*wristSwing*2
      c.save();c.translate(drift,end);c.transform(1,-tilt*.048,drift/36,(41+end)/36,0,0)
      path('M-7 -37L-14 -2Q-4 2 1 -1L4 -5L7 -1L14 -3L7 -37Z',band(-14,14,smith?hide:cloth),shade)
      for(let i=-2;i<=2;i++){
        const x=i*5+sway
        path(`M${i*2.6} -36Q${x-1} -12 ${x-3} -2l5 -.5Z`,ramp(x-3,0,x+2,0,'#07080ea6','#15121970','#ffffff25'))
      }
      if(!back){
        path('M-2 -36L-5 -1L2 -3L6 -1L3 -36Z',band(-5,5,smith?hide:boss?iron:oracle?ivory:silk),trim,.7)
        line('M-13 -5Q-10 -3 -5 -4M6 -4L13 -6M-2 -11L0 -16L3 -11L0 -7Z',trim,.85)
        if(oracle){
          line('M-12 -7L-6 -6M7 -6L12 -8M0 -17L-1 -30',shine,.6)
          for(let i=0;i<5;i++)oval(-1+i*.13,-31+i*2.6,.7,.7,trim)
        }
      }
      c.restore()
    }else{
      path('M-8 -42L-10 -27L-6 -31L-3 -24L1 -30L5 -26L9 -35L7 -42Z',band(-9,9,pet?silk:hide),shade)
    }
    c.restore()
    c.save();c.translate(0,-40);c.transform(turn,tilt/10,-lean/22,1-chestY/22,0,0);c.translate(0,40)
    if(bones){
      limb(0,-65,0,-39,2,2,ivory)
      for(let i=0;i<7;i++){
        const y=-62+i*2.6,w=9-Math.abs(i-2)*.85
        line(`M${-w} ${y+3}Q0 ${y-3} ${w} ${y+3}`,band(-9,9,ivory),1.7)
      }
      if(pet||bow)line('M-8 -63L6 -41',band(-8,6,hide),3)
    }else{
      path('M-5 -68L-11 -63L-7 -49L-8 -39L8 -39L7 -50L11 -63L5 -68Z',band(-11,11,boss?iron:undead?skin:smith?hide:silk),shade)
      for(let i=0;i<4;i++){
        const y=-58+i*4
        line(`M-8 ${y}Q-2 ${y+5} 6 ${y+1}`,shade,boss?1.8:.85)
        line(`M-7 ${y-.8}Q-2 ${y+4} 4 ${y+1}`,shine,.48)
      }
      if(undead)path('M-10 -63L-5 -68L8 -56L3 -57L6 -49L-5 -54L-5 -50Z',band(-10,6,hide))
      else if(!back){
        path('M-6 -68L0 -49L6 -68Z',band(-6,6,smith?skin:boss?cloth:ivory),trim)
        line('M-9 -64L0 -54L9 -64M-8 -62L0 -52L8 -62',trim,.8)
        oval(0,-54,1.6,2,jewel)
      }
    }
    path('M-8 -45Q0 -42 8 -45L9 -40Q1 -38 -9 -41Z',ramp(0,-45,0,-39,...hide),shade)
    if(!back){
      path('M-2 -44H2V-40H-2Z',null,trim,1)
      path('M-9 -43L-5 -42L-5 -35L-11 -36Z',band(-11,-5,hide),shade)
      oval(-8,-40,.7,.7,trim)
    }
    if(oracle){
      path('M-5 -68Q-13 -67 -13 -58L-8 -60L-5 -65Z',ramp(0,-68,0,-58,...brass),shade)
      line('M-12 -61L-8 -63L-6 -67',shine,1)
      oval(-9,-63,1.2,1.5,jewel)
    }
    if(boss||pet||vault||smith)for(const k of [-1,1]){
      c.save();c.scale(k,1)
      if(boss)path('M8 -64L16 -76L15 -65L21 -69L15 -57Z',band(8,20,iron),shade)
      path('M5 -66Q15 -70 16 -59L9 -58Z',ramp(0,-67,0,-58,...iron),trim)
      c.restore()
    }
    c.restore()
    if(back&&mantle&&!smith&&!vault)cape()
    arm(-far)
    c.save();c.translate(lean+side*(strike-recoil*3),shoulder-13);c.rotate(side*(wind*.14+strike*.15-recoil*.52)+tilt*.035)
    limb(0,1,0,8,2.7,3,body)
    if(oracle||bow||pet||boss){
      path('M-10 8L-7 2L0 6L7 2L10 8L3 12L0 10L-4 12Z',band(-10,10,boss?iron:cloth),shade)
      line('M-9 6L-3 10L0 8L3 10L9 6',trim,.85)
    }
    if(boss){
      for(const k of [-1,1]){
        c.save();c.scale(k,1)
        path('M3 -5Q12 -9 10 -20Q17 -9 5 1Z',band(4,13,brass),shade)
        line('M6 -5L11 -10M9 -5L12 -9',shade)
        c.restore()
      }
      path('M-7 -6L0 -13L7 -6L6 4L0 9L-6 4Z',band(-7,7,iron),shade)
      if(!back){
        line('M-5 -2L0 0L6 -2','#170f12',3)
        line('M-4 -2L-1 -1M2 -1L5 -2','#ff642b',1.3)
        path('M-1 -10L2 -9L1 7Z',trim)
        for(let i=-3;i<=3;i+=2)line(`M${i} 2v3`,shade,1)
      }
    }else{
      const hood=oracle||bow
      if(human||hood)path('M-6 9Q-9 -8 -1 -8Q8 -9 6 8L3 11L-1 7Z',hood?band(-7,7,silk):band(-6,6,[hair,'#49352b','#20191a']))
      path('M-5 -2Q-5 -7 0 -7Q6 -7 5 0L4 4L1 6L-2 5L-4 2Z',band(-5,5,body),shade,.45)
      if(!back){
        c.save();c.translate(side*2.9,0);c.scale(1-side*.4,1)
        for(const k of [-1,1]){
          if(side>.9&&k===1)continue
          if(bones){
            oval(k*2.25,-.6,1.6,1.85,'#201d1c')
            oval(k*2.25,-.4,.65,.65,pet?'#77ffed':'#ef8754')
          }else{
            line(`M${k*.7} -.5l${k*2.7} -.7`,'#503227',.9)
            line(`M${k*1} .1l${k*1.5} -.2`,undead?'#f4bf76':'#291e1a',.7)
          }
        }
        path('M0 0L1.2 2L-.6 2Z',bones?'#251d19':'#89513a')
        line('M-1.5 3.5L1.8 3.4',bones||undead?'#261918':'#773e32',undead?1.6:.65)
        if(bones)for(let i=-1;i<=1;i++)line(`M${i} 3v1.8`,'#47352d',.45)
        if(smith||vault)path('M-4 1L0 4L4 1L2 7L0 9L-3 6Z',band(-4,4,[hair,'#877561','#392920']))
        c.restore()
      }
      if(human||hood){
        const crown=hood?band(-6,6,silk):band(-6,6,['#302421',hair,'#533f30','#211918'])
        path(back?'M-5 6Q-9 -7 0 -8Q8 -7 5 7L1 9L-1 6L-3 9Z':'M-5 4Q-9 -8 0 -8Q6 -8 6 -2L2 -5L-3 -2Z',crown,shade,.5)
        if(hood)line('M-5 3L-3 -2L2 -5L6 -2',trim,.75)
        else line('M-5 -1Q-5 -6 0 -7M-3 -3L1 -6',shine,.48)
        if(shop||vault)path('M-6 -3L-5 -8L3 -10L7 -6L5 -3Z',band(-6,6,silk),trim)
      }else if(pet)path('M-6 -2Q-5 -11 3 -7L6 -2Z',band(-6,6,iron),trim)
    }
    c.restore()
  }
}

const varied=new Set(['skeleton','zombie','ghoul','slime'])
export function finish(c,hit,strength) {
  // Colour the figure only, never the clear space around it.
  c.setTransform(1,0,0,1,0,0)
  c.globalCompositeOperation='source-atop'
  if(strength)weather(c,strength)
  if(hit){
    c.fillStyle=hit===2?'#fff7daba':'#ff654760'
    c.fillRect(0,0,c.canvas.width,c.canvas.height)
  }
}

export function drawActor(ctx,actor,ms,moving,angle=Math.PI/2,flash=0,casting=0,pose={}){
  const kind=actor.kind
  const look=kind==='mage'||kind==='npc'?kind:(actor.look||kind)
  const role=kind==='npc'?actor.role:look==='ghoul'&&actor.elite?'warden':''
  let hash=0
  for(const ch of String(actor.id))hash=(hash*31+ch.charCodeAt(0))>>>0
  const dye=kind==='mage'?dyeFor(actor.id,hash):look==='pet'?2:look==='archer'?1:
    // A pack of the same monster comes in three shades.
    varied.has(look)&&!role?hash%3:[1,2,3,4][roles.indexOf(role)]??0
  const direction=(Math.round(angle*4/pi)%8+8)%8
  const flipped=direction>2&&direction<6
  const dir=flipped?(12-direction)%8:direction
  const gear=kind==='mage'?actor.gear:null
  const outfit=gear?worn.map(slot=>gear[slot]||'').join(':'):''
  const radians=pose.phase??(ms+hash%500)*pi/155
  const steps=kind==='mage'?32:24
  const tick=moving?(Math.round(radians*steps/(2*pi))%steps+steps)%steps:0
  const idle=moving?0:Math.round(Math.sin((ms+hash%1100)*.003)*2)*.36
  const cast=Math.round(casting*6)/6
  // One pose per 60 Hz frame. Finer steps repaint every actor in a fight and never
  // find an earlier drawing to reuse.
  const attack=pose.attack>0?Math.min(1,Math.max(1,Math.round(pose.attack*20))/20):0
  const hurt=pose.hurt>0?Math.min(1,Math.max(1,Math.round(pose.hurt*16))/16):0
  const hit=flash>.55?2:flash>0?1:0
  // charge runs 0 to 1 while a spell is prepared, release 0 to 1 after it leaves the staff.
  const spell=kind==='mage'&&pose.spell?{skill:pose.spell.skill,
    charge:Math.round(pose.spell.charge*10)/10,release:Math.round(pose.spell.release*14)/14}:null
  const active=attack||hurt||cast||spell
  const blink=kind==='mage'&&!moving&&!active&&dir<3&&(ms+hash%4300)%4300<130
  const picture=kind==='mage'?pictureOf(gear,{phase:moving?tick*2*pi/steps:null,idle,cast,attack,hurt,spell}):''
  const frame=kind==='mage'||kind==='npc'?null:frameOf(look,role,moving?tick*2*pi/steps:null,idle,attack,hurt)
  const key=frame?[look,role,dye,dir,frame,hit,!!active].join('/'):picture?[kind,picture,dir,hit,outfit].join('/'):[look,role,dye,dir,moving?tick:idle+40,cast,hit,attack,hurt,blink,outfit,
    spell?spell.skill+spell.charge+':'+spell.release:''].join('/')
  // A shared picture must have one size: the end of a spell already shows the resting figure.
  const roomy=picture?!/^(idle|walk)/.test(picture):active
  const box=LOOK_BOX[look]
  const top=box?(roomy?box[3]:box[0]):look==='boss'?140:look==='slime'?44:look==='mage'?(roomy?131:110):roomy?122:101
  const half=box?(roomy?box[4]:box[1]):look==='boss'?(roomy?119:59):look==='slime'?36:roomy?88:look==='archer'?60:look==='ghoul'?59:look==='zombie'?48:41
  const bottom=box?box[2]:look==='boss'?19:14
  const cache=moving&&!active&&!hit?strides:frames
  let image=cache.get(key)
  if(!image){
    if(cache.size>=(cache===strides?256:200)){
      const oldest=cache.keys().next().value
      image=cache.get(oldest)
      cache.delete(oldest)
    }else image=document.createElement('canvas')
    const w=half*4,h=(top+bottom)*2
    if(image.width!==w)image.width=w
    if(image.height!==h)image.height=h
    const c=image.getContext('2d')
    c.globalCompositeOperation='source-over'
    c.clearRect(0,0,w,h)
    c.setTransform(2,0,0,2,half*2,top*2)
    const phase=moving?tick*2*pi/steps:null
    if(kind==='mage')image.tip=paintMage(c,{dye,angle:dir*pi/4,phase,idle,cast,attack,hurt,gear,blink,spell})
    // Painted sprites already have their texture. The grain is for drawn shapes only.
    const sprite=kind!=='mage'&&paint(c,look,dye,role,dir*pi/4,phase,idle,cast,attack,hurt)
    finish(c,hit,kind==='mage'?image.tip?.sprite?0:.3:sprite?0:1)
  }else cache.delete(key)
  cache.set(key,image)
  const radius=LOOK_SHADOW[look]??(look==='boss'?33:look==='slime'?26:21)
  let shadow=shadows.get(radius)
  if(!shadow){
    shadow=document.createElement('canvas')
    shadow.width=shadow.height=radius*2
    const s=shadow.getContext('2d')
    const g=s.createRadialGradient(radius,radius,1,radius,radius,radius)
    g.addColorStop(0,'#09070ae8');g.addColorStop(.48,'#09070a99');g.addColorStop(1,'#09070a00')
    s.fillStyle=g;s.fillRect(0,0,radius*2,radius*2)
    shadows.set(radius,shadow)
  }
  ctx.drawImage(shadow,-radius,-radius*.39,radius*2,radius*.78)
  if(pose.cast?.[2]>.08){
    // The long shadow, away from the sun or from the lamp nearby.
    const [u,v,s]=pose.cast,long=radius*3.1
    ctx.save();ctx.globalAlpha*=s*.62;ctx.translate(u*long*.42,v*long*.42);ctx.rotate(Math.atan2(v,u))
    ctx.drawImage(shadow,-long*.6,-radius*.36,long*1.2,radius*.72)
    ctx.restore()
  }
  if(flipped){ctx.save();ctx.scale(-1,1)}
  ctx.drawImage(image,-half,-top,half*2,top+bottom)
  if(flipped)ctx.restore()
  // Where the staff crystal is now, so that spells can start there.
  return image.tip&&{x:flipped?-image.tip.x:image.tip.x,y:image.tip.y}
}
