// Documented Gradio call + event stream. No credentials are needed for this public API.
export const API_BASE='https://muhammadayaan-hydrosentinel-ai-api.hf.space';
export const MODEL_REPOSITORY='AliMuntazir/hydrosentinel-ai-models';
const ALLOWED=new Set(['health','metadata','samples','sample','predict','explain','gpu_benchmark']);
export async function apiCall(endpoint,args=[],{timeout=90000}={}){
 if(!ALLOWED.has(endpoint))throw Error('Unsupported API endpoint.');
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeout);
 const headers={'Content-Type':'application/json'};
 try{
  const post=await fetch(API_BASE+'/gradio_api/call/'+endpoint,{method:'POST',headers,body:JSON.stringify({data:args}),signal:controller.signal,credentials:'omit'});
  if(!post.ok)throw Error('API request failed (HTTP '+post.status+').');
  const {event_id}=await post.json();if(typeof event_id!=='string'||!/^[a-zA-Z0-9_-]+$/.test(event_id))throw Error('Invalid API event ID.');
  const response=await fetch(API_BASE+'/gradio_api/call/'+endpoint+'/'+encodeURIComponent(event_id),{signal:controller.signal,credentials:'omit'});
  if(!response.ok)throw Error('API result failed (HTTP '+response.status+').');
  // Parse complete SSE frames as they arrive; heartbeat and generating frames are ignored.
  const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
  try{
   while(true){const {value,done}=await reader.read();buffer+=decoder.decode(value||new Uint8Array(),{stream:!done});buffer=buffer.replace(/\r\n/g,'\n');let split;
    while((split=buffer.indexOf('\n\n'))>=0){const frame=buffer.slice(0,split);buffer=buffer.slice(split+2);let event='',data=[];for(const line of frame.split('\n')){if(line.startsWith('event:'))event=line.slice(6).trim();else if(line.startsWith('data:'))data.push(line.slice(5).trimStart())}
     if(event==='error')throw Error('Backend rejected the request. Check the input or retry.');
     if(event==='complete'){const output=JSON.parse(data.join('\n'));if(!Array.isArray(output)||!output.length)throw Error('Missing inference output.');return output[0]}
    }
    if(done)break;
   }
   throw Error('API stream closed before completion.');
  }finally{await reader.cancel().catch(()=>{})}
 }catch(err){if(err.name==='AbortError')throw Error('API timed out. The public Space may be busy or sleeping.');throw err}
 finally{clearTimeout(timer)}
}
