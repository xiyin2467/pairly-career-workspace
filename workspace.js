function status(){return `<button class="status" onclick="connection()"><span class="dot ${online?'live':''}"></span>${online?'CoSens 已连接':online===null?'正在连接 CoSens':'连接 CoSens'}${I('next')}</button>`}
async function connection(){
 modal('云端连接与调用记录','<p>正在读取本机调用记录…</p>')
 try{
  const {credential,recentCalls}=await api('connection')
  const names={memory_atom:'职业记忆接口',cloud_api_read:'读取云端资源',user_get:'读取账户',memory_write:'写入职业记忆',memory_recall:'召回职业记忆',rsi_recipe_list:'读取方法列表',rsi_recipe_get:'读取已发布方法',rsi_execution_create:'启动方法学习',rsi_execution_get:'查询学习任务',rsi_execution_clarification_answer:'提交澄清'}
  modal('云端连接与调用记录','<dl><dt>密钥来源</dt><dd>'+esc(credential.source)+'</dd><dt>密钥指纹</dt><dd>'+esc(credential.fingerprint)+'</dd><dt>实际请求地址</dt><dd>'+esc(credential.endpoint)+'</dd></dl><p>指纹只用于核对使用的是哪一份密钥。日志不保存密钥、请求正文或返回的个人资料。</p><table><thead><tr><th>时间</th><th>真实调用</th><th>结果</th></tr></thead><tbody>'+recentCalls.slice().reverse().map(e=>'<tr><td>'+esc(new Date(e.at).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}))+'</td><td>'+esc(names[e.tool]||e.tool||e.method)+'</td><td>'+esc(e.ok?'成功 · '+e.httpStatus:'未成功 · '+(e.httpStatus||'网络错误'))+'</td></tr>').join('')+'</tbody></table><button class="primary" onclick="check(true)">重新验证账户连接</button>')
 }catch(e){modal('云端连接未就绪','<p>双击项目目录中的「启动演示.cmd」开启本机服务，随后重试。</p><button class="primary" onclick="connection()">重试</button>')}
}


