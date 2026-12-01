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
 box('pan',side*28,29,0,9,42,20,[37,40,44],3);
 // Both bearings are coaxial along X, through the center of the optical head.
 rings('pan',[[20.5,7,7],[23.5,8,8],[31.5,8,8],[34,6.8,6.8]],[45,48,53],24,p=>[side*p[1],44+p[0],p[2]]);
 rings('pan',[[33.7,4.6,4.6],[34.8,4.6,4.6]],[19,22,25],18,p=>[side*p[1],44+p[0],p[2]]);
}
rings('head',[[-25,12,14],[-22,18,19],[-14,21,21],[14,21,21],[24,17.8,17.8],[29,18,18],[32,18,18]],[27,30,34],24);
// Vents conform to the curved housing instead of cutting through it.
for(let i=0;i<6;i++)for(const side of [-1,1])for(let j=0;j<8;j++){
 const y=-11+i*4,x=-10+j*2.5,v=(x,y)=>[x,y,side*Math.sqrt(21.3**2-x*x)];
 face('head',[v(x,y),v(x+2.5,y),v(x+2.5,y+1.35),v(x,y+1.35)],[9,11,14]);
}
rings('head',[[25,18.3,18.3],[29,21,21],[34,21,21],[35,19,19]],[21,24,28],32,p=>p,false);
function lensRing(y,r0,r1,color,emission=0){for(let i=0;i<40;i++){let a=TAU*i/40,b=TAU*(i+1)/40;face('head',[[r0*Math.cos(a),y,r0*Math.sin(a)],[r1*Math.cos(a),y,r1*Math.sin(a)],[r1*Math.cos(b),y,r1*Math.sin(b)],[r0*Math.cos(b),y,r0*Math.sin(b)]],color,emission)}}
lensRing(35,18,21,[57,61,65]);lensRing(34.6,16.3,18,[10,14,18]);lensRing(34.2,13,16.3,[37,54,67],.35);lensRing(34,7,13,[30,49,65],.8);lensRing(33.8,0,7,[48,67,84],1);
// Four-cell blinder. All reflector surfaces are recessed in the front housing.
const movingFaces=faces.splice(0);
box('fixed',0,17,-6,111,37,17,[34,37,41],2.7);
box('fixed',0,-2,7,111,4,8,[46,48,51],.8);
box('fixed',0,36,7,111,4,8,[30,33,36],.8);
for(const x of [-54,-27,0,27,54])box('fixed',x,17,7,3,34,8,[27,30,33],.6);
// Yoke, swivel bolts and clamp connect to the bottom truss chord.
box('fixed',0,-23,-2,90,4,10,[45,49,53],1);
for(const side of [-1,1]){
 box('fixed',side*44,-12,-2,4,22,10,[44,47,51],1);
 box('fixed',side*56,8,0,4,25,10,[39,42,46],1);
 box('fixed',side*50,-17,-2,11,4,10,[44,47,51],1);
 rings('fixed',[[55,3.8,3.8],[58,3.8,3.8]],[68,70,72],16,q=>[side*q[1],17+q[0],q[2]]);
}
box('fixed',0,-29,-2,14,8,13,[53,57,61],1.2);
box('fixed',0,-34,-2,20,5,16,[55,59,64],1);
for(const x of [-40.5,-13.5,13.5,40.5]){
 const center=17;
 const map=q=>[x+q[0],center+q[2],q[1]];
 rings('fixed',[[3,12.4,12.4],[9.2,12.4,12.4],[10.5,11.8,11.8]],[14,16,19],32,map,false);
 const levels=[[2.7,2.1],[3.1,4.1],[4.3,6.2],[6.3,8.4],[8.4,10.3],[9.8,11.7]];
 for(let j=0;j<levels.length-1;j++)for(let i=0;i<32;i++){
  const a=TAU*i/32,b=TAU*(i+1)/32, [z0,r0]=levels[j],[z1,r1]=levels[j+1];
  const v=(z,r,a)=>map([r*Math.cos(a),z,r*Math.sin(a)]);
  const g=80+Math.round(34*Math.sin(i*2.7+j*.8)+20*Math.cos(i*.9));
  face('fixed',[v(z0,r0,a),v(z1,r1,a),v(z1,r1,b),v(z0,r0,b)],[g+12,g+8,g],.78);
 }
 for(let i=0;i<32;i++){
  const a=TAU*i/32,b=TAU*(i+1)/32,v=(r,a)=>map([r*Math.cos(a),10.6,r*Math.sin(a)]);
  face('fixed',[v(11.7,a),v(12.5,a),v(12.5,b),v(11.7,b)],[60,63,66]);
 }
 rings('fixed',[[3,1.8,1.8],[5.3,2,2],[6,1.4,1.4]],[172,144,107],16,map,true);
 for(let i=0;i<16;i++){
  const a=TAU*i/16,b=TAU*(i+1)/16;
  face('fixed',[map([0,6.15,0]),map([1.45*Math.cos(a),6.15,1.45*Math.sin(a)]),map([1.45*Math.cos(b),6.15,1.45*Math.sin(b)])],[210,164,103],1);
 }
}
const blinderFaces=faces.splice(0);
// Floor effects: independent depth-tested equipment meshes; nozzle at local y=-35.
function fxUnit(flame){
 const c=flame?[35,39,44]:[47,50,53];
 box('fixed',0,-15,0,flame?37:30,30,30,c,3);
 box('fixed',0,-30,0,flame?37:30,3,30,[64,68,71],1);
 for(const x of [-10,10])for(const z of [-10,10])box('fixed',x,1,z,6,3,6,[18,20,23],.8);
 box('fixed',0,-15,15.4,18,8,1.3,[14,17,20],1);
 box('fixed',-3,-15,16.3,9,3.8,1,[35,91,99],.4);
 for(let i=0;i<3;i++)box('fixed',4+i*2.6,-15,16.3,1.6,1.6,1,[101,108,113],.2);
 for(let i=0;i<5;i++)box('fixed',0,-8+i*-2.1,15.5,flame?24:19,.8,1,[13,15,18],.2);
 rings('fixed',[[-30,8,8],[-34,8,8],[-36,6.8,6.8]],[73,75,77],24,q=>q,false);
 rings('fixed',[[-36,4.6,4.6],[-33,4.6,4.6]],[22,23,25],24,q=>q,false);
 for(let i=0;i<24;i++){let a=TAU*i/24,b=TAU*(i+1)/24,v=(r,t)=>[r*Math.cos(t),-36,r*Math.sin(t)];face('fixed',[v(4.6,a),v(6.8,a),v(6.8,b),v(4.6,b)],[101,103,103]);}
 rings('fixed',[[-33,4.5,4.5],[-32,4.5,4.5]],[25,18,12],24);
 return faces.splice(0);
}
const sparkFaces=fxUnit(false),flameFaces=fxUnit(true);
box('fixed',0,-13,0,38,26,32,[34,38,43],3);box('fixed',0,-13,16.5,31,16,2,[12,15,18],1.5);box('fixed',0,-29,0,28,5,21,[28,32,36],1);box('fixed',0,-29,-.5,13,5.5,10,[16,38,31],1);
for(let i=0;i<5;i++)box('fixed',-12+i*6,-8,17.8,2,7,1,[6,9,12],.4);
box('fixed',0,-30,1,7,1,7,[48,98,72],.3);const laserFaces=faces.splice(0);

