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
