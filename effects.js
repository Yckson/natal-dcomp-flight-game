import * as T from 'three'

const mirrors=[...document.querySelectorAll('.mirror')].map(c=>c.getContext('2d'))
const rear=new T.PerspectiveCamera(46,2.5,.5,1250)
let last=-1
export function rearView(renderer,scene,plane,p,time){
  if(time-last<.075)return
  last=time
  const ratio=renderer.getPixelRatio()
  const w=320/ratio,h=128/ratio
  plane.visible=false
  renderer.setScissorTest(true)
  renderer.setViewport(0,0,w,h)
  renderer.setScissor(0,0,w,h)
  for(const [i,ctx] of mirrors.entries()){
    const side=i?1:-1
    rear.position.set(p.x,p.y+1,p.z)
    rear.rotation.set(-.065,Math.PI-p.yaw+side*.65,0,'YXZ')
    renderer.render(scene,rear)
    ctx.clearRect(0,0,320,128)
    ctx.drawImage(renderer.domElement,0,renderer.domElement.height-128,320,128,0,0,320,128)
  }
  renderer.setScissorTest(false)
  renderer.setViewport(0,0,innerWidth,innerHeight)
  plane.visible=true
}

export function effects(scene){
  const missile=new T.Group()
  scene.add(missile)
  function tube(r1,r2,len,z,color){
    const mesh=new T.Mesh(new T.CylinderGeometry(r1,r2,len,10),new T.MeshBasicMaterial({color}))
    mesh.rotation.x=-Math.PI/2
    mesh.position.z=z
    missile.add(mesh)
  }
  tube(.32,.32,2,0,0xfff5cb)
  tube(0,.34,1,-1.5,0xff2316)
  tube(.4,.4,.45,.88,0x262433)
  tube(.48,0,4,3,0xff5715)
  tube(.5,0,2.3,2,0xffe644)
  const smoke=Array.from({length:20},(_,i)=>{
    const puff=new T.Mesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({color:0xffead1,transparent:true,opacity:.65*(1-i/20),depthWrite:false}))
    scene.add(puff)
    return puff
  })
  const trails=[-1,1].map(side=>{
    const line=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:22},()=>new T.Vector3())),new T.LineBasicMaterial({color:0xffffff,transparent:true}))
    line.frustumCulled=false
    scene.add(line)
    return {side,line,points:[]}
  })
  const wind=document.getElementById('wind').getContext('2d')
  return function update(p,plane,police,time,menu){
    const m=police?.missile
    missile.visible=!!m
    if(m){
      missile.position.copy(m)
      const v=m.velocity
      const yaw=v?Math.atan2(v.x,-v.z):m.yaw??p.yaw
      const pitch=v?Math.atan2(v.y,Math.hypot(v.x,v.z)):m.pitch??0
      missile.rotation.set(pitch,-yaw,0,'YXZ')
    }
    for(let i=smoke.length-1;i>=0;i--){
      const puff=smoke[i]
      puff.visible=!!m
      if(m){
        puff.position.copy(i&&smoke[i-1].visible?smoke[i-1].position:m)
        puff.scale.setScalar(.22+i*.064)
      }
    }
    const speed=menu?0:Math.max(0,Math.min(1,(p.speed-35)/24))
    for(const {line,points,side} of trails){
      line.visible=speed>.06
      if(!line.visible){points.length=0;continue}
      points.unshift(plane.localToWorld(new T.Vector3(5.85*side,.19,.1)))
      points.length=Math.min(points.length,22)
      const a=line.geometry.attributes.position
      points.forEach((v,i)=>a.setXYZ(i,v.x,v.y,v.z))
      line.geometry.setDrawRange(0,points.length)
      a.needsUpdate=true
      line.material.opacity=speed*.8
    }
    const w=innerWidth,h=innerHeight
    if(wind.canvas.width!==w||wind.canvas.height!==h){
      wind.canvas.width=w;wind.canvas.height=h
    }
    wind.clearRect(0,0,w,h)
    if(!speed)return
    wind.save()
    wind.translate(w*.5,h*.46)
    wind.strokeStyle='white'
    for(let i=0;i<85*speed;i++){
      const a=i*2.4,r=.26+(time*(.47+speed*.6)+i*.617)% .52
      const x=Math.sin(a)*w,y=Math.cos(a)*h
      wind.globalAlpha=Math.min(.7,(r-.26)*speed)
      wind.beginPath()
      wind.moveTo(x*r,y*r)
      wind.lineTo(x*(r+.09*speed),y*(r+.09*speed))
      wind.stroke()
    }
    wind.restore()
  }
}
