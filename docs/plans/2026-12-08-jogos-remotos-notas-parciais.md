# Notas parciais remotas — plano

**Objetivo:** revisar e enviar entregas concluídas mantendo aplicação/prazo abertos.
**Arquitetura:** extensão explícita do relatório/revisão/sincronização, elegibilidade individual e snapshot de prévia validados no servidor. Preservar fechamento integral. React/Next.js, camadas existentes e Vitest.

1. Ler o adendo, RULES/PRD/TESTS_SPEC, AulaGamificadaService, gerador de relatório, CicloAtividadesService, RelatorioAvaliacao, SalaDocenteView e testes correspondentes.
2. Criar novos testes RED de serviço/HTTP/UI conforme matriz. Não editar testes existentes.
3. Implementar serviço/relatório/contratos necessários e UI de revisão e prévia/confirmação. GREEN e regressões de jogos/Diário.
4. Revisões independentes de conformidade e depois qualidade/segurança. Resolver achados com regressões novas.
5. Suíte completa com concorrência limitada, lint e build; documentar evidências. Commit/push após gates; preservar alterações alheias e acompanhar eventual deploy automático. Sem testes com notas reais.
