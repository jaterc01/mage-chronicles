// Shared timing curves for every walking body.
export function smooth(t){
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}

// A half-cycle is one step. Travel is measured in fractions of a step.
// The planted sole counters the actor's motion until the opposite foot lands.
export function gait(phase,k){
  if(phase==null)return {travel:0,lift:0,roll:0};
  const t=(phase/Math.PI+(k<0?1:0))%2;
  // Roll from heel to sole, then lift the heel around the planted toe.
  if(t<1)return {travel:.5-t,lift:0,roll:-.19*(1-smooth(t/.21))+.32*smooth((t-.74)/.26)};
  const u=t-1,swing=Math.sin(u*Math.PI);
  return {travel:smooth(u)-.5,lift:5.6*swing*swing,roll:.32+.14*Math.sin(u*2*Math.PI)-.51*smooth(u)};
}

// Spell choreography. Each skill has anticipation, thrust and follow-through keys
// in character-local coordinates: fwd toward target, up above the shoulder, lat across.
// Every key eases to zero by release=1 so the pose returns to idle or walking cleanly.
const SPELLS={
  light:{
    color:'#ffe08a',
    antic:{bodyFwd:-1.5,bodyUp:.8,twist:-.22,headPitch:-1.5,staffHand:[-3,3,1.5],staffTip:[-.15,1],freeHand:[-2,-9,-4],robeBlow:-1,capeBlow:-1},
    thrust:{bodyFwd:4.5,bodyUp:-.8,twist:.32,headPitch:1.5,staffHand:[10,7,1],staffTip:[1,.22],freeHand:[-5,-4,-6],freeOpen:.3,robeBlow:3.5,capeBlow:3.5,robeLift:1,capeLift:1.5,sleeveFlare:1.4},
    follow:{bodyFwd:1,bodyUp:0,twist:.08,headPitch:0,staffHand:[3,2,0],staffTip:[.55,.6],freeHand:[-1,-7,-5],robeBlow:1,capeBlow:1.5,capeLift:.5,sleeveFlare:.3}
  },
  fire:{
    color:'#ff8a30',
    antic:{bodyFwd:-5,bodyUp:-2.2,twist:-.55,headPitch:2.5,staffHand:[-10,10,2.5],staffTip:[-.85,.7],freeHand:[-3,2,-6],freeOpen:.3,robeBlow:-1.5,capeBlow:-1,sleeveFlare:.4},
    thrust:{bodyFwd:7,bodyUp:-3.2,twist:.48,headPitch:4.5,staffHand:[12,3,1],staffTip:[1,-.12],freeHand:[-7,3,-7.5],freeOpen:.8,robeBlow:7,capeBlow:8,robeLift:3,capeLift:5,sleeveFlare:2.4},
    follow:{bodyFwd:2.5,bodyUp:-1,twist:.15,headPitch:1.5,staffHand:[6,-3,0],staffTip:[.75,-.25],freeHand:[-3,-2,-6],freeOpen:.2,robeBlow:3,capeBlow:4,robeLift:1.5,capeLift:2.5,sleeveFlare:.8}
  },
  ice:{
    color:'#8fdcff',
    antic:{bodyFwd:-1,bodyUp:2.6,twist:-.15,headPitch:-3.5,staffHand:[0,14,1.5],staffTip:[.08,1],freeHand:[1,10,-3],freeOpen:.4,robeBlow:-.5,capeBlow:-.5,robeLift:1,capeLift:1,sleeveFlare:.2},
    thrust:{bodyFwd:4.5,bodyUp:-4.5,twist:.18,headPitch:5.5,staffHand:[7,-14,1],staffTip:[.5,-1],freeHand:[5,-8,-5],freeOpen:.6,robeBlow:4.5,capeBlow:4,robeLift:2.5,capeLift:4,sleeveFlare:1.6},
    follow:{bodyFwd:2,bodyUp:-1.5,twist:.06,headPitch:2,staffHand:[5,-9,.5],staffTip:[.3,-.85],freeHand:[3,-5,-4],freeOpen:.2,robeBlow:1.5,capeBlow:2,robeLift:1,capeLift:1.5,sleeveFlare:.4}
  },
  turn:{
    color:'#ffe08a',
    antic:{bodyFwd:0,bodyUp:-2,twist:0,headPitch:2,staffHand:[1,0,4],staffTip:[0,1],freeHand:[1,-6,-4],robeBlow:0,capeBlow:-1},
    thrust:{bodyFwd:0,bodyUp:3.8,twist:0,headPitch:-6,staffHand:[1,12,8],staffTip:[.12,1],freeHand:[1,18,-8],freeOpen:1,robeBlow:1,capeBlow:2,robeLift:5,capeLift:8,sleeveFlare:1.5},
    follow:{bodyFwd:0,bodyUp:1.2,twist:0,headPitch:-2,staffHand:[.5,6,6],staffTip:[.08,1],freeHand:[.5,9,-6],freeOpen:.7,robeBlow:.5,capeBlow:1,robeLift:2,capeLift:3.5,sleeveFlare:.5}
  },
  heal:{
    color:'#7dffa8',
    antic:{bodyFwd:.5,bodyUp:-.8,twist:-.1,headPitch:1.5,staffHand:[-1,-6,6],staffTip:[.05,1],freeHand:[3,-7,-1.5],robeBlow:0,capeBlow:0},
    thrust:{bodyFwd:1.5,bodyUp:1.4,twist:.1,headPitch:-2,staffHand:[0,-2,7],staffTip:[.08,1],freeHand:[6,3,-7.5],freeOpen:1,robeBlow:1,capeBlow:1,robeLift:1.5,capeLift:2,sleeveFlare:.5},
    follow:{bodyFwd:.5,bodyUp:.4,twist:.03,headPitch:-.5,staffHand:[0,-4,6.5],staffTip:[.06,1],freeHand:[4,-1,-4],freeOpen:.4,robeBlow:.3,capeBlow:.4,robeLift:.5,capeLift:.7,sleeveFlare:.1}
  },
  summon:{
    color:'#4fe8d8',
    antic:{bodyFwd:1.5,bodyUp:-2,twist:-.1,headPitch:3,staffHand:[4,-12,2.5],staffTip:[.04,1],freeHand:[4,-16,-5],freeOpen:.2,robeBlow:0,capeBlow:0},
    thrust:{bodyFwd:.5,bodyUp:3.2,twist:.2,headPitch:-5,staffHand:[3,-10,2.5],staffTip:[.04,1],freeHand:[5,17,-6.5],freeOpen:1,robeBlow:1.5,capeBlow:3,robeLift:4,capeLift:7,sleeveFlare:1},
    follow:{bodyFwd:1,bodyUp:1,twist:.06,headPitch:-1.5,staffHand:[3,-11,2.5],staffTip:[.04,1],freeHand:[4,6,-5.5],freeOpen:.5,robeBlow:.6,capeBlow:1.2,robeLift:1.5,capeLift:3,sleeveFlare:.3}
  }
};

