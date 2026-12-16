import {execFile} from 'node:child_process'
import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {call,credentialInfo,recentCalls} from './cloud.mjs'
const tag='Pairly求职工作空间'
const api={
status:async()=>{const r=await call('user_get');return {connected:r.ok===true||r.ok==='true',...credentialInfo()}},
connection:async()=>({credential:credentialInfo(),recentCalls:await recentCalls()}),
save:({note,date,memoryId,sourceId,jdRevision})=>call('memory_write',{data:tag+' · '+note,created_at:date,mode:'semantic',source:{label:'pairly',id:memoryId||'pairly-note',workspace_id:'pairly-personal',extra:{interview_id:sourceId||null,jd_revision:jdRevision||null}}}),
recall:({query})=>call('memory_recall',{query:query,sort_by:'relevance',detailed:true}),
list:async()=> (await call('rsi_recipe_list')).map(({recipe_id,name,active_version_id})=>({recipe_id,name,active_version_id})),
recipe:async({recipe_id})=>{const {name,description,selected_version}=await call('rsi_recipe_get',{recipe_id});return {name,description,selected_version}},
learn:({input,output,feedback,task,references=[]})=>{
 const context='Pairly 招聘辅导：'+task+'。根据岗位要求和提供的材料输出具体、简洁的中文建议，保留事实和数据口径，不得虚构，形成可迁移到其他岗位的步骤。用户已确认交付物。验收要求：'+feedback
 const files=[['input',input],['artifact',output],['feedback',feedback]].map(([role,content])=>({role,content,name:role+'.md'}))
 files.push(...references.filter(f=>f.role==='reference').slice(0,5))
 return call('rsi_execution_create',{context,files,idempotency_key:'pairly-'+createHash('sha256').update(JSON.stringify({context,files})).digest('hex')})
},
track:({execution_id})=>call('rsi_execution_get',{execution_id}),
answer:({execution_id,question_id,question_revision,answer})=>call('rsi_execution_clarification_answer',{execution_id,question_id,question_revision,answer})
}
const host='127.0.0.1:3786'
http.createServer(async(req,res)=>{
res.setHeader('Cache-Control','no-store')
res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
const origin=req.headers.origin
if(origin==='null'||origin==='http://'+host){
 res.setHeader('Access-Control-Allow-Origin',origin)
 res.setHeader('Vary','Origin')
 res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
 res.setHeader('Access-Control-Allow-Headers','Content-Type')
}
try{
if(req.method==='OPTIONS'&&(origin==='null'||origin==='http://'+host)){res.writeHead(204);return res.end()}
if(req.headers.host!==host)throw Error('无效地址')
const pathname=new URL(req.url,'http://'+host).pathname
const type=new Map([['/','html'],['/live-results.html','html'],['/scenario-b-results.html','html'],['/index.html','html'],['/demo.html','html'],['/demo-b.html','html'],['/app.js','javascript'],['/style.css','css']]).get(pathname)
if(type){res.setHeader('Content-Type','text/'+type+'; charset=utf-8');return res.end(await readFile(pathname==='/'?'index.html':pathname.slice(1)))}
const op=pathname.slice(5)
if(!pathname.startsWith('/api/')||(!Object.hasOwn(api,op)&&op!=='extract')||req.method!=='POST'||!['null','http://'+host].includes(req.headers.origin)||req.headers['content-type']!==(op==='extract'?'application/octet-stream':'application/json'))throw Error('请求被拒绝')
if(op==='extract'){
 const chunks=[]
 let size=0
 for await(const chunk of req){size+=chunk.length;if(size>6*1024*1024)throw Error('文件请控制在 6 MB 内');chunks.push(chunk)}
 const data=await new Promise((resolve,reject)=>{
 const proc=execFile(process.env.PAIRLY_PYTHON||'python',['-X','utf8','extract.py'],{timeout:18000,windowsHide:true},(err,out)=>err?reject(Error('无法解析，请选择文字版 PDF、DOCX 或粘贴文本')):resolve(out.trim()))
 proc.stdin.on('error',()=>{})
 proc.stdin.end(Buffer.concat(chunks))
 })
 return res.end(JSON.stringify({data}))
}
let body=''
req.setEncoding('utf8')
for await(const chunk of req){body+=chunk;if(body.length>80000)throw Error('内容过长')}
res.setHeader('Content-Type','application/json')
const data=await api[op](JSON.parse(body))
if(data?.ok===false)throw Error(data.message||'CoSens 未接受请求')
res.end(JSON.stringify(data))
}catch(e){res.writeHead(400);res.end(JSON.stringify({error:e.message}))}
}).listen(3786,'127.0.0.1',()=>console.log('http://'+host))
