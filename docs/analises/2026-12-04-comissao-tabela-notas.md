# Comissão 103 e tabela de notas

## Ativação da comissão

Autorização explícita para máximo10. Na sessão docente real, aplicação da comissão organizadora da turma103 tinha cálculo ativo com máximo4/revisão2. Atualizado pela interface para10/revisão3; recarga completa confirmou persistência. Há3destinatários e0envios: não atribuir zero nem inventar nota. Não houve edição de respostas nem lançamento no Diário.

## Tabela consolidada

Especificação `FORMULARIOS_TABELA_NOTAS_SPEC.md`. Tabela semântica Aluno/Situação/Nota/Ações substitui lista de cartões; preserva consulta individual e revogação. Carregar notas consulta até50respostas por lote, Mais notas usa cursor explícito; sem polling, sem uma requisição por aluno. Pendentes mostram Não enviado, revogados sem envio não recebem zero, entregues sem consulta mostram Não carregada. Falhas preservam lotes anteriores e permitem retry.

Endpoint GET privado `/api/formularios/aplicacoes/[id]/notas` autentica proprietário antes das leituras, reaproveita paginação limitada do store, calcula no servidor e devolve somente destId/estado/nota/máximo/revisão. Não envia textos/reflexões/auditoria no DTO, não grava dados e não chama Diário. Desativado422 antes de consultar respostas; UI rejeita configuração divergente entre lotes.

## Revisão e testes

Testes novos foram RED antes da implementação; serviço/HTTP cobre autorização, DTO mínimo, paginação e zero writes; UI cobre lote/paginação, estados sem zero inventado, falha/retry, revisão divergente e descarte após desmontagem. Revisão independente identificou invalidação tardia no refresh lento: novo teste reproduziu RED; invalidação no início da atualização e bloqueio de consulta durante carregamento resolveram. Contexto/configuração atualizados remontam a tabela; respostas tardias são descartadas. Testes anteriores preservados.

## Gate aprovado

Suíte completa:691arquivos aprovados/14ignorados,3234testes aprovados/24ignorados,zero falhas,EXIT0. Lint0erros/27avisos preexistentes. Build padrão remoto READY `dpl_Dtb8pkDstpPSN7oLYfYr5tUAprrz`,57/57páginas. Diffcheck limpo e testes anteriores preservados.

## Publicação e homologação

Commit82b0bba enviado às duas branches. Produção `dpl_FT3VV2Rr5Jd5DepF4SFBVYfSZi5k` READY, alias `https://rotinadocente.vercel.app`; build padrão também aprovado em produção. Smoke17/17 aprovado, incluindo GETnotas sem sessão401/private no-store.

Na sessão docente real, comissão103 permanece máximo10/revisão3 após recarga:3alunos pendentes/Não enviado,0notas carregadas. No formulário de participação da turma103, tabela com32linhas carregou5notas em um lote, sem abrir detalhes individuais. Máximo preexistente4 desse formulário foi preservado; não confundir com máximo10 solicitado para a comissão.

Viewport390px: página390px sem overflow lateral externo,5notas mantidas. Viewport restaurado. Aba de conferência deixada aberta como entrega. Nenhuma nota foi lançada no Diário; única configuração alterada foi máximo da comissão conforme autorização. Dados de estudantes não foram registrados nas evidências além de contagens agregadas.