export function spellKinematics(spell){
  const tab=SPELLS[spell?.skill]||SPELLS.light;
  const c=Math.max(0,Math.min(1,spell?.charge??0)),r=Math.max(0,Math.min(1,spell?.release??0));
  const a=smooth(c)*(1-smooth(r/.22));
  const s=smooth(r/.18)*(1-smooth((r-.18)/.48));
  const f=smooth((r-.10)/.18)*(1-smooth((r-.42)/.58));
  const w=smooth(c)*(1-smooth((r-.55)/.45));
  const one=k=>(tab.antic[k]||0)*a+(tab.thrust[k]||0)*s+(tab.follow[k]||0)*f;
  const vec=k=>{
    const A=tab.antic[k]||[0,0,0],S=tab.thrust[k]||[0,0,0],F=tab.follow[k]||[0,0,0];
    return [(A[0]||0)*a+(S[0]||0)*s+(F[0]||0)*f,(A[1]||0)*a+(S[1]||0)*s+(F[1]||0)*f,(A[2]||0)*a+(S[2]||0)*s+(F[2]||0)*f];
  };
  return {
    skill:spell.skill,color:tab.color,c,r,a,s,f,w,
    glow:smooth(c)*.72*(1-smooth(r/.35))+s*.95+f*.3,
    bodyFwd:one('bodyFwd'),bodyUp:one('bodyUp'),twist:one('twist'),
    headPitch:one('headPitch'),staffHand:vec('staffHand'),staffTip:vec('staffTip'),
    freeHand:vec('freeHand'),freeOpen:one('freeOpen'),
    robeBlow:one('robeBlow'),robeLift:one('robeLift'),
    capeBlow:one('capeBlow'),capeLift:one('capeLift'),sleeveFlare:one('sleeveFlare')
  };
}

