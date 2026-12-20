import {useEffect,useRef,useState} from 'react';
import {faceEngine,readFace,capturePhoto} from './faceCapture';
import {StableFaceTracker} from './stableFace';
export type LiveResult={descriptor:number[];capture:{mode:'FRONTAL_STABLE';frames:number;duration_ms:number};photo:{filename:string;data:string}};
type LightLease={release:()=>Promise<void>};
export function LiveFace({challenge,label,onComplete,onCancel}:{challenge:string;label:string;onComplete:(r:LiveResult)=>void;onCancel?:()=>void}){
 const video=useRef<HTMLVideoElement>(null),callback=useRef(onComplete),modeRef=useRef<'auto'|'on'|'off'>('auto'),brightness=useRef<LightLease|null>(null);callback.current=onComplete;
 const[message,setMessage]=useState('Menyiapkan kamera dan model di HP…'),[attempt,setAttempt]=useState(0),[failed,setFailed]=useState(false),[mode,setMode]=useState<'auto'|'on'|'off'>('auto'),[autoLight,setAutoLight]=useState(false);
 const light=mode==='on'||mode==='auto'&&autoLight;modeRef.current=mode;
 const requestBrightness=()=>{const api=screen as unknown as {requestBrightnessIncrease?:()=>Promise<LightLease>};if(api.requestBrightnessIncrease)void api.requestBrightnessIncrease().then(lease=>{if(modeRef.current==='off')void lease.release();else{void brightness.current?.release().catch(()=>{});brightness.current=lease;}}).catch(()=>{});};
 useEffect(()=>{if(!light){void brightness.current?.release().catch(()=>{});brightness.current=null;return;}const old=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=old;void brightness.current?.release().catch(()=>{});brightness.current=null;};},[light]);
 useEffect(()=>{let cancelled=false,ended=false,stream:MediaStream|undefined,timer:ReturnType<typeof setTimeout>|undefined,wake:LightLease|undefined;let started=performance.now(),darkFrames=0;const tracker=new StableFaceTracker();setFailed(false);setMessage('Menyiapkan kamera dan model di HP…');setAutoLight(false);
 const meter=document.createElement('canvas');meter.width=32;meter.height=24;const ctx=meter.getContext('2d',{willReadFrequently:true});
 const stop=()=>{ended=true;stream?.getTracks().forEach(t=>t.stop());void wake?.release().catch(()=>{});};
 const keepAwake=()=>{const api=navigator as unknown as {wakeLock?:{request:(type:string)=>Promise<LightLease>}};if(api.wakeLock&&document.visibilityState==='visible')void api.wakeLock.request('screen').then(v=>{if(cancelled||ended)void v.release();else wake=v;}).catch(()=>{});};
 const visibility=()=>{tracker.reset();if(document.visibilityState==='visible')keepAwake();};document.addEventListener('visibilitychange',visibility);
 const tick=async()=>{if(cancelled||ended)return;const tickAt=performance.now();if(tickAt-started>30000){stop();setFailed(true);setMessage('Wajah belum siap. Perbaiki cahaya atau posisi HP, lalu ulangi kamera.');return;}if(document.visibilityState!=='visible'){tracker.reset();timer=setTimeout(()=>void tick(),300);return;}
 try{
  if(video.current?.videoWidth&&ctx){ctx.drawImage(video.current,0,0,32,24);const pixels=ctx.getImageData(0,0,32,24).data;let sum=0;for(let i=0;i<pixels.length;i+=4)sum+=(pixels[i]+pixels[i+1]+pixels[i+2])/3;const dark=sum/(pixels.length/4)<35;darkFrames=dark?darkFrames+1:0;if(darkFrames>=2)setAutoLight(true);if(dark){tracker.reset();setMessage('Kurang cahaya. Dekatkan HP ke wajah atau gunakan lampu di depan wajah.');timer=setTimeout(()=>void tick(),180);return;}}
  const sample=await readFace(video.current!);if(cancelled||ended)return;const stable=tracker.push(sample,performance.now());
  if(stable){const result={...stable,photo:capturePhoto(video.current!,label)};stop();setMessage('Wajah terbaca.');callback.current(result);return;}
  setMessage(Math.abs(sample.yaw)>=.10?'Tatap kamera dengan wajah lurus.':'Tahan wajah sebentar…');
 }catch(e){tracker.reset();if(!cancelled)setMessage((e as Error).message);}
 if(!cancelled&&!ended)timer=setTimeout(()=>void tick(),Math.max(0,120-(performance.now()-tickAt)));
 };
 const openCamera=async()=>{const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});if(cancelled||ended){media.getTracks().forEach(t=>t.stop());return;}stream=media;if(video.current){video.current.srcObject=media;await video.current.play();}};
 void Promise.all([openCamera(),faceEngine()]).then(()=>{if(cancelled||ended)return;started=performance.now();keepAwake();setMessage('Tatap kamera. Tidak perlu memutar kepala.');void tick();}).catch(e=>{stop();if(!cancelled){setFailed(true);setMessage('Kamera/model belum siap. Periksa izin kamera dan koneksi, lalu ulangi. '+(e as Error).message);}});
 return()=>{cancelled=true;if(timer)clearTimeout(timer);document.removeEventListener('visibilitychange',visibility);stop();};
 },[challenge,label,attempt]);
 return <div className={light?'stack face-light face-light-screen':'stack'} data-light={light?'on':'off'} aria-label="Pemindaian wajah"><div className="flex wrap"><button type="button" className="button secondary" aria-pressed={light} onClick={()=>{if(light)setMode('off');else{modeRef.current='on';setMode('on');requestBrightness();}}}>{light?'Matikan bantuan cahaya':'Bantuan cahaya malam'}</button>{onCancel&&<button type="button" className="button secondary" onClick={onCancel}>Batalkan kamera</button>}</div>{light&&<p className="light-instructions">Cahaya layar aktif. Dekatkan HP sekitar 25–40 cm. Jika masih redup, naikkan kecerahan layar HP. Kecerahan sistem mengikuti pengaturan dan dukungan HP.</p>}{light&&typeof(screen as unknown as {requestBrightnessIncrease?:unknown}).requestBrightnessIncrease==='function'&&<button type="button" className="button secondary" onClick={requestBrightness}>Terangkan layar HP</button>}<div className="camera-frame"><video ref={video} autoPlay playsInline muted/></div><p role="status" className="info-strip">{message}</p>{failed&&<button type="button" className="button secondary" onClick={()=>setAttempt(n=>n+1)}>Ulangi kamera</button>}</div>;
}
