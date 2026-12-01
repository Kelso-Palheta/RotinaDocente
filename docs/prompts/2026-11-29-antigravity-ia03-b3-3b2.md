# Antigravity — IA-03 B3.3b2: conferir cópia textual do planejamento antes da IA

Leia integralmente `specs/IA_CALENDARIO_REVISAO_B3_3B2_SPEC.md` e execute `docs/plans/2026-11-29-ia03-calendario-revisado-b3-3b2.md`. Respeite AGENTS. Baseline independente B3.3b1: 2632 testes aprovados, 11 ignorados, zero falhas.

Escopo: modal de importação do Calendário, POST `/api/calendario/importar`, domínio/painel específicos necessários. `Extrair conteúdos` abre cópia externa editável sem credenciais/rede; confirmar explicitamente envia apenas texto/disciplina/ano revisados. Fonte original intacta; tópicos continuam prévia editável e só salvam por ação separada. Confirmação inicialmente desmarcada e invalidada por edição/contexto. OCR B3.1 preservado, sem organização automática após upload/OCR.

POST real exige declaração versionada de revisão com digest canônico compartilhado, escopo próprio e confirmação; sem declaração ou divergência falha 400 pré-provedor. Projeção por lista fechada, sem original/nome da turma/professor/arquivo/IDs no prompt/log. Preservar autenticação/Origin/BYOK, SYSTEM_PROMPT, formato JSON, parâmetros, validação de tópicos e respostas de erro. Revisão não comprova anonimização nem autorização contratual.

Origem imutável conta/turma/ano/fonte/operação; guarda depois de cada await e antes de aplicar/salvar, inclusive troca de sessão sem rerender. Cancelamento/fechar/reabrir abortam e descartam resultados/erros/finally antigos; duplo clique não duplica; erro mantém fonte/cópia/tópicos do contexto correto. Não persistir a cópia/revisão em banco/storage nem mudar modos/histórico/persistência.

AUTORIZAÇÃO DE TESTES RECEBIDA EM 29/11/2026: somente declarações nas fixtures HTTP de `tests/integration/calendario_importacao_segura.test.js` e somente `PAYLOAD_CALENDARIO` em `tests/integration/ia_rotas_autenticacao.test.js`, além de cliques de revisão/confirmação necessários em `tests/unit/components/calendario/ImportPlanejamentoSeguro.test.jsx`. Executar somente essas adaptações. Todas as asserções devem ser preservadas; nenhum outro teste autorizado. Baseline/AST/diff/hashes obrigatórios; conflito adicional deve ser relatado exatamente, sem afrouxar produção.

TDD nos três novos testes do plano, transporte realista simulado com sentinelas, domínio/POST/painel sem mock de revisão permissiva, regressões de Calendário/OCR/isolamento/B3.3a-b1, lint/build/suíte completa após última edição. Atualizar specs e entregar `docs/analises/2026-11-29-ia03-b3-3b2-conclusao.md` para revisão independente.

Sem dependências novas, segredos, IA/dados reais, banco/migração/billing/Storage, commit/push/deploy, gate ou mensagens externas. Demais endpoints e decisão contratual C fora do lote.
