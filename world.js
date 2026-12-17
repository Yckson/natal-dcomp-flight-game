import {effects,rearView} from './effects.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import map from './ufs.json'
import {turbo} from './flight.js'

const scene=new T.Scene(), camera=new T.PerspectiveCamera(53,1,0.2,3500)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
document.body.prepend(renderer.domElement)
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
  renderer.setSize(innerWidth,innerHeight)
}
resize()
window.addEventListener('resize',resize)
scene.fog=new T.FogExp2(0xfff2d9,.00155)
scene.add(new T.HemisphereLight(0xfffaff,0x9ac3cf,1.86))
const sun=new T.DirectionalLight(0xffecd2,2.15)
sun.position.set(-400,600,280)
scene.add(sun)

let seed=176
const random=()=> (seed=seed*16807%2147483647)/2147483647
const choose=a=>a[Math.floor(random()*a.length)]
const cube=new T.BoxGeometry(), ball=new T.SphereGeometry(1,24,16), rock=new T.DodecahedronGeometry()
function part(parent,geo,color,x,y,z,w,h,d){
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,flatShading:geo===rock}))
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,d)
  parent.add(mesh)
  return mesh
}

// Bake the stationary scenery into one vertex-coloured mesh.
const solids=[]
function bake(geo,color,x=0,y=0,z=0,w=1,h=1,d=1){
  const g=geo.index?geo.toNonIndexed():geo.clone()
  g.deleteAttribute('uv')
  g.scale(w,h,d).translate(x,y,z)
  const c=new T.Color(color), colors=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  solids.push(g)
}
const ground=document.createElement('canvas')
ground.width=ground.height=4096
const ctx=ground.getContext('2d')
ctx.translate(2048,2048)
ctx.scale(1.6,1.6)
ctx.fillStyle='#90be71'
ctx.fillRect(-1280,-1280,2560,2560)
function trace(points){
  ctx.beginPath()
  for(const [x,z] of points)ctx.lineTo(x,z)
}
function paint(points,color,width){
  trace(points)
  if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
  else {ctx.fillStyle=color;ctx.fill()}
}
for(const points of map.water)paint(points,'#52b8c4',points[0]+''===points.at(-1)+''?0:9)
for(const points of map.field){paint(points,'#57ab70');paint(points,'#d7eec6',.8)}
for(const points of map.lot)paint(points,'#909ca0')
for(const points of map.path)paint(points,'#e9d6ab',3)
for(const points of map.road)paint(points,'#dfd4b7',9)
for(const points of map.road)paint(points,'#7c8a90',6.5)
ctx.setLineDash([4,5])
for(const points of map.road)paint(points,'#ffe9aa',.4)
ctx.setLineDash([])
for(const points of map.roof){
  if(points.length<4)continue
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
  const h=choose([5,7,8,10,12])
  const prism=height=>new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false}).rotateX(-Math.PI/2)
  bake(prism(h),0xf5e8cf)
  bake(prism(.9),choose([0xd96a42,0xf8eee0,0xe57b49,0xc76241,0x779eae]),0,h)
  paint(points.map(([x,z])=>[x+h*.65,z-h*.45]),'#56795e')
  paint(points,'#ddd4c6')
}
for(let i=0;i<5600;i++){
  const x=random()*1700-850,z=random()*1600-800
  const [r,g]=ctx.getImageData(2048+x*1.6,2048+z*1.6,1,1).data
  if(r!==144||g!==190)continue
  const h=3+random()*6
  ctx.beginPath()
  ctx.ellipse(x+h*.55,z-h*.4,h*.84,h*.55,-.45,0,Math.PI*2)
  ctx.fillStyle='#578557'
  ctx.fill()
  bake(cube,0x765b3b,x,h*.3,z,1,h*.6,1)
  bake(rock,choose([0x308558,0x409748,0x81ab38,0x1e7053,0x5c9f42]),x,h*.8,z,h*.59,h*.74,h*.59)
}
const texture=new T.CanvasTexture(ground)
texture.colorSpace=T.SRGBColorSpace
texture.anisotropy=4
const land=new T.Mesh(new T.PlaneGeometry(2560,2560),new T.MeshBasicMaterial({map:texture}))
land.rotation.x=-Math.PI/2
scene.add(land)
for(let i=0;i<90;i++){
  const a=i*2.4,h=75+random()*130
  bake(rock,0x4d9086,Math.sin(a)*1210,-35,Math.cos(a)*1210,240,h,230)
}
for(let i=0;i<56;i++){
  const a=i*2.4,x=Math.sin(a)*720,z=Math.cos(a)*720,y=130+random()*210
  for(let k=-2;k<=2;k++) bake(rock,0xffffff,x+k*37,y+random()*22,z+k*18,63,16+random()*29,46)
}
scene.add(new T.Mesh(mergeGeometries(solids),new T.MeshLambertMaterial({vertexColors:true})))
solids.length=0

