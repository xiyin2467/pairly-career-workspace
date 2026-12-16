import {mkdir,writeFile} from 'node:fs/promises'
const root='demo-data/scenario-b'
await mkdir(root,{recursive:true})
const rows=[
 ['数据分析师','业务一面','标准转录','负责 SQL、漏斗分析和指标口径，区分观察与因果。',
 '[00:00:10] 面试官：介绍一次转化分析。\n[00:00:18] 我：我用 SQL 核对了 960 个企业试用账户，七日内完成首次报表的比例从 24% 到 30%，增加 6 个百分点。\n[00:02:00] 面试官：可以归因于你的引导页吗？\n[00:02:12] 我：不能。同期更换了获客渠道，只做前后观察，没有随机对照。\n[00:03:00] 我：下一次会先记录渠道基线，再设计对照。',
 '明确指标和观察范围，不能给出因果结论。','使用 SQL 核对 960 个企业试用账户，七日报表完成率从 24% 到 30%。','同期换渠道，没有随机对照，不能归因。','整理渠道基线和对照设计。'],
 ['数据产品经理','产品二面','标准转录','负责权限产品、用户研究和跨团队需求取舍。',
 '00:00:10 面试官：权限改造里你负责什么？\n00:00:18 我：我访谈了 12 名管理员，设计权限申请和审批流程。研发负责鉴权实现，我没有开发鉴权服务。\n00:02:10 面试官：有什么结果？\n00:02:18 我：三家试点客户的审批中位耗时从 18 小时变成 11 小时，只统计工作日，不代表所有客户。\n00:03:10 我：下次准备补充 P90 和异常申请路径。',
 '产品职责清楚，试点结果须保留统计范围。','访谈 12 名管理员，设计权限申请和审批流程。','没有开发鉴权服务；三家试点的结果不能外推。','核对 P90 和异常申请路径。'],
 ['商业分析师','案例面','事后个人总结','负责经营分析、留存定义和异常归因。',
 '这是会后回忆，不是逐字稿。\n\n我讲了留存报表，按企业而不是登录用户统计。面试官好像说我的口径比较清楚，这只是记得的大意。\n\n被问流失原因时我举了两个访谈例子，没有量化样本，不能代表总体。\n\n下次先补齐活跃企业和流失的定义，再列出验证访谈结论需要的数据。没有明确下一轮通知。',
 '口径与访谈样本边界需要继续核实。','留存按企业统计，不按登录用户。','面试官评价是回忆大意；两个访谈不能代表总体。','补齐活跃企业和流失定义。'],
 ['AI 数据产品','负责人沟通','发散碎片笔记','负责评测数据设计、样本标注和上线验收。',
 '有点累，先记几句，不是转录。\n\n我只完成过 60 条错误样本整理，没有做模型训练。\n\n对方好像说两周看效果，没记清是内部演示还是正式上线，不能当作承诺。\n\n下一次先画错误分类与人工复核流程。\n\n明天问清交付物和验收负责人。',
 '样本整理是已做工作，交付日期和上线范围未确认。','我只完成过 60 条错误样本整理，没有做模型训练。','两周是演示还是上线尚未确认。','画错误分类与人工复核流程。'],
 ['AI 数据产品','方案复面','转录与反思混合','负责评测方案、数据质量与人工复核流程。',
 '[00:00:10] 面试官：你的自动评测已经上线了吗？\n[00:00:18] 我：没有，自动评测是这次准备的提案。我过去只整理过 60 条错误样本。\n[00:02:00] 面试官：可以继续保持沟通。\n\n会后补记：不确定是否有下一轮，等待正式通知。\n\n下次先补一份复核分歧记录表，再确认线上抽样频率。',
 '提案尚未上线，继续沟通不等于下一轮或录用。','自动评测是提案，过去只整理过 60 条错误样本。','下一轮未确认，等待正式通知。','补复核分歧记录表并确认线上抽样频率。']
]
const packet={datasetId:'scenario-b',datasetName:'林知夏 · 数据产品求职',synthetic:true,resume:'虚构候选人：林知夏（不是账户持有者）\n数据分析与数据产品方向。SQL、指标定义、用户研究、权限流程设计。\n核对 960 个企业试用账户，七日报表完成率从 24% 到 30%，增加 6 个百分点；同期更换渠道，无随机对照。\n访谈 12 名管理员，设计权限申请和审批流程；三家试点的工作日审批中位耗时从 18 小时到 11 小时，研发实现鉴权。\n只整理过 60 条错误样本，没有模型训练经验，自动评测方案尚未上线。',reviews:[],memories:[],methods:[],notes:[],runs:[],synced:[],drafts:{},actions:{},focus:null}
for(const [i,row] of rows.entries()){
 const [title,stage,format,jd,text,overview,fact,limit,action]=row,id='b-0'+(i+1)
 packet.reviews.push({id,title,company:'新场景 '+(i+1)+'（虚构）',date:'2026-12-'+String(i+3).padStart(2,'0'),stage,format,jd,text,memo:'全新虚构测试组 B，非账户持有者经历。',isDemo:true,summarySourceText:text,summary:{overview,strengths:[fact],gaps:[limit],actions:[action],uncertainties:[limit]}})
 packet.memories.push({id:'b-memory-'+(i+1),category:i===3?'能力边界':'经历事实',title:title+'来源证据',assertion:fact,evidence:text.split('\n').find(x=>x.includes(i===0?'960':i===1?'12 名':i===2?'留存':i===3?'60 条':'没有，')),limits:limit,sourceId:id,jdRevision:1,confirmed:false,isDemo:true})
 await writeFile(root+'/'+id+'.md','# '+title+' · '+stage+'\n\n## JD\n'+jd+'\n\n## 原文\n'+text+'\n\n## 人工示例整理\n'+overview+'\n限制：'+limit+'\n行动：'+action)
}
for(const [i,name] of ['核对指标与归因边界','区分个人职责与试点范围','从随笔提取事实与行动'].entries())packet.methods.push({id:'b-method-'+(i+1),name,goal:name,sourceId:packet.reviews[[0,1,3][i]].id,scope:'虚构面试准备',limits:'不补造原始记录中没有的事实',steps:['读取原文并保留证据','分开明确表达与未确认信息','列出具体下一步'],criteria:[{dimension:'事实',standard:'逐条引用原文',weight:40},{dimension:'边界',standard:'保留不确定性',weight:30},{dimension:'行动',standard:'具体且不写成已完成',weight:30}],before:'把模糊回忆当作确定事实。',after:'明确表达、未确认信息与下一步分别记录。',version:1,reuses:[],state:'本地草稿',isDemo:true})
await writeFile(root+'/demo-data.json',JSON.stringify(packet,null,2))
await writeFile(root+'/resume.md',packet.resume)
console.log('Generated independent scenario B: 1 resume, 5 interviews, 5 memories, 3 methods')
