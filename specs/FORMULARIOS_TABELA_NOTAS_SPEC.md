# Tabela de notas no acompanhamento — 04/12/2026

Autorizado: ativar cálculo na aplicação da comissão organizadora da turma103, máximo10, sem Diário. Implementar tabela Aluno/Situação/Nota/Ações, preservando consulta individual e revogação existente. Calcular somente pela fórmula já aprovada. Não pontuar pendentes/revogados como zero.

GET privado `/api/formularios/aplicacoes/[id]/notas`, somente proprietário docente. Reutilizar paginação limitada20/padrão e50/máximo da coleção respostas. DTO contém apenas destId e notaCalculada resumida (estado, nota, máximo, revisão); nunca respostas textuais ou metadados de auditoria. Sem config ⇒422 antes de ler respostas. Retornar versão/revisão da configuração; UI recusa lote incompatível e orienta atualizar. Nenhuma escrita nesse GET e nenhuma integração com Diário.

Tabela usa destinatários já autorizados do acompanhamento. Botão Carregar notas busca lote inicial; Mais notas faz paginação explícita, sem polling e sem uma requisição por aluno. Não carregada distingue de Não enviado/Aguardando revisão/Cálculo desativado e erro; falha preserva lotes já carregados e permite retry. Atualizar acompanhamento ou alterar configuração invalida lotes/detalhes antigos. Troca de conta/recurso/desmontagem descarta resultados tardios. Controle de duplo clique síncrono. Desktop/celular com tabela dentro de rolagem horizontal própria.

Testes novos: serviço/HTTP DTO e proprietário/paginação/zero escrita; UI alunos e status, notas sem abrir respostas, paginação/erro e descarte tardio. Preservar testes antigos. Suíte completa/lint/build; revisão independente antes de publicar.
