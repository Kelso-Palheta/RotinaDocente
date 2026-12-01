# Antigravity — IA-03 B3.3b3b: revisão completa antes de enviar aos agentes

Implementação delimitada local; B3.3b3a já aprovado. Leia integralmente:

1. AGENTS.md e specs/RULES.md, PRD.md, TESTS_SPEC.md.
2. specs/IA_AGENTES_COPIA_EXTERNA_B3_3B3B_SPEC.md — contrato obrigatório.
3. docs/plans/2026-11-29-ia03-agentes-copia-externa-b3-3b3b.md — arquivos, TDD e comandos.
4. docs/analises/2026-11-29-ia03-b3-3b3a-segunda-revisao.md — baseline e pendências.

Implementar preparação local → diálogo com cópia editável de todas as mensagens realmente enviadas (inclusive assistant) → confirmação explícita → transporte exato validado por digest/declaração na API. Originais continuam locais e intactos. Retry requer nova revisão. Nada de enviar/obter headers ao apenas abrir prévia. Guardar conta/agente/versão/contexto em toda fronteira assíncrona, inclusive sem rerender. Preservar correção de copiar/exportar, limites, prompts e configuração existentes.

**Autorização específica recebida em 29/11/2026 (“autorizo”), registrada na spec.** Pode adaptar somente preparação/confirmação nos cinco arquivos de histórico e declarações nas três fixtures HTTP ali delimitadas (em ia_rotas_autenticacao, somente PAYLOAD_AGENTES). Preservar todas as verificações, sem alterar outros testes, ampliar escopo ou introduzir bypass de revisão. Não precisa solicitar novamente essa mesma autorização.

Sem novas dependências, dados reais, chamadas IA, mudanças de auth/gateway/notas, migração, commit/push/deploy ou abertura de gate. Preservar mudanças alheias. RED/GREEN, regressões, lint/build/suíte completa e evidências com hashes/AST; atualizar pendências e devolver conclusão para revisão independente. Não encerrar com testes falhando nem certificar anonimização.
