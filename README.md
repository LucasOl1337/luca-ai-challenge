# LUCA-AI

Prevenção de acidentes com máquinas agrícolas. Um sensor na máquina (ESP32 com acelerômetro MPU-6050, sensor ultrassônico de distância e DHT11) mede inclinação, distância até obstáculos e clima; a cabine avisa o operador antes do risco; e o painel da seguradora recebe a telemetria para entender o risco de cada operação.

Esta é a versão apresentada no NEXT (FIAP, Challenge Sprint 4), na cabine de trator montada pelo grupo.

- **Site em produção:** https://luca-ai.com.br
- **Totem do estande (Coruja):** https://luca-ai.com.br/stand

## Grupo

| Integrante | RM |
| --- | --- |
| Arthur Lins Ocanha | 570110 |
| Caio Apolinario Feltrin | 569268 |
| Luany Teles Claudino | 569954 |
| Lucas Herreiro de Oliveira | 570557 |
| Lucas Silvério Bomtempo | 568585 |

## Funcionalidades

| Rota | O que faz |
| --- | --- |
| `/stand` | Totem por voz (Coruja): responde às frases do estande e abre o tour, os vídeos e as demos. |
| `/seguradora` | Painel da seguradora: telemetria, gêmeo digital 3D do caminhão e score de risco de 0 a 100 com o peso de cada fator. Mostra se o dado é simulado ou vem do sensor. |
| `/laboratorio` | Laboratório virtual: carrega a gravação (CSV/JSON) de uma operação, refaz o trajeto no mapa da fazenda, marca saídas da cerca e aproximação da água (geofencing) e gera o laudo em PDF. |
| `/sensor` | O sensor do ESP32 por dentro, em 3D. |
| Simulação do trator | Direção na cabine com alerta de colisão a 150 cm e aviso de risco de tombamento acima de 20° na encosta. |
| Monitor de sonolência | Acompanha os olhos do operador pela câmera, no navegador (nada é gravado), e toca alarme quando eles ficam fechados. Detalhes em [`docs/sonolencia.md`](docs/sonolencia.md). |
| `hardware/esp32/` | Firmware do ESP32 (`LucaSensores.ino`), testes de validação sem placa e coletor de telemetria em CSV. Instruções em [`hardware/esp32/README.md`](hardware/esp32/README.md). |

## Como executar localmente

Requisitos: Node.js 22 ou mais novo.

```bash
npm ci
npm run build
npm run server
```

Abra http://127.0.0.1:4242 (as rotas da tabela acima funcionam no mesmo endereço). Para usar outra porta, defina `PORT=3000` antes do último comando. Os dados locais ficam em `LUCA_DATA_DIR` (padrão: pasta do projeto); para testar sem mexer em nada, use `LUCA_DATA_DIR=/tmp/luca npm run server`.

Os recursos de voz do totem usam serviços externos e precisam de chaves próprias, que não estão neste repositório. Sem elas o restante do site funciona normalmente.

## Testes

```bash
npm test
```

São 1.725 testes automáticos (Node Test Runner), cobrindo servidor, simulação, score, laboratório, geofencing e totem. Na versão entregue: 1.717 aprovados, 0 falhas e 8 ignorados por dependerem de serviço externo.

## Limitações conhecidas

- Não foi testado num trator de verdade; a validação foi na cabine montada no NEXT e em bancada.
- O ESP32 ainda não tem GPS: a posição usada no geofencing é simulada.
- Os pesos do score são acadêmicos e ainda não têm validação atuarial da seguradora.
- O envio ao vivo do sensor depende da placa no Wi-Fi; numa das montagens ela travou na conexão.
- O monitor de sonolência precisa de câmera e pode falhar com pouca luz ou óculos escuros.

## Segurança

Nenhuma senha, token ou chave real está neste repositório. As senhas que aparecem nos arquivos de teste (`*.test.js`) são fictícias e só existem para os testes automáticos.
