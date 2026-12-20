/* Load Spread: conservative arithmetic current aggregation; not an electrical safety assessment. */
(function(root){
'use strict';
function solve(p){
 const errors=[...(p.hardwareErrors||[])], warnings=[]; const finite=(x,min=0)=>typeof x==='number'&&Number.isFinite(x)&&x>=min;
 const dist=new Map(), circuits=new Map();
 if(!finite(p.limit,.01)||!finite(p.reserve)||p.reserve>=100)errors.push('Einspeisegrenze oder Reserve ungültig.');
 dist.set('root',{id:'root',name:'Einspeisung',limit:p.limit,parent:null});
 for(const d of p.distributors){if(dist.has(d.id)||!finite(d.limit,.01))errors.push('Ungültiger Verteiler: '+d.name);else dist.set(d.id,d);}
 function chain(id){const a=[],seen=new Set();while(id){if(seen.has(id)||!dist.has(id))return null;seen.add(id);a.push(id);id=dist.get(id).parent;}return a.includes('root')?a:null;}
 for(const d of dist.values())if(!chain(d.id))errors.push('Verteiler ohne gültige Verbindung: '+d.name);
 for(const c of p.circuits){if(circuits.has(c.id)||!finite(c.limit,.01)||![0,1,2,3].includes(c.phase)||!chain(c.parent))errors.push('Ungültiger Stromkreis: '+c.name);else circuits.set(c.id,c);}
 const units=[], missing=[];
 for(const d of p.devices){if(!Number.isInteger(d.count)||d.count<1||d.count>500||![1,3].includes(d.phases)||!finite(d.amps,.000001)||!finite(d.show)||d.show>100||!finite(d.idle)||d.idle>100){missing.push(d.name);continue;} if(d.circuit!=='auto'&&!circuits.has(d.circuit)){errors.push('Stromkreis fehlt: '+d.name);continue;}
 if(d.sourceType!=='verified')warnings.push('Nicht bestätigte Gerätedaten: '+d.name);if(!d.connector&&p.circuits.some(c=>c.connector)&&!d.name.includes('(Demo)'))warnings.push('Steckertyp nicht angegeben: '+d.name);
 for(let i=0;i<d.count;i++)units.push({id:d.id+':'+i,device:d.id,name:d.name,index:i+1,amps:d.amps,phases:d.phases,show:d.show/100,idle:d.idle/100,circuit:d.circuit,phase:d.phase,connector:d.connector||''});}
 if(missing.length)errors.push('Fehlende/ungültige Gerätedaten: '+missing.join(', '));
 if(units.length*circuits.size>250000)errors.push('Zu viele Kombinationen; Projekt aufteilen oder Stromkreise fest zuweisen.');
 if(units.length>1000)errors.push('Maximal 1.000 Einzelgeräte pro Berechnung.');
 const groupIds=new Set((p.groups||[]).map(g=>g.id));for(const c of circuits.values())if((c.groups||[]).some(id=>!groupIds.has(id)))errors.push('Schutzgruppe fehlt: '+c.name);
 if(errors.length)return {errors,warnings,assignments:[],loads:{},unassigned:[],complete:false};
 const groups=p.groups||[];const all=[...dist.values(),...circuits.values(),...groups], path=new Map([...circuits.values()].map(c=>[c.id,[c.id,...chain(c.parent),...new Set(c.groups||[])]]));
 const opts=units.map(u=>[...circuits.values()].filter(c=>(u.circuit==='auto'||u.circuit===c.id)&&(!u.connector||!c.connector||u.connector===c.connector)&&(u.phases===3?c.phase===3:c.phase!==3&&(u.phase===-1||u.phase===c.phase))).map(c=>c.id));
 const order=units.map((_,i)=>i).sort((a,b)=>opts[a].length-opts[b].length||units[b].amps*units[b].phases-units[a].amps*units[a].phases);
 const empty=()=>Object.fromEntries(all.map(d=>[d.id,[0,0,0]]));
 const modify=(loads,i,cid,sign)=>{if(!cid)return;const u=units[i],c=circuits.get(cid);for(const id of path.get(cid))for(let k=0;k<3;k++)if(c.phase===3||c.phase===k)loads[id][k]+=sign*u.amps;};
 const score=(loads,missing)=>{let overflow=0, reserve=0, worst=0, uneven=0;for(const d of all){const v=loads[d.id];for(const a of v){const r=a/d.limit;overflow+=Math.max(0,r-1)**2;reserve+=Math.max(0,r-(1-p.reserve/100))**2;worst=Math.max(worst,r);}if(dist.has(d.id)){const mean=v.reduce((a,b)=>a+b,0)/3;uneven+=v.reduce((a,b)=>a+(b-mean)**2,0)/(d.limit*d.limit);}}const root=loads.root;return [missing,overflow,reserve,Math.max(...root)/p.limit,worst,uneven];};
 const less=(a,b)=>{for(let k=0;k<a.length;k++){if(a[k]<b[k]-1e-10)return true;if(a[k]>b[k]+1e-10)return false;}return false;};
 let best=null;const trials=units.length>200?2:6;
 for(let t=0;t<trials;t++){const loads=empty(), a=Array(units.length).fill(null);let absent=units.length;const occupied=new Set();const available=c=>!circuits.get(c).exclusive||!occupied.has(c);const occupy=c=>{if(circuits.get(c).exclusive)occupied.add(c)};
 const seq=t===0?order:[...order].sort((i,j)=>opts[i].length-opts[j].length|| (t%2?units[j].amps-units[i].amps:0)||(((i*97+t*31)%101)-((j*97+t*31)%101)));
 for(const i of seq){let pick=null, bs=null;for(const c of opts[i]){if(!available(c))continue;modify(loads,i,c,1);const s=score(loads,absent-1);modify(loads,i,c,-1);if(!bs||less(s,bs)){pick=c;bs=s;}}if(pick){a[i]=pick;occupy(pick);modify(loads,i,pick,1);absent--;}}
 for(let pass=0;pass<3;pass++){let changed=false;for(const i of seq){const old=a[i];if(!old)continue;let pick=old, bs=score(loads,absent);modify(loads,i,old,-1);occupied.delete(old);for(const c of opts[i]){if(!available(c))continue;modify(loads,i,c,1);const s=score(loads,absent);modify(loads,i,c,-1);if(less(s,bs)){bs=s;pick=c;}}modify(loads,i,pick,1);occupy(pick);a[i]=pick;if(pick!==old)changed=true;}if(!changed)break;}
 const s=score(loads,absent);if(!best||less(s,best.s))best={a,loads,s};}
 const loads=Object.fromEntries(all.map(d=>[d.id,{max:best.loads[d.id],show:[0,0,0],idle:[0,0,0],limit:d.limit,name:d.name}]));
 const assignments=[],unassigned=[];for(let i=0;i<units.length;i++){const u=units[i],cid=best.a[i];if(!cid){unassigned.push(u);continue;}const c=circuits.get(cid);assignments.push({...u,circuit:cid,phase:c.phase,circuitName:c.name});for(const id of path.get(cid))for(let k=0;k<3;k++)if(c.phase===3||c.phase===k){loads[id].show[k]+=u.amps*u.show;loads[id].idle[k]+=u.amps*u.idle;}}
 for(const [id,l] of Object.entries(loads))for(let k=0;k<3;k++){if(l.max[k]>l.limit+1e-7)errors.push(`${l.name} · L${k+1}: ${l.max[k].toFixed(2)} A > ${l.limit} A`);else if(l.max[k]>l.limit*(1-p.reserve/100)+1e-7)warnings.push(`${l.name} · L${k+1}: Planungsreserve unterschritten`);}
 if(unassigned.length)errors.push(`${unassigned.length} Geräte ohne passenden Stromkreis.`);
 return {errors,warnings,loads,assignments,unassigned,complete:!errors.length,method:'Heuristik (Mehrfachstart + lokale Verbesserung)'};
}
const api={solve};if(typeof module!=='undefined')module.exports=api;else root.PhaseEngine=api;
})(typeof self!=='undefined'?self:globalThis);
