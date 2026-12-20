// Shared web / native adapters. No remote runtime dependencies in the PWA.
export const native=()=>globalThis.Capacitor?.isNativePlatform?.()===true;
export async function exportFile(name,data,type){
 if(native()){
  const cap=globalThis.Capacitor;
  const fs=cap.Plugins?.Filesystem,share=cap.Plugins?.Share;
  if(!fs||!share)throw Error('Native Filesystem / Share plugin missing');
  const path='loadbar-'+Date.now()+'/'+name.replace(/[^\p{L}\p{N}_.-]/gu,'_');
  const result=await fs.writeFile({path,data,directory:'CACHE',encoding:'utf8',recursive:true});
  await share.share({title:name,files:[result.uri]});return;
 }
 const file=new File([data],name,{type});
 if(globalThis.matchMedia?.('(display-mode: standalone)').matches&&navigator.canShare?.({files:[file]})){
  await navigator.share({files:[file],title:name});return;
 }
 const u=URL.createObjectURL(file),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);
}
export function setupInstall(button,notify,t){
 let prompt=null;const standalone=()=>native()||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const sync=()=>button.hidden=standalone();sync();
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;sync()});
 window.addEventListener('appinstalled',()=>{prompt=null;button.hidden=true});
 button.onclick=async()=>{if(prompt){let p=prompt;prompt=null;try{await p.prompt()}catch(e){notify(e.message)}return}notify(t('Im Browser-Menü „App installieren“ oder „Zum Home-Bildschirm“ wählen. Auf iOS: Safari → Teilen → Zum Home-Bildschirm.','Use the browser menu: Install app or Add to Home Screen. On iOS: Safari → Share → Add to Home Screen.'))};
}
export const supportsScan=()=>typeof globalThis.BarcodeDetector==='function'&&typeof globalThis.createImageBitmap==='function';
export async function scanImage(file){
 if(!supportsScan())throw Error('BarcodeDetector unavailable');
 const bitmap=await createImageBitmap(file);try{const detector=new BarcodeDetector();return [...new Set((await detector.detect(bitmap)).map(x=>x.rawValue).filter(Boolean))]}finally{bitmap.close()}
}
export function zoomBox(box,base,factor,x,y){const w=Math.max(base[2]/8,Math.min(base[2]*2,box[2]/Math.max(.001,factor))),f=w/box[2];return [x-(x-box[0])*f,y-(y-box[1])*f,w,box[3]*f]}
