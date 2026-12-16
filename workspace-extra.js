function sourceTitle(id){const r=s.reviews.find(x=>x.id===id);return r?[r.title,r.stage,r.date].filter(Boolean).join(' · '):'独立添加'}
function sourceButton(id){return id&&s.reviews.some(r=>r.id===id)?`<button class="link" onclick="s.focus='${id}';s.caseView=1;go(6)">查看来源档案</button>`:''}
function memoryCards(items){
 return items.map(m=>`<article class="card memory-card"><div class="row between"><span class="chip">${esc(m.category)}</span><span class="badge">${m.syncedAt?'已同步 CoSens':m.confirmed?'已确认 · 本地':'待核实 · 本地'}</span></div><h3>${esc(m.title)}</h3><p>${esc(m.assertion)}</p><details><summary>证据与适用范围</summary><dl><dt>原文证据</dt><dd>${esc(m.evidence)}</dd><dt>来源</dt><dd>${esc(sourceTitle(m.sourceId))} · JD v${m.jdRevision||1}</dd><dt>适用范围与限制</dt><dd>${esc(m.limits||'尚未补充')}</dd><dt>有效时间</dt><dd>${esc(m.validFrom||'尚未确认')}</dd></dl></details><div class="actions">${sourceButton(m.sourceId)}<button class="link" onclick="editMemory('${m.id}')">编辑与确认</button><button class="link" onclick="syncMemory(this,'${m.id}')">同步至 CoSens</button></div></article>`).join('')||'<div class="empty-panel">没有对应的职业记忆。可以从面试证据提炼，也可以手动补充。</div>'
}
function memory(){
 const filter=s.memoryCategory||'全部',items=s.memories.filter(m=>filter==='全部'||m.category===filter)
 return `<div class="page-heading"><div class="eyebrow">COSENS · 职业记忆</div><h1>职业记忆</h1><p>把经历、偏好和能力边界留下来，每一条都有来源。</p></div>
 ${liveEvidenceCard("memory")}<div class="toolbar"><button class="primary" onclick="editMemory()">添加记忆</button><button class="outline" onclick="recall()">召回云端记忆</button><button class="outline" onclick="downloadFile('career-memory.json',JSON.stringify(s.memories,null,2))">导出</button></div>
 <div class="case-tabs">${['全部','经历事实','能力证据','职业偏好','能力边界','待确认信息'].map(c=>`<button class="${filter===c?'on':''}" onclick="s.memoryCategory='${c}';render()">${c}</button>`).join('')}</div>
 <div class="memory-grid">${memoryCards(items)}</div>`
}
function caseMemories(r){
 return `<p class="intro">只查看来源于这场面试的记忆。保留 JD 版本、原文和限制条件。</p><button class="primary" onclick="editMemory(null,current())">从本次面试添加</button><div class="memory-grid section-gap">${memoryCards(s.memories.filter(m=>m.sourceId===r.id))}</div>`
}
let memoryDraft
function editMemory(id,r,quote){
 memoryDraft=id?{...s.memories.find(m=>m.id===id)}:{id:crypto.randomUUID(),category:'能力证据',sourceId:r?.id||null,jdRevision:r?.jdRevision||1,evidence:quote||'',assertion:quote||'',confirmed:false}
 const m=memoryDraft
 modal('整理职业记忆',`<label>类型</label><select id="mcategory">${['经历事实','能力证据','职业偏好','能力边界','待确认信息'].map(c=>'<option '+(c===m.category?'selected':'')+'>'+c+'</option>').join('')}</select><label>标题</label><input id="mtitle" value="${esc(m.title)}"><label>要保留的事实或偏好</label><textarea id="massert">${esc(m.assertion)}</textarea><label>原文证据</label><textarea id="mevidence">${esc(m.evidence)}</textarea><label>来源面试</label><select id="msource"><option value="">独立添加</option>${s.reviews.map(r=>'<option value="'+r.id+'" '+(r.id===m.sourceId?'selected':'')+'>'+esc(sourceTitle(r.id))+'</option>').join('')}</select><label>适用范围、限制与不确定性</label><textarea id="mlimits">${esc(m.limits)}</textarea><label>有效时间或对应时期</label><input id="mvalid" value="${esc(m.validFrom)}"><label class="check-label"><input type="checkbox" id="mconfirmed" ${m.confirmed?'checked':''}>我已核实内容，保留上述限制</label><div class="actions"><button class="primary" onclick="saveMemoryEditor()">保存结构化记忆</button></div>`)
}
function saveMemoryEditor(){
 const m={...memoryDraft,title:$('#mtitle').value.trim(),category:$('#mcategory').value,assertion:$('#massert').value.trim(),evidence:$('#mevidence').value.trim(),sourceId:$('#msource').value||null,limits:$('#mlimits').value,validFrom:$('#mvalid').value,confirmed:$('#mconfirmed').checked,updatedAt:new Date().toISOString()}
 if(!m.title||!m.assertion||!m.evidence)return tell('请填写标题、内容和证据')
 const r=s.reviews.find(r=>r.id===m.sourceId);m.jdRevision=r?.jdRevision||1
 if(JSON.stringify(m)!==JSON.stringify(memoryDraft))delete m.syncedAt
 s.memories=[m,...s.memories.filter(x=>x.id!==m.id)]
 dlg.close();render()
}
function keep(i){const r=current();editMemory(null,r,r.turns[i].retry||r.turns[i].a)}
function syncMemory(btn,id){
 const m=s.memories.find(x=>x.id===id)
 if(demoMode&&typeof hostedDemo==='undefined')return tell('此空间为虚构素材，保留在本地。请在个人空间同步真实经历。')
 if(!m.confirmed)return tell('请先编辑并确认内容')
 modal('确认同步至 CoSens',`<pre>${esc(m.assertion)}\n限制：${esc(m.limits)}\n来源：${esc(sourceTitle(m.sourceId))}</pre><button class="primary" onclick="writeStructuredMemory(this,'${id}')">确认写入</button>`)
}
function writeStructuredMemory(btn,id){run(btn,async()=>{
 const m=s.memories.find(x=>x.id===id)
 const receipt=await api('save',{note:[m.category+' · '+m.title,m.assertion,'证据：'+m.evidence,'适用限制：'+m.limits,'来源：'+sourceTitle(m.sourceId)].join('\n'),date:new Date().toISOString(),memoryId:m.id,sourceId:m.sourceId,jdRevision:m.jdRevision})
 m.cloudReceipt=receipt;m.syncedAt=new Date().toISOString();dlg.close();render();tell('已提交 CoSens')
})}
function methodCards(items){
 return items.map(m=>`<article class="card"><div class="row between"><span class="chip">v${m.version||1} · ${esc(m.state||'本地草稿')}</span><span class="badge">${m.executionId?'有云端学习记录':'尚未提交云端'}</span></div><h3>${esc(m.name)}</h3><p>${esc(m.goal)}</p><small>${m.steps.length} 个步骤 · ${m.criteria.length} 项标准 · ${m.reuses?.length||0} 次本地复用</small><div class="actions"><button class="link" onclick="viewMethod('${m.id}')">步骤、标准与证据</button>${sourceButton(m.sourceId)}</div></article>`).join('')||'<div class="empty-panel">还没有方法。先完成一次重练，再整理值得复用的步骤。</div>'
}
function rsi(){
 return `<div class="page-heading"><div class="eyebrow">COSENS · 方法进化</div><h1>方法进化</h1><p>明确什么是好答案，再用证据检验方法是否值得复用。</p></div>${liveEvidenceCard("rsi")}<div class="toolbar"><button class="primary" onclick="editMethod()">整理一份方法</button><button class="outline" onclick="listRecipes(this)">读取云端已发布方法</button></div>
 <div class="learning-flow"><span>确认成果</span><b>→</b><span>评分标准</span><b>→</b><span>方法与重做</span><b>→</b><span>验证</span><b>→</b><span>发布与复用</span></div><p class="intro">本地方法草稿与云端学习状态分别记录。发布结果以 CoSens 返回为准。</p>
 <h2 class="sectionTitle">我的方法</h2><div class="memory-grid">${methodCards(s.methods)}</div>
 <h2 class="sectionTitle">云端学习记录</h2><div class="group">${s.runs.map((r,i)=>row('loop',r.title,[r.status,sourceTitle(r.sourceId)].join(' · '),'track(this,'+i+')')).join('')||'<div class="empty-panel">暂无提交。确认交付物后，才会启动云端学习。</div>'}</div>`
}
function caseMethods(r){
 return `<p class="intro">这场面试沉淀的方法、评分标准和学习记录。</p><button class="primary" onclick="editMethod(null,current())">从本次复盘整理方法</button><div class="memory-grid section-gap">${methodCards(s.methods.filter(m=>m.sourceId===r.id))}</div><h2 class="sectionTitle">关联学习记录</h2>${s.runs.filter(x=>x.sourceId===r.id).map(x=>'<div class="note">'+esc(x.title)+' · '+esc(x.status)+'</div>').join('')||'<p class="intro">尚未提交这场面试的成果。</p>'}`
}
let methodDraft
function editMethod(id,r,turn){
 methodDraft=id?JSON.parse(JSON.stringify(s.methods.find(m=>m.id===id))):{id:crypto.randomUUID(),sourceId:r?.id||null,name:'',goal:'',steps:[],criteria:[{dimension:'问题相关性',standard:'直接回答原问题',weight:25},{dimension:'个人行动',standard:'区分个人决定与团队工作',weight:25},{dimension:'证据与口径',standard:'数字与原始经历一致',weight:25},{dimension:'边界与反思',standard:'说明限制和未验证的结论',weight:25}],scope:'',limits:'',before:turn?.a||'',after:turn?.retry||'',version:1,reuses:[],state:'本地草稿'}
 const m=methodDraft
 modal('整理方法与验收标准',`<label>方法名称</label><input id="rname" value="${esc(m.name)}"><label>解决什么问题</label><textarea id="rgoal">${esc(m.goal)}</textarea><label>步骤（每行一步）</label><textarea id="rsteps">${esc(m.steps.join('\n'))}</textarea><label>适用场景</label><input id="rscope" value="${esc(m.scope)}"><label>限制与不适用情况</label><textarea id="rlimits">${esc(m.limits)}</textarea><label>来源面试</label><select id="rsource"><option value="">独立添加</option>${s.reviews.map(r=>'<option value="'+r.id+'" '+(r.id===m.sourceId?'selected':'')+'>'+esc(sourceTitle(r.id))+'</option>').join('')}</select>
 <h3>评分标准</h3><p>填写维度、通过条件和权重，总权重为 100。</p><div id="rubrics">${m.criteria.map((c,i)=>`<div class="rubric-row"><input aria-label="评分维度" class="rdim" value="${esc(c.dimension)}"><input aria-label="通过标准" class="rstandard" value="${esc(c.standard)}"><input aria-label="权重" class="rweight" type="number" min="0" max="100" value="${c.weight}"></div>`).join('')}</div>
 <label>原始回答或成果</label><textarea id="rbefore">${esc(m.before)}</textarea><label>确认改进后的回答或成果</label><textarea id="rafter">${esc(m.after)}</textarea><button class="primary" onclick="saveMethod()">保存本地方法草稿</button>`)
}
function saveMethod(){
 const criteria=[...document.querySelectorAll('.rubric-row')].map(el=>({dimension:el.querySelector('.rdim').value.trim(),standard:el.querySelector('.rstandard').value.trim(),weight:+el.querySelector('.rweight').value}))
 if(criteria.some(c=>!c.dimension||!c.standard||!Number.isFinite(c.weight)||c.weight<0)||criteria.reduce((n,c)=>n+c.weight,0)!==100)return tell('请完整填写评分标准，总权重需为 100')
 const m={...methodDraft,name:$('#rname').value.trim(),goal:$('#rgoal').value.trim(),steps:$('#rsteps').value.split('\n').filter(x=>x.trim()),scope:$('#rscope').value,limits:$('#rlimits').value,before:$('#rbefore').value,after:$('#rafter').value,criteria,sourceId:$('#rsource').value||null,updatedAt:new Date().toISOString(),state:'本地草稿'}
 if(!m.name||!m.goal||!m.steps.length)return tell('请填写名称、目标和至少一个步骤')
 const old=s.methods.find(x=>x.id===m.id)
 if(old){m.history=[...(old.history||[]),{version:old.version||1,steps:old.steps,criteria:old.criteria,before:old.before,after:old.after}];m.version=(old.version||1)+1;delete m.executionId}
 s.methods=[m,...s.methods.filter(x=>x.id!==m.id)]
 persist();viewMethod(m.id)
}
function viewMethod(id){
 const m=s.methods.find(x=>x.id===id)
 modal(esc(m.name),`<div class="tags"><span class="chip">v${m.version||1} · ${esc(m.state)}</span><span class="chip">${m.reuses?.length||0} 次本地复用</span></div><p>${esc(m.goal)}</p><h3>方法步骤</h3><ol>${m.steps.map(x=>'<li>'+esc(x)+'</li>').join('')}</ol><h3>评分标准</h3><table><thead><tr><th>维度</th><th>通过条件</th><th>权重</th></tr></thead><tbody>${m.criteria.map(c=>'<tr><td>'+esc(c.dimension)+'</td><td>'+esc(c.standard)+'</td><td>'+c.weight+'</td></tr>').join('')}</tbody></table><dl><dt>适用场景</dt><dd>${esc(m.scope)}</dd><dt>限制</dt><dd>${esc(m.limits)}</dd><dt>来源</dt><dd>${esc(sourceTitle(m.sourceId))}</dd></dl><details><summary>历史版本</summary><pre>${esc(JSON.stringify(m.history||[],null,2))}</pre></details><details><summary>原始与改进后的成果证据</summary><pre>原始\n${esc(m.before)}\n\n改进后\n${esc(m.after)}</pre></details><div class="actions"><button class="outline" onclick="editMethod('${id}')">编辑为下一版</button><button class="outline" onclick="reuseMethod('${id}')">用于下一次准备</button><button class="primary" onclick="confirmMethodLearning('${id}')">确认成果，启动方法学习</button></div>`)
}
function reuseMethod(id){
 const m=s.methods.find(x=>x.id===id)
 modal('选择复用目标',`<p>使用清单准备另一场面试。复用记录保留来源与目标档案。</p><select id="reuse">${s.reviews.map(r=>'<option value="'+r.id+'">'+esc(sourceTitle(r.id))+'</option>').join('')}</select><button class="primary" onclick="applyMethod('${id}')">应用检查清单</button>`)
}
function applyMethod(id){
 const m=s.methods.find(x=>x.id===id),target=$('#reuse').value
 if(!target)return tell('请先添加面试档案')
 m.reuses??=[];m.reuses.push({targetId:target,at:new Date().toISOString(),version:m.version})
 s.recipe={name:m.name,content:m.steps.join('\n')};s.focus=target;s.caseView=2;go(6)
}
function learnRetry(i){editMethod(null,current(),current().turns[i])}
function confirmMethodLearning(id){
 const m=s.methods.find(x=>x.id===id),r=s.reviews.find(x=>x.id===m.sourceId)
 if(demoMode&&typeof hostedDemo==='undefined')return tell('演示方法是人工整理的本地草稿，未提交云端学习。')
 if(!r?.jd)return tell('请关联包含 JD 的面试档案')
 if(!m.after.trim())return tell('请先补充认可的改进成果')
 modal('确认云端学习材料',`<p>向 CoSens 提交 JD、原始记录、确认成果、方法草稿和验收标准，可能消耗额度。</p><pre>${esc(JSON.stringify({jd:r.jd,original:r.text,artifact:m.after,method:m.steps,rubrics:m.criteria},null,2))}</pre><button class="primary" onclick="submitMethod(this,'${id}')">确认提交</button>`)
}
function submitMethod(btn,id){run(btn,async()=>{
 const m=s.methods.find(x=>x.id===id),r=s.reviews.find(x=>x.id===m.sourceId)
 const result=await api('learn',{task:m.goal,input:JSON.stringify({jd:r.jd,transcript:r.text,previous:m.before}),output:m.after,feedback:JSON.stringify({criteria:m.criteria,scope:m.scope,limits:m.limits}),references:[{name:'method-draft.md',content:m.steps.join('\n'),role:'reference'},{name:'review-summary.json',content:JSON.stringify(summaryOf(r)),role:'reference'}]})
 const executionId=result.execution_id||result.id||result.execution?.id
 if(!executionId)throw Error('云端未返回 学习任务编号')
 m.executionId=executionId;m.state=result.status||'已提交'
 s.runs.unshift({id:executionId,title:m.name,status:m.state,sourceId:r.id,methodId:m.id,createdAt:new Date().toISOString()})
 dlg.close();go(4)
})}
function track(btn,i){run(btn,async()=>{
 const item=s.runs[i],data=await api('track',{execution_id:item.id})
 item.status=data.status||data.execution?.status||'状态见云端详情';item.lastResponse=data
 const m=s.methods.find(m=>m.id===item.methodId);if(m)m.state=item.status
 persist()
 questions=[]
 function collect(o){if(!o||typeof o!=='object')return;if((o.question_id||o.id)&&(o.question_revision||o.revision)&&(o.prompt||o.question||o.question_id))questions.push(o);else Object.values(o).forEach(collect)}
 collect(data)
 modal('云端学习 · '+esc(item.status),'<div class="note">学习任务编号 · '+esc(item.id)+'</div>'+questions.map((q,k)=>'<div class="note">'+esc(q.prompt||q.question||q.question_id)+'<input id="a'+k+'"><button class="outline" onclick="answer(this,'+i+','+k+')">提交澄清</button></div>').join('')+'<details open><summary>云端完整结果 · 状态、评分标准与验证证据</summary><pre>'+esc(JSON.stringify(data,null,2))+'</pre></details><button class="primary" onclick="track(this,'+i+')">刷新进度</button>')
})}
function getRecipe(btn,i){run(btn,async()=>{
 const r=await api('recipe',{recipe_id:recipes[i].recipe_id}),v=r.selected_version
 selected={name:r.name,content:[r.description,typeof v==='string'?v:v?.content?.instructions||v?.markdown||JSON.stringify(v?.content||v,null,2)].filter(Boolean).join('\n'),recipeId:recipes[i].recipe_id,versionId:v?.id}
 modal(esc(r.name),'<span class="chip">CoSens 返回的已发布方法</span><pre>'+esc(selected.content)+'</pre><details><summary>版本与原始内容</summary><pre>'+esc(JSON.stringify(v,null,2))+'</pre></details><button class="primary" onclick="s.recipe=selected;dlg.close();go(1)">用于简历与面试准备</button>')
})}


