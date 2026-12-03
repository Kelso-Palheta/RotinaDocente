# Conclusão Local — Questões Multijogo Lote B, Correção R3 (03/12/2026)

## 1. Correções Implementadas (`M-R5` Fencing e `M-R11` Idempotência, sem commit/push/deploy)

- **`M-R5` (`frontend/src/aplicacao/aula-gamificada/AdaptacaoVariantesService.js`):**
  - Identidade exclusiva por tentativa (`tentativaId` via `randomUUID()` + `fencingToken` monotonicamente crescente persistido em `reqPath`) sem gravar credenciais/segredos e sem I/O de IA dentro de transações.
  - Guarda compartilhada `emVooPorStore` agora verifica expiração do registro em voo (`TTL_RESERVA_MS = 120_000`) e divergência de revisão/hash mesmo durante tentativa em andamento (`assinaturaReq`), não coalescendo nova tentativa após TTL expirado e removendo do mapa no `finally` apenas quando `tentativaId` coincide com o registro corrente.
  - Validação atômica de posse (`possuiReservaAtual(opAtual, tentativaId, fencingToken)`) executada dentro da transação em **todas** as transições pós-IA:
    - **Falha (`catch`):** se a tentativa perdeu posse após retomada, devolve `{ questao: questaoAtual, faltantes, descartadaPorExpiracao: true, falhaIA }` sem mascarar erro e sem alterar o marcador `em_andamento` nem a questão do sucessor;
    - **Sucesso e descarte por edição (`store.transaction` final):** valida `possuiReservaAtual` antes de qualquer escrita em `questaoPath` ou `reqPath`, descartando tentativa expirada sem sobrescrever variantes ou marcador do sucessor (quer o sucessor conclua antes ou depois).
- **`M-R11` (`frontend/src/aplicacao/aula-gamificada/AdaptacaoVariantesService.js`):**
  - Na transação de reserva, divergência de `assinatura` completa (`questaoId` + `revision` + `hashFonteQuestao` + `formatosSolicitados`) ou de `assinaturaBase` sobre qualquer estado anterior (`concluida`, `em_andamento` ou `falha`) rejeita com **`409`** (`Este pedido já foi usado com outra configuração ou revisão da questão.`).
  - Edições apenas no gabarito (`respostaCorreta`) ou em enunciado/`revision` — mesmo preservando a mesma base de formatos — nunca retornam `replay: true` sobre pendências novas. Replay idêntico válido e falhas retomáveis continuam funcionando conforme contrato.

---

## 2. Novos Testes e Verificações Executadas (sem IA real, dados reais ou edição de testes existentes)

- **Reproduções R3 (`RED` → `GREEN`):** [questoes_multijogo_terceira_revisao.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/questoes_multijogo_terceira_revisao.test.js) — **`2/2` GREEN** (preservado sem alterações).
- **Novos aceites R3 e fluxo HTTP real:** [questoes_multijogo_r3_aceites.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/questoes_multijogo_r3_aceites.test.js) — **`5/5` GREEN**:
  - `A` falha na IA enquanto `B` está em voo após retomada (`+120_001ms`) → marcador/questão de `B` preservados e erro não mascarado;
  - `A` expirada conclui antes de `B` em voo → `A` descartada sem gravar questão/marcador e `B` conclui depois;
  - Dona atual falha na IA → retomada imediata sem esperar 120s (`fencingToken === 2`);
  - Edição apenas de `respostaCorreta` e divergência de formatos (em andamento e após conclusão) → `409`;
  - Fluxo HTTP real via `criarHandlerAulaGamificada` (`POST /api/aula-gamificada/questoes/:id/adaptar` + `/questoes`): `200`, `replay: true`, edição e `409` sem vazar `x-user-ai-key`.
- **Dirigidos Multijogo R3 + R2 + R1 + Lote B + Lote A + HTTP/BYOK (`16/16` arquivos, `71/71` testes GREEN):**
  - `questoes_multijogo_terceira_revisao.test.js` (`2/2`), `questoes_multijogo_r3_aceites.test.js` (`5/5`), `questoes_multijogo_segunda_revisao.test.js` (`5/5`), `questoes_multijogo_revisao_b.test.js` (`7/7`), `questoes_variantes.test.js` (`4/4`), `questoes_adaptacao_automatica.test.js` (`2/2`), `questoes_variantes_acesso.test.js` (`1/1`), `MultijogoAdaptacaoUI.test.jsx` (`2/2`), `MultijogoEdicaoVariantesUI.test.jsx` (`1/1`), `questoes_multijogo_nove_jogos_emulador.test.js` (`1/1`), `ApiCliente.test.js` (`5/5`), `aula_gamificada_http.test.js` (`8/8`), `selecao_progressiva.test.js` (`6/6`), `selecao_progressiva_r2_cotas.test.js` (`15/15`), `revisao_autonoma_progressiva.test.js` (`4/4`) e `MultiniveisProgressivo.test.jsx` (`3/3`).
