# Correção dos bloqueios de formulários

Autorizado corrigir e publicar o conjunto local após validações. Alterações anteriores do workspace foram preservadas.

## Correções

1. Publicação com bloqueio consulta todas aplicações canônicas do proprietário/formulário/turma dentro da transação. O lock compartilhado continua sendo lido e escrito para serializar publicações concorrentes. Não depende do último ID, de cache da UI ou de índice previamente preenchido. Override deliberado continua permitido.
2. Exclusão verifica proprietário antes de listagens e revalida revisão/proprietário em transação. Respostas impedem exclusão; qualquer rascunho encontrado por consulta transacional também impede, retornando409 e orientando encerramento. Nenhum rascunho/resposta é apagado para liberar operação. Consulta de rascunhos inclui documentos fora do roster canônico.
3. Replay de publicação cuja aplicação foi excluída retorna409, mantendo recibo e snapshot anteriores para auditoria; nunca retorna sucesso com aplicacao:null.

## Testes e revisão

Novos testes de regressão mostraram RED dos bloqueios e passaram após correção. Emulador Firestore real validou Aaberta→overrideB→encerrarB→nova bloqueada, legado semlock, preservação de rascunho, retry excluído, publicações simultâneas e corrida salvar rascunho/excluir. O atraso inicial foi busca de credenciais ADC antes da conexão; a fixture recebeu certificado sintético efêmero local, mantendo prazo30s e asserções. Reexecução aprovada em5,58s.

Revisão independente aprovada. A consulta exata de três igualdades foi verificada em produção com IDs fictícios sem conta: aceita/0documentos; não requer índice adicional nem lê notas reais.

Usuário autorizou especificamente adaptar apenas mocks de consultas transacionais em central_formularios_publicacao e central_formularios_exclusao. Patch revisável em2026-12-04-mocks-consultas-transacionais.patch. Todas as asserções desses testes foram preservadas. Demais alterações de testes já estavam presentes quando o conjunto foi recebido; não foram reescritas por esta correção.

Nenhuma exclusão, envio de resposta, lançamento no Diário ou publicação acadêmica real foi usada para homologar. Gates e deployment finais serão registrados em docs/evidencias/2026-12-04-bloqueios-formularios/validacao.json.

## Entrega concluída

Commitcfe1d10 enviado atomicamente à branch de trabalho e master. Produção `dpl_HY4DEAYnRBduYTNnB3dWxmEj2iza` READY; alias https://rotinadocente.vercel.app conferido. Smoke20/20 inclui DELETE sem sessão401, sem exclusão real. Suíte3306aprovados/28ignorados (711arquivos/17ignorados),zero falhas; lint0erros/27avisos anteriores; build e emulador aprovados. Registro final documental enviado somente à branch de trabalho, mantendo o código validado de produção intacto.
