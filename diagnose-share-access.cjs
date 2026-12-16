const {chromium}=require('playwright'),fs=require('node:fs')
console.log('Ready for private diagnostic input (hidden).')
if(process.stdin.isTTY)process.stdin.setRawMode(true)
process.stdin.resume()
let buffer=''
process.stdin.on('data',function receive(chunk){
 buffer+=chunk.toString()
 if(!/[\r\n]/.test(buffer))return
 process.stdin.removeListener('data',receive);if(process.stdin.isTTY)process.stdin.setRawMode(false);process.stdin.pause()
 run(JSON.parse(buffer.trim())).catch(e=>{console.error(e.message);process.exitCode=1})
})
async function run({url,access}){
 const authUrl=url+'/demo-b.html?access='+access
 const initial=await fetch(authUrl,{redirect:'manual',signal:AbortSignal.timeout(30000)})
 const report={initialTokenResponse:initial.status,cookieSameSite:initial.headers.get('set-cookie')?.match(/SameSite=([^;]+)/i)?.[1]}
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 try{
  const context=await browser.newContext(),page=await context.newPage(),responses=[]
  page.on('response',r=>{const u=new URL(r.url());if(u.hostname===new URL(url).hostname&&r.request().isNavigationRequest())responses.push({path:u.pathname,hasAccess:u.searchParams.has('access'),status:r.status()})})
  await context.route('https://share-entry.example/**',route=>route.fulfill({contentType:'text/html',body:'<a id="demo" href="'+authUrl+'">Open demo</a>'}))
  await page.goto('https://share-entry.example/')
  await page.locator('#demo').click()
  await page.waitForLoadState('domcontentloaded')
  report.crossSiteNavigation=responses
  report.crossSiteDenied=(await page.locator('body').innerText()).includes('请从提供给你的完整演示链接进入')
  report.demoVisible=await page.locator('.demo-banner').count()===1
  const cookies=await context.cookies(url)
  report.storedCookie=cookies.filter(c=>c.name==='pairly_access').map(c=>({name:c.name,sameSite:c.sameSite,httpOnly:c.httpOnly,secure:c.secure}))
  await page.reload()
  report.demoVisibleAfterReload=await page.locator('.demo-banner').count()===1
  fs.writeFileSync('docs/share-access-diagnosis.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report))
 }finally{await browser.close()}
}
