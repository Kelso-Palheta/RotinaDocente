# IA-03 B3.3b1 — Plano de contenção nas fronteiras de adaptações

> **Executor:** Antigravity, usando `executing-plans`. Revisão independente neste chat.

**Objetivo:** autenticar quatro rotas ainda sem proteção comum, sanitizar fronteiras e preservar editor/extração existentes.

**Arquitetura:** reutilizar autenticação e resposta privada IA; parser multipart com orçamento real em adaptador isolado; editor com headers assíncronos e origem imutável. Sem motor de IA novo nem mudança de nota/persistência.

**Stack:** Next.js, React, Web Streams, Vitest/Testing Library e parsers já instalados.

## 1. Baseline

Ler AGENTS, RULES/PRD/TESTS_SPEC, `specs/IA_FRONTEIRAS_RESTANTES_B3_3B_SPEC.md` e relatório B3.3a. Inspecionar as quatro rotas, `EditorVisualQuestao`, `validarImagemServidor`, `ImagemPedagogicaBuilder`, `obterHeadersAutenticadosIA`, sessão canônica e aliases/formats do parser. Confirmar chamadores ativos/dinâmicos e identificar fallback sem UI ativa.

Guardar cópias/hashes e asserções AST dos seis arquivos autorizados em `docs/evidencias/2026-11-29-ia03-b3-3b1/`. Guardar hashes dos domínios/notas/gate/helpers/rotas B3.3a e testes não autorizados relevantes. Preservar alterações alheias; sem commit/push/deploy.

## 2. RED da autenticação e sanitização

Criar `tests/integration/ia_adaptacoes_fronteiras_b33b1.test.js`. Importar POST reais de `adaptacoes/imagem`, `verificar-imagem`, `imagem-fallback`, `extrair-documento`; simular identidade verificada e I/O externo/parser controlado, não a própria autenticação.

Cobrir 401 sem token/invalidado/revogado, 403 Origin divergente/ausente, Django/Firebase válidos. As recusas acontecem antes de body/stream/formData, config IA/chave de serviço, fetch, parser ou resolução de imagem. Auth vale mesmo com BYOK válido ou chave de fallback configurada. Respostas sucessos/erros são privadas/no-store.

Upstream lança exceção com sentinelas de nome, conteúdo, base64 e URL com chave: nada em resposta/log. Preservar status/mensagens de validações controladas. Não expor payload upstream nas exceções seguras sem auditar sua origem.

Executar RED antes de implementar. Alterar minimamente as quatro rotas para reuso de `autenticarDocenteIA`/`respostaJsonPrivadaIA`, sem mudar geração, fornecedores/fallback ou parser compartilhado.

## 3. RED do orçamento multipart

Criar `tests/integration/documento_orcamento_b33b1.test.js`. Adicionar adaptador local, se necessário, em `frontend/src/infraestrutura/documentos/leituraMultipartLimitada.js`, com testes para corpo real no limite/acima de 16 MiB, header ausente/mentiroso, cancelamento e interrupção antecipada sem consumir chunks restantes. Arquivo acima de 15 MiB nunca chega ao parser. Multipart normal com aliases passa; erro sem arquivo/content-type mantém contrato; PDF servidor falha controladamente sem OCR externo. Testar DOCX sintético pelo parser real sem dados reais.

Não criar alocação ilimitada antes da checagem. Header Content-Length não é fonte confiável do tamanho real. Nenhum upload sem sessão é lido. Corrigir somente adaptador/rota, mantendo `documentExtractor` e seus consumidores intactos.

## 4. RED do editor e sessão

Criar `tests/unit/components/adaptacoes/AutenticacaoVisualB33b1.test.jsx`. Corrigir somente `frontend/src/components/adaptacoes/EditorVisualQuestao.jsx` e propagação mínima se necessária em `/adaptacoes`.

Produzir/verificar resolvem headers via função autenticada assíncrona, com identidade esperada. Testar troca de sessão SEM rerender enquanto aguarda headers/pixels e após fetch/json; resposta antiga não altera imagem/aprovação nem libera operação nova. Preservar descarte por edição da questão e documento, cleanup, duplo clique, falha com imagem anterior e retry explícito. Desenho exato local não precisa sessão IA/chave nem chama credenciais/rede. Provar uma geração/verificação legítima autenticada sem mudar payload pedagógico.

Adaptar apenas mocks/headers autorizados dos dois testes antigos do editor. Não criar bypass para fixtures com getAIHeaders vazio.

## 5. Fixtures autorizadas e regressões

Adaptar exclusivamente fixtures dos quatro arquivos de integração e dois de componente listados na spec; todas as asserções intactas. Baseline/AST devem comprovar preservação, além do diff manual de setup/mocks. Sem alteração de timeout, skip, testes puros ou validação produtiva para passar. Conflito adicional: listar arquivo/caso e retornar sem alterar.

Comandos em `frontend/`:

```sh
npx --no-install vitest run --dir ../tests ../tests/integration/ia_adaptacoes_fronteiras_b33b1.test.js ../tests/integration/documento_orcamento_b33b1.test.js ../tests/unit/components/adaptacoes/AutenticacaoVisualB33b1.test.jsx
npx --no-install vitest run --dir ../tests ../tests/integration/adaptacoes_api.test.js ../tests/integration/documento_extracao.test.js ../tests/integration/imagem_fallback.test.js ../tests/integration/imagens_adaptadas_v2.test.js ../tests/unit/components/adaptacoes/EdicaoDuranteImagem.test.jsx ../tests/unit/components/adaptacoes/RevisaoVisual.test.jsx ../tests/integration/ia_rotas_estritas_b33.test.js
npm run build
npm test
```

Também regredir demais testes visuais, revisão/conta/concorrência, B3.2a/b, extração textual e B1/B2 pertinentes; lint de todos os arquivos produtivos tocados com zero warnings; `git diff --check`. Executar após última edição, com logs e exit codes. Não alegar proof de imagem/OCR real a partir de mocks; nenhum rasterizador novo neste lote.

## 6. Entrega e pendências

Atualizar API_SPEC/RULES/TESTS_SPEC/TASKS com autenticação, orçamento e limites. Entregar `docs/analises/2026-11-29-ia03-b3-3b1-conclusao.md`: inventário/delta, RED/GREEN, provas de stream/ordem pré-I/O, seis fixtures/assertivas e hashes, regressões/lint/build/suíte e riscos.

Próximos lotes: revisão textual calendário, conversas/agentes, gateway/correção de atividades, apresentações/voz e minimização de imagens. C/termos e gate continuam separados. Não resolver esses lotes por conta própria. Sem novas dependências, IA/dados reais, segredos, migração/banco, billing/Storage, publicação ou mensagens externas.
