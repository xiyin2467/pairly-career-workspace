const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 try{
 const p=await b.newPage()
 await p.goto('https://cosens.ai/docs/',{timeout:20000,waitUntil:'domcontentloaded'})
 await p.getByText('SDK API',{exact:true}).first().click()
 await p.waitForTimeout(600)
 const text=await p.locator('body').innerText()
 require('fs').writeFileSync('runs/career-loop-20261214/provider-sdk-docs.txt',text)
 console.log(await p.locator('a').evaluateAll(list=>list.filter(a=>/SDK source|PyPI/.test(a.textContent)).map(a=>({text:a.textContent,url:a.href}))))
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})

