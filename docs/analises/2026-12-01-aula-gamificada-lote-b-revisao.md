# Revisão independente — Lote B de redução de leituras

> Histórico inicial, superado pela implementação direta autorizada em01/12/2026. Estado atualizado em `2026-12-01-aula-gamificada-lote-b-conclusao.md`.

01/12/2026. Repasse confirmado pelo usuário: `docs/prompts/2026-11-30-antigravity-aula-gamificada-lote-b.md`. Checkout auditado: `8bd8685`, limpo ao início. **Resultado: incompleto; não aprovado para aceite/publicação do Lote B.** Não há nova entrega completa ou relatório de conclusão disponível neste checkout.

## Bloqueios de aceite

1. **Objetivo principal ainda não implementado.** `frontend/src/aplicacao/aula-gamificada/AulaGamificadaService.js:672` continua chamando a projeção legada. Em `:695` e `:697`, ela lista todos os participantes e todas as respostas acumuladas a cada consulta ao vivo. Não há GET preparado direcionado nem integração com projeções duráveis. É uma pendência de implementação, não uma regressão nova introduzida pelo Lote B.
2. **Domínio entregue é um esboço inativo.** `frontend/src/dominio/aula-gamificada/estadoLeitura.js:59` e `:70` fazem apenas merge superficial. Não implementam deltas de pontuação/presença/equipe, replay, coerência de rodada ou versionamento monotônico. Não há consumidor desse módulo em `src/`.
3. **Projeções por papel ainda não são seguras para integração.** `estadoLeitura.js:92` e `:102` devolvem cópias idênticas do agregado. Reprodução sintética confirma que a função de aluno preserva tanto campos privados docentes quanto gabarito antecipado. **Não foi identificado vazamento ativo: essas funções ainda não são usadas pelo serviço.** Filtrar e comprovar equivalência antes de conectá-las.
4. **Construtor e validador não compõem um contrato funcional.** O construtor em `estadoLeitura.js:44` omite `controleRevision`, mas o validador em `:81` o exige. Objeto produzido pelo construtor é rejeitado ao validar revision1. Faltam também os envelopes/versões previstos na spec.
5. **Camadas e evidências previstas ausentes.** Não existem `EstadoLeituraService.js`, testes novos de domínio/integração/equivalência/custo-v2/contrato readOnly, bootstrap transacional de legado, matriz de mutações ou relatório de conclusão/capacidade. `infraestrutura/aula-gamificada/FirestoreStore.js` permanece apenas reexportando o adaptador compartilhado. Nenhuma evidência de leitura consistente readOnly específica do novo fluxo.

## Medição reproduzida

Teste existente intacto: `aula_gamificada_medicao_leituras.test.js`, **1/1 aprovado**. Ele verifica o custo antigo; seu sucesso não comprova a otimização.

Comando: `cd frontend && npm test -- --run aula_gamificada_medicao_leituras --reporter=verbose --silent=false --disableConsoleIntercept`.

Rodada5, todos os alunos já responderam, uma consulta por cliente a cada5s:

| Alunos | Docs por consulta do aluno | Docs por consulta docente | Docs/min por sala |
| --- | ---: | ---: | ---: |
| 1 | 11 | 8 | 228 |
| 15 | 95 | 92 | 18.204 |
| 30 | 185 | 182 | 68.784 |
| 60 | 365 | 362 | 267.144 |

Metas do repasse: <=8 por aluno, <=3 por docente, zero listagens quentes. **Não atendidas.** Esses números são contagens no store instrumentado e extrapolação de frequência, não faturamento real. Não incluem o orçamento completo de preparação, mutações, retries e demais módulos; tampouco garantem duração no Spark.

Logs locais ignorados pelo Git: `docs/evidencias/2026-12-01-aula-gamificada-lote-b-revisao/medicao.log` e `medicao-detalhada.log`. Reprodução sintética do domínio executada sem dados reais nem rede.

## Próximo passo

Retomar o repasse original a partir do esboço existente, preservando mudanças recentes de jogos remotos e observabilidade. Concluir domínio, serviço, adaptador, integração atômica de cada mutação, GET direcionado, compatibilidade e testes/evidências antes da próxima revisão. Não ligar a função de aluno atual à API. Autorização já existente do teste de medição permanece limitada ao escopo original; demais testes intocados. Sem billing, migração em produção ou publicação do Lote B.

Nesta revisão, nenhum arquivo de implementação ou teste existente foi alterado. Apenas relatório e situação das pendências foram atualizados. Suíte completa/build não repetidos: não houve correção de código nem entrega implementada a certificar.
