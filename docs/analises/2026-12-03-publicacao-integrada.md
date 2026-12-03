# Publicação Integrada — Central de Avaliações, Multijogo Lote B e Apresentações V2 (03/12/2026)

## 1. Escopo Publicado em Produção

Concluída e publicada em produção a árvore integrada preparada anteriormente (e finalizada após o esgotamento de tokens do Codex), reunindo:
- **Central de Avaliações e Formulários (Fase 1 + R1–R4 + busca por nome):** construtor/editor de formulários pedagógicos e autoavaliações sem nota oficial ou lançamento no Diário, modelos dos Jogos Escolares (`jogos_comissao_v1` e `jogos_estudantes_v1`), seleção parcial/busca sem acentos em `PublicarFormulario`, isolamento entre contas/recursos, acompanhamento e entrega no Portal do Aluno (`/avaliacoes`, `/avaliacoes/[id]`, `/avaliacoes/aplicacoes/[id]`, `/aluno/formularios/[aplicacaoId]`, `/aluno/notas`).
- **Multijogo Lote B (R1–R3 + prazo autorizado):** geração/adaptação de variantes multijogo (`AdaptacaoVariantesService` com identidade de tentativa, `fencingToken` e assinatura completa de revisão/hash/formatos), aprovação versionada, editor por modalidade, padrão obrigatório de 4 alternativas (`A–D`) para criações novas, fluxo HTTP/BYOK separado do `POST /questoes` e prova real nos 9 jogos.
- **Apresentações V2 + Enquadramento (`S-R6`):** retomada de geração, 7 layouts pedagógicos e ajuste de enquadramento desktop/mobile (`SlideVisual.jsx`).
- **Índices Firestore:** `6` novos índices em `frontend/firestore.indexes.json` (`destinatarios` `COLLECTION_GROUP`, `formulariosPedagogicos` e `4` índices de `aplicacoesFormularios`) já implantados no projeto `dashboard-gestao-notas`.

---

## 2. Gate Pré-Publicação Executado

- **Emulador Firestore real (`demo-rotina-pub-final`, sem `--testTimeout`):** `4/4` arquivos (`6/6` testes) **GREEN** em `10,31s` (`questoes_multijogo_emulador_real.test.js`, `questoes_multijogo_r3_emulador.test.js`, `aula_gamificada_concorrencia_emulador.test.js`, `central_formularios_emulador.test.js`).
- **Suíte Vitest completa (`cd frontend && npm test -- --maxWorkers=2`):** **`682 passed | 13 skipped (695)`** arquivos e **`3208 passed | 23 skipped (3231)`** testes (`0` falhas, `SUITE_EXIT=0`). Os `13` arquivos ignorados são suítes exclusivas de emulador (com a bateria principal aprovada na execução dedicada acima).
- **Build, Lint, Diff e Scan:** `npm run lint` (`0` erros, `27` warnings pré-existentes), `npm run build` (`EXIT=0`, `57/57` rotas), `git diff --check` limpo e varredura de segredos sem achados (`NO_SECRETS_FOUND`).

---

## 3. Liberação Confirmada

- **Commit de implementação:** `40d03dfa00fa1e59eb3a6736ce06351b098fe27c` (`feat: publica Central de Avaliações, Multijogo Lote B e Apresentações V2`), enviado atomicamente para `origin/codex/estudio-pedagogico` e `origin/master` (com `master` local alinhado, sem reescrever histórico).
- **Vercel Production (`rotinadocente` / `kelso-palhetas-projects`):**
  - **Deployment ID:** `dpl_7AATWAwdWEhWJW6ep8d1tQ9r8FrU`
  - **Status:** `● Ready` (`target: production`)
  - **URL da revisão:** `https://rotinadocente-l7cex453c-kelso-palhetas-projects.vercel.app`
  - **Alias principal:** **https://rotinadocente.vercel.app**
- **Índices Firestore remotos (`dashboard-gestao-notas`):** `destinatarios`, `formulariosPedagogicos` e `aplicacoesFormularios` (4x) verificados via `npx firebase firestore:indexes`.
- **Smoke público pós-deploy (`docs/evidencias/2026-12-03-publicacao-integrada/smoke.mjs`):** **`16/16` aprovados** (`aprovados: 16, total: 16` em `docs/evidencias/2026-12-03-publicacao-integrada/smoke.json`) — 8 páginas `200` (incluindo `/avaliacoes`, `/aluno/formularios/smoke-publicacao`, `/planejamento/apresentacoes`, `/aula-gamificada`, `/aluno/revisar`) e 8 endpoints privados `401` com `Cache-Control: private, no-store`. Nenhuma conta, sala, atividade ou nota real foi modificada.

---

## 4. Acompanhamentos Mantidos em Separado

- Homologação autenticada em conta real docente/estudante (desktop/celular) e observação de consumo real pós-publicação;
- Validação real de geração/narração com chave BYOK do professor;
- Eventual retroativo em acervo real existente e ativação futura do Firebase Storage do Estúdio Pedagógico.
