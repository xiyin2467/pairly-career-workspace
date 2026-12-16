import {manifest,save,invoke,packet,root} from './run-live-loop.mjs'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const learned=JSON.parse(await readFile(root+'/compact-current.json','utf8'))
if(!['completed','succeeded'].includes(learned.status))throw Error('小任务尚未完成')
if(!learned.result?.published)throw Error('小任务方法尚未通过并发布')
const recipe=await invoke('compact-published-method','rsi_recipe_get',{recipe_id:learned.recipe_id,version:'active'})
const rubric=await invoke('compact-published-rubrics','rsi_rubrics_get',{recipe_id:learned.recipe_id,recipe_version_id:recipe.selected_version.id})
const v=recipe.selected_version,r=packet.reviews[4]
const excerpt=r.text.split('\n').filter(x=>/没有，它是这次准备|对方说可以继续沟通|下次要补两件事/.test(x)).join('\n')
if(!manifest.executions.some(x=>x.kind==='compact-reuse')){
 const context='用户明确授权的虚构职业记忆与方法进化闭环。使用提供的CoSens已发布方法处理一段新的第五场面试原文。原方法仅在第四场碎片笔记上学习，本次第五场片段没有进入它的原始输入。目标只提取明确表达、未确认信息、下一步三类，每类至多两条，附短原文证据，直接输出一次简洁JSON。不要外部检索、运行代码、自评分、寻找辅助文件或递归改写。未上线方案不能写已上线，继续沟通不能写明确录用或下一轮。示例整理是用户已接受的验收参考，实际重做与评分以云端结果为准。'
 const artifact={明确表达:[{内容:'评测方案是本次准备，历史只完成80条双人标注',证据:'没有，它是这次准备的方案。我过去只完成过80条双人标注。'}],未确认信息:[{内容:'是否安排下一轮仍未确认',证据:'不确定是不是指有下一轮，先等正式消息。'}],下一步:[{内容:'补充标注争议处理与线上回归安排',证据:'下次要补两件事：标注争议处理流程、线上错误回流和回归频率。'}]}
 const skill='---\nname: '+JSON.stringify(v.content.name||recipe.name)+'\ndescription: '+JSON.stringify(v.content.description||recipe.description)+'\n---\n\n'+v.content.instructions
 const files=[{name:'new-interview-fragment.txt',role:'input',content:'虚构测试案例 Pairly-Career-E2E-20261214 / demo-05\n'+excerpt},{name:'accepted-fragment.json',role:'artifact',content:JSON.stringify(artifact)},{name:'learned-skill.md',role:'recipe',recipe_id:learned.recipe_id,content:skill},{name:'requirements.txt',role:'feedback',content:'所有条目有原文依据；保留未上线与未确认的边界；下一步为具体行动；不补造履历、录用、指标或时间安排。执行只读必要输入并生成一次JSON，独立评分由服务处理。'}]
 const args={context,files,idempotency_key:'pairly-compact-reuse-'+createHash('sha256').update(JSON.stringify({context,files})).digest('hex')}
 const created=await invoke('compact-reuse-create','rsi_execution_create',args)
 manifest.executions.push({kind:'compact-reuse',id:created.id||created.execution_id,recipeId:created.recipe_id,sourceRecipeId:learned.recipe_id,sourceVersionId:v.id,sourceRubricsVersionId:rubric.selected_version.id,sourceWasPublished:true,createdAt:new Date().toISOString(),initial:created});await save()
}
const e=manifest.executions.find(x=>x.kind==='compact-reuse')
const tested=await invoke('compact-reuse-test','rsi_recipe_test',{execution_id:e.id,recipe_id:e.sourceRecipeId,version_id:e.sourceVersionId,rubrics_version_id:e.sourceRubricsVersionId})
console.log(JSON.stringify(tested))

