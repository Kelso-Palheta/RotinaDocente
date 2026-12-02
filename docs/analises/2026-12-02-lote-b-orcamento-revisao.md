# Revisão independente — orçamento incremental R-C1

Data:02/12/2026. Base `9cd1ef3` e entrega local atual. Escopo: correção da amplificação por histórico em `EstadoLeituraService.consolidarPergunta`, mantendo recebimento privado e comandos canônicos. Não confundir com adaptação automática multijogo.

**Decisão: aprovação técnica no escopo revisado. R-C1 encerrado; nenhum novo bloqueio confirmado. Publicação não executada e homologação real continua pendente.**

## Achado R-C1 encerrado

A consolidação consulta somente respostas da rodada atual e usa o agregado anterior como base dos acumulados. O mapa interno `agregadosProntos` evita que o flush reexecute a listagem completa. O agregado é calculado dentro da mesma transação, com validação de versões; comandos continuam usando sua reconstrução canônica.

Reexecutei a reprodução original, inalterada:30 alunos em1/5/20 rodadas agora custam64/64/64 leituras docentes, duas consultas e zero escritas sem delta, contra64/184/634 anteriormente. O custo deixou de crescer com rodadas passadas; ainda cresce com participantes e respostas da rodada atual. Não é retorno ao antigo custo docente de2 leituras.

O orçamento novo inclui o polling docente real. Para30 alunos, cenário de Quiz individual, consultas estáveis a5s:43920 leituras em15min e146400 em50min; a15s,48800 em50min. São projeções estáticas, sem bootstrap, alterações, comandos, retries e outros módulos, não fatura nem promessa de gratuidade. Modalidades/grupos podem ter custos diferentes dos7 reads/2 writes medidos para uma resposta individual simples. O log antigo `(6*n+2)` permanece preservado e explicitamente identificado como desatualizado; usar o orçamento novo para decisões.

## Evidências de preservação

- Revisão independente de pontos comparou agregado incremental com `construirAgregados` dos documentos completos em14 etapas. Heróis compartilhado após19 rodadas preservou acumulados após erro/segunda tentativa/acerto de outro grupo; Memória compartilhada preservou pontuação após oito viradas. Três consultas repetidas por etapa não geraram escritas sem delta. Evidências `pontos-incrementais.jsonl` e script no diretório desta revisão.
- Emulador local:9 arquivos/14 testes aprovados, exit0. Comando incluiu filtro `_emulador`, `registro_firestore_transacao_v3` e `revisao_tematico_firestore`, um worker, JDK21 portátil e projeto demo. Cobertura inclui30 respostas com polling docente simultâneo e transições; não equivale a homologação de uma turma real.
- Build Next.js exit0; ESLint dos dois arquivos de produto de concorrência sem erros/avisos; `git diff --check` aprovado.
- Suíte completa fresca:641 arquivos aprovados/9 ignorados;3095 testes aprovados/18 ignorados; exit0. Os ignorados não contam como aprovados nesta execução; os testes de emulador foram executados separadamente com os resultados acima.
- Oito hashes de regras/testes da entrega anterior preservados. Nenhum teste existente ou fonte alterado por esta revisão.

Logs e scripts: `docs/evidencias/2026-12-02-lote-b-orcamento-revisao/`. Reprodução independente de pontos também reexecutada pelo revisor principal, exit0, com resultados preservados em `pontos-reexecucao.jsonl`.

## Limites e próximos passos

Nenhum novo defeito confirmado na revisão dirigida. Não reabrir os achados encerrados R1/R2/R3 do Lote A ou a antiga contenda com base apenas no custo atual documentado. Permanecem homologação autenticada390px/rede lenta, observação do consumo real e adaptação automática multijogo. Nenhuma mudança em produção, banco, regras, dependências ou IA real; sem commit/push/deploy nesta revisão da entrega local.
