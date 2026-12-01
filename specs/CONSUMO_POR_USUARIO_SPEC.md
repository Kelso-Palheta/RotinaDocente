# Consumo por usuário — extensão do painel administrativo

Data: 01/12/2026. Status: implementação aprovada tecnicamente na quarta revisão local, não publicada. R3-C1 encerrado; identidade preservada até o commit nas reproduções e testes. SDK/regras pertinentes aprovados em emulador; homologação autenticada390px/rede lenta permanece pendente. Diagnóstico atual: `docs/analises/2026-12-01-quarta-revisao-jogos-consumo.md`; revisões anteriores preservadas como histórico.

## Objetivo
O administrador proprietário acompanha estimativas de uso por UID, módulo e dia de cota. O total do Google continua separado e compartilhado pelo projeto; não contém atribuição retrospectiva por usuário nem representa fatura exata. Preservar o painel atual e as proteções de autenticação.

## Acesso
- Firebase Admin verifica token e revogação. Somente UID administrativo configurado no servidor ou e-mail proprietário verificado; `perfil.isAdmin`, e-mail não verificado e UID fornecido no corpo não concedem acesso.
- A conta proprietária existente possui `emailVerified=false`; a correção operacional usa a allowlist `CONSUMO_ADMIN_UIDS` para seu UID confirmado, sem modificar verificação de e-mail ou liberar outros usuários.
- O botão do painel deve refletir a autorização do servidor, inclusive para UID configurado. Não expor a allowlist no bundle. Uma negativa continua impedindo o carregamento de métricas.

## Atribuição confiável
- Identidade extraída exclusivamente da autenticação validada no servidor. Contexto isolado por requisição, inclusive concorrência, transações, retries e callbacks `after`; proibir variável global mutável de usuário atual.
- Distinguir `atorUid` (quem executou) de `responsavelUid` (professor/conta responsável). Aluno autenticado apenas por sessão própria usa identificador interno opaco estável validado no servidor; não fingir que possui Firebase UID. Não agregar indistintamente professores e alunos.
- Trabalho sem contexto válido fica em `sistema_nao_atribuido`; nunca inferir ator por caminho de documento, dado enviado pelo navegador ou usuário da última requisição.
- Nesta extensão, autoriza-se excepcionalmente identidade técnica mínima na telemetria: UID e identificador opaco de ator, tipo de ator e responsável. Proibidos nome, e-mail, loginKey, data de nascimento, tokens, códigos de sala, caminhos, respostas, prompts e conteúdo dos materiais. Essa exceção substitui somente a proibição geral de IDs na especificação anterior; demais restrições permanecem.

## Coleta e consulta
- Agregar dia + identidade + módulo + origem em Cloud Logging, mantendo contagens existentes de leituras/gravações/exclusões/falhas/chamadas IA. Sem documento Firestore por evento. Não duplicar contagens no adaptador e no caso de uso.
- Paginação, limites, truncamento e perdas explícitos. O limite atual de 30 chaves não pode apagar silenciosamente dados ao incluir novos usuários; estabelecer limites, descarte contabilizado e envio em lotes. Evitar um log/requisição extra por operação.
- Estimativas locais do SDK do navegador continuam separadas. Uma conta não pode consultar o contador local de outra. Primeira entrega não promete coleta remota dos navegadores; eventual ingestão será escopo próprio, autenticado, limitado e marcado como não confiável.
- API administrativa oferece tabela e filtro por identidade, módulo e período limitado, com validação, cache isolado por filtros e autorização antes de qualquer consulta. Reutilizar totais globais sem recalcular a cada filtro; zero polling. Não permitir injeção de expressão no filtro de Logging.
- Logs anteriores sem identidade ficam em legado/não atribuído; informar data de início e cobertura por origem. Total filtrado nunca substitui total Google. Ausência/erro de fonte não vira zero.
- UI: tabela com UID/ator, responsável, leituras, gravações, exclusões e chamadas IA; busca exata por UID, filtros, limpar e estado sem resultados. Sem listar perfis via Firestore nem carregar e-mails/nomes para enriquecer a tabela. IA e banco separados. Não estimar reais por UID sem regra de preço e cobertura aprovadas.
- Minimizar retenção de identidade; documentar retenção efetiva do bucket Logging existente. Não ampliar acesso IAM, retenção ou custos de infraestrutura sem necessidade comprovada e autorização aplicável.

## Critérios de aceite
1. UID proprietário configurado acessa; outros usuários, sessão revogada e perfil forjado continuam bloqueados. Cabeçalhos privados sem cache público.
2. Duas contas concorrentes, retries e callbacks posteriores mantêm identidade correta, sem mistura nem dupla contagem. Requisição seguinte sem identidade não herda a anterior.
3. UID forjado no corpo/query não altera ator. Sessões aluno atribuem ator opaco e responsável validado; nenhuma credencial aparece nos eventos.
4. Registros legados e origem sem contexto continuam visíveis como não atribuídos. Totais de módulo preservados; filtros não alteram Monitoring.
5. Paginação, limite de período, excesso de identidades, falha de envio e truncamento informam cobertura incompleta. Métrica desconhecida permanece nula.
6. Interface descarta resposta de sessão antiga, preserva tabela global, filtra corretamente e oferece acesso ao proprietário por UID mesmo com e-mail não verificado.
7. Nenhuma alteração em regras de notas, jogos, persistência acadêmica ou testes existentes. Novos testes demonstram Red/Green; suíte completa, lint/build e revisão independente antes de publicação.

Plano e repasse: `docs/plans/2026-12-01-consumo-por-usuario.md` e `docs/prompts/2026-12-01-antigravity-consumo-por-usuario.md`.