function ensureWorkspace(){
 s.memories??=[];s.methods??=[];s.actions??={}
 for(const [i,note] of s.notes.entries())if(!s.memories.some(m=>m.legacyIndex===i))s.memories.push({id:crypto.randomUUID(),legacyIndex:i,category:'经历事实',title:note.slice(0,30),assertion:note,evidence:note,sourceId:null,confirmed:false,limits:'待本人核实',createdAt:new Date().toISOString()})
}
function render(){
 ensureWorkspace();persist()
 document.body.dataset.page=page
 $('header').innerHTML=`<div class="brand"><span class="brandmark">${I('wave')}</span><span>Pairly<small>个人求职工作空间</small></span></div><div class="nav-label">工作空间</div><nav>${nav.map(([icon,name],i)=>`<button class="${(page>=5?0:page)===i?'on':''}" onclick="go(${i})">${I(icon)}<span>${name}</span>${i===0&&s.reviews.length?'<b>'+s.reviews.length+'</b>':''}</button>`).join('')}</nav><div class="sidebar-bottom"><div class="local-user"><span>我</span><div>${demoMode?'演示空间':'个人空间'}<small>${demoMode?'虚构素材 · 独立保存':'资料仅保存在此设备'}</small></div></div>${status()}<a class="space-switch" href="live-results.html">查看真实云端闭环</a><button class="space-switch" onclick="switchSpace(${!demoMode})">${demoMode?'返回个人空间':'查看演示素材'}</button></div>`
 $('main').innerHTML='<div class="topline"><span>我的工作空间 <em>/</em> '+nav[page>=5?0:page][1]+'</span><span class="local-label">'+I('lock')+' 本机保存</span></div><div class="page-content">'+(demoMode?'<div class="demo-banner"><span>演示空间 · 简历与 5 场记录均为虚构</span><button onclick="switchSpace(false)">返回个人空间</button></div>':'')+[home,work,directions,memory,rsi,editor,report][page]()+'</div>'
}
function formatOf(r){
 const notes=r.turns.some(t=>t.kind==='note'),qa=r.turns.some(t=>t.kind==='qa')
 return notes?(qa?'转录与反思混合':'事后笔记'):'标准转录'
}
function finishReview(){
 const r={...s.edit}
 if(!r.jd?.trim())return tell('请补充这场面试对应的 JD，草稿会继续保存。')
 if(!r.text?.trim())return tell('请填写面试过程或笔记')
 const old=s.reviews.find(x=>x.id===r.id)
 r.title=r.title?.trim()||'未命名面试';r.stage=r.stage||''
 r.turns=turnsOf(r.text);r.id??=crypto.randomUUID()
 r.keys=old?.jd===r.jd?old.keys:keywords(r.jd)
 r.jdRevision=(old?.jdRevision||1)+(old&&old.jd!==r.jd?1:0)
 if(old&&old.jd!==r.jd)r.jdHistory=[...(old.jdHistory||[]),{revision:old.jdRevision||1,text:old.jd,changedAt:new Date().toISOString()}]
 r.updatedAt=new Date().toISOString()
 r.turns.forEach((t,i)=>{if(old?.turns[i]?.q===t.q)t.retry=old.turns[i].retry})
 r.format=formatOf(r);s.reviews=[r,...s.reviews.filter(x=>x.id!==r.id)]
 delete s.edit;s.caseView=0;openReview(0)
}
function editor(){
 return `<button class="link" onclick="go(0)">‹ 面试复盘</button><h1>${s.edit.id?'编辑面试档案':'新建面试档案'}</h1><p class="intro">一场面试对应一份 JD。原文、分析与后续沉淀保存在同一档案中。</p>
 <div class="card" oninput="saveEdit(event.target)"><h2>01 · 对应的岗位描述</h2>
 <p>粘贴或上传本次面试使用的 JD，后续检查会以这份版本为准。</p>${field('jd','岗位 JD · 必填',true,'岗位职责、任职要求、关注的能力…')}
 <div class="fields">${field('title','岗位或方向')}${field('company','公司或代称（选填）')}${field('date','面试日期')}${field('stage','面试轮次')}</div></div>
 <div class="card" oninput="saveEdit(event.target)"><h2>02 · 面试记录</h2><p>可以是逐字转录，也可以是事后回忆、感受或零散笔记。</p>
 ${field('text','原始记录 · 必填',true,'可用时间戳和说话人标记，也可直接粘贴不规则笔记。')}
 <label for="memo">额外反馈与个人感受</label><textarea id="memo">${esc(s.edit.memo)}</textarea>
 <div class="actions"><button class="primary" onclick="finishReview()">分析并存档</button><button class="link" onclick="go(0)">保存草稿</button><button class="danger" onclick="if(confirm('丢弃草稿？')){delete s.edit;go(0)}">丢弃</button></div></div>`
}
function openReview(i){s.focus=s.reviews[i].id;s.caseView=0;go(6)}
function report(){
 const r=current();if(!r)return '<h1>未选择面试</h1>'
 const view=s.caseView||0
 const tabs=['总览','JD 与原文','逐段分析','行动计划','职业记忆','方法进化']
 return `<button class="link" onclick="go(0)">‹ 面试记录</button><div class="record-head"><div><h1>${esc(r.title)}</h1><small>${esc([r.company,r.stage,r.date].filter(Boolean).join(' · '))} · ${esc(r.format||formatOf(r))}</small></div><span class="chip">${r.archived?'已归档':'复盘中'}</span></div>
 <div class="case-tabs">${tabs.map((t,i)=>`<button class="${view===i?'on':''}" onclick="s.caseView=${i};render()">${t}</button>`).join('')}</div>
 ${[caseOverview,caseSources,caseAnalysis,caseActions,caseMemories,caseMethods][view](r)}
 <div class="actions record-tools"><button class="outline" onclick="editReview()">编辑档案</button><button class="outline" onclick="current().archived=!current().archived;render()">${r.archived?'重新打开':'归档这场面试'}</button><button class="outline" onclick="exportCase()">导出档案</button><button class="danger" onclick="deleteReview()">删除本地档案</button></div>`
}
function caseOverview(r){
 const summary=summaryOf(r)
 return `<div class="record-stats"><div><small>对应 JD</small><strong>v${r.jdRevision||1}</strong><span>${r.keys.length} 项关键词</span></div><div><small>问答与笔记</small><strong>${r.turns.length} 段</strong><span>保留原始内容</span></div><div><small>职业记忆</small><strong>${s.memories.filter(m=>m.sourceId===r.id).length} 条</strong><span>可追溯证据</span></div><div><small>学习方法</small><strong>${s.methods.filter(m=>m.sourceId===r.id).length} 份</strong><span>版本与验证</span></div></div>
 ${summaryPanel(r)}<div class="actions"><button class="primary" onclick="s.caseView=2;render()">逐段回顾</button><button class="outline" onclick="s.caseView=3;render()">整理行动计划</button></div>`
}
function caseSources(r){
 return `<div class="card"><div class="row between"><h2>岗位 JD</h2><span class="chip">v${r.jdRevision||1}</span></div><pre>${esc(r.jd||'待补充')}</pre>${r.jdHistory?.length?`<details><summary>历史 JD 版本</summary>${r.jdHistory.map(v=>'<h3>v'+v.revision+'</h3><pre>'+esc(v.text)+'</pre>').join('')}</details>`:''}<div class="tags">${r.keys.map(k=>'<span class="chip">'+esc(k)+'</span>').join('')}</div><button class="link" onclick="updateKeys()">校准关键词</button></div><div class="card"><h2>原始面试记录</h2><pre class="full-source">${esc(r.text)}</pre></div>${r.memo?'<div class="card"><h2>个人反馈</h2><p>'+esc(r.memo)+'</p></div>':''}`
}
function caseAnalysis(r){
 const answers=r.turns.filter(t=>!t.reverse&&t.explicit).map(t=>t.a).join(' ')
 return `${recipeBox()}<div class="card"><h2>JD 对照</h2><p>仅检查明确标为本人回答的表述。关键词出现不代表已经证明能力。</p><div class="tags">${r.keys.map(k=>'<span class="chip '+(hit(answers,k)?'green':'')+'">'+(hit(answers,k)?'回答提到 · ':'待验证 · ')+esc(k)+'</span>').join('')||'请先校准 JD 关键词。'}</div></div>
 ${r.turns.map((t,i)=>t.reverse?`<article class="card"><small>候选人反问</small><h3>${esc(t.q)}</h3><div class="note">${esc(t.a||'未记录对方回答')}</div></article>`:`<article class="card" id="segment-${i}"><small class="accent">${t.kind==='note'?'个人笔记':'问答'} · ${i+1}</small><h3>${esc(t.q)}</h3><div class="note">${esc(t.a||'未记录回答')}</div>${t.kind==='note'?'<p>保留感受、猜测和未确认信息，补充可核实的细节。</p>':'<div class="tags">'+signals(t.a)+'</div><p>'+esc(advice(t))+'</p>'}<label for="retry${i}">${t.kind==='note'?'补充与行动想法':'重新作答'}</label><textarea id="retry${i}" oninput="retry(${i},this.value)">${esc(t.retry)}</textarea><div id="change${i}">${t.kind==='note'?'':diff(t)}</div><div class="actions"><button class="outline" onclick="keep(${i})">提炼职业记忆</button><button class="primary" onclick="learnRetry(${i})">用于方法学习</button></div></article>`).join('')}`
}
function actionItems(r){
 s.actions[r.id]??=(summaryOf(r).actions||[]).map(text=>({id:crypto.randomUUID(),text,done:false,due:''}))
 return s.actions[r.id]
}
function caseActions(r){
 return `<div class="card"><h2>下一次准备什么</h2><p>从本次总结生成，可编辑、设置日期并逐项完成。</p>${actionItems(r).map((a,i)=>`<div class="action-item"><input type="checkbox" ${a.done?'checked':''} onchange="actionItems(current())[${i}].done=this.checked;persist()"><textarea aria-label="行动内容" oninput="actionItems(current())[${i}].text=this.value;persist()">${esc(a.text)}</textarea><input type="date" aria-label="计划日期" value="${esc(a.due)}" onchange="actionItems(current())[${i}].due=this.value;persist()"></div>`).join('')||'<p>尚未添加行动项。</p>'}<button class="outline" onclick="actionItems(current()).push({id:crypto.randomUUID(),text:'',done:false,due:''});render()">添加行动</button></div>`
}
function exportCase(){
 const r=current(),data={...r,analysis:summaryOf(r),actions:actionItems(r),memories:s.memories.filter(m=>m.sourceId===r.id),methods:s.methods.filter(m=>m.sourceId===r.id),executions:s.runs.filter(x=>x.sourceId===r.id)}
 downloadFile('interview-'+r.id+'.json',JSON.stringify(data,null,2))
}
function downloadFile(name,data){
 const url=URL.createObjectURL(new Blob([data],{type:'application/json;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function switchSpace(demo){const url=new URL(location.href);url.search=demo?'?demo=1':'';if(!demo&&url.pathname==='/')url.pathname='/index.html';if(!demo&&/\/demo(?:-b)?\.html$/.test(url.pathname))url.pathname=url.pathname.replace(/demo(?:-b)?\.html$/,'index.html');location.href=url.href}

