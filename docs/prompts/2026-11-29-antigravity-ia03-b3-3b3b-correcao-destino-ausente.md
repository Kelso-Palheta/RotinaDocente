# Antigravity — B3.3b3b: remover exceção para destino desconhecido

Leia AGENTS.md, spec B3.3b3b e `docs/analises/2026-11-29-ia03-b3-3b3b-segunda-revisao.md`. Execução local; sem commit/push/deploy/gate, dependências novas ou IA externa.

## Correção produtiva delimitada

Em `frontend/src/hooks/agentes/useAgentChat.js`, eliminar aceitação de provedor capturado nulo. A preparação pode bloquear imediatamente ou apresentar prévia bloqueada com orientação, mas confirmação sem destino conhecido nunca deve obter credenciais, persistir pergunta ou fazer fetch. Guardar também presença/igualdade do provedor na validação da revisão e depois dos headers; sem ramo de compatibilidade permissivo para fixtures. Destino ausente/divergente invalida revisão, preserva histórico/login e permite configurar um provedor e preparar nova conferência. Não reconstruir propriedade/destino depois do consentimento nem alterar auth global.

Novo teste independente intocável: `tests/unit/components/agentes/DestinoAusenteRevisaoIndependenteB33b3b.test.jsx` (RED: fetch chamado indevidamente). Preservar também os testes independentes de troca/cópia e todos os testes recebidos. Acrescentar novos testes de preparação sem destino, confirmação sem headers/persistência e recuperação depois de configuração válida. Tornar a reprodução verde corrigindo produção.

## Quatro fixtures — autorização específica necessária

**Autorizado especificamente em 29/11/2026 (“autorizo”), registrado na spec/TASKS.** Não solicitar novamente essa autorização. Escopo exato: nos quatro arquivos abaixo, mudar somente `getClientAIHeaders: () => ({})` para devolver `{ 'x-user-ai-provider': 'gemini' }`, coerente com o provedor já presente no resolvedor autenticado:

- tests/unit/components/agentes/AgentesHistoricoRevisao.test.jsx
- tests/unit/components/agentes/AgentesHistoricoRobustez.test.jsx
- tests/unit/components/agentes/AgentesHistoricoRevisaoIndependente.test.jsx
- tests/unit/components/agentes/AgentesHistoricoDesmontagemRetry.test.jsx

Não mudar asserts, conteúdo, chaves, sessão, fluxos assíncronos ou outros testes. Não incluir chave/token no retorno desse getter se o teste não precisa. Se outra fixture conflitar, registrar arquivo e delta e obter autorização; jamais criar exceção produtiva para passar teste.

## Validação e entrega

Capturar baseline/hashes. RED/GREEN novos testes; rodar domínio/revisão/isolamento/todos agentes/integrações API/auth. ESLint --max-warnings=0; `NODE_USE_SYSTEM_CA=1 npm run build`; `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` no frontend. Preservar 228 cadeias expect sem normalização, SYSTEM_PROMPTS e hashes fora do escopo; comparar os quatro getters explicitamente e git diff --check. Salvar evidências novas; atualizar specs/TESTS_SPEC/TASKS/conclusão e devolver para revisão independente. Não aprovar o lote por conta própria.
