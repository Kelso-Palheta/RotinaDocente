# Antigravity — B3.3b3a: corrigir cópia após troca de conta

Leia AGENTS.md, specs/IA_AGENTES_REVISAO_B3_3B3_SPEC.md e docs/analises/2026-11-29-ia03-b3-3b3a-revisao.md. Implementação local, sem commit/push/deploy/gate, dependências novas ou IA externa.

## Escopo

O hook e ChatWindow reais já têm uma guarda de proprietário (`validarSessaoAtiva`). Propague-a por MessageBubble até CopiarRespostaBotao. Valide a origem imediatamente antes de `navigator.clipboard.writeText`; conta diferente, logout ou instância inválida devem bloquear cópia. Não reconstrua o proprietário usando a conta nova. Descarte feedback de clipboard assíncrono se a origem ficar obsoleta; respeite desmontagem. Preserve cópia normal e compatibilidade dos usos existentes do componente, sem redesenhar UI.

Arquivos produtivos previstos: frontend/src/components/agentes/ChatWindow.jsx e CopiarRespostaBotao.jsx. Justifique qualquer ampliação. Não alterar auth global, domínio de mensagens, API, prompts, parâmetros, storage legado ou contratos de revisão externa.

## TDD e aceite

Novo teste independente já existe: tests/unit/components/agentes/CopiaContaObsoletaRevisaoB33b3.test.jsx. Baseline RED: controle positivo passa; troca A→B e logout sem rerender falham porque clipboard recebe A. Tornar os três verdes corrigindo produção. Não editar esse teste nem testes existentes sem autorização específica. Acrescente testes novos para feedback de clipboard pendente após troca/desmontagem se necessário.

Executar no frontend:

```sh
npx --no-install vitest run --dir ../tests ../tests/unit/agentes_historico_conta_b33b3.test.js ../tests/unit/components/agentes ../tests/integration/agentes_api_revisao.test.js ../tests/integration/agentes_api_validacao.test.js ../tests/integration/ia_rotas_autenticacao.test.js
npx --no-install eslint src/dominio/agentes/HistoricoConta.js src/hooks/agentes/useAgentChat.js src/components/agentes/ChatWindow.jsx src/components/agentes/AcoesConversa.jsx src/components/agentes/CopiarRespostaBotao.jsx --max-warnings=0
NODE_USE_SYSTEM_CA=1 npm run build
npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests
```

Preservar hashes dos arquivos protegidos; conferir AST dos quatro testes autorizados e git diff --check. Não sobrescrever evidências da revisão; salvar logs novos. Atualizar conclusão, specs/TASKS.md e specs/TESTS_SPEC.md com resultados reais e pendências. Não declarar B3.3b3a aprovado antes da revisão independente; B3.3b3b e demais etapas continuam pendentes.
