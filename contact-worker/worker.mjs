const allowed = new Set(['https://kocksolutions.de','https://www.kocksolutions.de']);
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const fields = [['Name',120,true],['email',254,true],['Veranstaltung',200,false],['Nachricht',5000,true]];
function reply(origin,status,body){
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
  if(allowed.has(origin)) Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Accept','Access-Control-Max-Age':'600'});
  return new Response(body===null?null:JSON.stringify(body),{status,headers});
}
async function readLimited(request){
  if(!request.body) throw new Error('empty');
  const reader=request.body.getReader(),decoder=new TextDecoder();let length=0,raw='';
  try {while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>32768){await reader.cancel();throw new Error('too large')}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode();return JSON.parse(raw)}finally{reader.releaseLock()}
}
export default {
  async fetch(request,env){
    const origin=request.headers.get('Origin')||'';
    if(new URL(request.url).pathname!=='/api/contact')return reply(origin,404,{error:'not_found'});
    if(!allowed.has(origin))return reply(origin,403,{error:'origin'});
    if(request.method==='OPTIONS')return reply(origin,204,null);
    if(request.method!=='POST')return reply(origin,405,{error:'method'});
    if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return reply(origin,415,{error:'type'});
    try{
      const ip=request.headers.get('CF-Connecting-IP')||'unknown';
      if(!(await env.CONTACT_LIMIT.limit({key:ip})).success)return reply(origin,429,{error:'rate_limit'});
      if(!(await env.GLOBAL_LIMIT.limit({key:'contact'})).success)return reply(origin,429,{error:'rate_limit'});
      let input;try{input=await readLimited(request)}catch{return reply(origin,400,{error:'invalid'})}
      if(!input||typeof input!=='object'||Array.isArray(input)||input._honey)return reply(origin,400,{error:'invalid'});
      const data={};for(const [field,max,required] of fields){const val=input[field]??'';if(typeof val!=='string'||val.length>max||(required&&!val.trim()))return reply(origin,400,{error:'invalid'});data[field]=val.trim()}
      if(!emailPattern.test(data.email)||/[\r\n]/.test(data.email))return reply(origin,400,{error:'invalid'});
      const id=crypto.randomUUID();
      await env.CONTACT_QUEUE.send({id,created:new Date().toISOString(),...data});
      return reply(origin,202,{accepted:true,id});
    }catch(error){console.error('Contact acceptance failed',error?.code||error?.name||'error');return reply(origin,503,{error:'unavailable'})}
  },
  async queue(batch,env){
    for(const message of batch.messages){
      const d=message.body;
      try{
        await env.EMAIL.send({to:'hannothom@gmail.com',from:'formular@kocksolutions.de',replyTo:d.email,subject:'Neue Anfrage Ã¼ber kocksolutions.de',text:[`Anfrage-ID: ${d.id}`,`Eingang: ${d.created}`,`Name: ${d.Name}`,`E-Mail: ${d.email}`,`Veranstaltung: ${d.Veranstaltung||'â€“'}`,'',d.Nachricht].join('\n')});
        message.ack();
      }catch(error){console.error('Contact delivery failed',d.id,error?.code||error?.name||'error');message.retry({delaySeconds:60});}
    }
  }
};

