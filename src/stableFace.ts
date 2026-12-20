import {frontalDescriptor} from './faceSamples.ts';
type Sample={descriptor:number[];yaw:number};
export class StableFaceTracker{
 private frames:{sample:Sample;at:number}[]=[];
 reset(){this.frames=[];}
 push(sample:Sample,at:number){
  if(Math.abs(sample.yaw)>=.10){this.reset();return null;}
  const first=this.frames[0],last=this.frames.at(-1);
  if(last&&(at-last.at>1000||at<last.at)||first&&Math.sqrt(sample.descriptor.reduce((n,v,i)=>n+(v-first.sample.descriptor[i])**2,0))>.25)this.reset();
  this.frames.push({sample,at});if(this.frames.length>12)this.frames.shift();
  const duration=Math.round(at-this.frames[0].at);
  if(this.frames.length<3||duration<450)return null;
  return{descriptor:frontalDescriptor(this.frames.map(v=>v.sample)),capture:{mode:'FRONTAL_STABLE' as const,frames:this.frames.length,duration_ms:duration}};
 }
}
