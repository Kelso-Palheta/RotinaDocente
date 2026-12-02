# Antigravity — corrigir releitura crescente na consolidação docente

Continuar a árvore local `/Users/kelsopalheta/Developer/RotinaDocente`, preservando seleção progressiva e ganho de concorrência já implementados. Ler AGENTS.md, specs obrigatórias, `AULA_GAMIFICADA_LOTE_B_SPEC.md` e `docs/analises/2026-12-02-lote-b-concorrencia-revisao.md`.

R-C1 confirmado: `EstadoLeituraService.consolidarPergunta()` lista toda a coleção de respostas e participantes a cada polling docente em pergunta, mesmo sem novidades. Com30 alunos e1/5/20 rodadas:64/184/634 leituras por GET preparado, zero escritas. O orçamento impresso no teste de custo ainda assume2 leituras docentes. Corrigir a amplificação por histórico e registrar o custo completo.

Antes de implementar, especificar estratégia de consolidação limitada/incremental que preserve acumulados individuais/equipes, projeções e transições. Evitar releitura de todas as rodadas a cada poll. Não reintroduzir escrita síncrona nos quatro documentos quentes para cada resposta, cache local serverless como garantia, autorização em cache ou fallback pesado silencioso. Qualquer janela de atualização precisa ser explícita, recuperável e não pode comprometer encerramento/avanço/finalização/notas.

TDD com novos testes: turma30/60, histórico1/5/20 rodadas, polling sem delta repetido e após resposta, custo por papel, reinício/versionamento, falha/retry, grupos/Memória/Heróis/Acerte e notas. Comparar resultado completo com referência canônica e confirmar preservação de todos os alunos/recibos/pontos, não somente contagem. Confirmar em emulador30 envios com polling docente simultâneo e comandos concorrentes. Preservar leituras de auth e isolamento, sem ocultá-las no contador.

Atualizar orçamento15/50min por alunos/rodadas/intervalos, distinguindo medições e projeções e incluindo consolidação, bootstrap, resposta, comandos e retries. Não reutilizar `(6*n+2)` com custo docente maior2. A linha antiga de log do teste existente não tem autorização nova de edição neste repasse: produzir medição e teste novo corretos; se sua alteração for necessária, apontar trecho exato para autorização específica. Não editar testes existentes para acomodar a implementação.

Novos testes, dirigidos, suíte/build/lint/diffcheck proporcionais. Atualizar specs, TASKS, conclusão e evidências. Não modificar produção, regras, dependências, banco real ou testes antigos sem autorização; não chamar IA real, iniciar adaptação multijogo, fazer commit/push/deploy. Entregar localmente para nova revisão.
