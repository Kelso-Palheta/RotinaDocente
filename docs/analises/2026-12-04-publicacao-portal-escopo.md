# Publicação no Portal: escopo e registros inalterados

## Resultado

A publicação atual respeita a turma escolhida no modal. O botão da turma e o botão do cabeçalho passam a turma atual como seleção inicial. A API processa somente as turmas recebidas e, quando informado, o subconjunto explícito de alunos (`alvos`). Não foi reproduzida expansão automática para outra turma nesse fluxo.

Há republicação de dados inalterados: a publicação normal envia todos os alunos das turmas selecionadas, sem comparar o conteúdo acadêmico com o snapshot já publicado. Cada aluno com acesso válido recebe novo PATCH e novo `atualizadoEm`, mesmo que suas notas sejam idênticas. Isso explica parte da impressão de “publicar tudo”.

## Evidências do código

- `frontend/src/app/diario/page.js`: cabeçalho e `TurmaView` abrem o modal com `turmaInicialId: turmaAtual.id`; a ação `publicar` envia exatamente `selecionadas`. A assinatura registrada em `publicacoes[periodo]` serve para estado da publicação; não filtra alunos alterados.
- `frontend/src/components/diario/PublicarNotasModal.jsx`: estado inicial usa `turmaInicialId || 'todas'`; seleção “Todas as turmas deste ano” é explícita. Publicação normal envia `alvos: null`; repetir falhas informa somente os pares turma/aluno com erro.
- `frontend/src/app/api/publicar-notas/route.js`: linhas79–87 montam tarefas de todos os alunos recebidos; linhas102–120 registram acesso e fazem PATCH sem leitura/comparação do snapshot publicado. Publicação por bimestre usa máscara do bimestre e recuperação do semestre; outros bimestres permanecem. Publicação anual envia o conjunto anual completo.
- “Ver resultado / repetir falhas” reabre com `todas`, mas inicialmente mostra o resultado e oferece repetir somente falhas. Ao escolher “Nova publicação”, essa seleção ampla permanece; vale revisar esse detalhe numa futura correção de UX.

## Reprodução sintética

`tests/integration/portal_publicacao_investigacao.test.js`:

1. Turma103 com dois alunos, corpo idêntico publicado duas vezes: quatro PATCHs, nenhum GET de comparação; payloads acadêmicos idênticos, desconsiderando `atualizadoEm`.
2. Corpo com turmas103/104: quatro alunos processados. Corpo com `alvos` restrito a um aluno103: somente um PATCH.

`tests/unit/components/PortalPublicacaoEscopo.test.jsx`: seleção inicial103 envia somente103; escolha explícita de Todas envia103/104.

Também preservado o teste existente `diario_publicacao_recorte.test.js`, que verifica a máscara por bimestre. Cinco testes desses três arquivos aprovados. Rede, autenticação e alunos são sintéticos; nenhuma nota real publicada.

## Próxima mudança sugerida

Criar prévia de publicação por turma/período/aluno que compare conteúdo acadêmico normalizado com o snapshot publicado, ignorando timestamps voláteis. Mostrar novos/alterados/sem alteração e gravar somente os dois primeiros, com revalidação de revisão na confirmação e contagens separadas. Preservar limpezas legítimas, zero versus ausência, isolamento por IDs, outros períodos e repetição de falhas. Revisar a seleção inicial de “Nova publicação” após reabrir resultado antigo.

Essa mudança não foi implementada: a autorização desta etapa pediu investigar o Portal. O envio opcional ao Diário continua separado da publicação.
