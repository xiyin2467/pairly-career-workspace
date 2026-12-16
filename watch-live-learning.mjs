import {call} from './cloud.mjs'
import {readFile,writeFile} from 'node:fs/promises'
const root='runs/career-loop-20261214',kind=process.argv[2]||'training'
const manifest=JSON.parse(await readFile(root+'/manifest.json','utf8'))
const entry=manifest.executions.find(x=>x.kind===kind)
let previous=''
for(;;){
 try{
  const r=await call('rsi_execution_get',{execution_id:entry.id})
  await writeFile(root+'/'+kind+'-current.json',JSON.stringify(r,null,2))
  const status=JSON.stringify({status:r.status,stage:r.stage,progress:r.progress_percent,tests:r.test_results,questions:r.questions,result:r.result,error:r.error})
  if(status!==previous){console.log(kind,status);previous=status}
  if(r.questions?.some(q=>q.status!=='answered')||['completed','succeeded','failed','cancelled','canceled'].includes(r.status))break
 }catch(e){console.log('poll error',e.message)}
 await new Promise(resolve=>setTimeout(resolve,20000))
}

