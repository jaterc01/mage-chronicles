import {gait,smooth} from './pose.js'
import {paintMonsterAtlas,onMonsterAtlasReady} from './monster-atlas.js'

const patina=['#19242b','#8ea79a','#485f5e','#20323a']
const fur=['#3d201b','#c36d39','#853c22','#411d20']
const pelt=['#685748','#fff0cf','#c0aa8c','#554039']
const flesh=['#46333b','#b99181','#89615a','#462e35']
const cloth=['#2e111e','#a84b46','#702733','#301420']
const teal=['#10262d','#4b9794','#23605e','#0b252a']
const ochre=['#703924','#f2ad4c','#b86a20','#54291b']
const ink='#1a1217',gold='#deae64',edge='#fff1cc'

// The caller mirrors the five unique views and caches each finished pose.
export function paintGraveMonster(c,pose,art){
  const {kind,warden,phase,idle,front,side,back,step,pass,wind,strike,follow,recoil,attack}=pose
  const {path,line,oval,band,limb,ivory,iron,brass,hide}=art
  const bow=kind==='archer', beast=kind==='ghoul'&&!warden, bone=bow||kind==='skeleton'
  const stride=26/Math.hypot(side,front*1.65)
  const turn=1-side*.35, swing=step*.85+pass*.52
  const bob=phase==null?idle:pass*pass*1.8-.5-pass*step*.7
  const sway=pass*Math.abs(front)*1.6
  const reach=strike*(beast?13:warden?5:7)-wind*4-recoil*9
  const lean=side*((beast?12:warden?1:3)+reach)+front*(step*1.5+wind*2-strike*2)
  const rise=bob*(warden?.6:1)+strike*(beast?3:-1.5)-wind*2-recoil*2
  const hip=beast?-29:warden?-31:-37
  const shoulder=(beast?-49:warden?-48:-60)+front*reach*.44
  const tilt=step*(warden?.75:1.6)+wind*3-strike*2+recoil*2
  const spread=(beast?9:warden?8:5.6)*(1-.7*side)
  const width=(beast?13:warden?14:9)*turn
  const skin=bone?ivory:warden?patina:flesh
  const rag=bow?cloth:warden?teal:beast?hide:ochre

  function tufts(){
    path('M-4 -5Q-12 -9 -18 -5L-14 -5L-22 1L-17 0L-23 9L-16 6L-18 14L-11 9L-8 15L-2 5L4 7L2 -2Z',band(-21,2,warden?pelt:fur),ink)
    path('M-4 -4Q-11 -8 -16 -5L-12 -4L-19 1L-12 -1L-15 5L-6 1L-7 5L0 0Z',warden?'#f4e1bc':'#c5723a')
    line('M-5 -1L-12 3M-10 4L-15 10M-15 2L-19 6',warden?'#99816b':'#6e3021',1)
    line('M-14 -5L-8 -5L-5 -4M-13 -3L-18 0',warden?edge:'#ec9957',1.1)
  }

  function skull(){
    if(bow){
      path('M-8 8L-10 -3L-6 -9L-10 -13Q4 -12 9 -4L10 6L5 10L0 7Z',band(-10,9,cloth),ink)
      if(back){
        line('M-8 -8L0 -3L-3 6L5 4','#c26b59',1.1)
        return
      }
      path('M-7 3L-4 -4L3 -8L8 -4L7 7L3 9Z',ink)
    }
    c.translate(side*2,0)
    path('M-6 0Q-8 -8 -1 -9Q7 -10 7 -2L6 2L4 3L3 6L-2 6L-4 3Z',band(-7,7,ivory),ink,.9)
    path('M-5 -4Q-5 -9 2 -8L5 -5L1 -6L-1 -3Z',edge)
    if(!back){
      c.save();c.translate(side*3,0);c.scale(1-side*.3,1)
      for(const k of [-1,1]){
        if(side>.9&&k===1)continue
        c.save();c.scale(k,1)
        path('M.6 -.5L5 -2Q5 3 1 1Z',ink,ink)
        oval(2.6,0,1,.86,'#ffac3d')
        c.restore()
      }
      path('M0 1L1.4 3H-1Z',ink)
      line('M-3 4L3.5 4',ink,1.3)
      for(const x of [-2,0,2])line(`M${x} 3.7v1.3`,edge,.8)
      c.restore()
    }
    if(bow){
      path('M-8 6L-10 -3L-5 -9L-9 -13Q4 -13 9 -4L4 -6L-4 -2L-7 7Z',band(-10,9,cloth),ink)
      line('M-7 4L-4 -2L4 -6L8 -4','#edaa76',1)
    }
  }

  function helm(){
    for(const k of [-1,1]){
      c.save();c.scale(k*(1.12-side*.17),1)
      path('M4 -4Q17 -4 11 -13Q25 -1 6 1Z',band(6,16,ivory),ink,.9)
      line('M9 -4L10 0M12 -5L14 -3','#785337',1)
      c.restore()
    }
    path('M-8 2L-7 -7L0 -11L7 -7L8 2L2 8L-5 5Z',band(-8,8,patina),ink,1)
    if(back){
      line('M-7 -4L0 0L7 -4M0 0V6',gold,1.4)
      return
    }
    c.translate(side*3,0);c.scale(1-side*.34,1)
    path('M-7 -4L0 -2L7 -4L5 1L1 7L-1 7L-6 1Z','#08131a',gold,.9)
    line('M-5 -2L0 0L5 -2M0 0V4','#5affdf',1.65)
    path('M-3 -8L0 -11L3 -7L0 -3Z',band(-3,3,brass),gold)
  }

  function muzzle(){
    for(const k of [-1,1]){
      c.save();c.scale(k,1)
      path('M3 -5L10 -13L8 -2L4 1Z',band(2,9,flesh),ink)
      path('M5 -5L9 -10L7 -4Z','#53242b')
      c.restore()
    }
    path('M-10 -4L-7 -8L0 -10L9 -5L8 4L-2 7L-11 3L-8 1L-13 -1Z',band(-11,8,fur),ink)
    if(back)return
    c.translate(side*6,0);c.scale(1-.22*side,1)
    path('M-9 -6L-3 -4L0 -8L5 -4L9 -6L6 2L3 7L-4 5L-10 0L-6 0Z',band(-9,7,pelt),ink)
    line('M-6 -3L-2 -1M2 -1L6 -3',ink,2.7)
    oval(-3.6,-1.8,1.3,.85,'#ffad32')
    if(side<.9)oval(3.6,-1.8,1.3,.85,'#ffad32')
    c.translate(side*4,1)
    path('M-6 1L5 1L3 8L-3 7Z','#401420',ink)
    path('M-6 1L-2 2L-4 6ZM2 2L5 1L3 6Z',edge)
    path('M-4 -1L1 -2L5 0L3 2L-5 1Z',band(-5,5,ivory),ink)
    oval(1,0,2.6,1.55,ink)
  }

  function leg({k,x,depth,lift,roll}){
    const pitch=roll*side, pivot=pitch>0?6:-3
    const y=depth-lift-pivot*Math.sin(pitch)
    const u=k*spread*.8+sway+k*side*step*1.5, v=hip-rise-k*tilt*.5
    const knee=(u+x)*.5+side*((beast?8:2)+lift+wind*3+recoil*3)+k*(beast?4:1)
    const joint=(v+depth)*.5-lift*.9+front*lift*.22
    limb(u,v,knee,joint,bone?2.7:5.5,bone?1.6:3.5,skin)
    limb(knee,joint,x,y-4,bone?2.2:4.4,bone?1.2:2.8,skin)
    if(bone)line(`M${knee-2} ${joint}L${x-1.6} ${y-4}`,'#beaa89',1.15)
    const radius=bone?2.7:4
    oval(knee,joint,radius,radius,band(knee-radius,knee+radius,skin))
    c.save();c.translate(knee,joint)
    if(warden){
      path('M-5 -2L0 -5L5 -2L4 1L0 5L-4 1Z',band(-5,5,patina),gold,1)
      line('M-3 -1L0 1L3 -1',edge,.8)
    }else line('M-1 -1L1 -1',edge,1)
    c.restore()
    limb(x*.7+knee*.3,(y-4)*.7+joint*.3,x,y-4,bone?2.6:4,bone?2:3.5,warden?patina:hide)
    c.save();c.translate(x+pivot*(1-Math.cos(pitch)),y);c.rotate(pitch)
    c.scale((k===-1&&side<.5?-1:1)*(.72+.28*side),1)
    path('M-3 -6L3 -5L4 -3Q9 -2 7 0H-4Z',band(-4,7,skin),ink)
    line('M-3 -5L3 -4',warden?gold:'#c49165',1)
    if(warden)line('M-3 -2L1 -3L6 -1',gold,1)
    else for(const t of [1,3,5])line(`M${t} -2l1.5 2`,edge,.9)
    c.restore()
  }

  function torso(){
    c.save();c.translate(0,hip)
    const length=hip-shoulder
    c.transform(turn,tilt/12,-lean/length,length/23,0,0)
    if(bone){
      limb(0,-26,0,1,2.6,2.1,ivory)
      for(const k of [-1,1]){
        c.save();c.scale(k,1)
        for(let i=0;i<5;i++){
          const w=10-Math.abs(1-i)*1.05
          const rib=`M0 ${-22+i*3.1}Q${w-2} ${-17+i*3} ${w} ${-24+i*3.25}`
          line(rib,ink,3.25);line(rib,band(0,w,ivory),2.15)
        }
        c.restore()
      }
      if(bow)line('M-8 -24L7 -6',band(-7,7,hide),3.5)
    }else if(warden){
      path('M-14 -23L-10 -1H10L14 -23Z','#131e22',ink)
      for(let i=0;i<3;i++){
        c.save();c.translate(0,-5-i*6)
        path('M-12 -7L0 -4L12 -7L10 -1L0 4L-10 -1Z',band(-12,12,patina),ink,1.2)
        line('M-10 -2L0 3L10 -2',gold,1)
        line('M-6 -4L-5 0M6 -4L5 0','#14232b',1)
        c.restore()
      }
    }else{
      path('M-7 0L-9 -10L-15 -20L-7 -28H6L15 -20L9 -10L7 0Z',band(-14,14,flesh),ink)
      path('M-10 -22L0 -17L9 -23L8 -13L3 -9L-1 -12L-5 -8Z',band(-9,9,fur))
      line('M-6 -10L0 -7L6 -10M-5 -6L0 -3L5 -6','#563738',1.3)
    }
    c.restore()

    c.save();c.translate(0,hip);c.rotate(pass*.09+side*strike*.12)
    const end=warden?25:beast?13:19
    path(`M-8 -4L-11 8L-5 6L-3 ${end}L1 ${end-6}L3 ${end-2}L6 6L10 9L8 -4Z`,band(-9,9,rag),ink)
    line(`M-5 0L-2 ${end-5}M2 2L1 ${end-9}`,'#24111680',1.25)
    path('M-9 -6L9 -4L8 1L-9 -2Z',band(-9,9,bone&&!bow?ochre:hide),ink)
    line('M-8 -5L8 -3',bone&&!bow?'#ffd680':'#b28052',1)
    oval(0,-2,3.1,3.3,gold);oval(0,-2,1.9,2,ink)
    if(warden)path('M0 2L2 7L0 13L-2 7Z',gold)
    c.restore()
  }

  function cloak(){
    c.save();c.translate(lean,shoulder)
    c.transform(1,pass*.04,(pass*3-side*6-lean)/48,1,0,0)
    path('M-9 -4Q-11 19 -20 43L-14 39L-15 53L-9 46L-6 50L-2 39L5 45L13 49L10 34L16 39L9 -4Z',band(-18,14,cloth),ink)
    path('M-7 2L-13 43L-9 36L-8 42L-3 16L2 34L6 39L3 6Z','#34152299')
    line('M-8 8L-15 35M3 5L10 37','#c26155',1.1)
    c.restore()
  }

  function quiver(){
    c.save();c.translate(lean-10*turn,shoulder+2);c.rotate(-.43)
    for(const x of [-3,0,3]){
      c.save();c.translate(x,-Math.abs(x)*.7)
      line('M0 1V-14','#e3bb7c',1.1)
      path('M0 -10L-1.7 -13L-1 -17L1.7 -14L1.5 -11Z',x?edge:gold,ink,.6)
      c.restore()
    }
    path('M-5 -6H5L3 15H-3Z',band(-5,5,hide),ink)
    line('M-5 -5H5M-4 -2H4',gold,1)
    c.restore()
  }

  function blade(){
    c.rotate(.24+pass*.08+step*.07-wind*1.03+strike*(1.41+front*.85)+follow*.48-recoil*.55)
    if(warden){
      limb(0,9,0,-31,1.7,1.5,hide)
      path('M-5 -31L3 -33L11 -39Q17 -26 10 -18L6 -24L-5 -23L-2 -27Z',band(-5,14,iron),ink,1.1)
      path('M11 -39Q17 -26 10 -18L9 -22Q13 -29 10 -36Z',edge)
      line('M-2 -31V-24L3 -25L4 -32ZM-2 -18H2M-2 7H2',gold,1.3)
      oval(1,-28,1.45,1.45,'#61e8c6')
    }else{
      limb(0,7,0,-8,1.5,1.5,hide)
      path('M-3 -6L-3 -24L-1 -26L-3 -27L-3 -31L4 -39L3 -30L5 -23L3 -7Z',band(-3,5,iron),ink,1)
      line('M3 -8L5 -23L3 -30L4 -39',edge,1.2)
      line('M-1 -8V-22M-2 -29L2 -31','#544c4a',1)
      path('M-7 -9Q0 -5 7 -9L6 -5L0 -4L-6 -5Z',band(-7,7,brass),ink)
      oval(0,-6,1.6,1.5,'#84d1c4')
    }
  }

  const draw=smooth(attack/.34)*(1-smooth((attack-.42)/.095))*(1-recoil)
  const nock=-6-22*draw, bowScale=.54+.46*side
  function longbow(){
    c.transform(bowScale,front*.53,0,1,0,0)
    line(`M-4 -27L${nock} 0L-4 27`,'#f2d5aa',.8)
    for(const k of [-1,1]){
      c.save();c.scale(1,k)
      path('M-1 0Q6 12 -4 22L-4 28L-7 22Q1 14 -2 0Z',band(-6,4,hide),ink)
      line('M1 2Q5 13 -5 23','#edb776',1.25)
      path('M-4 27L-8 21L-3 18Z M-2 5L3 4L3 7L-2 8Z',gold,ink,.5)
      c.restore()
    }
    if(attack<=.42||attack>.85){
      c.translate(nock,0)
      line('M-2 0H34M1 0L-2 -2M1 0L-2 2','#efd599',1.2)
      path('M37 0L30 -2V2Z',edge,ink)
    }
  }

  function arm(k){
    const armed=k>0, x=lean+k*width, y=shoulder+k*tilt
    const aim=wind+strike, swingX=-k*swing*(armed?5:8)*(1-aim)
    const ext=.32+.68*side
    let hand=x+k*6+side*(6+swingX)-recoil*6
    let level=y+(armed?18:25)+front*swingX*.55
    if(beast){
      hand+=k*4+side*(4+strike*13-wind*10)
      level+=armed?13:5
      level-=wind*12+(21-front*10)*strike+recoil*9
    }else if(bow){
      const bx=lean+17+ext*13*aim+swingX*(armed?.48:0)
      const by=shoulder+16-aim*(17-front*8)
      if(armed){hand=bx;level=by+front*swingX*.4}
      else{
        hand+=(bx+nock*bowScale-hand)*aim
        level+=(by+nock*front*.53-level)*aim
      }
    }else if(armed){
      hand+=ext*(strike*11-wind*14)
      level+=-wind*22-strike*(18-front*11)+follow*6+recoil*4
    }else{
      hand+=ext*(wind*11-strike*9)
      level-=wind*11+strike*5+recoil*12
    }
    const elbow=(x+hand)*.5+k*(4+wind*2)-side*(5+draw*4)
    const bend=(level+y)*.5+Math.max(1,8-Math.abs(level-y)*.25)-recoil*2
    limb(x,y,elbow,bend,bone?2.2:5,bone?1.5:3.7,skin)
    oval(elbow,bend,bone?2.3:4,bone?2.5:4,band(elbow-3,elbow+3,skin))
    limb(elbow,bend,hand,level,bone?2:4.6,bone?1.3:3,skin)
    limb(hand*.55+elbow*.45,level*.55+bend*.45,hand,level,bone?3:5,bone?2.4:4,warden?patina:hide)
    c.save();c.translate(x,y);c.scale(k,1)
    if(warden||(!bow&&bone&&armed)){
      path('M-5 -4L3 -7L9 -2L7 1L11 5L1 8L-4 4Z',band(-5,10,patina),ink,1)
      line('M-5 -3L3 -7L9 -2M-3 3L1 6L9 4',gold,1)
      oval(2,-1,1.6,1.6,gold)
    }
    c.restore()
    c.save();c.translate(hand,level)
    if(beast){
      c.rotate(-side*(.28+strike*1.1))
      oval(0,0,5.6,5,band(-6,6,flesh))
      for(const x of [-4,0,4]){
        c.save();c.translate(x,1);c.rotate(-x*.07)
        path('M-2 0Q-3 8 2 11Q0 5 2 1Z',band(-2,2,ivory),ink,.8)
        c.restore()
      }
    }else{
      if(armed){c.save();if(bow)longbow();else blade();c.restore()}
      oval(0,0,bone?3:4.2,bone?3.5:4.6,band(-4,4,warden?hide:ivory))
      line('M-2 -1H2M-2 1H2',ink,.75)
    }
    c.restore()
  }

  if(bow&&!back){c.save();c.translate(sway,-rise);cloak();quiver();c.restore()}
  const feet=[-1,1].map(k=>{
    const {travel,lift,roll}=gait(phase,k)
    return {k,x:k*spread+side*travel*stride,depth:front*travel*stride+k*side*2,lift,roll}
  })
  feet.sort((a,b)=>a.depth-b.depth).forEach(leg)
  c.translate(sway,-rise)
  const far=back?1:-1
  arm(far)
  torso()
  if(bow&&back){cloak();quiver()}
  arm(-far)
  c.save();c.translate(lean,shoulder)
  if(bone){
    limb(0,0,0,-9,2.5,2,ivory)
    if(bow){
      path('M-12 2L-9 -7L0 -3L8 -7L12 1L6 0L0 5L-8 0Z',band(-12,12,cloth),ink)
      line('M-7 -2L0 3L7 -2',gold,1)
    }
  }else{
    for(const k of [-1,1]){
      c.save();c.scale(k*turn,1)
      if(warden){c.translate(-5,-1);c.scale(.9,.78)}
      c.rotate(pass*.06+strike*.14);tufts();c.restore()
    }
  }
  c.translate(side*(beast?4:1),beast?-3:warden?-9:bow?-7:-10)
  c.rotate(side*(wind*.14+strike*.15-recoil*.52)+tilt*.035)
  if(warden)helm()
  else if(beast)muzzle()
  else skull()
  c.restore()
}

paintGraveMonster.atlas = paintMonsterAtlas
paintGraveMonster.onReady = onMonsterAtlasReady
