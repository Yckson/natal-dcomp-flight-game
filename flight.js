export const laps=3
export const routes = [
  {name:'Rota das Didáticas',level:'Fácil', radius:23, speed:33,
    points:[[-75,65,315],[-75,65,190],[-75,65,65],[-68,66,-65],[-70,74,-190],[-100,81,-310],[-210,80,-360],[-315,73,-260],[-310,65,-70],[-300,60,110],[-265,60,285],[-160,65,365]]},
  {name:'Volta da BICEN',level:'Médio',radius:20,speed:37,
    points:[[-170,65,175],[-50,65,160],[85,56,135],[190,56,55],[225,70,-70],[186,80,-175],[60,70,-220],[-60,55,-205],[-180,60,-110],[-245,65,55]]},
  {name:'Desafio DCOMP',level:'Difícil',radius:17,speed:41,
    points:[[290,80,-220],[160,80,-240],[20,60,-310],[-125,52,-390],[-240,73,-320],[-255,92,-175],[-160,75,-85],[-30,52,-60],[60,68,30],[25,85,160],[-95,68,210],[-230,50,170],[-280,65,35],[-210,75,-110],[-55,68,-150],[150,70,-20],[295,80,-55],[355,80,-155]]}
].map(r=>{
  const gates=r.points.length
  return {...r,gates,points:[r.points[0],...Array(laps).fill([...r.points.slice(1),r.points[0]]).flat()]}
})

export function start(route, index=1) {
  const [x,y,z]=route.points[index-1], [a,,b]=route.points[index]
  return {x,y,z,yaw:Math.atan2(a-x,z-b),bank:0,pitch:0,index,speed:route.speed,
    boost:0,dive:0,energy:0,roll:0,loop:0,cooldown:0,stunt:0,fov:53,cameraPitch:0}
}

export function turbo(route,index){
  return {offset:route.radius*(index%2?1:-1)*.48,radius:route.radius*.32}
}

export function maneuver(p,kind){
  if(p.cooldown>0)return false
  p.stunt=kind
  p.phase=0
  p.cooldown=3
  return true
}

// Resolve the tilted gravity vector in the plane of the physical rotation.
// Lock the dominant axis until the aircraft returns to level.
function followAngle(current,target,dt){
  const diff=target-current
  const arc=Math.atan2(Math.sin(diff),Math.cos(diff))
  const limit=8*dt
  return current+Math.max(-limit,Math.min(limit,arc*(1-Math.exp(-10*dt))))
}

export function physicalPose(p,axes,dt=1/60){
  const [turn,lift,front,left,up]=axes
  if(up===undefined)return [turn,lift]
  if(!p.axis&&up<.65){
    p.axis=Math.abs(front)>Math.abs(left)?'loop':'roll'
    p.lastAngle=0
    p.rotation=0
  }
  if(p.axis){
    const angle=Math.atan2(p.axis==='loop'?front:left,up)
    const diff=angle-p.lastAngle
    p.rotation+=Math.atan2(Math.sin(diff),Math.cos(diff))
    p.lastAngle=angle
    if(up>.94){
      if(Math.abs(p.rotation)>Math.PI*1.8){
        p.energy=Math.min(17,p.energy+12)
        p.completed=p.axis
      }
      p.axis=null
    }
  }
  // Detect revolutions on the raw sensor, but ease the aircraft toward it.
  const roll=p.axis==='loop'?0:Math.atan2(left,up)
  const pitch=p.axis==='loop'?Math.atan2(front,up):Math.asin(Math.max(-1,Math.min(1,front)))
  const neutral=angle=>angle*Math.min(1,Math.abs(angle)/.14)
  p.roll=followAngle(p.roll,neutral(roll),dt)
  p.loop=followAngle(p.loop,neutral(pitch),dt)
  return [p.axis==='loop'?0:turn*Math.max(0,up),0]
}

export function advance(p,route,turn,lift,dt) {
  const [x,y,z]=route.points[p.index], [a,,b]=route.points[p.index-1]
  const length=Math.hypot(x-a,z-b), nx=(x-a)/length,nz=(z-b)/length
  const before=(x-p.x)*nx+(z-p.z)*nz
  p.boost=Math.max(0,p.boost-dt)
  p.cooldown=Math.max(0,p.cooldown-dt)
  p.dive=Math.sin(p.pitch+p.loop)<-.19?p.dive+dt:0
  p.energy=Math.max(0,Math.min(17,p.energy+(p.dive>.45?15:-3)*dt))
  const target=route.speed+p.energy+(p.boost?route.speed*.74:0)
  p.speed+=(target-p.speed)*(1-Math.exp(-5*dt))
  const zoom=Math.min(1,Math.max(0,(p.speed/route.speed-1)/.74))
  p.fov+=(53+13*zoom-p.fov)*(1-Math.exp(-3.5*dt))
  const grip=p.boost?.72:1
  p.bank+=(turn-p.bank)*(1-Math.exp(-8*grip*dt))
  p.pitch+=(lift*.59-p.pitch)*(1-Math.exp(-7*grip*dt))
  // Pulling up in a bank redirects part of the lift into the turn.
  const bank=Math.min(1,Math.abs(p.bank))
  const pull=Math.max(0,Math.sin(p.pitch+p.loop))
  p.yaw+=p.bank*(1.55+2.8*pull)*grip*dt
  if(p.stunt){
    p.phase=Math.min(1,p.phase+dt/(p.stunt===2?1.35:.94))
    const angle=p.phase*2*Math.PI
    if(p.stunt===2)p.loop=angle
    else p.roll=p.stunt*angle
    if(p.phase===1){
      p.completed=p.stunt===2?'loop':'roll'
      p.roll=p.loop=p.stunt=0
      p.energy=Math.min(17,p.energy+12)
    }
  }
  const distance=p.speed*dt
  const elevation=p.pitch+p.loop-pull*bank*.78
  p.cameraPitch+=(Math.sin(elevation)*.23-p.cameraPitch)*(1-Math.exp(-6*dt))
  const forward=Math.cos(elevation)*distance
  const side=p.stunt?Math.sin(p.roll)*distance*.58:0
  p.x+=Math.sin(p.yaw)*forward+Math.cos(p.yaw)*side
  p.z+=-Math.cos(p.yaw)*forward+Math.sin(p.yaw)*side
  p.y=Math.max(14,Math.min(175,p.y+Math.sin(elevation)*distance))
  const after=(x-p.x)*nx+(z-p.z)*nz
  if((before>0 && after<=0)||(before<0 && after>=0)){
    if(Math.hypot(x-p.x,y-p.y,z-p.z)>route.radius) return 'miss'
    const {offset,radius}=turbo(route,p.index)
    if(Math.hypot(x-p.x,y+offset-p.y,z-p.z)<=radius)p.boost=2.25
    return ++p.index===route.points.length?'finish':'pass'
  }
}
