# Aula Gamificada Lote B — Implementation Plan

> Estado em 01/12/2026: executado diretamente neste chat após autorização do usuário, testes/build/revisão aprovados. Publicação e homologação real pendentes; relatório `docs/analises/2026-12-01-aula-gamificada-lote-b-conclusao.md`.

**Goal:** Eliminar listagens integrais no polling com projeções duráveis, coerentes e autorizadas.

**Architecture:** Redutores puros atualizam agregados e projeções pública/docente atomicamente com mutações canônicas. GET usa leitura consistente e documentos direcionados; autorização permanece atual. Preparação transacional única suporta salas legadas sem reset.

**Tech Stack:** Next.js, Firebase Admin/Firestore e Vitest instalados. Sem dependências novas. Contrato obrigatório: `specs/AULA_GAMIFICADA_LOTE_B_SPEC.md`.

## Etapa 1 — Baseline e domínio

1. Ler AGENTS/RULES/PRD/TESTS_SPEC e contrato; capturar baseline/hashes da aplicação de salas, sala/pontuação/avaliação, store, auth/rules, Lote A e testes recebidos. Autorização específica recebida em 30/11/2026 (“autorizo”) para somente contador/categorias, preparação e expectativas de custo do teste de medição delimitado na spec; preservar cenários e verificações de autenticação/autorização.
2. Criar `frontend/src/dominio/aula-gamificada/estadoLeitura.js` e testes novos `tests/unit/aula_gamificada_estado_leitura.test.js`. RED: snapshots/versões, deltas/replay, composição por papel e não antecipar pontos/gabarito. Implementar mínimo e GREEN.
3. Criar testes de equivalência usando projetarEstado legado como referência, ignorando apenas relógio controlado. Cobrir quiz/equipes/memória/associação/ordenação/heróis/tabuleiro/natação/acerte-perde e experiências plataforma/resgate; ambas respostas de grupo, aberta/manual, presença e representação.

## Etapa 2 — Adaptador e caso de uso

1. Criar `frontend/src/aplicacao/aula-gamificada/EstadoLeituraService.js`; novos testes `tests/integration/aula_gamificada_estado_leitura.test.js`.
2. Adaptar somente `frontend/src/infraestrutura/aula-gamificada/FirestoreStore.js` para leitura consistente readOnly, preservando contrato existente e sem editar store compartilhado da Revisão. Criar teste de contrato `tests/contract/aula_gamificada_leitura_consistente.test.js` observando opção readOnly real do adaptador injetado.
3. Implementar inicialização/reconstrução única e coerência/versionamento, com RED/GREEN para concorrência, mismatch e tamanho. Não fazer migração ou tocar banco de produção.

## Etapa 3 — Integrar mutações e GET

1. Modificar `frontend/src/aplicacao/aula-gamificada/AulaGamificadaService.js` somente na orquestração necessária. Produzir matriz de cada ramo de mutação e documento/projeção afetados antes da integração.
2. Integrar criação/entrada/respostas/comandos/correções/avaliação visível às escritas atômicas. Testar replay e dois alunos concorrentes; não manter GET rápido com escrita lenta baseada em releitura de histórico inteiro.
3. Trocar GET preparado por documentos direcionados com auth atual; preservar eu/recibo/faces, prazo calculado e DTO. Testar professor alheio, vínculo revogado, turma arquivada/removida e aluno diferente; zero listagens quentes.
4. Cobrir sala antiga ativa e bootstrap concorrente preservando rodada, fase, pontos e recibos. Corrupta/incoerente falha de modo controlado, sem rebuild infinito.

## Etapa 4 — Medir e validar

1. Criar `tests/integration/aula_gamificada_custo_leitura_v2.test.js`; medir frio/quente e mutações para N=1/15/30/60 e múltiplas rodadas, bytes e custo de retries. Metas <=8 docs aluno/<=3 docente; não ocultar autenticação/autorizações/consultas vazias.
2. Conforme autorização registrada, adaptar somente o teste de medição existente conforme spec; preservar controles de auth e cenários. Guardar diff e AST das verificações funcionais; comparar explicitamente expectativas de custo autorizadas, sem normalização ampla.
3. Rodar novos + todos os testes de Aula Gamificada, Lote A, disputas/avaliação/Firestore; lint dos alterados --max-warnings=0; `NODE_USE_SYSTEM_CA=1 npm run build`; suíte completa no frontend `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests`, sequencialmente. Conferir hashes/diff check.
4. Registrar números antes/depois, capacidade para 15/50 min e limites honestos; preservar referenciais antigos como evidência, sem falsificar redução de custo de inicialização ou ignorar escritas.
5. Salvar evidências em `docs/evidencias/2026-11-30-aula-gamificada-lote-b/`, conclusão `docs/analises/2026-11-30-aula-gamificada-lote-b-conclusao.md`, atualizar contratos de banco/arquitetura/API/TASKS/TESTS_SPEC com estado real e devolver para revisão independente.

Checkout atual, sem worktree nova, commit/push/deploy/billing, dependências, dados reais ou abertura do gate. Não misturar b4b IA ou Aleatório progressivo.
