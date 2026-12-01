# Antigravity — Corrigir dois achados da revisão B3.2b

Leia `docs/analises/2026-11-28-ia03-b3-2b-revisao.md` e o contrato `specs/IA_IMPORTACAO_IDENTIFICAVEL_B3_2_SPEC.md`. Entrega original: 14 testes novos e 48 regressões passam independentemente, mas quatro reproduções novas falham. B3.2b ainda não aprovado.

1. **P1: colunas vazias viram nota de outra coluna.** Em `frontend/src/dominio/diario/importacaoSimuladoLocal.js`, não normalizar TAB como espaço antes de analisar colunas nem remover posições vazias. Casos `ANA LUCIA;;8`, `ANA LUCIA| |8` e `ANA LUCIA\t\t8` hoje geram nota 8 sem origem inequívoca. Estrutura multicoluna ambígua exige organização/correção explícita; preservar ausências e zero. Cobrir pares válidos, TAB, vazios, ordinal opcional e liberação manual após revisão. Não escolher outro número por heurística.
2. **P2: coluna nome=nota derruba modal.** `atualizarRevisaoSegura` executa transformação que pode lançar dentro do updater React; o catch externo não a captura quando React reduz estado na renderização. Corrigir em `ImportarSimuladoModal.jsx` com tratamento recuperável, rascunho/mapeamento válido preservados e erro acessível. Permitir corrigir coluna e seguir; não remover a validação de colunas distintas. Preservar guardas de origem/conta, concorrência, confirmação e cancelamento. Evitar efeitos colaterais em updater/renderização.

Reproduções novas do chat, **NÃO ALTERAR**:
- `tests/unit/importacao_simulado_b32b_revisao.test.js` (3 casos).
- `tests/unit/components/diario/ImportacaoSimuladoB32bRevisao.test.jsx` (1 caso).

Preservar os testes entregues e as 17 asserções dos dois testes antigos já adaptados sob autorização. Adicionar cobertura em arquivos novos para as correções. Nenhuma nova alteração de teste existente está autorizada por este prompt. TDD: confirmar RED atual, corrigir somente implementação necessária, demonstrar GREEN dos quatro casos e novos testes.

Executar testes B3.2b/reproduções/regressões B3.2a/Diário/notas, lint sem warnings, build e suíte completa após última edição produtiva. Guardar hashes e logs sem sobrescrever provas anteriores, atualizar TASKS/TESTS_SPEC e relatório de conclusão com histórico/pendências. Se modificar fronteira OCR/leitor/rede, repetir prova real sintética pertinente; se não, explicitar alcance da prova já recebida. Retornar para revisão independente.

Sem nova dependência, dados reais, IA real, segredos, banco/migrações, cobrança/Storage, commit/push/deploy ou mensagens externas. Helpers legados e domínio canônico de notas permanecem intactos; B3.3/RN-73/C fora do lote, gate fechado.
