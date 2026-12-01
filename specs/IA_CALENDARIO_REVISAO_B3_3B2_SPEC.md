# IA-03 B3.3b2 — Cópia textual revisada na importação do Calendário

29/11/2026. Estado: **implementado e validado em TDD (aguardando revisão independente)** — relatório em `docs/analises/2026-11-29-ia03-b3-3b2-conclusao.md` e evidências em `docs/evidencias/2026-11-29-ia03-b3-3b2/`. Baseline B3.3b1 anterior: 2632 aprovados, 11 ignorados, zero falhas; gate `/api/assistencia-ia` fechado (`habilitado: false`), sem publicação.

## Escopo e evidência atual

`components/calendario/ImportPlanejamentoModal.jsx` já usa revisão visual B3.1 antes de OCR, mas `extrair()` resolve headers e envia diretamente `{text,disciplina,anoLetivo}` ao POST `/api/calendario/importar`. A rota autenticada concatena esses campos ao prompt sem declaração de revisão textual. Depois da resposta, o professor revisa tópicos e salva separadamente. Essa última revisão não substitui conferir o texto antes de enviá-lo ao provedor.

Lote delimitado: modal, rota e novos domínio/painel/coordenação indispensáveis. Preservar parsers/OCR aprovados, `validarConteudosImportados`, geração de IDs locais, revisão de tópicos/duração, modos mesclar/substituir e fluxo de salvamento atual. Não reescrever repositório/agenda, planejamento anual, notas ou outros endpoints.

## Experiência e fonte original

1. `Extrair conteúdos` passa a abrir revisão em memória, sem buscar credenciais e sem chamar IA/OCR. Se revisão visual ainda estiver aberta, manter bloqueio atual; concluir OCR nunca inicia organização automaticamente.
2. Mostrar cópia externa editável de texto e disciplina e ano letivo explícito do destino, separado da identificação local da turma/professor. O ano é opção contextual assinada, não autoriza escolher outro destino. Não enviar nome/id da turma, professor, nome do arquivo, identificadores ou original em campo alternativo.
3. Manter texto original e fonte do arquivo intactos. Editar cópia não altera textarea original. Cancelar revisão volta à fonte; falha mantém fonte e cópia válidas para retry explícito. Limite da cópia: 60000 caracteres de texto e 200 de disciplina; mostrar contagem/erro e permitir recorte manual da cópia, sem truncar silenciosamente nem perder texto local longo. Limites de arquivo/OCR existentes permanecem.
4. Confirmação começa desmarcada. Qualquer edição de cópia/opção invalida confirmação. Troca de fonte/arquivo/turma/ano/conta ou fechar/reabrir modal invalida revisão e resultados pendentes. Mesmo texto idêntico em novo arquivo deve ser nova origem/versionamento.
5. Ação final explícita envia somente cópia conferida. Trava síncrona impede duplo clique; cancelar/fechar durante pedido aborta e descarta resultado. Não repetir automaticamente nem trocar modelo/provedor. Retorno é prévia de tópicos editável, nunca salvamento/publicação automático.
6. Salvar continua ação separada com validação atual, modos existentes e tratamento de erro que preserva tópicos. Não adicionar persistência da cópia, confirmação, pixels ou texto bruto em storage/banco/histórico.

## Domínio e fronteira HTTP

Criar domínio puro específico `frontend/src/dominio/calendario/revisaoImportacaoIA.js` (nome sugerido), com snapshot canônico explícito de `{text,disciplina,anoLetivo}` e declaração `revisaoConteudo` versionada/escopo `calendario-importacao`/confirmado/digest. Reutilizar `serializarJsonCanonico`/`calcularImpressaoDigitalSnapshot` de B2.1 sem alterar seus escopos redacao/adaptacoes ou seus painéis existentes. Ano: aceitar valor numérico inteiro de quatro dígitos ou string de quatro dígitos, canonizando explicitamente; usar ano letivo vigente do modal. Sem coerção de objetos/arrays para string ou ano implícito diferente. Disciplina vazia usa fallback controlado `Geral`, conforme comportamento anterior; texto vazio/fora do limite falha local e HTTP. Documentar defaults e canonização iguais no cliente/servidor.

