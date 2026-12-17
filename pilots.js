export const names=['Beatriz Trinchão','Calebe Conceição','Rodolfo Botto','Bruno Prado','Breno Piva','André Britto','Gilton Mal','Jânio Canuto','Cap. Kalil Bispo']
const lines=[
  ['Você sumiu do meu campo de visão. Aumenta a distância de renderização!','No teu retrovisor eu só apareço por um frame.','Até a tua sombra já te ultrapassou.'],
  ['Teu turbo tá no pino certo?','Quando teu firmware terminar de iniciar, eu já dei uma volta.','Se piscar mais devagar, essa asa vira LED de diagnóstico.'],
  ['Minha FPGA faz curva e acelera em paralelo. E a tua?','Troca o cristal. Esse teu clock tá uma tristeza.','Te dei uma volta de vantagem e ainda sobrou lógica.'],
  ['Quer prioridade no kernel? Entra na fila.','Teu avião tá em modo de espera desde a largada.','Até em assembly você ia gastar instrução demais nessa curva.'],
  ['Por indução, se te passei na primeira volta, passo nas outras duas.','Trouxe a prova de que dá pra me vencer?','Teu trajeto parece uma busca em largura.'],
  ['Três voltas e um veredito. Tempo limite excedido.','Já submeti minha solução. Você ainda tá lendo a questão?','A curva passou no exemplo. Quero ver nos testes secretos.'],
  ['Pedi um expresso. Pelo jeito você pediu um demorado.','Meu tanque leva café. O teu é descafeinado?','Na primeira volta eu moo o grão. Na segunda eu passo. Na terceira eu te passo.'],
  ['Teu autômato só tem um estado. Atrás de mim.','Se achar a saída desse laço, avisa a torre.','Em teoria você tem chance. Em teoria.'],
  ['Belo looping. Agora dá meia-volta e estaciona.','A torre liberou a decolagem. A perseguição foi por minha conta.','Três voltas no campus e você escolheu parar na minha vaga.']
]
export const pick=a=>a[Math.floor(Math.random()*a.length)]
const challenges=[
  ['Você chama isso de curva? Eu ainda tô vendo os polígonos.','Capricha na perspectiva. Daqui a pouco eu viro um ponto.','Ajusta a câmera. Meu avião vai sair do enquadramento.'],
  ['Tá esperando uma interrupção pra sair do lugar?','Confere o terra. Essa asa tá flutuando demais.','Teu motor tá no modo de economia de energia?'],
  ['Quando teu circuito estabilizar, eu já pousei.','Faltou um bit pra acertar o azul. Justo o mais significativo.','Tua hélice gira só na borda de subida?'],
  ['Já pedi ao kernel pra te acordar na chegada.','Essa curva aí deu acesso inválido à pista.','Economiza instrução. A curva é pra esquerda.'],
  ['A pista é finita. Tua volta ainda tá em análise.','Achei um contraexemplo pra tua estratégia. Sou eu.','Quer provar por absurdo? Tenta me passar por fora.'],
  ['Trouxe o caderno de algoritmos ou vai na força bruta?','Cada arco perdido é mais uma submissão errada.','Teu caso de teste mais difícil acabou de ligar o motor.'],
  ['Aposta um café? Quem perder lava o coador.','Enquanto você dá a volta, dá tempo de coar outro.','Esse cheiro de queimado é da tua turbina. Meu café é de torra média.','Se ouvir um apito, relaxa. É a minha cafeteira.','Passei no DCOMP só pra encher a garrafa. Ainda te alcanço.'],
  ['Tua estratégia aceita qualquer caminho, menos o certo.','Pedi três voltas. Quem foi que programou esse laço infinito?','Se a torre perguntar, teu tempo de chegada é indecidível.']
]
const finishes=[
  ['Agora sim. Essa chegada merece um quadro.','Renderiza essa última curva em câmera lenta!','Pode salvar a cena. Até a luz colaborou.'],
  ['Motor desligado. Já pode puxar o log.','Conferi a telemetria. Nem um pacote perdido.','Funcionou de primeira. Não mexe na placa.'],
  ['Fechei o tempo e ainda sobrou um ciclo.','Pode gravar essa volta na memória.','Sincroniza o relógio. Quero ver os centésimos.'],
  ['Pousei. Pode liberar a memória.','Três voltas e nenhum kernel panic.','Processo encerrado com sucesso.'],
  ['Tá demonstrado. Agora é com a banca.','Três voltas bastam pra fechar a prova.','Cheguei. A hipótese virou teorema.'],
  ['Aceito! Agora abre o placar.','Essa passou em todos os testes.','Ainda dá pra otimizar a segunda volta.'],
  ['Cheguei antes da água ferver.','Anota meu tempo no verso da comanda do café.','Agora sim. Um café forte e o replay da última curva.','Três voltas e o café ainda tá quente.','Pode desligar a turbina. A cafeteira fica ligada.'],
  ['Estado final alcançado. Pode parar o relógio.','O laço terminou. Pode respirar.','A máquina parou, como prometido.']
]
const radio={
  alarm:['Aqui é o capitão Bispo. Esse turbo tem autorização?','Te achei no radar. Vamos ver esse looping!','A primeira volta foi cortesia. Agora é comigo!','Torre, avistei o apressadinho das Didáticas.','Olha no espelho. Chegou a fiscalização!'],
  escape:['Perdi o contato. Que manobra foi essa?','Essa você levou. Vou voltar pra base.','Saiu do meu radar! Torre, encerro a perseguição.','Até o míssil ficou tonto. Tô voltando.','Bela manobra. Vou dar meia-volta.']
}
lines[8].push('Estaciona aí. A torre quer conversar.','A corrida acaba aqui. O relatório vai até amanhã.','Eu avisei pelo rádio. Você respondeu com turbo.')
const remaining=new Map()
function nextLine(group,catalog){
  let bag=remaining.get(group)
  if(!bag?.length){
    const last=bag?.last
    bag=[...catalog]
    remaining.set(group,bag)
    bag.last=last
  }
  const line=pick(bag.filter(text=>text!==bag.last))
  bag.splice(bag.indexOf(line),1)
  bag.last=line
  return line
}
export function transmission(event){
  return nextLine(event,radio[event])
}
export function speech(id,finish=false){
  if(id===8)return nextLine('busted',lines[8])
  return finish?nextLine('end'+id,finishes[id]):nextLine('start'+id,[...lines[id],...challenges[id]])
}
export function face(id){
  const photo=document.createElement('div')
  photo.className=id===8?'face captain':'face'
  photo.style.backgroundPosition=(id%3*50)+'% '+(Math.floor(id/3)*50)+'%'

  photo.setAttribute('aria-label',names[id])
  return photo
}
