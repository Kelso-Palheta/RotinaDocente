# Antigravity/DeepSeek — painel Consumo por usuário

Implemente somente o acompanhamento administrativo por identidade, preservando o trabalho pendente dos jogos. Não comece esta tarefa simultaneamente a outro executor que esteja alterando os mesmos arquivos. Não reverta alterações alheias.

Projeto: `/Users/kelsopalheta/Developer/RotinaDocente`.
Leia integralmente AGENTS.md, `specs/CONSUMO_ADMIN_SPEC.md`, `specs/CONSUMO_POR_USUARIO_SPEC.md` e `docs/plans/2026-12-01-consumo-por-usuario.md`, além das especificações obrigatórias do repositório.

## Contexto verificado
O painel existe e usa Google Monitoring + Cloud Logging. O bloqueio do proprietário decorre de `emailVerified=false`; o servidor já admite UID explícito via `CONSUMO_ADMIN_UIDS`. A correção de configuração foi tratada separadamente; não relaxe autenticação nem marque e-mail como verificado. O botão Dashboard ainda depende de e-mail verificado e precisa alinhar-se à capacidade autorizada pelo servidor.

Hoje Logging agrega apenas dia/módulo, sem identidade; SDK cliente registra somente navegador/conta local. O Google não fornece consumo histórico por Firebase UID. Não invente atribuição antiga, custo em reais ou precisão de faturamento.

## Entrega
- Contexto por requisição usando identidade validada, isolado sob concorrência, retries e `after()`; ator e professor responsável separados. Sem UID global mutável ou identidade confiada do corpo.
- Agregação limitada e em lotes por identidade/módulo/dia, whitelist mínima, legado/não atribuído e cobertura explícita. Sem documento Firestore por evento. Preservar comportamento acadêmico em falha de observabilidade.
- API e tabela administrativas filtráveis por UID/módulo/período limitado; cache correto por consulta. Monitoring global separado de estimativas, IA e dados locais. Preservar números desconhecidos como nulos e informar truncamento/perdas.
- Inventário dos módulos efetivamente cobertos e pontos sem contexto. Aluno sem Firebase UID usa ator opaco validado; proibir loginKey/token/nome/e-mail na telemetria.
- Acesso ao menu alinhado ao servidor; professores/alunos/perfil forjado/revogação bloqueados. Não expor allowlist no cliente nem criar endpoint público de métricas.

## Aceite e restrições
Siga todos os sete critérios de `CONSUMO_POR_USUARIO_SPEC.md`. Crie novos testes Red/Green de isolamento de contas, forja, professor/aluno, callbacks, paginação, limites, legado, UI e fontes indisponíveis. Testes existentes intocados. Execute testes dirigidos, suíte completa, lint e build; informe evidências reais.

Sem novas dependências, migração, billing, IAM, retenção, commit, push ou deploy. Sem implementar ingestão remota de contadores do navegador neste lote. Atualize documentos e pendências sem misturar correções dos jogos. Ao concluir, informe arquivos alterados, testes, cobertura, limitações e resumo do diff para revisão independente aqui.
