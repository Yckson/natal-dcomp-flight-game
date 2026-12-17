# Controle Wi-Fi do Asas da UFS

ESP32-C3 Super Mini com MPU6050 no GPIO 2 (SDA) e GPIO 1 (SCL). LEDs vermelho no GPIO 3 e verde no GPIO 4. Veja o [circuito em KiCad](../../docs/schematic/ORIGEM.md).

## Gravação

Copie `config.example.h` para `config.h` se ainda não existir. Preencha apenas SSID e senha da rede de 2,4 GHz. Respeite maiúsculas e minúsculas. O arquivo e os binários contêm credenciais e devem ficar locais.

Na raiz do repositório, com Arduino CLI e Arduino-ESP32 3.3.12 instalados, confira a porta USB e substitua COM21 se necessário.

```powershell
arduino-cli board list
arduino-cli compile --fqbn esp32:esp32:esp32c3:CDCOnBoot=cdc --build-path build/esp firmware/flight_controller
arduino-cli upload --fqbn esp32:esp32:esp32c3:CDCOnBoot=cdc --port COM21 --input-dir build/esp firmware/flight_controller
```

Na IDE, escolha ESP32C3 Dev Module e habilite USB CDC On Boot.

## Operação

Ao ligar, deixe o avião imóvel e nivelado por alguns segundos. Vermelho rápido indica falha do sensor, vermelho lento indica calibração e vermelho fixo indica busca por Wi-Fi ou perda do enlace. Verde piscando indica espera pelo navegador. Verde fixo indica transmissão.

A ESP anuncia `aviao-dcomp.local` por mDNS. Uma aba por vez pode abrir `GET /flight` na porta 80. O fluxo HTTP usa uma linha JSON por amostra, com [curva para a direita, subida, vertical projetada na frente, na esquerda e no topo] entre -1 e 1, até 50 Hz. A leitura do sensor é de 100 Hz, com zona morta de 5° e comando pleno em 35° nos dois primeiros canais. Os outros três acompanham inversões completas com o giroscópio em ±1000°/s e correção do acelerômetro. O jogo aceita firmware antigo de dois canais para voo básico. Para conferir o filtro em simulação, compile `firmware/test_orientation.cpp` com C++17 e execute o binário. O navegador interrompe o voo após cerca de um segundo sem dados.

## Ajustar o eixo da frente

Abra o monitor serial a 115200 baud. Envie `?` para obter uma leitura do sensor. Compare a posição neutra com a posição em que a frente do controlador está inclinada para baixo. O eixo que aponta para a frente apresenta uma variação de aceleração no sentido oposto.

Envie `1` para +X, `2` para -X, `3` para +Y, `4` para -Y, `5` para +Z ou `6` para -Z. A opção é salva na ESP32. Depois de escolher, apoie o controle imóvel na posição neutra para ele recalibrar. Para voltar ao padrão -Z, envie `0`.