function importRecalledMemory(i){editMemory(null,null,results[i].value);memoryDraft.cloudSourceId=results[i].id}

function liveEvidenceCard(kind){
 if(typeof demoPacket!=='undefined'&&demoMode&&demoPacket.datasetId==='scenario-b'&&typeof scenarioBRepairPacket!=='undefined'&&scenarioBRepairPacket?.passed){
  const r=scenarioBRepairPacket
  return '<section class="card live-evidence"><span class="chip">新测试组 B · 修复复测回执</span><h3>'+(kind==='memory'?'五条记忆写入与来源召回均通过':'修订版第五场复测通过')+'</h3><p>'+(kind==='memory'?'林知夏是虚构角色，五条记忆均按云端编号和对应原文核对。':'第四场原学习得分 1.0；第五场人工修订方法后得分 '+esc(r.score)+'，状态 passed。原七项评分标准和 0.8 门槛不变，原约 0.80 分的历史失败回执保留。')+'</p><a class="link" href="scenario-b-results.html">查看修复前后结果与回执</a></section>'
 }
 if(typeof demoPacket!=='undefined'&&demoMode&&demoPacket.datasetId==='scenario-b')return '<section class="card live-evidence"><span class="chip">新测试组 B · 真实 CoSens 回执</span><h3>'+(kind==='memory'?'五条记忆写入与来源召回均通过':'学习已发布，独立复用未通过')+'</h3><p>'+(kind==='memory'?'林知夏是虚构角色，五条记忆均按云端编号和对应原文核对。':'第四场学习得分 1.0；第五场同版本复用约 0.80，云端判定 failed，原因包括重复改写和额外自评分。')+'</p><a class="link" href="scenario-b-results.html">查看本组完整结果与失败回执</a></section>'
 if(typeof liveRunPacket==='undefined'||!liveRunPacket)return ''
 const r=liveRunPacket,t=r.compact?.test_results?.[0],u=r.compactReuse?.test_results?.[0]
 const text=kind==='memory'?'已真实写入 '+r.memories.length+' 条职业记忆，'+r.recalls.length+' 组查询命中对应来源；'+(r.recallFeedback?.stored||0)+' 条采用反馈已提交。':'云端生成的方法已发布。学习评分 '+t?.score+'，第五场新片段复用评分 '+u?.score+'。'
 return '<section class="card live-evidence"><span class="chip">真实 CoSens 回执 · 虚构案例实测</span><h3>'+ (kind==='memory'?'云端写入与召回已执行':'已通过验证并复用的方法')+'</h3><p>'+esc(text)+'</p><div class="actions"><a class="link" href="live-results.html">查看全部成功、失败与证据</a>'+(kind==='rsi'?'<button class="link" onclick="showLiveRecipe()">查看真实生成的方法</button>':'')+'</div></section>'
}
function showLiveRecipe(){
 const r=liveRunPacket.compactMethod,v=r.selected_version
 modal('云端实际生成 · '+esc(r.name),'<div class="chip">已发布版本 '+esc(v.id)+'</div><pre>'+esc(v.content.instructions)+'</pre><h3>云端生成的评分标准</h3><pre>'+esc(JSON.stringify(liveRunPacket.compactRubrics?.content,null,2))+'</pre>')
}
