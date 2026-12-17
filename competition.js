export function createCup(names,route){
  const players=names.map(name=>name.trim())
  if(players.length!==8||players.some(name=>!name)||new Set(players.map(name=>name.toLowerCase())).size!==8)
    throw Error('Preencha os oito nomes sem repetir.')
  const portraits=players.map((_,i)=>i)
  for(let i=7;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[portraits[i],portraits[j]]=[portraits[j],portraits[i]]
  }
  return {route,players,portraits,results:[],first:null}
}

export function pairing(cup){
  const index=cup.results.length
  const pair=cup.players.slice(index*2,index*2+2)
  return {pair,pilot:pair[cup.first?1:0],stage:index<4?'Quartas de final':index<6?'Semifinal':index===6?'Final':'Campeão'}
}

export function submit(cup,run){
  if(!cup.first){cup.first=run;return}
  const {pair}=pairing(cup)
  const times=[cup.first,run].map(r=>r.busted?null:r.time)
  cup.first=null
  if(times[0]===times[1])return times[0]===null?'Empate • ambos presos. Repitam o duelo.':'Empate • repitam o duelo'
  const winner=pair[Number((times[1]??Infinity)<(times[0]??Infinity))]
  cup.results.push({times,winner,busted:times.indexOf(null)})
  cup.players.push(winner)
  return winner+' venceu o duelo'
}

const fields=['x','y','z','yaw','bank','pitch','roll','loop']
export function capture(track,p,t){
  if(track.length&&t-track.at(-1)[0]<.06)return
  track.push([+t.toFixed(3),...fields.map(k=>+p[k].toFixed(3))])
}

export function replay(track,t){
  if(!track?.length||t>track.at(-1)[0])return null
  let lo=0,hi=track.length-1
  while(hi-lo>1){
    const mid=(hi+lo)>>1
    if(track[mid][0]<t)lo=mid
    else hi=mid
  }
  const a=track[lo],b=track[hi],ratio=(t-a[0])/(b[0]-a[0]||1)
  const pose={}
  fields.forEach((key,i)=>{
    let delta=b[i+1]-a[i+1]
    if(i>=6)delta=Math.atan2(Math.sin(delta),Math.cos(delta))
    pose[key]=a[i+1]+ratio*delta
  })
  return pose
}

const flightTime=3
const coordinates=['x','y','z']

function launch(chase,p){
  const {x,y,z}=chase
  chase.missile={x,y,z}
  chase.lock={offset:{x:x-p.x,y:y-p.y,z:z-p.z},side:chase.side}
}

// Close the initial distance continuously. After losing lock the missile
// leaves along its own flight path, independent of subsequent player turns.
function guide(chase,p,dt){
  const m=chase.missile
  if(!m)return
  if(m.velocity){
    for(const k of coordinates)m[k]+=m.velocity[k]*dt
    m.life-=dt
    if(m.life<=0)chase.missile=null
    return
  }
  const lock=chase.lock
  const remaining=Math.max(0,chase.fire/flightTime)
  const arc=Math.sin(remaining*Math.PI)
  const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw)
  const side=lock.side*arc*3
  const target={
    x:p.x+lock.offset.x*remaining+side*cos,
    y:p.y+lock.offset.y*remaining+arc*2,
    z:p.z+lock.offset.z*remaining+side*sin
  }
  const vx=(target.x-m.x)/dt,vy=(target.y-m.y)/dt,vz=(target.z-m.z)/dt
  Object.assign(m,target,{yaw:Math.atan2(vx,-vz),pitch:Math.atan2(vy,Math.hypot(vx,vz))})
  if(p.completed){
    lock.evaded=true
    m.life=1.7
    const forward=p.speed+32
    m.velocity={x:sin*forward+lock.side*cos*15,y:12,z:-cos*forward+lock.side*sin*15}
  }
}

export function patrol(chase,p,route,dt){
  if(chase.rest>0){
    chase.rest-=dt
    guide(chase,p,dt)
    if(chase.departing>0){
      chase.departing-=dt
      chase.x+=chase.exitX*dt
      chase.z+=chase.exitZ*dt
      chase.y+=dt*15
    }
    return
  }
  if(p.index<=route.gates)return
  const cos=Math.cos(p.yaw),sin=Math.sin(p.yaw)
  if(!chase.active){
    if(!p.boost&&p.speed<route.speed+7)return
    Object.assign(chase,{active:true,fire:6,hits:chase.hits||0,side:-1,
      x:p.x-20*cos-70*sin,z:p.z-20*sin+70*cos,y:p.y+10})
    return 'alarm'
  }
  const approach=1-Math.exp(-6*dt)
  chase.x+=(p.x+chase.side*13*cos-24*sin-chase.x)*approach
  chase.z+=(p.z+chase.side*13*sin+24*cos-chase.z)*approach
  chase.y+=(p.y+4-chase.y)*approach
  chase.fire-=dt
  chase.flash=Math.max(0,(chase.flash||0)-dt)
  if(chase.fire<=flightTime&&!chase.lock){
    launch(chase,p)
    return 'lock'
  }
  guide(chase,p,dt)
  if(chase.lock?.evaded){
    Object.assign(chase,{lock:null,active:false,rest:18,departing:3,
      exitX:sin*20+chase.side*cos*28,exitZ:-cos*20+chase.side*sin*28})
    return 'escape'
  }
  if(chase.fire<=0){
    chase.lock=null
    chase.missile=null
    chase.side*=-1
    chase.fire=6
    chase.flash=.24
    return ++chase.hits===2?'busted':'hit'
  }
}
