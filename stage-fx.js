/* Virtual stage effects. Visual simulation only; no physical equipment control. */
(() => {
'use strict';
function create(canvas,sparkButton,flameButton){
 const c=canvas.getContext('2d');
 const state={spark:false,flame:false},particles=[],maxParticles=2200;
 let time=0,previousLayout='',carry=Array(8).fill(0);
 const rand=(a,b)=>a+(b-a)*Math.random();
 function sync(){for(const [b,key] of [[sparkButton,'spark'],[flameButton,'flame']]){b.setAttribute('aria-pressed',String(state[key]));b.querySelector('span').textContent=state[key]?'AN':'AUS';}}
 sparkButton.addEventListener('click',()=>{state.spark=!state.spark;sync();});
 flameButton.addEventListener('click',()=>{state.flame=!state.flame;sync();});
 function reset(){state.spark=state.flame=false;particles.length=0;carry.fill(0);time=0;sync();if(c)c.clearRect(0,0,canvas.width,canvas.height);}
 function layout(w,deck,h){const s=.86;return Array.from({length:8},(_,i)=>({x:w*(i+1)/9,y:deck+Math.min(24,(h-deck)*.58),s,flame:i%2===1,index:i}));}
 function glow(x,y,rx,ry,rgb,alpha){if(alpha<.001)return;c.save();c.translate(x,y);c.scale(rx,ry);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(${rgb},${alpha})`);g.addColorStop(.28,`rgba(${rgb},${alpha*.48})`);g.addColorStop(1,`rgba(${rgb},0)`);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();}
 function emit(u,flame){const s=u.s,life=flame?rand(.32,.68):rand(.65,1.24);const x=u.x+rand(-2,2)*s,y=u.y-36*s;particles.push({flame,x,y,px:x,py:y,vx:rand(flame?-24:-62,flame?24:62)*s,vy:-rand(flame?200:225,flame?340:360)*s,age:0,life,size:rand(flame?5:.65,flame?12:1.75)*s,seed:rand(0,Math.PI*2)});}
 function render(dt,w,h,vw,vh,units,reduced){
  if(!c||!w||!h)return;
  const d=Math.min(devicePixelRatio||1,2),cw=Math.round(w*d),ch=Math.round(h*d);
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
  const key=`${vw.toFixed(2)}:${vh.toFixed(2)}`;if(key!==previousLayout){particles.length=0;carry.fill(0);previousLayout=key;}
  c.setTransform(cw/vw,0,0,ch/vh,0,0);c.clearRect(0,0,vw,vh);dt=Math.max(0,Math.min(dt,.1));time+=dt;
  c.globalCompositeOperation='lighter';
  for(const u of units){
   const active=u.flame?state.flame:state.spark;
   if(!active)continue;
   const y=u.y-36*u.s;
   if(reduced){glow(u.x,y-28,15,34,u.flame?'255,113,35':'255,205,116',.24);continue;}
   const phase=(time+(u.index%3)*.22)%2.8;
   const jet=u.flame?(phase<.85?Math.min(1,phase/.15,(.85-phase)/.19):0):1;
   if(jet<=0){carry[u.index]=0;continue;}
   glow(u.x,u.y+1,u.flame?65:38,8,u.flame?'255,102,24':'255,196,86',jet*(u.flame?.25:.14));
   glow(u.x,y-6,u.flame?26:14,u.flame?45:24,u.flame?'255,131,38':'255,213,135',jet*.22);
   carry[u.index]+=dt*(u.flame?270:170)*jet;
   while(carry[u.index]>=1&&particles.length<maxParticles){emit(u,u.flame);carry[u.index]--;}
   carry[u.index]=Math.min(carry[u.index],1);
  }
  if(reduced)particles.length=0;
  for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.age+=dt;if(p.age>=p.life){particles.splice(i,1);continue;}p.px=p.x;p.py=p.y;
   const t=p.age/p.life;
   if(p.flame){p.vx+=Math.sin(time*16+p.seed+p.age*13)*dt*48;p.vy+=dt*34;p.x+=p.vx*dt;p.y+=p.vy*dt;
    const fade=Math.min(1,p.age/.035)*(1-t)**1.5,r=p.size*(.8+2.3*t),color=t<.18?'255,204,82':t<.55?'255,111,20':'185,35,5';
    glow(p.x,p.y,r,r*1.65,color,fade*.33);if(t<.25)glow(p.x,p.y,r*.55,r, '255,244,187',fade*.18);
   }else{p.vy+=dt*340;p.vx*=Math.exp(-dt*.32);p.x+=p.vx*dt;p.y+=p.vy*dt;const a=(1-t)**.65;
    const color=t<.25?'255,244,209':t<.7?'255,195,86':'237,98,25';c.strokeStyle=`rgba(${color},${a*.94})`;c.lineWidth=p.size;c.lineCap='round';c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.028,p.y-p.vy*.028);c.stroke();if(p.size>1.1)glow(p.x,p.y,p.size*4,p.size*4,color,a*.17);
   }
  }
  c.globalCompositeOperation='source-over';
 }
 return {layout,render,reset,set:(key,value)=>{if(key in state&&state[key]!==value){state[key]=value;sync();}}};
}
window.KockStageFX={create};
})();
