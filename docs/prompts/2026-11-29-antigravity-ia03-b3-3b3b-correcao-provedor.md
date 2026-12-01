# Antigravity — B3.3b3b: conferir destino antes do envio

Leia AGENTS.md, specs/IA_AGENTES_COPIA_EXTERNA_B3_3B3B_SPEC.md e docs/analises/2026-11-29-ia03-b3-3b3b-revisao.md. Implementação local, sem commit/push/deploy/gate, dependências novas ou IA real.

## Problema

A revisão exibe Gemini, mas aceita headers de OpenAI quando configuração muda antes da confirmação ou durante espera de headers, mantendo a conta. Teste independente novo `tests/unit/components/agentes/ProvedorRevisaoAgentesIndependenteB33b3b.test.jsx`: 1 controle positivo passa, 2 trocas falham. Não editar a reprodução nem enfraquecer testes existentes.

## Correção mínima

- Modificar principalmente frontend/src/hooks/agentes/useAgentChat.js; justificar ampliação para domínio/diálogo se necessária. Não mudar auth global, utils/aiHeaders, gateway ou contrato HTTP por conveniência.
- Capturar identificador canônico do provedor em metadados locais imutáveis da revisão, associado ao nome exibido. Não copiar chave/token para estado/corpo/digest/log.
- Revalidar destino antes de confirmar/persistir pergunta/resolver headers. Após await, comparar também o provedor efetivo dos headers com o capturado antes de fetch. Conta igual não basta. Provedor ausente/divergente bloqueia, invalida confirmação e orienta preparar nova revisão.
- Não enviar ao provedor novo silenciosamente nem reutilizar chave antiga para manter destino anterior. Não iniciar nova chamada automática, apagar originais ou invalidar login global por mudança legítima de provedor.
- Preservar snapshot exato, originais, retry/cancelamento, conta/agente/versão/clear/StrictMode e guardas copiar/exportar.

## Testes e entrega

1. Guardar hashes/baseline; registrar RED da reprodução intacta.
2. Acrescentar testes novos para ausência de persistência quando troca antecede confirmação, troca durante espera dos headers, configuração inválida e nova revisão bem-sucedida após troca legítima. Destino inalterado envia normalmente. Nenhuma autorização adicional para editar testes existentes é concedida neste repasse; oito adaptações prévias continuam restritas ao escopo original.
3. Corrigir produção e tornar reprodução/novos testes verdes, inspecionando headers/corpo do fetch mockado.
4. Executar os novos testes, todos unit/components/agentes, unit/agentes_copia_externa_b33b3b.test.js e integrações agentes_copia_externa_b33b3b/agentes_api_revisao/agentes_api_validacao/ia_rotas_autenticacao. ESLint --max-warnings=0 dos alterados; NODE_USE_SYSTEM_CA=1 npm run build; suíte completa `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` no frontend.
5. Conferir SYSTEM_PROMPTS, hashes protegidos, 228 cadeias expect e diff completo; git diff --check. Salvar logs novos; atualizar conclusão, TASKS e TESTS_SPEC com resultados reais e pendências. Devolver para revisão independente; não se declarar aprovado.
