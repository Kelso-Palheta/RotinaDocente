# Antigravity — IA-03 B2.1: revisão da cópia textual externa

Execute somente o lote B2.1 de `specs/IA_REVISAO_CONTEUDO_B2_SPEC.md`, seguindo `docs/plans/2026-11-28-ia03-revisao-conteudo-b2.md`. Leia integralmente ambos, AGENTS e os critérios vigentes antes de implementar.

B1 aprovado localmente após adaptação específica do cenário UT-20: 2476 aprovados, 11 ignorados, zero falhas. Essa autorização NÃO abrange outros testes. Não desfazer B1 nem reenviar nome, turma ou perfil clínico nos prompts.

Objetivo: nas páginas de redação/adaptações, professor revisa e edita uma cópia dos campos textuais externos antes da geração. Preservar fonte original, notas, competências, anulação, gabaritos, histórico e associação local. Revisão inicialmente desmarcada, invalidada por mudança de qualquer campo/opção/contexto/conta; fonte/cópia preservadas em falha; cancelamento sem chamada externa; evitar respostas antigas/duplo envio. Contrato HTTP verifica declaração vinculada ao snapshot sem confundi-la com anonimização ou autorização de acesso.

ATENÇÃO: importar imagem/PDF escaneado pode chamar OCR antes da revisão do texto. B2.1 NÃO resolve isso; B2.2 é obrigatório e permanece pendente. O caminho de imagem direta em `/api/corrigir` deve ser analisado antes de ativar exigência de revisão: não criar bypass nem remover funcionalidade silenciosamente. Se depender de decisão B2.2, documentar o bloqueio e entregar preparação testada sem declarar proteção completa.

Use testes novos RED/GREEN. Não editar testes existentes: ao encontrar conflitos, registrar lista/cenários/asserções exatas para autorização posterior. Não alterar modelos, fallback, autenticação, persistência, notas ou demais módulos para fazer testes passarem.

Não instalar dependências, executar migrações, ler/exibir segredos, chamar IA real, ativar billing/Storage, habilitar gate IA-03, fazer commit/push/deploy ou enviar mensagens externas. Não executar B2.2/B3/C neste lote. Não usar outro modelo externo para inspecionar dados pessoais. Não prometer anonimização por regex ou checkbox.

Ao concluir, atualizar TASKS/TESTS_SPEC e entregar `docs/analises/2026-11-28-ia03-b2-1-conclusao.md` com delta, evidências e limitações. Retornar ao chat para revisão independente.
