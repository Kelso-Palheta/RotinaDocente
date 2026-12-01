# IA-03 B3.1 — Plano incremental

Fonte: `specs/IA_CONSUMIDORES_B3_SPEC.md`. Execução Antigravity; revisão independente no chat. Sem commit/push/deploy.

1. Ler AGENTS, RULES, PRD, TESTS_SPEC, spec B3 e documentação local. Conferir todos os consumidores por imports/fetches, além dos oito iniciais; registrar baseline sem sobrescrever evidências existentes.
2. Ler fluxos de estado dos quatro componentes-alvo e infraestrutura revisada B2.2. Definir coordenação reutilizável preservando propriedade da operação por conta/contexto/material/modal. Sem refatoração ampla das páginas já aprovadas.
3. Criar testes novos de integração de componentes, sugeridos em `tests/unit/components/ConsumidoresOCRB31.test.jsx` ou arquivos menores por módulo. Registrar RED para zero rede antes da confirmação e descarte de resultados obsoletos; depois implementar GREEN módulo a módulo.
4. Migrar calendário; depois atividade com isolamento por ID de material; depois gerador de questões; por último planejamento anual preservando origem/revisão/salvamento. Usar preparação local, painel visual, edição segura e orquestrador de OCR revisado. Testar cada integração antes de seguir.
5. Testar explicitamente exclusão de material, fechamento/reabertura de modal, troca de conta/turma/ano/atividade/arquivo, falha da tarja e OCR parcial. Não iniciar geração ou gravar pelo simples upload/OCR.
6. Executar testes novos e regressões dos quatro módulos, B1/B2.1/B2.2, notas/importações e Estúdio `headers:{}`; lint, build e `cd frontend && npm test`. Não editar testes antigos; registrar conflitos para autorização posterior. Prova raster real se o rasterizador ou coordenadas mudarem.
7. Atualizar TASKS/TESTS_SPEC e contratos aplicáveis; entregar `docs/analises/2026-11-28-ia03-b3-1-conclusao.md` com delta, RED/GREEN, evidências, conflitos e inventário residual B3.2/B3.3. Não declarar todos os dados/rotas protegidos. Retornar para revisão independente.
