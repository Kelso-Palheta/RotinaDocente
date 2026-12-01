# Antigravity — B3.1: corrigir isolamento do OCR entre contas

Leia `docs/analises/2026-11-28-ia03-b3-1-revisao.md`, spec B3 e AGENTS.

Reprodução nova em `tests/unit/components/ConsumidoresOCRB31IsolamentoRevisao.test.jsx`: dois cenários falham com hook/orquestrador reais. NÃO editar esse teste nem os testes entregues.

1. Vincular preparação/sessão visual à conta/contexto de origem. Em `confirmarOCR`, não capturar a conta nova e atribuí-la ao arquivo antigo. Antes de obter credenciais/enviar, comparar origem com sessão ativa real, inclusive quando não houve rerender. Propriedade explícita não pode ocultar troca da sessão central; respeitar namespaces Firebase/Django e falhar fechado na ausência de identidade.
2. Interromper OCR multipágina quando conta/contexto/alvo mudar durante qualquer página. Verificação precisa ocorrer antes de cada fetch e após awaits relevantes, não somente na aplicação final/progresso. AbortSignal ou callback de validade efetivo podem compor a solução; não iniciar próxima página após invalidação. Nenhuma resposta antiga libera operação mais nova.

Escopo principal: `frontend/src/hooks/ai/useRevisaoArquivoOCR.js`. Se precisar ajustar `frontend/src/aplicacao/ai/orquestradorOCRRevisado.js`, preservar consumidores/contratos anteriores e testar regressões B2.2. Não resolver mockando validador, alterando asserções, removendo suporte de conta ou relaxando autenticação.

TDD RED/GREEN com reprodução preservada; adicionar cenários novos para reatribuição de conta antes da confirmação, troca entre páginas e cancelamento sem rerender. Reexecutar 11 testes B3.1, B1/B2.1/B2.2, autenticação, limites/retomada e regressões dos quatro consumidores. Lint/build do delta e relatório honesto.

Cinco testes antigos de upload continuam sem autorização para edição: os cenários listados no relatório B3.1 em MaterialFalhaSeguro, MaterialVisual, ImportPlanejamentoSeguro, CorrecoesRevisaoInterface e GeradorIA. Manter seus conflitos separados; não afrouxar implementação para passarem.

Sem executar B3.2/B3.3/C, alterar notas/persistência, ativar revisão global/gate, instalar dependências, usar dados reais ou IA real, commit/push/deploy. Atualizar conclusão/TASKS e retornar ao chat para revisão independente.
