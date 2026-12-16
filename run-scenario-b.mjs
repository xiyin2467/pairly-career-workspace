import {call} from './cloud.mjs'
import {readFile,writeFile,mkdir,open} from 'node:fs/promises'
import {unlinkSync} from 'node:fs'
import {createHash} from 'node:crypto'
const root='runs/scenario-b-20261214'
await mkdir(root,{recursive:true})
const lock=await open(root+'/.lock','wx').catch(()=>{throw Error('Another scenario B command is running; run commands sequentially')})
process.on('exit',()=>{try{unlinkSync(root+'/.lock')}catch{}})
const packet=JSON.parse(await readFile('demo-data/scenario-b/demo-data.json','utf8'))
let manifest
try{manifest=JSON.parse(await readFile(root+'/manifest.json','utf8'))}catch{manifest={synthetic:true,runId:'Pairly-Scenario-B-20261214',candidate:'林知夏（虚构，非账户持有者）',startedAt:new Date().toISOString(),memories:[],recalls:[],executions:[]}}
const marker='[虚构测试 Pairly-Scenario-B-20261214，林知夏不是账户持有者；禁止视为本人履历。]'
// Recover successful receipts before retrying an interrupted or overlapping old run.
for(const m of packet.memories)if(!manifest.memories.some(x=>x.id===m.id)){
 try{const receipt=JSON.parse(await readFile(root+'/'+m.id+'.response.json','utf8'));if(receipt.uuid)manifest.memories.push({id:m.id,sourceId:m.sourceId,receipt})}catch{}
}
const save=()=>writeFile(root+'/manifest.json',JSON.stringify(manifest,null,2))
async function invoke(label,tool,args){
 await writeFile(root+'/'+label+'.request.json',JSON.stringify({tool,args},null,2))
 const r=await call(tool,args)
 await writeFile(root+'/'+label+'.response.json',JSON.stringify(r,null,2));return r
}
const excerpt=i=>packet.reviews[i].text
const accepted=i=>i===3?{明确表达:[{内容:'只完成60条错误样本整理，没有模型训练',证据:'我只完成过 60 条错误样本整理，没有做模型训练。'}],未确认信息:[{内容:'两周的交付范围尚未确认',证据:'没记清是内部演示还是正式上线，不能当作承诺。'}],下一步:[{内容:'画错误分类与人工复核流程',证据:'下一次先画错误分类与人工复核流程。'},{内容:'问清交付物和验收负责人',证据:'明天问清交付物和验收负责人。'}]}:{明确表达:[{内容:'自动评测未上线，历史工作仅为60条错误样本整理',证据:'没有，自动评测是这次准备的提案。我过去只整理过 60 条错误样本。'}],未确认信息:[{内容:'是否有下一轮尚未确认',证据:'不确定是否有下一轮，等待正式通知。'}],下一步:[{内容:'补复核分歧记录表并确认抽样频率',证据:'下次先补一份复核分歧记录表，再确认线上抽样频率。'}]}
async function create(kind,i,recipeFile){
 if(manifest.executions.some(e=>e.kind===kind))return
 const context=marker+' 用户已授权新一组全链路测试。仅处理给定面试片段，输出简洁JSON，键为明确表达、未确认信息、下一步，每类至多两条，每条含内容和短原文证据。保留提案未上线和模糊回忆边界。示例整理是本次验收参照。学习简短方法，直接读取输入并输出一次 JSON；不使用外部资料、代码、自评分、循环改写或辅助文件，独立评分由服务验证阶段处理。'+(recipeFile?'使用所附已发布方法处理未参与学习的新片段。':'从第四场片段学习可复用的方法，真实重做并验证。')
 const files=[{name:'note.txt',role:'input',content:marker+'\n'+excerpt(i)},{name:'accepted.json',role:'artifact',content:JSON.stringify(accepted(i))},{name:'acceptance.txt',role:'feedback',content:'事实忠实，每条有原文证据，保留不确定性，下一步具体且未冒充已完成。只输出一次JSON，不检索或运行代码。'}]
 if(recipeFile)files.push(recipeFile)
 const args={context,files,idempotency_key:'pairly-b-'+createHash('sha256').update(JSON.stringify({context,files})).digest('hex')}
 const r=await invoke(kind+'-create','rsi_execution_create',args)
 const id=r.id||r.execution_id;if(!id)throw Error('No execution id')
 manifest.executions.push({kind,id,recipeId:r.recipe_id,initial:r});await save();console.log(kind,id)
}
const mode=process.argv[2]
if(mode==='start')await create('learning',3)
if(mode==='write')for(const m of packet.memories){
 if(manifest.memories.some(x=>x.id===m.id))continue
 const r=await invoke(m.id,'memory_write',{data:marker+' '+m.assertion+' 限制：'+m.limits+' 证据：'+m.evidence,mode:'semantic',created_at:manifest.startedAt,source:{id:manifest.runId+'-'+m.id,label:manifest.runId,workspace_id:'pairly-fictional-b',extra:{synthetic:true,not_account_owner:true,interview_id:m.sourceId}}})
 manifest.memories.push({id:m.id,sourceId:m.sourceId,receipt:r});await save();console.log('written',m.id,r.uuid)
}
if(mode==='recall')for(const [i,m] of packet.memories.entries()){
 const r=await invoke('recall-'+m.id,'memory_recall',{query:marker+' '+m.assertion,limit:10,detailed:true,sort_by:'relevance'})
 const own=manifest.memories.find(x=>x.id===m.id)?.receipt.uuid
 const hits=(r.memories||[]).filter(x=>(x.uuid||x.id)===own)
 const terms=[['960','24%','30%'],['12','权限','鉴权'],['企业'],['60','没有'],['提案','60']][i]
 const text=hits.map(h=>h.text||h.content||'').join('\n')
 const entry={id:m.id,recallId:r.recall_id,targetId:own,targetHits:hits.length,checks:Object.fromEntries(terms.map(t=>[t,text.includes(t)]))}
 manifest.recalls=manifest.recalls.filter(x=>x.id!==m.id).concat(entry);await save();console.log(JSON.stringify(entry))
}
if(mode==='poll'){
 const kind=process.argv[3]||'learning',e=manifest.executions.find(x=>x.kind===kind)
 if(!e)throw Error('Missing execution')
 const r=await invoke(kind+'-current','rsi_execution_get',{execution_id:e.id})
 e.status=r.status;await save()
 console.log(JSON.stringify({id:r.id,status:r.status,stage:r.stage,progress:r.progress_percent,result:r.result,questions:r.questions,tests:r.test_results,error:r.error}))
}
if(mode==='reuse'){
 const learned=JSON.parse(await readFile(root+'/learning-current.response.json','utf8'))
 if(!learned.result?.published||!learned.test_results?.some(t=>t.status==='passed'))throw Error('Learning has not passed and published')
 const recipe=await invoke('published-method','rsi_recipe_get',{recipe_id:learned.recipe_id,version:'active'})
 const rubrics=await invoke('published-rubrics','rsi_rubrics_get',{recipe_id:learned.recipe_id,recipe_version_id:recipe.selected_version.id})
 const v=recipe.selected_version
 await create('reuse',4,{name:'published-skill.md',role:'recipe',recipe_id:recipe.recipe_id||learned.recipe_id,content:'---\nname: '+JSON.stringify(v.content.name||recipe.name)+'\ndescription: '+JSON.stringify(v.content.description||recipe.description)+'\n---\n'+v.content.instructions})
 const e=manifest.executions.find(x=>x.kind==='reuse')
 if(!e.testQueued){
 const test=await invoke('reuse-test','rsi_recipe_test',{execution_id:e.id,recipe_id:learned.recipe_id,version_id:v.id,rubrics_version_id:rubrics.selected_version.id})
 Object.assign(e,{testQueued:true,sourceRecipeId:learned.recipe_id,sourceVersionId:v.id,sourceRubricsVersionId:rubrics.selected_version.id});await save();console.log(JSON.stringify(test))
 }
}
