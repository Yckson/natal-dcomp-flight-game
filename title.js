import skyUrl from './campus.png'
import planeUrl from './monomotor.png'

const ctx=document.querySelector('#opening canvas').getContext('2d')
const still=matchMedia('(prefers-reduced-motion: reduce)')
const sky=new Image(),plane=new Image()
const {sin,cos,PI}=Math
let last=-Infinity,clock=0

function loadArt(){
  ctx.clearRect(0,0,1672,941)
  if(still.matches)return
  sky.src=skyUrl
  plane.src=planeUrl
}
still.addEventListener('change',loadArt)
loadArt()

// Local sprite coordinates. The propeller disk is foreshortened in this view.
function propeller(t){
  ctx.save()
  ctx.translate(570,514)
  ctx.rotate(.29)
  ctx.scale(.72,1)
  ctx.rotate(t*12)
  for(let i=0;i<3;i++){
    ctx.rotate(2*PI/3)
    for(let j=4;j>=0;j--){
      ctx.save()
      ctx.rotate(-j*.086)
      ctx.globalAlpha=j?.16:.82
      ctx.fillStyle='#0c0920'
      ctx.fill(blade)
      ctx.fillStyle='#ffd364'
      ctx.fillRect(-19,-302,41,10)
      ctx.strokeStyle='#fff6e0'
      ctx.lineWidth=j?3:6
      ctx.beginPath()
      ctx.arc(0,0,314-j*7,-2.44,-1.52)
      ctx.stroke()
      ctx.restore()
    }
  }
  ctx.restore()
  // Spinner covers the blade roots.
  ctx.save()
  ctx.clip(spinner)
  ctx.drawImage(plane,0,0,1672,941)
  ctx.restore()
}
const blade=new Path2D('M-10 -32 Q-44 -222 -16 -306 Q5 -327 23 -304 Q42 -170 10 -32Z')
const spinner=new Path2D('M500 521 Q518 468 569 466 Q625 471 603 544 Q579 585 500 521Z')

function wake(x,y,width,rise,t){
  // Older parts of each wake follow the wing with a delay.
  for(let i=0;i<100;i++){
    const u=i/100
    const height=rise*u+sin(PI*u)*(28+sin(t*2-5*u)*7)
    ctx.fillStyle='rgba(255,248,255,'+((1-u)*(.8+.2*cos(t*8-30*u)))+')'
    ctx.fillRect(Math.round(x+width*u),Math.round(y-height),Math.ceil(width/100)+1,Math.ceil(11*(1-u)))
  }
}

function scenery(t){
  ctx.drawImage(sky,-8+Math.round(6*sin(.38*t)),-5+Math.round(4*cos(.48*t)),1688,951)
  for(let i=0;i<30;i++){
    ctx.fillStyle='rgba(255,255,177,'+(.45+.44*sin(t*3+i*7))+')'
    ctx.fillRect(932+(i*47)%110+Math.round(9*sin(t+i)),597+(i*11)%43,6+i%14,2)
  }
  ctx.lineWidth=6
  ctx.strokeStyle='#fff6c2'
  ctx.beginPath()
  ctx.moveTo(1350,486)
  ctx.bezierCurveTo(1696,420,1820,177,1370,320)
  ctx.stroke()
  for(const [x,y,r] of [[1626,270,40],[1525,282,94]]){
    ctx.beginPath()
    ctx.ellipse(x,y,r*.49,r,0,0,2*PI)
    ctx.lineWidth=r*.15
    ctx.strokeStyle='#ff9d16'
    ctx.stroke()
    ctx.lineWidth=r*.09
    ctx.strokeStyle='#fff036'
    ctx.stroke()
    ctx.lineWidth=r*.05
    ctx.strokeStyle='#fffbd7'
    ctx.beginPath()
    ctx.ellipse(x,y,r*.49,r,0,t*2,t*2+1.15)
    ctx.stroke()
  }
}

export function animateTitle(now){
  if(still.matches||now-last<32||!sky.naturalWidth||!plane.naturalWidth)return
  clock+=Math.min(now-last,65)
  last=now
  const t=clock/1000
  ctx.imageSmoothingEnabled=false
  scenery(t)
  ctx.save()
  ctx.translate(1078+10*sin(.87*t),365+18*sin(1.43*t)+4*sin(2.8*t))
  ctx.rotate(.025*sin(1.15*t))
  ctx.translate(-1078,-365)
  wake(575,131,535,-37,t)
  wake(1590,604,210,113,t)
  ctx.translate(514,57)
  ctx.scale(.7,.63)
  ctx.drawImage(plane,0,0,1672,941)
  propeller(t)
  ctx.restore()
}
