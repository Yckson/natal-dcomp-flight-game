import {animateTitle} from './title.js'
import {icon} from './icons.js'
import {routes,laps,start,advance,physicalPose,maneuver} from './flight.js'
import {course,draw} from './world.js'
import {listen,trimController,measureNeutral} from './controller.js'
import campus from './ufs.json'

const $=id=>document.getElementById(id)
const panel=document.querySelector('dialog'), menu=document.querySelector('main')
const ctx=$('map').getContext('2d')
let route,choice=0,p,axes,mode='menu',physical=false,elapsed=0,notice='',until=0
const keys=new Set()
const recentSamples=[]
let trim=trimController(read('ufs.neutral',null))
const time=s=>Math.floor(Math.round(s*100)/6000)+':'+(Math.round(s*100)%6000/100).toFixed(2).padStart(5,'0')
import {createCup,pairing,submit,patrol,capture,replay} from './competition.js'
import {fx,track,motor,toggle,startAudio} from './sound.js'

function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
function save(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
import {names,face,pick,speech,transmission} from './pilots.js'
let portrait, countdown, maxSpeed, boosts
let cup=read('ufs.3laps.cup',null),inCup=false,name='',chase={},run=[],rival=null,ranking
const best=()=>ranking[0]?.time??Infinity
function select(n){
  choice=(n+routes.length)%routes.length
  route=routes[choice]
  ranking=read('ufs.3laps.board.'+choice,[])
  p=start(route)
  course(route)
  $('number').textContent='TRAJETO 0'+(choice+1)+' / 03'
  $('route').textContent=route.name
  $('detail').textContent=route.level+'  •  '+laps+' voltas  •  '+(isFinite(best())?'Melhor '+time(best()):Math.round(route.speed*3.6)+' km/h')
  radar()
}
const backdrop=document.createElement('canvas')
backdrop.width=400
backdrop.height=300
let cachedRoute
function radar(ghost){
  ctx.clearRect(0,0,400,300)
  ctx.save()
  const xs=route.points.map(v=>v[0]),zs=route.points.map(v=>v[2])
  const scale=Math.min(328/(Math.max(...xs)-Math.min(...xs)),236/(Math.max(...zs)-Math.min(...zs)))
  ctx.translate(200,150)
  ctx.scale(scale,scale)
  ctx.translate(-(Math.max(...xs)+Math.min(...xs))/2,-(Math.max(...zs)+Math.min(...zs))/2)
  if(cachedRoute!==route){
    ctx.save()
    ctx.resetTransform()
    ctx.fillStyle='#081332'
    ctx.fillRect(0,0,400,300)
    ctx.fillStyle='#152858'
    for(let i=0;i<400;i+=25){
      ctx.fillRect(i,0,2,300)
      ctx.fillRect(0,i,400,2)
    }
    ctx.restore()
    ctx.lineWidth=4
    ctx.strokeStyle='#316499'
    for(const line of campus.road){
      ctx.beginPath()
      line.forEach(([x,z])=>ctx.lineTo(x,z))
      ctx.stroke()
    }
    ctx.fillStyle='#224373'
    for(const line of campus.roof){
      ctx.beginPath()
      line.forEach(([x,z])=>ctx.lineTo(x,z))
      ctx.fill()
    }
    ctx.strokeStyle='#050823'
    ctx.lineWidth=12/scale
    ctx.beginPath()
    route.points.forEach(([x,,z])=>ctx.lineTo(x,z))
    ctx.stroke()
    ctx.strokeStyle='#ffb026'
    ctx.lineWidth=6/scale
    ctx.stroke()
    const cache=backdrop.getContext('2d')
    cache.clearRect(0,0,400,300)
    cache.drawImage(ctx.canvas,0,0)
    cachedRoute=route
  }else{
    ctx.save()
    ctx.resetTransform()
    ctx.drawImage(backdrop,0,0)
    ctx.restore()
  }
  route.points.slice(0,route.gates+1).forEach(([x,,z],i)=>{
    const active=i===(p.index-1)%route.gates+1
    const r=(active?12:7)/scale
    ctx.fillStyle='#080929'
    ctx.fillRect(x-r,z-r,r*2,r*2)
    ctx.fillStyle=active?'#56ffff':i<=(p.index-1)%route.gates?'#32de96':'#fffba1'
    ctx.fillRect(x-r*.7,z-r*.7,r*1.4,r*1.4)
  })
  if(ghost){
    ctx.fillStyle='#62ffe3'
    ctx.beginPath()
    ctx.arc(ghost.x,ghost.z,9/scale,0,Math.PI*2)
    ctx.fill()
  }
  ctx.translate(p.x,p.z)
  ctx.rotate(p.yaw)
  ctx.scale(1/scale,1/scale)
  ctx.fillStyle='white'
  const marker=new Path2D('M0 -22 L5 -10 L5 -5 L19 4 L19 9 L5 5 L4 14 L9 18 L-9 18 L-4 14 L-5 5 L-19 9 L-19 4 L-5 -5 L-5 -10 Z')
  ctx.strokeStyle='#e63640'
  ctx.lineWidth=6
  ctx.stroke(marker)
  ctx.fill(marker)
  ctx.restore()
}
function status(){
  if($('confirm').dataset.needsPlane)$('confirm').disabled=!axes
  $('axes').hidden=!axes
  $('connection').classList.toggle('online',!!axes)
  $('connection').lastElementChild.textContent=axes?'Avião conectado':'Buscando avião'
  $('play').disabled=!axes
  $('play').lastElementChild.textContent=axes?'Iniciar voo':'Aguardando avião'
  if(!axes&&physical&&mode==='flight')pause()
  if(mode==='pause'&&physical){
    $('confirm').disabled=!axes
    $('title').textContent=axes?'Voo pausado':'Sinal perdido'
    $('description').textContent=axes?'Nivele o avião antes de continuar.':'Aguardando o avião voltar à rede Wi-Fi.'
  }
}
function modal(label,title,description,button,action){
  panel.className=''
  $('extra').replaceChildren()
  $('back').hidden=false
  delete $('confirm').dataset.needsPlane
  $('label').textContent=label
  $('title').textContent=title
  $('description').textContent=description
  $('confirm').lastElementChild.textContent=button
  $('confirm').disabled=false
  $('confirm').onclick=()=>{panel.close();action()}
  panel.showModal()
}
function message(text,seconds){
  notice=text
  until=elapsed+seconds
}


function element(tag,text,parent=$('extra')){
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
}
function input(parent,placeholder){
  const field=element('input','',parent)
  field.placeholder=placeholder
  field.setAttribute('aria-label',placeholder)
  field.maxLength=18
  field.autocomplete='off'
  return field
}
function listRow(text,active=false){
  const row=element('div',text)
  row.className='line'+(active?' active':'')
  return row
}
function card(id,caption,end=false){
  panel.className='arcade'+(id===8?' arrest':'')
  const box=element('div','')
  box.className='quote'
  const fig=element('figure','',box)
  fig.append(face(id))
  element('figcaption',names[id],fig)
  if(caption!==names[id])element('span',caption,fig)
  element('blockquote','“'+speech(id,end)+'”',box)
}
function challenge(hardware){
  const roster=names.slice(0,8).map((_,i)=>i)
  portrait=pick(roster)
  const id=pick(roster.filter(i=>i!==portrait))
  modal(route.name+' • 3 voltas','Na frequência',name+'  ×  '+names[id],'Iniciar corrida',()=>fly(hardware))
  card(id,names[id])
  if(hardware){
    $('confirm').dataset.needsPlane='yes'
    $('confirm').disabled=!axes
  }
}
function registration(hardware){
  inCup=false
  track(0)
  modal('VOO SOLO • '+route.level,route.name,
    'Atravesse o arco azul para acelerar. Passe pelo dourado para manter o controle.',
    'Continuar',()=>{})
  const field=input($('extra'),'Nome do piloto')
  field.value=name
  field.select()
  $('confirm').onclick=()=>{
    name=field.value.trim()
    if(!name){field.focus();return}
    if(hardware&&!axes){$('description').textContent='Aguardando a reconexão do avião.';return}
    panel.close()
    challenge(hardware)
  }
}
function leaderboard(){
  modal('MELHORES TEMPOS',route.name,ranking.length?'Dez melhores voos neste navegador.':'Complete um voo para abrir o placar.','Fechar',home)
  $('back').hidden=true
  ranking.forEach((r,i)=>listRow((i+1)+'. '+r.name+'  ·  '+names[r.portrait]+'  ·  '+time(r.time)+(i===0?'  Fantasma':''),i===0).prepend(face(r.portrait)))
  const history=read('ufs.3laps.history.'+choice,[])
  if(history.length)element('small','ÚLTIMAS CORRIDAS')
  for(const r of history)listRow(r.name+' • '+(r.busted?'Preso • derrota':time(r.time))+(r.cup?' • Copa':''))
}
function enrollment(){
  modal('CAMPEONATO • '+route.name,'Oito pilotos','Cada linha forma um duelo. Os dois pilotos voam o mesmo trajeto, um de cada vez.','Montar chaves',()=>{})
  const fields=[]
  for(let i=1;i<=8;i+=2){
    const row=element('div','')
    row.className='pair'
    fields.push(input(row,'Piloto '+i),input(row,'Piloto '+(i+1)))
  }
  fields[0].focus()
  $('confirm').onclick=()=>{
    try{cup=createCup(fields.map(f=>f.value),choice)}
    catch(error){$('description').textContent=error.message;return}
    save('ufs.3laps.cup',cup)
    bracket()
  }
}
function bracket(){
  track(0)
  if(!cup)return enrollment()
  select(cup.route)
  const {stage,pilot}=pairing(cup)
  const done=cup.results.length===7
  modal(route.name,done?'Campeão • '+cup.players[14]:stage,
    done?'Campeonato encerrado.':'Próximo voo • '+pilot+(cup.first?' contra o fantasma de '+cup.first.name:''),
    done?'Novo campeonato':'Preparar voo',done?enrollment:readyCup)
  for(let i=0;i<7;i++){
    if([0,4,6].includes(i))element('small',i===0?'QUARTAS':i===4?'SEMIFINAIS':'FINAL')
    const result=cup.results[i],active=i===cup.results.length
    const pair=[0,1].map(j=>{
      const seconds=result?.times[j]??(active&&j===0?cup.first?.time:null)
      const player=cup.players[2*i+j]||'—'
      const arrested=result?.busted===j||(active&&j===0&&cup.first?.busted)
      return (player===result?.winner?'Venceu • ':'')+player+(arrested?' (Preso)':seconds?' '+time(seconds):'')
    })
    listRow(pair.join('  ×  '),active)
  }
  if(!done)element('button','Recomeçar campeonato').onclick=enrollment
}
function readyCup(){
  inCup=true
  const {pair,pilot}=pairing(cup)
  name=pilot
  const assigned=player=>cup.portraits?.[cup.players.indexOf(player)]??cup.players.indexOf(player)
  portrait=assigned(name)
  const other=pair[cup.first?0:1]
  modal(pairing(cup).stage,name,route.name+' • '+(cup.first?.busted?'Adversário preso. Complete para vencer. Se for preso, os dois repetem.':cup.first?'Tempo a bater '+time(cup.first.time):'Primeiro voo do duelo'),
    'Voar com avião',()=>fly(true))
  $('confirm').disabled=!axes
  $('confirm').dataset.needsPlane='yes'
  card(assigned(other),other)
  element('button','Jogar com teclado').onclick=()=>{panel.close();fly(false)}
}

function fly(hardware){
  physical=hardware
  mode='flight'
  p=start(route)
  p.physical=hardware&&axes.length===5
  run=[]
  capture(run,p,0)
  chase={}
  $('radio').hidden=true
  rival=inCup?cup.first:ranking[0]
  keys.clear()
  elapsed=0
  countdown=3
  maxSpeed=boosts=0
  $('plan').append($('map'))
  document.querySelector('aside').hidden=true
  $('count').textContent='3'
  $('alert').textContent=''
  $('timer').textContent=time(0)
  $('hint').lastElementChild.textContent='Prepare-se'
  $('hint').querySelector('svg')?.remove()
  $('hint').dataset.symbol=''
  $('pilot').textContent=name
  $('speed').textContent='0'
  $('power').textContent=''
  $('progress').textContent='VOLTA 1 / 3'
  $('stats').textContent='ALT '+p.y+' m'
  fx('tick')
  menu.hidden=true
  $('hud').hidden=false
  $('touch').hidden=physical
  document.body.classList.add('flying')
  track(inCup?4:choice+1)
  motor(0)
  message(physical?'Azul • turbo':'Q / E • rolar   /   Espaço • looping',2)
}
function pause(){
  if(mode!=='flight')return
  mode='pause'
  keys.clear()
  motor(0)
  modal(route.name,'Voo pausado','Seu tempo está parado.','Continuar',()=>mode='flight')
  status()
}
function home(){
  panel.close()
  mode='menu'
  motor(0)
  track(0)
  menu.hidden=false
  $('hud').hidden=true
  const aside=document.querySelector('aside')
  aside.append($('map'))
  aside.hidden=false
  document.body.classList.remove('flying','hit')
  select(choice)
}
function finish(busted){
  mode='done'
  motor(0)
  track(busted?6:5)
  const result={name,portrait,time:Math.round(elapsed*100)/100,track:run,physical:p.physical}
  let title='Preso!',description=name+(inCup?' • Voo encerrado pela patrulha.':' • Derrota automática. A patrulha derrubou seu avião.')
  const historyKey='ufs.3laps.history.'+choice
  if(!save(historyKey,[{name,busted,time:result.time,cup:inCup},...read(historyKey,[])].slice(0,10)))
    description+=' • Histórico indisponível.'
  if(!busted){
    title='Trajeto concluído!'
    description=name+' • '+time(result.time)
    if(result.time<best())description+=' • Novo recorde!'
    ranking=[...ranking,result].sort((a,b)=>a.time-b.time).slice(0,10)
      .map((r,i)=>i===0?r:{name:r.name,time:r.time,portrait:r.portrait})
    if(!save('ufs.3laps.board.'+choice,ranking))description+=' • Placar não salvo. Verifique o armazenamento.'
  }
  if(inCup){
    const outcome=submit(cup,{...result,busted})
    description+='\n'+(outcome||'Voo registrado • vez de '+pairing(cup).pilot)
    if(!save('ufs.3laps.cup',cup))description+=' • Chaves disponíveis só nesta sessão.'
  }
  modal(route.name,title,description,inCup?'Ver chaves':'Novo voo',()=>{
    home()
    if(inCup)bracket()
    else registration(physical&&!!axes)
  })
  card(busted?8:portrait,busted?names[8]:name,true)
  element('div',time(result.time)+'  •  '+(p.index-1)+(p.index===2?' arco':' arcos')+'  •  '+boosts+(boosts===1?' turbo':' turbos')+'  •  '+Math.round(maxSpeed*3.6)+' km/h máx.').className='totals'
}


function transmit(event){
  $('radio').querySelector('p').textContent=transmission(event)
  $('radio').hidden=false
  chase.radioUntil=elapsed+2.9
}

function step(dt){
  if(countdown>0){
    const previous=Math.ceil(countdown)
    countdown=Math.max(0,countdown-dt)
    if(Math.ceil(countdown)!==previous){
      $('count').textContent=countdown?Math.ceil(countdown):'VAI!'
      fx(countdown?'tick':'go')
    }
    return
  }
  elapsed+=dt
  if(elapsed>.55)$('count').textContent=''
  const key=k=>Number(keys.has(k))
  const [turn,lift]=physical?physicalPose(p,axes,dt):[key('ArrowRight')-key('ArrowLeft'),key('ArrowUp')-key('ArrowDown')]
  const event=advance(p,route,turn,lift,dt)
  maxSpeed=Math.max(maxSpeed,p.speed)
  capture(run,p,elapsed)
  motor(p.speed)
  if(event==='finish')return finish(false)
  const police=patrol(chase,p,route,dt)
  if(p.completed){
    message((p.completed==='loop'?'Looping':'Rolamento')+' • + velocidade',1.2)
    fx('stunt')
    p.completed=null
  }
  if(event==='miss'){
    fx('miss')
    message('Arco perdido • dê a volta',1)
  }
  if(event==='pass'){
    if(p.boost===2.25)boosts++
    fx(p.boost===2.25?'boost':'pass')
    message(p.boost===2.25?'TURBO':'Arco '+(p.index-1)+' OK',.8)
    if((p.index-1)%route.gates===0)message('Volta '+(1+(p.index-1)/route.gates)+' de '+laps,1.5)
  }
  if(police)fx(police)
  if(police==='alarm'||police==='escape')transmit(police)
  if(elapsed>=chase.radioUntil)$('radio').hidden=true
  if(police==='escape')message('Despistou a patrulha!',1)
  document.body.classList.toggle('hit',!!chase.flash)
  $('alert').textContent=chase.active?'CAP. KALIL BISPO  •  '+(2-chase.hits)+'/2'+(chase.lock?'\nDESVIE! '+chase.fire.toFixed(1)+' s\n'+(physical?'Complete um giro ou looping':'Q / E ou espaço'):''):''
  if(police==='busted'){
    mode='crash'
    motor(0)
    chase.destroyed=performance.now()
    return
  }
  const [x,y,z]=route.points[p.index]
  const delta=Math.atan2(x-p.x,p.z-z)-p.yaw
  const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
  const direction=Math.abs(angle)<.09?'':angle>0?'Direita':'Esquerda'
  const vertical=Math.abs(y-p.y)<route.radius*.42?'':y>p.y?' Suba':' Desça'
  const hint=$('hint')
  const symbol=elapsed<until?(notice==='TURBO'?'boost':''):direction?(angle>0?'right':'left'):vertical?(y>p.y?'up':'down'):'target'
  if(hint.dataset.symbol!==symbol){
    hint.dataset.symbol=symbol
    hint.replaceChildren(...(symbol?[icon(symbol)]:[]),document.createElement('span'))
  }
  hint.lastElementChild.textContent=elapsed<until?notice:(direction+vertical).trim()+'  '+Math.round(Math.hypot(x-p.x,z-p.z))+' m'
  $('timer').textContent=time(elapsed)
  $('progress').textContent='VOLTA '+Math.ceil(p.index/route.gates)+' / '+laps+' • ARCO '+(1+(p.index-1)%route.gates)+' / '+route.gates
  $('pilot').textContent=name+(rival?'\n'+rival.name+' '+(rival.busted?'Preso':time(rival.time)):'')
  $('stats').textContent='ALT '+Math.round(p.y)+' m'
  $('speed').textContent=Math.round(p.speed*3.6)
  $('power').textContent=p.boost?'Turbo '+p.boost.toFixed(1)+' s':p.dive>.45?'Pique':''
}

$('prev').onclick=()=>select(choice-1)
$('next').onclick=()=>select(choice+1)
$('keyboard').onclick=()=>registration(false)
$('play').onclick=()=>registration(true)
$('pause').onclick=pause
$('back').onclick=home
$('cup').onclick=bracket
$('scores').onclick=leaderboard

$('help').onclick=()=>modal('ESC • PAUSAR','Como voar',
  'Atravesse o dourado ou mire no azul para acelerar. Se errar, dê a volta e cruze o mesmo arco. Mergulhe por meio segundo para ganhar velocidade.\n\nNo avião, gire uma volta completa pelo eixo do nariz ou faça um looping vertical. No teclado, use as setas, Q/E para rolar e espaço para looping.\n\nA patrulha só entra a partir da segunda volta. Quando surgir DESVIE, complete um rolamento ou looping em três segundos. Dois acertos encerram a tentativa.',
  'Entendi',home)
$('connection').onclick=()=>{
  if(mode!=='menu')return pause()
  if(axes?.length===5){
    modal('CONTROLE WI-FI','Avião conectado',
      'Para ajustar o voo reto, mantenha o avião nivelado e imóvel por dois segundos. Depois pressione Centralizar. O ajuste vale apenas neste navegador.',
      'Centralizar',()=>{})
    $('confirm').onclick=()=>{
      const neutral=measureNeutral(recentSamples)
      if(!neutral){
        $('description').textContent=axes?'Mantenha o avião nivelado e imóvel por dois segundos e tente novamente.':'Reconecte o avião para centralizar.'
        return
      }
      trim=trimController(neutral)
      const saved=save('ufs.neutral',neutral)
      panel.close()
      modal('CONTROLE WI-FI','Avião centralizado',saved?'Ajuste salvo neste navegador.':'Ajuste válido até recarregar a página.','Entendi',()=>{})
    }
    return
  }
  modal('CONTROLE WI-FI',axes?'Avião conectado':'Conectar o avião',
    'Ligue a ESP e deixe o avião nivelado. Use a mesma rede Wi-Fi no computador e permita acesso à rede local no Chrome.\n\nO jogo procura aviao-dcomp.local automaticamente. Feche outras abas do jogo se o controle estiver ocupado.',
    'Entendi',()=>{})
}
panel.oncancel=e=>{e.preventDefault();if(mode==='menu')panel.close();else if(!$('confirm').disabled)$('confirm').click()}
window.addEventListener('keydown',e=>{
  if(document.body.classList.contains('splash')){
    if(e.key==='Enter'||e.code==='Space'){
      e.preventDefault()
      enterMenu()
    }
    return
  }
  if(e.code==='KeyM'&&!e.repeat&&e.target.tagName!=='INPUT'){toggle();return}
  if(panel.open){
    if(e.key==='Enter'&&e.target.tagName==='INPUT')$('confirm').click()
    return
  }
  if(e.key==='Escape')return pause()
  if(mode!=='flight'||physical||countdown>0)return
  if(e.key.startsWith('Arrow')){keys.add(e.key);e.preventDefault()}
  const stunt={KeyQ:-1,KeyE:1,Space:2}[e.code]
  if(stunt){e.preventDefault();if(!e.repeat)maneuver(p,stunt)}
})
window.addEventListener('keyup',e=>keys.delete(e.key))
window.addEventListener('blur',()=>{keys.clear();pause()})
for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)}
  b.onlostpointercapture=()=>keys.delete(b.dataset.key)
}
function enterMenu(){
  window.removeEventListener('click',enterMenu)
  startAudio()
  document.body.classList.remove('splash')
}
window.addEventListener('click',enterMenu)
status()
select(0)
listen(sample=>{
  const first=!axes
  if(sample.length===5&&mode==='menu'){
    recentSamples.push(sample)
    if(recentSamples.length>50)recentSamples.shift()
  }else recentSamples.length=0
  axes=trim(sample)
  if(first)status()
  if(mode==='menu'){
    const [turn,lift]=axes
    const axis=(value,negative,positive)=>value===0?'Neutro':(value<0?negative:positive)+' '+Math.round(100*Math.abs(value))+'%'
    $('axes').textContent=axes[4]<0?'Voo invertido':axis(turn,'Esquerda','Direita')+'  •  '+axis(lift,'Descer','Subir')
  }
},()=>{recentSamples.length=0;axes=null;status()})
let last=performance.now()
function frame(now){
  if(mode==='menu'&&!panel.open)animateTitle(now)
  let dt=Math.min((now-last)/1000,.25)
  last=now
  while(mode==='flight'&&dt>0){
    const tick=Math.min(dt,1/60)
    step(tick)
    dt-=tick
  }
  if(mode==='crash'){
    const t=Math.max(.001,(now-chase.destroyed)/1000)
    draw(p,false,elapsed,null,chase,t)
    if(t>.75)finish(true)
  }
  if(mode==='flight'){
    const pose=rival?replay(rival.track,elapsed):null
    if(pose)pose.physical=rival.physical
    radar(pose)
    draw(p,false,now/1000,pose,chase)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
