import {manifest,save,invoke} from './run-live-loop.mjs'
if(!manifest.memories.some(x=>x.id==='resume-fact')){
 const data='[虚构测试案例 Pairly-Career-E2E-20261214；角色陈予安不是账户持有者的真实身份。] 在演示简历的工单流转优化项目中，陈予安设计分派规则、超时提醒和负责人看板，月均约600条工单，平均流转时长从2.8天降至1.9天。这个结果只描述平均值变化，缺少中位数、分位数和按工单类型拆分，不能视为已完成因果验证。'
 const res=await invoke('memory-resume-fact','memory_write',{data,created_at:manifest.startedAt,mode:'semantic',source:{type:'fictional-career-fact',id:manifest.runId+'-resume-fact',label:manifest.runId,actor:'fictional-candidate-chen-yuan',workspace_id:'pairly-fictional-test',extra:{synthetic:true,source_id:'resume',not_account_owner:true}}})
 manifest.memories.push({id:'resume-fact',sourceId:'resume',receipt:res});await save();console.log('Written resume fact',res.uuid)
}

