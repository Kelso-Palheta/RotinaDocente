# Gemini — diagnóstico de espera na geração

Os registros do servidor local mostram uma resposta 503 em cerca de 2,8 s e, depois, uma geração encerrada em 91 s. O gateway possui limite explícito de 90 s, confirmando que a mensagem genérica “Gemini não respondeu” do segundo caso corresponde à espera que atingiu esse limite. Isso não comprova a causa interna da demora no Google.

Uma consulta sem credencial ao endpoint oficial de modelos respondeu HTTP 403 em 1.813 ms, resultado esperado sem autenticação. A conexão básica estava disponível naquele momento; esse teste não verifica a chave do professor nem a capacidade de geração do modelo.

Mudanças: Gemini 3.1 Flash-Lite como padrão em novas sessões; Gemini 3.8 permanece disponível e escolhas explícitas não são substituídas. Timeout informa modelo, limite de 90 s e preservação do rascunho. Falhas de conexão e cancelamento recebem mensagens distintas, inclusive durante leitura da resposta. Nenhuma informação bruta, causa privada ou chave é devolvida. Sem retry, fallback, ampliação do tempo de espera ou consumo de chave real nesta validação.

Quatro testes novos cobrem padrão, seleção explícita, timeout, rede e cancelamento. Testes antigos preservados. O resultado operacional depende da disponibilidade do provedor; a alteração não é uma garantia de que pedidos Free nunca falharão.

Atualizar a página carrega o novo padrão. Caso o formulário atual continue no 3.8, é possível selecionar Flash-Lite manualmente, preservando o material aberto na página.

Alterações locais, sem publicação, commit ou push.
