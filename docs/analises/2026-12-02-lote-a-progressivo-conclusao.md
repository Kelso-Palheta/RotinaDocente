# Lote A — Todos os níveis · progressivo no Revisar sozinho — Conclusão (atualizada pós R1–R3)

Data: 02/12/2026. Entregue localmente conforme o plano `docs/plans/2026-12-02-questoes-multijogo-progressivo.md` e o repasse corretivo `docs/prompts/2026-12-02-antigravity-progressivo-correcao-r1.md` (Lote A separado antes do Lote B). **Sem commit, push, deploy, alteração de `frontend/firestore.rules`, dependências novas, dados reais ou chamadas de IA.** Aguardando segunda revisão independente e homologação autenticada em 390px/rede lenta.

## 1. Correções da revisão R1–R3 (02/12/2026)

- **R1 — Reforço legado (`schema === 1`) com `repetirSessaoId` + `usarTodas: true` (`frontend/src/aplicacao/revisao-autonoma/RevisaoAutonomaService.js`):**
  - Eliminado `.slice(0, null)` no ramo final `schema === 1` e no fallback de jogos. Agora, quando `repetirSessaoId` e `usarTodas: true` são combinados em sessões legadas (`schema === 1`), o servidor seleciona todos os erros elegíveis até o limite operacional `MAX_QUESTOES_SESSAO = 60` (rejeitando HTTP 422 se exceder 60 erros, se não houver erros elegíveis ou se ultrapassar `LIMITE_BYTES_SESSAO = 900_000`), valida que `questoes.length >= 1` antes de gravar, mantém idempotência (`requestId` + assinatura), isolamento por vínculo/conta, ausência de gabaritos futuros e retomada `GET` com HTTP 200.
- **R2 — Arredondamento proporcional determinístico pelos maiores restos (`frontend/src/dominio/revisao-autonoma/selecaoProgressiva.js`):**
  - Especificado e implementado o método proporcional determinístico de Hamilton com pesos inteiros exatos `PESOS_PROGRESSIVOS = { facil: 3, medio: 2, dificil: 1 }` (desempate `facil → medio → dificil`), fixando apenas os níveis saturados quando `tentativa[n] > disp[n]`.
  - Exemplos em acervo abundante (`100/100/100`): `4 → 2/1/1`, `5 → 2/2/1`, `6 → 3/2/1`, `10 → 5/3/2`; ausência de capacidade redistribui proporcionalmente apenas sobre os níveis restantes sem enviesar fáceis a cada iteração; `usarTodas: true` preserva exatamente a composição real do acervo.
- **R3 — Prévia pela quantidade efetiva com acervo > 60 (`frontend/src/components/revisao-autonoma/RevisaoAutonoma.jsx`):**
  - O planejamento de fases (`contagensProg`) e a composição prevista (`composicaoPrevista`) passam a usar `quantidadeEfetivaValida` (`totalDesafios >= 1 && totalDesafios <= MAX_QUESTOES_SESSAO && totalDesafios <= quantidade`), e não `!excedeLimiteSessao`. Com 65 questões liberadas e 6 escolhidas (`usarTodas` desligado), a prévia exibe `2 fases` (`última fase parcial com 2 desafios`) e `3 fáceis, 2 médias e 1 difícil`, gravando snapshot de 6 questões; `Usar todas as questões disponíveis` permanece desabilitado na UI e rejeitado com HTTP 422 no servidor sem gravar sessão.

## 2. Limite operacional `60`, orçamento `900_000` bytes e medições por formato

- **Distinção explícita:** `MAX_QUESTOES_SESSAO = 60` é um **limite operacional** de questões por sessão, não derivado automaticamente do orçamento de bytes do documento Firestore (`LIMITE_BYTES_SESSAO = 900_000`). Ambas as proteções são validadas antes de persistir; sessões abaixo de 60 questões cujo documento serializado ultrapasse `900_000` bytes são rejeitadas com HTTP 422.
- **Ordem global vs. exploração intrafase na Plataforma V2:** o snapshot persistido (`sessao.questoes` e `fases`) é ordenado globalmente `facil → medio → dificil` com última fase parcial via `planejarFasesPorQuantidade`; dentro de uma mesma fase, a exploração livre das estrelas pelo aluno foi preservada sem impor novo bloqueio físico de movimentação.

Medições executadas via serviço real em `docs/evidencias/2026-12-02-lote-a-progressivo-r1/medir-payloads.mjs` (saída integral em `medicoes-payload.jsonl`):