const plane=new T.Group()
scene.add(plane)
const red=0xef3125, white=0xfff7df, blue=0x183752, gold=0xffbd25
const piece=(...args)=>part(plane,...args)
piece(ball,red,0,0,0,.88,.88,3.65)
piece(ball,white,0,-.17,.08,.9,.61,3.65)
piece(ball,blue,0,.67,-.55,.68,.67,1.43)
piece(ball,0x397292,0,.78,-.61,.63,.61,1.32)
piece(ball,white,0,.74,-.55,.7,.65,.09)
piece(ball,gold,0,0,-3,.72,.72,.86)
piece(ball,blue,0,0,-3.65,.3,.3,.38)
const prop=piece(cube,blue,0,0,-3.79,.16,3.9,.09)
for(const side of [-1,1]){
  const wing=piece(ball,red,side*2.45,0,-.35,3.56,.2,1.13)
  wing.rotation.z=side*.055
  for(const [offset,width] of [[4.12,.48],[4.79,.19]]){
    const stripe=piece(cube,white,offset*side,.11,-.35,width,.27,offset>4.5?1.68:1.97)
    stripe.rotation.z=side*.055
  }
  piece(ball,gold,side*5.81,.19,-.35,.25,.13,.43)
  piece(ball,red,side*.91,.24,2.7,1.58,.12,.58)
  piece(cube,white,side*1.68,.25,2.7,.3,.2,.99)
}
piece(ball,red,0,.83,2.82,.15,1.17,.65).rotation.x=.36
piece(cube,white,0,1.34,3,.31,.21,1.12).rotation.x=.12

const ghost=plane.clone(),cop=plane.clone()
const debris=new T.Group()
scene.add(debris)
for(let i=0;i<32;i++){
  const spark=part(debris,rock,i%3?gold:red,0,0,0,1,1,1)
  spark.userData.velocity=new T.Vector3(Math.cos(i*2.4)*12,Math.sin(i*4.8)*9,Math.sin(i*2.4)*8)
}
scene.add(ghost,cop)
for(const mesh of ghost.children)
  mesh.material=new T.MeshBasicMaterial({color:0x78ffec,transparent:true,opacity:.27,depthWrite:false})
for(const mesh of cop.children){
  mesh.material=mesh.material.clone()
  mesh.material.color.set(mesh.material.color.getHex()===white?0xffffff:0x08162e)
}
const lights=[-1,1].map(s=>part(cop,cube,white,s*.48,1.4,0,.9,.4,.7))
const updateEffects=effects(scene)
const hoops=[]
export function course(route){
  for(const ring of hoops){scene.remove(ring);ring.children.forEach(c=>{c.geometry.dispose();c.material.dispose()})}
  hoops.length=0
  route.points.slice(1).forEach(([x,y,z],i)=>{
    const [a,,b]=route.points[i], ring=new T.Group()
    ring.position.set(x,y,z)
    ring.rotation.y=Math.atan2(x-a,z-b)
    for(const [r,width,color] of [[1,.058,0xff9d08],[.97,.018,0xfff8ac],[1.085,.009,0xffed89]]){
      const geo=new T.TorusGeometry(route.radius*r,route.radius*width,8,72)
      ring.add(new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true})))
    }
    if(i<route.points.length-2){
      const {radius,offset}=turbo(route,i+1)
      for(const [factor,color] of [[1,0x00baff],[.86,0xb3ffff]]){
        const inner=new T.Mesh(new T.TorusGeometry(radius*factor,.65,8,48),new T.MeshBasicMaterial({color,transparent:true}))
        inner.position.y=offset
        ring.add(inner)
      }
    }
    scene.add(ring)
    hoops.push(ring)
  })
}

function orient(model,p){
  model.rotation.set(p.pitch+p.loop,-p.yaw,-p.roll-(p.physical?0:p.bank*.88),'YXZ')
}

export function draw(p,menu,time,rival,police,explosion=0){
  const dir=new T.Vector3(Math.sin(p.yaw),0,-Math.cos(p.yaw))
  plane.position.set(p.x,p.y+(menu?Math.sin(time*1.8)*.28:0),p.z)
  plane.visible=!explosion
  debris.visible=!!explosion
  if(explosion){
    debris.position.copy(plane.position)
    for(const spark of debris.children){
      spark.position.copy(spark.userData.velocity).multiplyScalar(explosion)
      spark.position.y-=9*explosion**2
      spark.scale.setScalar(Math.max(.1,1.5-explosion*1.8))
    }
  }
  orient(plane,p)
  if(menu)plane.rotation.z=-.21
  ghost.visible=!!rival
  if(rival){
    ghost.position.set(rival.x,rival.y,rival.z)
    orient(ghost,rival)
  }
  cop.visible=!!police?.active||police?.departing>0

  if(cop.visible){
    cop.position.set(police.x,police.y,police.z)
    if(police.departing>0)cop.rotation.set(.35,-Math.atan2(police.exitX,-police.exitZ),-.55*police.side,'YXZ')
    else cop.rotation.set(0,-p.yaw,-p.bank*.5,'YXZ')
    lights.forEach((l,i)=>l.material.emissive.set((Math.floor(time*7)+i)%2?0xff1232:0x0066ff))

  }
  prop.rotation.z=time*37
  camera.position.set(p.x,p.y,p.z).addScaledVector(dir,menu?-20:-22)
  camera.position.y+=menu?5.5:6.6
  if(menu)camera.position.addScaledVector(new T.Vector3(-dir.z,0,dir.x),-5)
  camera.rotation.set(menu?-.18:-.205+p.cameraPitch,-p.yaw+(menu?.052:0),-p.bank*.12,'YXZ')
  const fov=p.fov
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  hoops.forEach((h,i)=>{
    h.visible=i>=p.index-1 && i<p.index+3
    h.children.forEach(c=>c.material.opacity=i===p.index-1?1:.43)
  })
  updateEffects(p,plane,police,time,menu)
  if(!menu&&!explosion)rearView(renderer,scene,plane,p,time)
  renderer.render(scene,camera)
}
