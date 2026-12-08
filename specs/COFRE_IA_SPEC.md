# Cofre BYOK por conta — implementação autorizada em 2026-12-08

## Produto e limites
Opção explícita "Manter minha IA conectada nesta conta", inicialmente desmarcada. Modo temporário continua padrão. Cofre usa somente credencial própria do professor e não habilita chamadas/funcionalidades bloqueadas por IA-03. Fechar abas não exclui cofre. Sair/trocar conta encerra acesso local e requisições em voo, mantendo credencial criptografada. "Esquecer chave" exige confirmação e exclui somente a versão selecionada da conta autenticada. Nenhuma leitura/migração/exclusão de segredos legados do perfil. Nenhuma alteração em notas, respostas, rascunhos ou dados de alunos.

## Contrato HTTP
POST /api/ai/cofre, autenticação docente existente, mesma origem, JSON limitado a 8 KiB, no-store/nosniff. Corpo com operacao consultar|salvar|esquecer. Identidade exclusivamente do Bearer verificado, namespaces firebase:UID e django:ID. Nunca aceitar UID/caminho fornecido pelo cliente.
- consultar -> {config: descriptor|null}; sem descriptografar a chave.
- salvar -> {operacao:'salvar', provider, apiKey, model, versaoEsperada:null|UUID}; CAS evita substituir versão mais recente. Retorna {config:descriptor}.
- esquecer -> {operacao:'esquecer', versaoEsperada:UUID}; exclusão condicional e idempotente se ausente. Conflito 409 preserva substituição concorrente.
Descriptor público: {mode:'cofre',version:UUID,provider,model,maskedKey,updatedAt}. Nunca apiKey, segredo mestre, ciphertext, IV ou tag em resposta pública. Erros fixos, sem causa externa/segredo. Operações inválidas 400, sessão inválida 401, origem 403, conflito 409, indisponibilidade 503.

## Persistência e criptografia
Coleção privada raiz ai_credential_vault, documentos por SHA-256 da conta com namespace; cliente Firestore sem leitura/gravação. Admin exige identidade válida e ownership no serviço. AES-256-GCM, IV aleatório 12 bytes, tag 16 bytes. AAD canônica vincula schema/conta/version/provider/model; record.owner deve coincidir com identidade. Envelope guarda keyId e schema, permitindo rotação com chaves anteriores.
Segredos exclusivos do servidor: AI_VAULT_KEYS (JSON keyId->base64 canônico de 32 bytes), AI_VAULT_ACTIVE_KEY_ID. Ausência/erro não usa segredo de autenticação, conta de serviço ou chave central; falha fechada. Produção e prévia têm chaves independentes. Nenhum segredo em logs/telemetria/URL/client bundle. Descriptografia apenas para chamada autorizada de IA; sem cache remoto de segredo entre requisições.

## Transporte IA e compatibilidade
Modo temporário conserva x-user-ai-key/provider/model. Cofre usa somente x-user-ai-vault-version (UUID), provider/model públicos opcionais; mistura de chave raw e marcador de cofre é rejeitada. Resolver servidor deve verificar conta e versão atual em cada pedido. Não confiar em UID/provider/model enviados para selecionar credencial. Cofre ausente/excluído/trocado nunca faz fallback silencioso para outra chave.
Exportar resolverConfiguracaoCofreIA(request,configTemporaria=null,usuarioVerificado=null): sem marcador retorna configTemporaria sem I/O adicional; com marcador verifica docente (ou usa identidade verificada recebida de autenticarDocenteIA), rejeita aluno/anônimo/mistura, obtém credencial da mesma conta e versão, retorna config privada só ao código servidor. Exportar factory para testes com auth/service injetáveis.
Integrar todas as rotas/handlers/consumidores (texto, OCR, redação, agentes, calendários, apresentações, assistência, jogos). Recursos de extração local com headers:{} continuam sem IA. Metadados no navegador não substituem autorização do servidor.

## Cliente
Representação pública de conexão salva sem chave; armazenamento de sessão e ponte entre abas podem transportar somente esse descriptor para cofre. Bootstrap após principal verificado consulta cofre se não há conexão temporária válida; resultados tardios devem conferir conta, sessão e ciclo de vida antes de aplicar. Uma conexão temporária ativa tem prioridade e não é sobrescrita pelo bootstrap. Logout não chama excluir cofre. Configuração salva limpa draft/raw key local. Remoção invalida abas e pedidos em voo; versão recusada deve orientar reconexão/atualização. Persistir no cofre depende de consentimento explícito; nunca importa legado automaticamente.

## Aceite e testes
Novos testes (preservar existentes) para roundtrip/IVs/AAD/tag/owner/namespace/rotação/config inválida/nenhum segredo em DTO, CAS/exclusão/replay/indisponibilidade, origem/token/limite/não-enumeração/rules, resolução por rota, rejeição de cabeçalhos conflitantes, restauração após nova sessão, troca/logout/reposta tardia, modo temporário, esquecer e erros no modal. Provedores e dados sintéticos; nenhuma chave real em testes, nenhuma chamada real a IA. Revisão independente de contrato e segurança, suíte completa e build antes de commit/push/produção. Provisionamento do segredo mestre apenas depois de implementação/testes revisáveis; preservar chaves existentes ao adicionar versão.

### Compatibilidade do Estúdio
A seleção de modelo do Estúdio continua funcionando no modo cofre. Depois de resolver credencial pela identidade e versão, o handler pode aplicar somente um modelo pertencente a MODELOS_TEXTO_GRATUITOS e somente para credencial Gemini; não altera o registro criptografado nem aceita outro provedor. Cabeçalho de modelo não seleciona conta/chave e não permite fallback pago.

### Isolamento operacional
O identificador físico do registro inclui namespace de ambiente definido exclusivamente pelo servidor (VERCEL_ENV production|preview|development). Ausência no ambiente local significa development; valor desconhecido falha fechado. A mesma conta no mesmo Firebase não pode ler, substituir ou excluir registro de outro ambiente. Chaves mestras distintas continuam obrigatórias. A versão selecionada na confirmação de exclusão deve acompanhar modal→hook→serviço→CAS; não substituir pela versão relida. Época da sessão também precisa conferir em todos os awaits de autenticação, incluindo logout→login da mesma conta/versão.
