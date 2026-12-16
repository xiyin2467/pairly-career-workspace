import {memoryAtom} from './cloud.mjs'
import {manifest,save,sourceDoc,packet,root} from './run-live-loop.mjs'
import {writeFile} from 'node:fs/promises'
manifest.fullTextAtomJobs??=[]
const sources=[{id:'resume',text:sourceDoc(null)},...packet.reviews.map(r=>({id:r.id,text:sourceDoc(r)}))]
for(const source of sources){
 if(manifest.fullTextAtomJobs.some(j=>j.id===source.id))continue
 const request={content:source.text,request_key:manifest.runId+'-fulltext-'+source.id,source_kind:'fictional-test-document',durable:false}
 await writeFile(root+'/atom-ingest-'+source.id+'.request.json',JSON.stringify(request,null,2))
 try{
 const receipt=await memoryAtom('POST','/memory/ingest',request)
 await writeFile(root+'/atom-ingest-'+source.id+'.response.json',JSON.stringify(receipt,null,2))
 manifest.fullTextAtomJobs.push({id:source.id,receipt});await save()
 console.log(source.id,JSON.stringify(receipt))
 }catch(e){
 await writeFile(root+'/atom-ingest-'+source.id+'.error.json',JSON.stringify({at:new Date().toISOString(),message:e.message}));console.log('API fallback unavailable',e.message);break
 }
}
for(const job of manifest.fullTextAtomJobs){
 if(!job.receipt.job_id)continue
 const status=await memoryAtom('GET','/memory/jobs/'+job.receipt.job_id)
 await writeFile(root+'/atom-job-'+job.id+'.json',JSON.stringify(status,null,2))
 job.latest=status;await save();console.log('Job',job.id,JSON.stringify(status))
}

