# Antigravity — níveis mistos e adaptação automática das questões

Implemente no projeto `/Users/kelsopalheta/Developer/RotinaDocente`, preservando a árvore atual. Leia AGENTS.md e as specs obrigatórias antes da fonte. Entregue localmente para revisão aqui; **sem commit/push/deploy, dependências, dados reais ou chamadas de IA reais** nesta execução.

## Pedidos do usuário
1. Em Revisar sozinho falta selecionar todos os níveis de dificuldade na mesma atividade. Incluir **Todos os níveis · progressivo**, mantendo Fácil/Médio/Difícil, escolha de quantidade e **Usar todas as questões disponíveis**.
2. Toda questão nova, manual, importada ou criada por IA, deve ter preparação automática para todos os jogos. Aproveitar o acervo atual, sem obrigar professor a redigitar uma questão para cada modalidade.

Leia integralmente:
- `specs/JOGOS_SELECAO_PROGRESSIVA_SPEC.md`;
- `specs/QUESTOES_MULTIJOGO_AUTOMATICAS_SPEC.md`;
- `docs/plans/2026-12-02-questoes-multijogo-progressivo.md`;
- contratos de revisão autônoma/plataforma e os relatórios de publicação/revisão mais recentes.

## Lote A — prioridade imediata: dificuldades misturadas
O select atual e `RevisaoAutonomaService.criarSessao` ainda filtram dificuldade única. Corrigir UI **e servidor**. Agregar somente a mesma origem autorizada, série, disciplina, conteúdo e compatibilidade de jogo. Selecionar sem repetição; ordenar fácil→médio→difícil, sorteando dentro de cada nível. Com seis questões e banco suficiente:3 fáceis/2 médias/1 difícil. Se faltarem níveis, redistribuir e mostrar composição real. Usar todas preserva a composição real, sem duplicar ou inventar questões.

Não criar quarta dificuldade nos itens. Estratégia de sessão separada, idempotência/retomada/histórico versionados e compatibilidade dos pedidos antigos preservada. Não cortar silenciosamente em10 desafios ou24 questões/seis fases. Adaptar capacidade e última fase parcial com limites reais medidos e explicados antes de começar. “Repetir erros”, revalidação ao retornar foco e gabaritos privados permanecem corretos.

Entregar A primeiro se B demorar; não deixar o pedido do print esperando todo o motor de adaptação.

## Lote B — adaptação automática para os nove jogos
Mapeamento atual real:
- múltipla escolha: Quiz, Equipes, Heróis, Tabuleiro, Natação e Acerte ou Perde;
- pares: Memória e Associação;
- ordenação: Ordenação;
- Acerte ou Perde também aceita aberta; revisão autônoma não recebe correção manual de abertas.

Uma questão é a origem de variantes revisáveis por formato; reutilizar formatos comuns, sem nove cópias/gerações iguais. Preservar original e objetivo; resposta/explicação precisam ser válidas em cada variante. Não trocar apenas o campo tipo e não inventar relações/cronologia para afirmar compatibilidade. Se contexto faltar, indicar pendência corrigível e pedir complemento no próprio fluxo docente.

Disparar preparação no ciclo comum de salvar questão manual/IA/importação. Aproveitar geração agrupada quando possível, sem IA por jogo ou rerender e sem I/O de IA dentro de transação. Gateway universal/configuração válida da conta, preferência por Gemini Free; nenhum modelo hardcoded, fallback pago ou credencial armazenada na fila. Chave/API ausente não apaga original: estado pendente com retomada explícita.

Definir primeiro em specs o schema/DTO/API de família, variantes, revisão da fonte e status por formato; medir leituras/tamanho antes de escolher layout. Adaptar banco, seletores e resolução servidor para usar variante real compatível, mantendo contagem sem duplicatas. Revisão/publicação docente de texto novo de IA continua necessária; aprovação do original não aprova silenciosamente todos os derivados. Preservar matrículas, contas, notas, snapshots/histórico, filtros, sidecar de consumo e ordem leitura→escrita das transações.

O banco do proprietário tem54 originais revisadas já liberadas às11 turmas (51 múltipla escolha/3 pares). Preparar prévia retroativa e execução idempotente, **sem tocar nesse banco de produção** nesta implementação. Não revogar a liberação válida dos originais nem migrar/duplicar tudo cegamente.

## Validação e entrega
TDD com testes novos: seleção/cotas, contagens reais, níveis ausentes, mais de10/24 questões, última fase parcial, origem/série isoladas, legados, retry/retomada, variantes de cada origem, manual+IA+importação, concorrência/resposta tardia, falta de chave/contexto, publicação e ausência de gabaritos futuros. Testar UI→HTTP→serviço→snapshot de jogo, não só helpers/fixtures enriquecidas.

Nenhum teste existente autorizado a mudar. Se expectativas antigas precisarem adaptação legítima, informar arquivos/deltas exatos e preservar asserções; não reduzir timeouts, cobertura ou gates para declarar sucesso. Suíte, lint/build, SDK/rules em demo e evidências390px/rede lenta. Registrar ignorados sem chamá-los aprovados.

Atualizar specs/TASKS/TESTS_SPEC e relatório de conclusão com fontes, contratos, custos/limites reais, testes e pendências. Use identidades sintéticas e IA simulada. Devolver lotes separados para revisão independente, sem autoaprovar ou publicar.


## Atualização03/12/2026 — próximo escopo é Lote B; quatro alternativas
O Lote A de progressivo já foi publicado; preservar seu comportamento e não reimplementá-lo. A adaptação automática universal do Lote B ainda está pendente. Executar B conforme spec, incluindo complemento de03/12: quatro alternativas como padrão em novas questões de múltipla escolha e preservação integral das quatro em todos os jogos compatíveis, salas e Revisar sozinho. Uma correta/três distratores plausíveis, gabarito por ID; sem reduzir para duas, sem impor alternativas a pares/ordenação. Acervo incompleto recebe prévia de complementação revisável; não inventar nem alterar produção/sessões anteriores. Provar manual+IA+importação→persistência→snapshot→tela, com variantes realmente compatíveis. Geração automática não dispensa revisão docente de conteúdo novo. Não misturar com correções da Central de Avaliações ou slides.
