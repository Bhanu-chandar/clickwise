import { chromium } from 'playwright-core'
const BASE='http://localhost:5173'
const OUT='/Users/bhanur/Documents/SummerInt/clickwise/docs/screenshots/'
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})

async function shot(name, prep) {
  const page=await browser.newPage({viewport:{width:1440,height:1300},deviceScaleFactor:2})
  await page.goto(BASE,{waitUntil:'networkidle'})
  await page.evaluate(()=>localStorage.setItem('clickwise.theme','midnight'))
  await page.reload({waitUntil:'networkidle'})
  const box=await prep(page)
  await page.screenshot({path:OUT+name, clip:box||undefined})
  console.log(' ',name)
  await page.close()
}

// Fig: the contrastive explanation — why a Low verdict is Low.
await shot('fig-why-not-demand.png', async (page)=>{
  await page.goto(`${BASE}/#/analyze`,{waitUntil:'networkidle'})
  await page.fill('#cw-message','Never share your OTP with anyone. No bank will ever ask for your UPI PIN.')
  await page.getByRole('button',{name:/Analyze message/}).first().click()
  await page.waitForTimeout(4200)
  return page.evaluate(()=>{
    const cards=[...globalThis.document.querySelectorAll('.surface')]
    const a=cards.find(c=>/OUT OF 100/i.test(c.innerText))
    const b=cards.find(c=>/not a demand|Why this/i.test(c.innerText)) || cards[cards.indexOf(a)+1]
    const f=a.getBoundingClientRect(), l=b.getBoundingClientRect()
    return {x:f.x-10,y:f.y-10,width:f.width+20,height:l.bottom-f.y+20}
  })
})

// Fig: the link-checker anatomy view.
await shot('fig-link-anatomy.png', async (page)=>{
  await page.goto(`${BASE}/#/links`,{waitUntil:'networkidle'})
  await page.fill('#cw-url','https://sbi.secure-login.verify-kyc.xyz/account/update')
  await page.getByRole('button',{name:/Check this link/}).first().click()
  await page.waitForTimeout(1500)
  return page.evaluate(()=>{
    const c=[...globalThis.document.querySelectorAll('.surface')].find(x=>/What this address is made of/i.test(x.innerText))
    const r=c.getBoundingClientRect()
    return {x:r.x-10,y:r.y-10,width:r.width+20,height:r.height+20}
  })
})
await browser.close()
