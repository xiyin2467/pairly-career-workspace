import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root='runs/scenario-b-20261214'
const read=async name=>JSON.parse(await readFile(root+'/'+name,'utf8'))
const m=await read('manifest.json'),learning=await read('learning-current.response.json'),reuse=await read('reuse-current.response.json')
let repair=null
try{
 const verification=await read('repair-01/verification.json')
 assert.equal(verification.passed,true)
 repair={verification,result:await read('repair-01/current.response.json'),manifest:await read('repair-01/manifest.json')}
}catch(e){if(e.code!=='ENOENT')throw e}
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const evidence={synthetic:true,candidate:m.candidate,runId:m.runId,startedAt:m.startedAt,memories:m.memories.map(x=>({id:x.id,sourceId:x.sourceId,uuid:x.receipt.uuid})),recalls:m.recalls,learning,reuse,sourceVersion:m.executions.find(e=>e.kind==='reuse')?.sourceVersionId,repair}
await writeFile(root+'/evidence-summary.json',JSON.stringify(evidence,null,2))
const panel=(label,r)=>`<section><h2>${label}</h2><p>任务：${esc(r.id)}</p><p>状态：${esc(r.status)}；验证：${esc(r.test_results?.[0]?.status)}；分数：${esc(r.test_results?.[0]?.score)}；${r.result?.published?'已发布':'发布状态以方法版本回执为准'}</p><p>${esc(r.test_results?.[0]?.reason)}</p><details><summary>评分、交付物哈希与原始回执</summary><pre>${esc(JSON.stringify(r,null,2))}</pre></details></section>`
const repairSummary=repair?`<p class="repair-result">修复复测通过：第五场使用人工修订方法，得分 ${esc(repair.verification.score)}，状态 passed。沿用原七项评分标准和 0.8 门槛，输入原文与验收参考保持不变；单次交付 c2 和简洁性 c7 均得 1.0。</p><p>修订取消原方法的内部自查步骤，明确只保存一个最终 output.json，不回读、不重写、不创建辅助文件；最终答复仅为裸 JSON，不附评分、解释或 Markdown。修订方法通过独立 Recipe 上传，属于人工修订，区别于第四场自动学习的原版本。</p><p>原第五场约 0.80 分的 failed 回执继续保留。此次是同一第五场材料的修复回归，并非新增独立样本的泛化验证。</p>`:'<p>第五场使用原方法版本与评分标准复用，得分约 0.80，云端判定 failed。整条链路已执行，原复用验收未通过。</p>'
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>新组 B · 真实测试结果</title><style>body{font:16px/1.7 system-ui;color:#203c3b;background:#f1f6f5;margin:auto;padding:24px;max-width:980px}section{background:white;border:1px solid #d4e2df;border-radius:16px;padding:22px;margin:20px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}p,td{overflow-wrap:anywhere}table{width:100%;border-collapse:collapse}td,th{text-align:left;border-bottom:1px solid #ddd;padding:9px}a{color:#14695d}.repair-result{font-weight:650;color:#14695d}</style><h1>林知夏 · 新一组真实云端测试</h1><p>所有材料均为虚构，角色不是账户持有者。2026 年 12 月 14 日。<a href="demo-b.html">打开新组演示</a></p><section><h2>结论</h2><p>五条记忆写入并准确召回；第四场笔记学习得分 1.0 并发布。</p>${repairSummary}<p>方法草稿和总结为人工示例。云端输出保存了文件元数据与评分器引用，尚未取得完整原始文件正文。得分来自 CoSens 模型评估。</p></section>${repair?panel('第五场修订版修复复测',repair.result):''}<section><h2>记忆写入与来源核对</h2><table><tr><th>来源</th><th>对应编号命中</th><th>事实核对</th></tr>${m.recalls.map(r=>`<tr><td>${esc(r.id)}</td><td>${r.targetHits}</td><td>${Object.entries(r.checks).map(([k,v])=>esc(k)+'：'+(v?'通过':'未通过')).join('；')}</td></tr>`).join('')}</table></section>${panel('第四场学习与发布（原版本）',learning)}${panel('第五场首次同版本复用（历史失败）',reuse)}<section><h2>跨设备范围</h2><p>托管版通过 HTTPS 和服务端密钥调用 CoSens，接收方无需安装 Node、Python 或配置密钥。完整链接包含访问凭证，仅交给可信演示者；共享同一演示账户。浏览器档案仍分别保存在各设备。托管版支持 TXT、Markdown 和粘贴文本，PDF、Word 请先复制文字。</p></section></html>`
await writeFile(root+'/report.html',html)
await writeFile('scenario-b-results.html',html)
const readme=`# 新测试组 B\n\n虚构候选人林知夏，非账户持有者。1 份简历、5 场面试、5 条记忆、3 份方法草稿。\n\n五条记忆写入并按云端编号和文本逐条核对召回成功。第四场学习 passed，分数 1，方法发布。第五场首次同版本复用 failed，分数 ${reuse.test_results[0].score}；历史回执保留于 reuse-current.response.json。\n\n${repair?'第五场人工修订方法后修复复测 passed，得分 '+repair.verification.score+'。原七项 Rubrics、0.8 门槛、第五场原文和验收参考不变，c2 与 c7 均为 1.0。修订移除内部自查，允许唯一最终交付文件并禁止回读、重写、自评分和额外说明。修订方法为独立上传的人工版本，不冒充第四场原方法的新学习结果。此次为相同样本回归，不代表新增独立样本泛化通过。回执及验证记录位于 repair-01/。':'原复用失败原因：多次重写输出并添加自评分与额外解释；事实边界基本保持。'}\n\n汇总为 evidence-summary.json，可视化为 report.html；云端交付文件目前仅有元数据和评分器引用，没有取得完整原始正文。\n\n原闭环重现：依次运行 node run-scenario-b.mjs start / write / recall / poll / reuse / poll reuse。修复复测重现：依次运行 node repair-scenario-b.mjs start、poll（查询到终态）、verify；固定幂等键与清单使重复 start 继续同一修复任务，不创建新任务。每次命令单独执行。\n`
await writeFile(root+'/README.md',readme)
console.log('Built B report; original failed reuse preserved; verified repair '+(repair?'included':'not yet available'))
