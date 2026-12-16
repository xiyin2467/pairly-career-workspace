const $=s=>document.querySelector(s), dlg=$('dialog'), esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths={
home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
file:'M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6 M9 16h5',
mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 11v1a7 7 0 0 0 14 0v-1 M12 19v3 M9 22h6',
brain:'M12 6C11 1 5 2 5 7C1 8 2 13 4 14C1 19 9 24 12 19C15 24 23 19 20 14C22 13 23 8 19 7C19 2 13 1 12 6V19 M5 7q0 3 3 3 M19 7q0 3-3 3 M8 15q4 0 4-4 M16 15q-4 0-4-4',
switch:'M3 7h17l-4-4 M21 17H4l4 4',down:'m6 9 6 6 6-6',arrow:'M4 12h16m-6-6 6 6-6 6',next:'m9 6 6 6-6 6',
star:'M10 4Q11 13 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 4Z M19 1v7m-3.5-3.5h7',
save:'M5 4Q5 3 6 3H18Q19 3 19 4V21L12 16L5 21Z',
loop:'M3 11a9 9 0 0 1 16-5l2 3V3m0 6h-6 M21 13a9 9 0 0 1-16 5l-2-3v6m0-6h6',
x:'M5 5l14 14M19 5 5 19',case:'M2 7h20v14H2z M8 7V3h8v4 M2 12q10 4 20 0 M12 12v4',
pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0Q20 14 12 22 M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
target:'M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12l8-8m-3-1v4h4',plus:'M12 4v16M4 12h16'}
const I=(k,fill=false)=>'<svg viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'

