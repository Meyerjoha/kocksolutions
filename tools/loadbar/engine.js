import {profileFits,validProfile,limits} from './profiles.js?v=2';
// Dimensions in mm, mass in kg. All packing is a geometric planning model.
export const uid=()=>globalThis.crypto?.randomUUID?.()??Math.random().toString(36).slice(2);
export const box=(p,m)=>({x:p.x,y:p.y,z:p.z??0,l:p.rot?m.w:m.l,w:p.rot?m.l:m.w,h:m.h+(m.wheelH??0)});
const EPS=1e-7;
export const overlaps=(a,b)=>a.x<b.x+b.l-EPS&&a.x+a.l>b.x+EPS&&a.y<b.y+b.w-EPS&&a.y+a.w>b.y+EPS&&a.z<b.z+b.h-EPS&&a.z+a.h>b.z+EPS;
const contains=(a,b)=>a.x<=b.x+EPS&&a.y<=b.y+EPS&&a.x+a.l>=b.x+b.l-EPS&&a.y+a.w>=b.y+b.w-EPS;
const expand=(b,g)=>({...b,x:b.x-g,y:b.y-g,l:b.l+2*g,w:b.w+2*g});
export const material=(s,p)=>s.materials.find(m=>m.id===p.mid);
export const groupOf=m=>(m.group??m.dept??'').trim().slice(0,120);
export const left=(s,m)=>Math.max(0,m.qty-s.placements.filter(p=>p.mid===m.id).length);
export function packingSettings(s){
 const p=s.pack??{}, groups=[...new Set([...(p.groups??[]),...s.materials.map(groupOf)])];
 return {groups,ordered:p.ordered??false,strict:p.strict??true,stacking:p.stacking??true,sameGroup:p.sameGroup??true,gap:p.gap??0,maxLayers:p.maxLayers??3,repack:p.repack??false,defaultTop:p.defaultTop??'own'};
}
// Fahrzeug mit Gewerken nimmt nur diese Gewerke; ohne Zuweisung nimmt es alles.
export const deptAllowed=(v,m)=>!v.depts?.length||v.depts.includes(m.dept||'');
export function geometryErrors(v,b,m,rot,gap=0){
 const e=[];
 if(![b.x,b.y,b.z,b.l,b.w,b.h].every(Number.isFinite)||b.x<0||b.y<0||b.z<0||b.x+b.l>v.l+EPS||b.y+b.w>v.w+EPS||b.z+b.h>v.h+EPS)e.push('bounds');
 if(!profileFits(v,b))e.push('profile');
 if(rot&&!m.rotate)e.push('rotation');
 if(!deptAllowed(v,m))e.push('dept');
 if((v.doorW!=null&&b.w>v.doorW+EPS)||(v.doorH!=null&&b.h>v.doorH+EPS))e.push('door');
 if((v.obstacles||[]).some(o=>overlaps(b,o)))e.push('obstacle');
 if(gap){
  const c=expand(b,gap);
  if(c.x<0||c.y<0||c.x+c.l>v.l+EPS||c.y+c.w>v.w+EPS||!profileFits(v,c)||(v.obstacles||[]).some(o=>overlaps(c,o)))e.push('clearance');
 }
 return e;
}
// Single full support per item. Ambiguous/missing support is not eligible for automatic stacking.
// Leere Auflast = Projektstandard (pack.defaultTop: 'own' = eigenes Gewicht, 'none' = unbegrenzt, Zahl = kg).
export function effectiveTop(s,m){if(m.top!=null)return m.top;const d=s.pack?.defaultTop??'own';return d==='none'?Infinity:d==='own'?m.kg:d}
export function stackGraph(s,ps){
 const nodes=ps.map(p=>{const m=material(s,p);return {p,m:m&&m.top==null?{...m,top:effectiveTop(s,m)}:m}}).filter(n=>n.m).map(n=>({...n,b:box(n.p,n.m),parent:null,children:[],load:0,unknown:false,highest:n.p.z+n.m.h+(n.m.wheelH??0),depth:1,issues:[]}));
 for(const n of nodes){
  if(n.b.z<=EPS)continue;
  const supports=nodes.filter(a=>a!==n&&Math.abs(a.b.z+a.b.h-n.b.z)<EPS&&contains(a.b,n.b));
  if(supports.length!==1){n.issues.push('support');continue}
  n.parent=supports[0];n.parent.children.push(n);
  if(n.m.onTop===false||n.m.rollers===true&&n.m.wheelStack!==true)n.issues.push('stack');
 }
 for(const n of [...nodes].sort((a,b)=>b.b.z-a.b.z)){
  if(n.children.length&&(!n.m.stack||n.m.top==null||n.unknown||n.load>n.m.top+EPS||n.m.maxStackHeight!=null&&n.highest-n.b.z>n.m.maxStackHeight+EPS)){
   n.issues.push('stack');for(const c of n.children)c.issues.push('stack');
  }
  if(n.parent){const a=n.parent;a.load+=n.load+(n.m.kg??0);a.unknown||=n.unknown||n.m.kg==null;a.highest=Math.max(a.highest,n.highest);a.depth=Math.max(a.depth,n.depth+1);}
 }
 return nodes;
}
function spatialErrors(b,nodes,gap,id){
 const e=[];const other=nodes.filter(n=>n.p.id!==id);
 if(other.some(n=>overlaps(b,n.b)))e.push('collision');
 if(gap&&other.some(n=>overlaps(expand(b,gap),n.b)&&!overlaps(b,n.b)))e.push('clearance');
 return e;
}
export function inspect(s,v,p){
 const m=material(s,p);if(!m)return ['Material definition missing'];
 const b=box(p,m),nodes=stackGraph(s,[...s.placements.filter(q=>q.vid===v.id&&q.id!==p.id),p]),node=nodes.find(n=>n.p===p);
 const opt=packingSettings(s);
 return [...new Set([...geometryErrors(v,b,m,p.rot,opt.gap),...spatialErrors(b,nodes,opt.gap,p.id),...(node?.issues??[]),...orderErrors(node,nodes,opt)])];
}
function orderErrors(n,nodes,opt){
 if(!n||!opt.ordered||!opt.strict)return [];
 const rank=opt.groups.indexOf(groupOf(n.m)),b=n.b;
 return nodes.some(a=>a!==n&&((opt.groups.indexOf(groupOf(a.m))<rank&&a.b.x+a.b.l+opt.gap>b.x+EPS)||(opt.groups.indexOf(groupOf(a.m))>rank&&b.x+b.l+opt.gap>a.b.x+EPS)))?['group']:[];
}
export function stats(s,v){
 const ps=s.placements.filter(p=>p.vid===v.id&&material(s,p)),nodes=stackGraph(s,ps),opt=packingSettings(s);
 const kg=nodes.reduce((n,a)=>n+(a.m.kg??0),0),unknown=nodes.filter(a=>a.m.kg==null).length;
 const volume=nodes.reduce((n,a)=>n+a.b.l*a.b.w*a.b.h,0),area=nodes.filter(a=>!a.b.z).reduce((n,a)=>n+a.b.l*a.b.w,0);
 return {kg,unknown,area:area/(v.l*v.w),volume:volume/(v.l*v.w*v.h),over:v.payload!=null&&kg>v.payload,remaining:v.payload!=null&&!unknown?v.payload-kg:null,
  stacked:nodes.filter(n=>n.b.z>EPS).length,errors:nodes.flatMap(n=>[...new Set([...geometryErrors(v,n.b,n.m,n.p.rot,opt.gap),...spatialErrors(n.b,nodes,opt.gap,n.p.id),...n.issues,...orderErrors(n,nodes,opt)])].map(e=>({id:n.p.id,e})))};
}
const variants=m=>m.rotate&&m.l!==m.w?[false,true]:[false];
const canBeAbove=m=>m.onTop===true&&(m.rollers!==true||m.wheelStack===true);
const canCarry=m=>m.stack===true&&m.top!=null;
function chainAllows(n,m,b,opt){
 if(!opt.stacking||!canBeAbove(m)||m.kg==null)return false;
 let levels=2;
 for(let a=n;a;a=a.parent){
  if(a.issues.length||!canCarry(a.m)||a.unknown||a.load+m.kg>a.m.top+EPS||a.b.z>EPS&&!canBeAbove(a.m))return false;
  if(opt.sameGroup&&groupOf(a.m)!==groupOf(m))return false;
  if(a.m.maxStackHeight!=null&&Math.max(a.highest,b.z+b.h)-a.b.z>a.m.maxStackHeight+EPS)return false;
  if(a.parent)levels++;
 }
 return levels<=opt.maxLayers;
}
// Exact edges of floor plan, obstacles, interior profiles and other boxes.
// Add both near and far edge candidates, including the rear edge.
function axisCandidates(v,nodes,m,axis,z,size,h,gap){
 const span=axis==='x'?'l':'w',max=v[span],values=[gap,max-gap-size];
 const edges=(min,max)=>values.push(max+gap,min-gap-size);
 for(const a of [...nodes.map(n=>n.b),...(v.obstacles??[])])if(a.z<z+h-EPS&&a.z+a.h>z+EPS)edges(a[axis],a[axis]+a[span]);
 for(const r of v.profiles??[]){
  if(r.z0>=z+h||r.z1<=z)continue;
  if(r.axis===axis){const [a,b]=limits(r,Math.max(z,r.z0)),[c,d]=limits(r,Math.min(z+h,r.z1));values.push(Math.max(a,c)+gap,Math.min(b,d)-gap-size)}
  else values.push(r.end+gap,r.start-gap-size);
 }
 return [...new Set(values.map(x=>Math.round(x*1e6)/1e6))].filter(x=>Number.isFinite(x)&&x>=gap-EPS&&x+size<=max-gap+EPS).sort((a,b)=>a-b);
}
function rankOf(opt,m){return opt.groups.indexOf(groupOf(m))}
function groupRange(v,nodes,m,opt,size){
 let min=opt.gap,max=v.l-opt.gap-size;
 if(opt.ordered&&opt.strict){
  const rank=rankOf(opt,m);
  for(const n of nodes){const r=rankOf(opt,n.m);if(r<rank)min=Math.max(min,n.b.x+n.b.l+opt.gap);if(r>rank)max=Math.min(max,n.b.x-opt.gap-size)}
 }
 return [min,max];
}
const MAX_CHECKS=240000;
function findPosition(v,nodes,m,opt,strategy,budget){
 const reasons=new Set(),gap=opt.gap;
 if(m.kg==null)return {reasons:['weight']};
 if(v.payload==null)return {reasons:['payloadUnknown']};
 if(nodes.some(n=>n.m.kg==null))return {reasons:['weight']};
 if(nodes.some(n=>n.issues.length||geometryErrors(v,n.b,n.m,n.p.rot,gap).length||spatialErrors(n.b,nodes,gap,n.p.id).length||orderErrors(n,nodes,opt).length))return {reasons:['existing']};
 if(nodes.reduce((n,a)=>n+a.m.kg,0)+m.kg>v.payload+EPS)return {reasons:['payload']};
 if(v.doorW==null||v.doorH==null)return {reasons:['doorUnknown']};
 let best=null,score=null;
 const orientations=strategy.rotFirst?[...variants(m)].reverse():variants(m);
 for(const rot of orientations){
  const l=rot?m.w:m.l,w=rot?m.l:m.w,h=m.h+(m.wheelH??0);
  if(w>v.doorW||h>v.doorH){reasons.add('door');continue}
  if(l+2*gap>v.l+EPS||w+2*gap>v.w+EPS||h>v.h+EPS){reasons.add(gap?'clearance':'bounds');continue}
  const [min,max]=groupRange(v,nodes,m,opt,l);
  if(min>max+EPS){reasons.add('group');continue}
  const heights=[0,...(opt.stacking&&canBeAbove(m)?[...new Set(nodes.map(n=>n.b.z+n.b.h))].sort((a,b)=>a-b):[])];
  if(strategy.stackFirst)heights.sort((a,b)=>(a===0)-(b===0)||a-b);
  for(const z of heights){
   if(z+h>v.h+EPS){reasons.add('bounds');continue}
   const consider=(x,y,n=null)=>{
    if(budget.remaining--<=0){reasons.add('budget');return}
    if(x<min-EPS||x>max+EPS){reasons.add('group');return}
    let b={x,y,z,l,w,h};
    const ge=geometryErrors(v,b,m,rot,gap);if(ge.length){ge.forEach(e=>reasons.add(e));return}
    const se=spatialErrors(b,nodes,gap,'');if(se.length){se.forEach(e=>reasons.add(e));return}
    if(z>0&&(!n||!contains(n.b,b)||!chainAllows(n,m,b,opt))){reasons.add('stack');return}
    // Wie beim echten Laden immer von der Stirnwand zum Heck: erst kleinstes X, dann Höhe und Breite der Reihe füllen.
    // Gruppen und Strategien ordnen nur innerhalb dieser Regel.
    const vector=[Math.round(x),strategy.stackFirst?-z:z,y,strategy.rotFirst?!rot:rot];
    if(!score||compareVector(vector,score)<0){score=vector;best={x,y,z,rot}}
   };
   if(z>0){
    for(const n of nodes){
     if(budget.remaining<=0)break;
     if(Math.abs(n.b.z+n.b.h-z)>EPS||n.b.l+EPS<l||n.b.w+EPS<w)continue;
     // Explore all four corners of the support and occupancy edge positions on it.
     const xs=[n.b.x,n.b.x+n.b.l-l,...axisCandidates(v,nodes,m,'x',z,l,h,gap),min,max];
     const ys=[n.b.y,n.b.y+n.b.w-w,...axisCandidates(v,nodes,m,'y',z,w,h,gap)];
     for(const x of new Set(xs)){if(budget.remaining<=0)break;if(x<n.b.x-EPS||x+l>n.b.x+n.b.l+EPS)continue;
      for(const y of new Set(ys)){if(budget.remaining<=0)break;if(y>=n.b.y-EPS&&y+w<=n.b.y+n.b.w+EPS)consider(x,y,n)}
     }
    }
   }else{
    const xs=[...new Set([...axisCandidates(v,nodes,m,'x',0,l,h,gap),min,max])].sort((a,b)=>a-b);
    const ys=axisCandidates(v,nodes,m,'y',0,w,h,gap);
    for(const x of xs){if(budget.remaining<=0)break;if(x<min-EPS||x>max+EPS)continue;for(const y of ys){if(budget.remaining<=0)break;consider(x,y)}}
   }
   if(budget.remaining<=0){reasons.add('budget');break}
  }
 }
 // The order of rot before the horizontal score in a fixed orientation pass would waste the alternate orientation;
 // separate fixed preference passes plus a compactness pass explore both.
 return {position:best,reasons:[...reasons]};
}
function compareVector(a,b){for(let i=0;i<a.length;i++){if(a[i]<b[i])return -1;if(a[i]>b[i])return 1}return 0}
const strategies=[
 {id:'compact',rotFirst:false,stackFirst:true,sort:'support'},
 {id:'rotated',rotFirst:true,stackFirst:true,sort:'support'},
 {id:'floor',rotFirst:false,stackFirst:false,sort:'area'},
 {id:'heavy',rotFirst:true,stackFirst:true,sort:'weight'}
];
function pinned(s,opt){
 if(!opt.repack)return s.placements.map(p=>({...p}));
 const fixed=new Set(s.placements.filter(p=>p.locked||p.status!=='planned').map(p=>p.id));
 for(const v of s.vehicles){
  const nodes=stackGraph(s,s.placements.filter(p=>p.vid===v.id));
  for(const n of nodes)if(fixed.has(n.p.id)){
   // Preserve the entire supporting chain (and keep unsafe existing placements instead of guessing).
   for(let p=n.parent;p;p=p.parent)fixed.add(p.p.id);
   if(n.b.z>0&&!n.parent)for(const p of nodes)fixed.add(p.p.id);
  }
 }
 return s.placements.filter(p=>fixed.has(p.id)).map(p=>({...p}));
}
function runStrategy(s,opt,strategy){
 const keep=pinned(s,opt),placed={...s,placements:keep.slice(),pack:opt};
 const reusable=new Map();
 for(const p of s.placements)if(!keep.some(q=>q.id===p.id)){if(!reusable.has(p.mid))reusable.set(p.mid,[]);reusable.get(p.mid).push(p.id)}
 const budget={remaining:MAX_CHECKS},unplaced=[];
 const sorted=[...s.materials].sort((a,b)=>{
  const groups=opt.ordered?rankOf(opt,a)-rankOf(opt,b):0;
  if(groups)return groups;
  const support=opt.stacking?Number(canCarry(b))-Number(canCarry(a)):0;
  if(strategy.sort==='support'&&support)return support;
  if(strategy.sort==='weight')return (b.kg??0)-(a.kg??0)||support||b.l*b.w-a.l*a.w;
  return b.l*b.w-a.l*a.w||support||b.priority-a.priority||(b.kg??0)-(a.kg??0);
 });
 // Recompute stack graph only once per vehicle per item, not per candidate.
 for(const m of sorted){
  const count=left(placed,m);
  for(let i=0;i<count;i++){
   let fit=null,why=new Set();
   for(const v of s.vehicles){
    if(!deptAllowed(v,m)){why.add('dept');continue}
    const nodes=stackGraph(placed,placed.placements.filter(p=>p.vid===v.id));
    const r=findPosition(v,nodes,m,opt,strategy,budget);
    if(r.position){fit={...r.position,vid:v.id};break}
    r.reasons.forEach(e=>why.add(e));if(budget.remaining<=0)break;
   }
   if(fit){const id=reusable.get(m.id)?.shift()||uid();placed.placements.push({id,mid:m.id,...fit,locked:false,status:'planned'});}
   else{if(!s.vehicles.length)why.add('vehicle');if(budget.remaining<=0)why.add('budget');
    unplaced.push({mid:m.id,count:count-i,reason:why.has('weight')?'weight':why.values().next().value||'space',reasons:[...why].length?[...why]:['space']});break}
  }
 }
 const metrics=s.vehicles.map(v=>stats(placed,v)),errors=metrics.reduce((n,x)=>n+x.errors.length+(x.over?1:0),0);
 const orderPenalty=opt.ordered&&!opt.strict?s.vehicles.reduce((sum,v)=>{
  const nodes=placed.placements.filter(p=>p.vid===v.id).map(p=>({b:box(p,material(s,p)),r:rankOf(opt,material(s,p))}));
  return sum+nodes.reduce((n,a)=>n+nodes.filter(b=>a.r<b.r&&a.b.x+a.b.l>b.b.x+EPS).length,0)
 },0):0;
 return {strategy:strategy.id,placements:placed.placements,unplaced,errors,orderPenalty,stacked:metrics.reduce((n,m)=>n+m.stacked,0),fixed:keep.length,limited:budget.remaining<=0};
}
export function packProposals(s){
 const opt=packingSettings(s);
 if(s.materials.reduce((n,m)=>n+m.qty,0)>500)throw Error('AutoPack limit: 500 items');
 const trials=strategies.map(strategy=>runStrategy(s,opt,strategy));
 trials.sort((a,b)=>compareVector([a.errors,-a.placements.length,a.orderPenalty,-a.stacked],[b.errors,-b.placements.length,b.orderPenalty,-b.stacked]));
 const layouts=new Set();
 return trials.filter(t=>{const key=JSON.stringify(t.placements.map(({mid,vid,x,y,z,rot})=>[mid,vid,x,y,z,rot]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));if(layouts.has(key))return false;layouts.add(key);return true});
}
export function autoPack(s){const result=packProposals(s)[0];s.placements=result.placements;return result.unplaced;}
// Rear-first ordering by actual placement; upper items before lower at the same X.
export function unloadOrder(s,ps){
 const opt=packingSettings(s),all=s.placements,remaining=new Set(ps.map(p=>p.id)),output=[];
 const nodes=s.vehicles.flatMap(v=>stackGraph(s,all.filter(p=>p.vid===v.id)));
 const cmp=(a,b)=>opt.ordered?b.x+b.bLength-(a.x+a.bLength)||b.z-a.z||material(s,a).priority-material(s,b).priority:material(s,a).priority-material(s,b).priority||b.x-a.x||b.z-a.z;
 const sorted=[...ps].sort((a,b)=>cmp({...a,bLength:box(a,material(s,a)).l},{...b,bLength:box(b,material(s,b)).l}));
 while(remaining.size){const p=sorted.find(p=>remaining.has(p.id)&&!nodes.find(n=>n.p.id===p.id)?.children.some(c=>remaining.has(c.p.id)))||sorted.find(p=>remaining.has(p.id));remaining.delete(p.id);output.push(p)}
 return output;
}
export function validate(s){
 if(!s||s.schema!==1||!Array.isArray(s.vehicles)||!Array.isArray(s.materials)||!Array.isArray(s.placements)||typeof s.name!=='string')throw Error('Invalid project');
 const safeId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
 const unique=a=>new Set(a.map(x=>x?.id)).size===a.length&&a.every(x=>x&&safeId(x.id)&&typeof x.name==='string');
 const dim=x=>[x.l,x.w,x.h].every(n=>Number.isFinite(n)&&n>0);
 const mass=n=>n==null||(Number.isFinite(n)&&n>=0),bool=n=>n===undefined||typeof n==='boolean';
 const group=n=>typeof n==='string'&&n.length<=120&&n===n.trim();
 const p=s.pack;
 if(p!==undefined&&(!p||typeof p!=='object'||!Array.isArray(p.groups)||p.groups.length>500||new Set(p.groups).size!==p.groups.length||!p.groups.every(group)||!['ordered','strict','stacking','sameGroup','repack'].every(k=>bool(p[k]))||p.gap!==undefined&&(!Number.isFinite(p.gap)||p.gap<0||p.gap>500)||p.maxLayers!==undefined&&(!Number.isInteger(p.maxLayers)||p.maxLayers<1||p.maxLayers>10)||p.defaultTop!==undefined&&!(p.defaultTop==='own'||p.defaultTop==='none'||Number.isFinite(p.defaultTop)&&p.defaultTop>=0)))throw Error('Invalid packing settings');
 if(!unique(s.vehicles)||!unique(s.materials)||!s.vehicles.every(v=>dim(v)&&mass(v.payload)&&mass(v.doorW)&&mass(v.doorH)&&(v.profiles===undefined||(Array.isArray(v.profiles)&&v.profiles.length<=500&&v.profiles.every(r=>validProfile(v,r))))&&(v.depts===undefined||Array.isArray(v.depts)&&v.depts.length<=50&&v.depts.every(d=>typeof d==='string'&&d.length<=120))&&(v.lashing===undefined||Array.isArray(v.lashing)&&v.lashing.length<=500&&v.lashing.every(o=>o&&typeof o.name==='string'&&['floor','wall','rail'].includes(o.kind)&&[o.x,o.y,o.z,o.l].every(n=>Number.isFinite(n)&&n>=0)&&mass(o.daN)))&&Array.isArray(v.obstacles)&&v.obstacles.every(o=>o&&dim(o)&&[o.x,o.y,o.z].every(Number.isFinite)))||
 !s.materials.every(m=>dim(m)&&mass(m.kg)&&mass(m.top)&&mass(m.maxStackHeight)&&mass(m.wheelH)&&Number.isInteger(m.qty)&&m.qty>=0&&m.qty<=10000&&Number.isFinite(m.priority)&&['onTop','rollers','wheelStack'].every(k=>bool(m[k]))&&(m.group===undefined||group(m.group))&&(m.dept===undefined||typeof m.dept==='string')))throw Error('Invalid library');
 if(new Set(s.placements.map(p=>p.id)).size!==s.placements.length||!s.placements.every(p=>safeId(p.id)&&s.vehicles.some(v=>v.id===p.vid)&&material(s,p)&&[p.x,p.y,p.z].every(Number.isFinite)))throw Error('Invalid placement');
 if(s.materials.some(m=>s.placements.filter(p=>p.mid===m.id).length>m.qty))throw Error('Quantity exceeded');
 return s;
}
