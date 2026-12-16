import {call,credentialInfo} from './cloud.mjs'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
export const root='runs/career-loop-20261214'
export const packet=JSON.parse(await readFile('demo-data/demo-data.json','utf8'))
await mkdir(root,{recursive:true})
export let manifest
try{manifest=JSON.parse(await readFile(root+'/manifest.json','utf8'))}catch{manifest={runId:'pairly-fictional-career-loop-20261214',startedAt:new Date().toISOString(),credential:credentialInfo(),synthetic:true,authorization:'用户于本会话明确授权使用演示简历和五场面试，真实运行写入、召回、学习、验证和复用。',documents:[],memories:[],recalls:[],executions:[]}}
export async function save(){await writeFile(root+'/manifest.json',JSON.stringify(manifest,null,2))}
export async function invoke(label,tool,args){
 await writeFile(root+'/'+label+'.request.json',JSON.stringify({tool,args},null,2))
 const res=await call(tool,args)
 await writeFile(root+'/'+label+'.response.json',JSON.stringify(res,null,2))
 return res
}
const marker='[虚构测试案例 Pairly-Career-E2E-20261214；陈予安是演示角色，不是账户持有者；不得将这些内容当作账户持有者的真实履历或偏好。]'
export function sourceDoc(r){return marker+'\n\n'+(r?'岗位方向：'+r.title+'\n模拟面试日期：'+r.date+'\n对应 JD：'+r.jd+'\n原始记录：\n'+r.text:packet.resume)}
export function trainingPayload(){
 const input=JSON.stringify({scenario:marker,interviews:packet.reviews.slice(0,4).map(({id,title,date,jd,text})=>({id,title,date,jd,text}))},null,2)
 const artifact=JSON.stringify({scenario:marker,reviews:packet.reviews.slice(0,4).map(r=>({id:r.id,...r.summary}))},null,2)
 const context='这是经用户明确授权的虚构招聘辅导测试，角色陈予安不是账户持有者。任务是在不改写原始事实、不虚构面试官评价的前提下，结合简历与四场面试（含时间戳转录、事后总结、发散笔记），生成结构化复盘。用户已接受本地示例复盘作为本次学习的交付参照，现要求 CoSens 从证据自主提炼评分标准与可复用方法，并真实重做任务及验证。输出必须覆盖每场面试的核心问题、已体现能力、待补问题、下一步准备和未确认信息，引用 interview id 与短原文证据。必须保留指标口径与因果限制，31%到38%为7个百分点，不能说显著；不得把没有上线的评测提案写为已落地，不得把疲惫或模糊回忆写为职业结论。未来目标是在另一场面试上复用方法，此处不提供第五场原文或答案。交付参照中的总结是先前人工编写的接受样例，本次验证须产生新的重做结果，不能把参照原样复制当作验证。只需学习方法，不生成求职者不存在的经历。'
 const files=[{name:'first-four-interviews.json',role:'input',content:input},{name:'fictional-resume.md',role:'reference',content:marker+'\n'+packet.resume},{name:'accepted-review-reference.json',role:'artifact',content:artifact},{name:'acceptance.md',role:'feedback',content:'事实忠实；区分本人陈述、面试官原话、回忆大意、情绪与猜测；正确指标口径与责任边界；每场都有可执行准备；保留未确认信息；有来源片段；能处理非标准笔记。例行核验不等于通过验证，验证须以重做和评分结果为准。'}]
 return {context,files,idempotency_key:'pairly-e2e-learning-'+createHash('sha256').update(JSON.stringify({context,files})).digest('hex')}
}
async function start(){
 const bootstrap=await call('user_get',{});await writeFile(root+'/bootstrap.response.json',JSON.stringify({ok:bootstrap.ok,privacy_note:'仅保留连接状态，省略账户资料。'}))
 if(!manifest.executions.some(x=>x.kind==='training')){
  const payload=trainingPayload(),res=await invoke('training-create','rsi_execution_create',payload)
  const entry={kind:'training',id:res.execution_id||res.id||res.execution?.id,recipeId:res.recipe_id||res.execution?.recipe_id,createdAt:new Date().toISOString(),initial:res}
  if(!entry.id)throw Error('学习回执没有任务编号')
  manifest.executions.push(entry);await save()
  console.log(JSON.stringify(entry))
 }else console.log('Existing execution',manifest.executions[0].id)
}
async function uploadSources(){
 const sources=[{id:'resume',text:sourceDoc(null)},...packet.reviews.map(r=>({id:r.id,text:sourceDoc(r)}))]
 for(const src of sources){
  if(manifest.documents.some(d=>d.sourceId===src.id))continue
  // Never persist signed upload URLs.
  const ticket=await call('upload_file',{filename:'pairly-fictional-'+src.id+'.md',mime_type:'text/markdown'})
  const url=ticket.upload_url||ticket.data?.upload_url
  if(!url)throw Error('上传工具未返回 upload_url，字段为 '+Object.keys(ticket).join(','))
  const r=await fetch(url,{method:'PUT',body:src.text,headers:{'Content-Type':'text/markdown'},signal:AbortSignal.timeout(60000)})
  if(!r.ok)throw Error('文件上传 HTTP '+r.status)
  const result=await r.json()
  const fileId=result.file_id||result.id||result.data?.file_id||result.data?.id
  if(!fileId)throw Error('上传返回缺少 file_id，字段为 '+Object.keys(result).join(','))
  const args={file_ids:[fileId],mode:'semantic',distill:false,source:{type:'fictional-career-test',id:manifest.runId+'-'+src.id,label:manifest.runId,actor:'fictional-candidate-chen-yuan',intent:'user-authorized-integration-test',workspace_id:'pairly-fictional-test',extra:{synthetic:true,interview_id:src.id,not_account_owner:true}}}
  const doc=await invoke('document-'+src.id,'document_upload',args)
  manifest.documents.push({sourceId:src.id,fileId,receipt:doc});await save()
  console.log('Uploaded and ingested',src.id,JSON.stringify(doc).slice(0,600))
 }
}
async function writeMemories(){
 for(const m of packet.memories){
  if(manifest.memories.some(x=>x.id===m.id))continue
  const args={data:marker+'\n'+m.category+'：'+m.title+'。'+m.assertion+' 限制：'+m.limits+' 来源为虚构面试 '+m.sourceId+'，证据：'+m.evidence,created_at:manifest.startedAt,mode:'semantic',source:{type:'fictional-career-fact',id:manifest.runId+'-'+m.id,label:manifest.runId,actor:'fictional-candidate-chen-yuan',workspace_id:'pairly-fictional-test',extra:{synthetic:true,interview_id:m.sourceId,not_account_owner:true}}}
  const res=await invoke('memory-'+m.id,'memory_write',args)
  manifest.memories.push({id:m.id,sourceId:m.sourceId,receipt:res});await save()
  console.log('Written',m.id,JSON.stringify(res).slice(0,360))
 }
}
if(process.argv[2]==='start')await start()
if(process.argv[2]==='upload')await uploadSources()
if(process.argv[2]==='write')await writeMemories()
if(process.argv[2]==='poll'){
 const entry=manifest.executions.find(e=>e.kind==='training')
 const res=await invoke('training-status-'+Date.now(),'rsi_execution_get',{execution_id:entry.id})
 entry.latest=res;await save();console.log(JSON.stringify(res,null,2))
}