// Exclude the previous version's bundled examples during migration.
const legacySamples=new Set([1184811024, 3137770546, 439965640, 806414135, 856785515, 808454276, 643988361])
const isSeed=value=>legacySamples.has([...String(value)].reduce((n,c)=>(Math.imul(n,31)+c.codePointAt(0))>>>0,0))
function readStored(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')||fallback}catch{return fallback}}
const old=readStored('pairly',{})
const initial={
 reviews:(old.reviews||[]).filter(r=>!isSeed(r.company)&&!isSeed(r.text)),
 notes:(old.notes||[]).filter(n=>!isSeed(n)),
 runs:old.runs||[],synced:(old.synced||[]).filter(n=>!isSeed(n)),drafts:{},focus:null
}
if(old.edit&&!isSeed(old.edit.company)&&!isSeed(old.edit.text))initial.edit=old.edit
const demoMode=typeof forceDemo!=='undefined'||new URLSearchParams(location.search).get('demo')==='1'
const storageKey=demoMode?(demoPacket.datasetId?'pairlyDemo-'+demoPacket.datasetId:'pairlyDemoV2'):'pairlyPersonal'
const seed=demoMode&&typeof demoPacket!=='undefined'?JSON.parse(JSON.stringify(demoPacket)):initial
const s=readStored(storageKey,seed)
const serviceRoot=location.protocol==='file:'?'http://127.0.0.1:3786':(location.pathname.match(/^\/share\/[A-Za-z0-9_-]{1,128}(?=\/|$)/)?.[0]||'')
const persist=()=>{try{localStorage.setItem(storageKey,JSON.stringify(s))}catch{tell('浏览器存储空间不足，最新内容未保存。')}}
let page=0,online=null,tab=0,recipes=[],results=[],timer
function tell(t){if(dlg.open){$('.notice').textContent=t;return}$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',3100)}
function modal(title,html){dlg.innerHTML=`<div class="row between heading"><h2>${title}</h2><button aria-label="关闭" onclick="dlg.close()">${I('x')}</button></div>${html}<div class="notice"></div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
dlg.onclick=e=>{if(e.target===dlg&&e.offsetX<0)dlg.close()}
function go(n){page=n;dlg.close();render();scrollTo(0,0)}
function tabs(labels,active,action){return '<div class="tabs">'+labels.map((t,i)=>`<button class="${active===i?'on':''}" onclick="${action}=${i};render()">${t}</button>`).join('')+'</div>'}
const previousStatus=()=>`<button class="status" onclick="check(true)"><span class="dot ${online?'live':''}"></span>CoSens ${online===null?'连接中':online?'已连接':'离线'}</button>`
function recipeSteps(){return s.recipe.content.split(/\n+/).filter(x=>x.trim().length>4).slice(0,30)}
function stepKey(k){return [s.recipe.name,page,s.focus,k].join('-')}
function recipeBox(){if(!s.recipe)return ''
s.checks??={}
return s.recipe?`<details class="note" open><summary>复用方法 · ${esc(s.recipe.name)}</summary><p>按当前岗位核对，切换岗位可重新开始。</p><div class="steps">${recipeSteps().map((step,k)=>'<label><input type="checkbox" data-key="'+esc(stepKey(k))+'" '+(s.checks[stepKey(k)]?'checked':'')+' onchange="s.checks[this.dataset.key]=this.checked;persist()">'+esc(step)+'</label>').join('')}</div><details><summary>完整方法</summary><pre>${esc(s.recipe.content)}</pre></details><button class="link" onclick="delete s.recipe;render()">停止复用</button></details>`:''}
async function copyDraft(){await navigator.clipboard.writeText($('#output').value);tell('已复制')}
async function api(name,data={}){
if(demoMode&&typeof hostedDemo==='undefined'&&['save','learn'].includes(name))throw Error('演示资料只保存在本地，请在个人空间提交真实资料。')
if(demoMode&&typeof hostedDemo!=='undefined'&&name==='save')data={...data,note:'[虚构演示角色，非账户持有者经历] '+data.note}
if(demoMode&&typeof hostedDemo!=='undefined'&&name==='learn')data={...data,task:'[虚构演示角色，非账户持有者经历] '+data.task}
const r=await fetch(serviceRoot+'/api/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(name==='status'?5000:60000)})
const result=await r.json()
if(!r.ok)throw Error(result.error)
return result}
async function check(show=false){
try{online=(await api('status')).connected}catch{online=false}
document.querySelectorAll('.status').forEach(x=>x.outerHTML=status())
if(show)tell(online?'CoSens 连接正常':'连接失败，请检查网络或密钥')}
async function run(btn,action){
if(btn.disabled)return
const old=btn.innerHTML;btn.disabled=true;btn.textContent='请求中…'
try{await action()}catch(e){tell('请求失败 · '+e.message)}finally{btn.disabled=false;btn.innerHTML=old}}
function removeNote(i){s.notes.splice(i,1);render()}
function editNote(i){modal('项目经历',`<textarea id="note">${esc(s.notes[i])}</textarea><button class="primary" onclick="addNote(${i})">保存到本地</button>`)}
function addNote(i){const n=$('#note').value.trim();if(!n)return tell('请填写经历');s.notes[i<0?s.notes.length:i]=n;dlg.close();render()}
function sync(i){const n=s.notes[i];modal('确认云端记忆',`<p>请仅提交真实、已脱敏的经历。移出本地不会删除云端记忆。</p><div class="note">${esc(n)}</div>${s.synced.includes(n)?'已提交至 CoSens':`<button class="primary" onclick="saveCloud(this,${i})">确认写入个人记忆</button>`}`)}
function saveCloud(btn,i){const note=s.notes[i];run(btn,async()=>{await api('save',{note,date:new Date().toISOString()});s.synced.push(note);dlg.close();render();tell('记忆已提交，索引可能需要一些时间')})}
function recall(){modal('召回职业经历',`<p>在 CoSens 账户中检索 Pairly 相关记忆。请核实结果后再引入。</p><input id="query" value="${esc(current()?.keys[0]||'')} 相关的项目经历"><button class="primary" onclick="searchMemory(this)">检索职业记忆</button><div id="results"></div>`)}
function searchMemory(btn){run(btn,async()=>{
const target=$('#results'),data=await api('recall',{query:$('#query').value})
let arr=[]
function collect(o){if(!o||typeof o!=='object')return
let value=o.text||o.content||o.memory||o.summary||o.data
if(typeof value==='string'&&value.length>5)arr.push({value,id:o.uuid||o.episode_uuid||o.id||''})
Object.values(o).forEach(collect)}
collect(data.memories||[]);results=arr.slice(0,12)
target.innerHTML=results.map(({value,id},i)=>`<div class="note">${esc(value)}<br><small>职业记忆 · ${esc(id||i+1)}</small><button class="link" onclick="importRecalledMemory(${i})">核对并引入</button></div>`).join('')||'<p>没有找到可引入的经历。</p>'
})}
let delivery
function learn(btn){let data={...delivery,feedback:$('#criteria').value.trim()};if(!data.feedback)return tell('请填写反馈')
run(btn,async()=>{const r=await api('learn',data),id=r.execution_id||r.id||r.execution?.id||r.execution?.execution_id
if(!id)return modal('CoSens 返回结果','<pre>'+esc(JSON.stringify(r,null,2))+'</pre>')
if(!s.runs.some(x=>x.id===id))s.runs.unshift({id,title:data.task,status:r.status||'已提交',sourceId:current()?.id||null})
go(4)})}
let questions=[]
function answer(btn,i,k){const q=questions[k];run(btn,async()=>{await api('answer',{execution_id:s.runs[i].id,question_id:q.question_id||q.id,question_revision:q.question_revision||q.revision,answer:$('#a'+k).value});tell('已提交，请刷新进度')})}
function listRecipes(btn){run(btn,async()=>{recipes=await api('list');modal('CoSens · 已发布方法','<input placeholder="搜索方法" oninput="filterRecipes(this.value)"><div id="recipes"></div>');filterRecipes('')})}
function filterRecipes(q){$('#recipes').innerHTML=recipes.map((r,i)=>r.active_version_id&&r.name.toLowerCase().includes(q.toLowerCase())?`<button class="note" style="white-space:normal;text-align:left" onclick="getRecipe(this,${i})">${esc(r.name)}${I('next')}</button>`:'').join('')||'没有匹配的已发布方法'}
let selected
const current=()=>s.reviews.find(r=>r.id===s.focus)
const checks=[
 ['背景',/当时|问题|背景|发现|因为|目标|为了|需求|挑战/,'先交代要解决的具体问题。'],
 ['个人行动',/我.{0,10}(负责|设计|提出|推动|做|选|搭建|分析|解决|调研|实现|决定|开发)|主导|独立|亲自/,'说清你本人做了哪个决定，以及选择它的原因。'],
 ['结果',/\d+(?:\.\d+)?\s*[%％万倍天秒元]|提升|下降|降低|减少|节省|达成|交付/,'补充能核实的前后变化或用户反馈。'],
 ['验证',/对照|样本|A\/B|验证|复盘|周期|口径|回访|基线/i,'说明如何验证结果，例如对照组、观察周期和数据口径。']
]
function turnsOf(text){
 const turns=[]
 let cur,notes=false,buffer=[]
 function flush(){if(!buffer.length)return;turns.push({q:'笔记片段',a:buffer.join('\n'),kind:'note'});buffer=[]}
 for(let line of text.replace(/\r/g,'').split(/\n|(?=(?:面试官|候选人|应聘者|我|回答|问题|[QA问答])\s*[：:])/i)){
  line=line.trim()
  if(!line){if(notes)flush();continue}
  const clean=line.replace(/^(?:[【\[]?\d{1,2}:\d{2}(?::\d{2})?[】\]]?\s*[-—]?\s*)/,'')
  const m=clean.match(/^(面试官|面试者|候选人|应聘者|我|回答|问题|interviewer|candidate|[QA问答])\s*(?:[（(][^）)]*[）)])?\s*\d*\s*[：:]\s*/i)
  if(!m){
   if(/^会后补记|^事后总结|^我的感受|^会后反思/.test(clean)){flush();notes=true;cur=null;continue}
   if(!cur||notes){notes=true;buffer.push(clean)}else cur.a+=(cur.a?'\n':'')+clean
   continue
  }
  flush();notes=false
  const value=clean.slice(m[0].length)
  if(/^(面试官|问题|interviewer|Q|问)$/i.test(m[1])){
   if(cur?.reverse&&!cur.a){cur.a=value;continue}
   cur={q:value,a:'',kind:'qa'};turns.push(cur)
  }else if(/[？?]$/.test(value)){
   cur={q:'候选人反问 · '+value,a:'',reverse:true,kind:'qa'};turns.push(cur)
  }else{
   if(!cur||cur.reverse){cur={q:'未记录对应问题',a:'',kind:'qa'};turns.push(cur)}
   cur.a+=(cur.a?'\n':'')+value;cur.explicit=true
  }
 }
 flush();return turns.filter(t=>t.q||t.a)
}
function summaryOf(r){
 if(r.isDemo&&r.summary&&r.summarySourceText===r.text)return {...r.summary,authored:true}
 const groups={strengths:[],gaps:[],actions:[],uncertainties:[],feelings:[]}
 const parts=r.text.split(/[\n。；]/).map(x=>x.trim().replace(/^[-•]\s*/,'' )).filter(x=>x.length>7)
 for(const part of parts){
  if(/不确定|没记清|好像|记不清|大概|似乎|不代表|不能证明|不是原话|没有明确|未确认|还没|尚未/.test(part))groups.uncertainties.push(part)
  if(/下次|下一次|需要|要补|补做|补写|准备补|明天|先做|先把|待核实/.test(part))groups.actions.push(part)
  if(/累|紧张|担心|心虚|喜欢|希望|想不想|有底气|害怕/.test(part))groups.feelings.push(part)
  if(/没答|没说清|没说出来|忘了|卡住|太空|太久|不完整|缺少|没有.+(?:检验|方案|对照|标准)|不够/.test(part))groups.gaps.push(part)
 }
 const own=r.turns.filter(t=>t.explicit&&!t.reverse).map(t=>t.a).filter(Boolean)
 const topics=keywords(own.concat(r.turns.filter(t=>t.kind==='note').map(t=>t.a)).join(' ')).slice(0,4)
 return {...groups,strengths:own.filter(x=>/我|主导|负责|设计/.test(x)).slice(0,3),
 overview:(r.turns.some(t=>t.kind==='note')?'这份记录含有事后笔记。':'这份记录以问答为主。')+(topics.length?'主要涉及'+topics.join('、')+'。':'')+'下方提取原文片段，梳理待补问题、行动和未确认的信息。'}
}
function summaryPanel(r){
 const info=summaryOf(r)
 const headings=info.authored?[['strengths','已体现的能力'],['gaps','主要缺口'],['actions','下一步准备'],['uncertainties','暂不下结论']]:[['strengths','本人回答摘录'],['gaps','待补问题'],['actions','行动想法'],['uncertainties','未确认的信息'],['feelings','感受与偏好']]
 return '<section class="card synthesis"><div class="row between"><h3>本次总结</h3><span class="badge">'+(info.authored?'示例整理稿':'原文提取')+'</span></div><p class="summary-lead">'+esc(info.overview)+'</p><div class="summary-grid">'+headings.filter(([key])=>info[key]?.length).map(([key,label])=>'<section><h4>'+label+'</h4><ul>'+[...new Set(info[key])].slice(0,5).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></section>').join('')+'</div>'+(info.authored?'<small>此总结随虚构素材人工编写，便于对照体验。</small>':'<small>本地提取与归类，请结合原文核对含义。</small>')+'</section>'
}
function keywords(jd){
 const words='产品设计 用户研究 模型评测 A/B测试 数据分析 数据治理 数据可视化 增长 转化率 商业化 留存 项目管理 跨团队协作 沟通 业务分析 市场调研 运营 交互设计 原型设计 设计系统 性能优化 架构设计 并发 算法 机器学习 深度学习 大模型 推荐系统 客户开发 销售 渠道 供应链 品牌 财务 审计 招聘 教学 文案 策划 需求分析 客户服务 软件测试'.split(' ')
 return [...new Set([...words.filter(w=>hit(jd,w)),...(jd.match(/[a-zA-Z][a-zA-Z0-9+#./-]+/g)||[]).filter(w=>!['A/B','JD','and','the','of','to','in'].includes(w))])].slice(0,18)
}
function hit(text,k){return text.toLowerCase().replace(/\s/g,'').includes(k.toLowerCase().replace(/\s/g,''))}
function advice(t){
 if(!t.a)return '没有记录这题的回答。先凭记忆补写一版，再对照原题练习。'
 if(/验证|怎么证明|归因|口径|怎么算|如何证明/.test(t.q)&&!checks[3][1].test(t.a))return '可以进一步说明验证方法。补充指标定义、对照方式和观察周期。'
 if(/评测|评估|准确率/.test(t.q)&&!/样本|测试集|指标|标注|误差/.test(t.a))return '把评估过程讲具体。用哪些样本，谁来判定对错，哪个指标决定能否上线？'
 if(/离职|为什么选择|为什么想|职业规划/.test(t.q))return '把个人动机和 JD 中的一项具体职责联系起来，举例说明你想继续积累什么。'
 return checks.find(([,rx])=>!rx.test(t.a))?.[2]||'四类线索都有出现。试着压缩到 90 秒，保留关键取舍和可验证证据。'
}
function field(k,label,multi=false,hint=''){
 const value=esc(s.edit[k])
 return `<div><div class="row between"><label for="${k}">${label}</label>${multi?`<label class="link upload">导入文件<input hidden type="file" accept=".txt,.md,.docx,.pdf" onchange="importDoc(this,'${k}')"></label>`:''}</div>${multi?`<textarea id="${k}" rows="${k==='text'?8:4}" placeholder="${hint}">${value}</textarea>`:`<input id="${k}" type="${k==='date'?'date':'text'}" maxlength="80" value="${value}" placeholder="${hint}">`}</div>`
}
function saveEdit(el){if(el.id){s.edit[el.id]=el.value;persist()}}
async function importDoc(el,k){
 const f=el.files[0],box=$('#'+k)
 if(!f)return
 try{
 if(f.size>6*1024*1024)throw Error('文件需小于 6 MB')
 let str
 if(/\.(pdf|docx)$/i.test(f.name)){
 tell('正在提取文字…')
 const r=await fetch(serviceRoot+'/api/extract',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:f})
 const d=await r.json();if(!r.ok)throw Error(d.error);str=d.data
 }else str=await f.text()
 if(!str.trim()||str.length>60000)throw Error('请提供 1 至 60000 字的可提取文本')
 if(!box.isConnected)return
 if(box.value.trim()&&!confirm('替换当前栏目的文字吗？'))return
 box.value=str;box.dispatchEvent(new Event('input',{bubbles:true}));tell('已导入，请检查文字顺序')
 }catch(e){tell(e.message)}finally{el.value=''}
}
function openReview(i){s.focus=s.reviews[i].id;go(6)}

function reviewQuery(){return (current().keys.find(k=>!hit(current().text,k))||current().keys[0]||current().title)+' 相关的项目经历'}
function signals(a){return checks.map(([name,rx])=>'<span class="chip '+(rx.test(a)?'green':'')+'">'+(rx.test(a)?'✓ ':'○ ')+name+'</span>').join('')}
function diff(t){if(!t.retry)return ''
 const added=checks.filter(([,rx])=>rx.test(t.retry)&&!rx.test(t.a)).map(([n])=>n)
 return '<div class="tags">'+signals(t.retry)+'</div><small>'+(added.length?'新补充的线索 · '+added.join('、'):'尚未检测到新维度')+'　'+esc(advice({q:t.q,a:t.retry}))+'</small>'}
function retry(i,v){const t=current().turns[i];t.retry=v;persist();$('#change'+i).innerHTML=diff(t)}
function editReview(){if(s.edit&&!confirm('用这场面试替换当前草稿？'))return;s.edit={...current()};delete s.edit.turns;go(5)}
function updateKeys(){modal('调整岗位关键词','<p>用顿号或逗号分隔，保存后同步用于定向简历。</p><input id="keys" value="'+esc(current().keys.join('、'))+'"><button class="primary" onclick="saveKeys()">保存</button>')}
function saveKeys(){current().keys=[...new Set($('#keys').value.split(/[、，,]/).map(x=>x.trim()).filter(Boolean))];go(6)}
function submitRetry(btn){delivery.input=$('#context').value.trim();delivery.output=$('#improved').value.trim();if(!delivery.input||!delivery.output)return tell('请确认输入和新回答');learn(btn)}
function deleteReview(){
 if(!confirm('删除这场复盘及关联练习？已独立保存的经历和云端记录会保留。'))return
 s.reviews=s.reviews.filter(r=>r.id!==s.focus)
 if(s.edit?.id===s.focus)delete s.edit
 for(const group of [s.drafts,s.asks,s.replies,s.answers,s.history])if(group)delete group[s.focus]
 s.focus=null;go(0)
}
Object.assign(paths,{
 wave:'M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16.5 7.5l-3 6-6 3 3-6Z',
 folder:'M2 7V5a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7Zm0 2h20',
 pen:'M14 5l5 5M4 16 17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1Z',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 cloud:'M7 19a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8Z'
})
const nav=[['wave','面试复盘'],['file','我的简历'],['compass','职业方向'],['brain','职业记忆'],['loop','方法进化']]
function row(icon,title,detail,action,color='blue'){
 return `<button class="listrow" onclick="${action}"><i class="${color}">${I(icon)}</i><span>${esc(title)}${detail?'<small>'+esc(detail)+'</small>':''}</span>${I('next')}</button>`
}
function home(){
 const records=s.reviews.map((r,i)=>row('wave',r.title,[r.company,r.stage,r.format,r.date,r.archived?'已归档':'复盘中'].filter(Boolean).join(' · '),'openReview('+i+')')).join('')
 return `<div class="page-heading"><div class="eyebrow">INTERVIEW JOURNAL</div><h1>面试复盘</h1><p>留住每一次对话，准备好下一次出发。</p></div>
 <div class="workspace-grid"><section class="intake">
 <div class="panel-heading"><h2>添加面试记录</h2><span class="badge">自动保存</span></div>
 <label class="dropzone" ondragover="event.preventDefault();this.classList.add('drag')" ondragleave="this.classList.remove('drag')" ondrop="dropFile(event,this)">
 <span class="upload-glyph">${I('folder')}</span><strong>点击上传，或将文件拖到这里</strong><span>PDF、Word、TXT、Markdown · 最大 6 MB</span>
 <input id="import" type="file" hidden accept=".pdf,.docx,.txt,.md" onchange="beginFile(this)"></label>
 <div class="or"><span></span>或直接粘贴文字<span></span></div>
 <textarea id="quicktext" placeholder="粘贴面试转写或笔记…&#10;&#10;可用「面试官：」「我：」区分问答。" oninput="s.quicktext=this.value;persist()">${esc(s.quicktext)}</textarea>
 <div class="intake-footer"><span>${I('lock')}原文仅保存在本机</span><button class="primary" onclick="quickReview()">继续复盘 ${I('arrow')}</button></div>
 ${s.edit?'<button class="draft-link" onclick="go(5)">继续未完成的草稿 '+I('arrow')+'</button>':''}</section>
 <aside class="context"><span class="mini-label">一份记录，持续积累</span><h2>把面试里的线索<br>带到下一次。</h2><div class="process">
 <div><span>1</span><section><h3>回顾当时的回答</h3><p>结合你提供的 JD，逐题梳理。</p></section></div>
 <div><span>2</span><section><h3>重练没讲清楚的地方</h3><p>保留原回答，看见这次的改进。</p></section></div>
 <div><span>3</span><section><h3>留下可复用的经验</h3><p>经你确认，存入记忆或学习方法。</p></section></div></div>
 <div class="context-foot">${I('brain')}由 CoSens 职业记忆与方法进化 支持</div></aside></div>
 <section class="history"><div class="history-heading"><h2>面试记录</h2><small>${records?s.reviews.length+' 场':'还没有记录'}</small></div>${records?'<div class="group">'+records+'</div>':'<div class="empty-history">'+I('wave')+'<div>你的面试记录会出现在这里<small>从上方添加第一份真实记录。</small></div></div>'}</section>${patterns()}`
}
function quickReview(){
 const text=$('#quicktext').value.trim()
 if(!text)return tell('先粘贴一份面试记录，或上传文件')
 if(s.edit&&!confirm('已有草稿，要用这份记录开始新复盘吗？'))return
 s.edit={text};delete s.quicktext;go(5)
}
function dropFile(event,el){event.preventDefault();el.classList.remove('drag');if(event.dataTransfer.files[0])beginFile({files:event.dataTransfer.files})}
function patterns(){
 if(s.reviews.length<2)return ''
 const issues=checks.map(([label,rx])=>[label,s.reviews.filter(r=>r.turns.some(t=>t.explicit&&!t.reverse&&t.a&&!rx.test(t.a))).length]).filter(([,n])=>n>=2)
 if(!issues.length)return ''
 return '<h2 class="sectionTitle">跨场回顾</h2><div class="card">'+issues.map(([label,n])=>'<p>'+n+' 场面试有回答未检测到「'+label+'」相关表述。</p>').join('')+'</div>'
}
function startReview(){
 if(s.edit&&!confirm('已有草稿，确定替换吗？'))return false
 s.edit={};go(5);$('#text').focus({preventScroll:true});return true
}
async function beginFile(el){
 const f=el.files[0];if(!f)return
 if(!startReview())return;await importDoc({files:[f]},'text')
}
function editor(){
 return `<button class="link" onclick="go(0)">‹ 面试复盘</button><h1>${s.edit.id?'编辑面试':'新建面试'}</h1>
 <div class="card" oninput="saveEdit(event.target)">
 ${field('text','面试记录',true,'粘贴面试笔记，或用“面试官：”和“我：”分行记录问答。')}
 ${field('jd','岗位描述 JD（选填）',true,'粘贴职责与要求，方便对照回答。')}
 <div class="fields">${field('title','岗位或方向')}${field('date','面试日期')}${field('company','公司（选填）')}${field('stage','轮次（选填）')}</div>
 <label for="memo">我的感受与反馈</label><textarea id="memo">${esc(s.edit.memo)}</textarea>
 <small>本机自动保存草稿。请使用文字版文件，单个文件不超过 6 MB。</small>
 <div class="actions"><button class="primary" onclick="finishReview()">生成复盘</button><button class="link" onclick="go(0)">稍后继续</button><button class="danger" onclick="if(confirm('丢弃本地草稿？')){delete s.edit;go(0)}">丢弃草稿</button></div></div>`
}
function resumeLines(){
 return [...new Set([...(s.resume||'').split('\n'),...s.notes].map(n=>n.trim()).filter(Boolean))]
}
function work(){
 const r=current(),id=r?.id||'general'
 return `<h1>我的简历</h1><div class="card"><div class="row between"><label for="source">简历原文</label><label class="link upload">导入文件<input hidden type="file" accept=".pdf,.docx,.txt,.md" onchange="importDoc(this,'source')"></label></div>
 <textarea id="source" rows="9" placeholder="粘贴你的简历或项目经历，每段一行。" oninput="s.resume=this.value;persist()">${esc(s.resume)}</textarea>
 <div class="row between"><small>自动保存在本机</small><button class="link" onclick="go(2)">分析职业方向 ${I('next')}</button></div></div>
 <div class="group">${row('brain','职业记忆',s.notes.length?'已保存 '+s.notes.length+' 条经历':'添加或召回个人经历','tab=0;go(3)','purple')}</div>
 ${s.reviews.length?`<h2 class="sectionTitle">整理经历</h2><div class="card"><label for="focus">参考面试</label><select id="focus" onchange="s.focus=this.value;render()"><option value="">不指定面试</option>${s.reviews.map((x,i)=>`<option value="${esc(x.id)}" ${x===r?'selected':''}>${esc([x.title,x.company,x.date].filter(Boolean).join(' · '))}</option>`).join('')}</select>
 ${r?`<div class="tags">${r.keys.map(k=>'<span class="chip">'+esc(k)+'</span>').join('')}</div><button class="link" onclick="go(6)">返回面试复盘</button>`:''}
 <p>按关键词重排原文和已保存的经历，保留原始表述。</p>
 <button class="outline" onclick="organize()">整理经历</button></div>`:''}
 ${recipeBox()}${s.drafts[id]!=null?`<div class="card"><label for="output">整理稿</label><textarea rows="9" id="output" oninput="s.drafts[current()?.id||'general']=this.value;persist()">${esc(s.drafts[id])}</textarea><div class="actions"><button class="outline" onclick="copyDraft()">复制</button><button class="primary" onclick="submitResume()">用这份简历学习</button></div></div>`:''}`
}
function organize(){
 const r=current(),lines=resumeLines(),id=r?.id||'general'
 if(!lines.length)return tell('请先添加简历或经历')
 if(s.drafts[id]&&!confirm('用重新整理的内容替换当前整理稿？'))return
 const weight=n=>r?.keys.filter(k=>hit(n,k)).length||0
 s.drafts[id]=lines.sort((a,b)=>weight(b)-weight(a)).join('\n');render();$('#output').focus()
}
function submitResume(){
 const r=current()
 delivery={task:'简历经历整理',input:[r?.jd,...resumeLines()].filter(Boolean).join('\n'),output:$('#output').value.trim()}
 modal('确认学习材料',`<p>确认后提交给 CoSens 方法学习服务，可能消耗额度。请移除联系方式及其他隐私。</p>参考材料<textarea id="context">${esc(delivery.input)}</textarea>确认稿<textarea id="improved">${esc(delivery.output)}</textarea>反馈<textarea id="criteria" placeholder="哪些改动值得保留？"></textarea><button class="primary" onclick="submitRetry(this)">确认提交方法学习</button>`)
}
const families=[
 ['产品管理','需求分析|产品规划|产品设计|原型设计|用户研究|产品经理|路线图|需求调研|PRD'],
 ['数据分析','SQL|数据分析|指标体系|数据建模|数据可视化|A/B测试|统计分析|Tableau'],
 ['用户体验设计','交互设计|可用性测试|视觉设计|设计系统|Figma|用户体验|界面设计'],
 ['运营与增长','内容运营|社群|增长|转化率|留存|拉新|活动策划|用户运营|投放'],
 ['软件工程','后端|前端|开发|架构设计|性能优化|并发|微服务|JavaScript|TypeScript|React|Python|Java|Vue|接口设计'],
 ['人工智能与算法','机器学习|深度学习|大模型|模型评测|模型训练|算法|微调|向量检索|RAG|PyTorch'],
 ['项目管理','项目管理|项目交付|进度管理|跨团队协作|资源协调|风险管理|项目排期'],
 ['销售与客户成功','销售|客户开发|商机|续约|签约|客户成功|渠道拓展|大客户'],
 ['人力资源','招聘|人才发展|员工关系|绩效管理|薪酬|组织发展'],
 ['财务与审计','财务|审计|会计|预算管理|税务|成本核算'],
 ['市场营销','品牌策划|营销|市场调研|公关|传播策略|品牌推广'],
 ['供应链管理','采购|供应链|库存管理|仓储|物流|供应商管理']
]
function directions(){
 const sources=[...(s.resume||'').split('\n').map(text=>({text,label:'简历原文'})),...s.notes.map(text=>({text,label:'职业记忆'})),...s.memories.filter(m=>m.confirmed&&['经历事实','能力证据'].includes(m.category)).map(m=>({text:m.assertion,label:'职业记忆 · '+m.title})),...s.reviews.flatMap(r=>turnsOf(r.text).filter(t=>t.a&&t.explicit&&!t.reverse).map(t=>({text:t.a,label:'面试回答 · '+r.title})))]
 const evidence=sources.flatMap(({text,label})=>text.split(/[。！？；\n]/).map(line=>({line:line.trim(),label}))).filter(x=>x.line&&!/不懂|不熟|不擅长|不会|没[有做]|未曾|未接触|不具备|岗位要求|任职要求|求职意向|希望从事|期望岗位|不想/.test(x.line))
 const matches=(line,k)=>/^[a-z]+$/i.test(k)?new RegExp('\\b'+k+'\\b','i').test(line):hit(line,k)
 const groups=families.map(([name,words])=>{
 const keys=words.split('|').filter(k=>evidence.some(x=>matches(x.line,k)))
 const proof=evidence.filter(x=>keys.some(k=>matches(x.line,k)))
 return {name,keys,proof}
 }).filter(g=>g.keys.length>=2).sort((a,b)=>b.keys.length-a.keys.length)
 return `<h1>职业方向</h1>${groups.length?`<p class="intro">按不同关键词的数量排序。展开可核对原文，关键词只能提示探索方向。</p>${groups.map(g=>`<details class="card"><summary>${esc(g.name)}<small>${esc(g.keys.join(' · '))}</small></summary>${g.proof.map(x=>`<div class="note"><small>${esc(x.label)}</small>${esc(x.line)}</div>`).join('')}</details>`).join('')}`:`<section class="welcome"><i class="purple">${I('compass')}</i><h2>${evidence.length?'还没有足够的方向线索':'先添加你的经历'}</h2><p>写下你负责过的项目、使用的技能和取得的成果。</p><button class="primary" onclick="go(1)">添加简历或经历</button></section>`}
 <p class="foot">仅检查简历、职业记忆和标注为本人回答的原文。每个方向至少需要两个不同的关键词，不使用 JD 或面试官的问题。</p>`
}
function switchSpace(demo){const url=new URL(location.href);url.search=demo?'?demo=1':'';location.href=url.href}
function initialize(){
 s.memories??=[];s.methods??=[];s.actions??={}
 s.reviews.forEach(r=>{r.turns=turnsOf(r.text);r.keys??=keywords(r.jd)})
 if(demoMode){const selected=new URLSearchParams(location.search).get('review')
 if(selected&&s.reviews[+selected-1]){s.focus=s.reviews[+selected-1].id;page=6}}
 render();check()
}
queueMicrotask(initialize)

