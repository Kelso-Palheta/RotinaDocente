# Multijogo — quatro fixtures autorizadas

03/12/2026. Autorização expressa do usuário para ampliar somente as alternativas das fixtures abaixo. Nenhuma implementação produtiva alterada nesta tarefa.

## Escopo executado

- `tests/integration/aula_gamificada_banco.test.js`: acrescentadas alternativas C/D na questão base.
- `tests/integration/aula_gamificada_complementos_revisao.test.js`: acrescentadas C/D nas duas questões de presença/rodadas.
- `tests/integration/aula_gamificada_jogos.test.js`: acrescentada D na fábrica de múltipla escolha.
- `tests/unit/aula_gamificada_medicao_leituras.test.js`: acrescentadas C/D na questão simulada de medição.

Total: nove linhas adicionadas. IDs anteriores, gabaritos e todas as asserções preservados literalmente. Comparação integral contra baseline confirmou que as únicas diferenças são inserções de alternativas C/D. Não foram alterados quantidade de rodadas, pontuação, idempotência, autorização, concorrência nem limites de leituras.

## Validação

- RED: quatro arquivos falharam, 18 testes falharam e cinco passaram.
- GREEN: quatro arquivos e 23 testes aprovados.
- Suíte completa: **680 arquivos aprovados/12 ignorados; 3204 testes aprovados/22 ignorados; zero falhas**, EXIT0, em 234,13 segundos. Os testes condicionais de emulador não são executados sem host local; os ignorados não equivalem a homologação. Resultado da árvore compartilhada, sem estender a revisão a alterações externas.
- Baselines SHA-2569/9 e5/5 preservados; `git diff --check` aprovado. Build/lint não repetidos porque esta tarefa alterou somente fixtures e documentação.
- Evidências: `docs/evidencias/2026-12-03-multijogo-fixtures-autorizadas/`.

## Pendências preservadas

Revisão independente das correções R3 de reserva/replay; estratégia de prazo do teste real dos nove jogos (padrão de cinco segundos anteriormente falhou; diagnóstico com 30 segundos passou); homologação autenticada; índices da Central; enquadramento desktop das Apresentações V2. O aceite das fixtures não aprova automaticamente esses lotes nem autoriza retroativo ou escrita em produção.

Publicação funcional dos módulos permanece separada desta adaptação de testes. Nenhum deploy nesta tarefa.

## Registro Git

Apenas as quatro fixtures, este relatório, suas evidências e as entradas específicas de especificação serão registradas. Demais alterações locais da Central, Multijogo e Apresentações permanecem fora do commit. Push da branch não equivale a deploy do site.
