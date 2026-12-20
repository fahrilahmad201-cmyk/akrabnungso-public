type Sample={descriptor:number[];yaw:number};
// Use frontal frames as the identity reference; turned frames only validate continuity/motion.
export function frontalDescriptor(samples:Sample[]){
 const frontal=samples.filter(v=>Math.abs(v.yaw)<.10);
 if(frontal.length<2)throw Error('Tatap kamera lebih lurus agar wajah terekam jelas.');
 const descriptor=frontal[0].descriptor.map((_,i)=>frontal.reduce((n,v)=>n+v.descriptor[i],0)/frontal.length);
 if(samples.some(v=>Math.sqrt(v.descriptor.reduce((n,x,i)=>n+(x-descriptor[i])**2,0))>.4))throw Error('Wajah berubah; ulangi dengan satu wajah yang sama.');
 return descriptor;
}
