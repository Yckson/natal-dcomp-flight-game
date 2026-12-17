import test from 'node:test'
import assert from 'node:assert/strict'
import {trimController,measureNeutral} from './controller.js'
import {physicalPose,start,routes,advance} from './flight.js'

test('o intervalo medido no neutro não desvia o avião',()=>{
  const trim=trimController(),p=start(routes[0]),yaw=p.yaw
  for(const raw of [[.289,0,.0072,.2365,.9716],[.292,0,.008,.2377,.9713]]){
    const axes=trim(raw)
    assert.ok(axes[0]===0&&axes[1]===0)
    for(let i=0;i<90;i++)advance(p,routes[0],...physicalPose(p,axes),1/60)
    assert.equal(p.yaw,yaw)
    assert.ok(Math.abs(p.roll)<.0001&&Math.abs(p.loop)<.0001)
  }
})

test('centralização preserva curvas, inversão e suporte a dois canais',()=>{
  const trim=trimController()
  for(const sign of [-1,1]){
    const a=.2394+sign*20*Math.PI/180
    assert.ok(Math.abs(trim([0,0,0,Math.sin(a),Math.cos(a)])[0]-sign*.5)<.001)
  }
  assert.ok(trim([1,0,-.00756,-.237123,-.97145])[4]<-.999)
  assert.deepEqual(trim([.4,0]),[.4,0])
})

test('centralização usa amostras sem compensação e recusa movimento',()=>{
  const frames=Array(50).fill([0,0,0,0,1])
  assert.equal(measureNeutral(frames.slice(0,5)),null)
  assert.deepEqual(measureNeutral(frames),[0,0,1])
  frames[3]=[.4,0,0,.3,.954]
  assert.equal(measureNeutral(frames),null)
})
