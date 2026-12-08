# Operação do cofre de IA

O professor escolhe **Manter minha IA conectada nesta conta** ao salvar a conexão. A credencial é criptografada no servidor e restaura a conexão depois de fechar todas as abas e autenticar novamente. O padrão continua temporário. Sair da conta encerra o acesso local; **Esquecer chave**, com confirmação, exclui a versão salva. Uma chave temporária pode ser usada e desconectada independentemente da salva.

## Configuração do servidor

- `AI_VAULT_KEYS`: objeto JSON de identificadores para chaves aleatórias de 32 bytes em base64 canônico.
- `AI_VAULT_ACTIVE_KEY_ID`: identificador presente nesse objeto, usado para novas gravações.
- `VERCEL_ENV`: namespace confiável `production`, `preview` ou `development`; fora da Vercel, ausência significa desenvolvimento.

As duas variáveis de chave são segredos exclusivos do servidor, sem prefixo `NEXT_PUBLIC`. Produção e prévia exigem valores independentes. Nunca copiar os valores para código, tickets, logs, argumentos de comandos ou arquivos versionados. Não substituir as variáveis existentes ao fazer deploy: os registros já salvos dependem delas.

## Rotação e recuperação

Adicionar uma nova chave ao objeto, preservando as anteriores; só então selecionar seu identificador como ativo. Registros existentes continuam usando o identificador original. A implementação não recriptografa automaticamente todos os registros; não remover uma chave antiga enquanto houver envelopes que dependam dela. Usar somente um processo administrativo revisado para eventual migração.

A perda das chaves mestras impede recuperar as credenciais correspondentes. Sem recuperação do segredo mestre, é necessário um procedimento administrativo revisado para invalidar somente os envelopes afetados, restabelecer a configuração do servidor e permitir nova conexão voluntária pelos titulares. Nunca tentar recuperação pelo navegador ou por campos legados do perfil. Manter qualquer cópia de recuperação somente em gerenciador de segredos com acesso restrito.

## Diagnóstico sem expor credenciais

Verificar nomes/tipos/ambientes das variáveis, estado do deploy, código HTTP e código público fixo do erro. Não registrar corpo de cadastro, cabeçalhos de autenticação, resposta bruta do provedor nem envelope criptográfico. `409` indica versão concorrente; atualizar a conexão antes de tentar novamente. `503` pode indicar configuração criptográfica ou infraestrutura indisponível e nunca autoriza fallback para outra chave.

O Firestore permite acesso ao cofre apenas pelo servidor Admin. As regras negam leitura e escrita pelo SDK cliente, inclusive para docentes. Validar alterações de regras com o emulador usando dados sintéticos; publicar somente `firestore:rules` quando nenhuma outra mudança de infraestrutura tiver sido autorizada.