// Stationary overhead chain hoist, motor housing, gearbox, chain bag and suspension.
box('fixed',0,-14,0,10,5,12,[81,85,90],1);
box('fixed',0,-10,0,7,5,9,[57,61,65],1);
box('fixed',0,0,0,39,19,23,[36,39,43],2.7);
box('fixed',-16,0,0,8,17,21,[49,53,57],1.7);
rings('fixed',[[15,9,9],[20,9,9],[25,7,7],[27,6,6]],[43,47,51],20,p=>[p[1],p[0],p[2]]);
for(let i=0;i<5;i++)rings('fixed',[[16+i*1.7,9.3,9.3],[16.7+i*1.7,9.3,9.3]],[31,34,38],16,p=>[p[1],p[0],p[2]]);
box('fixed',-4,-1,12,23,11,1.8,[23,26,29],1);
box('fixed',-6,-1,13.2,12,4,0.8,[83,87,89],.3);
for(const x of [-14,6])for(const y of [-4,3])rings('fixed',[[13,1.1,1.1],[13.7,1.1,1.1]],[94,97,100],8,p=>[x+p[0],y+p[2],p[1]]);
box('fixed',0,10,0,9,4,9,[52,56,60],1);
// Chain collection bag with raised lip and rounded bottom.
box('fixed',-25,5,-4,12,4,15,[62,65,68],1);
box('fixed',-25,12,-4,15,12,16,[22,25,29],2);
box('fixed',-25,18,-4,12,4,13,[20,22,25],1.5);
box('fixed',-25,6,-4,16,2,17,[51,54,57],.8);
const hoistFaces=faces.splice(0);
// Oval steel chain links with alternating 90 degree orientation, and curved hook.
function loopMesh(rx,ry,tube,from,to,orient=0,steps=12){
 const seg=6,point=(a,b)=>{const x=(rx+tube*Math.cos(b))*Math.cos(a),y=(ry+tube*Math.cos(b))*Math.sin(a),z=tube*Math.sin(b);return pan([x,y,z],orient)};
 for(let i=0;i<steps;i++)for(let j=0;j<seg;j++){
  const a=from+(to-from)*i/steps,b=from+(to-from)*(i+1)/steps,u=TAU*j/seg,v=TAU*(j+1)/seg;
  face('fixed',[point(a,u),point(b,u),point(b,v),point(a,v)],[98,104,111]);
 }
 return faces.splice(0);
}
const linkFaces=[loopMesh(1.65,2.7,.62,0,TAU,0,10),loopMesh(1.65,2.7,.62,0,TAU,Math.PI/2,10)];
const hookCurve=loopMesh(3.1,3.8,1.25,-Math.PI/2,Math.PI*1.17,0,16);
box('fixed',0,-5,0,4,4,4,[84,89,94],.6);
box('fixed',0,1,0,1,6,1,[128,132,137],.25);
const hookFaces=hookCurve.concat(faces.splice(0));

