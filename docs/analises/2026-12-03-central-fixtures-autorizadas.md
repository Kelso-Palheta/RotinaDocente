# Central de Avaliações — cinco fixtures autorizadas

03/12/2026. O usuário autorizou expressamente as cinco adaptações propostas na quinta revisão. Trabalho limitado a mocks/fixtures; nenhuma fonte produtiva, nota, configuração de banco, dependência ou teste de outro lote alterado nesta tarefa.

## Alterações

- `tests/unit/components/aluno/BoletimFalhaSecao.test.jsx`
- `tests/unit/components/aula-gamificada/PortalJogosAtividadesCiclo.test.jsx`
- `tests/unit/components/redacao/PortalHistoricoRedacoes.test.jsx`
- `tests/unit/components/revisao/PortalRetencao.test.jsx`

Nesses quatro arquivos, dispatcher responde à nova API `/api/aluno/formularios` com lista vazia/cursor nulo e encaminha chamadas de boletim ao mock original. Assim, as mesmas expectativas exatas de1/2 consultas continuam valendo para o boletim; sequência de falhas/retry não é consumida pela consulta independente de formulários. Asserções de notas6,00, retenção, redações, abas, links e avisos mantidas literalmente.

- `tests/integration/central_formularios_revisao_paginacao.test.js`: somente registros e store simulado receberam timestamps/cursores estáveis e fronteira exclusiva do contrato atual. O serviço continua responsável por interpretar cursor externov2. Mesmas expectativas exatas20 itens na primeira página e10 na segunda; nenhum aceite alterado.

## Validação

- RED antes da adaptação:5 arquivos falharam;5 testes falharam/4 passaram.
- GREEN dos cinco arquivos:5 arquivos/9 testes aprovados.
- Central+Portal completos dirigidos:29 arquivos aprovados/1 ignorado; **60 testes aprovados/2 ignorados, zero falhas**. Os dois ignorados pertencem ao emulador sem host nessa execução.
- Todas as asserções originais dos cinco arquivos comparadas literalmente com baseline anterior à edição e preservadas. Prova `docs/evidencias/2026-12-03-central-fixtures-autorizadas/assercoes-preservadas.json`.
- SHA-2569/9 e5/5 preservados; `git diff --check` aprovado. Build/lint do código produtivo já aprovados na quinta revisão, imediatamente anterior; não repetidos após alterações exclusivas de fixtures.
- Suíte completa:675 arquivos aprovados/4 falharam/11 ignorados; **3181 testes aprovados/18 falharam/21 ignorados**, em391,69s,EXIT1. As18 falhas pertencem exclusivamente às quatro fixtures antigas de Aula Gamificada2/3 alternativas: banco7, complementos1, jogos9 e medição1. Os dois testes de reserva/replay passaram nessa execução; revisão desse lote continua separada. Resultado da árvore local compartilhada, sem afirmar que todos os lotes foram revisados nesta tarefa.

Evidências em `docs/evidencias/2026-12-03-central-fixtures-autorizadas/`: RED, GREEN, dirigidos e suíte completa. Quatro fixtures de Aula Gamificada2/3 alternativas e revisão das correções de reserva/replay do Multijogo continuam fora desta autorização. Não afrouxar verificações desses testes nem registrar autorização implícita.

## Estado e próximos passos

C-R8 e adaptação do store de paginação resolvidos no escopo autorizado. Homologação autenticada professor→publicação→aluno→envio→recebimento e aplicação dos índices seguem pendentes para aceite/publicação do módulo. Não houve deploy ou escrita em produção. Commit/push do módulo não executados enquanto houver falhas conhecidas na árvore compartilhada e dependências da nova Central ainda estiverem locais; não publicar teste órfão de implementação nem incluir trabalho alheio.

Resultado final desta tarefa: cinco adaptações concluídas e60 testes da Central/Portal aprovados. A suíte global permanece reprovada pelas18 falhas das quatro fixtures Multijogo, que não foram alteradas. Sem commit/push: evitar incluir trabalho alheio ou publicar teste dependente de módulo ainda local com verificações globais falhando.
