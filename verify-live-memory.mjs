import {manifest,save,invoke,packet,root} from './run-live-loop.mjs'
import {writeFile} from 'node:fs/promises'
function strings(o){if(typeof o==='string')return [o];if(o&&typeof o==='object')return Object.values(o).flatMap(strings);return []}
const results=[]
const attempt=Date.now()
manifest.recallHistory??=[...(manifest.recalls||[])]
for(const d of manifest.documents){
 const docId=d.receipt.files[0].document_id
 const result=await invoke('readback-'+d.sourceId,'memory_get',{uuid:docId,object_type:'document'})
 const text=strings(result).join('\n')
 const good=text.includes('Pairly-Career-E2E-20261214')
 results.push({sourceId:d.sourceId,documentId:docId,readBackContainsMarker:good,documentStatus:result.document?.status||null,keys:Object.keys(result)})
 console.log('Read back',d.sourceId,good)
}
await writeFile(root+'/document-readback-verification.json',JSON.stringify(results,null,2))
const cases=[
 {id:'resume',question:'陈予安 Pairly-Career-E2E-20261214 简历中的工单流转优化结果',terms:['2.8','1.9']},
 {id:'demo-01',question:'陈予安 Pairly-Career-E2E-20261214 业务一面中的知识助手解决率口径',terms:['用户标记']},
 {id:'demo-02',question:'陈予安 Pairly-Career-E2E-20261214 数据面中的激活实验结果',terms:['31%','38%']},
 {id:'demo-03',question:'陈予安 Pairly-Career-E2E-20261214 产品二面回忆中的研发协作冲突',terms:['三种']},
 {id:'demo-04',question:'陈予安 Pairly-Career-E2E-20261214 负责人沟通后记下的首月目标',terms:['没记清']},
 {id:'demo-05',question:'陈予安 Pairly-Career-E2E-20261214 方案复面中评测方案的实施状态',terms:['没有']}
]
for(const c of cases){
 const result=await invoke('recall-'+c.id+'-'+attempt,'memory_recall',{query:c.question,limit:8,sort_by:'relevance',detailed:true})
 const text=strings(result.memories||[]).join('\n')
 const ids=Object.values(result.memories||[]).map(m=>m.uuid||m.document_id||m.id).filter(Boolean)
 const ownIds=new Set([...manifest.documents.map(d=>d.receipt.files[0].document_id),...manifest.memories.map(m=>m.receipt.uuid)])
 const targets=new Set([...manifest.documents.filter(d=>d.sourceId===c.id).map(d=>d.receipt.files[0].document_id),...manifest.memories.filter(m=>m.sourceId===c.id).map(m=>m.receipt.uuid)])
 const targetText=strings((result.memories||[]).filter(m=>targets.has(m.uuid||m.id||m.document_id))).join('\n')
 const entry={attemptedAt:new Date().toISOString(),id:c.id,targetSourceHits:ids.filter(id=>targets.has(id)),targetEvidenceChecks:Object.fromEntries(c.terms.map(t=>[t,targetText.includes(t)])),query:c.question,recallId:result.recall_id,memoryCount:result.memories?.length||0,returnedIds:ids,knownSourceHits:ids.filter(id=>ownIds.has(id)),termChecks:Object.fromEntries(c.terms.map(t=>[t,text.includes(t)])),containsCaseMarker:text.includes('Pairly-Career-E2E-20261214')}
 manifest.recallHistory.push(entry);manifest.recalls=manifest.recalls.filter(x=>x.id!==c.id).concat(entry);await save()
 console.log('Recall',JSON.stringify(entry))
}

