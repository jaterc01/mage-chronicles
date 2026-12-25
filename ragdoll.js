// Ragdoll physics for fallen monsters: bones, joints, gravity, friction and walls.
// Units are world pixels. x and y lie on the ground, z points up.
// On the screen a point is at (x, y/2 - z*UP).
export const UP=.87;
const STEP=1/60,GRAVITY=1500,ROUNDS=6;

// Lengths of a body until the measured ones have loaded.
const BODY={height:88,hip:42,shoulder:70,hipWidth:12,shoulderWidth:24,armUpper:17,armLower:21,legUpper:21,legLower:22,head:17};
export const KINDS={
  skeleton:{mass:.8,bounce:.32,matter:'bone',loose:1},
  archer:{mass:.75,bounce:.32,matter:'bone',loose:1},
  zombie:{mass:1.15,bounce:.08,matter:'flesh',loose:0},
  ghoul:{mass:.95,bounce:.1,matter:'flesh',loose:0},
  warden:{mass:1.8,bounce:.14,matter:'metal',loose:0},
  boss:{mass:2.6,bounce:.1,matter:'metal',loose:0,scale:1.45},
  slime:{mass:.7,bounce:.2,matter:'slime',loose:0},
  wolf:{mass:.9,bounce:.14,matter:'flesh',loose:0,flat:true},
  hound:{mass:.95,bounce:.14,matter:'flesh',loose:0,flat:true},
  alpha:{mass:1.35,bounce:.12,matter:'flesh',loose:0,flat:true,scale:1.35},
  spider:{mass:.85,bounce:.16,matter:'flesh',loose:0,flat:true},
  matron:{mass:1.3,bounce:.14,matter:'flesh',loose:0,flat:true,scale:1.4},
  wraith:{mass:.7,bounce:.08,matter:'flesh',loose:0,flat:true},
  golem:{mass:2.4,bounce:.08,matter:'metal',loose:0,flat:true},
  rime:{mass:2.4,bounce:.08,matter:'metal',loose:0,flat:true},
  drake:{mass:1.55,bounce:.12,matter:'flesh',loose:0,flat:true},
  knight:{mass:1.8,bounce:.14,matter:'metal',loose:0},
  gator:{mass:1.5,bounce:.1,matter:'flesh',loose:0,flat:true},
  sporeling:{mass:.8,bounce:.2,matter:'slime',loose:0,flat:true},
  sporelet:{mass:.5,bounce:.26,matter:'slime',loose:0,flat:true},
  marshwisp:{mass:.5,bounce:.2,matter:'bone',loose:0,flat:true},
  mite:{mass:.9,bounce:.16,matter:'bone',loose:0,flat:true},
  yeti:{mass:2,bounce:.08,matter:'flesh',loose:0,flat:true},
  witch:{mass:.85,bounce:.08,matter:'flesh',loose:0,flat:true},
  treant:{mass:2.6,bounce:.06,matter:'bone',loose:0,flat:true},
  rootking:{mass:3.4,bounce:.05,matter:'bone',loose:0,flat:true},
  wyrm:{mass:3.2,bounce:.05,matter:'flesh',loose:0,flat:true},
  sexton:{mass:1,bounce:.08,matter:'flesh',loose:0,flat:true},
  marshal:{mass:2.2,bounce:.12,matter:'metal',loose:0,scale:1.25},
  jailer:{mass:3.2,bounce:.06,matter:'metal',loose:0,flat:true},
  brood:{mass:2.4,bounce:.08,matter:'flesh',loose:0,flat:true},
  oracle:{mass:1.2,bounce:.08,matter:'flesh',loose:0,flat:true},
  guard:{mass:.8,bounce:.32,matter:'bone',loose:1},
};
// push: along the blow. lift: upward. spread: away from the centre. twist: sideways at the shoulders.
// loose: chance that a joint of a skeleton opens. stiff: frozen in its last pose.
export const BLOWS={
  attack:{push:170,lift:80,spread:0,twist:150,loose:.55},
  light:{push:235,lift:60,spread:0,twist:40,loose:.4,high:1},
  fire:{push:165,lift:300,spread:150,twist:90,loose:.92},
  ice:{push:120,lift:30,spread:0,twist:20,loose:0,stiff:true},
  turn:{push:0,lift:0,spread:12,twist:0,loose:1},
};

function randomOf(seed){
  let s=seed>>>0||1;
  return ()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9>>>0)>>>8)/16777216;
}