POST real `/api/calendario/importar` exige declaração válida por padrão, sem modo público permissivo. Sem declaração → `400 CONTENT_REVIEW_REQUIRED`; snapshot divergente → `400 CONTENT_REVIEW_MISMATCH`; declaração inválida ou escopo/versão/confirmação inadequados falham pré-provedor com código controlado. Texto/opções inválidos mantêm validação pré-IA. Autenticação Firebase/Django, Origin/Host, revogação, BYOK e respostas privadas continuam independentes da revisão.

Projetar por lista fechada somente os campos revisados no prompt. Extras de identidade, documento, original, instrução de sistema ou `messages`/`contents` não podem compor chamada externa. Não encaminhar declaração, digest ou identidade local ao provedor. Preservar SYSTEM_PROMPT atual, formato JSON, temperatura/max_tokens e validação de tópicos/respostas/provedor. Nenhum conteúdo bruto/sentinela/chave em logs/erros. Revisão comprova correspondência da cópia, não anonimização, consentimento ou adequação contratual.

## Origem, cancelamento e concorrência

Capturar conta com namespace pela sessão canônica, turma, ano, disciplina/contexto, versão de fonte e operação; revalidar sem depender somente de rerender depois de cada await (headers, fetch, JSON) e antes de aplicar tópicos/invocar salvamento. Resposta/erro/finally antigos não podem alterar rascunho ou liberar operação nova. Troca de sessão sem rerender durante headers ou rede deve impedir próximo envio/aplicação. Usar `contaEsperada` e `AbortSignal` no resolvedor de headers.

Fonte e cópia ficam separadas; refs/estado usados para atualização devem permanecer consistentes sem lançar erros de domínio dentro de updater/renderização. Fechamento/reabertura invalida callbacks anteriores; efeito de conta deve limpar dados do contexto anterior. Salvamento iniciado usa origem capturada/persistência canônica; não trocar destinatário consultando conta nova após await nem anunciar sucesso em modal novo. Não prometer rollback de escrita já iniciada; preservar garantias existentes e documentar limites.

## Testes existentes — autorização específica recebida em 29/11/2026

Usuário autorizou somente:
- Declaração nas fixtures HTTP de `tests/integration/calendario_importacao_segura.test.js` (pedidos válidos; texto inválido preservado).
- Declaração no `PAYLOAD_CALENDARIO` de `tests/integration/ia_rotas_autenticacao.test.js`; demais payloads/provas auth intactos.
- Cliques de revisão/confirmação necessários em `tests/unit/components/calendario/ImportPlanejamentoSeguro.test.jsx`.

Autorização recebida em 29/11/2026. Nenhuma alteração de asserção, timeout, skip, tópicos, nota ou outros testes está autorizada. Capturar baseline/AST e comprovar todas as asserções preservadas; helpers de fixture usam domínio real, sem desligar validação. Conflitos adicionais exigem autorização própria.

## Aceite e continuidade

TDD novo de domínio, POST real e modal: ausência/divergência de revisão bloqueia antes da IA, cópia conferida chega ao transporte, original/identidade não; confirmação invalida; upload/OCR não organiza/salva; cancelamento/troca de sessão/contexto/modal e retry sem duplicação; fonte e tópicos persistem nos erros do mesmo contexto. Preservar B3.1 OCR e B3.3a/b1; lint/build/suíte completa após última edição. Não usar chave/dado/IA real.

B3.3b3–b5, minimização visual e decisão C permanecem pendentes; não alterar gateway/agentes/apresentações ou habilitar motor universal. Sem dependências novas, banco/migrações, billing/Storage, commit/push/deploy ou mensagens externas.
