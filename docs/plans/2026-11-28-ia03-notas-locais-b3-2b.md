# IA-03 B3.2b — Plano de implementação de importação local de notas

> **Para o executor:** aplicar a skill `executing-plans` e executar tarefa por tarefa. Antigravity implementa; este chat realiza revisão independente.

**Objetivo:** importar notas identificáveis no dispositivo, com mapeamento e confirmação docente, preservando domínio e salvamento atuais.

**Arquitetura:** domínio puro para candidatos/mapeamento; adaptadores locais para documentos/planilhas; aplicação para orquestrar cancelamento e origem. O modal usa o serviço local e entrega um único lote ao callback existente, sem IA externa nem persistência adicional.

**Stack:** React/Next.js, Vitest/Testing Library, SheetJS, PDF.js e Tesseract já instalados. Sem dependências novas.

## 1. Baseline e contratos

Ler AGENTS, RULES (RN-63 e integridade de notas), PRD, TESTS_SPEC e `specs/IA_IMPORTACAO_IDENTIFICAVEL_B3_2_SPEC.md` integralmente. Inspecionar:

- `frontend/src/components/diario/ImportarSimuladoModal.jsx` e `TurmaView.jsx`.
- `frontend/src/hooks/diario/useNotas.js`, `frontend/src/dominio/diario/importacaoSimulado.js` e setter/persistência canônica efetivos.
- `frontend/src/utils/diario/importarSimuladoIA.js` (legado a desconectar, não editar).
- `frontend/src/infraestrutura/documentos/leitorDocumentoLocalOCR.js` e serviço/modal B3.2a para reuso de cancelamento/identidade; não duplicar leitor PDF nem regredir alunos.
- `tests/unit/importacao_simulado.test.js`, `tests/integration/importar_simulado_ia.test.js` e dois testes de componente abaixo.

Registrar hashes e cópias anteriores em `docs/evidencias/2026-11-28-ia03-b3-2b/`. Única autorização para alterar testes existentes: mocks de extração e etapas necessárias de mapeamento/confirmação de `tests/unit/components/diario/ImportarSimuladoModal.test.jsx` e `tests/unit/components/diario/UploadSimuladoButton.test.jsx`; preservar todas as suas verificações. Outros testes, domínio/importador legado e helper XLSX de alunos permanecem intactos.

## 2. Domínio de preparação local — RED/GREEN

Criar `tests/unit/importacao_simulado_local_b32.test.js`; executar antes do código. Implementar mínimo em `frontend/src/dominio/diario/importacaoSimuladoLocal.js`.

Casos obrigatórios: mapeamento explícito sem coluna/aba inicial autorizada; coluna nota diferente de total/atividade; vírgula decimal, zero e ausência; sem conversão de escala; fórmulas bloqueadas até revisão; edição/remoção/seleção invalidam confirmação; escolhas explícitas persistem após recálculos. Reusar domínio canônico para estados e associação exata; duplicatas entre arquivos e homônimos não desaparecem ao selecionar apenas uma linha. Sem inferência de identidade.

## 3. Leitores e orquestração local — RED/GREEN

Criar `tests/integration/importacao_simulado_local_b32.test.js`. Criar `frontend/src/infraestrutura/documentos/leitorPlanilhaSimuladoLocal.js` e `frontend/src/aplicacao/diario/importacaoSimuladoLocalService.js`.

- Leitor XLSX/XLS/CSV retorna células/abas/cabeçalhos para seleção explícita, não alunos já interpretados. CSV com delimitadores e aspas; fórmulas e células vazias preservadas para revisão.
- Documentos usam exports existentes do leitor B3.2a, não `extractTextFromDocument` com visão externa. Texto linearizado não garante colunas; exigir organização manual quando ambíguo.
- Validar limites antes de ler; todos os arquivos/páginas em ordem; cancelamento e guarda de origem antes/depois de awaits. Falha não aplica lote parcial; retry não duplica dados; sem fallback IA, headers/chave ou PII em logs.
- Testar PDF curto e misto, OCR somente em páginas visuais, encerramento worker/canvas/PDF e interrupção entre páginas/arquivos sem rerender. Reuso não autoriza reescrita global do leitor.

