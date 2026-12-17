import {effects,rearView} from './effects.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import map from './ufs.json'
import {turbo} from './flight.js'

const scene=new T.Scene(), camera=new T.PerspectiveCamera(53,1,0.2,3500)
const renderer=new T.WebGLRenderer({antialias:false,alpha:true})
document.body.prepend(renderer.domElement)
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.max(321/innerWidth,144/innerHeight,Math.min(768/innerWidth,432/innerHeight)))
  renderer.setSize(innerWidth,innerHeight)
}
resize()
window.addEventListener('resize',resize)
scene.fog=new T.FogExp2(0xffc09c,.00112)
scene.add(new T.HemisphereLight(0xfffaff,0x7465bc,1.86))
const sun=new T.DirectionalLight(0xffecd2,2.15)
sun.position.set(-400,600,280)
scene.add(sun)

let seed=176
const random=()=> (seed=seed*16807%2147483647)/2147483647
const choose=a=>a[Math.floor(random()*a.length)]
const cube=new T.BoxGeometry(), ball=new T.SphereGeometry(1,12,8), rock=new T.DodecahedronGeometry()
function part(parent,geo,color,x,y,z,w,h,d){
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,flatShading:true}))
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
ctx.fillStyle='#88c64a'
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
for(const points of map.water)paint(points,'#169ddb',points[0]+''===points.at(-1)+''?0:9)
for(const points of map.field){paint(points,'#57ab70');paint(points,'#d7eec6',.8)}
for(const points of map.lot)paint(points,'#80739b')
for(const points of map.path)paint(points,'#e9d6ab',3)
for(const points of map.road)paint(points,'#dfd4b7',9)
for(const points of map.road)paint(points,'#484565',6.5)
ctx.setLineDash([4,5])
for(const points of map.road)paint(points,'#ffe9aa',.4)
ctx.setLineDash([])
for(const points of map.roof){
  if(points.length<4)continue
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
  const h=choose([5,7,8,10,12])
  const prism=height=>new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false}).rotateX(-Math.PI/2)
  bake(prism(h),0xf5e8cf)
  bake(prism(.9),choose([0xe34929,0xffe6a3,0xf96823,0xbe3431,0x5979bd]),0,h)
  paint(points.map(([x,z])=>[x+h*.65,z-h*.45]),'#385051')
  paint(points,'#ddd4c6')
}
for(let i=0;i<5600;i++){
  const x=random()*1700-850,z=random()*1600-800
  const [r,g]=ctx.getImageData(2048+x*1.6,2048+z*1.6,1,1).data
  if(r!==136||g!==198)continue
  const h=3+random()*6
  ctx.beginPath()
  ctx.ellipse(x+h*.55,z-h*.4,h*.84,h*.55,-.45,0,Math.PI*2)
  ctx.fillStyle='#346149'
  ctx.fill()
  bake(cube,0x765b3b,x,h*.3,z,1,h*.6,1)
  bake(rock,choose([0x087151,0x269332,0x94c128,0x034e42,0x41991a]),x,h*.8,z,h*.59,h*.74,h*.59)
}
const texture=new T.CanvasTexture(ground)
texture.colorSpace=T.SRGBColorSpace
texture.magFilter=T.NearestFilter
texture.minFilter=T.NearestMipmapLinearFilter
const land=new T.Mesh(new T.PlaneGeometry(2560,2560),new T.MeshBasicMaterial({map:texture}))
land.rotation.x=-Math.PI/2
scene.add(land)
for(let i=0;i<90;i++){
  const a=i*2.4,h=135+random()*200
  bake(rock,0x534997,Math.sin(a)*1210,-35,Math.cos(a)*1210,240,h,230)
}
for(let i=0;i<56;i++){
  const a=i*2.4,x=Math.sin(a)*720,z=Math.cos(a)*720,y=130+random()*210
  for(let k=-2;k<=2;k++) bake(rock,0xffffff,x+k*37,y+random()*22,z+k*18,63,16+random()*29,46)
}
scene.add(new T.Mesh(mergeGeometries(solids),new T.MeshLambertMaterial({vertexColors:true})))
solids.length=0

