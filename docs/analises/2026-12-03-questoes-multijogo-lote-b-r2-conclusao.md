# Conclusão Local — Questões Multijogo Lote B, Correção R2 (03/12/2026)

## 1. Correções Implementadas (`M-R5`, `M-R9`, `M-R10`, `M-R6`, `M-R8` e Regressões HTTP/BYOK)
Sem commit, push, deploy, novas dependências ou alterações em produção/notas/regras globais.

- **Regressões HTTP/BYOK restauradas (`frontend/src/components/aula-gamificada/api.js`, `httpServidor.js`):**
  - Removido `incluirBYOK: true` de `salvarQuestao` em `api.js` (mantendo `ApiCliente.test.js` `5/5` GREEN: nenhum segredo BYOK trafega em `POST /questoes`).
  - Restaurado `POST /questoes` em `httpServidor.js` para `service.salvarQuestao(ator, body)` (`aula_gamificada_http.test.js` `8/8` GREEN).
  - Orquestração automática fora da transação realizada via `adaptarQuestaoVariantes` em `BancoQuestoes.jsx` e `GeradorIAQuestoes.jsx` quando houver chave BYOK no cliente, descartando atualização se desmontado ou se a conta mudar e preservando a origem em qualquer falha.
- **M-R5 (`AdaptacaoVariantesService.js`):**
  - Deduplicação concorrente compartilhada por `store` (`emVooPorStore` em `WeakMap`) somada à **reserva atômica persistida antes da IA** (`reqPath`, `estado: 'em_andamento' | 'falha' | 'concluida'`, `TTL_RESERVA_MS = 120_000`) sem I/O de IA dentro de transação e sem segredos no Firestore.
  - Duas instâncias distintas de `AdaptacaoVariantesService` no mesmo `store`/Firestore executam exatamente `1` chamada de IA e devolvem `409` em divergência de payload mesmo em voo.
- **M-R9 (`AdaptacaoVariantesService.js`, `api.js`, `PainelVariantesMultijogo.jsx`):**
  - Aprovação agora exige e valida `versoesVariantes` (`versaoVariante` + `hashVariante` de conteúdo) para cada formato aprovado; substituição concorrente após a prévia vista resulta em `409` e exige nova conferência.
  - Idempotência de `aprovarVariantes` vinculada ao payload completo (`expectedRevision`, `formatos`, `edicoes` e `versoesVariantes`).
- **M-R10 (`GeminiVariantesGateway.js`):**
  - Substituído `correta` obsoleto por `respostaCorreta` e incluído `criterioOrdenacao` canônicos na serialização da questão original, com esquema de saída explícito para os 4 formatos sem adivinhar fatos ou ordem alfabética.
- **M-R6 (`AulaGamificadaService.js`):**
  - Edição de legado com `< 4` **ou `> 4`** alternativas (ex.: 2, 3, 5, 6) preservada sem truncar e validando gabarito (`exigirQuatro: false`); padrão obrigatório de 4 alternativas (`A–D`) mantido em criações novas e geração IA.
- **M-R8 (`PainelVariantesMultijogo.jsx`):**
  - Editor real de alternativas + radio de gabarito (`multipla_escolha`), campos esquerda/direita preservando IDs (`pares`), critério + sequência canônica ordenada por `respostaCorreta` (mesmo quando `itens` físico está embaralhado) + botões ↑/↓ (`ordenacao`), comprovado ponta a ponta em `tests/unit/components/MultijogoEdicaoVariantesUI.test.jsx`.

## 2. Prova Real no Emulador Firestore (`demo-rotina-multijogo-r2`)
Arquivo: `tests/integration/questoes_multijogo_emulador_real.test.js` (log em `docs/evidencias/2026-12-03-multijogo-r2-emulator.log`):
- Persistência real com `firebase-admin` + `FirestoreStore`: questão com 4 alternativas e `imagem` ocupa `< 15 KB` (zero `undefined`, imagem única preservada sem duplicação nas variantes).
- Deduplicação entre 2 instâncias reais contra o mesmo Firestore (`1` chamada IA), bloqueio `409` em divergência de payload e `409` em aprovação sem `versoesVariantes` atual.
- Ciclo completo em salas reais no emulador para **todos os 9 jogos** (`quiz`, `memoria`, `associacao`, `ordenacao`, `equipes`, `herois`, `tabuleiro`, `natacao`, `acerte_perde`): `criarSala` → `comandar(iniciar)` → `entrar` → `estado` sem vazamento de `respostaCorreta`/`gabarito` (e 4 alternativas nos 6 jogos de múltipla escolha) → `responder` (inclusive carta-a-carta em `memoria`) → `comandar(encerrar_rodada)` → `comandar(revelar)` → `comandar(ranking)` com pontuação > 0 confirmada no servidor.

## 3. Verificações e Inventário de Testes Antigos (sem autorização de edição)
- **Testes dirigidos R2 + Lote B + Lote A + HTTP/BYOK (`14/14` arquivos, `64/64` testes GREEN):** `MultijogoEdicaoVariantesUI`, `questoes_multijogo_segunda_revisao` (`5/5`), `questoes_multijogo_revisao_b` (`7/7`), `questoes_variantes` (`4/4`), `questoes_adaptacao_automatica` (`2/2`), `questoes_variantes_acesso` (`1/1`), `MultijogoAdaptacaoUI` (`2/2`), `questoes_multijogo_nove_jogos_emulador` (`1/1`), `ApiCliente` (`5/5`), `aula_gamificada_http` (`8/8`) e os 4 arquivos do Lote A (`28/28`).
- **Emulador Firestore (`demo-rotina-multijogo-r2`):** `3/3` arquivos (`5/5` testes GREEN: `questoes_multijogo_emulador_real`, `aula_gamificada_concorrencia_emulador`, `central_formularios_emulador`, `EMU_R2_EXIT=0`).
- **Build, Lint, Diff e Hashes:** `npm run build` (`EXIT=0`), `npm run lint` (`0` erros, `27` warnings pré-existentes), `git diff --check` limpo e SHA-256 `5/5` (multijogo) + `9/9` (apresentações/Central) `OK`.
- **Suíte completa Vitest (`--maxWorkers=2`):** `667 passed | 10 failed | 11 skipped (688)` arquivos e `3169 passed | 25 failed | 21 skipped (3215)` testes.
- **Inventário dos 4 testes antigos da Aula Gamificada que aguardam autorização para atualização de fixture (2–3 alternativas → 4 alternativas `A–D`):**
  1. `tests/integration/aula_gamificada_banco.test.js`: ampliar fixture `multipla_escolha` de 2/3 para 4 alternativas mantendo todas as asserções de criação, edição, revisão e incompatibilidade de modalidade.
  2. `tests/integration/aula_gamificada_complementos_revisao.test.js`: ampliar fixture inicial em `salvarQuestao` para 4 alternativas mantendo todas as asserções de presença vs. respondentes e proteção de IDs/embaralhamento.
  3. `tests/integration/aula_gamificada_jogos.test.js`: ampliar fixture base para 4 alternativas preservando os 9 testes dos jogos, idempotência, concorrência, revelação e isolamento.
  4. `tests/unit/aula_gamificada_medicao_leituras.test.js`: ampliar fixture usada no setup para 4 alternativas preservando todas as medições de leituras.
  *(Observação: os outros 6 arquivos com falha pertencem à Central de Avaliações/Portal R4: `BoletimFalhaSecao`, `PortalJogosAtividadesCiclo`, `PortalHistoricoRedacoes`, `PortalRetencao`, `central_formularios_revisao_paginacao` e `CentralFormulariosQuartaRevisao`.)*
