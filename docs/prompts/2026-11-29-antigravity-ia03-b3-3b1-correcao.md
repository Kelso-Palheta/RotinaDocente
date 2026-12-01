# Antigravity — Corrigir revisão B3.3b1: cancelamento multipart e fixtures

Leia `docs/analises/2026-11-29-ia03-b3-3b1-revisao.md` e `specs/IA_FRONTEIRAS_RESTANTES_B3_3B_SPEC.md`. Entrega ainda não aprovada. Chat confirmou 28 testes novos e 39 regressões aprovados, duas falhas antigas de fixtures e uma reprodução adicional de cancelamento falhando.

## Correção produtiva autorizada

Em `leituraMultipartLimitada.js`, cancelamento original pode ocorrer durante `await reqLocal.formData()`, depois da remoção da escuta de leitura. A rota inicia extração sem revalidar sinal. Corrigir propagação/revalidação antes/depois do parsing e antes da extração; cancelamento deve manter `REQUEST_ABORTED`/499, não virar erro de multipart/400 nem sucesso. Nunca iniciar extrator após cancelamento. Se extrator interno já em andamento não suportar abort, descartar resultado e documentar limite.

Preservar a reprodução **sem edição** em `tests/integration/documento_cancelamento_b33b1_revisao.test.js`; confirmar RED e demonstrar GREEN. Adicionar novos cenários antes/depois do parsing e descarte de conclusão após abort, mantendo 16 MiB reais/15 MiB arquivo, autenticação pré-I/O, aliases e privacidade. Não ampliar formatos nem mudar helper compartilhado.

## Duas fixtures — autorização específica recebida em 29/11/2026

`tests/unit/components/adaptacoes/ProvaConcorrenciaVisual.test.jsx` e `tests/unit/components/adaptacoes/TrocaDocumentoVisual.test.jsx` não simulam a sessão autenticada; por isso não chegam ao fetch. Usuário autorizou acrescentar SOMENTE mocks assíncronos de sessão/headers nesses dois arquivos, preservando todas as asserções de ordenação/descarte. Executar essas adaptações junto da correção produtiva acima. Nenhuma alteração de asserção, timeout, skip ou outro teste está autorizada.

As seis adaptações anteriores continuam aprovadas somente no escopo de fixtures; nenhuma autorização para outras mudanças de testes. Não enfraquecer editor para aceitar headers vazios ou desligar auth. Capturar baseline/hashes/AST dos dois testes antes de editar e comprovar todas as asserções preservadas.

Validar testes novos, reprodução, regressões de imagens/editor/parser/B3.3a/B3.2, lint/build e suíte completa após última edição. Não alterar timeouts, skips ou assertions para mascarar falha. Se concorrência da máquina interferir, executar uma suíte completa com quantidade de workers explícita e registrar comando, contexto e eventuais falhas; não chamar rerun isolado de suíte completa verde.

Atualizar conclusão/TASKS/TESTS_SPEC e guardar logs/hashes sem sobrescrever provas anteriores. Retornar para revisão independente. Sem novas dependências, segredos/IA/dados reais, banco/migração/billing/Storage, commit/push/deploy ou mensagens externas. Gate fechado e demais B3.3b/C fora do lote.
