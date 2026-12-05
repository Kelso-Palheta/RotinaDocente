# Conferência de pendências de publicação

Existem alterações locais sobre23b18c9 em codex/estudio-pedagogico: exclusão de aplicações sem respostas, controle de duplicatas, contexto/seleção e textos de formulários, além de testes recebidos. Não equivalem à entrega359278d, já publicada anteriormente.

Gate de revisão independente reprovado:

1. Lock guarda apenas a última aplicação: A aberta, duplicarB, encerrarB, publicarC com bloqueio permiteC mesmoA aindaaberta. Publicações anteriores semlock também escapam. Exige controle canônico de todas aplicações abertas, incluindo legado.
2. Harddelete deaplicação/destinatários deixa subcoleção rascunhos com dados pessoais. Definir tratamento seguro; alternativa conservadora: impedir exclusão quando há rascunhos e orientar encerramento.
3. Operação de publicação antiga continua apontando aplicação excluída: retry pode retornar sucesso com aplicacao:null. Exigir conflito explícito.

Corrigido localmente neste check: proprietário agora é verificado antes de listar respostas/destinatários, com teste novo RED→GREEN. Revisão confirmou proteção da corrida normal enviarResposta/excluir pelo read transacional deaplicação/destinatário. Nenhum teste recebido foi alterado pelo responsável desta conferência.

Lint completo:0erros/27avisos anteriores.6testes dirigidos aprovados. Build da prévia compilou. A aprovação desses comandos não elimina os bloqueios acima. Produção preservada; nenhum commit/push/deploy produtivo dessas pendências autorizado pelo gate de revisão. Alterações recebidas mantidas no workspace.

## Resolução posterior autorizada
Os três bloqueios foram corrigidos conforme FORMULARIOS_BLOQUEIOS_PUBLICACAO_SPEC.md; revisão independente aprovada. Gates:3306testes/28ignorados,zero falhas; lint0erros/27avisos; emulador real e build aprovados. Registro final em2026-12-04-bloqueios-formularios-producao.md.
