# Antigravity — Central de Avaliações, correções R2

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. Leia AGENTS.md, specs da Central e `docs/analises/2026-12-03-central-avaliacoes-segunda-revisao.md` integralmente. R1 não aprovada. Preservar árvore de apresentações e correções já válidas.

Prioridades:
1. C-R11: proteger estado e operações assíncronas por identidade/recurso; ao trocar conta não mostrar formulário/turmas/respostas privados anteriores, mesmo se nova requisição falhar. Descartar resultados antigos em editor, publicação, acompanhamento, paginação e aluno. Verificar identidade antes/depois de obter headers e HTTP; não apenas esconder erro no JSX.
2. C-R12/C-R2: não publicar snapshot antigo se houver alterações não salvas. Bloquear ou salvar/confirmar conteúdo pretendido antes de publicar; sincronizar revisão, estado sujo e erro. Proteger navegação interna/saída docente e aluno com rascunho não salvo. Não sobrescrever edição em voo.
3. C-R13: passar headers completos do adaptador da conta em todas as chamadas Django, inclusive paginação, acompanhamento, respostas, encerramento/revogação. Token sem provider não é compatibilidade Django. Sem bypass.
4. C-R5: resolver paginação com21 revogados seguidos de atividade ativa, múltiplos vínculos e empates; cursor avança sobre dados realmente percorridos. Sem varredura ilimitada ou perder itens após filtro.
5. C-R10: instrumentar listagem/consultas posteriores à autorização por professor responsável real e ator aluno opaco. Medir runtime HTTP com sessões verificadas simuladas; não fornecer professor artificial só no teste. Pré-autorização neutra deve ser explicitada, não atribuída arbitrariamente.

Executar primeiro `CentralFormulariosSegundaRevisao.test.jsx` (4 RED) e `central_formularios_revisao_r1_revogados_paginacao.test.js` (1 RED). Corrigir implementação; preservar aceites. Manter GREEN reproduções originais. Acrescentar casos de rede lenta, respostas tardias e composição real UI→HTTP→serviço→store. Não concluir apenas com mocks que já devolvem o estado final desejado.

Cinco testes antigos têm adaptações delimitadas propostas no relatório: aguardar autorização específica antes de editar. Isso não impede as correções independentes acima. Não enfraquecer expectativas/retirar testes/aumentar timeout para esconder defeitos. Se autorização for concedida neste chat, respeitar somente arquivos e escopo autorizados.

Entrega local para terceira revisão: dirigidos/suíte/build/lint/diffcheck/emulador demo, hashes9/9, capturas reais e evidências de fluxo completo; registrar falhas/ignorados honestamente e atualizar TASKS/conclusão/pendências. Sem commit/push/deploy, instalação, banco real, IA real, mudança em notas/permissões globais ou migração de dados. Escala opcional0–10 e reflexão continuam; nenhum lançamento no Diário. Não iniciar adaptação multijogo ou slides neste lote.
