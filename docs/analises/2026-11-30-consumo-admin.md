# Painel administrativo de consumo

## Resultado
Implementado `/admin/consumo`, com botão **Consumo** no cabeçalho do administrador proprietário. API com Firebase Admin, revogação e owner verificado/UID configurado. Professores e alunos não consultam métricas. Respostas de conta antiga são descartadas; erros de fonte não viram zero.

Google Monitoring informa totais operacionais do banco padrão, com dia Pacífico, amostragem60s/atraso até240s. Alertas:70/85/95/100%. Backend consulta sem polling, cache60s. Contadores de servidor por módulo usam Cloud Logging; operações diretas do navegador ficam em tabela separada, por conta e dia. Requisições de IA separadas; tokens/custos não medidos. Telemetria exclui conteúdo, identidades e segredos, e suas falhas não alteram operações acadêmicas.

Os **49.020 reads** obtidos por consulta Google real confirmam consumo elevado no intervalo; não comprovam qual operação causou o esgotamento. Extração local de PDF/TXT não usa Firestore. Geração IA possui quota própria; salvar, consultar e acompanhar atividades/jogos usa o banco. Atribuição por módulo só começa após esta publicação.

## Validação
- Suíte completa:2.821 aprovados,11 ignorados;605 arquivos aprovados,5 ignorados. Teste adicional de UID configurado também aprovado;32 testes novos direcionados no conjunto final.
- Lint dirigido, diff whitespace e build Next51/51 aprovados.
- Revisão independente em duas rodadas sem bloqueios remanescentes; P2 de classificação de adaptações resolvido. Testes antigos preservados integralmente.
- IAM mínimo Monitoring Viewer/Logging Viewer/Logs Writer aplicado à conta Firebase Admin existente. Sem billing, banco, índice, migração ou Storage alterados.
- Publicação funcional: commit `734ece8870981687fec5752acda8594309e3c997`, push `origin/master`, deploy `dpl_24Ui5nKgyffrzSAHjnArmrvHKtSp` READY, servido em https://rotinadocente.vercel.app. Smoke7/7 aprovado: quatro páginas200 (incluindo painel), consumo sem token/inválido401 com private/no-store e catálogo sem sessão401. A página pública contém somente shell, sem métricas do projeto.

## Cobertura e pendências
- Confirmar primeira consulta autenticada do proprietário e chegada de eventos reais. Credencial Vercel sensível não foi exportada; CLI não pode gerar tokens dessa conta de serviço. Nenhum privilégio extra concedido para contornar restrição.
- Total Google inclui uso não instrumentado. Estimativas não incluem precisamente regras/índices/retries internos e não equivalem ao faturamento ou saldo exato.
- Estimativas locais abrangem somente esta conta/navegador; abas concorrentes podem perder incrementos. Não há endpoint público de ingestão nem agregação remota dos contadores de outros navegadores.
- Logs sem acesso, truncamento e perdas na instância são explicitados. Saúde da coleta é local à instância e não garante ausência de perdas em todas as instâncias.
- Contagem IA cobre provedor central, Estúdio, imagens adaptadas e extração de redação; não deve ser interpretada como consumo completo de todos os provedores/SDKs, tokens ou custo.
- **Redução de leituras/Lote B**, Storage do Estúdio e armazenamento de imagens adaptadas permanecem pendentes, sem alteração de escopo nesta tarefa.

Referências: [Firestore Monitoring](https://firebase.google.com/docs/firestore/monitor-usage), [Firestore Pricing](https://firebase.google.com/docs/firestore/pricing), [Métricas Google](https://docs.cloud.google.com/monitoring/api/metrics_gcp_d_h). Evidências locais resumidas em `docs/evidencias/2026-11-30-consumo-admin/README.md`.
