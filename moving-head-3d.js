/* Procedural 3D fixture: fixed base, vertical pan, horizontal tilt. No external dependencies. */
(() => {
'use strict';
const TAU=Math.PI*2,add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),pan=(p,a)=>[p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],-p[0]*Math.sin(a)+p[2]*Math.cos(a)],tilt=(p,a)=>[p[0],p[1]*Math.cos(a)-p[2]*Math.sin(a),p[1]*Math.sin(a)+p[2]*Math.cos(a)];
const camera=norm([0,.14,1]),light=norm([-.55,-.75,1]),half=norm(add(light,camera));
const P=p=>[p[0],(p[1]-.14*p[2])/Math.hypot(1,.14)];
const faces=[];
function face(group,pts,color,emission=0){faces.push({group,pts,color,emission});}
function rings(group,levels,color,segments=16,map=p=>p,cap=true){
 const r=levels.map(([y,rx,rz])=>Array.from({length:segments},(_,i)=>map([rx*Math.cos(TAU*i/segments),y,rz*Math.sin(TAU*i/segments)])));
 for(let j=0;j<r.length-1;j++)for(let i=0;i<segments;i++){let k=(i+1)%segments;face(group,[r[j][i],r[j+1][i],r[j+1][k],r[j][k]],color)}
 if(cap){face(group,r[0].slice().reverse(),color);face(group,r.at(-1),color)}
}
function box(group,x,y,z,w,h,d,color,bevel=2){
 const b=Math.min(bevel,w/3,h/3,d/3),poly=(rx,rz)=>[[-rx+b,-rz],[rx-b,-rz],[rx,-rz+b],[rx,rz-b],[rx-b,rz],[-rx+b,rz],[-rx,rz-b],[-rx,-rz+b]];
 const r=[[-h/2,w/2-b,d/2-b],[-h/2+b,w/2,d/2],[h/2-b,w/2,d/2],[h/2,w/2-b,d/2-b]].map(([dy,rx,rz])=>poly(rx,rz).map(([dx,dz])=>[x+dx,y+dy,z+dz]));
 for(let j=0;j<3;j++)for(let i=0;i<8;i++){let k=(i+1)%8;face(group,[r[j][i],r[j+1][i],r[j+1][k],r[j][k]],color)}face(group,r[0].slice().reverse(),color);face(group,r[3],color);
}
box('base',0,-14,0,66,20,45,[35,38,43],4);
box('base',0,-14,23,29,8,2,[10,13,16],.8);box('base',-3,-14,24.3,17,5,1.2,[36,91,105],.4);
for(let i=0;i<3;i++)box('base',12+i*4,-14,24.3,2,2,1.2,[105,110,116],.25);
for(let i=0;i<5;i++)box('base',-24+i*3,-8,22.9,1,6,1,[10,12,15],.25);
rings('base',[[-5,20,20],[-2,19,19],[1,17,17]],[25,28,32],24);
rings('pan',[[-1,17,17],[3,19,19],[7,18,18]],[47,50,54],24);
box('pan',0,8,0,64,9,23,[36,39,43],3);
for(const side of [-1,1]){
 box('pan',side*28,25,0,9,34,20,[37,40,44],3);
 // Both bearings are coaxial along X, through the center of the optical head.
 rings('pan',[[20.5,7,7],[23.5,8,8],[31.5,8,8],[34,6.8,6.8]],[45,48,53],24,p=>[side*p[1],39+p[0],p[2]]);
 rings('pan',[[33.7,4.6,4.6],[34.8,4.6,4.6]],[19,22,25],18,p=>[side*p[1],39+p[0],p[2]]);
}
rings('head',[[-25,12,14],[-22,18,19],[-14,21,21],[14,21,21],[24,18,18],[29,19,19],[32,19,19]],[27,30,34],24);
for(let i=0;i<6;i++)for(const side of [-1,1])box('head',0,-19+i*4,side*20.2,23,1.8,1.2,[10,13,16],.3);
rings('head',[[25,19,19],[29,21,21],[34,21,21],[35,19,19]],[21,24,28],32,p=>p,false);
function lensRing(y,r0,r1,color,emission=0){for(let i=0;i<40;i++){let a=TAU*i/40,b=TAU*(i+1)/40;face('head',[[r0*Math.cos(a),y,r0*Math.sin(a)],[r1*Math.cos(a),y,r1*Math.sin(a)],[r1*Math.cos(b),y,r1*Math.sin(b)],[r0*Math.cos(b),y,r0*Math.sin(b)]],color,emission)}}
lensRing(35,18,21,[57,61,65]);lensRing(34.6,16.3,18,[10,14,18]);lensRing(34.2,13,16.3,[37,54,67],.35);lensRing(34,7,13,[30,49,65],.8);lensRing(33.8,0,7,[48,67,84],1);
function transform(p,group,a,b){if(group==='base')return p;if(group==='head')p=add(tilt(p,b),[0,39,0]);return pan(p,a)}
function draw(ctx,x,y,s,a,b,level,color){
 const list=[];
 for(const f of faces){let pts=f.pts.map(p=>transform(p,f.group,a,b));let n=norm(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]))),center=pts.reduce((v,p)=>add(v,p.map(x=>x/pts.length)),[0,0,0]);let shade=.46+.64*Math.abs(dot(n,light)),spec=Math.pow(Math.abs(dot(n,half)),16)*12;
 let rgb=f.color.map((v,i)=>Math.min(255,Math.round(v*shade+spec+(f.emission?level*f.emission*(color[i]-v)*.96:0))));list.push({pts:pts.map(P),z:dot(center,camera),fill:`rgb(${rgb.join(',')})`});}
 list.sort((a,b)=>a.z-b.z);ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 for(const f of list){ctx.beginPath();f.pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=f.fill;ctx.fill();ctx.strokeStyle=f.fill;ctx.lineWidth=.35;ctx.stroke();}ctx.restore();
}
function optical(a,b){return {axis:pan(tilt([0,1,0],b),a),lens:transform([0,35,0],'head',a,b),project:P};}
window.KockMovingHead={draw,optical};
})();
