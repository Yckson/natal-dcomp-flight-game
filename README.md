# Asas da UFS • Natal DCOMP 2026

Minigame 3D em Three.js e Vite. Pilote um avião passando pelos arcos em ordem no campus de São Cristóvão da Universidade Federal de Sergipe.

## Jogar

Use Node.js 22.16 ou compatível. Na raiz, rode `npm ci` e `npm run dev`. Abra a URL local indicada pelo Vite no Chrome.

1. Ligue o [controle](firmware/flight_controller/README.md) e mantenha-o nivelado durante a calibração. Coloque o computador e a ESP na mesma rede local, com comunicação entre clientes e mDNS liberados.
2. Permita acesso à rede local no navegador. O jogo tenta abrir `http://aviao-dcomp.local/flight` automaticamente. A ESP anuncia o nome e responde ao computador que iniciou a conexão. Só uma aba recebe o fluxo de cada vez.
3. Confira a inclinação no menu. Incline uma asa para baixo para virar naquela direção. Levante ou abaixe o nariz para subir ou descer. A velocidade de cruzeiro varia entre 119 e 148 km/h.
4. Selecione uma rota e clique em **Iniciar voo**. Também é possível jogar usando setas ou botões na tela. Esc pausa e M alterna o som. O cronômetro para se a janela perder o foco ou o sinal do controle cair.

| Trajeto | Arcos por volta | Nível |
| --- | ---: | --- |
| Rota das Didáticas | 12 | Fácil |
| Volta da BICEN | 10 | Médio |
| Desafio DCOMP | 18 | Difícil |

Cada corrida tem três voltas. A contagem de largada começa após a provocação. O relógio só corre depois do sinal. Puxe o nariz para cima enquanto inclina a asa para fechar uma curva. Os retrovisores mostram a cena atrás do avião e permitem antecipar a aproximação da patrulha. O painel reúne mapa, altitude, velocidade e pausa.

O jogo atribui retratos automaticamente. Na copa, cada um dos oito inscritos ganha um piloto diferente e recebe a provocação do adversário. Na copa os retratos são embaralhados na criação da chave. No solo o jogo sorteia dois pilotos distintos para cada largada, independentemente do placar. O fantasma continua sendo o melhor tempo. As falas são fictícias. Os registros desta versão usam chaves separadas no navegador para evitar misturar provas de distâncias diferentes.

## Manobras e perseguição

O dourado é o arco normal. Acertar o alvo azul interno dá 2,25 segundos de turbo com até 74% de velocidade adicional e menor resposta nas curvas. O último arco só marca a chegada. Se errar, volte e atravesse o arco de qualquer lado. O tempo continua correndo e o avião permanece onde está.

Mergulhe por mais de 0,45 s para acelerar. Para um rolamento, gire o avião pelo eixo do nariz até voltar ao nível. Para um looping, faça uma volta vertical completa. O jogo acompanha a inversão física. No teclado, use Q ou E para rolar e espaço para looping.

A patrulha pode entrar a partir da segunda volta se o piloto alcançar alta velocidade. Ao ver DESVIE, termine um rolamento ou looping antes de o contador de três segundos zerar. Uma curva, subida ou inclinação parcial não desvia o míssil. Dois impactos destroem o avião. Um desvio afasta a patrulha por 18 s. O capitão anuncia a chegada e a saída pelo rádio. A tentativa termina como Preso e não entra nos melhores tempos. O próximo voo começa sem danos.

## Campeonato e placar

Escolha a rota e cadastre oito nomes diferentes. Cada linha forma uma dupla. Os pilotos voam em sequência nas quartas, semifinais e final. O segundo vê o fantasma do primeiro inclusive até o ponto da prisão. Os dois sempre voam. O menor tempo vence, e quem completa vence contra um preso. Duas prisões ou tempos iguais em centésimos exigem repetir os dois voos. O botão para recomeçar só substitui a chave quando os novos nomes forem confirmados.

O navegador guarda o campeonato, dez melhores tempos e dez corridas recentes por rota. No solo o fantasma é o do recordista. Os registros ficam na origem do site, sem sincronização entre dispositivos ou domínios. Os tempos antigos sem nome pertencem à versão anterior da física e não entram nesta classificação.

## Som

As sete músicas fornecidas em `ost/` acompanham menu, rotas, campeonato e resultados. A reprodução começa após interação. Os efeitos são gerados por [ZzFX](https://github.com/KilledByAPixel/ZzFX) e Web Audio. A tecla M silencia ambos. A licença do código não se estende às músicas. Confira os direitos de uso dos MP3 antes da publicação.

## Publicar na Vercel

Importe a raiz como projeto Vite, com `npm run build` e saída `dist`. Não há API remota, variáveis de ambiente ou chave de mapas. Só os arquivos do jogo devem ser publicados. Os dados do controle trafegam diretamente entre navegador e avião.

Teste no domínio HTTPS final com Chrome atualizado e autorize o [acesso à rede local](https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access). O suporte a HTTP local a partir de HTTPS varia entre navegadores. Se o dispositivo não aparecer, confira a permissão do site, o LED, se o DHCP atribuiu endereços na mesma sub-rede e se há outra aba conectada. Redes de convidados podem bloquear o tráfego entre dispositivos. Prefira uma rede privada de confiança, pois o fluxo local é aberto, sem criptografia ou autenticação. Para o evento, teste a rede antes e mantenha o modo teclado disponível.

## Verificar

- `npm test` verifica rotas, turbo, manobras, chaves, fantasma e patrulha.
- `npm run build` gera a versão de produção.
- Após o build, `node preview.mjs` exercita o teclado no Chrome instalado. `node preview.mjs wifi` usa a ESP real e simula perda e retorno da conexão no navegador. Acrescente `arrests` para testar duas prisões e a revanche. Feche outras abas do jogo antes. Capturas ficam em `build/`.

## Origem e licenças

O jogo usa a licença MIT da raiz. O [circuito KiCad](docs/schematic/ORIGEM.md) e o firmware adaptado vêm do Super Mini Flight Simulator, com a [licença GPLv3 original](firmware/LICENSE) e licenças das bibliotecas preservadas.

[Dados cartográficos © colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright), sob ODbL 1.0. A base derivada [ufs.json](ufs.json) está disponível sob a mesma licença. Recorte de 17/12/2026 entre -37.116, -10.936 e -37.094, -10.919. Coordenadas locais arredondadas em metros a partir de -10.926, -37.103, com X para leste e Z para sul. Foram aproveitadas vias, caminhos, construções, campos, estacionamentos e água. Alturas, vegetação, relevo, materiais e trajetos são artísticos.