## 4. Consumidor e aplicação — RED/GREEN

Criar `tests/unit/components/diario/ImportacaoSimuladoLocalB32.test.jsx`. Migrar `frontend/src/components/diario/ImportarSimuladoModal.jsx` ao serviço local. Alterar `TurmaView.jsx` somente se necessário para propagar identidade/contexto; preservar contrato `onConfirm(registros)` e callback canônico. Manter botões e nomes de arquivos acessíveis.

Testar: upload não aplica; escolher aba/colunas/linha inicial; editar nome/nota; conferir bimestre/escala; candidatos bloqueados/selecionados e confirmação inicialmente desmarcada; edição/contexto invalida confirmação; notas existentes inclusive zero preservadas; roster/escala/nota alterados exigem nova conferência; origem de conta/turma/bimestre/arquivo imutável; troca de sessão sem rerender; cancelar/desmontar encerra leitura; respostas/erros/finally obsoletos não afetam operação nova; duplo clique chama callback uma vez; erro de aplicação mantém rascunho da mesma origem e não fecha modal novo.

Aplicação final revalida domínio corrente pelo fluxo existente. Não alterar cálculo/arredondamento, banco, logins ou outros bimestres. Capturar baseline dos dois testes antigos antes das adaptações autorizadas; preservar e demonstrar todas as asserções originais (ajustes de expectativas fora de escopo exigem nova autorização).

## 5. Evidências reais com dados fictícios

Criar prova em `docs/evidencias/2026-11-28-ia03-b3-2b/`: planilha sintética com duas abas, nomes fictícios, total/atividade/simulado em colunas distintas e casos zero/ausência; imagem impressa sintética nome/nota lida pelo OCR real. Capturar rede de página e workers, exercitando serviço/consumidor e mapeamento, não apenas mock do importador. Recursos estáticos OCR podem trafegar; documento/nomes/notas/nomes de arquivos/roster não podem. Registrar limites do OCR/manuscrito e da ferramenta, sem alegar prova que não foi executada. Não chamar IA real.

## 6. Validação e entrega

Comandos a partir de `frontend/`:

```sh
npx vitest run --dir ../tests ../tests/unit/importacao_simulado_local_b32.test.js ../tests/integration/importacao_simulado_local_b32.test.js ../tests/unit/components/diario/ImportacaoSimuladoLocalB32.test.jsx
npx vitest run --dir ../tests ../tests/unit/importacao_simulado.test.js ../tests/integration/importar_simulado_ia.test.js ../tests/unit/components/diario/ImportarSimuladoModal.test.jsx ../tests/unit/components/diario/UploadSimuladoButton.test.jsx ../tests/unit/importacao_alunos_local_b32.test.js ../tests/integration/importacao_alunos_local_b32.test.js ../tests/unit/components/diario/ImportacaoAlunosLocalB32.test.jsx ../tests/unit/importacao_alunos_b32_revisao.test.js ../tests/unit/importacao_alunos_b32_correcoes.test.js
npm run build
npm test
```

Também executar ESLint com zero warnings nos arquivos produtivos alterados, `git diff --check` e regressões pertinentes de persistência/isolation do Diário. Guardar logs RED/GREEN e validações finais após última edição produtiva. Baseline recebido: 2562 aprovados, 11 ignorados; não exigir contagem fixa após adicionar testes. Suíte completa deve terminar sem falhas; reportar qualquer bloqueio, sem enfraquecer cobertura.

Atualizar specs/TESTS_SPEC/TASKS/contratos necessários e entregar `docs/analises/2026-11-28-ia03-b3-2b-conclusao.md`: delta, evidências, limites, baseline das asserções adaptadas, riscos residuais e arquivos alterados. Retornar para revisão independente. B3.3/RN-73/C, helpers legados e gate seguem pendentes. Sem commit, push, deploy, migração, nova dependência, billing/Storage, segredos ou dados reais.
