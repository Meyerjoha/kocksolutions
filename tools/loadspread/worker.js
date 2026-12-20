importScripts('engine.js');
self.onmessage=e=>{try{self.postMessage({id:e.data.id,result:PhaseEngine.solve(e.data.project)});}catch(err){self.postMessage({id:e.data.id,error:String(err)});}};
