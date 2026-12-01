# Antigravity — IA-03 B3.3a: exigir revisão nas rotas públicas

Leia integralmente e execute:
- `specs/IA_ROTAS_ESTRITAS_B3_3_SPEC.md`
- `docs/plans/2026-11-28-ia03-rotas-estritas-b3-3a.md`

Baseline B3.2b aprovado independentemente: 2592 testes passaram, 11 ignorados, zero falhas. Respeitar AGENTS e preservar worktree alheio.

Repetir inventário de consumidores antes de ativar. Migrar POST real `/api/extrair` para `exigirRevisaoArquivo:true` e `/api/corrigir` para `exigirRevisaoConteudo:true`, reutilizando handlers/domínio existentes. Fotos/manuscritos continuam na interface pelo fluxo preparação/revisão visual → OCR → texto revisado → correção. Imagem direta no POST corrigir (com/sem texto) deve falhar 409 pré-provedor conforme contrato estrito já existente. Não criar bypass, rota alternativa ou fallback externo sem revisão.

Manter autenticação/Origin/Host, BYOK isolado, validações, minimização B1, limites, erros privados/no-store, avaliação RN-73 e todos os consumidores B2/B3 já migrados. Studio mantém bloqueio de visão com headers vazios; Diário continua local. Helpers legados, `generateCorrection` interno e seu teste de imagem direta permanecem intactos/inventariados, sem nova entrada pública permissiva. Não declarar todos os endpoints do app protegidos por este lote.

AUTORIZAÇÃO ESPECÍFICA DO USUÁRIO: somente acrescentar declaração às fixtures HTTP em `tests/integration/redacao_extracao_imagem.test.js`, `redacao_rn73_api.test.js`, `ia_minimizacao_redacao_b1.test.js` e payloads corrigir/extrair de `ia_rotas_autenticacao.test.js`. Preservar todas as verificações e sentinelas de notas/minimização/auth/erros. Em `ia_ocr_revisado_b2_2.test.js`, somente trecho legado sem revisão do cenário de compatibilidade pode trocar 200→400 e uma chamada→zero; preservar demais verificações. Baseline/cópias/hashes e comparação AST obrigatórios. Nenhum outro teste autorizado; conflitos adicionais precisam ser listados exatamente, sem enfraquecer implementação.

TDD novo `tests/integration/ia_rotas_estritas_b33.test.js` sobre POST real, sem mockar validação: falta/adulteração de revisão, imagem direta, sucesso revisado, auth, isolamento e ausência de conteúdo original no transporte. Regredir UI e B2/B3/RN-73; lint/build/suíte completa após última edição. Guardar evidências e limites, atualizar specs/pendências, entregar `docs/analises/2026-11-28-ia03-b3-3a-conclusao.md` para revisão independente.

Não executar B3.3b/C, habilitar gate universal, usar dados reais/chaves reais/IA real, instalar dependências, alterar banco, billing/Storage, commit/push/deploy ou enviar mensagens externas. Execução desta tarefa ainda precisa de revisão independente antes de aprovação.
