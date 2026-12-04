# Publicação incremental e envio opcional ao Diário

## Resultado implementado

Conferir e publicar usa `modo:alteradas`, turma explícita e dados canônicos do servidor. Registros acadêmicos idênticos retornam **Sem alteração**, sem regravar boletim, timestamp ou acesso. Aluno alterado/novo recebe somente sua projeção; bimestre parcial preserva outros períodos e recuperação fora do semestre. Zero, ausência e limpeza são distintos. Critérios e atividades que mudam o boletim entram no diff; metadados não entram.

A fonte exibida é revalidada dentro da transação por aluno. Uma alteração acadêmica no escopo da turma após a conferência exige nova conferência; não publica versão antiga nem assume dados novos silenciosamente. Registro de acesso existente é reutilizado na mesma transação, com writes adiados até terminar os reads. Confirmações concorrentes e retry com resposta perdida convergem para um único efeito. Falha de um aluno é registrada individualmente e pode ser repetida.

Escolher Todas continua explícito. Reabrir publicação única mantém a turma; repetir falhas de uma publicação deliberada de várias turmas conserva esse escopo. Nova publicação volta à turma atual. Troca de conta invalida requisições durante carregamento/token. Quando ninguém foi publicado, a página também não regrava a turma só para atualizar metadados de publicação.

Clientes antigos sem `modo` continuam no contrato anterior, preservado para compatibilidade. O fluxo atual da tela sempre solicita o modo incremental. Testes antigos de caracterização permanecem intactos; não representam o comportamento do cliente atualizado.

## Revisão e validação

Revisão independente encontrou e corrigiu cinco grupos de falhas: escopo contraditório, metadados provocando republicação, impossibilidade de corrigir snapshot antigo inválido, troca de conta com token pendente e retry entre turmas. O ajuste final de reset por UID também foi revalidado independentemente.

Emulador Firestore real validou concorrência, retry sem mudança de updateTime inclusive acesso, alteração de1aluno, fonte stale, conta isolada e falha após preparar writes sem efeito parcial. Reexecutados também os testes reais do envio de formulário ao Diário e suas Rules. Nenhum lançamento/publicação acadêmica real foi usado para homologação.

Regras de produção antes do deploy coincidiram com origin/master. A mudança do envio ao Diário restringe os documentos de planos/recibos ao backend; publicar Rules antes de disponibilizar a API nova. Não acrescenta permissões de leitura/escrita.

Gates finais e deployments ficam em `docs/evidencias/2026-12-04-portal-incremental/validacao.json`; smoke público/privado sem sessão em `smoke.json`. Homologação acadêmica foi sintética; smoke de produção não confirma nem desfaz notas reais.

## Publicação concluída

Commit359278d integrado e enviado atomicamente em master e branch de trabalho. Rules compiladas/publicadas; hash46d8fa7033f48c0dfe40b98dbcc2bbaaeda3b902ef9c83888d12127a67981353 confere com candidato. Deploy automático `dpl_2j98pv16eiMy2dFY1NiYo5i62Lfv` em produção READY, alias https://rotinadocente.vercel.app aponta para esse deployment. Smoke19/19, sem sessão e sem escrita acadêmica.

Gates:3293testes aprovados/27ignorados,703arquivos aprovados/16ignorados,zero falhas; lint0erros/27avisos anteriores; emulador3/3; build de prévia e produção aprovados. Primeira rodada global teve timeout de5s no OCR antigo sob checks concorrentes;5/5 desse arquivo passaram isolados e toda a suíte repetida passou, sem alterar teste/prazo.
