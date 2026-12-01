# Painel administrativo de consumo — plano

**Goal:** localizar fontes de consumo e acompanhar cota compartilhada sem confundir IA e Firestore.
**Architecture:** domínio puro de métricas/janela, proxies de instrumentação sem alteração do SDK, gateway Google Monitoring/Logging e API owner-only. UI administrativa com total Google e estimativas separadas.
**Tech Stack:** Next/React/Firebase Admin existentes, REST Google; sem biblioteca nova.

1. Testes novos Red de período/contagem/owner e adaptador Admin; implementar mínimo e preservar transações.
2. Testes Red do gateway e serviço: paginação, métricas ausentes/erro, sanitização/cache e fail closed; implementar.
3. Integrar instrumentação Admin e SDK, registrar atribuição por módulo; testes de compatibilidade/retries e privacidade.
4. Testes UI/API; implementar painel e link exclusivo do proprietário; IA separada.
5. Revisar segurança/contagens, executar suíte e build, validar acesso Google somente leitura e configurar observabilidade mínima. Publicar conforme autorização vigente, sem billing nem dados reais de alunos em ensaios. Registrar evidências e pendências.
