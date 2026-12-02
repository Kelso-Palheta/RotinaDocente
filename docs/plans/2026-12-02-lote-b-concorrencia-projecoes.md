# Plano — Desacoplamento de recebimento e projeções concorrentes (Lote B)

Data: 02/12/2026. Baseado em `specs/AULA_GAMIFICADA_LOTE_B_SPEC.md`, `docs/analises/2026-12-02-diagnostico-concorrencia-emulador.md` e `docs/analises/2026-12-02-diagnostico-concorrencia-revisao.md`.

## 1. Objetivo
Eliminar a contenção síncrona nos 4 documentos compartilhados da sala durante `AulaGamificadaService.responder()`, preservando integralmente autorização, idempotência, isolamento, avanço/encerramento/reinício e sincronização de notas no Diário.

## 2. Desenho técnico
1. **`EstadoLeituraService.js`:**
   - Adicionar suporte explícito a transações de escrita privada de resposta (ex.: opção `{ atualizarProjecoes: false }` no ramo `responder()`), mantendo a leitura e validação de `sala` e `projecoes/agregados` (`503` em caso de corrupção) sem enfileirar escritas em `sala` nem em `projecoes/*`.
   - Adicionar consolidação idempotente para `estado(professor)` quando `sala.fase === 'pergunta'` (ou quando houver resposta confirmada ainda não refletida), lendo `participantes` e `respostas` e atualizando `agregados`, `publica`, `docente` e `versaoLeitura` em transação única apenas se houver diferença em relação ao agregado atual (0 escritas quando não houver delta novo).
2. **`AulaGamificadaService.js`:**
   - `responder()` passa a executar apenas 2 escritas privadas (`respostas/{rodada}_{escopo}` e `participantes/{id}`), mantendo idempotência por `recibos[chaveRecibo]`, prazo, rodada e pontos.
   - `comandar()` mantém leitura canônica direta de `participantes` e `respostas` e reconstrói todas as projeções a cada transição de fase/rodada.

## 3. Novos testes TDD (antes da implementação)
Criar `tests/integration/aula_gamificada_concorrencia_projecoes.test.js` e `tests/integration/aula_gamificada_concorrencia_emulador.test.js` cobrindo:
- 30 respostas simultâneas no emulador local concluindo sem rejeição (`0` `ABORTED: Transaction lock timeout`), com integridade de todos os 30 recibos, pontos e `respondentes` após `estado(professor)`.
- Idempotência (replay do mesmo `requestId` após consolidação e antes da consolidação).
- Falha e retry de resposta mantendo consistência.
- `comandar()` (`encerrar_rodada`, `revelar`, `proxima`, `encerrar_sala`) simultâneo ou imediato após respostas sem depender de projeção pré-consolidada, incluindo sincronização de notas em sala avaliativa.
- Recuperação após falha simulada na consolidação de projeções.
- `estado(aluno)` mantendo `<= 8` leituras, `0` listagens e `0` escritas.

## 4. Autorização necessária antes de editar `src/` ou testes existentes
Conforme `AGENTS.md`, dois testes existentes possuem asserções acopladas ao modelo síncrono anterior e não podem ser alterados sem autorização específica do usuário:
- `tests/integration/aula_gamificada_custo_leitura_v2.test.js:10`: `expect(resposta.escritas).toBe(6)` (passará a `2`).
- `tests/integration/aula_gamificada_lote_b_emulador.test.js:18,32`: `expect(...versaoLeitura).toBe(3)` e `expect(...versaoLeitura).toBe(31)` (passará a incremento por consolidação em lote).