// Mage-specific body articulation & cloth inertia curves.
// Keeps foot contact identical to gait() while enriching torso twist,
// casting poise, staff windup/strike/follow-through, and cape/hem lag.
export function mageKinematics({angle,phase,idle,cast,attack,hurt,spell}){
  const dx=Math.cos(angle),front=Math.sin(angle),side=Math.abs(dx),back=front<-.35;
  const profile=side>.9,quarter=side>.5&&!profile;
  const walking=phase!=null;
  const step=walking?Math.cos(phase):0;
  const pass=walking?Math.sin(phase):0;
  const doubleWave=walking?Math.sin(phase*2):0;

  // Counter-phase arm & shoulder cadence for natural weight transfer.
  const shoulderSwing=step*.97+pass*.24;
  const wristSwing=step*.85+pass*.52;

  // Combat & channeling envelopes (crisp anticipation -> snap -> settle).
  const recoil=spell?0:smooth(hurt/.12)*(1-smooth((hurt-.34)/.66));
  const wind=spell?0:smooth(attack/.25)*(1-smooth((attack-.25)/.15))*(1-recoil);
  const strike=spell?0:smooth((attack-.25)/.15)*(1-smooth((attack-.40)/.60))*(1-recoil);
  const follow=spell?0:smooth((attack-.40)/.20)*(1-smooth((attack-.60)/.40))*(1-recoil);
  const sp=spell?spellKinematics(spell):null;
  const channel=sp?sp.glow:smooth(cast)*(1-recoil*.7);
  const w=sp?sp.w:0;

  const reach=sp?0:strike*7.6-wind*4.4-recoil*9.5+channel*1.4;
  // Weight shifts onto the planted foot each stride, not just toward the camera.
  const sway=walking?pass*(1.75*Math.abs(front)+1.5*side):0;
  const walkLean=side*(1.2+(walking?2.1:0)+reach)+front*(step*1.75+wind*3.2-strike*3.2+recoil*3.2-channel*1.2);
  const walkRise=(walking?pass*pass*2.1-.55-pass*step*.62:idle)-wind*2.1-strike*1.5-recoil*2.5+channel*1.7;
  const walkTilt=shoulderSwing*1.55+wind*3.4-strike*2.3+recoil*2.6-channel*1.3;
  const spellFwd=sp?(side*sp.bodyFwd+front*sp.bodyFwd*.22)*w:0;
  const lean=walkLean*(1-w)+spellFwd;
  const rise=walkRise*(1-w)+(sp?sp.bodyUp*w:0);
  const tilt=walkTilt*(1-w)+(sp?sp.twist*7*side*w:0);
  const chestY=(front*reach*.5+recoil*1.5-channel*.8)*(1-w)+(sp?-sp.bodyUp*.25*w:0);
  const shoulder=-62+chestY;

  // Secondary cloth lag: delayed trail + subtle high-frequency hem ripple + cast updraft.
  const trail=walking?Math.sin(phase-.88):0;
  const flutter=walking?Math.sin(phase*2-1.25):Math.sin((idle||0)*3.2)*.15;
  const gust=(sp?0:channel*2.2+strike*2.6-wind*1.4)+(sp?sp.capeBlow*.55:0);
  const lag=sp?sp.robeBlow:0;
  const drag=trail*(walking?3.4:0)+flutter*1.1-side*(walking?4.4:1.2)-reach*side*.42-gust*side*.5-lag*side*.85;
  const capeBillow=(sp?0:channel*2.4+Math.abs(trail)*1.4+doubleWave*.45)+(sp?(sp.capeBlow+sp.capeLift*.6):0);

  return {
    dx,front,side,back,profile,quarter,walking,
    step,pass,shoulderSwing,wristSwing,
    recoil,wind,strike,follow,channel,
    reach,sway,lean,rise,tilt,chestY,shoulder,
    trail,flutter,drag,capeBillow,sp
  };
}
