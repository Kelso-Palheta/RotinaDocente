# Pacote A — revisão das 24 fixtures autorizadas

28/11/2026. Revisão do chat após retorno do Antigravity.

## Escopo e conferências

- Lista fechada: `docs/evidencias/2026-11-28-ia03-fixtures/arquivos-autorizados.json`.
- Verificador independente executado nesta rodada: 24 arquivos alterados e zero arquivos com asserções alteradas contra o baseline anterior à autorização. As cadeias AST de `expect` permanecem idênticas.
- Inspeção das fixtures de rotas, headers client-side e OCR: identidade sintética, Origin/Bearer, namespace e propriedade da chave estão no setup. Cenários sem chave preservam rejeição e zero extração/chamada; casos manuais e `headers:{}` continuam sem IA. Nenhum novo skip/todo/only identificado nos 24 arquivos.
- Conferência de whitespace do diff dos 24 arquivos: sem erros.
- Gate `/api/assistencia-ia` continua fechado. Nenhum código de aplicação foi alterado pelo chat nesta revisão.

O verificador de asserções não prova por si só a correção de mocks; a inspeção complementa esse controle. Os testes adversariais reais do adapter/headers foram executados na revisão anterior (65 testes novos e cinco reproduções); as fixtures legadas não substituem esses cenários.

## Validação final

Suíte completa independente de confirmação: **525 arquivos aprovados/5 ignorados; 2464 testes aprovados/11 ignorados; zero falhas**, exit0. **Pacote A aprovado tecnicamente no ambiente local**, no recorte de autenticação e fixtures autorizadas. Build/lint já tinham sido validados na etapa de código; esta adaptação toca somente testes e documentação.

## Pendências preservadas

Pacote B (dados pessoais, textos livres e imagens/OCR), rotas fora do recorte e análise contratual IA-03 continuam pendentes. Aprovar autenticação não autoriza enviar dados sensíveis nem abrir o gate. Sem instalação, migração, segredo real, chamada real ao Google, commit, push ou deploy.

## Intermitência observada e preservada nas evidências

A primeira execução completa apresentou2463 aprovados/11 ignorados/1 falha em `ImportacaoAnualModulo.test.jsx`, cenário de abrir o plano após salvamento. O arquivo passou isoladamente (2/2) e a repetição completa passou (2464/2464 executados). Não houve ajuste de código ou teste entre as execuções. Os hashes do teste e de `ModuloPlanejamento.jsx` coincidem com o baseline da auditoria anterior; isso indica arquivos diretos inalterados, sem provar causa ou ausência de influência indireta. Registrar investigação separada de timing/navegação do planejamento; não esconder a primeira falha nem alterar timeout/teste sem autorização.

Evidências: `suite-revisao-primeira-execucao.txt`, `importacao-anual-isolada.txt`, `suite-revisao-confirmacao.txt`, `verificador-revisao-final.txt` e baselines existentes. Conferência AST:24 arquivos adaptados,718 asserções preservadas,zero asserções alteradas. O chat não alterou código de aplicação nem testes nesta revisão.

Essa aprovação encerra o lote A de autenticação, não as questões de dados/contrato, a intermitência registrada ou a liberação comercial. Gate IA-03 permanece fechado e nada foi publicado.
