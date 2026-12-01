/* All playback and analysis remain local. Web Audio buffer playback works on file:// as well. */
window.KockShowAudio={create(){
 const button=document.getElementById('autoShow'),name=document.getElementById('musicName'),meter=document.getElementById('audioEnergy'),volume=document.getElementById('showVolume');
 let context,analyser,data,gain,source,selected=null,active=false,starting=false,serial=0,avg=.05,lastBeat=-Infinity,previousBass=0,decoded=null;
 function sync(){button.setAttribute('aria-pressed',String(active));button.querySelector('span').textContent=active?'AN':starting?'LÄDT':'AUS';}
 function stop(){serial++;active=false;starting=false;if(source){try{source.stop();}catch{}source.disconnect();source=null;}meter.value=0;sync();}
 function choose(file,label){stop();selected=file;decoded=null;name.textContent=label;}
 document.getElementById('showMusic').addEventListener('change',e=>{const file=e.target.files[0];if(file)choose(file,file.name);});
 document.getElementById('demoMusic').addEventListener('click',()=>choose(null,'Demo-Track · Original'));
 volume.addEventListener('input',()=>{if(gain)gain.gain.value=+volume.value/100;});
 async function start(){if(starting||active)return;starting=true;sync();const token=++serial;try{
  if(!context){context=new (window.AudioContext||window.webkitAudioContext)();analyser=context.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.48;gain=context.createGain();analyser.connect(gain);gain.connect(context.destination);data=new Uint8Array(analyser.frequencyBinCount);}
  await context.resume();if(token!==serial)return;
  if(!decoded){let bytes;if(selected)bytes=await selected.arrayBuffer();else{const raw=atob(window.KockDemoAudio);bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer;}const buffer=await context.decodeAudioData(bytes);if(token!==serial)return;decoded=buffer;}
  if(token!==serial)return;source=context.createBufferSource();source.buffer=decoded;source.loop=true;source.connect(analyser);gain.gain.value=+volume.value/100;source.start();active=true;avg=.05;lastBeat=-Infinity;previousBass=0;
 }finally{if(token===serial){starting=false;sync();}}}
 function sample(now){if(!active||!analyser)return {energy:0,beat:false};analyser.getByteFrequencyData(data);const bin=context.sampleRate/analyser.fftSize;let bass=0,count=0,total=0;for(let i=0;i<data.length;i++){total+=data[i];if(i*bin>=35&&i*bin<=155){bass+=data[i];count++;}}bass/=Math.max(1,count)*255;const energy=Math.min(1,total/data.length/255*3);avg=avg*.97+bass*.03;const beat=bass>Math.max(.16,avg*1.10)&&bass>previousBass+.008&&now-lastBeat>300;if(beat)lastBeat=now;previousBass=bass;meter.value=energy;return {energy,beat};}
 return {get active(){return active;},get starting(){return starting;},start,stop,sample};
}};
