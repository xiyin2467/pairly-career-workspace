import {readFile,writeFile,mkdir} from 'node:fs/promises'
await import('./build.mjs')
const root='sites/pairly-career'
await mkdir(root+'/worker',{recursive:true})
await mkdir(root+'/dist/server',{recursive:true})
await mkdir(root+'/.openai',{recursive:true})
const assets={}
for(const name of ['index.html','demo.html','demo-b.html','live-results.html']){
 let html=await readFile(name,'utf8')
 if(name!=='live-results.html'){
  html=html.replace('<script>','<script>const hostedDemo=true;')
   .replace('查看真实云端闭环</a>','查看第一组真实云端闭环</a><a class="space-switch" href="demo-b.html">新测试组 · 林知夏</a><a class="space-switch" href="scenario-b-results.html">新组真实测试证据</a>')
   .replaceAll('accept=".txt,.md,.docx,.pdf"','accept=".txt,.md"').replaceAll('accept=".pdf,.docx,.txt,.md"','accept=".txt,.md"')
   .replaceAll('PDF、Word、TXT、Markdown · 最大 6 MB','TXT、Markdown · 最大 6 MB；其他文档请粘贴文字')
   .replace('双击项目目录中的「启动演示.cmd」开启本机服务，随后重试。','统一服务暂时无法连接 CoSens，请稍后重试。接收设备无需安装或配置。')
   .replace('演示空间 · 简历与 5 场记录均为虚构','演示空间 · '+(name==='demo-b.html'?'林知夏 · 新测试组 B':'陈予安 · 测试组 A')+' · 均为虚构；同步及学习会实际使用共享演示账户')
 }
 assets['/'+name]=html
}
try{assets['/scenario-b-results.html']=await readFile('runs/scenario-b-20261214/report.html','utf8')}catch{assets['/scenario-b-results.html']='<meta charset="utf-8"><p>新一组测试执行中，稍后更新结果。</p>'}
const source=await readFile('hosted-worker.mjs','utf8')
const worker='const assets='+JSON.stringify(assets)+';\n'+source
await writeFile(root+'/worker/index.js',worker)
await writeFile(root+'/dist/server/index.js',worker)
await writeFile(root+'/package.json',JSON.stringify({name:'pairly-hosted',private:true,type:'module',scripts:{build:'node build.mjs'}}))
await writeFile(root+'/build.mjs',"import {mkdir,copyFile} from 'node:fs/promises'; await mkdir('dist/server',{recursive:true});await copyFile('worker/index.js','dist/server/index.js');")
await writeFile(root+'/.gitignore','dist/\n.env*\n*.secret\n')
await writeFile(root+'/.openai/hosting.json',JSON.stringify({project_id:'appgprj_6b1f648581a881919d7374c2d8ad015a'}))
console.log('Built hosted Worker; no credentials embedded')
