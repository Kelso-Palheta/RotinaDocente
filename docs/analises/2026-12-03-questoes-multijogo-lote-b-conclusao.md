# Conclusão Local — Questões Multijogo Lote B + Padrão de 4 Alternativas (03/12/2026)

## 1. Escopo Entregue (apenas local; sem commit/push/deploy)
- **Especificações atualizadas:**
  - `specs/QUESTOES_MULTIJOGO_AUTOMATICAS_SPEC.md`: contrato do Lote B, schema da família de variantes (`familiaId`, `origemQuestaoId`, `hashFonte`, `variantes`) e rotas `/api/aula-gamificada/questoes/retroativo`, `/api/aula-gamificada/questoes/[id]/adaptar` e `/api/aula-gamificada/questoes/[id]/variantes/aprovar`.
  - `specs/TESTS_SPEC.md`: casos unitários, de integração, contrato e UI do Lote B.
- **Domínio (`frontend/src/dominio/aula-gamificada/`):**
  - `variantes.js`: reutilização canônica por formato para os 9 jogos (`multipla_escolha`, `pares`, `ordenacao`, `resposta_aberta`), `gerarVariantesDeterministicas`, `resolverQuestaoParaModalidade`, `validarPadraoQuatroAlternativas` e `prepararPreviaRetroativaAcervo` (sem inventar distratores nem ordem alfabética arbitrária).
  - `geracao.js`: esquema de exemplo de IA atualizado para 4 alternativas (`A–D`).
- **Aplicação e Infraestrutura (`frontend/src/aplicacao/` e `frontend/src/infraestrutura/`):**
  - `AdaptacaoVariantesService.js`: preparação agrupada fora de transação Firestore, descarte de resposta tardia por divergência de revisão/hash, aprovação separada da origem (`aprovarVariantes`), prévia retroativa (`previaRetroativa`) e preservação da origem sem chave ou em falha de IA.
  - `GeminiVariantesGateway.js`: adaptador BYOK sem persistência de chave em banco/fila.
  - `AulaGamificadaService.js`: preparo determinístico no `salvarQuestao`, aprovação da variante de origem no `revisarQuestao` sem autoaprovar variantes derivadas de IA, resolução de variantes aprovadas no `criarSala` e delegação dos 3 métodos de variantes/retroativo.
  - `RevisaoAutonomaService.js`: `catalogo` e `criarSessao` resolvem variantes aprovadas por formato via `resolverQuestaoParaModalidade` sem duplicar contagem lógica em `conteudos`.
  - `httpServidor.js` e `runtimeServidor.js`: exposição dos endpoints REST no roteador `api/aula-gamificada/[...partes]`.
- **Interface (`frontend/src/components/aula-gamificada/`):**
  - `api.js`: clientes `adaptarQuestaoVariantes`, `aprovarVariantesQuestao` e `buscarPreviaRetroativaQuestoes`.
  - `PainelVariantesMultijogo.jsx` e `BancoQuestoes.jsx`: exibição da prontidão por formato (`Pronta`, `Aguardando revisão`, `Pendente`, `Contexto insuficiente`), aviso de complementação para questões legadas com `< 4` alternativas, botão de aprovação conjunta de variantes e retry restrito aos formatos `pendente`.

## 2. Evidências e Verificações Executadas
- **Integridade de baseline:** `shasum -a 256 -c docs/evidencias/2026-12-03-questoes-multijogo-lote-b/baseline-hashes.txt` -> `5/5 OK` (`frontend/firestore.rules`, `frontend/package.json` e os 3 testes do Lote A preservados).
- **Testes dirigidos Lote A + Lote B:** `8` arquivos aprovados (`37` testes aprovados):
  - `tests/unit/questoes_variantes.test.js` (`4/4`)
  - `tests/integration/questoes_adaptacao_automatica.test.js` (`2/2`)
  - `tests/contract/questoes_variantes_acesso.test.js` (`1/1`)
  - `tests/unit/components/MultijogoAdaptacaoUI.test.jsx` (`2/2`)
  - `tests/unit/selecao_progressiva.test.js` (`6/6`), `tests/unit/selecao_progressiva_r2_cotas.test.js` (`15/15`), `tests/integration/revisao_autonoma_progressiva.test.js` (`4/4`), `tests/unit/components/revisao-autonoma/MultiniveisProgressivo.test.jsx` (`3/3`).
- **Emulador Firestore real (`demo-rotina-multijogo` com JDK 21 portátil):** `2/2` arquivos aprovados (`4/4` testes: `aula_gamificada_concorrencia_emulador.test.js` e `central_formularios_emulador.test.js`, `EMU_EXIT=0`).
- **Build, Lint e Diff:**
  - `npm run build` (`BUILD_EXIT=0`, 57/57 páginas geradas).
  - `npm run lint` (`LINT_EXIT=0`, `0` erros e `27` warnings pré-existentes).
  - `git diff --check` limpo (`exit 0`).
- **Suíte completa Vitest:** `660 passed | 7 failed | 10 skipped (677)` arquivos e `3159 passed | 10 failed | 20 skipped (3189)` testes. Todas as `7` suítes com falha são pendências anteriores da Central de Avaliações R1/R2 (`C-R8` nos 4 testes do Portal + 3 testes de revisão R1/R2), sem regressões do Lote B.
