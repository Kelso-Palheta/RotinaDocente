# Correção de atividades — Origem Implementation Plan

**Goal:** Impedir aplicação de correção IA obsoleta em notas/status/callbacks.

**Architecture:** Hook mantém conta/recorte/entrega/versão de origem e trava síncrona; guardas cercam esperas e efeitos. Persistência e domínio de notas existentes permanecem intactos.

**Tech Stack:** React, Firebase e Vitest existentes; sem dependências novas.

Contrato: `specs/IA_ATIVIDADES_ORIGEM_B3_3B4A_SPEC.md`. Execução Antigravity; revisão independente neste chat. Sem nova worktree, commit/push/deploy/gate.

1. Ler AGENTS.md, RULES/PRD/TESTS_SPEC e contrato; capturar baseline/hashes de useEntregas e testes, utilitário de correção, gateway, auth, domínio de notas e Firestore rules. Autorização específica recebida em 30/11/2026 (“Autorizo”) e registrada na spec: somente sessão/contexto auth nos casos IA das duas fixtures delimitadas; preservar todas as verificações.
2. Criar `tests/unit/components/atividades/OrigemCorrecaoIAB334a.test.jsx`; executar RED com comportamento atual. Cobrir cada fronteira/concorrência descrita na spec com corretor/setDoc adiados controladamente.
3. Modificar somente `frontend/src/hooks/atividades/useEntregas.js`, focando corrigirEntrega e infraestrutura local de origem/limpeza. Não alterar funções de notas manuais ou política de salvamento. Implementar guardas sem fallback de conta; GREEN dos testes novos.
4. Conforme autorização registrada, acrescentar somente fixtures de sessão aos dois arquivos delimitados; verificar AST de asserts e diff completo contra baseline. Demais testes inalterados.
5. No frontend, executar:

```sh
npx --no-install vitest run --dir ../tests --maxWorkers=2 ../tests/unit/components/atividades ../tests/integration/correcao_atividades_gemini.test.js ../tests/unit/atividades_ia_imagens_escala.test.js ../tests/unit/atividades_orcamento_payload.test.js
npx --no-install eslint src/hooks/atividades/useEntregas.js --max-warnings=0
NODE_USE_SYSTEM_CA=1 npm run build
npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests
```

6. Conferir hashes protegidos, AST e `git diff --check`. Salvar RED/GREEN/finais em `docs/evidencias/2026-11-30-ia03-b3-3b4a/`; atualizar TASKS/TESTS_SPEC/estado da spec e escrever `docs/analises/2026-11-30-ia03-b3-3b4a-conclusao.md`. Devolver para revisão, sem autoaprovação. Gateway/revisão multimodal continuam pendentes.
