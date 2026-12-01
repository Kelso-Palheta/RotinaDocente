# Antigravity — IA-03 B3.3b4a: proteger origem da correção IA

Leia integralmente AGENTS.md, specs/RULES.md, PRD.md, TESTS_SPEC.md, `specs/IA_ATIVIDADES_ORIGEM_B3_3B4A_SPEC.md` e `docs/plans/2026-11-30-ia03-atividades-origem-b3-3b4a.md`.

Implementar escopo delimitado no hook useEntregas: capturar conta/atividade/recorte/entrega/versão e bloquear aplicação tardia de resultado/erro/callback após troca de conta, contexto ou desmontagem. Guardar antes de setDoc e depois de esperas; duplo clique/finally antigos não afetam operação nova. Preservar notas, histórico, penalidade falsa, sincronização, correção manual e contrato Firestore. Não confundir bloqueio do resultado local com cancelamento de envio externo já iniciado.

**Autorização específica recebida em 30/11/2026 (“Autorizo”), registrada na spec/TASKS.** Pode acrescentar somente fixtures de sessão/contexto auth aos casos de correção IA de PenalidadeLegada.test.jsx e useEntregasManual.test.jsx. Preservar todas as verificações de notas, histórico, correção manual, penalidades, payloads e erros. Não pedir novamente essa autorização nem ampliar o escopo. Não introduzir bypass para conta ausente.

TDD RED/GREEN; regressões, lint/build/suíte completa, hashes/AST e diff check conforme plano. Não alterar gateway/utilitário de correção/imagens/auth global/regras/notas. Sem dependências, IA real, dados reais, commit/push/deploy/gate. Preservar mudanças alheias. Atualizar documentação/pendências e entregar evidências para revisão independente. B3.3b4b (gateway/revisão textual e visual), B3.3b5 e C permanecem pendentes.
