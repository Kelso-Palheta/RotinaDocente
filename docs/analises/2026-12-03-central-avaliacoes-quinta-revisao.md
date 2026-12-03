# Central de Avaliações — quinta revisão independente (R4)

03/12/2026. Revisão delimitada a C-R11 (JSON tardio de salvar/publicar) e C-R5 Portal (página vazia com continuação), mais regressões das revisões anteriores. **Correções R4 confirmadas nos cenários verificados; aceite global/publicação ainda pendentes.** Nenhuma fonte produtiva, teste existente, dependência, nota ou dado real alterado nesta revisão.

## Evidência de correção

- Página docente revalida montagem e identidade/recurso depois de obter headers, fetch e consumoJSON, antes de setFormulario/retorno. PublicarFormulario ignora resultado após desmontagem. Reprodução de JSON tardio deA após trocaB/403 não restaura dados/recibo.
- Portal considera cursor mesmo com lista vazia; continuação explícita preserva cursor em erro, permite retry, deduplica aplicação e descarta resposta de sessão antiga. Teste integra serviço→handlerHTTP→Portal com215 revogados e1 ativo, atravessando orçamento real de10 rodadas sem polling automático.
- Casos anteriores de wrapper Django, revogar/encerrar→ver resposta, edição não salva, conta trocada e paginação entre professores continuam aprovados nos dirigidos.

## Verificações independentes

- Central:24 arquivos aprovados,1 falhou,1 ignorado; **51 testes aprovados,1 falhou,2 ignorados**. Falha é o simulador antigo de paginação sem contrato de cursor. Log `docs/evidencias/2026-12-03-central-avaliacoes-quinta-revisao/dirigidos.log`.
- Quatro arquivos antigos do Portal:4 falhas/4 aprovações; as falhas são mocks de fetch globais/sequenciais que não distinguem a nova API independente. Log `portal-antigos.log`. Não são classificadas como sucesso nem removidas.
- Build Next independente:EXIT0 (`build.log`). Lint independente:EXIT0,0 erros/27 avisos (`lint.log`). `git diff --check`: aprovado.
- Baselines SHA-256 conferidos:9/9 apresentações/Central e5/5 multijogo.
- Emulador R4 do autor:2/2 declarados; não repetido nesta revisão de mudanças de apresentação, pois testes do servidor não foram alterados por R4 e não há novo defeito de persistência reproduzido. Homologação autenticada real segue pendente.
- Suíte global não repetida: há falhas conhecidas de fixtures do lote multijogo e seus dois RED de reserva/replay, separados deste aceite local.

## Cinco adaptações — autorizadas e aplicadas após a revisão

| Arquivo | Escopo exato proposto |
|---|---|
| `tests/unit/components/aluno/BoletimFalhaSecao.test.jsx` | Mock por endpoint: formulários recebem lista vazia válida; contagem de retry continua exigindo2 chamadas de boletim, sem contar a nova API. Preservar alertas e retenção de nome/dados. |
| `tests/unit/components/aula-gamificada/PortalJogosAtividadesCiclo.test.jsx` | Mock separado de formulários; exigir1 consulta de boletim por endpoint. Preservar todas as abas, links, presença/ausência e erro de jogos. |
| `tests/unit/components/redacao/PortalHistoricoRedacoes.test.jsx` | Mock de formulários independente e contagem das2 chamadas de boletim; preservar histórico completo, parcial, erro e retry das redações. |
| `tests/unit/components/revisao/PortalRetencao.test.jsx` | Sequência de respostas pertence somente ao boletim; API de formulários não consome mockResolvedValueOnce do boletim. Preservar nota6,00 depois da falha e alerta de tokens. |
| `tests/integration/central_formularios_revisao_paginacao.test.js` | Somente fixture/store simulado deve implementar ordenação/cursor real por item compatível com o cursor externov2; manter exatamente20 itens na primeira página e10 na segunda. Não relaxar quantidades nem trocar erro por sucesso fictício. |

O AGENTS.md proíbe alterar testes existentes sem autorização. Após a revisão, o proprietário autorizou expressamente as cinco adaptações. Foram aplicadas somente as fixtures descritas, com todas as asserções originais literalmente preservadas e9/9 testes dos cinco arquivos aprovados. Validação ampliada registrada em `2026-12-03-central-fixtures-autorizadas.md`. Não tocar nas quatro fixtures multijogo nem em seus defeitos nesta autorização.

## Pendências

As cinco fixtures já foram autorizadas/corrigidas; aceite global do módulo ainda exige validações pertinentes e homologação autenticada professor→publicação→aluno→envio→recebimento, seguida de revisão de publicação/índices. R4 não autoriza deploy, retroativo, lançamento de notas ou mudanças em outros lotes. Sem commit/push/deploy nesta revisão enquanto verificações conhecidas falham.