- **Emulador Firestore real (`demo-rotina-multijogo-r3` / `demo-rotina-multijogo-r3-diag`):**
  - **Execução A (limite padrão `5s`, sem alterar testes):** `3/4` arquivos (`5/6` testes) GREEN (`questoes_multijogo_r3_emulador.test.js` `1/1` em `971ms`, `aula_gamificada_concorrencia_emulador.test.js` `2/2` em `12.17s`, `central_formularios_emulador.test.js` `2/2` em `4.94s`); `questoes_multijogo_emulador_real.test.js` atingiu timeout padrão de `5000ms` (`5017ms`). Log preservado em [2026-12-03-multijogo-r3-emulator-padrao.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-12-03-multijogo-r3-emulator-padrao.log).
  - **Execução B (diagnóstico CLI `--testTimeout=30000`, sem alterar testes):** `questoes_multijogo_emulador_real.test.js` **`1/1` GREEN em `11,97s`**, confirmando salvamento `< 15 KB`, deduplicação entre instâncias, aprovação versionada e partida completa nos **9 jogos** (`quiz`, `memoria`, `associacao`, `ordenacao`, `equipes`, `herois`, `tabuleiro`, `natacao`, `acerte_perde`). Log preservado em [2026-12-03-multijogo-r3-emulator-30s.log](file:///Users/kelsopalheta/Developer/RotinaDocente/docs/evidencias/2026-12-03-multijogo-r3-emulator-30s.log).
- **Build, Lint, Diff e Integridade:**
  - `cd frontend && npm run build`: **`BUILD_EXIT=0`** (`57/57` rotas)
  - `cd frontend && npm run lint`: **`LINT_EXIT=0`** (`0` erros, `27` warnings pré-existentes)
  - `git diff --check`: limpo (`0`)
  - Baseline hashes: **`5/5 OK`** (`docs/evidencias/2026-12-03-questoes-multijogo-lote-b/baseline-hashes.txt`) e **`9/9 OK`** (`docs/evidencias/2026-12-03-central-avaliacoes-fase1/baseline-hashes.txt`).
- **Suíte Vitest completa (`cd frontend && npm test -- --maxWorkers=2`):**
  - Resultado literal: **`Test Files 4 failed | 676 passed | 12 skipped (692)`** · **`Tests 18 failed | 3186 passed | 22 skipped (3226)`**.
  - As únicas `4` falhas restantes são exclusivamente as `4` fixtures antigas de Aula Gamificada (2–3 alternativas vs. padrão obrigatório `A–D` `M-R6`, preservadas sem autorização para editar): `aula_gamificada_banco.test.js` (`7`), `aula_gamificada_complementos_revisao.test.js` (`1`), `aula_gamificada_jogos.test.js` (`9`) e `aula_gamificada_medicao_leituras.test.js` (`1`).

---

## 3. Solicitações de Autorização Explícita e Pendências

1. **Adaptação das 4 fixtures antigas de Aula Gamificada (2–3 → 4 alternativas `A–D`):**
   - `tests/integration/aula_gamificada_banco.test.js`
   - `tests/integration/aula_gamificada_complementos_revisao.test.js`
   - `tests/integration/aula_gamificada_jogos.test.js`
   - `tests/unit/aula_gamificada_medicao_leituras.test.js`
   *(Mantendo integralmente todas as asserções originais.)*
2. **Estratégia de prazo/organização de [questoes_multijogo_emulador_real.test.js](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/integration/questoes_multijogo_emulador_real.test.js):**
   - O único `it(...)` concentra criação de turma/questão/variantes + `9` ciclos completos sequenciais de sala (`> 90` operações reais no Firestore Emulator), levando `7,4s–12,0s` e falhando sempre no timeout padrão de `5s` da CLI.
   - Proposta (mediante autorização específica para editar o teste): desmembrar em `beforeAll` (setup + questão + aprovação versionada) + `it.each(modalidades)` por jogo (cada caso executando em ~`1s`, dentro de `5s`), ou definir timeout explícito proporcional (`30_000`) apenas nessa suíte de integração real no emulador sem relaxar nenhuma verificação.
3. **Homologação real autenticada e produção:** retroativo real em acervo existente, chamada IA real por chave do professor e publicação continuam aguardando revisão R3, deploy de índices e autorização explícita (nenhum commit/push/deploy executado).

## Atualização da revisão independente — 03/12/2026

R3 funcional confirmada na quarta revisão, com96 testes dirigidos e2 testes de emulador aprovados no diagnóstico30s, build/lintEXIT0. As quatro fixtures antigas já foram autorizadas/corrigidas (commit1f149d6), e a suíte global anterior passou3204/zero falhas. Prazo padrão5s do teste real dos9 jogos continua pendente de autorização específica. Duas novas provas cobrem de fato pedidos divergentes enquanto IA está em voo. Ver `docs/analises/2026-12-03-questoes-multijogo-quarta-revisao.md`; sem publicação do módulo.

### Prazo do emulador resolvido com autorização
Usuário autorizou somente30s no teste dos9 jogos. Aplicado e confirmado com comando normal sem `--testTimeout`:3 arquivos/4 testes aprovados,EXIT0,11,22s. Demais bytes/asserções preservados; pendência de prazo encerrada. Homologação/publicação do pacote seguem separadas. Ver quarta revisão Multijogo.
