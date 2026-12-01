# Segunda revisão independente — consumo por usuário

Data: 01/12/2026. Fontes/testes existentes não alterados. Somente novas evidências nesta pasta, sem rede real, commit/push/deploy.

## Validação
- Comparação com manifesto anterior em `consumo-hashes-comparacao.json`: aplicação AulaGamificada/RevisaoAutonoma, contexto, gateway, service, painel e Dashboard alterados; HTTP/runtime/telemetria e quatro testes anteriores sem alteração.
- Script anterior reexecutado sem modificar suas asserções/lógica: `consumo-script-anterior.log` termina com 422 para extremo de 2020, evidência positiva da correção, antes de executar casos posteriores.
- Script novo sem rede: `node --experimental-loader ./docs/evidencias/2026-12-01-jogos-avaliativos-urgente-revisao/node-loader.mjs docs/evidencias/2026-12-01-segunda-revisao-jogos-consumo/reproduzir-consumo-v2.mjs`. Resultado completo em `consumo-v2-reproducoes.jsonl`.
- Dirigidos de consumo e componente dos ajustes: 44 testes, 15 arquivos aprovados; `consumo-testes-dirigidos.log`. Não comprova suíte completa/build.

## Resolvidos
- C1 caso de um professor: ator real tipo/loginKey recebe responsável após autorização de matrícula/sala; novo teste direto do serviço passa. Nenhuma atribuição baseada no corpo.
- C2: datas impossíveis e extremo inicial de 2020 rejeitados com422; dia de transição DST de01/11 vai de07:00Z até07:59:59.999Z do dia02, corretamente25h.
- C3: painel agora avisa eventosDescartados mesmo com falhasEnvio=0; teste JSX novo passa. Telemetria mantém limite500 e contador de perdas; nenhuma garantia global inventada no alerta.
- UI: todos os módulos vêm da constante, campos de período presentes, tabelas global e filtrada separadas (`consultaFiltrada`), Dashboard vincula capacidade ao UID atual e trata negativa/erro. Esses itens não são repetidos como achados.

## P2 remanescente C1 — responsável anterior contamina próxima autorização
`RevisaoAutonomaService.js:35` atualiza o store ALS externo; o loop em58–69 autoriza o próximo professor fora do contexto filho. Aluno com dois vínculos válidos: após banco A, GET de vínculo B e GET de turmas B são registrados com responsável A. Apenas consulta do banco B usa contexto filho correto. Não basta isolar requisições; é necessário isolar também cada escopo de professor antes dos awaits, deixando verificações ainda não atribuíveis em escopo neutro.

`contextoServidor.js:87` muta `store.identidade`; callback Promise criado durante A e concluído depois de atualização B observa B. Reproduzido isoladamente. Essa mutabilidade não é equivalente a identidade imutável por operação/callback. Uma correção precisa cobrir aluno com dois professores e callback tardio, casos pedidos no repasse, ausentes dos testes novos.

## P2 remanescente C2 — limite inclusivo admite oito dias
`GoogleConsumoGateway.js:128` aceita `diff===7`. Consulta explícita01/11–08/11 cobre oito datas inteiras:07:00Z de01/11 até07:59:59.999Z de09/11, total193h devido DST. Repasse exige máximo sete dias inclusive. Validar cardinalidade inclusiva de datas, com testes sete aceitas/oito recusadas antes do fetch.

## Cobertura pendente
Os únicos wrappers de entrada seguem jogos e revisão autônoma; pontos adicionais de responsável estão em seus serviços. Demais rotas de IA/Diário/planejamento/adaptações continuam não atribuídas por identidade quando chamadas por entrada própria. Falta inventário nominal solicitado com caminhos/testes por módulo e documentação dos parâmetros/DTO novos na API. Sem prometer acompanhamento completo. Os testes novos de C1 cobrem apenas um professor; C3 verifica alerta com payload simulado, sem caso501→painel completo.

Conclusão: C1 e C2 ainda precisam ajustes acima; C3 resolvido. Entrega não aprovada como acompanhamento por usuário completo.