| Caso / Formato | Modalidade | Perfil | Quantidade | Bytes medidos | % de 900.000 B |
|---|---|---|---:|---:|---:|
| `v2_curta_1` (`multipla_escolha`) | Plataforma V2 | Curta | 1 | 1.127 | 0,13% |
| `v2_curta_25` (`multipla_escolha`) | Plataforma V2 | Curta | 25 | 18.238 | 2,03% |
| `v2_curta_26` (`multipla_escolha`) | Plataforma V2 | Curta | 26 | 18.946 | 2,11% |
| `v2_curta_60` (`multipla_escolha`) | Plataforma V2 | Curta | 60 | 43.253 | 4,81% |
| `v2_longa_60` (`multipla_escolha` + img) | Plataforma V2 | Longa | 60 | 170.333 | 18,93% |
| `quiz_curta_60` / `quiz_longa_60` | Quiz | Curta / Longa | 60 | 104.463 / 485.703 | 11,61% / 53,97% |
| `pares_curta_60` / `pares_longa_60` (4 pares) | Associação | Curta / Longa | 60 | 186.357 / 534.837 | 20,71% / 59,43% |
| `ordenacao_curta_60` / `ordenacao_longa_60` (5 itens) | Ordenação | Curta / Longa | 60 | 119.063 / 458.363 | 13,23% / 50,93% |
| `extremo_40_validas_acima_bytes` | Plataforma V2 | Densa (40 itens válidos) | 40 (< 60) | > 900.000 (rejeitado) | Rejeição HTTP 422 real |

## 3. Verificações executadas após a edição final (evidências em `docs/evidencias/2026-12-02-lote-a-progressivo-r1/`)

- **Novos testes TDD (`red-novos.log` RED `11 failed | 13 passed (24)` → `green-novos.log` GREEN `3/3` arquivos, `24/24` testes):**
  - `tests/unit/selecao_progressiva_r2_cotas.test.js`: 15/15 aprovados (`1..12` em `100/100/100`, bancos assimétricos, níveis ausentes, sorteio sem reposição e `usarTodas`).
  - `tests/integration/revisao_autonoma_lote_a_r1_r3.test.js`: 7/7 aprovados (R1 HTTP → serviço → persistência/retomada/idempotência/auth, conclusão V2 em `1/25/26/60` com última fase parcial e `100` pts/acerto, rejeição `> 60` e rejeição `> 900_000` bytes).
  - `tests/unit/components/revisao-autonoma/LoteACorrecaoR3.test.jsx`: 2/2 aprovados (UI → HTTP → serviço → snapshot com acervo 65, prévia 2 fases/composição 3-2-1 e bloqueio/rejeição `usarTodas`).
- **Dirigidos Revisão Autônoma (`green-dirigidos.log`):** **16/16 arquivos aprovados, 120/120 testes aprovados** (preservando 100% de `selecao_progressiva.test.js`, `revisao_autonoma_progressiva.test.js`, `MultiniveisProgressivo.test.jsx`, `SelecaoConteudo.test.jsx` e `ResgateSelecao.test.jsx`).
- **Suíte completa (`cd frontend && npm test -- --maxWorkers=2`, `suite-completa.log`):** **639 arquivos aprovados | 7 ignorados (emulador)**, **3.086 testes aprovados | 15 ignorados**, **0 falhas** (testes ignorados não contam como aprovados).
- **Build Next.js (`cd frontend && npm run build`, `build.log`):** exit `0`.
- **ESLint (`lint.log`) e `git diff --check` (`diff-check.log`):** 0 erros (2 warnings pré-existentes de `<img>` em `RevisaoAutonoma.jsx:516`); `git diff --check` exit `0`.
- **Emulador Firestore local (JDK portátil em `/tmp/rotina-seguranca-v3/emulador/jdk-21.0.13.1+2-jre/Contents/Home`, `--project demo-rotina-progressivo`):**
  - Smoke direto do Lote A com `FirestoreStore` + `RevisaoAutonomaService` reais (`smoke-emulador-lote-a.mjs` / `smoke-emulador-lote-a.log`): exit `0` (`s5` em `2/2/1`, `s60` em `60 questões / 15 fases` com acervo 65, e reforço R1 `schema === 1` + `usarTodas: true` retomado com 2 erros).
  - Suíte dos 7 arquivos `*_emulador.test.js` (`emulador.log`): **6 arquivos (10 testes) aprovados** (`aula_gamificada_j3_emulador.test.js`, `registro_firestore_transacao_v3.test.js`, `revisao_capacidade_emulador.test.js`, `revisao_progressivo_emulador.test.js`, `revisao_tematico_firestore.test.js`, `revisao_transporte_100_emulador.test.js`) e **1 falha não relacionada ao Lote A** em `tests/integration/aula_gamificada_lote_b_emulador.test.js:32` (`contenda real do SDK com 30 respostas simultâneas` com `10 ABORTED: Transaction lock timeout.` no emulador).
- **Integridade (`baseline-hashes.txt`):** `shasum -a 256 -c` **21/21 `OK`** para `frontend/firestore.rules`, todos os testes anteriores preservados e todas as evidências originais de `docs/evidencias/2026-12-02-lote-a-progressivo-revisao/`.

## 4. Pendências em aberto

- **Segunda revisão independente** desta correção R1–R3 antes de qualquer publicação.
- **Homologação autenticada em navegador real (390px e rede lenta):** pendente.
- **Lote B — Adaptação automática multijogo (`specs/QUESTOES_MULTIJOGO_AUTOMATICAS_SPEC.md`):** pendente em etapa separada, sem implementação nesta entrega.
