# IA-03 B3.2a — Plano incremental de importação local de alunos

Fonte: `specs/IA_IMPORTACAO_IDENTIFICAVEL_B3_2_SPEC.md`. Antigravity implementa; chat revisa. Sem commit/push/deploy.

1. Ler AGENTS, RULES, PRD, TESTS_SPEC e spec B3.2. Inspecionar `ImportModal.jsx`, `importIA.js`, `importXlsx.js`, `calculos.js`, `pdfExtractor.js`, callback de inclusão de alunos e contexto real de conta/turma. Capturar baseline sem sobrescrever anteriores.
2. Criar testes novos de regras em `tests/unit/importacao_alunos_local_b32.test.js`: candidatos, normalização compatível, ambiguidade, datas e confirmação. RED antes de implementar domínio puro em `frontend/src/dominio/diario/`.
3. Criar `tests/integration/importacao_alunos_local_b32.test.js`: leitura PDF por página e worker Tesseract local, limites/ordem/cancelamento/cleanup, erro sem provedor. Adaptadores em `frontend/src/infraestrutura/documentos/`; aplicação em `frontend/src/aplicacao/diario/`. Reusar dependências, não instalar ou alterar helpers legados globalmente.
4. Criar `tests/unit/components/diario/ImportacaoAlunosLocalB32.test.jsx`; migrar somente `ImportModal.jsx` para serviços locais e revisão explícita. Preservar XLSX/CSV e callback final. Testar troca de conta/turma/arquivo, fechamento/reabertura, origem imutável e interrupção entre páginas sem rerender.
5. Demonstrar OCR real local de documento impresso sintético e capturar fronteiras de rede. Documentar recursos estáticos efetivamente carregados, sem PII em qualquer chamada externa. Não substituir prova por mock de importador.
6. Rodar testes novos/regressões de importação estruturada/Diário/acesso/notas e B1/B2/B3.1, lint/build e `cd frontend && npm test`. Não editar testes antigos; mapear conflitos exatos para autorização posterior.
7. Atualizar TASKS/TESTS_SPEC/contratos aplicáveis e entregar `docs/analises/2026-11-28-ia03-b3-2a-conclusao.md` com delta, RED/GREEN, evidência real, rede/recursos, conflitos e riscos residuais. Não executar notas B3.2b nem ativação global B3.3/C. Retornar para revisão independente.
