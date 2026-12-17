import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { routes,start,advance } from './flight.js'
import { names } from './pilots.js'

// Replay keyboard inputs on a fixed clock for the long first lap.
function firstLap(){
  const route=routes[0],p=start(route),frames=[]
  while(p.index<=route.gates&&frames.length<400){
    const [x,y,z]=route.points[p.index]
    const a=Math.atan2(x-p.x,p.z-z)-p.yaw
    const t=Math.atan2(Math.sin(a),Math.cos(a))-.12*p.bank
    const u=y-p.y-5*p.pitch
    const turn=Math.abs(t)>.06?Math.sign(t):0,lift=Math.abs(u)>3?Math.sign(u):0
    frames.push([turn,lift])
    for(let j=0;j<12;j++)advance(p,route,turn,lift,1/60)
  }
  assert.equal(p.index,route.gates+1)
  return frames
}

const wifi=process.argv.includes('wifi')
await mkdir('build',{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:4198,strictPort:true}})
const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:1120,height:700}})
  const errors=[]
  if(process.argv.includes('arrests'))await page.addInitScript(frames=>{
    const raf=window.requestAnimationFrame.bind(window)
    let index=0,clock=0
    document.addEventListener('click',e=>{
      if(e.target.matches('#extra button'))window.flyLap=true
    },true)
    window.requestAnimationFrame=callback=>raf(now=>{


      const replay=window.flyLap
      if(!replay){clock=now;return callback(now)}
      const count=document.querySelector('#count').textContent
      if(!count||count==='VAI!'){
        const [turn,lift]=frames[index]||[0,0]
        for(const [key,pressed] of Object.entries({ArrowLeft:turn<0,ArrowRight:turn>0,ArrowUp:lift>0,ArrowDown:lift<0})){
          dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{key}))
        }
        if(index===frames.length)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))
        index++
      }
      clock+=index>frames.length?16:200
      callback(clock)
    })
  },firstLap())
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(18000)
  if(!wifi)await page.route('http://aviao-dcomp.local/**',r=>r.abort())
  await page.goto('http://127.0.0.1:4198')
  await page.waitForSelector('#start')
  assert.ok(await page.locator('#music').evaluate(audio=>audio.paused))
  await page.screenshot({path:'build/start.png'})
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>document.querySelector('#music').currentTime>0)
  await page.waitForSelector('#number:not(:empty)')
  if(wifi)await page.waitForSelector('#play:enabled',{timeout:16000})
  else assert.ok(await page.isDisabled('#play'))
  await page.screenshot({path:'build/menu.png'})
  await page.click(wifi?'#play':'#keyboard')
  await page.fill('#extra input','Teste')
  await page.click('#confirm')
  await page.waitForTimeout(400)
  await page.screenshot({path:'build/intro.png'})
  await page.click('#confirm')
  await page.waitForTimeout(900)
  assert.equal(await page.innerText('#timer'),'0:00.00')
  await page.waitForTimeout(3600)
  await page.screenshot({path:'build/game.png'})
  console.log(await page.locator('body').innerText())
  assert.match(await page.innerText('#progress'),/ARCO 1/)
  if(wifi){
    await page.context().setOffline(true)
    await page.waitForSelector('dialog[open] #confirm:disabled',{timeout:7000})
    await page.context().setOffline(false)
    await page.waitForSelector('dialog[open] #confirm:enabled',{timeout:16000})
    await page.click('#confirm')
    console.log('Sinal recuperado')
  }
  await page.click('#pause')
  await page.click('#back')
  await page.click('#next')
  assert.equal(await page.innerText('#route'),'Volta da BICEN')
  await page.click('#prev')
  await page.click('#cup')
  const fields=page.locator('#extra input')
  for(let i=0;i<8;i++)await fields.nth(i).fill('Piloto '+(i+1))
  await page.click('#confirm')
  await page.screenshot({path:'build/cup.png'})
  await page.click('#confirm')
  const second=await page.textContent('figcaption')
  assert.ok(names.slice(0,8).includes(second))
  if(process.argv.includes('arrests')){
    for(let j=0;j<2;j++){
      await page.click('#extra button')

      await page.waitForSelector('#radio:not([hidden])',{timeout:60000})
      assert.match(await page.innerText('#progress'),/VOLTA 2/)
      await page.screenshot({path:'build/arrival.png'})
      await page.waitForFunction(()=>document.querySelector('#alert').textContent.includes('DESVIE'),null,{timeout:42000})
      if(j===0){
        await page.keyboard.press('q')
        await page.waitForSelector('#radio:not([hidden])')
        await page.screenshot({path:'build/escape.png'})
        await page.waitForSelector('#radio[hidden]',{state:'attached'})
        await page.reload()
        await page.click('#start')
        await page.click('#cup')
        await page.click('#confirm')
        await page.click('#extra button')

        await page.waitForSelector('#radio:not([hidden])',{timeout:20000})
        await page.waitForSelector('#alert:has-text("DESVIE")',{timeout:12000})
      }
      await page.waitForTimeout(1400)
      await page.screenshot({path:'build/patrol.png'})
      await page.waitForSelector('dialog[open]',{timeout:18000})
      await page.waitForTimeout(350)
      assert.equal(await page.textContent('figcaption'),'Cap. Kalil Bispo')
      await page.screenshot({path:'build/busted.png'})
      assert.equal(await page.textContent('#title'),'Preso!')
      if(j)assert.match(await page.innerText('#description'),/Empate/)
      await page.reload()
      await page.click('#start')
      await page.click('#cup')
      assert.match(await page.innerText('#description'),j?/Piloto 1/:/Piloto 2 contra o fantasma de Piloto 1/)
      await page.click('#confirm')
      assert.equal(await page.textContent('figcaption')===second,j===1)
    }
    console.log('Empate por duas prisões confirmado')
  }
  assert.deepEqual(errors,[])
}catch(error){
  const current=browser.contexts()[0].pages()[0]
  console.log(await current.locator('body').innerText())
  throw error
}finally{
  await browser.close()
  server.httpServer.close()
}
