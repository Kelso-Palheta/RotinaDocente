# Painel administrativo de consumo

Status: desenho aprovado em 30/11/2026: somente proprietário administrador. Implementado, revisado e publicado em produção. Primeira consulta autenticada do proprietário permanece pendente de confirmação.

Atualização 01/12/2026: identificado bloqueio da conta proprietária por e-mail não verificado. Correção operacional usa o UID confirmado em `CONSUMO_ADMIN_UIDS`, mecanismo já existente, sem alterar autenticação ou e-mail. Extensão solicitada de consumo por identidade está especificada em `CONSUMO_POR_USUARIO_SPEC.md`, ainda não implementada; somente essa extensão permite identidade técnica mínima nos novos eventos, mantendo segredo/conteúdo proibidos e acesso exclusivo ao proprietário.

## Finalidade e limites
Separar limite diário do Firestore de consumo de IA/OCR. Diagnóstico anterior confirma quota esgotada e pressão de leituras dos jogos; não há atribuição retrospectiva exata por operação. PDF/TXT local não utiliza Firestore; geração de questões via IA não lê Firestore no serviço, mas salvar/consultar usa o banco. Não declarar o contador interno equivalente à fatura.

## Contrato
- Página /admin/consumo e API GET /api/admin/consumo, exclusiva do administrador proprietário, verificado pelo Firebase Admin (token válido, revogação, UID configurado ou e-mail proprietário verificado). Nunca confiar em perfil.isAdmin enviado/gravável no cliente. Não conceder admin a professores/alunos.
- Total por banco/projeto obtido do Google Cloud Monitoring: leituras, gravações e exclusões no dia de cota America/Los_Angeles, com amostragem de 60s e atraso de até 240s explicitados. Não é faturamento exato. Consultas ao painel não acrescentam leituras Firestore para medir o banco.
- Estimativas de backend por módulo: instrumentar adaptador Admin, consultas (documentos retornados, mínimo de uma leitura), documentos ausentes, transações (leituras por tentativa, escritas só após commit), lotes e exclusões. Preservar marca/identidade de referências e semântica do SDK; falha de telemetria nunca impede operação de domínio.
- Eventos agregados sem conteúdo/IDs de professores/alunos/códigos de sala/caminhos de documento/segredos. Persistência em Cloud Logging, sem documento Firestore por operação. Emitir via after() da requisição, buffer limitado e falha visível no painel; não usar memória como histórico global autoritativo. Vercel logs locais constituem fallback diagnóstico, não contador global.
- SDK do navegador: estimativas locais por conta/aba/navegador separadas dos registros de backend; não usar cliente como autoridade da cota compartilhada. Instrumentar acessos diretos sem captar dados. Informar cobertura; atividades do console, outros navegadores, regras/índices e retries internos podem diferir. Total Google continua referência de monitoramento.
- IA: contagem de chamadas separada de Firestore; não enviar prompts, chaves, textos ou dados pessoais para telemetria. Tokens só como estimativa/uso declarado quando disponíveis; nunca inventar custo do provedor.
- Alertas informativos em 70/85/95/100% da franquia, leitura 50000/gravação 20000/exclusão 20000. Não interromper automaticamente atividades nem alterar billing. Cache de 60s apenas após autorização; refresh manual; zero polling agressivo.
- API indisponível/permissão ausente/truncamento: status explícito, campos numéricos desconhecidos nulos, origem e horário claros. Nunca fallback silencioso para zero ou para dados de outra conta.
- Nenhuma alteração de notas, migração de dados, Storage, credenciais de IA ou gatilhos de cota. Permissões mínimas de observabilidade na conta de serviço, quando necessárias; nenhum segredo no navegador/repositório.

## Testes
Novos testes de domínio, instrumentação Admin/cliente, API/serviço e UI. Datas de transição DST/Pacífico, alertas, paginação, autenticação/owner/revogação, sem dados pessoais, ausência de métricas, falha de telemetria, SDK/transactions/batches/retries e saldo estimado. Testes existentes intocados. Suíte completa/lint/build e revisão independente antes de publicação.

Referências: https://firebase.google.com/docs/firestore/monitor-usage ; https://firebase.google.com/docs/firestore/pricing ; https://docs.cloud.google.com/monitoring/api/metrics_gcp_d_h ; https://cloud.google.com/logging/docs/reference/v2/rest/v2/entries/write .