export class Ragdoll{
  // x, y: feet on the ground. angle: screen direction it faced. from: screen direction of the blow.
  constructor({kind,x,y,angle=Math.PI/2,from=0,by='attack',rig,seed=1,wall}){
    this.kind=kind;this.by=BLOWS[by]?by:'attack';
    this.type=KINDS[kind]||KINDS.zombie;this.wall=wall;
    this.age=0;this.rest=0;this.asleep=false;this.contacts=[];
    this.p=[];this.bones=[];this.joints=[];this.left=0;
    this.random=randomOf(seed);
    const blow=BLOWS[this.by],r=this.random;
    // Screen directions become ground directions: the ground is seen at half height.
    const ground=a=>{const u=Math.cos(a),v=Math.sin(a)*2,n=Math.hypot(u,v)||1;return [u/n,v/n]};
    this.push=ground(from);
    if(kind==='slime')this.splash(x,y,blow);
    else if(this.type.flat)this.slide(x,y);
    else this.stand(x,y,ground(angle),{...BODY,...rig},blow,rig?1:this.type.scale);
    const [fx,fy]=this.push,w=1/this.type.mass;
    const mid=this.middle(),side=r()<.5?-1:1;
    const damp=this.type.flat?.72:1;
    for(const p of this.p){
      const h=Math.max(0,(p.z-mid.z)/40+.5),dx=p.x-mid.x,dy=p.y-mid.y,n=Math.hypot(dx,dy)+4;
      const k=blow.high?.35+h*1.1:.6+h*.5;
      const loose=.86+r()*.28;
      const vx=(fx*blow.push*k+dx/n*blow.spread-fy*side*blow.twist*(h-.45))*w*loose*damp;
      const vy=(fy*blow.push*k+dy/n*blow.spread+fx*side*blow.twist*(h-.45))*w*loose*damp;
      const vz=blow.lift*(.7+r()*.6)*w*(this.type.flat?.55:1);
      const cap=Math.min(1,(this.type.flat?240:330)/(Math.hypot(vx,vy)||1));
      p.ox=p.x-vx*cap*STEP;p.oy=p.y-vy*cap*STEP;p.oz=p.z-vz*STEP;
    }
    // The weapon leaves the hand and lands beside the body.
    if(this.weapon&&!blow.stiff&&blow.push){
      const out=(60+r()*70)*side*w,turn=(r()<.5?-1:1)*70*w;
      this.weapon.forEach((p,i)=>{
        const s=i?turn:-turn;
        p.ox-=(-fy*(out+s)+fx*40*w)*STEP;p.oy-=(fx*(out+s)+fy*40*w)*STEP;p.oz-=(70+r()*50)*w*STEP;
      });
    }
  }
  point(x,y,z,r=3){const p={x,y,z,r,ox:x,oy:y,oz:z};this.p.push(p);return p}
  bone(name,a,b,extra){
    const bone={name,a,b,len:Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),...extra};
    this.bones.push(bone);return bone;
  }
  // Two points held at a distance, or never closer than it.
  tie(a,b,len=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),opt={}){this.joints.push({a,b,len,...opt})}
  // Measured bodies are already full size.
  stand(x,y,[fx,fy],m,blow,s=1){
    const lx=-fy,ly=fx,r=this.random;
    const at=(forward,side,z,size)=>this.point(x+fx*forward*s+lx*side*s,y+fy*forward*s+ly*side*s,z*s,size*s);
    const pelvis=at(0,0,m.hip,6),neck=at(2,0,m.shoulder+3,5);
    const torso=this.spine=this.bone('torso',pelvis,neck,{wide:null});
    const loose=()=>this.type.loose*r()<blow.loose*this.type.loose;
    const opens=()=>this.type.loose>0&&loose();
    // The skull rolls away on its own when the neck opens.
    const n2=opens()?at(2,0,m.shoulder+4,5):neck;
    const crown=at(3,0,m.shoulder+4+m.head,6);
    this.bone('head',n2,crown);
    if(n2===neck)this.tie(crown,pelvis,(m.shoulder-m.hip)*.8*s,{min:true});
    const shoulders=[],hips=[];
    for(const k of [-1,1]){
      const free=opens(),sw=k*m.shoulderWidth/2,hw=k*m.hipWidth/2;
      const shoulder=at(1,sw,m.shoulder,3),elbow=at(-2+r()*4,sw+k*4,m.shoulder-m.armUpper,3);
      const hand=at(4+r()*6,sw+k*5,m.shoulder-m.armUpper-m.armLower*.92,3);
      this.bone('armUpper',shoulder,elbow,{side:k});
      const elbow2=free&&r()<.6?at(-2,sw+k*4,m.shoulder-m.armUpper,3):elbow;
      this.bone('armLower',elbow2,hand,{side:k,hand:true});
      if(!free){this.tie(shoulder,neck);this.tie(shoulder,pelvis)}
      if(elbow2===elbow)this.tie(shoulder,hand,(m.armUpper+m.armLower)*.5*s,{min:true});
      shoulders.push(shoulder);
      const drop=opens(),hip=at(0,hw,m.hip,4),knee=at(3,hw+k*1.5,m.hip-m.legUpper,3.5),foot=at(1,hw+k*2,2,3);
      this.bone('legUpper',hip,knee,{side:k});
      const knee2=drop&&r()<.6?at(3,hw+k*1.5,m.hip-m.legUpper,3.5):knee;
      this.bone('legLower',knee2,foot,{side:k});
      if(!drop){this.tie(hip,pelvis);this.tie(hip,neck)}
      if(knee2===knee)this.tie(hip,foot,(m.legUpper+m.legLower)*.55*s,{min:true});
      hips.push(hip);
    }
    // The chest keeps its width.
    this.tie(shoulders[0],shoulders[1],m.shoulderWidth*s,{soft:.5});
    this.tie(hips[0],hips[1],m.hipWidth*s,{soft:.5});
    torso.wide=shoulders;
    const firm=this.p.length;
    if(m.weapon){
      const hand=this.bones.filter(b=>b.hand)[1].b;
      const grip=this.point(hand.x,hand.y,hand.z,2),end=this.point(hand.x+fx*m.weapon*s*.7,hand.y+fy*m.weapon*s*.7,hand.z+m.weapon*s*.7,2);
      this.bone('weapon',grip,end);
      this.weapon=[grip,end];
    }
    if(blow.stiff)for(let i=0;i<firm;i++)for(let j=i+1;j<firm;j+=2)this.tie(this.p[i],this.p[j]);
  }
  slide(x,y){
    // Single ground-sliding mass for pre-rendered dead sprites; drops far enough to trigger landing contact.
    this.point(x,y,24,4);
  }
  splash(x,y,blow){
    const r=this.random,n=blow.stiff?4:7;
    for(let i=0;i<n;i++){
      const a=r()*7,d=r()*9;
      const p=this.point(x+Math.cos(a)*d,y+Math.sin(a)*d*2,6+r()*18,3);
      this.bones.push({name:'blob',a:p,b:p,len:0,shape:i});
    }
  }
  middle(){
    let x=0,y=0,z=0;
    for(const p of this.p){x+=p.x;y+=p.y;z+=p.z}
    const n=this.p.length;return {x:x/n,y:y/n,z:z/n};
  }
  // dt in seconds. Returns true while something still moves.
  advance(dt){
    if(this.asleep)return false;
    this.left=Math.min(.1,this.left+dt);
    while(this.left>=STEP&&!this.asleep){this.left-=STEP;this.tick()}
    return !this.asleep;
  }
  tick(){
    this.age+=STEP;
    const {bounce,mass}=this.type,air=.996;
    for(const p of this.p){
      const vx=(p.x-p.ox)*air,vy=(p.y-p.oy)*air,vz=(p.z-p.oz)*air-GRAVITY*STEP*STEP;
      p.ox=p.x;p.oy=p.y;p.oz=p.z;
      p.x+=vx;p.y+=vy;p.z+=vz;
      p.fall=-vz/STEP;
    }
    // Nothing holds a dead body up: a trunk that still sits leans over until it lies down.
    if(this.spine&&this.age>.25){
      const {a,b}=this.spine;
      if(b.z-a.z>8){
        let dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy);
        if(n<4){dx=this.push[0];dy=this.push[1];n=1}
        const k=900*STEP*STEP;
        b.x+=dx/n*k;b.y+=dy/n*k;this.rest=0;
      }
    }
    for(let i=0;i<ROUNDS;i++){
      for(const b of this.bones)if(b.len)hold(b.a,b.b,b.len,1);
      for(const j of this.joints){
        if(j.min){const d=Math.hypot(j.a.x-j.b.x,j.a.y-j.b.y,j.a.z-j.b.z);if(d<j.len)hold(j.a,j.b,j.len,.5)}
        else hold(j.a,j.b,j.len,j.soft||1);
      }
      for(const p of this.p)if(p.z<p.r)p.z=p.r;
    }
    let fastest=0;
    for(const p of this.p){
      if(p.z<=p.r+.01){
        const hit=p.fall;
        if(hit>130&&!p.down)this.contacts.push({x:p.x,y:p.y,speed:hit*mass});
        p.down=true;
        // Bounce a little, then rub to a stop.
        p.oz=hit>90?p.z-hit*bounce*STEP:p.z;
        const rub=this.by==='ice'?.93:.72;
        p.ox=p.x-(p.x-p.ox)*rub;p.oy=p.y-(p.y-p.oy)*rub;
      }else if(p.z>p.r+4)p.down=false;
      if(this.wall?.(p.x,p.y)&&!this.wall(p.ox,p.oy)){
        const vx=p.x-p.ox,vy=p.y-p.oy;
        p.x=p.ox;p.y=p.oy;p.ox=p.x+vx*.3;p.oy=p.y+vy*.3;
      }
      fastest=Math.max(fastest,Math.hypot(p.x-p.ox,p.y-p.oy,p.z-p.oz));
    }
    this.rest=fastest<.12?this.rest+STEP:0;
    if(this.rest>.3||this.age>5)this.asleep=true;
  }
}
function hold(a,b,len,k){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz)||.001,q=(d-len)/d*.5*k;
  a.x+=dx*q;a.y+=dy*q;a.z+=dz*q;b.x-=dx*q;b.y-=dy*q;b.z-=dz*q;
}
export const flat=p=>({x:p.x,y:p.y*.5-p.z*UP});
