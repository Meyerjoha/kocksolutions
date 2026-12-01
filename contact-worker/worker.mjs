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
// Branded email template. No remote images or scripts; all form input is escaped.
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function formatReceived(value){
  const date = new Date(value);
  if(Number.isNaN(date.getTime())) return String(value ?? '');
  return new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',dateStyle:'long',timeStyle:'short'}).format(date)+' Uhr (Berlin)';
}
function buildContactEmail(d){
  const received = formatReceived(d.created);
  const name = escapeHtml(d.Name), email = escapeHtml(d.email), event = escapeHtml(d.Veranstaltung || 'Nicht angegeben');
  const message = escapeHtml(d.Nachricht).replace(/\r\n|\r|\n/g,'<br>');
  const row = (label,value) => `<tr><td style="padding:13px 0;border-bottom:1px solid #e8eaed;font-size:12px;line-height:18px;color:#666b73;font-weight:bold;vertical-align:top;width:34%;">${label}</td><td style="padding:13px 0 13px 12px;border-bottom:1px solid #e8eaed;font-size:15px;line-height:22px;color:#181a1f;overflow-wrap:anywhere;word-break:break-word;vertical-align:top;">${value}</td></tr>`;
  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Neue Kontaktanfrage</title></head><body style="margin:0;padding:0;background:#eff0f2;font-family:Arial,Helvetica,sans-serif;color:#181a1f;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#eff0f2;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;background:#ffffff;border:1px solid #dfe1e5;border-radius:10px;overflow:hidden;">
<tr><td style="height:5px;line-height:5px;font-size:0;background:#f2a93b;">&nbsp;</td></tr>
<tr><td style="background:#17191e;padding:28px 30px 30px;color:#ffffff;"><div style="font-size:21px;font-weight:bold;letter-spacing:-.6px;color:#ffffff;">kock<span style="color:#f2a93b;">solutions</span></div><div style="font-size:10px;letter-spacing:1.5px;color:#f2a93b;margin-top:8px;">VERANSTALTUNGSTECHNIK / AACHEN</div><div style="font-size:27px;font-weight:bold;line-height:34px;margin-top:25px;color:#ffffff;">Neue Kontaktanfrage</div><div style="font-size:13px;line-height:20px;margin-top:6px;color:#c5c8cf;">&Uuml;ber das Kontaktformular auf kocksolutions.de</div></td></tr>
<tr><td style="padding:26px 30px 10px;"><div style="color:#99621d;font-weight:bold;font-size:11px;letter-spacing:1.4px;">KONTAKTDATEN</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="table-layout:fixed;margin-top:7px;">${row('Name',name)}${row('E-Mail',email)}${row('Veranstaltung',event)}${row('Eingang',escapeHtml(received))}</table></td></tr>
<tr><td style="padding:22px 30px 26px;"><div style="color:#99621d;font-weight:bold;font-size:11px;letter-spacing:1.4px;margin-bottom:12px;">NACHRICHT</div><div style="background:#f5f6f7;border-left:3px solid #f2a93b;border-radius:3px;padding:18px;font-size:15px;line-height:24px;color:#181a1f;overflow-wrap:anywhere;word-break:break-word;">${message}</div></td></tr>
<tr><td style="padding:0 30px 28px;"><a href="mailto:${escapeHtml(encodeURIComponent(d.email).replace(/%40/g,'@'))}" style="display:inline-block;background:#f2a93b;color:#17191e;border-radius:5px;padding:13px 22px;text-decoration:none;font-size:14px;font-weight:bold;">Anfrage beantworten</a><div style="margin-top:11px;color:#666b73;font-size:12px;line-height:18px;">Alternativ einfach die Antwortfunktion deines E-Mail-Programms nutzen.</div></td></tr>
<tr><td style="padding:19px 30px;background:#17191e;color:#aeb3bc;font-size:11px;line-height:18px;overflow-wrap:anywhere;word-break:break-word;"><span style="color:#f2a93b;font-weight:bold;">KOCKSOLUTIONS</span> &middot; Ihr Event mit Happy End!<br>Anfrage-ID: ${escapeHtml(d.id)}<br>Automatisch erstellt durch das Website-Kontaktformular.</td></tr>
</table></td></tr></table></body></html>`;
  const text = ['KOCKSOLUTIONS | Neue Kontaktanfrage','',`Name: ${d.Name}`,`E-Mail: ${d.email}`,`Veranstaltung: ${d.Veranstaltung || 'Nicht angegeben'}`,`Eingang: ${received}`,'','NACHRICHT',d.Nachricht,'',`Anfrage-ID: ${d.id}`,'Automatisch erstellt durch das Website-Kontaktformular.'].join('\n');
  return {to:'hannothom@gmail.com',from:'formular@kocksolutions.de',replyTo:d.email,subject:'Neue Kontaktanfrage | Kocksolutions',html,text};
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
        await env.EMAIL.send(buildContactEmail(d));
        message.ack();
      }catch(error){console.error('Contact delivery failed',d.id,error?.code||error?.name||'error');message.retry({delaySeconds:60});}
    }
  }
};
