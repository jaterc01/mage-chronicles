// Commands waiting for the server. An unanswered packet is resent unchanged under
// the same number, so the server applies it once however often it arrives.
export class Outbox{
 constructor(){this.reset()}
 reset(){this.seq=0;this.queue=[];this.answered()}
 push(c){
  if(c.type==='step')this.queue=this.queue.filter(x=>x.type!=='step'&&x.type!=='stop');
  if(c.type==='stop')this.queue=this.queue.filter(x=>x.type!=='stop');
  // Releasing the stick must always get through, even after a long outage.
  if(this.queue.length<12||c.type==='stop')this.queue.push(c);
 }
 take(fields){
  return this.sent??={...fields,seq:++this.seq,commands:this.queue.splice(0,5)};
 }
 answered(){this.sent=null;this.failures=0;this.since=0}
 // Returns how long to wait. Jitter keeps five players from retrying together.
 failed(now,random=Math.random){
  this.since||=now;
  return Math.min(2000,150*2**this.failures++)*(.5+random()/2);
 }
}
