# Antigravity — IA-03 B3.3b1: proteger fronteiras de adaptações

Leia integralmente `specs/IA_FRONTEIRAS_RESTANTES_B3_3B_SPEC.md` e execute `docs/plans/2026-11-29-ia03-fronteiras-adaptacoes-b3-3b1.md`. Respeite AGENTS. Baseline B3.3a aprovado independentemente: 2597 testes passaram, 11 ignorados, zero falhas.

Lote produtivo delimitado:
- Autenticação docente comum ANTES de body/credenciais/parser/imagem/rede nos quatro POST `adaptacoes/imagem`, `verificar-imagem`, `imagem-fallback`, `extrair-documento`. Reutilizar Firebase/Django/Origin/Host e resposta privada/no-store.
- Sanitizar erros/logs: nenhum conteúdo, chave, URL com prompt, base64, corpo upstream ou exceção bruta. Preservar mensagens próprias seguras e contratos de imagem.
- Parser servidor: orçamento REAL de corpo 16 MiB antes de formData (contagem de bytes mesmo sem Content-Length ou com header falso), arquivo até 15 MiB, cancelamento/recusa pré-parser. Sem OCR servidor ou alteração de helper compartilhado.
- EditorVisualQuestao: headers autenticados assíncronos em produzir/verificar, identidade de origem imutável e revalidação entre awaits, inclusive troca de sessão sem rerender. Preservar operação local exata sem IA/chave, imagem anterior, aprovação/revisão, cancelamento e concorrência.

Não mudar modelos, fornecedores, ordem do fallback histórico, notas, banco, persistência ou rotas já aprovadas. Não adicionar novo uso de fallback na UI. Autenticação não equivale a revisão/anonimização dos prompts/pixels: essa minimização continua pendente.

AUTORIZAÇÃO DO USUÁRIO: SOMENTE fixtures de auth/headers em `tests/integration/adaptacoes_api.test.js`, `documento_extracao.test.js`, `imagem_fallback.test.js`, `imagens_adaptadas_v2.test.js`; e mocks de sessão/headers assíncronos em `tests/unit/components/adaptacoes/EdicaoDuranteImagem.test.jsx` e `RevisaoVisual.test.jsx`. Todas as asserções de imagens/erros/cancelamento/conteúdo preservadas. Capturar baseline/diff/AST/hashes. Nenhum outro teste autorizado; conflito adicional exige descrição exata, sem alterar teste nem enfraquecer produção.

TDD com os três arquivos novos do plano, prova de recusa antes de I/O e stream limitado, UI/autenticação reais com provedores simulados, regressões, lint/build/suíte completa após última edição. Atualizar specs e pendências; entregar `docs/analises/2026-11-29-ia03-b3-3b1-conclusao.md` para revisão independente.

Fora do lote: minimização textual dos outros endpoints e imagens, C/termos, liberação IA-03, dependências novas, dados reais/IA real/segredos, banco/migração, billing/Storage, commit/push/deploy e mensagens externas. Gate continua fechado.
