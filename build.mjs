import {readFile,writeFile} from 'node:fs/promises'
const css=await readFile('style.css','utf8')+'\n'+await readFile('workspace.css','utf8')
const packet=await readFile('demo-data/demo-data.json','utf8')
let live='null'
try{live=await readFile('runs/career-loop-20261214/evidence-summary.json','utf8')}catch{}
let repair='null'
try{repair=await readFile('runs/scenario-b-20261214/repair-01/verification.json','utf8')}catch{}
const js=('const liveRunPacket='+live+';\nconst scenarioBRepairPacket='+repair+';\nconst demoPacket='+packet+';\n'+await readFile('app.js','utf8')+'\n'+await readFile('workspace.js','utf8')+'\n'+await readFile('workspace-extra.js','utf8')).replaceAll('</script','<\\/script')
const html='<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pairly · 个人面试复盘</title><style>'+css+'</style></head><body><header></header><main></main><dialog></dialog><div id="toast" role="status"></div><script>'+js+'</script></body></html>'
await writeFile('index.html',html)
await writeFile('demo.html',html.replace('<script>','<script>const forceDemo=true;'))
const packetB=await readFile('demo-data/scenario-b/demo-data.json','utf8')
await writeFile('demo-b.html',html.replace('const demoPacket='+packet,'const demoPacket='+packetB).replace('<script>','<script>const forceDemo=true;'))
console.log('Built standalone personal and demo HTML with real cloud evidence')

