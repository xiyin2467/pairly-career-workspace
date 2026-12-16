import {execFileSync} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
import {mkdir,appendFile,readFile} from 'node:fs/promises'

const source=process.env.COSENS_API_KEY?'COSENS_API_KEY':'cosens.secret (Windows DPAPI)'
const key=(process.env.COSENS_API_KEY||execFileSync('pwsh.exe',['-NoProfile','-Command',"(New-Object System.Net.NetworkCredential('',(Get-Content cosens.secret | ConvertTo-SecureString))).Password"],{windowsHide:true,encoding:'utf8'})).trim()
if(!key)throw Error('CoSens 密钥为空')
const fingerprint='sha256:'+createHash('sha256').update(key).digest('hex').slice(0,16)
const endpoint='https://rsi.cosens.ai/mcp'

export function credentialInfo(){return {source,fingerprint,endpoint}}
export async function recentCalls(){
 try{return (await readFile('logs/cosens-audit.jsonl','utf8')).trim().split('\n').slice(-15).map(line=>JSON.parse(line))}
 catch{return []}
}
async function audit(event){
 try{await mkdir('logs',{recursive:true});await appendFile('logs/cosens-audit.jsonl',JSON.stringify(event)+'\n')}catch{}
}
export async function rpc(method,params){
 const id=randomUUID(),started=Date.now()
 const event={id,at:new Date().toISOString(),method,tool:method==='tools/call'?params?.name:null,endpoint,credentialSource:source,credentialFingerprint:fingerprint,httpStatus:null,ok:false}
 try{
  const res=await fetch(endpoint,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id,method,params}),signal:AbortSignal.timeout(45000)})
  event.httpStatus=res.status
  if(!res.ok)throw Error('CoSens HTTP '+res.status)
  const raw=await res.text()
  let parsed
  try{parsed=JSON.parse(raw.match(/^data: (.+)/m)?.[1]||raw)}catch{throw Error('CoSens 返回了无法解析的响应')}
  const {result,error}=parsed
  if(error||result?.isError)throw Error(String(error?.message||result?.content?.[0]?.text||'操作失败').replaceAll(key,'***').slice(0,300))
  if(!result)throw Error('CoSens 未返回工具结果')
  let payload=result.structuredContent
  if(!payload){try{payload=JSON.parse(result.content?.[0]?.text)}catch{}}
  if(payload?.ok===false)throw Error('CoSens 工具返回未成功状态')
  event.ok=true
  return result
 }catch(e){
  event.errorKind=e.name||'Error'
  throw Error(String(e.message||'CoSens 请求失败').replaceAll(key,'***'))
 }finally{
  event.durationMs=Date.now()-started
  await audit(event)
 }
}
export async function call(name,args={}){
 const r=await rpc('tools/call',{name,arguments:args})
 if(r.structuredContent){
  if(r.structuredContent.ok===false)throw Error('CoSens 工具返回未成功状态')
  return r.structuredContent
 }
 let data
 try{data=JSON.parse(r.content[0].text)}catch{return r.content?.[0]?.text||''}
 if(data?.ok===false)throw Error('CoSens 工具返回未成功状态')
 return data
}
if(process.argv[2]==='schema'){
 const {tools}=await rpc('tools/list',{})
 for(const t of tools)if(/^(memory_write|memory_recall|rsi_execution_create|rsi_execution_get|rsi_recipe_get|rsi_recipe_list|rsi_execution_clarification_answer)$/.test(t.name))console.log(t.name,JSON.stringify(t.inputSchema))
}


export async function readCloudApi(path){
 if(!/^\/executions\/[A-Za-z0-9_-]+(?:\/artifacts)?$/.test(path))throw Error('Unsupported read path')
 const started=Date.now(),event={id:randomUUID(),at:new Date().toISOString(),method:'GET',tool:'cloud_api_read',path,endpoint:'https://rsi.cosens.ai/api',credentialSource:source,credentialFingerprint:fingerprint,httpStatus:null,ok:false}
 try{
 const r=await fetch('https://rsi.cosens.ai/api'+path,{headers:{Authorization:'Bearer '+key,'X-Auth-Type':'api_key'},signal:AbortSignal.timeout(20000)})
 event.httpStatus=r.status
 const text=await r.text()
 if(!r.ok)return {httpStatus:r.status,error:text.slice(0,400)}
 event.ok=true
 try{return {httpStatus:r.status,data:JSON.parse(text)}}catch{return {httpStatus:r.status,data:text}}
 }finally{event.durationMs=Date.now()-started;await audit(event)}
}

export async function memoryAtom(method,path,body){
 if(!/^(?:\/memory\/ingest|\/memory\/recall|\/memory\/jobs\/[A-Za-z0-9_-]+)$/.test(path))throw Error('Unsupported memory path')
 const started=Date.now(),event={id:randomUUID(),at:new Date().toISOString(),method,tool:'memory_atom',path,endpoint:'https://rsi.cosens.ai/api',credentialSource:source,credentialFingerprint:fingerprint,httpStatus:null,ok:false}
 try{
 const r=await fetch('https://rsi.cosens.ai/api'+path,{method,headers:{Authorization:'Bearer '+key,'X-Auth-Type':'api_key','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(45000)})
 event.httpStatus=r.status
 const text=await r.text()
 if(!r.ok)throw Error('Memory atom HTTP '+r.status+' '+text.slice(0,350))
 const result=JSON.parse(text);event.ok=true;return result
 }finally{event.durationMs=Date.now()-started;await audit(event)}
}
