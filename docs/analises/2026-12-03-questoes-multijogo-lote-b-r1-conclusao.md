# Conclusão Local — Questões Multijogo Lote B, Correção R1 (03/12/2026)

## 1. Correções Implementadas (`M-R1..M-R8`, sem commit/push/deploy)
- **M-R1 / M-R2 / M-R3 (`frontend/src/dominio/aula-gamificada/variantes.js`):**
  - Schema canônico único usando `respostaCorreta`, cartas de pares `{ id, texto }` e ordem por `respostaCorreta` (sem `correta: undefined` nem `ordem` fictício).
  - `hashFonteQuestao` inclui `respostaCorreta`, `imagem` e `criterioOrdenacao`; `resolverQuestaoParaModalidade` exige `revisaoFonte` e `hashFonte` compatíveis e limpa campos do tipo anterior ao aplicar a variante.
  - `RevisaoAutonomaService.publicar` sincroniza `revisaoFonte` das variantes com mesmo `hashFonte` ao incrementar `revision` por liberação de turma.
- **M-R4 / M-R5 (`AulaGamificadaService.js`, `AdaptacaoVariantesService.js`, `httpServidor.js`):**
  - Disparo automático agrupado fora da transação ao salvar questão quando há BYOK ativo, preservando a origem se a IA falhar.
  - Deduplicação concorrente (`emVoo`), verificação de idempotência/payload antes da IA (`409` em divergência), `versaoVariante` e proteção contra sobrescrita de variantes já aprovadas.
- **M-R6 (`AulaGamificadaService.js`, `geracao.js`):**
  - Criação nova (`multipla_escolha`) e prompt/validação de IA exigem exatamente 4 alternativas (`A–D`); edição de legado `< 4` alternativas é preservada sem truncar nem inventar distratores.
- **M-R7 / M-R8 (`constantes.js`, `PainelVariantesMultijogo.jsx`, `BancoQuestoes.jsx`, `api.js`):**
  - `questaoCompativelComModalidade` reconhece variantes aprovadas nos seletores de sala/planejamento.
  - Painel exibe e permite editar enunciado, conteúdo (alternativas/pares/ordem) e explicação pedagógica antes de aprovar; `BancoQuestoes` expõe botão somente-leitura **Prévia retroativa do acervo** e retomada de `pendente` / `contexto_insuficiente`.

## 2. Medições e Verificações Executadas
- **Tamanho de documento e amplificação:** questão completa com família de 3 variantes medidas no teste `questoes_multijogo_nove_jogos_emulador.test.js` ocupa `< 15 KB` (bem abaixo do limite de `1 MB` do Firestore), com `0` leituras extras no catálogo e `1` única chamada IA agrupada para preparar os formatos faltantes.
- **Testes dirigidos Lote A + Lote B + R1 (`10/10` arquivos, `45/45` testes GREEN):**
  - `questoes_multijogo_revisao_b.test.js` (`7/7`), `questoes_multijogo_nove_jogos_emulador.test.js` (`1/1` cobrindo criação nos 9 jogos e verificação de zero `undefined`), `questoes_variantes.test.js` (`4/4`), `questoes_adaptacao_automatica.test.js` (`2/2`), `questoes_variantes_acesso.test.js` (`1/1`), `MultijogoAdaptacaoUI.test.jsx` (`2/2`) e os 4 arquivos do Lote A (`28/28`).
- **Emulador Firestore (`demo-rotina-multijogo-r1`):** `2/2` arquivos (`4/4` testes: `aula_gamificada_concorrencia_emulador` e `central_formularios_emulador`, `EMU_MR_EXIT=0`).
- **Build, Lint, Diff e Hashes:** `npm run build` (`EXIT=0`), `npm run lint` (`0` erros, `27` warnings pré-existentes), `git diff --check` limpo e baseline hashes `5/5` e `9/9 OK`.
- **Suíte completa Vitest:** `660 passed | 13 failed | 10 skipped (683)` arquivos e `3155 passed | 29 failed | 20 skipped (3204)` testes.
  - **Nota sobre falhas na suíte completa:** testes antigos de Aula Gamificada (como `aula_gamificada_jogos.test.js` e `aula_gamificada_complementos_revisao.test.js`) salvam questões novas de múltipla escolha com apenas 2–3 alternativas e agora são rejeitados pelo padrão obrigatório de 4 alternativas (`M-R6`). Permanecem intactos aguardando autorização específica do usuário para atualizar essas fixtures, além das pendências anteriores da Central R2/R3 (`C-R8` e paginação).
