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

// Mage-specific body articulation & cloth inertia curves.
// Keeps foot contact identical to gait() while enriching torso twist,
// casting poise, staff windup/strike/follow-through, and cape/hem lag.
export function mageKinematics({angle,phase,idle,cast,attack,hurt}){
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
  const recoil=smooth(hurt/.12)*(1-smooth((hurt-.34)/.66));
  const wind=smooth(attack/.25)*(1-smooth((attack-.25)/.15))*(1-recoil);
  const strike=smooth((attack-.25)/.15)*(1-smooth((attack-.40)/.60))*(1-recoil);
  const follow=smooth((attack-.40)/.20)*(1-smooth((attack-.60)/.40))*(1-recoil);
  const channel=smooth(cast)*(1-recoil*.7);

  const reach=strike*7.6-wind*4.4-recoil*9.5+channel*1.4;
  const sway=pass*1.75*Math.abs(front)+side*strike*2.2-channel*side*.6;
  const lean=side*(1.2+(walking?2.1:0)+reach)+front*(step*1.75+wind*3.2-strike*3.2+recoil*3.2-channel*1.2);
  const rise=(walking?pass*pass*1.9-.5-pass*step*.72:idle)-wind*2.1-strike*1.5-recoil*2.5+channel*1.7;
  const tilt=shoulderSwing*1.55+wind*3.4-strike*2.3+recoil*2.6-channel*1.3;
  const chestY=front*reach*.5+recoil*1.5-channel*.8;
  const shoulder=-62+chestY;

  // Secondary cloth lag: delayed trail + subtle high-frequency hem ripple + cast updraft.
  const trail=walking?Math.sin(phase-.88):0;
  const flutter=walking?Math.sin(phase*2-1.25):Math.sin((idle||0)*3.2)*.15;
  const gust=channel*2.2+strike*2.6-wind*1.4;
  const drag=trail*2.9+flutter*.95-side*(walking?4.4:1.2)-reach*side*.42-gust*side*.5;
  const capeBillow=channel*2.4+Math.abs(trail)*1.4+doubleWave*.45;

  return {
    dx,front,side,back,profile,quarter,walking,
    step,pass,shoulderSwing,wristSwing,
    recoil,wind,strike,follow,channel,
    reach,sway,lean,rise,tilt,chestY,shoulder,
    trail,flutter,drag,capeBillow
  };
}
