'use strict';
(function(root){
 function candidates(lines){const out=[];for(const line of lines){const context=String(line).slice(0,400);for(const m of context.matchAll(/(?<![\d.,-])(\d+(?:[.,]\d+)?)\s*A\b/gi)){const amps=Number(m[1].replace(',','.'));if(!(amps>0&&Number.isFinite(amps)))continue;const risk=/inrush|einschalt|surge|output|ausgang|fuse|sicherung|breaker|peak|spitze/i.test(context);const operating=/max(?:imum|imal)?\.?\s*(?:input\s*)?(?:current|stromaufnahme|betriebsstrom)|(?:input current|eingangsstrom|stromaufnahme).*max/i.test(context);out.push({amps,label:`${m[1]} A · ${risk?'⚠ andere Stromart möglich · ':operating?'Maximalstrom-Hinweis · ':''}${context}`,rank:risk?2:operating?0:1});}}return [...new Map(out.map(x=>[x.label,x])).values()].sort((a,b)=>a.rank-b.rank).slice(0,60);}
 const api={candidates};if(typeof module!=='undefined')module.exports=api;else root.PhaseImport=api;
})(globalThis);
