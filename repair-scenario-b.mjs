import {call} from './cloud.mjs'
import {readFile,writeFile,mkdir,open} from 'node:fs/promises'
import {unlinkSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const base='runs/scenario-b-20261214',root=base+'/repair-01'
await mkdir(root,{recursive:true})
const repairLock=await open(root+'/.lock','wx').catch(()=>{throw Error('Repair command already running')})
process.on('exit',()=>{try{unlinkSync(root+'/.lock')}catch{}})
const read=async p=>JSON.parse(await readFile(p,'utf8'))
const sha=s=>createHash('sha256').update(s).digest('hex')
const original=await read(base+'/reuse-create.request.json')
const failed=await read(base+'/reuse-current.response.json')
const rubric=await read(base+'/published-rubrics.response.json')
const markdown=await readFile('demo-data/scenario-b/fixed-fragment-method.md','utf8')
const input=original.args.files.find(f=>f.role==='input')
const mode=process.argv[2]
let manifest
try{manifest=await read(root+'/manifest.json')}catch{manifest={repairId:'pairly-b-repair-01',synthetic:true,startedAt:new Date().toISOString(),sourceExecutionId:failed.id,sourceRecipeId:failed.recipe_id,sourceRecipeVersionId:failed.recipe_version_id,originalRubricsVersionId:rubric.selected_version.id,originalRubricsHash:sha(JSON.stringify(rubric.selected_version.content)),originalInputHash:sha(input.content),fixedMarkdownHash:sha(markdown),methodOrigin:'manual_revision_of_cloud_learned_method',changes:['Remove internal self-check and prohibit rewriting/read-back','Allow exactly one final JSON artifact; distinguish final artifact from auxiliary files','Require bare JSON final response; no self-scores or extra prose'],attempts:[]}}
assert.equal(manifest.fixedMarkdownHash,sha(markdown),'Repair instructions changed: create a new repair record')
const save=()=>writeFile(root+'/manifest.json',JSON.stringify(manifest,null,2))
async function invoke(label,tool,args){
 await writeFile(root+'/'+label+'.request.json',JSON.stringify({tool,args},null,2))
 const r=await call(tool,args)
 await writeFile(root+'/'+label+'.response.json',JSON.stringify(r,null,2));return r
}
if(mode==='start'){
 if(!manifest.fixedRecipeId){
  // Recipe upload has no idempotency key; recover an exact prior upload by unique name.
  const name=markdown.match(/^name: (.+)$/m)[1]
  const existing=(await call('rsi_recipe_list')).filter(r=>r.name===name)
  if(existing.length>1)throw Error('Ambiguous existing repaired recipes')
  if(existing.length){
   const r=await invoke('fixed-recipe-recovered','rsi_recipe_get',{recipe_id:existing[0].recipe_id,version:'active'})
   const instructions=markdown.split('---')[2].trim()
   assert.equal(r.selected_version.content.instructions.trim(),instructions)
   Object.assign(manifest,{fixedRecipeId:existing[0].recipe_id,fixedVersionId:r.selected_version.id})
  }else{
   const r=await invoke('fixed-recipe-create','rsi_recipe_create',{markdown})
   assert.ok(r.recipe_id&&r.recipe_version_id,'Recipe upload returned no exact version')
   Object.assign(manifest,{fixedRecipeId:r.recipe_id,fixedVersionId:r.recipe_version_id})
  }
  await save()
 }
 if(!manifest.executionId){
  const files=original.args.files.filter(f=>f.role!=='recipe')
  assert.equal(sha(files.find(f=>f.role==='input').content),manifest.originalInputHash)
  const context=original.args.context+'\n本次为用户要求的修复复测：只执行片段抽取与单次交付，唯一最终文件为 output.json，保存后不回读、不重写。最终消息只含同一个裸 JSON，不含评分、清单、Markdown 或解释。修订方法单独由测试接口指定。保持原有七项评分标准和通过门槛，不要求生成或输出自查结果。'
  const args={context,files,idempotency_key:'pairly-b-repair-01-'+sha(JSON.stringify({context,files,recipe:manifest.fixedVersionId,rubrics:manifest.originalRubricsVersionId}))}
  const r=await invoke('execution-create','rsi_execution_create',args)
  manifest.executionId=r.id||r.execution_id;assert.ok(manifest.executionId);await save()
 }
 if(!manifest.testQueued){
  const r=await invoke('test','rsi_recipe_test',{execution_id:manifest.executionId,recipe_id:manifest.fixedRecipeId,version_id:manifest.fixedVersionId,rubrics_version_id:manifest.originalRubricsVersionId})
  manifest.testQueued=true;manifest.testReceipt=r;await save()
 }
 console.log(JSON.stringify({executionId:manifest.executionId,fixedRecipeId:manifest.fixedRecipeId,fixedVersionId:manifest.fixedVersionId,rubricsVersionId:manifest.originalRubricsVersionId}))
}
if(mode==='poll'){
 assert.ok(manifest.executionId)
 const r=await invoke('current','rsi_execution_get',{execution_id:manifest.executionId})
 manifest.status=r.status;manifest.lastCheckedAt=new Date().toISOString();await save()
 console.log(JSON.stringify({status:r.status,stage:r.stage,progress:r.progress_percent,questions:r.questions,result:r.result,tests:r.test_results,error:r.error}))
}
if(mode==='verify'){
 const r=await read(root+'/current.response.json')
 assert.ok(['completed','succeeded'].includes(r.status),'Repair test is not finished')
 const t=r.test_results.find(t=>t.version_id===manifest.fixedVersionId&&t.rubrics_version_id===manifest.originalRubricsVersionId)
 assert.ok(t,'No test matches the exact repaired method and original rubric version')
 assert.equal(t.status,'passed','Repair did not pass the original acceptance criteria')
 for(const id of ['c2','c7']){const s=t.scores.find(s=>s.criterion_id===id);assert.equal(s?.status,'verified');assert.equal(s?.score,1,'Original defect still partially fails: '+id)}
 assert.ok(t.artifacts?.length,'Missing actual generated deliverable metadata')
 assert.equal(sha(original.args.files.find(f=>f.role==='input').content),manifest.originalInputHash)
 assert.equal(sha(JSON.stringify(rubric.selected_version.content)),manifest.originalRubricsHash)
 const submitted=await read(root+'/execution-create.request.json')
 assert.deepEqual(submitted.args.files,original.args.files.filter(f=>f.role!=='recipe'),'Input, accepted artifact and feedback must remain unchanged')
 const published=await invoke('fixed-method-readback','rsi_recipe_get',{recipe_id:manifest.fixedRecipeId,version:manifest.fixedVersionId})
 assert.equal(published.selected_version.id,manifest.fixedVersionId)
 assert.equal(published.selected_version.content.instructions.trim(),markdown.split('---')[2].trim())
 const check={passed:true,verifiedAt:new Date().toISOString(),executionId:r.id,sourceFailedExecutionId:failed.id,sourceScore:failed.test_results[0].score,fixedRecipeId:manifest.fixedRecipeId,fixedVersionId:manifest.fixedVersionId,originalRubricsVersionId:manifest.originalRubricsVersionId,rubricsUnchanged:true,passThreshold:rubric.selected_version.content.pass_threshold,inputUnchanged:true,acceptanceReferenceUnchanged:true,feedbackUnchanged:true,score:t.score,status:t.status,criteria:t.scores,artifacts:t.artifacts,methodOrigin:manifest.methodOrigin,scope:'Single repair test of the same fifth interview; no new held-out sample; model evaluation, not independent execution-trace verification'}
 await writeFile(root+'/verification.json',JSON.stringify(check,null,2));manifest.verification=check;await save()
 console.log(JSON.stringify({passed:check.passed,score:check.score,status:check.status,inputUnchanged:true,rubricsUnchanged:true,oneShotCriterion:t.scores.find(s=>s.criterion_id==='c2').score,concisenessCriterion:t.scores.find(s=>s.criterion_id==='c7').score}))
}
await repairLock.close()
