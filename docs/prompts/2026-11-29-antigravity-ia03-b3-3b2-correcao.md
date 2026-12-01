# Antigravity — Corrigir P1 de origem no salvamento B3.3b2

Leia `docs/analises/2026-11-29-ia03-b3-3b2-revisao.md` e o contrato `specs/IA_CALENDARIO_REVISAO_B3_3B2_SPEC.md`. B3.3b2 ainda não aprovado. Chat reexecutou 78 testes direcionados (passam), lint, 100 cadeias AST e 17 hashes protegidos (intactos), mas duas reproduções novas falham.

**P1:** em `ImportPlanejamentoModal.jsx`, `salvar()` captura a conta atual no clique e inicia `onSalvar`/`salvarPlanejamento` ANTES de comparar com conta/origem da prévia. Trocar A→B sem rerender depois de gerar tópicos e antes de clicar salvar ainda chama persistência com dados antigos; aviso após await chega tarde.

Corrigir guarda de origem imutável da prévia/tópicos: conta/sessão/turma/ano precisam ser válidos antes de iniciar ambos os caminhos de gravação, inclusive sem rerender; nunca adotar a conta nova como origem do rascunho antigo. Bloquear/invalidar contexto obsoleto e orientar retorno seguro. Manter revalidação depois de awaits e impedir callbacks antigos em modal/contexto novo. Não prometer rollback de write já iniciado nem alterar repositório/garantias canônicas para mascarar a falha.

**Reprodução do chat — NÃO ALTERAR:** `tests/unit/components/calendario/CalendarioSalvarSessaoB33b2Revisao.test.jsx` (dois casos: callback próprio e caminho padrão). Confirmar RED atual, corrigir implementação e demonstrar GREEN. Adicionar cenários em arquivo novo para salvamento válido, origem inválida antes da gravação, troca durante espera e erro/retry no mesmo contexto. Preservar tópico editado, fonte original/cópia separada, mesclar/substituir e duplo clique.

Não alterar testes entregues/existentes, suas asserções, timeouts ou skips. Autorizações anteriores abrangem somente três fixtures/cliques já adaptados; não há necessidade de nova autorização para este conserto produtivo. Se surgir conflito adicional, listar arquivo/caso sem enfraquecer implementação.

Validar testes B3.3b2/reprodução/correção, Calendário/OCR/B2/B3.3a-b1, lint de arquivos produtivos, build e suíte completa após última edição com workers explícitos. Guardar evidências/hashes/AST sem sobrescrever anteriores; atualizar conclusão/TASKS/TESTS_SPEC e retornar para revisão independente.

Sem mudança de notas/banco/migração, dependências novas, IA/dados reais/segredos, cobrança/Storage, commit/push/deploy, gate ou mensagens externas. Demais B3.3b/C fora do lote.
