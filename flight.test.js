import test from 'node:test'
import assert from 'node:assert/strict'
import {routes,start,advance} from './flight.js'

for(const route of routes)test(route.name,()=>{
  const p=start(route)
  const clamp=v=>Math.max(-1,Math.min(1,v))
  let passes=0
  for(let i=0;i<18000;i++){
    const [x,y,z]=route.points[p.index]
    const delta=Math.atan2(x-p.x,p.z-z)-p.yaw
    const turn=clamp(2.5*Math.atan2(Math.sin(delta),Math.cos(delta)))
    const result=advance(p,route,turn,clamp((y-p.y)/16),1/60)
    assert.notEqual(result,'miss')
    if(result==='pass')passes++
    if(result==='finish')break
  }
  assert.equal(p.index,route.points.length)
  assert.equal(passes,route.points.length-2)
})
test('passar por fora do arco não pontua',()=>{
  const route=routes[0], p=start(route)
  p.z=191
  p.x+=route.radius+1
  assert.equal(advance(p,route,0,0,.1),'miss')
  assert.equal(p.index,1)
})

import {physicalPose,turbo} from './flight.js'
import {createCup,pairing,submit,capture,replay,patrol} from './competition.js'

test('cruzar por fora conserva a posição e permite retorno pelo outro lado',()=>{
  const r=routes[0],p=start(r)
  p.z=191;p.x+=30
  assert.equal(advance(p,r,0,0,.1),'miss')
  assert.equal(p.index,1)
  assert.ok(p.z<190)
  p.x=-75;p.yaw=Math.PI
  assert.equal(advance(p,r,0,0,.1),'pass')
})
test('turbo, fim do impulso e ganho em mergulho',()=>{
  const r=routes[0],p=start(r)
  p.z=191;p.y+=turbo(r,1).offset
  advance(p,r,0,0,.05)
  for(let i=0;i<40;i++)advance(p,r,0,0,.02)
  assert.ok(p.speed>r.speed*1.6)
  for(let i=0;i<100;i++)advance(p,r,0,0,.02)
  assert.equal(p.boost,0)
  for(let i=0;i<60;i++)advance(p,r,0,-1,.02)
  assert.ok(p.energy>0)
})
for(const axis of ['roll','loop'])for(const sign of [1,-1]){
  test(axis+' '+sign+' exige volta completa e respeita inversão',()=>{
    const p=start(routes[0])
    function pose(deg){
      const a=sign*deg*Math.PI/180
      const v=Math.sin(a)
      physicalPose(p,[0,0,axis==='loop'?v:0,axis==='roll'?v:0,Math.cos(a)])
    }
    for(let i=0;i<=180;i+=5)pose(i); for(let i=0;i<16;i++)pose(180)
    assert.ok(Math.abs(p[axis])>3)
    for(let i=180;i>=0;i-=5)pose(i)
    assert.equal(p.energy,0)
    for(let i=0;i<=360;i+=5)pose(i)
    assert.equal(p.completed,axis)
    assert.ok(p.energy>0)
  })
}
const pilots='ABCDEFGH'.split('')
for(const [a,b,winner] of [[true,true,null],[false,true,'A'],[true,false,'B'],[false,false,'B']]){
  test('prisões no duelo '+a+' / '+b,()=>{
    const cup=createCup(pilots,0)
    submit(cup,{time:31,busted:a,track:[1]})
    assert.equal(pairing(cup).pilot,'B')
    assert.deepEqual(cup.first.track,[1])
    submit(cup,{time:29,busted:b})
    assert.equal(cup.first,null)
    assert.equal(cup.results[0]?.winner??null,winner)
    assert.equal(pairing(cup).pilot,winner?'C':'A')
  })
}
test('empate por tempo e sete confrontos até campeão',()=>{
  const cup=createCup(pilots,1)
  submit(cup,{time:30});submit(cup,{time:30})
  assert.equal(pairing(cup).pilot,'A')
  for(let j=0;j<7;j++){submit(cup,{time:30});submit(cup,{time:31})}
  assert.equal(cup.players[14],'A')
  assert.equal(pairing(cup).stage,'Campeão')
})
test('fantasma interpola posições e termina no último ponto',()=>{
  const p=start(routes[0]),track=[]
  capture(track,p,0);p.x+=20;capture(track,p,1)
  assert.equal(replay(track,.5).x,p.x-10)
  assert.equal(replay(track,1.01),null)
})
test('patrulha espera a segunda volta mesmo com turbo',()=>{
  const c={},r=routes[0],p=start(r)
  p.boost=1
  for(p.index=1;p.index<=r.gates;p.index++)assert.equal(patrol(c,p,r,.1),undefined)
  assert.equal(patrol(c,p,r,.1),'alarm')
})
test('curva, subida e rotação incompleta não desviam nenhum dos dois tiros',()=>{
  const c={},r=routes[0],p=start(r,r.gates+1)
  p.boost=1
  const events=[]
  for(let i=0;i<800;i++){
    const event=patrol(c,p,r,1/60)
    if(event)events.push(event)
    if(event==='lock'){p.axis='roll';p.yaw+=.85;p.y+=15}
    if(event==='busted')break
  }
  assert.deepEqual(events,['alarm','lock','hit','lock','busted'])
})
test('um giro completo perde a mira sem teleporte e afasta a patrulha',()=>{
  const c={},r=routes[0],p=start(r,r.gates+1)
  p.boost=1
  for(let i=0;i<220&&!c.lock;i++)patrol(c,p,r,1/60)
  assert.ok(c.missile)
  for(let i=0;i<150;i++)patrol(c,p,r,1/60)
  const old={...c.missile}
  p.completed='loop'
  assert.equal(patrol(c,p,r,1/60),'escape')
  assert.ok(Math.hypot(old.x-c.missile.x,old.y-c.missile.y,old.z-c.missile.z)<1)
  assert.equal(c.hits,0)
  assert.equal(c.active,false)
  assert.ok(c.departing>0)
  for(let i=0;i<200;i++)patrol(c,p,r,1/60)
  assert.equal(c.missile,null)
  assert.ok(c.rest>0)
})
test('inclinação física e lente variam progressivamente',()=>{
  const r=routes[0],p=start(r)
  const up=[0,1,.8,0,.6]
  physicalPose(p,up,1/60)
  assert.ok(p.loop>0&&p.loop<.16)
  // Level off so the next gate does not re-trigger turbo.
  for(let i=0;i<45;i++)physicalPose(p,[0,0,0,0,1])
  p.boost=1
  advance(p,r,0,0,1/60)
  assert.ok(p.fov>53&&p.fov<54)
  for(let i=0;i<58;i++)advance(p,r,0,0,1/60)
  const before=p.fov
  advance(p,r,0,0,1/60)
  assert.ok(before>62&&Math.abs(before-p.fov)<1)
  for(let i=0;i<160;i++)advance(p,r,0,0,1/60)
  assert.ok(p.fov<54)
})
test('retratos únicos na chave persistem depois de recarregar',()=>{
  const cup=createCup(pilots,0)
  assert.equal(new Set(cup.portraits).size,8)
  assert.deepEqual(JSON.parse(JSON.stringify(cup)).portraits,cup.portraits)
})
test('cada circuito fecha três voltas no mesmo ponto',()=>{
  for(const route of routes){
    assert.equal(route.points.length,3*route.gates+1)
    for(let lap=1;lap<=3;lap++)assert.deepEqual(route.points[lap*route.gates],route.points[0])
  }
})
test('puxar o nariz durante a curva aumenta o giro e reduz a subida',()=>{
  const r=routes[0],level=start(r),turn=start(r),pull=start(r)
  for(let i=0;i<35;i++){
    advance(level,r,0,1,1/60)
    advance(turn,r,1,0,1/60)
    advance(pull,r,1,1,1/60)
  }
  assert.ok(pull.yaw>turn.yaw*1.4)
  assert.ok(pull.y<level.y)
})
test('míssil aproxima-se por trás antes do primeiro impacto',()=>{
  const r=routes[0],p=start(r,r.gates+1),c={}
  p.boost=1
  patrol(c,p,r,.05)
  for(let i=0;i<80&&!c.lock;i++)patrol(c,p,r,.05)
  const distance=()=>Math.hypot(c.missile.x-p.x,c.missile.z-p.z)
  patrol(c,p,r,.05)
  assert.ok(distance()>25)
  for(let i=0;i<54;i++)patrol(c,p,r,.05)
  assert.ok(distance()<8)
  assert.equal(c.hits,0)
})



import { names,speech,transmission } from './pilots.js'
test('Gilton Mal e catálogo sem repetição imediata',()=>{
  assert.equal(names[6],'Gilton Mal')
  for(let i=0;i<names.length;i++){
    for(const end of i===8?[true]:[true,false]){
      const size=i===8?6:end?i===6?5:3:i===6?8:6
      const phrases=Array.from({length:size},()=>speech(i,end))
      assert.equal(new Set(phrases).size,size)
      assert.notEqual(phrases.at(-1),speech(i,end))
    }
  }
  for(const event of ['alarm','escape']){
    assert.equal(new Set(Array.from({length:5},()=>transmission(event))).size,5)
  }
})
