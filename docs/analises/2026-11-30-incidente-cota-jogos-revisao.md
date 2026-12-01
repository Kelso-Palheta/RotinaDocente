# Incidente de cota — Revisão independente do Lote A

30/11/2026. **Não aprovado: reconexão manual ignora o cooldown.** Revisão da contenção de Aula Gamificada, separada de IA-03 b4a. Nenhum código produtivo ou teste recebido alterado nesta revisão; teste independente e documentação acrescentados. Sem commit/push/deploy/billing.

## P2 — Reconectar contorna Retry-After

`useSalaGamificada.js`: `acionarReconexao` limpa timer/erro e chama `executarCiclo({ ignorarCooldown: true })`. Após 503 `SERVICE_QUOTA_EXCEEDED` e `Retry-After:60`, clique manual inicia nova consulta imediatamente. A trava `emVoo` impede sobreposição, mas não uma sequência de cliques depois de cada resposta rápida. Além disso, cada nova falha estende a espera; o botão pode esconder temporariamente a indicação de indisponibilidade.

Reprodução com hook/API reais, fetch interceptado e timers falsos: primeira consulta recebe quota; reconectar logo depois causa a segunda consulta antes de qualquer avanço de tempo. Teste independente `tests/unit/components/aula-gamificada/ReconexaoCotaRevisaoIndependente.test.jsx`: **1 falha**. Esperado: preservar espera e iniciar uma única tentativa após 60 s. Teste recebido cobre reconectar apenas enquanto outro pedido já está em voo; não cobre esse caminho.

## Verificações próprias

- Novos testes entregues de HTTP/polling e medição: **3 arquivos, 10/10 testes aprovados** (`focados-entrega.log`).
- Reprodução independente: 1 falha pertinente (`reconexao-red.log`).
- ESLint dos cinco arquivos produtivos: exit 0 (`lint.log`). `git diff --check` limpo.
- Baseline protegido da entrega: **18/19 hashes coincidem**; `frontend/src/hooks/atividades/useEntregas.js` diverge (`hashes.log`). Esse arquivo pertence ao lote IA separado e houve trabalho paralelo; não atribuir automaticamente a divergência à contenção nem sobrescrever arquivo/baseline para mascará-la. Revisar o lote IA separadamente.
- Build e suíte completa não repetidos: o bloqueio deste lote já está reproduzido. Resultados da entrega são históricos; revisão atual não declara suíte integral aprovada.

Evidências: `docs/evidencias/2026-11-30-incidente-cota-jogos-revisao/`.

## Consumo e alcance

Medição do Lote B foi entregue com store contador: não é medição real de faturamento. Ela confirma que a estrutura atual relê participantes/respostas e o custo cresce com alunos e rodadas. Intervalo de 5 s reduz frequência teórica pela metade, mas sozinho não torna a aplicação adequada ao Spark em turma cheia. Proposta de materialização não foi implementada nem aprovada neste lote; exige spec própria, limites/revogação/projeção por papel e revisão de mutações/compatibilidade.

## Continuidade

Corrigir reconexão respeitando deadline original, sem estender prazo por cliques, sem limpar erro/estado indisponível e sem duplicar tentativa ao expirar. Manter reconexão manual imediata em erro comum sem cooldown. Testar também falha de cota em ação explícita seguida de reconectar. Não editar testes recebidos ou a reprodução; acrescentar novos casos se necessário.

Repasse `docs/prompts/2026-11-30-antigravity-cota-correcao-reconexao.md`. Cota consumida não é recuperada por código; nenhum restabelecimento/publicação é afirmado. IA b4a, Lote B, modo progressivo e demais pendências permanecem separados.