function transform(p,group,a,b){if(group==='base'||group==='fixed')return p;if(group==='head')p=add(tilt(p,b),[0,44,0]);return pan(p,a)}
// Depth-tested rasterization: per-fragment occlusion, not polygon-center sorting.
function createRenderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true});
 let program,buffer,position,colorLoc,vertices=[];
 if(gl){
  const shader=(type,source)=>{let sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;};
  program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec3 c;varying vec3 col;void main(){gl_Position=vec4(p,1.0);col=c;}'));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 col;void main(){gl_FragColor=vec4(col,1.0);}'));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  buffer=gl.createBuffer();position=gl.getAttribLocation(program,'p');colorLoc=gl.getAttribLocation(program,'c');
 }
 const ctx=gl?null:canvas.getContext('2d');let width,height,depth,image;
 function begin(w,h){width=w;height=h;vertices=[];if(gl){gl.viewport(0,0,canvas.width,canvas.height);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);}else if(ctx){const count=canvas.width*canvas.height;if(!depth||depth.length!==count||image.width!==canvas.width){depth=new Float32Array(count);image=ctx.createImageData(canvas.width,canvas.height);}depth.fill(Infinity);image.data.fill(0);}}
 function draw(mesh,x,y,s,a,b,level,color){
  for(const f of mesh){const pts=f.pts.map(p=>transform(p,f.group,a,b));let n=norm(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));let shade=.43+.66*Math.abs(dot(n,light)),spec=Math.pow(Math.abs(dot(n,half)),18)*12;
   const rgb=f.color.map((v,i)=>{const base=v*shade+spec;return Math.min(255,base+(color[i]-base)*level*f.emission);});
   {const v=pts.map(p=>{const q=P(p);return [(x+q[0]*s)/width*2-1,1-(y+q[1]*s)/height*2,-dot(p,camera)*s/300,...rgb.map(v=>v/255)];});for(let i=1;i<v.length-1;i++)vertices.push(...v[0],...v[i],...v[i+1]);}
  }
 }
 function rasterize(){
  if(!ctx)return;const w=canvas.width,h=canvas.height,data=image.data;
  for(let k=0;k<vertices.length;k+=18){
   const ax=(vertices[k]+1)*w*.5,ay=(1-vertices[k+1])*h*.5,az=vertices[k+2];
   const bx=(vertices[k+6]+1)*w*.5,by=(1-vertices[k+7])*h*.5,bz=vertices[k+8];
   const cx=(vertices[k+12]+1)*w*.5,cy=(1-vertices[k+13])*h*.5,cz=vertices[k+14];
   const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<1e-8)continue;
   const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));
   const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
   const r=Math.round(vertices[k+3]*255),g=Math.round(vertices[k+4]*255),b=Math.round(vertices[k+5]*255);
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const u=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/det;
    const v=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/det,q=1-u-v;
    if(u<-.00001||v<-.00001||q<-.00001)continue;
    const z=u*az+v*bz+q*cz,i=y*w+x;if(z>depth[i])continue;depth[i]=z;const j=i*4;data[j]=r;data[j+1]=g;data[j+2]=b;data[j+3]=255;
   }
  }ctx.putImageData(image,0,0);
 }
 function end(){if(!gl){rasterize();return;}gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(colorLoc);gl.vertexAttribPointer(colorLoc,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,vertices.length/6);}
 return {begin,end,hoist:(x,y,topChord)=>{
  draw(hoistFaces,x,y,1,0,0,0,[0,0,0]);
  const start=y+12,end=topChord-6;
  const count=Math.max(0,Math.floor((end-start)/4.3));
  for(let i=0;i<count;i++)draw(linkFaces[i%2],x,end-i*4.3,1,0,0,0,[0,0,0]);
  draw(hookFaces,x,topChord-3,1,0,0,0,[0,0,0]);
 },laser:(x,y,s)=>draw(laserFaces,x,y,s,0,0,0,[0,0,0]),fx:(x,y,s,flame)=>draw(flame?flameFaces:sparkFaces,x,y,s,0,0,0,[0,0,0]),mode:gl?'webgl-depth':'software-depth',moving:(...args)=>draw(movingFaces,...args),blinder:(x,y,s,level)=>draw(blinderFaces,x,y,s,0,0,level,[255,Math.round(135+105*level),Math.round(54+166*level)])};
}
function optical(a,b){return {axis:pan(tilt([0,1,0],b),a),lens:transform([0,35,0],'head',a,b),project:P};}
window.KockMovingHead={createRenderer,optical};
})();
