// Média de 180 amostras com o avião nivelado, frente -Y.
const reference=[.00756,.237123,.97145]

export function trimController(neutral){
  if(!Array.isArray(neutral)||neutral.length!==3||!neutral.every(Number.isFinite)||neutral[2]<.85)
    neutral=reference
  const [x,y,z]=neutral
  const roll=Math.atan2(y,z),pitch=Math.atan2(x,Math.hypot(y,z))
  const cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch)
  // Mesma zona morta (5°) e comando pleno (35°) da ESP.
  const command=a=>Math.sign(a)*Math.min(1,Math.max(0,(Math.abs(a)*180/Math.PI-5)/30))
  return sample=>{
    if(sample.length!==5)return sample
    const [,,f,l,u]=sample
    // Rotacionar a vertical antes de calcular os comandos preserva inversões e giros.
    const level=l*sr+u*cr
    const left=l*cr-u*sr, front=f*cp-level*sp, up=f*sp+level*cp
    return [command(Math.atan2(left,up)),command(Math.atan2(front,Math.hypot(left,up))),front,left,up]
  }
}

export function measureNeutral(samples){
  if(samples.length<40)return null
  const mean=[2,3,4].map(i=>samples.reduce((sum,s)=>sum+s[i],0)/samples.length)
  if(mean[2]<.85||samples.some(s=>Math.hypot(s[2]-mean[0],s[3]-mean[1],s[4]-mean[2])>.025))return null
  return mean
}

export async function listen(onSample,onDisconnect) {
  for(;;){
    const abort=new AbortController()
    const offline=()=>abort.abort()
    window.addEventListener('offline',offline)
    let timer=setTimeout(()=>abort.abort(),10000)
    try{
      const response=await fetch('http://aviao-dcomp.local/flight',{
        signal:abort.signal, targetAddressSpace:'local', cache:'no-store', credentials:'omit',redirect:'error'
      })
      if(!response.ok)throw Error('Controle ocupado ou calibrando')
      const reader=response.body.pipeThrough(new TextDecoderStream()).getReader()
      let buffer=''
      while(true){
        const {value,done}=await reader.read()
        if(done)break
        buffer+=value
        const lines=buffer.split('\n')
        buffer=lines.pop()
        if(buffer.length>128)throw Error('Linha inválida')
        if(!lines.length)continue
        const axes=JSON.parse(lines.at(-1))
        if(!Array.isArray(axes)||![2,5].includes(axes.length)||!axes.every(n=>Number.isFinite(n)&&Math.abs(n)<=1))
          throw Error('Amostra inválida')
        clearTimeout(timer)
        timer=setTimeout(()=>abort.abort(),950)
        onSample(axes)
      }
    }catch(error){
      console.debug('Avião indisponível',error.message)
    }finally{
      window.removeEventListener('offline',offline)
      clearTimeout(timer)
      abort.abort()
      onDisconnect()
    }
    await new Promise(resolve=>setTimeout(resolve,2000))
  }
}
