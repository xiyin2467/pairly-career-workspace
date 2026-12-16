import {call,credentialInfo} from './cloud.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
const report={checkedAt:new Date().toISOString(),timeZone:'Asia/Shanghai',credential:credentialInfo(),checks:[],writesPerformed:false,learningExecutionsCreated:0}
try{
 const user=await call('user_get')
 report.checks.push({tool:'user_get',success:user.ok===true||user.ok==='true'})
 if(!report.checks[0].success)throw Error('账户读取未确认成功')
 const recipes=await call('rsi_recipe_list')
 if(!Array.isArray(recipes))throw Error('方法列表不是预期数组')
 report.checks.push({tool:'rsi_recipe_list',success:true,total:recipes.length,published:recipes.filter(x=>x.active_version_id).length})
 const recalled=await call('memory_recall',{query:'Pairly招聘演示 项目经历',limit:1})
 report.checks.push({tool:'memory_recall',success:recalled?.ok!==false,hasMemoryArray:Array.isArray(recalled?.memories)})
 const active=recipes.find(x=>x.active_version_id)
 if(active){const recipe=await call('rsi_recipe_get',{recipe_id:active.recipe_id});report.checks.push({tool:'rsi_recipe_get',success:!!recipe.selected_version})}
 report.success=report.checks.every(c=>c.success)
}catch(e){report.success=false;report.error=e.message}
await mkdir('docs',{recursive:true})
await writeFile('docs/connection-verification.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report,null,2))
if(!report.success)process.exitCode=1

