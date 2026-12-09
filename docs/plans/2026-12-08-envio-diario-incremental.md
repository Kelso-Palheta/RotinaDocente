# Envio incremental ao Diário — plano

**Objetivo:** reabrir jogos/formulários sem reenviar notas inalteradas; lançar apenas respostas elegíveis.
**Arquitetura:** classificação canônica de diferenças e elegibilidade no servidor, preservando transações/snapshots existentes; UI apresenta somente alterações confirmáveis. Camadas e tecnologias atuais; sem dependências novas.

1. Ler ENVIO_DIARIO_INCREMENTAL_SPEC, RULES/PRD/TESTS_SPEC, NotasParciaisService/RelatorioAvaliacao e EnvioNotasDiarioService/envioDiario/EnvioNotasDiario e respectivos testes.
2. Criar testes novos RED de write-count, lotes mistos, reentrada, fonte atual, submissões/rascunhos e UI. Não alterar testes existentes.
3. Implementar jogos e depois formulários, mínimo compatível, GREEN e regressões do módulo. Preservar recibos e dados reais existentes. Reportar conflito de contrato/teste antigo ao root, sem alterar testes ou criar hacks.
4. Revisão independente primeiro conformidade e depois segurança/qualidade; corrigir achados com novas regressões.
5. Congelar fontes, suíte completa com concorrência limitada, lint e build em prévia isolada; documentar evidências, commit/push/publicação após gates e smoke público sem lançar notas reais.
