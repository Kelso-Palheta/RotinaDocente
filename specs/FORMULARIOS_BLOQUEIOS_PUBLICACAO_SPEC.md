# Correção dos bloqueios de publicação/exclusão

Autorização: corrigir e publicar após validações. Nenhuma exclusão ou envio real para homologação.

- Duplicação bloqueada consulta todas aplicações canônicas do mesmo proprietário/formulário/turma dentro da transação, inclusive anteriores sem lock. Estado efetivo/prazo revalidado; override explícito continua permitido. Lock comum lido/escrito serializa publicações simultâneas, mesmo quando consulta vazia. Não confiar no cache da interface nem somente no último ID do lock.
- Exclusão somente sem respostas e sem rascunhos. Existência de rascunho é consultada transacionalmente; concorrência com salvar/enviar lê aplicação e é serializada com exclusão. Retornar409 orientando encerrar quando há conteúdo; nunca apagar respostas/rascunhos para facilitar exclusão. Autorização precede listagens; revisão revalidada.
- Replay de operação cuja aplicação foi excluída retorna409 explícito, nunca sucesso com aplicacao:null. Snapshot/recibo existentes não são apagados.
- Testes novos: sequência Aaberta→overrideB→encerrarB→C bloqueada; legado semlock; escopo por conta/turma; drafts preservados e concorrência real; replay excluído. Testes antigos e suas asserções preservados. Adaptar mocks antigos para consultas transacionais somente mediante autorização específica.
