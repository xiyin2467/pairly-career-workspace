import {manifest,save,invoke,packet,root} from './run-live-loop.mjs'
import {createHash} from 'node:crypto'
if(manifest.executions.some(x=>x.kind==='compact')){console.log('Compact execution already exists');process.exit(0)}
const r=packet.reviews[3]
const excerpt=r.text.split('\n').filter(x=>/一个月|下次问|明天只做/.test(x)).join('\n')
const context='用户授权的虚构求职案例闭环中的独立小任务。对一段不标准面试随笔，提取明确表达、未确认信息与具体下一步，输出一个简洁JSON，每类至多2条，每条附短证据。用户已接受随附的示例整理作为学习交付。任务只处理给定片段，不需要完整面试复盘、指标核算、代码或外部资料。严禁将模糊记忆改写成团队正式承诺。请学习一个简短方法，不引用辅助文件，不使用自检、循环改写或自评分步骤；交付方只读片段并输出一次JSON。独立的评分由CoSens验证阶段处理。这里角色陈予安是虚构演示人物，不是账户持有者。'
const files=[{name:'note.txt',role:'input',content:'虚构案例 Pairly-Career-E2E-20261214 / demo-04\n'+excerpt},{name:'accepted.json',role:'artifact',content:JSON.stringify({明确表达:[{内容:'下一次准备确认首月交付与验收责任',证据:'第一个月最希望交付什么？模型答错的时候谁做最终判断？'}],未确认信息:[{内容:'一个月目标是验证原型还是上线尚不清楚',证据:'没记清到底是一个月做原型，还是一个月上线。先别当作承诺。'}],下一步:[{内容:'先绘制知识助手评测方案',证据:'明天只做一件事：把知识助手的错误分类、样本和验收流程画出来。'}]})},{name:'acceptance.txt',role:'feedback',content:'仅按片段抽取，不添加不存在的事实；保留没记清的不确定性；下一步具体可执行；每条提供原文证据；不要运行代码、检索外部资料、创建辅助文件或要求交付者自评分。'}]
const args={context,files,idempotency_key:'pairly-compact-'+createHash('sha256').update(JSON.stringify({context,files})).digest('hex')}
const created=await invoke('compact-create','rsi_execution_create',args)
manifest.executions.push({kind:'compact',id:created.id||created.execution_id,recipeId:created.recipe_id,createdAt:new Date().toISOString(),initial:created});await save()
console.log('Compact learning',created.id,created.recipe_id)

