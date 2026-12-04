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
