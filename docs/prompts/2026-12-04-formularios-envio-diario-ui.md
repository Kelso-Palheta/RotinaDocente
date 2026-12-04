# Repasse futuro — interface do envio opcional ao Diário

Prompt pronto para DeepSeek/OpenCode; não enviado nem executado nesta tarefa.

Leia AGENTS.md e specs/FORMULARIOS_ENVIO_DIARIO_SPEC.md. Implemente somente interface e testes de componentes do fluxo Enviar notas ao Diário, após autorização de implementação. Backend/persistência serão fornecidos e revisados separadamente; não criar bypass, autenticação falsa ou gravador provisório.

Arquivos futuros: frontend/src/components/formularios/EnvioNotasDiario.jsx e tests/unit/components/EnvioNotasDiario.test.jsx; integrar entrada em AcompanhamentoAplicacao.jsx apenas quando os contratos do backend estiverem disponíveis. Estados e fixtures sintéticas de APIs podem ser usados exclusivamente nos testes.

Aceites: destinos atividade existente/nova/simulado; contexto ano/bimestre explícito; prévia com aluno, origem, destino, nota atual/proposta e seleção; vazios por padrão, zero protegido; substituições escolhidas e confirmadas separadamente; alteração de opções invalida plano; reconhecimento de teto; confirmar N notas; sem sucesso antes do commit; retry com mesmo requestId; isolamento em troca de conta/recurso/desmontagem e bloqueio de duplo clique. Publicar no Portal é ação separada. Interface acessível em390px/desktop, sem detalhes técnicos desnecessários ao professor.

Não alterar regras de cálculo, testes existentes, dependências, dados reais ou configurações de produção. Não acionar API de lançamento real para testar. Siga TDD: novos testes RED→GREEN; execute dirigidos e apresente diff/comandos/resultados para revisão. Sem commit/push/deploy no repasse externo até revisão das alterações críticas pelo responsável do projeto.
