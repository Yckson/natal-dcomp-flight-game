import {zzfx,ZZFX} from 'zzfx'

const tracks=Object.values(import.meta.glob('./ost/*.mp3',{eager:true,query:'?url',import:'default'}))
const music=document.getElementById('music')
music.src=tracks[0]
music.loop=true
music.volume=.38
let current=0,muted=false,engine,gain
export function startAudio(){
  ZZFX.audioContext.resume()
  track(0)
}
export function track(index){
  if(current!==index){
    current=index
    music.src=tracks[index]
    music.loop=index<5
  }
  if(!muted)music.play().catch(()=>{})
}
export function toggle(){
  muted=!muted
  if(muted)music.pause()
  else track(Math.max(0,current))
  if(gain)gain.gain.value=0
  return muted
}
export function motor(speed){
  if(!engine&&speed){
    const ctx=ZZFX.audioContext
    ctx.resume()
    engine=ctx.createOscillator()
    gain=ctx.createGain()
    engine.type='triangle'
    engine.connect(gain).connect(ctx.destination)
    engine.start()
  }
  if(engine){
    engine.frequency.value=48+speed*1.35
    gain.gain.value=speed&&!muted?.052:0
  }
}
const sounds={tick:[.4,0,510,.01,.06,.08],go:[.55,0,1030,.01,.19,.2],
  pass:[.55,0,690,.01,.05,.14,0,1,0,0,340,.06],
  boost:[.6,0,145,.04,.18,.3,3,1,3],
  stunt:[.46,0,350,.01,.1,.25,0,1,1,0,300,.09],
  miss:[.45,0,235,.01,.1,.22,1,1,-.8],
  alarm:[.5,0,550,.02,.32,.28,0,1,1,0,-360,.2,.24],
  lock:[.55,0,970,.01,.06,.05,2],
  hit:[.88,.1,92,.01,.13,.38,4,1,-.3,,,,,1],
  busted:[1,.1,65,.01,.4,.65,4,1,-.3,,,,,1],
  escape:[.4,0,400,.01,.08,.15,0,1,2]
}
export function fx(name){
  if(!muted&&sounds[name])zzfx(...sounds[name])
}
