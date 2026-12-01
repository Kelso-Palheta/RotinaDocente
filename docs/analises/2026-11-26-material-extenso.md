# Apresentações — materiais extensos

O bloqueio de 24 mil caracteres era aplicado ao documento extraído inteiro, embora esse limite corresponda ao trecho de uma geração. O texto era descartado ao ultrapassá-lo. Agora a leitura local aceita até 2 milhões de caracteres e organiza o material em partes de até 24 mil, mantendo todos os caracteres originais na página.

O professor escolhe uma parte, revisa o texto e pode editá-lo. Trocar de parte exige nova confirmação de revisão; as edições de cada parte são preservadas enquanto a página estiver aberta. A interface deixa explícito que somente o trecho escolhido será enviado ao Gemini. O original não é alterado; nenhum resumo, envio em lote ou chamada IA acontece durante a divisão. Novo arquivo/falha limpa o contexto anterior.

O limite de arquivo permanece em 15 MB e o orçamento da API em 24 mil caracteres por pedido. Não houve ampliação de cobrança, ativação de serviços ou mudança do tratamento de PDFs escaneados. Os trechos ficam em memória, sem persistir automaticamente o material integral; após recarregar a página, é preciso anexar novamente.

Validação: quatro testes novos cobrem preservação integral/Unicode, limites, escolha de trecho, edição por parte, revisão renovada e envio somente do trecho escolhido. No navegador, PDF textual sintético de 73.075 caracteres foi dividido em quatro partes, com extração real pelo PDF.js. Desktop/celular sem overflow ou exceções JavaScript; zero chamadas Gemini. Fixture de captura removida antes do build. Evidências em [`../evidencias/2026-11-26-material-extenso/`](../evidencias/2026-11-26-material-extenso/).

Suíte completa: 2.274 aprovados, 10 ignorados preexistentes; lint e build aprovados. Testes antigos preservados. Alterações locais, sem publicação, commit ou push.
