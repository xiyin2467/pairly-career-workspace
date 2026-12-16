import {manifest,save,invoke,packet,root} from './run-live-loop.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const trained=JSON.parse(await readFile(root+'/training-current.json','utf8'))
if(!['completed','succeeded'].includes(trained.status))throw Error('首次学习尚未完成，当前 '+trained.status+' / '+trained.stage)
const recipe=await invoke('reuse-source-method','rsi_recipe_get',{recipe_id:trained.recipe_id,version:trained.recipe_version_id})
const version=recipe.selected_version
if(!version?.id)throw Error('尚无可测试的方法版本')
const rubrics=await invoke('reuse-source-rubrics','rsi_rubrics_get',{recipe_id:trained.recipe_id,recipe_version_id:version.id})
const r=packet.reviews[4]
if(!manifest.executions.some(x=>x.kind==='reuse')){
 const skill='---\nname: '+JSON.stringify(version.content.name||recipe.name)+'\ndescription: '+JSON.stringify(version.content.description||recipe.description)+'\n---\n\n'+version.content.instructions
 const context='用户明确授权的虚构演示闭环第五场留出复用。首次候选方法因验证工具额度耗尽尚未发布，终态不能直接复测，本次按服务要求创建子任务。复用提供的云端候选方法，对陈予安的方案复面进行结构化复盘；这是新面试输入，前次学习没有包含这场原文或答案。只依据本次JD、原文、简历，保留事实、个人边界、证据类别、不确定性，输出核心问题、已体现能力、待补问题、下一步和未确认信息，并引用 demo-05 与短原文。必须区分新准备的评测草稿和历史已落地成果，不得把“继续沟通”当录用或下一轮通知；不得复制接受样例作为重做结果。本次提交的认可成果为已有第五场示例复盘，只用于本次验收对照，实际复用与验证以云端新生成的输出和评分为准。'
 const files=[{name:'heldout-interview-05.json',role:'input',content:JSON.stringify({synthetic:true,id:r.id,jd:r.jd,text:r.text})},{name:'fictional-resume.md',role:'reference',content:packet.resume},{name:'accepted-heldout-review.json',role:'artifact',content:JSON.stringify(r.summary)},{name:'published-method.md',role:'reference',content:skill},{name:'evaluation-requirements.md',role:'feedback',content:'明确引用demo-05原文。提案未上线。80条历史标注不能等同完整闭环。指出争议裁决与线上回归缺口。继续沟通不是确定下一轮。方法复用须实际重做并评分，不能仅记录点击次数。上次验证因工具额度耗尽而无法判断，本次任务只有一场面试，必须限制执行范围：只读取任务输入、简历和方法必要文件，不做文件系统探索或外部检索；读取必要文件后直接产出单份JSON复盘，不创建多余辅助文档或运行验证脚本。五部分各不超过两条，每条附一段短证据。总交付不超过1500字。评分时读取该交付和标准后直接判断，不穷举探查其他文件。'}]
 const args={context,files,idempotency_key:'pairly-e2e-heldout-'+createHash('sha256').update(JSON.stringify({context,files})).digest('hex')}
 const created=await invoke('reuse-create','rsi_execution_create',args)
 const entry={kind:'reuse',id:created.id||created.execution_id,recipeId:created.recipe_id,sourceRecipeId:trained.recipe_id,sourceWasPublished:!!recipe.active_version_id,sourceVersionId:version.id,sourceRubricsVersionId:rubrics.selected_version.id,createdAt:new Date().toISOString(),initial:created}
 manifest.executions.push(entry);await save();console.log('Reuse execution',JSON.stringify(entry))
}
const entry=manifest.executions.find(x=>x.kind==='reuse')
try{
 const test=await invoke('reuse-test','rsi_recipe_test',{execution_id:entry.id,recipe_id:entry.sourceRecipeId,version_id:entry.sourceVersionId,rubrics_version_id:entry.sourceRubricsVersionId})
 console.log('Explicit cloud reuse test',JSON.stringify(test))
}catch(e){await writeFile(root+'/reuse-test.error.json',JSON.stringify({at:new Date().toISOString(),message:e.message}));console.log('Explicit test currently unavailable',e.message)}

