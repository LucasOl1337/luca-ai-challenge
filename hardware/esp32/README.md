# AI Computer Systems & Sensors · Sprint 4

O ESP32 valida MPU6050, DHT11 e ultrassom antes de classificar. Uma falha aparece na Serial e vira `null` no JSON; nenhuma falha vira zero ou leitura normal. Inclinação a partir de 20° e obstáculo até 100 cm produzem alerta local conforme a bancada da Sprint 3. Os limiares mostram o fluxo, não foram validados para máquinas em campo. Um sensor inválido não apaga o alerta do outro. O coletor HTTP registra medidas, estado e procedência em CSV (inclusive lacunas, para excluir em análises posteriores).

## Código e demonstração
1. Arduino IDE: ESP32 Arduino 3.3.7, biblioteca Adafruit MPU6050 (com dependências) e DHT sensor library. Abra `LucaSensores/LucaSensores.ino`; escolha a placa de fato conectada. MPU6050 I²C (SDA 21, SCL 22); DHT11 33; buzzer 4; ultrassom TRIG 5, ECHO 18. **Confirme as tensões:** HC-SR04 com echo de 5 V precisa de divisor ou conversor de nível para o ESP32 de 3,3 V. Não ligue pino de 5 V direto à placa.
2. A Serial a 115200 funciona sem internet. Deixe a placa imóvel ao iniciar. Para coletar no CSV, rodar `python coletor.py --host IP_LOCAL_DO_PC --origem placa-bancada --destino telemetria-placa.csv` em rede isolada; no diretório do sketch, configurar `config_local.h` com as macros `WIFI_SSID`, `WIFI_SENHA` e `API_URL` (o endereço termina em `/dados`). Não inclua o arquivo local no pacote e nunca mostre senha no vídeo.
3. **Roteiro do vídeo real (até 4:20):** 0:00–0:25, mostrar bancada e explicar o risco; 0:25–1:10, mostrar leitura normal e Serial; 1:10–1:55, aproximar obstáculo e ouvir o buzzer; 1:55–2:35, inclinar com segurança na mão e mostrar a classe; 2:35–3:20, retirar alvo para mostrar falha de eco como `null`, depois mostrar que inclinação ainda dispara; 3:20–4:20, abrir o CSV e mostrar o mesmo evento, a coluna de origem e a diferença entre ausência de dado e normalidade.
4. **Provas locais:** `teste_validacao.txt` cobre oito cenários sem placa; `coletor-teste.txt` e `telemetria-simulada.csv` vêm de chamadas locais, não de sensores físicos. `compilacao-esp32.txt` registra compilação para o ESP32 genérico. Nenhum dispositivo da bancada foi gravado por esta entrega.
5. **Falta do grupo:** testar com a placa e o circuito montados, confirmar ruído/limiares e associação do CSV com a Serial. Gravar e subir como não listado (até 5 min), incluir a URL e o código-fonte no pacote da disciplina. A demonstração simulada não substitui esse vídeo.

## Como a coleta alimenta a base do grupo (item 2 do enunciado)

Cada linha de `telemetria-simulada.csv` (ou de `telemetria-placa.csv`, quando gravada com a placa) vira uma linha de `T_TELEMETRIA` no modelo da Sprint 3, o mesmo usado em Cognitive Data Science:

| Coluna do CSV | Coluna em `T_TELEMETRIA` | Observação |
| --- | --- | --- |
| `timestamp_brasilia` | `DT_LEITURA` | Única por equipamento (`UN_TELEMETRIA_LEITURA`). |
| `equipamento` | `CD_EQUIPAMENTO` | Pelo cadastro em `T_EQUIPAMENTO`. |
| `operacao` | `CD_TIPO_OPERACAO` | `CAMPO` vira `COLHEITA`, e o deslocamento vira `DESLOCAMENTO`. |
| `roll`/`pitch` | `VL_INCLINACAO` | Maior ângulo absoluto; o banco rejeita valores fora de ±90°. |
| `temperatura`/`umidade` | `VL_TEMPERATURA`/`VL_UMIDADE` | A faixa do banco recusa leitura impossível. |
| `classificacao` | `T_SCORE_RISCO` | Alerta local é a classe ALTO/CRÍTICO. |
| `leituraCompleta=False` | não entra | Fica no CSV como lacuna, para medir a cobertura de dados, e não vira zero no banco. |

O ultrassom (distância) não tem coluna no modelo da SP3: fica no CSV e explica alertas de colisão. Com essa regra, a validação no ESP32 e a do banco se somam: a placa marca a leitura ruim e o banco recusa o valor impossível.
