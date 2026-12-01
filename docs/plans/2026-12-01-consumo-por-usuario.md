# Consumo por usuário — plano de implementação

**Objetivo:** atribuir estimativas instrumentadas a identidades verificadas, mantendo Monitoring e SDK local separados.
**Arquitetura:** contexto de servidor por requisição; telemetria agregada em Logging; consultas exclusivamente administrativas. Aproveitar painel/adaptadores existentes, sem banco paralelo ou novas dependências.
**Stack:** Next.js, Firebase Admin, Cloud Logging/Monitoring, Vitest.

Status: planejamento pronto; implementação delegável ao Antigravity/DeepSeek. Correção operacional de acesso separada. Reutilizar checkout atual, preservando todas as alterações de jogos em revisão.

## 1. Validar contratos e testes antes de alterar fonte
Ler `specs/CONSUMO_ADMIN_SPEC.md`, `specs/CONSUMO_POR_USUARIO_SPEC.md`, `specs/RULES.md`, `specs/PRD.md` e `specs/TESTS_SPEC.md`. Inventariar autenticação HTTP de professores/alunos, pontos de instrumentação de IA/Admin e `after()`; apresentar cobertura nominal por módulo. Identificar contextos sem ator e registrar limitações.

Criar testes novos, sem alterar os antigos: `tests/unit/consumo_usuario_contexto.test.js`, `tests/unit/consumo_usuario_telemetria.test.js`, `tests/unit/consumo_usuario_gateway.test.js`, `tests/integration/consumo_usuario_http.test.js` e `tests/unit/components/ConsumoPorUsuario.test.jsx`. Primeiro demonstrar falha por funcionalidade ausente, não por erro de import acidental.

## 2. Isolar identidade e agregar sem alterar domínio
Arquivos: novo `frontend/src/infraestrutura/consumo/contextoServidor.js`; adaptar `telemetriaServidor.js`, `firestoreAdmin.js` apenas se necessário, e os pontos de entrada autenticados identificados no inventário. Usar AsyncLocalStorage ou equivalente seguro; identidade nasce após autenticação e acompanha callbacks. Não criar store global de UID nem capturar corpo. Preservar semântica do SDK, retries e commit único das escritas.

Testar interleaving de duas identidades, callback tardio, chamada sem contexto, aluno com responsável e identidade forjada. A integração de entrada HTTP não pode mudar regras de autorização existentes. Antes de ampliar a todos os módulos, demonstrar cobertura em professor e aluno com testes de contrato.

## 3. Estender schema Logging e serviço
Arquivos: `GoogleConsumoGateway.js`, `telemetriaServidor.js`, `frontend/src/aplicacao/consumo/ConsumoService.js`, `frontend/src/apresentacao/consumo/http.js` e `runtimeServidor.js`.

Implementar whitelist de identidade mínima, chave de agregação por ator/responsável/origem/dia/módulo e lotes limitados. Validar filtros e período no servidor; construir expressão Logging com valores escapados/validados, nunca expressão livre. Reutilizar cache de Monitoring e separar cache de consultas filtradas. Testar paginação, legado, truncamento, perdas, falhas e ausência de PII. Definir esquema e parâmetros no API_SPEC antes da implementação.

## 4. Painel e acesso no menu
Arquivos: `frontend/src/components/consumo/PainelConsumo.jsx` e `frontend/src/components/Dashboard.js`; endpoint de capacidade administrativa ou contrato seguro equivalente, se necessário. Não usar perfil mutável para conceder acesso nem baixar métricas globais para usuários negados.

Adicionar tabela por identidade, filtros e cobertura, mantendo totais Google visíveis e IA separada. Testar usuário autorizado por UID com e-mail não verificado, negado, troca de conta e respostas fora de ordem. Nenhuma consulta Firestore por tecla; contadores locais não viram contadores globais.

## 5. Validar e entregar para revisão
Em `frontend/`: `npm test -- consumo_admin ConsumoAdmin consumo_usuario ConsumoPorUsuario`, depois `npm test`, lint dos arquivos alterados e `npm run build`. Registrar comandos, contagens, falhas e cobertura real. Não trocar asserts para satisfazer implementação nem editar testes antigos.

Atualizar especificações de consumo/API/regras/testes/tarefas com mudança efetivamente implementada, sem marcar testes ausentes como concluídos. Revisão independente obrigatória para autenticação e atribuição concorrente. Entrega local; sem commit, push, deploy, IAM, retenção, banco ou billing neste lote. Publicação posterior depende da revisão e de isolamento das correções urgentes dos jogos.