const plane=new T.Group()
scene.add(plane)
const red=0xff2521, white=0xfff4cb, blue=0x121336, gold=0xffb915
const piece=(...args)=>part(plane,...args)
piece(ball,red,0,0,0,.96,.94,3.85)
piece(ball,white,0,-.16,.05,.97,.7,3.85)
piece(ball,blue,0,.71,-.61,.77,.8,1.62)
piece(ball,0x2372cf,0,.82,-.61,.73,.76,1.55)
piece(ball,0x8befff,-.2,1.21,-.54,.43,.4,1.05)
piece(ball,blue,0,.79,-.24,.8,.85,.12)
piece(ball,gold,0,0,-3,.84,.84,.91)
piece(ball,blue,0,0,-3.65,.36,.36,.45)
const prop=piece(cube,blue,0,0,-3.86,.17,4.4,.1)

// Each span has a swept leading edge, a bright upper face and a dark trailing edge.
function airfoil(side,a,b,color,tail){
  const point=(x,back)=>{
    const z=tail?2.7+x*.16:-.6+x*.105
    const chord=tail?.87-.19*x:1.68-.14*x
    return new T.Vector2(x,z+(back?chord:-chord))
  }
  const shape=new T.Shape([point(a,false),point(b,false),point(b,true),point(a,true)])
  const geo=new T.ExtrudeGeometry(shape,{depth:tail?.17:.26,bevelEnabled:false})
  geo.rotateX(Math.PI/2)
  const wing=piece(geo,color,0,tail?.48:.16,0,side,1,1)
  wing.rotation.z=side*.046
}
for(const side of [-1,1]){
  for(const [a,b,color] of [[0,3.48,red],[3.48,4.2,white],[4.2,4.55,red],[4.55,4.82,white],[4.82,5.7,red],[5.7,6,gold]]){
    airfoil(side,a,b,color,false)
  }
  for(const [a,b,color] of [[0,1.45,red],[1.45,1.91,white],[1.91,2.53,red]]){
    airfoil(side,a,b,color,true)
  }
  const edge=piece(cube,blue,side*3.2,.15,.97,5.6,.16,.095)
  edge.rotation.set(0,side*.035,side*.046)
  const trim=piece(cube,gold,side*3.16,.31,-1.48,5.72,.075,.14)
  trim.rotation.set(0,-side*.24,side*.046)
  piece(ball,blue,side*1.56,.02,-.74,.31,.32,1.51)
  piece(ball,red,side*1.56,.11,-.8,.3,.32,1.5)
  piece(ball,white,side*1.56,.12,-1.41,.31,.32,.12)
  piece(cube,blue,side*1.29,.46,3.54,2.48,.12,.09).rotation.z=side*.046
}
piece(ball,red,0,1.04,2.85,.22,1.24,.79).rotation.x=.41
piece(cube,white,0,1.63,3.08,.4,.24,1.16).rotation.x=.21
piece(cube,0x108446,0,1.13,3.7,.41,.54,.08)
piece(cube,gold,0,1.13,3.75,.26,.26,.04).rotation.z=.79
piece(ball,blue,0,1.13,3.78,.095,.095,.05)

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
    for(const [r,width,color] of [[1,.072,0xff9300],[.95,.029,0xfffc92],[1.076,.016,0x84233b],[.912,.012,0x84233b]]){
      const geo=new T.TorusGeometry(route.radius*r,route.radius*width,8,72)
      ring.add(new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true})))
    }
    for(let n=0;n<8;n++){
      const band=new T.Mesh(new T.TorusGeometry(route.radius,route.radius*.081,8,5,.096),
        new T.MeshBasicMaterial({color:0xfffdea,transparent:true}))
      band.rotation.z=n*Math.PI/4-.048
      ring.add(band)
    }
    if(i<route.points.length-2){
      const {radius,offset}=turbo(route,i+1)
      for(const [factor,color] of [[1.11,0x192778],[1,0x008fff],[.86,0x82ffff]]){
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
