# Publicação incremental e entrega em produção — Implementation Plan

**Goal:** Publicar somente mudanças acadêmicas do escopo escolhido e entregar também o envio opcional ao Diário.

**Architecture:** Domínio puro de projeção/diff; serviço transacional por aluno; adaptador Admin com cache de reads e writes adiados para reutilizar o registro de acesso. Contrato novo opt-in do cliente atual, com contratos antigos preservados.

**Tech Stack:** Next.js16/React19, Firestore Admin/Rules, Vitest e Firebase Emulator.

1. Especificação aprovada em PORTAL_PUBLICACAO_INCREMENTAL_SPEC.md e matriz PI01..08. Checkout atual codex/estudio-pedagogico limpo, reutilizado conforme preferência do ambiente.
2. RED de domínio/serviço/HTTP/UI em novos arquivos tests; contratos antigos sem edição. Implementar projeção e transação; GREEN dirigidos e emulador real.
3. Atualizar modal/página para modo alteradas e turma explícita, preservar retry de falhas e evitar escrita de metadados do Diário em no-op. Revisão independente conforme requesting-code-review, corrigir achados antes dos gates.
4. Suíte completa, lint, emulador incluindo envio ao Diário, diffcheck e build remoto de prévia. Sem notas reais.
5. Confirmar branch/remoto e regras atuais; publicar Rules restritas necessárias ao envio ao Diário. Commit/push validados; integrar master e publicar Vercel produção somente após gates aprovados.
6. Verificar deployment READY/alias, smoke público/privado sem gravações acadêmicas e interface autenticada em leitura quando disponível; registrar limites e evidências. Não executar envio real de nota para homologar.
