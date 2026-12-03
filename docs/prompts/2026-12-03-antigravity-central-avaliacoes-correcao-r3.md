# Antigravity — Central de Avaliações, correção R3

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. Leia AGENTS.md, specs e `docs/analises/2026-12-03-central-avaliacoes-terceira-revisao.md` integralmente. R2 ainda não aprovada. Preservar correções GREEN e demais lotes locais.

Resolver C-R13 na página REAL `/avaliacoes/aplicacoes/[id]`: passar headers completos do adaptador da conta; o componente aceitar obterHeaders não basta se o wrapper só entrega token sem provider. Provar página→componente→HTTP Django nas ações de leitura e mutação.

Resolver C-R11 no acompanhamento: identidade da conta faz parte da chave/contexto, além do ID da aplicação. Limpar dados privados imediatamente ao mudar conta, antes do GET; invalidar operações antigas inclusive em await de headers, response.json e desmontagem. Conferir criação/cópia e paginação dos demais componentes/Portal para não navegar ou renderizar resposta antiga em contexto novo. Não aceitar UID livre do cliente como autorização backend.

Resolver C-R14: refresh carregar() incrementa seqRef e impede finally liberar ocupado depois de revogar/encerrar. Separar identidade/contexto de sequências de carregamento e da propriedade da operação. Provar revogar→ver resposta→nova ação e encerrar→ver resposta sem recarregar página; finally antigo não pode desbloquear operação nova.

Executar `tests/unit/components/CentralFormulariosTerceiraRevisao.test.jsx` (3 RED iniciais) e todas as reproduções anteriores. Corrigir implementação, sem inverter/remover aceites. Acrescentar casos de página integrada/rede lenta e conta trocada, não apenas props sintéticas já corretas no componente isolado. Conferir relatório integral para achados adicionais de paginação.

Cinco fixtures antigas (quatro Portal + store simulado de paginação) ainda sem autorização específica para editar. Informar ajustes mínimos, preservar notas/retencão/quantidades/erros e não ocultar testes. Corrigir independentemente os bugs produtivos.

Entrega local: dirigidos/suíte/build/lint/diffcheck/emulador demo, hashes9/9 e evidências de fluxo real; atualizar TASKS/conclusão/pendências com resultados honestos. Sem commit/push/deploy, dados reais, dependências, IA real, escrita no Diário ou mudanças em regras globais. Não misturar adaptação multijogo ou apresentações. Retornar para revisão independente.


C-R5 permanece reaberto com reprodução concreta: `tests/integration/central_formularios_terceira_revisao_paginacao.test.js` (1 RED). ProfessorA:21 destinatários revogados recentes +1 ativa na posição22; professorB:1 ativa muito mais antiga. O cursor global da união pula a ativaA ainda não consultada. Corrigir merge/fronteiras por origem sem perder itens; testar limites de rodada com continuação segura, múltiplos vínculos, empates e revogações. Não basta caso21revogados de um único professor. O conjunto novo desta revisão tem4 RED (3UI+1paginação).
