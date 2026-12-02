# Preparação da retomada de apresentações

02/12/2026. Continuidade autorizada pelo usuário; execução delimitada externa conforme preferência de economia. Esta rodada alterou somente documentação, sem código, dependências ou produto publicado.

Conferidos domínio/normalizadores/prompt, serviço, gateway Gemini, fronteira HTTP/BYOK, formulário/anexos e renderizador/player. O schema compacto já tem correção para erro400 por complexidade; não presumir regressão pelo relato antigo. Os sete layouts usam uma composição comum com variações limitadas, justificando evolução visual no renderizador existente. O wrapper é particionado por UID e o token docente é obtido assincronamente; essas proteções devem ser preservadas.

Baseline fresco: `cd frontend && npm test -- apresentacoes Apresentacoes --maxWorkers=2` →19 arquivos/68 testes aprovados, zero falhas, exit0. É execução dirigida, não nova suíte geral nem validação real de geração/narração. `git diff --check` aprovado.

Decisão: S1 diagnóstico/testes integrados/correções comprovadas da geração e recuperação; S2 composições distintas e transições acessíveis com Motion/Three existentes. Não instalar todo o catálogo ou introduzir outro editor nesta etapa. Licenças adicionais, GLB/acervo, simulações, cinema avançado, MP4 e colaboração permanecem futuros.

Spec: `specs/APRESENTACOES_EVOLUCAO_V2_SPEC.md`; plano: `docs/plans/2026-12-02-apresentacoes-retomada-v2.md`; prompt: `docs/prompts/2026-12-02-antigravity-apresentacoes-v2.md`. Nenhuma mensagem foi enviada automaticamente ao Antigravity. A implementação deverá voltar localmente para revisão antes da publicação.

Fontes oficiais consultadas para revalidação de política, sem chamada à API: [Gemini pricing](https://aistudio.google.com/docs/pricing) e [structured output](https://aistudio.google.com/docs/structured-output). A listagem Free não garante acesso ou cota de uma conta específica nem permite deduzir plano de faturamento pela API key.

Pendências: execução externa S1/S2, revisão independente, teste real sintético pela interface do proprietário e decisão de publicação. Firebase Storage continua local/pendente, conforme instrução anterior; não houve ativação ou alteração de faturamento.
